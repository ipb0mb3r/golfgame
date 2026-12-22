// CS4: picture → sketch, the pure part (no files, no DOM; tested in tests/picture-sketch.test.js). Not part of the game.
// Reads an "overview" picture of real-course hole cards (a grid of dark cards; on each: a near-black text box, a light-green
// fairway, a brighter green, sand bunkers, a dark-green tree band, a white flag and red / white / blue tee dots) and makes a
// first sketch per card in the sketch tool's file format (docs/course/SKETCH_FORMAT.md, version 2). Tracing is the sketch
// tool's own (tools/sketch/trace.js traceRegion); the picture → metres maths is the tool's picture placement (sketch-core.js).
//   img = { data: Uint8ClampedArray RGBA, w, h } (canvas getImageData shape)
import { traceRegion } from '../../../tools/sketch/trace.js';
import { newSketch, toFile, newPicture, picPointsToWorld, picToWorld, pointInPoly, PAR_LENGTHS } from '../../../tools/sketch/sketch-core.js';

// The colours of the hole cards (sampled from the owner's example). A pixel is the class of the nearest reference colour
// when it is within PIC_MAX_DIST (RGB distance); antialiased edges in between take the nearest inside a card.
export const PIC_COLOURS = {
  card: [40, 48, 50], box: [6, 10, 13], fairway: [78, 162, 74], green: [134, 222, 102], sand: [232, 224, 192],
  trees: [29, 59, 42], white: [250, 250, 250], red: [255, 0, 0], blue: [0, 0, 255],
};
export const PIC_CLASSES = Object.keys(PIC_COLOURS);
export const PIC_MAX_DIST = 60;
export const CARD_MIN_AREA = 0.01; // a card covers at least this share of the picture
export const CARD_MIN_FILL = 0.5; // and its dark pixels at least this share of its box
// Smallest regions kept (px), and the trace settings per surface (smooth px, max outline points)
export const PIC_MIN_PIXELS = { fairway: 20, green: 6, sand: 3, trees: 20, dot: 2 };
const TRACE = { fairway: { smooth: 1, maxPts: 24 }, green: { smooth: 1, maxPts: 14 }, sand: { smooth: 0, maxPts: 10 }, trees: { smooth: 1, maxPts: 20 } };
export const ALONG_BINS = 8; // fairway slices for the centre line
export const LAND_MARGIN = 20; // m around everything traced: the first playable area (the designer reshapes it)
export const PREVIEW_STEP = 5; // m per character in the text preview
export const PREVIEW_CHARS = { ob: ' ', rough: '.', fairway: '=', green: 'G', sand: 'B', deep: '#', tee: 'T', cup: 'F' };

