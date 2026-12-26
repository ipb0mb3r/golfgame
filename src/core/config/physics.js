// src/core/config/physics.js: The ball, obstacles, the cup and the wind.
// Part of the tunables, split by concern (L2); src/core/config.js re-exports every file, so import from there.
// Feel: the physics, the swing or the aim read these, so a change here can move the shot baselines (AGENTS.md coding rules 8, 9).

// --- Ball (§4) ---
export const BALL_R = 0.09;          // drawn a bit bigger than real so you can see it
export const BOUNCE_TO_ROLL = 1.2;   // a bounce slower than this (m/s, off the ground) becomes a roll
export const BOUNCE_LIFT = 0.002;    // lift the ball this much after a bounce so it doesn't re-hit the ground
export const STATIC = 0.4;           // share of a surface's friction that holds a stopped ball on a slope
export const CREEP = 0.5;            // below this speed (m/s) friction blends down so the ball trickles on steep slopes
export const STOP_SPEED = 0.06;      // a ball slower than this, with nothing pulling it, is at rest
export const CRAWL_TIME = 8;         // P10: after crawling (slower than CREEP) this long (s), full friction again: the ball settles
export const STOP_TIME = 0.5;        // P10: a ball slower than STOP_SPEED for this long (s) is at rest, even on a slope
export const ROLL_TIMEOUT = 40;      // safety net: a roll never lasts longer than this (s)

// --- Obstacles (Phase K, DESIGN §4 "Obstacles") ---
// OBSTACLE_REST, OBSTACLE_KEEP, CANOPY_SLOW, CANOPY_DEFLECT: tunables, see TUNABLES
export const GROUND_PLANE_MARGIN = 0.1; // K13: m; the background ground plane must sit at least this far below the lowest terrain
export const GROUND_CHECK_STEP = 2;      // K13: m; validateHole samples the terrain mesh at least this coarsely for that check

export const BOULDER_SINK = 0.35;    // share of a boulder's radius below the ground (a hole may set `sink` per boulder)
export const OBSTACLE_SLIDE = 0.5;   // m/s: a ball settling on top of a boulder is nudged off at least this fast (it can't balance there)
// VP2: the solids of the meadow's natural pieces in play (docs/art/meadow-props/SPEC.md §6), m at `scale` 1 (a hole's `scale`
// multiplies them). core/obstacles.js makes the colliders, core/naturals.js checks the fields and places the drawing.
//   greatOak: today's tree fields; the hole writes them out (kit greatOak()), and they must be these × its scale.
//   hollowStump: an upright cylinder with a flat top, no leaves.
//   hollowLog: a lying cylinder with flat ends: r = its radius, its middle line `axis` m above the ground from -half to
//     +half along the log. It lies along the ground from end to end and sinks until no gap is left under it. maxSlope = the
//     steepest ground it may lie on (rise / run, end to end), maxUneven = how much the ground under it may rise and dip
//     beside that line (m): validateHole refuses more.
//   roots: the oak's and the stump's roots, each a round bar from (`from` m out, `high` m up) down into the ground
//     (`deep` m under it) in the direction `at` = [[angle rad (0 = local +x, π/2 = +z), m out], …], r = its radius.
export const NATURALS = Object.freeze({
  scale: Object.freeze([0.9, 1.15]),
  greatOak: Object.freeze({ trunkR: 1.9, trunkH: 15.6, canopyR: 16, canopyH: 10.2 }),
  hollowStump: Object.freeze({ r: 1.5, h: 2.1 }),
  hollowLog: Object.freeze({ r: 1.8, half: 7.6, axis: 1.65, step: 0.4, maxSlope: 0.3, maxUneven: 0.6 }),
  roots: Object.freeze({
    greatOak: Object.freeze({ r: 0.6, from: 1.2, high: 1.05, deep: 0.825, at: [[0.2, 4.35], [1.15, 4.05], [2.35, 4.5], [3.3, 4.05], [4.35, 4.35], [5.35, 4.2]] }),
    hollowStump: Object.freeze({ r: 0.396, from: 0.9, high: 0.72, deep: 0.54, at: [[0.15, 2.88], [1.5, 2.61], [2.65, 2.97], [3.95, 2.7], [5.2, 2.88]] }),
  }),
  treeGap: 4, // m from the oak's crown, the stump and the log where the forest plants no tree in play
});
// MP2: the mountain's rocks in play (core/rocks.js; the shapes and sizes: core/mountainPropShapes.js ROCK_SHAPES)
//   scale: what a hole may ask for. maxSlope: the steepest ground a stone may stand on (rise / run from its middle).
//   stuck: safety net, s a ball may stay on the rocks before it is put on the ground beside them (never on a real shot).
export const ROCKS = Object.freeze({ scale: Object.freeze([0.6, 1.15]), maxSlope: 0.35, stuck: 20 });
export const OBSTACLE_EVENT_SPEED = 0.5; // m/s into the obstacle: slower contacts (a ball resting against a trunk) bounce but send no hitObstacle event

// --- Cup ---
export const CUP_R = 0.22;           // generous arcade-size cup
// CUP_CAPTURE_SPEED (tunable): slower than this over the cup = holed; faster = lip-out
export const CUP_FLY_IN = 1.4;       // landing on the fly within CUP_R × this goes straight in
export const LIP_OUT = { spread: 0.8, keep: 0.6, rearm: 1.5 }; // random deflection (rad), speed kept, re-arm at CUP_R × rearm

// --- Wind (§7) ---
// WIND_K (tunable): how strongly wind pushes the ball in the air
export const WIND_MAX = 5.5;         // default max wind speed (m/s) when a hole doesn't set one
