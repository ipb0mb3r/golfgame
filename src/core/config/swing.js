// src/core/config/swing.js: The swing meter and the held aim.
// Part of the tunables, split by concern (L2); src/core/config.js re-exports every file, so import from there.
// Feel: the physics, the swing or the aim read these, so a change here can move the shot baselines (AGENTS.md coding rules 8, 9).

// --- Swing meter (§3) ---
// METER_SPEED, SWEET, CURVE_SHAPE, CURVE_K, POWER_GRACE, NO_ACC_ERR, MISSED_POWER_FRACTION: tunables, see TUNABLES
export const METER_MIN = -0.2;       // left end of the meter (accuracy zone)
export const CURVE_SHAPE_REF = 0.2;  // every CURVE_SHAPE gives the same error at |acc| = this (the far end of the meter)
export const CURVE_REF_SPEED = 43;   // launch speed (m/s) at which the curve is exactly CURVE_K × error
export const MIN_POWER = 0.02;       // power is never below this (so a 0 click still moves the ball)
export const PERFECT_POWER = 0.97;   // a straight shot above this power says "Perfect!"
export const SLIGHT_ERROR = 0.07;    // |error| below this is a "slight" hook/slice
export const AIM_SPEED = 0.45;       // rad/s while holding aim
export const AIM_SPEED_PUTT = 0.3;   // rad/s with the putter
// X14: holding aim turns every frame (not on the OS key repeat), by game time, so the speed is the same
// at any frame rate. It starts slow (a tap is a fine nudge): AIM_START_K × the speed, up to 1× over
// AIM_RAMP_S seconds; held past fastAfterS it speeds up gently to AIM_FAST_K over fastRampS. Shift
// (keyboard) turns at AIM_FINE_K × that. Multipliers of AIM_SPEED (AIM_SPEED_PUTT with the putter).
// The four AIM_* names are tunables (?tune=, PM on PR #65); these two are not.
export const AIM_TURN = { fastAfterS: 1.2, fastRampS: 0.8 };
