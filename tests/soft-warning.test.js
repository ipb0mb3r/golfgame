// X70: the red warning also flies the shot that takes this club to the target (play.flagPower), not only full power, says
// which of the two hits, and suggests only what helps. X71: from sand the auto-pick skips a club that flies into the lip.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHolePlay } from '../src/core/play.js';
import { crag, hollowLog, hollowStump } from '../src/core/naturals.js';
import { createRng } from '../src/core/rng.js';
import { warnHint } from '../src/game/hud.js';
import { HOLES, getHole } from '../src/holes/sets.js';
import { SCENARIOS } from '../src/holes/scenarios.js';
import { FULL, testHole } from './helpers.js';

const CALM = { x: 0, z: 0 };
const at = (id, start, club) => {
  const p = createHolePlay(getHole(id), { seed: 1 });
  p.reset(start);
  if (club) p.setClub(p.bag.findIndex(c => c.name === club));
  return p;
};
// What the real ball touches first (windless, straight) at `power`: the obstacle's event, or null
const HITS = ['hitObstacle', 'hitLeaves'];
function realHit(p, start, club, aim, power) {
  p.reset(start); p.setClub(club); p.setAim(aim); p.hit(power, 0);
  while (p.ball.moving && p.ball.phase === 'flight') { const ev = p.step(); if (HITS.includes(ev?.type)) return ev; if (ev?.type === 'landed') return null; }
  return null;
}

test('X70: alp-04 behind the left boulder, a 3 Wood played to the green is warned, a higher club is offered and is clear', () => {
  const p = at('alp-04', { ball: { x: -12, z: -347 }, strokes: 1, wind: CALM }, '3 Wood');
  assert.equal(p.aimWarning(), null, 'full power passes, so nothing warned before');
  const w = p.shotWarning();
  assert.equal(w.kind, 'rock'); assert.equal(w.look, 'boulder'); assert.equal(w.at, 'pin'); assert.equal(w.to, 'green'); assert.ok(w.higher);
  assert.match(warnHint(w), /^⚠ Played to the green, this shot hits the big boulder \(\d+ yd\): aim around it or use a higher club$/);
  p.setClub(p.clubIdx + 1); assert.equal(p.shotWarning(), null, 'the 5 Iron flies over it');
});

test('X70: alp-02 over the peak, the 5 Iron clips it on the way to the green and slips past at full power', () => {
  const p = at('alp-02', SCENARIOS['alp2-over-the-peak'], '5 Iron'), w = p.shotWarning();
  assert.equal(p.aimWarning(), null); assert.equal(w.look, 'crag'); assert.equal(w.at, 'pin');
  assert.match(warnHint(w), /^⚠ Played to the green, this shot hits the rocky peak/);
});

test('X70: every kind of obstacle can be the one that only the softer shot hits, and it is what the ball hits', () => {
  const tree = (trunkH, canopyR) => z => ({ type: 'tree', x: 0, z, trunkR: 0.5, trunkH, canopyR, canopyH: canopyR });
  const kinds = {
    trunk: tree(14, 0.6), leaves: tree(6, 4), boulder: z => ({ type: 'boulder', x: 0, z, r: 3 }), stump: z => hollowStump(0, z), log: z => hollowLog(0, z), rock: z => crag(0, z),
  };
  for (const [kind, make] of Object.entries(kinds)) {
    let found = null;
    for (let z = -10; z > -115 && !found; z -= 1) {
      const start = { ball: { x: 0, z: 0 }, strokes: 1, wind: CALM };
      const p = createHolePlay(testHole({ surfaceAt: () => 'fairway', obstacles: [make(z)], cup: { x: 0, z: -118 }, map: { x0: -60, x1: 60, z0: -300, z1: 50 } }), { seed: 1 });
      p.reset(start);
      for (let i = 1; i < p.PUTTER && !found; i++) { p.setClub(i); const w = p.shotWarning(); if (w?.at === 'pin' && w.kind === kind) found = { p, start, i, w }; }
    }
    assert.ok(found, `${kind}: a spot where only the softer shot hits`);
    const { p, start, i, w } = found, aim = p.aim, full = p.lieOf(i).maxPower, ev = realHit(p, start, i, aim, w.power);
    assert.equal(ev?.type === 'hitLeaves' ? 'leaves' : ev?.kind, kind);
    assert.equal(realHit(p, start, i, aim, full), null, `${kind}: full power is clear`);
  }
});

