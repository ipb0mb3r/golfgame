// L2: everything a hole session draws, built in one place (split out of session.js): the painted course map
// and ground mask (AP6), the Three.js scene (scene.js), the props, the camera rig, the HUD, the minimap and the
// slope grid. session.js's dispose() frees it (disposeScene, hud.dispose, slopeGrid.dispose).
import { paintGround } from './coursePainter.js';
import { buildScene } from './scene.js';
import { createProps } from './props.js';
import { createCameraRig } from './camera.js';
import { createSlopeGrid } from './slopeGrid.js';
import { createHud, createMinimap } from './hud.js';

// opts = { renderer, biome (the resolved biome set), models (path → loaded model geometry or null), green (core/menu.js greenStyle) }
export function buildHoleScene(hole, play, { renderer, biome, models, green }) {
  const { terrain, cup } = play;
  // AP6: the course map + the shader's surface mask; GB4: never larger than the GPU's texture limit
  const ground = paintGround(hole, terrain.surfaceAt, biome, { green, maxTexture: renderer.capabilities?.maxTextureSize ?? 0 });
  const { scene, camera, colliderOutlines, shore, smallProps, bigProps, fences, eventProps, water } = buildScene(renderer, hole, terrain, ground, play.obstacles, biome, models);
  const props = createProps(scene, hole, terrain, cup, biome);
  const rig = createCameraRig(camera, terrain.heightAt);
  const hud = createHud(play);
  const drawMinimap = createMinimap(hole, ground.canvas, cup, play.obstacles, biome, shore);
  const slopeGrid = createSlopeGrid(scene, terrain.heightAt); // SG1: built on first use
  return { scene, camera, colliderOutlines, smallProps, bigProps, fences, eventProps, water, props, rig, hud, drawMinimap, slopeGrid };
}
