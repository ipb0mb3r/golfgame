// SND1 phase 1: sound comparison. Per sound: the game's current file (assets/sounds/) and 3 new CC0
// candidates (candidates/<id>/<a|b|c>.ogg + .mp3, credits in candidates/CREDITS.md). Tool only: no game code.
// Export (for a headless check): SOUNDS.
const CUR = '../../assets/sounds/';
const CAND = 'candidates/';
const TYPES = [['ogg', 'audio/ogg; codecs="vorbis"'], ['mp3', 'audio/mpeg']];

// current: the game's file for this id now (null = new sound, nothing in the game yet); gain: how loud the
// game plays it today relative to 1 (the putt reuses hit-good, quieter). loop: ambience, played as a loop.
export const SOUNDS = [
  { id: 'hit-good', title: 'Club hits the ball (good shot)', current: 'hit-good',
    c: { a: 'Warm wooden "tock"', b: 'Rounder thwack, a bit deeper', c: 'Short dry wood knock' } },
  { id: 'hit-perfect', title: 'Club hits the ball (perfect shot)', current: 'hit-perfect',
    c: { a: 'Wooden tock + a soft bell ring', b: 'Brighter, longer crack (no bell)', c: 'Wood knock + a little chime' } },
  { id: 'putt-tap', title: 'Putt (softer tap, new)', current: 'hit-good', gain: 0.5,
    c: { a: 'Ping-pong style tock, softened', b: 'Tiny soft "tup"', c: 'Low clicky tap (a game chip set down)' } },
  { id: 'swing', title: 'Swing whoosh (new)', current: null,
    c: { a: 'Short stick swish', b: 'Light airy whoosh', c: 'Longer wind whoosh' } },
  { id: 'land-grass', title: 'Ball lands on grass', current: 'land-grass',
    c: { a: 'Soft dull thump', b: 'Low muffled thud', c: 'Thump with a leafy rustle' } },
  { id: 'land-sand', title: 'Ball lands in sand', current: 'land-sand',
    c: { a: 'Soft sand crunch (a footstep in sand)', b: 'Grainy gravel crunch, softened', c: 'Short gritty step' } },
  { id: 'cup', title: 'Ball drops in the cup', current: 'cup',
    c: { a: 'Quick rattle then still', b: 'Lower, longer rattle', c: 'Clink + plop' } },
  { id: 'lip-out', title: 'Lip-out: ball rattles the cup and stays out (new)', current: null,
    c: { a: 'Rattle that rolls around', b: 'Short bright rattle', c: 'Tiny double clink' } },
  { id: 'splash', title: 'Splash in water', current: 'splash',
    c: { a: 'Real splash, medium', b: 'Heavier, deeper splash', c: 'Small quick "plunk"' } },
  { id: 'click', title: 'Menu button click', current: 'click',
    c: { a: 'Soft low click', b: 'Small tick', c: 'Crisp switch click' } },
  { id: 'amb-meadow', title: 'Background: meadow (birds, light wind, new)', current: null, loop: true,
    c: { a: 'Park recording: birds, far away', b: 'Birds and wind, fuller', c: 'Birdsong, closer and brighter' } },
  { id: 'amb-alpine', title: 'Background: mountain (wind, bell or birds, new)', current: null, loop: true,
    c: { a: 'Soft wind + a distant bell twice', b: 'Gusty outdoor wind + faint birds', c: 'Soft wind + faint birds' } },
  { id: 'amb-water', title: 'Background: holes with water (new)', current: null, loop: true,
    c: { a: 'Gentle river, far away', b: 'River waves, closer', c: 'Lapping water, close' } },
];
const AMB_GAIN = 2.5; // the loops are stored quiet; this lifts them so they can be judged on a phone speaker

let ctx = null, master = null, ext = 'mp3';
const getCtx = () => {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext; ctx = new AC();
    master = ctx.createGain(); master.gain.value = 1.6;
    const k = ctx.createDynamicsCompressor(); k.threshold.value = -2; k.knee.value = 0; k.ratio.value = 12;
    master.connect(k).connect(ctx.destination);
  }
  if (ctx.state !== 'running') ctx.resume();
  return ctx;
};
const pickExt = () => {
  const a = document.createElement('audio');
  for (const [e, mime] of TYPES) if (a.canPlayType && a.canPlayType(mime)) return e;
  return 'mp3';
};

const cache = new Map(); // url -> Promise<AudioBuffer|null>
const load = (url) => {
  if (!cache.has(url)) cache.set(url, (async () => {
    try {
      const r = await fetch(url); if (!r.ok) return null;
      const ab = await r.arrayBuffer();
      return await new Promise((ok, no) => getCtx().decodeAudioData(ab, ok, no)); // callback form: old Safari
    } catch { return null; }
  })());
  return cache.get(url);
};

let playing = null; // { src, btn } of the sound playing now (one at a time)
let tapId = 0; // a newer tap wins over a slower load
const stop = () => {
  tapId++;
  if (!playing) return;
  try { playing.src.stop(); } catch { /* already ended */ }
  playing.btn.classList.remove('on'); playing = null;
};
async function play(btn, url, gain, loop) {
  const wasMe = playing && playing.btn === btn;
  stop();
  if (wasMe && loop) return; // tapping a playing loop stops it
  const me = tapId, c = getCtx(), buf = await load(url);
  if (me !== tapId) return;
  if (!buf) { btn.disabled = true; btn.lastChild.textContent += ' (file missing)'; return; }
  const src = c.createBufferSource(), g = c.createGain();
  src.buffer = buf; src.loop = !!loop; g.gain.value = gain;
  src.connect(g).connect(master); src.start();
  btn.classList.add('on'); playing = { src, btn };
  src.onended = () => { if (playing && playing.src === src) { btn.classList.remove('on'); playing = null; } };
}

function build() {
  ext = pickExt();
  const rows = document.getElementById('rows');
  for (const s of SOUNDS) {
    const row = document.createElement('div'); row.className = 'row';
    const h = document.createElement('h2'); h.textContent = s.title; row.appendChild(h);
    const id = document.createElement('div'); id.className = 'id';
    id.textContent = `reply with: ${s.id} a / b / c / none` + (s.loop ? ' · loops until you tap it again' : '');
    row.appendChild(id);
    const grid = document.createElement('div'); grid.className = 'btns';
    const add = (label, cls, desc, url, gain) => {
      const b = document.createElement('button'); b.className = cls;
      const big = document.createElement('b'); big.textContent = label; b.appendChild(big);
      const small = document.createElement('span'); small.textContent = desc; b.appendChild(small);
      if (url) b.onclick = () => play(b, url, gain, s.loop); else b.disabled = true;
      grid.appendChild(b);
    };
    if (!s.current) add('Now', 'now', 'new: nothing in the game yet', null, 1);
    else add('Now', 'now', s.gain ? 'the good hit, quieter (what the putt plays today)' : 'today\'s sound in the game', `${CUR}${s.current}.${ext}`, s.gain || 1);
    for (const v of ['a', 'b', 'c']) add(v.toUpperCase(), 'cand', s.c[v], `${CAND}${s.id}/${v}.${ext}`, s.loop ? AMB_GAIN : 1);
    row.appendChild(grid);
    rows.appendChild(row);
  }
  document.getElementById('stop').onclick = stop;
  document.getElementById('status').textContent = `(Playing the .${ext} files.)`;
}
if (typeof document !== 'undefined') build();
