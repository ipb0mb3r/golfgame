// Flag, cup, ball, shadow, flight trail and the aim guide.
import { WARN_MARK } from '../core/config.js';
import { warnMarkFit } from '../core/warnMarker.js';
import { viewOf } from './nearProps.js';
import * as THREE from 'three';
import { CUP_R, BALL_R, HUD, TUNE, FLAG_FX, UI_COLORS, BALL_FX, TRAIL_LOOK } from '../core/config.js';
import { rollStep, decayRate, backspinRate, groundBlend } from './ballRoll.js';
import { flagColour } from '../core/biome.js';
import { LIBRARY } from '../biomes/library.js';
import { GOLDEN_ANGLE } from '../core/vec.js';
import { createTrail } from './trail.js';
import { flagWiggle } from '../core/trail.js';

// biome = the hole's biome set (AP5): the flag cloth is the furniture.flag piece's colour (the accent)
const FLAG_STILL = Object.freeze({ speed: 1, amp: 1, droop: 0 }); // CZL2: the flag of before (core/motion.js flagAt at strength 0)

export function createProps(scene, hole, terrain, cup, biome) {
  const { heightAt, normalAt } = terrain;
  const sc = hole.scenery;

  // Cup + flag (the cup is tilted to match the green)
  const n = normalAt(cup.x, cup.z);
  const tilt = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(n.x, n.y, n.z));
  const cupMesh = new THREE.Mesh(new THREE.CircleGeometry(CUP_R, 24), new THREE.MeshBasicMaterial({ color: 0x111111 }));
  cupMesh.quaternion.copy(tilt); cupMesh.position.set(cup.x, cup.y + 0.02, cup.z);
  scene.add(cupMesh);
  const cupRim = new THREE.Mesh(new THREE.RingGeometry(CUP_R, CUP_R + 0.03, 24), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  cupRim.quaternion.copy(tilt); cupRim.position.set(cup.x, cup.y + 0.021, cup.z);
  scene.add(cupRim);
  // FL1: the flagstick is drawn from the same TUNE.FLAG_R / FLAG_H the ball hits (read once per hole,
  // so ?tune= changes both); FLAG_H 0 = no pole and no cloth. The pole and the cloth hang in one group
  // standing on the cup, so a hit can wobble them around the base (hitPin). setPin(false) hides the
  // stick (core obstacles.pinShown: only on a putt near the cup).
  const stickH = TUNE.FLAG_H, hasStick = stickH > 0;
  const stick = new THREE.Group();
  stick.position.set(cup.x, cup.y, cup.z);
  stick.visible = hasStick;
  scene.add(stick);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(TUNE.FLAG_R, TUNE.FLAG_R, Math.max(stickH, FLAG_FX.minH), 8), new THREE.MeshLambertMaterial({ color: 0xffffff }));
  pole.position.y = stickH / 2;
  stick.add(pole);
  const flagGeo = new THREE.PlaneGeometry(FLAG_FX.clothW, FLAG_FX.clothH, 12, 4);
  flagGeo.translate(FLAG_FX.clothW / 2, 0, 0);
  const flagBase = flagGeo.attributes.position.array.slice();
  const flag = new THREE.Mesh(flagGeo, new THREE.MeshLambertMaterial({ color: flagColour(biome, LIBRARY), side: THREE.DoubleSide }));
  flag.position.y = stickH - FLAG_FX.clothDrop;
  stick.add(flag);
  let stickShown = hasStick, wobbleT0 = -1, wobbleX = 0, wobbleZ = 0; // wobble: start time, direction the top leans
  let flagPhase = 0, flagT = 0; // CZL2: the wave's phase (its speed follows the wind)
  let wiggleT0 = -1, wiggleX = 1, wiggleZ = 0; // CZL3: the holed ball's happy wobble: start time, the side the top leans

  // Ball, shadow, flight trail
  // X43: the ball is drawn after the see-through water surface (a see-through draw of its own, opacity 1),
  // so a ball in or under the water always reads
  // X53: BALL_LOOK picks a small generated texture (one canvas, one draw call; freed with the scene by
  // disposeScene): 0 plain, 1 dimple dots, 2 seam stripe in the set's accent, 3 ring mark + dots
  const ballMesh = new THREE.Mesh(new THREE.SphereGeometry(BALL_R, 20, 14), new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x333333, transparent: true, map: ballTexture(Math.round(TUNE.BALL_LOOK), biome?.palette?.accent) }));
  ballMesh.rotation.set(0.35, 0, 1.45); // X53: start turned so the stripe / mark shows from the camera at the first look
  ballMesh.renderOrder = 1; ballMesh.name = 'ball'; // X53c: named so tools can read its turn (__golf.ballQuat)
  scene.add(ballMesh);
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(BALL_R * 1.1, 16), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35 }));
  shadow.rotation.x = -Math.PI / 2; scene.add(shadow);
  // CZL3: the flight trail (src/game/trail.js): the 1-px line of before, the soft ribbon or the Perfect! rainbow
  const trail = createTrail(scene, sc.trail);

  // Aim guide: dots along the line + a ring where a full-power shot lands
  const DOTS = 40;
  // K4: the dots past an obstacle the shot would hit, and the ring, turn WARN_COLOR, and a marker
  // shows where it hits (in the air, with a ring on the ground under it)
  const AIM_COLOR = new THREE.Color(UI_COLORS.aim), WARN_COLOR = new THREE.Color(UI_COLORS.warn); // X25: from config
  const dots = new THREE.InstancedMesh(new THREE.CircleGeometry(0.22, 10), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 }), DOTS);
  dots.frustumCulled = false; scene.add(dots);
  for (let i = 0; i < DOTS; i++) dots.setColorAt(i, AIM_COLOR);
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.6, 2.1, 40), new THREE.MeshBasicMaterial({ color: AIM_COLOR, transparent: true, opacity: 0.9, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; scene.add(ring);
  const warnMark = new THREE.Mesh(new THREE.SphereGeometry(WARN_MARK.r, 16, 10), new THREE.MeshBasicMaterial({ color: WARN_COLOR, depthTest: false, transparent: true, opacity: 0.95 }));
  warnMark.renderOrder = 11; scene.add(warnMark);
  const warnFoot = new THREE.Mesh(new THREE.RingGeometry(...WARN_MARK.ring, 28), new THREE.MeshBasicMaterial({ color: WARN_COLOR, transparent: true, opacity: 0.9, side: THREE.DoubleSide }));
  warnFoot.rotation.x = -Math.PI / 2; scene.add(warnFoot);
  const warnPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 6), new THREE.MeshBasicMaterial({ color: WARN_COLOR, transparent: true, opacity: 0.7 }));
  scene.add(warnPole);
  warnMark.visible = warnFoot.visible = warnPole.visible = false;
  let warnAt = null; const warnBall = new THREE.Vector3();
  // S22: full shots end the line in a marker where a 100% (or the lie's capped) straight shot lands, with
  // short bars across the line at the 25/50/75% landings. Since PR #63 (owner: "the landing triangle is way
  // too big") the marker is a small cone pointing DOWN at the landing spot, hovering a little above it,
  // with a small dot on the ground under it; fitMarker() keeps its size on screen modest at any distance.
  // Grey when the lie caps the power, red when the shot would hit an obstacle (K4), blue when it lands
  // in water or out of bounds (S23; the obstacle wins: the ball would never get there).
  const CAP_COLOR = new THREE.Color(UI_COLORS.capped), HAZARD_COLOR = new THREE.Color(UI_COLORS.hazard);
  const P = HUD.aimPin;
  const markMat = new THREE.MeshBasicMaterial({ color: AIM_COLOR, transparent: true, opacity: 0.95, side: THREE.DoubleSide });
  // A unit pin: 1 m tall, tip at the bottom (y 0) pointing down, base on top
  const pinGeo = new THREE.ConeGeometry(P.radius, 1, 16).rotateX(Math.PI).translate(0, 0.5, 0);
  const markTri = new THREE.Mesh(pinGeo, markMat); // (the S22 name: the marker)
  const markDot = new THREE.Mesh(new THREE.CircleGeometry(P.dotR, 20).rotateX(-Math.PI / 2), markMat);
  scene.add(markTri, markDot);
  let pinScale = 1, pinGround = 0; // the marker's size (m) and the ground under it, for the label (pinTop)
  const TICKS = 8; // more than POWER_SECTIONS − 1 needs
  const ticks = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.8, 0.28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, side: THREE.DoubleSide }), TICKS);
  ticks.frustumCulled = false; ticks.count = 0; scene.add(ticks);
  markTri.visible = markDot.visible = false;
  // BC4: a shaped shot (impact point off the centre) also shows its run-out: smaller white dots from
  // the landing to where it stops, and a small white ring there (the yellow dots follow the curve)
  const ROLL_DOTS = 18;
  const rollDots = new THREE.InstancedMesh(new THREE.CircleGeometry(0.16, 10), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 }), ROLL_DOTS);
  rollDots.frustumCulled = false; rollDots.count = 0; scene.add(rollDots);
  const restRing = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.8, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, side: THREE.DoubleSide }));
  scene.add(restRing); restRing.visible = rollDots.visible = false;
  // The point a share f (0..1) of the way along a polyline [{ x, z }], by length
  function along(pts, f, out) {
    let total = 0;
    for (let k = 1; k < pts.length; k++) total += Math.hypot(pts[k].x - pts[k - 1].x, pts[k].z - pts[k - 1].z);
    let want = total * f;
    for (let k = 1; k < pts.length; k++) {
      const a = pts[k - 1], b = pts[k], l = Math.hypot(b.x - a.x, b.z - a.z);
      if (want <= l || k === pts.length - 1) { const t = l > 0 ? Math.min(1, want / l) : 0; out.x = a.x + (b.x - a.x) * t; out.z = a.z + (b.z - a.z) * t; return out; }
      want -= l;
    }
    out.x = pts[0].x; out.z = pts[0].z; return out;
  }
  const tmpQ = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
  let spinPrev = null, spinRate = 0; // X53: last drawn ball position; spin rate (rad/s) about spinAxis
  let airRate = 0, groundT = 0, wasAir = false; // X53c: signed launch spin (rad/s, negative = backspin) about airAxis; s on the ground since the launch
  const airAxis = new THREE.Vector3(1, 0, 0);
  const spinAxis = new THREE.Vector3(1, 0, 0), spinTurn = new THREE.Quaternion();
  const tmpM = new THREE.Matrix4(), tmpV = new THREE.Vector3(), tmpS = new THREE.Vector3();

  return {
    // PR #63: the landing marker's size follows the camera distance (× AIM_PIN_SIZE), clamped, so it is
    // never huge up close (the 🔍 Landing view) nor a speck far away. Call after the camera has moved.
    fitMarker(camPos) {
      if (!markTri.visible) return;
      const d = Math.hypot(camPos.x - markTri.position.x, camPos.y - pinGround, camPos.z - markTri.position.z);
      pinScale = Math.min(P.max, Math.max(P.min, d * P.screenK)) * TUNE.AIM_PIN_SIZE;
      markTri.scale.setScalar(pinScale); markDot.scale.setScalar(pinScale);
      markTri.position.y = pinGround + P.hover * pinScale;
    },
    // The top of the marker (world y), where its label sits
    pinTop() { return pinGround + (P.hover + 1) * pinScale; },
    // pos = where to draw the ball (world), holed = hide the shadow
    // dt = the frame's seconds (X53: the spin fades in the air); resetSpin() on a new shot, hole or drop
    setBall(pos, holed, dt = 0) {
      const gy = heightAt(pos.x, pos.z);
      if (holed) spinRate = 0;
      else if (spinPrev) {
        const k = airRate === 0 ? 1 : wasAir ? groundBlend(groundT, BALL_FX.blend) : 0; // (0 while still leaving the tee) // X53c: roll share on landing
        if (pos.y - gy < BALL_FX.airMin) { // on the ground: roll without slipping
          const r = rollStep(spinPrev, pos, BALL_R, BALL_FX.maxStep);
          if (airRate !== 0 && dt > 0) { // the launch spin fades out while the roll fades in (a little "check")
            if (wasAir) groundT += dt;
            spinTurn.setFromAxisAngle(airAxis, airRate * dt * (1 - k)); ballMesh.quaternion.premultiply(spinTurn);
            airRate = decayRate(airRate, dt, TUNE.BALL_SPIN_DECAY);
            if (k >= 1) airRate = 0;
          }
          if (r) {
            spinAxis.set(r.axis.x, 0, r.axis.z); spinTurn.setFromAxisAngle(spinAxis, r.angle * k);
            ballMesh.quaternion.premultiply(spinTurn);
            if (dt > 0) spinRate = r.angle / dt;
          }
        } else if (dt > 0 && airRate !== 0) { // X53c: in the air after a full swing: the launch backspin, fading
          wasAir = true;
          spinTurn.setFromAxisAngle(airAxis, airRate * dt);
          ballMesh.quaternion.premultiply(spinTurn);
          airRate = decayRate(airRate, dt, TUNE.BALL_SPIN_DECAY);
        } else if (dt > 0 && spinRate > 0) { // in the air: keep the last spin, let it fade
          spinTurn.setFromAxisAngle(spinAxis, spinRate * dt);
          ballMesh.quaternion.premultiply(spinTurn);
          spinRate = decayRate(spinRate, dt, TUNE.BALL_SPIN_DECAY);
        }
      }
      if (!spinPrev) spinPrev = { x: 0, y: 0, z: 0 };
      spinPrev.x = pos.x; spinPrev.y = pos.y; spinPrev.z = pos.z;
      ballMesh.position.set(pos.x, pos.y + BALL_R, pos.z);
      shadow.position.set(pos.x, gy + 0.03, pos.z);
      shadow.visible = !holed;
      const air = Math.max(pos.y - gy, 0);
      shadow.material.opacity = 0.35 / (1 + air * 0.15);
      shadow.scale.setScalar(1 + air * 0.02);
    },
    // X53c: a full swing launches the ball with backspin (dir = the shot's direction {x,z}, loft in deg, power 0..1)
    launchSpin(dir, loft, power) {
      const h = Math.hypot(dir.x, dir.z); groundT = 0; airRate = 0; wasAir = false;
      if (h < 1e-9) return;
      airAxis.set(dir.z / h, 0, -dir.x / h); // up x direction, as rollStep
      airRate = backspinRate(TUNE.BALL_AIR_SPIN, loft, BALL_FX.loftRef, power, BALL_FX.powerMin);
    },
    resetSpin() { spinRate = 0; airRate = 0; groundT = 0; wasAir = false; spinPrev = null; }, // X53: the ball starts still (the pattern keeps its turn)
    // CZL3: the trail (src/game/trail.js): reset (a new shot), startTrail(kind) at the launch (core/trail.js trailKind),
    // addTrail(ball) each flight frame, landTrail() at the first touch, updateTrail(...) each frame
    resetTrail() { trail.reset(); },
    startTrail(kind) { trail.start(kind); },
    addTrail(pos) { trail.add(pos); },
    landTrail() { trail.land(); },
    updateTrail(dt, camera, flying, viewH) { trail.update(dt, camera, flying, ballMesh.visible ? { x: ballMesh.position.x, y: ballMesh.position.y - BALL_R, z: ballMesh.position.z } : null, viewH); },
    get trailKind() { return trail.kind; },
    // from = ball, dir = aim direction, len = guide length, target = ring position, putter = small guide,
    // warn = play.aimWarning() (K4): null, or where the shot would hit a tree or a rock,
    // marks = play.aimMarks() (S22, full shots): the marker and the 25/50/75% ticks; putts keep the ring
    setAimGuide(visible, from, dir, len, target, putter, warn = null, marks = null) {
      dots.visible = visible;
      ring.visible = visible && !!putter; // !!: club.putter is undefined on other clubs, and Three.js draws anything not === false (the S22 ring showed on full shots, PR #63)
      markTri.visible = markDot.visible = ticks.visible = visible && !putter && !!marks;
      warnMark.visible = warnFoot.visible = warnPole.visible = visible && !!warn;
      const shape = visible && !putter ? marks?.shape : null; // BC4: the shaped flight's ground track and roll
      rollDots.visible = restRing.visible = !!shape;
      if (!visible) return;
      if (markTri.visible) {
        tmpQ.setFromAxisAngle(UP, Math.atan2(-dir.x, -dir.z)); // (the ticks' orientation)
        pinGround = heightAt(marks.x, marks.z);
        markTri.position.set(marks.x, pinGround + P.hover * pinScale, marks.z);
        markDot.position.set(marks.x, pinGround + 0.08, marks.z);
        markMat.color.copy(warn ? WARN_COLOR : marks.hazard ? HAZARD_COLOR : marks.capped ? CAP_COLOR : AIM_COLOR);
        ticks.count = Math.min(marks.ticks.length, TICKS);
        for (let k = 0; k < ticks.count; k++) {
          const q = marks.ticks[k];
          tmpV.set(q.x, heightAt(q.x, q.z) + 0.09, q.z);
          tmpM.compose(tmpV, tmpQ, tmpS.setScalar(1 + q.dist / 90));
          ticks.setMatrixAt(k, tmpM);
        }
        ticks.instanceMatrix.needsUpdate = true;
      }
      const s = putter ? 0.25 : 1;
      for (let i = 0; i < DOTS; i++) {
        const f = (i + 1) / (DOTS + 1);
        if (shape) along(shape.path, f, tmpV); // BC4: out and back along the shaped flight
        else tmpV.set(from.x + dir.x * len * f, 0, from.z + dir.z * len * f);
        tmpV.y = heightAt(tmpV.x, tmpV.z) + 0.06;
        tmpM.makeRotationX(-Math.PI / 2).setPosition(tmpV);
        tmpM.scale(tmpS.set(s, s, s));
        dots.setMatrixAt(i, tmpM);
        const past = shape ? Math.hypot(tmpV.x - from.x, tmpV.z - from.z) >= warn?.dist : len * f >= warn?.dist;
        dots.setColorAt(i, warn && past ? WARN_COLOR : AIM_COLOR);
      }
      dots.instanceMatrix.needsUpdate = true;
      dots.instanceColor.needsUpdate = true;
      if (shape) {
        const r = shape.rest, run = Math.hypot(r.x - marks.x, r.z - marks.z);
        rollDots.count = Math.min(ROLL_DOTS, Math.max(0, Math.floor(run / 2.5)));
        for (let i = 0; i < rollDots.count; i++) {
          along(shape.roll, (i + 1) / (rollDots.count + 1), tmpV); tmpV.y = heightAt(tmpV.x, tmpV.z) + 0.07;
          tmpM.makeRotationX(-Math.PI / 2).setPosition(tmpV);
          rollDots.setMatrixAt(i, tmpM);
        }
        rollDots.instanceMatrix.needsUpdate = true;
        restRing.position.set(r.x, heightAt(r.x, r.z) + 0.08, r.z);
        restRing.scale.setScalar(1 + Math.hypot(r.x - from.x, r.z - from.z) / 120);
      }
      ring.position.set(target.x, heightAt(target.x, target.z) + 0.08, target.z);
      ring.scale.setScalar(putter ? 0.15 : 1 + len / 80);
      ring.material.color.copy(warn ? WARN_COLOR : AIM_COLOR);
      if (warn) {
        warnAt = warn; warnBall.copy(from); // placed by fitWarn, which knows the camera
        warnFoot.position.set(warn.x, heightAt(warn.x, warn.z) + 0.1, warn.z);
      }
    },
    // each frame, once the camera is where it is: the marker's size and height on screen (core/warnMarker.js)
    fitWarn(camera) {
      if (!warnMark.visible || !warnAt) return;
      const w = warnAt, { k, y, ring: foot, pole } = warnMarkFit(w, warnBall, viewOf(camera)), gy = warnFoot.position.y - 0.1;
      warnMark.position.set(w.x, y, w.z); warnMark.scale.setScalar(k);
      warnFoot.scale.setScalar(foot);
      warnPole.visible = pole;
      warnPole.position.set(w.x, (gy + y) / 2, w.z); warnPole.scale.set(Math.min(1, k), Math.max(0.01, y - gy), Math.min(1, k));
    },
    // Waving flag, pointing downwind. CZL2: look = core/motion.js flagAt (the wave's speed and size × by the wind, a
    // droop at calm); { speed: 1, amp: 1, droop: 0 } = the wave of before CZL2 (FLAG_WAVE:0 or COZY:0)
    animateFlag(t, wind, look = FLAG_STILL) {
      const fp = flagGeo.attributes.position.array;
      flagPhase += (t - flagT) * 6 * look.speed * (wiggleT0 >= 0 ? 2 : 1); flagT = t; // CZL3: the cloth flaps twice as fast while it wiggles
      for (let i = 0; i < fp.length; i += 3) {
        const x = flagBase[i];
        fp[i + 2] = Math.sin(x * 6 - flagPhase) * 0.07 * look.amp * x;
      }
      flagGeo.attributes.position.needsUpdate = true;
      flag.rotation.y = Math.atan2(-wind.z, wind.x) || 0;
      flag.rotation.z = -look.droop;
      // FL1: after a hit the stick rocks away from the ball and settles (a damped swing around its base)
      // CZL3: plus the holed ball's happy wobble, side to side as seen from the camera (core/trail.js flagWiggle)
      if (wobbleT0 >= 0 || wiggleT0 >= 0) {
        const s = t - wobbleT0;
        const a = wobbleT0 >= 0 && s < FLAG_FX.wobbleS ? FLAG_FX.wobble * Math.exp(-s / FLAG_FX.wobbleDecay) * Math.sin(s * FLAG_FX.wobbleHz * 2 * Math.PI) : 0;
        const wg = wiggleT0 >= 0 ? flagWiggle(t - wiggleT0) : 0;
        stick.rotation.x = a * wobbleZ + wg * wiggleZ; stick.rotation.z = -a * wobbleX - wg * wiggleX;
        if (!a) wobbleT0 = -1;
        if (wiggleT0 >= 0 && t - wiggleT0 >= TRAIL_LOOK.wiggle.dur) wiggleT0 = -1;
      }
    },
    // FL1: the ball hit the pole at time t, moving along (dx, dz)
    hitPin(t, dx, dz) {
      const l = Math.hypot(dx, dz) || 1;
      wobbleT0 = t; wobbleX = dx / l; wobbleZ = dz / l;
    },
    // CZL3: the ball dropped at time t: the flag wiggles side to side as seen along (vx, vz) (the camera's view)
    wiggleFlag(t, vx, vz) {
      const l = Math.hypot(vx, vz) || 1;
      wiggleT0 = t; wiggleX = -vz / l; wiggleZ = vx / l;
    },
    get wiggling() { return wiggleT0 >= 0; },
    // FL1: show the stick, or take it out (putts). Only touches the scene when it changes.
    setPin(on) {
      const v = hasStick && on;
      if (v !== stickShown) { stickShown = v; stick.visible = v; }
    },
  };
}

