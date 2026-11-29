// CS1: the course sketch tool's page (canvas, mouse, keyboard). All logic that can run without the DOM is in
// sketch-core.js (tested). Never part of the game: it only reads the hole files and the Meadow set.
import { KINDS, newSketch, rounded, shapeArea, holeLengths, nearestEdge, toFile, fromFile, canonical, TREE_CANOPY, polyLength } from './sketch-core.js';
import { loadHoleSketch } from './hole-load.js';
import { HOLES, MDW, MTN } from '../../src/holes/sets.js';
import meadow from '../../src/biomes/meadow-day.js';

const PAL = meadow.palette;
const STORE = 'pocket-links-sketch-v1';
const HOLES_URL = new URL('../../src/holes/', import.meta.url).href;
const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
const $ = id => document.getElementById(id);

// ---- state ----
let sk = newSketch();
let view = { s: 2, ox: 0, oy: 0 }; // px per m; screen = o + world * s (z grows down the screen: the tee at the bottom)
let tool = 'select', draft = null, sel = null, drag = null, cursor = null, spaceDown = false;
let undo = [], redo = [], bg = null;

const colour = k => PAL[KINDS[k]?.colour] ?? '#888';
const W2S = (x, z) => [view.ox + x * view.s, view.oy + z * view.s];
const S2W = (px, py) => [(px - view.ox) / view.s, (py - view.oy) / view.s];
const snap = v => Math.round(v * 2) / 2; // points sit on a 0.5 m grid

// ---- tools ----
const PROPS = meadow.bigProps ?? []; // the pieces the Meadow set offers (read from the set)
const FENCE_ID = meadow.fences?.[0] ?? 'railFence';
const TOOLS = [
  ['Edit', [['select', 'Select / move', null, 'V']]],
  ['Shapes', Object.keys(KINDS).map(k => [k, KINDS[k].label, colour(k)])],
  ['Points', [['tee', 'Tee (move it)', PAL.tee], ['cup', 'Cup', PAL.accent], ['tree', 'Tree (oak)', PAL.leaf], ...PROPS.map(id => [`prop:${id}`, id[0].toUpperCase() + id.slice(1), PAL.propSnow])]],
  ['Height notes', [['note', 'Note pin', '#fff'], ['arrow', 'Slope arrow (high → low)', '#ff8a3a']]],
];
function buildTools() {
  const nav = $('tools');
  nav.innerHTML = '';
  for (const [title, list] of TOOLS) {
    const h = document.createElement('h4'); h.textContent = title; nav.append(h);
    for (const [id, label, col, key] of list) {
      const b = document.createElement('button');
      b.className = 'tool' + (tool === id ? ' on' : '');
      b.innerHTML = `<span class="sw" style="background:${col ?? 'transparent'}"></span>${label}${key ? `<span class="key">${key}</span>` : ''}`;
      b.onclick = () => setTool(id);
      nav.append(b);
    }
  }
  const help = document.createElement('div');
  help.className = 'help';
  help.innerHTML = `<h4>How</h4>Shape pens: click to add points. <kbd>Enter</kbd> or double-click finishes, <kbd>Esc</kbd> cancels, <kbd>Backspace</kbd> removes the last point.<br><br>
    Select: drag a point to move it, <kbd>Alt</kbd>+click (or double-click) an edge to add a point, <kbd>Del</kbd> deletes the point (or the whole thing).<br><br>
    Pan: drag empty space, middle mouse or <kbd>Space</kbd>+drag. Zoom: wheel.<br><br><kbd>Ctrl+Z</kbd> undo, <kbd>Ctrl+Y</kbd> redo. Saved in this browser automatically.`;
  nav.append(help);
}
function setTool(id) {
  if (draft) finishDraft();
  tool = id;
  buildTools(); draw();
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
  sel = null; draft = null; saved();
}

