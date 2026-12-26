// Buttercup Meadows (the first real course, course designer): data checks and the plan's key shots, as scripted
// shots (no wind, straight unless said). Plan: docs/COURSE_PLAN_MEADOW.md. — Agent: course-designer
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HOLES, MDW } from '../src/holes/sets.js';
import { shot, startAt, layup } from './course-shots.js';
import { sampled } from './helpers.js';
import { createHolePlay } from '../src/core/play.js';

// The plan (par, length, difficulty per hole): src/holes/meadows/plan.js, checked by tests/course-plan.test.js (TL4)

test('Buttercup Meadows: the default first shot stays out of trouble, and the safe line makes par or better', () => {
  // GB2: the fast run checks every 3rd hole here (tests/helpers.js sampled); FULL=1 every hole
  for (const h of MDW.filter((x, i) => sampled(i, 3))) {
    const e = shot(startAt(h));
    assert.notEqual(e.ev, 'penalty', h.id);
    // mdw-06's big drop: the default tee aim is the club's flat carry (engine S21), so on a drop it lands short in the
    // rough on the slope (never a penalty); the player takes the ⚑ power
    if (h.id !== 'mdw-06') assert.ok(['fairway', 'green', 'fringe'].includes(e.surface), `${h.id}: the default tee shot ends on ${e.surface}`);
    const p = startAt(h);
    for (let k = 0; k < 8 && !p.finished; k++) shot(p);
    assert.ok(p.finished && p.finished.strokes <= h.par, `${h.id}: ${p.finished?.strokes} strokes on a par ${h.par}`);
  }
});

test('Buttercup Meadows 1–3 are fairly flat, not literally flat (owner): gentle rolls along the line of play', () => {
  for (const h of MDW.slice(0, 3)) {
    const line = h.playLine ?? [h.tee, h.cup], hs = [];
    for (let k = 1; k < line.length; k++) {
      const a = line[k - 1], b = line[k], n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 5);
      for (let i = 0; i <= n; i++) hs.push(h.heightAt(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n));
    }
    const range = Math.max(...hs) - Math.min(...hs);
    assert.ok(range > 0.8 && range < 4, `${h.id}: ${range.toFixed(1)} m of rise and fall along the line`);
  }
});

test('mdw-02 (map study): threading the gap inside the bend leaves a wedge; short of it is the bunker; the safe drive leaves an iron', () => {
  const h = HOLES['mdw-02'];
  const safe = shot(startAt(h));
  const brave = shot(startAt(h), { at: { x: -42, z: -250 }, club: 'driver', power: 1 });
  assert.equal(brave.surface, 'fairway');
  assert.ok(brave.toCup < 90 && safe.toCup > 110, `brave ${brave.toCup.toFixed(0)} m, safe ${safe.toCup.toFixed(0)} m from the cup`);
  assert.equal(shot(startAt(h), { at: { x: -42, z: -250 }, club: 'driver', power: 0.9 }).surface, 'sand', 'a brave drive that comes up short finds the bunker');
  // too far left: the rough under the trees inside the bend (a recovery, never a penalty)
  assert.notEqual(shot(startAt(h), { at: { x: -60, z: -240 }, club: 'driver', power: 1 }).ev, 'penalty');
});

test('mdw-03: a short tee shot rolls back off the raised green; the middle of the green holds', () => {
  const h = HOLES['mdw-03'];
  const mid = shot(startAt(h));
  assert.equal(mid.surface, 'green');
  const short = shot(startAt(h), { pk: 0.82 });
  assert.notEqual(short.surface, 'green', `a short shot ended on the ${short.surface}`);
});

