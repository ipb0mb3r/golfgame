// L2: everything a hole session draws, built in one place (split out of session.js): the painted course map
// and ground mask (AP6), the Three.js scene (scene.js), the props, the camera rig, the HUD, the minimap and the
// slope grid. session.js's dispose() frees it (disposeScene, hud.dispose, slopeGrid.dispose).
import { paintGround, paintMoreShadows } from './coursePainter.js';
import { buildScene } from './scene.js';
import { createProps } from './props.js';
import { createCameraRig } from './camera.js';
import { createSlopeGrid } from './slopeGrid.js';
import { createHud, createMinimap } from './hud.js';
import { pickHoleRung } from '../core/triEstimate.js';

// opts = { renderer, biome (the resolved biome set), models (path → loaded model geometry or null), green (core/menu.js greenStyle),
//          quality (L4: { choice, floor }, core/quality.js pickRung: the Graphics setting or ?quality=, and the fps net's floor) }
export function buildHoleScene(hole, play, { renderer, biome, models, green, quality = { choice: 'auto', floor: 0 } }) {
  const { terrain, cup } = play;
  // L4: the quality rung, from the same triangle estimate node --test checks (rung 0 on every hole within budget)
  const pick = pickHoleRung(hole, play, biome, quality);
  // AP6: the course map + the shader's surface mask; GB4: never larger than the GPU's texture limit
  const ground = paintGround(hole, terrain.surfaceAt, biome, { green, maxTexture: renderer.capabilities?.maxTextureSize ?? 0 });
  const { scene, camera, colliderOutlines, shore, smallProps, bigProps, fences, eventProps, water, shadowThings } = buildScene(renderer, hole, terrain, ground, play.obstacles, biome, models, { rung: pick.rung, mesh: pick.mesh });
  // CZL1: the scenery trees' and the props' soft shadows, painted before the map's first upload (COZY on only)
  paintMoreShadows(ground, hole, biome, shadowThings);
  const props = createProps(scene, hole, terrain, cup, biome);
  const rig = createCameraRig(camera, terrain.heightAt);
  const hud = createHud(play);
  const drawMinimap = createMinimap(hole, ground.canvas, cup, play.obstacles, biome, shore);
  const slopeGrid = createSlopeGrid(scene, terrain.heightAt); // SG1: built on first use
  const rung = { rung: pick.rung, fits: pick.fits, estimate: pick.estimate && { tee: pick.estimate.tee, flyover: pick.estimate.flyover }, choice: quality.choice, floor: quality.floor };
  return { scene, camera, colliderOutlines, smallProps, bigProps, fences, eventProps, water, props, rig, hud, drawMinimap, slopeGrid, quality: rung };
}
