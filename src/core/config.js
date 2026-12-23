// Every tunable number in the game lives here (DESIGN.md §3, §4, §9).
// Units: meters, seconds, radians unless the name says otherwise.
// src/core/ is pure JS: no Three.js, no DOM.
//
// The names in TUNABLES (config/tunables.js) can be overridden for one visit by a ?tune= link (X8), each
// clamped to its range; code reads them from TUNE. See src/core/tune.js.
//
// L2: the numbers are split by concern into src/core/config/ (each file says whether it can move the shot
// baselines); this file re-exports all of them, so every module keeps importing from config.js.
// Import only from this file (the barrel), never from src/core/config/*.js directly (PM on #202).
// Feel (can move the baselines):
export * from './config/world.js';     // rules, world, timestep
export * from './config/swing.js';     // swing meter, held aim
export * from './config/shots.js';     // clubs and shots, default aim, ball control
export * from './config/physics.js';   // ball, obstacles, cup, wind
export * from './config/tunables.js';  // TUNABLES, TUNE, setTunable, defaultTunable, resetTunables
// Looks, game layer and budgets (never move a shot):
export * from './config/perf.js';      // the phone performance budget
export * from './config/quality.js';   // the run-time quality ladder (L4)
export * from './config/ui.js';        // game-layer timing, ball and flag looks, HUD colours and thresholds, touch
export * from './config/camera.js';    // CAM
export * from './config/backdrop.js';  // sky, backdrop pieces, ocean
export * from './config/trees.js';     // gradient tree pieces
export * from './config/ground.js';    // painted map, ground material, terrain mesh detail
export * from './config/water.js';     // the see-through water surface
export * from './config/slopeGrid.js'; // the slope grid
export * from './config/props.js';     // small props, big props, the cow, fences, event props
export * from './config/cozy.js';     // CZL1: the cozy finishing pass (grade, vignette, glow), haze tints, painted shadows
export * from './config/motion.js';   // CZL2: a world that moves (sway, flag, clouds, wind you can see, life, water shimmer)
export * from './config/lookPreview.js'; // VA1: the look preview (horizon turn, groves, land colour, oval tee), off by default
export * from './config/audio.js';     // TL5: the sound files, the event → sound rules, the Sound setting's levels
export * from './config/juice3d.js';  // J3 / J4 / J6: juice in the 3D scene (landing puffs, water splash, MAX! shake)
