// J3 / J4 / J6: Juice in the 3D scene (DESIGN §8b "Reward moments" → "Juice"). Looks only: never moves a shot.
// Rules in core/juice3d.js, drawing in src/game/juice3d.js.
export const JUICE_3D = Object.freeze({
  pool: 48,                 // J3/J4: the bits (points) shared by every puff and splash of a hole (one draw, reused: no garbage per shot)
  // J3: which surfaces puff, and how (by the surface id; its colour is the biome palette's paint for that surface)
  kinds: Object.freeze({ tee: 'grass', fairway: 'grass', fringe: 'grass', green: 'grass', rough: 'grass', deepRough: 'grass', sand: 'sand', rock: 'dust', snow: 'snow' }),
  colourOf: Object.freeze({ snow: '#ffffff' }), // a kind's colour when the palette has none for its surface
  lighten: Object.freeze({ grass: 0.18, sand: 0.08, dust: 0.25, snow: 0 }), // mixed toward white, so the bits read on their own ground
  look: Object.freeze({
    //        bits, up (m/s), out (m/s), gravity (m/s²), size (m: a soft dot ~this wide; ~6 px at 20 m on a phone), life (s)
    grass: Object.freeze({ count: 10, up: 2.2, out: 1.1, gravity: 9, size: 0.3, life: 0.5 }),
    sand:  Object.freeze({ count: 16, up: 2.8, out: 1.5, gravity: 11, size: 0.26, life: 0.6 }),
    dust:  Object.freeze({ count: 8,  up: 1.2, out: 0.9, gravity: 4, size: 0.3, life: 0.45 }),
    snow:  Object.freeze({ count: 14, up: 2.0, out: 1.3, gravity: 6, size: 0.3, life: 0.6 }),
    drops: Object.freeze({ count: 14, up: 3.4, out: 1.0, gravity: 11, size: 0.28, life: 0.6 }), // J4: the splash's water drops
  }),
  fullSpeed: 18,            // J3: a first touch this fast (m/s) gets the whole puff; slower ones scale down to minScale
  minScale: 0.45,
  bounceMin: 12,            // J3: a later bounce puffs only at this speed (m/s) or more ("big bounces") ...
  bounceScale: 0.5,         // ... and smaller
  reduced: Object.freeze({ share: 0.5, life: 0.3 }), // Reduce motion: half the bits, still (no movement), a short fade
  // J4: the water ring + ripples (flat rings on the water, growing and fading)
  splash: Object.freeze({ ripples: 2, delay: 0.18, life: 0.7, r0: 0.08, r1: 0.9, ripR1: 1.5, opacity: 0.85, colour: '#ffffff', drops: '#e8f6ff', reducedR: 0.35 }),
  // J6: the camera shake on a MAX! drive (a full-power driver click): a damped wobble of the view's angle (rad)
  shake: Object.freeze({ ms: 150, yaw: 0.006, pitch: 0.004, hz: 22 }),
});
