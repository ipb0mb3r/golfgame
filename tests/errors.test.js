// X82: one error can't freeze the game: what is told, when the player is offered a reload, and that the camera
// planner's guard stays out of the tests' way.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { reportOnce, createFailStreak } from '../src/game/errors.js';

test('X82: an error is told once, to the console and to the page', () => {
  const logged = [], reported = [], was = [console.error, globalThis.reportError];
  console.error = (...a) => logged.push(a);
  globalThis.reportError = e => reported.push(e);
  try {
    for (let i = 0; i < 60; i++) reportOnce('frame loop', new Error('boom'));
    reportOnce('frame loop', new Error('another'));
  } finally { [console.error, globalThis.reportError] = was; }
  assert.equal(logged.length, 2);
  assert.deepEqual(reported.map(e => e.message), ['boom', 'another']);
});

test('X82: the reload is offered after about 2 s of nothing but failed frames', () => {
  const s = createFailStreak();
  let t = 0;
  for (; t < 1900; t += 1000 / 60) assert.equal(s.fail(t), false, `${t} ms`);
  for (; t < 2100; t += 1000 / 60) s.fail(t);
  assert.equal(s.fail(t), true);
  s.ok(); // one good frame starts it over
  assert.equal(s.fail(t + 16), false);
  assert.equal(s.fail(t + 3600_000), false, 'a sleeping tab between two failed frames');
});

test('X82: the frame loop asks for the next frame before it does anything else', () => {
  assert.match(readFileSync('src/game/main.js', 'utf8'), /function frame\(\) \{\s+requestAnimationFrame\(frame\);\s+try \{/);
});
