// The app: what lives for the whole visit (renderer, input listeners, debug overlay, menus, frame loop).
// Each hole is a disposable session (session.js, Gate A A2); the app forwards input and frames to it.
// Phase 7: the page opens on the main menu (menus.js): Solo plays a course as a round (Phase 6:
// summary card between holes, final scorecard), Practice plays one hole or a test spot. The pause
// menu (button or Esc) resumes, restarts the hole or quits to the menu.
// Dev and designer links skip the menu (core/menu.js DEV_PARAMS): ?set=<id> plays a round, ?hole=<id>
// or ?scenario=<id> one hole (X8), ?tune=NAME:value overrides tunables, ?seed=<n> fixes the wind,
// ?debug=1 opens the debug overlay (Gate A C5, for phones; ?debug=perf without the collider outlines, AP0). Any of them alone plays hole 1 as before. AP5: ?biome=<id> dresses the holes in another biome set (BIOME badge).
// Phase T: vs AI (Play → vs AI → course → difficulty) plays a round against 5 rivals; ?ai=easy|normal|hard
// plays the ?set= round (or the first Solo course) vs AI.
import * as THREE from 'three';
import { applyTune, tuneSummary } from '../core/tune.js';
import { MAX_FRAME_DT, TUNE, QUALITY } from '../core/config.js';
import { parseQuality, qualityChoice, msaaAt, msaaRung, dprCapAt, tooSlow, TOP_RUNG } from '../core/quality.js';
import { HOLES, SETS, resolveHole, getHole, resolveSet, readyHole } from '../holes/sets.js';
import { biomeSet, resolveBiome } from '../biomes/index.js';
import { createRound, isNewBest, toParText, bestId } from '../core/round.js';
import { resolveDifficulty, DEFAULT_DIFFICULTY } from '../core/rivals.js';
import { SCENARIOS, resolveScenario } from '../holes/scenarios.js';
import { parseSeed } from '../core/rng.js';
import { skipsMenu, PLAY_PARAMS, soloCourses } from '../core/menu.js';
import { createRenderer } from './scene.js';
import { createFinish } from './finish.js';
import { finishAt } from '../core/cozy.js';
import { bindInput, nowSeconds } from './input.js';
import { createDebug } from './debug.js';
import { createPerfMeter } from './perf.js';
import { createHoleSession } from './session.js';
import { createPlayer } from '../core/player.js';
import { createRoundUi, readBest, writeBest } from './roundUi.js';
import { createMenus } from './menus.js';
import { loadSettings, saveSettings } from './settings.js';
import { hudStyleShown } from '../core/hudLook.js';
import { setReduceMotion, setScrimBlur, bindCardTransitions } from './transitions.js';
import { createAssetCache } from './assets.js';
import { createAudio } from './audio.js';
import { ambienceFor } from '../core/sound.js';
import { setupHolePage, showLoading, showAssetNotice } from './hud.js';
import { modelFiles, loadingProgress, missingNotice } from '../core/assets.js';
import { LIBRARY } from '../biomes/library.js';
import { reportOnce, createFailStreak } from './errors.js';

const $ = id => document.getElementById(id);
// GB5 (Gate B compat B1): index.html shows "Loading…" on a disabled Tee off until the game's modules have loaded (this
// line runs only once every static import is in). A start-up error after this still turns it into "Can't start".
{ const b = $('startBtn'); if (b.hasAttribute('data-boot')) { b.removeAttribute('data-boot'); b.disabled = false; b.textContent = 'Tee off'; } }
const params = new URLSearchParams(location.search);
// ?tune= first, before anything reads the tunables (only whitelisted names, numbers, clamped)
const tune = applyTune(params.get('tune'));
// ?seed=<n> (0 included) replays the same wind (a round: the same winds, R7); otherwise each game gets a new one
const paramSeed = () => parseSeed(params.get('seed'));
const freshSeed = () => paramSeed() ?? (Date.now() >>> 0);
const settings = loadSettings();
// TL5: the sounds, for the whole visit. Nothing is made or fetched before the first tap / key, and nothing at
// all with Settings → Sound Off or ?sound=0 (a dev link: sound off for this visit).
const audio = createAudio({ level: settings.sound, forceOff: params.get('sound') === '0' });
audio.bindPage(document);
// HUD5: Settings → HUD style is the body's data-hud (index.html's token blocks), so it applies at once. ?hud=glass|paper
// (a dev link) shows that style for the visit, until the setting is changed; a bad value → the setting (then Paper).
let hudParam = params.get('hud');
const showHudStyle = () => { document.body.dataset.hud = hudStyleShown(hudParam, settings.hudStyle); };
showHudStyle();
// CZ4: Settings → Reduce motion (or the phone's own setting) and the cards' closing ghosts
setReduceMotion(settings.reduceMotion);
bindCardTransitions();
// AP5: ?biome=<id> dresses every hole of this visit in that biome set instead of its own (a dev and
// artist preview, never in a menu). Matched case-insensitively; an unknown id is ignored with a notice.
const requestedBiome = params.get('biome');
const biomeKey = (requestedBiome ?? '').trim().toLowerCase();
// GB9: the dev / test sets are not part of the game; a ?biome= link that names no real set loads them first
if (biomeKey && !biomeSet(biomeKey)) {
  try { await import('../biomes/dev-index.js'); } catch (e) { console.error('dev biome sets did not load', e); }
}
const biomeOverride = biomeKey && biomeSet(biomeKey) ? biomeKey : null;
// L4: ?quality=auto|0|1|2|3 overrides the Graphics setting for this visit (the owner's compare links: 0 = today's
// look, 3 = the lightest); an unknown value is ignored with a notice. qualityFloor = the fps safety net's lowest rung
// (Auto / Medium: a hole that ran below PERF_BUDGET.fpsFloor makes the next one start a rung lower, never back up).
const qualityParam = parseQuality(params.get('quality'));
const qualityPick = () => qualityParam ?? settings.graphics;
let qualityFloor = 0, fpsNet = null; // fpsNet = { frames, t, done }: the frame times of this hole's first seconds of play

