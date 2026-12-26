// Artist's picture rig (not game code): opens the REAL game in a headless browser and slips the mock-up props in on
// the way (the game's own files on disk never change), so every picture is the current game with the new pieces in it.
//   node docs/art/mountain-props/rig.cjs <jobs.cjs> [name,name]     jobs = { name: { hole, props, edit, views } }
// — Agent: artist
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../../..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml' };
const swap = (src, from, to, what) => { const out = src.replace(from, to); if (out === src) console.log('  ! no match:', what); return out; };

function patched(rel, src, job) {
  const file = `/docs/art/mountain-props/${job.pieces ?? 'pieces.js'}`;
  if (rel === 'src/core/bigPropShapes.js') return swap(`import { PROPS as MTN_PROPS } from '${file}';\n` + src, 'const SHAPES = {', 'const SHAPES = {\n  ...MTN_PROPS,', 'SHAPES');
  if (rel === 'src/biomes/library.js') return swap(`import { LIB as MTN_LIB } from '${file}';\n` + src, '  bigProps: {', '  bigProps: {\n    ...MTN_LIB,', 'library');
  if (/^src\/biomes\/(alpine|meadow|island)-day\.js$/.test(rel)) return swap(`import { LIB as MTN_LIB } from '${file}';\n` + src, /bigProps: \[/, 'bigProps: [...Object.keys(MTN_LIB), ', 'set');
  if (rel === 'src/core/bigProps.js') { // mock-up only: the rules for where a prop may stand are off
    src = swap(src, 'if (!breach) continue;', 'continue;', 'static rule');
    return swap(src, 'clipped.push(p); else keep.push(q);', 'keep.push(q); else keep.push(q);', 'clip');
  }
  if (rel === 'src/game/main.js') {
    src = swap(src, 'const renderSession = () => {', `window.__sess = () => session;
const renderSession = () => {
  if (window.__noDraw) return; // nothing is drawn while the camera settles: much faster
  const fc = window.__freeCam;
  if (fc) { const c = session.camera; c.position.set(fc[0], fc[1], fc[2]); c.fov = fc[6] ?? 50; c.updateProjectionMatrix(); c.lookAt(fc[3], fc[4], fc[5]); c.updateMatrixWorld(); }`, 'render');
    return src;
  }
  const m = rel.match(/^src\/holes\/\w+\/((?:alp|mdw)-\d+)\.js$/);
  if (m && m[1] === job.hole) {
    for (const [a, b] of job.edit ?? []) src = swap(src, a, b, String(a).slice(0, 50));
    const list = JSON.stringify(job.props ?? []).slice(1, -1);
    if (!list) return src;
    if (/bigProps: \[/.test(src)) return src.replace(/bigProps: \[/, `bigProps: [${list}, `);
    if (/scenery: \{/.test(src)) return src.replace(/scenery: \{/, `scenery: { bigProps: [${list}],`);
    return swap(src, /\n  intro: /, `\n  scenery: { bigProps: [${list}] },\n  intro: `, 'scenery');
  }
  return src;
}

// the cableway: { k (the look, '' = final), towers: [[prop id, which copy]], cabins: how many on the loop }. Cabins go down one
// cable and up the other; window.__cable(t) puts them where they are after t seconds
async function addCableway({ list, file }) {
  const THREE = await import('three'), { HANG, PROPS } = await import(file), { partGeometry } = await import('/src/game/bigProps.js'), { merge } = await import('/src/core/bigPropShapes.js');
  const s = window.__sess(), pal = s.biome.palette, props = window.__golf.bigProps().props, mat = s.scene.children.find(o => /^big props/.test(o.name)).material, moves = [];
  const KEYS = { red: pal.accent, white: pal.propSnow, glass: pal.glass, steel: pal.roof, dark: pal.trunk, wood: pal.wood }, dark = new THREE.MeshBasicMaterial({ color: '#3a4650', fog: true });
  for (const { k = '', towers, cabins, sag = 0.035, speed = 4 } of list) {
    const at = towers.map(([id, i]) => { const q = props.filter(o => o.id === id + k)[i], [gap, y, z] = (k ? HANG[k] : HANG)[id], c = Math.cos(q.turn), n = Math.sin(q.turn);
      return [-1, 1].map(e => new THREE.Vector3(q.x + (e * gap * c + z * n) * q.scale, q.y + y * q.scale, q.z + (-e * gap * n + z * c) * q.scale)); });
    for (let i = 1; i < at.length; i++) { const [a, b] = at[i - 1], [c, d] = at[i]; if (a.distanceTo(c) + b.distanceTo(d) > a.distanceTo(d) + b.distanceTo(c)) at[i].reverse(); } // the two cables never cross
    const point = (i, e, t) => { const a = at[i][e], b = at[i + 1][e], p = a.clone().lerp(b, t); p.y -= a.distanceTo(b) * sag * 4 * t * (1 - t); return p; };
    for (let i = 0; i + 1 < at.length; i++) for (const e of [0, 1]) { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 11 }, (_, j) => point(i, e, j / 10))), 20, 0.16, 4), dark); m.name = 'cableway: line' + k; s.scene.add(m); }
    const len = [0, 1].map(e => at.slice(1).map((b, i) => at[i][e].distanceTo(b[e]))), L = len[0].reduce((a, b) => a + b, 0);
    const along = (e, d) => { let i = 0; const l = len[e], T = l.reduce((a, b) => a + b, 0); d = Math.min(0.9999, Math.max(0, d)) * T; while (i < l.length - 1 && d > l[i]) d -= l[i++]; return point(i, e, Math.min(1, d / l[i])); };
    const g = partGeometry(merge(PROPS['cabin' + k]().body), KEYS);
    for (let n = 0; n < cabins; n++) { const m = new THREE.Mesh(g, mat); m.name = 'cableway: cabin' + k; s.scene.add(m);
      moves.push(t => { const u = ((n + 0.4) / cabins * 2 + t * speed / L) % 2, e = u < 1 ? 0 : 1, f = e ? 2 - u : u, a = along(e, f - 0.004), b = along(e, f + 0.004); m.position.copy(along(e, f)); m.rotation.y = Math.atan2(b.x - a.x, b.z - a.z); }); }
  }
  window.__cable = t => moves.forEach(f => f(t)); window.__cable(0);
}

