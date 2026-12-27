// The course kit's hand-placed pieces (L3): trees and boulders in play. s = size. Every course uses these;
// a course file may re-export them (the sketch tool reads them through src/holes/kit/index.js).
// A pine-ish tree in play (trunk + leaves). s = size. Always placed on rough (GENRE_NOTES).
export const pine = (x, z, s = 1) => ({ type: 'tree', x, z, trunkR: 0.32 * s, trunkH: 6 * s, canopyR: 2.6 * s, canopyH: 6.5 * s });
// A round tree in play (the set's roundCanopy look): lower and wider than a pine (from Buttercup Meadows' course file)
export const oak = (x, z, s = 1) => ({ type: 'tree', x, z, trunkR: 0.38 * s, trunkH: 3.6 * s, canopyR: 3.4 * s, canopyH: 6 * s, look: 'roundCanopy' });
// VP2: the meadow's natural pieces (core/naturals.js): greatOak(x, z, { turn, scale }), hollowStump(…), hollowLog(…)
// MP2: the mountain's rocks: bigBoulder(x, z, { turn, scale }), slab(…), crag(…), cliff(…) (core/rocks.js)
export { greatOak, hollowStump, hollowLog, bigBoulder, slab, crag, cliff } from '../../core/naturals.js';
export const boulder = (x, z, r = 1.2) => ({ type: 'boulder', x, z, r });
