// Buttercup Meadows: the plan (docs/COURSE_PLAN_MEADOW.md) the tests hold the holes to (tests/course-plan.test.js).
// TL4: the course's own file, so a course designer never edits a shared test list. Not loaded by the game.
export default {
  par: 72, // the course's total
  biome: 'meadow-day', // every hole is dressed in it
  // allowed length (m, tee to cup along the hole) per par: HOLE_GUIDELINES §4 (owner rule L24, 2026-12-02; par 4 from
  // 270 m: a short, drivable one)
  lengths: { 3: [130, 230], 4: [270, 470], 5: [480, 590] },
  // each hole, in playing order: [par, length m (± 15), difficulty 1–5]
  holes: {
    'mdw-01': [4, 348, 1], 'mdw-02': [4, 335, 3], 'mdw-03': [3, 146, 2], 'mdw-04': [5, 481, 1], 'mdw-05': [4, 361, 2], 'mdw-06': [3, 188, 4],
    'mdw-07': [4, 407, 3], 'mdw-08': [4, 306, 3], 'mdw-09': [5, 516, 2], 'mdw-10': [4, 405, 2], 'mdw-11': [3, 228, 2], 'mdw-12': [5, 540, 2],
    'mdw-13': [4, 335, 1], 'mdw-14': [4, 420, 3], 'mdw-15': [3, 175, 3], 'mdw-16': [5, 510, 3], 'mdw-17': [4, 280, 1], 'mdw-18': [4, 445, 4],
  },
};
