// X69: the player always sees their ball while aiming: no button, chip or panel over it. The HUD's rectangles
// below were measured in a browser (Chromium, Paper and Glass give the same ones) and the camera is the
// real one (core/views.js aimView with the frame game/sessionHud.js measureFrame builds from them), over
// spots all along the real holes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readView, aimView, ballOnScreen, controlsOverBall, project } from '../src/core/views.js';
import { CAM } from '../src/core/config.js';
import { createHolePlay } from '../src/core/play.js';
import { HOLES } from '../src/holes/sets.js';
import { dirFromAim } from '../src/core/vec.js';
import { sampledHole, FULL } from './helpers.js';

// [left, top, right, bottom] px
const R = (left, top, right, bottom) => ({ left, top, right, bottom, height: bottom - top });
// panel = #bottom; view / slope = the buttons above it; ball = the impact ball (full shots only); info = the
// hole pill and chips, pause, wind, map = the panels at the top
function layout(W, H, full, putt, top) {
  const make = (s, isPutt) => ({ panel: R(...s.panel), controls: [R(...s.view), R(...s.slope), ...(isPutt ? [] : [R(...s.ball)])], top: top.map(r => R(...r)) });
  return { W, H, full: make(full, false), putt: make(putt, true) };
}
const LAYOUTS = {
  '390x844': layout(390, 844,
    { panel: [12, 688, 378, 832], view: [12, 644, 111, 680], slope: [125, 644, 215, 680], ball: [294, 596, 378, 680] },
    { panel: [12, 688, 378, 832], view: [12, 644, 92, 680], slope: [106, 644, 197, 680] },
    [[12, 12, 202, 105], [12, 113, 56, 157], [275, 12, 378, 58], [298, 66, 378, 258]]),
  '360x640': layout(360, 640,
    { panel: [12, 467, 348, 628], view: [12, 423, 111, 459], slope: [125, 423, 215, 459], ball: [264, 375, 348, 459] },
    { panel: [12, 484, 348, 628], view: [12, 440, 92, 476], slope: [106, 440, 197, 476] },
    [[12, 12, 167, 104], [12, 112, 56, 156], [245, 12, 348, 58], [268, 66, 348, 258]]),
  '320x568': layout(320, 568,
    { panel: [12, 395, 308, 556], view: [12, 351, 111, 387], slope: [125, 351, 215, 387], ball: [224, 303, 308, 387] },
    { panel: [12, 412, 308, 556], view: [12, 368, 92, 404], slope: [106, 368, 197, 404] },
    [[12, 12, 167, 104], [12, 112, 56, 156], [205, 12, 308, 58], [228, 66, 308, 258]]),
  '844x390': layout(844, 390,
    { panel: [102, 248, 742, 382], view: [102, 204, 201, 240], slope: [215, 204, 305, 240], ball: [658, 156, 742, 240] },
    { panel: [102, 248, 742, 382], view: [102, 204, 182, 240], slope: [196, 204, 287, 240] },
    [[12, 12, 202, 105], [210, 12, 254, 56], [729, 12, 832, 58], [743, 66, 832, 279]]),
  '568x320': layout(568, 320,
    { panel: [12, 178, 556, 312], view: [12, 134, 111, 170], slope: [125, 134, 215, 170], ball: [376, 106, 440, 170] },
    { panel: [12, 178, 556, 312], view: [12, 134, 92, 170], slope: [106, 134, 197, 170] },
    [[12, 12, 202, 105], [210, 12, 254, 56], [453, 12, 556, 58], [506, 66, 556, 186]]),
  '1280x720': layout(1280, 720,
    { panel: [320, 564, 960, 708], view: [320, 520, 419, 556], slope: [433, 520, 523, 556], ball: [876, 472, 960, 556] },
    { panel: [320, 564, 960, 708], view: [320, 520, 400, 556], slope: [414, 520, 505, 556] },
    [[12, 12, 202, 105], [12, 113, 56, 157], [1165, 12, 1268, 58], [1162, 66, 1268, 318]]),
};

