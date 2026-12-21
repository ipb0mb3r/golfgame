// TL5 sound v0: the event → sound rules (core/sound.js + config/audio.js), the Sound setting, and the game's
// player (src/game/audio.js) with a fake backend (no real AudioContext in Node).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { soundFor, clickSound, levelGain, soundOn, ambienceFor, holeHasWater, loopWindow } from '../src/core/sound.js';
import { TUNABLES, SOUND_FILES, SOUND_EVENTS, SOUND_LEVELS, SOUND_DEFAULT, AMBIENCE } from '../src/core/config.js';
import { getHole } from '../src/holes/sets.js';
import { BIOMES } from '../src/biomes/index.js';
import { parseSettings, serializeSettings, SOUND, DEFAULT_SETTINGS } from '../src/core/menu.js';
import { createEmitter, SESSION_EVENTS } from '../src/core/events.js';
import { createAudio } from '../src/game/audio.js';
import { existsSync } from 'node:fs';

const defaults = Object.fromEntries(Object.entries(TUNABLES).map(([k, t]) => [k, t.def]));
const id = (name, p, tune = defaults) => soundFor(name, p, { tune })?.id ?? null;

test('TL5: every sound file exists as .ogg and .mp3, and every rule names one of them and a SOUND_* tunable', () => {
  for (const f of SOUND_FILES) for (const ext of ['ogg', 'mp3']) assert.ok(existsSync(`assets/sounds/${f}.${ext}`), `${f}.${ext}`);
  for (const [name, rules] of Object.entries(SOUND_EVENTS)) {
    assert.ok(Object.hasOwn(SESSION_EVENTS, name), `${name} is a session event`);
    for (const r of rules) {
      if (r.sound === null) continue;
      assert.ok(SOUND_FILES.includes(r.sound), r.sound);
      assert.ok(Object.hasOwn(TUNABLES, r.gain) && r.gain.startsWith('SOUND_'), r.gain);
      if (r.minSpeed) assert.ok(Object.hasOwn(TUNABLES, r.minSpeed), r.minSpeed);
    }
  }
});

test('TL5 + SND1: launch: perfect timing → hit-perfect, otherwise hit-good; a putt is the putt-tap, quieter', () => {
  assert.equal(id('launch', { kind: 'full', err: 0, outcome: 'normal' }), 'hit-perfect');
  assert.equal(id('launch', { kind: 'full', err: 0.08, outcome: 'normal' }), 'hit-good');
  assert.equal(id('launch', { kind: 'full', err: -0.6, outcome: 'shank' }), 'hit-good');
  assert.equal(id('launch', { kind: 'full', err: 0, outcome: 'topped' }), 'hit-good');
  const putt = soundFor('launch', { kind: 'putt', err: 0, outcome: 'normal' }, { tune: defaults });
  const full = soundFor('launch', { kind: 'full', err: 0.1, outcome: 'normal' }, { tune: defaults });
  assert.equal(putt.id, 'putt-tap');
  assert.ok(putt.gain < full.gain, 'a putt is quieter');
  // SND1: a full swing whooshes (quiet); a putt or a swing with no shot does not
  const sw = soundFor('swing', { club: '1w', acc: 0, outcome: 'normal', putt: false }, { tune: defaults });
  assert.equal(sw.id, 'swing');
  assert.ok(sw.gain < full.gain, 'the whoosh is quieter than the hit');
  assert.equal(id('swing', { club: '7i', outcome: 'shank', putt: false }), 'swing');
  assert.equal(id('swing', { club: 'pt', outcome: 'normal', putt: true }), null);
  assert.equal(id('swing', { club: '1w', outcome: 'cancel', putt: false }), null);
  assert.equal(id('swing', { club: '1w', outcome: 'normal', putt: false }, { ...defaults, SOUND_SWING: 0 }), null, 'SOUND_SWING:0 = no whoosh');
});

test('TL5: land: sand → land-sand, any other ground → land-grass, water / OB → nothing; bounces quieter, slow ones silent', () => {
  assert.equal(id('land', { surface: 'sand', speed: 20, first: true }), 'land-sand');
  for (const s of ['fairway', 'rough', 'green', 'fringe', 'tee', 'rock', 'deepRough']) assert.equal(id('land', { surface: s, speed: 20, first: true }), 'land-grass', s);
  for (const s of ['water', 'ob']) assert.equal(id('land', { surface: s, speed: 20, first: true }), null, s);
  const land = soundFor('land', { surface: 'fairway', speed: 20 }, { tune: defaults });
  const bounce = soundFor('bounce', { surface: 'fairway', speed: 20 }, { tune: defaults });
  assert.equal(bounce.id, 'land-grass');
  assert.ok(bounce.gain < land.gain);
  assert.equal(id('bounce', { surface: 'sand', speed: 20 }), 'land-sand');
  assert.equal(id('bounce', { surface: 'fairway', speed: defaults.SOUND_BOUNCE_MIN_SPEED / 2 }), null);
  assert.equal(id('bounce', { surface: 'fairway', speed: 20 }, { ...defaults, SOUND_BOUNCE: 0 }), null, 'SOUND_BOUNCE:0 = no bounce sounds');
});