// What a dev link asks for (the pre-Phase 7 behaviour), and the notices it needs on the first card
function launchFromUrl() {
  const notices = [];
  const requestedScenario = params.get('scenario');
  const { scenario, unknown: unknownScenario } = resolveScenario(requestedScenario);
  const requestedHole = params.get('hole');
  const { hole, unknown: unknownHole } = scenario ? { hole: getHole(scenario.hole), unknown: false } : resolveHole(requestedHole);
  // A round (Phase 6) from ?set=<id>, only when no single hole or scenario is asked for (those stay single-hole)
  const requestedSet = params.get('set');
  // Phase T: ?ai=<difficulty> plays the round vs AI (the first Solo course when no ?set= is given)
  const requestedAi = params.get('ai');
  const single = !!(scenario || requestedHole);
  const aiDifficulty = requestedAi == null || single ? null : resolveDifficulty(requestedAi) ?? DEFAULT_DIFFICULTY;
  const set = single ? null : resolveSet(requestedSet) ?? (aiDifficulty && !requestedSet ? resolveSet(soloCourses(SETS, HOLES)[0].id) : null);
  const unknownSet = !!requestedSet && !set && !single;
  if (unknownHole) {
    console.warn(`Pocket Links: unknown hole "${requestedHole}", playing ${hole.id} instead.`);
    notices.push(`There is no hole "${requestedHole}", so you're playing Hole ${hole.number}.`);
  }
  if (unknownScenario) {
    console.warn(`Pocket Links: unknown scenario "${requestedScenario}".`);
    notices.push(`There is no scenario "${requestedScenario}", so you're starting from the tee.`);
  }
  if (unknownSet) {
    console.warn(`Pocket Links: unknown hole set "${requestedSet}".`);
    notices.push(`There is no course "${requestedSet}", so you're playing Hole ${hole.number} on its own.`);
  }
  if (requestedAi != null && single) notices.push('?ai= plays a round, so it is ignored with ?hole= or ?scenario=.');
  else if (requestedAi != null && !resolveDifficulty(requestedAi) && set) notices.push(`There is no difficulty "${requestedAi}", so the rivals play on Normal.`);
  if (requestedBiome != null && !biomeOverride) {
    console.warn(`Pocket Links: unknown biome set "${requestedBiome}".`);
    notices.push(`There is no biome set "${requestedBiome}", so the hole keeps its own look.`);
  }
  if (params.has('quality') && qualityParam == null) notices.push(`There is no quality "${params.get('quality')}" (auto, 0, 1, 2 or 3), so the Graphics setting is used.`);
  if (tune.rejected.length) {
    console.warn('Pocket Links: ignored tune values', tune.rejected);
    notices.push(`Ignored in ?tune=: ${tune.rejected.map(r => `"${r.text}" (${r.why})`).join(', ')}.`);
  }
  const launch = set ? { kind: 'round', setId: set.id, ...(aiDifficulty ? { mode: 'ai', difficulty: aiDifficulty } : {}) } : scenario ? { kind: 'scenario', scenarioId: scenario.id } : { kind: 'hole', holeId: hole.id };
  return { launch, notices };
}
if (tune.set.length) { const b = $('tuned'); b.textContent = `TUNED · ${tuneSummary(tune)}`; b.hidden = false; }
if (biomeOverride) { const b = $('biomeBadge'); b.textContent = `BIOME: ${biomeOverride}`; b.hidden = false; }

