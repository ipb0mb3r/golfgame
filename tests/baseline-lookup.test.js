// GB6 (Gate B maint M4): baseline data is matched by shot name, and a mismatch fails loudly.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { exceptionsByName, pairV2, v1Name } from './baseline-lookup.js';
import { EXCEPTIONS } from './baseline-exceptions.js';
import { SHOTS } from './baseline-v2.shots.js';

const v1 = JSON.parse(readFileSync(new URL('./fixtures/baseline.json', import.meta.url), 'utf8')).shots;
const v2 = JSON.parse(readFileSync(new URL('./fixtures/baseline-v2.json', import.meta.url), 'utf8')).shots;

test('v1: every shot has a unique name, and every exception finds its shot by name', () => {
  assert.equal(new Set(v1.map(v1Name)).size, v1.length);
  const byName = exceptionsByName(v1);
  assert.equal(byName.size, Object.keys(EXCEPTIONS).length);
  for (const [name, ex] of byName) assert.ok(name.startsWith(`${ex.name} #`), name);
});

test('v1: an exception keyed by name works, a wrong number or an unknown name fails loudly', () => {
  const ex = { name: 'h1 hook', task: 'X', end: { x: 0, z: 0 }, why: '' };
  assert.equal(exceptionsByName(v1, { 'h1 hook #1': ex }).get('h1 hook #1'), ex);
  assert.throws(() => exceptionsByName(v1, { 2: ex }), /is for "h1 hook" but shot #2/);
  assert.throws(() => exceptionsByName(v1, { 99: ex }), /no shot #99/);
  assert.throws(() => exceptionsByName(v1, { 'h1 hook #9': ex }), /names no v1 shot/);
  assert.throws(() => exceptionsByName(v1, { 6: ex, 'h1 hook #1': ex }), /two baseline exceptions/);
});

test('v2: the definitions and the recorded results pair up by name; a name on one side only fails loudly', () => {
  const pairs = pairV2(SHOTS, v2);
  assert.equal(pairs.length, SHOTS.length);
  for (const { def, end } of pairs) assert.ok(end && Number.isFinite(end.x), def.name);
  // order does not matter
  assert.deepEqual(pairV2(SHOTS, [...v2].reverse()).map(p => p.end), pairs.map(p => p.end));
  assert.throws(() => pairV2([...SHOTS, { name: 'brand new shot' }], v2), /not recorded: brand new shot/);
  assert.throws(() => pairV2(SHOTS.slice(1), v2), new RegExp(`recorded but not defined: ${SHOTS[0].name.replace(/[()+]/g, '\\$&')}`));
  assert.throws(() => pairV2([...SHOTS, SHOTS[0]], v2), /two shots named/);
});
