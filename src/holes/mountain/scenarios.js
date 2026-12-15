// Mountain 9: its test spots.
// Designer test spots (X8) for ?scenario=<id>: data only, merged by src/holes/scenarios.js (field list there).
// TL4: each course keeps its own spots here, so two course designers never edit the same file. Ids must be unique
// across every course and point at a hole of this course (tests/scenarios.test.js).
export default {
  // Phase C: Mountain 9 prototype (course designer). The key shot, a recovery spot and a putt per hole.
  'mtn1-drive-right': {
    hole: 'mtn-01', ball: { x: 0, z: 0 }, aimAt: { x: 14, z: -250 }, strokes: 0, seed: 1101, wind: { x: 0, z: 0 }, lie: 'tee',
    name: 'Mountain 1: drive down the right', text: 'Aimed down the right side, toward the creek: the best angle into the green.',
  },
  'mtn1-bunker': {
    hole: 'mtn-01', ball: { x: -19, z: -246 }, strokes: 1, seed: 1102, lie: 'sand',
    name: 'Mountain 1: fairway bunker', text: 'The shallow bunker left of the landing zone, about 110 m out.',
  },
  'mtn1-putt': {
    hole: 'mtn-01', ball: { x: -8, z: -366 }, strokes: 2, seed: 1103, wind: { x: 0, z: 0 }, lie: 'green',
    name: 'Mountain 1: flat putt', text: 'A 13 m putt across the big green: it breaks a little toward the front left.',
  },
  'mtn2-carry-pines': {
    hole: 'mtn-02', ball: { x: 0, z: 0 }, aimAt: { x: 60, z: -250 }, strokes: 0, seed: 1201, wind: { x: 0, z: 0 }, lie: 'tee',
    name: 'Mountain 2: carry the pines', text: 'The shortcut over the pines inside the corner. A full Driver lands on the fairway; a weaker one drops into the rough.',
  },
  'mtn2-under-pines': {
    hole: 'mtn-02', ball: { x: 33, z: -108 }, strokes: 1, seed: 1202, lie: 'rough',
    name: 'Mountain 2: under the pines', text: 'Caught by the pines: in the rough under them. Chip out to the fairway or find a gap.',
  },
  'mtn2-downhill-putt': {
    hole: 'mtn-02', ball: { x: 106, z: -288 }, strokes: 2, seed: 1203, wind: { x: 0, z: 0 }, lie: 'green',
    name: 'Mountain 2: downhill putt', text: 'From the back of the green, downhill toward the fairway: easy does it.',
  },
  'mtn3-at-flag': {
    hole: 'mtn-03', ball: { x: 0, z: 0 }, aimAt: { x: -2, z: -165 }, strokes: 0, seed: 1301, wind: { x: 0, z: 0 }, lie: 'tee',
    name: 'Mountain 3: at the flag', text: 'Aimed straight at the flag near the creek. A hook finds the water.',
  },
  'mtn3-creek-side': {
    hole: 'mtn-03', ball: { x: -18, z: -126 }, strokes: 1, seed: 1302, lie: 'rough',
    name: 'Mountain 3: beside the creek', text: 'In the rough on the creek bank, short left of the green. Chip over the corner of the water.',
  },
  'mtn3-tilted-putt': {
    hole: 'mtn-03', ball: { x: 14, z: -172 }, strokes: 1, seed: 1303, wind: { x: 0, z: 0 }, lie: 'green',
    name: 'Mountain 3: putt toward the creek', text: 'The green tilts toward the creek: this putt breaks left and runs on.',
  },
  'mtn4-layup': {
    hole: 'mtn-04', ball: { x: 0.7, z: -240.2 }, aimAt: { x: -31, z: -408 }, strokes: 1, seed: 1401, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Mountain 4: lay up', text: 'After the drive, aimed at the lay-up zone short of the creek (a 3 Wood at about 75%). Leaves a wedge of about 60 m.',
  },
  'mtn4-go-for-it': {
    hole: 'mtn-04', ball: { x: 0.7, z: -240.2 }, aimAt: { x: -44, z: -470 }, strokes: 1, seed: 1402, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Mountain 4: go for it in two', text: 'Aimed at the green over the creek. A good 3 Wood gets there; a weak one is wet.',
  },
  'mtn4-pitch-over': {
    hole: 'mtn-04', ball: { x: -31, z: -408 }, strokes: 2, seed: 1403, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Mountain 4: pitch over the creek', text: 'From the lay-up zone, about 60 m: pitch over the creek (now a real one, 8–10 m wide). Even a short one stays dry on the apron.',
  },
  'mtn5-carry-pond': {
    hole: 'mtn-05', ball: { x: 0, z: 0 }, aimAt: { x: -60, z: -217 }, strokes: 0, seed: 1501, wind: { x: 0, z: 0 }, lie: 'tee',
    name: 'Mountain 5: carry the pond', text: 'Aimed over the pond at the small island of fairway beyond it, beside the trees. A 95% Driver lands on it; a bit more or less finds the rough around it; 85% is wet.',
  },
  'mtn5-bunker': {
    hole: 'mtn-05', ball: { x: 24, z: -236 }, strokes: 1, seed: 1502, lie: 'sand',
    name: 'Mountain 5: corner bunker', text: 'The bunker on the outside of the corner, where the safe drive finishes.',
  },
  'mtn5-two-tier': {
    hole: 'mtn-05', ball: { x: -106, z: -362 }, strokes: 2, seed: 1503, wind: { x: 0, z: 0 }, lie: 'green',
    name: 'Mountain 5: down a tier', text: 'From the top tier, putt down the step to the cup on the lower tier.',
  },
  'mtn6-feeder-bank': {
    hole: 'mtn-06', ball: { x: 0, z: 0 }, aimAt: { x: 21, z: -170 }, strokes: 0, seed: 1601, wind: { x: 0, z: 0 }, lie: 'tee',
    name: 'Mountain 6: use the bank', text: 'Aimed at the grassy bank right of the green: a slight hook feeds down onto the green.',
  },
  'mtn6-deep-bunker': {
    hole: 'mtn-06', ball: { x: 12, z: -158 }, strokes: 1, seed: 1602, wind: { x: 0, z: 0 }, lie: 'sand',
    name: 'Mountain 6: deep bunker', text: 'In the deep bunker (1.4 m), now inside the fairway in front of the green. The Sand Wedge gets out.',
  },
  'mtn6-creek-putt': {
    hole: 'mtn-06', ball: { x: -8, z: -180 }, strokes: 1, seed: 1603, wind: { x: 0, z: 0 }, lie: 'green',
    name: 'Mountain 6: putt toward the creek', text: 'Near the left edge: the green tilts toward the creek, so this putt breaks hard left.',
  },
  'mtn7-shelf': {
    hole: 'mtn-07', ball: { x: 0, z: 0 }, aimAt: { x: 27, z: -250 }, strokes: 0, seed: 1701, wind: { x: 0, z: 0 }, lie: 'tee',
    name: 'Mountain 7: the upper shelf', text: 'Aimed at the narrow shelf right of the creek: a short carry over the water, a rock edge below it.',
  },
  'mtn7-left-approach': {
    hole: 'mtn-07', ball: { x: -20, z: -222 }, strokes: 1, seed: 1702, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Mountain 7: the long way in', text: 'From the wide left fairway: a long approach over the front-left bunker.',
  },
  'mtn7-up-a-tier': {
    hole: 'mtn-07', ball: { x: 12, z: -417 }, strokes: 2, seed: 1703, wind: { x: 0, z: 0 }, lie: 'green',
    name: 'Mountain 7: putt up a tier', text: 'From the lower front tier, up the step to the cup on the back tier.',
  },
  'mtn8-drive-green': {
    hole: 'mtn-08', ball: { x: 0, z: 0 }, aimAt: { x: 0, z: -300 }, strokes: 0, seed: 1801, wind: { x: 0, z: 0 }, lie: 'tee',
    name: 'Mountain 8: drive the green', text: 'Aimed at the green, 300 m and 15 m down. Pick the Driver: a full, straight one gets there. Pond left, deep bunkers right.',
  },
  'mtn8-deep-bunker': {
    hole: 'mtn-08', ball: { x: 19, z: -284 }, strokes: 1, seed: 1802, wind: { x: 0, z: 0 }, lie: 'sand',
    name: 'Mountain 8: deep bunker', text: 'In the deep bunker right of the green (1.4 m). The Sand Wedge gets out.',
  },
  'mtn8-ridge-putt': {
    hole: 'mtn-08', ball: { x: -4, z: -312 }, strokes: 2, seed: 1803, wind: { x: 0, z: 0 }, lie: 'green',
    name: 'Mountain 8: over the ridge', text: 'From the back of the green, down over the ridge to the cup: hard to read.',
  },
  'mtn9-big-drop': {
    hole: 'mtn-09', ball: { x: 0, z: 0 }, strokes: 0, seed: 1901, wind: { x: 0, z: 0 }, lie: 'tee',
    name: 'Mountain 9: the big drop', text: 'The finale\'s tee, 20 m above the fairway. A full Driver runs a long way down the slope.',
  },
  'mtn9-over-the-lake': {
    hole: 'mtn-09', ball: { x: -4.4, z: -334.6 }, strokes: 1, seed: 1902, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Mountain 9: over the lake in two', text: 'After a big drive, about 210 m: a 3 Wood over the lake to the raised green. Short is wet.',
  },
  'mtn9-layup': {
    hole: 'mtn-09', ball: { x: -2.5, z: -278 }, aimAt: { x: 40, z: -458 }, strokes: 1, seed: 1903, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Mountain 9: lay up round the lake', text: 'The safe second shot, up the left along the lake edge. Leaves about 95 m.',
  },
};