// Gate A C2: no WebGL → a plain message on the intro card instead of a dead Tee off button
const canvas = $('game');
let renderer;
// CZL1: with the cozy finishing pass on, the scene is drawn into a render target that carries the MSAA (finish.js), so
// the canvas itself needs none (it only receives the full-screen pass)
const loadRung = msaaRung(qualityPick());
try { renderer = createRenderer(canvas, msaaAt(loadRung, TUNE) && !finishAt(loadRung, TUNE).pass); } catch (e) {
  window.__golfFail?.("Your browser can't show 3D graphics (WebGL is off or not supported), so the game can't start. Try another browser, or turn on hardware acceleration in the browser settings.", e);
  throw e;
}
// GB4 (Gate B compat B3): a phone can drop the WebGL context (tab in the background, low memory). Say so instead of a
// black screen: "Graphics stopped, tap to reload". preventDefault lets the browser give it back; Three.js then rebuilds
// its GPU state and the message goes away. A tap anywhere on the message reloads the page.
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); $('glLost').classList.remove('hidden'); window.__golfContextLost = true; });
canvas.addEventListener('webglcontextrestored', () => { $('glLost').classList.add('hidden'); window.__golfContextLost = false; });
$('glLost').addEventListener('click', () => location.reload());
// AP0: fps, draw calls, triangles and memory against the phone budget (debug overlay, __golf.perf())
// CZL1: the cozy finishing pass (grade, vignette, glow), set per hole from its quality rung (core/cozy.js finishAt)
const finish = createFinish(renderer);
renderer.info.autoReset = false; // the pass renders more than once a frame: renderSession resets the counts once per frame
const perf = createPerfMeter(renderer, () => session && { scene: session.scene, camera: session.camera }, () => finish.bytes());
const debug = createDebug($('debug'), perf);
// AP0: ?debug=perf opens the overlay without the collider outlines (K5), so fps and draw calls are
// the game's own (the owner's phone check); ?debug=1 as before
const perfOnly = params.get('debug') === 'perf';
const debugParam = params.get('debug') === '1' || perfOnly;
const outlinesOn = () => debug.visible && !perfOnly;

