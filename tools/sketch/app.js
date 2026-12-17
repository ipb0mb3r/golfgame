// CS1 / CS1b: the course sketch tool's page (canvas, mouse, keyboard). All logic that can run without the DOM is in
// sketch-core.js (tested). Never part of the game: it only reads the hole files and the Meadow set.
import {
  KINDS, ROLES, newSketch, upgradeSketch, rounded, shapeArea, holeLengths, nearestEdge, toFile, readSketchFile, polyLength, pointInPoly,
  realBiomes, biomeOf, palette, rolePieces, markerInfo, herdSpots, CLUMP_DEFAULT_R, moveShape, outlineDistance,
  BAG, lieAt, reachFor, aimAngle, chainClick, ROLL_BAND,
  restoreSketch, newPicture, picToWorld, worldToPic, calibratePicture, refitPicture, picPointsToWorld, pictureCorners,
  transformSketch, scaleFactor, holeLength, lengthCheck, PARS, PAR_LENGTHS, ringLabelAngle, ROCK_DEFAULT_H,
} from './sketch-core.js';
import { traceRegion, scaleUp, TRACE_MAX_SIDE } from './trace.js';
import { loadHoleSketch } from './hole-load.js';
import { HOLES, MDW, MTN } from '../../src/holes/sets.js';
import { BIOMES } from '../../src/biomes/index.js';
import { CLUBS } from '../../src/core/clubs.js';
import { esc } from '../../src/core/esc.js'; // GB1: every string from a file, the autosave or a picture name is escaped

let PAL = palette('meadow-day'), biomeId = 'meadow-day'; // the canvas colours: the chosen biome set's palette
const STORE = 'pocket-links-sketch-v1';
const HOLES_URL = new URL('../../src/holes/', import.meta.url).href;
const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
const $ = id => document.getElementById(id);
const clone = o => JSON.parse(JSON.stringify(o));

// ---- state ----
let sk = newSketch();
let view = { s: 2, ox: 0, oy: 0 }; // px per m; screen = o + world * s (z grows down the screen: the tee at the bottom)
let tool = 'select', draft = null, sel = null, drag = null, cursor = null, spaceDown = false;
let undo = [], redo = [], bg = null;
// CS1c: the background picture. sk.picture is its placement (saved); the pixels live only here, in this tab.
let picImg = null, picUrl = null, picWork = null; // the loaded image, its object URL, the traced copy (small, RGBA)
const cal = { on: false, pts: [], unit: 'm' }; // "Set scale": two clicked image pixels, then the typed distance
const trace = { on: false, tol: 40 }; // click-to-trace
const sections = { picture: true, resize: false, selected: true, hole: true, areas: true }; // which side-panel sections are open
const hidden = new Set(); // legend layers switched off (the eye)
const reach = { chain: [], club: 'all' }; // the reach tool: the shots clicked so (spot + lie), the club picker
const vis = layer => !hidden.has(layer);

const colour = k => PAL[KINDS[k]?.colour] ?? '#888';
const W2S = (x, z) => [view.ox + x * view.s, view.oy + z * view.s];
const S2W = (px, py) => [(px - view.ox) / view.s, (py - view.oy) / view.s];
const snap = v => Math.round(v * 2) / 2; // points sit on a 0.5 m grid

// ---- tools ----
const FENCE_ID = () => BIOMES[biomeId].fences?.[0] ?? 'railFence';
const TOOLS = () => [
  ['Edit', [['select', 'Select / move', null, 'V']]],
  ['Shapes', Object.keys(KINDS).map(k => [k, KINDS[k].label, colour(k)])],
  ['Points', [['tee', 'Tee (move it)', PAL.tee], ['cup', 'Cup', PAL.accent],
    ...Object.entries(ROLES).map(([r, R]) => [`marker:${r}`, R.label, PAL[R.colour]])]],
  ['Height notes', [['note', 'Note pin', '#fff'], ['arrow', 'Slope arrow (high → low)', '#ff8a3a']]],
  ['View aid', [['reach', 'Reach rings', '#ffffff', 'R']]],
];
const LAYERS = () => [
  ...Object.keys(KINDS).map(k => ({ id: k, name: KINDS[k].label, col: colour(k) })),
  ...Object.entries(ROLES).map(([r, R]) => ({ id: `m:${r}`, name: `${R.label} markers`, col: PAL[R.colour] })),
  { id: 'notes', name: 'Notes and slope arrows', col: '#ff8a3a' },
  { id: 'bg', name: bg ? 'Opened hole (faint background)' : 'Opened hole (none open)', col: PAL.fairwayA },
  { id: 'reach', name: 'Reach rings', col: '#ffffff' },
  { id: 'picture', name: sk.picture ? (picImg ? `Picture: ${sk.picture.name}` : 'Picture (load the file again)') : 'Background picture (none)', col: '#c9b8ff' },
];
const EYE = on => `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">${on
  ? '<path d="M1 8s2.6-4.5 7-4.5S15 8 15 8s-2.6 4.5-7 4.5S1 8 1 8z"/><circle cx="8" cy="8" r="2"/>'
  : '<path d="M1 8s2.6-4.5 7-4.5S15 8 15 8s-2.6 4.5-7 4.5S1 8 1 8z" opacity=".35"/><path d="M2 14L14 2"/>'}</svg>`;
// short names for the two-column tool grid (the full name is the tooltip)
const SHORT = { land: 'Land / OB edge', fairway: 'Fairway', green: 'Green', bunker: 'Bunker', water: 'Water', deep: 'Deep rough', rock: 'Rock', open: 'Open view', fence: 'Fence', play: 'Play line', note: 'Note pin', arrow: 'Slope arrow', select: 'Select / move', 'marker:animals': 'Animals', 'marker:landmark': 'Landmark', 'marker:clump': 'Tree clump', reach: 'Reach rings', tee: 'Tee (move)', cup: 'Cup' };
const fold = {}; // which left-panel sections are folded open (kept while the page lives)
function buildTools() {
  const nav = $('tools');
  nav.innerHTML = '';
  const section = (id, title, dflt) => {
    const d = document.createElement('details'); d.open = fold[id] ?? dflt;
    d.ontoggle = () => { fold[id] = d.open; };
    const sm = document.createElement('summary'); sm.textContent = title; d.append(sm);
    nav.append(d);
    return d;
  };
  for (const [title, list] of TOOLS()) {
    const d = section(`t:${title}`, title, true), grid = document.createElement('div'); grid.className = 'grid'; d.append(grid);
    for (const [id, label, col, key] of list) {
      const b = document.createElement('button');
      b.className = 'tool' + (tool === id ? ' on' : '');
      b.title = label + (key ? ` (${key})` : '');
      b.innerHTML = `<span class="sw" style="background:${col ?? 'transparent'}"></span><span class="tl">${SHORT[id] ?? label}</span>`;
      b.onclick = () => setTool(id);
      grid.append(b);
    }
  }
  const lg = section('legend', 'Legend (eye = show / hide)', true);
  for (const L of LAYERS()) {
    const row = document.createElement('div');
    row.className = 'leg' + (hidden.has(L.id) ? ' off' : '');
    row.innerHTML = `<button class="eye" title="Show / hide">${EYE(!hidden.has(L.id))}</button><span class="sw" style="background:${esc(L.col)}"></span><span>${esc(L.name)}</span>`;
    row.querySelector('.eye').onclick = () => { hidden.has(L.id) ? hidden.delete(L.id) : hidden.add(L.id); if (sel && !layerShown(selLayer())) sel = null; buildTools(); side(); draw(); };
    lg.append(row);
  }
  const hp = section('how', 'How to draw', false), help = document.createElement('div');
  help.className = 'help';
  help.innerHTML = `Shape pens: click to add points. <kbd>Enter</kbd> or double-click finishes, <kbd>Esc</kbd> cancels, <kbd>Backspace</kbd> removes the last point.<br><br>
    Select: drag a point to move it, drag inside the selected shape (or <kbd>Shift</kbd>+drag) to move all of it, double-click an edge (or <kbd>Alt</kbd>+click) to add a point, <kbd>Del</kbd> deletes the point (or the whole thing).<br><br>
    Pan: drag empty space, middle mouse or <kbd>Space</kbd>+drag. Zoom: wheel.<br><br><kbd>Ctrl+Z</kbd> undo, <kbd>Ctrl+Y</kbd> redo. Saved in this browser automatically.`;
  hp.append(help);
}
const selLayer = () => (!sel ? null : sel.type === 'shape' ? sk.shapes[sel.i]?.kind : sel.type === 'marker' ? `m:${sk.markers[sel.i]?.role}` : ['note', 'arrow'].includes(sel.type) ? 'notes' : null);
const layerShown = l => !l || vis(l);
const HINTS = {
  closed: 'click to add points · click the first dot or Enter to close · Esc to cancel · Backspace removes the last point',
  open: 'click to add points · Enter or double-click to finish · Esc to cancel · Backspace removes the last point',
  select: 'click a shape or pin · drag a point to move it · drag inside the selected shape (or Shift+drag) to move all of it · double-click an edge to add a point · Del deletes',
  reach: 'click a spot to see what each club reaches from there · click inside a ring for the next shot · Esc or "Clear shots" starts over',
  place: 'click to place it · then use Select (V) to move or change it',
  note: 'click where the note goes, type the text, Enter to save · Esc cancels',
  arrow: 'drag from the HIGH end to the LOW end of the slope · then type the drop in metres (optional)',
};
function hintText() {
  if (cal.on) return cal.pts.length < 2 ? `Set scale: click point ${cal.pts.length + 1} of 2 on the picture (two spots whose real distance you know) · Esc cancels` : 'Set scale: type the real distance in the right-hand panel, then Apply';
  if (trace.on && picImg && KINDS[tool]?.closed) return `Trace: click on the picture inside the ${KINDS[tool].label.toLowerCase()} · it adds an editable shape · Undo removes it · tolerance slider on the right`;
  if (trace.on && picImg) return 'Trace is on: pick a shape pen on the left (fairway, green, bunker, water, deep rough, rock, land, open view), then click on the picture';
  if (KINDS[tool]) return KINDS[tool].closed ? HINTS.closed : HINTS.open;
  if (tool === 'select') return HINTS.select;
  return HINTS[tool] ?? HINTS.place;
}
function setTool(id) {
  if (draft) finishDraft();
  tool = id;
  buildTools(); side(); draw();
}
// the biome: the canvas colours and the pieces the markers offer come from this set
function syncBiome() {
  biomeId = biomeOf(sk); PAL = palette(biomeId);
  $('biomeSel').value = biomeId;
  repaintBg(); buildTools();
}

