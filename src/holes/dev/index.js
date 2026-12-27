// S24: dev-only holes, played by ?hole=<id> or a dev test spot only (in no set or menu). The other files in this
// folder are dev overlays used only with their test-* biome set (src/core/sceneLayout.js).
import devDeepRough from './dev-deep-rough.js';
import devSideProps from './dev-side-props.js';
import devNaturals from './dev-naturals.js';
import devMountainProps, { devOpenLine } from './dev-mountain-props.js';
import devRocks from './dev-rocks.js';
import devSteepTee, { devSteepTee25 } from './dev-steep-tee.js';
import devScenarios from './scenarios.js';

export const DEV_HOLE_LIST = [devDeepRough, devSideProps, devNaturals, devMountainProps, devOpenLine, devRocks, devSteepTee, devSteepTee25];
// TL4: their test spots (?scenario= only), merged by src/holes/scenarios.js
export const DEV_SCENARIO_LIST = devScenarios;
