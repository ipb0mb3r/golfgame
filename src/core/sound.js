// TL5: which sound a session event plays, and how loud. Pure: no DOM, no Web Audio (src/game/audio.js plays it).
// The rules are data (config/audio.js SOUND_EVENTS); the loudness is SOUND_* tunables (?tune=) × the Sound setting.
import { TUNE, SOUND_EVENTS, SOUND_CLICK, SOUND_LEVELS, SOUND_DEFAULT, AMBIENCE } from './config.js';

const fits = (want, got) => (Array.isArray(want) ? want.includes(got) : want === got);
const matches = (when, payload) => !when || Object.keys(when).every(k => fits(when[k], payload?.[k]));

// A rule → { id, gain } (gain = its tunable, never below 0), or null when silent
function play(rule, payload, tune) {
  if (!rule || !rule.sound) return null;
  if (rule.minSpeed && !((payload?.speed ?? 0) >= tune[rule.minSpeed])) return null;
  const gain = Math.max(0, tune[rule.gain] ?? 1);
  return gain > 0 ? { id: rule.sound, gain } : null;
}

// Session event name + payload → { id, gain } | null. Events with no rules (the meter, roll, rest, …) are silent.
export function soundFor(name, payload, { tune = TUNE, rules = SOUND_EVENTS } = {}) {
  const list = Object.hasOwn(rules, name) ? rules[name] : null;
  return list ? play(list.find(r => matches(r.when, payload)), payload, tune) : null;
}

// A button press in a menu, Settings or the HUD
export const clickSound = ({ tune = TUNE } = {}) => play(SOUND_CLICK, null, tune);

// The Settings → Sound choice → master loudness (× SOUND_VOLUME). An unknown choice reads as the default.
export function levelGain(level, tune = TUNE) {
  const k = Object.hasOwn(SOUND_LEVELS, level) ? SOUND_LEVELS[level] : SOUND_LEVELS[SOUND_DEFAULT];
  return k * Math.max(0, tune.SOUND_VOLUME ?? 1);
}
export const soundOn = level => Object.hasOwn(SOUND_LEVELS, level) ? SOUND_LEVELS[level] > 0 : SOUND_LEVELS[SOUND_DEFAULT] > 0;

// SND1 ambience. A hole has water when its features name a pond / ponds or a creek (the course kit's ponds and
// creek, the prototype holes' pond). Read from the hole data only (no terrain sampling).
export function holeHasWater(hole) {
  const f = hole?.features ?? {};
  return (Array.isArray(f.ponds) && f.ponds.length > 0) || !!f.pond || !!f.creek;
}

// The hole's background beds: { biome: the biome set id it is drawn with, hole } → [{ id, gain }] (first = the main
// bed, then the water bed on a hole with water). Empty when SOUND_AMBIENCE is 0.
export function ambienceFor({ biome, hole } = {}, { tune = TUNE, amb = AMBIENCE } = {}) {
  const g = Math.max(0, tune.SOUND_AMBIENCE ?? 1);
  if (!(g > 0)) return [];
  const main = Object.hasOwn(amb.beds, biome) ? amb.beds[biome] : amb.fallback;
  const out = [{ id: main, gain: g }];
  const w = g * Math.max(0, tune.SOUND_AMB_WATER ?? 1);
  if (amb.water && holeHasWater(hole) && w > 0) out.push({ id: amb.water, gain: w });
  return out;
}

// The gapless loop window of a decoded bed: samples = its first channel, rate = its sample rate → { start, end } in s.
// start skips leading near-silence (an mp3 decode's encoder delay, at most maxLead s); end = start + length, or the
// last sample above `silence` when the buffer is shorter (its padding skipped). A buffer with no sound loops whole.
export function loopWindow(samples, rate, { length, silence, maxLead } = AMBIENCE.loop) {
  const n = samples?.length ?? 0, dur = rate > 0 ? n / rate : 0;
  if (!n) return { start: 0, end: dur };
  const lead = Math.min(n, Math.floor(maxLead * rate));
  let a = 0;
  while (a < lead && Math.abs(samples[a]) <= silence) a++;
  if (a >= lead) a = 0; // all quiet up to maxLead: a quiet intro, not a gap
  let b = n - 1;
  while (b > a && Math.abs(samples[b]) <= silence) b--;
  if (b <= a) return { start: 0, end: dur };
  const start = a / rate, last = (b + 1) / rate;
  return { start, end: length > 0 ? Math.min(start + length, last) : last };
}
