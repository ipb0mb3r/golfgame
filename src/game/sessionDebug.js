// L2: a hole session's debug overlay text and its window.__golf test hooks, split out of session.js.
// Both only read the session (and call what it hands them); neither owns any state.
import { MPS_TO_MPH, TUNE, QUALITY_RUNGS } from '../core/config.js';

// s = { hole, round, seed, start, renderer, play, meter, colliderOutlines, info () → extra lines, st (the shared state),
//       quality (L4: the hole's quality rung, sessionScene.js) }
export function sessionDebugText({ hole, round, seed, start, renderer, play, meter, colliderOutlines, info, st, quality }) {
  const { terrain, ball, wind } = play, warn = st.warn;
  const p = ball.pos, v = ball.vel, g = terrain.gradAt(p.x, p.z), s = play.slope();
  const f = (n, k = 2) => n.toFixed(k);
  return [
    `hole   ${hole.id}${round ? ` (${round.number}/${round.of})` : ''}  seed ${seed}${start?.id ? `  scenario ${start.id}` : ''}`,
    `state  ${st.state}  (ball ${ball.phase}${play.next ? `, next ${play.next}` : ''})`,
    `stroke ${play.strokes}  club ${play.club.name}  aim ${play.targetKind} ${f(play.targetDist(), 0)} m`,
    `pos    ${f(p.x)} ${f(p.y)} ${f(p.z)}`,
    `speed  ${f(Math.hypot(v.x, v.y, v.z))} m/s`,
    `surf   ${terrain.surfaceAt(p.x, p.z)}  (lie ${play.lie})`,
    `slope  ${f(Math.hypot(g.x, g.z) * 100, 1)}%  along ${f(s.along, 1)}%  side ${f(s.side, 1)}%`,
    `wind   ${f(wind.x)} ${f(wind.z)} m/s (${f(Math.hypot(wind.x, wind.z) * MPS_TO_MPH, 0)} mph)`,
    `wet    ${hole.weather?.wetness ?? 0} (${hole.weather?.type ?? 'clear'})`,
    ...(play.obstacles.length ? [`obst   ${play.obstacles.length}  warn ${warn ? `${warn.kind} #${warn.index} at ${f(warn.dist, 0)} m` : 'none'}${colliderOutlines.visible ? '  (outlines on)' : ''}`] : []),
    `meter  ${meter.phase}  value ${f(meter.value, 3)}  power ${f(meter.power, 3)}`,
    `render dpr ${f(renderer.getPixelRatio(), 2)} (cap ${TUNE.DPR_CAP})  aa ${renderer.getContext().getContextAttributes()?.antialias ? 'on' : 'off'}`,
    `quality rung ${quality.rung} ${QUALITY_RUNGS[quality.rung].name} (${quality.choice}${quality.floor ? `, fps floor ${quality.floor}` : ''})${quality.estimate ? `  est ${Math.round(Math.max(quality.estimate.tee, quality.estimate.flyover) / 1000)}k${quality.fits ? '' : ' OVER'}` : ''}`,
    ...info(),
    // AP0: fps and the budget lines follow (src/game/perf.js)
  ].join('\n');
}

// Handy for testing in the browser console and for tools/ (window.__golf forwards to this).
// s = { hole, play, meter, events (TL3: on / off / count of the session events), st, view (the scene parts: camera, hud, colliderOutlines, smallProps, bigProps, fences, eventProps, slopeGrid),
//       cam (sessionCamera.js), wiring (sessionHud.js), slopes, flightHistory, updateHud, place (x, z), endSwing, skip, canSkip }
export function createTestHooks({ hole, play, meter, events, st, view: v, cam, wiring, slopes, flightHistory, updateHud, place, endSwing, skip, canSkip }) {
  const { terrain, cup, wind, ball } = play;
  const { camera, hud, colliderOutlines, smallProps, bigProps, cableway, fences, eventProps, slopeGrid } = v;
  const windHandle = {
    get x() { return wind.x; }, get y() { return wind.y; }, get z() { return wind.z; },
    set(x, y, z) { wind.x = x; wind.y = y; wind.z = z; updateHud(); return windHandle; },
  };
  return {
    hole: hole.id, play, meter, wind: windHandle, events, // TL3: the session events (on / off / count)
    get state() { return st.state; },
    surfaceAt: terrain.surfaceAt, heightAt: terrain.heightAt, gradAt: terrain.gradAt,
    HOLE: cup, WATER_Y: hole.features.waterY, slopeText: hud.slopeText,
    place,
    // Hit straight away as if the meter gave this result (skips the meter, same path as a real swing)
    testHit(power, acc = 0, outcome = 'normal') { if (st.state !== 'aim') return null; return endSwing({ power, acc, outcome }, 0); }, // TL3: no contact hold
    skip, get canSkip() { return canSkip(); },
    get flight() { return cam.flightInfo; }, get flightHistory() { return [...flightHistory]; },
    get flyover() { return cam.flyoverInfo; },
    slopeGrid: () => ({ on: !!slopes.on, ...slopeGrid.stats() }), slopesTap() { wiring.onSlopesInput(); return !!slopes.on; }, // SG1 (tools)
    get view() { return st.view; }, viewTap() { wiring.onViewInput(true); wiring.onViewInput(false); return st.view; },
    get camFrame() { return wiring.frame(); }, cameraAt() { return { pos: camera.position.clone(), fov: camera.fov, aspect: camera.aspect }; },
    get warn() { return st.warn; }, get collidersShown() { return colliderOutlines.visible; },
    bigProps: () => ({ drawn: bigProps.drawn.length, skipped: bigProps.skipped.length, drawCalls: bigProps.drawCalls, tris: bigProps.tris, hidden: bigProps.hidden(), props: bigProps.drawn }), // AP7e (tools)
    cableway: () => cableway.stats(), // MP1 (tools): { towers, cabins: [{ x, y, z, turn }], run, length, hidden, cablesHidden } or null
    smallProps: () => smallProps?.stats(ball.pos) ?? null, // AP7c (tools): scattered / drawn, the drawn prop nearest the ball
    juice3d: () => ({ bits: !!v.scene.getObjectByName('juice bits')?.visible, rings: v.scene.children.filter(o => o.name === 'splash ring' && o.visible).length }), // J3 / J4 (tools)
    trail: () => ({ kind: v.props.trailKind, ribbon: !!v.scene.getObjectByName('ball trail')?.visible, glow: !!v.scene.getObjectByName('perfect glow')?.visible, wiggling: v.props.wiggling }), // CZL3 (tools)
    motion: () => v.motion?.stats() ?? null, // CZL2 (tools): what moves (strengths), fluff drawn, butterflies, birds, smoke
    fences: () => ({ drawn: fences.drawn.length, skipped: fences.skipped.length, drawCalls: fences.drawCalls, tris: fences.tris, posts: fences.posts, hidden: fences.hidden() }), // AP7f (tools)
    naturals: () => ({ drawn: v.naturals.drawn.length, drawCalls: v.naturals.drawCalls, tris: v.naturals.tris, seeThrough: v.naturals.seeThrough(), cut: v.naturals.cut(), swing: v.naturals.swing() }), // VP2 (tools)
    eventProps: () => ({ drawn: eventProps.drawn.length, skipped: eventProps.skipped.length, drawCalls: eventProps.drawCalls, tris: eventProps.tris, props: eventProps.drawn }), // AP7g (tools)
  };
}
