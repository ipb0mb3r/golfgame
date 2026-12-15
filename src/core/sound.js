// TL5: which sound a session event plays, and how loud. Pure: no DOM, no Web Audio (src/game/audio.js plays it).
// The rules are data (config/audio.js SOUND_EVENTS); the loudness is SOUND_* tunables (?tune=) × the Sound setting.
import { TUNE, SOUND_EVENTS, SOUND_CLICK, SOUND_LEVELS, SOUND_DEFAULT } from './config.js';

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
