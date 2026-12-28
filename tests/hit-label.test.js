// X78: while the red warning shows, the label at the aim mark says where the ball hits, the message's own distance.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHolePlay, aimMarkLabel } from '../src/core/play.js';
import { createWarnWords } from '../src/core/warnWords.js';
import { warnHint } from '../src/game/hud.js';
import { M2Y, WARN_MARK, WARN_WORDS } from '../src/core/config.js';
import { resolveScenario } from '../src/holes/scenarios.js';
import { getHole, DEV_HOLES } from '../src/holes/sets.js';

const marks = { dist: 156, rise: 4.6, ground: 'up', capped: false, power: 1 };
const hit = (dist, at = 'pin') => ({ kind: 'rock', look: 'crag', index: 0, at, to: 'green', dist });

test('X78: the words per case', () => {
  assert.equal(aimMarkLabel(marks), '171 yd · ▲ 5 yd', 'no warning: as before');
  for (const at of ['pin', 'full', 'both']) assert.equal(aimMarkLabel(marks, hit(77, at)), '⚠ hits at 84 yd', at);
  assert.equal(aimMarkLabel(marks, hit(WARN_MARK.near)), '⚠ hits at 3 yd');
  for (const d of [0, 0.4, WARN_MARK.near - 0.01]) assert.equal(aimMarkLabel(marks, hit(d)), '⚠ blocked');
  assert.equal(aimMarkLabel({ ...marks, hazard: { id: 'ob', name: 'out of bounds' } }, hit(77)), '⚠ hits at 84 yd', 'the hit comes before the water or OB');
  assert.equal(aimMarkLabel(null, hit(77)), '', 'a putt');
});

test('X78: with the aim still, the label and the message give the same distance', () => {
  for (const [id, club] of [['alp2-over-the-peak', '5 Iron'], ['rk-behind-boulder', '7 Iron'], ['rk-crag', 'Driver'], ['mdw13-oak', '3 Wood'], ['mdw13-oak', '5 Iron']]) {
    const s = resolveScenario(id).scenario, p = createHolePlay(DEV_HOLES[s.hole] ?? getHole(s.hole), { seed: s.seed });
    p.reset(s);
    p.setClub(p.bag.findIndex(c => c.name === club));
    const words = createWarnWords(p);
    let w;
    for (let k = 0; k < 60; k++) w = words(p.shotWarning(p.clubIdx, p.aim, 1), WARN_WORDS.settle / 10);
    assert.ok(w, `${id} ${club}: warned`);
    const label = aimMarkLabel(p.aimMarks(), w), msg = warnHint(w);
    if (w.dist < WARN_MARK.near) { assert.equal(label, '⚠ blocked'); assert.match(msg, /right in front of you/); }
    else {
      assert.equal(label, `⚠ hits at ${Math.round(w.dist * M2Y)} yd`);
      assert.ok(msg.includes(`(${label.match(/\d+/)[0]} yd)`), `${id} ${club}: ${msg} / ${label}`);
    }
  }
});