// The frame as sessionHud.js measureFrame builds it
function frameOf({ W, H }, hud) {
  const cx = W / 2;
  let top = 0;
  for (const r of hud.top) if (r.left < cx + CAM.bandProbe && r.right > cx - CAM.bandProbe) top = Math.max(top, r.bottom);
  const frame = { aspect: W / H, fov: 55, top: Math.min(top / H, 0.5), bottom: Math.max(hud.panel.top / H, 0.5) };
  const up = controlsOverBall(hud.controls, W, hud.panel.top);
  if (up) frame.clear = (hud.panel.top - up - CAM.ballGap) / H;
  return frame;
}

// The HUD parts the drawn ball touches, and whether it is on screen
function covered({ W, H }, hud, view, ball, frame) {
  const b = ballOnScreen(view, ball, frame), s = project(view, b.centre, frame);
  const x = (s.x + 1) / 2 * W, y = b.y * H, r = b.r * H;
  const hit = [hud.panel, ...hud.controls, ...hud.top].filter(q => {
    const dx = x - Math.max(q.left, Math.min(q.right, x)), dy = y - Math.max(q.top, Math.min(q.bottom, y));
    return Math.hypot(dx, dy) < r;
  });
  return hit.length > 0 || !b.front || y + r > H || y - r < 0;
}

// Spots along the hole: every 12 m from the tee to the cup (through the landing area), on the line and 10 m to
// each side, and around the cup. Water and out of bounds are left out (the ball never rests there).
function* spots(hole, play) {
  const t = play.terrain, cup = play.cup;
  const route = [hole.tee, hole.aimTarget ?? hole.features?.green, cup].filter(Boolean).map(p => ({ x: p.x ?? p.cx, z: p.z ?? p.cz }));
  const dry = (x, z) => !play.surfaces[t.surfaceAt(x, z)]?.penalty;
  yield { x: hole.tee.x, z: hole.tee.z };
  for (let i = 1; i < route.length; i++) {
    const a = route[i - 1], b = route[i], L = Math.hypot(b.x - a.x, b.z - a.z);
    for (let d = 6; d < L; d += 12) {
      const x = a.x + (b.x - a.x) * d / L, z = a.z + (b.z - a.z) * d / L, px = -(b.z - a.z) / L, pz = (b.x - a.x) / L;
      for (const off of [-10, 0, 10]) if (dry(x + px * off, z + pz * off)) yield { x: x + px * off, z: z + pz * off };
    }
  }
  for (const [dx, dz] of [[0.5, 0.5], [3, 0], [-3, 0], [0, 6], [0, -6], [9, 9]]) if (dry(cup.x + dx, cup.z + dz)) yield { x: cup.x + dx, z: cup.z + dz };
}
// QA's two spots (the ball was hidden behind ▦ Slopes)
const QA = [['mdw-11', { x: -0.4, z: -171 }], ['mdw-03', { x: 9.8, z: -108.8 }]];

