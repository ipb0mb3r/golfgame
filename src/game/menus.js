// The menus (Phase 7, DESIGN §8 "Menus"): main menu, Play (mode), Solo courses, Practice holes and
// test spots, How to Play and Settings. DOM only: what is listed and where each item leads comes
// from core/menu.js, the courses from sets.js (no hardcoded list, M2).
//
//   const menus = createMenus({ sets, holes, scenarios, readBest, settings, onLaunch(launch), onSettings(settings) })
//   menus.show('main')   open a screen ('main' | 'play' | 'solo' | 'ai' | 'aiDiff' | 'practice' | 'how' | 'settings')
// Phase T: vs AI = 'ai' (pick a course) → 'aiDiff' (Easy / Normal / Hard, and the rivals) → the round.
// readBest(setId, mode) reads the personal best of that course in that mode.
//   menus.back()         one screen back (Esc); false when already on the main menu
//   menus.hide()
import { MODES, PUTT_GRID, FLIGHT_CAM, GRAPHICS, SOUND, HUD_STYLE, soloCourses, aiCourses, difficultyItems, practiceItems } from '../core/menu.js';
import { toParText } from '../core/round.js';
import { RIVALS, DEFAULT_DIFFICULTY } from '../core/rivals.js';
import { esc } from '../core/esc.js';
import { systemReducesMotion } from './transitions.js';

const $ = id => document.getElementById(id);
// Each screen's parent, for Back and Esc
const PARENT = { play: 'main', solo: 'play', ai: 'play', aiDiff: 'ai', practice: 'play', how: 'main', settings: 'main' };
const GRID_TEXT = { hole: 'Hole default', on: 'Every green', off: 'Off' };
const CAM_TEXT = { varied: 'Varied', classic: 'Classic' };
const GRAPHICS_TEXT = { auto: 'Auto', high: 'High', medium: 'Medium', low: 'Low' };
const SOUND_TEXT = { off: 'Off', low: 'Low', medium: 'Medium', high: 'High' };
const HUD_TEXT = { paper: 'Paper', glass: 'Glass' }; // HUD5
// CZ2: the Play menu's icon chips (inline SVG paths, 24 x 24): a flag, a trophy, a target
const MODE_ICON = {
  solo: '<path d="M7 21V4"/><path d="M7 4l10 4-10 4"/>',
  ai: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M12 13v4M8 20h8"/>',
  practice: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>',
};