// The game being played: null in the menus. `game` = { launch, hole, seed, start, fromMenu } for a
// single hole (restart replays it), and `round` for a round.
let session = null, round = null, game = null;
// V4: the holes whose flyover has played in this game (a round, or one hole and its restarts)
const flown = new Set();
// V3 (PM on #63): the flight views of this game, so "not too many in a row" counts across the round
const flightHistory = [];
// SG1: the ▦ Slopes toggle (off at the start of the visit). The sessions share this object, so the choice stays for the round
// (and the rest of the visit); it is not saved in the settings.
const slopes = { on: false };
let paused = false;
const extraInfo = () => [
  ...(round?.mode === 'ai' ? [`vs AI  ${round.difficulty}  ${round.leaderboard().map(r => `${r.posText} ${r.id} ${toParText(r.toPar)}`).join(' · ')}`] : []),
  ...(round ? [`round  ${round.set.id}  hole ${Math.min(round.index + 1, round.length)}/${round.length}  round seed ${round.seed}  ${toParText(round.totals.toPar)} (${round.totals.strokes})`] : []),
  ...(tune.set.length ? [`tuned  ${tuneSummary(tune)}`] : []),
  ...(session ? [`biome  ${session.biome.id}${biomeOverride ? ' (?biome=)' : ''}`] : []),
];
// AP3: the model files of the round (core/assets.js, assets.js): loaded before a hole that needs them,
// kept across the round's holes, freed by endGame() (the round ends, quit to the menu, a new game).
const assets = createAssetCache();
let loadToken = 0, loading = null; // loading = { id } while a hole waits for its files (no session yet)
const biomeOf = h => resolveBiome(biomeOverride ?? h.biome); // AP5: the look
// Load a hole in place of the current one. When its biome set names model files that are not loaded yet,
// the hole's card shows a progress bar first and the session is built once they are settled (a missing
// file: its fallback piece and a notice). Otherwise (every hole today) it is built at once, as before.
// Returns the session, or null while the files load.
function loadHole(h, opts = {}) {
  audio.detach(); // TL5: the old hole's events stop reaching the sounds
  session?.dispose();
  finish.dispose(); // CZL1: its render targets are made again for the next hole
  session = null;
  const token = ++loadToken;
  const biome = biomeOf(h), files = modelFiles(biome, LIBRARY);
  if (assets.ready(files)) return buildHole(h, biome, files, opts);
  const hole = readyHole(h), compact = !!opts.round && opts.round.number > 1;
  setupHolePage(hole, opts.round ?? null, { links: !game?.fromMenu });
  showAssetNotice('');
  loading = { id: h.id };
  const progress = (done, total) => { if (token === loadToken) showLoading(compact, loadingProgress(done, total)); };
  assets.load(files, progress).then(() => {
    if (token !== loadToken) return; // another hole, a quit or a new game came first
    buildHole(h, biome, files, opts);
  });
  return null;
}
function buildHole(h, biome, files, opts) {
  loading = null;
  showLoading(false, null);
  // X12: holes are built and checked on first use, so only the holes played are paid for
  session = createHoleSession(readyHole(h), {
    renderer, input, seed: opts.seed, biome, models: assets.geometry /* AP3 */, start: opts.start ?? null, info: extraInfo, round: opts.round ?? null,
    puttGrid: settings.puttGrid, links: !game?.fromMenu,
    // V4: the flyover plays the first time a hole starts from its tee in this game (not from a scenario's spot)
    flyover: settings.flyover && !opts.start && !flown.has(h.id), classicCam: settings.flightCam === 'classic', flightHistory,
    slopes, // SG1: the ▦ Slopes toggle, kept from hole to hole for the visit
    quality: { choice: qualityPick(), floor: qualityFloor }, // L4: the hole's quality rung (core/quality.js pickRung)
    player: createPlayer(), // TL3: handedness (?tune=BC_LEFTY:1 maps in here), golfer, ball look
    // HC2: the hints' counts live with the settings (storage blocked: they still count for this visit)
    learned: settings, onLearned: () => saveSettings(settings),
  });
  // TL5: this hole's events play the sounds (detached before the hole is disposed); SND1: and its ambience beds play
  audio.attach(session.events, { ambience: ambienceFor({ biome: biome.id, hole: session.hole }) });
  // L4: the rung's pixel-ratio cap (rung 0: ?tune=DPR_CAP as before); resize() below applies it
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, dprCapAt(session.quality.rung, TUNE)));
  // CZL1: the finishing pass at the hole's rung (rungs 0-1 full, 2 no glow, 3 the grade only), MSAA as the rung says
  finish.configure(finishAt(session.quality.rung, TUNE), msaaAt(session.quality.rung, TUNE));
  setScrimBlur(session.quality.rung); // CZ4: the card scrim's blur only on the full rungs
  fpsNet = { frames: [], t: 0, done: false };
  if (!opts.start) flown.add(h.id);
  // AP3: a file that could not load is named on the card (its fallback piece is drawn)
  showAssetNotice(missingNotice(assets.failed(files)));
  // AP3 bonus: in a round, the next hole's files start loading in the background while this one plays
  if (round && opts.round) {
    const next = round.holeAt(round.index + 1);
    if (next) assets.prefetch(modelFiles(biomeOf(next), LIBRARY));
  }
  perf.resetPeak();
  session.showColliders(outlinesOn()); // K5: collider outlines show while the debug overlay is open
  resize();
  return session;
}

// While a menu or the pause menu is open, the game gets no input (the keys work the menu)
const active = () => !!session && !paused && !menus.visible;
const input = bindInput(canvas, {
  active,
  swing: t => session.onSwingInput(t),
  skip: () => session.skip(),
  view: (down, at) => session.onViewInput(down, at),
  slopes: () => session.onSlopesInput(), // SG1
  impactPress: (dx, dy, r, at) => session.onImpactPress(dx, dy, r, at), // BC5: the ball icon
  impactDrag: (dx, dy, r) => session.onImpactDrag(dx, dy, r),
  impactStep: (dx, dy) => session.onImpactStep(dx, dy),
  club: step => session.changeClub(step),
  canAim: () => active() && session.canAim(),
  start: () => !!session && session.start(),
  again: () => session?.again(),
  toggleDebug: () => { debug.toggle(); session.showColliders(outlinesOn()); },
  pause: () => pauseGame(),
  escape,
});

// Gate A C6: on iOS Safari the visible area changes with the browser bars and after a rotation
// without a window resize, so listen to the visual viewport too.
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  session?.resize(w, h);
}
window.addEventListener('resize', resize);
window.visualViewport?.addEventListener('resize', resize);