async function run(jobs, out, only) {
  const b = await chromium.launch();
  const queue = Object.entries(jobs).filter(([name]) => !only.length || only.includes(name));
  const worker = async () => { while (queue.length) {
    const [name, job] = queue.shift(); job.pieces ??= mod.pieces;
    const p = await b.newPage({ viewport: { width: job.w ?? 390, height: job.h ?? 844 }, deviceScaleFactor: job.dpr ?? 2 });
    p.on('pageerror', e => console.log('  page error:', e.message.slice(0, 300)));
    p.on('console', m => { if (/error|Pocket Links/i.test(m.type() + m.text())) console.log('  console:', m.text().slice(0, 300)); });
    await p.route('http://repo.local/**', r => {
      const rel = decodeURIComponent(new URL(r.request().url()).pathname).slice(1), f = path.join(ROOT, rel);
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
      const type = TYPES[path.extname(f)] || 'application/octet-stream';
      r.fulfill({ status: 200, contentType: type, body: /^src\/.*\.js$/.test(rel) ? patched(rel, fs.readFileSync(f, 'utf8'), job) : fs.readFileSync(f) });
    });
    const frames = n => p.evaluate(k => new Promise(r => { const f = () => (k-- > 0 ? requestAnimationFrame(f) : r()); f(); }), n);
    await p.addInitScript(() => { window.__noDraw = true; });
    await p.goto(`http://repo.local/index.html?hole=${job.hole}&sound=0&seed=7${job.query ?? ''}`);
    await p.waitForFunction(() => window.__sess?.(), null, { timeout: 60000 }).catch(() => console.log('  ! no session'));
    await frames(2);
    await p.locator('button', { hasText: 'Tee off' }).click({ timeout: 15000, force: true }).catch(() => console.log('  ! no Tee off'));
    await frames(3);
    await p.evaluate(() => { if (window.__golf.canSkip) window.__golf.skip(); });
    await p.waitForFunction(() => window.__golf.state === 'aim', null, { timeout: 30000 }).catch(() => console.log('  ! not aiming'));
    if (job.cable) await p.evaluate(addCableway, { list: job.cable, file: '/docs/art/mountain-props/' + (job.pieces ?? 'pieces.js') });
    let lastSpot = null;
    for (const v of job.views) {
      await p.evaluate(() => { window.__noDraw = true; });
      if (v.at && JSON.stringify([v.at, v.aim]) !== lastSpot) await p.evaluate(([x, z]) => window.__golf.place(x, z), v.at);
      if (v.aim && JSON.stringify([v.at, v.aim]) !== lastSpot) await p.evaluate(([x, z]) => { const b = window.__golf.ball; window.__golf.aim = Math.atan2(x - b.x, -(z - b.z)); }, v.aim);
      await p.evaluate(([c, hud]) => { // camera heights are above the ground
        const H = window.__golf.heightAt;
        window.__freeCam = c && [c[0], c[1] + H(c[0], c[2]), c[2], c[3], c[4] + H(c[3], c[5]), c[5], c[6]];
        let st = document.getElementById('rigHide'); if (!st) { st = document.createElement('style'); st.id = 'rigHide'; document.head.append(st); }
        st.textContent = hud ? '' : 'body > *:not(canvas):not(:has(canvas#c)):not(script) { visibility: hidden !important }';
      }, [v.cam ?? null, v.hud ?? !v.cam]);
      // all options stand in the same spot: show one (their ids end their first word in A, B or C), so a hole loads once
      if (v.only) await p.evaluate(k => window.__sess().scene.traverse(o => { const m = /^(?:big props|cableway): (?:station|pylon|cabin|boulder|slab|needle|cliff|shelter|hayHut|rack|chapel|line)([ABC])/.exec(o.name); if (m) o.visible = m[1] === k; }), v.only);
      const spot = JSON.stringify([v.at, v.aim]), settled = !v.cam && spot === lastSpot; lastSpot = v.cam ? null : spot; // same shot, other option: the camera already stands still
      if (v.cam || settled) await frames(2);
      else for (let i = 0, last = ''; i < 40; i++) { // until the game's camera has stopped easing
        await p.waitForTimeout(250);
        const now = await p.evaluate(() => { const c = window.__golf.cameraAt().pos; return [c.x, c.y, c.z].map(n => n.toFixed(1)).join(); });
        if (now === last && i > 7) break; last = now;
      }
      await p.evaluate(() => { window.__noDraw = false; }); await frames(2);
      for (let i = 0; i < (v.film?.frames ?? 0); i++) { // the same shot, `step` s further each time
        await p.evaluate(t => window.__cable(t), i * v.film.step); await frames(1);
        await p.screenshot({ path: path.join(out, `${v.out}-${String(i).padStart(3, '0')}.jpg`), type: 'jpeg', quality: 88, clip: v.film.clip });
      }
      const f = path.join(out, v.out + '.png');
      await p.screenshot({ path: f });
      console.log(name, '→', f, JSON.stringify(await p.evaluate(() => { const q = window.__golf.perf(); return { aim: window.__golf.aim, tris: q.triangles ?? q.tris, calls: q.calls ?? q.drawCalls }; })));
    }
    await p.close();
  } };
  await Promise.all(Array.from({ length: Number(process.env.PAGES ?? 3) }, worker)); // PAGES holes at a time
  await b.close();
}
const [jobsFile, only] = process.argv.slice(2);
const mod = require(path.resolve(jobsFile));
fs.mkdirSync(mod.out, { recursive: true });
run(mod.jobs, mod.out, (only ?? '').split(',').filter(Boolean));
