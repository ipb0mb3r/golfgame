// TL5 sound v0 + SND1 (DESIGN §9 "Session events", §8 Settings): plays the sounds (assets/sounds/) on Web Audio.
// The app makes one for the visit (main.js): it listens to each hole session's events (attach on hole start,
// detach before the hole is disposed) and to button presses on the page. Which event plays what and how loud
// is core/sound.js + config/audio.js; this file only plays it.
//   - One AudioContext, made or resumed inside a user gesture (pointerdown / touchend / keydown: iOS unlocks
//     audio only there). Until then nothing is made or fetched, so the first load is unchanged.
//   - On the first gesture the files are fetched and decoded (.ogg, or .mp3 where the browser can't play ogg:
//     iPhone). A missing or broken file is silent; nothing here can throw into the game.
//   - Settings → Sound Off (or ?sound=0): no AudioContext, no fetch, nothing at all.
//   - A hidden tab suspends the context; it resumes when the tab is shown (or on the next gesture).
//   - SND1 ambience: attach(events, { ambience }) starts the hole's looping beds (core/sound.js ambienceFor): each
//     fetched on first need (after the first gesture, never blocking the hole), played as a looping AudioBuffer
//     (gapless, core/sound.js loopWindow), faded in; holeEnd and detach() (a quit, the next hole) fade them out;
//     setPaused() silences them while the game is paused.
// Importable in Node (no window or document read at import time): tests pass a fake backend.
import { TUNE, SOUND_FILES, SOUND_DIR, SOUND_TYPES, SOUND_OUT, SOUND_CLICK_SKIP, AMBIENCE } from '../core/config.js';
import { soundFor, clickSound, levelGain, soundOn, loopWindow } from '../core/sound.js';

// The real backend: Web Audio. start() must run inside a user gesture the first time (iOS).
export function webAudioBackend(win = globalThis) {
  const AC = win.AudioContext || win.webkitAudioContext;
  let ctx = null, out = null, bus = null;
  // A gain's value ramped from where it is now to v over sec seconds
  const ramp = (param, v, sec) => {
    const t = ctx.currentTime;
    param.cancelScheduledValues(t); param.setValueAtTime(param.value, t);
    if (sec > 0) param.linearRampToValueAtTime(v, t + sec); else param.setValueAtTime(v, t);
  };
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
          bus = ctx.createGain(); bus.connect(boost); // SND1: the ambience beds (the Sound level and pause live here)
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
    // SND1: a looping bed, faded in from silence. win = { start, end } s (the gapless window). Returns { stop(sec) }.
    loop(buffer, gain, win, fadeIn) {
      if (!ctx) return null;
      const src = ctx.createBufferSource(), g = ctx.createGain();
      src.buffer = buffer; src.loop = true;
      if (win && win.end > win.start) { src.loopStart = win.start; src.loopEnd = win.end; }
      g.gain.value = 0; ramp(g.gain, gain, fadeIn);
      src.connect(g).connect(bus);
      src.start(0, win?.start ?? 0);
      return {
        stop(sec) {
          try { ramp(g.gain, 0, sec); src.stop(ctx.currentTime + sec + 0.05); } catch { /* already stopped */ }
          src.onended = () => { try { src.disconnect(); g.disconnect(); } catch { /* gone */ } };
        },
      };
    },
    // SND1: the beds' master gain (the Sound level, 0 while paused), ramped over sec
    bedLevel(v, sec) { if (bus) ramp(bus.gain, v, sec); },
    // SND1: the gapless loop window of a decoded buffer
    window(buffer) {
      try { return loopWindow(buffer.getChannelData(0), buffer.sampleRate); } catch { return null; }
    },
    get state() { return ctx?.state ?? 'none'; },
  };
}

