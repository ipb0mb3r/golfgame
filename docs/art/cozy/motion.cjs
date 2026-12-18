// Cozy look part 2, "a world that moves": a mock-up VIDEO of the real game with the proposed motion added on top
// at run time (artist tool, not game code; nothing in src/ changes). — Agent: artist
//   node docs/art/cozy/motion.cjs <hole> <biome> <today|after> <out.webm> [seconds=8]
//   node docs/art/cozy/motion.cjs mdw-01 meadow-day after /tmp/m.webm
// How: the repo is served through Playwright routing (like docs/art/shot.cjs); the three.js file gets a few lines
// appended that keep a handle on the scene. After the tee-off flyover, the page adds (SPEC.md §2):
//   tree / grass sway (vertex bend in the existing materials), drifting clouds, butterflies (Meadows),
//   a small bird flock, chimney smoke over the chalet (Alpine). The flag wave and windmill sails already exist.
// Prints "trim <s>": where the clip starts in the recorded video (for ffmpeg -ss).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../../..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary' };
const HOOK = `
import * as __T from './three.core.js';
window.__THREE = { ...__T };
// (WebGLRenderer sets render() in its constructor, so hook the scene's onBeforeRender, which render() calls once per frame)
__T.Object3D.prototype.onBeforeRender = function (r, s, c) { if (this.isScene) { window.__scene = this; window.__cam = c; } };
`;

