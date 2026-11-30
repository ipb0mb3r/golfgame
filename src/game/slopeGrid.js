// SG1 (DESIGN "Slope grid (SG1)"): the see-through slope grid draped on the ground while aiming, a viewing aid
// only (no physics). The numbers come from core (core/slopeGrid.js): per line segment a severity (the colour)
// and a flow speed (white pulses travelling downhill), packed into one small texture. ONE mesh (one draw call):
// a patch of the ground lifted SLOPE_GRID.lift m, whose shader draws the lines (antialiased, LINE_PX wide at any
// distance, fading out where they would get too dense on screen), their colour and the pulses (a time uniform,
// no per-frame geometry). It is rebuilt only when its box changes: the centre snaps to the grid step and a
// rebuild runs at most every SLOPE_GRID.rebuildMs. See-through, no depth write, drawn before the aim marks and
// the ball, and clear round the ball and the cup, so it never hides them. Created on first use; dispose() frees it.
import * as THREE from 'three';
import { SLOPE_GRID, SLOPE_GRID_COLORS, SLOPE_GRID_HEIGHT_COLORS, TUNE } from '../core/config.js';
import { slopeGridOptions, gridBoxAround, gridBoxCovering, sampleSlopeGrid, packSlopeGrid, heightValues, packHeightValues } from '../core/slopeGrid.js';

const TEX = SLOPE_GRID.maxCells + 1; // texels per side: one per node

