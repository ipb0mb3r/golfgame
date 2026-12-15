// SND0: sound comparison. A = recorded file in assets/sounds/, B = Web Audio synthesis.
// No game code is used. Exports (for the headless check): SOUNDS, synth.
const FILE_EXT = ['ogg', 'mp3']; // tried in order; iPhone Safari plays mp3
const BASE = '../../assets/sounds/';

let ctx = null;
const getCtx = () => {
  if (!ctx) { const AC = window.AudioContext || window.webkitAudioContext; ctx = new AC(); }
  if (ctx.state !== 'running') ctx.resume();
  return ctx;
};

// one master gain + limiter per context so loud layers don't clip
const masters = new WeakMap();
const out = (c) => {
  if (!masters.has(c)) {
    const g = c.createGain(); g.gain.value = 2.2;
    const k = c.createDynamicsCompressor(); k.threshold.value = -2; k.knee.value = 0; k.ratio.value = 12;
    g.connect(k).connect(c.destination); masters.set(c, g);
  }
  return masters.get(c);
};
// ---- synthesis helpers (all take the context, a start time and return nothing) ----
const noiseBuf = (c, dur) => {
  const b = c.createBuffer(1, Math.max(1, Math.ceil(c.sampleRate * dur)), c.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
};
const env = (c, t, peak, attack, decay) => {
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  return g;
};
// filtered noise burst
const noise = (c, t, { dur = 0.1, type = 'bandpass', f = 1000, q = 1, peak = 0.5, attack = 0.002, f2 = 0 }) => {
  const s = c.createBufferSource(); s.buffer = noiseBuf(c, dur + attack);
  const fl = c.createBiquadFilter(); fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f, t);
  if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
  const g = env(c, t, peak, attack, dur);
  s.connect(fl).connect(g).connect(out(c)); s.start(t); s.stop(t + dur + attack + 0.05);
};
// oscillator with pitch glide
const tone = (c, t, { type = 'sine', f = 440, f2 = 0, dur = 0.1, peak = 0.4, attack = 0.002 }) => {
  const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  const g = env(c, t, peak, attack, dur);
  o.connect(g).connect(out(c)); o.start(t); o.stop(t + dur + attack + 0.05);
};

export const synth = {
  hit(c, t) { // crisp thwack / tock
    noise(c, t, { dur: 0.05, type: 'highpass', f: 2500, peak: 0.5 });
    tone(c, t, { type: 'triangle', f: 900, f2: 300, dur: 0.07, peak: 0.6 });
    tone(c, t, { type: 'sine', f: 180, f2: 90, dur: 0.12, peak: 0.5 });
    noise(c, t, { dur: 0.09, f: 1800, q: 2, peak: 0.25 });
  },
  perfect(c, t) { // thwack + bright ring and a little sparkle
    synth.hit(c, t);
    tone(c, t, { type: 'sine', f: 1760, dur: 0.5, peak: 0.18, attack: 0.003 });
    tone(c, t, { type: 'sine', f: 2637, dur: 0.4, peak: 0.12, attack: 0.003 });
    [0.05, 0.1, 0.15, 0.2].forEach((d, i) => tone(c, t + d, { type: 'sine', f: 2093 * [1, 1.26, 1.5, 2][i], dur: 0.18, peak: 0.1 }));
  },
  grass(c, t) { // soft thud
    tone(c, t, { type: 'sine', f: 120, f2: 55, dur: 0.18, peak: 0.7, attack: 0.004 });
    noise(c, t, { dur: 0.12, type: 'lowpass', f: 700, f2: 250, peak: 0.45, attack: 0.004 });
  },
  sand(c, t) { // soft crunch: grainy noise, quick flutter
    noise(c, t, { dur: 0.22, type: 'bandpass', f: 3200, f2: 1200, q: 0.7, peak: 0.35, attack: 0.01 });
    for (let i = 0; i < 8; i++) noise(c, t + i * 0.022 + Math.random() * 0.01, { dur: 0.03, type: 'highpass', f: 2000 + Math.random() * 2500, peak: 0.12 });
    tone(c, t, { type: 'sine', f: 90, f2: 60, dur: 0.12, peak: 0.3 });
  },
  cup(c, t) { // rattle in the cup then a plop
    [0, 0.06, 0.115, 0.16].forEach((d, i) => {
      tone(c, t + d, { type: 'square', f: 2100 - i * 220, f2: 1500 - i * 150, dur: 0.035, peak: 0.12 });
      noise(c, t + d, { dur: 0.03, type: 'bandpass', f: 3500, q: 4, peak: 0.2 });
    });
    tone(c, t + 0.24, { type: 'sine', f: 300, f2: 110, dur: 0.14, peak: 0.6, attack: 0.004 });
    noise(c, t + 0.24, { dur: 0.06, type: 'lowpass', f: 600, peak: 0.3 });
  },
  splash(c, t) { // noise swoosh plus bubbly drips
    noise(c, t, { dur: 0.7, type: 'bandpass', f: 600, f2: 2800, q: 0.6, peak: 0.9, attack: 0.03 });
    noise(c, t, { dur: 0.3, type: 'lowpass', f: 900, peak: 0.6, attack: 0.005 });
    for (let i = 0; i < 6; i++) {
      const d = 0.08 + i * 0.07 + Math.random() * 0.04, f = 500 + Math.random() * 900;
      tone(c, t + d, { type: 'sine', f, f2: f * 2, dur: 0.07, peak: 0.12 });
    }
  },
  click(c, t) { // UI click / meter tick
    tone(c, t, { type: 'square', f: 1400, f2: 900, dur: 0.025, peak: 0.35, attack: 0.001 });
    noise(c, t, { dur: 0.015, type: 'highpass', f: 4000, peak: 0.15, attack: 0.001 });
  },
};