// ---- undo / autosave ----
function change() { undo.push(JSON.stringify(sk)); if (undo.length > 200) undo.shift(); redo = []; }
function saved() {
  try { localStorage.setItem(STORE, JSON.stringify(sk)); } catch { /* private window: no autosave */ }
  side(); draw();
}
function undoRedo(from, to) {
  if (!from.length) return;
  to.push(JSON.stringify(sk));
  sk = JSON.parse(from.pop());
  sel = null; draft = null; syncBiome(); saved();
}

// ---- drawing a new shape ----
function finishDraft() {
  const d = draft; draft = null;
  if (!d) return;
  const need = KINDS[d.kind].closed ? 3 : 2;
  if (d.pts.length < need) { toast(`${KINDS[d.kind].label}: needs at least ${need} points`); draw(); return; }
  addShape(d.kind, d.pts);
}
function addShape(kind, pts) {
  change();
  if (KINDS[kind].single) {
    const old = sk.shapes.findIndex(s => s.kind === kind);
    if (old >= 0) { sk.shapes.splice(old, 1); toast(`Replaced the old ${KINDS[kind].label.toLowerCase()} (one per hole)`); }
  }
  const sh = { kind, pts };
  if (kind === 'fence') sh.id = FENCE_ID();
  if (kind === 'rock') sh.h = ROCK_DEFAULT_H;
  sk.shapes.push(sh);
  sel = { type: 'shape', i: sk.shapes.length - 1 };
  saved();
}

// ---- CS1c: the picture ----
const picActive = () => !!(sk.picture && picImg);
const picDraggable = () => picActive() && vis('picture') && !sk.picture.locked && tool === 'select' && !cal.on;
// the rotate handle: a dot 30 px beyond the middle of the picture's top edge, in screen px
function rotHandle() {
  const p = sk.picture, [x, y] = W2S(...picToWorld(p, p.w / 2, 0)), a = (p.rot * Math.PI) / 180;
  return [x + Math.sin(a) * 30, y - Math.cos(a) * 30];
}
function loadPicture(f) {
  if (!f) return;
  if (!/^image\/(png|jpeg|webp)$/.test(f.type)) { toast('Use a PNG, JPG or WebP picture'); return; }
  const url = URL.createObjectURL(f), img = new Image();
  img.onerror = () => { URL.revokeObjectURL(url); toast(`Could not read ${f.name} as a picture`); };
  img.onload = () => {
    const w = img.naturalWidth, h = img.naturalHeight, waiting = sk.picture && !picImg; // a saved placement waits for its file
    if (picUrl) URL.revokeObjectURL(picUrl);
    picUrl = url; picImg = img; picWork = null; cal.on = false; cal.pts = [];
    change();
    if (waiting) {
      // after a reload the placement is applied to whatever picture is loaded next (the name is shown, not checked)
      const was = sk.picture.name;
      sk.picture = refitPicture(sk.picture, f.name, w, h);
      toast(was === f.name ? `${f.name} is back where you left it` : `${f.name} placed where "${was}" was`);
    } else {
      const mid = sk.cup ? [(sk.tee[0] + sk.cup[0]) / 2, (sk.tee[1] + sk.cup[1]) / 2] : [0, -150];
      sk.picture = newPicture(f.name, w, h, mid);
      toast('Picture loaded: use Set scale to size it, drag it to move it');
    }
    saved(); buildTools();
  };
  img.src = url;
}
function removePicture() {
  change(); delete sk.picture;
  if (picUrl) URL.revokeObjectURL(picUrl);
  picImg = null; picUrl = null; picWork = null; cal.on = false; cal.pts = []; trace.on = false;
  saved(); buildTools();
}
// carry the picture over when the sketch itself is replaced (open a hole, import)
const carryPicture = next => { if (sk.picture) next.picture = sk.picture; return next; };
// the traced copy: the picture at TRACE_MAX_SIDE px at most, as the pixels the flood fill reads
function workImage() {
  if (picWork) return picWork;
  const k = Math.min(1, TRACE_MAX_SIDE / Math.max(picImg.naturalWidth, picImg.naturalHeight));
  const w = Math.max(1, Math.round(picImg.naturalWidth * k)), h = Math.max(1, Math.round(picImg.naturalHeight * k));
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(picImg, 0, 0, w, h);
  return (picWork = { data: g.getImageData(0, 0, w, h).data, w, h });
}
function traceAt(wx, wz) {
  const p = sk.picture, [u, v] = worldToPic(p, wx, wz);
  if (u < 0 || v < 0 || u >= p.w || v >= p.h) { toast('Click on the picture'); return; }
  const img = workImage(), kx = img.w / p.w, ky = img.h / p.h;
  const r = traceRegion(img, u * kx, v * ky, trace.tol);
  if (!r) { toast('Nothing to trace there: the area is too small. Raise the tolerance or click somewhere bigger'); return; }
  const pts = picPointsToWorld(p, scaleUp(r.pts, kx, ky)).filter((q, i, a) => !i || q[0] !== a[i - 1][0] || q[1] !== a[i - 1][1]);
  if (pts.length < 3) { toast('The traced area is too small at this scale: zoom the picture or raise the tolerance'); return; }
  addShape(tool, pts);
  toast(`Traced ${KINDS[tool].label.toLowerCase()}: ${pts.length} points (Undo removes it)`);
}
function calClick(wx, wz) {
  if (cal.pts.length >= 2) return;
  cal.pts.push(worldToPic(sk.picture, wx, wz));
  buildTools(); side(); draw();
}

// ---- hit tests (screen px) ----
const HIT = 9;
const HANDLE_HALF = 4; // px: a point handle is drawn as an 8 px square
function near(px, py, x, z, r = HIT) { const [sx, sy] = W2S(x, z); return Math.hypot(sx - px, sy - py) <= r; }
const inside = pointInPoly;
function hitTest(px, py) {
  const [x, z] = S2W(px, py);
  // the selected shape's points first
  if (sel?.type === 'shape') {
    const s = sk.shapes[sel.i];
    // from inside the shape a point is grabbed only on its drawn square: a small shape (a rock at full-hole zoom) is
    // mostly handles, and the press in its middle must drag the whole shape
    const r = KINDS[s.kind].closed && s.pts.length >= 3 && inside(rounded(s), x, z) ? HANDLE_HALF + 1 : HIT;
    let best = -1, bd = Infinity;
    s.pts.forEach((p, k) => { const [sx, sy] = W2S(p[0], p[1]), d = Math.hypot(sx - px, sy - py); if (d <= r && d < bd) { bd = d; best = k; } });
    if (best >= 0) return { type: 'shape', i: sel.i, pt: best };
  }
  if (near(px, py, ...sk.tee)) return { type: 'tee' };
  if (sk.cup && near(px, py, ...sk.cup)) return { type: 'cup' };
  if (vis('notes')) {
    for (let i = sk.arrows.length - 1; i >= 0; i--) {
      if (near(px, py, ...sk.arrows[i].to)) return { type: 'arrow', i, end: 'to' };
      if (near(px, py, ...sk.arrows[i].from)) return { type: 'arrow', i, end: 'from' };
    }
    for (let i = sk.notes.length - 1; i >= 0; i--) if (near(px, py, sk.notes[i].x, sk.notes[i].z, 11)) return { type: 'note', i };
  }
  for (let i = sk.markers.length - 1; i >= 0; i--) {
    const m = sk.markers[i];
    if (vis(`m:${m.role}`) && near(px, py, m.x, m.z, Math.max(11, markerInfo(m, biomeId).radius * view.s * 0.5))) return { type: 'marker', i };
  }
  // any shape's raw points (so a point can be grabbed without selecting first), then lines, then the smallest area
  for (let i = sk.shapes.length - 1; i >= 0; i--) {
    const s = sk.shapes[i];
    if (!vis(s.kind)) continue;
    for (let k = 0; k < s.pts.length; k++) if (near(px, py, s.pts[k][0], s.pts[k][1], 6)) return { type: 'shape', i, pt: k };
  }
  for (let i = sk.shapes.length - 1; i >= 0; i--) {
    const s = sk.shapes[i];
    if (vis(s.kind) && !KINDS[s.kind].closed && nearestEdge(s.pts, x, z, false).d * view.s < HIT) return { type: 'shape', i };
  }
  let best = null, area = Infinity;
  sk.shapes.forEach((s, i) => {
    if (!KINDS[s.kind].closed || !vis(s.kind)) return;
    const r = rounded(s);
    if (inside(r, x, z)) { const a = shapeArea(s); if (a < area) { area = a; best = { type: 'shape', i }; } }
  });
  return best;
}
// the movable thing a hit names: get / set its position
function posOf(h) {
  if (h.type === 'tee') return sk.tee;
  if (h.type === 'cup') return sk.cup;
  if (h.type === 'arrow') return sk.arrows[h.i][h.end ?? 'from'];
  if (h.type === 'shape') return sk.shapes[h.i].pts[h.pt];
  const o = h.type === 'marker' ? sk.markers[h.i] : sk.notes[h.i];
  return [o.x, o.z];
}
function setPos(h, x, z) {
  if (h.type === 'tee') sk.tee = [x, z];
  else if (h.type === 'cup') sk.cup = [x, z];
  else if (h.type === 'arrow') sk.arrows[h.i][h.end] = [x, z];
  else if (h.type === 'shape') { const s = sk.shapes[h.i]; s.pts[h.pt] = [x, z]; delete s.blob; }
  else { const o = h.type === 'marker' ? sk.markers[h.i] : sk.notes[h.i]; o.x = x; o.z = z; }
}