const d2 = (c, r) => (c[0] - r[0]) ** 2 + (c[1] - r[1]) ** 2 + (c[2] - r[2]) ** 2;
// The class of one colour, or null when no reference colour is within maxDist
export function classifyColour(rgb, maxDist = PIC_MAX_DIST) {
  let best = null, bd = Infinity;
  for (const k of PIC_CLASSES) { const d = d2(rgb, PIC_COLOURS[k]); if (d < bd) { bd = d; best = k; } }
  return bd <= maxDist * maxDist ? best : null;
}
// Class index per pixel (-1 = none / transparent)
export function classMap(img, maxDist = PIC_MAX_DIST) {
  const { data, w, h } = img, out = new Int8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    if (data[i * 4 + 3] < 128) { out[i] = -1; continue; }
    const k = classifyColour([data[i * 4], data[i * 4 + 1], data[i * 4 + 2]], maxDist);
    out[i] = k ? PIC_CLASSES.indexOf(k) : -1;
  }
  return out;
}
// Connected pieces (4-neighbours) of the pixels where keep(i) is true: { n, x0, y0, x1, y1, cx, cy, seed: [x, y] }, biggest first.
// seed is a pixel of the piece (the one nearest its centroid), for traceRegion.
export function components(w, h, keep) {
  const label = new Int32Array(w * h), out = [];
  for (let s = 0; s < w * h; s++) {
    if (label[s] || !keep(s)) continue;
    const id = out.length + 1, px = [];
    label[s] = id;
    const stack = [s];
    while (stack.length) {
      const i = stack.pop(), x = i % w, y = (i / w) | 0;
      px.push(i);
      for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const j = ny * w + nx;
        if (!label[j] && keep(j)) { label[j] = id; stack.push(j); }
      }
    }
    let x0 = w, y0 = h, x1 = 0, y1 = 0, sx = 0, sy = 0;
    for (const i of px) { const x = i % w, y = (i / w) | 0; sx += x; sy += y; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    const cx = sx / px.length + 0.5, cy = sy / px.length + 0.5;
    // prefer a pixel whose 3 x 3 neighbourhood is all in the piece (traceRegion averages the seed colour over it)
    const inner = i => { const x = i % w, y = (i / w) | 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const j = (y + b) * w + x + a; if (x + a < 0 || y + b < 0 || x + a >= w || y + b >= h || label[j] !== id) return false; } return true; };
    let seed = px[0], sd = Infinity;
    for (const pass of [true, false]) {
      for (const i of px) { if (pass && !inner(i)) continue; const dd = (i % w + 0.5 - cx) ** 2 + (((i / w) | 0) + 0.5 - cy) ** 2; if (dd < sd) { sd = dd; seed = i; } }
      if (sd < Infinity) break;
    }
    out.push({ n: px.length, x0, y0, x1, y1, cx, cy, seed: [seed % w, (seed / w) | 0] });
  }
  return out.sort((a, b) => b.n - a.n);
}
// The hole cards: big pieces of card-coloured pixels that fill most of their box, in reading order (rows, then left to right)
export function findCards(img, cls = classMap(img)) {
  const { w, h } = img, card = PIC_CLASSES.indexOf('card');
  // the card's own drawings are holes in its dark piece; its box is what counts
  const boxes = components(w, h, i => cls[i] === card)
    .map(c => ({ x: c.x0, y: c.y0, w: c.x1 - c.x0 + 1, h: c.y1 - c.y0 + 1, n: c.n }))
    .filter(b => b.w * b.h >= CARD_MIN_AREA * w * h && b.n >= CARD_MIN_FILL * b.w * b.h);
  boxes.sort((a, b) => a.y - b.y);
  const rows = [];
  for (const b of boxes) {
    const row = rows.find(r => Math.abs(r[0].y + r[0].h / 2 - (b.y + b.h / 2)) < r[0].h / 2);
    if (row) row.push(b); else rows.push([b]);
  }
  return rows.flatMap(r => r.sort((a, b) => a.x - b.x)).map(({ x, y, w: bw, h: bh }) => ({ x, y, w: bw, h: bh }));
}
export function crop(img, { x, y, w, h }) {
  const out = new Uint8ClampedArray(w * h * 4);
  for (let r = 0; r < h; r++) {
    const sy = y + r;
    if (sy < 0 || sy >= img.h) continue;
    for (let c = 0; c < w; c++) {
      const sx = x + c;
      if (sx < 0 || sx >= img.w) continue;
      out.set(img.data.subarray((sy * img.w + sx) * 4, (sy * img.w + sx) * 4 + 4), (r * w + c) * 4);
    }
  }
  return { data: out, w, h };
}
// A picture painted in pure class colours (every pixel the nearest class; `hide(i)` → transparent), so traceRegion with a
// tiny tolerance follows exactly one surface and never leaks from the fairway into the green.
function classImage(cls, w, h, hide = () => false) {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    if (cls[i] < 0 || hide(i)) continue;
    data.set([...PIC_COLOURS[PIC_CLASSES[cls[i]]], 255], i * 4);
  }
  return { data, w, h };
}
const CLASS_TOL = 8; // the closest class colours (card, trees) are 17 apart: a seed inside one surface follows only it
const traceOne = (cimg, comp, kind) => traceRegion(cimg, comp.seed[0], comp.seed[1], CLASS_TOL, { minPixels: 1, ...TRACE[kind] })?.pts ?? null;

