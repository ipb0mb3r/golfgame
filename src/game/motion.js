// CZL2: a world that moves (DESIGN §8b "A world that moves", artist spec docs/art/cozy/SPEC.md §2; reference
// docs/art/cozy/motion.cjs addMotion(), wind.html ?opt=BC, butterfly.html makeButterfly() option A).
// One shared wind clock per frame drives every effect, from the hole's wind (core/motion.js windState):
//   sway     treetops and grass tufts / reeds / bushes bend in the vertex shader (the meshes scene.js and smallProps.js
//            tag with userData.sway); no per-tree JS. Colliders never move (this is drawing only).
//   clouds   the cloud puffs drift with the wind (the mesh tagged userData.cloudDrift), wrapping round softly.
//   flag     the wave's speed / stretch (props.js animateFlag reads flagLook()).
//   wisps    A: one instanced draw of faint curling wind lines sliding with the wind, clear of the line of play and the ball.
//   fluff    B: one instanced draw of soft specks drifting with the wind (off by default since #263; kept to compare).
//   gusts    C: a sheen band rolling over the rough in the ground shader (scene.js groundMaterial reads `uniforms.gust`).
//   life     butterflies (some Meadows holes), a far flock of 3 birds, Alpine chimney smoke.
// Everything it makes is in the hole's scene (disposeScene frees it); no timers, no listeners.
// Looks only: nothing here is read by the physics, the aim or the warnings, so no shot moves.
import * as THREE from 'three';
import { MOTION_LOOK, TUNE } from '../core/config.js';
import { createRng } from '../core/rng.js';
import { motionAt, windState, swayAt, gustAt, flagAt, cloudSpeed, fluffCount, gustSheen, fadeNear, segDist, butterflyHole,
  butterfliesFly, butterflySpots, teeButterflySpots, fluffKind, propPoint, lookWind, wispCount } from '../core/motion.js';

// The uniforms shared by every patched material of a hole (made before the scene, so scene.js can hand them to
// the ground material): wind (t = wind clock s, dx, dz, gust share), swayTree / swayGrass (swing, lean, freq),
// gust (dx, dz, band travel m, sheen strength), cloud (dx, dz, travel m, span m), cloudE (mid, edge zone m)
export function createWindUniforms(rung = 0, tune = TUNE) {
  const on = motionAt(rung, tune);
  return {
    on,
    wind: { value: new THREE.Vector4(0, 1, 0, 0) },
    swayTree: { value: new THREE.Vector3() }, swayGrass: { value: new THREE.Vector3() },
    gust: { value: new THREE.Vector4(0, 1, 0, 0) },
    cloud: { value: new THREE.Vector4(0, 1, 0, 1) }, cloudE: { value: new THREE.Vector2(0, 1) },
  };
}

// The sway, added to a material's vertex shader (after its own onBeforeCompile, if any). The bend is added in world
// space after the instance matrix: hh² × the plant's height (lever: its top's local y, × the copy's height scale) × the
// swing / lean; from = the local y where bending starts (a tree's canopy foot: the trunk stays still), top = the
// local top. One random phase per copy, from its position.
function swayMaterial(mat, U, kind, from, top, lever = top) {
  const before = mat.onBeforeCompile, key = mat.customProgramCacheKey?.bind(mat);
  const H = new THREE.Vector3(from, Math.max(from + 1e-3, top), lever);
  mat.onBeforeCompile = (s, r) => {
    before?.call(mat, s, r);
    s.uniforms.uWind = U.wind; s.uniforms.uSway = kind === 'tree' ? U.swayTree : U.swayGrass; s.uniforms.uSwayH = { value: H };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec4 uWind; uniform vec3 uSway; uniform vec3 uSwayH;')
      .replace('#include <project_vertex>', THREE.ShaderChunk.project_vertex.replace('mvPosition = modelViewMatrix * mvPosition;', `{
  #ifdef USE_INSTANCING
    vec3 swIp = instanceMatrix[3].xyz; float swS = length(instanceMatrix[1].xyz);
  #else
    vec3 swIp = vec3(0.0); float swS = 1.0;
  #endif
  float swH = clamp((position.y - uSwayH.x) / (uSwayH.y - uSwayH.x), 0.0, 1.0);
  float swPh = swIp.x * 0.37 + swIp.z * 0.53, swT = uWind.x * uSway.z;
  vec2 swA = dot(uWind.yz, uWind.yz) > 0.25 ? uWind.yz : vec2(1.0, 0.0), swB = vec2(-swA.y, swA.x);
  float swG = 1.0 + uWind.w;
  vec2 swOff = swA * (uSway.y + uSway.x * swG * sin(swT + swPh)) + swB * (uSway.x * swG * 0.45 * sin(swT * 0.73 + swPh * 1.7));
  mvPosition.xz += swOff * swH * swH * uSwayH.z * swS;
}
mvPosition = modelViewMatrix * mvPosition;`));
  };
  mat.customProgramCacheKey = () => `${key ? key() : ''}|sway`;
  mat.needsUpdate = true;
}