// ---- mouse ----
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('mousedown', e => {
  const r = cv.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
  const [wx, wz] = S2W(px, py), x = snap(wx), z = snap(wz);
  if (e.button === 1 || spaceDown) { drag = { pan: true, px, py, ox: view.ox, oy: view.oy }; return; }
  if (e.button !== 0) return;
  if (cal.on) { calClick(wx, wz); return; }
  if (trace.on && picActive() && KINDS[tool]?.closed) { traceAt(wx, wz); return; }
  if (picDraggable() && !draft) { // the rotate handle
    const [hx, hy] = rotHandle();
    if (Math.hypot(px - hx, py - hy) <= 10) { drag = { rotpic: true, rot0: sk.picture.rot, a0: Math.atan2(wz - sk.picture.z, wx - sk.picture.x), moved: false }; return; }
  }
  if (KINDS[tool]) {
    if (!draft) draft = { kind: tool, pts: [] };
    const first = draft.pts[0];
    // a click on the first point closes the outline
    if (first && draft.pts.length >= 3 && KINDS[tool].closed && near(px, py, first[0], first[1])) { finishDraft(); return; }
    if (e.detail >= 2) { finishDraft(); return; }
    draft.pts.push([x, z]); draw(); return;
  }
  if (tool === 'tee' || tool === 'cup') { change(); sk[tool] = [x, z]; sel = { type: tool }; saved(); return; }
  if (tool === 'reach') { reach.chain = chainClick(sk, reach.chain, x, z, reachClubs()); side(); draw(); return; }
  if (tool.startsWith('marker:')) {
    const role = tool.slice(7), m = { role, piece: null, x, z };
    if (role === 'tree') m.s = 1;
    else if (role === 'clump') m.r = CLUMP_DEFAULT_R;
    else { m.turn = 0; m.scale = 1; if (role === 'animals') m.count = 3; }
    change(); sk.markers.push(m); sel = { type: 'marker', i: sk.markers.length - 1 }; saved(); return;
  }
  if (tool === 'note') {
    askText(px, py, 'Note for the course designer', '', text => { if (text) { change(); sk.notes.push({ x, z, text }); sel = { type: 'note', i: sk.notes.length - 1 }; saved(); } });
    return;
  }
  if (tool === 'arrow') { drag = { arrow: { from: [x, z], to: [x, z] } }; return; }
  // select tool
  const h = hitTest(px, py);
  const selShape = sel?.type === 'shape' ? sk.shapes[sel.i] : null;
  // a click on the outline of the selected shape (QA B1) keeps it selected, and a double-click / Alt+click there adds a point
  const onOutline = selShape && vis(selShape.kind) && !(h && h.pt != null) && outlineDistance(selShape, wx, wz) * view.s < 14;
  if (onOutline && (!h || (h.type === 'shape' && h.pt == null))) {
    if (e.altKey || e.detail >= 2) {
      const ne = nearestEdge(selShape.pts, wx, wz, KINDS[selShape.kind].closed);
      if (ne.index > 0) {
        change(); selShape.pts.splice(ne.index, 0, [x, z]); delete selShape.blob;
        sel = { type: 'shape', i: sel.i, pt: ne.index };
        drag = { hit: sel, moved: true }; saved(); return;
      }
    }
    // just outside the edge: keep it selected, nothing moves. Inside it: on to the body drag below (a small rock is all edge)
    if (!(h?.type === 'shape' && h.i === sel.i && KINDS[selShape.kind].closed && inside(rounded(selShape), wx, wz))) { drag = null; return; }
  }
  if (!h && picDraggable() && pointInPoly(pictureCorners(sk.picture), wx, wz)) { sel = null; drag = { pic: true, start: [wx, wz], x0: sk.picture.x, z0: sk.picture.z, moved: false, px, py }; side(); draw(); return; }
  if (!h) { sel = null; drag = { pan: true, px, py, ox: view.ox, oy: view.oy }; side(); draw(); return; }
  const wasSel = sel?.type === 'shape' && sel.i === h.i;
  sel = h;
  if (h.type === 'shape' && h.pt == null) {
    // a shape's body: drag it whole when it was already selected (or with Shift); else it is only selected (points move one by one)
    drag = wasSel || e.shiftKey ? { whole: h.i, orig: clone(sk.shapes[h.i]), start: [x, z], moved: false, px, py } : null;
  } else drag = { hit: h, moved: false, px, py };
  side(); draw();
});
addEventListener('mousemove', e => {
  const r = cv.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
  cursor = S2W(px, py);
  if (drag?.pan) { view.ox = drag.ox + px - drag.px; view.oy = drag.oy + py - drag.py; }
  else if (drag?.arrow) drag.arrow.to = [snap(cursor[0]), snap(cursor[1])];
  else if (drag?.pic) {
    if (!drag.moved) { if (Math.hypot(px - drag.px, py - drag.py) < 3) return; change(); drag.moved = true; }
    sk.picture.x = drag.x0 + cursor[0] - drag.start[0]; sk.picture.z = drag.z0 + cursor[1] - drag.start[1];
  } else if (drag?.rotpic) {
    if (!drag.moved) { change(); drag.moved = true; }
    let rot = drag.rot0 + ((Math.atan2(cursor[1] - sk.picture.z, cursor[0] - sk.picture.x) - drag.a0) * 180) / Math.PI;
    if (e.shiftKey) rot = Math.round(rot / 5) * 5; // Shift: steps of 5 degrees
    sk.picture.rot = Math.round((((rot % 360) + 540) % 360 - 180) * 10) / 10;
  }
  else if (drag?.whole != null) {
    if (!drag.moved) { if (Math.hypot(px - drag.px, py - drag.py) < 3) return; change(); drag.moved = true; }
    const s = sk.shapes[drag.whole];
    Object.assign(s, clone(drag.orig));
    moveShape(s, snap(cursor[0]) - drag.start[0], snap(cursor[1]) - drag.start[1]);
  }
  else if (drag?.hit) {
    if (!drag.moved) {
      if (Math.hypot(px - drag.px, py - drag.py) < 3) return;
      change(); drag.moved = true;
    }
    setPos(drag.hit, snap(cursor[0]), snap(cursor[1]));
  }
  foot(); draw();
});
addEventListener('mouseup', () => {
  if (drag?.arrow) {
    const a = drag.arrow;
    drag = null;
    if (Math.hypot(a.to[0] - a.from[0], a.to[1] - a.from[1]) >= 2) {
      change();
      const arrow = { ...a };
      sk.arrows.push(arrow);
      sel = { type: 'arrow', i: sk.arrows.length - 1 };
      const [sx, sy] = W2S(...a.to);
      saved();
      askText(sx + 8, sy, 'Drop from high to low (m), optional', '', v => { if (v !== '' && Number.isFinite(+v)) { arrow.drop = +v; saved(); } });
    } else saved();
    return;
  }
  if ((drag?.hit || drag?.whole != null || drag?.pic || drag?.rotpic) && drag.moved) saved();
  drag = null;
});
cv.addEventListener('wheel', e => {
  e.preventDefault();
  const r = cv.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
  const [x, z] = S2W(px, py), k = Math.exp(-e.deltaY * 0.0015);
  view.s = Math.min(40, Math.max(0.3, view.s * k));
  view.ox = px - x * view.s; view.oy = py - z * view.s;
  draw();
}, { passive: false });

