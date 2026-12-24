// VP1: dev only. The colour check of the meadow's side props (DESIGN §8b "Side props"): the artist's Alpine and Island sets
// as they are, plus the seven pieces and the stone wall, so ?hole=dev-side-props&biome=test-side-alpine (or
// test-side-island) shows them in those palettes. No hole uses these sets and no menu lists them.
import alpineDay from './alpine-day.js';
import islandDay from './island-day.js';

const SIDE_PROPS = ['haycock', 'roundBale', 'baleStack', 'hayCart', 'wallEnd', 'wallStile', 'fieldGate'];
const withSideProps = (set, id, name) => ({
  ...set, id, name,
  description: `Dev only (VP1): ${set.name} offering the meadow's hay and stone walls, to check their colours: ?hole=dev-side-props&biome=${id}. Never in a menu or on a hole.`,
  bigProps: [...set.bigProps, ...SIDE_PROPS], fences: [...set.fences, 'stoneWall'],
});
export const testSideAlpine = withSideProps(alpineDay, 'test-side-alpine', 'Test: side props, Alpine (VP1)');
export const testSideIsland = withSideProps(islandDay, 'test-side-island', 'Test: side props, Island (VP1)');