// Owner (2026-11-24, all holes from now on): bunkers are big, deep bowls the ball rolls into, like a pit.
test('Buttercup Meadows bunkers are big, deep bowls; the Sand Wedge always gets out', () => {
  for (const h of MDW) {
    for (const b of h.features.bunkers) {
      const near = Math.hypot(b.cx - h.cup.x, b.cz - h.cup.z) < 40;
      assert.ok(b.depth >= (near ? 1.4 : 1.0), `${h.id} bunker at (${b.cx}, ${b.cz}): ${b.depth} m deep`);
      assert.ok(b.rx * b.rz >= 40, `${h.id} bunker at (${b.cx}, ${b.cz}): too small`);
      // the middle is the low point of a bowl: lower than the ground just past the sand
      const mid = h.heightAt(b.cx, b.cz), R = 1.3 * Math.max(b.rx, b.rz);
      let rim = 0; for (let k = 0; k < 8; k++) rim += h.heightAt(b.cx + R * Math.cos(k * Math.PI / 4), b.cz + R * Math.sin(k * Math.PI / 4)) / 8;
      assert.ok(rim - mid > 0.7 * b.depth, `${h.id} bunker at (${b.cx}, ${b.cz}): only ${(rim - mid).toFixed(2)} m below its rim`);
      // a Sand Wedge at the pin from the middle gets out
      const p = startAt(h, { x: b.cx, z: b.cz }, 1);
      const e = shot(p, { club: 'sw', power: near ? 'pin' : 1 });
      // out = not in the sand, or well away from this bunker (a full wedge may carry into another one, mdw-09)
      const out = e.surface !== 'sand' || Math.hypot(e.x - b.cx, e.z - b.cz) > 2 * Math.max(b.rx, b.rz) + 5;
      assert.ok(out, `${h.id}: stuck in the bunker at (${b.cx}, ${b.cz})`);
    }
  }
});

// Owner (2026-11-24, L13): a bunker is by play: it overlaps the fairway (or sits in it), or hugs the green. Owner
// (2026-12-03, L25): it doesn't have to touch exactly, it just needs to be close; a bit of rough between is fine. So:
// some of its sand lies within NEAR m of the fairway, the fringe or the green. Never a lone bunker out in the rough.
test('Buttercup Meadows bunkers are by play: each one lies close to the fairway, the fringe or the green', () => {
  const NEAR = 5, PLAY = ['fairway', 'fringe', 'green'];
  const dirs = Array.from({ length: 16 }, (_, k) => [Math.cos(k * Math.PI / 8), Math.sin(k * Math.PI / 8)]);
  for (const h of MDW) {
    for (const b of h.features.bunkers) {
      let near = 0;
      for (let z = b.cz - 25; z < b.cz + 25; z += 1) for (let x = b.cx - 25; x < b.cx + 25; x += 1) {
        if (h.surfaceAt(x, z) !== 'sand') continue;
        if (dirs.some(([dx, dz]) => [1, 2.5, NEAR].some(d => PLAY.includes(h.surfaceAt(x + dx * d, z + dz * d))))) near++;
      }
      assert.ok(near >= 10, `${h.id} bunker at (${b.cx}, ${b.cz}) is not near play (${near} m² of its sand within ${NEAR} m of the fairway, fringe or green)`);
    }
  }
});

// Owner (2026-11-24): bunkers and rough patches can overlap a lot of things, but never the green.
test('Buttercup Meadows: no bunker or rough patch covers any part of the green', async () => {
  const { blobR } = await import('../src/holes/mountain/course.js');
  for (const h of MDW) {
    const G = h.features.green;
    for (const b of [...h.features.bunkers, ...(h.features.roughs ?? [])]) {
      for (let z = b.cz - 30; z < b.cz + 30; z += 0.5) for (let x = b.cx - 30; x < b.cx + 30; x += 0.5) {
        if (blobR(x, z, b) < 1) assert.ok(blobR(x, z, G) >= 1, `${h.id}: the shape at (${b.cx}, ${b.cz}) covers the green at (${x}, ${z})`);
      }
    }
  }
});

