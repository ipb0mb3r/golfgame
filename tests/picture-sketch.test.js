// CS4: picture of hole cards → a first sketch per hole (docs/course/scripts/picture-core.mjs, png.mjs). No DOM.
// The fixture is a small synthetic picture drawn here (two cards side by side), never a real course's picture.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deflateSync } from 'node:zlib';
import {
  classifyColour, findCards, crop, readCard, metresPerPixel, gameLength, REAL_YARDS, cardPicture, parseMeta, cardToSketchFile, textPreview, PIC_COLOURS,
} from '../docs/course/scripts/picture-core.mjs';
import { decodePng } from '../docs/course/scripts/png.mjs';
import { readSketchFile, picToWorld, pointInPoly, polyArea, PAR_LENGTHS } from '../tools/sketch/sketch-core.js';

// ---- the synthetic picture: a white page, two dark cards; card 1 is a straight par 4, card 2 a short par 3 ----
const W = 300, H = 120;
function synth() {
  const data = new Uint8ClampedArray(W * H * 4).fill(255);
  const put = (x, y, c) => { if (x >= 0 && y >= 0 && x < W && y < H) data.set([...c, 255], (y * W + x) * 4); };
  const rect = (x0, y0, x1, y1, c) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) put(x, y, c); };
  const disc = (cx, cy, r, c) => { for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) put(x, y, c); };
  const P = PIC_COLOURS;
  for (const ox of [10, 160]) {
    rect(ox, 10, ox + 130, 110, P.card);
    rect(ox + 4, 14, ox + 30, 40, P.box); // the text box, with "white text" in it
    rect(ox + 8, 18, ox + 20, 21, P.white);
  }
  // card 1: tree band left (x 52..58), fairway (x 62..78, y 35..90), green disc at (70, 28), bunker right of the fairway,
  // flag above the green, tee dots red / white / blue below
  rect(52, 30, 58, 92, P.trees);
  rect(62, 35, 78, 90, P.fairway);
  disc(70, 28, 7, P.green);
  disc(84, 60, 3, P.sand);
  rect(70, 14, 71, 26, P.white); rect(71, 14, 75, 17, P.white); // the flag (pole + cloth)
  disc(66, 100, 1, P.red); disc(70, 100, 1, P.white); disc(74, 100, 1, P.blue);
  // card 2: green only, two bunkers, no white tee dot (the tee is the middle of the red and blue dots)
  disc(225, 40, 9, P.green);
  disc(212, 44, 3, P.sand); disc(238, 36, 3, P.sand);
  rect(225, 22, 226, 34, P.white); rect(226, 22, 230, 25, P.white);
  disc(221, 98, 1, P.red); disc(229, 98, 1, P.blue);
  return { data, w: W, h: H };
}
// The same picture as PNG bytes (filter 0 rows), to check the reader
function toPng({ data, w, h }) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = y % 2; for (let i = 0; i < w * 4; i++) raw[y * (w * 4 + 1) + 1 + i] = data[y * w * 4 + i] - (y % 2 && i >= 4 ? data[y * w * 4 + i - 4] : 0); }
  const chunk = (kind, body) => { const b = Buffer.alloc(12 + body.length); b.writeUInt32BE(body.length, 0); b.write(kind, 4, 'latin1'); body.copy(b, 8); return b; }; // CRC not checked by the reader
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
const near = (a, b, e) => assert.ok(Math.abs(a - b) <= e, `${a} vs ${b} (±${e})`);

