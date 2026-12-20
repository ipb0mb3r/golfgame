// J3 / J4 / J6: Juice in the 3D scene, the pure part (DESIGN §8b "Reward moments" → "Juice"). No DOM, no Three.js.
// Which landing puff (J3), water splash (J4) and camera shake (J6) plays on which session event (core/events.js land,
// bounce, penalty, power), how big, and how each looks with Reduce motion and on the quality rungs. src/game/juice3d.js
// draws them. Looks only: nothing here touches a shot, a timing or a score.
import { JUICE_3D } from './config.js';
import { TOP_RUNG } from './quality.js';
import { fullPower } from './meterLook.js';
import { mixHex } from './backdrop.js';
import { SURFACE_LOOKS } from './surfaces.js';

const clamp01 = v => Math.min(1, Math.max(0, v));

// J3: the kind of puff a surface makes (grass | sand | dust | snow), or null (water, OB, a surface with no puff)
export const puffKind = surface => JUICE_3D.kinds[surface] ?? null;

// J3: the puff's colour: the biome palette's paint of that surface (core/surfaces.js look.paint: the biome's own grass,
// sand...), a little lighter so the bits read on their own ground. palette = the biome set's palette.
export function puffColour(surface, palette = {}) {
  const kind = puffKind(surface);
  if (!kind) return null;
  const base = palette[SURFACE_LOOKS[surface]?.paint] ?? JUICE_3D.colourOf[kind] ?? '#ffffff';
  return mixHex(base, '#ffffff', JUICE_3D.lighten[kind] ?? 0);
}

// J3: the puff for a 'land' or 'bounce' event (name, its payload { surface, speed }), or null (none).
// → { kind, scale (0..1), count, size, life, up, out, gravity, moving }. None on the lightest rung; a later bounce
// only when it is a big one (≥ bounceMin m/s) and smaller. Reduce motion: half the bits, still (moving false), a short fade.
export function puffPlan(name, payload, { reduced = false, rung = 0 } = {}) {
  if (rung >= TOP_RUNG || !payload || (name !== 'land' && name !== 'bounce')) return null;
  const kind = puffKind(payload.surface);
  if (!kind) return null;
  const speed = payload.speed ?? 0;
  if (name === 'bounce' && speed < JUICE_3D.bounceMin) return null;
  const scale = Math.max(JUICE_3D.minScale, clamp01(speed / JUICE_3D.fullSpeed)) * (name === 'bounce' ? JUICE_3D.bounceScale : 1);
  return bitsPlan(kind, scale, reduced);
}

// J4: the water splash (penalty event, kind water), or null on the lightest rung.
// → { drops (a bits plan, or null with Reduce motion), rings: how many rings (1 + ripples; 1 still ring with Reduce motion) }
export function splashPlan({ reduced = false, rung = 0 } = {}) {
  if (rung >= TOP_RUNG) return null;
  return { drops: reduced ? null : bitsPlan('drops', 1, false), rings: reduced ? 1 : 1 + JUICE_3D.splash.ripples, moving: !reduced };
}

function bitsPlan(kind, scale, reduced) {
  const L = JUICE_3D.look[kind], R = JUICE_3D.reduced;
  const count = Math.max(1, Math.round(L.count * scale * (reduced ? R.share : 1)));
  return { kind, scale, count, size: L.size * (0.6 + 0.4 * scale), life: reduced ? R.life : L.life, up: L.up * scale, out: L.out * scale, gravity: L.gravity, moving: !reduced };
}

// J3/J4: bit i of n's starting velocity (m/s) for a plan: an even spread round the circle (golden angle, no random
// numbers: the same each time), more up than out. out = a vector to fill { x, y, z }.
export function bitVelocity(i, n, plan, out = { x: 0, y: 0, z: 0 }) {
  if (!plan.moving) { out.x = 0; out.y = 0; out.z = 0; return out; }
  const a = i * 2.399963, k = 0.55 + 0.45 * ((i * 0.618034) % 1), u = 0.7 + 0.3 * ((i * 0.754878 + 0.3) % 1);
  out.x = Math.cos(a) * plan.out * k; out.z = Math.sin(a) * plan.out * k; out.y = plan.up * u;
  return out;
}

// J3/J4: a bit's opacity at age t (s) of its life: full, then fading out over the second half (0 when over)
export const bitAlpha = (t, life) => (t < 0 || t >= life ? 0 : t < life / 2 ? 1 : 1 - (t - life / 2) / (life / 2));

// J4: ring i's look at t s after the splash: { radius (m), opacity } or null (not started / over). Ring 0 is the splash
// ring; rings 1.. are the slower, wider ripples, each JUICE_3D.splash.delay s later. moving false (Reduce motion): one
// still ring that only fades.
export function ringAt(t, i, moving = true, S = JUICE_3D.splash) {
  const t0 = moving ? i * S.delay : 0, u = (t - t0) / S.life;
  if (u < 0 || u >= 1) return null;
  const fade = (1 - u) ** 2 * S.opacity * (i ? 0.7 : 1);
  if (!moving) return { radius: S.reducedR, opacity: fade };
  const e = 1 - (1 - u) ** 3, r1 = i ? S.ripR1 : S.r1;
  return { radius: S.r0 + (r1 - S.r0) * e, opacity: fade };
}

// J6: the power click shakes the camera: a MAX! drive (a full-power click, the same rule as the bar's sun pulse,
// core/meterLook.js fullPower) with the driver; never with Reduce motion. power = the 'power' payload.
export const shakeOn = (power, clubId, reduced = false) => !reduced && clubId === 'driver' && fullPower(power);

// J6: the shake's view angles (rad) at t s after the click: { yaw, pitch }, a damped wobble, 0 after shake.ms
export function shakeAt(t, S = JUICE_3D.shake) {
  const u = t / (S.ms / 1000);
  if (!(u >= 0 && u < 1)) return { yaw: 0, pitch: 0 };
  const d = (1 - u) ** 2, w = 2 * Math.PI * S.hz * t;
  return { yaw: S.yaw * d * Math.sin(w), pitch: S.pitch * d * Math.sin(w * 1.37 + 1.1) };
}
