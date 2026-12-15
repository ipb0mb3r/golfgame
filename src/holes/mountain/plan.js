// Mountain 9: the plan (docs/COURSE_PLAN_MTN.md, its difficulty ramp: HOLE_GUIDELINES §2) the tests hold the holes to
// (tests/course-plan.test.js). TL4: the course's own file, so a course designer never edits a shared test list. Not
// loaded by the game.
export default {
  par: 36, // the course's total
  // allowed length (m) per par, after playtest 1 (L3: holes about 10% longer; the owner's caps are par 3 ≤ 210,
  // par 4 ≤ 440, par 5 ≤ 550 m)
  lengths: { 3: [120, 210], 4: [285, 440], 5: [460, 550] },
  minLength: { 'mtn-08': 260 }, // a drivable par 4 may be shorter (PM, 2026-11-18)
  // each hole, in playing order: [par, length m (± 15), difficulty 1–5]
  holes: {
    'mtn-01': [4, 370, 2], 'mtn-02': [4, 330, 2], 'mtn-03': [3, 165, 4], 'mtn-04': [5, 478, 1], 'mtn-05': [4, 395, 2],
    'mtn-06': [3, 175, 2], 'mtn-07': [4, 430, 4], 'mtn-08': [4, 300, 1], 'mtn-09': [5, 540, 1],
  },
};
