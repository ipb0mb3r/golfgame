// src/core/config/world.js: The rules, the world (units, gravity) and the timestep.
// Part of the tunables, split by concern (L2); src/core/config.js re-exports every file, so import from there.
// Feel: the physics, the swing or the aim read these, so a change here can move the shot baselines (AGENTS.md coding rules 8, 9).

// --- Rules ---
export const MAX_STROKES = 10;      // X59: the stroke limit on every hole (strokes incl. penalties); at this the hole ends as "picked up" and counts 10

// --- World ---
export const M2Y = 1.09361;          // meters → yards (display only)
export const G = 9.81;               // gravity, m/s²
export const ROLL_G = G * 5 / 7;     // a rolling ball feels 5/7 of gravity along a slope (some energy goes into spin)
export const GRAD_EPS = 0.05;        // central-difference step for slopes, m
export const MPS_TO_MPH = 2.237;     // wind display

// --- Timestep (F3) ---
export const PHYSICS_DT = 1 / 240;   // every physics step is exactly this long
// FLIGHT_SPEEDUP (tunable, see TUNABLES): full shots run faster than real time (putts run at 1×)
export const MAX_FRAME_DT = 0.05;    // a frame hiccup never advances the game more than this
export const MAX_METER_DT = 0.1;     // the meter follows real time, capped, so slow devices don't make it easier
