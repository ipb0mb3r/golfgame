// CZL2: a world that moves, its pure part (DESIGN §8b "A world that moves", artist spec docs/art/cozy/SPEC.md §2;
// the reference is docs/art/cozy/motion.cjs addMotion() and wind.html ?opt=BC). No Three.js, no DOM.
// One shared wind clock per frame (windState): every effect (sway, flag, clouds, fluff, grass gusts) reads the same
// w = min(1, wind speed / WIND_FULL) and direction, so they all agree with the HUD's wind arrow.
// Looks only: nothing here changes a collider, heightAt, surfaceAt, the aim or the warnings, so no shot moves.
import { MOTION_LOOK, QUALITY_RUNGS } from './config.js';
import { cozyOn } from './cozy.js';
import { clamp01 } from './vec.js';

const rungOf = rung => QUALITY_RUNGS[Math.max(0, Math.min(QUALITY_RUNGS.length - 1, rung | 0))];

// What moves at a quality rung (config QUALITY_RUNGS[rung].motion): each a strength 0..1 (0 = off); fluffShare = the
// rung's share of the fluff count.
// COZY:0 turns every one off (the look of before CZL1 / CZL2).
export function motionAt(rung, tune) {
  const m = rungOf(rung).motion, on = cozyOn(tune) ? 1 : 0, fx = on * tune.WIND_FX;
  return {
    sway: on * tune.SWAY,
    flag: on * tune.FLAG_WAVE,
    clouds: on * tune.CLOUD_DRIFT,
    fluff: Math.min(1, fx * tune.WIND_FLUFF), // the specks' strength (alpha)
    fluffShare: fx * tune.WIND_FLUFF > 0 ? m.fluff : 0, // × the speck count (the rung)
    wisps: Math.min(1, fx * tune.WIND_WISPS), // the wind lines' strength (alpha)
    wispShare: fx * tune.WIND_WISPS > 0 ? m.wisps : 0, // × the wind-line count (the rung)
    gusts: fx * tune.WIND_GUSTS * m.gusts,
    life: m.life ? on * tune.LIFE : 0,
    shimmer: m.shimmer ? on * tune.WATER_SHIMMER : 0,
  };
}

// The shared wind clock's numbers for a wind vector { x, z } (where it blows TO, m/s): { speed, w, dx, dz } with
// (dx, dz) the unit direction (0, 0 when calm)
export function windState(wind, tune) {
  const speed = Math.hypot(wind?.x ?? 0, wind?.z ?? 0);
  return { speed, w: Math.min(1, speed / tune.WIND_FULL), dx: speed > 1e-6 ? wind.x / speed : 0, dz: speed > 1e-6 ? wind.z / speed : 0 };
}

// The wind the looks follow: the hole's wind, or with WIND_PREVIEW > 0 (a dev / owner preview, looks only) that speed in
// the hole's wind direction (across the hole, +x, when it is calm). The physics always plays the hole's own wind.
export function lookWind(wind, preview) {
  if (!(preview > 0)) return wind;
  const s = Math.hypot(wind?.x ?? 0, wind?.z ?? 0);
  return s > 1e-6 ? { x: wind.x / s * preview, z: wind.z / s * preview } : { x: preview, z: 0 };
}

// §2.1 the sway at wind share w and strength SWAY: { swing (× a plant's bend), lean (downwind, × its bend), speed (× its freq) }.
// A calm hole still breathes (swing SWAY × 0.3); it is never frozen while SWAY > 0.
export function swayAt(w, sway, look = MOTION_LOOK.sway) {
  return { swing: sway * (look.calm + look.windK * w), lean: sway * look.lean * w * w, speed: look.speedFrom + look.speedK * w };
}

// §2.1 the slow gusts: an extra share of the swing (0 .. boost) at wind-clock time t (s). Windy holes only (w > from).
// One gust per slot of (every[0] + every[1]) s, starting at a seeded spot in it (so gaps are about 6–12 s), len s long.
export function gustAt(t, w, seed = 0, look = MOTION_LOOK.gust) {
  if (!(w > look.from)) return 0;
  const slot = look.every[0] + look.every[1], k = Math.floor(t / slot), start = k * slot + hash01(`${seed}:${k}`) * (slot - look.len);
  const u = (t - start) / look.len;
  if (u <= 0 || u >= 1) return 0;
  return look.boost * Math.sin(Math.PI * u) ** 2 * clamp01((w - look.from) / (1 - look.from) * 2);
}

// §2.1 the flag at wind share w and strength FLAG_WAVE (0 = the wave of before CZL2): { speed ×, amp ×, droop rad }
export function flagAt(w, strength, look = MOTION_LOOK.flag) {
  const k = clamp01(strength);
  return { speed: 1 + k * (look.speed0 + look.speedK * w - 1), amp: 1 + k * (look.amp0 - look.ampK * w - 1), droop: k * look.droop * (1 - w) };
}

// §2 the clouds' drift speed (m/s) at wind share w, for puffs about `dist` m away: one screen width per calmS s at
// calm → windyS s at w = 1, × CLOUD_DRIFT (0 = still)
export function cloudSpeed(w, dist, drift, look = MOTION_LOOK.cloud) {
  if (!(drift > 0)) return 0;
  const width = 2 * dist * Math.tan(look.hfov / 2), period = look.calmS + (look.windyS - look.calmS) * clamp01(w);
  return drift * width / period;
}