// Read one card (its own cropped picture). Returns pixel coordinates in the card:
// { tee, teeFrom ('white' | 'dots' | null), cup, cupFrom ('green' | 'flag' | null), fairways, green, bunkers, trees, along, warnings }
export function readCard(img) {
  const { w, h } = img, warnings = [];
  const cls = classMap(img, 1e9); // inside a card every pixel takes the nearest class
  const C = k => PIC_CLASSES.indexOf(k);
  // the text box (and everything in its rectangle) is not the hole
  const box = components(w, h, i => cls[i] === C('box'))[0];
  const inBox = box && box.n > 0.005 * w * h ? i => { const x = i % w, y = (i / w) | 0; return x >= box.x0 && x <= box.x1 && y >= box.y0 && y <= box.y1; } : () => false;
  const pieces = k => components(w, h, i => cls[i] === C(k) && !inBox(i));
  const big = (list, min) => list.filter(c => c.n >= min);
  // tee: the white dot among the red / blue ones, else the middle of the dots
  const dots = [...big(pieces('red'), PIC_MIN_PIXELS.dot), ...big(pieces('blue'), PIC_MIN_PIXELS.dot)];
  const whites = big(pieces('white'), PIC_MIN_PIXELS.dot);
  let tee = null, teeFrom = null, teeWhite = null;
  if (dots.length) {
    const mx = dots.reduce((s, d) => s + d.cx, 0) / dots.length, my = dots.reduce((s, d) => s + d.cy, 0) / dots.length;
    const reach = 0.06 * Math.max(w, h);
    teeWhite = whites.filter(c => Math.hypot(c.cx - mx, c.cy - my) <= reach).sort((a, b) => Math.hypot(a.cx - mx, a.cy - my) - Math.hypot(b.cx - mx, b.cy - my))[0] ?? null;
    tee = teeWhite ? [teeWhite.cx, teeWhite.cy] : [mx, my];
    teeFrom = teeWhite ? 'white' : 'dots';
  } else warnings.push('no tee dots found');
  // flag: the biggest white piece that is not a tee dot; its foot is on the green
  const flag = whites.filter(c => c !== teeWhite && !(tee && Math.hypot(c.cx - tee[0], c.cy - tee[1]) < 0.06 * Math.max(w, h)))[0] ?? null;
  const foot = flag ? [flag.cx, flag.y1 + 1] : null;
  // (antialiased fairway edges are green-ish specks: only pieces at least a quarter of the biggest count)
  const greens0 = big(pieces('green'), PIC_MIN_PIXELS.green), greens = greens0.filter(c => c.n >= 0.25 * greens0[0]?.n);
  const gComp = foot ? greens.sort((a, b) => Math.hypot(a.cx - foot[0], a.cy - foot[1]) - Math.hypot(b.cx - foot[0], b.cy - foot[1]))[0] : greens[0];
  // the flag is drawn over the green: count its pixels as green there, so the green traces in one piece
  const near = (i, c, pad) => { const x = i % w, y = (i / w) | 0; return c && x >= c.x0 - pad && x <= c.x1 + pad && y >= c.y0 - pad && y <= c.y1 + pad; };
  if (gComp && flag) for (let i = 0; i < w * h; i++) if (cls[i] === C('white') && near(i, gComp, 2) && near(i, flag, 0)) cls[i] = C('green');
  const cimg = classImage(cls, w, h, inBox);
  const green = gComp ? traceOne(cimg, gComp, 'green') : null;
  const cup = gComp ? [gComp.cx, gComp.cy] : foot;
  const cupFrom = gComp ? 'green' : flag ? 'flag' : null;
  if (!cup) warnings.push('no green or flag found');
  const fwComps = big(pieces('fairway'), PIC_MIN_PIXELS.fairway);
  const fairways = fwComps.map(c => traceOne(cimg, c, 'fairway')).filter(Boolean);
  const bunkers = big(pieces('sand'), PIC_MIN_PIXELS.sand).map(c => traceOne(cimg, c, 'sand')).filter(Boolean);
  // the tree band often wraps the fairway: trace it on each side of the tee → cup line, so no outline swallows the fairway
  const trees = [];
  if (tee && cup) {
    const side = i => Math.sign((cup[0] - tee[0]) * ((i / w | 0) + 0.5 - tee[1]) - (cup[1] - tee[1]) * (i % w + 0.5 - tee[0]));
    for (const s of [-1, 1]) {
      const keep = i => cls[i] === C('trees') && !inBox(i) && side(i) === s;
      const simg = classImage(cls, w, h, i => inBox(i) || side(i) !== s);
      for (const c of big(components(w, h, keep), PIC_MIN_PIXELS.trees)) { const t = traceOne(simg, c, 'trees'); if (t) trees.push(t); }
    }
  }
  // the fairway's centre line: slices across the tee → cup line, the middle of the fairway in each
  let along = null;
  if (tee && cup && fwComps.length) {
    const dx = cup[0] - tee[0], dy = cup[1] - tee[1], L2 = dx * dx + dy * dy, sums = Array.from({ length: ALONG_BINS }, () => [0, 0, 0]);
    for (let i = 0; i < w * h; i++) {
      if (cls[i] !== C('fairway') || inBox(i)) continue;
      const x = i % w + 0.5, y = ((i / w) | 0) + 0.5, t = ((x - tee[0]) * dx + (y - tee[1]) * dy) / L2;
      if (t <= 0 || t >= 1) continue;
      const b = sums[Math.min(ALONG_BINS - 1, Math.floor(t * ALONG_BINS))];
      b[0] += x; b[1] += y; b[2]++;
    }
    along = sums.filter(b => b[2] >= 3).map(b => [b[0] / b[2], b[1] / b[2]]);
  }
  return { tee, teeFrom, cup, cupFrom, fairways, green, bunkers, trees, along, warnings };
}

