// index.js - every problem generator in the course, by id. A generator makes a random problem (`random`), shows it
// (`given`, `question`, `visual`), says what kind of answer box it needs (`input`), explains it (`steps`, `answer`)
// and checks an answer (`check`). Checks return true/false or { ok, msg }.
import { NUMBER_DRILLS } from './numbers.js';
import { EXPONENT_DRILLS } from './exponents.js';
import { ALGEBRA_DRILLS } from './algebra.js';
import { EQUATION_DRILLS } from './equations.js';
import { INEQUALITY_DRILLS } from './inequalities.js';
import { FACTORING_DRILLS } from './factoring.js';
import { FRACTION_DRILLS } from './fractions.js';
import { RADICAL_DRILLS } from './radicals.js';

export const DRILL_LIST = [
  ...NUMBER_DRILLS, ...EXPONENT_DRILLS, ...ALGEBRA_DRILLS, ...EQUATION_DRILLS,
  ...INEQUALITY_DRILLS, ...FACTORING_DRILLS, ...FRACTION_DRILLS, ...RADICAL_DRILLS,
];
export const DRILLS = Object.fromEntries(DRILL_LIST.map(d => [d.id, d]));

export function checkAnswer(drill, input, spec) {
  let r;
  try { r = drill.check(input, spec); } catch { r = { ok: false, msg: 'I couldn’t read that answer. Check the brackets and signs.' }; }
  return typeof r === 'object' && r ? r : { ok: !!r };
}
