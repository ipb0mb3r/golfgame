// src/core/config/ui.js: The game layer: timing, the ball's and the flag's looks, HUD colours and thresholds, touch.
// Part of the tunables, split by concern (L2); src/core/config.js re-exports every file, so import from there.
// Not physics. HUD, POWER_SECTIONS and MINIMAP_TICKS also shape the aim marks (core/play.js aimMarks, what the HUD shows),
// and MINIMAP_DARKEN / DEEP_ROUGH_DARKEN are biome readability rules (core/biome.js); none moves a shot.

// --- Game-layer timing (ms) ---
// Rounds (Phase 6, DESIGN §8): a course is a playlist of hole ids of any length. The final scorecard
// shows the holes in groups of this many (Out / In / Holes 19–27 …), each with a subtotal.
export const SCORECARD_GROUP = 9;
export const TIMING = { afterStop: 1300, afterPenalty: 1700, afterHoled: 2600, afterPickUp: 900, flash: 1500, skipAfter: 1000, holeCard: 2500 }; // skipAfter: X9 ⏩ Skip shows this long after the hit; holeCard: the compact hole card (holes 2+ of a round) closes by itself after this

// FL1: how the flagstick looks (src/game/props.js). Its size is TUNE.FLAG_R / FLAG_H (what the ball hits).
// cloth: m wide/high, its centre clothDrop m below the top; minH: m, a 0-tall pole still gets a valid mesh
// (hidden). wobble: rad the stick leans after a hit, swinging wobbleHz times a second, fading with time
// constant wobbleDecay s, over after wobbleS s.
export const FLAG_FX = Object.freeze({ clothW: 0.9, clothH: 0.55, clothDrop: 0.3, minH: 0.01, wobble: 0.09, wobbleHz: 2.5, wobbleDecay: 0.35, wobbleS: 1.6 });

// AP5: the HUD's own colours on the course (aim line, obstacle warning, aim dots). They never come
// from a biome set; the biome readability rules (core/biome.js, ART_STYLE §4.4) check every palette against them.
// X25: the aim guide's other states, read by props.js (3D) and hud.js (minimap) from here: capped = the
// lie's power cap (the minimap's grey is a touch lighter, as before), hazard = lands in water or OB (S23).
export const UI_COLORS = Object.freeze({ aim: '#ffd447', warn: '#ff4a3a', aimDot: '#ffffff', capped: '#b8b8b8', cappedMap: '#c8c8c8', hazard: '#46b4ff', rockOutline: '#2f333a' }); // (rockOutline: X72, a cut rock's edges)
// X26: the minimap draws a tree in its canopy colour and a boulder in its rock colour; when one is too
// close to the fairway or the rough (core/biome.js MINIMAP_READABILITY), the minimap darkens it ONE fixed
// step: each RGB channel moves this share of the way to black (0.5: half way, so they read clearly, not
// just pass the rule: 0.35 passed but left today's mountain trees only ΔL 9 from the rough, hard to see).
// If it still fails, the set fails (validateBiomeSet).
export const MINIMAP_DARKEN = 0.5;
// S24: a set without its own `roughDeep` colour (the deep-rough surface, core/biome.js OPTIONAL_PALETTE_KEYS) draws it
// as its `rough` with each RGB channel moved this share of the way to black (one fixed step, never searched). 0.3 passes
// roughDeep/rough, roughDeep/fairway and roughDeep/ob (ΔE / ΔL) in every set today (tools/biome-check.mjs); 0.2 left
// it only ΔE 14 from mtn-default's rough and ΔE 4–6 from the ground beyond OB.
export const DEEP_ROUGH_DARKEN = 0.3;
export const INDOOR_DARKEN = 0.55; // MP2: `indoor`, the dark inside of a wooden house = the trunk colour this much darker

// --- HUD display thresholds ---
// S22 (owner, playtest 1): the power bar is split into POWER_SECTIONS equal parts, and the aim line
// has a tick where a straight, no-wind shot at each of those powers lands (25/50/75% for 4)
export const POWER_SECTIONS = 4;
// S22 (owner on PR #53): the minimap's aim line shows only these ticks (less busy than the 3D line)
export const MINIMAP_TICKS = Object.freeze([0.5]);
export const HUD = { slopeMinPct: 0.5, elevMinM: 0.5, pinTickMax: 1.02, pinFlagFlip: 0.85, atTeeM: 1, minimapFit: { gap: 8, minH: 40 }, puttMarkerMinPx: 8,
  // PR #63 (owner: "the landing triangle is way too big"): the S22 marker is a cone pointing down at the landing spot.
  // radius = of its top for a 1 m cone; hover = gap between its tip and the ground (× its size); dotR = the dot on the ground
  // (× its size). Its size (m) = screenK × the camera distance, clamped to [min, max], × AIM_PIN_SIZE.
  aimPin: Object.freeze({ radius: 0.36, hover: 0.45, dotR: 0.32, screenK: 0.016, min: 0.6, max: 4.5 }) }; // pinFlagFlip: above this power the ⚑ flag sits left of its line (H1); atTeeM: "plays N yd" shows while the ball is this close to the tee; minimapFit (S22): px the minimap keeps clear of the bottom panel, and its smallest height; puttMarkerMinPx (S14, PM on PR #61): on a putt bar the marker's centre stays at least this far from the left edge, inside the rounded end

