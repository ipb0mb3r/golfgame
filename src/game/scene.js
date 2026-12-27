// Renderer, lights, sky, the terrain mesh (built from the hole's heightAt) and the scenery.
import * as THREE from 'three';
import { createRng } from '../core/rng.js';
import { TUNE, BIG_PROPS } from '../core/config.js';
import { buildTerrainMesh } from '../core/terrainMesh.js';
import { detailTexture, MASK_AMOUNT, GRID } from '../core/ground.js';
import { GROUND_LOOK } from '../core/config.js';
import { sceneLight, holeTreeLooks, pieceColours } from '../core/biome.js';
import { LIBRARY } from '../biomes/library.js';
import { backdropScale, cloudPuffs, ridgeLayer, hornRange, mixHex } from '../core/backdrop.js';
import { SKY_LOOK, HORN_PEAKS_LOOK, HAZE_HILLS_LOOK, OCEAN_LOOK, TREE_VARIETY } from '../core/config.js';
import { treeParts, sceneryTree, treeColours, canopyAspect, canopyDrawRy } from '../core/trees.js';
import { addSmallProps } from './smallProps.js';
import { addBigProps } from './bigProps.js';
import { addCableway } from './cableway.js';
import { addNaturals } from './naturals.js';
import { naturalOf } from '../core/naturals.js';
import { stoneEdges } from '../core/rocks.js';
import { addFences } from './fences.js';
import { sceneLayout, gradientSceneryPicks } from '../core/sceneLayout.js';
import { addEventProps } from './eventProps.js';
import { terrainLod, sceneryTreeKept } from '../core/quality.js';
import { waterSurface, waterColours } from '../core/water.js';
import { WATER_LOOK } from '../core/config.js';
import { hazeFog } from '../core/cozy.js';
import { COZY_LOOK, MOTION_LOOK } from '../core/config.js';
import { propShadow } from '../core/bigProps.js';
import { fenceShadows } from '../core/fences.js';
import { horizonTurn, turned, landColour } from '../core/lookPreview.js';

// Quality (Gate A C4): ?tune=DPR_CAP:1 renders fewer pixels, ?tune=ANTIALIAS:0 turns MSAA off.
// L4: antialias = MSAA on or off (main.js: core/quality.js msaaAt for the rung the Graphics setting or ?quality= forces);
// main.js sets each hole's pixel ratio from its quality rung (dprCapAt).
// Throws when WebGL isn't available (main.js shows a plain message, Gate A C2).
export function createRenderer(canvas, antialias = TUNE.ANTIALIAS >= 0.5) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias });
  renderer.localClippingEnabled = true; // X72: a rock is cut away, not faded (naturals.js)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, TUNE.DPR_CAP));
  return renderer;
}

// Free everything a hole's scene holds on the GPU (Gate A A2): geometries, materials, their
// textures, instanced meshes. Shared objects are freed once. The scene is empty afterwards.
// AP3: a model's geometry (userData.cached) belongs to the round's asset cache (assets.js), which frees it.
export function disposeScene(scene) {
  const done = new Set();
  const free = o => { if (o && !done.has(o)) { done.add(o); o.dispose(); } };
  scene.traverse(obj => {
    if (!obj.geometry?.userData.cached) free(obj.geometry);
    for (const m of [].concat(obj.material ?? [])) {
      for (const v of Object.values(m)) if (v && v.isTexture) free(v);
      free(m);
    }
    if (obj.isInstancedMesh) obj.dispose();
  });
  scene.clear();
}

// AP5: every colour and piece comes from the hole's biome set (DESIGN §8b): biome = the resolved set
// (src/biomes/), whose pieces are in src/biomes/library.js. `look(group, id)` = that piece's colours by
// slot (core/biome.js pieceColours). Fixed colours (the white flagpole and OB stakes, the debug outlines,
// the HUD's aim colours) never change with the biome.
const FIXED_WHITE = 0xffffff; // the OB stakes (the golf rule colour, library whiteStakes)