// Holes 4–6: hills and the first water (docs/COURSE_PLAN_MEADOW.md)
test('mdw-04: a real hill (down into the valley, up to the green); safe lay-up left of the pond, or reach in two', () => {
  const h = HOLES['mdw-04'];
  assert.ok(h.heightAt(0, -250) < h.heightAt(0, 0) - 4 && h.heightAt(30, -472) > h.heightAt(0, -250) + 6, 'down into the valley, then up');
  const safe = startAt(h); shot(safe); const lay = layup(safe, { x: -8, z: -400 });
  assert.equal(lay.surface, 'fairway');
  const hero = startAt(h); shot(hero, { club: 'driver', power: 1 });
  const two = shot(hero, { club: '3w', power: 1, at: { x: 30, z: -472 } });
  assert.ok(['green', 'fringe'].includes(two.surface), `the hero second shot ends on the ${two.surface}`);
  // a second shot that comes up short and right finds the pond: the brave line has a price
  const push = startAt(h); shot(push, { club: 'driver', power: 1 });
  assert.equal(shot(push, { club: '3w', power: 0.85, at: { x: 46, z: -472 } }).ev, 'penalty');
});

test('mdw-05 (map study): carrying the big lake\'s corner leaves a short iron; a weak carry is wet; the safe drive stays dry', () => {
  const h = HOLES['mdw-05'];
  const safe = shot(startAt(h));
  assert.notEqual(safe.ev, 'penalty');
  const brave = shot(startAt(h), { club: 'driver', power: 1, at: { x: 40, z: -225 } });
  assert.equal(brave.surface, 'fairway');
  assert.ok(brave.toCup < safe.toCup - 25, `brave ${brave.toCup.toFixed(0)} m, safe ${safe.toCup.toFixed(0)} m`);
  assert.equal(shot(startAt(h), { club: 'driver', power: 0.9, at: { x: 40, z: -225 } }).ev, 'penalty', 'a weak brave drive finds the lake');
  // the lake is big (owner): more than 4,000 m² of water
  let water = 0; for (let z = -40; z > -260; z -= 2) for (let x = 0; x < 150; x += 2) if (h.surfaceAt(x, z) === 'water') water += 4;
  assert.ok(water > 4000, `${water} m² of water`);
});

test('mdw-06: a big drop (owner); at the flag holds, a push is wet, the bail-out left is dry fairway', () => {
  const h = HOLES['mdw-06'];
  assert.ok(h.heightAt(0, 0) - h.heightAt(2, -196) > 16, 'the tee sits well above the green (a big drop)');
  assert.equal(layup(startAt(h), { x: 12, z: -188 }, { club: '7i' }).surface, 'green');
  assert.equal(layup(startAt(h), { x: 12, z: -188 }, { club: '7i', acc: -0.06 }).ev, 'penalty');
  assert.equal(layup(startAt(h), { x: -18, z: -170 }, { club: '7i' }).surface, 'fairway');
});

// Hole 7 (owner's pick A, 2026-11-27): along the side of a big slope, to the first green that tilts hard
test('mdw-07: the slope falls right and feeds a right drive into the low side; the shelf holds the brave drive; the low side approach carries the front bunker', () => {
  const h = HOLES['mdw-07'];
  assert.ok(h.heightAt(-20, -240) - h.heightAt(20, -240) > 3.5, 'the ground falls to the right across the landing zone');
  const grad = (x, z) => Math.abs(h.heightAt(x - 2, z) - h.heightAt(x + 2, z)) / 4;
  assert.ok(grad(-15, -238) < 0.5 * grad(12, -245), 'the shelf on the high left is flatter than the low side');
  const safe = shot(startAt(h));
  assert.equal(safe.surface, 'fairway');
  const brave = shot(startAt(h), { at: { x: -15, z: -238 }, club: 'driver', power: 1 });
  assert.equal(brave.surface, 'fairway');
  assert.ok(brave.x < -8, `the brave drive stays up on the shelf (x ${brave.x.toFixed(1)})`);
  // aimed down the right edge, the slope feeds a full drive off the fairway (sand or rough, never a penalty)
  const right = shot(startAt(h), { at: { x: 16, z: -240 }, club: 'driver', power: 1 });
  assert.ok(['sand', 'rough'].includes(right.surface), `a drive down the right ends on the ${right.surface}`);
  assert.ok(right.x > brave.x + 25, 'the slope carried it well right');
  // a slightly weak approach (92 %) at the flag: from the low right rough it finds the front bunker; from the shelf it runs up the fairway
  const cup = { x: -42, z: -401 };
  assert.equal(shot(startAt(h, { x: 22, z: -262 }), { at: cup, power: 'pin', pk: 0.92 }).surface, 'sand');
  assert.equal(shot(startAt(h, { x: -14, z: -237 }), { at: cup, power: 'pin', pk: 0.92 }).surface, 'fairway');
});