// level = the Settings → Sound choice ('off' | 'low' | 'medium' | 'high'); forceOff = ?sound=0 for the visit.
// makeBackend is called on the first gesture with sound on, never before (tests pass a fake).
export function createAudio({ level, forceOff = false, makeBackend = () => webAudioBackend(), tune = TUNE, dir = SOUND_DIR } = {}) {
  let be = null, started = false, hidden = false, paused = false, loading = null, detachFn = null, ext = null;
  const buffers = new Map();
  // SND1 ambience: the wanted beds ([{ id, gain }], null = none), the playing ones, the loaded loops (id → promise)
  let want = null, wantToken = 0;
  const beds = [], bedFiles = new Map();
  const on = () => !forceOff && soundOn(level);

  function load() {
    if (loading) return loading;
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
    const first = !started;
    started = true;
    load();
    if (first) bedLevel(0);
    startBeds();
  }
  // --- SND1 ambience ---
  const bedLevel = (sec = AMBIENCE.pauseRamp) => {
    try { be?.bedLevel?.(paused || !on() ? 0 : levelGain(level, tune), sec); } catch { /* no output yet */ }
  };
  function loadBed(id) {
    if (!bedFiles.has(id)) {
      let p;
      try { p = ext ? Promise.resolve(be.load(`${dir}${id}.${ext}`)) : Promise.resolve(null); } catch { p = Promise.resolve(null); }
      bedFiles.set(id, p.then(b => (b ? { buffer: b, win: be.window?.(b) ?? null } : null), () => null));
    }
    return bedFiles.get(id);
  }
  function stopBeds(sec) {
    for (const b of beds.splice(0)) { try { b.stop(sec); } catch { /* gone */ } }
  }
  // Start the wanted beds once the output is running (no-op before the first gesture; each bed asked once)
  function startBeds() {
    if (!want || !started || !on()) return;
    const w = want, token = wantToken;
    for (const bed of w.list) {
      if (w.asked.has(bed.id)) continue;
      w.asked.add(bed.id);
      loadBed(bed.id).then(f => {
        if (!f || token !== wantToken) return;
        if (!on()) { w.asked.delete(bed.id); return; } // Sound turned Off while it loaded: asked again when back on
        try { const h = be.loop(f.buffer, bed.gain, f.win, Math.max(0, tune.SOUND_AMB_FADE_IN ?? 1)); if (h) beds.push(h); } catch { /* silent */ }
      });
    }
  }
  function setAmbience(list) {
    stopBeds(Math.max(0, tune.SOUND_AMB_FADE_OUT ?? 1));
    wantToken++;
    want = list?.length ? { list, asked: new Set() } : null;
    startBeds();
  }
  function play(s) {
    if (!s || !on() || !started || hidden) return false;
    const buf = buffers.get(s.id);
    if (!buf) return false;
    try { return be.play(buf, s.gain * levelGain(level, tune)) !== false; } catch { return false; }
  }
  const onEvent = (name, payload) => {
    play(soundFor(name, payload, { tune }));
    if (name === 'holeEnd') setAmbience(null); // SND1: the beds fade out as the hole's result shows
  };

  const audio = {
    unlock,
    // A hole session's events (session.events): one listener for all of them, and the hole's ambience beds
    // (core/sound.js ambienceFor; SND1). Returns detach().
    attach(events, { ambience = null } = {}) {
      audio.detach();
      const off = events.on('*', onEvent);
      detachFn = () => { off(); detachFn = null; setAmbience(null); };
      setAmbience(ambience);
      return detachFn;
    },
    detach() { detachFn?.(); },
    // SND1: the game is paused (the beds go silent) or resumed
    setPaused(p) { paused = !!p; if (started) bedLevel(); },
    get attached() { return !!detachFn; },
    // Settings → Sound changed (applies at once)
    setLevel(l) {
      level = l;
      if (!be || !started) return;
      bedLevel();
      if (!on()) be.suspend();
      else if (!hidden) { try { be.start(); } catch { /* the next gesture tries again */ } startBeds(); }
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
    get info() { return { backend: !!be, started, hidden, paused, loaded: [...buffers.keys()], ambience: want ? want.list.map(b => b.id) : [], beds: beds.length, state: be?.state ?? 'none' }; },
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