test('TL5: water penalty → splash (OB silent), holed → cup (lip-out silent), the meter and the rest are silent', () => {
  assert.equal(id('penalty', { kind: 'water', surface: 'water' }), 'splash');
  assert.equal(id('penalty', { kind: 'ob', surface: 'ob' }), null);
  assert.equal(id('cup', { result: 'in', how: 'roll' }), 'cup');
  assert.equal(id('cup', { result: 'in', how: 'fly' }), 'cup');
  assert.equal(id('cup', { result: 'lipout', how: 'roll' }), null);
  for (const n of ['start', 'power', 'accuracy', 'missed', 'roll', 'rest', 'hit', 'holeEnd', 'toString', '__proto__']) assert.equal(id(n, {}), null, n);
  assert.equal(clickSound({ tune: defaults }).id, 'click');
});

test('TL5: the Sound setting: Off / Low / Medium / High, default Medium, saved and parsed like the others', () => {
  assert.deepEqual([...SOUND], ['off', 'low', 'medium', 'high']);
  assert.equal(DEFAULT_SETTINGS.sound, 'medium');
  assert.equal(SOUND_DEFAULT, 'medium');
  for (const v of SOUND) assert.equal(parseSettings(serializeSettings({ ...DEFAULT_SETTINGS, sound: v })).sound, v);
  for (const bad of ['"loud"', '0', 'true', 'null']) assert.equal(parseSettings(`{"sound":${bad}}`).sound, 'medium', bad);
  assert.ok(levelGain('low', defaults) < levelGain('medium', defaults) && levelGain('medium', defaults) < levelGain('high', defaults));
  assert.equal(levelGain('off', defaults), 0);
  assert.equal(soundOn('off'), false);
  assert.equal(soundOn('high'), true);
  assert.equal(levelGain('high', { ...defaults, SOUND_VOLUME: 0.5 }), SOUND_LEVELS.high * 0.5);
});

// A fake Web Audio backend: records what it was asked to do
function fakeBackend({ ext = 'mp3', missing = [] } = {}) {
  const log = { starts: 0, suspends: 0, loads: [], plays: [], loops: [], bedLevels: [] };
  return {
    log,
    ext: types => (types.some(t => t.ext === ext) ? ext : null),
    start() { log.starts++; return true; },
    suspend() { log.suspends++; },
    load(url) { log.loads.push(url); return missing.some(m => url.includes(m)) ? Promise.reject(new Error('404')) : Promise.resolve({ url }); },
    play(buf, gain) { log.plays.push({ url: buf.url, gain }); return true; },
    // SND1: the looping beds and their master level
    loop(buf, gain, win, fadeIn) { const b = { url: buf.url, gain, win, fadeIn, stopped: null }; log.loops.push(b); return { stop(sec) { b.stopped = sec; } }; },
    bedLevel(v) { log.bedLevels.push(v); },
    window: () => ({ start: 0.05, end: 20.05 }),
    get state() { return 'running'; },
  };
}
const shot = em => {
  em.emit('launch', { kind: 'full', err: 0, outcome: 'normal' });
  em.emit('land', { surface: 'sand', speed: 20, first: true });
  em.emit('penalty', { kind: 'water', surface: 'water' });
  em.emit('cup', { result: 'in', how: 'roll' });
};

