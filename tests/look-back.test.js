// X80: the opening flight that first looks back at the wall under the tee (src/core/lookBack.js, a hole's `flyoverFrom`):
// the wall is in the picture long enough, the turn is gentle, nothing is in the way, it is short, and every other hole
// keeps its regular flyover. The pictures were looked at in the browser (the PR).
import test from 'node:test';
import assert from 'node:assert/strict';
import { CAM } from '../src/core/config.js';
import { HOLES, readyHole } from '../src/holes/sets.js';
import { resolveBiome } from '../src/biomes/index.js';
import { createHolePlay } from '../src/core/play.js';
import { holeFlyover } from '../src/core/lookBack.js';
import { aimView, flyoverPath, flyoverRoute, lineClear, project } from '../src/core/views.js';
import { tallPieces } from '../src/core/flightAvoid.js';
import { sceneLayout } from '../src/core/sceneLayout.js';
import { cablewayStrips, placedTowers } from '../src/core/cableway.js';
import { LIBRARY } from '../src/biomes/library.js';
import { toOutline } from '../src/core/footprint.js';
import { dirFromAim } from '../src/core/vec.js';
import { validateHole } from '../src/core/validate.js';

const DT = 1 / 60, FRAMES = { phone: 390 / 844, landscape: 844 / 390, desktop: 1920 / 1080 };
const playOf = hole => { const p = createHolePlay(hole, { seed: 1 }); p.reset(); return p; };
const WITH = Object.keys(HOLES).filter(id => HOLES[id].flyoverFrom).map(id => {
  const hole = readyHole(HOLES[id]), play = playOf(hole);
  return { id, hole, play, h: play.terrain.heightAt, path: holeFlyover(play.terrain.heightAt, hole, play.target) };
});
const unit = v => { const d = [v.look.x - v.pos.x, v.look.y - v.pos.y, v.look.z - v.pos.z], l = Math.hypot(...d); return d.map(x => x / l); };
const angle = (a, b) => Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])) * 180 / Math.PI;
// every picture of the flight and of the ease into the aiming view after it (game/camera.js easeFrom, no lift)
function shots({ play, h, path }) {
  const out = [], end = path.at(path.duration), aim = aimView(h, { ball: play.ball.pos, dir: dirFromAim(play.aim) }), mix = (p, q, k) => ({ x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k, z: p.z + (q.z - p.z) * k });
  for (let t = 0; t <= path.duration; t += DT) out.push(path.at(t));
  for (let u = 0; u <= 1; u += DT / CAM.flyover.easeTime) { const k = u * u * (3 - 2 * u); out.push({ pos: mix(end.pos, aim.pos, k), look: mix(end.look, aim.look, k) }); }
  return out;
}

test('X80: mountain 6 asks for the look back at its wall', () => assert.deepEqual(WITH.map(w => w.id), ['alp-06']));

test('X80: the wall, from its foot to the tee on top, is in the picture for at least 1.5 s, in every screen shape', t => {
  const { hole, play, h, path } = WITH[0], pieces = tallPieces(play.obstacles);
  for (const [name, aspect] of Object.entries(FRAMES)) {
    // on a phone the picture is too narrow for all three pieces (102 m): the middle one and both gaps beside it
    const seen = name === 'phone' ? pieces.filter(q => Math.abs(q.x) < 16) : pieces;
    const marks = [{ x: hole.tee.x, y: h(hole.tee.x, hole.tee.z) + 1, z: hole.tee.z }];
    for (const q of seen) for (const x of [q.x - q.r, q.x + q.r]) { const z = q.z - q.r; marks.push({ x, y: q.top, z }, { x, y: h(x, z), z }); }
    if (name === 'phone') for (const x of [-20, 20]) marks.push({ x, y: -3, z: pieces[0].z });
    let s = 0;
    for (; s < path.travel; s += DT) {
      const v = path.at(s);
      if (!marks.every(m => { const p = project(v, m, { aspect, fov: 55 }); return p.front && Math.abs(p.x) < 1 && p.y < 0.8 && p.y > -0.8; })) break;
      assert.ok(lineClear(h, v.pos, marks[0]), `the tee is hidden at ${s.toFixed(2)} s`);
    }
    t.diagnostic(`${name}: ${s.toFixed(2)} s`);
    assert.ok(s >= 1.5, `${name}: ${s.toFixed(2)} s`);
  }
});