test('mdw-07: the green tilts hard (about 3–4 %), gentler at the cup; a putt across it straight at the cup misses well', () => {
  const h = HOLES['mdw-07'];
  let steep = 0;
  for (let z = -412; z <= -380; z += 1) for (let x = -56; x <= -18; x += 1) {
    // the putting surface itself, 1.5 m in from its edge (the bank and the bunkers' bowls are not the tilt)
    if ([[0, 0], [1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]].some(([dx, dz]) => h.surfaceAt(x + dx, z + dz) !== 'green')) continue;
    const g = Math.hypot(h.heightAt(x + 0.5, z) - h.heightAt(x - 0.5, z), h.heightAt(x, z + 0.5) - h.heightAt(x, z - 0.5));
    steep = Math.max(steep, g);
  }
  assert.ok(steep > 0.032 && steep < 0.04, `steepest part of the green: ${(100 * steep).toFixed(1)} % (a stopped ball must still hold)`);
  const cupG = Math.hypot(h.heightAt(-41.5, -401) - h.heightAt(-42.5, -401), h.heightAt(-42, -400.5) - h.heightAt(-42, -401.5));
  assert.ok(cupG < 0.03, `the cup sits on a gentler spot (${(100 * cupG).toFixed(1)} %)`);
  const p = startAt(h, { x: -30, z: -406 }, 2);
  const e = shot(p, { at: { x: -42, z: -401 }, power: 'pin' });
  assert.equal(e.surface, 'green');
  assert.ok(e.toCup > 1.2, `a 13 m putt across the tilt, aimed straight, ends ${e.toCup.toFixed(1)} m away`);
});

// Hole 8 (owner's pick B, 2026-11-28): round the shoulder of a hill to a hilltop green. Redo (owner, same day: the
// patch of fairway on the shoulder "seems unnatural" and was "way too easy"; pick A): a clean dogleg, a small wood on
// the shoulder that the brave drive flies
test('mdw-08: the green is on the hilltop; only a full, straight Driver over the wood reaches the second leg; the safe drive leaves a longer pitch', () => {
  const h = HOLES['mdw-08'];
  assert.ok(h.heightAt(-82, -258) - h.heightAt(10, -180) > 7, 'the green sits well above the corner');
  const safe = shot(startAt(h));
  assert.equal(safe.surface, 'fairway');
  const at = { x: -20, z: -222 };
  const brave = shot(startAt(h), { at, club: 'driver', power: 1 });
  assert.equal(brave.surface, 'fairway');
  assert.ok(brave.toCup < safe.toCup - 40, `brave ${brave.toCup.toFixed(0)} m, safe ${safe.toCup.toFixed(0)} m from the cup`);
  // not too easy (owner): a little short, left into the wood, or right and long all miss the fairway (never a penalty)
  for (const o of [{ at, power: 0.94 }, { at: { x: -36, z: -232 }, power: 1 }, { at: { x: -10, z: -215 }, power: 1 }]) {
    const e = shot(startAt(h), { ...o, club: 'driver' });
    assert.ok(e.surface !== 'fairway' && e.ev !== 'penalty', `a brave miss ${JSON.stringify(o)} ends on the ${e.surface}`);
  }
  // owner (2026-11-28): the corner bunker reaches up toward the second leg: a Driver that cuts the corner short finds it
  assert.equal(shot(startAt(h), { at: { x: -10, z: -215 }, club: 'driver', power: 0.94 }).surface, 'sand');
  // VG1c (2026-12-23): a good cut that is only a little short (2 to 8 %) stays out of that bunker; a clearly short one finds it
  for (const power of [0.98, 0.96, 0.94, 0.92]) assert.notEqual(shot(startAt(h), { at, club: 'driver', power }).surface, 'sand', `the cut at ${power} power`);
  assert.equal(shot(startAt(h), { at, club: 'driver', power: 0.9 }).surface, 'sand');
  // the pitch up from the corner holds the hilltop green
  assert.equal(shot(startAt(h, { x: 10, z: -195 }), { at: { x: -88, z: -264 } }).surface, 'green');
});

