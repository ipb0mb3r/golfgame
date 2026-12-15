// TL5 sound v0 (DESIGN §9 "Session events", §8 Settings): plays the 7 set-A sounds (assets/sounds/) on Web Audio.
// The app makes one for the visit (main.js): it listens to each hole session's events (attach on hole start,
// detach before the hole is disposed) and to button presses on the page. Which event plays what and how loud
// is core/sound.js + config/audio.js; this file only plays it.
//   - One AudioContext, made or resumed inside a user gesture (pointerdown / touchend / keydown: iOS unlocks
//     audio only there). Until then nothing is made or fetched, so the first load is unchanged.
//   - On the first gesture the files are fetched and decoded (.ogg, or .mp3 where the browser can't play ogg:
//     iPhone). A missing or broken file is silent; nothing here can throw into the game.
//   - Settings → Sound Off (or ?sound=0): no AudioContext, no fetch, nothing at all.
//   - A hidden tab suspends the context; it resumes when the tab is shown (or on the next gesture).
// Importable in Node (no window or document read at import time): tests pass a fake backend.
import { TUNE, SOUND_FILES, SOUND_DIR, SOUND_TYPES, SOUND_OUT, SOUND_CLICK_SKIP } from '../core/config.js';
import { soundFor, clickSound, levelGain, soundOn } from '../core/sound.js';

// The real backend: Web Audio. start() must run inside a user gesture the first time (iOS).
export function webAudioBackend(win = globalThis) {
  const AC = win.AudioContext || win.webkitAudioContext;
  let ctx = null, out = null;
  const quiet = p => { p?.catch?.(() => {}); };
  return {
    // The first file type this browser can play (canPlayType), or null
    ext(types) {
      try {
        const a = win.document.createElement('audio');
        return types.find(t => a.canPlayType(t.mime))?.ext ?? null;
      } catch { return null; }
    },
    start() {
      if (!AC) return false;
      try {
        if (!ctx) {
          ctx = new AC();
          const boost = ctx.createGain(), lim = ctx.createDynamicsCompressor();
          boost.gain.value = SOUND_OUT.boost;
          lim.threshold.value = SOUND_OUT.limiter.threshold; lim.knee.value = SOUND_OUT.limiter.knee; lim.ratio.value = SOUND_OUT.limiter.ratio;
          boost.connect(lim).connect(ctx.destination);
          out = boost;
          // older iOS: a silent buffer played inside the gesture unlocks the output
          const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, 22050); s.connect(ctx.destination); s.start(0);
        }
        if (ctx.state !== 'running') quiet(ctx.resume());
        return true;
      } catch { return false; }
    },
    suspend() { if (ctx && ctx.state === 'running') quiet(ctx.suspend()); },
    async load(url) {
      const r = await fetch(url);
      if (!r.ok) return null;
      const data = await r.arrayBuffer();
      // the callback form: older iPhone Safari has no promise decodeAudioData
      return new Promise((ok, no) => ctx.decodeAudioData(data, ok, no));
    },
    play(buffer, gain) {
      if (!ctx || ctx.state !== 'running') return false; // never queue a sound to play late
      const src = ctx.createBufferSource(), g = ctx.createGain();
      src.buffer = buffer; g.gain.value = gain;
      src.connect(g).connect(out);
      src.start();
      return true;
    },
    get state() { return ctx?.state ?? 'none'; },
  };
}

// level = the Settings → Sound choice ('off' | 'low' | 'medium' | 'high'); forceOff = ?sound=0 for the visit.
// makeBackend is called on the first gesture with sound on, never before (tests pass a fake).
export function createAudio({ level, forceOff = false, makeBackend = () => webAudioBackend(), tune = TUNE, dir = SOUND_DIR } = {}) {
  let be = null, started = false, hidden = false, loading = null, detachFn = null;
  const buffers = new Map();
  const on = () => !forceOff && soundOn(level);

  function load() {
    if (loading) return loading;
    let ext = null;
    try { ext = be.ext(SOUND_TYPES); } catch { ext = null; }
    loading = !ext ? Promise.resolve() : Promise.all(SOUND_FILES.map(id => {
      let p;
      try { p = Promise.resolve(be.load(`${dir}${id}.${ext}`)); } catch { p = Promise.resolve(null); }
      return p.then(b => { if (b) buffers.set(id, b); }, () => {});
    }));
    return loading;
  }
  // Inside a user gesture: make / resume the context, then fetch the files (once)
  function unlock() {
    if (!on() || hidden) return;
    try {
      be ??= makeBackend();
      if (!be.start()) return;
    } catch { return; }
    started = true;
    load();
  }
  function play(s) {
    if (!s || !on() || !started || hidden) return false;
    const buf = buffers.get(s.id);
    if (!buf) return false;
    try { return be.play(buf, s.gain * levelGain(level, tune)) !== false; } catch { return false; }
  }
  const onEvent = (name, payload) => { play(soundFor(name, payload, { tune })); };

  const audio = {
    unlock,
    // A hole session's events (session.events): one listener for all of them. Returns detach().
    attach(events) {
      audio.detach();
      const off = events.on('*', onEvent);
      detachFn = () => { off(); detachFn = null; };
      return detachFn;
    },
    detach() { detachFn?.(); },
    get attached() { return !!detachFn; },
    // Settings → Sound changed (applies at once)
    setLevel(l) {
      level = l;
      if (!be || !started) return;
      if (!on()) be.suspend();
      else if (!hidden) { try { be.start(); } catch { /* the next gesture tries again */ } }
    },
    get level() { return forceOff ? 'off' : level; },
    setHidden(h) {
      hidden = !!h;
      if (!be || !started) return;
      if (hidden) be.suspend();
      else if (on()) { try { be.start(); } catch { /* the next gesture tries again */ } }
    },
    // A press on a button (menus, Settings, HUD): the quiet click, except SOUND_CLICK_SKIP (SWING)
    press(target) {
      const b = target?.closest?.('button');
      if (!b || b.disabled || b.matches?.(SOUND_CLICK_SKIP)) return false;
      return play(clickSound({ tune }));
    },
    playSound: (id, gain = 1) => play({ id, gain }), // tools / console
    // For tests and the console: what has been made and loaded
    get info() { return { backend: !!be, started, hidden, loaded: [...buffers.keys()], state: be?.state ?? 'none' }; },
    loaded: () => loading ?? Promise.resolve(),
    // The page's listeners, for the whole visit (main.js). Returns unbind().
    bindPage(doc) {
      const gesture = () => unlock();
      const pressed = e => { audio.press(e.target); };
      const vis = () => audio.setHidden(doc.hidden);
      for (const ev of ['pointerdown', 'touchend', 'keydown']) doc.addEventListener(ev, gesture, true);
      doc.addEventListener('pointerdown', pressed, true);
      // SF1: Enter / Space on a focused menu button clicks it too (a keyboard click has detail 0; SWING is skipped by press())
      const keyed = e => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) audio.press(e.target); };
      doc.addEventListener('keydown', keyed, true);
      doc.addEventListener('visibilitychange', vis);
      return () => {
        for (const ev of ['pointerdown', 'touchend', 'keydown']) doc.removeEventListener(ev, gesture, true);
        doc.removeEventListener('pointerdown', pressed, true);
        doc.removeEventListener('keydown', keyed, true);
        doc.removeEventListener('visibilitychange', vis);
      };
    },
  };
  return audio;
}
