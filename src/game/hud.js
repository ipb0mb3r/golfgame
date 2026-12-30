// HUD: scorecard panel, club box, swing meter, wind arrow, flash messages and the cards.
import { M2Y, MPS_TO_MPH, TIMING, HUD, TUNE, UI_COLORS, METER_LOOK, WARN_MARK } from '../core/config.js';
import { swingClicks } from '../core/swing.js';
import { meterPct as barPct, barLayout, sparkPaths } from '../core/meterLook.js';
import { isAimGuide } from '../core/states.js';
import { minimapTicks } from '../core/play.js';
import { dist2D, dirFromAim, rightFromAim, holeLength } from '../core/vec.js';
import { flagColour, minimapColours, holeTreeLooks } from '../core/biome.js';
import { LIBRARY } from '../biomes/library.js';
import { shoreMapColour } from '../core/backdrop.js';
import { esc } from '../core/esc.js';
import { lieMatters, teachingLearned } from '../core/calmHud.js';
import { COURSES } from '../holes/sets.js';
import { SURFACE_LOOKS } from '../core/surfaces.js';
import { flashColors } from '../core/hudLook.js';

const $ = id => document.getElementById(id);
export const yd = m => Math.round(m * M2Y);
const HINTS = {
  aim: 'Aim and pick a club, then click or press Space to swing',
  power: 'Click again to set POWER',
  grace: 'MAX! Click now for full power',
  nopower: 'No power! Click for a mini shot, or wait to cancel',
  runon: 'Power set! Wait for the marker to come back for ACCURACY', // SW1
  accuracy: 'Click on the green line for a straight shot!',
  flyover: 'Tap to skip the flyover', // V4
};
// S14: a putt is 2 clicks (start, power); the hints that differ
const PUTT_HINTS = {
  ...HINTS,
  aim: 'Putt: click to start, click again to set power',
  power: 'Click again to set POWER (the putt rolls straight)',
  nopower: 'No power! Click for a mini putt, or wait to cancel',
};
// S18: where the default aim points (PM on PR #27: how a new player learns the aim rule).
// S19: 'chip' = the cup because the ball is within CHIP_AIM_RANGE of it (any surface), and the line says so.
// K4: the hint while aiming when the shot would hit an obstacle (play.aimWarning)
const WARN_TEXT = { trunk: 'a tree', leaves: 'the trees', boulder: 'a rock', stump: 'the stump', log: 'the fallen log',
  rock: { boulder: 'the big boulder', slab: 'the flat rock', crag: 'the rocky peak', cliff: 'the cliff' } }; // MP2: by its look
// X70: which shot hits it: full power, or the shot that stops at the target (w.to = play.targetKind). There is no
// power mark on a full shot (S22), so the words name the target, never a number. Both: no power named at all.
const WARN_TO = { cup: 'Played to the flag, this shot', chip: 'Played to the flag, this shot', green: 'Played to the green, this shot',
  layup: 'Played to the lay-up spot, this shot', spot: 'Played to the target, this shot', tee: 'Just under full power, this shot' };
const warnShot = w => w.at === 'both' ? 'This shot' : w.at === 'pin' ? WARN_TO[w.to] ?? WARN_TO.spot : 'At full power this shot';
// ...and only what helps: less power when only the full shot hits; else the club that gets over (X76), when one does
const warnAdvice = w => `aim around it${w.at === 'full' ? ' or change your power' : w.club ? ` or use the ${w.club}` : ''}`;
// X72: a hit this close can't be played over or under at any power, so no distance and no word about the power
const nearHint = what => {
  const many = what.endsWith('s'); // ("the trees")
  return `⚠ ${what[0].toUpperCase()}${what.slice(1)} ${many ? 'are' : 'is'} right in front of you: aim around ${many ? 'them' : 'it'}`;
};
const warnName = w => WARN_TEXT[w.kind][w.look] ?? WARN_TEXT[w.kind];
export const warnHint = w => w.dist < WARN_MARK.near ? nearHint(warnName(w)) : `⚠ ${warnShot(w)} hits ${warnName(w)} (${yd(w.dist)} yd): ${warnAdvice(w)}`;
const FLASH_BAND = 60, FLASH_MIN_W = 120; // px: panels this close above/below the flash text count as beside it
const FLASH_TILT = Math.sin(3 * Math.PI / 180); // HUD3: the stamp's −3° tilt (index.html #msg)

export function holeHref(id) { return `?hole=${encodeURIComponent(id)}`; }

