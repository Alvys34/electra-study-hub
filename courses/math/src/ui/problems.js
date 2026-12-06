// problems.js - turns a lab recipe ([{ drill, n, spec }]) and a seed into the same problems every time.
import { makeRng } from '../../../../shared/rng.js';
import { DRILLS } from '../drills/index.js';

export function makeProblems(recipe, seed) {
  const rng = makeRng(seed), out = [];
  for (const { drill, n = 1, spec } of recipe) {
    for (let i = 0; i < n; i++) out.push({ drill: DRILLS[drill], spec: DRILLS[drill].random(rng, spec) });
  }
  return out;
}

export const countOf = recipe => recipe.reduce((a, r) => a + (r.n || 1), 0);
