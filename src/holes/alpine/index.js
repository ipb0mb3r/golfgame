// Edelweiss Peaks (Alpine, alpine-day): docs/COURSE_PLAN_ALPINE.md. Holes are added as they are built.
// The course's index (L3): its menu entry and its holes in playing order. Adding a hole = a file in this folder and
// one line here (src/holes/sets.js imports courses only). TL4: the course's test spots (?scenario=) are in
// scenarios.js here, its par / length / difficulty plan in plan.js (read by the tests only).
import alp01 from './alp-01.js';
import alp02 from './alp-02.js';
import alp03 from './alp-03.js';
import alp04 from './alp-04.js';
import alp05 from './alp-05.js';
import alp06 from './alp-06.js';
import alp07 from './alp-07.js';
import alp08 from './alp-08.js';
import alp09 from './alp-09.js';
import scenarios from './scenarios.js';

// dir = this folder's name under src/holes/ (the sketch tool opens a hole's file from it); scenarios = its test spots
export default { id: 'alpine', name: 'Edelweiss Peaks', dir: 'alpine', holes: [alp01, alp02, alp03, alp04, alp05, alp06, alp07, alp08, alp09], scenarios };
