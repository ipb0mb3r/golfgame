// The round's cards (Phase 6, R4): the summary card between holes and the final scorecard.
// DOM only: it shows what core/round.js says. Works for a round of any length (owner rule, DESIGN §8):
// the scorecard lists the holes in groups of SCORECARD_GROUP (Out / In / Holes 19–27 …), each with a
// subtotal, then the total. Every group is a small fixed-width table, so it fits a phone in portrait
// whatever the length; a long round just scrolls (the overlay card scrolls, H1).
import { SCORECARD_GROUP } from '../core/config.js';
import { toParText, toParDisplay } from '../core/round.js';
import { placeText, DIFFICULTIES } from '../core/rivals.js';
import { esc } from '../core/esc.js';
import { JUICE } from '../core/config.js';
import { tickValues } from '../core/juice.js';
import { stampKind, STAMP_COLORS, dotKind, markKind, dotRange } from '../core/scorecard.js';

const $ = id => document.getElementById(id);

// on = { next(), again(), menu() }
export function createRoundUi(on) {
  let peekRound = null; // CZ3: the round whose scorecard so far is open over its summary card ("See scorecard")
  $('summaryBtn').addEventListener('click', () => on.next());
  $('summaryCardBtn').addEventListener('click', () => { if (peekRound) showScorecard(peekRound, null); });
  $('cardBackBtn').addEventListener('click', () => back());
  $('cardAgainBtn').addEventListener('click', () => on.again());
  $('cardMenuBtn').addEventListener('click', () => on.menu());

  // Between holes (CZ3, UI spec §4): "HOLE 7 OF 9 · PAR 4", the result stamp, strokes and penalties, the round dots,
  // the round so far, the leaderboard (vs AI), Next hole and a small "See scorecard" link
  function showSummary(row, round) {
    const t = round.totals, last = row.number === round.length;
    peekRound = round;
    $('summaryLabel').textContent = `Hole ${row.number} of ${round.length} · Par ${row.par}`;
    const stamp = $('summaryTitle'), [fg, bg] = STAMP_COLORS[stampKind(row)];
    stamp.textContent = row.result;
    stamp.style.setProperty('--st-fg', `var(${fg})`);
    stamp.style.setProperty('--st-bg', `var(${bg})`);
    $('summaryText').textContent = row.pickedUp
      ? `You reached the ${row.strokes}-stroke limit on this par ${row.par}, so you picked up. It counts as ${row.strokes}.`
      : `${row.strokes} stroke${row.strokes === 1 ? '' : 's'} on a par ${row.par}`;
    $('summaryPen').textContent = row.penalties ? `Includes ${row.penalties} penalty stroke${row.penalties > 1 ? 's' : ''}.` : '';
    $('summaryPen').hidden = !row.penalties;
    $('summaryDots').innerHTML = roundDots(round, row.number);
    const roundLine = v => `Round: <b class="${toParClass(v)}">${toParText(v)}</b> after ${t.played} hole${t.played === 1 ? '' : 's'}`;
    $('summaryRound').innerHTML = roundLine(t.toPar);
    tickRound(t.toPar - row.toPar, t.toPar, roundLine); // J10: the chip counts from the old total to the new one
    // Phase T (T3): vs AI, the leaderboard after this hole
    const board = round.leaderboard();
    $('summaryBoard').innerHTML = board ? boardTable(board, { hole: row.number }) : '';
    $('summaryBoard').hidden = !board;
    const next = last ? null : round.holeAt(row.number);
    $('summaryBtn').textContent = last ? 'See the scorecard' : `Next hole: Hole ${row.number + 1} · par ${next.par}`;
    $('summaryCardBtn').hidden = last; // the last hole's button already opens the scorecard
    $('scorecard').classList.add('hidden');
    $('summary').classList.remove('again'); // CZ4: a new hole: the stamp and the dots pop in
    $('summary').classList.remove('hidden');
    $('summaryBtn').focus({ preventScroll: true });
  }

  // J10: the round chip ticks over from the old total to the new one (~400 ms), then a small bump; Reduce motion (or no
  // change): the value just shows. Looks only: the text always ends on the real total.
  let tickTimer = 0;
  function tickRound(from, to, line) {
    clearInterval(tickTimer); clearTimeout(tickTimer);
    const reduced = document.documentElement.dataset.motion === 'reduce';
    const vals = reduced ? [to] : tickValues(from, to, JUICE.tickSteps);
    if (vals.length < 2) return;
    const box = $('summaryRound'); let i = 0;
    box.innerHTML = line(from);
    // start after the dots have popped in (CZ4: the stamp 160 ms, the dots from 220 ms)
    const start = setTimeout(() => {
      tickTimer = setInterval(() => {
        box.innerHTML = line(vals[i]);
        if (++i >= vals.length) {
          clearInterval(tickTimer);
          const b = box.querySelector('b'); if (b) b.classList.add('bump');
        }
      }, JUICE.tickMs / vals.length);
    }, 450);
    tickTimer = start;
  }

  // The end of the round: every hole, in groups with subtotals, the total, and the personal best.
  // best = null (CZ3): the scorecard so far, opened from the summary card; Back (or Esc) returns to it.
  function showScorecard(round, best) {
    const peek = !best, t = round.totals, groups = round.groups(SCORECARD_GROUP), many = groups.length > 1;
    const sc = $('scorecard');
    sc.classList.toggle('peek', peek);
    $('scoreLabel').textContent = peek ? `Scorecard after ${t.played} of ${round.length}` : 'Round complete';
    const parAll = groups.reduce((s, g) => s + g.par, 0);
    $('scoreTitle').innerHTML = esc(round.set.name) + (best?.isNew && best.prev ? ' <span class="pb">New best!</span>' : '');
    $('scoreSet').textContent = `${round.length} hole${round.length > 1 ? 's' : ''} · par ${parAll}`;
    $('scoreGroups').innerHTML = groups.map(g => groupTable(g, many ? SCORECARD_GROUP : g.rows.length, many)).join('');
    $('scoreTotal').innerHTML = `<span>${peek ? `After ${t.played} hole${t.played === 1 ? '' : 's'}` : 'Total'}</span><b class="${toParClass(t.toPar)}">${t.strokes} · ${toParText(t.toPar)}</b>`;
    const notes = [];
    if (t.pickedUp) notes.push(`<span class="pu">n</span> = picked up (${t.pickedUp} hole${t.pickedUp > 1 ? 's' : ''})`);
    if (t.penalties) notes.push(`${t.penalties} penalty stroke${t.penalties > 1 ? 's' : ''}`);
    $('scoreNotes').innerHTML = notes.join(' · ');
    $('scoreNotes').hidden = !notes.length;
    $('scoreBest').textContent = peek ? ''
      : best.isNew
        ? (best.prev ? `New personal best! (was ${toParText(best.prev.toPar)})` : 'First round on this course: that\'s your personal best.')
        : `Personal best: ${toParText(best.prev.toPar)} (${best.prev.strokes} strokes)`;
    $('scoreBest').classList.toggle('new', !!best?.isNew);
    // Phase T (T3): vs AI, the final standings and the player's place (the summary card has the standings so far)
    const board = peek ? null : round.leaderboard();
    const me = board?.find(r => r.you);
    $('scorePlace').textContent = me ? `${placeText(me, board.length)} (${difficultyName(round.difficulty)})` : '';
    $('scorePlace').hidden = !board;
    $('scorePlace').classList.toggle('won', !!me && me.pos === 1);
    $('scoreStandings').innerHTML = board ? boardTable(board, { caption: 'Final standings' }) : '';
    $('scoreStandings').hidden = !board;
    if (peek) $('summary').classList.add('hidden');
    sc.classList.remove('hidden');
    sc.scrollTop = 0;
    $(peek ? 'cardBackBtn' : 'cardAgainBtn').focus({ preventScroll: true });
  }

  // CZ3: Back from the scorecard so far to the summary card. True when it did something (Esc uses it).
  function back() {
    const sc = $('scorecard');
    if (sc.classList.contains('hidden') || !sc.classList.contains('peek')) return false;
    sc.classList.add('hidden');
    $('summary').classList.add('again'); // CZ4: back to the same card: no second stamp / dot pop
    $('summary').classList.remove('hidden');
    $('summaryCardBtn').focus({ preventScroll: true });
    return true;
  }

  function hide() { $('summary').classList.add('hidden'); $('scorecard').classList.add('hidden'); peekRound = null; }

  return { showSummary, showScorecard, hide, back };
}