export function createSlopeGrid(scene, heightAt) {
  let mesh = null, geo = null, mat = null, tex = null, data = null, tex2 = null, data2 = null;
  let builtKey = '', builtAt = -Infinity, dims = '';
  let builds = 0, tris = 0;

  function make() {
    data = new Uint8Array(TEX * TEX * 4);
    tex = new THREE.DataTexture(data, TEX, TEX, THREE.RGBAFormat, THREE.UnsignedByteType);
    tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.needsUpdate = true;
    data2 = new Uint8Array(TEX * TEX * 4);
    tex2 = new THREE.DataTexture(data2, TEX, TEX, THREE.RGBAFormat, THREE.UnsignedByteType);
    tex2.magFilter = tex2.minFilter = THREE.NearestFilter; tex2.generateMipmaps = false; tex2.needsUpdate = true;
    const L = SLOPE_GRID;
    mat = new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
        uOrigin: { value: new THREE.Vector2() }, uStep: { value: 1 }, uDims: { value: new THREE.Vector2(1, 1) }, uTexSize: { value: TEX },
        uC0: { value: new THREE.Color() }, uC1: { value: new THREE.Color() }, uC2: { value: new THREE.Color() }, uC3: { value: new THREE.Color() },
        uH0: { value: new THREE.Color() }, uH1: { value: new THREE.Color() }, uH2: { value: new THREE.Color() }, uMode: { value: 0 },
        uOpacity: { value: 0.8 }, uLinePx: { value: 2 }, uDpr: { value: 1 }, uTime: { value: 0 },
        uBall: { value: new THREE.Vector3(0, -1e4, 0) }, uCup: { value: new THREE.Vector3(0, -1e4, 0) },
        uClear: { value: new THREE.Vector4(...L.ballClear, ...L.cupClear) }, uEdge: { value: L.edge }, uLod: { value: new THREE.Vector2(...L.lodPx) },
        uFlow: { value: new THREE.Vector4(L.flow.spacing, L.flow.dash, L.flow.white, L.flow.maxSpeed) },
      }]),
      vertexShader: VERT, fragmentShader: FRAG,
      transparent: true, depthWrite: false, fog: true,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
    });
    mat.uniforms.uData = { value: tex }; mat.uniforms.uHeight = { value: tex2 }; // after the merge: UniformsUtils.merge would clone the texture
    mesh = new THREE.Mesh(new THREE.BufferGeometry(), mat);
    geo = mesh.geometry;
    mesh.name = 'slope grid'; mesh.renderOrder = L.renderOrder; mesh.frustumCulled = true;
    mesh.onBeforeRender = renderer => { mat.uniforms.uTime.value = (performance.now() / 1000) % 3600; mat.uniforms.uDpr.value = renderer.getPixelRatio(); };
    scene.add(mesh);
  }

  // The patch's geometry: one vertex per node at the ground + lift (a new geometry only when the size changes)
  function shape(grid) {
    const { nx, nz, x0, z0, step } = grid, key = `${nx}x${nz}`;
    if (key !== dims) {
      geo.dispose();
      geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nx * nz * 3), 3));
      const idx = new (nx * nz > 65535 ? Uint32Array : Uint16Array)((nx - 1) * (nz - 1) * 6);
      let o = 0;
      for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
        const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
        idx[o++] = a; idx[o++] = c; idx[o++] = b; idx[o++] = b; idx[o++] = c; idx[o++] = d;
      }
      geo.setIndex(new THREE.BufferAttribute(idx, 1));
      mesh.geometry = geo; dims = key; tris = (nx - 1) * (nz - 1) * 2;
    }
    const pos = geo.attributes.position.array, lift = SLOPE_GRID.lift;
    for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) {
      pos[k * 3] = x0 + i * step; pos[k * 3 + 1] = grid.heights[k] + lift; pos[k * 3 + 2] = z0 + j * step;
    }
    geo.attributes.position.needsUpdate = true;
    geo.computeBoundingSphere();
  }

  function build(box, opts, ref, putt) {
    const grid = sampleSlopeGrid(heightAt, box, opts);
    shape(grid);
    packSlopeGrid(grid, data, TEX); tex.needsUpdate = true;
    const mode = opts.colorMode === 1 || opts.colorMode === 2 ? opts.colorMode : 0;
    if (mode) { packHeightValues(heightValues(grid, mode, ref, putt ? opts.heightRange : opts.heightRangeFull), mode, box.nx, box.nz, data2, TEX); tex2.needsUpdate = true; }
    const u = mat.uniforms, pal = SLOPE_GRID_COLORS[Math.round(TUNE.SLOPE_GRID_PALETTE)] ?? SLOPE_GRID_COLORS[0];
    u.uOrigin.value.set(box.x0, box.z0); u.uStep.value = box.step; u.uDims.value.set(box.nx, box.nz);
    pal.colors.forEach((c, k) => u[`uC${k}`].value.set(c));
    u.uMode.value = mode; SLOPE_GRID_HEIGHT_COLORS.forEach((c, k) => u[`uH${k}`].value.set(c));
    u.uOpacity.value = TUNE.SLOPE_GRID_OPACITY; u.uLinePx.value = TUNE.SLOPE_GRID_LINE_PX;
    builds++;
  }

  // Every frame while it may show. on = the toggle and an aiming state; putt: the box covers ball → cup, else
  // it is centred on `centre` (the landing marker). nowMs = performance.now().
  function update({ on, putt, centre, ball, cup, nowMs }) {
    if (!on) { if (mesh) mesh.visible = false; return; }
    if (!mesh) make();
    const opts = slopeGridOptions();
    const box = putt ? gridBoxCovering([ball, cup], opts.margin, opts.step) : gridBoxAround(centre.x, centre.z, opts.size, opts.step);
    // the reference height: the ground under the ball on a putt, under the landing marker on a full shot (to 0.1 m)
    const refPt = putt ? ball : centre, ref = Math.round(heightAt(refPt.x, refPt.z) * 10) / 10;
    const key = `${putt ? 'p' : 'f'}|${opts.colorMode}|${opts.heightRange}|${opts.heightRangeFull}|${ref}|${box.x0}|${box.z0}|${box.nx}|${box.nz}|${box.step}`;
    if (key !== builtKey && (!mesh.visible || nowMs - builtAt >= SLOPE_GRID.rebuildMs)) {
      build(box, opts, ref, putt); builtKey = key; builtAt = nowMs;
    }
    mat.uniforms.uBall.value.set(ball.x, ball.y, ball.z);
    mat.uniforms.uCup.value.set(cup.x, cup.y, cup.z);
    mesh.visible = true;
  }

  function dispose() {
    if (!mesh) return;
    scene.remove(mesh); geo.dispose(); mat.dispose(); tex.dispose(); tex2.dispose();
    mesh = geo = mat = tex = data = tex2 = data2 = null;
  }

  return { update, dispose, stats: () => ({ shown: !!mesh?.visible, builds, tris: mesh ? tris : 0, key: builtKey }) };
}