test('png reader: RGBA with Sub filter rows decodes to the same pixels', () => {
  const img = synth(), back = decodePng(toPng(img));
  assert.equal(back.w, W); assert.equal(back.h, H);
  assert.deepEqual(Array.from(back.data), Array.from(img.data));
  assert.throws(() => decodePng(Buffer.from('not a png')), /Not a PNG/);
});
test('colour classes: each reference colour is itself, a small shift stays, a far colour is none', () => {
  for (const [k, c] of Object.entries(PIC_COLOURS)) assert.equal(classifyColour(c), k);
  assert.equal(classifyColour([84, 170, 70]), 'fairway');
  assert.equal(classifyColour([150, 60, 200]), null);
});
test('cards are found automatically, in reading order', () => {
  const cards = findCards(synth());
  assert.deepEqual(cards, [{ x: 10, y: 10, w: 130, h: 100 }, { x: 160, y: 10, w: 130, h: 100 }]);
});
test('card 1: white tee dot, green centre, fairway / green / bunker / tree band traced, centre line', () => {
  const r = readCard(crop(synth(), { x: 10, y: 10, w: 130, h: 100 }));
  assert.equal(r.teeFrom, 'white'); near(r.tee[0], 60.5, 0.6); near(r.tee[1], 90.5, 0.6);
  assert.equal(r.cupFrom, 'green'); near(r.cup[0], 60.5, 1); near(r.cup[1], 18.5, 1.5);
  assert.equal(r.fairways.length, 1); assert.equal(r.bunkers.length, 1); assert.equal(r.trees.length, 1);
  assert.ok(r.green, 'green traced');
  near(polyArea(r.fairways[0]), 16 * 55, 120);
  assert.ok(pointInPoly(r.green, 60.5, 18.5) && !pointInPoly(r.green, 60.5, 40));
  assert.ok(pointInPoly(r.bunkers[0], 74.5, 50.5));
  assert.ok(r.along.length >= 3 && r.along.every(([x]) => Math.abs(x - 60) < 2), 'centre line follows the fairway');
});
test('card 2: no white dot → the middle of the dots; no fairway; two bunkers; no text box text read', () => {
  const r = readCard(crop(synth(), { x: 160, y: 10, w: 130, h: 100 }));
  assert.equal(r.teeFrom, 'dots'); near(r.tee[0], 65.5, 0.6); near(r.tee[1], 88.5, 0.6);
  assert.equal(r.fairways.length, 0); assert.equal(r.bunkers.length, 2); assert.equal(r.along, null);
});
test('size from the par (owner 2026-12-22): inside our range, yards only nudge it, par alone = the middle', () => {
  for (const par of [3, 4, 5]) {
    const { min, max } = PAR_LENGTHS[par], [lo, hi] = REAL_YARDS[par];
    near(gameLength(par), (min + max) / 2, 1e-9);
    for (const yd of [1, lo, (lo + hi) / 2, hi, 5000]) { const L = gameLength(par, yd); assert.ok(L >= min && L <= max, `par ${par} ${yd} yd → ${L}`); }
    assert.ok(gameLength(par, hi - 10) > gameLength(par, lo + 10), 'longer yards → a longer hole');
  }
  near(gameLength(undefined), gameLength(4), 1e-9); // no par: a par 4
});
test('scale: metres over the straight tee → green distance, or along a bent line (shorter scale)', () => {
  near(metresPerPixel(100, [0, 0], [0, -100]), 1, 1e-12);
  const bent = metresPerPixel(100, [0, 0], [0, -100], [[30, -50]]);
  assert.ok(bent < 1);
  assert.equal(metresPerPixel(0, [0, 0], [0, -1]), null);
  // the placement puts the tee on (0, 0), up on the picture = −z
  const pic = cardPicture(130, 100, [60.5, 90.5], 2);
  const t = picToWorld(pic, 60.5, 90.5), u = picToWorld(pic, 60.5, 40.5);
  near(t[0], 0, 1e-9); near(t[1], 0, 1e-9); near(u[1], -100, 1e-9);
});
test('--meta parses card:par:yards and refuses junk', () => {
  assert.deepEqual(parseMeta('1:4:409, 2:5:538'), { 1: { par: 4, yards: 409 }, 2: { par: 5, yards: 538 } });
  assert.throws(() => parseMeta('x:4:400'), /card:par:yards/);
});
test('card → sketch file: loads in the sketch tool, tee (0,0), cup at the yardage, notes and preview', () => {
  const read = readCard(crop(synth(), { x: 10, y: 10, w: 130, h: 100 }));
  const { file } = cardToSketchFile(read, { n: 1, par: 4, yards: 409, w: 130, h: 100 });
  assert.equal(file.version, 2); assert.equal(file.hole.name, 'from picture, card 1'); assert.equal(file.hole.par, 4);
  assert.deepEqual(file.tee, [0, 0]);
  const len = Math.hypot(...file.cup);
  assert.ok(len >= PAR_LENGTHS[4].min && len <= PAR_LENGTHS[4].max, `par 4 card → ${len} m`); near(len, gameLength(4, 409), 0.5); assert.ok(file.cup[1] < 0, 'the hole plays toward −z');
  assert.equal(file.fairwayShapes.length, 1); assert.equal(file.bunkers.length, 1); assert.equal(file.deepRoughs.length, 1);
  assert.ok(file.green?.fit, 'the green carries a fit blob hint');
  assert.ok(file.land.pts.length === 8 && pointInPoly(file.land.pts, 0, 0) && pointInPoly(file.land.pts, ...file.cup));
  assert.match(file.notes[0].text, /from picture, card 1/i);
  const { sketch, warnings } = readSketchFile(JSON.parse(JSON.stringify(file)));
  assert.deepEqual(warnings, []); assert.equal(sketch.meta.name, 'from picture, card 1');
  const txt = textPreview(file);
  assert.match(txt, /T/); assert.match(txt, /F/); assert.match(txt, /=/); assert.match(txt, /B/); assert.match(txt, /#/);
  // longer real yards → a longer hole; par alone → the middle of the range, said so in the notes
  const long = cardToSketchFile(read, { n: 1, par: 4, yards: 470, w: 130, h: 100 }).file;
  assert.ok(Math.hypot(...long.cup) > len + 10);
  const mid = cardToSketchFile(read, { n: 1, par: 4, w: 130, h: 100 }).file;
  near(Math.hypot(...mid.cup), (PAR_LENGTHS[4].min + PAR_LENGTHS[4].max) / 2, 0.5); assert.match(mid.notes[0].text, /no yards given/);
  assert.match(textPreview(mid), /size from the par/);
});
