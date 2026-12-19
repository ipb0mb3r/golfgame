// CZ4: Reduce motion (UI spec docs/ui/cozy/SPEC.md §5): the shared pure switch, the setting, the scrim blur per rung
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { reduceMotionOn, motionAttr, scrimBlurOn } from '../src/core/reduceMotion.js';
import { DEFAULT_SETTINGS, parseSettings, serializeSettings } from '../src/core/menu.js';
import { UI_MOTION, QUALITY_RUNGS } from '../src/core/config.js';

test('reduceMotionOn: the Settings switch OR the phone asks for it; anything else is full motion', () => {
  assert.equal(reduceMotionOn({ setting: false, system: false }), false);
  assert.equal(reduceMotionOn({ setting: true, system: false }), true);
  assert.equal(reduceMotionOn({ setting: false, system: true }), true);
  assert.equal(reduceMotionOn({ setting: true, system: true }), true);
  assert.equal(reduceMotionOn(), false);
  for (const bad of ['true', 1, 'on', null, {}]) assert.equal(reduceMotionOn({ setting: bad, system: bad }), false, String(bad));
  assert.equal(motionAttr({ setting: true }), 'reduce');
  assert.equal(motionAttr({ system: false }), 'full');
});

test('Settings → Reduce motion: default Off, saved, a bad value → Off', () => {
  assert.equal(DEFAULT_SETTINGS.reduceMotion, false);
  assert.equal(parseSettings(null).reduceMotion, false);
  assert.equal(parseSettings('{"reduceMotion":true}').reduceMotion, true);
  assert.equal(JSON.parse(serializeSettings({ ...DEFAULT_SETTINGS, reduceMotion: true })).reduceMotion, true);
  assert.equal(parseSettings(serializeSettings({ ...DEFAULT_SETTINGS, reduceMotion: true })).reduceMotion, true);
  for (const bad of ['"yes"', '1', '"true"', 'null', '{}', '[]']) assert.equal(parseSettings(`{"reduceMotion":${bad}}`).reduceMotion, false, bad);
  // the other settings survive next to it
  assert.equal(parseSettings('{"reduceMotion":true,"sound":"off"}').sound, 'off');
});

test('the scrim blur: on for the full rungs, off from UI_MOTION.blurOffFromRung (and for a bad rung)', () => {
  for (let r = 0; r < QUALITY_RUNGS.length; r++) assert.equal(scrimBlurOn(r), r < UI_MOTION.blurOffFromRung, `rung ${r}`);
  assert.equal(scrimBlurOn(0), true);
  assert.equal(scrimBlurOn(QUALITY_RUNGS.length - 1), false);
  for (const bad of [-1, 1.5, '0', null, undefined]) assert.equal(scrimBlurOn(bad), false, String(bad));
  assert.ok(UI_MOTION.reducedFadeMs >= 120 && UI_MOTION.reducedFadeMs <= 160, 'spec §5: a 120-160 ms fade');
});

test('index.html: the transitions move only opacity and transform, and Reduce motion turns them into the short fade', () => {
  const html = readFileSync('index.html', 'utf8');
  const frames = [...html.matchAll(/@keyframes (cz\w+) \{(.*)\}\s*$/gm)];
  assert.ok(frames.length >= 8, 'the CZ4 keyframes');
  for (const [, name, body] of frames) {
    for (const [, prop] of body.matchAll(/([a-z-]+)\s*:/g)) assert.ok(['opacity', 'transform'].includes(prop), `${name} animates ${prop}`);
  }
  assert.match(html, new RegExp(`czFade ${UI_MOTION.reducedFadeMs}ms`));
  assert.match(html, new RegExp(`czCardOut ${UI_MOTION.cardCloseMs}ms`));
  assert.match(html, /id="setMotion" role="switch"[^>]*data-setting="reduceMotion"/);
  assert.doesNotMatch(html, /@media \(prefers-reduced-motion/, 'one switch: <html data-motion> (src/game/transitions.js reads the media query)');
});
