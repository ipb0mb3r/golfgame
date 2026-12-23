#!/usr/bin/env node
// CS4: picture of real-course hole cards → a first sketch file per hole (docs/course/HANDBOOK.md "Picture → sketch (CS4)").
// Not part of the game. The pure part is picture-core.mjs (tested in tests/picture-sketch.test.js).
//   node docs/course/scripts/from-picture.mjs <picture.png> [--meta 1:4:409,2:5:538,…] [--card x,y,w,h …] [--par P --yards N]
//        [--along] [--out folder]
// PNG is read with node:zlib; JPG / WebP are decoded in Playwright's Chromium (installed for the dev tools).
// Writes <out>/sketch-card-N.json (sketch tool: Import .json) and <out>/preview-card-N.txt, and prints the previews.
// The output is a real course's layout: keep it out of the repo (the default folder is outside it, in /tmp).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, basename, extname } from 'node:path';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import { decodePng } from './png.mjs';
import { findCards, crop, readCard, cardToSketchFile, textPreview, parseMeta } from './picture-core.mjs';

const USAGE = 'usage: node docs/course/scripts/from-picture.mjs <picture> [--meta card:par:yards,…] [--card x,y,w,h]… [--par P --yards N] [--along] [--out folder] [--quiet]';
const args = process.argv.slice(2), opt = { cards: [], meta: {} };
let file = null;
for (let i = 0; i < args.length; i++) {
  const a = args[i], next = () => { if (i + 1 >= args.length) throw new Error(`${a} needs a value. ${USAGE}`); return args[++i]; };
  if (a === '--meta') opt.meta = parseMeta(next());
  else if (a === '--card') { const v = next().split(',').map(Number); if (v.length !== 4 || v.some(n => !Number.isFinite(n))) throw new Error('--card is x,y,w,h in picture pixels'); opt.cards.push({ x: v[0], y: v[1], w: v[2], h: v[3] }); }
  else if (a === '--par') opt.par = Number(next());
  else if (a === '--yards') opt.yards = Number(next());
  else if (a === '--along') opt.along = true;
  else if (a === '--out') opt.out = next();
  else if (a === '--quiet') opt.quiet = true;
  else if (a === '--help' || a === '-h') { console.log(USAGE); process.exit(0); }
  else if (a.startsWith('--')) throw new Error(`unknown option ${a}. ${USAGE}`);
  else file = a;
}
if (!file) { console.error(USAGE); process.exit(1); }

async function loadPicture(path) {
  const buf = readFileSync(path);
  if (buf[0] === 0x89 && buf[1] === 0x50) return decodePng(buf);
  let chromium;
  try { ({ chromium } = createRequire(import.meta.url)('playwright')); } // as tools/baseline.mjs (finds a global install)
  catch { throw new Error('Only PNG works without Playwright: save the picture as PNG (or install Playwright, AGENTS.md Tools).'); }
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const mime = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif' }[extname(path).toLowerCase()] ?? 'image/png';
    const out = await page.evaluate(async url => {
      const bmp = await createImageBitmap(await (await fetch(url)).blob());
      const c = new OffscreenCanvas(bmp.width, bmp.height), g = c.getContext('2d');
      g.drawImage(bmp, 0, 0);
      return { w: bmp.width, h: bmp.height, data: Array.from(g.getImageData(0, 0, bmp.width, bmp.height).data) };
    }, `data:${mime};base64,${buf.toString('base64')}`);
    return { w: out.w, h: out.h, data: Uint8ClampedArray.from(out.data) };
  } finally { await browser.close(); }
}

const img = await loadPicture(file);
const cards = opt.cards.length ? opt.cards : findCards(img);
const out = opt.out ?? join(tmpdir(), `pocket-links-from-picture-${basename(file, extname(file))}`);
mkdirSync(out, { recursive: true });
console.log(`${basename(file)}: ${img.w} x ${img.h} px, ${cards.length} card(s)${opt.cards.length ? ' (given)' : ' found'}. Output: ${out}`);
const lines = [];
cards.forEach((c, k) => {
  const n = k + 1, m = opt.meta[n] ?? {}, par = m.par ?? opt.par ?? null, yards = m.yards ?? opt.yards ?? null;
  try {
    const read = readCard(crop(img, c));
    const { file: sk, scale, noPar, warnings } = cardToSketchFile(read, { n, par, yards, along: opt.along, w: c.w, h: c.h });
    const preview = textPreview(sk);
    writeFileSync(join(out, `sketch-card-${n}.json`), JSON.stringify(sk, null, 1));
    writeFileSync(join(out, `preview-card-${n}.txt`), preview);
    lines.push(`card ${n} at ${c.x},${c.y} (${c.w} x ${c.h}): tee from ${read.teeFrom}, cup from ${read.cupFrom}, ${read.fairways.length} fairway, ${read.green ? 1 : 0} green, `
      + `${read.bunkers.length} bunker, ${read.trees.length} tree band; ${scale.toFixed(2)} m/px${noPar ? ' (no par given: a par 4)' : ''}${yards ? '' : ' (no yards: mid length)'}`
      + `, tee → cup ${Math.round(Math.hypot(...sk.cup))} m${warnings.length ? `; ${warnings.join(', ')}` : ''}`);
    if (!opt.quiet) console.log(`\n${preview}`);
  } catch (e) { lines.push(`card ${n}: FAILED, ${e.message}`); }
});
console.log(`\n${lines.join('\n')}`);