test('X80: it turns, climbs and moves gently, takes at most 8 s with the ease, and ends looking at the green', t => {
  for (const w of WITH) {
    const { id, hole, h, path } = w, all = shots(w), n = Math.round(path.duration / DT);
    let turn = 0, jerk = 0, climb = 0, easeTurn = 0, prev = null;
    for (let i = 1; i < all.length; i++) {
      const s = angle(unit(all[i - 1]), unit(all[i])) / DT;
      if (i < n) { turn = Math.max(turn, s); if (prev !== null) jerk = Math.max(jerk, Math.abs(s - prev) / DT); climb = Math.max(climb, Math.abs(all[i].pos.y - all[i - 1].pos.y) / DT); prev = s; } else easeTurn = Math.max(easeTurn, s);
    }
    t.diagnostic(`${id}: turns ${turn.toFixed(1)}°/s, ${jerk.toFixed(0)}°/s², climbs ${climb.toFixed(1)} m/s; into the aiming view ${easeTurn.toFixed(1)}°/s; ${path.duration + CAM.flyover.easeTime} s`);
    assert.ok(turn <= 55, `${id}: ${turn.toFixed(1)}°/s`); assert.ok(easeTurn <= 55, `${id}: the ease turns ${easeTurn.toFixed(1)}°/s`);
    assert.ok(jerk <= 300 && climb <= CAM.flyover.vertical);
    assert.ok(path.duration + CAM.flyover.easeTime <= 8);
    // the green is in the picture for the last second
    for (let s = path.duration - 1; s <= path.duration; s += DT) {
      const v = path.at(s), p = project(v, { x: hole.cup.x, y: h(hole.cup.x, hole.cup.z), z: hole.cup.z }, { aspect: FRAMES.phone, fov: 55 });
      assert.ok(p.front && Math.abs(p.x) < 1 && Math.abs(p.y) < 0.8, `${id}: the flag at ${s.toFixed(2)} s`);
    }
  }
});

test('X80: the camera never comes near the ground, a rock, a tree or a cable car cabin', t => {
  for (const w of WITH) {
    const { id, hole, play, h } = w, biome = resolveBiome(hole.biome), layout = sceneLayout(hole, play.terrain, biome);
    const things = [...tallPieces(play.obstacles), ...play.obstacles.filter(o => o.type === 'tree' && !o.roots).map(o => ({ x: o.x, z: o.z, r: o.canopy.rx, top: o.canopy.y + o.canopy.ry }))];
    const S = Object.values(LIBRARY.offTrees).map(p => p.scenery ?? {}), tall = Math.max(14, ...S.map(s => (s.trunkH ?? 0) + (s.canopyH ?? 0))), wide = Math.max(4, ...S.map(s => s.canopyR ?? 0));
    for (const [x, z, k] of layout.trees.spots) things.push({ x, z, r: wide * k, top: h(x, z) + tall * k });
    const strips = cablewayStrips(placedTowers(hole, hole.scenery.cableway?.towers ?? [], LIBRARY));
    let ground = Infinity, thing = Infinity, cabin = Infinity;
    for (const { pos: p } of shots(w)) {
      ground = Math.min(ground, p.y - h(p.x, p.z));
      for (const q of things) thing = Math.min(thing, Math.hypot(Math.max(0, Math.hypot(p.x - q.x, p.z - q.z) - q.r), Math.max(0, p.y - q.top)));
      for (const s of strips) cabin = Math.min(cabin, toOutline(s, p.x, p.z));
    }
    t.diagnostic(`${id}: ground ${ground.toFixed(1)} m, trees and rocks ${thing.toFixed(1)} m, cable car ${cabin.toFixed(1)} m`);
    assert.ok(ground >= 2 && thing >= 1.5 && cabin >= 20, `${id}: ${ground} / ${thing} / ${cabin}`);
  }
});

test('X80: every other hole keeps its regular flyover', () => {
  for (const [id, light] of Object.entries(HOLES)) {
    if (light.flyoverFrom) continue;
    const hole = readyHole(light), p = playOf(hole), h = p.terrain.heightAt, a = holeFlyover(h, hole, p.target), b = flyoverPath(h, flyoverRoute(hole, p.target));
    assert.equal(a.duration, b.duration, id); assert.equal(a.easeLift, undefined);
    for (let s = 0; s <= b.duration; s += 0.5) assert.deepEqual(a.at(s), b.at(s), id);
  }
});

test('X80: validateHole refuses a flyoverFrom that cannot work, and says why', () => {
  const hole = WITH[0].hole, flat = readyHole(HOLES['mdw-01']);
  const bad = (from, why, of = hole) => assert.throws(() => validateHole({ ...of, flyoverFrom: from }, { shots: false }), why);
  bad([0, -138], /flyoverFrom must be \{ x, z \}/); bad({ x: 0, z: NaN }, /flyoverFrom must be/); bad({ x: 0, z: -900 }, /off the map/);
  bad({ x: 0, z: -50 }, /m from the tee/); bad({ x: 0, z: -100 }, /hides the tee/); bad({ x: -40, z: -115 }, /tree or rock/);
  bad({ x: flat.tee.x, z: flat.tee.z - 120 }, /no wall to show/, flat);
});
