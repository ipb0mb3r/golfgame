// AP5: every biome set, by id (DESIGN §8b). A hole names its set with `biome: '<id>'`.
// Adding a biome set = add a file next to this one and one line here (a dev / test set: in dev-index.js).
import { validateBiomeSet, normalizeBiomeSet } from '../core/biome.js';
import { LIBRARY } from './library.js';
import mtnDefault from './mtn-default.js';
import protoDefault from './proto-default.js';
import meadowDay from './meadow-day.js';
import alpineDay from './alpine-day.js';
import islandDay from './island-day.js';
// GB9 (Gate B scal S7): only the real sets ship with the game. The dev / test sets (?biome=test-…) live in dev-index.js,
// which main.js imports only for a ?biome= link and the tests / tools import directly; it registers them here.
export const BIOMES = Object.fromEntries([mtnDefault, protoDefault, meadowDay, alpineDay, islandDay].map(b => [b.id, b]));
const DEV = {};
export function registerDevBiomes(sets) {
  for (const b of sets) { if (Object.hasOwn(BIOMES, b.id)) throw new Error(`dev biome set "${b.id}" clashes with a real set`); DEV[b.id] = b; }
}
// The set with this id (a real one, or a registered dev one), or null. Own properties only (`__proto__` is no id).
export const biomeSet = id => (Object.hasOwn(BIOMES, id) ? BIOMES[id] : Object.hasOwn(DEV, id) ? DEV[id] : null);

// The set a hole uses, checked (validateBiomeSet throws with the set and the field). Unknown id → throws.
// X33 / AP7c: returned as the game reads it (core/biome.js normalizeBiomeSet): every pick as its piece id,
// slot overrides in slotOverrides, smallProps with every pick { id, weight, slots, cluster }.
export function resolveBiome(id) {
  const set = biomeSet(id);
  if (!set) throw new Error(`unknown biome set "${id}" (known: ${[...Object.keys(BIOMES), ...Object.keys(DEV)].join(', ')})`);
  return normalizeBiomeSet(validateBiomeSet(set, LIBRARY));
}
