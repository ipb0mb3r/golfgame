// Buttercup Meadows: its test spots.
// Designer test spots (X8) for ?scenario=<id>: data only, merged by src/holes/scenarios.js (field list there).
// TL4: each course keeps its own spots here, so two course designers never edit the same file. Ids must be unique
// across every course and point at a hole of this course (tests/scenarios.test.js).
export default {
  // Buttercup Meadows (course designer, docs/COURSE_PLAN_MEADOW.md): the key shot, a recovery spot and a putt per hole.
  'mdw1-drive-right': {
    hole: 'mdw-01', ball: { x: 0, z: 0 }, aimAt: { x: 9, z: -240 }, strokes: 0, seed: 2101, wind: { x: 0, z: 0 }, lie: 'tee',
    name: 'Meadows 1: past the tree', text: 'A full Driver past the lone tree on the right of the landing zone: it leaves a wedge.',
  },
  'mdw1-bunker': {
    hole: 'mdw-01', ball: { x: -25, z: -359 }, strokes: 2, seed: 2102, lie: 'sand',
    name: 'Meadows 1: the bunker behind the green', text: 'In the big bowl wrapping the back left of the green: a splash out to the flag in the middle, about 30 m.',
  },
  'mdw1-putt': {
    hole: 'mdw-01', ball: { x: -8, z: -341 }, strokes: 2, seed: 2103, wind: { x: 0, z: 0 }, lie: 'green',
    name: 'Meadows 1: across the big green', text: 'A 13 m putt across the big green to the cup in its centre: it breaks a little toward the front left.',
  },
  'mdw2-cut-the-corner': {
    hole: 'mdw-02', ball: { x: 0, z: 0 }, aimAt: { x: -42, z: -250 }, strokes: 0, seed: 2201, wind: { x: 0, z: 0 }, lie: 'tee',
    name: 'Meadows 2: cut the corner', text: 'Aimed across the inside of the bend, between the two clumps of trees: a full Driver leaves a short wedge. Come up short and the bunker waits.',
  },
  'mdw2-outside-bunker': {
    hole: 'mdw-02', ball: { x: 30, z: -212 }, strokes: 1, seed: 2202, lie: 'sand',
    name: 'Meadows 2: outside the bend', text: 'In the shallow bunker on the outside of the bend, about 135 m from the green.',
  },
  'mdw2-downhill-putt': {
    hole: 'mdw-02', ball: { x: -95, z: -308 }, strokes: 2, seed: 2203, wind: { x: 0, z: 0 }, lie: 'green',
    name: 'Meadows 2: across the bean', text: 'From the high back right of the green, across the slope to the cup in the left lobe.',
  },
  'mdw3-at-the-flag': {
    hole: 'mdw-03', ball: { x: 0, z: 0 }, strokes: 0, seed: 2301, wind: { x: 0, z: 0 }, lie: 'tee',
    name: 'Meadows 3: the tee shot', text: 'A simple par 3 to a wide, slightly raised green. Short rolls back down the bank.',
  },
  'mdw3-bunker': {
    hole: 'mdw-03', ball: { x: -17, z: -131 }, strokes: 1, seed: 2302, wind: { x: 0, z: 0 }, lie: 'sand',
    name: 'Meadows 3: front-left bunker', text: 'In the bunker short left of the green, about 32 m from the flag on the right.',
  },
  'mdw3-putt': {
    hole: 'mdw-03', ball: { x: -9, z: -156 }, strokes: 1, seed: 2303, wind: { x: 0, z: 0 }, lie: 'green',
    name: 'Meadows 3: across the bean', text: 'A long putt from the left lobe across the green to the cup in the right lobe.',
  },
  'mdw4-reach-in-two': {
    hole: 'mdw-04', ball: { x: 0, z: -284 }, aimAt: { x: 30, z: -472 }, strokes: 1, seed: 2401, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Meadows 4: go for it in two', text: 'After a big drive into the valley: a full 3 Wood up the hill reaches the green. Short and right is the pond.',
  },
  'mdw4-rough-gap': {
    hole: 'mdw-04', ball: { x: 0, z: -332 }, strokes: 2, seed: 2402, wind: { x: 0, z: 0 }, lie: 'rough',
    name: 'Meadows 4: the gap of rough', text: 'A short second shot finished in the rough between the two fairways, about 150 m from the green.',
  },
  'mdw4-uphill-pitch': {
    hole: 'mdw-04', ball: { x: -8, z: -400 }, strokes: 2, seed: 2403, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Meadows 4: the lay-up', text: 'Laid up left of the pond: a pitch up the hill to the raised green. Short rolls back down.',
  },
  'mdw5-carry-the-pond': {
    hole: 'mdw-05', ball: { x: 0, z: 0 }, aimAt: { x: 40, z: -225 }, strokes: 0, seed: 2501, wind: { x: 0, z: 0 }, lie: 'tee',
    name: 'Meadows 5: carry the lake', text: 'Aimed over the corner of the big lake: a full Driver carries it onto the second leg and leaves a short iron. A weak one is wet.',
  },
  'mdw5-outside-bunker': {
    hole: 'mdw-05', ball: { x: -27, z: -212 }, strokes: 1, seed: 2502, lie: 'sand',
    name: 'Meadows 5: outside the bend', text: 'In the big bunker on the outside of the corner, about 160 m from the green.',
  },
  'mdw5-up-a-tier': {
    hole: 'mdw-05', ball: { x: 114, z: -288 }, strokes: 2, seed: 2503, wind: { x: 0, z: 0 }, lie: 'green',
    name: 'Meadows 5: putt up a tier', text: 'From the lower front tier, up the step to the cup on the back tier.',
  },
  'mdw6-at-the-flag': {
    hole: 'mdw-06', ball: { x: 0, z: 0 }, aimAt: { x: 12, z: -188 }, strokes: 0, seed: 2601, wind: { x: 0, z: 0 }, lie: 'tee',
    name: 'Meadows 6: at the flag', text: 'From the hilltop tee, about 18 m down, straight at the flag in the lobe nearest the water. Take the ⚑ power: the ball flies a long way. Short and right is wet.',
  },
  'mdw6-left-bank': {
    hole: 'mdw-06', ball: { x: -18, z: -170 }, strokes: 1, seed: 2602, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Meadows 6: the bail-out', text: 'On the patch of fairway short left of the green, the safe miss: a chip across the green toward the flag by the water.',
  },
  'mdw7-the-shelf': {
    hole: 'mdw-07', ball: { x: 0, z: 0 }, aimAt: { x: -15, z: -238 }, strokes: 0, seed: 2701, wind: { x: 0, z: 0 }, lie: 'tee',
    name: 'Meadows 7: up to the shelf', text: 'The brave drive, up the high left side to the flat shelf. Short or left is the bunker in the bank, and the trees above it.',
  },
  'mdw7-low-side-bunker': {
    hole: 'mdw-07', ball: { x: 27, z: -242 }, strokes: 1, seed: 2702, lie: 'sand',
    name: 'Meadows 7: fed into the bunker', text: 'The slope fed the drive right, into the long bunker on the low side: about 170 m uphill to the green, over its front bunker.',
  },
  'mdw7-tilted-putt': {
    hole: 'mdw-07', ball: { x: -30, z: -406 }, strokes: 2, seed: 2703, wind: { x: 0, z: 0 }, lie: 'green',
    name: 'Meadows 7: across the tilt', text: 'A 13 m putt across the tilting green: straight at the cup misses by about 2 m. Aim high.',
  },
  'mdw8-over-the-shoulder': {
    hole: 'mdw-08', ball: { x: 0, z: 0 }, aimAt: { x: -20, z: -222 }, strokes: 0, seed: 2801, wind: { x: 0, z: 0 }, lie: 'tee',
    name: 'Meadows 8: over the wood', text: 'Over the edge of the little wood on the hill\'s shoulder: a full, straight Driver reaches the second leg and leaves about 80 m. Left is in the trees, well short finds the bunker at the corner, right and long finds the bunker beyond.',
  },
  'mdw8-under-the-trees': {
    hole: 'mdw-08', ball: { x: -24, z: -177 }, strokes: 1, seed: 2802, wind: { x: 0, z: 0 }, lie: 'deepRough',
    name: 'Meadows 8: in the wood', text: 'The brave drive came up short, in the deep rough under the trees on the shoulder: about 110 m to the green, find a way out.',
  },
  'mdw8-pitch-up': {
    hole: 'mdw-08', ball: { x: 10, z: -195 }, strokes: 1, seed: 2803, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Meadows 8: up to the hilltop', text: 'The safe drive, at the corner: a pitch of about 120 m up the hill to the green on top, under the windmill.',
  },
  'mdw9-over-the-lake': {
    hole: 'mdw-09', ball: { x: 30, z: -252 }, aimAt: { x: -106, z: -405 }, strokes: 1, seed: 2901, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Meadows 9: over the lake in two', text: 'After a good drive, about 205 m: a full 3 Wood straight over the big lake reaches the green in two. Just short is the bunker in front of the green; well short is wet.',
  },
  'mdw9-second-shot': {
    hole: 'mdw-09', ball: { x: 30, z: -252 }, strokes: 1, seed: 2904, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Meadows 9: the second shot (default aim)', text: 'After a good drive: the default aim is the lay-up point in the big rounded end of the fairway, not the green over the lake (X63). Aim by hand to go for it.',
  },
  'mdw9-layup': {
    hole: 'mdw-09', ball: { x: 4, z: -400 }, strokes: 2, seed: 2902, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Meadows 9: the lay-up', text: 'Laid up in the big rounded end of the fairway: a pitch of about 110 m across to the green, the lake and the long bunker on the left.',
  },
  'mdw9-apron': {
    hole: 'mdw-09', ball: { x: -102, z: -393 }, strokes: 2, seed: 2903, wind: { x: 0, z: 0 }, lie: 'sand',
    name: 'Meadows 9: the bunker by the water', text: 'A second shot that only just cleared the lake, in the bunker between the water and the green: about 14 m to the flag.',
  },
  'mdw10-approach': {
    hole: 'mdw-10', ball: { x: 32, z: -200 }, strokes: 1, seed: 3001, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Meadows 10: the long approach', text: 'A good drive in the landing zone on the right: about 205 m over the low crest to the green, the big bunker short left by the cup.',
  },
  'mdw10-fairway-bunker': {
    hole: 'mdw-10', ball: { x: 14, z: -210 }, strokes: 1, seed: 3002, wind: { x: 0, z: 0 }, lie: 'sand',
    name: 'Meadows 10: the landing-zone bunker', text: 'A drive pulled left, into the bunkers on the left edge of the landing zone: get it back to the fairway, or go for the green.',
  },
  'mdw10-greenside': {
    hole: 'mdw-10', ball: { x: -11, z: -380 }, strokes: 2, seed: 3003, wind: { x: 0, z: 0 }, lie: 'sand',
    name: 'Meadows 10: short left of the green', text: 'In the big bunker short left of the green, the cup just over its lip in the left lobe.',
  },
  'mdw10-old-wall': {
    hole: 'mdw-10', ball: { x: 5, z: -377 }, strokes: 2, seed: 3004, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Meadows 10: the broken wall', text: 'Just short of the green: a chip of about 25 m to the flag. The old broken wall stands behind the green, in front of the wood.',
  },
  'mdw10-stump': {
    hole: 'mdw-10', ball: { x: 12.6, z: -51.2 }, strokes: 1, seed: 3005, wind: { x: 0, z: 0 }, lie: 'rough',
    name: 'Meadows 10: against the old stump', text: 'A topped drive rolled up against the hollow stump: play out to one side of it, then on to the landing zone.',
  },
  'mdw11-front-bunker': {
    hole: 'mdw-11', ball: { x: 10, z: -193 }, strokes: 1, seed: 3101, wind: { x: 0, z: 0 }, lie: 'sand',
    name: 'Meadows 11: in the front bunker', text: 'A tee shot that came up just short: in the big bunker front right, about 37 m to the flag over the green\'s bank.',
  },
  'mdw11-log': {
    hole: 'mdw-11', ball: { x: -16.5, z: -198.7 }, strokes: 1, seed: 3104, wind: { x: 0, z: 0 }, lie: 'rough',
    name: 'Meadows 11: against the hollow log', text: 'A tee shot that leaned left came down into the hollow log and stopped right in front of it: play out to the right, or back, then pitch on.',
  },
  'mdw11-layup': {
    hole: 'mdw-11', ball: { x: 0, z: -155 }, strokes: 1, seed: 3102, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Meadows 11: the safe lay-up', text: 'Laid up on the fairway: a pitch of about 75 m to the green, between the hollow log and the front bunker.',
  },
  'mdw11-back-pot': {
    hole: 'mdw-11', ball: { x: 12.6, z: -238.4 }, strokes: 1, seed: 3103, wind: { x: 0, z: 0 }, lie: 'sand',
    name: 'Meadows 11: the pot bunker', text: 'A big tee shot that ran long and right: in the pot bunker behind the green, a short splash back toward the cup.',
  },
  'mdw12-driver-over': {
    hole: 'mdw-12', ball: { x: 0, z: 0 }, aimAt: { x: -58, z: -285 }, strokes: 0, seed: 3201, wind: { x: 0, z: 0 }, lie: 'tee',
    name: 'Meadows 12: Driver over the lake', text: 'The gamble: a full, straight Driver over the narrow right end of the lake onto the second fairway. A bit less, or a bit left, is wet.',
  },
  'mdw12-over-the-water': {
    hole: 'mdw-12', ball: { x: -82, z: -198 }, strokes: 1, seed: 3202, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Meadows 12: over the lake', text: 'After a 5 Iron off the tee: carry the lake onto the long second fairway (the default aim is the lay-up).',
  },
  'mdw12-approach': {
    hole: 'mdw-12', ball: { x: -48, z: -385 }, strokes: 2, seed: 3203, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Meadows 12: the approach', text: 'Laid up on the second fairway: about 140 m up to the green, the trees on the right and a bunker either side.',
  },
  'mdw13-cut-the-corner': {
    hole: 'mdw-13', ball: { x: 0, z: 0 }, aimAt: { x: -25, z: -235 }, strokes: 0, seed: 3301, wind: { x: 0, z: 0 }, lie: 'tee',
    name: 'Meadows 13: cut the corner', text: 'The brave drive: a full Driver past the edge of the great oak onto the second leg (about 95 m left). A bit less finds the bunker inside the corner.',
  },
  'mdw13-under-the-oak': {
    hole: 'mdw-13', ball: { x: 0, z: 0 }, aimAt: { x: -28, z: -199 }, strokes: 0, seed: 3304, wind: { x: 0, z: 0 }, lie: 'tee',
    name: 'Meadows 13: under the great oak', text: 'Closer to the oak: a normal full Driver meets the leaves; hit low (the top of the ball) it passes under them.',
  },
  'mdw13-oak': {
    hole: 'mdw-13', ball: { x: 0, z: -100 }, strokes: 1, seed: 3305, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Meadows 13: behind the great oak', text: 'After a short drive the great oak is between you and the flag: a high 7 Iron over it, or a low 3 Wood under its leaves.',
  },
  'mdw13-oak-roots': {
    hole: 'mdw-13', ball: { x: -22.5, z: -151 }, strokes: 1, seed: 3306, wind: { x: 0, z: 0 }, lie: 'rough',
    name: 'Meadows 13: at the foot of the oak', text: 'A drive that hit the trunk and stopped under the leaves, beside the roots: play out sideways, then on to the green.',
  },
  'mdw13-from-the-corner': {
    hole: 'mdw-13', ball: { x: 10, z: -195 }, strokes: 1, seed: 3302, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Meadows 13: from the corner', text: 'The safe drive, at the corner: a short iron of about 135 m left to the big green.',
  },
  'mdw13-corner-bunker': {
    hole: 'mdw-13', ball: { x: -22, z: -205 }, strokes: 1, seed: 3303, wind: { x: 0, z: 0 }, lie: 'sand',
    name: 'Meadows 13: in the corner bunker', text: 'A drive that only half cut the corner: in the bunker inside the corner, about 110 m to the green.',
  },
  'mdw14-high-shelf': {
    hole: 'mdw-14', ball: { x: 0, z: 0 }, aimAt: { x: -22, z: -250 }, strokes: 0, seed: 3401, wind: { x: 0, z: 0 }, lie: 'tee',
    name: 'Meadows 14: the high shelf', text: 'The brave drive: onto the high shelf on the left of the fairway, for a flat lie and a straight look at the green. Land on the bank and the ball rolls down to the right.',
  },
  'mdw14-from-below': {
    hole: 'mdw-14', ball: { x: 22, z: -240 }, strokes: 1, seed: 3402, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Meadows 14: up from the low side', text: 'The safe drive, on the low right side of the fairway: about 180 m uphill over the bank to a green that tilts away from you.',
  },
  'mdw14-bank-bunker': {
    hole: 'mdw-14', ball: { x: -3.5, z: -389 }, strokes: 2, seed: 3403, wind: { x: 0, z: 0 }, lie: 'sand',
    name: 'Meadows 14: in the bank bunker', text: 'An approach from below that came up short and right: in the bunker on the shelf at the top of the bank, short right of the green.',
  },
  'mdw15-at-the-pin': {
    hole: 'mdw-15', ball: { x: 0, z: 0 }, aimAt: { x: -10, z: -175 }, strokes: 0, seed: 3501, wind: { x: 0, z: 0 }, lie: 'tee',
    name: 'Meadows 15: at the pin', text: 'The brave tee shot: straight at the pin in the back-left lobe, the pond on two sides. A little short or left is wet.',
  },
  'mdw15-bail-out': {
    hole: 'mdw-15', ball: { x: 12, z: -135 }, strokes: 1, seed: 3502, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Meadows 15: from the bail-out', text: 'The safe miss, on the fairway short right: a chip of about 45 m across the green to the pin by the water.',
  },
  'mdw15-right-bunker': {
    hole: 'mdw-15', ball: { x: 20, z: -173 }, strokes: 1, seed: 3503, wind: { x: 0, z: 0 }, lie: 'sand',
    name: 'Meadows 15: right of the green', text: 'A bail-out that went too far: in the bunker right of the green, splashing out toward the water.',
  },
  'mdw16-over-the-shoulder': {
    hole: 'mdw-16', ball: { x: 0, z: -255 }, aimAt: { x: 132, z: -443 }, strokes: 1, seed: 3601, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Meadows 16: over the shoulder', text: 'The brave second shot: a full 3 Wood straight at the green, up over the shoulder inside the bend, onto the fairway on the shoulder (about 45 m left); after the longest drive, only a 100 % Driver carries the bunker in front of the green. A little short is the bunker below the shoulder.',
  },
  'mdw16-round-the-outside': {
    hole: 'mdw-16', ball: { x: 25, z: -385 }, strokes: 2, seed: 3602, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Meadows 16: from the lay-up', text: 'Laid up round the outside of the bend: about 120 m up the hillside to the green on its shelf, which tilts hard toward you.',
  },
  'mdw16-the-pocket': {
    hole: 'mdw-16', ball: { x: 100, z: -400 }, strokes: 2, seed: 3603, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Meadows 16: in the pocket', text: 'The brave second shot came off: a pitch of about 50 m up to the shelf green, the bunker short of it.',
  },
  'mdw17-drive-the-green': {
    hole: 'mdw-17', ball: { x: 0, z: 0 }, aimAt: { x: 12, z: -272 }, strokes: 0, seed: 3701, wind: { x: 0, z: 0 }, lie: 'tee',
    name: 'Meadows 17: drive the green', text: 'The brave drive: a full, straight Driver along the pond\'s left edge reaches the green. A little short is the rough; a push is wet.',
  },
  'mdw17-from-the-layup': {
    hole: 'mdw-17', ball: { x: -22, z: -180 }, strokes: 1, seed: 3702, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Meadows 17: from the lay-up', text: 'Laid up on the left: a wedge of about 105 m to the green, the pond off to its front right.',
  },
  'mdw17-short-of-the-green': {
    hole: 'mdw-17', ball: { x: 11, z: -247 }, strokes: 1, seed: 3703, wind: { x: 0, z: 0 }, lie: 'rough',
    name: 'Meadows 17: just short', text: 'A drive at the green that came up a little short: in the rough by the pond\'s edge, about 25 m to the flag.',
  },
  'mdw18-the-drive': {
    hole: 'mdw-18', ball: { x: 0, z: 0 }, aimAt: { x: 20, z: -260 }, strokes: 0, seed: 3801, wind: { x: 0, z: 0 }, lie: 'tee',
    name: 'Meadows 18: the last drive', text: 'The brave drive: right of the lone oak, close to the two bunkers on the inside of the corner. Too far right is in the sand.',
  },
  'mdw18-approach': {
    hole: 'mdw-18', ball: { x: -8, z: -256 }, strokes: 1, seed: 3802, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Meadows 18: the approach home', text: 'From the left of the landing zone: about 195 m up to the big green, the flags in an arc behind it.',
  },
  'mdw18-greenside': {
    hole: 'mdw-18', ball: { x: 78, z: -419 }, strokes: 2, seed: 3803, wind: { x: 0, z: 0 }, lie: 'sand',
    name: 'Meadows 18: front right of the green', text: 'In the bunker front right of the last green: a splash across the green to the cup in its back-right lobe.',
  },
};
