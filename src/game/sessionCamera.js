// L2: a hole session's camera and flight views, split out of session.js: what the camera rig is asked to
// show each frame (core/views.js), the flight camera of each shot (V3, its own seeded stream) and the hole
// flyover (V4). It reads the session's shared state `st` ({ state, view, shotT }, see session.js).
import { CAM, G } from '../core/config.js';
import { createRng } from '../core/rng.js';
import { isAimGuide, isBallMoving } from '../core/states.js';
import { dist2D, dirFromAim } from '../core/vec.js';
import { holeFlyover } from '../core/lookBack.js';
import { pickFlightView } from '../core/views.js';

// parts = { play, hole, seed, flyover (bool: this hole plays the flyover after the card), classicCam (V3 setting),
//           flightHistory (main.js's shared array), frame () → the measured free band or null, measureFrame () → it measured now }
export function createShotCamera(st, { play, hole, seed, flyover, classicCam, flightHistory, frame, measureFrame }) {
  const { terrain, cup, ball } = play;
  const putEnd = { x: 0, y: 0, z: 0 };
  function camMark() {
    if (!play.club.putter) return play.aimMarks();
    const d = dirFromAim(play.aim), len = Math.min(play.distToCup(), play.puttMax);
    putEnd.x = ball.pos.x + d.x * len; putEnd.z = ball.pos.z + d.z * len; putEnd.y = terrain.heightAt(putEnd.x, putEnd.z);
    return putEnd;
  }
  // V3: the flight camera of the shot in the air (core/views.js pickFlightView), on its own seeded
  // stream (the physics never draws from it, so a replay plays the same and the baselines don't move)
  const viewRng = createRng((seed ^ CAM.viewSalt) | 0);
  const flightWorld = { heightAt: terrain.heightAt, surfaceAt: terrain.surfaceAt, obstacles: play.obstacles, penalty: id => !!play.surfaces[id]?.penalty };
  let flight = null; // { kind, spot, side, cut (the rig cuts to the spot on its next frame), dropped (handed back to the chase camera) }
  // V4: the flyover (null when the hole has none or it has played)
  let fly = flyover ? { path: null, t0: 0, cam: null } : null;
  const view = () => ({ state: st.state, ball: ball.pos, dir: dirFromAim(play.aim), putter: play.club.putter, isPutt: play.isPutt, shotDir: play.shotDir,
    mark: isAimGuide(st.state) || st.state === 'intro' ? camMark() : null, cup, view: st.view, frame: frame() || measureFrame(),
    flight, shotT: st.shotT, track: play.flightTrack, reach: play.flightReach, fly: st.state === 'flyover' ? fly?.cam : null });

  return {
    view,
    // A shot was hit (session.js endSwing): pick its flight view. from = where the ball was, land = the
    // no-wind landing (or null: a putt, a shot with no landing)
    pickFlight(shot, from, land) {
      const sd = play.shotDir, carry = land ? dist2D(from, land) : 0;
      flight = pickFlightView(flightWorld, viewRng, flightHistory, {
        putt: shot.kind === 'putt' || !land, classic: classicCam, from, land: land || from, carry,
        dir: { x: sd.x, z: sd.z }, apex: shot.vel ? shot.vel.y * shot.vel.y / (2 * G) : 0 });
      flight.cut = flight.kind !== 'behind'; flight.dropped = false; flight.landed = false;
      flightHistory.push(flight.kind);
    },
    // the `landed` event: the side camera hands over at the first bounce
    onLanded() { if (flight) { flight.landed = true; if (flight.kind === 'side') flight.dropped = true; } },
    // V3: the landing camera hands over to the chase camera once the ball has run well past it
    handOver() {
      if (flight?.kind === 'landing' && !flight.dropped && isBallMoving(st.state)) {
        const s = play.shotDir;
        if ((ball.pos.x - flight.spot.x) * s.x + (ball.pos.z - flight.spot.z) * s.z > CAM.landingCam.passBy) flight.dropped = true;
      }
    },
    // V4: the hole flyover, once, after the card: the regular route (core/views.js flyoverRoute) from
    // the tee to the green, or first a look back at the wall under the tee (X80, core/lookBack.js).
    get hasFlyover() { return !!fly; },
    startFlyover() {
      fly.path = holeFlyover(terrain.heightAt, hole, play.target);
      fly.cam = fly.path.at(0); fly.t0 = 0;
    },
    // One frame of the flyover, on the real clock (a slow frame or a headless browser doesn't stretch it).
    // Returns true when it has played to the end.
    flyStep(now) {
      if (!fly.t0) fly.t0 = now;
      fly.cam = fly.path.at(now - fly.t0);
      return now - fly.t0 >= fly.path.duration;
    },
    // → the m the ease into the aiming view rises
    endFlyover() { const lift = fly?.path?.easeLift ?? CAM.flyover.easeLift; fly = null; return lift; },
    // for window.__golf (tools)
    get flightInfo() { return flight && { kind: flight.kind, side: flight.side, dropped: flight.dropped }; },
    get flyoverInfo() { return fly?.path ? { duration: fly.path.duration, length: fly.path.length } : null; },
  };
}
