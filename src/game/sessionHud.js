// L2: a hole session's HUD wiring, split out of session.js: the HUD refresh, the free band of the screen the
// aiming view must fit in (V1), the view button (V2), the ▦ Slopes toggle (SG1), the ball icon (BC5), ⏩ Skip
// (X9) and the aim marker's label (S22). It reads and writes only the session's shared state `st`
// ({ state, view, warn, words, marks }, see session.js) and the parts it is handed; core keeps every rule.
import { CAM } from '../core/config.js';
import { aimMarkLabel } from '../core/play.js';
import { nextView, controlsOverBall } from '../core/views.js';
import { CENTRE, impactFromOffset, stepImpact, isDoubleTap, impactCaption, impactPreview } from '../core/shape.js';

// HUD1: the view button's icons (magnifier, eye, back arrow), drawn like index.html's other HUD icons
const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const VIEW_ICON = Object.freeze({
  find: svg('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>'),
  eye: svg('<path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>'),
  back: svg('<path d="M9 14l-5-5 5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>'),
});

// parts = { play, meter, hud (createHud), props (createProps), camera, slopes (main.js's shared { on }), disposed () → bool }
export function createHudWiring(st, { play, meter, hud, props, camera, slopes, disposed }) {
  // X14 (PM on PR #65): measureFrame() forces a page layout, so it no longer runs on every aim step: only
  // when the state changes (panels show and hide), when a measured panel changes size (a ResizeObserver:
  // a hint that wraps to another line, the putt bar) and on a resize (resize()).
  let layoutState = null;
  const updateHud = () => {
    hud.update(st.state, meter.power, st.words); $view().hidden = st.state !== 'aim'; showSlopesBtn(); showImpact(); document.body.classList.toggle('flyover', st.state === 'flyover');
    if (st.state !== layoutState) { layoutState = st.state; measureFrame(); }
  };
  const FRAME_PANELS = ['info', 'windBox', 'minimap', 'pauseBtn', 'bottom', 'aimTools', 'impactBox'];
  const panelWatch = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { if (!disposed()) measureFrame(); }) : null;
  for (const id of FRAME_PANELS) { const el = document.getElementById(id); if (el) panelWatch?.observe(el); }
  // V2: the view button while aiming (st.view: null = the aiming view, else core/views.js VIEW_STEPS)
  let viewPress = null; // { at, opened } while the button is held
  // V1: the free band of the screen the aiming view must fit in (core/views.js `frame`), measured from the HUD
  let camFrame = null;
  // X69: how far (px) the buttons over the screen's centre stick up above the meter panel. Read while aiming
  // and kept for the swing (the buttons hide then), so the camera doesn't move when SWING is pressed.
  let controlsUp = 0;
  const CONTROLS = ['viewBtn', 'slopeBtn', 'impactBox']; // index.html's buttons over the meter panel

  // The part of the screen the 3D view really has (V1): from the lowest top panel that covers the
  // screen's centre column (portrait: the scorecard) down to the top of the meter panel.
  function measureFrame() {
    const W = window.innerWidth || 1, H = window.innerHeight || 1, cx = W / 2;
    let top = 0;
    for (const id of ['info', 'windBox', 'minimap', 'pauseBtn']) {
      const el = document.getElementById(id);
      if (!el || el.hidden) continue;
      const r = el.getBoundingClientRect();
      if (r.height && r.left < cx + CAM.bandProbe && r.right > cx - CAM.bandProbe) top = Math.max(top, r.bottom);
    }
    const b = document.getElementById('bottom')?.getBoundingClientRect();
    const bottom = b && b.height ? b.top : H;
    camFrame = { aspect: W / H, fov: camera.fov, top: Math.min(top / H, 0.5), bottom: Math.max(bottom / H, 0.5) };
    if (st.state === 'aim') {
      // X76: at least the line a longer hint grows into (index.html --hint-line), so the ball is clear with one line or two
      const line = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hint-line')) || 0;
      controlsUp = Math.max(line, controlsOverBall(CONTROLS.map(id => document.getElementById(id)?.getBoundingClientRect()), W, bottom)); // hidden = an empty rect
    }
    if (controlsUp) camFrame.clear = (bottom - controlsUp - CAM.ballGap) / H;
    return camFrame;
  }
  function setView(v) {
    st.view = v;
    const b = $view();
    b.classList.toggle('on', !!v);
    const [icon, text] = viewLabel();
    b.innerHTML = VIEW_ICON[icon]; // HUD1: an SVG icon (a constant) + the label as text
    b.append(text);
  }
  // What the button does next: open the first view, step to the next, or go back
  function viewLabel() {
    const nxt = nextView(st.view, play.club.putter);
    if (!nxt) return ['back', 'Back'];
    return nxt === 'landing' ? ['find', 'Landing'] : nxt === 'above' ? ['eye', 'Read'] : ['eye', 'Low'];
  }
  // pointer down / up on the view button (or the V key: a tap). A tap opens a view (and steps through
  // a putt's two); holding it shows the view only until it is released.
  function onViewInput(down, at = performance.now()) {
    if (st.state !== 'aim') { viewPress = null; return; }
    if (down) {
      const opened = st.view === null;
      setView(nextView(st.view, play.club.putter));
      viewPress = { at, opened };
    } else if (viewPress) {
      if (viewPress.opened && at - viewPress.at > CAM.holdMs) setView(null);
      viewPress = null;
    }
  }

  // SG1: the ▦ Slopes toggle (or H), only while aiming; the grid shows in every aiming state (also while the
  // meter runs) and is hidden while the ball moves. It stays on for the next shots and holes (slopes is main.js's).
  function showSlopesBtn() {
    const b = $slope();
    b.hidden = st.state !== 'aim';
    b.classList.toggle('on', !!slopes.on); b.setAttribute('aria-pressed', String(!!slopes.on));
  }
  function onSlopesInput() {
    if (st.state !== 'aim') return;
    slopes.on = !slopes.on;
    showSlopesBtn();
  }

  // BC5: the ball icon (bottom right, only while aiming a full shot). Core keeps the impact point and
  // play.prepare() puts it back to the centre every shot; the icon only shows it and changes it.
  let impactTapAt = -Infinity, impactDrag = false, shownImpact = '';
  const canShape = () => st.state === 'aim' && !play.club.putter && !play.finished;
  function onImpactPress(dx, dy, r, at = performance.now()) {
    if (!canShape()) return;
    if (isDoubleTap(impactTapAt, at)) { impactTapAt = -Infinity; impactDrag = false; play.setImpact(CENTRE); } // double tap = centre
    else { impactTapAt = at; impactDrag = true; play.setImpact(impactFromOffset(dx, dy, r)); }
    showImpact();
  }
  function onImpactDrag(dx, dy, r) {
    if (!canShape() || !impactDrag) return;
    play.setImpact(impactFromOffset(dx, dy, r)); showImpact();
  }
  function onImpactStep(dx, dy) { // Shift + arrows
    if (!canShape()) return;
    play.setImpact(stepImpact(play.impact, dx, dy)); showImpact();
  }
  function showImpact() {
    const box = $impact();
    if (!box) return;
    const on = canShape(), pt = play.impact, key = `${on}|${pt.x}|${pt.y}`;
    if (key === shownImpact) return;
    shownImpact = key;
    box.hidden = !on;
    if (!on) return;
    const dot = document.getElementById('impactDot'), k = IMPACT_DOT_TRAVEL;
    dot.style.left = `${50 + pt.x * k}%`; dot.style.top = `${50 - pt.y * k}%`;
    document.getElementById('impactCap').textContent = impactCaption(pt, play.handed);
    const spin = document.getElementById('impactSpin'), pre = impactPreview(pt, play.handed); // HUD10a: ball C's arrow and ▲ / ▼
    if (spin) { spin.dataset.curve = pre.curve ?? ''; spin.dataset.height = pre.height ?? ''; }
    document.getElementById('impactBall').setAttribute('aria-valuetext', impactCaption(pt, play.handed) || 'Centre');
  }

  // X9: ⏩ Skip shows only while it can skip (session.js canSkip)
  let skipShown = false;
  function showSkip(on) { if (on !== skipShown) { skipShown = on; $skip().hidden = !on; } }

  // S22: the label at the aim marker ("164 yd · Flat"), placed on the screen where the marker is drawn
  const markPt = camera.position.clone(); // reused for the label's screen position
  function aimLabel() {
    const marks = st.marks;
    if (!marks) { hud.setAimLabel(null); return; }
    camera.updateMatrixWorld();
    const v = markPt.set(marks.x, props.pinTop(), marks.z).project(camera); // above the floating marker (PR #63)
    const onScreen = v.z < 1 && Math.abs(v.x) <= 1 && Math.abs(v.y) <= 1;
    hud.setAimLabel(onScreen ? aimMarkLabel(marks, st.words) : null, (v.x + 1) / 2, (1 - v.y) / 2, marks.capped, !!st.warn, !!marks.hazard);
  }

  return {
    update: updateHud, measureFrame, frame: () => camFrame,
    setView, onViewInput, cancelViewPress() { viewPress = null; },
    onSlopesInput, onImpactPress, onImpactDrag, onImpactStep, showImpact, showSkip, aimLabel,
    disconnect() { panelWatch?.disconnect(); }, // X14
    // the buttons this file shows, hidden when the hole is disposed
    hideButtons() { showSkip(false); $view().hidden = true; $view().classList.remove('on'); $slope().hidden = true; },
  };
}

export const $intro = () => document.getElementById('intro');
export const $holeCard = () => document.getElementById('holeCard');
const $skip = () => document.getElementById('skipBtn');
const $view = () => document.getElementById('viewBtn');
const $slope = () => document.getElementById('slopeBtn');
export const $impact = () => document.getElementById('impactBox');
const IMPACT_DOT_TRAVEL = 40; // % of the icon's size from the centre to the dot at the rim (inside the ball's edge)
