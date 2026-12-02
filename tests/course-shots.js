// Scripted shots for the course tests (mtn.test.js, meadow.test.js). Moved out of mtn.test.js in Gate B GB2: importing a
// test file runs its tests too, so meadow.test.js used to run every Mountain 9 test a second time.
import { createHolePlay } from '../src/core/play.js';

export const aimTo = (p, t) => Math.atan2(t.x - p.ball.pos.x, -(t.z - p.ball.pos.z));
// One scripted shot: { at, club, power ('pin' = the ⚑, or 0..1), pk (× power), acc }. Returns where it ended.
export function shot(p, o = {}) {
  if (o.at) p.setAim(aimTo(p, o.at));
  if (o.club) p.setClub(p.bag.findIndex(c => c.id === o.club));
  const pw = Math.min((o.power === undefined || o.power === 'pin' ? p.pinPower() : o.power) * (o.pk ?? 1), p.lieOf().maxPower);
  const club = p.club.id;
  p.hit(pw, o.acc ?? 0);
  let ev = null;
  for (let n = 0; p.ball.moving && n < 200000; n++) { const e = p.step(); if (e && ['stopped', 'holed', 'penalty'].includes(e.type)) ev = e; }
  const end = { club, ev: ev?.type, surface: p.terrain.surfaceAt(p.ball.pos.x, p.ball.pos.z), toCup: p.distToCup(), x: p.ball.pos.x, z: p.ball.pos.z };
  p.proceed();
  return end;
}
// A lay-up: aim at `spot` and hit the power that finishes there (straight, no wind), ×pk
export function layup(p, spot, { club = null, pk = 1, acc = 0 } = {}) {
  p.setAim(aimTo(p, spot));
  if (club) p.setClub(p.bag.findIndex(c => c.id === club));
  const from = { x: p.ball.pos.x, z: p.ball.pos.z }, want = Math.hypot(spot.x - from.x, spot.z - from.z);
  let lo = 0, hi = 1.2;
  for (let k = 0; k < 18; k++) { const m = (lo + hi) / 2; const r = p.restPoint(p.clubIdx, p.aim, m); if (Math.hypot(r.x - from.x, r.z - from.z) < want) lo = m; else hi = m; }
  return shot(p, { power: hi, pk, acc });
}
export function startAt(hole, ball = null, strokes = 1) {
  const p = createHolePlay(hole, { seed: 1 });
  p.reset({ seed: 1, wind: { x: 0, z: 0 }, ...(ball ? { ball, strokes } : {}) });
  return p;
}