test('TL5: nothing is made or fetched before the first gesture; then the files load once and the events play', async () => {
  const fake = fakeBackend();
  let made = 0;
  const audio = createAudio({ level: 'medium', makeBackend: () => (made++, fake), tune: defaults });
  const em = createEmitter();
  audio.attach(em);
  shot(em);
  assert.equal(made, 0);
  assert.equal(fake.log.loads.length, 0);
  audio.unlock();
  audio.unlock();
  await audio.loaded();
  assert.equal(made, 1, 'one backend (one AudioContext)');
  assert.equal(fake.log.loads.length, SOUND_FILES.length, 'each file fetched once');
  assert.ok(fake.log.loads.every(u => u.startsWith('assets/sounds/') && u.endsWith('.mp3')));
  shot(em);
  assert.deepEqual(fake.log.plays.map(p => p.url.split('/').pop()), ['hit-perfect.mp3', 'land-sand.mp3', 'splash.mp3', 'cup.mp3']);
  assert.ok(fake.log.plays.every(p => p.gain > 0));
  // the ogg type is picked where the browser plays it
  const ogg = fakeBackend({ ext: 'ogg' });
  const a2 = createAudio({ level: 'high', makeBackend: () => ogg });
  a2.unlock(); await a2.loaded();
  assert.ok(ogg.log.loads.every(u => u.endsWith('.ogg')));
});

test('TL5: Off (or ?sound=0) makes no backend and plays nothing; a missing file is silent, never an error', async () => {
  for (const opts of [{ level: 'off' }, { level: 'high', forceOff: true }]) {
    let made = 0;
    const audio = createAudio({ ...opts, makeBackend: () => (made++, fakeBackend()) });
    const em = createEmitter({ onError: e => { throw e; } });
    audio.attach(em);
    audio.unlock(); shot(em); audio.setHidden(true); audio.setHidden(false);
    assert.equal(made, 0, JSON.stringify(opts));
    assert.equal(audio.press({ closest: () => ({ disabled: false, matches: () => false }) }), false);
  }
  // switching to Off later: the context is suspended and nothing plays
  const fake = fakeBackend({ missing: ['cup.'] });
  const audio = createAudio({ level: 'low', makeBackend: () => fake, tune: defaults });
  const em = createEmitter({ onError: e => { throw e; } });
  audio.attach(em);
  audio.unlock(); await audio.loaded();
  assert.ok(!audio.info.loaded.includes('cup'));
  shot(em); // cup.mp3 failed: no play, no throw
  assert.equal(fake.log.plays.length, 3);
  audio.setLevel('off');
  assert.equal(fake.log.suspends, 1);
  shot(em);
  assert.equal(fake.log.plays.length, 3);
  // a backend that can't play any type, or throws, is silent too
  const broken = createAudio({ level: 'high', makeBackend: () => { throw new Error('no audio'); } });
  broken.unlock(); broken.attach(em); shot(em);
});

test('TL5: a hidden tab suspends, the clicks skip SWING, and no listener is left after detach / dispose', async () => {
  const fake = fakeBackend();
  const audio = createAudio({ level: 'medium', makeBackend: () => fake, tune: defaults });
  audio.unlock(); await audio.loaded();
  const btn = (swing, disabled = false) => ({ closest: () => ({ disabled, matches: sel => swing && sel.includes('#swingBtn') }) });
  assert.equal(audio.press(btn(false)), true);
  assert.equal(audio.press(btn(true)), false);
  assert.equal(audio.press(btn(false, true)), false);
  assert.equal(audio.press({ closest: () => null }), false);
  audio.setHidden(true);
  assert.equal(fake.log.suspends, 1);
  assert.equal(audio.press(btn(false)), false);
  audio.setHidden(false);
  assert.equal(audio.press(btn(false)), true);
  // one hole after another: attach replaces, detach removes
  const a = createEmitter(), b = createEmitter();
  audio.attach(a);
  assert.equal(a.count, 1);
  audio.attach(a);
  assert.equal(a.count, 1, 'attaching twice keeps one listener');
  audio.attach(b);
  assert.equal(a.count, 0, 'the old hole has no listener left');
  assert.equal(b.count, 1);
  audio.detach();
  assert.equal(b.count, 0);
  assert.equal(audio.attached, false);
  // a session's dispose() clears its events (TL3): detaching afterwards is harmless
  audio.attach(a); a.clear(); audio.detach();
  assert.equal(a.count, 0);
});

test('TL5: bindPage adds its page listeners once and removes them all', () => {
  const added = [];
  const doc = { hidden: false, addEventListener: (n, f, c) => added.push([n, f, !!c]), removeEventListener: (n, f, c) => { const i = added.findIndex(x => x[0] === n && x[1] === f && x[2] === !!c); assert.ok(i >= 0, n); added.splice(i, 1); } };
  const unbind = createAudio({ level: 'off' }).bindPage(doc);
  assert.deepEqual(added.map(x => x[0]).sort(), ['keydown', 'keydown', 'pointerdown', 'pointerdown', 'touchend', 'visibilitychange']);
  unbind();
  assert.equal(added.length, 0);
});