// ---- drawing a new shape ----
function finishDraft() {
  const d = draft; draft = null;
  if (!d) return;
  const need = KINDS[d.kind].closed ? 3 : 2;
  if (d.pts.length < need) { toast(`${KINDS[d.kind].label}: needs at least ${need} points`); draw(); return; }
  change();
  if (KINDS[d.kind].single) {
    const old = sk.shapes.findIndex(s => s.kind === d.kind);
    if (old >= 0) { sk.shapes.splice(old, 1); toast(`Replaced the old ${KINDS[d.kind].label.toLowerCase()} (one per hole)`); }
  }
  const sh = { kind: d.kind, pts: d.pts };
  if (d.kind === 'fence') sh.id = FENCE_ID;
  sk.shapes.push(sh);
  sel = { type: 'shape', i: sk.shapes.length - 1 };
  saved();
}

// ---- hit tests (screen px) ----
const HIT = 9;
function near(px, py, x, z, r = HIT) { const [sx, sy] = W2S(x, z); return Math.hypot(sx - px, sy - py) <= r; }
function inside(poly, x, z) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, az] = poly[j], [bx, bz] = poly[i];
    if ((az > z) !== (bz > z) && x < ax + (z - az) / (bz - az) * (bx - ax)) c = !c;
  }
  return c;
}
function hitTest(px, py) {
  const [x, z] = S2W(px, py);
  // the selected shape's points first
  if (sel?.type === 'shape') {
    const s = sk.shapes[sel.i];
    for (let k = 0; k < s.pts.length; k++) if (near(px, py, s.pts[k][0], s.pts[k][1])) return { type: 'shape', i: sel.i, pt: k };
  }
  if (near(px, py, ...sk.tee)) return { type: 'tee' };
  if (sk.cup && near(px, py, ...sk.cup)) return { type: 'cup' };
  for (let i = sk.arrows.length - 1; i >= 0; i--) {
    if (near(px, py, ...sk.arrows[i].to)) return { type: 'arrow', i, end: 'to' };
    if (near(px, py, ...sk.arrows[i].from)) return { type: 'arrow', i, end: 'from' };
  }
  for (let i = sk.notes.length - 1; i >= 0; i--) if (near(px, py, sk.notes[i].x, sk.notes[i].z, 11)) return { type: 'note', i };
  for (let i = sk.props.length - 1; i >= 0; i--) if (near(px, py, sk.props[i].x, sk.props[i].z, 11)) return { type: 'prop', i };
  for (let i = sk.trees.length - 1; i >= 0; i--) {
    const t = sk.trees[i];
    if (near(px, py, t.x, t.z, Math.max(HIT, TREE_CANOPY[t.kind ?? 'oak'] * t.s * view.s))) return { type: 'tree', i };
  }
  // any shape's raw points (so a point can be grabbed without selecting first), then lines, then the smallest area
  for (let i = sk.shapes.length - 1; i >= 0; i--) {
    const s = sk.shapes[i];
    for (let k = 0; k < s.pts.length; k++) if (near(px, py, s.pts[k][0], s.pts[k][1], 6)) return { type: 'shape', i, pt: k };
  }
  for (let i = sk.shapes.length - 1; i >= 0; i--) {
    const s = sk.shapes[i];
    if (!KINDS[s.kind].closed && nearestEdge(s.pts, x, z, false).d * view.s < HIT) return { type: 'shape', i };
  }
  let best = null, area = Infinity;
  sk.shapes.forEach((s, i) => {
    if (!KINDS[s.kind].closed) return;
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
  const o = h.type === 'tree' ? sk.trees[h.i] : h.type === 'prop' ? sk.props[h.i] : sk.notes[h.i];
  return [o.x, o.z];
}
function setPos(h, x, z) {
  if (h.type === 'tee') sk.tee = [x, z];
  else if (h.type === 'cup') sk.cup = [x, z];
  else if (h.type === 'arrow') sk.arrows[h.i][h.end] = [x, z];
  else if (h.type === 'shape') { const s = sk.shapes[h.i]; s.pts[h.pt] = [x, z]; delete s.blob; }
  else { const o = h.type === 'tree' ? sk.trees[h.i] : h.type === 'prop' ? sk.props[h.i] : sk.notes[h.i]; o.x = x; o.z = z; }
}

// ---- mouse ----
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('mousedown', e => {
  const r = cv.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
  const [wx, wz] = S2W(px, py), x = snap(wx), z = snap(wz);
  if (e.button === 1 || spaceDown) { drag = { pan: true, px, py, ox: view.ox, oy: view.oy }; return; }
  if (e.button !== 0) return;
  if (KINDS[tool]) {
    if (!draft) draft = { kind: tool, pts: [] };
    const first = draft.pts[0];
    // a click on the first point closes the outline
    if (first && draft.pts.length >= 3 && KINDS[tool].closed && near(px, py, first[0], first[1])) { finishDraft(); return; }
    if (e.detail >= 2) { finishDraft(); return; }
    draft.pts.push([x, z]); draw(); return;
  }
  if (tool === 'tee' || tool === 'cup') { change(); sk[tool] = [x, z]; sel = { type: tool }; saved(); return; }
  if (tool === 'tree') { change(); sk.trees.push({ x, z, s: 1.2, kind: 'oak' }); sel = { type: 'tree', i: sk.trees.length - 1 }; saved(); return; }
  if (tool.startsWith('prop:')) {
    const id = tool.slice(5);
    change(); sk.props.push({ id, x, z, turn: 0, scale: 1 }); sel = { type: 'prop', i: sk.props.length - 1 }; saved(); return;
  }
  if (tool === 'note') {
    const text = prompt('Note for the course designer (e.g. "green tilts down-left"):');
    if (text) { change(); sk.notes.push({ x, z, text }); sel = { type: 'note', i: sk.notes.length - 1 }; saved(); }
    return;
  }
  if (tool === 'arrow') { drag = { arrow: { from: [x, z], to: [x, z] } }; return; }
  // select tool
  const h = hitTest(px, py);
  if ((e.altKey || e.detail >= 2) && sel?.type === 'shape' && !(h && h.pt != null)) {
    const s = sk.shapes[sel.i], ne = nearestEdge(s.pts, wx, wz, KINDS[s.kind].closed);
    if (ne.index > 0 && ne.d * view.s < 14) {
      change(); s.pts.splice(ne.index, 0, [x, z]); delete s.blob;
      sel = { type: 'shape', i: sel.i, pt: ne.index };
      drag = { hit: sel, moved: true }; saved(); return;
    }
  }
  if (!h) { sel = null; drag = { pan: true, px, py, ox: view.ox, oy: view.oy }; side(); draw(); return; }
  sel = h;
  // a shape's body (no point) is selected but not moved: points move one by one
  drag = h.type === 'shape' && h.pt == null ? null : { hit: h, moved: false, px, py };
  side(); draw();
});
addEventListener('mousemove', e => {
  const r = cv.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
  cursor = S2W(px, py);
  if (drag?.pan) { view.ox = drag.ox + px - drag.px; view.oy = drag.oy + py - drag.py; }
  else if (drag?.arrow) drag.arrow.to = [snap(cursor[0]), snap(cursor[1])];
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
    if (Math.hypot(a.to[0] - a.from[0], a.to[1] - a.from[1]) >= 2) {
      const d = prompt('Drop from the high end to the low end, in metres (leave empty if you don\'t know):', '');
      change();
      sk.arrows.push({ ...a, ...(d && Number.isFinite(+d) ? { drop: +d } : {}) });
      sel = { type: 'arrow', i: sk.arrows.length - 1 };
    }
    drag = null; saved(); return;
  }
  if (drag?.hit && drag.moved) saved();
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
  if (e.key === 'Escape') { draft = null; sel = null; side(); draw(); return; }
  if (e.key === 'Backspace' && draft) { draft.pts.pop(); if (!draft.pts.length) draft = null; draw(); return; }
  if ((e.key === 'Delete' || e.key === 'Backspace') && sel) { e.preventDefault(); deleteSel(); return; }
  if (k === 'v') setTool('select');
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
  else ({ tree: sk.trees, prop: sk.props, note: sk.notes, arrow: sk.arrows })[s.type].splice(s.i, 1);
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
function side() {
  const el = $('side');
  el.innerHTML = '';
  const add = html => { const d = document.createElement('div'); d.className = 'help'; d.innerHTML = html; el.append(d); return d; };
  const h = document.createElement('h4'); h.textContent = 'Selected'; el.append(h);
  if (!sel) add('Nothing. Click a shape, a point or a pin with Select (V).');
  else if (sel.type === 'shape') {
    const s = sk.shapes[sel.i];
    add(`<b>${KINDS[s.kind].label}</b><br>${s.pts.length} points${sel.pt != null ? ` (point ${sel.pt + 1}: ${s.pts[sel.pt].join(', ')})` : ''}` +
      (KINDS[s.kind].closed ? `<br>Area ${Math.round(shapeArea(s)).toLocaleString()} m²` : `<br>Length ${Math.round(polyLength(s.pts))} m`) +
      (s.blob ? '<br><i>The hole\'s exact blob; moving a point turns it into an outline.</i>' : '') +
      (s.from === 'strip' ? '<br><i>Approximate outline of a centre line in the hole file.</i>' : ''));
    if (s.kind === 'fence') el.append(field('Fence piece', s.id, v => { s.id = v; }, 'text'));
  } else if (sel.type === 'tree') {
    const t = sk.trees[sel.i];
    add(`<b>Tree (${t.kind})</b> at ${t.x}, ${t.z}`);
    el.append(field('Size (1 = canopy ' + TREE_CANOPY[t.kind] + ' m radius)', t.s, v => { t.s = v ?? 1; }));
  } else if (sel.type === 'prop') {
    const p = sk.props[sel.i];
    add(`<b>${p.id}</b> at ${p.x}, ${p.z}`);
    el.append(field('Turn (radians, 0 = faces the tee)', p.turn, v => { p.turn = v ?? 0; }));
    el.append(field('Scale', p.scale, v => { p.scale = v ?? 1; }));
  } else if (sel.type === 'note') {
    const n = sk.notes[sel.i];
    el.append(field('Note text', n.text, v => { n.text = v; }, 'textarea'));
  } else if (sel.type === 'arrow') {
    const a = sk.arrows[sel.i];
    add(`<b>Slope arrow</b> high ${a.from.join(', ')} → low ${a.to.join(', ')}`);
    el.append(field('Drop (m, optional)', a.drop, v => { if (v == null) delete a.drop; else a.drop = v; }));
  } else add(`<b>${sel.type === 'tee' ? 'Tee' : 'Cup'}</b> at ${(sel.type === 'tee' ? sk.tee : sk.cup).join(', ')}` +
    (sel.type === 'tee' ? '<br><i>The kit puts the tee at (0, 0) by convention; another spot works, but the tournament tee props (TEE_DRESS) assume (0, 0).</i>' : ''));
  // the hole at a glance
  const h2 = document.createElement('h4'); h2.textContent = 'Hole'; el.append(h2);
  const L = holeLengths(sk), m = sk.meta;
  const count = k => sk.shapes.filter(s => s.kind === k).length;
  add((m.hole ? `From <b>${m.hole}</b> (${m.name ?? ''}, par ${m.par ?? '?'})<br>` : 'A new sketch<br>') +
    (L ? `Tee → cup: <b>${Math.round(L.straight)} m</b> straight` + (L.along ? `, <b>${Math.round(L.along)} m</b> along the play line` : '') : 'No cup yet') +
    `<br>Fairways ${count('fairway')}, bunkers ${count('bunker')}, water ${count('water')}, deep rough ${count('deep')}, trees ${sk.trees.length}, props ${sk.props.length}, notes ${sk.notes.length + sk.arrows.length}` +
    (m.skipped && Object.keys(m.skipped).length ? `<br><i>Not shown (not sketch shapes): ${Object.keys(m.skipped).join(', ')}.</i>` : ''));
  const list = document.createElement('div'); list.className = 'help';
  list.innerHTML = '<h4>Areas</h4>' + sk.shapes.map((s, i) => KINDS[s.kind].closed
    ? `<div data-i="${i}" style="cursor:pointer"><span class="sw" style="display:inline-block;vertical-align:-2px;background:${colour(s.kind)}"></span> ${KINDS[s.kind].label}: ${Math.round(shapeArea(s)).toLocaleString()} m²</div>` : '').join('');
  list.onclick = e => { const d = e.target.closest('[data-i]'); if (d) { sel = { type: 'shape', i: +d.dataset.i }; side(); draw(); } };
  el.append(list);
}
function foot() {
  const L = holeLengths(sk);
  const c = cursor ? `x <b>${cursor[0].toFixed(1)}</b> z <b>${cursor[1].toFixed(1)}</b> m · from tee <b>${Math.round(Math.hypot(cursor[0] - sk.tee[0], cursor[1] - sk.tee[1]))}</b> m` : '';
  $('foot').innerHTML = `<span>${c}</span><span>${L ? `Tee → cup <b>${Math.round(L.straight)} m</b>${L.along ? ` · play line <b>${Math.round(L.along)} m</b>` : ''}` : 'No cup'}</span>` +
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
  const pts = [sk.tee, ...(sk.cup ? [sk.cup] : []), ...sk.shapes.flatMap(s => s.pts), ...sk.props.map(p => [p.x, p.z]), ...sk.trees.map(t => [t.x, t.z])];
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
const ORDER = ['land', 'open', 'deep', 'fairway', 'water', 'bunker', 'green', 'fence', 'play'];
function draw() {
  const w = cv.clientWidth, h = cv.clientHeight;
  ctx.fillStyle = PAL.farGround ?? '#223';
  ctx.fillRect(0, 0, w, h);
  if (bg && $('bgChk').checked) {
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
    path(rounded(s), K.closed);
    if (K.closed) {
      ctx.fillStyle = col + (s.kind === 'land' ? 'cc' : s.kind === 'open' ? '40' : 'e6'); ctx.fill();
      ctx.strokeStyle = s.kind === 'open' ? col : '#00000055'; ctx.lineWidth = s.kind === 'open' ? 2 : 1;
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
  // trees, props
  for (const t of sk.trees) {
    const [x, y] = W2S(t.x, t.z);
    ctx.beginPath(); ctx.arc(x, y, Math.max(3, TREE_CANOPY[t.kind ?? 'oak'] * t.s * view.s), 0, 2 * Math.PI);
    ctx.fillStyle = PAL.leaf; ctx.fill(); ctx.strokeStyle = PAL.leafLow; ctx.lineWidth = 1.5; ctx.stroke();
  }
  for (const p of sk.props) {
    const [x, y] = W2S(p.x, p.z);
    ctx.fillStyle = p.id === 'cow' ? '#fff' : PAL.roof; ctx.strokeStyle = '#000'; ctx.lineWidth = 1;
    ctx.beginPath(); p.id === 'cow' ? ctx.ellipse(x, y, 6, 4, -(p.turn ?? 0), 0, 2 * Math.PI) : ctx.rect(x - 6, y - 6, 12, 12);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.fillText(p.id, x + 8, y + 4);
  }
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
  const arrows = drag?.arrow ? [...sk.arrows, drag.arrow] : sk.arrows;
  for (const a of arrows) {
    const [ax, ay] = W2S(...a.from), [bx, by] = W2S(...a.to), ang = Math.atan2(by - ay, bx - ax);
    ctx.strokeStyle = '#ff8a3a'; ctx.fillStyle = '#ff8a3a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx - 12 * Math.cos(ang - 0.45), by - 12 * Math.sin(ang - 0.45)); ctx.lineTo(bx - 12 * Math.cos(ang + 0.45), by - 12 * Math.sin(ang + 0.45)); ctx.fill();
    ctx.beginPath(); ctx.arc(ax, ay, 4, 0, 2 * Math.PI); ctx.fill();
    if (a.drop != null) { ctx.fillStyle = '#fff'; ctx.fillText(`↓ ${a.drop} m`, (ax + bx) / 2 + 6, (ay + by) / 2); }
  }
  for (const n of sk.notes) {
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
      ctx.fillRect(x - 4, y - 4, 8, 8); ctx.strokeRect(x - 4, y - 4, 8, 8);
    });
  };
  if (sel?.type === 'shape' && sk.shapes[sel.i]) {
    const s = sk.shapes[sel.i];
    ctx.strokeStyle = PAL.subAccent; ctx.lineWidth = 2.5; path(rounded(s), KINDS[s.kind].closed); ctx.stroke();
    handles(s.pts, KINDS[s.kind].closed, sel.pt);
  } else if (sel) {
    const [x, y] = W2S(...posOf(sel));
    ctx.strokeStyle = PAL.subAccent; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y, 12, 0, 2 * Math.PI); ctx.stroke();
  }
  if (draft) {
    const K = KINDS[draft.kind], pts = cursor ? [...draft.pts, [snap(cursor[0]), snap(cursor[1])]] : draft.pts;
    if (K.closed && pts.length >= 3) { path(rounded({ kind: draft.kind, pts }), true); ctx.fillStyle = colour(draft.kind) + '99'; ctx.fill(); }
    ctx.strokeStyle = colour(draft.kind); handles(pts, K.closed);
  }
}

// ---- the hole's own surfaces, painted faintly underneath ----
const SURF = { fairway: PAL.fairwayA, green: PAL.greenA, fringe: PAL.fringe, rough: PAL.rough, deepRough: PAL.deepRough, sand: PAL.sand, water: PAL.water, tee: PAL.tee, rock: PAL.rock, ob: null };
function paintBackground(hole) {
  const m = hole.map, step = 1;
  const w = Math.ceil((m.x1 - m.x0) / step), h = Math.ceil((m.z1 - m.z0) / step);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'), img = g.createImageData(w, h);
  const rgb = {};
  for (const [k, v] of Object.entries(SURF)) if (v) rgb[k] = [1, 3, 5].map(o => parseInt(v.slice(o, o + 2), 16));
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const col = rgb[hole.surfaceAt(m.x0 + (i + 0.5) * step, m.z0 + (j + 0.5) * step)];
    if (!col) continue;
    const o = (j * w + i) * 4;
    img.data[o] = col[0]; img.data[o + 1] = col[1]; img.data[o + 2] = col[2]; img.data[o + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return { canvas: c, x0: m.x0, z0: m.z0, w, h, step };
}

// ---- open / new / import / export ----
async function openHole(id) {
  try {
    const next = await loadHoleSketch(id, HOLES_URL, {
      readText: async u => { const r = await fetch(u); if (!r.ok) throw new Error(`${u}: ${r.status}`); return r.text(); },
      moduleUrl: src => URL.createObjectURL(new Blob([src], { type: 'text/javascript' })),
    });
    change(); sk = next; sel = null; draft = null;
    bg = HOLES[id] ? paintBackground(HOLES[id]) : null;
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
    const next = fromFile(JSON.parse(await f.text()));
    change(); sk = next; sel = null;
    bg = sk.meta.hole && HOLES[sk.meta.hole] ? paintBackground(HOLES[sk.meta.hole]) : null;
    fit(); saved(); toast(`Loaded ${f.name}`);
  } catch (err) { toast(`Could not load ${f.name}: ${err.message}`); }
};
$('newBtn').onclick = () => { change(); sk = newSketch(); bg = null; sel = null; fit(); saved(); };
$('undoBtn').onclick = () => undoRedo(undo, redo);
$('redoBtn').onclick = () => undoRedo(redo, undo);
$('bgChk').onchange = draw;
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
  if (s) sk = canonical(JSON.parse(s));
} catch { sk = newSketch(); }
if (sk.meta.hole && HOLES[sk.meta.hole]) bg = paintBackground(HOLES[sk.meta.hole]);
const q = new URLSearchParams(location.search).get('hole');
buildTools(); addEventListener('resize', resize); resize(); fit(); side(); foot(); draw();
if (q) openHole(q);
window.__sketch = { get sketch() { return sk; }, get view() { return view; }, toFile: () => toFile(sk), openHole };
