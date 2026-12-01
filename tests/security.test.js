// Gate B fix pass GB1 (sec S1, S3, S4/S5, S7): strings from files and links are inert, sketch files are capped,
// and the dev-link lookups only see their own entries.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { esc } from '../src/core/esc.js';
import { readSketchFile, fromFile, restoreSketch, cleanPicture, SKETCH_LIMITS, FORMAT, VERSION } from '../tools/sketch/sketch-core.js';
import { resolveHole, resolveSet, DEFAULT_HOLE } from '../src/holes/sets.js';
import { resolveScenario } from '../src/holes/scenarios.js';
import { BIOMES, resolveBiome } from '../src/biomes/index.js';

const EVIL = `"><img src=x onerror='alert(1)'>`;
const file = extra => ({ format: FORMAT, version: VERSION, tee: [0, 0], cup: [0, -150], land: { pts: [] }, markers: [], ...extra });

test('esc: the five HTML characters, so text is inert in text and in either kind of quoted attribute', () => {
  assert.equal(esc(`<a href="x" title='y'>&</a>`), '&lt;a href=&quot;x&quot; title=&#39;y&#39;&gt;&amp;&lt;/a&gt;');
  const out = esc(EVIL);
  assert.ok(!/[<>"']/.test(out), out);
  assert.equal(esc(42), '42');
});

test('one shared esc: no other copy in the game or the sketch tool', () => {
  const files = [...readdirSync('src/game').map(f => `src/game/${f}`), ...readdirSync('tools/sketch').filter(f => f.endsWith('.js')).map(f => `tools/sketch/${f}`)];
  for (const f of files) {
    const src = readFileSync(f, 'utf8');
    assert.ok(!/const esc\s*=|function esc\s*\(/.test(src), `${f} defines its own esc`);
    if (/esc\(/.test(src)) assert.match(src, /import \{ esc \} from '[./]+\/(src\/)?core\/esc\.js'/, `${f} uses esc without the shared import`);
  }
});

test('the sketch tool never puts a file / autosave / picture string into innerHTML unescaped', () => {
  // the HTML sinks: innerHTML and the side panel's add(html); textContent / <option> / canvas text are safe anyway
  const sinks = readFileSync('tools/sketch/app.js', 'utf8').split('\n').filter(l => /innerHTML|\badd\(/.test(l)).join('\n');
  for (const v of ['m.hole', 'm.name', 'm.par', 'm.piece', 'p.name', 'L.name', 'chk.text']) {
    const raw = new RegExp(`\\$\\{${v.replace('.', '\\.')}\\b`);
    assert.ok(!raw.test(sinks), `${v} reaches an HTML sink unescaped`);
  }
  // the hud flash text is built with DOM calls
  assert.ok(!/m\.innerHTML = text/.test(readFileSync('src/game/hud.js', 'utf8')));
});

test('an "evil name" sketch loads as plain data: meta is whitelisted and typed', () => {
  const { sketch, warnings } = readSketchFile(JSON.parse(JSON.stringify(file({
    hole: { hole: EVIL, name: EVIL, par: '<b>4</b>', biome: 'meadow-day', onload: 'x', ob: { x0: 'a' } },
  }))));
  assert.equal(sketch.meta.name, EVIL.slice(0, SKETCH_LIMITS.str)); // kept as text; the tool shows it through esc
  assert.ok(!/[<>"']/.test(esc(sketch.meta.name)));
  assert.equal(sketch.meta.par, undefined);
  assert.equal(sketch.meta.onload, undefined);
  assert.equal(sketch.meta.ob, undefined);
  assert.ok(warnings.some(w => /par ignored/.test(w)) && warnings.some(w => /onload/.test(w)), warnings.join(' | '));
  assert.throws(() => readSketchFile(file({ hole: { name: { toString: 1 } } })), /hole\.name must be text/);
});

test('__proto__ / constructor keys in a sketch file are inert', () => {
  const f = JSON.parse(`{"format":"${FORMAT}","version":${VERSION},"tee":[0,0],"cup":[0,-100],"land":{"pts":[]},
    "hole":{"__proto__":{"polluted":1},"name":"x"},
    "markers":[{"role":"tree","piece":null,"x":1,"z":-5,"__proto__":{"polluted":1}},{"role":"__proto__","x":1,"z":1}],
    "bunkers":[{"pts":[[0,-50],[4,-50],[4,-54]],"blob":{"cx":1,"__proto__":{"polluted":1}}}]}`);
  assert.throws(() => readSketchFile(f), /markers\[1\]: needs a known role/);
  f.markers.pop();
  const { sketch } = readSketchFile(f);
  assert.equal({}.polluted, undefined);
  assert.equal(sketch.meta.polluted, undefined);
  assert.equal(sketch.markers[0].polluted, undefined);
  assert.equal(sketch.shapes.find(s => s.kind === 'bunker').blob, undefined, 'a blob with a __proto__ key is dropped');
  assert.equal(Object.getPrototypeOf(sketch.meta), Object.prototype);
});

test('oversized sketch files: counts are trimmed with a warning, far coordinates are refused', () => {
  const L = SKETCH_LIMITS;
  const ring = n => Array.from({ length: n }, (_, i) => [Math.round(Math.cos(i) * 50), Math.round(Math.sin(i) * 50) - 100]);
  const big = readSketchFile(file({
    markers: Array.from({ length: L.markers + 50 }, (_, i) => ({ role: 'tree', piece: null, x: i % 100, z: -i % 300 })),
    bunkers: Array.from({ length: L.shapes + 10 }, () => ({ pts: ring(3) })),
    fairwayShapes: [{ pts: ring(L.points + 100) }],
    notes: Array.from({ length: L.notes + 5 }, () => ({ x: 0, z: 0, text: 'n'.repeat(L.text + 10) })),
    arrows: Array.from({ length: L.arrows + 5 }, () => ({ from: [0, 0], to: [1, 1] })),
  }));
  const sk = big.sketch;
  assert.equal(sk.markers.length, L.markers);
  assert.ok(sk.shapes.length <= L.shapes);
  assert.ok(sk.shapes.every(s => s.pts.length <= L.points));
  assert.equal(sk.notes.length, L.notes);
  assert.ok(sk.notes.every(n => n.text.length <= L.text));
  assert.equal(sk.arrows.length, L.arrows);
  for (const what of ['markers', 'bunkers', 'notes', 'arrows', 'points']) assert.ok(big.warnings.some(w => w.includes(what)), `no warning for ${what}: ${big.warnings.join(' | ')}`);
  // a herd count that would hang the canvas
  assert.equal(fromFile(file({ markers: [{ role: 'animals', piece: 'cow', x: 0, z: -50, count: 1e9 }] })).markers[0].count, L.herd);
  // coordinates: far away or not numbers → refused
  assert.throws(() => fromFile(file({ bunkers: [{ pts: [[0, 0], [1e7, 0], [0, 1]] }] })), /more than 5000 m/);
  assert.throws(() => fromFile(file({ markers: [{ role: 'tree', x: 1e9, z: 0 }] })), /markers\[0\]/);
  assert.throws(() => fromFile(file({ notes: [{ x: 'a', z: 0, text: 'x' }] })), /notes\[0\]/);
  assert.throws(() => fromFile(file({ markers: 'lots' })), /markers must be a list/);
  assert.throws(() => fromFile(file({ arrows: [{ from: [0, 0], to: [0, 1], drop: 'x' }] })), /drop must be a number/);
  assert.throws(() => fromFile(null), /not a Pocket Links sketch/);
});

test('a poisoned autosave is cleaned the same way, the picture name is capped', () => {
  const raw = { ...fromFile(file({})), meta: { name: EVIL, junk: 1 }, picture: { name: 'p'.repeat(5000), w: 10, h: 10, x: 0, z: 0, scale: 1 } };
  const sk = restoreSketch(JSON.parse(JSON.stringify(raw)));
  assert.equal(sk.meta.junk, undefined);
  assert.ok(sk.picture.name.length <= 200);
  assert.equal(cleanPicture({ name: EVIL, w: 1, h: 1, x: 0, z: 0, scale: 1 }).name, EVIL); // text, shown through esc
});

test('?hole= / ?scenario= / ?set= / ?biome= with __proto__, constructor, toString are inert (notice + default)', () => {
  for (const id of ['__proto__', 'constructor', 'toString', 'hasOwnProperty', 'valueOf']) {
    const h = resolveHole(id);
    assert.equal(h.unknown, true, id);
    assert.equal(h.hole.id, DEFAULT_HOLE, id);
    assert.deepEqual(resolveScenario(id), { scenario: null, unknown: true }, id);
    assert.equal(resolveSet(id), null, id);
    assert.equal(Object.hasOwn(BIOMES, id), false, id); // main.js: ?biome= is matched with Object.hasOwn
    assert.throws(() => resolveBiome(id), /unknown biome set/, id);
  }
});
