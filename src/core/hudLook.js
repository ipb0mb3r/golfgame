// HUD1–HUD5: the cozy HUD's pure parts (UI spec docs/ui/cozy/hud/SPEC.md; owner picks: Paper + Glass as a Settings
// switch, default Paper; compact top). No DOM: src/game/hud.js and main.js apply them.
import { STAMP_COLORS } from './scorecard.js';

// HUD5: Settings → Camera & view → HUD style. 'paper' = light cream panels like the cards, 'glass' = dark see-through
// panels. It is only the body's data-hud attribute (index.html's token blocks), so it applies at once.
export const HUD_STYLE = Object.freeze(['paper', 'glass']);
export const HUD_STYLE_DEFAULT = 'paper';
export const validHudStyle = v => (HUD_STYLE.includes(v) ? v : HUD_STYLE_DEFAULT);
// The style shown: a valid `?hud=` dev link wins for the visit (not saved), else the setting; anything else → Paper
export const hudStyleShown = (param, setting) => (HUD_STYLE.includes(param) ? param : validHudStyle(setting));

// HUD3: a flash is a stamp like the hole-end card's (core/scorecard.js STAMP_COLORS): 'sun' = the best moments
// (Perfect!, a hole in one, MAX!), 'good' = a good result (forest), 'over' = a mishit or a bad bounce (clay),
// 'par' = plain news (a landing surface, a cancelled swing; ink on paper).
// The texts are core/swing.js shotLabel's and src/game/session.js's flashes.
const FLASH_KIND = Object.freeze({
  'Perfect!': 'sun', 'HOLE IN ONE!': 'sun', 'MAX!': 'sun',
  'Nice shot!': 'good', 'In the hole!': 'good', 'Off the pin!': 'good',
  'Slight hook': 'over', 'Slight slice': 'over', 'Hook!': 'over', 'Slice!': 'over', 'Topped!': 'over', 'Shanked!': 'over',
  'Splash!': 'over', 'Out of bounds!': 'over', 'Lipped out!': 'over',
  'Into the trees!': 'over', 'Off the tree!': 'over', 'Off the rock!': 'over',
});
export const flashKind = text => (Object.hasOwn(FLASH_KIND, text) ? FLASH_KIND[text] : 'par');
// [ink token, background token] of a flash's stamp
export const flashColors = text => STAMP_COLORS[flashKind(text)];
