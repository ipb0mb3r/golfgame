// src/core/config/audio.js: TL5 sound v0, as data. Which file each session event plays and how loud.
// Part of the tunables, split by concern (L2); src/core/config.js re-exports every file, so import from there.
// Looks (sounds) only: nothing here is read by the swing or the ball, so no shot can move.
// The loudness of each rule is a ?tune= name (SOUND_* in config/tunables.js), e.g. ?tune=SOUND_BOUNCE:0.
// The rules are read by core/sound.js (soundFor); the game plays them in src/game/audio.js.

// The sound files (assets/sounds/<id>.ogg + .mp3, assets/CREDITS.md): v0 = the owner's set A (SND0).
export const SOUND_FILES = Object.freeze(['hit-good', 'hit-perfect', 'land-grass', 'land-sand', 'cup', 'splash', 'click']);
export const SOUND_DIR = 'assets/sounds/';
// Tried in order: the first type the browser says it can play (canPlayType) is fetched. iPhone Safari: mp3.
export const SOUND_TYPES = Object.freeze([
  Object.freeze({ ext: 'ogg', mime: 'audio/ogg; codecs="vorbis"' }),
  Object.freeze({ ext: 'mp3', mime: 'audio/mpeg' }),
]);

// Settings → Sound: the master loudness of each choice (Off = no audio work at all, not even an AudioContext).
export const SOUND_LEVELS = Object.freeze({ off: 0, low: 0.35, medium: 0.7, high: 1 });
export const SOUND_SETTING = Object.freeze(Object.keys(SOUND_LEVELS)); // the Settings row, in order
export const SOUND_DEFAULT = 'medium';

// Session event (core/events.js SESSION_EVENTS) → sound. Per event a list of rules; the first whose `when`
// matches the payload wins (a `when` field may be a value or a list of values; no `when` = always).
// sound null = silent on purpose. gain = the SOUND_* tunable giving its loudness (× the Sound setting ×
// SOUND_VOLUME). minSpeed = a SOUND_* tunable: quieter touches than this many m/s play nothing.
// launch, not swing: the sound is the club meeting the ball (after TL3's contact hold).
// Perfect = a full shot timed inside the sweet zone (err 0, as the "Perfect!" / "Nice shot!" labels).
// Water and out of bounds never reach land / bounce (core/ball.js ends the shot with a penalty instead);
// they are listed silent anyway so a later change can't make a thud on water. The splash is the penalty.
export const SOUND_EVENTS = Object.freeze({
  launch: Object.freeze([
    Object.freeze({ when: Object.freeze({ kind: 'putt' }), sound: 'hit-good', gain: 'SOUND_PUTT' }),
    Object.freeze({ when: Object.freeze({ err: 0, outcome: 'normal' }), sound: 'hit-perfect', gain: 'SOUND_PERFECT' }),
    Object.freeze({ sound: 'hit-good', gain: 'SOUND_HIT' }),
  ]),
  land: Object.freeze([
    Object.freeze({ when: Object.freeze({ surface: Object.freeze(['water', 'ob']) }), sound: null }),
    Object.freeze({ when: Object.freeze({ surface: 'sand' }), sound: 'land-sand', gain: 'SOUND_LAND' }),
    Object.freeze({ sound: 'land-grass', gain: 'SOUND_LAND' }),
  ]),
  bounce: Object.freeze([
    Object.freeze({ when: Object.freeze({ surface: Object.freeze(['water', 'ob']) }), sound: null }),
    Object.freeze({ when: Object.freeze({ surface: 'sand' }), sound: 'land-sand', gain: 'SOUND_BOUNCE', minSpeed: 'SOUND_BOUNCE_MIN_SPEED' }),
    Object.freeze({ sound: 'land-grass', gain: 'SOUND_BOUNCE', minSpeed: 'SOUND_BOUNCE_MIN_SPEED' }),
  ]),
  penalty: Object.freeze([
    Object.freeze({ when: Object.freeze({ kind: 'water' }), sound: 'splash', gain: 'SOUND_SPLASH' }),
  ]),
  cup: Object.freeze([
    Object.freeze({ when: Object.freeze({ result: 'in' }), sound: 'cup', gain: 'SOUND_CUP' }),
  ]),
});

// A press on any menu, Settings or HUD button (one listener on the page, src/game/audio.js), except the buttons
// matching SOUND_CLICK_SKIP: the SWING button is the meter, whose clicks are not UI clicks.
export const SOUND_CLICK = Object.freeze({ sound: 'click', gain: 'SOUND_CLICK' });
export const SOUND_CLICK_SKIP = '#swingBtn';

// The output, as the owner heard set A in tools/sound-compare (SND0): the files × boost, through a limiter so loud
// layers don't clip. High = that loudness; Medium / Low are SOUND_LEVELS shares of it.
export const SOUND_OUT = Object.freeze({ boost: 2.2, limiter: Object.freeze({ threshold: -2, knee: 0, ratio: 12 }) });
