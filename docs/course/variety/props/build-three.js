// Turns a props.js shape into Three.js meshes the way the game draws its own big props (toon ramp, flat faces, vertex colours).
// In the game itself you would instead add the shapes to src/core/bigPropShapes.js and let src/game/bigProps.js instance them.
import * as THREE from 'three';
import { PROPS } from './props.js';
let ramp = null, mat = null;
const toon = () => { if (!ramp) { ramp = new THREE.DataTexture(new Uint8Array([90, 90, 90, 255, 175, 175, 175, 255, 255, 255, 255, 255]), 3, 1); ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true; } return ramp; };
const ch = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
const mix = (a, b, t) => '#' + [0, 1, 2].map(i => Math.round(ch(a, i) + (ch(b, i) - ch(a, i)) * t).toString(16).padStart(2, '0')).join('');
export function geometry(part, palette) {
  const g = new THREE.BufferGeometry(), col = new Float32Array(part.w.length * 3), c = new THREE.Color();
  part.w.forEach((w, i) => { const a = palette[part.lo[i]], b = palette[part.hi[i]]; if (!a || !b) throw new Error('no palette key ' + part.lo[i] + '/' + part.hi[i]); c.set(mix(a, b, w)).toArray(col, i * 3); });
  g.setAttribute('position', new THREE.Float32BufferAttribute(part.positions, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(part.indices); return g;
}
export function buildProp(id, palette, args = []) {
  if (!mat) { mat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toon(), side: THREE.DoubleSide }); mat.flatShading = true; }
  const shape = PROPS[id](...args), g = new THREE.Group();
  for (const [name, part] of Object.entries(shape.parts)) { const m = new THREE.Mesh(geometry(part, palette), mat); m.name = name; m.position.set(...(shape.pivots?.[name] ?? [0, 0, 0])); g.add(m); }
  return g;
}