export function createMenus({ sets, holes, scenarios, readBest, settings, onLaunch, onSettings }) {
  const root = $('menu');
  let screen = 'main';
  let saved = null; // did the last settings change get saved on this device?
  let returnTo = null; // HUD7: set when Settings was opened from the pause menu; Back / Esc then calls it instead of going to the main menu
  let aiCourse = null; // vs AI: the course picked, before its difficulty

  // CZ2 (PM on #259): the focus ring is for keyboard players only. A key press (Tab, arrows, Enter…) turns it on,
  // a tap or click turns it off (index.html body.kbdNav)
  window.addEventListener('keydown', () => document.body.classList.add('kbdNav'), true);
  window.addEventListener('pointerdown', () => document.body.classList.remove('kbdNav'), true);

  // Every button with data-go opens that screen; data-back goes one up
  root.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || b.disabled || !root.contains(b)) return;
    if (b.dataset.go) show(b.dataset.go);
    else if (b.dataset.back != null) back();
    else if (b.dataset.pick) { aiCourse = b.dataset.pick; show('aiDiff'); }
    else if (b.dataset.launch) onLaunch(JSON.parse(b.dataset.launch));
    else if (b.dataset.setting) changeSetting(b.dataset.setting, b.dataset.value);
  });

  // The Play menu: Solo, vs AI (Phase T), Practice. A mode can still be shown disabled ("Coming soon").
  // CZ2: each mode has a coloured icon chip (UI spec §4); a mode with no icon gets none.
  $('menuModes').innerHTML = MODES.map(m => `
    <button class="item mode" ${m.enabled ? `data-go="${m.id}"` : 'disabled aria-disabled="true"'} id="mode-${m.id}">
      ${MODE_ICON[m.id] ? `<span class="chip ${m.id}" aria-hidden="true"><svg class="icon" viewBox="0 0 24 24">${MODE_ICON[m.id]}</svg></span>` : ''}
      <span class="itemText"><b>${esc(m.name)}</b>${m.enabled ? '' : ' <span class="tag soon">Coming soon</span>'}<small>${esc(m.line)}</small></span>
    </button>`).join('');

  const launchAttr = l => esc(JSON.stringify(l));

  // Solo: every course in sets.js, with its length, par and personal best (read when the screen opens).
  // vs AI lists the same courses with their vs AI best; picking one opens the difficulty screen.
  function renderCourses(ai) {
    $(ai ? 'menuAiCourses' : 'menuCourses').innerHTML = (ai ? aiCourses : soloCourses)(sets, holes).map(c => {
      const best = readBest(c.id, ai ? 'ai' : 'solo');
      return `<button class="item" ${ai ? `data-pick="${esc(c.id)}"` : `data-launch="${launchAttr(c.launch)}"`} data-id="${esc(c.id)}">
        <b>${esc(c.name)}</b>${c.tag ? ` <span class="tag">${esc(c.tag)}</span>` : ''}
        <small>${c.holes} hole${c.holes > 1 ? 's' : ''} · par ${c.par}${best ? ` · best ${toParText(best.toPar)} (${best.strokes})` : ''}</small>
      </button>`;
    }).join('');
  }

  // vs AI difficulty: Easy / Normal / Hard for the course picked, and who you play against
  $('menuRivals').innerHTML = RIVALS.map(r => `<li><b>${esc(r.name)}</b> <small>${esc(r.line)}</small></li>`).join('');
  function renderDifficulty() {
    const c = soloCourses(sets, holes).find(x => x.id === aiCourse);
    $('menuAiCourse').textContent = c ? `${c.name} · ${c.holes} hole${c.holes > 1 ? 's' : ''} · par ${c.par}` : '';
    $('menuDifficulties').innerHTML = c ? difficultyItems(c.id).map(d => `
      <button class="item" data-launch="${launchAttr(d.launch)}" data-id="${esc(d.id)}"><b>${esc(d.name)}</b><small>${esc(d.line)}</small></button>`).join('') : '';
  }

  // Practice: the practice holes, then the test spots under their hole
  {
    const p = practiceItems(sets, holes, scenarios);
    const byHole = new Map();
    for (const s of p.spots) { if (!byHole.has(s.holeId)) byHole.set(s.holeId, []); byHole.get(s.holeId).push(s); }
    $('menuPracticeHoles').innerHTML = p.holes.map(h => `
      <button class="item" data-launch="${launchAttr(h.launch)}" data-id="${esc(h.id)}">
        <b>${esc(h.name)}</b> <span class="tag par">Par ${h.par}</span><small>${esc(h.line)}</small>
      </button>`).join('');
    $('menuSpots').innerHTML = [...byHole].map(([id, list]) => `
      <h4>Hole ${holes[id].number}</h4>
      ${list.map(s => `<button class="item small" data-launch="${launchAttr(s.launch)}" data-id="${esc(s.id)}"><b>${esc(s.name)}</b><small>${esc(s.line)}</small></button>`).join('')}`).join('');
  }

  function renderSettings() {
    const on = settings.debug;
    const d = $('setDebug');
    d.setAttribute('aria-checked', String(on)); d.textContent = on ? 'On' : 'Off'; d.classList.toggle('on', on);
    $('setGrid').innerHTML = PUTT_GRID.map(v => `<button data-setting="puttGrid" data-value="${v}" aria-pressed="${settings.puttGrid === v}" class="${settings.puttGrid === v ? 'on' : ''}">${GRID_TEXT[v]}</button>`).join('');
    $('setCam').innerHTML = FLIGHT_CAM.map(v => `<button data-setting="flightCam" data-value="${v}" aria-pressed="${settings.flightCam === v}" class="${settings.flightCam === v ? 'on' : ''}">${CAM_TEXT[v]}</button>`).join('');
    $('setHud').innerHTML = HUD_STYLE.map(v => `<button data-setting="hudStyle" data-value="${v}" aria-pressed="${settings.hudStyle === v}" class="${settings.hudStyle === v ? 'on' : ''}">${HUD_TEXT[v]}</button>`).join('');
    $('setGraphics').innerHTML = GRAPHICS.map(v => `<button data-setting="graphics" data-value="${v}" aria-pressed="${settings.graphics === v}" class="${settings.graphics === v ? 'on' : ''}">${GRAPHICS_TEXT[v]}</button>`).join('');
    $('setSound').innerHTML = SOUND.map(v => `<button data-setting="sound" data-value="${v}" aria-pressed="${settings.sound === v}" class="${settings.sound === v ? 'on' : ''}">${SOUND_TEXT[v]}</button>`).join('');
    for (const [id, v] of [['setFlyover', settings.flyover], ['setMotion', settings.reduceMotion]]) {
      const b = $(id);
      b.setAttribute('aria-checked', String(v)); b.textContent = v ? 'On' : 'Off'; b.classList.toggle('on', v);
    }
    $('setMotionSys').hidden = !systemReducesMotion() || settings.reduceMotion; // CZ4: the phone already asks for less motion
    $('setSaved').textContent = saved === false ? 'This browser can\'t save settings, so they only last until you close the page.' : 'Settings are saved on this device. They apply from the next hole you start.';
  }

  function changeSetting(name, value) {
    if (name === 'debug') settings.debug = !settings.debug;
    if (name === 'puttGrid') settings.puttGrid = value;
    if (name === 'flightCam') settings.flightCam = value;
    if (name === 'graphics' && GRAPHICS.includes(value)) settings.graphics = value;
    if (name === 'sound' && SOUND.includes(value)) settings.sound = value;
    if (name === 'hudStyle' && HUD_STYLE.includes(value)) settings.hudStyle = value;
    if (name === 'flyover') settings.flyover = !settings.flyover;
    if (name === 'reduceMotion') settings.reduceMotion = !settings.reduceMotion; // CZ4
    saved = onSettings(settings);
    renderSettings();
  }

  function show(name, opts = {}) {
    returnTo = name === 'settings' ? (opts.returnTo ?? null) : null;
    if (name === 'aiDiff' && !aiCourse) name = 'ai'; // no course picked yet
    // CZ4: the screen's content slides in from the right going forward, from the left going Back (index.html
    // #menu[data-dir]); none when the menu opens or the screen stays the same
    root.dataset.dir = root.classList.contains('hidden') || name === screen ? '' : PARENT[screen] === name ? 'back' : 'fwd';
    screen = name;
    if (name === 'solo' || name === 'ai') renderCourses(name === 'ai');
    if (name === 'aiDiff') renderDifficulty();
    if (name === 'settings') renderSettings();
    for (const s of root.querySelectorAll('[data-screen]')) s.hidden = s.dataset.screen !== name;
    root.classList.remove('hidden');
    document.body.classList.add('inMenu');
    root.scrollTop = 0;
    // Keyboard players land on the first button of the screen
    // (on the difficulty screen: Normal)
    const first = name === 'aiDiff' ? `[data-id="${DEFAULT_DIFFICULTY}"]` : 'button:not([disabled])';
    root.querySelector(`[data-screen="${name}"] ${first}`)?.focus({ preventScroll: true });
  }
  function hide() { returnTo = null; root.classList.add('hidden'); document.body.classList.remove('inMenu'); }
  function back() {
    if (screen === 'settings' && returnTo) { const f = returnTo; hide(); f(); return true; }
    if (!PARENT[screen]) return false;
    show(PARENT[screen]); return true;
  }

  return {
    show, hide, back,
    get visible() { return !root.classList.contains('hidden'); },
    get screen() { return screen; },
  };
}
