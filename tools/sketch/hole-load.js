// CS1: read a real hole's source definition (the spec its file passes to makeMdwHole / makeMtnHole). No DOM:
// the caller passes how to read a file and how to turn module source into an importable URL (a Blob URL in the
// browser, a data: URL in the Node tests). See sketch-core.js rewriteHoleSource.
import { KIT_FILES, rewriteHoleSource, kitShimSource, holeToSketch } from './sketch-core.js';

// holesUrl = the URL of src/holes/ (ending in '/'); readText(url) → Promise<string>; moduleUrl(src) → string
export async function loadHoleSpec(id, holesUrl, { readText, moduleUrl }) {
  if (!/^[a-z0-9-]+$/.test(id)) throw new Error(`bad hole id "${id}"`);
  const shims = {};
  for (const f of KIT_FILES) shims[f] = moduleUrl(kitShimSource(f, new URL(f, holesUrl).href));
  const holeUrl = new URL(`${id}.js`, holesUrl).href;
  const src = await readText(holeUrl);
  const mod = await import(moduleUrl(rewriteHoleSource(src, holeUrl, shims)));
  const spec = mod.default?.__sketchSpec;
  if (!spec) throw new Error(`hole "${id}" is not built with the hole kit (makeMtnHole / makeMdwHole), so it cannot be opened`);
  return spec;
}
export async function loadHoleSketch(id, holesUrl, io) {
  return holeToSketch(await loadHoleSpec(id, holesUrl, io));
}