// obstacles = play.obstacles (core/obstacles.js colliders): drawn from exactly the shapes the ball hits (K5)
// models (AP3) = path → the loaded model geometry or null (assets.js cache.geometry): a model piece whose
// file is not there is drawn as its procedural fallback (library `fallback`).
// painted (AP6) = the painted ground (coursePainter.js paintGround): { canvas, mask, level, stripe, green }
// quality (L4) = { rung (core/quality.js, 0 = today's look), mesh (that rung's terrain mesh if already built, else null) }
// windU (CZL2) = the hole's shared wind uniforms (motion.js createWindUniforms), or null: the ground's grass gusts and
// the water shimmer read them; the sway and the clouds' drift are added after the build (motion.js createMotion)
export function buildScene(renderer, hole, terrain, painted, obstacles, biome, models = () => null, quality = { rung: 0, mesh: null }, windU = null) {
  const sc = hole.scenery, map = hole.map, P = biome.palette, look = pieceColours(biome, LIBRARY);
  const shapeOf = pieceShape(models);
  let ramp = null; const toon = () => (ramp ??= toonRamp()); // AP7a: the gradient trees' toon ramp, made only when one is drawn
  const { heightAt } = terrain;
  const scene = new THREE.Scene();
  // CZL1 (SPEC §1.4): the distance fog (and the sky dome's horizon band, which fades to it) warmed toward the set's
  // haze colour by HAZE (core/cozy.js hazeFog; COZY:0 = the set's own fog)
  const skyLook = look('skies', biome.sky), sky = { ...skyLook, fog: typeof skyLook.fog === 'string' ? hazeFog(skyLook.fog, biome.id, TUNE) : skyLook.fog };
  // AP6a: the ocean backdrop draws the shore (core/backdrop.js oceanShore): the DRAWN ground beyond OB on the
  // sea side(s) slopes under the sea; heightAt (physics) is never changed.
  const layout = sceneLayout(hole, terrain, biome), shore = layout.shore;
  // AP7e: with the ocean the big props, fences and event props stand on the DRAWN ground, which slopes under the
  // sea beyond the beach top
  const drawnY = shore ? (x, z) => (shore.outward(x, z) > 0 ? shore.drawnY(x, z) : heightAt(x, z)) : heightAt;
  // L2: the scene-building context, the one argument every add* helper below (and in smallProps.js, bigProps.js,
  // fences.js, eventProps.js) takes first. Plain data, built once per hole, nothing hidden:
  //   scene, hole, sc (hole.scenery), terrain (core/terrain.js), heightAt (the physics ground), drawnY (the drawn
  //   ground, see above), biome (the resolved set), P (its palette), look(group, id) (the piece's colours by slot),
  //   toon() (the scene's 3-band toon ramp, made on first use), shapeOf (AP3: a piece's model or procedural shape),
  //   shore (AP6a: the ocean's shore, or null), rung (L4: the quality rung the hole is drawn at)
  const ctx = { scene, hole, sc, terrain, heightAt, drawnY, biome, P, look, toon, shapeOf, shore, rung: quality.rung, windU };
  scene.background = new THREE.Color(sky.sky);
  scene.fog = new THREE.Fog(sky.fog, sc.fog[0], sc.fog[1]);
  const camera = new THREE.PerspectiveCamera(55, 1, 0.05, sc.cameraFar);

  // the light colours from the palette; strength and direction from the set's `light`, else the hole's
  const light = sceneLight(biome, sc);
  scene.add(new THREE.HemisphereLight(P.ambient, P.shadow, light.hemi));
  const sun = new THREE.DirectionalLight(P.sun, light.sun);
  sun.position.set(...light.sunPos);
  scene.add(sun);

  // Far-away flat ground under everything. K13: it sits below the lowest point of the terrain mesh
  // (validateHole checks it), so it never pokes through a hollow and hides the course or the ball.
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(sc.ground.size, sc.ground.size), new THREE.MeshLambertMaterial({ color: landColour(biome) ?? P.farGround }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = shore ? shore.groundY : sc.ground.y; ground.name = 'far ground';
  scene.add(ground);

  // The terrain: tiles whose heights come from heightAt, 1 m cells around the play area and coarser
  // far away (AP1b, core/terrainMesh.js), with the painted course on it. One geometry, one draw call.
  {
    const m = quality.mesh ?? buildTerrainMesh(hole, terrain, terrainLod(quality.rung)); // L4: the rung's detail away from the play area
    const tint = shore ? lowerShore(m, shore, P) : null;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(m.positions, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(m.normals, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(m.uvs, 2));
    geo.setIndex(new THREE.BufferAttribute(m.index, 1));
    if (tint) geo.setAttribute('shoreTint', new THREE.BufferAttribute(tint, 4));
    const tex = new THREE.CanvasTexture(painted.canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    tex.userData.courseMap = true; // AP1: the perf overlay shows this one apart ("map (AP6)"), unrated until AP6
    const mat = new THREE.MeshLambertMaterial({ map: tex });
    groundMaterial(mat, renderer, painted, P, tint, windU?.on.gusts > 0 ? windU.gust : null);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = 'terrain'; // AP0: names only label the draw-call breakdown (window.__golf.perfBreakdown)
    scene.add(mesh);
  }

  // X43 (DESIGN §8b "The water surface"): the see-through surface over every water area (it replaced the old opaque
  // pond surface, X42)
  const water = addWaterSurface(ctx);

  // Tee markers and the white out-of-bounds stakes: one instanced draw call each (AP1)
  {
    const pose = new THREE.Object3D(), tees = [];
    const marker = shapeOf('furniture', biome.furniture.teeMarkers, FURNITURE, TEE_MARKER_SIZE); // AP3: a model or the procedural ball
    for (const sx of [-2.6, 2.6]) {
      pose.position.set(hole.tee.x + sx, heightAt(hole.tee.x + sx, hole.tee.z - 1.2) + TEE_MARKER_SIZE / 2, hole.tee.z - 1.2);
      tees.push(matrixOf(pose).multiply(marker.fit));
    }
    scene.add(instanced(marker.geometry, new THREE.MeshLambertMaterial({ color: look('furniture', marker.id).marker }), tees, `tee markers (instanced${marker.model ? ', model' : ''})`));
    const st = sc.stakes, stakes = [];
    for (let z = st.z0; z > st.z1; z -= st.step) for (const sx of st.xs ?? [-st.x, st.x]) {
      pose.position.set(sx, heightAt(sx, z) + 0.5, z);
      stakes.push(matrixOf(pose));
    }
    scene.add(instanced(new THREE.CylinderGeometry(0.05, 0.05, 1, 6), new THREE.MeshLambertMaterial({ color: FIXED_WHITE }), stakes, 'OB stakes (instanced)'));
  }
  // GB8: where the big props, fences, event props, scenery trees and small props go is core/sceneLayout.js (the
  // node --test triangle estimate, core/triEstimate.js, counts the same spots)
  const { bigList, towers, bigClipped, eventAsked, fenceAsked, trees, smallKeep: keep } = layout;
  if (bigClipped.length) console.info(`Pocket Links: BIG_PROP_SCALE ${TUNE.BIG_PROP_SCALE} would put ${bigClipped.length} big prop(s) of ${hole.id} (${bigClipped.map(p => p.id).join(', ')}) too close to the course (OB + ${BIG_PROPS.obClear} m, or the real OB edge for a wall or gate), so they are not drawn.`);
  addTrees(ctx, trees);
  const colliderOutlines = addObstacles(ctx, obstacles);
  const naturals = addNaturals(ctx, obstacles); // VP2: the great oak, the stump and the log
  addBackdrop(ctx, look('backdrops', biome.backdrop), sky);
  const smallProps = addSmallProps(ctx, keep);
  // AP7e: the hand-placed big props (looks only), the hole's own plus the dev overlay with ?biome=test-big-props
  // (on ctx.drawnY, the drawn ground)
  const bigProps = addBigProps(ctx, bigList);
  // MP1: the cables and cabins between the cableway's towers (the last of bigList), looks only
  const cableway = addCableway(ctx, towers.length ? bigProps.drawn.slice(-towers.length) : [], layout.cableway);
  // AP7f / AP7g: the fences (one merged mesh per look) and the event props (one instanced draw call per piece), looks only
  const fences = addFences(ctx, fenceAsked, TUNE.FENCE_SCALE);
  const eventProps = addEventProps(ctx, eventAsked);
  // CZL1 (SPEC §1.5): what gets a painted soft shadow besides the trees in play: the scenery trees drawn at this rung,
  // the big props (cows too, where they stand at load) and some small props ([{ x, z, r }], coursePainter.js paintMoreShadows)
  const SH = COZY_LOOK.shadow, keptTree = sceneryTreeKept(quality.rung, sc.stakes);
  const shadowThings = [
    ...trees.spots.filter(([x, z]) => keptTree(x, z)).map(([x, z, s]) => ({ x, z, r: SH.sceneryR * s })),
    ...(bigProps?.drawn ?? []).map(p => propShadow(p, SH.bigK)), // VP1: a long piece's is long and narrow
    ...fenceShadows(fences.drawn, TUNE.FENCE_SCALE, SH.bigK), // VP1: a stone wall's, along it
    ...(smallProps?.shadowThings ?? []),
  ];
  return { scene, camera, colliderOutlines, shore, smallProps, bigProps, cableway, fences, naturals, eventProps, water, shadowThings }; // X43: water (or null) follows the ball; AP6b: shore (or null) for the minimap's sea
}

// X43 (DESIGN §8b "The water surface"): one see-through mesh over every water area of the hole (core/water.js:
// flat at a pond's level, just over a creek's bed, fading out softly onto the bank at the edge), so the painted bed and
// its deep-to-light gradient show through. On it, a stylized caustic web (owner 2026-11-23, "a sunny swimming pool
// seen from above"): thin near-white wavy lines (core/water.js waterColours) round irregular cells, see-through
// between them, two layers drifting past each other; a coarser web where the cells get small on screen (far water),
// faded only in the fog and near the ball. No depth written;
// drawn first of the see-through things (WATER_LOOK.renderOrder). Returns { update(ballPos) } (or null: no water).
// ctx = buildScene's scene-building context (scene, hole, terrain, P)
function addWaterSurface({ scene, hole, terrain, P, windU }) {
  const w = waterSurface(hole, terrain);
  if (!w) return null;
  const L = WATER_LOOK, c = waterColours(P), SH = MOTION_LOOK.shimmer;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(w.positions, 3));
  geo.setAttribute('shore', new THREE.BufferAttribute(w.shore, 1));
  geo.setIndex(new THREE.BufferAttribute(w.index, 1));
  geo.computeBoundingSphere();
  const mat = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
      uLine: { value: new THREE.Color(c.line) }, uLines: { value: TUNE.WATER_LINES }, uCell: { value: TUNE.WATER_CELL },
      uWidth: { value: new THREE.Vector2(L.line[1] * TUNE.WATER_WIDTH, TUNE.WATER_LINE_PX) }, uTint: { value: TUNE.WATER_TINT }, uLayer2: { value: new THREE.Vector3(...L.layer2) },
      uWander: { value: new THREE.Vector2(...L.wander) }, uWarp: { value: new THREE.Vector2(...L.warp) }, uRound: { value: L.round },
      uLod: { value: new THREE.Vector4(...L.coarse, ...L.cellPx) }, uDim: { value: new THREE.Vector2(...L.dim) }, uEdge: { value: new THREE.Vector2(...L.edge) },
      uBall: { value: new THREE.Vector3(0, -1e4, 0) }, uBallClear: { value: new THREE.Vector2(...L.ballClear) },
      uTime: { value: 0 }, uDpr: { value: 1 },
      uShimmer: { value: new THREE.Vector4(windU?.on.shimmer ?? 0, SH.cell, SH.speed, SH.twinkle) }, uShimmerK: { value: new THREE.Vector2(SH.size, SH.gain) },
    }]),
    defines: windU?.on.shimmer > 0 ? { WATER_SHIMMER: 1 } : {}, // CZL2: the sparkles' code only when they are on
    vertexShader: WATER_VERT, fragmentShader: WATER_FRAG,
    transparent: true, depthWrite: false, fog: true,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'water surface'; mesh.renderOrder = L.renderOrder;
  mesh.visible = TUNE.WATER_LINES > 0 || TUNE.WATER_TINT > 0; // 0 = no web: nothing left to draw (the bed and the soft edge are the ground's)
  const speed = TUNE.WATER_SPEED;
  mesh.onBeforeRender = renderer => { // the screen sizes (linePx, cellPx, dim) are CSS pixels: × the canvas's pixel ratio
    mat.uniforms.uTime.value = (performance.now() / 1000 * speed) % 3600;
    mat.uniforms.uDpr.value = renderer.getPixelRatio();
  };
  scene.add(mesh);
  return { mesh, update(ball) { mat.uniforms.uBall.value.set(ball.x, ball.y, ball.z); } };
}
const WATER_VERT = /* glsl */ `
attribute float shore;
varying vec3 vWorld;
varying float vShore;
#include <fog_pars_vertex>
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorld = wp.xyz;
  vShore = shore;
  vec4 mvPosition = viewMatrix * wp;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
// The web: for each pixel, the distance to the nearest border of a Voronoi cell (two passes, the cells' points
// wander slowly), on a gently sine-bent plane so the lines are wavy; a line where that distance is under half the
// line width: a share of the cell close up, never under linePx screen pixels (the distance's own screen derivative,
// so the line is ~2 px and antialiased at any distance). Where the main cells get small on screen, a coarser web
// takes over (uLod), so far water keeps a calm pattern; it fades out only in the fog. WebGL2 (three r187): the
// derivatives are built in.
const WATER_FRAG = /* glsl */ `
uniform vec3 uLine, uLayer2, uBall;
uniform vec4 uShimmer; uniform vec2 uShimmerK;
uniform vec4 uLod;
uniform float uLines, uCell, uTime, uRound, uDpr, uTint;
uniform vec2 uWidth, uWander, uWarp, uEdge, uBallClear, uDim;
varying vec3 vWorld;
varying float vShore;
#include <fog_pars_fragment>
vec2 waterHash(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return fract(sin(p) * 43758.5453);
}
vec2 waterPoint(vec2 c, float t) { return 0.5 + uWander.x * sin(t * uWander.y + 6.2831 * waterHash(c)); }
float waterBorder(vec2 x, float t) { // distance (in cells) to the nearest cell border
  vec2 n = floor(x), f = x - n, mr = vec2(0.0), mg = vec2(0.0);
  float md = 8.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 g = vec2(float(i), float(j)), r = g + waterPoint(n + g, t) - f;
    float d = dot(r, r);
    if (d < md) { md = d; mr = r; mg = g; }
  }
  md = 8.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 g = mg + vec2(float(i), float(j)), r = g + waterPoint(n + g, t) - f;
    vec2 e = r - mr;
    if (dot(e, e) > 1e-5) { // smooth minimum: the cells' corners round off, the lines thicken where they meet
      float d = dot(0.5 * (mr + r), normalize(e)), h = clamp(0.5 + 0.5 * (d - md) / uRound, 0.0, 1.0);
      md = mix(d, md, h) - uRound * h * (1.0 - h);
    }
  }
  return max(md, 0.0);
}
// 0..1 line coverage, p in m; mpp = m per pixel along the most squashed screen direction (caps a derivative spike)
float waterWeb(vec2 p, float cell, float t, float mpp) {
  vec2 x = p / cell;
  x += uWarp.x * sin(x.yx * uWarp.y + vec2(0.7, 1.3) * t * 0.5);
  float d = waterBorder(x, t) * cell;                                      // m
  float px = clamp(length(vec2(dFdx(d), dFdy(d))), 1e-4, mpp);            // m per pixel across this line
  float half_ = max(0.5 * uWidth.x * cell, 0.5 * uWidth.y * uDpr * px);
  return 1.0 - smoothstep(half_ - 0.6 * px, half_ + 0.6 * px, d);
}
float waterShown(float cellPx) { // a web's weight by its cells' size on screen (CSS px): gone .. full, dimmer while small
  return smoothstep(uLod.z, uLod.w, cellPx) * mix(uDim.x, 1.0, smoothstep(uLod.w, uDim.y, cellPx));
}
void main() {
  float edge = smoothstep(-uEdge.x, uEdge.y, vShore); // the soft shore: 0 on the bank, 1 inside the water
  float ball = smoothstep(uBallClear.x, uBallClear.y, length(vWorld - uBall)); // the white ball stays clear
  // m per pixel: along the most squashed screen direction (caps the lines' derivative) and on average (the cells'
  // size on screen: at a grazing angle the cells are flat but their lines across the view still read)
  float mx = length(dFdx(vWorld.xz)), my = length(dFdy(vWorld.xz));
  float mpp = max(max(mx, my), 1e-4), cssM = max(sqrt(mx * my), 1e-4) * uDpr;
  float px0 = uCell / cssM, coarse = uCell * uLod.x;
  float near = smoothstep(uLod.z, uLod.w, px0);    // the main web, handing over to the coarse one
  vec2 drift = vec2(0.6, 0.8) * uLayer2.z * uTime; // no branch around the webs: the derivatives need every pixel
  float a0 = max(waterWeb(vWorld.xz, uCell, uTime, mpp), uLayer2.y * waterWeb(vWorld.xz + drift, uCell * uLayer2.x, uTime * 1.3 + 17.0, mpp));
  float a1 = uLod.y * waterWeb(vWorld.xz, coarse, uTime * 0.5 + 5.0, mpp);
  float a = max(a0 * waterShown(px0), a1 * (1.0 - near) * waterShown(coarse / cssM));
  float web = a * uLines * ball;
  #ifdef WATER_SHIMMER
    // CZL2: small sparkles sliding with the water and twinkling (one per cell, at a seeded spot), clear of the ball
    vec2 sq = vWorld.xz / uShimmer.y + vec2(0.7, 0.4) * uShimmer.z * uTime;
    vec2 sc = floor(sq), sh = waterHash(sc + 31.0);
    float sd = length(fract(sq) - 0.5 - (sh - 0.5) * 0.6) * uShimmer.y;           // m to the cell's sparkle
    float sr = max(uShimmerK.x, 1.5 * fwidth(sd));                                 // never thinner than ~1.5 px
    float tw = pow(max(0.0, sin(uTime * uShimmer.w + 6.2831 * sh.x)), 6.0);
    web = max(web, (1.0 - smoothstep(0.0, sr, sd)) * tw * uShimmer.x * uShimmerK.y * ball);
  #endif
  gl_FragColor = vec4(uLine, clamp(max(web, uTint) * edge, 0.0, 1.0)); // the web, over an even faint sheen
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
  #ifdef USE_FOG
    gl_FragColor.a *= 1.0 - fogFactor; // the web is gone only in the fog / at the horizon
  #endif
}`;

// AP1 (fewer draw calls): every repeated object is one InstancedMesh (one draw call for all of them),
// with one geometry and one material. `matrices` = the instances' local matrices (matrixOf below),
// `colors` (optional) = a THREE.Color per instance, multiplied with the material's colour.
function instanced(geo, mat, matrices, name, colors = null) {
  const m = new THREE.InstancedMesh(geo, mat, matrices.length);
  matrices.forEach((x, i) => m.setMatrixAt(i, x));
  if (colors) colors.forEach((c, i) => m.setColorAt(i, c));
  m.name = name; // AP0: names only label the draw-call breakdown (window.__golf.perfBreakdown)
  return m;
}
// The matrix a mesh with this position / rotation / scale would have (so an instance sits exactly
// where the separate mesh used to)
const matrixOf = o => { o.updateMatrix(); return o.matrix.clone(); };
// AP1: many copies of one line geometry, each moved by its matrix, baked into ONE LineSegments
// (debug collider outlines: one draw call per kind instead of one per collider)
function bakedLines(geo, matrices, mat, name) {
  const src = geo.attributes.position, n = src.count, out = new Float32Array(n * 3 * matrices.length), v = new THREE.Vector3();
  matrices.forEach((m, k) => {
    for (let i = 0; i < n; i++) v.fromBufferAttribute(src, i).applyMatrix4(m).toArray(out, (k * n + i) * 3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(out, 3));
  const l = new THREE.LineSegments(g, mat);
  l.renderOrder = 10; l.name = name;
  return l;
}

// AP5: the game's builder for each library piece (src/biomes/library.js). Geometry only: the colours
// come from the biome set through the piece's slots. Adding a piece = a library entry + a builder here.
const ON_TREES = {
  roundTree: {
    trunk: () => { const g = new THREE.CylinderGeometry(1, 1, 1, 10); g.translate(0, 0.5, 0); return g; }, // unit: scaled to the collider
    canopy: () => new THREE.IcosahedronGeometry(1, 2), // unit sphere: scaled to the canopy ellipsoid
  },
};
const OFF_TREES = {
  coneTree: {
    trunk: () => { const g = new THREE.CylinderGeometry(0.25, 0.35, 3, 6); g.translate(0, 1.5, 0); return g; },
    canopy: () => { const g = new THREE.ConeGeometry(2.4, 6, 7); g.translate(0, 5.5, 0); return g; },
  },
};
const ROCKS = { roundBoulder: () => new THREE.IcosahedronGeometry(1, 2) };
const BACKDROPS = { roundHills: () => new THREE.SphereGeometry(1, 20, 12) };
const TEE_MARKER_SIZE = 0.28; // m: a tee marker's ball (and a model marker's largest side)
const FURNITURE = { ballMarkers: () => new THREE.SphereGeometry(TEE_MARKER_SIZE / 2, 12, 8) };
const builder = (table, id) => table[id] ?? (() => { throw new Error(`no builder for the library piece "${id}" (src/game/scene.js)`); })();

// AP3: the shape of a piece that may be a model (core/assets.js MODEL_PICKS). → { id (the piece drawn:
// its colours), geometry, fit (a matrix applied to each copy after its pose), model (true when from a file) }
// A model is centred and scaled so its largest side is `size` (the procedural piece's own size); its
// geometry belongs to the cache (never disposed with the hole). A model piece whose file did not load
// is drawn as its fallback, exactly as that procedural piece. `size` = the procedural piece's size in
// the copies' pose units (1 for unit pieces scaled by their collider, the marker's 0.28 m).
const pieceShape = models => (group, id, table, size) => {
  const piece = LIBRARY[group][id];
  const geometry = piece.model ? models(piece.model) : null;
  if (!geometry) {
    const use = piece.model ? piece.fallback : id;
    return { id: use, geometry: builder(table, use)(), fit: new THREE.Matrix4(), model: false };
  }
  const box = geometry.boundingBox, dim = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
  const k = size / Math.max(dim.x, dim.y, dim.z, 1e-6);
  return { id, geometry, fit: new THREE.Matrix4().makeScale(k, k, k).multiply(new THREE.Matrix4().makeTranslation(-c.x, -c.y, -c.z)), model: true };
};

// A piece's per-copy shade (library `shade`), drawn from r in the same order as before AP5.
// 'around': the copy's colour, spread around the slot colour (the material is white).
// 'multiply': a colour the slot colour is multiplied by (the material has the slot colour).
// 'tint' (AP7a, gradient trees): the same draw as 'multiply'; the material is white and the copy's
// colour multiplies its painted vertex colours.
const hsl = { h: 0, s: 0, l: 0 };
function shadeOf(shade, slotColour, r, out) {
  if (shade.mode === 'around') {
    new THREE.Color(slotColour).getHSL(hsl);
    const h = hsl.h + (r() - 0.5) * shade.h; // (h before l: the order of the old code)
    return out.setHSL(h, hsl.s, hsl.l + (r() - 0.5) * shade.l);
  }
  const h = shade.h[0] + r() * shade.h[1];
  return out.setHSL(h, shade.s, shade.l[0] + r() * shade.l[1]);
}
// Its draws given back in order (gradientSceneryPicks drew them already)
const replay = draws => { let i = 0; return () => draws[i++]; };
const shadedMaterial = (shade, slotColour, opts = {}) => new THREE.MeshLambertMaterial({ color: shade.mode === 'around' ? 0xffffff : slotColour, ...opts });

// K5: the trees and boulders in play, from the same colliders the physics uses. A trunk mesh is the
// trunk cylinder (plus a bit below the ground), the leaves are the canopy ellipsoid, a boulder is its
// sphere. Returns a group of wireframe outlines of the colliders themselves (grown by nothing: the
// shapes as the data gives them), hidden until the debug overlay shows them.
// AP1: all trunks are one instanced draw call, all canopies another (each tree keeps its own shade of
// green as an instance colour), all boulders a third; the outlines are one draw call per kind.
// AP5: each tree's look is its `look` in the hole data (data = hole.obstacles) if the set has it, else a
// seeded pick from the set's onTrees (core/biome.js treeLooks): one trunk + one canopy draw call per
// look used. The boulders use the set's first rocks piece.
// ctx = buildScene's scene-building context (scene, hole, biome, look, shapeOf, toon)
function addObstacles({ scene, hole, biome, look, shapeOf, toon }, obstacles) {
  const data = hole.obstacles ?? [];
  const outlines = new THREE.Group();
  outlines.visible = false;
  if (!obstacles.length) { scene.add(outlines); return outlines; }
  const line = c => new THREE.LineBasicMaterial({ color: c, depthTest: false, transparent: true, opacity: 0.9 });
  const pose = new THREE.Object3D(), r = createRng(77), rg = createRng(TREE_VARIETY.seed);
  const rocks = [], trunkLines = [], leafLines = [], rockLines = [], logCyls = [], logEnds = [], stoneLines = [];
  const trees = obstacles.filter(o => o.type === 'tree');
  const looks = new Map(holeTreeLooks(trees, data, biome.onTrees).map((id, k) => [trees[k], id])); // core/biome.js, the minimap uses the same
  const byLook = new Map(); // look id → { colours, trunks, leaves, leafColors }
  const SINK = 0.5; // m of trunk drawn below the ground, so it never floats on a slope
  // One pose: position, rotation, scale → its matrix (rotation reset each time)
  const at = (x, y, z, sx, sy, sz, rx = 0, ry = 0) => {
    pose.position.set(x, y, z); pose.rotation.set(rx, ry, 0); pose.scale.set(sx, sy, sz);
    return matrixOf(pose);
  };
  for (const o of obstacles) { // in the data's order, so the random shades and turns are the same as before
    if (naturalOf(data[o.i])) { // VP2: drawn by naturals.js; no random draw here, so the others look as they would without it
      const bar = (q, ends) => {
        const d = new THREE.Vector3().subVectors(q.b, q.a), L = d.length();
        logCyls.push(new THREE.Matrix4().compose(new THREE.Vector3().copy(q.a), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(q.r, L, q.r)));
        if (ends) for (const v of [q.a, q.b]) logEnds.push(at(v.x, v.y, v.z, q.r, q.r, q.r));
      };
      if (o.type === 'rock') { for (const s of o.stones) stoneEdges(s, stoneLines); continue; } // MP2
      if (o.type === 'log') bar(o, false); else trunkLines.push(at(o.x, o.y0, o.z, o.r, o.top - o.y0, o.r));
      for (const q of o.roots ?? []) bar(q, true);
      if (o.canopy) leafLines.push(at(o.canopy.x, o.canopy.y, o.canopy.z, o.canopy.rx, o.canopy.ry, o.canopy.rx));
      continue;
    }
    if (o.type === 'tree') {
      // AP7b: a piece built per collider proportion (the round canopy's stacked lobes) gets one group per proportion
      const id = looks.get(o), aspect = LIBRARY.onTrees[id].gradient ? canopyAspect(id, o.canopy.rx, o.canopy.ry) : null, key = aspect ? `${id}@${aspect}` : id;
      if (!byLook.has(key)) byLook.set(key, { id, aspect, colours: look('onTrees', id), trunks: [], leaves: [], leafColors: [] });
      const g = byLook.get(key), h = o.top - o.y0 + SINK, c = o.canopy;
      if (LIBRARY.onTrees[id].gradient) { // AP7a: its own seeded stream, so today's pieces draw exactly as before
        const yaw = rg() * TAU, tint = shadeOf(LIBRARY.onTrees[id].shade, g.colours.canopy, rg, new THREE.Color());
        g.trunks.push(posed(o.x, o.y0 - SINK, o.z, o.r, h, o.r, yaw, 0, 0));
        // (AP7b: a palm in a collider its rule rejects is drawn at the spec's flat proportion, core/trees.js canopyDrawRy)
        g.leaves.push(posed(c.x, c.y, c.z, c.rx, canopyDrawRy(id, c.rx, c.ry), c.rx, yaw + rg() * 0.8, rg() * TAU, rg() * TREE_VARIETY.canopyLean));
        g.leafColors.push(tint);
        trunkLines.push(at(o.x, o.y0, o.z, o.r, o.top - o.y0, o.r));
        leafLines.push(at(c.x, c.y, c.z, c.rx, c.ry, c.rx));
        continue;
      }
      g.trunks.push(at(o.x, o.y0 - SINK, o.z, o.r, h, o.r));
      g.leafColors.push(shadeOf(LIBRARY.onTrees[id].shade, g.colours.canopy, r, new THREE.Color()));
      g.leaves.push(at(c.x, c.y, c.z, c.rx, c.ry, c.rx, 0, r() * 6.28));
      trunkLines.push(at(o.x, o.y0, o.z, o.r, o.top - o.y0, o.r));
      leafLines.push(at(c.x, c.y, c.z, c.rx, c.ry, c.rx));
    } else {
      rocks.push(at(o.x, o.y, o.z, o.r, o.r, o.r, r() * 6.28, r() * 6.28));
      rockLines.push(at(o.x, o.y, o.z, o.r, o.r, o.r));
    }
  }
  const several = byLook.size > 1; // the names say which look only when there are several
  const aspects = new Set([...byLook.values()].filter(g => g.aspect).map(g => g.aspect)).size > 1;
  for (const { id, aspect, ...g } of byLook.values()) {
    const tag = several ? `, ${id}${aspects && aspect ? ` ×${aspect}` : ''}` : '';
    if (LIBRARY.onTrees[id].gradient) { // AP7a: toon, painted per vertex (core/trees.js)
      const parts = treeParts(id, aspect), ramp = toon();
      scene.add(instanced(treeGeometry(parts.trunk, g.colours, true), toonTreeMaterial(ramp), g.trunks, `tree trunks (in play, toon, instanced${tag})`, g.leafColors));
      scene.add(swaying(instanced(treeGeometry(parts.canopy, g.colours, false), toonTreeMaterial(ramp, parts.doubleSide), g.leaves, `tree canopies (in play, toon, instanced${tag})`, g.leafColors), undefined, true));
      continue;
    }
    const b = builder(ON_TREES, id);
    scene.add(instanced(b.trunk(), new THREE.MeshLambertMaterial({ color: g.colours.trunk }), g.trunks, `tree trunks (in play, instanced${tag})`));
    scene.add(swaying(instanced(b.canopy(), shadedMaterial(LIBRARY.onTrees[id].shade, g.colours.canopy, { flatShading: true }), g.leaves, `tree canopies (in play, instanced${tag})`, g.leafColors), undefined, true));
  }
  if (rocks.length) {
    // AP3: a model boulder is fitted to the unit sphere's box (largest side 2), scaled by the collider like the procedural one
    const rock = shapeOf('rocks', biome.rocks[0], ROCKS, 2);
    scene.add(instanced(rock.geometry, new THREE.MeshLambertMaterial({ color: look('rocks', rock.id).body, flatShading: true }), rocks.map(m => m.multiply(rock.fit)), `boulders (instanced${rock.model ? ', model' : ''})`));
  }
  // the debug outlines are always the collider shapes (a unit cylinder and sphere), whatever the look
  const outlineCyl = new THREE.CylinderGeometry(1, 1, 1, 10); outlineCyl.translate(0, 0.5, 0);
  const wireCyl = new THREE.WireframeGeometry(outlineCyl), ball = new THREE.SphereGeometry(1, 16, 10), wireBall = new THREE.WireframeGeometry(ball);
  if (trunkLines.length) outlines.add(bakedLines(wireCyl, trunkLines, line(0xff4040), 'collider outlines: trunks (debug)'));
  if (logCyls.length) outlines.add(bakedLines(wireCyl, logCyls, line(0xff4040), 'collider outlines: logs and roots (debug)'));
  if (logEnds.length) outlines.add(bakedLines(wireBall, logEnds, line(0xff4040), 'collider outlines: root ends (debug)'));
  if (leafLines.length) outlines.add(bakedLines(wireBall, leafLines, line(0xffe040), 'collider outlines: leaves (debug)'));
  if (rockLines.length) outlines.add(bakedLines(wireBall, rockLines, line(0x40e0ff), 'collider outlines: boulders (debug)'));
  if (stoneLines.length) {
    const g = new THREE.BufferGeometry(), m = new THREE.LineSegments(g, line(0x40e0ff));
    g.setAttribute('position', new THREE.Float32BufferAttribute(stoneLines, 3));
    m.name = 'collider outlines: rocks (debug)'; outlines.add(m);
  }
  outlineCyl.dispose(); wireCyl.dispose(); ball.dispose(); wireBall.dispose(); // only copied from, never drawn
  scene.add(outlines);
  return outlines;
}

// Decoration trees (instanced so hundreds are cheap), standing on the ground. K8: only outside the
// OB line; every tree in play is an obstacle in the hole data (drawn by addObstacles).
// AP5: the look is the set's first offTrees piece (more looks: later).
// AP7d: returns the spots (x, z, size), so the small props keep clear of the trunks.
// AP7e: freeOfBig(x, z) (or null) = no big prop's footprint there; the spots are dropped after they are all drawn,
// so the other trees keep their places.
// ctx = buildScene's scene-building context (scene, sc: its trees and stakes, heightAt, biome, look, toon)
// L4: a quality rung may leave out some trees far beyond OB (core/quality.js sceneryTreeKept); every spot still makes
// its random draws, so the trees that stay look exactly as on rung 0.
function addTrees(ctx, { spots, rng: r }) {
  const { scene, sc: { trees: t, stakes }, heightAt, biome, look, rung } = ctx;
  const kept = sceneryTreeKept(rung, stakes);
  if (LIBRARY.offTrees[biome.offTrees[0]].gradient) { gradientScenery(ctx, spots, kept); return; }
  const id = biome.offTrees[0], b = builder(OFF_TREES, id), colours = look('offTrees', id), shade = LIBRARY.offTrees[id].shade;
  const n = spots.filter(([x, z]) => kept(x, z)).length;
  const trunks = new THREE.InstancedMesh(b.trunk(), new THREE.MeshLambertMaterial({ color: colours.trunk }), n);
  const leaves = new THREE.InstancedMesh(b.canopy(), shadedMaterial(shade, colours.canopy, { flatShading: true }), n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s3 = new THREE.Vector3();
  const col = new THREE.Color(), up = new THREE.Vector3(0, 1, 0);
  let i = 0;
  for (const [x, z, s] of spots) {
    q.setFromAxisAngle(up, r() * 6.28);
    m.compose(v.set(x, heightAt(x, z) - t.sink, z), q, s3.set(s, s, s));
    shadeOf(shade, colours.canopy, r, col);
    if (!kept(x, z)) continue;
    trunks.setMatrixAt(i, m); leaves.setMatrixAt(i, m);
    leaves.setColorAt(i, col);
    i++;
  }
  trunks.name = 'scenery trees: trunks (instanced)'; leaves.name = 'scenery trees: leaves (instanced)';
  scene.add(trunks, swaying(leaves));
}
// CZL2: tag a mesh for the sway (motion.js createMotion bends it in its vertex shader; from = the local y where the bend
// starts, default the mesh's lowest point). Drawing only: the colliders never move.
// canopy: a canopy drawn apart from its trunk (the in-play trees), whose lever is about the whole tree's height
function swaying(mesh, from = undefined, canopy = false) { mesh.userData.sway = { kind: 'tree', from, canopy }; return mesh; }

// ---- AP7a: the gradient trees (core/trees.js builds the shapes, config TREE_LOOK / TREE_VARIETY) ----
const TAU = Math.PI * 2;
const _q = new THREE.Quaternion(), _qLean = new THREE.Quaternion(), _axis = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
const _v = new THREE.Vector3(), _s = new THREE.Vector3();
// A copy's matrix: at (x, y, z), scaled (sx, sy, sz), turned by yaw, then leaning by `lean` rad toward the
// horizontal direction leanDir (around its foot / centre)
function posed(x, y, z, sx, sy, sz, yaw, leanDir, lean) {
  _q.setFromAxisAngle(_up, yaw);
  _qLean.setFromAxisAngle(_axis.set(Math.cos(leanDir), 0, Math.sin(leanDir)), lean);
  return new THREE.Matrix4().compose(_v.set(x, y, z), _qLean.multiply(_q), _s.set(sx, sy, sz));
}
// A core/trees.js part → an indexed geometry with smooth normals (soft toon bands) and its colours per vertex
function treeGeometry(part, colours, trunk, isTrunk = () => trunk) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(part.positions, 3));
  g.setAttribute('color', colourAttribute(treeColours(part, colours, isTrunk)));
  g.setIndex(part.indices);
  g.computeVertexNormals();
  return g;
}
// Toon in 3 bands (AP6a's ramp), white × the vertex colours × each copy's tint
const toonTreeMaterial = (ramp, doubleSide = false) => new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp, side: doubleSide ? THREE.DoubleSide : THREE.FrontSide });
// Scenery trees from the set's gradient offTrees: each spot gets one of them (seeded pick, so neighbours
// differ), its own size (the spot's), width, turn, lean and tint; one draw call per piece (trunk + canopy merged)
// AP7b: a spot more than TREE_FAR.from m outside the OB stakes' box is drawn with the piece's cheap far
// version (core/trees.js isFarTree): one more draw call per piece, the same random draws per spot.
function gradientScenery({ scene, sc: { trees: t, stakes }, heightAt, biome, look, toon }, spots, kept) {
  const ids = biome.offTrees.filter(id => LIBRARY.offTrees[id].gradient);
  const by = new Map(ids.flatMap(id => [false, true].map(far => [`${id}${far ? ' far' : ''}`, { id, far, matrices: [], tints: [] }])));
  for (const p of gradientSceneryPicks(spots, biome.offTrees, stakes)) { // core/sceneLayout.js: the same draws as before GB8
    if (!kept(p.x, p.z)) continue; // L4
    const g = by.get(`${p.id}${p.far ? ' far' : ''}`), s = p.s;
    g.matrices.push(posed(p.x, heightAt(p.x, p.z) - t.sink, p.z, s * p.wide, s, s * p.wide, p.yaw, p.leanDir, p.lean));
    g.tints.push(shadeOf(LIBRARY.offTrees[p.id].shade, look('offTrees', p.id).canopy, replay(p.shade), new THREE.Color()));
  }
  for (const { id, far, ...g } of by.values()) {
    if (!g.matrices.length) continue;
    const part = sceneryTree(id, far), mat = toonTreeMaterial(toon(), part.doubleSide);
    let trunkTop = 0; // CZL2: the bend starts at the trunk's top, so the trunk stays still
    for (let i = 0; i < part.positions.length / 3; i++) if (part.trunk[i]) trunkTop = Math.max(trunkTop, part.positions[i * 3 + 1]);
    scene.add(swaying(instanced(treeGeometry(part, look('offTrees', id), false, i => part.trunk[i]), mat, g.matrices, `scenery trees: ${id}${far ? ' far' : ''} (toon, instanced)`, g.tints), trunkTop));
  }
}

// Distant hills and clouds (the sky's and the backdrop's pieces). AP1: all hills are one instanced draw
// call, all cloud puffs another (a puff is the unit sphere scaled to its radius, flattened as before).
// AP5: hills = the set's backdrop piece (colours: its slots), clouds = the sky piece's `clouds` slot.
// AP6a: today's pieces (flatSky's clouds, roundHills) are drawn exactly as before, from the same seeded
// stream whatever the other piece is; the new pieces are built by SKIES / BACKDROP_PIECES below.
// ctx = buildScene's scene-building context (scene, sc, biome, shore); backdrop / sky = the pieces' colours by slot
function addBackdrop({ scene, hole, sc, biome, shore }, backdrop, sky) {
  const hl = sc.hills, cl = sc.clouds;
  const r = createRng(9), pose = new THREE.Object3D();
  const hills = [];
  for (let i = 0; i < hl.count; i++) {
    const a = (i / hl.count) * Math.PI * 2, d = hl.dist[0] + r() * hl.dist[1];
    pose.scale.set(hl.xz[0] + r() * hl.xz[1], hl.y[0] + r() * hl.y[1], hl.xz[0] + r() * hl.xz[1]);
    pose.position.set(Math.sin(a) * d, hl.posY, hl.cz + Math.cos(a) * d);
    hills.push(matrixOf(pose));
  }
  if (biome.backdrop === 'roundHills' && hills.length) scene.add(instanced(builder(BACKDROPS, 'roundHills')(), new THREE.MeshLambertMaterial({ color: backdrop.hills }), hills, 'hills (instanced)'));
  const puffs = [];
  for (let i = 0; i < cl.count; i++) {
    const cloud = [];
    for (let k = 0; k < 4; k++) {
      const rad = 6 + r() * 6;
      cloud.push({ rad, x: k * 9 - 13, y: r() * 3, z: r() * 6 });
    }
    const gx = (r() - 0.5) * cl.xSpan, gy = cl.y[0] + r() * cl.y[1], gz = cl.cz - (r() - cl.zOff) * cl.zSpan;
    for (const p of cloud) {
      pose.position.set(gx + p.x, gy + p.y, gz + p.z); pose.scale.set(p.rad, p.rad * 0.55, p.rad);
      puffs.push(matrixOf(pose));
    }
  }
  if (biome.sky === 'flatSky' && puffs.length) scene.add(drifting(instanced(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshBasicMaterial({ color: sky.clouds, fog: false }), puffs, 'cloud puffs (instanced)')));
  // AP6a: the new pieces. frame = the hole's backdrop frame (the `ctx` of SKIES / BACKDROP_PIECES below, not
  // buildScene's): centre (0, cz), scale k (BACKDROP_FIT), base height (the far ground plane), the palette, the
  // toon ramp (the backdrop's own), the ocean's shore, turn (VA1: rad round the centre, 0 = as built)
  const frame = { sc, P: biome.palette, k: backdropScale(sc.cameraFar), cz: hl.cz, baseY: sc.ground.y, toon: null, shore, turn: horizonTurn(hole, biome) };
  frame.toon = (SKIES[biome.sky] || BACKDROP_PIECES[biome.backdrop]) ? toonRamp() : null;
  SKIES[biome.sky]?.(scene, frame, sky);
  BACKDROP_PIECES[biome.backdrop]?.(scene, frame, backdrop);
}

// ---- AP6a: the gradient sky, horn peaks, haze hills and ocean (core/backdrop.js has the shapes) ----
// Toon shading in 3 bands (ART_STYLE §3, the mock-ups' gradient map): one tiny texture per scene, freed with it.
// CZL2: tag the cloud puffs for the drift with the wind (motion.js createMotion)
function drifting(mesh) { mesh.userData.cloudDrift = true; return mesh; }
function toonRamp() {
  const t = new THREE.DataTexture(new Uint8Array([90, 90, 90, 255, 175, 175, 175, 255, 255, 255, 255, 255]), 3, 1);
  t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true;
  return t;
}
// '#rrggbb' per vertex → a colour attribute (linear, as Three.js expects vertex colours)
function colourAttribute(hexes) {
  const out = new Float32Array(hexes.length * 3), cache = new Map(), c = new THREE.Color();
  hexes.forEach((h, i) => {
    if (!cache.has(h)) cache.set(h, c.set(h).toArray());
    out.set(cache.get(h), i * 3);
  });
  return new THREE.BufferAttribute(out, 3);
}
// Several { positions, colours } parts as one non-indexed geometry (one draw call)
function mergedGeometry(parts, normals = false) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(parts.flatMap(p => p.positions), 3));
  g.setAttribute('color', colourAttribute(parts.flatMap(p => p.colours)));
  if (normals) g.computeVertexNormals(); // non-indexed: each face its own normal (flat, faceted)
  return g;
}
// A backdrop mesh in the hole's frame: around (0, cz), scaled by k, its y from y0
function framed(mesh, ctx, y0, name) {
  mesh.scale.setScalar(ctx.k); mesh.position.set(0, y0, ctx.cz); mesh.rotation.y = -ctx.turn; mesh.name = name;
  return mesh;
}
const ridgeMesh = (layers, ctx, y0, name) =>
  framed(new THREE.Mesh(mergedGeometry(layers.map(l => ridgeLayer(l, ctx.P))), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide })), ctx, y0, name);

const SKIES = {
  // The dome follows the camera and is drawn first, behind everything (no depth test), so its size
  // never hides anything; the clouds are toon puffs, bright (emissive) and never fogged.
  gradientSky(scene, ctx, sky) {
    const L = SKY_LOOK, c = v => new THREE.Color(v);
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
      uniforms: { top: { value: c(sky.top) }, hor: { value: c(sky.sky) }, fogC: { value: c(sky.fog) }, k: { value: new THREE.Vector4(L.scale, L.pow, L.fogBand[0], L.fogBand[1]) } },
      vertexShader: 'varying vec3 vp; void main(){ vp = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      // core/backdrop.js skyColour is the same formula (tested there)
      fragmentShader: 'uniform vec3 top; uniform vec3 hor; uniform vec3 fogC; uniform vec4 k; varying vec3 vp;\n' +
        'void main(){ float y = normalize(vp).y; vec3 col = mix(hor, top, pow(clamp(y * k.x, 0.0, 1.0), k.y));\n' +
        ' gl_FragColor = vec4(mix(fogC, col, smoothstep(k.z, k.w, y)), 1.0);\n #include <colorspace_fragment>\n}',
    });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(L.dome * ctx.sc.cameraFar, 32, 16), mat);
    dome.renderOrder = -1; dome.frustumCulled = false; dome.name = 'sky dome';
    dome.onBeforeRender = (renderer, s, camera) => { dome.position.copy(camera.position); dome.updateMatrixWorld(); };
    scene.add(dome);
    // AP6b (QA B1 on #99): the clouds are always BEHIND every hill and backdrop. They are drawn right
    // after the dome and write no depth, so whatever is drawn later (hills, ridges, the course) covers
    // them cleanly: no ragged edge or specks where a puff and a far hill meet in the depth buffer.
    // Without depth, the puffs are drawn farthest first (from the hole's middle), so a nearer puff covers a farther one.
    const pose = new THREE.Object3D(), far = p => -Math.hypot(p.x, p.z);
    const puffs = cloudPuffs().sort((a, b) => far(a) - far(b)).map(p => {
      const at = turned(p.x, p.z, ctx.turn);
      pose.position.set(at.x * ctx.k, ctx.baseY + p.y * ctx.k, ctx.cz + at.z * ctx.k); pose.rotation.set(0, p.yaw - ctx.turn, 0);
      pose.scale.set(p.r * ctx.k, p.r * 0.8 * ctx.k, p.r * 0.8 * ctx.k);
      return matrixOf(pose);
    });
    const cloudMat = new THREE.MeshToonMaterial({ color: sky.clouds, emissive: sky.clouds, emissiveIntensity: L.clouds.emissive, fog: false, gradientMap: ctx.toon, depthWrite: false });
    const clouds = instanced(new THREE.IcosahedronGeometry(1, 2), cloudMat, puffs, 'cloud puffs (toon, instanced)');
    clouds.renderOrder = -0.5; // after the dome (−1), before everything else (0)
    scene.add(drifting(clouds));
  },
};
const BACKDROP_PIECES = {
  hornPeaks(scene, ctx) {
    const L = HORN_PEAKS_LOOK, horns = hornRange(ctx.P);
    const mat = new THREE.MeshToonMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide, gradientMap: ctx.toon });
    scene.add(framed(new THREE.Mesh(mergedGeometry([horns], true), mat), ctx, ctx.baseY + L.baseY * ctx.k, 'horn peaks (toon, merged)'));
    scene.add(ridgeMesh([L.farRidge, L.slopes], ctx, ctx.baseY, 'far ridge + forested slopes (merged)'));
  },
  hazeHills(scene, ctx) {
    scene.add(ridgeMesh([HAZE_HILLS_LOOK.far, HAZE_HILLS_LOOK.near], ctx, ctx.baseY, 'haze hills: near + far rings (merged)'));
  },
  ocean(scene, ctx, colours) {
    const shore = ctx.shore, key = { water: colours.shallow, mid: mixHex(colours.shallow, colours.deep, 0.5), waterDeep: colours.deep };
    const pos = [], hex = [];
    for (const b of shore.bands) {
      pos.push(b.x0, b.y, b.z0, b.x0, b.y, b.z1, b.x1, b.y, b.z1, b.x0, b.y, b.z0, b.x1, b.y, b.z1, b.x1, b.y, b.z0);
      for (let i = 0; i < 6; i++) hex.push(key[b.key]);
    }
    const sea = new THREE.Mesh(mergedGeometry([{ positions: pos, colours: hex }]), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    sea.name = 'sea (bands, merged)';
    scene.add(sea);
    scene.add(ridgeMesh([OCEAN_LOOK.ridge, OCEAN_LOOK.island], ctx, shore.seaY, 'volcanic ridge + far island (merged)'));
  },
};

// Lower the drawn terrain beyond the beach top (positions and normals, in place) → the shore tint per
// vertex (rgb linear + amount), painted over the course map by groundMaterial
function lowerShore(m, shore, P) {
  const pos = m.positions, nor = m.normals, n = pos.length / 3, tint = new Float32Array(n * 4), E = 1;
  const rgb = { sand: new THREE.Color(P.sand).toArray(), rock: new THREE.Color(P.rock).toArray() };
  for (let i = 0; i < n; i++) {
    const x = pos[i * 3], z = pos[i * 3 + 2];
    if (shore.outward(x, z) <= 0) continue;
    pos[i * 3 + 1] = shore.drawnY(x, z);
    const dx = (shore.drawnY(x + E, z) - shore.drawnY(x - E, z)) / (2 * E), dz = (shore.drawnY(x, z + E) - shore.drawnY(x, z - E)) / (2 * E);
    const L = Math.hypot(dx, 1, dz);
    nor[i * 3] = -dx / L; nor[i * 3 + 1] = 1 / L; nor[i * 3 + 2] = -dz / L;
    const t = shore.tint(x, z);
    tint.set([...rgb[t.colour], t.amount], i * 4);
  }
  return tint;
}
// The terrain material (AP6, DESIGN §8b "The ground material"): at level 2 the shader draws the mowing stripes,
// the green's stripes or putting grid (box-filtered, so they stay crisp near and smooth far away) and the shared
// tiling detail texture (speckle + brush dabs, amounts per kind from the surface mask); with the ocean backdrop,
// the shore tint (the beach's sand and lava rock) is painted over it all. Levels 0 and 1 draw the map as it is.
// CZL2 (SPEC §2.2 C): gust = the shared wind uniform (dx, dz, band travel m, sheen strength) or null: at level 2 a soft,
// lighter sheen band rolls downwind over the rough and long grass (the mask's dab share, config MOTION_LOOK.gusts)
function groundMaterial(mat, renderer, ground, P, tint, gust = null) {
  const full = ground.level === 2 && !!ground.mask;
  if (!full) gust = null;
  if (!full && !tint) return;
  const uniforms = {};
  if (full) {
    const lin = k => new THREE.Color(P[k]);
    const ratio = (a, b) => { const A = lin(a), B = lin(b); return new THREE.Vector3(B.r / Math.max(A.r, 1e-4), B.g / Math.max(A.g, 1e-4), B.b / Math.max(A.b, 1e-4)); };
    const d = detailTexture(), t = GROUND_LOOK.texture;
    const detail = new THREE.DataTexture(d.data, d.size, d.size);
    detail.wrapS = detail.wrapT = THREE.RepeatWrapping;
    detail.magFilter = THREE.LinearFilter; detail.minFilter = THREE.LinearMipmapLinearFilter; detail.generateMipmaps = true;
    detail.anisotropy = renderer.capabilities.getMaxAnisotropy(); detail.needsUpdate = true;
    const m = ground.mask, mask = new THREE.DataTexture(m.data, m.width, m.height);
    mask.magFilter = THREE.LinearFilter; mask.minFilter = THREE.LinearMipmapLinearFilter; mask.generateMipmaps = true; mask.needsUpdate = true;
    mask.userData.courseMap = true; // the course map's data: shown with it in the perf overlay
    mat.groundDetail = detail; mat.groundMask = mask; // material fields, so disposeScene (and the perf count) find them
    const gl = lin('gridLine');
    Object.assign(uniforms, {
      groundDetail: { value: detail }, groundMask: { value: mask },
      groundStripe: { value: ground.stripe }, groundFairwayRatio: { value: ratio('fairwayA', 'fairwayB') }, groundGreenRatio: { value: ratio('greenA', 'greenB') },
      groundGrid: { value: ground.green === 'grid' ? 1 : 0 }, groundGridLine: { value: new THREE.Vector3(gl.r, gl.g, gl.b) },
      groundTile: { value: t.tile }, groundTurn: { value: new THREE.Vector2(Math.cos(t.turn), Math.sin(t.turn)) },
    });
    if (gust) Object.assign(uniforms, { groundGust: gust, groundGustTint: { value: lin2(MOTION_LOOK.gusts.tint) } });
  }
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, uniforms);
    let vh = '', vb = '', fh = '', fb = '';
    if (full) {
      vh += 'varying vec2 vGroundXZ;\n'; vb += 'vGroundXZ = position.xz;\n';
      fh += `varying vec2 vGroundXZ;
