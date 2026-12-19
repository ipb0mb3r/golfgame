// CZL3: the ball's flight trail (DESIGN §8b "Reward moments", artist spec docs/art/cozy/SPEC.md §3.1-3.2).
// Three kinds (core/trail.js trailKind, picked at each launch):
//   line    the 1-px THREE.Line of before (COZY:0 or TRAIL_STYLE:0): white, 70 %, stays until the next shot
//   ribbon  a soft cream ribbon: a triangle strip facing the camera along the recorded flight samples, TRAIL_WIDTH × the
//           ball's diameter at the ball tapering to 0 at the tail (never wider than 10 px on screen, faded right by the
//           camera), TRAIL_OPACITY → 0 opaque (√ along it), fading out over TRAIL_FADE s after the ball lands. One draw call.
//   rainbow the same ribbon in a flowing pastel rainbow (owner pick B) on a "Perfect!" shot, 1.1 × wider, with a little
//           warm glow round the ball while it flies (a second, tiny draw, only then)
// The ribbon is rebuilt each frame from at most TRAIL_LOOK.soft.maxSamples samples (a few hundred vertices) only while
// it shows. Everything is in the hole's scene (freed by disposeScene). Looks only: it never touches the ball.
import * as THREE from 'three';
import { BALL_R, TUNE, TRAIL_LOOK } from '../core/config.js';
import { trailAlpha, trailFade, headHalfWidth, halfWidthAt, nearFade, trailColour, trailHead, trailPick } from '../core/trail.js';

