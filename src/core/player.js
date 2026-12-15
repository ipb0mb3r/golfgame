// TL3: the player: who swings. Pure (no DOM). main.js makes one for each hole and passes it
// main → session → play (createHolePlay(hole, { player })), so handedness, the golfer and the ball
// look travel together instead of being read from globals in the middle of the shot code.
//   handed  'right' | 'left': mirrors the impact point's left / right (Phase BC, core/shape.js)
//   golfer  which golfer model swings (AP9a; 'default' until there are golfers)
//   ball    which ball look is drawn ('white' until there are ball skins; looks only)
import { TUNE } from './config.js';

export const HANDS = Object.freeze(['right', 'left']);
export const DEFAULT_PLAYER = Object.freeze({ handed: 'right', golfer: 'default', ball: 'white' });

// opts = the player's own choices (a future Settings entry); tune = the live tunables. ?tune=BC_LEFTY:1
// still makes a left-handed player whatever the choice (it maps into the player here, as before TL3);
// BC_LEFTY:0, the default, leaves the player's own choice. An unknown handedness falls back to 'right'.
export function createPlayer(opts = {}, tune = TUNE) {
  const own = HANDS.includes(opts.handed) ? opts.handed : DEFAULT_PLAYER.handed;
  return Object.freeze({
    handed: tune.BC_LEFTY >= 0.5 ? 'left' : own,
    golfer: typeof opts.golfer === 'string' && opts.golfer ? opts.golfer : DEFAULT_PLAYER.golfer,
    ball: typeof opts.ball === 'string' && opts.ball ? opts.ball : DEFAULT_PLAYER.ball,
  });
}