// =====================================================================
// Starting and ending a game (Phase 7). Every start goes through endGame() first, so nothing from the
// last game (session, round, timers, cards, pause) is left over (M6).
// =====================================================================
// launch = core/menu.js: { kind: 'round', setId } | { kind: 'hole', holeId } | { kind: 'scenario', scenarioId }
// opts = { fromMenu, notices: [] (start-up notices for the first card) }
function startGame(launch, { fromMenu = true, notices = [] } = {}) {
  endGame();
  flown.clear(); // V4: a new game shows each hole's flyover again
  flightHistory.length = 0; // V3: and the flight-view rules start over
  menus.hide();
  game = { launch, fromMenu };
  debug.show(settings.debug || debugParam);
  const n = $('notice');
  if (launch.kind === 'scenario') {
    const sc = resolveScenario(launch.scenarioId).scenario;
    notices = [...notices, `Test spot: ${sc.name}. ${sc.text}`];
    // A scenario restarts from this seed on every try: first load, Restart and "Play again" (F1)
    const seed = paramSeed() ?? sc.seed;
    Object.assign(game, { hole: getHole(sc.hole), seed, start: { ...sc, seed } });
  } else if (launch.kind === 'hole') {
    Object.assign(game, { hole: getHole(launch.holeId), seed: freshSeed(), start: null });
  }
  n.textContent = notices.join(' '); n.hidden = !notices.length; n.className = 'notice';
  if (launch.kind === 'round') startRound(resolveSet(launch.setId), freshSeed(), launch);
  else loadHole(game.hole, { seed: game.seed, start: game.start });
}

// Back to a clean page: no hole, no round, no cards, no pause
function endGame() {
  audio.detach();
  session?.dispose();
  finish.dispose(); // CZL1
  session = null; round = null; game = null;
  // AP3: the round's model files are freed, and a hole still waiting for its files is dropped
  loadToken++; loading = null; showLoading(false, null); showAssetNotice('');
  assets.clear();
  setPaused(false);
  roundUi.hide();
  for (const id of ['intro', 'result', 'holeCard']) $(id).classList.add('hidden');
  $('notice').hidden = true;
  $('pauseBtn').hidden = true;
}

function toMenu(screen = 'main') {
  endGame();
  debug.show(false);
  // A dev link that named what to play is dropped from the address, so a reload shows the menu too
  // (?tune=, ?seed=, ?debug= stay: they belong to the whole visit)
  if (PLAY_PARAMS.some(k => params.has(k))) {
    for (const k of PLAY_PARAMS) params.delete(k);
    const q = params.toString();
    history.replaceState(null, '', location.pathname + (q ? `?${q}` : '') + location.hash);
  }
  menus.show(screen);
}

// =====================================================================
// Pause menu (M3): Resume, Restart hole, Settings (HUD7), Quit to menu (a round asks first)
// =====================================================================
const canPause = () => !!session && !paused && !menus.visible && session.state !== 'result';
function setPaused(on) {
  paused = on;
  audio.setPaused(on); // SND1: the ambience beds go silent while paused
  $('pause').classList.toggle('hidden', !on);
  $('pauseMain').hidden = false; $('quitConfirm').hidden = true;
}
function pauseGame() {
  if (!canPause()) return;
  session.pause();
  setPaused(true);
  $('pauseSub').textContent = round ? `${round.set.name}${round.mode === 'ai' ? ' vs AI' : ''} · Hole ${round.current.number} of ${round.length}` : `Practice · Hole ${session.hole.number}`;
  $('resumeBtn').focus({ preventScroll: true });
}
function resumeGame() {
  if (!paused) return;
  setPaused(false);
  session?.resume();
}
// Restart hole: the same hole again from the tee (or the test spot), with the same wind. In a round
// the hole's score isn't recorded yet (pause is closed once the hole is over), so it just starts over.
function restartHole() {
  if (!session) return;
  setPaused(false);
  if (round) loadRoundHole();
  else loadHole(game.hole, { seed: game.seed, start: game.start });
}
function quitGame(confirmed = false) {
  if (round && !confirmed) {
    $('pauseMain').hidden = true; $('quitConfirm').hidden = false;
    $('quitText').textContent = `Quit this round? Your ${round.totals.played ? `score after ${round.totals.played} hole${round.totals.played > 1 ? 's' : ''}` : 'round'} will be lost.`;
    $('quitNoBtn').focus({ preventScroll: true });
    return;
  }
  toMenu();
}
$('resumeBtn').addEventListener('click', resumeGame);
$('restartBtn').addEventListener('click', restartHole);
$('quitBtn').addEventListener('click', () => quitGame());
// HUD7: Settings from the pause menu. The game stays paused under it; Back / Esc return to the pause menu.
$('pauseSettingsBtn').addEventListener('click', () => {
  $('pause').classList.add('hidden');
  menus.show('settings', { returnTo: () => { if (!paused) return; $('pause').classList.remove('hidden'); $('pauseSettingsBtn').focus({ preventScroll: true }); } });
});
$('quitYesBtn').addEventListener('click', () => quitGame(true));
$('quitNoBtn').addEventListener('click', () => { $('quitConfirm').hidden = true; $('pauseMain').hidden = false; $('resumeBtn').focus({ preventScroll: true }); });
$('introMenuBtn').addEventListener('click', () => (round ? (pauseGame(), quitGame()) : toMenu()));
$('resultMenuBtn').addEventListener('click', () => toMenu());