test('X70: on normal spots of every hole a warned shot really hits and an unwarned one, at both powers, doesn\'t; it shows hardly more often', () => {
  const ids = Object.keys(HOLES).filter((id, k) => FULL || k % 5 === 0 || id === 'alp-04'); // the fast run: every fifth hole
  let checked = 0, before = 0, after = 0, soft = 0;
  for (const id of ids) {
    const h = HOLES[id], p = createHolePlay(h, { seed: 1 }), r = createRng(70);
    for (let k = 0, n = 0; k < 400 && n < (FULL ? 12 : 8); k++) {
      const z = h.tee.z + (h.cup.z - h.tee.z) * (0.1 + 0.85 * r()), x = h.tee.x + (h.cup.x - h.tee.x) * r() + (r() - 0.5) * 110;
      if (!['fairway', 'rough', 'sand'].includes(p.terrain.surfaceAt(x, z))) continue;
      const start = { ball: { x, z }, strokes: 1, wind: CALM };
      p.reset(start); n++;
      if (p.club.putter) continue;
      const a0 = p.aim, i = p.clubIdx;
      for (const turn of [-0.07, 0, 0.07]) {
        p.reset(start); p.setAim(a0 + turn);
        const w = p.shotWarning(), to = p.flagPower(), cap = p.lieOf().maxPower, aim = p.aim, why = `${id} (${x.toFixed(1)}, ${z.toFixed(1)}) ${p.club.name} ${turn}`;
        checked++; if (w) after++; if (w && w.at !== 'pin') before++; if (w?.at === 'pin') soft++;
        assert.equal(!!realHit(p, start, i, aim, cap), !!w && w.at !== 'pin', `${why}: full power`);
        if (to != null) assert.equal(!!realHit(p, start, i, aim, to), !!w && w.at !== 'full', `${why}: played to the target (${to.toFixed(2)})`);
        else assert.ok(!w || w.at === 'full', `${why}: out of reach, only full power is checked`);
      }
    }
  }
  assert.ok(checked > 100 && before > 5, `${checked} aims, ${before} warned before`);
  assert.ok(after === before + soft && soft <= Math.max(3, checked * 0.02), `${before} → ${after} of ${checked} aims warned`);
});

test('X70: the power to the target is the game\'s own mark, found once per club and shot: turning the aim plays out no shot', () => {
  for (const [id, start] of [['pl-01', { ball: { x: 0, z: -60 }, strokes: 1, wind: CALM }], ['alp-02', SCENARIOS['alp2-over-the-peak']]]) {
    const p = at(id, start), to = p.flagPower();
    assert.ok(Math.abs(to - p.pinPower()) < 0.02, `${id}: ${to} vs ${p.pinPower()}`);
    const rest = p.restPoint(p.clubIdx, p.aim, to); // stops as far as the target
    assert.ok(Math.abs(Math.hypot(rest.x - p.ball.pos.x, rest.z - p.ball.pos.z) - p.targetDist()) <= 1, id);
    p.setAim(p.aim + 0.5); assert.equal(p.flagPower(), to, 'the same swing, pointed elsewhere');
    p.wind.x = 5; assert.equal(p.flagPower(), to, 'no wind in it, like the aim marker');
  }
  // one played-out shot per call, as the game asks for it: the same answer after a few frames, full power only until then
  const start = { ball: { x: -12, z: -347 }, strokes: 1, wind: CALM }, whole = at('alp-04', start, '3 Wood').shotWarning(), slow = at('alp-04', start, '3 Wood');
  let frames = 1;
  while (!slow.shotWarning(slow.clubIdx, slow.aim, 1)) { assert.equal(slow.flagPower(slow.clubIdx, 0), undefined); assert.ok(frames++ < 8); }
  assert.deepEqual(slow.shotWarning(), whole); assert.ok(frames > 1);
  const far = at('alp-04', { ball: { x: 0, z: -120 }, strokes: 1, wind: CALM }); // out of reach: no power gets there
  assert.equal(far.flagPower(far.PUTTER - 1), null);
  const putt = at('pl-01', { ball: { x: 0, z: -60 }, strokes: 1, wind: CALM }); assert.equal(putt.shotWarning(putt.PUTTER), null); assert.equal(putt.flagPower(putt.PUTTER), null);
});

test('X70: the words: one message, which shot, and only advice that helps', () => {
  const w = { kind: 'trunk', dist: 50, power: 0.8 };
  assert.equal(warnHint({ ...w, at: 'full', to: 'green' }), '⚠ At full power this shot hits a tree (55 yd): aim around it or change your power');
  assert.equal(warnHint({ ...w, at: 'pin', to: 'cup', higher: true }), '⚠ Played to the flag, this shot hits a tree (55 yd): aim around it or use a higher club');
  assert.equal(warnHint({ ...w, at: 'pin', to: 'chip', higher: false }), '⚠ Played to the flag, this shot hits a tree (55 yd): aim around it');
  assert.equal(warnHint({ ...w, at: 'pin', to: 'tee', higher: false }), '⚠ Just under full power, this shot hits a tree (55 yd): aim around it');
  assert.equal(warnHint({ ...w, at: 'both', to: 'layup', higher: false }), '⚠ This shot hits a tree (55 yd): aim around it');
  assert.equal(warnHint({ ...w, at: 'both', to: 'spot', higher: true }), '⚠ This shot hits a tree (55 yd): aim around it or use a higher club');
});

test('X71: from the far left end of mdw-13\'s corner bunker the suggested club gets out over the lip', () => {
  for (const [x, z] of [[-33, -215], [-32, -216], [-31, -215], [-30, -216], [-24, -194]]) {
    const start = { ball: { x, z }, strokes: 1, wind: CALM }, p = at('mdw-13', start), out = q => { q.hit(q.lieOf().maxPower, 0); q.skip(); return Math.hypot(q.ball.pos.x - x, q.ball.pos.z - z); };
    assert.equal(p.club.name, '5 Iron'); assert.ok(out(p) > 80, `(${x}, ${z})`);
    assert.ok(out(at('mdw-13', start, '3 Wood')) < 5, 'the 3 Wood flies into the lip');
  }
  // where the 3 Wood gets out it is still the pick
  assert.equal(at('mdw-13', SCENARIOS['mdw13-corner-bunker']).club.name, '3 Wood');
});