// Runs in the page. W = the wind tunables (SPEC §2), exaggerated a little so a short phone clip shows them.
function addMotion({ biome, W }) {
  const T = window.__THREE, S = window.__scene, cam = window.__cam, uT = { value: 0 };
  const meshes = []; S.traverse(o => o.isMesh && meshes.push(o));
  const byName = re => meshes.filter(m => re.test(m.name || ''));
  // 1. Sway: bend each vertex sideways by (height / plant height)² × amplitude; the base stays put. One phase per
  //    instance (from its position), so neighbours are out of step. In the game this is a few lines in the shaders.
  function sway(mesh, H, amp, freq) {
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of mats) {
      mat.onBeforeCompile = sh => {
        sh.uniforms.uT = uT;
        sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
          #ifdef USE_INSTANCING
            vec3 ip = instanceMatrix[3].xyz;
          #else
            vec3 ip = vec3(0.0);
          #endif
          float ph = ip.x * 0.37 + ip.z * 0.53;
          float hh = clamp(position.y / ${H.toFixed(4)}, 0.0, 1.5);
          float bend = hh * hh * ${(amp * H).toFixed(4)};
          float gust = 0.75 + 0.25 * sin(uT * 0.31 + ph * 0.2);
          transformed.x += sin(uT * ${freq.toFixed(3)} + ph) * bend * gust;
          transformed.z += sin(uT * ${(freq * 0.73).toFixed(3)} + ph * 1.7) * bend * 0.45 * gust;`);
      };
      mat.customProgramCacheKey = () => 'sway' + H + amp + freq;
      mat.needsUpdate = true;
    }
  }
  const top = m => { m.geometry.computeBoundingBox(); return Math.max(0.01, m.geometry.boundingBox.max.y); };
  const swayed = [];
  for (const c of byName(/^tree canopies \(in play/)) {
    const H = top(c), tag = c.name.replace('tree canopies', 'tree trunks');
    sway(c, H, W.tree, W.treeFreq); swayed.push(c.name);
    for (const t of meshes.filter(m => m.name === tag)) sway(t, H, W.tree, W.treeFreq);
  }
  for (const m of byName(/^scenery trees: (?!trunks)/)) { sway(m, top(m), W.tree, W.treeFreq); swayed.push(m.name); }
  for (const m of byName(/^scenery trees: leaves/)) { sway(m, top(m), W.tree, W.treeFreq); swayed.push(m.name); }
  for (const m of byName(/^small props: (grassTuft|reeds|flowerPatch|flowerBush)/)) { sway(m, top(m), W.grass, W.grassFreq); swayed.push(m.name); }
  // 2. Clouds drift sideways
  const clouds = byName(/cloud puffs/);
  // 3. Butterflies (Meadows): two wings flapping, wandering low over the rough in front of the camera
  const fwd = new T.Vector3(); cam.getWorldDirection(fwd); fwd.y = 0; fwd.normalize();
  const side = new T.Vector3(-fwd.z, 0, fwd.x), base = cam.position.clone();
  const h = (x, z) => (window.__golf?.heightAt?.(x, z) ?? 0);
  const flies = [];
  if (biome === 'meadow-day') {
    const cols = [0xfff6d8, 0xffd84a, 0xfff6d8, 0xffc23a];
    for (let k = 0; k < 4; k++) {
      const g = new T.Group(), mat = new T.MeshBasicMaterial({ color: cols[k], side: T.DoubleSide, fog: true });
      const wing = new T.CircleGeometry(0.09, 6); wing.translate(0.09, 0, 0);
      const a = new T.Mesh(wing, mat), b = new T.Mesh(wing, mat); b.rotation.y = Math.PI;
      const wa = new T.Group(), wb = new T.Group(); wa.add(a); wb.add(b); g.add(wa, wb); g.rotation.x = -0.3;
      const d = 5 + k * 2.2, s = (k % 2 ? 1 : -1) * (0.9 + k * 0.35);
      g.userData = { wa, wb, c: base.clone().addScaledVector(fwd, d).addScaledVector(side, s), ph: k * 1.9 };
      S.add(g); flies.push(g);
    }
  }
  // 4. A small flock of 3 birds crossing far away, high in the sky
  const birds = [], birdMat = new T.MeshBasicMaterial({ color: 0x4a4e5a, side: T.DoubleSide, fog: false });
  for (let k = 0; k < 3; k++) {
    const g = new T.Group(), wing = new T.PlaneGeometry(1.6, 0.35); wing.translate(0.8, 0, 0);
    const a = new T.Mesh(wing, birdMat), b = new T.Mesh(wing, birdMat); b.rotation.y = Math.PI;
    const wa = new T.Group(), wb = new T.Group(); wa.add(a); wb.add(b); g.add(wa, wb);
    g.userData = { wa, wb, off: new T.Vector3(-k * 2.2, k * 0.8 * (k % 2 ? 1 : -0.6), k * 1.5), ph: k * 0.7 };
    S.add(g); birds.push(g);
  }
  // 5. Chimney smoke over each chalet (Alpine): soft puffs rising, growing and fading
  const puffs = [];
  for (const m of byName(/^big props: chalet/)) {
    if (!m.isInstancedMesh || puffs.length) continue;
    m.geometry.computeBoundingBox(); const bb = m.geometry.boundingBox, M = new T.Matrix4(), p = new T.Vector3();
    for (let i = 0; i < m.count; i++) {
      m.getMatrixAt(i, M); const top = new T.Vector3((bb.max.x + bb.min.x) / 2 + (bb.max.x - bb.min.x) * 0.22, bb.max.y * 0.95, (bb.max.z + bb.min.z) / 2).applyMatrix4(M).applyMatrix4(m.matrixWorld);
      for (let k = 0; k < 7; k++) {
        const s = new T.Mesh(new T.IcosahedronGeometry(1, 1), new T.MeshBasicMaterial({ color: 0xf4efe8, transparent: true, depthWrite: false, fog: true }));
        s.userData = { at: top.clone(), ph: k / 7, sc: M.getMaxScaleOnAxis() }; S.add(s); puffs.push(s);
      }
    }
  }
  let last = performance.now(), t = 0;
  (function tick(now) {
    const dt = Math.min(0.1, (now - last) / 1000); last = now; t += dt; uT.value = t;
    for (const c of clouds) c.position.x += dt * W.cloud;
    for (const g of flies) {
      const u = g.userData, a = t * 0.6 + u.ph;
      const x = u.c.x + Math.sin(a) * 0.6 * side.x + Math.cos(a * 0.7) * 0.8 * fwd.x, z = u.c.z + Math.sin(a) * 0.6 * side.z + Math.cos(a * 0.7) * 0.8 * fwd.z;
      g.position.set(x, h(x, z) + 0.45 + 0.25 * Math.sin(t * 2.3 + u.ph), z);
      const f = Math.sin(t * 14 + u.ph) * 0.9; u.wa.rotation.z = f; u.wb.rotation.z = -f; g.rotation.y = a * 0.5;
    }
    const cross = ((t + 1.0) / 9) % 1, bc = base.clone().addScaledVector(fwd, 140).addScaledVector(side, -70 + 140 * cross); bc.y = cam.position.y + 28;
    for (const g of birds) {
      const u = g.userData; g.position.copy(bc).addScaledVector(side, u.off.x).add(new T.Vector3(0, u.off.y, 0)).addScaledVector(fwd, u.off.z);
      g.lookAt(g.position.clone().add(fwd)); const f = Math.sin(t * 7 + u.ph) * 0.6; u.wa.rotation.z = f; u.wb.rotation.z = -f;
    }
    for (const s of puffs) {
      const u = s.userData, k = (t / 5 + u.ph) % 1;
      s.position.copy(u.at).add(new T.Vector3(Math.sin(k * 3 + u.ph * 6) * 0.3 * u.sc + k * 0.8 * u.sc, k * 9 * u.sc, 0));
      s.scale.setScalar(u.sc * (0.5 + 1.6 * k)); s.material.opacity = 0.75 * Math.sin(Math.PI * Math.min(1, k * 1.4));
    }
    requestAnimationFrame(tick);
  })(last);
  return { swayed, clouds: clouds.length, flies: flies.map(g => { const v = g.userData.c.clone(); v.y = h(v.x, v.z) + 0.5; const sp = v.clone().project(cam); return [+sp.x.toFixed(2), +sp.y.toFixed(2), +v.y.toFixed(1)]; }), cam: cam.position.toArray().map(n => +n.toFixed(1)), puffs: puffs.length };
}

(async () => {
  const [hole, biome, mode, out, secs] = process.argv.slice(2);
  const dir = path.join(path.dirname(path.resolve(out)), '.rec-' + process.pid); fs.mkdirSync(dir, { recursive: true });
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 780, height: 1688 }, deviceScaleFactor: 1, recordVideo: { dir, size: { width: 780, height: 1688 } } });
  const p = await ctx.newPage(), t0 = Date.now();
  await p.route('http://repo.local/**', r => {
    const u = decodeURIComponent(new URL(r.request().url()).pathname), f = path.join(ROOT, u);
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
    let body = fs.readFileSync(f);
    if (u.endsWith('/three.module.js')) body = body.toString() + HOOK;
    r.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body });
  });
  p.on('pageerror', e => console.log('page error:', e.message));
  await p.goto(`http://repo.local/index.html?hole=${hole}&biome=${biome}`);
  await p.waitForTimeout(3000);
  await p.locator('button', { hasText: 'Tee off' }).click({ timeout: 15000, force: true }).catch(() => console.log('no "Tee off" button'));
  await p.waitForTimeout(15000);
  await p.addStyleTag({ content: 'body *{visibility:hidden !important} canvas#game{visibility:visible !important}' });
  // the same wind as SPEC §2, a little stronger than the recommended default so a phone clip shows it
  const W = { tree: 0.06, treeFreq: 1.3, grass: 0.18, grassFreq: 2.1, cloud: 6 };
  if (mode === 'after') console.log(JSON.stringify(await p.evaluate(addMotion, { biome, W })));
  await p.waitForTimeout(1500);
  console.log('trim', ((Date.now() - t0) / 1000).toFixed(2));
  await p.waitForTimeout(1000 * Number(secs || 8));
  const v = p.video(); await ctx.close(); await v.saveAs(out); await b.close();
  fs.rmSync(dir, { recursive: true, force: true });
})();
