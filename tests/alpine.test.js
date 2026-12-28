// Edelweiss Peaks (Alpine, course designer): the plan's key shots as scripted shots (no wind, straight unless said).
// Plan: docs/COURSE_PLAN_ALPINE.md; par / length / difficulty: src/holes/alpine/plan.js (tests/course-plan.test.js).
// — Agent: course-designer
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HOLES } from '../src/holes/sets.js';
import ALPINE from '../src/holes/alpine/index.js';
import { createHolePlay } from '../src/core/play.js';
import { shot, startAt } from './course-shots.js';
import { sampled } from './helpers.js';
import { blobR, grownBlob } from '../src/holes/kit/geom.js';

test('Edelweiss Peaks: the default first shot stays out of trouble, and the safe line makes par or better', () => {
  for (const h of ALPINE.holes) {
    const e = shot(startAt(h));
    assert.notEqual(e.ev, 'penalty', h.id);
    assert.ok(['fairway', 'green', 'fringe'].includes(e.surface), `${h.id}: the default tee shot ends on ${e.surface}`);
    const p = startAt(h);
    for (let k = 0; k < 8 && !p.finished; k++) shot(p);
    assert.ok(p.finished && p.finished.strokes <= h.par, `${h.id}: ${p.finished?.strokes} strokes on a par ${h.par}`);
  }
});

test('alp-01: a big drop from the tee; the creek-side Driver reaches the bend, straight on runs through, a hook is dry', () => {
  const h = HOLES['alp-01'];
  assert.ok(h.heightAt(0, 0) - h.heightAt(-4, -240) > 18, 'the tee sits about 20 m above the landing zone');
  const safe = shot(startAt(h));
  const brave = shot(startAt(h), { at: { x: -32, z: -322 }, club: 'driver', power: 1 });
  assert.equal(brave.surface, 'fairway');
  assert.ok(brave.toCup < 60 && safe.toCup > 150, `brave ${brave.toCup.toFixed(0)} m, safe ${safe.toCup.toFixed(0)} m from the cup`);
  const straight = shot(startAt(h), { at: { x: 0, z: -300 }, club: 'driver', power: 1 });
  assert.ok(!['fairway', 'green'].includes(straight.surface) && straight.ev !== 'penalty', `straight on: ${straight.surface}`);
  // a hook toward the creek: the rough by the spruce, never a penalty
  assert.notEqual(shot(startAt(h), { at: { x: -45, z: -250 }, club: 'driver', power: 1 }).ev, 'penalty');
  // the creek runs on the left of the whole hole and the green's left
  assert.equal(h.surfaceAt(-55, -150), 'water');
  assert.equal(h.surfaceAt(-86, -372), 'water');
});

test('L26: the course\'s first tee gets feather flags (owner, 2026-12-15), beside or behind the tee, never ahead of it', () => {
  const h = ALPINE.holes[0], flags = h.scenery.eventProps.filter(p => p.id === 'featherFlag');
  assert.ok(flags.length >= 3, `${h.id}: ${flags.length} flags at the tee`);
  for (const f of flags) assert.ok(Math.hypot(f.x - h.tee.x, f.z - h.tee.z) < 15 && f.z > h.tee.z - 5, `${h.id}: a flag at (${f.x}, ${f.z})`);
});

test('alp-02: uphill along a side slope; the creek-side drive is dry but near trouble; the safe side approaches over the bunker', () => {
  const h = HOLES['alp-02'];
  assert.ok(h.heightAt(-8, -356) - h.heightAt(0, 0) > 12, 'the green sits well above the tee');
  assert.ok(h.heightAt(-25, -200) - h.heightAt(25, -200) > 2, 'the ground falls from left to right');
  const brave = shot(startAt(h), { at: { x: 22, z: -250 }, club: 'driver', power: 1 });
  assert.equal(brave.surface, 'fairway');
  assert.notEqual(shot(startAt(h), { at: { x: 55, z: -230 }, club: 'driver', power: 1 }).ev, 'penalty', 'a push toward the creek stays in the rough');
  // the bunker sits on the line from the safe left side into the back-left cup
  let sand = false;
  for (let t = 0; t <= 1; t += 0.02) if (h.surfaceAt(-10, -216 + (-361 + 216) * t) === 'sand') sand = true;
  assert.ok(sand, 'the line in from the high left crosses the front-left bunker');
  assert.equal(h.surfaceAt(58, -200), 'water');
});

