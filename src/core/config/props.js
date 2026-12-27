// src/core/config/props.js: Small props, big props, the cow, fences and event props.
// Part of the tunables, split by concern (L2); src/core/config.js re-exports every file, so import from there.
// Looks only: no physics, swing or aim code reads these, so a change here never moves the shot baselines.

// AP7c: small props scattered by a biome set's rule (DESIGN §8b "Small props", core/smallProps.js). Looks only:
// no physics, no effect on the aim line or the warnings. Every number of the scatter and the drawing is here.
//   surfaces: the ONLY surfaces a prop may stand on, whatever the set's `on` says (never tee, fairway, fringe,
//     green, sand, water, rock / paths); validateBiomeSet rejects any other id in `on`.
//   maxPerHa / maxProps: the most a set may ask for (props per hectare) / the most one hole scatters.
//   cluster: the limits of a pick's `cluster` ({ count, radius }).
//   margin: m the scatter area reaches beyond the OB box (for props `on: ['ob']`), clipped to the hole's map.
//   edgeClear: m a prop keeps from any surface it may not stand on (4 samples around it).
//   teeClear: m around the tee; cupClear: m around the cup (the putting area); greenClear: m from the green and
//     fringe, checked within greenReach m of the cup (6 samples), so a big green keeps its apron clear.
//   ballClear: m around the ball (3D) where every prop is hidden (owner: no blind shots; live value
//     ?tune=PROP_BALL_CLEAR); lineClear: m around the line from the ball to the camera where props are hidden too.
//   drawDist: m from the camera beyond which no prop is drawn; maxTris: the most small-prop triangles drawn in one
//     frame (the nearest first), so a dense set never pushes a hole over PERF_BUDGET; moveStep: m the camera or
//     the ball must move before the drawn props are picked again; turnStep: the camera turn (1 − cos of the angle)
//     that picks them again; behind: m behind the camera beyond which none is drawn (the cap is spent on what is seen).
//   scale: per-copy size [from, spread] (seeded, the scatter's own stream; each copy also gets a random turn).
export const SMALL_PROPS = Object.freeze({
  seed: 61,
  surfaces: Object.freeze(['rough', 'ob', 'deepRough']), // the ground a prop may stand on (a pick's `on`; S24: deep rough too)
  waterEdge: 'waterEdge',                      // AP7d: the extra `on` name of a shore pick (reeds): land beside water (below)
  maxPerHa: 4000, maxProps: 20000, maxPerTenM: 20,
  cluster: Object.freeze({ maxCount: 30, maxRadius: 8 }),
  margin: 30, edgeClear: 0.5, teeClear: 8, cupClear: 14, greenClear: 2.5, greenReach: 45,
  ballClear: 1.2, lineClear: 0.5,
  drawDist: 60, maxTris: 10000, moveStep: 0.5, behind: 2, turnStep: 0.05,
  scale: Object.freeze([0.8, 0.45]),           // a piece without its own range: from, spread (× 0.8–1.25)
  areaStep: 2,                                 // m, the grid that measures a pick's surfaces (per-pick perHa)
  // AP7d: the water-edge surface. A shore patch's centre stands on land `reach` m or less outside the water's
  // edge; `step` m is the grid that finds the shoreline (each boundary point stands for `step` m of it).
  shore: Object.freeze({ reach: 1, step: 0.5, coarse: 2, land: Object.freeze(['rough', 'ob', 'deepRough']) }),
  trunkClear: 1,                               // AP7d: m from a tree trunk's edge or an OB stake (nothing stands closer)
  stakeR: 0.05, sceneryTrunkR: 0.3,            // m: an OB stake's radius; a scenery tree's trunk (its real radius is not stored)
});
// AP7e: the big props placed by hand in a hole's scenery.bigProps (DESIGN §8b "Big props", core/bigProps.js). Looks only.
//   obClear: m a prop's footprint (its piece's radius × scale) must stay outside the OB stakes' box (validation).
//   drop: the prop stands at the lowest ground under its footprint (never floats; a sunk foot is fine): heightAt is
//     read at the centre and on rings at these fractions of the footprint radius, `perRing` points each.
//   maxTris: one piece's triangles (ART_STYLE §5: a big prop ≤ 1,500; tests/big-props.test.js).
//   treeClear: m beyond a prop's footprint where no scenery tree stands (so none pokes through a roof; only on a hole
//     with props: the other trees keep their places). Small props keep SMALL_PROPS.trunkClear from the footprint.
//   VP1, the pieces whose library entry says `ob: 'edge'` (walls and the gate; core/footprint.js), instead of obClear:
//     edgeClear: m all round the piece's real outline that must be out-of-bounds ground too (walls in FENCES as well);
//     edgeStep: m between the ground samples of that check.
//   longSink: m a long piece (bigPropShape `long`) sits below the lowest ground under it (= FENCES.sink, so a gate or a
//     stile lines up with the wall beside it).
export const BIG_PROPS = Object.freeze({
  obClear: 5, treeClear: 3, edgeClear: 0.5, edgeStep: 0.5, longSink: 0.1,
  drop: Object.freeze({ rings: Object.freeze([0.5, 1]), perRing: 12 }),
  maxTris: 1500,
});
// MP1: the cableway (hole scenery.cableway, DESIGN §8b "The cableway", core/cableway.js). Looks only, but checked like a prop.
//   sag: how much lower a cable hangs in the middle, × its span; pieces: the straight pieces a span is drawn in; r: m, half
//     the cable's thickness. speed: m/s along the loop. cabin: m from its point on the cable: half its width and depth, down
//     to its floor, up to the grip's top. cabins: on the loop when the hole doesn't say; most on one hole; minGap: m between two.
//   dockZ, dockDeep: how a cabin turns inside a station: m from its middle (its z) where it stops running in, and how deep
//     the bend goes: behind the dark wall, between it and the back wall, where nobody can see it. maxTurn: rad a tower may be turned off its line. minSpan: m.
//   clear: m between the lowest cabin and the ground; from `near` m off a tower on. treeGap: m from a cabin to a tree's leaves.
//   treeClear: m beside the line where no scenery tree stands. spanStep: m between the ground samples under a span.
//   open: a line that ends at a pylon runs on past it, straight ahead: at least `min` m and until its end is `far` m from the
//     hole's map box (never more than `max`: then it is refused). It fades out over the last `fade` m, all gone from `gone` m
//     before the end on. Its pylons stand at most about `span` m apart, the last one where the fade starts (`slack`: m the
//     line may do without another one), and only `land` m inside the drawn land.
export const CABLEWAY = Object.freeze({
  sag: 0.035, pieces: 20, r: 0.16, speed: 4,
  cabin: Object.freeze({ halfW: 2.25, halfD: 3.15, down: 8, up: 0.45 }), cabins: 8, maxCabins: 16, minGap: 15,
  dockZ: -3.4, dockDeep: 0.4,
  maxTurn: 0.6, minSpan: 25, clear: 1, near: 8, treeGap: 0.5, treeClear: 3, spanStep: 1,
  open: Object.freeze({ far: 480, min: 260, max: 900, fade: 240, gone: 12, span: 160, slack: 40, land: 20 }),
});
// VP1: when a big prop or a fence segment is left undrawn so it can't block the shot (core/nearProps.js). Pairs are
// [hide at, show again at]: the gap between them keeps a camera resting on a limit from flickering.
//   touch / touchOpen: m from the camera to the piece / to an open fence (rails, ropes).
//   beside: m round the piece that the line from the camera to the ball may not cross. Both under BIG_PROPS.edgeClear, the
//     least a ball in play is from a wall, so a ball lying beside a wall never hides it by itself.
//   share: how much of the picture it may cover nearer than `reach` m (the aiming camera is 7 m from the ball) or than the
//     ball; reachMore: m added to `reach` while hidden; grid: the rays that measure it (across, down).
//   sight: m from the camera beyond which no piece is ever hidden.
export const NEAR_PROPS = Object.freeze({
  touch: Object.freeze([0.5, 0.8]), touchOpen: Object.freeze([1, 1.4]), beside: Object.freeze([0.3, 0.45]),
  share: Object.freeze([0.1, 0.05]), reach: 7, reachMore: 0.4, grid: Object.freeze([14, 22]), sight: 10,
});
// VP2: when a natural piece in play (the great oak, the stump, the log) is drawn half see-through (core/seeThrough.js). It
// is never left out, because it also stops the ball. Pairs are [from, back again at], so nothing flickers.
//   opacity: how much of it still shows; inside: with the camera in or against it, when its faces fill the screen. fade: s to change (at once with Reduce motion).
//   touch: m from the camera to its solid; crown: × the size of the oak's leaves the camera is in.
//   ball: how far (× BALL_R) round the ball's centre is looked at. sight: m from the camera, while the ball moves: only what
//     is nearer than that changes. ahead: m from the ball to its solid: a piece that near may not hide the
//     aim mark (one farther off stays solid, as it is what the player plays round or over).
//   mark: m over the ground, the aim mark's middle; markSide: rad to each side of it that must be free to come back.
export const SEE_THROUGH = Object.freeze({
  opacity: 0.5, inside: 0.22, fade: 0.2, touch: Object.freeze([0.5, 0.8]), crown: Object.freeze([1.02, 1.08]),
  ball: 0.8, sight: 12, ahead: 6, mark: 1, markSide: 0.02,
  tall: 4, cut: 0.15, outline: 0.55, // X72: rocks (m above the ball that make one tall; how far past the ball it is cut; its outline's opacity)
});
// VP2: the great oak's swing (spec §5): angle = A sin(2πt / period), A from `calm` (no wind) to `windy` (rad)
export const OAK_SWING = Object.freeze({ period: 3.6, calm: 0.05, windy: 0.16 });
// AP7i: the cow, a big prop with a pose, a patch layout and a little animation (DESIGN §8b "Big props" › "The cow",
// docs/art/cow/SPEC.md; core/cowShape.js, core/cows.js). Looks only.
//   poses / patterns: what a scenery.bigProps cow may say (pose default 'stand', pattern 0..patterns-1, default 0).
//   maxPerHole: cows on one hole. fenceClear: m a cow's scaled footprint stays from every fence leg (no cow pokes
//   through a rail). stand / graze: the head's neck pivot (cow space, m) and pitch (rad, + = nose down) per pose
//   (grazing: the muzzle just above the grass); tailTip: the tail's lean back (rad about x).
//   Every cow holds still when it is off screen or farther than COW_ANIM_FAR m from the camera.
//   The speeds and sizes of the moves are tunables (COW_* in TUNABLES).
export const COW = Object.freeze({
  poses: Object.freeze(['stand', 'graze']), patterns: 3,
  maxPerHole: 6, fenceClear: 3,
  stand: Object.freeze({ pivot: Object.freeze([0, 1.1, 0.6]) }),
  // grazing: the neck drops 0.22 m (the reference's 0.42 put the muzzle 0.17 m into the grass; 0.22 leaves it 0.026 m
  // above at the deepest munch, tested) and reaches 0.12 m forward; the head tips down 1.15 rad
  // On a slope the head is raised (liftStep rad at a time, at most maxLift) until every point of the head lower than
  // lowBand m (cow space) is `clear` m above the ground under it (core/cows.js cowRestPitch).
  graze: Object.freeze({ pivot: Object.freeze([0, 1.1 - 0.22, 0.6 + 0.12]), pitch: 1.15, lowBand: 0.3, clear: 0.02, liftStep: 0.02, maxLift: 0.6 }),
  tailTip: -0.12,
  liftEase: 0.6,                               // s: the grazing head's sine rise / fall when it lifts
});
// AP7f: fences, a line of posts and rails laid along a hole's scenery.fences (DESIGN §8b "Fences", core/fences.js,
// the artist's owner-approved docs/art/fence/SPEC.md). Looks only: no collider, no physics.
//   obClear: m every leg (+ the look's scaled half thickness) stays outside the OB stakes' box. minLeg: m, the
//   shortest leg. maxLength: m of fence per hole (all entries). sink: m each post (and its rails) sits below the
//   ground at its spot. treeClear: m from a leg where no scenery tree stands. maxTris: one segment (post + span);
//   maxTrisOf: a look with its own limit (VP1: the stone wall, docs/art/meadow-props/SPEC.md §9).
export const FENCES = Object.freeze({ obClear: 2, minLeg: 1, maxLength: 600, sink: 0.1, treeClear: 1.5, maxTris: 100, maxTrisOf: Object.freeze({ stoneWall: 170 }) });
// AP7g: event props (featherFlag, popupTent), placed by hand near the tee, along the course and behind the green
// (DESIGN §8b "Event props", core/eventProps.js, docs/art/tee-props/SPEC.md §4 / §6.3). Looks only. All in m;
// a footprint = the piece's radius × EVENT_PROP_SCALE (default) × the prop's scale, sampled every `step` m
// (`stepFar` past `farFrom` m of search radius).
//   teeBox: the footprint stays this far from the tee box. camHalf / camBehind: the tee camera's clear zone, ±camHalf
//   from the tee's aim line, from camBehind behind the tee to the tee. ahead / teeZone: nothing more than `ahead`
//   in front of the tee while within `teeZone` of it (and the tee zone for the tent rule). greenClear: from the
//   green's edge. tentGreen: no tent this close to the green. tentPlay: a tent beyond the tee zone keeps this far
//   from every in-play surface. scale: the [min, max] a hole may give a prop. maxTris: one piece.
export const EVENT_PROPS = Object.freeze({
  teeBox: 1.5, camHalf: 4, camBehind: 12, ahead: 4, teeZone: 15, greenClear: 8, tentGreen: 25, tentPlay: 5,
  scale: Object.freeze([0.9, 1.15]), step: 0.5, stepFar: 1, farFrom: 10, maxTris: 300,
});
// K4: the red marker where the aimed shot would hit something (core/warnMarker.js). r: its radius (m), growing by its
// distance / grow; ring: inner and outer radius of the ring under it (m). VP2, close up: max = its radius at most this ×
// its distance from the camera (it only matters nearer than about 10 m from the ball); clear: × the ball's own radius on
// screen that stays free round the ball; gap: m between the ring and the ball.
export const WARN_MARK = Object.freeze({ r: 0.55, grow: 120, ring: Object.freeze([0.9, 1.3]), max: 0.035, clear: 1.4, gap: 0.12,
  near: 3, nearMax: 0.022, nearClear: 3 }); // X72: a hit this close (m): a smaller marker, higher over the ball, no pole