// HUD9a + J9a (UI spec docs/ui/cozy/bar/SPEC.md §2 bar A, §4 J9; looks only): numMaxPct = the "100" label under the bar
// is centred no further right than this % of the bar (kept inside the frame); sparks = how many ✦ rise from the perfect
// spot on a sweet-zone hit, sparkReach = how far (px: rx sideways, ry up / down, lift = all of them up by this);
// flashMs / pulseMs / sparkMs = the strip flash, the 100 % sun ring pulse and one sparkle's flight (index.html's keyframes
// last as long; JS removes the class after them).
export const METER_LOOK = Object.freeze({ numMaxPct: 96.5, sparks: 6, sparkReach: Object.freeze({ rx: 22, ry: 14, lift: 6 }),
  flashMs: 500, pulseMs: 420, sparkMs: 600, sparkStaggerMs: 25 });

// HC2 (owner: less clutter, let the player figure it out): the hint above the meter teaches the swing only until it is
// learned on this device (core/calmHud.js). fullSwings = completed three-click shots; 3 is about one hole of them, so
// each click's line is read a few times. putts = completed two-click putts; a putt is simpler, 2 is one green.
export const LEARNED = Object.freeze({ fullSwings: 3, putts: 2 });

// GB3 (Gate B compat B2, Gate A C7): touch safety for the HUD buttons (DESIGN §8 "Touch targets"). Every HUD / aim button
// takes taps in at least target × target px (the look may stay smaller: index.html .hit44), and a press on the course
// canvas within guard px of a button's hit area is not a swing (core/touch.js swingAllowedAt).
export const TOUCH = Object.freeze({ target: 44, guard: 10 });

// --- Ball look (X53) ---
// X53 (looks only): the ball's pattern and spin. airMin = m above the ground from which the ball counts as in
// the air (keeps its last spin); X53c: loftRef = the loft (deg, S Wedge) that spins BALL_AIR_SPIN rev/s, powerMin = the
// share of that spin at power 0, blend = s after landing to turn the air spin into the ground roll; maxStep = m per frame above which a move is a jump (new shot, drop), not a roll.
export const BALL_FX = Object.freeze({ airMin: 0.04, maxStep: 4, tex: { w: 512, h: 256 }, dot: '#9aa1ab', ring: '#6b7380', stripe: 0.09, stripeFallback: '#d94a4a', loftRef: 46, powerMin: 0.5, blend: 0.15 });

// --- Transitions (CZ4, UI spec docs/ui/cozy/SPEC.md §5) ---
// The motion itself lives in index.html's CSS (only opacity and transform). JS needs: cardCloseMs = how long a closing
// card's ghost lives (its "fade out + drop 12 px" animation), reducedFadeMs = the plain fade every slide / rise / pop
// becomes with Reduce motion (spec: 120-160 ms), blurOffFromRung = from this quality rung (config QUALITY_RUNGS) the
// card scrim has no 3 px background blur (it costs frames on a phone GPU).
export const UI_MOTION = Object.freeze({ cardCloseMs: 180, reducedFadeMs: 140, blurOffFromRung: 2 });

// --- Juice (J1a, J2a, J7a; UI spec docs/ui/cozy/bar/SPEC.md §4). Looks only. ---
// perfectHues = the rainbow trail's run (one per letter, repeating), confetti = bits per birdie / per eagle or hole in one,
// cols = the paper colours of a bit (CSS tokens), perfectMs / plonkMs / confettiMs = how long each effect lives (the DOM
// removes it after that), fadeMs = the Reduce motion version's fade in and out (a plain fade, no movement)
export const JUICE = Object.freeze({
  perfectHues: Object.freeze([18, 42, 95, 160, 200, 265, 320]), letterGapMs: 55, perfectMs: 2200, sparkles: 8,
  plonkMs: 1500, plonkOffset: Object.freeze({ x: 14, y: -26 }),
  confetti: Object.freeze({ birdie: 36, eagle: 60 }), confettiMs: 2600,
  cols: Object.freeze(['--forest', '--sun', '--clay', '--sky-ink', '--cream', '#e98fb0']),
  fadeMs: 150, holdMs: 1100,
  // J5 / J10: squash = the stamp's and a dot's squash after their pop-in (CSS reads it too), plusOneMs = how long the "+1" lives,
  // tickMs / tickSteps = the round chip's count from the old total to the new one
  squash: Object.freeze({ x: 1.08, y: 0.92, ms: 250 }), plusOneMs: 1100, tickMs: 400, tickSteps: 12,
});

// --- Errors (X82: game/errors.js) ---
// giveUp = s of nothing but failed frames before the player is offered a reload, maxStep = s one failed frame counts
// at most (MAX_FRAME_DT's size; a sleeping tab doesn't count), maxKinds = different errors told to the console in a visit.
export const FRAME_ERROR = Object.freeze({ giveUp: 2, maxStep: 0.25, maxKinds: 20 });
