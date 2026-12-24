// VP1: a big prop or a fence never blocks the shot (DESIGN §8b "Side props", core/nearProps.js): when a piece is left
// undrawn, that nothing flickers at a limit, and a sweep of aiming views beside the walls and the gate.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NEAR_PROPS, BIG_PROPS, CAM, TUNABLES } from '../src/core/config.js';
import { LIBRARY } from '../src/biomes/library.js';
import { propBox, placeBigProps, scaleBigProps } from '../src/core/bigProps.js';
import { layFence } from '../src/core/fences.js';
import { blocksView, createNearProps, rayBox, toBoxDistance, viewShare } from '../src/core/nearProps.js';
import { HOLES } from '../src/holes/sets.js';

// the aiming view (core/views.js: 7 m behind the ball, 2.6 m up, looking 30 m ahead) on flat ground; aim 0 = toward −z
function aimView(ball, aim, aspect = 390 / 844, y = 0) {
  const dx = Math.sin(aim), dz = -Math.cos(aim), pos = { x: ball.x - dx * CAM.aim.back, y: y + CAM.aim.up, z: ball.z - dz * CAM.aim.back };
  const f = { x: ball.x + dx * CAM.aim.ahead - pos.x, y: y - pos.y, z: ball.z + dz * CAM.aim.ahead - pos.z }, L = Math.hypot(f.x, f.y, f.z);
  const forward = { x: f.x / L, y: f.y / L, z: f.z / L }, right = { x: -dz, y: 0, z: dx };
  const up = { x: -forward.y * dx, y: Math.hypot(forward.x, forward.z), z: -forward.y * dz };
  const tanY = Math.tan(55 / 2 * Math.PI / 180);
  return { pos, forward, right, up, tanX: tanY * aspect, tanY };
}
const flat = () => 0, wall = pts => layFence('stoneWall', pts, flat, 1.5).segments.map(s => s.box);
const LANDSCAPE = 844 / 390;

test('box maths: distance, a ray, and a turned box', () => {
  const b = { x: 10, z: 0, turn: Math.PI / 2, x0: -3, x1: 3, y0: 0, y1: 2, z0: -1, z1: 1, open: false }; // its long side runs along z
  assert.equal(toBoxDistance(b, { x: 10, y: 1, z: 2.9 }), 0);
  assert.ok(Math.abs(toBoxDistance(b, { x: 14, y: 1, z: 0 }) - 3) < 1e-9); assert.ok(Math.abs(toBoxDistance(b, { x: 10, y: 5, z: 0 }) - 3) < 1e-9);
  assert.ok(Math.abs(rayBox(b, { x: 0, y: 1, z: 0 }, { x: 1, y: 0, z: 0 }) - 9) < 1e-9);
  assert.equal(rayBox(b, { x: 0, y: 3, z: 0 }, { x: 1, y: 0, z: 0 }), Infinity); assert.equal(rayBox(b, { x: 10, y: 1, z: 0 }, { x: 1, y: 0, z: 0 }), 0);
  assert.equal(rayBox(b, { x: 0, y: 1, z: 0 }, { x: -1, y: 0, z: 0 }), Infinity); // behind
});

test('hidden: the camera in or against a wall, the wall between the camera and the ball; shown: a wall beyond the ball', () => {
  const w = wall([[-3, 0], [3, 0]])[0];                       // one segment along x at z 0
  const see = (ball, aim, aspect) => blocksView(w, aimView(ball, aim, aspect), { ...ball, y: 0.02 });
  for (const aspect of [390 / 844, LANDSCAPE]) {
    assert.equal(see({ x: 0, z: -7 }, 0, aspect), true, 'the camera stands in it');
    assert.equal(see({ x: 0, z: -2 }, 0, aspect), true, 'the camera is behind it');
    assert.equal(see({ x: 0, z: -1.5 }, Math.PI, aspect), false, 'the wall beyond the ball stays, however close');
    assert.equal(see({ x: 0, z: -20 }, 0, aspect), false, 'far behind the camera');
  }
  // what already stands far off is never touched, whatever the ball does
  assert.equal(blocksView(w, aimView({ x: 0, z: 40 }, 0), { x: 0, y: 0, z: -40 }), false);
});

test('an open fence (rails, ropes) only goes when the camera is right at it: one sees through it', () => {
  const rail = layFence('railFence', [[-3, 0], [3, 0]], flat, 1.5).segments; assert.ok(rail.every(s => s.box.open));
  const seen = z => rail.some(s => blocksView(s.box, aimView({ x: 0, z }, 0), { x: 0, y: 0, z }));
  assert.equal(seen(-7), true); assert.equal(seen(-3), false);
});