test('alp-02 (MP3c): the rocky peak leaves both usual lines open, stands in the way of a pulled drive, and a ball beside it can be played out', () => {
  const h = HOLES['alp-02'], i = h.obstacles.findIndex(o => o.look === 'crag'), peak = h.obstacles[i];
  assert.ok(peak);
  const hits = (p, club, power, acc = 0) => { // does the shot at the flag touch the peak?
    if (club) p.setClub(p.bag.findIndex(c => c.id === club));
    p.hit(Math.min(power ?? p.pinPower(), p.lieOf().maxPower), acc);
    for (let n = 0, hit = false; ; n++) { const e = p.step(); if (e?.type === 'hitObstacle' && e.index === i) hit = true; if (!p.ball.moving || n > 200000) return hit; }
  };
  // the safe and the brave drive end where the flag is open, also for a shot leaning either way
  for (const o of [{}, { at: { x: 22, z: -250 }, club: 'driver', power: 1 }]) for (const acc of [-0.06, 0, 0.06]) {
    const p = startAt(h); shot(p, o);
    assert.equal(hits(p, null, null, acc), false, `after the drive at ${o.at?.x ?? 'the default aim'}, timing ${acc}`);
  }
  // a drive pulled into the left rough: the peak is in the way and the game says so; a few degrees right of it is open
  const left = { x: -31, z: -182 };
  for (const club of ['3w', '5i', '7i']) assert.equal(hits(startAt(h, left), club), true, `${club} from the left rough`);
  assert.equal(startAt(h, left).shotWarning()?.kind, 'rock');
  const round = startAt(h, left); round.setAim(round.aim + 5 * Math.PI / 180);
  const e = shot(round, { club: '3w', power: 1 });
  assert.ok(e.ev === 'stopped' && e.toCup < 40, `round it: ${e.toCup.toFixed(0)} m left`);
  // from the left edge of the fairway a 7 Iron clears it, a 5 Iron does not
  assert.equal(hits(startAt(h, { x: -24, z: -215 }), '7i'), false);
  assert.equal(hits(startAt(h, { x: -24, z: -215 }), '5i'), true);
  // right beside it, on every side, there is a way out and one that gets nearer the green
  for (const [x, z] of [[-10, -292], [-14, -286], [-19, -283], [-23, -287], [-24, -293], [-20, -301], [-14, -298]]) {
    let out = 0, nearer = 0;
    for (let k = 0; k < 24; k += 2) {
      const p = startAt(h, { x, z }), d = p.distToCup(); p.setAim(p.aim + k * Math.PI / 12);
      const s = shot(p, { club: 'sw', power: 0.6 });
      if (s.ev === 'stopped' && Math.hypot(s.x - x, s.z - z) > 8) { out++; if (d - s.toCup > 8) nearer++; }
    }
    assert.ok(out >= 4 && nearer >= 1, `(${x}, ${z}): ${out} ways out, ${nearer} nearer the green`);
  }
});

test('alp-03: the creek crosses the hole diagonally; at the flag holds, short of it can find the water, the bail-out is dry', () => {
  const h = HOLES['alp-03'];
  assert.equal(h.surfaceAt(4, -110), 'water', 'the creek crosses the line from the tee');
  assert.equal(shot(startAt(h), { at: h.cup, power: 'pin' }).surface, 'green');
  assert.equal(shot(startAt(h), { at: h.cup, power: 'pin', pk: 0.95 }).ev, 'penalty', 'a little short of the flag rolls back into the creek');
  const bail = shot(startAt(h), { at: { x: -20, z: -136 }, power: 'pin' });
  assert.equal(bail.surface, 'fairway');
  assert.notEqual(shot(startAt(h), { at: { x: -8, z: -166 }, power: 'pin', pk: 0.85 }).ev, 'penalty', 'short on the left side stays dry');
});