uniform sampler2D groundDetail; uniform sampler2D groundMask; uniform float groundStripe; uniform vec3 groundFairwayRatio;
uniform vec3 groundGreenRatio; uniform float groundGrid; uniform vec3 groundGridLine; uniform float groundTile; uniform vec2 groundTurn;
${gust ? 'uniform vec4 groundGust; uniform vec3 groundGustTint;\n' : ''}float groundOddF(float t) { return floor(t * 0.5) + clamp(t - 2.0 * floor(t * 0.5) - 1.0, 0.0, 1.0); }
float groundOdd(float t) { float w = max(fwidth(t), 1e-4) * 0.5; return (groundOddF(t + w) - groundOddF(t - w)) / (2.0 * w); }
float groundLineF(float u, float a) { return floor(u) * a + min(fract(u), a); }
float groundLine(float u, float a) { float w = max(fwidth(u), 1e-4) * 0.5; return (groundLineF(u + w, a) - groundLineF(u - w, a)) / (2.0 * w); }
`;
      fb += `{
  vec4 gm = texture2D(groundMask, vMapUv);
  vec2 gw = vGroundXZ;
  diffuseColor.rgb *= mix(vec3(1.0), groundFairwayRatio, (1.0 - groundOdd(gw.y / groundStripe)) * gm.r);
  if (groundGrid < 0.5) diffuseColor.rgb *= mix(vec3(1.0), groundGreenRatio, (1.0 - groundOdd((gw.x - gw.y) / 2.5)) * gm.g);
  vec2 gq = vec2(groundTurn.x * gw.x - groundTurn.y * gw.y, groundTurn.y * gw.x + groundTurn.x * gw.y) / groundTile;
  vec4 gd = texture2D(groundDetail, gq);
  diffuseColor.rgb *= 1.0 + ${MASK_AMOUNT.toFixed(3)} * (gm.b * (gd.r - 0.5) + gm.a * (gd.g * 2.0 - 1.0));
  if (groundGrid > 0.5) {
    float ga = ${(GRID.line / GRID.step).toFixed(4)};
    float gl = max(groundLine(gw.x / ${GRID.step.toFixed(1)}, ga), groundLine(gw.y / ${GRID.step.toFixed(1)}, ga));
    diffuseColor.rgb = mix(diffuseColor.rgb, groundGridLine, clamp(gl, 0.0, 1.0) * gm.g);
  }
${gust ? GUST_GLSL : ''}}
`;
    }
    if (tint) {
      vh += 'attribute vec4 shoreTint;\nvarying vec4 vShoreTint;\n'; vb += 'vShoreTint = shoreTint;\n';
      fh += 'varying vec4 vShoreTint;\n'; fb += 'diffuseColor.rgb = mix(diffuseColor.rgb, vShoreTint.rgb, vShoreTint.a);\n';
    }
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${vh}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${vb}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${fh}`).replace('#include <map_fragment>', `#include <map_fragment>\n${fb}`);
  };
  mat.customProgramCacheKey = () => `ground${full ? 2 : 0}${tint ? '+shore' : ''}${gust ? '+gust' : ''}`;
}
const lin2 = hex => { const c = new THREE.Color(hex); return new THREE.Vector3(c.r, c.g, c.b); };
// CZL2: the grass gusts (wind.html ?opt=C, × 0.7 in the owner's B + C mix): a band crest every `wave` m, moving downwind,
// broken up a little, only on long grass (the mask's dab share: rough, deep rough, OB; not the fairway or green)
const G = MOTION_LOOK.gusts; // (CZL2)
const GUST_GLSL = `  if (groundGust.w > 0.0) {
    float gg = smoothstep(${G.grass[0].toFixed(3)}, ${G.grass[1].toFixed(3)}, gm.a);
    float gp = (dot(gw, groundGust.xy) - groundGust.z) * ${(2 * Math.PI / G.wave).toFixed(5)};
    float gb = pow(max(0.0, sin(gp)), 2.5) * (0.6 + 0.4 * sin(gw.x * 0.21 + gw.y * 0.13));
    diffuseColor.rgb = mix(diffuseColor.rgb, groundGustTint, gb * gg * groundGust.w * ${G.sheen.toFixed(3)});
  }
`;