test('SF1: Enter / Space on a focused button plays the click; other keys and repeats do not', async () => {
  const fake = fakeBackend();
  const audio = createAudio({ level: 'medium', makeBackend: () => fake, tune: defaults });
  audio.unlock(); await audio.loaded();
  const handlers = {};
  const doc = { hidden: false, addEventListener: (ev, fn) => { (handlers[ev] ??= []).push(fn); }, removeEventListener: (ev, fn) => { handlers[ev] = handlers[ev].filter(f => f !== fn); } };
  const off = audio.bindPage(doc);
  const target = swing => ({ closest: () => ({ disabled: false, matches: sel => swing && sel.includes('#swingBtn') }) });
  const press = (key, swing = false, repeat = false) => { const n = fake.log.plays.length; for (const f of handlers.keydown) f({ key, repeat, target: target(swing) }); return fake.log.plays.length - n; };
  assert.equal(press('Enter'), 1);
  assert.equal(press(' '), 1);
  assert.equal(press('a'), 0);
  assert.equal(press('Enter', false, true), 0, 'a held key clicks once');
  assert.equal(press(' ', true), 0, 'SWING is silent');
  off();
  assert.equal(handlers.keydown.length, 0, 'every listener is removed');
});

// --- SND1: ambience ---
test('SND1: every ambience file exists; each real biome set has a bed; the water bed is quieter', () => {
  for (const f of AMBIENCE.files) for (const ext of ['ogg', 'mp3']) assert.ok(existsSync(`assets/sounds/${f}.${ext}`), `${f}.${ext}`);
  for (const f of [...Object.values(AMBIENCE.beds), AMBIENCE.fallback, AMBIENCE.water]) assert.ok(AMBIENCE.files.includes(f), f);
  for (const b of Object.keys(BIOMES)) assert.ok(Object.hasOwn(AMBIENCE.beds, b), `biome ${b} names a bed`);
  for (const k of ['SOUND_AMBIENCE', 'SOUND_AMB_WATER', 'SOUND_AMB_FADE_IN', 'SOUND_AMB_FADE_OUT']) assert.ok(Object.hasOwn(TUNABLES, k), k);
  const dry = { features: { ponds: [] } }, wet = { features: { ponds: [{}] } };
  assert.deepEqual(ambienceFor({ biome: 'meadow-day', hole: dry }, { tune: defaults }).map(b => b.id), ['amb-meadow']);
  assert.deepEqual(ambienceFor({ biome: 'alpine-day', hole: dry }, { tune: defaults }).map(b => b.id), ['amb-alpine']);
  const two = ambienceFor({ biome: 'meadow-day', hole: wet }, { tune: defaults });
  assert.deepEqual(two.map(b => b.id), ['amb-meadow', 'amb-water']);
  assert.ok(two[1].gain < two[0].gain, 'the water is mixed in quieter');
  assert.deepEqual(ambienceFor({ biome: 'test-trees', hole: dry }, { tune: defaults }).map(b => b.id), [AMBIENCE.fallback], 'an unlisted set: the fallback');
  assert.deepEqual(ambienceFor({ biome: 'meadow-day', hole: wet }, { tune: { ...defaults, SOUND_AMBIENCE: 0 } }), [], 'SOUND_AMBIENCE:0 = none');
  assert.deepEqual(ambienceFor({ biome: 'meadow-day', hole: wet }, { tune: { ...defaults, SOUND_AMB_WATER: 0 } }).map(b => b.id), ['amb-meadow']);
  assert.deepEqual(ambienceFor({}, { tune: defaults }).map(b => b.id), [AMBIENCE.fallback], 'no hole: no throw');
});

test('SND1: water is read from the hole data (ponds, a pond, a creek)', () => {
  assert.equal(holeHasWater(null), false);
  assert.equal(holeHasWater({ features: { ponds: [], creek: null } }), false);
  assert.equal(holeHasWater({ features: { creek: { pts: [] } } }), true);
  assert.equal(holeHasWater({ features: { pond: {} } }), true);
  // real holes (checked against a 3 m surfaceAt sweep of every hole when this was written)
  for (const [id, w] of [['mdw-01', false], ['mdw-05', true], ['alp-01', true], ['alp-05', false], ['pl-01', true], ['pl-03', false]]) {
    assert.equal(holeHasWater(getHole(id)), w, id);
  }
});