// Fill in the page for this hole: titles, intro card, links, minimap size.
// In a round (Phase 6) `round` = { number, of }: the hole is numbered by its place in the round
// ("Hole 4 of 9"), and the links to other holes are hidden (the round moves on by itself, A6).
// links = false hides them too (a hole started from the menu: the menu is the way to other holes, M0).
// HC1: the cards show no notes (owner: the player finds the hole out by playing it). The hole file's intro
// steps, blurb, tagline, subtitle and grid sentence are the designers' notes; of the intro only the links show.
export function setupHolePage(hole, round = null, { links = true } = {}) {
  const yards = yd(holeLength(hole)); // K12: along the play line on a dogleg
  const num = round ? round.number : hole.number;
  document.title = round ? `Pocket Links: Hole ${num} of ${round.of}` : `Pocket Links: Hole ${num}`;
  // HUD4: the compact pill. HUD8: on a 320 px phone "Hole" is shortened to "H" (index.html .wordLong / .wordShort) so the Par is never cut off
  $('holeTitle').innerHTML = `<span class="wordLong">Hole </span><span class="wordShort">H</span>${round ? `${num}/${round.of}` : num} · Par ${hole.par}`;
  $('holeTitle').setAttribute('aria-label', round ? `Hole ${num} of ${round.of}, par ${hole.par}` : `Hole ${num}, par ${hole.par}`);
  const it = hole.intro;
  const bigNumber = `Hole ${esc(num)}` + (round ? ` <small>of ${esc(round.of)}</small>` : '');
  const course = COURSES.find(c => c.holes.includes(hole))?.name ?? ''; // the prototype and dev holes have none
  $('introCourse').textContent = course;
  $('introCourse').hidden = !course;
  $('introTitle').innerHTML = bigNumber;
  $('introSub').textContent = `Par ${hole.par} · ${yards} yards`;
  for (const [id, link] of [['introLink', it.link], ['resultLink', it.resultLink]]) {
    const a = $(id);
    if (link && !round && links) { a.href = holeHref(link.hole); a.textContent = link.text; a.parentElement.style.display = ''; } else a.parentElement.style.display = 'none';
  }
  // Phase 6 (PM on PR #38): holes 2+ of a round open with a compact card instead of the full intro
  if (round) {
    const straight = yd(dist2D(hole.tee, hole.cup));
    $('holeCardTitle').innerHTML = bigNumber;
    $('holeCardSub').textContent = `Par ${hole.par} · ${straight} yd` + (yards > straight ? ` · plays ${yards} yd` : '');
  }
  // S22 (owner on PR #53): the minimap is MINIMAP_SCALE × the hole's size (canvas pixels too, so it stays sharp)
  const mm = hole.scenery.minimap, root = document.documentElement.style, k = TUNE.MINIMAP_SCALE;
  const px = v => Math.round(v * k);
  $('minimap').width = px(mm.w); $('minimap').height = px(mm.h);
  root.setProperty('--mm-w', `${px(mm.w)}px`);
  root.setProperty('--mm-mobile-w', `${px(mm.mobileW)}px`);
  root.setProperty('--mm-mobile-h', `${px(mm.mobileH)}px`);
  root.setProperty('--mm-h', `${px(mm.h)}px`);
  fitMinimap();
}

// S22 (owner on PR #53): the bigger minimap keeps its shape and shrinks only as far as it must to end
// above the bottom panel (meter, controls), where it is above it; a minimap right of the panel (a wide
// landscape screen) may run down to the bottom edge. ⏩ Skip may sit over its corner while the ball
// moves (PM on PR #53: Skip only shows then; a bigger minimap matters more). Called when a
// hole loads and on every resize (session.resize). Before S22 a CSS rule capped it at 100vh − 240 px.
// AP3: the loading line on the hole's card (the intro card, or the compact hole card for holes 2+ of a
// round) while its model files load: progress = core/assets.js loadingProgress, or null to hide it.
// The card's start (Tee off / tap) waits until the hole is built. notice = the missing-files text ('' = none).
export function showLoading(compact, progress) {
  for (const [card, id] of [['intro', 'introLoad'], ['holeCard', 'holeCardLoad']]) {
    const el = $(id), on = !!progress && (card === 'holeCard') === compact;
    el.hidden = !on;
    if (on) { el.querySelector('i').style.width = `${progress.pct}%`; el.querySelector('span').textContent = progress.text; }
  }
  if (progress) { $('intro').classList.toggle('hidden', compact); $('holeCard').classList.toggle('hidden', !compact); }
  $('startBtn').disabled = !!progress;
  document.querySelector('#holeCard .tapHint').hidden = !!progress;
}
export function showAssetNotice(text) {
  for (const id of ['introAssetNotice', 'holeCardAssetNotice']) { const el = $(id); el.textContent = text; el.hidden = !text; }
}

