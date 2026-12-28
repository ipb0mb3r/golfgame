// X74: flies a shot and films it with the game's own camera rig (game/camera.js, on the vendored Three.js), frame by
// frame. Used by tests/flight-avoid.test.js.
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';
import { aimView } from '../src/core/views.js';
import { stoneSkin } from '../src/core/rocks.js';
import { dirFromAim } from '../src/core/vec.js';

// 'three' as index.html's import map resolves it
const three = pathToFileURL(new URL('../vendor/three-0.187.0/three.module.js', import.meta.url).pathname).href;
register(`data:text/javascript,export const resolve=(s,c,n)=>s==='three'?{url:'${three}',shortCircuit:true}:n(s,c);`);
const THREE = await import(three);
const { createCameraRig } = await import('../src/game/camera.js');

export const PORTRAIT = { aspect: 390 / 844, fov: 55, top: 140 / 844, bottom: 690 / 844 };
export const LANDSCAPE = { aspect: 844 / 390, fov: 55, top: 0, bottom: 245 / 390 };

// m from p to the nearest tall solid as drawn (negative = inside): the rocks' faces, the great oak's crown
export function gapTo(obstacles, p) {
  let gap = Infinity;
  for (const c of obstacles) {
    if (c.type === 'rock') for (const s of c.stones) gap = Math.min(gap, stoneSkin(s, p.x, p.y, p.z).d);
    else if (c.canopy && c.roots) { const q = c.canopy; gap = Math.min(gap, (Math.hypot((p.x - q.x) / q.rx, (p.y - q.y) / q.ry, (p.z - q.z) / q.rx) - 1) * Math.min(q.rx, q.ry)); }
  }
  return gap;
}

// play = a hole play with the ball placed and aimed. → the frames of the shot [{ t, ball, pos, dir (the camera's look,
// unit), landed }] (back = true: then 4 s more, back to the aiming view, those with back: true), or [] when no shot came. opts: avoid (false = a rig that knows no pieces), view (the flight view
// { kind, spot }, default behind), frame (the screen).
export function filmShot(play, club, power, { avoid = true, view = null, frame = PORTRAIT, fps = 60, back = false } = {}) {
  const heightAt = play.terrain.heightAt, camera = new THREE.PerspectiveCamera(frame.fov, frame.aspect, 0.1, 3000);
  const rig = createCameraRig(camera, heightAt, avoid ? play.obstacles : [], (x, z) => !play.surfaces[play.terrain.surfaceAt(x, z)]?.penalty,
    e => { throw e; }); // X82: in the tests a planning error still fails
  play.setClub(club);
  const putter = !!play.club.putter, flight = { kind: 'behind', spot: null, ...view, dropped: false, landed: false };
  flight.cut = !!flight.spot;
  const v = { state: 'aim', ball: play.ball.pos, dir: dirFromAim(play.aim), putter, isPutt: putter, shotDir: play.shotDir, frame, view: null, flight: null, shotT: 0, track: play.flightTrack, reach: play.flightReach, mark: null, cup: play.cup };
  rig.snap(v);
  if (!play.swing({ power, acc: 0, outcome: 'normal' })) return [];
  Object.assign(v, { flight, isPutt: play.isPutt, state: play.isPutt ? 'roll' : 'flight' });
  const frames = [], dt = 1 / fps, dir = new THREE.Vector3();
  for (let t = dt, after = 0; t < 40 && after < 2; t += dt) {
    if (play.ball.moving) {
      for (const ev of play.advance(dt)) if (ev.type === 'landed') { flight.landed = true; if (flight.kind === 'side') flight.dropped = true; }
      v.shotT = t;
    } else { after += dt; v.state = 'wait'; }
    rig.update(v, dt);
    camera.getWorldDirection(dir);
    frames.push({ t, ball: { ...play.ball.pos }, pos: camera.position.clone(), dir: { x: dir.x, y: dir.y, z: dir.z }, landed: flight.landed });
  }
  if (back) { // the next shot's aiming view, as the game goes on to it
    play.proceed();
    Object.assign(v, { state: 'aim', dir: dirFromAim(play.aim), flight: null });
    for (let i = 0; i < 4 * fps; i++) { rig.update(v, dt); camera.getWorldDirection(dir); frames.push({ back: true, ball: { ...play.ball.pos }, pos: camera.position.clone(), dir: { x: dir.x, y: dir.y, z: dir.z } }); }
  }
  return frames;
}
// Where a point shows in a frame's picture: { x, y } in -1…1, front
export function seen(f, p, frame = PORTRAIT) {
  const d = f.dir, r = Math.hypot(d.x, d.z) || 1, right = { x: -d.z / r, z: d.x / r };
  const up = { x: -right.z * d.y, y: right.z * d.x - right.x * d.z, z: right.x * d.y };
  const q = { x: p.x - f.pos.x, y: p.y - f.pos.y, z: p.z - f.pos.z }, deep = q.x * d.x + q.y * d.y + q.z * d.z, k = deep * Math.tan(frame.fov * Math.PI / 360);
  return { x: (q.x * right.x + q.z * right.z) / (k * frame.aspect), y: (q.x * up.x + q.y * up.y + q.z * up.z) / k, front: deep > 0 };
}
export { aimView };