export function createTrail(scene, maxSamples) {
  // Every recorded sample (the ball's centre), shared by the line and the ribbon
  const pos = new Float32Array(maxSamples * 3);
  let count = 0;

  // The line of before
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  lineGeo.setDrawRange(0, 0);
  const line = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 }));
  line.frustumCulled = false;
  scene.add(line);

  // The ribbon: two vertices per drawn sample (left / right of the flight), RGBA vertex colours (sRGB → linear)
  const M = Math.max(2, Math.min(maxSamples, TRAIL_LOOK.soft.maxSamples));
  const rPos = new Float32Array(M * 2 * 3), rCol = new Float32Array(M * 2 * 4), idx = [];
  for (let i = 0; i < M - 1; i++) { const a = 2 * i; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const rGeo = new THREE.BufferGeometry();
  rGeo.setAttribute('position', new THREE.BufferAttribute(rPos, 3).setUsage(THREE.DynamicDrawUsage));
  rGeo.setAttribute('color', new THREE.BufferAttribute(rCol, 4).setUsage(THREE.DynamicDrawUsage));
  rGeo.setIndex(idx); rGeo.setDrawRange(0, 0);
  const ribbon = new THREE.Mesh(rGeo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  ribbon.frustumCulled = false; ribbon.visible = false; ribbon.name = 'ball trail';
  scene.add(ribbon);

  // The rainbow's warm glow round the flying ball: a camera-facing quad with a soft round alpha map (no DOM needed)
  const G = TRAIL_LOOK.rainbow.glow, S = 32, alpha = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const r = Math.hypot((x + 0.5) / S - 0.5, (y + 0.5) / S - 0.5) * 2, a = Math.round(255 * Math.max(0, 1 - r) ** 2);
    alpha.set([a, a, a, 255], (y * S + x) * 4);
  }
  const alphaTex = new THREE.DataTexture(alpha, S, S); alphaTex.needsUpdate = true;
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(G.colour), alphaMap: alphaTex, transparent: true, depthWrite: false, opacity: G.opacity }));
  glow.frustumCulled = false; glow.visible = false; glow.renderOrder = 2; glow.name = 'perfect glow';
  scene.add(glow);

  let kind = 'line', flyT = 0, landS = -1; // the shot's kind, s since the launch, s since it landed (-1 = flying)
  const a = new THREE.Vector3(), b = new THREE.Vector3(), tan = new THREE.Vector3(), view = new THREE.Vector3(), side = new THREE.Vector3(), c = new THREE.Color();
  const at = (i, out) => out.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
  const hide = () => { ribbon.visible = false; glow.visible = false; rGeo.setDrawRange(0, 0); };

  return {
    // A new shot (or hole): nothing drawn
    reset() { count = 0; lineGeo.setDrawRange(0, 0); landS = -1; hide(); },
    // The ball left the club: this shot's kind (core/trail.js trailKind)
    start(k) { kind = k; flyT = 0; landS = -1; line.visible = k === 'line'; if (k === 'line') hide(); },
    // One flight sample (the ball's position on the ground frame: y = its bottom). The ribbon stops at the landing.
    add(p) {
      if (count >= maxSamples || (kind !== 'line' && landS >= 0)) return;
      pos[count * 3] = p.x; pos[count * 3 + 1] = p.y + BALL_R; pos[count * 3 + 2] = p.z;
      count++;
      if (kind === 'line') { lineGeo.setDrawRange(0, count); lineGeo.attributes.position.needsUpdate = true; }
    },
    // The ball landed (its first touch, or it left the flight another way): the ribbon starts to fade
    land() { if (landS < 0) landS = 0; },
    get kind() { return kind; },
    // Each frame: dt = game s, camera = the view, flying = the ball is still in its flight, ball = where it is drawn,
    // viewH = the view's height in CSS px (the ribbon is never thinner than TRAIL_LOOK.soft.minPx px at the ball)
    update(dt, camera, flying, ball, viewH) {
      if (kind === 'line') return;
      flyT += dt;
      if (!flying) this.land();
      if (landS >= 0) landS += dt;
      const fade = trailFade(landS, TUNE.TRAIL_FADE);
      if (count < 2 || fade <= 0) { hide(); return; }
      const n = Math.min(count, M), pxK = (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2)) / Math.max(1, viewH);
      const head = trailHead(kind);
      for (let j = 0; j < n; j++) {
        const i = trailPick(j, count, M), u = n > 1 ? j / (n - 1) : 1;
        at(i, a);
        at(trailPick(Math.min(n - 1, j + 1), count, M), b); tan.copy(b);
        at(trailPick(Math.max(0, j - 1), count, M), b); tan.sub(b);
        view.subVectors(camera.position, a);
        const d = view.length();
        side.crossVectors(tan, view);
        const sl = side.length();
        if (sl > 1e-9) side.multiplyScalar(1 / sl); else side.set(1, 0, 0);
        const hw = halfWidthAt(headHalfWidth(kind, BALL_R, TUNE, d * pxK), u, d * pxK);
        rPos[j * 6] = a.x - side.x * hw; rPos[j * 6 + 1] = a.y - side.y * hw; rPos[j * 6 + 2] = a.z - side.z * hw;
        rPos[j * 6 + 3] = a.x + side.x * hw; rPos[j * 6 + 4] = a.y + side.y * hw; rPos[j * 6 + 5] = a.z + side.z * hw;
        const [r, g, bl] = trailColour(kind, u, flyT);
        c.setRGB(r, g, bl, THREE.SRGBColorSpace);
        const al = trailAlpha(u, head, fade) * nearFade(d);
        for (const o of [j * 8, j * 8 + 4]) { rCol[o] = c.r; rCol[o + 1] = c.g; rCol[o + 2] = c.b; rCol[o + 3] = al; }
      }
      rGeo.setDrawRange(0, (n - 1) * 6);
      rGeo.attributes.position.needsUpdate = true; rGeo.attributes.color.needsUpdate = true;
      ribbon.visible = true;
      // The rainbow's glow follows the ball while it flies, and fades with the ribbon
      if (kind === 'rainbow' && ball && landS < 0) {
        glow.position.set(ball.x, ball.y + BALL_R, ball.z);
        glow.quaternion.copy(camera.quaternion);
        const dist = camera.position.distanceTo(glow.position);
        glow.scale.setScalar(Math.max(G.size * BALL_R * 2, G.minPx * dist * pxK));
        glow.visible = true;
      } else glow.visible = false;
    },
  };
}
