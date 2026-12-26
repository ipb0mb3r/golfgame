// VP2: the natural pieces in play, drawn (DESIGN §4 "The great oak, the stump and the log"): the great oak, the hollow stump
// and the hollow log of a hole's `obstacles` (MP2: and the mountain's rocks), each where its collider is (core/naturals.js placeNatural). Flat-shaded toon and
// fogged like the big props, one draw call per piece, one more for the oak's swing. A piece that would hide the ball or the
// aim mark is drawn half see-through (core/seeThrough.js): its depth first (one more draw call), then its nearest faces over
// what is behind it. The treetop sway does not touch the oak. Everything is in the hole's scene (disposeScene frees it).
import * as THREE from 'three';
import { SEE_THROUGH, OAK_SWING } from '../core/config.js';
import { naturalOf, naturalGroup, placeNatural } from '../core/naturals.js';
import { pieceTriangles, seeThrough, cameraIn, fadeTo } from '../core/seeThrough.js';
import { oakSwingAngle } from '../core/motion.js';
import { partGeometry } from './bigProps.js';
import { viewOf } from './nearProps.js';

// ctx = scene.js buildScene's scene-building context; obstacles = play.obstacles (the colliders).
// → { drawn: [placed pieces], drawCalls, tris, seeThrough () → how many are now, swing () → its angle now,
//     update(t, dt, camera, { ball, mark, moving, w (the wind's share, core/motion.js windState), reduced }) }
export function addNaturals({ scene, hole, heightAt, look, toon }, obstacles) {
  const data = hole.obstacles ?? [], pieces = [], swings = [];
  let drawCalls = 0, tris = 0;
  for (const c of obstacles) {
    const o = data[c.i], id = naturalOf(o);
    if (!id) continue;
    const placed = placeNatural(c, o, heightAt), colours = look(naturalGroup(o), id);
    const add = (part, name) => {
      const mat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toon(), side: THREE.DoubleSide });
      mat.flatShading = true;
      const mesh = new THREE.Mesh(partGeometry(part, colours), mat);
      // its depth alone, only while it is see-through: then just its nearest faces show, not its inside
      const depth = new THREE.Mesh(mesh.geometry, new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
      mesh.name = `natural pieces: ${id} ${name} (toon)`; depth.name = `${mesh.name}, depth`;
      depth.renderOrder = 4; mesh.renderOrder = 0; depth.visible = false;
      mesh.position.set(placed.x, placed.y, placed.z);
      scene.add(mesh, depth);
      drawCalls++; tris += part.tris;
      return { mesh, depth };
    };
    const meshes = [add(placed.body, 'body')];
    if (placed.swing) {
      const s = add(placed.swing.part, 'swing');
      s.mesh.position.set(placed.x + placed.swing.at[0], placed.y + placed.swing.at[1], placed.z + placed.swing.at[2]);
      s.mesh.scale.setScalar(placed.scale); s.mesh.rotation.set(0, placed.turn, 0, 'YXZ');
      swings.push(s.mesh); meshes.push(s);
    }
    pieces.push({ placed, solid: c, mesh: pieceTriangles(placed), meshes, on: false, in: false, k: 0, j: 0 });
  }
  const show = p => {
    for (const { mesh, depth } of p.meshes) {
      const m = mesh.material, on = p.k > 0;
      m.opacity = 1 - (1 - SEE_THROUGH.opacity) * p.k - (SEE_THROUGH.opacity - SEE_THROUGH.inside) * Math.min(p.k, p.j);
      if (m.transparent !== on) { m.transparent = on; m.needsUpdate = true; }
      mesh.renderOrder = on ? 5 : 0; depth.visible = on; // after every see-through thing on the ground (the aim dots, the trail)
      depth.position.copy(mesh.position); depth.rotation.copy(mesh.rotation); depth.scale.copy(mesh.scale);
    }
  };
  const frustum = new THREE.Frustum(), pv = new THREE.Matrix4();
  return {
    drawn: pieces.map(p => p.placed), drawCalls, tris,
    seeThrough: () => pieces.filter(p => p.on).length, swing: () => swings[0]?.rotation.x ?? null,
    update(t, dt, camera, { ball, mark = null, moving = false, w = 0, reduced = false }) {
      if (!pieces.length) return;
      const view = viewOf(camera);
      if (swings.length) {
        frustum.setFromProjectionMatrix(pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
        for (const s of swings) if (reduced) s.rotation.x = 0; else if (frustum.intersectsObject(s)) s.rotation.x = oakSwingAngle(t, w, OAK_SWING); // off screen it holds still
      }
      for (const p of pieces) {
        p.on = seeThrough(p, view, ball, { mark, moving, was: p.on });
        p.in = cameraIn(p, camera.position, p.in);
        p.j = fadeTo(p.j, p.in, dt, reduced);
        const k = fadeTo(p.k, p.on, dt, reduced);
        if (k !== p.k || k > 0) { p.k = k; show(p); }
      }
    },
  };
}
