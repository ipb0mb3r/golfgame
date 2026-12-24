// VP1: the camera as core/nearProps.js reads it (which big props and fence segments to leave undrawn because they would
// block the shot). One reused object: called every frame by bigProps.js and fences.js.
import * as THREE from 'three';

const right = new THREE.Vector3(), up = new THREE.Vector3(), back = new THREE.Vector3(), forward = new THREE.Vector3();
export function viewOf(camera) {
  camera.updateMatrixWorld();
  camera.matrixWorld.extractBasis(right, up, back);
  const tanY = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  return { pos: camera.position, right, up, forward: forward.copy(back).negate(), tanX: tanY * camera.aspect, tanY };
}