// Esc: back out of whatever is open (quit question → pause menu → game; menu → the screen before)
function escape() {
  if (paused && menus.visible) { menus.back(); return; } // HUD7: Settings opened from the pause menu
  if (paused) { if (!$('quitConfirm').hidden) $('quitNoBtn').click(); else resumeGame(); return; }
  if (menus.visible) { menus.back(); return; }
  if (roundUi.back()) return; // CZ3: the scorecard so far → back to its summary card
  pauseGame();
}

// =====================================================================
// Rounds (Phase 6, DESIGN §8). A course of any length; each hole is a fresh session in this page (A2).
// =====================================================================
const roundUi = createRoundUi({ next: nextHole, again: playAgain, menu: () => toMenu() });

// launch.mode 'ai' (Phase T): the same round against the rivals at launch.difficulty
function startRound(set, roundSeed, { mode = 'solo', difficulty = DEFAULT_DIFFICULTY } = {}) {
  round = createRound(set, { seed: roundSeed, getHole, mode, difficulty });
  loadRoundHole();
}
function loadRoundHole() {
  const c = round.current;
  roundUi.hide();
  if (c.index > 0) $('notice').hidden = true; // start-up notices belong to the first hole
  loadHole(c.hole, { seed: c.seed, round: { number: c.number, of: c.of, onDone: holeDone } });
}
// The hole is over (play.finished): score it and show the summary card
function holeDone(finished) {
  const row = round.record(finished);
  roundUi.showSummary(row, round);
}
// The summary card's button: the next hole, or the final scorecard after the last one
function nextHole() {
  if (!round || round.cards.length <= round.index) return;
  if (round.advance()) { loadRoundHole(); return; }
  $('summary').classList.add('hidden');
  // Personal best per course and mode (Phase T: vs AI has its own)
  const set = round.set, t = round.totals, id = bestId(set.id, round.mode), prev = readBest(id), isNew = isNewBest(prev, t);
  if (isNew) writeBest(id, { strokes: t.strokes, toPar: t.toPar, seed: round.seed, date: new Date().toISOString().slice(0, 10) });
  roundUi.showScorecard(round, { prev, isNew });
}
// Play again: a brand-new round from hole 1 (nothing carries over: scorecard, strokes, timers, wind, ball)
function playAgain() {
  if (!round) return;
  const set = round.set, g = game, opts = { mode: round.mode, difficulty: round.difficulty ?? DEFAULT_DIFFICULTY };
  endGame();
  flown.clear(); // V4: once per hole per round, and this is a new round
  flightHistory.length = 0;
  game = g;
  startRound(set, freshSeed(), opts);
}

const menus = createMenus({
  sets: SETS, holes: HOLES, scenarios: SCENARIOS, readBest: (setId, mode) => readBest(bestId(setId, mode)), settings,
  onLaunch: l => startGame(l, { fromMenu: true }),
  onSettings: s => { audio.setLevel(s.sound); hudParam = null; showHudStyle(); setReduceMotion(s.reduceMotion); return saveSettings(s); }, // TL5: Sound applies at once; HUD5: so does the HUD style; CZ4: and Reduce motion
});

if (skipsMenu(params)) {
  const { launch, notices } = launchFromUrl();
  startGame(launch, { fromMenu: false, notices });
} else {
  $('intro').classList.add('hidden');
  menus.show('main');
}