// X53: the ball's pattern as a small equirect canvas texture (null for look 0 or without a DOM). Mostly white;
// the marks are big and contrasty enough to show at phone size.
function ballTexture(look, accent) {
  if (!(look >= 1) || typeof document === 'undefined') return null;
  const { w, h } = BALL_FX.tex, cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const g = cv.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
  // X53b: dimples = soft grey dots on an even (Fibonacci) spread over the sphere. Each one is drawn as an
  // ellipse widened by 1/cos(latitude) so it is round on the ball, and again one width left / right so it wraps.
  const dots = (count, rPx) => {
    const t = Math.min(1, Math.max(0, TUNE.BALL_DOT_TINT)), c = Math.round(255 - t * (255 - 0x80));
    const col = `${c},${Math.min(255, c + 4)},${Math.min(255, c + 10)}`;
    const GA = GOLDEN_ANGLE;
    for (let i = 0; i < count; i++) {
      const y = 1 - (2 * (i + 0.5)) / count, lat = Math.asin(y), lon = ((i * GA) % (Math.PI * 2));
      const x = (lon / (Math.PI * 2)) * w, v = (0.5 - lat / Math.PI) * h;
      const sx = 1 / Math.max(0.3, Math.cos(lat)), r = rPx * 1.5;
      for (const dx of [0, -w, w]) {
        if (x + dx + r * sx < 0 || x + dx - r * sx > w) continue;
        g.save(); g.translate(x + dx, v); g.scale(sx, 1);
        const gr = g.createRadialGradient(0, 0, 0, 0, 0, r);
        gr.addColorStop(0, `rgba(${col},0.95)`); gr.addColorStop(0.55, `rgba(${col},0.7)`); gr.addColorStop(1, `rgba(${col},0)`);
        g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill(); g.restore();
      }
    }
  };
  const cnt = Math.round(TUNE.BALL_DOT_COUNT), px = TUNE.BALL_DOT_SIZE * (w / 512);
  if (look === 1) dots(cnt, px);
  else if (look === 2) {
    g.fillStyle = accent || BALL_FX.stripeFallback;
    g.fillRect(0, h * (0.5 - BALL_FX.stripe / 2), w, h * BALL_FX.stripe);
  } else {
    dots(Math.round(cnt / 2), px);
    g.strokeStyle = accent || BALL_FX.ring; g.lineWidth = h * 0.045; // the mark: one ring on the equator
    g.beginPath(); g.ellipse(w * 0.25, h * 0.5, h * 0.13, h * 0.13, 0, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.ellipse(w * 0.75, h * 0.5, h * 0.13, h * 0.13, 0, 0, Math.PI * 2); g.stroke();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