test('alp-04: the creek crosses at the lay-up zone; the default lays up short of it; a big drive and a 3 Wood reach in two', () => {
  const h = HOLES['alp-04'];
  assert.equal(h.surfaceAt(0, -392), 'water', 'the creek crosses the valley');
  const p = startAt(h);
  shot(p);
  const lay = shot(p);
  assert.equal(lay.surface, 'fairway');
  assert.ok(lay.z > -380, `the default second shot lays up short of the creek (z ${lay.z.toFixed(0)})`);
  const q = startAt(h);
  assert.equal(shot(q, { at: { x: 4, z: -300 }, club: 'driver', power: 1 }).surface, 'fairway');
  const two = shot(q, { at: h.cup, club: '3w', power: 1 });
  assert.ok(two.ev !== 'penalty' && two.toCup < 40, `the second reaches the green's front: ${two.surface}, ${two.toCup.toFixed(0)} m`);
  assert.equal(h.surfaceAt(-12, -508), 'water', 'the glacier pond on the green\'s left');
});

test('alp-04 (MP3d): the rock gate leaves the safe line and the brave line open, and asks a wide lay-up or a pushed second shot', () => {
  const h = HOLES['alp-04'], rocks = h.obstacles.filter(o => o.type === 'rock');
  assert.equal(rocks.length, 3);
  const play = (ball, { club, power, off = 0, acc = 0 } = {}) => { // a shot at the default aim or the flag: { rock (hit it?), ... }
    const p = startAt(h, ball);
    if (club === '3w' && power === 1) p.setAim(Math.atan2(h.cup.x - ball.x, ball.z - h.cup.z));
    if (club) p.setClub(p.bag.findIndex(c => c.id === club));
    p.setAim(p.aim + off * Math.PI / 180);
    const warned = p.shotWarning()?.kind === 'rock';
    p.hit(Math.min(power ?? p.pinPower(), p.lieOf().maxPower), acc);
    let rock = false, pen = false;
    for (let n = 0; p.ball.moving && n < 200000; n++) { const e = p.step(); if (e?.type === 'hitObstacle' && e.kind === 'rock') rock = true; if (e?.type === 'penalty') pen = true; }
    return { rock, pen, warned, surface: h.surfaceAt(p.ball.pos.x, p.ball.pos.z), x: p.ball.pos.x, z: p.ball.pos.z };
  };
  // the lay-up spot and the space round it: the game's own club and aim fly through, also with a late or early click
  for (const [x, z] of [[2, -342], [-6, -342], [14, -342], [2, -353]]) for (const acc of [-0.06, 0, 0.06]) {
    const e = play({ x, z }, { acc });
    assert.ok(!e.rock && !e.pen, `lay-up (${x}, ${z}), timing ${acc}: ${JSON.stringify(e)}`);
  }
  // laid up long on the left: the low 3 Wood hits the left boulder and the game says so; the 5 Iron goes over it onto the green
  const wide = { x: -12, z: -350 }, wood = play(wide, { club: '3w' }), iron = play(wide, { club: '5i' });
  assert.ok(wood.rock && wood.warned);
  assert.ok(!iron.rock && iron.surface === 'green', JSON.stringify(iron));
  assert.equal(startAt(h, wide).club.id, '5i', 'the game picks the 5 Iron there');
  // the brave 3 Wood: from the left half there is room to push it, from the right half there is not
  for (const x of [-6, 4]) for (const off of [-2, 0, 2]) assert.equal(play({ x, z: -272 }, { club: '3w', power: 1, off }).rock, false, `brave from x ${x}, ${off} degrees`);
  const right = { x: 17, z: -270 };
  assert.equal(play(right, { club: '3w', power: 1 }).rock, false, 'straight at the flag from the right half');
  const push = play(right, { club: '3w', power: 1, off: 3 });
  assert.ok(push.rock && push.warned, 'pushed from the right half');
  // tight behind the right boulder: a short shot out to the left finds the fairway
  const out = play({ x: 35, z: -430 }, { club: 'sw', power: 0.4, off: -60 });
  assert.equal(out.surface, 'fairway', JSON.stringify(out));
});

