// MP1: the cableway of a hole (DESIGN §8b "The cableway"): the two cables as ONE merged mesh and the red cabins as ONE
// instanced draw call, moving on one loop. The line, the loop and the cabins' places are core/cableway.js; the towers are
// big props like any other (game/bigProps.js draws them). Looks only: no collider, no physics. Everything is in the hole's
// scene (disposeScene frees it).
import * as THREE from 'three';
import { CABLEWAY } from '../core/config.js';
import { layCableway, cabinAt, cabinBox, cableGeometry, lineFade } from '../core/cableway.js';
import { CABIN } from '../core/mountainPropShapes.js';
import { merge } from '../core/bigPropShapes.js';
import { createNearProps } from '../core/nearProps.js';
import { partGeometry } from './bigProps.js';
import { emptySegments } from './fences.js';
import { viewOf } from './nearProps.js';

const NONE = { drawCalls: 0, tris: 0, stats: () => null, update() {} };

// towers = the placed towers as drawn (bigProps.drawn entries, in the line's order), { ends, cabins } = core/sceneLayout.js
// cableway: where the line's open ends are faded out (or null), and how many cabins.
// → { drawCalls, tris, stats() (tools: window.__golf.cableway()), update(dt, camera, ball, still) }
// The loop has its own clock, fed by the session's frame time: no frames while paused or on a hidden page, and a long frame
// is capped (MAX_FRAME_DT), so the cabins stop and go on from where they were. still (Reduce motion): they hang still.
export function addCableway({ scene, look, toon }, towers, { ends, cabins }) {
  if (!towers.length) return NONE;
  const { loop, lines } = layCableway(towers, ends), open = ends.some(Boolean), cable = cableGeometry(lines, ends), part = merge(CABIN());
  const cables = new THREE.Mesh(partGeometry(cable, look('cableway', 'cable')), new THREE.MeshBasicMaterial({ vertexColors: true }));
  if (open) withAlpha(cables.geometry, cable.alpha);
  cables.name = 'cableway: cables (merged)';
  const mat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toon(), side: THREE.DoubleSide });
  mat.flatShading = true; // like the big props
  const shown = new THREE.InstancedBufferAttribute(new Float32Array(cabins).fill(1), 1); // how much of each cabin is seen (lineFade)
  if (open) fadeByCabin(mat);
  const mesh = new THREE.InstancedMesh(partGeometry(part, look('cableway', 'cabin')), mat, cabins);
  mesh.name = 'cableway: cabins (toon, instanced)';
  if (open) { mesh.geometry.setAttribute('aShown', shown); for (const o of [cables, mesh]) { Object.assign(o.material, { transparent: true, forceSinglePass: true }); o.renderOrder = -1; } } // fading needs blending: right after everything solid, before the ball's trail and the aim marks
  cables.geometry.computeBoundingSphere();
  mesh.boundingSphere = cables.geometry.boundingSphere.clone(); mesh.boundingSphere.radius += CABLEWAY.cabin.down; // anywhere on the line
  scene.add(cables, mesh);

  const spots = Array.from({ length: cabins }, (_, i) => cabinAt(loop, i, cabins, 0)), boxes = spots.map(c => cabinBox(c));
  const m = new THREE.Matrix4(), gone = new THREE.Matrix4().makeScale(0, 0, 0);
  let run = 0; // m the loop has run
  const place = i => { const c = spots[i]; if (open) { shown.array[i] = lineFade(ends, c.x, c.z); shown.needsUpdate = true; } mesh.setMatrixAt(i, nearCabins.hidden[i] || !shown.array[i] ? gone : m.makeRotationY(c.turn).setPosition(c.x, c.y, c.z)); mesh.instanceMatrix.needsUpdate = true; };
  // VP1's rule (core/nearProps.js): a cabin that would block the camera or the ball isn't drawn, nor a piece of cable the
  // camera is right against (one sees past a cable, so it can't block the ball)
  const nearCabins = createNearProps(boxes, place);
  const segments = cable.segments.map(s => ({ ...s, geo: cables.geometry }));
  const nearCables = createNearProps(segments.map(s => s.box), i => emptySegments(segments, nearCables.hidden, segments[i]));
  spots.forEach((_, i) => place(i));
  return {
    drawCalls: 2, tris: cable.tris + part.tris * cabins,
    stats: () => ({ towers: towers.length, cabins: spots.map(c => ({ ...c })), run, length: loop.length, hidden: nearCabins.hidden.filter(Boolean).length, cablesHidden: nearCables.hidden.filter(Boolean).length }),
    update(dt, camera, ball, still) {
      const view = viewOf(camera);
      if (!still && dt > 0) {
        run = (run + dt * CABLEWAY.speed) % loop.length;
        spots.forEach((c, i) => { cabinBox(Object.assign(c, cabinAt(loop, i, cabins, run)), boxes[i]); place(i); });
      }
      nearCabins.update(view, ball);
      nearCables.update(view, ball);
    },
  };
}

// the cables' colours with each vertex's alpha beside them
function withAlpha(geo, alpha) {
  const rgb = geo.getAttribute('color').array, out = new Float32Array(alpha.length * 4);
  alpha.forEach((a, i) => { out.set(rgb.subarray(i * 3, i * 3 + 3), i * 4); out[i * 4 + 3] = a; });
  geo.setAttribute('color', new THREE.BufferAttribute(out, 4));
}
// each cabin's own opacity (the instanced attribute aShown) in the toon material
function fadeByCabin(mat) {
  mat.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aShown;\nvarying float vShown;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvShown = aShown;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vShown;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= vShown;');
  };
  mat.customProgramCacheKey = () => 'cableway-cabins-fade';
}
