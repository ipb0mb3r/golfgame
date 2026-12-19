// HUD1–HUD5 (cozy HUD spec docs/ui/cozy/hud/SPEC.md): the pure parts. The stamp colour of each flash, the HUD style
// setting (default Paper, a bad value → Paper, the ?hud= dev link) and that index.html has both token blocks.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { HUD_STYLE, HUD_STYLE_DEFAULT, validHudStyle, hudStyleShown, flashKind, flashColors } from '../src/core/hudLook.js';
import { STAMP_COLORS } from '../src/core/scorecard.js';
import { shotLabel } from '../src/core/swing.js';
import { DEFAULT_SETTINGS, parseSettings, serializeSettings } from '../src/core/menu.js';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('HUD3: Perfect! = sun, good shots = forest, mishits = clay, plain news = ink on paper', () => {
  assert.equal(flashKind('Perfect!'), 'sun');
  assert.equal(flashKind('HOLE IN ONE!'), 'sun');
  assert.equal(flashKind('Nice shot!'), 'good');
  assert.equal(flashKind('In the hole!'), 'good');
  for (const t of ['Hook!', 'Slice!', 'Slight hook', 'Slight slice', 'Topped!', 'Shanked!', 'Splash!', 'Out of bounds!', 'Lipped out!', 'Off the tree!'])
    assert.equal(flashKind(t), 'over', t);
  for (const t of ['Fairway', 'Swing cancelled', '', '__proto__', 'constructor']) assert.equal(flashKind(t), 'par', t);
  assert.deepEqual(flashColors('Perfect!'), ['--sun-deep', '--sun-soft']);
  assert.deepEqual(flashColors('Nice shot!'), ['--forest', '--forest-soft']);
  assert.deepEqual(flashColors('Hook!'), ['--clay', '--clay-soft']);
});

test('HUD3: every shot label core/swing.js can give has a stamp kind, and only Perfect! is sun', () => {
  const labels = new Set();
  for (const outcome of ['normal', 'shank', 'topped']) for (const power of [0.5, 0.99, 1]) for (const err of [-0.3, -0.01, 0, 0.01, 0.3]) labels.add(shotLabel(power, err, outcome));
  for (const l of labels) {
    assert.notEqual(flashKind(l), 'par', `${l} has its own kind`);
    assert.equal(flashKind(l) === 'sun', l === 'Perfect!', l);
    assert.ok(STAMP_COLORS[flashKind(l)]);
  }
});

test('HUD5: HUD style setting: default Paper, saved and restored, a bad value falls back to Paper', () => {
  assert.deepEqual(HUD_STYLE, ['paper', 'glass']);
  assert.equal(HUD_STYLE_DEFAULT, 'paper');
  assert.equal(DEFAULT_SETTINGS.hudStyle, 'paper');
  assert.equal(parseSettings(null).hudStyle, 'paper');
  assert.equal(parseSettings(JSON.stringify({ hudStyle: 'glass' })).hudStyle, 'glass');
  for (const bad of ['Glass', 'dark', 3, null, {}, '__proto__']) assert.equal(parseSettings(JSON.stringify({ hudStyle: bad })).hudStyle, 'paper', String(bad));
  assert.equal(JSON.parse(serializeSettings({ ...DEFAULT_SETTINGS, hudStyle: 'glass' })).hudStyle, 'glass');
  assert.equal(validHudStyle('glass'), 'glass');
  assert.equal(validHudStyle('nope'), 'paper');
});

test('HUD5: ?hud= shows a valid style for the visit, else the setting', () => {
  assert.equal(hudStyleShown('glass', 'paper'), 'glass');
  assert.equal(hudStyleShown('paper', 'glass'), 'paper');
  assert.equal(hudStyleShown(null, 'glass'), 'glass');
  assert.equal(hudStyleShown('neon', 'glass'), 'glass');
  assert.equal(hudStyleShown('neon', 'bad'), 'paper');
});

test('HUD1: index.html has a token block per HUD style with every panel token, Paper on the body by default', () => {
  const block = name => html.match(new RegExp(`body\\[data-hud="${name}"\\][^{]*\\{([^}]*)\\}`))?.[1] ?? '';
  const tokens = ['--p-bg', '--p-ink', '--p-soft', '--p-title', '--p-edge', '--p-sh', '--p-btn', '--p-press', '--p-on-bg', '--p-on-ink'];
  for (const s of HUD_STYLE) for (const t of tokens) assert.ok(block(s).includes(`${t}:`), `${s}: ${t}`);
  assert.match(html, /<body data-hud="paper">/);
  assert.match(block('glass'), /--p-bg: rgba\(46, 38, 27, \.80\)/, 'Glass needs the .80 glass (spec §2 contrast)');
  for (const id of ['info', 'side', 'bottom', 'setHud']) assert.match(html, new RegExp(`id="${id}"`));
});
