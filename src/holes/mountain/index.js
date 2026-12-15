// Mountain 9 prototype (Phase C, course designer): docs/COURSE_PLAN_MTN.md.
// The course's index (L3): its menu entry and its holes in playing order. Adding a hole = a file in this folder and
// one line here (src/holes/sets.js imports courses only). TL4: the course's test spots (?scenario=) are in
// scenarios.js here, its par / length / difficulty plan in plan.js (read by the tests only).
import mtn01 from './mtn-01.js';
import mtn02 from './mtn-02.js';
import mtn03 from './mtn-03.js';
import mtn04 from './mtn-04.js';
import mtn05 from './mtn-05.js';
import mtn06 from './mtn-06.js';
import mtn07 from './mtn-07.js';
import mtn08 from './mtn-08.js';
import mtn09 from './mtn-09.js';
import scenarios from './scenarios.js';

// dir = this folder's name under src/holes/ (the sketch tool opens a hole's file from it); scenarios = its test spots
export default { id: 'mountain9', name: 'Mountain 9', tag: 'Prototype', dir: 'mountain', holes: [mtn01, mtn02, mtn03, mtn04, mtn05, mtn06, mtn07, mtn08, mtn09], scenarios };