const toParClass = n => (n < 0 ? 'under' : n > 0 ? 'over' : 'even');

// CZ3: one dot per hole (the group of 9 holding this hole in a longer round), coloured by result; this hole has a sun ring
function roundDots(round, number) {
  const { from, to } = dotRange(round.length, number, SCORECARD_GROUP), out = [];
  for (let n = from; n <= to; n++) {
    const r = round.cards[n - 1];
    out.push(`<i class="${dotKind(r)}${n === number ? ' now' : ''}">${n}</i>`);
  }
  return out.join('');
}

const difficultyName = id => DIFFICULTIES.find(d => d.id === id)?.name ?? '';

// Phase T (T3): a leaderboard: position (T2 for a tie), name, this hole's strokes (on the summary
// card), holes played (thru) and to par. The player's row is highlighted.
function boardTable(rows, { hole = null, caption = '' } = {}) {
  const thru = r => (r.thru === 0 ? '–' : r.thru);
  return `<table class="lb">${caption ? `<caption>${esc(caption)}</caption>` : ''}
    <tr><th class="pos">Pos</th><th class="name">Name</th>${hole ? `<th>H${hole}</th>` : ''}<th>Thru</th><th>±</th></tr>
    ${rows.map(r => `<tr class="${r.you ? 'you' : ''}" data-id="${esc(r.id)}"><td class="pos">${esc(r.posText)}</td><td class="name">${esc(r.name)}</td>${hole ? `<td>${r.last ?? '–'}</td>` : ''}<td>${thru(r)}</td><td class="tp">${toParText(r.toPar)}</td></tr>`).join('')}
  </table>`;
}

