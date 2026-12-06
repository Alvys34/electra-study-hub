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

test('review fixes: fully factored, cancelled, rounded and exact', () => {
  const ok = (id, v, s) => checkAnswer(DRILLS[id], v, s);
  assert.match(ok('trinomial', '(4x-2)(x+3)', { p: 2, q: -1, r: 1, t: 3, g: 2 }).msg, /common factor/);
  assert.match(ok('common', '2(x^2-9)', { t: 2, k: 2, a: 1, b: 3 }).msg, /factored/);
  assert.ok(ok('common', '2(x-3)(x+3)', { t: 2, k: 2, a: 1, b: 3 }).ok);
  assert.match(ok('simplify', '(x+3)(x+2)/((x+3)(x+1))', { t: 0, a: 3, b: 2, c: 1, k: 2 }).msg, /common factor/);
  assert.ok(!ok('divmono', '(6x^3 - 3x^2 + 12x)/(3x)', { k: 3, p: 1, q: [2, -1, 4], fracLast: false }).ok);
  assert.ok(ok('sci', '35 200 000', { kind: 'from', digits: '352', exp: 7 }).ok);
  assert.ok(!ok('sci', { mt: '3.53', e: '5' }, { kind: 'to', digits: '352', exp: 5 }).ok);
  assert.ok(ok('sci', { mt: '1.04', e: '1' }, { kind: 'calc', a: 6.9, b: 1.5, p: 0, q: 0, op: '*' }).ok);
  assert.ok(ok('sigfig', '54.5', { kind: 'add', nums: ['4.550', '40.3', '9.60'] }).ok);
  assert.ok(ok('sigfig', '9.2', { kind: 'mul', nums: ['3.05', '3.0'] }).ok);
  assert.ok(ok('sigfig', '320000', { kind: 'round', x: 315000, n: 2 }).ok);
  assert.ok(ok('words', '(- ∞, 3]', { set: [{ lo: -Infinity, hi: 3, loIn: false, hiIn: true }] }).ok);
});

test('generated factoring answers are always fully factored', () => {
  const rng = makeRng(77);
  for (const id of ['common', 'trinomial', 'cubes']) for (const spec of specsOf(DRILLS[id])) for (let i = 0; i < 300; i++) {
    const s = DRILLS[id].random(rng, spec);
    assert.ok(checkAnswer(DRILLS[id], DRILLS[id].typed(s), s).ok, `${id} ${JSON.stringify(s)}`);
  }
});
