// Buttercup Meadows (the first real course, meadow-day): docs/COURSE_PLAN_MEADOW.md. Holes are added as they are built.
// The course's index (L3): its menu entry and its holes in playing order. Adding a hole = a file in this folder and
// one line here (src/holes/sets.js imports courses only). TL4: the course's test spots (?scenario=) are in
// scenarios.js here, its par / length / difficulty plan in plan.js (read by the tests only).
import mdw01 from './mdw-01.js';
import mdw02 from './mdw-02.js';
import mdw03 from './mdw-03.js';
import mdw04 from './mdw-04.js';
import mdw05 from './mdw-05.js';
import mdw06 from './mdw-06.js';
import mdw07 from './mdw-07.js';
import mdw08 from './mdw-08.js';
import mdw09 from './mdw-09.js';
import mdw10 from './mdw-10.js';
import mdw11 from './mdw-11.js';
import mdw12 from './mdw-12.js';
import mdw13 from './mdw-13.js';
import mdw14 from './mdw-14.js';
import mdw15 from './mdw-15.js';
import mdw16 from './mdw-16.js';
import mdw17 from './mdw-17.js';
import mdw18 from './mdw-18.js';
import scenarios from './scenarios.js';

// dir = this folder's name under src/holes/ (the sketch tool opens a hole's file from it); scenarios = its test spots
export default { id: 'meadows', name: 'Buttercup Meadows', dir: 'meadows', holes: [mdw01, mdw02, mdw03, mdw04, mdw05, mdw06, mdw07, mdw08, mdw09, mdw10, mdw11, mdw12, mdw13, mdw14, mdw15, mdw16, mdw17, mdw18], scenarios };