// ---- keyboard ----
addEventListener('keydown', e => {
  if (e.target.matches('input, textarea, select')) return;
  const k = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && k === 'z' && !e.shiftKey) { e.preventDefault(); undoRedo(undo, redo); return; }
  if ((e.ctrlKey || e.metaKey) && (k === 'y' || (k === 'z' && e.shiftKey))) { e.preventDefault(); undoRedo(redo, undo); return; }
  if (e.key === ' ') { spaceDown = true; e.preventDefault(); return; }
  if (e.key === 'Enter') { finishDraft(); return; }
  if (e.key === 'Escape') { if (cal.on) { cal.on = false; cal.pts = []; buildTools(); } else if (tool === 'reach' && reach.chain.length) reach.chain = []; else { draft = null; sel = null; } side(); draw(); return; }
  if (e.key === 'Backspace' && draft) { draft.pts.pop(); if (!draft.pts.length) draft = null; draw(); return; }
  if ((e.key === 'Delete' || e.key === 'Backspace') && sel) { e.preventDefault(); deleteSel(); return; }
  if (k === 'v') setTool('select');
  if (k === 'r') setTool('reach');
});
addEventListener('keyup', e => { if (e.key === ' ') spaceDown = false; });
function deleteSel() {
  const s = sel;
  if (s.type === 'tee') { toast('The tee can be moved, not deleted'); return; }
  change();
  if (s.type === 'cup') sk.cup = null;
  else if (s.type === 'shape' && s.pt != null) {
    const sh = sk.shapes[s.i], min = KINDS[sh.kind].closed ? 3 : 2;
    if (sh.pts.length > min) { sh.pts.splice(s.pt, 1); delete sh.blob; sel = { type: 'shape', i: s.i }; saved(); return; }
    sk.shapes.splice(s.i, 1);
  } else if (s.type === 'shape') sk.shapes.splice(s.i, 1);
  else ({ marker: sk.markers, note: sk.notes, arrow: sk.arrows })[s.type].splice(s.i, 1);
  sel = null; saved();
}