// Hole 9 (owner's pick A, 2026-11-28): the finale, a par 5 curving left round the lake. Redone from the owner's
// sketch (same day: "the sharp left hook is unnatural"): one long fairway up the right with a big rounded end, a
// much bigger lake, a bunker between the lake and the green
test('mdw-09: no water off the tee; after a good drive a full 3 Wood over the lake reaches in two, just short is the bunker, a weak one is wet; the lay-up leaves a pitch', () => {
  const h = HOLES['mdw-09'], cup = { x: -106, z: -405 };
  for (const at of [{ x: 35, z: -245 }, { x: 50, z: -250 }]) assert.equal(shot(startAt(h), { at, club: 'driver', power: 1 }).surface, 'fairway');
  // the owner's sketch files (2026-11-29): the drive zone sits right, away from the lake; a drive down the left ends
  // in the rough, the trees or the deep rough (never a penalty)
  const left = shot(startAt(h), { at: { x: -6, z: -245 }, club: 'driver', power: 1 });
  assert.ok(left.surface !== 'fairway' && left.ev !== 'penalty', `a drive down the left ends on the ${left.surface}`);
  const good = { x: 30, z: -252 };
  assert.equal(shot(startAt(h, good), { at: cup, club: '3w', power: 1 }).surface, 'green');
  // owner's sketch: the long bunker between the lake and the green catches a brave shot that only just clears the water
  assert.equal(shot(startAt(h, good), { at: cup, club: '3w', power: 0.9 }).surface, 'sand');
  assert.equal(shot(startAt(h, good), { at: cup, club: '3w', power: 0.75 }).ev, 'penalty', 'a weak brave second shot finds the lake');
  const safe = startAt(h); shot(safe);
  const lay = layup(safe, { x: 4, z: -400 });
  assert.equal(lay.surface, 'fairway');
  assert.equal(shot(safe, { at: cup }).surface, 'green');
  // the lake is big, and the green sits by it
  let water = 0, near = Infinity;
  for (let z = -250; z > -410; z -= 2) for (let x = -150; x < 0; x += 2) if (h.surfaceAt(x, z) === 'water') { water += 4; near = Math.min(near, Math.hypot(x + 114, z + 412)); }
  assert.ok(water > 6000, `${water} m² of water`);
  assert.ok(near < 45, `the water is ${near.toFixed(0)} m from the green's centre`);
});

test('mdw-12 (VG1a): a 5 Iron and a 3 Wood down the game\'s line stop short of the lake; the Driver is wet down the middle and carries only over the right end', () => {
  const h = HOLES['mdw-12'], line = h.aimTarget, tee = (club, at, power = 1) => shot(startAt(h), { at, club, power });
  for (const club of ['7i', '5i', '3w']) assert.equal(tee(club, line).surface, 'fairway', club);
  assert.equal(tee('driver', { x: -55, z: -165 }).ev, 'penalty', 'a Driver down the middle is wet');
  const brave = { x: -58, z: -285 };
  assert.equal(tee('driver', brave).surface, 'fairway', 'a full Driver carries the right end');
  assert.equal(tee('driver', brave, 0.93).ev, 'penalty', 'a weak one is wet');
  // the second shot from there: the game's own aim stays dry
  for (const at of [{ x: -58, z: -175 }, { x: -82, z: -198 }, { x: -93, z: -229 }]) assert.equal(shot(startAt(h, at)).surface, 'fairway');
});

test('mdw-18 (VG1b): the marked landing spot and the tee\'s own aim are one line, left of the lone oak and on the fairway', () => {
  const h = HOLES['mdw-18'], p = startAt(h), oak = h.obstacles.find(o => o.x === 4.5 && o.z === -230);
  assert.ok(oak, 'the owner\'s oak stays where he drew it');
  assert.equal(p.club.id, 'driver');
  assert.ok(Math.abs(Math.atan2(h.aimTarget.x, -h.aimTarget.z) - Math.atan2(p.target.x, -p.target.z)) < 0.001, 'one line');
  assert.equal(h.surfaceAt(h.aimTarget.x, h.aimTarget.z), 'fairway');
  // a straight drive, and one a little to either side, all stop on the fairway
  for (const dx of [-5, 0, 5]) assert.equal(shot(startAt(h), { at: { x: h.aimTarget.x + dx, z: h.aimTarget.z }, club: 'driver', power: 1 }).surface, 'fairway', `${dx} m`);
});