export function fitMinimap() {
  const mm = $('minimap'), bottom = $('bottom');
  if (!mm || !bottom) return;
  mm.style.width = mm.style.height = '';
  const r = mm.getBoundingClientRect(), b = bottom.getBoundingClientRect();
  if (!r.height) return;
  const { gap, minH } = HUD.minimapFit;
  const aspect = r.width / r.height, screenFloor = (window.visualViewport?.height ?? window.innerHeight) - gap;
  // The tallest it can be at a given height h: its width w = h × aspect, right edge fixed
  const fits = h => {
    const left = r.right - h * aspect;
    let floor = screenFloor;
    if (left < b.right) floor = Math.min(floor, b.top - gap); // over the panel
    return r.top + h <= floor;
  };
  if (fits(r.height)) { sideWidth(); return; }
  // Two ways to fit: stay above the panel, or get narrow enough to sit right of it (wide landscape)
  let lo = 0, hi = r.height;
  for (let k = 0; k < 20; k++) { const mid = (lo + hi) / 2; if (fits(mid)) lo = mid; else hi = mid; }
  const narrow = Math.min(r.height, (r.right - b.right - gap) / aspect, screenFloor - r.top);
  const h = Math.max(lo, narrow > 0 ? narrow : 0, minH);
  mm.style.height = `${Math.floor(h)}px`; mm.style.width = `${Math.floor(h * aspect)}px`;
  sideWidth();
}
// HUD4: the top-left pill and chips end with "…" before they reach the wind box and the minimap (index.html --side-w)
function sideWidth() {
  const side = $('side');
  if (side) document.documentElement.style.setProperty('--side-w', `${Math.ceil(side.getBoundingClientRect().width)}px`);
}

// HUD10a: ball C's ball, an inline SVG drawn once into #impactBall (UI spec docs/ui/cozy/bar/SPEC.md §3): a cream radial
// shade, dimples (stronger near the middle), a soft shine top-left, dashed guide lines, a small centre ring and a thin
// warm rim (its shade colours: index.html --ib-hi / --ib-mid / --ib-lo). viewBox units = px of the 58 px ball. The dot (#impactDot) and the input stay as before (BC5).
function drawImpactBall() {
  const ball = $('impactBall');
  if (!ball || ball.querySelector('svg')) return;
  const S = 58, r = S / 2 - 2, step = 7;
  let dots = '';
  for (let y = -r; y <= r; y += step) for (let x = -r; x <= r; x += step) {
    const xx = x + ((y / step) % 2 ? step / 2 : 0), d = Math.hypot(xx, y);
    if (d > r - 4) continue;
    const k = 1 - d / r;
    dots += `<circle cx="${xx.toFixed(1)}" cy="${y.toFixed(1)}" r="${(1.3 + k * 0.9).toFixed(2)}" fill="rgba(120,110,85,${(0.1 + k * 0.1).toFixed(3)})"/>`;
  }
  const g = n => n.toFixed(1);
  ball.insertAdjacentHTML('afterbegin', `<svg viewBox="${-S / 2} ${-S / 2} ${S} ${S}" aria-hidden="true">
    <defs><radialGradient id="impactShade" cx="38%" cy="32%" r="75%"><stop offset="0" style="stop-color:var(--ib-hi)"/><stop offset=".55" style="stop-color:var(--ib-mid)"/><stop offset="1" style="stop-color:var(--ib-lo)"/></radialGradient></defs>
    <circle r="${S / 2}" fill="url(#impactShade)"/>${dots}
    <ellipse cx="${g(-r * 0.32)}" cy="${g(-r * 0.42)}" rx="${g(r * 0.32)}" ry="${g(r * 0.18)}" fill="rgba(255,255,255,.75)" transform="rotate(-25 ${g(-r * 0.32)} ${g(-r * 0.42)})"/>
    <path d="M0 ${-r + 5}V${r - 5}M${-r + 5} 0H${r - 5}" stroke="rgba(59,58,51,.22)" stroke-width="1" stroke-dasharray="2 3"/>
    <circle r="${g(r * 0.22)}" fill="none" stroke="rgba(59,58,51,.3)" stroke-width="1"/>
    <circle r="${S / 2 - 0.5}" fill="none" stroke="rgba(120,105,70,.35)" stroke-width="1"/></svg>`);
}

