// GB4 (Gate B compat B3, B4): weak-phone safety. The painted course map fits the GPU's texture limit, and a lost
// WebGL context shows a message instead of a black screen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { paintRes } from '../src/core/ground.js';
import { PAINT_LIMITS } from '../src/core/config.js';
import { HOLES } from '../src/holes/sets.js';

test('paintRes: the hole\'s own px per m where it fits; lowered to the GPU limit / PAINT_LIMITS.maxSide where not', () => {
  const map = { x0: -100, x1: 100, z0: -550, z1: 50 }; // 200 x 600 m
  assert.deepEqual(paintRes(map, 5), { res: 5, W: 1000, H: 3000, clamped: false });
  assert.deepEqual(paintRes(map, 5, 16384), { res: 5, W: 1000, H: 3000, clamped: false });
  const small = paintRes(map, 5, 2048);
  assert.ok(small.clamped && small.H <= 2048 && small.H > 2040, JSON.stringify(small));
  const capped = paintRes(map, 10); // 6000 px > the 4096 cap even on a big GPU
  assert.ok(capped.clamped && Math.max(capped.W, capped.H) <= PAINT_LIMITS.maxSide);
  assert.equal(paintRes(map, 5, 0).res, 5, '0 = limit unknown: only the cap applies');
});

test('every hole paints at its own resolution today (nothing gets blurrier), and fits a 2048 px GPU when clamped', () => {
  for (const h of Object.values(HOLES)) {
    const r = paintRes(h.map, h.scenery.paint.res);
    assert.equal(r.clamped, false, `${h.id}: ${r.W} x ${r.H}`);
    const weak = paintRes(h.map, h.scenery.paint.res, 2048);
    assert.ok(Math.max(weak.W, weak.H) <= 2048, h.id);
  }
});

test('the painter uses paintRes with the renderer\'s maxTextureSize', () => {
  const painter = readFileSync('src/game/coursePainter.js', 'utf8'), session = readFileSync('src/game/sessionScene.js', 'utf8'); // L2: the scene build moved out of session.js
  assert.equal(painter.match(/paintRes\(map, hole\.scenery\.paint\.res, maxTexture\)/g)?.length, 2);
  assert.match(session, /maxTexture: renderer\.capabilities\?\.maxTextureSize/);
});

test('a lost WebGL context shows "Graphics stopped, tap to reload"; a restored one hides it', () => {
  const html = readFileSync('index.html', 'utf8'), main = readFileSync('src/game/main.js', 'utf8');
  assert.match(html, /id="glLost" class="overlay hidden"[\s\S]*Graphics stopped, tap to reload/);
  assert.match(main, /addEventListener\('webglcontextlost', e => \{ e\.preventDefault\(\); \$\('glLost'\)\.classList\.remove\('hidden'\)/);
  assert.match(main, /addEventListener\('webglcontextrestored', \(\) => \{ \$\('glLost'\)\.classList\.add\('hidden'\)/);
  assert.match(main, /\$\('glLost'\)\.addEventListener\('click', \(\) => location\.reload\(\)\)/);
});