test('alp-05: a dogleg right up a hill; the corner cut is a narrow window (owner), short of it is sand or deep rough', () => {
  const h = HOLES['alp-05'];
  assert.ok(h.heightAt(90, -305) - h.heightAt(0, 0) > 8, 'the green is on a hilltop');
  const safe = shot(startAt(h));
  assert.equal(safe.surface, 'fairway');
  const brave = shot(startAt(h), { at: { x: 45, z: -240 }, club: 'driver', power: 1 });
  assert.equal(brave.surface, 'fairway');
  assert.ok(brave.toCup < 105 && safe.toCup > 130, `brave ${brave.toCup.toFixed(0)} m, safe ${safe.toCup.toFixed(0)} m`);
  // possible, not easy (owner, 2026-12-16): a little less, or a little right, misses the fairway
  assert.notEqual(shot(startAt(h), { at: { x: 45, z: -240 }, club: 'driver', power: 0.95 }).surface, 'fairway');
  assert.notEqual(shot(startAt(h), { at: { x: 62, z: -240 }, club: 'driver', power: 1 }).surface, 'fairway');
  const short = shot(startAt(h), { at: { x: 45, z: -240 }, club: 'driver', power: 0.8 });
  assert.ok(['rough', 'deepRough'].includes(short.surface) && short.ev !== 'penalty', `well short: ${short.surface}`);
  assert.notEqual(shot(startAt(h), { at: { x: 0, z: -260 }, club: 'driver', power: 1 }).ev, 'penalty');
});

test('alp-05 (MP3e): the rock field: a full drive flies over the cliff, a short one hits it and never gains, the safe way is open, and every pocket has a way out', () => {
  const h = HOLES['alp-05'], rocks = h.obstacles.filter(o => o.type === 'rock');
  assert.equal(rocks.length, 5);
  assert.ok(!h.features.rocks?.length, 'every rock on the hole is solid: no painted outcrop left');
  const p = startAt(h);
  const play = (spot, { club, power, off = 0, acc = 0 } = {}) => {
    p.reset(spot);
    if (club) p.setClub(p.bag.findIndex(c => c.id === club));
    p.setAim(p.aim + off * Math.PI / 180);
    const from = { ...p.ball.pos };
    p.hit(Math.min(power ?? p.pinPower(), p.lieOf().maxPower), acc);
    let rock = false, pen = false;
    for (let n = 0; p.ball.moving && n < 200000; n++) { const e = p.step(); if (e?.type === 'hitObstacle' && e.kind === 'rock') rock = true; if (e?.type === 'penalty') pen = true; }
    return { rock, pen, surface: h.surfaceAt(p.ball.pos.x, p.ball.pos.z), toCup: p.distToCup(), went: Math.hypot(p.ball.pos.x - from.x, p.ball.pos.z - from.z) };
  };
  const tee = { ball: { x: 0, z: 0 }, strokes: 0, seed: 1, wind: { x: 0, z: 0 } }, brave = { ...tee, aimAt: { x: 45, z: -240 } };
  // safe: the game's own aim, and a miss to each side
  for (const off of [-5, 0, 5]) assert.equal(play(tee, { off }).rock, false, `the safe drive, ${off} degrees`);
  // brave: over the cliff with full power, also a little off line
  for (const off of [-2, -1, 0, 1, 2]) assert.equal(play(brave, { club: 'driver', power: 1, off }).rock, false, `the full drive, ${off} degrees`);
  // short: into the cliff, and it leaves a longer shot than the safe lay-back
  const safe = play(tee);
  for (const power of [0.8, 0.84, 0.88]) {
    const e = play(brave, { club: 'driver', power });
    assert.ok(e.rock && !e.pen && e.toCup > safe.toCup, `${power}: ${JSON.stringify(e)}`);
  }
  // the usual second shots
  for (const [x, z] of [[-6, -192], [0, -196], [6, -192], [12, -180]]) assert.equal(play({ ball: { x, z }, strokes: 1, seed: 1, wind: { x: 0, z: 0 } }).rock, false, `second shot from (${x}, ${z})`);
  // the card of the test spot alp5-in-the-rocks: straight at the flag is the cliff, well left is the fairway
  const pocket = { ball: { x: 20, z: -137 }, strokes: 1, seed: 1, wind: { x: 0, z: 0 } };
  assert.ok(play(pocket).rock);
  for (const off of [-42, -48]) { const e = play(pocket, { club: 'sw', power: 0.85, off }); assert.ok(!e.rock && e.surface === 'fairway', `chip out ${off} degrees: ${JSON.stringify(e)}`); }
  // between the rocks: at least two ways to chip out
  for (const [x, z] of [[24, -134], [20, -139], [40, -148], [56, -144], [22, -118], [36, -100], [112, -268]]) {
    const ways = [0, 45, 90, 135, 180, 225, 270, 315].filter(off => { const e = play({ ball: { x, z }, strokes: 1, seed: 1, wind: { x: 0, z: 0 } }, { club: 'sw', power: 0.5, off }); return !e.pen && e.went > 8; });
    assert.ok(ways.length >= 2, `ways out from (${x}, ${z}): ${ways}`);
  }
});

