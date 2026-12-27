// Edelweiss Peaks: its test spots.
// Designer test spots (X8) for ?scenario=<id>: data only, merged by src/holes/scenarios.js (field list there).
// TL4: each course keeps its own spots here. Ids must be unique across every course and point at a hole of this
// course (tests/scenarios.test.js).
export default {
  // Edelweiss Peaks (course designer, docs/COURSE_PLAN_ALPINE.md): the key shot, a recovery spot and a putt per hole.
  'alp1-brave-drive': {
    hole: 'alp-01', ball: { x: 0, z: 0 }, aimAt: { x: -32, z: -322 }, strokes: 0, seed: 3101, wind: { x: 0, z: 0 }, lie: 'tee',
    name: 'Edelweiss 1: down the creek side', text: 'A full Driver down the left, close to the creek and past the big spruce, flies down the hill to the bend: a wedge up the length of the green. Straight on runs through into the sand.',
  },
  'alp1-bunker': {
    hole: 'alp-01', ball: { x: -22, z: -362 }, strokes: 2, seed: 3102, lie: 'sand',
    name: 'Edelweiss 1: the front-right bunker', text: 'In the big bowl guarding the front right of the green: a splash across the green to the flag at the back.',
  },
  'alp1-putt': {
    hole: 'alp-01', ball: { x: -42, z: -358 }, strokes: 2, seed: 3103, wind: { x: 0, z: 0 }, lie: 'green',
    name: 'Edelweiss 1: up the long green', text: 'From the front lobe, a long putt uphill to the cup in the back lobe.',
  },
  'alp2-brave-drive': {
    hole: 'alp-02', ball: { x: 0, z: 0 }, aimAt: { x: 22, z: -250 }, strokes: 0, seed: 3201, wind: { x: 0, z: 0 }, lie: 'tee',
    name: 'Edelweiss 2: down the low side', text: 'Down the right, inside the lone pine, toward the creek side of the slope: the green opens up from there, with no bunker in the way.',
  },
  'alp2-round-the-peak': {
    hole: 'alp-02', ball: { x: -31, z: -182 }, strokes: 1, seed: 3204, wind: { x: 0, z: 0 }, lie: 'rough',
    name: 'Edelweiss 2: the rocky peak in the way', text: 'A drive pulled into the left rough: the rocky peak stands between you and the flag. Turn right of it and stay short, or lay up on the fairway.',
  },
  'alp2-over-the-peak': {
    hole: 'alp-02', ball: { x: -24, z: -215 }, strokes: 1, seed: 3205, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Edelweiss 2: over the rocky peak', text: 'From the left edge of the fairway: a full 7 Iron just clears the peak. A 5 Iron at the flag\'s power clips its shoulder; at full power it slips past, just right of the top.',
  },
  'alp2-beside-the-peak': {
    hole: 'alp-02', ball: { x: -19, z: -283 }, strokes: 2, seed: 3206, wind: { x: 0, z: 0 }, lie: 'rough',
    name: 'Edelweiss 2: beside the rocky peak', text: 'Right behind the rocky peak: turn away from it and play a short shot out to one side, or a pitch past its shoulder toward the green.',
  },
  'alp2-bunker': {
    hole: 'alp-02', ball: { x: -18, z: -342 }, strokes: 2, seed: 3202, lie: 'sand',
    name: 'Edelweiss 2: the deep front-left bunker', text: 'In the deep bunker guarding the front left of the raised green: up and over the lip to the flag on the high back-left lobe.',
  },
  'alp2-putt': {
    hole: 'alp-02', ball: { x: 3, z: -350 }, strokes: 2, seed: 3203, wind: { x: 0, z: 0 }, lie: 'green',
    name: 'Edelweiss 2: up the tilted green', text: 'From the front-right lobe, uphill and across the slope to the cup on the high back-left lobe.',
  },
  'alp3-at-the-flag': {
    hole: 'alp-03', ball: { x: 0, z: 0 }, aimAt: { x: 12, z: -153 }, strokes: 0, seed: 3301, wind: { x: 0, z: 0 }, lie: 'tee',
    name: 'Edelweiss 3: over the creek at the flag', text: 'Straight at the flag on the front right: carry the creek and the bank. Short rolls back down toward the water.',
  },
  'alp3-bail-out': {
    hole: 'alp-03', ball: { x: -22, z: -140 }, strokes: 1, seed: 3302, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Edelweiss 3: from the bail-out', text: 'Played safe to the fairway short left: a chip across the green to the flag on the front right.',
  },
  'alp3-bunker': {
    hole: 'alp-03', ball: { x: -16, z: -184 }, strokes: 1, seed: 3303, lie: 'sand',
    name: 'Edelweiss 3: the bunker behind', text: 'Too long on the safe side: out of the long bunker behind the green, across it to the flag on the far side.',
  },
  'alp4-go-for-it': {
    hole: 'alp-04', ball: { x: 4, z: -275 }, aimAt: { x: 33, z: -527 }, strokes: 1, seed: 3401, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Edelweiss 4: go for it in two', text: 'After a big drive down the middle: a full 3 Wood goes through the rock gate and runs up close to the green. Pull it and the glacier pond waits on the left.',
  },
  'alp4-layup-approach': {
    hole: 'alp-04', ball: { x: 2, z: -342 }, strokes: 2, seed: 3402, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Edelweiss 4: over the creek from the lay-up', text: 'Laid up in the middle, short of the creek: between the boulders to the flag on the green\'s back right, the pond on the left.',
  },
  'alp4-gate-layup': {
    hole: 'alp-04', ball: { x: -12, z: -350 }, strokes: 2, seed: 3404, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Edelweiss 4: laid up behind the boulder', text: 'Laid up long and too far left: the big boulder stands between you and the green. The 5 Iron flies over it, the lower 3 Wood hits it.',
  },
  'alp4-gate-brave': {
    hole: 'alp-04', ball: { x: 17, z: -270 }, aimAt: { x: 33, z: -527 }, strokes: 1, seed: 3405, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Edelweiss 4: the brave shot past the gate', text: 'After a big drive down the right half: a full 3 Wood straight at the flag passes left of the right boulder. A little more to the right hits it, so aim a touch left.',
  },
  'alp4-beside-the-boulder': {
    hole: 'alp-04', ball: { x: 35, z: -430 }, strokes: 2, seed: 3406, wind: { x: 0, z: 0 }, lie: 'rough',
    name: 'Edelweiss 4: beside the boulder', text: 'On the far bank, tight behind the right boulder: turn well left and play a short shot out onto the fairway.',
  },
  'alp4-bunker': {
    hole: 'alp-04', ball: { x: 46, z: -536 }, strokes: 2, seed: 3403, lie: 'sand',
    name: 'Edelweiss 4: the bunker behind', text: 'In the big bowl wrapping the back right of the green: a short splash to the flag, toward the pond.',
  },
  'alp5-over-the-corner': {
    hole: 'alp-05', ball: { x: 0, z: 0 }, aimAt: { x: 45, z: -240 }, strokes: 0, seed: 3501, wind: { x: 0, z: 0 }, lie: 'tee',
    name: 'Edelweiss 5: over the rocks', text: 'Take the Driver. At full power it flies over the small cliff to the fairway at the foot of the climb and leaves a wedge. At 85% it hits the cliff.',
  },
  'alp5-deep-rough': {
    hole: 'alp-05', ball: { x: 46, z: -170 }, strokes: 1, seed: 3502, wind: { x: 0, z: 0 }, lie: 'deepRough',
    name: 'Edelweiss 5: caught in the corner', text: 'In the deep rough inside the corner, behind the rocks: punch out to the fairway, or try the long shot up the hill.',
  },
  'alp5-in-the-rocks': {
    hole: 'alp-05', ball: { x: 20, z: -137 }, strokes: 1, seed: 3504, wind: { x: 0, z: 0 }, lie: 'rough',
    name: 'Edelweiss 5: in the rock field', text: 'A short drive ended between the small boulder and the cliff. Straight at the flag the ball hits the cliff. Turn well left with the Sand Wedge and chip out to the fairway.',
  },
  'alp5-hill-bunker': {
    hole: 'alp-05', ball: { x: 66, z: -306 }, strokes: 2, seed: 3503, lie: 'sand',
    name: 'Edelweiss 5: in the hillside bunker', text: 'In the deep bunker cut into the hill short left of the green: up and out to the flag on the back lobe.',
  },
  'alp6-cliff-tee': {
    hole: 'alp-06', ball: { x: 0, z: 5 }, strokes: 0, seed: 3604, wind: { x: 0, z: 0 }, lie: 'tee',
    name: 'Edelweiss 6: the tee on the cliff', text: 'The valley is 25 m below. The game picks the 5 Iron at an easy power: that lands on the long fairway about 30 yd short of the flag. 75% goes to the green.',
  },
  'alp6-at-the-flag': {
    hole: 'alp-06', ball: { x: 0, z: 5 }, aimAt: { x: 8, z: -194 }, strokes: 0, seed: 3601, wind: { x: 0, z: 0 }, lie: 'tee',
    name: 'Edelweiss 6: down at the flag', text: 'From the cliff top at the flag on the lower tier: the drop adds a lot of carry, so a 7 Iron at about 95% is enough. Right is the pot bunker and the creek.',
  },
  'alp6-ledge': {
    hole: 'alp-06', ball: { x: 0, z: -16 }, strokes: 1, seed: 3605, wind: { x: 0, z: 0 }, lie: 'rough',
    name: 'Edelweiss 6: topped onto the ledge', text: 'A topped tee shot stops here, on the ledge above the wall. The way is clear: the 5 Iron reaches the green over the rocks.',
  },
  'alp6-cliff-foot': {
    hole: 'alp-06', ball: { x: 16.5, z: -41 }, strokes: 1, seed: 3606, wind: { x: 0, z: 0 }, lie: 'rock',
    name: 'Edelweiss 6: the foot of the wall', text: 'A weak shot fell behind the wall and rolled out through the gap. The rock wall is behind you (turn round to see it), the green in front: a 5 Iron reaches it.',
  },
  'alp6-look-back': {
    hole: 'alp-06', ball: { x: 4, z: -222 }, strokes: 1, seed: 3607, wind: { x: 0, z: 0 }, lie: 'rough',
    name: 'Edelweiss 6: looking back at the cliff', text: 'A little too long: a Sand Wedge chip back to the flag, with the whole rock wall and the tee above it in front of you.',
  },
  'alp6-apron-chip': {
    hole: 'alp-06', ball: { x: -8, z: -160 }, strokes: 1, seed: 3602, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Edelweiss 6: from the apron', text: 'Came up short on the long fairway, where the default tee shot ends: a chip up onto the green, across the step to the flag on the lower tier.',
  },
  'alp6-tier-putt': {
    hole: 'alp-06', ball: { x: -12, z: -210 }, strokes: 1, seed: 3603, wind: { x: 0, z: 0 }, lie: 'green',
    name: 'Edelweiss 6: down the step', text: 'On the safe upper tier: a long putt down the step to the flag on the lower front-right tier.',
  },
  'alp7-low-side': {
    hole: 'alp-07', ball: { x: 0, z: 0 }, aimAt: { x: -16, z: -260 }, strokes: 0, seed: 3701, wind: { x: 0, z: 0 }, lie: 'tee',
    name: 'Edelweiss 7: down the low side', text: 'A Driver down the low left side: shorter round the bend, but the mountainside falls toward the creek. Pull it and the ball finds a hanging lie in the rough.',
  },
  'alp7-from-the-shelf': {
    hole: 'alp-07', ball: { x: 15, z: -260 }, strokes: 1, seed: 3702, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Edelweiss 7: from the high shelf', text: 'The safe drive on the flatter shelf: a long iron across the slope to a green that tilts hard toward the creek.',
  },
  'alp7-putt': {
    hole: 'alp-07', ball: { x: -32, z: -421 }, strokes: 2, seed: 3703, wind: { x: 0, z: 0 }, lie: 'green',
    name: 'Edelweiss 7: down the tilt', text: 'From the high right lobe, down the hard tilt toward the creek to the flag on the low side. Too firm runs off.',
  },
  'alp8-drive-the-green': {
    hole: 'alp-08', ball: { x: 0, z: 0 }, aimAt: { x: -59, z: -295 }, strokes: 0, seed: 3801, wind: { x: 0, z: 0 }, lie: 'tee',
    name: 'Edelweiss 8: over the knee', text: 'A full Driver straight at the flag, over both arms of the creek\'s knee: a good one finishes around the green for a chip at birdie. Weak is wet.',
  },
  'alp8-round-the-knee': {
    hole: 'alp-08', ball: { x: 14, z: -169 }, strokes: 1, seed: 3802, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Edelweiss 8: round the knee', text: 'The safe drive, out right of the creek\'s knee: a mid-iron to the small raised green, past the front-right bunker to the flag on the back left.',
  },
  'alp8-front-bunker': {
    hole: 'alp-08', ball: { x: -36, z: -284 }, strokes: 2, seed: 3803, lie: 'sand',
    name: 'Edelweiss 8: the front-right bunker', text: 'In the deep bunker at the front right of the small raised green: up and over, across the green to the back-left flag.',
  },
  'alp9-go-for-it': {
    hole: 'alp-09', ball: { x: 16, z: -273 }, aimAt: { x: -36, z: -485 }, strokes: 1, seed: 3901, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Edelweiss 9: over the creek in two', text: 'After a big drive: a full wood over the wide river\'s second bend toward the last green. A little short, or left, is wet.',
  },
  'alp9-village': {
    hole: 'alp-09', ball: { x: 20, z: -385 }, aimAt: { x: -36, z: -485 }, strokes: 2, seed: 3904, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Edelweiss 9: arriving at the village', text: 'A long third shot over the corner of the river. Behind the green: the church, the chalets, and the cable car coming in to its valley station.',
  },
  'alp9-layup-pitch': {
    hole: 'alp-09', ball: { x: 26, z: -436 }, strokes: 2, seed: 3902, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Edelweiss 9: the third shot home', text: 'Laid up on the narrow dry strip past the river\'s second bend: a pitch to the last green, which tilts toward the river on its left. Pull it and it runs off toward the water.',
  },
  'alp9-front-bunker': {
    hole: 'alp-09', ball: { x: -1, z: -479 }, strokes: 3, seed: 3903, lie: 'sand',
    name: 'Edelweiss 9: the last bunker', text: 'In the bunker at the front right of the last green: splash out across it to the flag on the back left, the flags behind.',
  },
};