// S24 deep rough (owner, 2026-11-24): on mdw-02's left, too far from the fairway is a punch-out; the brave gap stays open
test('mdw-02: a drive pulled well left of the fairway ends in deep rough; the brave gap and the fairway stay clear of it', () => {
  const h = HOLES['mdw-02'];
  assert.equal(shot(startAt(h), { at: { x: -50, z: -190 }, club: 'driver', power: 1 }).surface, 'deepRough');
  assert.equal(shot(startAt(h), { at: { x: -42, z: -250 }, club: 'driver', power: 1 }).surface, 'fairway');
  for (let z = -40; z >= -240; z -= 10) for (let x = -40; x <= 30; x += 2) if (h.surfaceAt(x, z) === 'deepRough') {
    assert.ok(Math.hypot(x - -42, z - -250) > 20 || z < -230, `deep rough at (${x}, ${z}) in the brave landing`);
  }
});

// Owner rule L20 (2026-11-25): deep rough is the layer between the rough and OB (holes redone in the map-study style)
test('Buttercup Meadows (map-study holes): deep rough lies between the rough and OB on both sides, its width varying', () => {
  for (const id of ['mdw-01', 'mdw-02', 'mdw-03', 'mdw-04', 'mdw-05', 'mdw-06', 'mdw-07', 'mdw-08', 'mdw-09', 'mdw-10', 'mdw-11', 'mdw-12', 'mdw-13', 'mdw-14', 'mdw-15', 'mdw-16', 'mdw-17', 'mdw-18']) {
    const h = HOLES[id], widths = { left: [], right: [] };
    // scan sideways from the play line (mdw-12 heads far left of x = 0; the older holes start where they did, near 0)
    const line = h.playLine ?? [h.tee, h.cup];
    const lineX = z => { for (let i = 1; i < line.length; i++) { const a = line[i - 1], b = line[i]; if (z <= a.z && z >= b.z) return Math.round(a.x + (b.x - a.x) * (z - a.z) / (b.z - a.z)); } return 0; };
    for (let z = -40; z >= -260; z -= 10) {
      const x0 = h.surfaceAt(0, z) === 'ob' ? lineX(z) : 0;
      for (const [side, dir] of [['left', -1], ['right', 1]]) {
        let w = 0, seenOb = false;
        for (let x = x0 + dir; Math.abs(x - x0) < 160 && !seenOb; x += dir) {
          const s = h.surfaceAt(x, z);
          if (s === 'deepRough') w++; else if (s === 'ob') seenOb = true; else if (w) w = 0; // count the run that touches OB
        }
        if (seenOb) widths[side].push(w);
      }
    }
    for (const side of ['left', 'right']) {
      const ws = widths[side];
      assert.ok(ws.filter(w => w > 0).length >= ws.length * 0.7, `${id} ${side}: deep rough touches OB along most of the side (${ws.join(',')})`);
      assert.ok(Math.max(...ws) - Math.min(...ws) >= 5, `${id} ${side}: the layer's width varies (a blob, not a ring): ${ws.join(',')}`);
    }
  }
});

// Owner (2026-11-25): trees stand on the grass, never in the water or right at its edge
test('Buttercup Meadows: no tree stands in the water or within 2 m of it', () => {
  for (const h of MDW) for (const o of h.obstacles) {
    if (o.type !== 'tree') continue;
    for (let a = 0; a < 16; a++) for (const r of [0, 1, 2]) {
      assert.notEqual(h.surfaceAt(o.x + Math.cos(a * Math.PI / 8) * r, o.z + Math.sin(a * Math.PI / 8) * r), 'water', `${h.id}: tree at (${o.x}, ${o.z}) is at the water`);
    }
  }
});

