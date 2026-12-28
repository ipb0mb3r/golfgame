// src/core/config/camera.js: The camera (Phase V).
// Part of the tunables, split by concern (L2); src/core/config.js re-exports every file, so import from there.
// Looks only: the flight views draw from their own seeded stream (CAM.viewSalt), never the physics', so nothing here moves a shot.

// --- Camera (Phase V, DESIGN §4 "Camera"; core/views.js) ---
// The aiming view (V1) is main's camera (owner on PR #63): back m behind the ball, up m above the
// ground under it, looking at the ground `ahead` m down the aim line; clear = m above the ground at the
// camera. ballMax: in a short landscape screen the camera tilts down so the ball shows no lower than
// this share of the free band (else it hid behind the hint line). losStep = m between samples when
// checking a line of sight (V3).
export const CAM = Object.freeze({
  aim:  Object.freeze({ back: 7, up: 2.6, ahead: 30, clear: 1.5 }),
  putt: Object.freeze({ back: 3.5, up: 1.6, ahead: 5, clear: 0.8 }),
  ballMax: 0.97, losStep: 2,
  // MP4: above a steep edge the aiming camera looks out over it instead of down into it. drop: m the lowest ground on
  // the circle aim.ahead m round the ball lies under the ball, from where the limit starts to where it is full (the
  // real holes: 10.1 m at most, so none is touched); tilt: the most it then looks down (m per m; a normal tee: 0.07–0.17);
  // dirs: how many directions of the circle are looked at.
  edge: Object.freeze({ drop: Object.freeze([11, 14]), tilt: 0.16, dirs: 24 }),
  // X69: the buttons above the meter cover part of the free band (▦ Slopes sits over the middle of a phone
  // in portrait). Any of them within ballProbe px of the screen's centre column counts, and the whole drawn
  // ball stays ballGap px above the highest one (measured, game/sessionHud.js).
  ballProbe: 16, ballGap: 4,
  // The chase camera (the flight's 'behind' view): back m behind the ball, up m over the ground under it (more as the
  // ball climbs), never under clear m over the ground at the camera; ease: how fast it follows (1/s).
  // MP4: a ball falling out of the picture tips the look down after it, at most tipSpeed rad/s and to `steep` rad down.
  chase: Object.freeze({ full: Object.freeze({ back: 11, up: 3.5, clear: 1.5, ease: 2.2 }), putt: Object.freeze({ back: 3.5, up: 1.6, clear: 0.8, ease: 3 }), tipSpeed: 1.6, steep: 1.1 }),
  // X74 (core/flightAvoid.js): the chase camera goes over the tall pieces. over: m above a piece's top; side: m round
  // it that counts as in the way, fall: how fast (m per m) that ends beside it; up / down: m/s the lift may rise / come
  // down; smooth: s, the half-width of each of the two passes that round its corners; dt: s between the planned frames;
  // rest: s planned past the ball's stop; chunk: frames of the ball's way worked out per drawn frame, so the hit has no
  // hitch (the lift starts no sooner than 4 × smooth / 2 anyway). wide / spread: a piece farther than wide m (+ spread ×
  // the way there) from the shot's line can't be met, so nothing is planned.
  // The lifted look: lookFull m of lift turns fully to it; level: rad down it looks at most while the ball still fits low
  // in the picture (so some horizon stays); low: how far down the free band the ball may go (share of its lower half).
  avoid: Object.freeze({ over: 2, side: 2, fall: 4, up: 12, down: 16, smooth: 0.2, dt: 1 / 30, rest: 3.5,
    chunk: 24, wide: 12, spread: 0.25, lookFull: 7, level: 0.3, low: 0.9 }),
  // X79 (core/edgeCamera.js): a shot from above a steep edge whose ball the ground or a rock would hide for more than `hidden` s
  // in a row is filmed from a standing spot instead. The spots tried: away m from the ball's way, in dirs directions, up m over
  // where the ball lay; the cheapest (turnCost per rad off the line behind the ball, upCost per m, awayCost per m farther than
  // the first, midCost per anchor after the first) that never loses the ball for more than `good` s wins, else the best one.
  // near: m it keeps from the ball, under: m beside it per m above it (0.25: it looks down 76° at most), turn: rad/s it turns round at most, or the picture would whip round as the ball passes; clear: m over the ground there; every: m the ball moves between two looks; step: m between samples on a line of sight,
  // lift: m over the ball it starts; graze: m per m the line must clear the ground by, for the following camera and for a spot; stay: s the ball at rest is watched before the next aim (TIMING.afterStop); chunk: spots looked at per drawn frame; lead: s before the ball stops that the cut comes at the latest.
  over: Object.freeze({ hidden: 0.8, good: 0.1, away: Object.freeze([14, 8, 20, 28]), dirs: 12, near: 8, under: 0.25, turn: 2.6, up: Object.freeze([4, 10, -4, 16, 24]),
    turnCost: 4, upCost: 0.3, awayCost: 0.2, midCost: 1, clear: 3, every: 0.75, step: 0.35, lift: 0.1, graze: Object.freeze([0.02, 0.1]), stay: 1.3, chunk: 6, lead: 0.3 }),
  // V2 views (the buttons while aiming). landing: from backK × the carry behind the marker (clamped),
  // heightK × that above it; the marker shows at markAt of the free band.
  landing:   Object.freeze({ backK: 0.25, backMin: 22, backMax: 60, heightK: 0.6, markAt: 0.55, clear: 2 }),
  // readAbove: over the middle of the putt, high enough that the putt (+ margin m) fills `fill` of the free band (clamped); tilt = how far behind
  // the middle (× the height), so the putt points up the screen. readLow: back m behind the ball, height m up. *At = where that point shows in the free band.
  readAbove: Object.freeze({ fill: 0.7, margin: 2, hMin: 6, hMax: 60, tilt: 0.2, midAt: 0.5 }),
  readLow:   Object.freeze({ back: 3, height: 0.45, cupAt: 0.45 }),
  // V3 flight views (core/views.js pickFlightView): side = a spot `along` × the carry down the line and
  // `off` × the carry to one side, at max(minH, apexK × the apex) m; landingCam = `past` m beyond the
  // predicted landing and `off` m to one side, `height` m up. The landing camera hands over to the chase
  // camera when the ball runs more than passBy m past it.
  side:       Object.freeze({ along: 0.4, off: 0.17, minH: 15, apexK: 1,
    // QA-1 (PR #64): on tree-lined holes the first spot often has leaves in the way, so these are tried
    // next, in order (on the drawn side, then the other side): up = m higher, off = × the carry further out
    tries: Object.freeze([{ up: 0, off: 0 }, { up: 12, off: 0 }, { up: 12, off: 0.08 }, { up: 25, off: 0.12 }, { up: 40, off: 0.18 }]) }),
  landingCam: Object.freeze({ past: 25, off: 9, height: 7, passBy: 40 }),
  flightEase: Object.freeze({ look: 12 }), // how fast a standing flight camera turns to keep the ball in view (1/s)
  viewSalt: 0x5eed1e55, // V3: the view RNG = createRng(hole seed ^ this), its own stream (physics never draws from it)
  // V4 flyover (core/views.js flyoverPath; owner on #63: slower, high start behind the tee, no dive,
  // smooth). startBack / startHeight: m behind / above the tee at the start (startLiftMax: m more it may
  // rise to see the tee over a bank); lead: a path point that far down the first leg (a straight start);
  // height: m over the (smoothed) ground on the way, endHeight at the stop endBack m short of the cup;
  // rise / descend: m over which it eases from the start height / to the end height; minClear: never
  // lower than this over the ground; vertical: the fastest (m/s) it may go down or up (MP4, a steep edge). The path: `samples` per spline segment, smoothed smoothPasses × over
  // ±smoothM m, resampled every `step` m; the ground under it smoothed over ±groundSmoothM m; the look
  // target leads lookAhead m along it, damped over ±lookSmoothM m (it starts on the tee box and turns
  // ahead over the first teeLook m), and slides onto the flag over the
  // last lookCup m. Time: length / CAM_FLYOVER_SPEED clamped to [minTime, maxTime] s, speeding up over
  // `accel` and slowing over `decel` of it; then CAM_FLYOVER_PAUSE, then an orbit of orbitDeg in
  // CAM_FLYOVER_ORBIT s. easeTime / easeLift: the ease into the aiming view (s, m up mid-way).
  flyover:    Object.freeze({ startBack: 14, startHeight: 20, teeLook: 100, startLiftMax: 30, lead: 40, height: 20, endHeight: 18, minClear: 8, vertical: 9,
    rise: 120, descend: 140, endBack: 35, samples: 24, smoothPasses: 4, smoothM: 30, step: 2, groundSmoothM: 40,
    lookAhead: 110, lookSmoothM: 40, lookCup: 120, orbitDeg: 50, minTime: 5, maxTime: 16, accel: 0.25, decel: 0.3,
    easeTime: 1.0, easeLift: 35 }),
  // X80 (core/lookBack.js, a hole's `flyoverFrom`): the opening flight that first looks back at the wall under the tee. It
  // starts up m over the ground there and ends back m behind and over m above the tee. hold: s it looks at the wall before
  // it turns; turn: s the half turn takes (ramp = the share of it that speeds up, and slows down: 54 deg/s at most);
  // rest: s it looks at the green; rise: from when to when it climbs (s). easeLift: m the ease into the aiming view rises
  // (none: it is close). The checks: far: m the start may be from the tee, drop: m the tee is above it at least, clear: m
  // the camera keeps from ground, rocks and trees in play, check: s between two looks.
  lookBack: Object.freeze({ up: 10, back: 12, over: 10, hold: 1.2, turn: 4.8, ramp: 0.3, rest: 0.4, rise: Object.freeze([0.2, 5.8]), easeLift: 0,
    far: Object.freeze([90, 220]), drop: 12, clear: 3, check: 0.05 }),
  holdMs: 300,  // V2: a press on a view button longer than this is a hold (the view goes back on release); shorter is a tap (stays until tapped again)
  ease: Object.freeze({ aim: 5, view: 4 }), // how fast the camera eases to the aiming view / a button view (1/s)
  bandProbe: 60, // px each side of the screen's centre: a top panel inside this column pushes the free band down (portrait)
});
