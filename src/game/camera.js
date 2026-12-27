// The camera rig: eases the Three.js camera toward the view core asks for. Where to stand is decided
// in core/views.js (pure, tested); this file only follows it and keeps the camera above the ground.
import * as THREE from 'three';
import { isAimView, isBallMoving, isFlyover } from '../core/states.js';
import { CAM } from '../core/config.js';
import { aimView, landingView, readView, flightHolds } from '../core/views.js';
import { chaseSpot, tallPieces, planLift, liftAt, liftLook } from '../core/flightAvoid.js';

export function createCameraRig(camera, heightAt, obstacles) {
  // X74: the lift over the tall pieces, on top of the followed camPos (which is never changed by it)
  const pieces = tallPieces(obstacles);
  let lift = 0, chasing = false, planned = null, plan = null; // planned = the flight the plan is for
  const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
  const wantPos = new THREE.Vector3(), wantLook = new THREE.Vector3();
  const keepAboveGround = (p, clearance) => { p.y = Math.max(p.y, heightAt(p.x, p.z) + clearance); };

  const want = w => { wantPos.set(w.pos.x, w.pos.y, w.pos.z); wantLook.set(w.look.x, w.look.y, w.look.z); };

  // v = { state, ball, dir (aim), putter (club is the putter), isPutt (the moving ball is a putt), shotDir,
  //       mark (the aim marker, or a putt's end point), cup, view (V2 button view: null | 'landing' | 'above' | 'low'),
  //       frame ({ aspect, fov, top, bottom }: the free band of the screen, see core/views.js) }
  let lookK = 0, cut = false; // set by goal(): the look eases at its own speed (0 = with the position); cut = jump there now
  function goal(v) {
    const { ball, dir: d } = v;
    lookK = 0; cut = false; chasing = false;
    if (isFlyover(v.state) && v.fly) { want(v.fly); cut = true; return 0; } // V4: the path is already smooth
    const gy = heightAt(ball.x, ball.z);
    if (isAimView(v.state)) { // incl. the S8 phases grace / nopower (Gate A A3: this list used to miss them)
      if (v.view === 'landing' && v.mark) { want(landingView(heightAt, { ball, dir: d, mark: v.mark }, v.frame)); return CAM.ease.view; }
      if ((v.view === 'above' || v.view === 'low') && v.cup) { want(readView(heightAt, { ball, dir: d, cup: v.cup }, v.view, v.frame)); return CAM.ease.view; }
      want(aimView(heightAt, { ball, dir: d, putt: !!v.putter }, v.frame));
      return CAM.ease.aim;
    }
    if (isBallMoving(v.state)) {
      // V3 (owner on #63): after a full shot the camera first stays at address and only turns to watch
      // the ball leave (CAM_FLIGHT_HOLD s); with CAM_BEHIND_STAY a 'behind' shot stays there until it lands
      const f0 = v.flight;
      if (f0 && flightHolds({ putt: v.isPutt, kind: f0.kind, t: v.shotT ?? 0, landed: f0.landed })) {
        wantPos.copy(camPos); wantLook.set(ball.x, ball.y, ball.z);
        lookK = CAM.flightEase.look;
        return 0;
      }
      // V3: a standing camera (side / landing) watches the ball from its spot; the shot starts with a cut to it
      const f = v.flight;
      if (f && f.spot && !f.dropped) {
        wantPos.set(f.spot.x, f.spot.y, f.spot.z); wantLook.set(ball.x, ball.y, ball.z);
        if (f.cut) { f.cut = false; cut = true; }
        lookK = CAM.flightEase.look;
        return 0;
      }
      chasing = true;
      wantPos.copy(chaseSpot(heightAt, ball, v.shotDir, v.isPutt));
      wantLook.set(ball.x, ball.y, ball.z);
      return (v.isPutt ? CAM.chase.putt : CAM.chase.full).ease;
    }
    return 1.5; // wait / holed / result: drift toward the last goal
  }
  // V4: ease from where the camera is (the end of the flyover) into the view goal() gives, over `dur` s,
  // rising `lift` m mid-way so it passes over the trees
  let ease = null;
  const fromPos = new THREE.Vector3(), fromLook = new THREE.Vector3();
  // Place the three camera: the followed spot and look, lifted over the tall pieces (X74)
  const place = v => {
    camera.position.copy(camPos);
    if (!lift) { camera.lookAt(camLook); return; }
    camera.position.y += lift;
    const l = liftLook(camLook, v.ball, lift);
    camera.lookAt(l.x, l.y, l.z);
  };
  // X74: planned once per shot, from where the camera is as the ball leaves (v.track = play.flightTrack)
  function lifted(v, dt) {
    if (isBallMoving(v.state) && v.flight && v.flight !== planned) {
      planned = v.flight;
      plan = planLift(heightAt, pieces, { track: v.track(CAM.avoid.dt), start: camPos, flight: v.flight, putt: v.isPutt, dir: v.shotDir });
    }
    const down = CAM.avoid.down * dt;
    if (isAimView(v.state)) return Math.max(0, lift - down * 2); // back to the aiming view
    if (!isBallMoving(v.state)) return lift; // the shot is over: it stays
    const f = v.flight, hold = f && flightHolds({ putt: v.isPutt, kind: f.kind, t: v.shotT ?? 0, landed: f.landed });
    if (f?.spot && !f.dropped && !hold) return 0; // a standing camera
    return plan ? liftAt(plan, v.shotT ?? 0) : Math.max(0, lift - down);
  }
  return {
    easeFrom(dur, lift) { ease = { t: 0, dur, lift }; fromPos.copy(camPos); fromLook.copy(camLook); },
    snap(v) { ease = null; lift = 0; goal(v); camPos.copy(wantPos); camLook.copy(wantLook); place(v); },
    update(v, dt) {
      const k = goal(v);
      if (ease && !isAimView(v.state)) ease = null; // the ball was hit mid-ease: follow it as usual
      if (ease && !cut) {
        ease.t += dt;
        const u = Math.min(1, ease.t / ease.dur), e = u * u * (3 - 2 * u);
        camPos.lerpVectors(fromPos, wantPos, e); camPos.y += ease.lift * Math.sin(Math.PI * u);
        camLook.lerpVectors(fromLook, wantLook, e);
        if (u >= 1) ease = null;
      } else if (cut) {
        ease = null; camPos.copy(wantPos); camLook.copy(wantLook); }
      else {
        const a = 1 - Math.exp(-k * dt), al = lookK ? 1 - Math.exp(-lookK * dt) : a;
        camPos.lerp(wantPos, a); camLook.lerp(wantLook, al);
      }
      keepAboveGround(camPos, 0.5);
      if (pieces.length) lift = lifted(v, dt);
      place(v);
    },
  };
}
