// src/core/config/tunables.js: The ?tune= tunables (TUNABLES), their live values (TUNE) and setters.
// Part of the tunables, split by concern (L2); src/core/config.js re-exports every file, so import from there.
// Feel: the physics, the swing or the aim read these, so a change here can move the shot baselines (AGENTS.md coding rules 8, 9).
// (many entries are looks only: each one's comment says so).

// --- Tunables: ?tune= overrides (X8), one entry each (Gate A A5) ---
// The only names a tune link may change. Each entry is the whole definition: the default (`def`)
// and the range a tuned value is clamped to. Code reads the live value from TUNE (e.g. TUNE.SWEET),
// so adding a tunable is one line here. Tunes are applied before a hole starts (main.js reads the
// link first); a hole session reads them when it is created.
export const TUNABLES = Object.freeze({
  // Swing meter (§3)
  METER_SPEED:           { def: 1.15, min: 0.4,   max: 2 },    // meter units per second (S17: 1.0 → 1.15)
  SWEET:                 { def: 0.045, min: 0.005, max: 0.2 }, // half-width of the "perfect" zone around 0 (S10: 0.024 → 0.05; S17: 0.045, ≈78 ms at METER_SPEED 1.15)
  CURVE_SHAPE:           { def: 1,    min: 0.5,   max: 3 },    // how a miss grows: 1 = linear (error = acc; S17: near-misses hurt), 2 = quadratic (small misses curve gently, S10)
  CURVE_K:               { def: 28,   min: 0,     max: 80 },   // how strongly a mistimed 3rd click curves the ball
  METER_RUN_ON:          { def: 1,    min: 0,     max: 1 },    // SW1: 1 = after the power click the marker runs on to the top, then comes back for accuracy; 0 = it turns back at the power click (before SW1)
  // Missed clicks (S8, DESIGN §3 "Missed clicks")
  POWER_GRACE:           { def: 0.15, min: 0,     max: 0.5 },  // s after the meter reaches the top in which the power click still counts as full power
  NO_ACC_ERR:            { def: 0.6,  min: 0.2,   max: 1.5 },  // no 3rd click: a huge slice with this curve error (3× the old forced slice of 0.2)
  MISSED_POWER_FRACTION: { def: 0.15, min: 0.02,  max: 0.5 },  // no power click: the click on the way back hits a mini shot with this power
  // Ball control (Phase BC, core/shape.js; per-club amounts in clubs.js)
  BC_BACK:               { def: 1,    min: 0,     max: 2 },    // how far a shaped shot curves back by the time it lands (flat, no wind): 1 = onto the aim line, 0 = no curve, >1 = across it
  BC_LEFTY:              { def: 0,    min: 0,     max: 1 },    // 1 = a left-handed player (the impact point's left / right is mirrored); 0 = the player's own (TL3: maps into the player object, core/player.js)
  CONTACT_HOLD_MS:       { def: 0,    min: 0,     max: 1000 }, // TL3: ms between the swing's last click and the ball leaving the club (a golfer's contact frame / a contact sound, later). 0 = at once. Feel of the timing only: never moves a shot
  // Ball, cup, wind, clock (§4, §7)
  CUP_CAPTURE_SPEED:     { def: 3.2,  min: 1,     max: 6 },    // m/s: slower than this over the cup = holed; faster = lip-out
  WIND_K:                { def: 0.3,  min: 0,     max: 0.6 },  // how strongly wind pushes the ball in the air (S17: 0.2 → 0.3)
  FLIGHT_SPEEDUP:        { def: 1.35, min: 0.5,   max: 3 },    // full shots run this much faster than real time (putts run at 1×)
  // Obstacles (Phase K, DESIGN §4 "Obstacles")
  OBSTACLE_REST:         { def: 0.4,  min: 0,     max: 1 },    // share of the speed INTO a trunk or boulder that bounces back
  OBSTACLE_KEEP:         { def: 0.7,  min: 0,     max: 1 },    // share of the speed ALONG it that is kept
  CANOPY_SLOW:           { def: 0.3,  min: 0,     max: 1 },    // share of its speed a ball keeps when it flies into a tree's leaves (K3)
  CANOPY_DEFLECT:        { def: 15,   min: 0,     max: 45 },   // degrees: the leaves turn the ball left or right by up to this (seeded RNG)
  // Flagstick (FL1, DESIGN §4 "Cup"): a thin vertical pole standing in the cup. Putts ignore it.
  FLAG_R:                { def: 0.025, min: 0,    max: 0.2 },  // m: the pole's radius (the drawn pole is 0.025)
  FLAG_H:                { def: 2.6,  min: 0,     max: 4 },    // m: the pole's height above the cup (the drawn pole is 2.6); 0 = no pole
  FLAG_REST:             { def: 0.15, min: 0,     max: 1 },    // share of the speed INTO the pole that bounces back (soft: the ball drops dead)
  FLAG_KEEP:             { def: 0.2,  min: 0,     max: 1 },    // share of the speed ALONG the pole's side (a glancing hit) that is kept
  FLAG_PUTT_HIDE:        { def: 3,    min: 0,     max: 30 },   // m: on a putt the drawn pole and flag are hidden while the ball is this close to the cup (0 = never hide). Looks only
  // Default aim (§3)
  CHIP_AIM_RANGE:        { def: 30,   min: 0,     max: 80 },   // m: this close to the cup, the default aim is the cup on any surface (S19)
  CHIP_FLAG_SHORT:       { def: 1.5,  min: 0,     max: 10 },   // m: within CHIP_AIM_RANGE the ⚑ marks a finish this far short of the cup (PM on PR #31: no free chip-ins)
  MINIMAP_SCALE:         { def: 1.2,  min: 0.6,   max: 1.6 },  // S22 (owner on PR #53): the minimap's size × this (1.2 = +44% area); short screens still cap its height
  BALL_LOOK:             { def: 1,    min: 0,     max: 3 },    // X53: the ball's pattern, so the roll shows: 0 = plain white (as before), 1 = dimple dots, 2 = seam stripe (the set's accent), 3 = ring mark + dots (whole numbers; a fraction is rounded)
  BALL_DOT_SIZE:         { def: 4,    min: 1,     max: 8 },    // X53b: dimple dot radius in texture px (512 wide). Looks only
  BALL_DOT_COUNT:        { def: 280,  min: 60,    max: 1200 }, // X53b: about how many dots are on the ball, evenly spread. Looks only
  BALL_DOT_TINT:         { def: 0.55, min: 0,     max: 1 },    // X53b: how dark the dots are, 0 = white (invisible) .. 1 = mid grey. Looks only
  BALL_SPIN_DECAY:       { def: 0.8,  min: 0,     max: 5 },    // X53: 1/s, how fast the last spin fades while the ball is in the air (0 = keeps spinning; looks only)
  BALL_AIR_SPIN:         { def: 2,    min: 0,     max: 12 },   // X53c: backspin of the drawn ball in flight, rev/s for a full S Wedge shot (x loft / 46, x 0.5..1 with power); fades with BALL_SPIN_DECAY, then blends into the roll on landing. 0 = off (as X53). Looks only
  AIM_FLAT_RISE:         { def: 0.5,  min: 0,     max: 5 },    // m: the aim marker's ground reads "Flat" when the landing spot is less than this above or below the ball (S22)
  TEE_AIM_CARRY:         { def: 1,    min: 0.5,   max: 1.2 },  // S21: a tee shot's default aim point is this share of the club's carry straight ahead along the tee's facing
  // AI rivals (Phase T, DESIGN §8 "Rivals", core/rivals.js). A rival's expected score on a hole, in strokes
  // over par, is RIVAL_BASE + RIVAL_DIFF_K × (difficulty − 1) − skill; the score is drawn from a normal
  // curve (width RIVAL_SPREAD) around it, rounded to whole strokes. Skill is in strokes per hole: the
  // roster spreads from RIVAL_SKILL_MIN (weakest) to RIVAL_SKILL_MAX (best); a difficulty adds its shift.
  RIVAL_BASE:            { def: 0.15, min: -1,    max: 2 },    // strokes over par expected from a skill-0 rival on a difficulty-1 hole
  RIVAL_DIFF_K:          { def: 0.2,  min: 0,     max: 1 },    // each step of hole difficulty (1–5) adds this many strokes
  RIVAL_SPREAD:          { def: 0.75, min: 0.2,   max: 2 },    // strokes: how much a rival's score varies from hole to hole
  RIVAL_BEST_TO_PAR:     { def: -2,   min: -4,    max: 0 },    // a rival's best score on a hole, to par (owner on PR #44: eagle at best; never a hole in one on any par)
  RIVAL_SKILL_MIN:       { def: 0.19,  min: -1,    max: 2 },    // the weakest rival's skill (strokes per hole better than RIVAL_BASE)
  RIVAL_SKILL_MAX:       { def: 0.6,  min: -1,    max: 2 },    // the best rival's skill
  RIVAL_EASY_SHIFT:      { def: -0.31, min: -1.5, max: 0 },    // Easy: added to every rival's skill (negative = weaker)
  RIVAL_HARD_SHIFT:      { def: 0.23, min: 0,     max: 1.5 },  // Hard: added to every rival's skill (positive = stronger)
  // Camera (Phase V): the aiming view's height (V1), ball-flight variety (V3) and the hole flyover (V4)
  AIM_PIN_SIZE:          { def: 1,    min: 0.3,   max: 3 },    // the landing marker's size × this (PR #63: a small cone pointing down at the landing spot)
  AIM_START_K:           { def: 0.4,  min: 0.05,  max: 1 },    // X14: a held aim starts at this × the aim speed (a tap is a fine nudge)...
  AIM_RAMP_S:            { def: 0.3,  min: 0.01,  max: 1 },    // ...and reaches full speed after this many seconds
  AIM_FAST_K:            { def: 1.6,  min: 1,     max: 3 },    // X14: held past 1.2 s, it speeds up to this × (over 0.8 s)
  AIM_FINE_K:            { def: 0.25, min: 0.05,  max: 1 },    // X14: Shift + ◀ ▶ turns at this × (fine aim)
  CAM_AIM_HEIGHT:        { def: 1,    min: 0.5,   max: 3 },    // the full-shot aiming camera's height × main's 2.6 m (owner on #63, after comparing 1 / 1.25 / 1.5: "the today camera is the best"); putts keep main's
  CAM_VARIETY:           { def: 1,    min: 0,     max: 1 },    // 1 = varied flight camera, 0 = classic (always behind); the Settings switch sets it too
  CAM_VARIETY_MIN:       { def: 60,   min: 0,     max: 200 },  // m: shots carrying less than this (chips, pitches) are always filmed from behind
  CAM_W_BEHIND:          { def: 0.5,  min: 0,     max: 1 },    // weights of the flight views (normalised)
  CAM_W_SIDE:            { def: 0.25, min: 0,     max: 1 },
  CAM_W_LANDING:         { def: 0.25, min: 0,     max: 1 },
  CAM_MAX_RUN:           { def: 2,    min: 1,     max: 10 },   // no flight view more than this many shots in a row (landing: never twice)
  CAM_FLYOVER_SPEED:     { def: 45,   min: 10,    max: 300 },  // m/s along the route (owner on #63: 36 → 45, "a little bit faster"; travel clamped to CAM.flyover minTime..maxTime s)
  CAM_FLYOVER_PAUSE:     { def: 0,    min: 0,     max: 5 },    // s the flyover stays still above the green (owner on #63)
  CAM_FLYOVER_ORBIT:     { def: 1.4,  min: 0,     max: 8 },    // s of a slow orbit round the cup after the pause (CAM.flyover.orbitDeg)
  CAM_FLIGHT_HOLD:       { def: 1.2,  min: 0,     max: 4 },    // V3 (owner on #63): s after a full shot the camera stays at address, only turning to watch the ball, before the flight view starts
  CAM_BEHIND_STAY:       { def: 0,    min: 0,     max: 1 },    // 1 = a 'behind' shot is watched from address until the ball first lands (only side / landing cut away); 0 = the chase camera after the hold
  // Render quality (Gate A C4), game layer only: never affects the physics
  DPR_CAP:               { def: 2,    min: 0.5,   max: 3 },    // the 3D canvas renders at most this many pixels per CSS pixel
  ANTIALIAS:             { def: 1,    min: 0,     max: 1 },    // MSAA on (1) or off (0); off is faster on weak phones
  FPS_NET:               { def: 1,    min: 0,     max: 1 },    // L4: the quality ladder's fps safety net on (1) or off (0) (config QUALITY.fpsNet)
  // CZL1: the cozy finishing pass (config/cozy.js, SPEC docs/art/cozy §1; defaults = preset C, owner pick C, 2026-12-18). Looks only
  COZY:                  { def: 1,    min: 0,     max: 1 },    // 0 = everything as before CZL1 (no pass, today's fog and shadows), for before / after
  GRADE_WARMTH:          { def: 0.9,  min: 0,     max: 1 },    // warm split tone (gold highlights, warm shade, the blue sky spared)
  VIGNETTE:              { def: 0.6,  min: 0,     max: 1 },    // warm-brown darkening of the edges, lighter at the top
  BLOOM:                 { def: 0.7,  min: 0,     max: 1 },    // glow round the bright parts (¼ resolution); off on quality rungs 2-3
  HAZE:                  { def: 0.75, min: 0,     max: 1 },    // the distance fog blended this far toward the set's warm haze colour
  SHADOW_BLOB:           { def: 1,    min: 0,     max: 2 },    // darkness of the painted soft shadows (1 = today's tree shadows); with COZY also under scenery trees, props, bunker lips
  // CZL2: a world that moves (config/motion.js MOTION_LOOK, SPEC docs/art/cozy §2, DESIGN §8b "A world that moves"). Looks
  // only, 0 = off; all follow the hole's wind (w = min(1, speed / WIND_FULL)); COZY:0 turns them all off
  SWAY:                  { def: 1,    min: 0,     max: 2 },    // treetops, grass tufts, reeds and bushes bend and lean downwind in the vertex shader (trunks still)
  FLAG_WAVE:             { def: 1,    min: 0,     max: 1 },    // the flag's wave speed / stretch follow the wind (0 = the wave of before CZL2)
  CLOUD_DRIFT:           { def: 1,    min: 0,     max: 3 },    // the clouds drift with the wind (1 = a screen width per 4 min calm → 1.5 min strong)
  WIND_FULL:             { def: 5,    min: 4,     max: 20 },   // m/s: the wind at which every effect is at full strength (w = 1); 5 (PM on #263, was the spec's 10) so real holes (≤ 4.5 m/s) look windy
  WIND_PREVIEW:          { def: 0,    min: 0,     max: 15 },   // m/s: > 0 = the moving world shows this wind (the hole's direction) to preview it; looks only, the ball plays the hole's wind (real holes blow ≤ 4.5 m/s)
  WIND_FX:               { def: 1,    min: 0,     max: 1 },    // wind you can see, overall (fluff and grass gusts)
  WIND_FLUFF:            { def: 0,    min: 0,     max: 1 },    // B: drifting fluff (seeds / pollen / petals), 14 → 44 specks from 1 m/s (owner on #263: off, it read as snow; kept to compare)
  WIND_WISPS:            { def: 1,    min: 0,     max: 1 },    // A: faint white wind lines with a little curl, 3 → 10 from 1 m/s, sliding with the wind (owner pick on #263)
  WIND_GUSTS:            { def: 1,    min: 0,     max: 1 },    // C: lighter gust bands rolling over the rough and long grass
  WIND_GUSTS_FROM:       { def: 3,    min: 0,     max: 10 },   // m/s: the grass gusts fade in from this wind (full at 6 m/s)
  LIFE:                  { def: 1,    min: 0,     max: 1 },    // butterflies (some Meadows holes), a far bird flock, Alpine chimney smoke
  BUTTERFLY_ODDS:        { def: 0.33, min: 0,     max: 1 },    // share of the Meadows holes with butterflies (picked by the hole's id)
  WATER_SHIMMER:         { def: 0.5,  min: 0,     max: 1 },    // sparkles sliding and twinkling on the water web
  // CZL3: reward moments (config/cozy.js TRAIL_LOOK, SPEC docs/art/cozy §3, DESIGN §8b "Reward moments"). Looks only;
  // COZY:0 = the 1-px line of before and no wiggle
  TRAIL_STYLE:           { def: 1,    min: 0,     max: 1 },    // the ball's flight trail: 0 = the 1-px line of before, 1 = the soft cream ribbon
  TRAIL_OPACITY:         { def: 0.4,  min: 0,     max: 1 },    // TRL1: the soft ribbon's opacity at the ball (tapers to 0 at the tail); was 0.85
  TRAIL_WIDTH:           { def: 2,    min: 0.5,   max: 6 },    // the ribbon's width at the ball, × the ball's diameter (tapers to 0 at the tail)
  TRAIL_FADE:            { def: 0.6,  min: 0.1,   max: 5 },    // s: the ribbon fades out over this long after the ball lands
  RAINBOW_SWEET:         { def: 0.5,  min: 0,     max: 1 },    // TRL1: the rainbow needs |accuracy| within this share of the sweet zone's half-width (0.5 = the middle half) and no late MAX! power click
  RAINBOW:               { def: 1,    min: 0,     max: 1 },    // a pastel flowing rainbow ribbon (and a warm glow round the ball) on a "Perfect!" shot (never "Nice shot!", never putts)
  FLAG_WIGGLE:           { def: 1,    min: 0,     max: 1 },    // the flag's happy wobble (and a short glow lift) when the ball drops in the cup
  // VA1: the look preview (config/lookPreview.js, core/lookPreview.js). Looks only, all off by default. LOOK turns the others on together
  // (with VIGNETTE 0.2): 1 = land as today, 2 = light green land, 3 = yellow land; a key named in the same link wins
  LOOK:                  { def: 0,    min: 0,     max: 3 },
  HORIZON_TURN:          { def: 0,    min: 0,     max: 1 },    // 1 = the mountains / hills and clouds turned by the hole's own angle (never the ocean)
  TREE_GROVES:           { def: 0,    min: 0,     max: 1 },    // 1 = the trees beyond OB in groves with openings, from small to giant
  LAND_COLOR:            { def: 0,    min: 0,     max: 2 },    // the ground beyond OB in the meadow: 0 = dark green (today), 1 = light green, 2 = yellow
  TEE_OVAL:              { def: 0,    min: 0,     max: 1 },    // 1 = the tee is painted as an oval (its surface and rules stay the box)
  // AP6 (looks only): the ground material. 0 = the flat painted course of before AP6, 1 = low (edge lines, lip, bank,
  // water, rough patches and tree shadows painted into the course map, no extra texture or shader work), 2 = full
  // (1 + the tiling detail texture, mowing stripes and putting grid drawn by the shader). Rounded to a whole level.
  GROUND_DETAIL:         { def: 2,    min: 0,     max: 2 },
  // AP7c (game layer only, looks): m around the ball where small props are hidden (SMALL_PROPS.ballClear is the same default)
  PROP_BALL_CLEAR:       { def: 1.2,  min: 0,     max: 5 },
  // AP7c: m from the camera beyond which no small prop is drawn (SMALL_PROPS.drawDist is the same default; maxTris still caps the triangles)
  PROP_DRAW_DIST:        { def: 60,   min: 20,    max: 100 },
  // AP7d follow-up (owner: "too subtle"; looks only, defaults = today): PROP_SCALE = one multiplier on every small prop's size (on top of the copy's own scale; the ball clearance grows with it);
  // beyond PROP_THIN_FROM m from the camera only the share PROP_FAR_KEEP of the props is drawn (fixed per copy, no flicker; PROP_THIN_FROM >= PROP_DRAW_DIST = off);
  // PROP_MAX_TRIS = the triangle cap of the small props (read when the hole is built)
  PROP_SCALE:            { def: 2,    min: 0.5,   max: 3 },
  PROP_THIN_FROM:        { def: 30,   min: 5,     max: 100 },
  PROP_FAR_KEEP:         { def: 0.5,  min: 0.1,   max: 1 },
  PROP_MAX_TRIS:         { def: 10000, min: 1000, max: 60000 },
  // AP7e follow-up (owner: big props hard to notice; looks only): each big piece has its own size in the library (`size`, owner pick 2026-11-23:
  // windmill 2.5, chalets and beach hut 1.8); BIG_PROP_SCALE = one multiplier on those sizes (default 1, for comparing), on top of the hand-placed scale (0.9–1.15);
  // the footprint (tree clearing, OB + obClear m rule) grows with it: a prop that would then reach inside OB + obClear m is not drawn (console note)
  BIG_PROP_SCALE:        { def: 1,      min: 0.2,   max: 1.6 },
  // AP7f (owner to compare 1 / 1.5 / 2 on his phone, fence SPEC §7.4; looks only, read when the hole is built): the fences' size AND
  // post spacing (posts every spacing × FENCE_SCALE m); the static OB + 2 m check uses the default
  FENCE_SCALE:           { def: 1.5,  min: 0.5,   max: 2.5 },
  // AP7g (owner pick 1.3, tee-props SPEC §1; looks only): the event props' drawn size, × each prop's own scale; the placement checks use the default
  EVENT_PROP_SCALE:      { def: 1.3,  min: 0.5,   max: 2 },
  // AP7i (cow SPEC §5; looks only, read every frame): the cows' head bob and tail swish. Standing: a slow nod of
  // ±COW_NOD rad every COW_NOD_TIME s. Grazing: a munch dip of COW_MUNCH rad (nose down from the grazing pitch and
  // back, never into the grass) every COW_MUNCH_TIME s, and every ~COW_LIFT_EVERY s the head lifts COW_LIFT rad for
  // COW_LIFT_HOLD s. Tail: a swish of ±COW_SWISH rad lasting COW_SWISH_TIME s, then a pause of COW_PAUSE_MIN–COW_PAUSE_MAX s.
  // COW_ANIM_FAR: m from the camera beyond which a cow holds still. COW_SPEED: × every move's speed (0 = all still).
  COW_NOD:               { def: 0.1,  min: 0,     max: 0.5 },
  COW_NOD_TIME:          { def: 4,    min: 0.5,   max: 15 },
  COW_MUNCH:             { def: 0.18, min: 0,     max: 0.4 },
  COW_MUNCH_TIME:        { def: 2.5,  min: 0.5,   max: 10 },
  COW_LIFT:              { def: 0.6,  min: 0,     max: 1.15 },
  COW_LIFT_HOLD:         { def: 1.5,  min: 0,     max: 6 },
  COW_LIFT_EVERY:        { def: 10,   min: 3,     max: 60 },
  COW_SWISH:             { def: 0.45, min: 0,     max: 1 },
  COW_SWISH_TIME:        { def: 0.8,  min: 0.2,   max: 3 },
  COW_PAUSE_MIN:         { def: 2,    min: 0,     max: 15 },
  COW_PAUSE_MAX:         { def: 5,    min: 0,     max: 20 },
  COW_ANIM_FAR:          { def: 200,  min: 0,     max: 600 },
  COW_SPEED:             { def: 1,    min: 0,     max: 4 },
  // AP7j (big-props SPEC §9, owner 2026-11-25; looks only, read every frame): the windmill sails' turn, in seconds per
  // full turn (clockwise from the front, steady). 0 = still; the range is 4–30 (core/windmills.js lifts a value
  // between 0 and 4 to 4, the clamp here must let 0 through).
  WINDMILL_TURN:         { def: 14,   min: 0,     max: 30 },
  // X43 (owner 2026-11-23: a stylized caustic web on the see-through water; looks only, read when the hole is built):
  // WATER_LINES = the web's strength (0 = no web, only the soft-edged bed), WATER_CELL = the main cells' size in m,
  // WATER_SPEED = × how fast the web moves (0 = still).
  WATER_LINES:           { def: 0.35, min: 0,     max: 1 },
  WATER_CELL:            { def: 3.6,  min: 0.8,   max: 8 },
  WATER_SPEED:           { def: 1,    min: 0,     max: 3 },
  // X43c: WATER_LINE_PX = the thinnest a line is drawn (CSS px), WATER_WIDTH = × the lines' width close up (share of a
  // cell), WATER_TINT = the even, see-through sheen over the whole surface (0 = none; its alpha, in the line colour).
  WATER_LINE_PX:         { def: 1.2,   min: 0.5,   max: 4 },
  WATER_WIDTH:           { def: 0.45,   min: 0.2,   max: 2 },
  WATER_TINT:            { def: 0.05,   min: 0,     max: 0.3 },
  // SG1 (looks only): the slope grid (DESIGN "Slope grid (SG1)", SLOPE_GRID above). SIZE = m across on a full shot (round the
  // landing marker), STEP = m between two lines, MARGIN = m round the ball and the cup on a putt; FLAT / GENTLE / STEEP = the
  // % grade thresholds of the bands (below FLAT: flat, then gentle, moderate from GENTLE, steep from STEEP); FLOW = m/s of the
  // downhill pulses at 10% grade along a line (0 = no pulses; flat ground has none); PALETTE = SLOPE_GRID_COLORS index;
  // OPACITY = the lines' alpha; LINE_PX = the lines' width in CSS px
  SLOPE_GRID_SIZE:       { def: 20,   min: 6,     max: 60 },
  SLOPE_GRID_STEP:       { def: 1,    min: 0.5,   max: 4 },
  SLOPE_GRID_MARGIN:     { def: 3,    min: 0,     max: 10 },
  SLOPE_GRID_FLAT:       { def: 1,    min: 0,     max: 5 },
  SLOPE_GRID_GENTLE:     { def: 2.5,  min: 0.5,   max: 10 },
  SLOPE_GRID_STEEP:      { def: 5,    min: 1,     max: 30 },
  SLOPE_GRID_FLOW:       { def: 1,    min: 0,     max: 5 },
  SLOPE_GRID_PALETTE:    { def: 0,    min: 0,     max: 2 },
  SLOPE_GRID_OPACITY:    { def: 0.8,  min: 0.2,   max: 1 },
  SLOPE_GRID_LINE_PX:    { def: 2,    min: 1,     max: 5 },
  // COLOR_MODE: 0 = line colour is the steepness (the palette above), 1 = height vs the target (the ball on a putt, the landing
  // marker on a full shot; HEIGHT_RANGE m = full colour on a putt, HEIGHT_RANGE_FULL on a full shot), 2 = height across the grid
  // (lowest → highest node). The pulses are the same in every mode.
  SLOPE_GRID_COLOR_MODE: { def: 1,    min: 0,     max: 2 },
  SLOPE_GRID_HEIGHT_RANGE:      { def: 0.25, min: 0.1, max: 5 },
  SLOPE_GRID_HEIGHT_RANGE_FULL: { def: 3,   min: 0.5, max: 20 },
  // TL5 sound v0 (looks only, read when a sound plays; the rules are config/audio.js SOUND_EVENTS). Loudness 0..2 of each
  // sound, × the Settings → Sound level (Low / Medium / High) × SOUND_VOLUME (0 = silent, but the Sound setting Off is what
  // skips all audio work). BOUNCE = every touch after the first landing of a shot; touches slower than BOUNCE_MIN_SPEED m/s play nothing.
  SOUND_VOLUME:          { def: 1,    min: 0,     max: 2 },
  SOUND_HIT:             { def: 1,    min: 0,     max: 2 },    // club contact, a good (not perfect) full shot
  SOUND_PERFECT:         { def: 1,    min: 0,     max: 2 },    // club contact, timed inside the sweet zone
  SOUND_PUTT:            { def: 0.7,  min: 0,     max: 2 },    // a putt: the soft tap (putt-tap, SND1)
  SOUND_SWING:           { def: 0.35, min: 0,     max: 2 },    // SND1: the club's whoosh on a full swing (quiet; 0 = none)
  SOUND_LAND:            { def: 0.9,  min: 0,     max: 2 },    // the first landing of a shot (grass or sand)
  SOUND_BOUNCE:          { def: 0.35, min: 0,     max: 2 },    // each later bounce (0 = none)
  SOUND_BOUNCE_MIN_SPEED: { def: 3,   min: 0,     max: 30 },
  SOUND_CUP:             { def: 1,    min: 0,     max: 2 },
  SOUND_SPLASH:          { def: 0.9,  min: 0,     max: 2 },
  SOUND_CLICK:           { def: 0.4,  min: 0,     max: 2 },    // a menu, Settings or HUD button
  SOUND_AMBIENCE:        { def: 0.8,  min: 0,     max: 2 },    // SND1: the hole's background loop (the files are stored quiet; 0 = none)
  SOUND_AMB_WATER:       { def: 0.5,  min: 0,     max: 2 },    // SND1: the water loop on a hole with water, × SOUND_AMBIENCE
  SOUND_AMB_FADE_IN:     { def: 1,    min: 0,     max: 5 },    // SND1: s, the background loop's fade in at the hole's start
  SOUND_AMB_FADE_OUT:    { def: 1,    min: 0,     max: 5 },    // SND1: s, its fade out at the hole's end or a quit
});

// The live values. Only setTunable() / resetTunables() change them.
export const TUNE = Object.seal(Object.fromEntries(Object.entries(TUNABLES).map(([k, t]) => [k, t.def])));

// Set one whitelisted tunable (clamped). Returns the value used. Unknown names and non-numbers throw.
export function setTunable(name, value) {
  if (!Object.hasOwn(TUNABLES, name)) throw new Error(`not a tunable: ${name}`);
  if (typeof value !== 'number' || Number.isNaN(value)) throw new Error(`${name}: not a number: ${value}`);
  const { min, max } = TUNABLES[name];
  return (TUNE[name] = Math.min(max, Math.max(min, value)));
}
export const defaultTunable = name => TUNABLES[name].def;
// Put every config tunable back to its default (tune.js resetAllTunables also resets the lie values).
export function resetTunables() { for (const [k, t] of Object.entries(TUNABLES)) TUNE[k] = t.def; }