// SF1: the HUD's "Stroke: N" (the coming stroke while aiming), never above the stroke limit the card shows
export const strokeShown = (play, aiming) => Math.min(play.strokes + (aiming ? 1 : 0), play.hole.maxStrokes);

// learned = { swingsLearned, puttsLearned } (HC2: the settings object; read on every update)
export function createHud(play, learned) {
  const { cup, terrain, surfaces, wind, bag } = play;
  let msgTimer = 0;
  // Where a meter value sits on the bar (%). The left end is METER_MIN (the accuracy side), or 0 for a
  // putt (S14: no accuracy side, see layoutBar). HUD9a: the rule and the bar's parts are core/meterLook.js's
  let barPutt = null;
  const meterPct = p => barPct(p, !!barPutt);
  drawImpactBall();
  // S14: the bar for a putt (2 clicks) shows only the power side; for every other club the accuracy
  // side too. Lays out the parts that depend on where the bar starts.
  // HUD9a (bar A): the 25 / 50 / 75 % notches (S22: POWER_SECTIONS equal parts) and the 25 / 50 / 75 / 100 labels under the track
  function layoutBar(putt) {
    if (putt === barPutt) return;
    barPutt = putt;
    const { notches, nums } = barLayout({ putt });
    $('sections').replaceChildren(...notches.map(at => Object.assign(document.createElement('div'), { style: `left:${at}%` })));
    $('meterNums').replaceChildren(...nums.map(n => Object.assign(document.createElement('span'), { textContent: n.text, style: `left:${n.at}%` })));
    $('meterFill').style.left = `${meterPct(0)}%`;
    $('meterWrap').classList.toggle('putt', putt);
    $('accLabel').textContent = putt ? 'Putt' : '◀ accuracy'; // HUD2: the putt bar's left label
  }
  layoutBar(false);
  // The lie on the meter (S11): the sweet zone at its real width (SWEET × sweetScale) and the
  // grayed-out part above the power cap. HUD9a: the zone is a mint wash on the track with the perfect line at P, and the
  // accuracy target under the track (the strip, the sweet zone's width, and the ▲ at P), so the marker never hides it.
  // A putt hides them (index.html #meterWrap.putt).
  let lieShown = '';
  function drawLie({ maxPower, sweetScale }) {
    const key = `${barPutt}|${maxPower}|${sweetScale}`;
    if (key === lieShown) return;
    lieShown = key;
    const { sweet, perfect } = barLayout({ putt: barPutt, sweetScale });
    if (sweet) {
      for (const id of ['sweet', 'target']) { const st = $(id).style; st.left = `${sweet.l}%`; st.width = `${sweet.w}%`; }
      for (const id of ['perfectLine', 'targetTri', 'barSpark']) $(id).style.left = `${perfect}%`;
    }
    const cap = $('capShade').style;
    cap.left = `${meterPct(maxPower)}%`; cap.display = maxPower < 1 ? 'block' : 'none';
  }
  // "Rough · max 85% · harder timing". A putt has no timing (S14), so no timing part.
  function lieText({ maxPower, sweetScale }, putt = false) {
    const parts = [surfaces[play.lie].name];
    if (maxPower < 1) parts.push(`max ${Math.round(maxPower * 100)}%`);
    if (putt) return parts.join(' · ');
    if (sweetScale < 1) parts.push('harder timing'); else if (sweetScale > 1) parts.push('easier timing');
    return parts.join(' · ');
  }

  function flash(text, sub = '') {
    const m = $('msg');
    m.textContent = text; // GB1: built as text, never HTML (a hole or rival name may reach it one day)
    if (sub) m.append(Object.assign(document.createElement('small'), { textContent: sub }));
    // HUD3: a stamp in its kind's colours (core/hudLook.js), popping in again for each new flash
    const [fg, bg] = flashColors(text);
    m.style.setProperty('--st-fg', `var(${fg})`); m.style.setProperty('--st-bg', `var(${bg})`);
    m.classList.remove('show');
    fitFlash(m);
    void m.offsetWidth; // restart the pop
    m.classList.add('show');
    clearTimeout(msgTimer);
    msgTimer = setTimeout(() => m.classList.remove('show'), TIMING.flash);
  }

  // H1: the flash text is centred and wraps. Its width stops short of any panel beside it (the
  // minimap and wind box, or the scorecard on a wide screen), so it never runs under them.
  // HUD3 (X18): a word never breaks (index.html min-width: min-content), and a stamp that would still touch a panel
  // (a chip, the pause button, the minimap: small phones, short landscape) moves down just below it, above the meter.
  function fitFlash(m) {
    m.style.top = '';
    const cx = innerWidth / 2, cy0 = m.offsetTop, gap = 8; // the stamp's centre: top 22%, then translate −50%
    let half = cx - 12;
    for (const id of ['info', 'side']) {
      const r = $(id).getBoundingClientRect();
      if (r.bottom < cy0 - FLASH_BAND || r.top > cy0 + FLASH_BAND) continue; // not beside the text
      if (r.left > cx) half = Math.min(half, r.left - cx - gap);
      else if (r.right < cx) half = Math.min(half, cx - r.right - gap);
    }
    m.style.maxWidth = `${Math.max(half * 2, FLASH_MIN_W)}px`;
    const w = m.offsetWidth, h = m.offsetHeight + w * FLASH_TILT, l = cx - w / 2, r = cx + w / 2; // + the −3° tilt's extra height
    const panels = [...document.querySelectorAll('#infoTop, #info .chip, #pauseBtn, #windBox, #minimap')]
      .filter(e => !e.hidden).map(e => e.getBoundingClientRect()).filter(p => p.width && p.height);
    let cy = cy0;
    for (let k = 0, moved = true; moved && k < panels.length; k++) {
      moved = false;
      for (const p of panels) if (p.left < r + gap && p.right > l - gap && p.top < cy + h / 2 + gap && p.bottom > cy - h / 2 - gap) { cy = p.bottom + gap + h / 2; moved = true; }
    }
    if (cy !== cy0) m.style.top = `${Math.min(cy, $('bottom').getBoundingClientRect().top - gap - h / 2)}px`;
  }

  // "Uphill 4% · breaks left": the slope under the ball, relative to where you're aiming
  function slopeText() {
    const { along, side } = play.slope();
    const parts = [];
    if (Math.abs(along) >= HUD.slopeMinPct) parts.push(`${along > 0 ? 'Uphill' : 'Downhill'} ${Math.round(Math.abs(along))}%`);
    if (Math.abs(side) >= HUD.slopeMinPct) parts.push(`breaks ${side > 0 ? 'left' : 'right'}`);
    return parts.length ? parts.join(' · ') : 'Flat';
  }
  // The ↑/↓ elevation hint compares the ground under the ball with the cup, so it is hidden while
  // the ball is in the air (its height then is not the ground's).
  // At the tee of a dogleg (K12 play line longer than the straight line): "· plays 408 yd" (QA feel note)
  const playsYd = yd(holeLength(play.hole)), straightYd = yd(dist2D(play.tee, cup));
  // HUD4: in two parts, for the chip "355 yd (↑2) to pin · plays 408 yd"
  function distParts(state) {
    const ball = play.ball.pos, dh = cup.y - ball.y;
    const atTee = state !== 'flight' && state !== 'roll' && dist2D(ball, play.tee) < HUD.atTeeM;
    return [`${yd(dist2D(ball, cup))} yd` + (state !== 'flight' && Math.abs(dh) >= HUD.elevMinM ? ` (${dh > 0 ? '↑' : '↓'}${Math.round(Math.abs(dh) * M2Y)})` : ''),
      atTee && playsYd > straightYd ? ` · plays ${playsYd} yd` : ''];
  }
  const distText = state => distParts(state).join('');
  const showDist = state => { const [d, plays] = distParts(state); $('distTxt').textContent = d; $('playsTxt').textContent = plays; };

  // state = game state, power = locked power (for the white mark)
  // warnNow = the K4 warning the session already worked out this frame (X14: not worked out twice)
  function update(state, power, warnNow = null) {
    const aiming = isAimGuide(state); // TL3: the contact hold still counts the coming stroke
    const club = bag[play.clubIdx];
    const putt = swingClicks(club) === 2;
    layoutBar(putt);
    $('strokeTxt').textContent = strokeText(aiming);
    showDist(state);
    const lie = play.lieOf();
    $('lieTxt').textContent = lieText(lie, putt);
    $('lieTxt').classList.toggle('calm', !lieMatters(lie, putt)); // HC2: only when the ground makes the shot harder
    drawLie(lie);
    $('slopeTxt').textContent = aiming ? slopeText() : '-';
    $('slopeRow').hidden = !(putt && aiming); // HUD4: the slope chip only on the green (a putt), while aiming
    $('clubName').textContent = club.name;
    const reach = play.clubReach();
    $('clubDist').textContent = `max ${yd(reach)} yd`;
    // S22 (owner, playtest 1): the ⚑ only for putts; full shots and chips read the aim marker and
    // the bar's sections instead
    const need = club.putter ? play.pinPower() : Infinity;
    $('pinTick').style.left = `calc(${meterPct(Math.min(Math.max(need, 0), 1))}% - 1px)`;
    $('pinTick').style.display = need <= HUD.pinTickMax ? 'block' : 'none';
    $('pinTick').classList.toggle('flip', need > HUD.pinFlagFlip);
    const warn = state === 'aim' ? warnNow : null;
    $('hint').textContent = warn ? warnHint(warn) : (putt ? PUTT_HINTS : HINTS)[state] || '';
    $('hint').classList.toggle('warn', !!warn);
    // HC2: a lesson already learned stays in the page for screen readers, but isn't drawn (index.html #hint.learned)
    $('hint').classList.toggle('learned', teachingLearned({ state, putt, warn: !!warn }, learned));
    const pm = $('powerMark');
    if (state === 'runon' || state === 'accuracy' || state === 'contact' || state === 'flight' || state === 'roll') { pm.style.display = 'block'; pm.style.left = `${meterPct(power)}%`; }
    else pm.style.display = 'none';
    $('windTxt').textContent = `${(Math.hypot(wind.x, wind.y, wind.z) * MPS_TO_MPH).toFixed(0)} mph`;
  }

  function updateMeter(state, value, power) {
    // S14 (PM on PR #61): a putt bar starts at 0, so keep the marker inside its rounded left end
    $('marker').style.left = barPutt ? `max(${meterPct(value)}%, ${HUD.puttMarkerMinPx}px)` : `${meterPct(value)}%`;
    const fillTo = state === 'power' ? value : state === 'grace' ? play.lieOf().maxPower : (state === 'aim' || state === 'nopower') ? 0 : power;
    $('meterBar').classList.toggle('nopower', state === 'nopower');
    $('meterFill').style.width = `${meterPct(fillTo) - meterPct(0)}%`;
    // wind arrow relative to the direction you're facing
    const d = dirFromAim(play.aim), r = rightFromAim(play.aim);
    const rel = Math.atan2(wind.x * r.x + wind.z * r.z, wind.x * d.x + wind.z * d.z);
    $('windArrow').style.transform = `rotate(${rel}rad)`;
  }

  // J9a: the bar's rewards (UI spec docs/ui/cozy/bar/SPEC.md §4). sweetFlash = a sweet-zone hit: the strip flashes and
  // ✦ sparkles rise from the perfect spot (Reduce motion: the flash only). fullPulse = a full-power click: the frame's sun ring
  // pulse (none with Reduce motion). reduced = transitions.js reducedMotion(), passed by the session (this file also loads
  // in Node tests, where transitions.js can't). Looks only; each removes its class / sparkles after its keyframes.
  let fxTimers = [];
  const fxLater = (fn, ms) => { fxTimers.push(setTimeout(fn, ms)); };
  function replay(el, cls, ms) {
    el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
    fxLater(() => el.classList.remove(cls), ms);
  }
  function sweetFlash(reduced = false) {
    replay($('target'), 'flash', METER_LOOK.flashMs);
    if (reduced) return;
    const box = $('barSpark');
    box.replaceChildren(...sparkPaths().map((p, i) => {
      const s = Object.assign(document.createElement('i'), { textContent: '✦' });
      s.style.cssText = `--dx:${p.dx}px;--dy:${p.dy}px;animation-delay:${i * METER_LOOK.sparkStaggerMs}ms`;
      return s;
    }));
    fxLater(() => box.replaceChildren(), METER_LOOK.sparkMs + METER_LOOK.sparks * METER_LOOK.sparkStaggerMs);
  }
  function fullPulse(reduced = false) { if (!reduced) replay($('meterWrap'), 'pulse', METER_LOOK.pulseMs); }

  function showResult(title, text) {
    $('resultTitle').textContent = title;
    $('resultText').textContent = text;
    $('result').classList.remove('hidden');
  }
  const hideResult = () => $('result').classList.add('hidden');

  // S22: the label at the aim marker. text null = hidden; fx, fy = where on the screen (0..1)
  // S23: hazard = the marker lands in water or out of bounds (blue; an obstacle warning wins)
  function setAimLabel(text, fx = 0, fy = 0, capped = false, warn = false, hazard = false) {
    const el = $('aimLabel');
    if (!text) { el.hidden = true; return; }
    el.hidden = false;
    if (el.textContent !== text) el.textContent = text;
    el.style.left = `${(fx * 100).toFixed(2)}%`; el.style.top = `${(fy * 100).toFixed(2)}%`;
    el.classList.toggle('capped', capped); el.classList.toggle('warn', warn); el.classList.toggle('hazard', hazard && !warn);
  }

  // SF1: the stroke count is also refreshed while the ball moves, so a penalty that ends the hole (strokes jump to the limit) shows as on the card
  const strokeText = aiming => strokeShown(play, aiming);
  const setDistance = state => { showDist(state); $('strokeTxt').textContent = strokeText(isAimGuide(state)); };
  // The hole is being unloaded (Gate A A2): stop the flash timer and hide what this hole showed
  function dispose() {
    clearTimeout(msgTimer);
    $('msg').classList.remove('show');
    fxTimers.forEach(clearTimeout); fxTimers = [];
    $('target').classList.remove('flash'); $('meterWrap').classList.remove('pulse'); $('barSpark').replaceChildren();
    hideResult();
    setAimLabel(null);
  }

  return { flash, update, updateMeter, slopeText, distText, setDistance, showResult, hideResult, setAimLabel, sweetFlash, fullPulse, dispose };
}