// ---- side panel (the selected thing) ----
function field(label, value, onset, type = 'number', step = 0.1) {
  const l = document.createElement('label'); l.textContent = label;
  const inp = document.createElement(type === 'textarea' ? 'textarea' : 'input');
  if (type !== 'textarea') { inp.type = type; inp.step = step; }
  inp.value = value ?? '';
  inp.onchange = () => { change(); onset(type === 'number' ? (inp.value === '' ? null : +inp.value) : inp.value); saved(); };
  l.append(inp);
  return l;
}
function choice(label, options, value, onset) {
  const l = document.createElement('label'); l.textContent = label;
  const sel = document.createElement('select');
  for (const [v, t] of options) { const o = document.createElement('option'); o.value = v; o.textContent = t; sel.append(o); }
  sel.value = value;
  sel.onchange = () => { change(); onset(sel.value); saved(); };
  l.append(sel);
  return l;
}
const reachClubs = () => (reach.club === 'all' ? BAG : [reach.club]);
function reachPanel(el, add) {
  const h = document.createElement('h4'); h.textContent = 'Reach'; el.append(h);
  const pick = choice('Club', [['all', 'All clubs'], ...BAG.map(id => [id, `${CLUBS[id].name} (${CLUBS[id].carry} m)`])], reach.club, v => { reach.club = v; });
  pick.querySelector('select').onchange = e => { reach.club = e.target.value; side(); draw(); };
  el.append(pick);
  if (!reach.chain.length) add('Click a spot on the drawing. The lie there (fairway, rough, bunker, deep rough, green) comes from what you drew, and caps each club the way the game does.');
  reach.chain.forEach((c, i) => {
    const R = reachFor(c.lie, reachClubs());
    add(`<b>Shot ${i + 1}</b> · ${R.name}` + (R.shot ? ` · power cap ${Math.round(R.cap * 100)}%` : ' · no shot from here') + ` <span style="color:var(--dim)">(${c.x}, ${c.z})</span>`);
  });
  const b = document.createElement('button'); b.className = 'b'; b.textContent = 'Clear shots (Esc)';
  b.onclick = () => { reach.chain = []; side(); draw(); };
  el.append(b);
  add(`Flat ground: real slopes change the distance. Rings = carry. The faint band beyond = a typical roll (+${Math.round(ROLL_BAND * 100)}%, a rough figure). The shaded cone = a full left / right curve, aimed at the cup. Reach is a view aid: it is not saved in the file.`);
}
// small helpers for the panels: label + input (no undo step of their own), buttons, rows
function plain(label, input) { const l = document.createElement('label'); l.textContent = label; l.append(input); return l; }
const numInput = (value, step = 1) => { const i = document.createElement('input'); i.type = 'number'; i.step = step; i.value = value ?? ''; return i; };
const btn = (text, onclick, title = '') => { const b = document.createElement('button'); b.className = 'b'; b.textContent = text; b.title = title; b.onclick = onclick; return b; };
const row = (...kids) => { const d = document.createElement('div'); d.className = 'row'; d.append(...kids); return d; };
function choice0(label, options, value, onset) { // a select with no undo step
  const l = document.createElement('label'); l.textContent = label;
  const s = document.createElement('select');
  for (const [v, t] of options) { const o = document.createElement('option'); o.value = v; o.textContent = t; s.append(o); }
  s.value = value; s.onchange = () => onset(s.value); l.append(s);
  return l;
}
function picturePanel(el, add) {
  const p = sk.picture;
  el.append(row(btn(p ? 'Load another…' : 'Load picture…', () => $('picFile').click(), 'A PNG, JPG or WebP from your computer. It stays in this tab: it is never uploaded or saved.')));
  if (!p) { add('For inspiration only: it sits under your drawing and is <b>not</b> in the exported file.'); return; }
  add(`<b>${esc(p.name)}</b>` + (picImg ? ` · ${p.w}×${p.h} px · ${Math.round(p.w * p.scale)} m wide` : '<br><span class="warn">Load the same file again: it snaps back where you left it (the picture itself is not saved).</span>'));
  if (!picImg) { el.append(btn('Forget the placement', removePicture)); return; }
  const op = document.createElement('input'); op.type = 'range'; op.min = 0.05; op.max = 1; op.step = 0.05; op.value = p.opacity;
  op.oninput = () => { sk.picture.opacity = +op.value; draw(); };
  op.onchange = () => saved();
  el.append(plain('Opacity', op));
  const rot = numInput(p.rot, 0.5); rot.disabled = p.locked;
  rot.onchange = () => { change(); sk.picture.rot = Number.isFinite(+rot.value) ? +rot.value : 0; saved(); };
  el.append(plain('Rotation (degrees, clockwise; or drag the dot above the picture)', rot));
  const lock = document.createElement('input'); lock.type = 'checkbox'; lock.checked = p.locked;
  lock.onchange = () => { change(); sk.picture.locked = lock.checked; saved(); };
  const ll = document.createElement('label'); ll.className = 'chk'; ll.append(lock, ' Lock (it cannot be moved or turned by accident)');
  el.append(ll);
  el.append(row(btn(cal.on ? 'Cancel set scale' : 'Set scale…', () => { cal.on = !cal.on; cal.pts = []; buildTools(); side(); draw(); }, 'Click two points on the picture and type the real distance between them'),
    btn('Remove', removePicture, 'Takes the picture off (your drawing stays)')));
  if (cal.on) {
    if (cal.pts.length < 2) add(`<b>Set scale:</b> click point ${cal.pts.length + 1} of 2 on the picture.`);
    else {
      const dist = numInput('', 1), unit = document.createElement('select');
      for (const u of ['m', 'yd']) { const o = document.createElement('option'); o.value = u; o.textContent = u === 'm' ? 'metres' : 'yards'; unit.append(o); }
      unit.value = cal.unit;
      unit.onchange = () => { cal.unit = unit.value; };
      el.append(plain('The real distance between the two points', row(dist, unit)));
      const apply = () => {
        try {
          const next = calibratePicture(sk.picture, cal.pts[0], cal.pts[1], +dist.value, unit.value);
          change(); sk.picture = next; cal.on = false; cal.pts = []; saved(); buildTools();
          toast(`Scale set: the picture is now ${Math.round(next.w * next.scale)} m wide`);
        } catch (err) { toast(err.message); }
      };
      dist.onkeydown = e => { if (e.key === 'Enter') apply(); e.stopPropagation(); };
      el.append(row(btn('Apply', apply), btn('Cancel', () => { cal.on = false; cal.pts = []; buildTools(); side(); draw(); })));
      setTimeout(() => dist.focus(), 0);
    }
  }
  // click to trace
  const t = document.createElement('input'); t.type = 'checkbox'; t.checked = trace.on;
  t.onchange = () => { trace.on = t.checked; side(); draw(); };
  const tl = document.createElement('label'); tl.className = 'chk'; tl.append(t, ' Trace: click on the picture to outline an area');
  el.append(tl);
  if (trace.on) {
    const tol = document.createElement('input'); tol.type = 'range'; tol.min = 5; tol.max = 150; tol.step = 5; tol.value = trace.tol;
    const lab = plain(`Tolerance ${trace.tol} (how different a colour may be)`, tol);
    tol.oninput = () => { trace.tol = +tol.value; lab.firstChild.textContent = `Tolerance ${trace.tol} (how different a colour may be)`; };
    el.append(lab);
    add(KINDS[tool]?.closed ? `Pen: <b>${KINDS[tool].label}</b>. Click inside the area on the picture.` : '<span class="warn">Pick a shape pen on the left first (fairway, green, bunker, water, deep rough, rock, land, open view).</span>');
  }
}
const rs = { target: 'length', value: null, mode: 'whole', keep: true, deg: 15 }; // the resize panel's settings
const actsOnSel = () => sel && ['shape', 'marker', 'note', 'arrow', 'cup'].includes(sel.type);
function applyOp(op, what) {
  try {
    const target = actsOnSel() ? { type: sel.type, i: sel.i } : null;
    const next = transformSketch(sk, op, target);
    change(); sk = next; saved();
    toast(`${what}: ${target ? 'the selected thing' : 'the whole hole'} (Undo takes it back)`);
  } catch (err) { toast(err.message); }
}
function resizePanel(el, add) {
  add(`Acts on <b>${actsOnSel() ? 'the selected thing' : 'everything'}</b> (select nothing to change the whole hole). Everything scales and turns around the tee. One Undo per action.`);
  const tsel = document.createElement('select');
  for (const [v, t] of [['length', 'Tee → cup length (m)'], ['percent', 'Percent of now (%)']]) { const o = document.createElement('option'); o.value = v; o.textContent = t; tsel.append(o); }
  tsel.value = rs.target; tsel.onchange = () => { rs.target = tsel.value; rs.value = null; side(); };
  const val = numInput(rs.value ?? (rs.target === 'length' ? Math.round(holeLength(sk)) : 100), 1);
  val.onchange = () => { rs.value = +val.value; };
  el.append(plain('Make it', row(tsel, val)));
  el.append(choice0('How', [['whole', 'Whole hole (scale everything)'], ['length', 'Length only (width stays)']], rs.mode, v => { rs.mode = v; }));
  const k = document.createElement('input'); k.type = 'checkbox'; k.checked = rs.keep; k.onchange = () => { rs.keep = k.checked; };
  const kl = document.createElement('label'); kl.className = 'chk';
  kl.title = 'Greens, bunkers, ponds, deep-rough blobs, rocks and markers move with the hole but keep their own size; fairways, land, open view, fences, the play line and notes stretch.';
  kl.append(k, ' Keep sizes (greens, bunkers, ponds, markers keep their size)'); el.append(kl);
  el.append(btn('Resize', () => {
    try {
      const f = scaleFactor(sk, rs.target === 'length' ? { length: +val.value } : { percent: +val.value });
      applyOp({ type: 'scale', f, mode: rs.mode, keepSizes: rs.keep }, `Resized to ${Math.round(f * 100)}%`);
    } catch (err) { toast(err.message); }
  }));
  const deg = numInput(rs.deg, 1); deg.onchange = () => { rs.deg = +deg.value; };
  el.append(plain('Rotate around the tee (degrees, clockwise)', row(deg, btn('Rotate', () => { const d = +deg.value; if (Number.isFinite(d) && d) applyOp({ type: 'rotate', deg: d }, `Rotated ${d}°`); }))));
  el.append(row(btn('Mirror left ↔ right', () => applyOp({ type: 'mirror' }, 'Mirrored'), 'A dogleg left becomes a dogleg right (about the tee)')));
}
function side() {
  const root = $('side');
  let el = root;
  root.innerHTML = '';
  const begin = (id, title, dflt = true) => {
    const d = document.createElement('details'); d.open = sections[id] ?? dflt;
    d.ontoggle = () => { sections[id] = d.open; };
    const sm = document.createElement('summary'); sm.textContent = title; d.append(sm); root.append(d); el = d; return d;
  };
  const add = html => { const d = document.createElement('div'); d.className = 'help'; d.innerHTML = html; el.append(d); return d; };
  if (tool === 'reach') reachPanel(el, add);
  begin('selected', 'Selected');
  if (!sel) add('Nothing. Click a shape, a point or a pin with Select (V).');
  else if (sel.type === 'shape') {
    const s = sk.shapes[sel.i];
    add(`<b>${KINDS[s.kind].label}</b><br>${s.pts.length} points${sel.pt != null ? ` (point ${sel.pt + 1}: ${s.pts[sel.pt].join(', ')})` : ''}` +
      (KINDS[s.kind].closed ? `<br>Area ${Math.round(shapeArea(s)).toLocaleString()} m²` : `<br>Length ${Math.round(polyLength(s.pts))} m`) +
      (s.blob ? '<br><i>The hole\'s exact blob; moving a point turns it into an outline.</i>' : '') +
      (s.from === 'strip' ? '<br><i>Approximate outline of a centre line in the hole file.</i>' : '') +
      (s.kind === 'rock' && s.blob?.rot ? '<br><i>Its turn (rot) is kept in the file, but the game draws rock outcrops unturned, as here.</i>' : ''));
    if (s.kind === 'fence') el.append(field('Fence piece', s.id, v => { s.id = v; }, 'text'));
    if (s.kind === 'rock') el.append(field('Height h (m, how far it rises)', s.h ?? ROCK_DEFAULT_H, v => { s.h = v ?? ROCK_DEFAULT_H; if (s.blob) s.blob.h = s.h; }));
  } else if (sel.type === 'marker') {
    const m = sk.markers[sel.i], R = ROLES[m.role], info = markerInfo(m, biomeId);
    add(`<b>${R.label}</b> at ${m.x}, ${m.z}<br>Drawn at its real footprint: radius <b>${info.radius.toFixed(1)} m</b> (${(info.radius * 2).toFixed(0)} m across)` +
      (!m.piece ? `<br><i>${info.noPiece ? `This biome has no ${R.label.toLowerCase()} piece: drawn at a default size.` : 'Designer picks: drawn at the largest piece of this role in the biome.'}</i>` : '') +
      (!info.offered ? `<br><i>${esc(m.piece)} is not in this biome's set.</i>` : ''));
    const pieces = rolePieces(biomeId, m.role);
    el.append(choice('Lock to piece (optional)', [['', 'Designer picks'], ...(m.piece && !pieces.includes(m.piece) ? [[m.piece, `${m.piece} (not in this biome)`]] : []), ...pieces.map(id => [id, id])], m.piece ?? '', v => { m.piece = v || null; }));
    if (m.role === 'tree') el.append(field('Size (1 = the canopy radius of its piece)', m.s, v => { m.s = v ?? 1; }));
    if (m.role === 'clump') el.append(field('Radius (m)', m.r, v => { m.r = v ?? CLUMP_DEFAULT_R; }));
    if (m.role === 'animals') el.append(field('How many in the herd', m.count ?? 1, v => { m.count = Math.max(1, Math.round(v ?? 1)); }, 'number', 1));
    if (['landmark', 'building', 'animals'].includes(m.role)) {
      el.append(field('Scale', m.scale ?? 1, v => { m.scale = v ?? 1; }));
      el.append(field('Turn (radians, 0 = faces the tee)', m.turn ?? 0, v => { m.turn = v ?? 0; }));
    }
  } else if (sel.type === 'note') {
    const n = sk.notes[sel.i];
    el.append(field('Note text', n.text, v => { n.text = v; }, 'textarea'));
  } else if (sel.type === 'arrow') {
    const a = sk.arrows[sel.i];
    add(`<b>Slope arrow</b> high ${a.from.join(', ')} → low ${a.to.join(', ')}`);
    el.append(field('Drop (m, optional)', a.drop, v => { if (v == null) delete a.drop; else a.drop = v; }));
  } else add(`<b>${sel.type === 'tee' ? 'Tee' : 'Cup'}</b> at ${(sel.type === 'tee' ? sk.tee : sk.cup).join(', ')}` +
    (sel.type === 'tee' ? '<br><i>The kit puts the tee at (0, 0) by convention; another spot works, but the tournament tee props (TEE_DRESS) assume (0, 0).</i>' : ''));
  begin('picture', sk.picture ? 'Background picture' : 'Background picture (none)', true);
  picturePanel(el, add);
  begin('resize', 'Resize, rotate, mirror', false);
  resizePanel(el, add);
  // the hole at a glance
  begin('hole', 'Hole');
  const L = holeLengths(sk), m = sk.meta;
  const count = k => sk.shapes.filter(s => s.kind === k).length;
  add((m.hole ? `From <b>${esc(m.hole)}</b> (${esc(m.name ?? '')}, par ${esc(m.par ?? '?')})<br>` : 'A new sketch<br>') +
    (L ? `Tee → cup: <b>${Math.round(L.straight)} m</b> straight` + (L.along ? `, <b>${Math.round(L.along)} m</b> along the play line` : '') : 'No cup yet') +
    `<br>Fairways ${count('fairway')}, bunkers ${count('bunker')}, water ${count('water')}, deep rough ${count('deep')}, rocks ${count('rock')}, markers ${sk.markers.length}, notes ${sk.notes.length + sk.arrows.length}` +
    (m.skipped && Object.keys(m.skipped).length ? `<br><i>Not shown (not sketch shapes): ${esc(Object.keys(m.skipped).join(', '))}.</i>` : ''));
  // par and the length check (docs/HOLE_GUIDELINES.md)
  const chk = lengthCheck(sk), pr = document.createElement('div'); pr.className = 'row';
  pr.append(Object.assign(document.createElement('span'), { textContent: 'Par' }));
  for (const n of PARS) {
    const b = btn(String(n), () => { change(); sk.meta.par = n; saved(); }, `Length range: ${PAR_LENGTHS[n].min}–${PAR_LENGTHS[n].max} m`);
    if (sk.meta.par === n) b.classList.add('on');
    pr.append(b);
  }
  el.append(pr);
  add(`<span class="${chk.status === 'ok' ? 'good' : chk.status === 'none' ? '' : 'warn'}">${['ok', 'none'].includes(chk.status) ? '' : '⚠ '}${esc(chk.text)}</span>`);
  begin('areas', 'Areas');
  const list = document.createElement('div'); list.className = 'help';
  list.innerHTML =  sk.shapes.map((s, i) => KINDS[s.kind].closed
    ? `<div data-i="${i}" style="cursor:pointer"><span class="sw" style="display:inline-block;vertical-align:-2px;background:${colour(s.kind)}"></span> ${KINDS[s.kind].label}: ${Math.round(shapeArea(s)).toLocaleString()} m²</div>` : '').join('');
  list.onclick = e => { const d = e.target.closest('[data-i]'); if (d) { sel = { type: 'shape', i: +d.dataset.i }; side(); draw(); } };
  el.append(list);
}
function foot() {
  const L = holeLengths(sk);
  const c = cursor ? `x <b>${cursor[0].toFixed(1)}</b> z <b>${cursor[1].toFixed(1)}</b> m · from tee <b>${Math.round(Math.hypot(cursor[0] - sk.tee[0], cursor[1] - sk.tee[1]))}</b> m` : '';
  const chk = lengthCheck(sk), warn = !['ok', 'none'].includes(chk.status) ? `<span style="color:#ffb347">⚠ ${chk.text}</span>` : '';
  $('foot').innerHTML = `<span>${c}</span>${warn}<span>${L ? `Tee → cup <b>${Math.round(L.straight)} m</b>${L.along ? ` · play line <b>${Math.round(L.along)} m</b>` : ''}` : 'No cup'}</span>` +
    `<span>${draft ? `Drawing ${KINDS[draft.kind].label}: ${draft.pts.length} points (Enter to finish)` : ''}</span>`;
}