// One group: hole numbers, par and score rows, and a subtotal column (or the total for a one-group
// round). `cols` = how many hole columns to draw: always a full group in a multi-group round, so
// every table lines up, with blank cells after the last hole.
function groupTable(g, cols, many) {
  const cells = [];
  for (let k = 0; k < cols; k++) cells.push(g.rows[k] ?? null);
  const td = (r, f) => (r ? f(r) : '<td class="blank"></td>');
  const score = r => {
    const kind = markKind(r);
    if (kind === 'none') return '<td>–</td>';
    return `<td><span class="${kind}" title="${esc(r.result)}">${r.strokes}</span></td>`;
  };
  return `<table class="sc"><caption>${esc(g.label)}</caption>
    <tr class="num"><th>Hole</th>${cells.map(r => td(r, r => `<td>${r.number}</td>`)).join('')}<th>${many ? 'Sub' : 'Tot'}</th></tr>
    <tr class="parRow"><th>Par</th>${cells.map(r => td(r, r => `<td>${r.par}</td>`)).join('')}<td class="sum">${g.par}</td></tr>
    <tr class="scoreRow"><th>Score</th>${cells.map(r => td(r, score)).join('')}<td class="sum">${g.played ? `${g.strokes}<small class="${toParClass(g.toPar)}">${toParDisplay(g.toPar)}</small>` : '–'}</td></tr>
  </table>`;
}

// R6: personal best per course (and, since Phase T, per mode: id = round.js bestId) in localStorage. Storage can be missing or throw (private mode,
// blocked site data), so every read and write is wrapped and the round works without it.
const bestKey = setId => `pocketlinks.best.v1.${setId}`;
export function readBest(setId) {
  try { const v = JSON.parse(localStorage.getItem(bestKey(setId)) ?? 'null'); return v && Number.isFinite(v.toPar) ? v : null; } catch { return null; }
}
export function writeBest(setId, best) {
  try { localStorage.setItem(bestKey(setId), JSON.stringify(best)); return true; } catch { return false; }
}
