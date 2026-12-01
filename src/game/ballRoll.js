// X53: the maths of the ball's visible roll (looks only; no physics, no Three.js, so it is unit-tested).
// Rolling without slipping: the angle turned = the distance moved / the radius, around the horizontal axis
// across the movement, axis = up × direction (up = +y; moving toward +x turns it about −z, toward −z about −x).

// One frame's roll from the ball's drawn position `a` to `b` (both { x, y, z }, ground positions or centres).
// Returns { angle, axis: {x,y,z} } (axis is a unit vector), or null when it did not move on the ground plane
// or moved farther than maxStep (a jump: a new shot, a drop, a skip, not a roll).
export function rollStep(a, b, radius, maxStep = Infinity) {
  const dx = b.x - a.x, dz = b.z - a.z, flat = Math.hypot(dx, dz);
  if (flat < 1e-9) return null;
  const dist = Math.hypot(dx, b.y - a.y, dz); // along the slope
  if (dist > maxStep) return null;
  // up × d = (0,1,0) × (dx,0,dz) = (1·dz − 0·0, 0·dx − 0·dz, 0·0 − 1·dx) = (dz, 0, −dx)
  return { angle: dist / radius, axis: { x: dz / flat, y: 0, z: -dx / flat } };
}

// The spin rate (rad/s) left after dt seconds in the air: exponential decay at `decay` per second
export function decayRate(rate, dt, decay) { return rate * Math.exp(-decay * dt); }

// X53c: backspin in the air. rad/s about the forward-roll axis (up x direction), NEGATIVE = backspin (the top
// of the ball moves back toward the player). revPerS = BALL_AIR_SPIN (rev/s of the club at loftRef), grows with
// the loft (a wedge spins most, the Driver least) and with the shot power (powerMin at 0 .. 1 at full power).
export function backspinRate(revPerS, loft, loftRef, power = 1, powerMin = 1) {
  if (!(loft > 0) || !(revPerS > 0)) return 0;
  const p = Math.min(1, Math.max(0, power));
  return -revPerS * 2 * Math.PI * (loft / loftRef) * (powerMin + (1 - powerMin) * p);
}

// Share (0..1) of the ground roll in the mix t seconds after landing: the air spin fades out as the roll fades in
export function groundBlend(t, dur) { return dur > 0 ? Math.min(1, Math.max(0, t / dur)) : 1; }