// ---- render ----
function resize() {
  const r = cv.parentElement.getBoundingClientRect(), d = devicePixelRatio || 1;
  cv.width = r.width * d; cv.height = r.height * d;
  ctx.setTransform(d, 0, 0, d, 0, 0);
  draw();
}
function fit() {
  const r = cv.parentElement.getBoundingClientRect();
  const pts = [sk.tee, ...(sk.cup ? [sk.cup] : []), ...sk.shapes.flatMap(s => s.pts), ...sk.markers.map(m => [m.x, m.z])];
  let x0 = Math.min(...pts.map(p => p[0])) - 30, x1 = Math.max(...pts.map(p => p[0])) + 30;
  let z0 = Math.min(...pts.map(p => p[1])) - 30, z1 = Math.max(...pts.map(p => p[1])) + 30;
  if (pts.length < 2) { x0 = -120; x1 = 120; z0 = -420; z1 = 40; }
  view.s = Math.min(r.width / (x1 - x0), r.height / (z1 - z0));
  view.ox = r.width / 2 - (x0 + x1) / 2 * view.s; view.oy = r.height / 2 - (z0 + z1) / 2 * view.s;
}
function path(pts, closed) {
  ctx.beginPath();
  pts.forEach((p, i) => { const [x, y] = W2S(p[0], p[1]); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
  if (closed) ctx.closePath();
}
const ORDER = ['land', 'open', 'deep', 'fairway', 'water', 'rock', 'bunker', 'green', 'fence', 'play'];
function draw() {
  const w = cv.clientWidth, h = cv.clientHeight;
  ctx.fillStyle = PAL.farGround ?? '#223';
  ctx.fillRect(0, 0, w, h);
  drawPicture();
  if (bg && vis('bg')) {
    ctx.save(); ctx.globalAlpha = 0.45; ctx.imageSmoothingEnabled = true;
    const [x, y] = W2S(bg.x0, bg.z0);
    ctx.drawImage(bg.canvas, x, y, bg.w * bg.step * view.s, bg.h * bg.step * view.s);
    ctx.restore();
  }
  // grid: 10 m lines, 50 m labels
  const [wx0, wz0] = S2W(0, 0), [wx1, wz1] = S2W(w, h);
  const step = view.s < 0.8 ? 50 : 10;
  ctx.lineWidth = 1;
  for (let x = Math.floor(wx0 / step) * step; x <= wx1; x += step) {
    ctx.strokeStyle = x % 50 === 0 ? '#ffffff30' : '#ffffff14';
    const sx = Math.round(W2S(x, 0)[0]) + 0.5; ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx, h); ctx.stroke();
  }
  for (let z = Math.floor(wz0 / step) * step; z <= wz1; z += step) {
    ctx.strokeStyle = z % 50 === 0 ? '#ffffff30' : '#ffffff14';
    const sy = Math.round(W2S(0, z)[1]) + 0.5; ctx.beginPath(); ctx.moveTo(0, sy); ctx.lineTo(w, sy); ctx.stroke();
  }
  ctx.fillStyle = '#ffffff70'; ctx.font = '11px system-ui';
  const lab = view.s < 0.5 ? 100 : 50;
  for (let x = Math.floor(wx0 / lab) * lab; x <= wx1; x += lab) ctx.fillText(`x ${x}`, W2S(x, 0)[0] + 3, 12);
  for (let z = Math.floor(wz0 / lab) * lab; z <= wz1; z += lab) ctx.fillText(`z ${z}`, 3, W2S(0, z)[1] - 3);
  // OB box from the hole file (not editable here)
  if (sk.meta.ob) {
    const o = sk.meta.ob, [ax, ay] = W2S(o.x0, o.z0), [bx, by] = W2S(o.x1, o.z1);
    ctx.setLineDash([6, 5]); ctx.strokeStyle = '#ffffffa0'; ctx.strokeRect(ax, ay, bx - ax, by - ay); ctx.setLineDash([]);
  }
  // shapes
  const order = sk.shapes.map((s, i) => i).sort((a, b) => ORDER.indexOf(sk.shapes[a].kind) - ORDER.indexOf(sk.shapes[b].kind));
  for (const i of order) {
    const s = sk.shapes[i], K = KINDS[s.kind], col = colour(s.kind);
    if (!vis(s.kind)) continue;
    path(rounded(s), K.closed);
    if (K.closed) {
      ctx.fillStyle = col + (s.kind === 'land' ? 'cc' : s.kind === 'open' ? '40' : 'e6'); ctx.fill();
      // a rock outcrop: a firm dark edge so it reads against the rough even when its colour is close
      ctx.strokeStyle = s.kind === 'open' ? col : s.kind === 'rock' ? '#000000b0' : '#00000055'; ctx.lineWidth = s.kind === 'open' || s.kind === 'rock' ? 2 : 1;
      if (s.kind === 'open') ctx.setLineDash([5, 4]);
      ctx.stroke(); ctx.setLineDash([]);
    } else {
      ctx.strokeStyle = col; ctx.lineWidth = s.kind === 'play' ? 2 : 3;
      if (s.kind === 'play') ctx.setLineDash([8, 5]);
      ctx.stroke(); ctx.setLineDash([]);
    }
  }
  // distance rings from the tee every 50 m
  ctx.strokeStyle = '#ffffff40'; ctx.lineWidth = 1; ctx.fillStyle = '#ffffffb0';
  const [tx, ty] = W2S(...sk.tee);
  for (let d = 50; d <= 700; d += 50) {
    ctx.beginPath(); ctx.arc(tx, ty, d * view.s, 0, 2 * Math.PI); ctx.stroke();
    ctx.fillText(`${d} m`, tx + 3, ty - d * view.s - 3);
  }
  // the play line runs from the tee and to the cup
  const play = sk.shapes.find(s => s.kind === 'play');
  if (play && sk.cup) {
    ctx.strokeStyle = PAL.accent + '80'; ctx.setLineDash([3, 4]); ctx.lineWidth = 1.5;
    path([sk.tee, play.pts[0]], false); ctx.stroke(); path([play.pts[play.pts.length - 1], sk.cup], false); ctx.stroke(); ctx.setLineDash([]);
  }
  // markers at their real footprint size
  for (const m of sk.markers) if (vis(`m:${m.role}`)) drawMarker(m);
  drawReach();
  // tee and cup
  ctx.fillStyle = PAL.tee; ctx.strokeStyle = '#000';
  ctx.fillRect(tx - 3.5 * view.s, ty - 4 * view.s, 7 * view.s, 8 * view.s); ctx.strokeRect(tx - 3.5 * view.s, ty - 4 * view.s, 7 * view.s, 8 * view.s);
  ctx.beginPath(); ctx.arc(tx, ty, 4, 0, 2 * Math.PI); ctx.fillStyle = PAL.subAccent; ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.fillText('TEE', tx + 7, ty + 4);
  if (sk.cup) {
    const [cx, cy] = W2S(...sk.cup);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy - 22); ctx.stroke();
    ctx.fillStyle = PAL.accent; ctx.beginPath(); ctx.moveTo(cx, cy - 22); ctx.lineTo(cx + 13, cy - 17); ctx.lineTo(cx, cy - 12); ctx.fill();
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(cx, cy, 3, 0, 2 * Math.PI); ctx.fill();
  }
  // height notes
  const arrows = vis('notes') ? (drag?.arrow ? [...sk.arrows, drag.arrow] : sk.arrows) : [];
  for (const a of arrows) {
    const [ax, ay] = W2S(...a.from), [bx, by] = W2S(...a.to), ang = Math.atan2(by - ay, bx - ax);
    ctx.strokeStyle = '#ff8a3a'; ctx.fillStyle = '#ff8a3a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx - 12 * Math.cos(ang - 0.45), by - 12 * Math.sin(ang - 0.45)); ctx.lineTo(bx - 12 * Math.cos(ang + 0.45), by - 12 * Math.sin(ang + 0.45)); ctx.fill();
    ctx.beginPath(); ctx.arc(ax, ay, 4, 0, 2 * Math.PI); ctx.fill();
    if (a.drop != null) { ctx.fillStyle = '#fff'; ctx.fillText(`↓ ${a.drop} m`, (ax + bx) / 2 + 6, (ay + by) / 2); }
  }
  for (const n of vis('notes') ? sk.notes : []) {
    const [x, y] = W2S(n.x, n.z);
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#000'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(x, y - 10, 6, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 4, y - 7); ctx.lineTo(x + 4, y - 7); ctx.fill();
    const tw = ctx.measureText(n.text).width;
    ctx.fillStyle = '#000b'; ctx.fillRect(x + 9, y - 19, tw + 8, 16);
    ctx.fillStyle = '#fff'; ctx.fillText(n.text, x + 13, y - 7);
  }
  // selection: the raw points as handles (and the raw outline, dashed)
  const handles = (pts, closed, hi = null) => {
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.setLineDash([4, 4]); path(pts, closed); ctx.stroke(); ctx.setLineDash([]);
    pts.forEach((p, k) => {
      const [x, y] = W2S(p[0], p[1]);
      ctx.fillStyle = k === hi ? PAL.subAccent : '#fff'; ctx.strokeStyle = '#000';
      ctx.fillRect(x - HANDLE_HALF, y - HANDLE_HALF, 2 * HANDLE_HALF, 2 * HANDLE_HALF); ctx.strokeRect(x - HANDLE_HALF, y - HANDLE_HALF, 2 * HANDLE_HALF, 2 * HANDLE_HALF);
    });
  };
  if (sel?.type === 'shape' && sk.shapes[sel.i]) {
    const s = sk.shapes[sel.i];
    ctx.strokeStyle = PAL.subAccent; ctx.lineWidth = 2.5; path(rounded(s), KINDS[s.kind].closed); ctx.stroke();
    handles(s.pts, KINDS[s.kind].closed, sel.pt);
  } else if (sel && layerShown(selLayer())) {
    const [x, y] = W2S(...posOf(sel));
    const rr = sel.type === 'marker' ? Math.max(12, markerInfo(sk.markers[sel.i], biomeId).radius * view.s + 4) : 12;
    ctx.strokeStyle = PAL.subAccent; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y, rr, 0, 2 * Math.PI); ctx.stroke();
  }
  drawPictureTools();
  const ht = hintText(); if ($('hint').textContent !== ht) $('hint').textContent = ht;
  if (draft) {
    const K = KINDS[draft.kind], pts = cursor ? [...draft.pts, [snap(cursor[0]), snap(cursor[1])]] : draft.pts;
    if (K.closed && pts.length >= 3) { path(rounded({ kind: draft.kind, pts }), true); ctx.fillStyle = colour(draft.kind) + '99'; ctx.fill(); }
    ctx.strokeStyle = colour(draft.kind); handles(pts, K.closed);
  }
}

