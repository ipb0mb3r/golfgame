// X80: the opening flight that shows the wall under a cliff-top tee (DESIGN §4 "Camera", V4). A hole asks for it with one
// field, `flyoverFrom: { x, z }`: the flight starts there, down in front of the wall and looking back up at the tee, then
// flies up over the wall and the tee while it turns round, and ends behind and above the tee, looking at the green. From
// there the camera only sinks into the aiming view. A hole without the field keeps the regular flyover (core/views.js).
// Pure: no Three.js, no DOM. Numbers: CAM.lookBack. Tests: tests/look-back.test.js.
import { CAM } from './config.js';
import { clamp } from './vec.js';
import { makeColliders } from './obstacles.js';
import { tallPieces } from './flightAvoid.js';
import { flyoverPath, flyoverRoute, lineClear } from './views.js';

// The flyover a hole plays. teeAim = the tee's default aim point (play.target)
export const holeFlyover = (heightAt, hole, teeAim) => (hole.flyoverFrom ? lookBackPath(heightAt, hole, teeAim) : flyoverPath(heightAt, flyoverRoute(hole, teeAim)));

const smooth = v => { const u = clamp(v, 0, 1); return u * u * (3 - 2 * u); };
// 0 → 1 at an even speed, speeding up and slowing down softly over the first and last `ramp` of the time
function evenTurn(v, ramp) {
  const u = clamp(v, 0, 1), top = 1 / (1 - ramp), soft = s => ramp * s * s * s * (1 - s / 2);
  return u < ramp ? top * soft(u / ramp) : u > 1 - ramp ? 1 - top * soft((1 - u) / ramp) : top * (u - ramp / 2);
}
const toward = (p, q) => ({ yaw: Math.atan2(q.x - p.x, q.z - p.z), pitch: Math.atan2(q.y - p.y, Math.hypot(q.x - p.x, q.z - p.z)) });

// Same shape as flyoverPath's: { length (m), travel, duration (s), easeLift (m), at(t) → { pos, look } }
export function lookBackPath(heightAt, hole, teeAim) {
  const c = CAM.lookBack, { tee, flyoverFrom: from } = hole, to = flyoverRoute(hole, teeAim)[1]; // to: the flag, or a par 4/5's landing area
  const on = p => ({ x: p.x, y: heightAt(p.x, p.z), z: p.z }), T = on(tee), F = on(from), G = on(to);
  const L = Math.hypot(G.x - T.x, G.z - T.z), ux = (G.x - T.x) / L, uz = (G.z - T.z) / L;
  const a = { x: F.x, y: F.y + c.up, z: F.z }, b = { x: T.x - ux * c.back, y: T.y + c.over, z: T.z - uz * c.back };
  const d0 = toward(a, { x: T.x, y: (T.y + F.y) / 2, z: T.z }), d1 = toward(b, G); // first the middle of the drop, at the end the green
  const turn = Math.atan2(Math.sin(d1.yaw - d0.yaw), Math.cos(d1.yaw - d0.yaw)); // the shorter way round
  const travel = c.hold + c.turn + c.rest, mix = (p, q, k) => p + (q - p) * k;
  const at = time => {
    const t = clamp(time, 0, travel), k = smooth(t / travel), h = smooth((t - c.rise[0]) / (c.rise[1] - c.rise[0])), w = evenTurn((t - c.hold) / c.turn, c.ramp);
    const pos = { x: mix(a.x, b.x, k), y: mix(a.y, b.y, h), z: mix(a.z, b.z, k) };
    const yaw = d0.yaw + turn * w, pitch = mix(d0.pitch, d1.pitch, w), flat = Math.cos(pitch) * L;
    return { pos, look: { x: pos.x + Math.sin(yaw) * flat, y: pos.y + Math.sin(pitch) * L, z: pos.z + Math.cos(yaw) * flat } };
  };
  return { length: Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z), travel, duration: travel, easeLift: c.easeLift, at };
}

// What is wrong with a hole's flyoverFrom, or null (core/validate.js: a number on the map is checked there)
export function lookBackError(hole, teeAim) {
  const c = CAM.lookBack, { tee, flyoverFrom: from, heightAt } = hole, F = 'flyoverFrom', f1 = v => v.toFixed(1);
  const far = Math.hypot(from.x - tee.x, from.z - tee.z), drop = heightAt(tee.x, tee.z) - heightAt(from.x, from.z);
  if (far < c.far[0] || far > c.far[1]) return `${F} is ${f1(far)} m from the tee (${c.far[0]} to ${c.far[1]} m)`;
  if (drop < c.drop) return `${F}: the tee is ${f1(drop)} m above that spot (at least ${c.drop} m, else there is no wall to show): leave the field out`;
  const path = lookBackPath(heightAt, hole, teeAim), start = path.at(0).pos;
  if (!lineClear(heightAt, start, { x: tee.x, y: heightAt(tee.x, tee.z) + 1, z: tee.z })) return `${F}: the ground hides the tee from there: move it farther away from the wall`;
  const solids = makeColliders(hole, heightAt), things = tallPieces(solids);
  for (const o of solids) if (o.type === 'tree' && !o.roots) things.push({ x: o.x, z: o.z, r: o.canopy.rx, top: o.canopy.y + o.canopy.ry });
  for (let t = 0, last = start.y; t <= path.duration; t += c.check) {
    const p = path.at(t).pos, where = `${F}: after ${f1(t)} s the camera`;
    if (Math.abs(p.y - last) > CAM.flyover.vertical * c.check) return `${where} rises faster than ${CAM.flyover.vertical} m/s: the drop is too high`;
    if (p.y < heightAt(p.x, p.z) + c.clear) return `${where} is less than ${c.clear} m above the ground at (${f1(p.x)}, ${f1(p.z)}): move the start`;
    const hit = things.find(q => p.y < q.top + c.clear && Math.hypot(p.x - q.x, p.z - q.z) < q.r + c.clear);
    if (hit) return `${where} is less than ${c.clear} m from the tree or rock at (${f1(hit.x)}, ${f1(hit.z)}): move the start`;
    last = p.y;
  }
  return null;
}
