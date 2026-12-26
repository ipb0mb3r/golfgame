// MP1: dev only. The colour check of the mountain's huts and cableway (DESIGN §8b "Mountain huts and the cableway"): the
// artist's Meadow and Island sets as they are, plus the seven pieces, so ?hole=dev-mountain-props&biome=test-mountain-meadow
// (or test-mountain-island) shows them in those palettes. No hole uses these sets and no menu lists them.
import meadowDay from './meadow-day.js';
import islandDay from './island-day.js';
import { MOUNTAIN_SHAPES } from '../core/mountainPropShapes.js';

const withMountain = (set, id, name) => ({
  ...set, id, name,
  description: `Dev only (MP1): ${set.name} offering the mountain huts and the cableway, to check their colours: ?hole=dev-mountain-props&biome=${id}. Never in a menu or on a hole.`,
  bigProps: [...set.bigProps, ...Object.keys(MOUNTAIN_SHAPES)],
});
export const testMountainMeadow = withMountain(meadowDay, 'test-mountain-meadow', 'Test: mountain props, Meadow (MP1)');
export const testMountainIsland = withMountain(islandDay, 'test-mountain-island', 'Test: mountain props, Island (MP1)');