// X63 (QA N1): mdw-09's default second shot from the fairway goes to the lay-up, not over the lake: 60 seeds with
// random wind, the default aim at the ⚑ power, never a penalty (before: 27 penalties, 33 sand, 0 green)
test('mdw-09: the default second shot from the drive landing aims at the lay-up and never ends in water (60 seeds, wind)', () => {
  const h = HOLES['mdw-09'];
  assert.ok(h.layups?.length);
  for (let s = 1; s <= 60; s++) {
    if (!sampled(s, 5)) continue; // GB2: 12 of the 60 seeds in the fast run, all with FULL=1
    const a = ((s * 2654435761) % 1000) / 1000 * Math.PI * 2, w = h.windMax * Math.sqrt(((s * 40503) % 997) / 997);
    const p = createHolePlay(h, { seed: s });
    p.reset({ seed: s, wind: { x: Math.cos(a) * w, z: Math.sin(a) * w } });
    const go = () => {
      p.hit(Math.min(p.pinPower(), p.lieOf().maxPower), 0);
      let ev = null;
      for (let n = 0; p.ball.moving && n < 200000; n++) { const e = p.step(); if (e && ['stopped', 'holed', 'penalty'].includes(e.type)) ev = e; }
      return { ev: ev?.type, surface: p.terrain.surfaceAt(p.ball.pos.x, p.ball.pos.z) };
    };
    const drive = go();
    assert.notEqual(drive.ev, 'penalty', `seed ${s}: the drive`);
    p.proceed();
    assert.equal(p.targetKind, 'layup', `seed ${s}`);
    assert.deepEqual([p.target.x, p.target.z], [h.layups[0].x, h.layups[0].z]);
    const second = go();
    assert.notEqual(second.ev, 'penalty', `seed ${s}: the second shot ended in ${second.surface}`);
  }
  // from the lay-up the line to the green is dry: the default aim is the green centre again
  assert.equal(startAt(h, { ...h.layups[0] }, 2).targetKind, 'green');
});

test('mdw-11 (VP4a): the log guards the front left, the line to the flag stays open, and a ball beside the log can be played out', () => {
  const h = HOLES['mdw-11'], log = h.obstacles.find(o => o.type === 'log'), u = [Math.cos(log.turn), -Math.sin(log.turn)], n = [-u[1], u[0]];
  // its right end is left of the straight line from the tee to the flag (it is higher than the aiming camera)
  const right = { x: log.x + u[0] * 7.6 + 1.8, z: log.z + u[1] * 7.6 };
  assert.ok(right.x < h.cup.x * right.z / h.cup.z - 3, `the log's right end is at x ${right.x.toFixed(1)}`);
  // left is stopped by the log (a full 3 Wood at it ends on the tee's side of it); a Driver at the flag clears everything
  const short = shot(startAt(h), { at: log, club: '3w', power: 1 });
  assert.ok(short.ev === 'stopped' && short.z > log.z && short.z < log.z + 15, `a full 3 Wood at the log ends at (${short.x.toFixed(1)}, ${short.z.toFixed(1)})`);
  const p0 = startAt(h);
  p0.setAim(Math.atan2(h.cup.x, -h.cup.z)); p0.setClub(p0.bag.findIndex(c => c.id === 'driver'));
  assert.equal(p0.aimWarning(p0.clubIdx, p0.aim, 1), null);
  // from right against the log, both sides (1 m from its middle line = under its bulge), some direction gets the ball away with a 7 Iron
  for (const side of [1, -1]) for (const a of [-6, 0, 6]) {
    const ball = { x: log.x + u[0] * a + n[0] * side, z: log.z + u[1] * a + n[1] * side };
    let out = 0;
    for (let k = 0; k < 24; k += 2) {
      const p = startAt(h, ball); p.setAim(p.aim + k * Math.PI / 12);
      const from = { ...p.ball.pos }, e = shot(p, { club: '7i', power: 0.35 });
      if (e.ev === 'stopped' && Math.hypot(e.x - from.x, e.z - from.z) > 8) out++;
    }
    assert.ok(out >= 1, `${a} m along the log, side ${side}: no way out`);
  }
});