// =====================================================================
// Main loop: physics in fixed 1/240 s steps (core/play.js advance), drawing every frame
// =====================================================================
// THREE.Timer (Clock is deprecated since r183, AP2). update() with no timestamp reads performance.now(),
// as Clock did. (tools/baseline.mjs replaces Timer.getDelta with a fixed frame time.)
const timer = new THREE.Timer();
// X82: the next frame is asked for first, so an error in one frame can't stop the loop. It is told once; when nothing
// but failed frames come for FRAME_ERROR.giveUp s, the player is offered a reload (a good frame takes that away again).
const failing = createFailStreak();
function frame() {
  requestAnimationFrame(frame);
  try {
    step();
    failing.ok();
    if (!$('frameStuck').classList.contains('hidden')) $('frameStuck').classList.add('hidden');
  } catch (e) {
    reportOnce('frame loop', e);
    if (failing.fail(performance.now())) {
      $('frameStuckRound').hidden = !round;
      $('frameStuck').classList.remove('hidden');
    }
  }
}
$('frameStuckBtn').addEventListener('click', () => location.reload());
function step() {
  timer.update();
  const rawDt = timer.getDelta();
  const dt = Math.min(rawDt, MAX_FRAME_DT);        // game time (capped so a hiccup can't teleport the ball)
  // The meter runs on real time (S16): this frame's time, on the same clock as the input events' timeStamp.
  // Paused (M3): nothing moves, the hole is still drawn under the pause menu. In the menus: no hole at all.
  if (session) {
    if (!paused) session.frame(dt, nowSeconds());
    watchFps(rawDt);
    debug.frame(rawDt, session.debugText);
    const showPause = canPause() && session.state !== 'intro';
    if ($('pauseBtn').hidden === showPause) $('pauseBtn').hidden = !showPause;
    renderSession();
    perf.frame(rawDt);
  }
}
// L4: the fps safety net (QUALITY.fpsNet, ?tune=FPS_NET:0 = off). Auto / Medium only: the frame times of the first
// fpsNet.seconds s of play on a hole (not under its card, the flyover, the result, a menu or the pause menu); when
// they were too slow (core/quality.js tooSlow), the next hole starts one rung lower. Never mid-hole, never back up.
function watchFps(dt) {
  const q = session.quality;
  if (!fpsNet || fpsNet.done || TUNE.FPS_NET < 0.5 || qualityChoice(q.choice).exact) return;
  if (paused || menus.visible || document.hidden || ['intro', 'flyover', 'result'].includes(session.state)) return;
  fpsNet.frames.push(dt); fpsNet.t += dt;
  if (fpsNet.t < QUALITY.fpsNet.seconds) return;
  fpsNet.done = true;
  if (tooSlow(fpsNet.frames) && q.rung < TOP_RUNG) qualityFloor = Math.max(qualityFloor, q.rung + 1);
}
// (tools/baseline.mjs replaces the renderer.render line to skip drawing). CZL1: finish.begin / end wrap it in the cozy
// finishing pass (or draw straight to the canvas when it is off); the draw-call counts are reset once per frame.
const renderSession = () => {
  renderer.info.reset();
  finish.begin();
  renderer.render(session.scene, session.camera);
  finish.end(session.glowBoost); // CZL3: the glow lifts a little as the ball drops
};
requestAnimationFrame(frame);
window.__golfStarted = true; // the boot check in index.html stays quiet from here on (Gate A C2)