// The clouds drift along the wind: each puff's place along the wind is wrapped into a span round the ring's middle,
// and a puff shrinks away near the span's ends, so the wrap never pops
function cloudMaterial(mat, U) {
  const before = mat.onBeforeCompile;
  mat.onBeforeCompile = (s, r) => {
    before?.call(mat, s, r);
    s.uniforms.uCloud = U.cloud; s.uniforms.uCloudE = U.cloudE;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec4 uCloud; uniform vec2 uCloudE;')
      .replace('#include <project_vertex>', THREE.ShaderChunk.project_vertex.replace('mvPosition = instanceMatrix * mvPosition;', `{
    float cA = dot(instanceMatrix[3].xz, uCloud.xy) - uCloudE.x;
    float cB = mod(cA + uCloud.z + 0.5 * uCloud.w, uCloud.w) - 0.5 * uCloud.w;
    float cE = smoothstep(0.0, uCloudE.y, 0.5 * uCloud.w - abs(cB));
    mvPosition = instanceMatrix * vec4(transformed * cE, 1.0);
    mvPosition.xz += uCloud.xy * (cB - cA);
  }`));
  };
  mat.customProgramCacheKey = () => 'cloudDrift';
  mat.needsUpdate = true;
}

// Soft round sprites facing the camera (the fluff and the smoke): per copy aSpeck = (x, y, z, size m), aAlpha
const SPRITE_VERT = /* glsl */ `
attribute vec4 aSpeck;
attribute float aAlpha;
varying vec2 vUv;
varying float vAlpha;
#include <fog_pars_vertex>
void main() {
  vUv = uv; vAlpha = aAlpha;
  vec4 mvPosition = viewMatrix * vec4(aSpeck.xyz, 1.0);
  mvPosition.xy += position.xy * aSpeck.w;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
const SPRITE_FRAG = /* glsl */ `
uniform vec3 uColour;
uniform float uSoft;
varying vec2 vUv;
varying float vAlpha;
#include <fog_pars_fragment>
void main() {
  float d = length(vUv - 0.5) * 2.0;
  float a = vAlpha * mix(1.0 - smoothstep(0.35, 1.0, d), 1.0 - smoothstep(0.0, 1.0, d), uSoft);
  if (a < 0.01) discard;
  gl_FragColor = vec4(uColour, a);
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;
function sprites(n, colour, soft, name) {
  const geo = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1));
  const speck = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), alpha = new THREE.InstancedBufferAttribute(new Float32Array(n), 1);
  speck.setUsage(THREE.DynamicDrawUsage); alpha.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aSpeck', speck); geo.setAttribute('aAlpha', alpha);
  geo.instanceCount = 0;
  const mat = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uColour: { value: new THREE.Color(colour) }, uSoft: { value: soft } }]),
    vertexShader: SPRITE_VERT, fragmentShader: SPRITE_FRAG, transparent: true, depthWrite: false, fog: true,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false; mesh.name = name;
  return { mesh, speck, alpha, set(i, x, y, z, s, a) { speck.setXYZW(i, x, y, z, s); alpha.setX(i, a); }, show(count) { geo.instanceCount = count; speck.needsUpdate = true; alpha.needsUpdate = true; } };
}

