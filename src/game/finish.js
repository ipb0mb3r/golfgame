// CZL1: the cozy finishing pass (AP8's post-processing hook; DESIGN §8b "The cozy finishing pass", artist spec
// docs/art/cozy/SPEC.md §1). One app-wide object (main.js): each frame the hole's scene is drawn into one screen-size
// render target, then one full-screen pass draws it to the canvas with the warm grade, the glow and the vignette.
// The glow (bloom) is a bright pass at ¼ resolution and a 2-pass blur into two small targets, screen-blended in the
// final pass. The HUD is HTML on top of the canvas, so it is never graded.
// The strengths per hole come from core/cozy.js finishAt (the quality rung + the ?tune= tunables). With the pass off
// (COZY:0, or every strength 0) the scene is drawn straight to the canvas as before CZL1, and nothing is allocated.
// The targets are made on first use, follow the drawing-buffer size, and are freed by dispose() (each hole change and
// quit, main.js), so renderer.info.memory goes back to the menu's level.
// Colour: the scene target is sRGB (SRGB8_ALPHA8: the hardware decodes on read), the maths runs on sRGB values as the
// spec's recipe (mockup.html paint()) does, and the final pass writes sRGB straight to the canvas.
import * as THREE from 'three';
import { COZY_LOOK } from '../core/config.js';
import { screenBytes } from '../core/perf.js';

