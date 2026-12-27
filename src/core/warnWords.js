// X76: which words the red warning shows. The marker always follows what is really hit (play.shotWarning, this
// frame); the words stay calm while the player turns the aim, and name the club that gets over once the turning stops.
import { WARN_WORDS, WARN_MARK } from './config.js';

// What the message is about: any tree is "the tree(s)", everything else is that one obstacle; and whether it is right in front
const about = w => `${w.kind === 'trunk' || w.kind === 'leaves' ? 'tree' : w.index}|${w.dist < WARN_MARK.near}`;

// play = createHolePlay's. Returns update(w, dt), to call once a drawn frame while aiming: w = this frame's
// play.shotWarning() (or null), dt = s since the last frame. It returns the warning to word: null exactly when w is,
// else w, or an earlier one about the same thing, with `club` = the name of the club that gets over, when one does.
export function createWarnWords(play) {
  let shown = null, shot = '', aim = 0, still = 0, search = null;
  return function update(w, dt) {
    const key = `${play.clubIdx}|${play.ball.pos.x}|${play.ball.pos.z}|${play.impact.x}|${play.impact.y}`;
    if (key !== shot) { shot = key; aim = play.aim; still = WARN_WORDS.settle; shown = null; search = null; } // a new club or shot: not turning
    else if (play.aim !== aim) { aim = play.aim; still = 0; }
    else still += dt;
    if (!w) { shown = null; search = null; return null; }
    const same = shown && about(shown) === about(w);
    if (still < WARN_WORDS.settle) { // turning
      search = null;
      if (!same) shown = w;
      return shown;
    }
    if (search?.w !== w) search = { w, step: w.at === 'full' || w.dist < WARN_MARK.near ? () => null : play.clubOverSearch(play.clubIdx, play.aim, w.dist), done: false };
    if (!search.done) {
      const j = search.step();
      if (j === undefined) return same ? shown : (shown = w); // the club is still being looked for
      search.done = true;
      shown = j === null ? w : { ...w, club: play.bag[j].name };
    }
    return shown;
  };
}
