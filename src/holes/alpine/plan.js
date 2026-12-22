// Edelweiss Peaks: the plan (docs/COURSE_PLAN_ALPINE.md) the tests hold the holes to (tests/course-plan.test.js).
// TL4: the course's own file. Not loaded by the game.
export default {
  // the total of the holes built so far (tests/course-plan.test.js adds them up): 36 once the nine are done
  par: 31,
  biome: 'alpine-day', // every hole is dressed in it
  // allowed length (m, tee to cup along the hole) per par: HOLE_GUIDELINES §4 (owner rule L24)
  lengths: { 3: [130, 230], 4: [270, 470], 5: [480, 590] },
  // each hole, in playing order: [par, length m (± 15), difficulty 1–5]
  holes: {
    'alp-01': [4, 386, 2], 'alp-02': [4, 362, 2], 'alp-03': [3, 154, 2], 'alp-04': [5, 528, 2],
    'alp-05': [4, 326, 2], 'alp-06': [3, 194, 3], 'alp-07': [4, 413, 3],
    'alp-08': [4, 301, 1],
  },
};