// L19 (owner, 2026-11-24, again twice on 2026-12-17 on Edelweiss 5: "one of the bunkers overlaps the green", "still
// overlapping the fringe a bit"): no bunker touches the green or its fringe (the fringe is the green's blob grown by
// its width, so it can reach further than the width where lobes blend); Alpine keeps 0.3 m of rough at least
test('Edelweiss Peaks: no bunker overlaps a green or its fringe (L19)', () => {
  for (const h of ALPINE.holes) {
    const F = grownBlob(h.features.green, 2.2 + 0.3);
    h.features.bunkers.forEach((b, i) => {
      const R = Math.max(b.rx, b.rz) + 10;
      for (let x = b.cx - R; x <= b.cx + R; x += 0.25) for (let z = b.cz - R; z <= b.cz + R; z += 0.25) {
        if (blobR(x, z, b) < 1) assert.ok(blobR(x, z, F) >= 1, `${h.id} bunker ${i} reaches the fringe near (${x}, ${z})`);
      }
    });
  }
});

test('alp-06: a 25 m cliff; aimed at the flag a 7 Iron holds the lower tier; the default (the 5 Iron) lands safe on the apron', () => {
  const h = HOLES['alp-06'], { tee } = h;
  assert.ok(h.heightAt(tee.x, tee.z) - h.heightAt(0, -200) > 24, 'the tee sits about 25 m above the green');
  assert.equal(startAt(h).club.id, '5i', 'not the 7 Iron, whose default aim ends 45 m short');
  const d = shot(startAt(h));
  assert.ok(d.ev !== 'penalty' && d.surface === 'fairway' && d.toCup < 33, `the default tee shot: ${d.surface}, ${d.toCup.toFixed(0)} m from the flag`);
  assert.equal(shot(startAt(h), { at: h.cup, club: '7i', power: 0.94 }).surface, 'green');
  assert.ok(h.heightAt(-9, -207) - h.heightAt(8, -194) > 0.3, 'the back-left tier sits above the front-right one');
  assert.equal(h.surfaceAt(38, -200), 'water', 'the creek runs past the green\'s right');
});