test('no flicker: with the camera at rest or trembling on a limit, a piece changes at most once', () => {
  const boxes = [...wall([[-9, 0], [9, 0]]), propBox({ id: 'fieldGate', x: 20, y: 0, z: 0, turn: 0, scale: LIBRARY.bigProps.fieldGate.size })];
  let changes = 0, most = 0, at = null;
  const spots = [];
  for (let x = -12; x <= 30; x += 3) for (let z = -12; z <= -0.6; z += 0.9) for (let aim = -1.5; aim <= 1.5; aim += 0.5) spots.push([x, z, aim]);
  for (const [x, z, aim] of spots) for (const aspect of [390 / 844, LANDSCAPE]) {
    const n = boxes.map(() => 0), near = createNearProps(boxes, i => { n[i]++; });
    for (let k = 0; k < 8; k++) { const e = k % 2 ? 0.02 : -0.02; near.update(aimView({ x: x + e, z: z + e }, aim + e / 20, aspect), { x, y: 0.02, z }); } // ± 2 cm and 0.06° every frame
    changes += n.reduce((a, b) => a + b, 0);
    if (Math.max(...n) > most) { most = Math.max(...n); at = { x, z, aim, aspect }; }
  }
  assert.ok(changes > 40, 'the sweep does meet the limits'); assert.ok(most <= 1, `${most} changes at ${JSON.stringify(at)}`);
  assert.ok(NEAR_PROPS.beside[1] < BIG_PROPS.edgeClear, 'a ball in play is never close enough to a wall to hide it');
  for (const k of ['touch', 'touchOpen', 'beside']) assert.ok(NEAR_PROPS[k][0] < NEAR_PROPS[k][1], k); assert.ok(NEAR_PROPS.share[0] > NEAR_PROPS.share[1]);
});

test('beside a wall with a corner, a gate, a haycock and a cart, from every spot in play and every aim: the ball is seen and what is left covers little', () => {
  // play = z < 0 and x > 0; the props stand as close as the edge rule lets them (0.5 m), the hay behind the wall
  const near = [['fieldGate', 12, 0.7, 0], ['haycock', 24, 2.6, 0], ['hayCart', 34, 3, 0.3], ['baleStack', 46, 3.4, 0], ['roundBale', 56, 2, 0.8]]
    .map(([id, x, z, turn]) => propBox({ id, x, y: 0, z, turn, scale: LIBRARY.bigProps[id].size }));
  const boxes = [...near, ...wall([[-0.9, -24], [-0.9, 0.9], [7, 0.9]]), ...wall([[17, 0.9], [20, 0.9]])];
  let views = 0, blockedBefore = 0, worst = 0;
  for (let x = 0.5; x <= 60; x += 4.7) for (const z of [-0.2, -2, -5, -7, -10]) for (let a = 0; a < 18; a++) for (const aspect of [390 / 844, LANDSCAPE]) {
    const ball = { x, y: 0.02, z }, view = aimView(ball, a / 18 * 2 * Math.PI, aspect);
    const line = { x: x - view.pos.x, y: ball.y - view.pos.y, z: z - view.pos.z }, left = boxes.filter(b => !blocksView(b, view, ball));
    const cover = list => list.reduce((n, b) => n + viewShare(b, view, NEAR_PROPS.reach), 0);
    views++;
    if (cover(boxes) > 0.3 || boxes.some(b => rayBox(b, view.pos, line) < 1)) blockedBefore++;
    assert.ok(left.every(b => rayBox(b, view.pos, line) >= 1), `the ball is hidden from (${x}, ${z}) aim ${a}`);
    worst = Math.max(worst, cover(left));
  }
  assert.ok(blockedBefore > views * 0.05, `${blockedBefore} of ${views} views were blocked before`);
  assert.ok(worst < 0.25, `what is left covers up to ${(worst * 100).toFixed(0)} % of the picture nearer than the ball`);
});

test('from the tees and the usual play lines of the real holes nothing is hidden', () => {
  for (const hole of Object.values(HOLES)) {
    const at = hole.heightAt, boxes = [...placeBigProps(scaleBigProps(hole, hole.scenery.bigProps ?? [], 1, LIBRARY).keep, at).map(propBox),
      ...(hole.scenery.fences ?? []).flatMap(f => layFence(f.id, f.points, at, 1.5).segments.map(s => s.box))];
    if (!boxes.length) continue;
    const line = hole.playLine ?? [hole.tee, hole.cup];
    for (let i = 1; i < line.length; i++) for (let k = 0; k <= 5; k++) {
      const a = line[i - 1], b = line[i], x = a.x + (b.x - a.x) * k / 5, z = a.z + (b.z - a.z) * k / 5, y = at(x, z);
      for (let q = 0; q < 8; q++) assert.ok(!boxes.some(o => blocksView(o, aimView({ x, z }, q * Math.PI / 4, 390 / 844, y), { x, y, z })), `${hole.id} (${x.toFixed(0)}, ${z.toFixed(0)})`);
    }
  }
});