// ---- scale and placement ----
const plen = pts => pts.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0);
// Owner (2026-12-22): "the yardage does not have to be exactly the same; base the size on the par, since our game is not
// like real life". The par sets the hole's length inside our game's range for it (PAR_LENGTHS, the sketch tool's guide);
// real yards only place it inside that range, in proportion to where they sit in the real-world range for the par below,
// so a long real par 4 stays a long par 4 for us. No yards = the middle of the range. No par = a par 4.
export const REAL_YARDS = { 3: [100, 230], 4: [300, 480], 5: [470, 620] };
export const DEFAULT_PAR = 4;
export function gameLength(par, yards = null) {
  const p = PAR_LENGTHS[par] ? par : DEFAULT_PAR, { min, max } = PAR_LENGTHS[p], [lo, hi] = REAL_YARDS[p];
  const t = yards > 0 ? Math.min(1, Math.max(0, (yards - lo) / (hi - lo))) : 0.5;
  return min + t * (max - min);
}
// metres per picture pixel: the hole's length (m) over the tee → green-centre distance in pixels (straight, or along the
// fairway's centre line, which is longer on a dogleg)
export function metresPerPixel(metres, tee, cup, along = null) {
  const px = along?.length ? plen([tee, ...along, cup]) : Math.hypot(cup[0] - tee[0], cup[1] - tee[1]);
  if (!(px > 0) || !(metres > 0)) return null;
  return metres / px;
}
// The sketch tool's picture placement for a card: the tee lands on (0, 0), up on the picture = the hole's −z (no turn)
export function cardPicture(w, h, tee, scale, name = 'card') {
  const pic = { ...newPicture(name, w, h), scale, rot: 0 };
  const [x, z] = picToWorld(pic, tee[0], tee[1]);
  return { ...pic, x: pic.x - x, z: pic.z - z };
}
// "1:4:409,2:5:538" → { 1: { par: 4, yards: 409 }, 2: … }
export function parseMeta(s) {
  const out = {};
  for (const part of String(s ?? '').split(',').map(t => t.trim()).filter(Boolean)) {
    const [n, par, yards] = part.split(':').map(Number);
    if (!Number.isInteger(n) || n < 1) throw new Error(`--meta: "${part}" should be card:par:yards, e.g. 1:4:409`);
    out[n] = { par: Number.isFinite(par) ? par : null, yards: Number.isFinite(yards) ? yards : null };
  }
  return out;
}