// Minimap: the painted course, shrunk once, plus the flag, the ball and the aim line.
// K5: the trees in play (leaf circles) and boulders are drawn on it, K4: the warning point as a red ×.
// X26: the course (surfaces, water, sand: the painted course), the trees, the boulders and the flag are in
// the biome set's colours (core/biome.js minimapColours: a tree's canopy colour, darkened one fixed step
// when too close to the fairway or rough); the aim line, warning and ball are HUD colours (UI_COLORS).
// AP6b: shore = the ocean backdrop's drawn shore (scene.js buildScene) or null: the sea
// beyond OB on the sea side(s) is painted over the course map (core/backdrop.js shoreMapColour).
// CZL1b (QA #262): the minimap's base, the painted course map shrunk once (2 × the minimap's pixels). sessionScene.js
// takes it before the extra soft shadows (scenery trees beyond OB, props) are painted, so they stay off the minimap.
export function createMinimapBase(hole, courseCanvas) {
  const mm = $('minimap'), base = document.createElement('canvas');
  base.width = mm.width * 2; base.height = mm.height * 2;
  base.getContext('2d').drawImage(courseCanvas, 0, 0, base.width, base.height);
  return base;
}
// base = createMinimapBase(…) (drawn on further here)
export function createMinimap(hole, base, cup, obstacles, biome, shore = null) {
  const mm = $('minimap'), ctx = mm.getContext('2d'), map = hole.map;
  const flagCss = flagColour(biome, LIBRARY); // AP5: the biome set's flag colour ('#rrggbb')
  const colours = minimapColours(biome, LIBRARY), trees = obstacles.filter(o => o.type === 'tree');
  const looks = new Map(holeTreeLooks(trees, hole.obstacles ?? [], biome.onTrees).map((id, k) => [trees[k], id])); // each tree's look, as in 3D
  const xy = (x, z) => [(x - map.x0) / (map.x1 - map.x0) * mm.width, (z - map.z0) / (map.z1 - map.z0) * mm.height];
  const bctx = base.getContext('2d');
  const sx = base.width / (map.x1 - map.x0), sz = base.height / (map.z1 - map.z0);
  if (shore) {
    const img = bctx.getImageData(0, 0, base.width, base.height), d = img.data, rgb = new Map();
    const parse = c => rgb.get(c) ?? rgb.set(c, [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))).get(c);
    for (let py = 0; py < base.height; py++) for (let px = 0; px < base.width; px++) {
      const sea = shoreMapColour(shore, biome.palette, map.x0 + (px + 0.5) / sx, map.z0 + (py + 0.5) / sz);
      if (!sea) continue;
      const c = parse(sea), i = (py * base.width + px) * 4;
      d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2];
    }
    bctx.putImageData(img, 0, 0);
  }
  for (const o of obstacles) {
    const px = (o.x - map.x0) * sx, pz = (o.z - map.z0) * sz, ringOf = hole.surfaceAt ? SURFACE_LOOKS[hole.surfaceAt(o.x, o.z)]?.ring : undefined;
    if (o.type === 'log') { // VP2: a bar as long, as thick and as turned as the log (at least 3 px thick), its ends round
      const line = (w, c) => { bctx.strokeStyle = c; bctx.lineWidth = w; bctx.lineCap = 'round'; bctx.beginPath(); bctx.moveTo((o.a.x - map.x0) * sx, (o.a.z - map.z0) * sz); bctx.lineTo((o.b.x - map.x0) * sx, (o.b.z - map.z0) * sz); bctx.stroke(); };
      const w = Math.max(3, 2 * o.r * sx);
      if (ringOf) line(w + 1.5, biome.palette[ringOf]);
      line(w, colours.wood);
      continue;
    }
    if (o.type === 'rock') { // MP2: its stones seen from above, one shape: first the rings, then the stones
      const all = (grow, c) => { bctx.fillStyle = c; for (const s of o.stones) { bctx.beginPath(); bctx.arc((s.x - map.x0) * sx, (s.z - map.z0) * sz, Math.max(1.5, s.r * sx) + grow, 0, 7); bctx.fill(); } };
      if (ringOf) all(0.75, biome.palette[ringOf]);
      all(0, colours.rock);
      continue;
    }
    const r = Math.max(1.5, (o.type === 'tree' ? o.canopy.rx : o.r) * sx);
    bctx.fillStyle = o.type === 'tree' ? colours.trees[looks.get(o)] ?? colours.oak : o.type === 'stump' ? colours.wood : colours.rock;
    bctx.beginPath(); bctx.arc(px, pz, r, 0, 7); bctx.fill();
    // S24: on deep rough (darker than the rough) a tree's or boulder's dot gets a thin ring in the rough's colour,
    // which the minimap rules already keep apart from it (X26: minimapTree/rough, minimapRock/rough). L3: the ring's
    // palette key is the surface registry's look.ring (core/surfaces.js)
    if (ringOf) { bctx.strokeStyle = biome.palette[ringOf]; bctx.lineWidth = 1.5; bctx.stroke(); }
  }
  // marks = play.aimMarks() (S22): for a full shot the line ends in a triangle, with ticks at 25/50/75%
  return function draw(ball, target, warn = null, marks = null) {
    ctx.drawImage(base, 0, 0, mm.width, mm.height);
    const [hx, hz] = xy(cup.x, cup.z);
    ctx.fillStyle = flagCss; ctx.fillRect(hx - 1, hz - 7, 2, 7); ctx.fillRect(hx, hz - 7, 5, 3);
    const [bx, bz] = xy(ball.x, ball.z);
    if (target) {
      const [tx, tz] = xy(target.x, target.z);
      const color = marks?.hazard && !warn ? UI_COLORS.hazard : marks?.capped ? UI_COLORS.cappedMap : UI_COLORS.aim; // S23: blue = lands in water / OB
      ctx.strokeStyle = color; ctx.lineWidth = 1.5; ctx.setLineDash([3, 2]);
      ctx.beginPath(); ctx.moveTo(bx, bz);
      if (marks?.shape) for (const q of marks.shape.path) ctx.lineTo(...xy(q.x, q.z)); // BC4: the shaped flight
      ctx.lineTo(tx, tz); ctx.stroke(); ctx.setLineDash([]);
      if (marks?.shape) { // BC4: the run-out to where it stops
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(tx, tz);
        for (const q of marks.shape.roll) ctx.lineTo(...xy(q.x, q.z));
        ctx.stroke(); ctx.strokeStyle = color; ctx.lineWidth = 1.5;
      }
      if (!marks) { ctx.beginPath(); ctx.arc(tx, tz, 3, 0, 7); ctx.stroke(); }
      else {
        const len = Math.hypot(tx - bx, tz - bz) || 1, ux = (tx - bx) / len, uz = (tz - bz) / len; // along the line, on the map
        ctx.fillStyle = color;
        ctx.beginPath(); ctx.moveTo(tx + ux * 4, tz + uz * 4); ctx.lineTo(tx - ux * 2 - uz * 3, tz - uz * 2 + ux * 3); ctx.lineTo(tx - ux * 2 + uz * 3, tz - uz * 2 - ux * 3); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 1;
        for (const q of minimapTicks(marks)) {
          const [qx, qz] = xy(q.x, q.z);
          ctx.beginPath(); ctx.moveTo(qx - uz * 2.5, qz + ux * 2.5); ctx.lineTo(qx + uz * 2.5, qz - ux * 2.5); ctx.stroke();
        }
      }
    }
    if (warn) {
      const [wx, wz] = xy(warn.x, warn.z);
      ctx.strokeStyle = UI_COLORS.warn; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(wx - 3, wz - 3); ctx.lineTo(wx + 3, wz + 3); ctx.moveTo(wx + 3, wz - 3); ctx.lineTo(wx - 3, wz + 3); ctx.stroke();
    }
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#000'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(bx, bz, 2.5, 0, 7); ctx.fill(); ctx.stroke();
  };
}