test('SND1: the gapless loop window skips an mp3 decode\'s leading / trailing silence', () => {
  const rate = 1000, body = n => Float32Array.from({ length: n }, (_, i) => 0.2 * Math.sin(i / 3) + 0.3);
  const plain = body(20 * rate);
  assert.deepEqual(loopWindow(plain, rate, { length: 20, silence: 1e-4, maxLead: 0.25 }), { start: 0, end: 20 });
  // 50 ms encoder delay + 60 ms padding: the window is the 20 s in between
  const padded = new Float32Array(50 + 20 * rate + 60); padded.set(plain, 50);
  const w = loopWindow(padded, rate, { length: 20, silence: 1e-4, maxLead: 0.25 });
  assert.ok(Math.abs(w.start - 0.05) < 1e-9 && Math.abs(w.end - 20.05) < 1e-9, JSON.stringify(w));
  // shorter than `length`: ends at its last sound
  const short = new Float32Array(10 * rate + 30); short.set(body(10 * rate));
  assert.ok(Math.abs(loopWindow(short, rate, { length: 20, silence: 1e-4, maxLead: 0.25 }).end - 10) < 1e-9);
  // a long quiet start is not a gap (more than maxLead): loops whole; silence loops whole; nothing → 0
  const quiet = new Float32Array(rate); quiet.set(body(500), 500);
  assert.equal(loopWindow(quiet, rate, { length: 0, silence: 1e-4, maxLead: 0.25 }).start, 0);
  assert.deepEqual(loopWindow(new Float32Array(rate), rate, { length: 20, silence: 1e-4, maxLead: 0.25 }), { start: 0, end: 1 });
  assert.deepEqual(loopWindow(new Float32Array(0), rate), { start: 0, end: 0 });
});

const tick = () => new Promise(r => setTimeout(r, 0));
test('SND1: the ambience waits for the first gesture, loads only its beds, fades in, pauses, fades out on hole end / detach', async () => {
  const fake = fakeBackend();
  const audio = createAudio({ level: 'medium', makeBackend: () => fake, tune: defaults });
  const em = createEmitter({ onError: e => { throw e; } });
  const beds = [{ id: 'amb-meadow', gain: 0.8 }, { id: 'amb-water', gain: 0.4 }];
  audio.attach(em, { ambience: beds });
  await tick();
  assert.equal(fake.log.loads.length, 0, 'nothing before the first gesture');
  audio.unlock(); await audio.loaded(); await tick();
  assert.ok(!fake.log.loads.some(u => u.includes('amb-alpine')), 'only the beds this hole needs');
  assert.deepEqual(fake.log.loops.map(l => l.url.split('/').pop()), ['amb-meadow.mp3', 'amb-water.mp3']);
  assert.ok(fake.log.loops.every(l => l.fadeIn === defaults.SOUND_AMB_FADE_IN && l.win.start === 0.05));
  assert.equal(fake.log.loops[1].gain, 0.4);
  const lastLevel = () => fake.log.bedLevels.at(-1);
  assert.equal(lastLevel(), levelGain('medium', defaults));
  audio.setPaused(true); assert.equal(lastLevel(), 0, 'silent while paused');
  audio.setPaused(false); assert.equal(lastLevel(), levelGain('medium', defaults));
  audio.setLevel('high'); assert.equal(lastLevel(), levelGain('high', defaults), 'follows the Sound setting');
  em.emit('holeEnd', { strokes: 4, holed: true, pickedUp: false, penalties: 0, par: 4 });
  assert.ok(fake.log.loops.every(l => l.stopped === defaults.SOUND_AMB_FADE_OUT), 'hole end fades them out');
  // the next hole: its own bed, the files loaded once
  audio.attach(createEmitter(), { ambience: [{ id: 'amb-meadow', gain: 0.8 }] });
  await tick(); await tick();
  assert.equal(fake.log.loops.length, 3);
  assert.equal(fake.log.loads.filter(u => u.includes('amb-meadow')).length, 1, 'a bed is fetched once');
  audio.detach();
  assert.equal(fake.log.loops[2].stopped, defaults.SOUND_AMB_FADE_OUT, 'a quit fades it out');
  assert.deepEqual(audio.info.ambience, []);
  // Off: no beds at all
  const off = fakeBackend();
  const a2 = createAudio({ level: 'off', makeBackend: () => off, tune: defaults });
  a2.attach(createEmitter(), { ambience: beds }); a2.unlock(); await tick();
  assert.equal(off.log.loops.length + off.log.loads.length, 0);
  // a hole left before its bed loaded never starts it
  const slow = fakeBackend();
  const a3 = createAudio({ level: 'medium', makeBackend: () => slow, tune: defaults });
  a3.unlock(); await a3.loaded();
  a3.attach(createEmitter(), { ambience: beds }); a3.detach(); await tick(); await tick();
  assert.equal(slow.log.loops.length, 0);
});
