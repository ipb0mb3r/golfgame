// The camera rig: eases the Three.js camera toward the view core asks for. Where to stand is decided
// in core/views.js (pure, tested); this file only follows it and keeps the camera above the ground.
import * as THREE from 'three';
import { isAimView, isBallMoving, isFlyover } from '../core/states.js';
import { CAM } from '../core/config.js';
import { aimView, landingView, readView, flightHolds, ballTip, tipLook, edgeTilt } from '../core/views.js';
import { chaseSpot, tallPieces, planLift, canMeet, needAt, liftAt, liftLook, followFrames } from '../core/flightAvoid.js';
import { planOver, wayClear } from '../core/edgeCamera.js';
import { reportOnce } from './errors.js';

// onPlanError = told when planning a special flight view threw (X82); the tests pass one that throws it on
export function createCameraRig(camera, heightAt, obstacles, inBounds, onPlanError = e => reportOnce('flight camera', e)) {
  // X74: the lift over the tall pieces, on top of the followed camPos (which is never changed by it)
  const pieces = tallPieces(obstacles);
  let lift = 0, chasing = false;
  let planned = null, job = null, plan = null, planT = 0; // the flight the plan is for, its making, it, and s since the hit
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
    if (v.flight?.kind === 'over') { wantLook.set(ball.x, ball.y, ball.z); lookK = CAM.flightEase.look; } // X79: after ⏩ Skip it turns to where the ball is
    return 1.5; // wait / holed / result: drift toward the last goal
  }
  // V4: ease from where the camera is (the end of the flyover) into the view goal() gives, over `dur` s,
  // rising `lift` m mid-way so it passes over the trees
  let ease = null;
  const fromPos = new THREE.Vector3(), fromLook = new THREE.Vector3();
  // Place the three camera: the followed spot and look, lifted over the tall pieces (X74)
  let tip = 0, edgeOf = null, edge = false; // MP4: rad the look is tipped down after a ball falling from a steep edge; the flight `edge` is for
  const place = (v, dt) => {
    camera.position.copy(camPos);
    let l = camLook;
    if (lift) { camera.position.y += lift; l = liftLook(camera.position, camLook, v.ball, lift, v.frame); }
    const need = edge && chasing && !v.isPutt ? ballTip(camera.position, l, v.ball, v.frame) : 0, most = CAM.chase.tipSpeed * dt; // MP4
    tip = cut ? 0 : tip + Math.min(most, Math.max(-most, need - tip));
    if (tip) l = tipLook(camera.position, l, tip);
    camera.lookAt(l.x, l.y, l.z);
  };
  // X79: a ball the ground would hide after falling over a steep edge: one cut to the spot core found, and it stays there
  const world = { heightAt, obstacles: obstacles ?? [], inBounds };
  let over = null, stood = false; // the plan in the making; the last shot was filmed from such a spot
  function watchFall(v) {
    if (!over || !isBallMoving(v.state)) { if (isAimView(v.state)) over = null; return; }
    const done = over.more(CAM.over.chunk);
    if (!over.plan || (v.shotT ?? 0) < over.plan.at || (!done && over.plan.hidden > CAM.over.hidden)) return; // still looking for a good one
    Object.assign(v.flight, { kind: 'over', spot: over.plan.spot, cut: true, dropped: false });
    over = plan = null; stood = true;
  }
  // X74: the lift of this frame. Planned once per shot from where the camera is as the ball leaves, the ball's way
  // (v.track = play.flightTrack) worked out a few frames at a time, and only when the shot can get near a piece
  function lifted(v, dt) {
    const c = CAM.avoid, moving = isBallMoving(v.state), down = c.down * dt;
    if (moving && v.flight && v.flight !== planned) {
      planned = v.flight; plan = null; planT = 0;
      const meet = canMeet(pieces, v.reach(), v.shotDir);
      job = meet || edge ? { meet, edge: edge && !v.isPutt, track: v.track(c.dt), start: { x: camPos.x, y: camPos.y, z: camPos.z }, flight: v.flight, putt: v.isPutt, dir: { ...v.shotDir } } : null;
    }
    if (isAimView(v.state)) { // back to the aiming view: down again, but over a piece on the way, never through it
      job = plan = null;
      if (!lift) return 0;
      if (needAt(pieces, wantPos)) { camPos.copy(wantPos); camLook.copy(wantLook); return 0; } // it stands against one: cut
      return Math.max(lift - down, Math.min(needAt(pieces, camPos), lift + 2 * c.up * dt));
    }
    if (job && job.track.more(c.chunk)) {
      const shot = { ...job, track: job.track.frames };
      plan = job.meet ? planLift(heightAt, pieces, shot) : null;
      if (job.edge) { // X79: would the ground hide the ball?
        const eyes = followFrames(heightAt, shot).map((f, i) => ({ ...f.cam, y: f.cam.y + (plan ? liftAt(plan, (i + 1) * c.dt) : 0) }));
        over = planOver(world, { track: shot.track, dt: c.dt, eyes, dir: job.dir });
      }
      job = null;
    }
    const f = v.flight;
    if (moving) {
      planT = v.shotT ?? 0;
      const hold = f && flightHolds({ putt: v.isPutt, kind: f.kind, t: planT, landed: f.landed });
      if (f?.spot && !f.dropped && !hold) return 0; // a standing camera
    } else if (plan) {
      if (planT < plan.rest - 0.5) return lift; // skipped to the end: it stays
      planT += dt;
    } else return lift;
    return plan ? Math.min(liftAt(plan, planT), lift + 1.5 * c.up * dt) : Math.max(0, lift - down);
  }
  // X82: planning threw: drop it, and film this shot the regular way (a lift already up eases down)
  function giveUp(flight, e) { job = plan = over = null; edge = false; planned = edgeOf = flight; onPlanError(e); }
  return {
    easeFrom(dur, lift) { ease = { t: 0, dur, lift }; fromPos.copy(camPos); fromLook.copy(camLook); },
    snap(v) { ease = null; lift = 0; over = null; stood = false; goal(v); camPos.copy(wantPos); camLook.copy(wantLook); tip = 0; place(v, 0); },
    update(v, dt) {
      try {
        if (v.flight !== edgeOf) { edgeOf = v.flight; edge = !!v.flight && edgeTilt(heightAt, v.ball) < Infinity; } // the first frame: the ball is still where it lay
        watchFall(v);
      } catch (e) { giveUp(v.flight, e); }
      const k = goal(v);
      if (stood && isAimView(v.state)) { stood = false; if (!wayClear(world, camPos, wantPos)) cut = true; } // X79: back to the aim view, never through the rock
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
      if (lift && isBallMoving(v.state)) camLook.lerp(v.ball, 1 - Math.exp(-CAM.flightEase.look * Math.min(1, lift / CAM.avoid.lookFull) * dt)); // lifted: the look keeps up with the ball
      if (pieces.length || edge || job) {
        try { lift = lifted(v, dt); } catch (e) { giveUp(v.flight, e); lift = Math.max(0, lift - CAM.avoid.down * dt); }
      }
      place(v, dt);
    },
  };
}
