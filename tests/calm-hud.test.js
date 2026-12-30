// HC2: when the lie pill shows, when the teaching hints stop, and that blocked storage still counts for the visit
import test from 'node:test';
import assert from 'node:assert/strict';
import { lieMatters, teachingLearned, countSwing } from '../src/core/calmHud.js';
import { LEARNED } from '../src/core/config.js';
import { BASE_SURFACES } from '../src/core/surfaces.js';
import { DEFAULT_SETTINGS, parseSettings, serializeSettings } from '../src/core/menu.js';
import { loadSettings, saveSettings } from '../src/game/settings.js';

const fresh = () => parseSettings(null);
const full = { putt: false, outcome: 'normal' }, putt = { putt: true, outcome: 'normal' };

test('the lie pill shows only on ground that makes the shot harder', () => {
  const shown = id => lieMatters(BASE_SURFACES[id]);
  for (const id of ['tee', 'fairway', 'green']) assert.equal(shown(id), false, id);
  for (const id of ['fringe', 'rough', 'sand', 'rock', 'deepRough']) assert.equal(shown(id), true, id);
  // a putt has no accuracy click: only less power counts
  assert.equal(lieMatters({ maxPower: 1, sweetScale: .7 }, true), false);
  assert.equal(lieMatters({ maxPower: .85, sweetScale: .7 }, true), true);
  assert.equal(lieMatters({ maxPower: 1, sweetScale: .7 }), true);
});

test('the swing hints stop after LEARNED.fullSwings completed swings, the putt hints after LEARNED.putts', () => {
  const c = fresh();
  for (let i = 0; i < LEARNED.fullSwings; i++) {
    assert.equal(teachingLearned({ state: 'aim' }, c), false);
    assert.equal(countSwing(c, full), true);
  }
  for (const state of ['aim', 'power', 'grace', 'runon', 'accuracy']) assert.equal(teachingLearned({ state }, c), true, state);
  assert.equal(teachingLearned({ state: 'aim', putt: true }, c), false, 'putting is its own lesson');
  for (let i = 0; i < LEARNED.putts; i++) countSwing(c, putt);
  assert.equal(teachingLearned({ state: 'aim', putt: true }, c), true);
  assert.equal(countSwing(c, full), false, 'nothing more to save');
  assert.equal(countSwing(c, putt), false);
});

test('a shanked or topped shot teaches nothing', () => {
  const c = fresh();
  for (const outcome of ['shank', 'topped', 'cancel']) assert.equal(countSwing(c, { putt: false, outcome }), false, outcome);
  assert.equal(c.swingsLearned, 0);
});

test('a red warning, "No power!" and the flyover line always show', () => {
  const c = { swingsLearned: 99, puttsLearned: 99 };
  assert.equal(teachingLearned({ state: 'aim', warn: true }, c), false);
  for (const state of ['nopower', 'flyover']) for (const p of [false, true]) assert.equal(teachingLearned({ state, putt: p }, c), false, state);
});

test('the counts are saved with the settings; a bad value starts again from 0', () => {
  const s = parseSettings(serializeSettings({ ...DEFAULT_SETTINGS, swingsLearned: 2, puttsLearned: 1 }));
  assert.equal(s.swingsLearned, 2); assert.equal(s.puttsLearned, 1);
  for (const bad of ['-1', '1.5', '"3"', 'null', '{}']) assert.equal(parseSettings(`{"swingsLearned":${bad}}`).swingsLearned, 0, bad);
});

test('blocked storage: the counts still work within the visit', () => {
  const had = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('blocked'); } });
  try {
    const s = loadSettings();
    for (let i = 0; i < LEARNED.fullSwings; i++) { countSwing(s, full); assert.equal(saveSettings(s), false); }
    assert.equal(teachingLearned({ state: 'aim' }, s), true);
  } finally {
    if (had) Object.defineProperty(globalThis, 'localStorage', had); else delete globalThis.localStorage;
  }
});
