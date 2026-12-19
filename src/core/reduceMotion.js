// CZ4: Reduce motion, its pure part (UI spec docs/ui/cozy/SPEC.md §5, DESIGN §8 "Transitions"). No DOM.
// One switch for every effect that moves: on when the player turns on Settings → Reduce motion OR the phone asks for
// it (prefers-reduced-motion: reduce). The game layer (src/game/reduceMotion.js) keeps the answer on <html
// data-motion="reduce|full"> for the CSS and gives reducedMotion() to JS effects (the flag wiggle today; the Juice
// effects, the moving world and camera moves can read the same one later).
import { UI_MOTION } from './config.js';

// setting = Settings → Reduce motion (true / false), system = the phone's prefers-reduced-motion: reduce
export const reduceMotionOn = ({ setting = false, system = false } = {}) => setting === true || system === true;

// The data-motion value for <html>
export const motionAttr = state => (reduceMotionOn(state) ? 'reduce' : 'full');

// The card scrim's background blur at a quality rung: off on the lighter rungs (UI_MOTION.blurOffFromRung and up)
export const scrimBlurOn = rung => Number.isInteger(rung) && rung >= 0 && rung < UI_MOTION.blurOffFromRung;
