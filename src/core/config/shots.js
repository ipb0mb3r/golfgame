// src/core/config/shots.js: Clubs, shots, the default aim and ball control.
// Part of the tunables, split by concern (L2); src/core/config.js re-exports every file, so import from there.
// Feel: the physics, the swing or the aim read these, so a change here can move the shot baselines (AGENTS.md coding rules 8, 9).

// --- Clubs and shots ---
export const AUTO_CLUB_REACH = 0.95; // auto-pick: shortest club whose reach is ≥ 95% of the distance
export const FRINGE_PUTT_DIST = 18;  // on the fringe closer than this, the putter is picked
export const SPIN = { base: 1.2, loftScale: 40, min: 0.3, max: 1 }; // first-bounce keep × clamp(base − loft / loftScale, min, max)
export const PUTT = {
  rangeK: 1.5,        // putt range = distance (plays-like) × this ...
  rangeMin: 6,        // ... clamped to [min, max] meters
  rangeMax: 36,
  pinTickExtra: 0.3,  // the ⚑ mark aims this far past the cup
};
// X63: the default aim's lay-up rule (hole `layups`): a point must be at least `minAhead` m from the ball, and the
// line to the green centre is sampled every `step` m for a penalty surface
export const LAYUP_AIM = { minAhead: 30, step: 3 };
export const LANDING_SIM = {          // aim-ring / reach / ⚑ prediction (no wind, no curve)
  dt: 1 / 60, maxSteps: 900,
  pinMaxPower: 1.5,                  // S12: the ⚑ search looks up to this power (above 1 = out of reach)
  pinIters: 24,                      // ...and halves the range this many times (1.5 / 2^24 ≈ 0.0000001)
  restIters: 14,                     // S15: the ⚑ search on the full roll halves [0, carry power] this many times (≈ 1 cm at 215 m)
  restTol: 1,                        // S15: m; when no power finishes closer than this (a bank in the way), the ⚑ takes the closest finish
  restSeed: 1,                       // S15: the roll prediction's own random numbers (lip-outs), restarted every time
};

// X70: the aim warning's own search for "the power that takes this club to the target" (play.flagPower): stop within
// tol m of it, after at most iters played-out shots
export const FLAG_POWER = Object.freeze({ tol: 1, iters: 7 });
// X76: the warning's words. settle: s the aim must be still before the words are worked out again (while turning, the
// last message stays as long as the same thing is hit); minReachK: the club named to get over must carry at least this
// share of the way to the target (and past the obstacle), else only "aim around it"
export const WARN_WORDS = Object.freeze({ settle: 0.35, minReachK: 0.5 });
export const LIP_NEAR = 30; // X71: m; from sand the auto-pick skips a club whose full shot hits the ground this close, still climbing (the lip)

// --- Ball control (Phase BC, core/shape.js) ---
// The per-club amounts are in clubs.js (`shape`); a ?tune= link changes one as <club>.<key>
// (e.g. driver.start:8, pw.height:9), clamped to these ranges. BC_BACK and BC_LEFTY are TUNABLES.
export const SHAPE_RANGES = Object.freeze({
  start:  Object.freeze({ min: 0, max: 25 }),  // deg the ball starts out to the side at a full left / right impact
  height: Object.freeze({ min: 0, max: 15 }),  // deg of loft added (bottom) / removed (top)
  roll:   Object.freeze({ min: 0, max: 0.9 }), // first bounce keeps × (1 ± roll)
  wind:   Object.freeze({ min: 0, max: 0.9 }), // the wind pushes it × (1 ∓ wind)
});
export const BC = Object.freeze({ loftMin: 4, loftMax: 60 }); // deg: a shaped launch loft stays in this range
// BC4: the shaped aim line samples the predicted ground track every `every` physics steps (1/20 s)
export const SHAPE_PREVIEW = Object.freeze({ every: 12 });
// BC5: the ball icon. A keyboard press (Shift + arrows) moves the dot `keyStep`; a tap within `snap` of
// the centre (share of the radius) is the centre; two taps within `doubleTapMs` reset it.
export const IMPACT_UI = Object.freeze({ keyStep: 0.25, snap: 0.12, doubleTapMs: 320 });