// ---- CS1c: the picture, under everything; its frame, rotate handle and the two scale points on top ----
function drawPicture() {
  const p = sk.picture;
  if (!p || !vis('picture')) return;
  if (!picImg) { // the placement is saved, the file is not: show where it will land
    ctx.save(); ctx.setLineDash([8, 6]); ctx.strokeStyle = '#c9b8ff'; ctx.lineWidth = 1.5; path(pictureCorners(p), true); ctx.stroke(); ctx.restore();
    const [x, y] = W2S(p.x, p.z); ctx.fillStyle = '#c9b8ff'; ctx.font = '12px system-ui'; ctx.fillText(`Load ${p.name} again`, x - 50, y);
    return;
  }
  const [cx, cy] = W2S(p.x, p.z);
  ctx.save(); ctx.globalAlpha = p.opacity; ctx.imageSmoothingEnabled = true;
  ctx.translate(cx, cy); ctx.rotate((p.rot * Math.PI) / 180); ctx.scale(p.scale * view.s, p.scale * view.s);
  ctx.drawImage(picImg, -p.w / 2, -p.h / 2, p.w, p.h);
  ctx.restore();
}
function drawPictureTools() {
  const p = sk.picture;
  if (!p || !picImg || !vis('picture')) return;
  if (picDraggable()) { // frame + the handle to turn it
    ctx.save(); ctx.setLineDash([6, 5]); ctx.strokeStyle = '#c9b8ffaa'; ctx.lineWidth = 1; path(pictureCorners(p), true); ctx.stroke(); ctx.setLineDash([]);
    const [hx, hy] = rotHandle(), [mx, my] = W2S(...picToWorld(p, p.w / 2, 0));
    ctx.strokeStyle = '#c9b8ff'; ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.fillStyle = '#c9b8ff'; ctx.strokeStyle = '#000'; ctx.beginPath(); ctx.arc(hx, hy, 6, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  if (cal.on) { // the two points and the line between them
    const P = cal.pts.map(([u, v]) => W2S(...picToWorld(p, u, v)));
    ctx.save(); ctx.strokeStyle = '#ffd400'; ctx.fillStyle = '#ffd400'; ctx.lineWidth = 2;
    if (P.length === 2) { ctx.beginPath(); ctx.moveTo(...P[0]); ctx.lineTo(...P[1]); ctx.stroke(); }
    P.forEach(([x, y], i) => { ctx.beginPath(); ctx.arc(x, y, 5, 0, 2 * Math.PI); ctx.fill(); ctx.strokeStyle = '#000'; ctx.lineWidth = 1; ctx.stroke(); ctx.fillStyle = '#fff'; ctx.font = 'bold 12px system-ui'; ctx.fillText(String(i + 1), x + 8, y - 8); ctx.fillStyle = '#ffd400'; ctx.strokeStyle = '#ffd400'; ctx.lineWidth = 2; });
    ctx.restore();
  }
}

// A marker at its real footprint: landmark = circle, building = turned square, animals = one circle per animal,
// tree = a solid canopy, clump = a dashed circle with a few trees
function drawMarker(m) {
  const info = markerInfo(m, biomeId), col = PAL[ROLES[m.role].colour] ?? '#fff', k = view.s;
  const [x, y] = W2S(m.x, m.z), circle = (cx, cy, r) => { ctx.beginPath(); ctx.arc(cx, cy, Math.max(2.5, r), 0, 2 * Math.PI); };
  ctx.lineWidth = 1.5; ctx.strokeStyle = '#000';
  if (m.role === 'animals') {
    for (const [dx, dz] of herdSpots(m.count ?? 1, info.unit)) { circle(x + dx * k, y + dz * k, info.unit * k); ctx.fillStyle = col + 'cc'; ctx.fill(); ctx.stroke(); }
  } else if (m.role === 'building') {
    const a = info.unit * k * 0.85; ctx.save(); ctx.translate(x, y); ctx.rotate(-(m.turn ?? 0));
    ctx.fillStyle = col + 'cc'; ctx.fillRect(-a, -a, 2 * a, 2 * a); ctx.strokeRect(-a, -a, 2 * a, 2 * a); ctx.restore();
    circle(x, y, info.unit * k); ctx.setLineDash([3, 3]); ctx.stroke(); ctx.setLineDash([]);
  } else if (m.role === 'tree') {
    circle(x, y, info.unit * k); ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = PAL.leafLow; ctx.stroke();
  } else if (m.role === 'clump') {
    circle(x, y, info.radius * k); ctx.fillStyle = col + '55'; ctx.fill(); ctx.setLineDash([5, 4]); ctx.strokeStyle = col; ctx.stroke(); ctx.setLineDash([]);
    for (let i = 0; i < 6; i++) { const a = i * 1.05, d = info.radius * (0.35 + 0.3 * (i % 2)); circle(x + Math.cos(a) * d * k, y + Math.sin(a) * d * k, info.radius * 0.22 * k); ctx.fillStyle = col; ctx.fill(); }
  } else { circle(x, y, info.unit * k); ctx.fillStyle = col + 'cc'; ctx.fill(); ctx.stroke(); }
  ctx.fillStyle = '#fff'; ctx.font = '11px system-ui';
  const label = `${ROLES[m.role].label}: ${m.piece ?? (info.noPiece ? 'designer picks (none in set)' : 'designer picks')}`;
  ctx.fillText(label, x + Math.max(8, info.radius * k * 0.7), y - 6);
}
// Reach: numbered spots, and for the last one a ring per club (carry), the faint roll band, and the curve cone
function drawReach() {
  if (!vis('reach') || !reach.chain.length) return;
  ctx.save();
  const ch = reach.chain;
  ctx.strokeStyle = '#ffffffb0'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 4]); ctx.beginPath();
  ch.forEach((c, i) => { const [x, y] = W2S(c.x, c.z); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke(); ctx.setLineDash([]);
  const last = ch[ch.length - 1], [sx, sy] = W2S(last.x, last.z), R = reachFor(last.lie, reachClubs()), a = aimAngle(sk, [last.x, last.z]);
  const one = reach.club !== 'all', labels = [];
  for (const r of [...R.rings].reverse()) {
    const rc = r.carry * view.s, rb = r.band * view.s, st = (r.start * Math.PI) / 180;
    // the curve cone: the ball may start out this far left / right of the aim line
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.arc(sx, sy, rc, a - st, a + st); ctx.closePath();
    ctx.fillStyle = one ? 'rgba(255,194,26,.30)' : 'rgba(255,194,26,.07)'; ctx.fill();
    // the roll band
    ctx.beginPath(); ctx.arc(sx, sy, rb, 0, 2 * Math.PI); ctx.arc(sx, sy, rc, 0, 2 * Math.PI, true);
    ctx.fillStyle = 'rgba(255,255,255,.06)'; ctx.fill('evenodd');
    ctx.beginPath(); ctx.arc(sx, sy, rc, 0, 2 * Math.PI); ctx.strokeStyle = r === R.rings[0] ? '#ffffffe0' : '#ffffffb0'; ctx.lineWidth = 1.5; ctx.stroke();
    // each ring's label sits on its own angle (CS1c, QA #169) so neighbouring labels do not pile up at the top
    const ang = (ringLabelAngle(R.rings.indexOf(r)) * Math.PI) / 180;
    labels.push([r.label, sx + rc * Math.cos(ang), sy + rc * Math.sin(ang)]);
  }
  ctx.font = 'bold 12px system-ui'; ctx.textBaseline = 'middle';
  for (const [text, lx, ly] of labels) {
    const t = ctx.measureText(text).width;
    ctx.fillStyle = '#000d'; ctx.fillRect(lx - t / 2 - 4, ly - 8, t + 8, 16);
    ctx.strokeStyle = '#ffffffb0'; ctx.lineWidth = 1; ctx.strokeRect(lx - t / 2 - 4, ly - 8, t + 8, 16);
    ctx.fillStyle = '#fff'; ctx.fillText(text, lx - t / 2, ly + 0.5);
  }
  ctx.textBaseline = 'alphabetic';
  if (!R.shot) { ctx.fillStyle = '#ff8a3a'; ctx.font = 'bold 12px system-ui'; ctx.fillText(`${R.name}: no shot from here`, sx + 14, sy + 4); }
  ch.forEach((c, i) => {
    const [x, y] = W2S(c.x, c.z);
    ctx.beginPath(); ctx.arc(x, y, 9, 0, 2 * Math.PI); ctx.fillStyle = '#1a241d'; ctx.fill(); ctx.strokeStyle = '#ffc21a'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 11px system-ui'; ctx.fillText(String(i + 1), x - 3, y + 4);
  });
  ctx.restore();
}

// ---- the hole's own surfaces, painted faintly underneath ----
const surfColours = () => ({ fairway: PAL.fairwayA, green: PAL.greenA, fringe: PAL.fringe, rough: PAL.rough, deepRough: PAL.deepRough, sand: PAL.sand, water: PAL.water, tee: PAL.tee, rock: PAL.rock, ob: null });
function paintBackground(hole) {
  const m = hole.map, step = 1;
  const w = Math.ceil((m.x1 - m.x0) / step), h = Math.ceil((m.z1 - m.z0) / step);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'), img = g.createImageData(w, h);
  const rgb = {};
  for (const [k, v] of Object.entries(surfColours())) if (v) rgb[k] = [1, 3, 5].map(o => parseInt(v.slice(o, o + 2), 16));
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const col = rgb[hole.surfaceAt(m.x0 + (i + 0.5) * step, m.z0 + (j + 0.5) * step)];
    if (!col) continue;
    const o = (j * w + i) * 4;
    img.data[o] = col[0]; img.data[o + 1] = col[1]; img.data[o + 2] = col[2]; img.data[o + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return { canvas: c, x0: m.x0, z0: m.z0, w, h, step };
}

function repaintBg() { bg = sk.meta.hole && HOLES[sk.meta.hole] ? paintBackground(HOLES[sk.meta.hole]) : null; }
// a small text box where the owner clicked (replaces the browser pop-up): Enter or click away saves, Esc cancels
function askText(px, py, label, initial, done) {
  $('ask')?.remove();
  const box = document.createElement('div'); box.id = 'ask';
  box.style.left = Math.max(4, Math.min(px, cv.clientWidth - 230)) + 'px'; box.style.top = Math.max(4, py - 30) + 'px';
  const inp = document.createElement('input'); inp.placeholder = label; inp.value = initial; inp.maxLength = 120;
  box.append(inp); $('wrap').append(box);
  let over = false;
  const end = ok => { if (over) return; over = true; const v = inp.value.trim(); box.remove(); if (ok) done(v); };
  inp.onkeydown = e => { if (e.key === 'Enter') end(true); else if (e.key === 'Escape') end(false); e.stopPropagation(); };
  inp.onblur = () => end(true);
  setTimeout(() => inp.focus(), 0);
}

// ---- open / new / import / export ----
async function openHole(id) {
  try {
    const next = await loadHoleSketch(id, HOLES_URL, {
      readText: async u => { const r = await fetch(u); if (!r.ok) throw new Error(`${u}: ${r.status}`); return r.text(); },
      moduleUrl: src => URL.createObjectURL(new Blob([src], { type: 'text/javascript' })),
    });
    change(); sk = carryPicture(next); sel = null; draft = null; reach.chain = [];
    syncBiome();
    fit(); saved();
    toast(`Opened ${id}`);
  } catch (err) { console.error(err); toast(`Could not open ${id}: ${err.message}`); }
}
function exportText() { return JSON.stringify(toFile(sk), null, 1).replace(/\[\s+(-?[\d.]+),\s+(-?[\d.]+)\s+\]/g, '[$1, $2]'); }
function fileName() { return `sketch-${sk.meta.hole ?? 'new'}.json`; }
$('copyBtn').onclick = async () => {
  try { await navigator.clipboard.writeText(exportText()); toast('Sketch copied: paste it to the course designer'); }
  catch { toast('The browser did not allow copying: use Download .json'); }
};
$('dlBtn').onclick = () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([exportText()], { type: 'application/json' }));
  a.download = fileName(); a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
$('impBtn').onclick = () => $('impFile').click();
$('impFile').onchange = async e => {
  const f = e.target.files[0]; e.target.value = '';
  if (!f) return;
  try {
    const { sketch: next, warnings } = readSketchFile(JSON.parse(await f.text()));
    change(); sk = carryPicture(next); sel = null; reach.chain = [];
    syncBiome();
    fit(); saved(); toast(`Loaded ${f.name}${warnings.length ? ` (trimmed: ${warnings.slice(0, 3).join('; ')}${warnings.length > 3 ? '; …' : ''})` : ''}`);
  } catch (err) { toast(`Could not load ${f.name}: ${err.message}`); }
};
$('newBtn').onclick = () => { change(); const had = sk.picture; sk = newSketch(); sk.meta.biome = biomeId; if (had) sk.picture = had; sel = null; reach.chain = []; syncBiome(); fit(); saved(); };
$('picFile').onchange = e => { const f = e.target.files[0]; e.target.value = ''; loadPicture(f); };
$('undoBtn').onclick = () => undoRedo(undo, redo);
$('redoBtn').onclick = () => undoRedo(redo, undo);
const biomeSel = $('biomeSel');
for (const id of realBiomes()) { const o = document.createElement('option'); o.value = id; o.textContent = BIOMES[id].name ?? id; biomeSel.append(o); }
biomeSel.onchange = () => { change(); sk.meta.biome = biomeSel.value; sel = null; syncBiome(); saved(); };
const holeSel = $('holeSel');
for (const h of [...MDW, ...MTN]) {
  const o = document.createElement('option'); o.value = h.id; o.textContent = `${h.id}  ${h.name}`; holeSel.append(o);
}
holeSel.onchange = () => { if (holeSel.value) openHole(holeSel.value); holeSel.value = ''; };

let toastT = 0;
function toast(t) { const m = $('msg'); m.textContent = t; m.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => m.classList.remove('show'), 2600); }

// ---- start ----
try {
  const s = localStorage.getItem(STORE);
  if (s) sk = restoreSketch(JSON.parse(s)); // keeps the picture's placement (not in the file format)
} catch { sk = newSketch(); }
biomeId = biomeOf(sk); PAL = palette(biomeId); $('biomeSel').value = biomeId;
repaintBg();
const q = new URLSearchParams(location.search).get('hole');
buildTools(); addEventListener('resize', resize); resize(); fit(); side(); foot(); draw();
if (q) openHole(q);
window.__sketch = { get sketch() { return sk; }, get picImg() { return picImg; }, loadPicture, trace, cal, get view() { return view; }, get reach() { return reach; }, get sel() { return sel; }, toFile: () => toFile(sk), openHole, setTool };
