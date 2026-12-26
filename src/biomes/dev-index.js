// GB9 (Gate B scal S7): the dev / test biome sets (DESIGN §8b), never shipped to players. main.js imports this file only
// for a ?biome= link; tests and tools import it directly. Importing it registers the sets with index.js (resolveBiome),
// and BIOMES here = every set, real and dev (so a test can loop over all of them).
// Adding a dev set = a file next to this one and one line here.
import { BIOMES as REAL, registerDevBiomes } from './index.js';
import testModels from './test-models.js'; // AP3: dev only (?biome=test-models), proves the asset loader
// AP6a: dev only, the artist's sets with the new sky and backdrop pieces (?biome=test-alpine-look, ...)
import testAlpineLook from './test-alpine-look.js';
import testIslandLook from './test-island-look.js';
import testMeadowLook from './test-meadow-look.js';
// AP7a: dev only, the gradient trees (?biome=test-trees, ?biome=test-island-trees)
import testTrees from './test-trees.js';
import testIslandTrees from './test-island-trees.js';
// AP7c: dev only, the small-prop scatter (?biome=test-small-props)
import testSmallProps from './test-small-props.js';
// AP7e: dev only, the four big props (?hole=mtn-07&biome=test-big-props, with the overlay src/holes/dev/dev-big-props.js)
import testBigProps from './test-big-props.js';
// AP7f / AP7g: dev only, fences (?hole=mtn-07&biome=test-fences) and event props (?hole=pl-01&biome=test-event-props)
import testFences from './test-fences.js';
import testEventProps from './test-event-props.js';
// VP1: dev only, the meadow's side props in the Alpine and Island palettes (?hole=dev-side-props&biome=test-side-alpine)
import { testSideAlpine, testSideIsland } from './test-side-props.js';
// MP1: dev only, the mountain's huts and cableway in the Meadow and Island palettes (?hole=dev-mountain-props&biome=test-mountain-meadow)
import { testMountainMeadow, testMountainIsland } from './test-mountain-props.js';


export const DEV_BIOMES = Object.fromEntries([testModels, testAlpineLook, testIslandLook, testMeadowLook, testTrees, testIslandTrees, testSmallProps, testBigProps, testFences, testEventProps, testSideAlpine, testSideIsland, testMountainMeadow, testMountainIsland].map(b => [b.id, b]));
registerDevBiomes(Object.values(DEV_BIOMES));
export const BIOMES = { ...REAL, ...DEV_BIOMES };
export { resolveBiome, biomeSet, BIOMES as REAL_BIOMES } from './index.js';