const VERT = 'varying vec2 vUv;\nvoid main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const SRGB = `
vec3 toSrgb(vec3 c) { c = clamp(c, 0.0, 1.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
float luma(vec3 c) { return dot(c, vec3(0.3, 0.59, 0.11)); }`;
// The bright pass: 4 bilinear taps cover the 4 × 4 screen pixels under one glow pixel; only the bright parts are kept
const BRIGHT = `uniform sampler2D tScene; uniform vec2 uTexel; uniform vec3 uK; varying vec2 vUv;${SRGB}
void main() {
  vec3 c = vec3(0.0);
  c += toSrgb(texture2D(tScene, vUv + uTexel * vec2(-1.0, -1.0)).rgb);
  c += toSrgb(texture2D(tScene, vUv + uTexel * vec2( 1.0, -1.0)).rgb);
  c += toSrgb(texture2D(tScene, vUv + uTexel * vec2(-1.0,  1.0)).rgb);
  c += toSrgb(texture2D(tScene, vUv + uTexel * vec2( 1.0,  1.0)).rgb);
  c *= 0.25;
  float k = smoothstep(uK.x, uK.y, luma(c));
  gl_FragColor = vec4(c * k * vec3(1.0, 1.0, uK.z), 1.0);
}`;
// One blur direction: 9 taps (Gaussian, σ ≈ 2 taps), uDir = the step in texels
const BLUR = `uniform sampler2D tIn; uniform vec2 uDir; varying vec2 vUv;
void main() {
  vec3 c = texture2D(tIn, vUv).rgb * 0.2042;
  c += (texture2D(tIn, vUv + uDir).rgb + texture2D(tIn, vUv - uDir).rgb) * 0.1802;
  c += (texture2D(tIn, vUv + 2.0 * uDir).rgb + texture2D(tIn, vUv - 2.0 * uDir).rgb) * 0.1238;
  c += (texture2D(tIn, vUv + 3.0 * uDir).rgb + texture2D(tIn, vUv - 3.0 * uDir).rgb) * 0.0663;
  c += (texture2D(tIn, vUv + 4.0 * uDir).rgb + texture2D(tIn, vUv - 4.0 * uDir).rgb) * 0.0276;
  gl_FragColor = vec4(c, 1.0);
}`;
// The final pass: core/cozy.js gradeRgb, the glow's screen blend, vignetteAt (the same maths, on 0..1 values)
const FINAL = `uniform sampler2D tScene; uniform sampler2D tGlow;
uniform vec3 uStr; // grade, vignette, glow strengths
uniform vec3 uHi; uniform vec3 uLo; uniform vec4 uG; uniform vec3 uSky; // uG = hiFrom, hiTo, sat, blueDim; uSky = from, to, keep
uniform vec4 uV; uniform vec3 uVt; uniform vec3 uVrgb; uniform float uAspect; // uV = max, squash, from, to; uVt = top, topFrom, topTo
uniform float uGlowGain; varying vec2 vUv;${SRGB}
void main() {
  vec3 c = toSrgb(texture2D(tScene, vUv).rgb);
  if (uStr.x > 0.0) {
    float sky = smoothstep(uSky.x, uSky.y, c.b - max(c.r, c.g)), k = uStr.x * (1.0 - (1.0 - uSky.z) * sky);
    float l = luma(c), sh = (1.0 - l) * (1.0 - l), hl = smoothstep(uG.x, uG.y, l);
    c += k * (uHi * hl + uLo * sh);
    c.b *= 1.0 - uG.w * k;
    float m = (c.r + c.g + c.b) / 3.0;
    c = m + (c - m) * (1.0 + uG.z * k);
  }
  if (uStr.z > 0.0) c = 1.0 - (1.0 - clamp(c, 0.0, 1.0)) * (1.0 - clamp(uGlowGain * uStr.z * texture2D(tGlow, vUv).rgb, 0.0, 1.0));
  if (uStr.y > 0.0) {
    float v = 1.0 - vUv.y; // 0 at the top
    float d = length(vec2((vUv.x - 0.5) * 2.0, (v - 0.5) * 2.0 * uAspect * uV.y));
    float k = uV.x * uStr.y * smoothstep(uV.z, uV.w, d) * (uVt.x + (1.0 - uVt.x) * smoothstep(uVt.y, uVt.z, v));
    c *= 1.0 - k * uVrgb;
  }
  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;

export function createFinish(renderer) {
  const L = COZY_LOOK, size = new THREE.Vector2();
  let on = null; // the hole's strengths ({ pass, grade, vignette, bloom }, core/cozy.js finishAt) and MSAA samples
  let scene = null, glowA = null, glowB = null, quad = null, mats = null, w = 0, h = 0, samples = 0;
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  function makeMats() {
    const m = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false });
    const g = L.grade, v = L.vignette, b = L.bloom;
    mats = {
      bright: m(BRIGHT, { tScene: { value: null }, uTexel: { value: new THREE.Vector2() }, uK: { value: new THREE.Vector3(b.from, b.to, b.blue) } }),
      blur: m(BLUR, { tIn: { value: null }, uDir: { value: new THREE.Vector2() } }),
      final: m(FINAL, {
        tScene: { value: null }, tGlow: { value: null }, uStr: { value: new THREE.Vector3() }, uAspect: { value: 1 }, uGlowGain: { value: b.gain },
        uHi: { value: new THREE.Vector3(...g.hi.map(x => x / 255)) }, uLo: { value: new THREE.Vector3(...g.lo.map(x => x / 255)) },
        uG: { value: new THREE.Vector4(g.hiFrom, g.hiTo, g.sat, g.blueDim) }, uSky: { value: new THREE.Vector3(g.skyFrom, g.skyTo, g.skyKeep) },
        uV: { value: new THREE.Vector4(v.max, v.squash, v.from, v.to) }, uVt: { value: new THREE.Vector3(v.top, v.topFrom, v.topTo) }, uVrgb: { value: new THREE.Vector3(...v.rgb) },
      }),
    };
    // one triangle over the whole screen
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    quad = new THREE.Mesh(geo, mats.final); quad.frustumCulled = false; quad.name = 'finishing pass';
  }
  function freeTargets() { for (const t of [scene, glowA, glowB]) t?.dispose(); scene = glowA = glowB = null; w = h = 0; }
  function targets() {
    renderer.getDrawingBufferSize(size);
    if (scene && size.x === w && size.y === h) return;
    freeTargets();
    w = size.x; h = size.y;
    scene = new THREE.WebGLRenderTarget(w, h, { samples, depthBuffer: true, stencilBuffer: false, colorSpace: THREE.SRGBColorSpace });
    scene.texture.name = 'finishing pass: scene';
    if (on.bloom > 0) {
      const s = L.bloom.scale, gw = Math.max(1, Math.round(w / s)), gh = Math.max(1, Math.round(h / s));
      const opt = { depthBuffer: false, stencilBuffer: false };
      glowA = new THREE.WebGLRenderTarget(gw, gh, opt); glowB = new THREE.WebGLRenderTarget(gw, gh, opt);
      glowA.texture.name = glowB.texture.name = 'finishing pass: glow';
    }
  }
  const draw = (mat, target) => { quad.material = mat; renderer.setRenderTarget(target); renderer.render(quad, camera); };

  return {
    // A new hole: its strengths (finishAt) and whether its scene target is multisampled (the rung's MSAA)
    configure(strengths, msaa) {
      freeTargets();
      on = strengths?.pass ? strengths : null;
      samples = msaa ? 4 : 0;
    },
    get active() { return !!on; },
    // The targets' graphics memory, estimated (the debug overlay's "screen" line, core/perf.js screenBytes): the scene
    // target as a screen (colour + depth, × MSAA samples, + the resolved texture) and the two glow targets
    bytes() {
      if (!scene) return 0;
      return screenBytes(w, h, samples) + (samples > 1 ? w * h * 4 : 0) + (glowA ? 2 * glowA.width * glowA.height * 4 : 0);
    },
    // Before the scene render: draw into the scene target (or straight to the canvas when the pass is off)
    begin() {
      if (!on) { renderer.setRenderTarget(null); return; }
      if (!mats) makeMats();
      targets();
      renderer.setRenderTarget(scene);
    },
    // After the scene render: the glow passes, then the final pass to the canvas. boost (CZL3) = a short lift of the glow,
    // × its strength added (the holed ball, core/trail.js wiggleGlow); nothing where the glow is off
    end(boost = 0) {
      if (!on || !scene) return;
      const glow = on.bloom > 0 && glowA;
      if (glow) {
        const u = mats.bright.uniforms, gw = glowA.width, gh = glowA.height;
        u.tScene.value = scene.texture; u.uTexel.value.set(1 / w, 1 / h);
        draw(mats.bright, glowA);
        const b = mats.blur.uniforms;
        b.tIn.value = glowA.texture; b.uDir.value.set(L.bloom.step / gw, 0); draw(mats.blur, glowB);
        b.tIn.value = glowB.texture; b.uDir.value.set(0, L.bloom.step / gh); draw(mats.blur, glowA);
      }
      const f = mats.final.uniforms;
      f.tScene.value = scene.texture; f.tGlow.value = glow ? glowA.texture : null;
      f.uStr.value.set(on.grade, on.vignette, glow ? on.bloom * (1 + Math.max(0, boost)) : 0); f.uAspect.value = h / w;
      draw(mats.final, null);
    },
    // Frees the targets, the materials and the triangle (each hole change and quit; made again on the next frame)
    dispose() {
      freeTargets();
      if (mats) { for (const m of Object.values(mats)) m.dispose(); quad.geometry.dispose(); mats = null; quad = null; }
      on = null;
    },
  };
}
