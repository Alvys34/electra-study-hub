// drills.test.js - every problem generator, on thousands of random problems: the text is complete, the worked
// answer passes its own check, and a wrong answer fails it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DRILL_LIST, DRILLS, checkAnswer } from '../src/drills/index.js';
import { MODULES, TEST } from '../src/content/modules.js';
import { makeRng } from '../../../shared/rng.js';
import { makeProblems, countOf } from '../src/ui/problems.js';

const specsOf = d => (d.variants?.length ? d.variants.map(v => v.spec) : [undefined]);

for (const d of DRILL_LIST) {
  test(`${d.id}: text is complete and the right answer is accepted`, () => {
    const rng = makeRng(1234);
    for (const spec of specsOf(d)) for (let i = 0; i < 200; i++) {
      const s = d.random(rng, spec);
      const text = [d.question(s), d.given?.(s) ?? '', d.answer(s), ...d.steps(s), d.visual?.(s) ?? ''].join(' ');
      assert.doesNotMatch(text, /undefined|NaN|\[object/, `${d.id} ${JSON.stringify(s)}`);
      const r = checkAnswer(d, d.typed(s), s);
      assert.ok(r.ok, `${d.id} rejected its own answer ${JSON.stringify(d.typed(s))} for ${JSON.stringify(s)}: ${r.msg}`);
      const t = d.typed(s);
      if (typeof t === 'string' && t !== 'none') assert.ok(!checkAnswer(d, `${t}+1`, s).ok, `${d.id} accepted a wrong answer`);
    }
  });
}

test('the same seed gives the same problems (a refresh keeps the lab)', () => {
  for (const mod of [...MODULES, TEST]) {
    const a = makeProblems(mod.lab, 99).map(p => JSON.stringify(p.spec)), b = makeProblems(mod.lab, 99).map(p => JSON.stringify(p.spec));
    assert.deepEqual(a, b);
  }
});

test('every module lab has 10 problems, the test 20, and every drill belongs to a module', () => {
  for (const mod of MODULES) assert.equal(countOf(mod.lab), 10, `module ${mod.id}`);
  assert.equal(countOf(TEST.lab), 20);
  const used = new Set(MODULES.flatMap(m => m.drills));
  for (const d of DRILL_LIST) assert.ok(used.has(d.id), `${d.id} is in no module`);
  for (const mod of [...MODULES, TEST]) for (const r of mod.lab) assert.ok(DRILLS[r.drill], `unknown drill ${r.drill}`);
  for (const mod of MODULES) for (const b of mod.blocks) if (b.example) assert.ok(DRILLS[b.example], `unknown example ${b.example}`);
});

test('typical slips get a helpful message, not just "wrong"', () => {
  const tri = DRILLS.trinomial, s = { p: 1, q: 3, r: 1, t: -2, g: 1 };
  assert.match(checkAnswer(tri, 'x^2 + x - 6', s).msg, /factored/);
  const iv = DRILLS.solveineq, si = { a: 2, b: 0, c: 0, d: 6, op: '<', k: 1 };
  assert.ok(checkAnswer(iv, '(-∞, 3)', si).ok);
  assert.match(checkAnswer(iv, '(-∞, 3]', si).msg, /brackets/);
  const law = DRILLS.laws, sl = { t: 0, k: 1, a: -1, b: 1, n: 2 };
  assert.match(checkAnswer(law, 'x^-2y^2', sl).msg, /positive exponents/);
  const fe = DRILLS.fraceq, sx = { t: 1, k: 3, c: 2 };
  assert.ok(checkAnswer(fe, 'none', sx).ok);
  assert.match(checkAnswer(fe, '3', sx).msg, /denominator zero/);
});