const VERT = /* glsl */ `
varying vec3 vWorld;
#include <fog_pars_vertex>
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorld = wp.xyz;
  vec4 mvPosition = viewMatrix * wp;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
// g = grid coordinates (nodes on whole numbers). A pixel near a whole g.y is on a line along x (the segment from
// node (floor g.x, round g.y) to the next: texel RG), near a whole g.x on a line along z (texel BA). The line's
// coverage is antialiased in screen pixels (fwidth). Colour: the segment's severity 0..3 picks the band colour,
// the last 30% of a band blending into the next. Pulses: positions along the line where (m − t·v) / spacing is
// whole, so they travel at v m/s (the segment's own speed: no shearing), white, dash × spacing long.
const FRAG = /* glsl */ `
uniform sampler2D uData, uHeight;
uniform int uMode;
uniform vec3 uH0, uH1, uH2;
uniform vec2 uOrigin, uDims, uLod;
uniform float uStep, uTexSize, uOpacity, uLinePx, uDpr, uTime, uEdge;
uniform vec3 uC0, uC1, uC2, uC3, uBall, uCup;
uniform vec4 uClear, uFlow;
varying vec3 vWorld;
#include <fog_pars_fragment>
vec3 band(float i) { return i < 0.5 ? uC0 : i < 1.5 ? uC1 : i < 2.5 ? uC2 : uC3; }
vec3 sevColour(float s) { float b = min(floor(s), 2.0); return mix(band(b), band(b + 1.0), smoothstep(0.7, 1.0, s - b)); }
// node height value 0..1 (mode 1: 0.5 = same height as the reference)
float hv(vec2 ij) { return texture2D(uHeight, (clamp(ij, vec2(0.0), uDims - 1.0) + 0.5) / uTexSize).r; }
vec3 heightColour(float t) { return t < 0.5 ? mix(uH0, uH1, smoothstep(0.0, 0.5, t)) : mix(uH1, uH2, smoothstep(0.5, 1.0, t)); }
vec4 seg(vec2 ij) { return texture2D(uData, (clamp(ij, vec2(0.0), uDims - 1.0) + 0.5) / uTexSize); }
float pulse(float m, float v) {
  if (abs(v) < 0.01) return 0.0;
  float p = fract((m - uTime * v) / uFlow.x), d = min(p, 1.0 - p);
  return 1.0 - smoothstep(uFlow.y * 0.25, uFlow.y * 0.5, d);
}
void main() {
  vec2 g = (vWorld.xz - uOrigin) / uStep;
  vec2 fw = max(fwidth(g), vec2(1e-5));
  vec2 dist = abs(fract(g + 0.5) - 0.5) / fw; // px to the nearest line along z (x) and along x (y)
  float hw = 0.5 * uLinePx * uDpr;
  float aX = 1.0 - smoothstep(hw - 0.5, hw + 0.5, dist.y); // on a line along x
  float aZ = 1.0 - smoothstep(hw - 0.5, hw + 0.5, dist.x); // on a line along z
  vec4 sx = seg(vec2(floor(g.x), floor(g.y + 0.5))), sz = seg(vec2(floor(g.x + 0.5), floor(g.y)));
  bool alongX = aX >= aZ;
  vec4 s = alongX ? sx : sz;
  vec2 sv = alongX ? s.rg : s.ba;
  float sev = sv.x * 255.0 / 85.0, v = (sv.y * 255.0 - 128.0) / 127.0 * uFlow.w;
  vec3 base = sevColour(sev);
  if (uMode > 0) { // height: blend the two end nodes of this segment along the line
    vec2 n0 = alongX ? vec2(floor(g.x), floor(g.y + 0.5)) : vec2(floor(g.x + 0.5), floor(g.y));
    vec2 d = alongX ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    float f = alongX ? fract(g.x) : fract(g.y);
    base = heightColour(mix(hv(n0), hv(n0 + d), f));
  }
  vec3 col = mix(base, vec3(1.0), uFlow.z * pulse((alongX ? g.x : g.y) * uStep, v));
  float a = max(aX, aZ) * uOpacity;
  a *= smoothstep(uLod.x, uLod.y, 1.0 / max(fw.x, fw.y) / uDpr);            // too dense on screen: fade out
  float e = min(min(g.x, uDims.x - 1.0 - g.x), min(g.y, uDims.y - 1.0 - g.y)) * uStep;
  a *= smoothstep(0.0, uEdge, e);                                            // soft border
  a *= smoothstep(uClear.x, uClear.y, length(vWorld.xz - uBall.xz));         // never over the ball
  a *= smoothstep(uClear.z, uClear.w, length(vWorld.xz - uCup.xz));          // nor the cup
  if (a < 0.004) discard;
  gl_FragColor = vec4(col, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
  #ifdef USE_FOG
    gl_FragColor.a *= 1.0 - fogFactor;
  #endif
}`;