// Handy for testing in the browser console and for tools/. Forwards to the current hole session.
const api = () => session.test;
window.__golf = {
  get hole() { return api().hole; }, get play() { return api().play; }, get meter() { return api().meter; },
  get scenario() { return game?.launch.kind === 'scenario' ? game.launch.scenarioId : null; }, tune: tune.set,
  // AP5: the biome set the current hole is drawn with (its id), and the far ground's colour as drawn (tools/session-check.mjs)
  get biome() { return session?.biome.id ?? null; }, get groundColour() { return '#' + session?.scene.getObjectByName('far ground')?.material.color.getHexString(); },
  // AP3: state is 'loading' while a hole waits for its model files (no session yet)
  get state() { return session ? api().state : loading ? 'loading' : null; }, get ball() { return api().play.ball.pos; }, get strokes() { return api().play.strokes; },
  get clubIdx() { return api().play.clubIdx; }, set clubIdx(v) { api().play.setClub(v); },
  get aim() { return api().play.aim; }, set aim(v) { api().play.setAim(v); },
  get wind() { return api().wind; }, swing: () => session.onSwingInput(),
  // TL3: the current hole's session events (on / off / count; core/events.js SESSION_EVENTS) and its player
  get events() { return api().events; }, get player() { return session?.player ?? null; },
  audio: () => ({ ...audio.info, level: audio.level, attached: audio.attached }), // TL5 (tools): what the sound has made and loaded
  surfaceAt: (x, z) => api().surfaceAt(x, z), heightAt: (x, z) => api().heightAt(x, z), gradAt: (x, z) => api().gradAt(x, z),
  get HOLE() { return api().HOLE; }, get WATER_Y() { return api().WATER_Y; }, slopeText: () => api().slopeText(),
  place: (x, z) => api().place(x, z),
  testHit: (pw, acc = 0, outcome = 'normal') => api().testHit(pw, acc, outcome),
  skip: () => api().skip(), get canSkip() { return api().canSkip; },
  get warn() { return api().warn; }, get collidersShown() { return api().collidersShown; },
  // Phase BC (BC5): the impact point (the ball icon shows it on the next frame)
  get impact() { return api().play.impact; }, setImpact: pt => api().play.setImpact(pt), get marks() { return api().play.aimMarks(); },
  // Phase V: the view button (V2) and the camera
  get flight() { return api().flight; }, get flightHistory() { return api().flightHistory; }, get flyover() { return api().flyover; },
  slopeGrid: () => api().slopeGrid(), slopesTap: () => api().slopesTap(), // SG1 (tools): the slope grid's state / the toggle
  get view() { return api().view; }, viewTap: () => api().viewTap(), get camFrame() { return api().camFrame; }, cameraAt: () => api().cameraAt(),
  // A2: unload the current hole and load another one in place (tools/session-check.mjs); renderer
  // memory as Three.js counts it (geometries, textures, shader programs)
  loadHole: (id, seedOverride) => { loadHole(getHole(id), { seed: seedOverride ?? game?.seed }); return id; },
  // AP3: the round's model cache (tools/session-check.mjs): files known, and whether a hole waits for its files
  get assets() { return { files: assets.size, loading: !!loading }; },
  ballQuat: () => session?.scene.getObjectByName('ball')?.quaternion.toArray() ?? null, // X53c: the drawn ball's turn (tools)
  objectNames: () => session?.scene.children.map(o => o.name) ?? [],
  smallProps: () => api().smallProps(), // AP7c: { scattered, drawn, drawCalls, tris, nearestToBall } or null
  trail: () => api().trail(), // CZL3: { kind (line | ribbon | rainbow), ribbon / glow drawn, wiggling }
  juice3d: () => api().juice3d(), // J3 / J4: { bits (a puff or the splash drops drawn), rings (splash rings drawn) }
  motion: () => api().motion(), // CZL2: { on (strengths), fluff, butterflies, butterfliesVisible, birds, smoke, clouds, wind, gust }
  cableway: () => api().cableway(), // MP1: { towers, cabins: [{ x, y, z, turn }], run (m), length (m), hidden, cablesHidden } or null
  bigProps: () => api().bigProps(), // AP7e: { drawn, skipped, drawCalls, tris, props: [{ id, x, y, z, turn, scale }] }
  fences: () => api().fences(), // AP7f: { drawn, skipped, drawCalls, tris, posts }
  naturals: () => api().naturals(), // VP2: { drawn, drawCalls, tris, seeThrough, swing }
  eventProps: () => api().eventProps(), // AP7g: { drawn, skipped, drawCalls, tris, props: [{ id, x, y, z, turn, scale }] }
  // Phase 6: the round (null when playing a single hole)
  get round() { return round && { set: round.set.id, seed: round.seed, index: round.index, length: round.length, done: round.done, cards: round.cards.map(r => ({ ...r })), totals: round.totals, holeSeed: round.current?.seed ?? null,
    // Phase T: vs AI (null in solo)
    mode: round.mode, difficulty: round.difficulty, rivals: round.rivals?.map(r => ({ id: r.id, name: r.name, skill: r.skill, strokes: [...r.strokes] })) ?? null,
    leaderboard: round.leaderboard() }; },
  nextHole: () => nextHole(),
  playAgain: () => playAgain(),
  renderInfo: () => ({ ...renderer.info.memory, programs: renderer.info.programs?.length ?? 0 }),
  finish: () => ({ active: finish.active }), // CZL1 (tools): whether the cozy finishing pass draws this hole
  // AP0 (tools/perf-check.mjs): fps, draw calls, triangles, memory and their rating against
  // PERF_BUDGET; perfBreakdown() = draw calls by kind of object in the current view (for AP1)
  perf: () => perf.numbers(), perfBreakdown: () => perf.breakdown(), perfResetPeak: () => perf.resetPeak(),
  // L4: the hole's quality rung { rung, fits, estimate: { tee, flyover } | null, choice, floor } and the fps net's floor
  quality: () => session && { ...session.quality, netFloor: qualityFloor },
  // Phase 7 (M6, tools/menu-check.mjs): the menus and the pause menu
  app: {
    get menu() { return menus.visible ? menus.screen : null; },
    get playing() { return !!session; }, get paused() { return paused; },
    get timers() { return session?.timerCount ?? 0; }, get debugOpen() { return debug.visible; },
    get game() { return game && { ...game.launch }; },
    start: l => startGame(l), pause: pauseGame, resume: resumeGame, restart: restartHole, quit: quitGame, toMenu,
    settings,
  },
};