// MP4b: a topped or very weak tee shot stops on the ledge, or falls behind the rock wall, where the bare rock floor lets it
// roll out through a gap. From wherever it stops, one ordinary shot gets it well on its way: nobody is stuck in the rocks
test('alp-06: no weak tee shot gets stuck at the cliff', () => {
  const h = HOLES['alp-06'], calm = { x: 0, z: 0 }, p = createHolePlay(h, { seed: 1 });
  const play = () => { let ev = null; for (let n = 0; p.ball.moving && n < 200000; n++) { const e = p.step(); if (e?.type === 'penalty') ev = e; } return ev; };
  let n = 0, inside = 0, i = 0;
  for (const club of ['5i', '7i']) for (let deg = -32; deg <= 32; deg += 4) for (let pw = 0.07; pw < 0.185; pw += 0.01) {
    if (!sampled(i++, 5)) continue;
    const set = c => p.setClub(p.bag.findIndex(b => b.id === c));
    p.reset({ seed: 1, wind: calm }); set(club); p.setAim(deg * Math.PI / 180); p.hit(pw, 0);
    if (play()) continue;
    const ball = { x: p.ball.pos.x, z: p.ball.pos.z }, d = h.tee.z - ball.z;
    n++;
    if (d > 26 && d < 36) inside++;
    let best = 0;
    // straight on first, then every 15 degrees all the way round, until one shot gains 50 m
    for (const deg2 of Array.from({ length: 24 }, (_, k) => (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 15)) for (const c of ['7i', '5i', '3w', '9i', 'pw']) for (const k of [0.9, 0.6]) {
      if (best > 50) break;
      p.reset({ seed: 3, ball, strokes: 1, wind: calm });
      const from = p.distToCup();
      set(c); p.setAim(p.aim + deg2 * Math.PI / 180); p.hit(Math.min(k, p.lieOf().maxPower), 0);
      if (!play()) best = Math.max(best, from - p.distToCup());
    }
    assert.ok(best > 50, `${club} ${deg}° ${pw.toFixed(2)}: from (${ball.x.toFixed(1)}, ${ball.z.toFixed(1)}) the best shot gains ${best.toFixed(0)} m`);
  }
  assert.ok(n > 60 && inside <= n * 0.05, `${inside} of ${n} stop between the edge and the wall`);
});

test('alp-07: across a mountainside falling left to the creek; the shelf is flatter; the green tilts toward the creek', () => {
  const h = HOLES['alp-07'];
  const fall = x => h.heightAt(x + 5, -250) - h.heightAt(x - 5, -250);
  assert.ok(fall(-20) > 0.85 && fall(20) < 0.65, `steep on the low side (${fall(-20).toFixed(2)} m over 10 m), flatter on the shelf (${fall(20).toFixed(2)})`);
  assert.ok(h.heightAt(-32, -421) - h.heightAt(-50, -410) > 0.3, 'the green tilts toward the creek');
  const safe = shot(startAt(h), { at: { x: 16, z: -250 }, club: 'driver', power: 1 });
  const brave = shot(startAt(h), { at: { x: -16, z: -260 }, club: 'driver', power: 1 });
  assert.equal(safe.surface, 'fairway'); assert.equal(brave.surface, 'fairway');
  assert.ok(brave.toCup < safe.toCup - 15, `the low side is shorter: ${brave.toCup.toFixed(0)} vs ${safe.toCup.toFixed(0)} m`);
  assert.notEqual(shot(startAt(h), { at: { x: -45, z: -250 }, club: 'driver', power: 1 }).ev, 'penalty', 'a pull stays dry');
  assert.equal(h.surfaceAt(-52, -240), 'water', 'the creek runs down the low side');
});

test('alp-08: drivable over the creek\'s knee (twice), or round it with a dry second shot', () => {
  const h = HOLES['alp-08'];
  const wet = (a, b) => { let n = 0; for (let t = 0; t <= 1; t += 0.01) if (h.surfaceAt(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t) === 'water') n++; return n; };
  assert.ok(wet({ x: 0, z: 0 }, h.cup) > 0, 'the Driver line crosses the creek');
  const safe = shot(startAt(h));
  assert.equal(safe.surface, 'fairway');
  assert.equal(wet(safe, h.cup), 0, 'the safe second shot is dry');
  const brave = shot(startAt(h), { at: h.cup, club: 'driver', power: 0.97 });
  assert.ok(brave.ev !== 'penalty' && brave.toCup < 30, `a good drive finishes around the green: ${brave.surface}, ${brave.toCup.toFixed(0)} m`);
});

test('alp-09: the finale; the creek bends in twice; the safe line stays dry; a big drive and a wood can reach in two', () => {
  const h = HOLES['alp-09'];
  const wet = (a, b) => { let n = 0; for (let t = 0; t <= 1; t += 0.01) if (h.surfaceAt(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t) === 'water') n++; return n; };
  assert.ok(wet({ x: 0, z: 0 }, { x: -20, z: -260 }) > 0 && wet({ x: 16, z: -273 }, h.cup) > 0, 'the creek bends in at the drive zone and short of the green');
  const p = startAt(h);
  const drive = shot(p), lay = shot(p);
  assert.equal(drive.surface, 'fairway'); assert.equal(lay.surface, 'fairway');
  assert.equal(wet(lay, h.cup), 0, 'the third from the lay-up is dry');
  const q = startAt(h);
  shot(q, { at: { x: 16, z: -270 }, club: 'driver', power: 1 });
  const two = shot(q, { at: h.cup, club: 'driver', power: 1 });
  assert.ok(two.ev !== 'penalty' && two.toCup < 35, `a big second reaches the green's foot: ${two.surface}, ${two.toCup.toFixed(0)} m`);
});

// L23 (owner, 2026-11-30): the course's last green gets about 5–6 feather flags in an arc behind and beside it, never
// in front, at least 8 m from its edge
test('Edelweiss Peaks: the last green has its flags (L23)', () => {
  const h = ALPINE.holes.at(-1), G = h.features.green;
  const flags = h.scenery.eventProps.filter(p => p.id === 'featherFlag');
  assert.ok(flags.length >= 5, `${flags.length} flags`);
  for (const f of flags) {
    assert.ok(blobR(f.x, f.z, grownBlob(G, 8)) >= 1, `a flag at (${f.x}, ${f.z}) is within 8 m of the green`);
    assert.ok(f.z < G.cz + 8, `a flag at (${f.x}, ${f.z}) stands in front of the green`);
  }
});