test('mdw-13 (VP4b): one great oak in the bend; the safe drive passes it, a tight cut meets its leaves unless hit low, and a ball at its foot can be played out', () => {
  const h = HOLES['mdw-13'], i = h.obstacles.findIndex(o => o.look === 'greatOak'), oak = h.obstacles[i], stump = h.obstacles.find(o => o.type === 'stump');
  assert.ok(oak && stump);
  const drive = (deg, club, y = 0) => { // what a straight full shot meets first ('leaves' | 'trunk' | null)
    const p = startAt(h); p.setClub(p.bag.findIndex(c => c.id === club)); p.setAim(-deg * Math.PI / 180); p.setImpact({ x: 0, y });
    p.hit(1, 0);
    for (let n = 0; p.ball.moving && n < 200000; n++) { const e = p.step(); if (e?.type === 'hitLeaves' && e.index === i) return 'leaves'; if (e?.type === 'hitObstacle' && e.index === i) return 'trunk'; }
    return null;
  };
  for (const club of ['driver', '3w', '5i']) for (const deg of [0, 2, -2]) assert.equal(drive(deg, club), null, `${club} at ${deg} degrees left`);
  assert.equal(drive(6, 'driver'), null, 'the cut past the oak is open');
  assert.equal(drive(8.5, 'driver'), 'leaves', 'closer in, a normal Driver meets the leaves');
  assert.equal(drive(8.5, 'driver', 1), null, 'hit low it passes under them');
  assert.equal(drive(9.5, 'driver', 1), 'trunk', 'further left is the trunk');
  // beside the trunk, between the roots and beside the stump, some direction gets the ball away with a 7 Iron
  for (const [o, rs] of [[oak, [2.3, 3.5, 5]], [stump, [1.8, 3]]]) for (const r of rs) for (let a = 0; a < 6; a++) {
    const ball = { x: o.x + Math.cos(a * Math.PI / 3) * r, z: o.z + Math.sin(a * Math.PI / 3) * r };
    let out = 0;
    for (let k = 0; k < 24; k += 2) {
      const p = startAt(h, ball); p.setAim(p.aim + k * Math.PI / 12);
      const from = { ...p.ball.pos }, e = shot(p, { club: '7i', power: 0.35 });
      if (e.ev === 'stopped' && Math.hypot(e.x - from.x, e.z - from.z) > 8) out++;
    }
    assert.ok(out >= 1, `${r} m from the ${o.type}, side ${a}: no way out`);
  }
});

test('mdw-10 (VP4c): the stump stands beside the drive, no normal drive touches it, and a ball beside it can be played out', () => {
  const h = HOLES['mdw-10'], i = h.obstacles.findIndex(o => o.type === 'stump'), stump = h.obstacles[i];
  assert.ok(stump);
  for (const club of ['driver', '3w', '5i']) for (const deg of [-4, 0, 3, null]) { // null = straight at the stump
    const p = startAt(h); p.setClub(p.bag.findIndex(c => c.id === club));
    p.setAim(deg === null ? Math.atan2(stump.x, -stump.z) : p.aim + deg * Math.PI / 180); p.hit(1, 0);
    for (let n = 0; p.ball.moving && n < 200000; n++) { const e = p.step(); assert.ok(!(e?.type === 'hitObstacle' && e.index === i), `${club} at ${deg} hits the stump`); }
  }
  for (const r of [2, 3]) for (let a = 0; a < 6; a++) {
    const ball = { x: stump.x + Math.cos(a * Math.PI / 3) * r, z: stump.z + Math.sin(a * Math.PI / 3) * r };
    let out = 0;
    for (let k = 0; k < 24; k += 2) {
      const p = startAt(h, ball); p.setAim(p.aim + k * Math.PI / 12);
      const from = { ...p.ball.pos }, e = shot(p, { club: '7i', power: 0.35 });
      if (e.ev === 'stopped' && Math.hypot(e.x - from.x, e.z - from.z) > 8) out++;
    }
    assert.ok(out >= 1, `${r} m from the stump, side ${a}: no way out`);
  }
});
