// GB5 (Gate B compat B1): index.html preloads the whole start-up module graph, and the list can't go stale.
// GB9 (scal S7): the game's graph holds only the real biome sets.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { moduleGraph, currentList, staticImports, ENTRY } from '../tools/modulepreload.mjs';
import { BIOMES as REAL } from '../src/biomes/index.js';
import { BIOMES as ALL, DEV_BIOMES, resolveBiome } from '../src/biomes/dev-index.js';

const html = readFileSync('index.html', 'utf8');

test('the modulepreload list in index.html is exactly the static import graph of main.js (node tools/modulepreload.mjs)', () => {
  const graph = moduleGraph(ENTRY, html), list = currentList(html);
  assert.ok(list, 'index.html has the modulepreload markers');
  assert.deepEqual(list, graph, 'stale: run node tools/modulepreload.mjs');
  assert.equal(list[0], ENTRY);
  assert.ok(list.includes('vendor/three-0.187.0/three.module.js') && list.includes('vendor/three-0.187.0/three.core.js'), 'three through the import map');
  for (const f of list) assert.ok(existsSync(f), f);
  // the links come after the import map (a preload of a mapped module must see the map)
  assert.ok(html.indexOf('<script type="importmap">') < html.indexOf('rel="modulepreload"'));
});

test('staticImports: static imports and re-exports count; dynamic import() and comments do not', () => {
  const src = `import a from './a.js';\nimport { b,\n c } from "./b.js";\nexport * from './c.js';\nimport './d.js';\n// import x from './no1.js';\n/* import y from './no2.js' */\nconst m = await import('./no3.js');\nexport const z = 1;`;
  assert.deepEqual(staticImports(src), ['./a.js', './b.js', './c.js', './d.js']);
});

test('GB5 (Gate B compat B1): Tee off reads "Loading…" (disabled) until main.js has loaded, then "Tee off"', () => {
  assert.match(html, /<button class="big" id="startBtn" disabled data-boot>Loading…<\/button>/);
  const main = readFileSync('src/game/main.js', 'utf8');
  assert.match(main, /b\.removeAttribute\('data-boot'\); b\.disabled = false; b\.textContent = 'Tee off';/);
});

test('GB9 (Gate B scal S7): the game ships only the real biome sets; the dev sets load for ?biome= links and tests', () => {
  const graph = moduleGraph(ENTRY, html);
  assert.ok(!graph.some(f => /src\/biomes\/(test-|dev-index)/.test(f)), graph.filter(f => f.includes('biomes/')).join(', '));
  for (const id of Object.keys(REAL)) assert.ok(!id.startsWith('test-'), id);
  assert.ok(Object.keys(DEV_BIOMES).length > 0 && Object.keys(DEV_BIOMES).every(id => id.startsWith('test-')));
  assert.deepEqual(Object.keys(ALL).sort(), [...Object.keys(REAL), ...Object.keys(DEV_BIOMES)].sort());
  assert.equal(resolveBiome('test-models').id, 'test-models'); // registered once dev-index.js is imported
  assert.match(readFileSync('src/game/main.js', 'utf8'), /await import\('\.\.\/biomes\/dev-index\.js'\)/);
});