test('X69: on the real holes no button, chip or panel covers the ball while aiming, on every screen size', t => {
  const count = { spots: 0, checked: 0, before: 0, moved: 0, most: 0 }, bad = [];
  const check = (hole, play, at) => {
    play.reset({ ball: at });
    const ball = { ...play.ball.pos, y: play.terrain.heightAt(play.ball.pos.x, play.ball.pos.z) }, putt = !!play.club.putter;
    count.spots++;
    if (putt) { // 👁 Read: from above and low
      for (const [name, size] of Object.entries(LAYOUTS)) for (const mode of ['above', 'low']) {
        const frame = frameOf(size, size.putt);
        const v = readView(play.terrain.heightAt, { ball, dir: dirFromAim(play.aim), cup: play.cup }, mode, frame);
        if (covered(size, size.putt, v, ball, frame)) bad.push(`${hole.id} (${at.x.toFixed(1)}, ${at.z.toFixed(1)}) read ${mode} ${name}`);
      }
    }
    for (const turn of [0, -0.35, 0.35]) {
      const d = dirFromAim(play.aim + turn);
      for (const [name, size] of Object.entries(LAYOUTS)) {
        const hud = putt ? size.putt : size.full, frame = frameOf(size, hud);
        const view = aimView(play.terrain.heightAt, { ball, dir: d, putt }, frame);
        const before = aimView(play.terrain.heightAt, { ball, dir: d, putt }, { ...frame, clear: undefined });
        count.checked++;
        if (covered(size, hud, before, ball, frame)) count.before++;
        else assert.deepEqual(view.pos, before.pos);
        if (covered(size, hud, view, ball, frame)) bad.push(`${hole.id} (${at.x.toFixed(1)}, ${at.z.toFixed(1)}) turn ${turn} ${putt ? 'putt' : 'full'} ${name}`);
        const by = pitch(view) - pitch(before);
        if (Math.abs(by) > 1e-9) { // same spot; the view only tilts down, so what was ahead moves up a little
          count.moved++; count.most = Math.max(count.most, by);
          assert.ok(by > 0 && frame.clear !== undefined, `${hole.id} ${name}: tilted for nothing`);
          const tip = { x: ball.x + d.x * 30, y: play.terrain.heightAt(ball.x + d.x * 30, ball.z + d.z * 30), z: ball.z + d.z * 30 };
          // MP4b: not right behind the rock wall of alp-06: the rock fills the view there, what lies 30 m ahead is behind it
          const atRock = play.obstacles.some(o => o.type === 'rock' && Math.hypot(o.x - ball.x, o.z - ball.z) < o.reach + 6);
          if (!atRock && project(before, tip, frame).y < 0.9) assert.ok(project(view, tip, frame).y < 1, `${hole.id} ${name}: 30 m ahead left the screen`);
        }
      }
    }
  };
  const pitch = v => Math.atan2(v.pos.y - v.look.y, Math.hypot(v.look.x - v.pos.x, v.look.z - v.pos.z)); // radians, down = +
  for (const hole of Object.values(HOLES)) {
    if (!sampledHole(hole.id)) continue;
    const play = createHolePlay(hole, { seed: 1 });
    for (const at of spots(hole, play)) check(hole, play, at);
  }
  for (const [id, at] of QA) check(HOLES[id], createHolePlay(HOLES[id], { seed: 1 }), at);
  t.diagnostic(`${count.spots} spots, ${count.checked} views${FULL ? '' : ' (fast sample)'}: covered before ${count.before}, after ${bad.length}; ${count.moved} views tilted (at most ${(count.most * 180 / Math.PI).toFixed(1)} degrees)`);
  assert.ok(count.spots > 200, `spots ${count.spots}`);
  assert.ok(count.before > 0, 'the old camera did hide the ball');
  assert.deepEqual(bad.slice(0, 20), [], `${bad.length} views with the ball covered`);
});

test('X69: a view whose ball is already clear of the buttons is unchanged, and only a button over the middle counts', () => {
  const flat = () => 0, ball = { x: 0, y: 0, z: 0 }, dir = { x: 0, z: -1 };
  const phone = LAYOUTS['390x844'], wide = LAYOUTS['1280x720'];
  assert.equal(frameOf(wide, wide.full).clear, undefined, 'desktop: the buttons are left of the ball');
  assert.ok(Math.abs(frameOf(phone, phone.full).clear - (644 - CAM.ballGap) / 844) < 1e-12);
  const downhill = (x, z) => z * 0.1, frame = frameOf(phone, phone.full);
  assert.deepEqual(aimView(downhill, { ball, dir }, frame), aimView(downhill, { ball, dir }, { ...frame, clear: undefined }));
  const v = aimView(flat, { ball, dir }, frame), b = ballOnScreen(v, ball, frame);
  assert.ok(Math.abs(b.y + b.r - frame.clear) < 1e-6, 'on flat ground the ball sits just over the button');
});