// One read card → a sketch file object (sketch-core toFile: version 2, metres, tee at (0, 0)).
// opts = { n (card number), par, yards, along (use the centre line for the scale), w, h (the card's size in px) }
export function cardToSketchFile(read, { n, par = null, yards = null, along = false, w, h }) {
  if (!read.tee || !read.cup) throw new Error(`card ${n}: ${read.warnings.join(', ') || 'nothing found'}`);
  const notes = [];
  const length = gameLength(par, yards), noPar = !PAR_LENGTHS[par];
  const useAlong = along && read.along?.length >= 2;
  const scale = metresPerPixel(length, read.tee, read.cup, useAlong ? read.along : null);
  const pic = cardPicture(w, h, read.tee, scale, `card ${n}`);
  const W = pts => picPointsToWorld(pic, pts);
  const sk = newSketch();
  sk.meta = { hole: `pic-${String(n).padStart(2, '0')}`, name: `from picture, card ${n}`, par: noPar ? DEFAULT_PAR : par };
  sk.cup = W([read.cup])[0];
  for (const f of read.fairways) sk.shapes.push({ kind: 'fairway', pts: W(f) });
  if (read.green) sk.shapes.push({ kind: 'green', pts: W(read.green) });
  for (const b of read.bunkers) sk.shapes.push({ kind: 'bunker', pts: W(b) });
  for (const t of read.trees) sk.shapes.push({ kind: 'deep', pts: W(t) });
  if (read.along?.length) sk.shapes.push({ kind: 'play', pts: W(read.along) });
  // a first playable area: the box around everything, LAND_MARGIN m out, corners cut
  const all = [[0, 0], sk.cup, ...sk.shapes.flatMap(s => s.pts)];
  const x0 = Math.min(...all.map(p => p[0])) - LAND_MARGIN, x1 = Math.max(...all.map(p => p[0])) + LAND_MARGIN;
  const z0 = Math.min(...all.map(p => p[1])) - LAND_MARGIN, z1 = Math.max(...all.map(p => p[1])) + LAND_MARGIN, k = LAND_MARGIN;
  const r = v => Math.round(v * 2) / 2 || 0;
  sk.shapes.unshift({ kind: 'land', pts: [[x0 + k, z0], [x1 - k, z0], [x1, z0 + k], [x1, z1 - k], [x1 - k, z1], [x0 + k, z1], [x0, z1 - k], [x0, z0 + k]].map(p => p.map(r)) });
  const m = Math.round(Math.hypot(sk.cup[0], sk.cup[1]));
  const { min, max } = PAR_LENGTHS[sk.meta.par];
  notes.push(`From picture, card ${n}, par ${sk.meta.par}${noPar ? ' (no par given: a par 4)' : ''}${yards ? `, ${yards} yd on the card` : ''}. `
    + `The par sets the size (our game is not real life): ${Math.round(length)} m ${useAlong ? 'along the fairway\'s centre line' : 'straight tee → green centre'}, inside our par-${sk.meta.par} range ${min}–${max} m`
    + `${yards ? ', placed by the card\'s yards' : ' (the middle: no yards given)'}. Scale ${scale.toFixed(2)} m per picture pixel. `
    + `Tee → cup ${m} m straight. Tee from ${read.teeFrom === 'white' ? 'the white tee dot' : 'the middle of the tee dots'}.`);
  if (read.trees.length) notes.push('Dark band on the picture = trees / thick rough: drawn as deep rough. Turn it into trees, deep rough, water or OB to fit the course theme.');
  notes.push('The routing is from the picture; hills, slopes, green breaks, trees, rough width and water / OB follow the course theme (HANDBOOK, Picture → sketch).');
  sk.notes = notes.map((text, i) => ({ x: 25, z: 10 + 14 * i, text })); // beside the tee, apart enough to click
  return { file: toFile(sk), scale, length, noPar, warnings: read.warnings };
}

// ---- a text preview (HANDBOOK §6 style): one character per PREVIEW_STEP m, the hole pointing up ----
export function textPreview(file, step = PREVIEW_STEP) {
  const polys = k => (k === 'green' ? (file.green ? [file.green.pts] : []) : (file[k] ?? []).map(s => s.pts)).filter(p => p.length >= 3);
  const P = { fairway: polys('fairwayShapes'), green: polys('green'), sand: polys('bunkers'), deep: polys('deepRoughs') };
  const land = file.land?.pts?.length >= 3 ? file.land.pts : null;
  const pts = land ?? [[0, 0], file.cup];
  const x0 = Math.min(...pts.map(p => p[0])), x1 = Math.max(...pts.map(p => p[0])), z0 = Math.min(...pts.map(p => p[1])), z1 = Math.max(...pts.map(p => p[1]));
  const at = (x, z) => {
    if (Math.hypot(x, z) <= step / 2) return 'tee';
    if (file.cup && Math.hypot(x - file.cup[0], z - file.cup[1]) <= step / 2) return 'cup';
    if (land && !pointInPoly(land, x, z)) return 'ob';
    for (const k of ['green', 'sand', 'fairway', 'deep']) if (P[k].some(p => pointInPoly(p, x, z))) return k;
    return 'rough';
  };
  const rows = [];
  for (let z = z0; z <= z1; z += step) {
    let row = '';
    for (let x = x0; x <= x1; x += step) row += PREVIEW_CHARS[at(x, z)];
    rows.push(row.trimEnd());
  }
  const key = Object.entries(PREVIEW_CHARS).map(([k, c]) => `${c === ' ' ? "' '" : c} ${k}`).join(', ');
  const len = file.cup ? `, tee → cup ${Math.round(Math.hypot(file.cup[0] - file.tee[0], file.cup[1] - file.tee[1]))} m (size from the par)` : '';
  return `${file.hole.name}${file.hole.par ? `, par ${file.hole.par}` : ''}${len}: ${step} m per character, up = toward the green. ${key}\n${rows.join('\n')}\n`;
}
