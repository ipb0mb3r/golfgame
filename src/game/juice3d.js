// J3 / J4: Juice in the 3D scene, the drawing (rules in core/juice3d.js, numbers JUICE_3D in config/juice3d.js).
// Looks only: it never touches the ball.
//   puff     a few bits (grass, sand, dust, snow) jump from where the ball lands and fall back, fading (≤ 0.6 s)
//   splash   water drops + a ring and 2 ripples growing on the water where the ball goes in
// One pooled THREE.Points (JUICE_3D.pool bits, reused round-robin: no garbage per shot) + 3 pooled flat rings; hidden
// (no draw) when nothing plays. Everything is in the hole's scene (freed by disposeScene); no timers, no listeners.
import * as THREE from 'three';
import { JUICE_3D } from '../core/config.js';
import { puffPlan, puffColour, splashPlan, bitVelocity, bitAlpha, ringAt } from '../core/juice3d.js';

// scene, palette = the biome set's palette, rung = the hole's quality rung, reduced () → Reduce motion is on,
// water = scene.js's water surface ({ mesh }) or null (the splash sits on it)
export function createJuice3d(scene, { palette, rung, reduced = () => false, water = null }) {
  const N = JUICE_3D.pool;
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 4);
  const p0 = new Float32Array(N * 3), vel = new Float32Array(N * 3), age = new Float32Array(N).fill(1e9), life = new Float32Array(N), grav = new Float32Array(N);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 4).setUsage(THREE.DynamicDrawUsage));
  // a soft round dot (the same kind of tiny alpha map as the trail's glow)
  const S = 16, px = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const r = Math.hypot((x + 0.5) / S - 0.5, (y + 0.5) / S - 0.5) * 2, a = Math.round(255 * Math.min(1, Math.max(0, (1 - r) * 2.2)));
    px.set([255, 255, 255, a], (y * S + x) * 4);
  }
  const dot = new THREE.DataTexture(px, S, S); dot.needsUpdate = true;
  const mat = new THREE.PointsMaterial({ size: 0.07, map: dot, vertexColors: true, transparent: true, depthWrite: false, sizeAttenuation: true });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false; points.visible = false; points.name = 'juice bits'; points.renderOrder = 3;
  scene.add(points);

  // J4: the rings (flat, on the water), one shared geometry, a material each (its own opacity)
  const ringGeo = new THREE.RingGeometry(0.86, 1, 40).rotateX(-Math.PI / 2);
  const rings = Array.from({ length: 1 + JUICE_3D.splash.ripples }, () => {
    const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(JUICE_3D.splash.colour), transparent: true, depthWrite: false }));
    m.visible = false; m.frustumCulled = false; m.name = 'splash ring'; m.renderOrder = 3;
    scene.add(m);
    return m;
  });
  let splashT = -1, splashMoving = true;

  let next = 0, live = 0;
  const v = { x: 0, y: 0, z: 0 }, c = new THREE.Color();
  function emit(plan, at, colour) {
    c.set(colour).convertSRGBToLinear();
    mat.size = plan.size;
    for (let k = 0; k < plan.count; k++) {
      const i = next; next = (next + 1) % N;
      bitVelocity(k, plan.count, plan, v);
      p0[i * 3] = at.x; p0[i * 3 + 1] = at.y + 0.03; p0[i * 3 + 2] = at.z;
      vel[i * 3] = v.x; vel[i * 3 + 1] = v.y; vel[i * 3 + 2] = v.z;
      age[i] = 0; life[i] = plan.life; grav[i] = plan.moving ? plan.gravity : 0;
      col[i * 4] = c.r; col[i * 4 + 1] = c.g; col[i * 4 + 2] = c.b;
    }
    live = N;
  }

  const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0), from = new THREE.Vector3(), splashAt = new THREE.Vector3();
  // where the water's drawn surface is above (x, z) (the ball's penalty spot can be on the bed below it)
  function waterY(at) {
    if (!water?.mesh) return at.y;
    ray.set(from.set(at.x, at.y + 50, at.z), down); ray.far = 100;
    const hit = ray.intersectObject(water.mesh, false)[0];
    return hit ? Math.max(at.y, hit.point.y) : at.y;
  }

  return {
    // J3: a 'land' / 'bounce' event (name, payload) at the ball's spot `at`
    puff(name, payload, at) {
      const plan = puffPlan(name, payload, { reduced: reduced(), rung });
      if (plan) emit(plan, at, puffColour(payload.surface, palette));
    },
    // J4: the ball went in the water at `at`
    splash(at) {
      const plan = splashPlan({ reduced: reduced(), rung });
      if (!plan) return;
      splashAt.set(at.x, waterY(at) + 0.02, at.z);
      if (plan.drops) emit(plan.drops, splashAt, JUICE_3D.splash.drops);
      splashT = 0; splashMoving = plan.moving;
      rings.forEach((m, i) => { m.position.copy(splashAt); m.visible = false; m.userData.on = i < plan.rings; });
    },
    // each frame (game s)
    update(dt) {
      if (live) {
        let any = false;
        for (let i = 0; i < N; i++) {
          const t = (age[i] += dt), a = bitAlpha(t, life[i]);
          col[i * 4 + 3] = a;
          if (a <= 0) continue;
          any = true;
          pos[i * 3] = p0[i * 3] + vel[i * 3] * t;
          pos[i * 3 + 1] = p0[i * 3 + 1] + vel[i * 3 + 1] * t - 0.5 * grav[i] * t * t;
          pos[i * 3 + 2] = p0[i * 3 + 2] + vel[i * 3 + 2] * t;
        }
        geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
        points.visible = any; if (!any) live = 0;
      }
      if (splashT >= 0) {
        splashT += dt;
        let any = false;
        rings.forEach((m, i) => {
          const r = m.userData.on ? ringAt(splashT, i, splashMoving) : null;
          m.visible = !!r;
          if (r) { any = true; m.scale.setScalar(r.radius); m.material.opacity = r.opacity; }
        });
        if (!any && splashT > JUICE_3D.splash.life + JUICE_3D.splash.delay * rings.length) splashT = -1;
      }
    },
    clear() { age.fill(1e9); live = 0; points.visible = false; splashT = -1; rings.forEach(m => { m.visible = false; }); },
    // for window.__golf (tools): what is showing
    get info() { return { bits: points.visible ? [...age].filter((a, i) => a < life[i]).length : 0, rings: rings.filter(m => m.visible).length }; },
  };
}