// §2.2 B fluff: how many specks at wind `speed` (m/s) and share w, × the rung's share; 0 under `from` m/s (calm is calm)
export function fluffCount(speed, w, rungShare, look = MOTION_LOOK.fluff) {
  if (speed < look.from || !(rungShare > 0)) return 0;
  return Math.round((look.min + (look.max - look.min) * clamp01(w)) * rungShare);
}

// §2.2 A wisps: how many wind lines at wind `speed` (m/s) and share w, × the rung's share; 0 under `from` m/s
export function wispCount(speed, w, rungShare, look = MOTION_LOOK.wisps) {
  if (speed < look.from || !(rungShare > 0)) return 0;
  return Math.max(1, Math.round((look.min + (look.max - look.min) * clamp01(w)) * rungShare));
}

// §2.2 C grass gusts: the sheen's strength (0..share × strength) at wind `speed`, fading in from `from` (WIND_GUSTS_FROM)
// to look.full m/s
export function gustSheen(speed, from, strength, look = MOTION_LOOK.gusts) {
  if (!(strength > 0)) return 0;
  const span = Math.max(0.01, look.full - from);
  return clamp01((speed - from) / span) * look.share * strength;
}

// §2.2 the fluff's fade by the distance d (m) to the line of play or the ball: 0 within lo, 1 from hi
export const fadeNear = (d, [lo, hi]) => clamp01((d - lo) / (hi - lo));

// The distance (m) from (px, pz) to the segment a → b on the ground
export function segDist(px, pz, ax, az, bx, bz) {
  const vx = bx - ax, vz = bz - az, L = vx * vx + vz * vz, t = L > 1e-9 ? clamp01(((px - ax) * vx + (pz - az) * vz) / L) : 0;
  return Math.hypot(px - ax - vx * t, pz - az - vz * t);
}

// A string → 0..1, always the same (FNV-1a), for the per-hole picks
export function hash01(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

// §2 butterflies: does this hole get them? About BUTTERFLY_ODDS of the holes of a set that has them (Meadows),
// chosen by the hole's id so a hole is always the same. (The wind rule, under look.maxWind m/s, is butterfliesFly.)
export function butterflyHole(holeId, setId, odds, look = MOTION_LOOK.butterfly) {
  return look.sets.includes(setId) && hash01(`butterfly:${holeId}`) < odds;
}
export const butterfliesFly = (speed, look = MOTION_LOOK.butterfly) => speed < look.maxWind;

// §2 where the butterflies flutter: up to look.count spots from `candidates` ([{ x, z }], the flower patches / bushes
// in the rough), at least look.clear m from the line of play (tee → cup), between near[0] and near[1] m of the tee
// (where the player looks first), nearest the tee first and 3 m apart. [] when none fits.
export function butterflySpots(candidates, tee, cup, look = MOTION_LOOK.butterfly) {
  const ok = candidates.filter(c => {
    const d = Math.hypot(c.x - tee.x, c.z - tee.z);
    return d >= look.near[0] && d <= look.near[1] && segDist(c.x, c.z, tee.x, tee.z, cup.x, cup.z) >= look.clear;
  }).sort((a, b) => Math.hypot(a.x - tee.x, a.z - tee.z) - Math.hypot(b.x - tee.x, b.z - tee.z));
  const out = [];
  for (const c of ok) {
    if (out.length >= look.count) break;
    if (out.every(o => Math.hypot(o.x - c.x, o.z - c.z) >= 3)) out.push({ x: c.x, z: c.z });
  }
  return out;
}

// PM on #263: up to look.tee.count butterfly spots near the tee, one per side of the aim (tee → aimAt): `ahead` m along
// it and `side` m off it, on a surface ok(x, z) allows (the rough), 6–15 m from the tee. [{ x, z, near: true }]
export function teeButterflySpots(tee, aimAt, ok, look = MOTION_LOOK.butterfly) {
  const L = Math.hypot(aimAt.x - tee.x, aimAt.z - tee.z) || 1, fx = (aimAt.x - tee.x) / L, fz = (aimAt.z - tee.z) / L, out = [];
  for (const sgn of [1, -1]) {
    if (out.length >= look.tee.count) break;
    search: for (const a of look.tee.ahead) for (const s of look.tee.side) {
      const x = tee.x + fx * a - fz * s * sgn, z = tee.z + fz * a + fx * s * sgn, d = Math.hypot(x - tee.x, z - tee.z);
      if (d >= 6 && d <= 15 && ok(x, z)) { out.push({ x, z, near: true }); break search; }
    }
  }
  return out;
}

// The fluff look for a biome set (config MOTION_LOOK.fluffKinds; an unlisted set gets Meadows')
export const fluffKind = (setId, kinds = MOTION_LOOK.fluffKinds) => kinds[setId] ?? kinds['meadow-day'];

// A point given in a big prop's own frame (lx, ly, lz) → the world, for a prop placed at p = { x, y, z, turn, scale }
// (the same compose as bigProps.js: scale, turn about y, then move)
export function propPoint(p, [lx, ly, lz]) {
  const c = Math.cos(p.turn), s = Math.sin(p.turn), k = p.scale;
  return { x: p.x + k * (lx * c + lz * s), y: p.y + k * ly, z: p.z + k * (-lx * s + lz * c) };
}

// VP2: the angle (rad) of the great oak's swing about its own x at game time t (s), wind share w (0..1); look = config OAK_SWING
export const oakSwingAngle = (t, w, look) => (look.calm + (look.windy - look.calm) * clamp01(w)) * Math.sin(2 * Math.PI * t / look.period);