// §2.2 A: the wind lines. One instanced ribbon per line (segs + 1 pairs of vertices along u), bent in the vertex shader:
// back from its head along the wind by its length, with a little curl up and sideways; as wide as `uWidth` m (never under
// ~1.2 screen px) × sin(πu), soft across. Per copy aHead = (x, y, z, alpha), aParam = (dx, dz, length m, phase).
const WISP_VERT = /* glsl */ `
attribute float aU;
attribute float aSide;
attribute vec4 aHead;
attribute vec4 aParam;
uniform float uTime, uWidth, uCurl, uPxM;
varying float vA, vSide;
#include <fog_pars_vertex>
vec3 wispAt(float u) {
  vec3 p = aHead.xyz - vec3(aParam.x, 0.0, aParam.y) * aParam.z * u;
  p.y += uCurl * sin(u * 5.0 + uTime * 2.0 + aParam.w);
  p.xz += vec2(-aParam.y, aParam.x) * uCurl * 0.6 * sin(u * 3.0 + aParam.w * 1.3);
  return p;
}
void main() {
  vec4 a = viewMatrix * vec4(wispAt(aU), 1.0), b = viewMatrix * vec4(wispAt(aU + 0.02), 1.0);
  vec2 t = b.xy - a.xy; t = dot(t, t) > 1e-12 ? normalize(t) : vec2(1.0, 0.0);
  float s = sin(3.14159 * aU), w = max(uWidth, 1.2 * uPxM * -a.z) * s;
  vec4 mvPosition = a; mvPosition.xy += vec2(-t.y, t.x) * aSide * w;
  gl_Position = projectionMatrix * mvPosition;
  vA = aHead.w * s; vSide = aSide;
  #include <fog_vertex>
}`;
const WISP_FRAG = /* glsl */ `
uniform vec3 uColour;
varying float vA, vSide;
#include <fog_pars_fragment>
void main() {
  float a = vA * (1.0 - vSide * vSide);
  if (a < 0.004) discard;
  gl_FragColor = vec4(uColour, a);
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;
function wispMesh(n, segs) {
  const base = new THREE.BufferGeometry(), us = [], sides = [], idx = [];
  for (let k = 0; k <= segs; k++) for (const side of [-1, 1]) { us.push(k / segs); sides.push(side); }
  for (let k = 0; k < segs; k++) { const a = k * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  base.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(us.length * 3), 3));
  base.setAttribute('aU', new THREE.Float32BufferAttribute(us, 1)); base.setAttribute('aSide', new THREE.Float32BufferAttribute(sides, 1));
  base.setIndex(idx);
  const geo = new THREE.InstancedBufferGeometry().copy(base); base.dispose();
  const head = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), param = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
  head.setUsage(THREE.DynamicDrawUsage); param.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aHead', head); geo.setAttribute('aParam', param); geo.instanceCount = 0;
  const L = MOTION_LOOK.wisps;
  const mat = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uColour: { value: new THREE.Color('#ffffff') }, uTime: { value: 0 }, uWidth: { value: L.width }, uCurl: { value: L.curl }, uPxM: { value: 0.002 } }]),
    vertexShader: WISP_VERT, fragmentShader: WISP_FRAG, transparent: true, depthWrite: false, fog: true, side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false; mesh.name = 'wind lines (instanced ribbons)';
  return { mesh, mat, set(i, x, y, z, a, dx, dz, len, ph) { head.setXYZW(i, x, y, z, a); param.setXYZW(i, dx, dz, len, ph); }, show(c) { geo.instanceCount = c; head.needsUpdate = true; param.needsUpdate = true; } };
}
// a number → 0..1, always the same (the wind lines' per-cycle spots)
const rnd = k => { const x = Math.sin(k * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// The butterfly (owner on #263: a light-blue "common blue"): one wing (fore + hind, each a sky-blue fan inside a thin
// white rim band) with half the body and one antenna, flat colours;
// x = out from the body, z = backward, y = up. One instanced draw for every wing (a left wing is the right one mirrored).
function wingGeometry(L) {
  const pos = [], col = [], c = new THREE.Color();
  const tri = (a, b, d, hex) => { for (const [x, y] of [a, b, d]) { pos.push(x, 0, -y); c.set(hex).toArray(col, col.length); } };
  const fan = (pts, hex) => { for (let i = 1; i < pts.length - 1; i++) tri(pts[0], pts[i], pts[i + 1], hex); };
  // a wing: the colour inside, the outline pulled in by `edge` toward its middle, and the white band between (no overlap)
  const rimmed = (pts, hex) => {
    const mx = pts.reduce((s, p) => s + p[0], 0) / pts.length, my = pts.reduce((s, p) => s + p[1], 0) / pts.length;
    const inner = pts.map(([x, y]) => { const d = Math.hypot(x - mx, y - my) || 1, k = Math.max(0, 1 - L.edge / d); return [mx + (x - mx) * k, my + (y - my) * k]; });
    fan(inner, hex);
    for (let i = 0; i < pts.length; i++) { const j = (i + 1) % pts.length; tri(pts[i], pts[j], inner[i], L.rim); tri(pts[j], inner[j], inner[i], L.rim); }
  };
  rimmed([[0.02, 0.04], [0.02, -0.02], [0.55, 0.0], [0.9, 0.26], [0.95, 0.5], [0.82, 0.66], [0.4, 0.55]], L.fore);
  rimmed([[0.02, -0.02], [0.02, -0.1], [0.32, -0.6], [0.66, -0.5], [0.72, -0.26], [0.5, -0.02]], L.hind);
  fan([[0, 0.48], [0, -0.32], [0.05, -0.3], [0.05, 0.46]], L.body);
  fan([[0.0, 0.46], [0.03, 0.46], [0.2, 0.8], [0.17, 0.81]], L.body); // the antenna
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

// ctx = { scene, hole, biome, heightAt, surfaceAt, rung, uniforms (createWindUniforms), bigProps (scene.js addBigProps or
// null), smallSpots ([{ x, z }]: the flower patches / bushes, from smallProps.flowerSpots), tee, cup }
// → { update(dt, view), flagLook(), stats() }
export function createMotion({ scene, hole, biome, heightAt, surfaceAt, rung, uniforms: U, bigProps, flowerSpots = [] }) {
  const on = U.on, L = MOTION_LOOK;
  // 1. sway: the meshes tagged at build
  if (on.sway > 0) scene.traverse(o => {
    const sw = o.userData.sway;
    if (!sw || !o.material) return;
    o.geometry.computeBoundingBox();
    const bb = o.geometry.boundingBox;
    const from = sw.from ?? bb.min.y; // an in-play canopy is drawn on its own: its lever is about the whole tree's height
    swayMaterial(o.material, U, sw.kind, from, bb.max.y, sw.canopy ? (bb.max.y - from) * L.sway.canopyLever : bb.max.y);
  });
  // 2. clouds
  let clouds = null;
  if (on.clouds > 0) scene.traverse(o => { if (o.userData.cloudDrift && o.isInstancedMesh) clouds = o; });
  if (clouds) cloudMaterial(clouds.material, U);
  const cloudDist = clouds ? (() => { let s = 0; const e = clouds.instanceMatrix.array; for (let i = 0; i < clouds.count; i++) s += Math.hypot(e[i * 16 + 12], e[i * 16 + 14]); return s / Math.max(1, clouds.count); })() : 0;
  let cloudDir = null;
  function cloudSpan(dx, dz) { // the puffs' extent along the wind → the wrap span round its middle
    const e = clouds.instanceMatrix.array; let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < clouds.count; i++) { const a = e[i * 16 + 12] * dx + e[i * 16 + 14] * dz; lo = Math.min(lo, a); hi = Math.max(hi, a); }
    const span = Math.max(1, (hi - lo) * (1 + 2 * L.cloud.edge) + 2 * cloudDist * L.cloud.edge);
    U.cloud.value.set(dx, dz, U.cloud.value.z, span); U.cloudE.value.set((lo + hi) / 2, span * L.cloud.edge);
  }
  // 3. fluff (B)
  const kind = fluffKind(biome.id), fl = L.fluff, rng = createRng(17);
  const fluff = on.fluff > 0 && on.fluffShare > 0 ? sprites(fl.max, kind.colour, 1, `wind fluff: ${kind.kind} (instanced sprites)`) : null;
  const seeds = Array.from({ length: fl.max }, () => [rng(), rng(), rng(), rng()]);
  if (fluff) scene.add(fluff.mesh);
  // 3b. wind lines (A, the owner's pick on #263)
  const WL = L.wisps, wisps = on.wisps > 0 && on.wispShare > 0 ? wispMesh(WL.max, WL.segs) : null;
  if (wisps) scene.add(wisps.mesh);
  // 4. life
  const life = on.life > 0;
  // 4a. butterflies (some Meadows holes)
  let flies = null;
  if (life && butterflyHole(hole.id, biome.id, TUNE.BUTTERFLY_ODDS)) {
    const B = L.butterfly, rough = s => s === 'rough' || s === 'deepRough';
    // PM on #263: 1–2 beside the tee (where the player looks), the rest at the flower patches
    const near = teeButterflySpots(hole.tee, hole.teeFacing ?? hole.aimTarget ?? hole.cup, (x, z) => rough(surfaceAt(x, z)));
    const spots = [...near, ...butterflySpots(flowerSpots.filter(p => rough(surfaceAt(p.x, p.z))), hole.tee, hole.cup)].slice(0, B.count);
    if (spots.length) {
      const mesh = new THREE.InstancedMesh(wingGeometry(B), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), spots.length * 2);
      mesh.frustumCulled = false; mesh.name = 'butterflies (light blue, instanced wings)';
      scene.add(mesh);
      flies = { mesh, spots: spots.map((s, k) => ({ ...s, ph: k * 1.9 + rng() })) };
    }
  }
  // 4b. a far flock of 3 birds every 30–60 s
  let birds = null;
  if (life) {
    const B = L.birds, wing = new THREE.PlaneGeometry(B.span, B.span * 0.22); wing.rotateX(-Math.PI / 2); wing.translate(B.span / 2, 0, 0);
    const mesh = new THREE.InstancedMesh(wing, new THREE.MeshBasicMaterial({ color: B.colour, side: THREE.DoubleSide, fog: false }), B.count * 2);
    mesh.frustumCulled = false; mesh.visible = false; mesh.name = 'bird flock (instanced wings)';
    scene.add(mesh);
    birds = { mesh, next: B.every[0] * 0.5 + rng() * B.every[1] * 0.5, start: -1, at: new THREE.Vector3(), fwd: new THREE.Vector3(), side: new THREE.Vector3() };
  }
  // 4c. chimney smoke (the chalet nearest the tee)
  let smoke = null;
  if (life) {
    const S = L.smoke, chalets = (bigProps?.drawn ?? []).filter(p => S.chimneys[p.id]);
    const near = chalets.sort((a, b) => Math.hypot(a.x - hole.tee.x, a.z - hole.tee.z) - Math.hypot(b.x - hole.tee.x, b.z - hole.tee.z))[0];
    if (near) {
      smoke = { ...sprites(S.puffs, S.colour, 0, 'chimney smoke (instanced sprites)'), top: propPoint(near, S.chimneys[near.id]), k: near.scale };
      scene.add(smoke.mesh);
    }
  }

  // the wind clock
  let t = 0, clock = 0, gustTravel = 0, cloudTravel = 0, flag = flagAt(0, on.flag);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), fz = new THREE.Vector3(0, 0, 1);
  const fwd = new THREE.Vector3();
  let fluffShown = 0, wispsShown = 0;
  // view = { camera, ball ({ x, y, z }), from, to (the line of play: the ball → the aim, or null), wind ({ x, z }) }
  function update(dt, { camera, ball, from = null, to = null, wind }) {
    const ws = windState(lookWind(wind, TUNE.WIND_PREVIEW), TUNE), sway = swayAt(ws.w, on.sway);
    t += dt; clock += dt * sway.speed;
    const gust = gustAt(clock, ws.w, hole.id.length);
    U.wind.value.set(clock, ws.dx, ws.dz, gust);
    U.swayTree.value.set(sway.swing * L.sway.tree.bend, sway.lean * L.sway.tree.bend, L.sway.tree.freq);
    U.swayGrass.value.set(sway.swing * L.sway.grass.bend, sway.lean * L.sway.grass.bend, L.sway.grass.freq);
    flag = flagAt(ws.w, on.flag);
    // grass gusts: bands rolling downwind
    gustTravel += dt * L.gusts.speed * ws.speed;
    U.gust.value.set(ws.dx, ws.dz, gustTravel % (L.gusts.wave * 1000), gustSheen(ws.speed, TUNE.WIND_GUSTS_FROM, on.gusts));
    // clouds
    if (clouds) {
      if (!cloudDir || cloudDir[0] !== ws.dx || cloudDir[1] !== ws.dz) { cloudDir = [ws.dx, ws.dz]; if (ws.speed > 1e-6) cloudSpan(ws.dx, ws.dz); }
      cloudTravel += dt * (ws.speed > 1e-6 ? cloudSpeed(ws.w, cloudDist, on.clouds) : 0);
      U.cloud.value.z = cloudTravel % Math.max(1, U.cloud.value.w);
    }
    camera.getWorldDirection(fwd); fwd.y = 0; if (fwd.lengthSq() < 1e-6) fwd.set(0, 0, -1); fwd.normalize();
    const cam = camera.position;
    // fluff
    if (fluff) {
      const n = Math.min(fl.max, fluffCount(ws.speed, ws.w, on.fluffShare));
      const strength = on.fluff, B = fl.box, cx = cam.x + fwd.x * fl.ahead - B / 2, cz = cam.z + fwd.z * fl.ahead - B / 2;
      const wrap = (u, lo) => lo + (((u - lo) % B) + B) % B;
      for (let i = 0; i < n; i++) {
        const [a, b, c, d] = seeds[i], k = fl.drift[0] + (fl.drift[1] - fl.drift[0]) * d;
        const x = wrap(a * 997 + ws.dx * ws.speed * k * t + 0.25 * Math.sin(t * 2.3 + i * 3), cx), z = wrap(b * 991 + ws.dz * ws.speed * k * t, cz);
        const y = heightAt(x, z) + fl.y[0] + (fl.y[1] - fl.y[0]) * c + 0.3 * Math.sin(t * 1.7 + i);
        const ex = Math.min(x - cx, cx + B - x, z - cz, cz + B - z) / 3; // soft at the box's edges
        const camD = Math.hypot(x - cam.x, y - cam.y, z - cam.z);
        let alpha = strength * Math.min(1, Math.max(0, ex)) * fadeNear(camD, [1.5, 4]) * fadeNear(Math.hypot(x - ball.x, y - ball.y, z - ball.z), fl.ballFade);
        if (from && to) alpha *= fadeNear(segDist(x, z, from.x, from.z, to.x, to.z), fl.lineFade);
        fluff.set(i, x, y, z, kind.size, alpha);
      }
      fluff.show(n); fluffShown = n;
    }
    // wind lines: each lives WL.life s, born at a fresh spot in the view ahead of the camera, sliding downwind, faint in and out
    if (wisps) {
      const n = Math.min(WL.max, wispCount(ws.speed, ws.w, on.wispShare));
      const len = WL.len0 + WL.lenK * ws.speed, peak = on.wisps * (WL.alpha[0] + WL.alpha[1] * ws.w);
      for (let i = 0; i < n; i++) {
        const ph = rnd(i) * WL.life, age = (t + ph) % WL.life, cyc = Math.floor((t + ph) / WL.life), sd = i * 13 + cyc * 7;
        const k = WL.drift[0] + (WL.drift[1] - WL.drift[0]) * rnd(sd + 3), d = WL.near + (WL.far - WL.near) * rnd(sd + 1), lat = (rnd(sd) - 0.5) * 2 * WL.spread * d;
        const x0 = cam.x + fwd.x * d - fwd.z * lat, z0 = cam.z + fwd.z * d + fwd.x * lat;
        const x = x0 + ws.dx * ws.speed * k * age, z = z0 + ws.dz * ws.speed * k * age, y = heightAt(x0, z0) + WL.y[0] + (WL.y[1] - WL.y[0]) * rnd(sd + 2);
        const mx = x - ws.dx * len / 2, mz = z - ws.dz * len / 2; // its middle
        let alpha = peak * Math.sin(Math.PI * age / WL.life) * fadeNear(Math.hypot(mx - cam.x, y - cam.y, mz - cam.z), [2, 5]);
        alpha *= Math.min(fadeNear(Math.hypot(x - ball.x, y - ball.y, z - ball.z), fl.ballFade), fadeNear(Math.hypot(mx - ball.x, y - ball.y, mz - ball.z), fl.ballFade));
        if (from && to) alpha *= Math.min(fadeNear(segDist(x, z, from.x, from.z, to.x, to.z), fl.lineFade), fadeNear(segDist(mx, mz, from.x, from.z, to.x, to.z), fl.lineFade));
        wisps.set(i, x, y, z, alpha, ws.dx, ws.dz, len, i * 2.1);
      }
      wisps.show(n); wispsShown = n;
      wisps.mat.uniforms.uTime.value = t;
      wisps.mat.uniforms.uPxM.value = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) / Math.max(1, globalThis.innerHeight || 844); // CSS px: the ~1.2 px floor
    }
    // butterflies: a slow wander round their spot, 3 quick beats then a glide; hidden in wind ≥ 6 m/s or near the ball
    if (flies) {
      const B = L.butterfly, fly = butterfliesFly(windState(wind, TUNE).speed) /* the hole's real wind (QA #264), never WIND_PREVIEW */, sp = B.span / 2;
      flies.mesh.visible = fly;
      if (fly) flies.spots.forEach((s, k) => {
        const a = t * 0.6 + s.ph, wd = s.near ? B.tee.wander : B.wander, x = s.x + Math.sin(a) * wd, z = s.z + Math.cos(a * 0.7) * wd * 0.8;
        const y = heightAt(x, z) + B.y[0] + (B.y[1] - B.y[0]) * (0.5 + 0.5 * Math.sin(t * 1.3 + s.ph));
        const hide = Math.hypot(x - ball.x, z - ball.z) < B.ballClear ? 0 : 1;
        const head = Math.atan2(Math.cos(a) * B.wander, -Math.sin(a * 0.7) * 0.7 * B.wander * 0.8); // along its path
        const cyc = (t + s.ph) % 1.2, flap = cyc < 0.75 ? 0.15 + 0.75 * (0.5 + 0.5 * Math.sin(cyc / 0.25 * Math.PI * 2)) : 0.5;
        q.setFromAxisAngle(up, head);
        for (const side of [1, -1]) {
          qa.setFromAxisAngle(fz, flap * 1.1);
          m4.compose(v.set(x, y, z), qb.copy(q).multiply(qa), sc.set(side * sp * hide, sp * hide, sp * hide)); // a left wing: mirrored by the scale
          flies.mesh.setMatrixAt(k * 2 + (side > 0 ? 0 : 1), m4);
        }
      });
      flies.mesh.instanceMatrix.needsUpdate = true;
    }
    // birds: a flock crossing far away, high, sideways across the view
    if (birds) {
      const B = L.birds;
      if (birds.start < 0 && t >= birds.next) { birds.start = t; birds.fwd.copy(fwd); birds.side.set(-fwd.z, 0, fwd.x); birds.at.copy(cam); }
      const u = birds.start < 0 ? -1 : (t - birds.start) / B.cross;
      birds.mesh.visible = u >= 0 && u < 1;
      if (u >= 1) { birds.start = -1; birds.next = t + B.every[0] + rng() * B.every[1]; }
      if (birds.mesh.visible) {
        const head = Math.atan2(birds.side.x, birds.side.z);
        for (let k = 0; k < B.count; k++) {
          const f = Math.sin(t * 7 + k * 0.7) * 0.6;
          const p = v.copy(birds.at).addScaledVector(birds.fwd, B.dist + k * 1.5).addScaledVector(birds.side, -B.dist * 0.45 + B.dist * 0.9 * u - k * 2.2);
          p.y = birds.at.y + B.up + k * 0.8 * (k % 2 ? 1 : -0.6);
          for (const side of [1, -1]) {
            q.setFromAxisAngle(up, head - Math.PI / 2).multiply(qa.setFromAxisAngle(fz, f * side));
            m4.compose(p, q, sc.set(side, 1, 1));
            birds.mesh.setMatrixAt(k * 2 + (side > 0 ? 0 : 1), m4);
          }
        }
        birds.mesh.instanceMatrix.needsUpdate = true;
      }
    }
    // smoke: soft puffs rising, growing, fading, leaning downwind
    if (smoke) {
      const S = L.smoke;
      for (let i = 0; i < S.puffs; i++) {
        const k = (t / S.life + i / S.puffs) % 1, rise = k * S.rise * smoke.k, drift = k * (1 + ws.speed * 0.6) * smoke.k;
        smoke.set(i, smoke.top.x + ws.dx * drift + Math.sin(k * 3 + i) * 0.3, smoke.top.y + rise, smoke.top.z + ws.dz * drift,
          (S.size[0] + (S.size[1] - S.size[0]) * k) * smoke.k, S.alpha * Math.sin(Math.PI * Math.min(1, k * 1.4)));
      }
      smoke.show(S.puffs);
    }
  }
  // For tools / tests (window.__golf.motion()): what is on and drawn
  const stats = () => ({ on: { ...on }, fluff: fluffShown, wisps: wispsShown,  butterflies: flies ? flies.spots.length : 0, butterfliesVisible: !!flies?.mesh.visible, birds: !!birds, smoke: !!smoke, clouds: !!clouds, wind: U.wind.value.toArray(), gust: U.gust.value.w });
  return { update, flagLook: () => flag, stats };
}