export const SOUNDS = [
  { id: 'hit-good', title: '1. Club contact, good hit', synth: 'hit', dur: 0.3 },
  { id: 'hit-perfect', title: '2. Club contact, perfect hit', synth: 'perfect', dur: 0.8 },
  { id: 'land-grass', title: '3. Ball lands on fairway / grass', synth: 'grass', dur: 0.4 },
  { id: 'land-sand', title: '4. Ball lands in sand', synth: 'sand', dur: 0.5 },
  { id: 'cup', title: '5. Ball drops in the cup', synth: 'cup', dur: 0.6 },
  { id: 'splash', title: '6. Splash in water', synth: 'splash', dur: 1.0 },
  { id: 'click', title: '7. UI click / meter tick', synth: 'click', dur: 0.2 },
];

// ---- recorded files (A) ----
const buffers = {}; // id -> AudioBuffer | null (missing)
async function loadFile(s) {
  for (const ext of FILE_EXT) {
    try {
      const r = await fetch(`${BASE}${s.id}.${ext}`);
      if (!r.ok) continue;
      const ab = await r.arrayBuffer();
      // callback form: older iPhone Safari has no promise decodeAudioData
      return await new Promise((ok, no) => getCtx().decodeAudioData(ab, ok, no));
    } catch (e) { /* try next */ }
  }
  return null;
}
const playA = (s) => {
  const c = getCtx(), b = buffers[s.id];
  if (!b) return 0;
  const src = c.createBufferSource(); src.buffer = b; src.connect(out(c)); src.start();
  return b.duration;
};
const playB = (s) => { const c = getCtx(); synth[s.synth](c, c.currentTime + 0.01); return s.dur; };

function build() {
  const rows = document.getElementById('rows');
  for (const s of SOUNDS) {
    const row = document.createElement('div'); row.className = 'row';
    row.innerHTML = `<h2>${s.title}</h2><div class="btns"><button class="a">A: recorded</button><button class="b">B: made in code</button><button class="ab">Play both, A then B</button></div>`;
    const [a, b, ab] = row.querySelectorAll('button');
    a.onclick = () => playA(s);
    b.onclick = () => playB(s);
    ab.onclick = () => { const d = playA(s); setTimeout(() => playB(s), (d + 0.5) * 1000); };
    s.btn = { a, ab };
    rows.appendChild(row);
    for (const x of [a, ab]) { x.disabled = true; }
    a.textContent = 'A: loading...';
  }
}
async function loadAll() {
  let ok = 0;
  await Promise.all(SOUNDS.map(async (s) => {
    // decoding needs a context; creating it suspended before a tap is fine
    buffers[s.id] = await loadFile(s);
    const has = !!buffers[s.id];
    ok += has ? 1 : 0;
    s.btn.a.disabled = s.btn.ab.disabled = !has;
    s.btn.a.textContent = has ? 'A: recorded' : 'A: file pending';
  }));
  document.getElementById('status').textContent = `Tap any button to start audio. Recorded files found: ${ok} of ${SOUNDS.length}.`;
}
if (typeof document !== 'undefined') { build(); loadAll(); }
