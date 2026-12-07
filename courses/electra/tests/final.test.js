// final.test.js - the theory-final section (#/final): the R⇄P maths in all four quadrants, the circuit
// formulas against the Test 2 sample answer keys and slide examples, and the question generators.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { r2, toPolar, toRect, quadrant, refAngle, naiveAtan, correction, normDeg, C, add, sub, mul, div, inv, pol, fmtRect, fmtPolar, parseAns, isRight } from '../src/final/cx.js';
import * as K from '../src/final/ckt.js';
import { rng, complexQ, topicQ, mockSet, fullMockSet, TOPIC_GEN, EARLY_GEN, earlyQ, MOCK_PLAN, FULL_PLAN } from '../src/final/gen.js';
import { COURSE_PATH, pathNeighbors, labelForPathHash } from '../src/final/path.js';

const near = (a, b, tol = 0.01, msg = '') => assert.ok(Math.abs(a - b) <= tol, `${msg} ${a} vs ${b}`);
/** Within half of the last digit the key shows (keys round at each step, so allow 0.1%). */
const key = (a, b, msg = '') => assert.ok(Math.abs(a - b) <= Math.max(0.006, Math.abs(b) * 0.001), `${msg}: got ${a}, key says ${b}`);

/* ------------------------------------------------------------------ complex numbers */
test('rectangular → polar in all four quadrants (with the quadrant correction)', () => {
  const cases = [
    [3, 4, 5, 53.13], [-3, 4, 5, 126.87], [-3, -4, 5, -126.87], [3, -4, 5, -53.13],
    [40, 30, 50, 36.87], [5, 12, 13, 67.38], [-8, 15, 17, 118.07], [1, 1, 1.41, 45], [-1, -1, 1.41, -135],
    [0, 5, 5, 90], [0, -5, 5, -90], [-7, 0, 7, 180], [7, 0, 7, 0], [270, 155, 311.33, 29.86],
  ];
  for (const [a, b, M, th] of cases) {
    const p = toPolar(a, b);
    near(r2(p.M), M, 0.005, `M of ${a},${b}`);
    near(r2(p.th), th, 0.005, `θ of ${a},${b}`);
  }
});

test('polar → rectangular in all four quadrants', () => {
  const cases = [[10, 30, 8.66, 5], [10, 150, -8.66, 5], [10, -150, -8.66, -5], [10, -30, 8.66, -5], [5, 53.13, 3, 4], [2, 90, 0, 2], [2, -90, 0, -2], [6, 180, -6, 0], [20, 45, 14.14, 14.14]];
  for (const [M, th, a, b] of cases) {
    const r = toRect(M, th);
    near(r2(r.a), a, 0.005, `a of ${M}∠${th}`);
    near(r2(r.b), b, 0.005, `b of ${M}∠${th}`);
  }
});

test('round trip R → P → R for random points everywhere', () => {
  const R = rng(3);
  for (let i = 0; i < 2000; i++) {
    const a = (R() - 0.5) * 400, b = (R() - 0.5) * 400;
    const p = toPolar(a, b), back = toRect(p.M, p.th);
    near(back.a, a, 1e-9); near(back.b, b, 1e-9);
    assert.ok(p.th > -180 && p.th <= 180);
  }
});

test('quadrants, reference angle and the calculator trap', () => {
  assert.equal(quadrant(3, 4), 1); assert.equal(quadrant(-3, 4), 2); assert.equal(quadrant(-3, -4), 3); assert.equal(quadrant(3, -4), 4);
  assert.equal(quadrant(0, 5), '+imag'); assert.equal(quadrant(-2, 0), '−real');
  near(refAngle(-3, -4), 53.13, 0.01);
  near(naiveAtan(-3, 4), -53.13, 0.01);              // the wrong answer a plain tan⁻¹ gives
  near(naiveAtan(-3, 4) + correction(-3, 4).add, 126.87, 0.01);
  near(naiveAtan(-3, -4) + correction(-3, -4).add, -126.87, 0.01);
  assert.equal(correction(3, -4).add, 0);
  near(normDeg(233.13), -126.87, 1e-9); near(normDeg(-180), 180, 1e-9);
});

test('operations: add/sub rectangular, multiply/divide polar, 1/Z', () => {
  const s = add(C(3, 4), C(1, -2)); assert.deepEqual([s.re, s.im], [4, 2]);
  const d = sub(C(3, 4), C(1, -2)); assert.deepEqual([d.re, d.im], [2, 6]);
  const m = pol(mul(C(3, 4), C(3, 4))); near(m.M, 25, 1e-9); near(m.th, 106.26, 0.01);
  const q = pol(div(C(120, 0), C(40, 30))); near(q.M, 2.4, 1e-9); near(q.th, -36.87, 0.01);   // I = V/Z
  const y = pol(inv(C(30, 40))); near(y.M, 0.02, 1e-12); near(y.th, -53.13, 0.01);
  assert.equal(fmtRect(-3, -4), '−3 − j4'); assert.equal(fmtRect(0, 5), 'j5'); assert.equal(fmtRect(5, 0), '5');
  assert.equal(fmtPolar(5, 53.130102), '5∠53.13°');
});

test('answer checking is fair: rounding, comma decimals, equivalent angles', () => {
  assert.equal(parseAns('4,68'), 4.68); assert.equal(parseAns('−3.5'), -3.5); assert.equal(parseAns('53.13°'), 53.13); assert.equal(parseAns('abc'), null);
  assert.ok(isRight({ ans: 126.8698, angle: true }, 126.87));
  assert.ok(isRight({ ans: -126.8698, angle: true }, 233.13));        // same direction
  assert.ok(!isRight({ ans: 126.8698, angle: true }, -53.13));        // the calculator trap is wrong
  assert.ok(isRight({ ans: 311.3245 }, 311.32));
  assert.ok(!isRight({ ans: 311.3245 }, 300));
  assert.ok(isRight({ ans: -29.86, abs: true }, 29.86));
});

/* ------------------------------------------------------------------ sample RC (parallel) answer key */
test('Sample RC questions: parallel RC answers match the key', () => {
  key(K.parallelRC(240, 40, 30).IR, 6, 'Q4 IR');
  key(K.parallelRC(240, 4e3, 3.3e3).IR * 1e3, 60, 'Q5 IR mA');
  key(K.parallelRC(120, 3.6e3, 5.6e3).P, 4, 'Q7 P');
  key(K.parallelRC(240, 40, 30).IC, 8, 'Q8 IC');
  key(K.parallelRC(240, 10e3, 8.2e3).IC * 1e3, 29.27, 'Q9 IC mA');
  key(K.parallelRC(240, 500, 470).Q, 122.55, 'Q10 Q');
  key(K.parallelRC(480, 50e3, 47e3).Q, 4.90, 'Q11 Q');
  key(K.cFromXc(60, 30) * 1e6, 88.42, 'Q12 C µF');
  key(K.parallelRC(120, 40, 30).IT, 5, 'Q13 IT');
  key(K.parallelRC(120, 47e3, 27e3).IT * 1e3, 5.13, 'Q14 IT mA');
  near(K.parallelRC(120, 420, 330).Z, 259.62, 0.2, 'Q15 Z (key rounded at each step)');
  key(K.parallelRC(208, 42e3, 47e3).Z / 1e3, 31.32, 'Q16 Z kΩ');
  key(K.parallelRC(240, 1000, 1500).S, 69.23, 'Q17 S');
  key(K.parallelRC(277, 82e3, 33e3).S, 2.51, 'Q18 S');
  key(K.parallelRC(120, 40, 30).PF * 100, 60, 'Q19 PF %');
  key(K.parallelRC(277, 24e3, 39e3).PF * 100, 85.17, 'Q20 PF %');
  key(K.parallelRC(240, 30, 60).th, 26.57, 'Q21 θ');
  key(K.parallelRC(208, 68e3, 56e3).th, 50.53, 'Q22 θ');
  // Q6: P = E²/R = 48 W. (The key's 36 W equals Q, the reactive power: a slip in the key.)
  key(K.parallelRC(120, 300, 400).P, 48, 'Q6 P');
  key(K.parallelRC(120, 300, 400).Q, 36, 'Q6 key value is Q');
});

/* ------------------------------------------------------------------ sample RL (series) answer key */
test('Sample RL questions: series RL answers match the key', () => {
  assert.equal(K.sum([33, 47]), 80); assert.equal(K.sum([60, 30]), 90);
  key(K.seriesRX(120, 40, 30).ER, 96, 'Q5 ER');
  { const s = K.seriesRX(120, 33 + 47, 60 + 30); key(s.I * 33, 32.89, 'Q6 E on 33 Ω'); }
  key(K.seriesRX(120, 500, 500).P, 14.4, 'Q7 P');
  key(0.715 ** 2 * 150, 76.68, 'Q8 P = I²R');
  key(K.seriesRX(120, 40, 30).EX, 72, 'Q9 EL');
  { const s = K.seriesRX(120, 27 + 47, 50 + 40); key(s.I * 40, 41.2, 'Q10 E on 40 Ω XL'); }
  key(K.seriesRX(120, 150, 270).Q, 40.75, 'Q11 Q');
  key(K.seriesRX(120, 30, 40).S, 288, 'Q15 S');
  key(K.seriesRX(1, 270, 155).th, 29.86, 'Q18 θ');
  key(K.seriesRX(1, 33 + 47, 60 + 30).th, 48.37, 'Q19 θ');
  key(K.seriesRX(1, 43 + 54, 70 + 40).Z, 146.66, 'Q21 Z');
  // Q20: S = √(19² + 23²) = 29.83 VA; I = S ÷ E = 0.12 A. (The key's 8.045 is E ÷ S.)
  const p = K.powerFromPQ(7 + 12, 15 + 8);
  key(p.S, 29.83, 'Q20 S'); key(240 / p.S, 8.045, 'Q20 key is E÷S'); near(p.S / 240, 0.12, 0.005, 'Q20 I');
});

/* ------------------------------------------------------------------ slide examples */
test('slide worked examples (transients, AC, RLC)', () => {
  key(K.vcCharge(20, 10e-3, K.tauRC(4e3, 1e-6)), 18.36, 'RC ex1 Vc(10 ms)');
  key(K.vcCharge(20, 15e-3, 4e-3), 19.53, 'RC ex1 Vc(15 ms)');
  key(K.vcCharge(50, 5e-3, K.tauRC(5e3, 4e-6)), 11.06, 'RC ex3 Vc(5 ms)');
  key(50 - K.vcCharge(50, 10e-3, 20e-3), 30.33, 'RC ex3 VR(10 ms)');
  key(K.icCharge(50, 5e3, 15e-3, 20e-3) * 1e3, 4.72, 'RC ex3 I(15 ms) mA');
  key(K.tauRL(40e-3, 5e3) * 1e6, 8, 'RL ex1 τ µs');
  key(K.vlRise(100, 15e-6, 8e-6), 15.34, 'RL ex1 VL(15 µs)');
  key(K.ilRise(0.02, 25e-6, 8e-6) * 1e3, 19.12, 'RL ex1 I(25 µs) mA');
  key(K.inst(25, 50), 19.15, 'v = 25 sin 50°');
  key(K.rmsFromPeak(20 / 2), 7.07, '20 Vpp → rms');
  key(K.avgFromPeak(20), 12.73, 'average of 20 V peak');
  key(K.omega(60), 376.99, 'ω at 60 Hz');
  key(K.xl(60, 0.8), 301.59, 'XL of 0.8 H');
  { const s = K.seriesRLC(1, 470, 207, 796); near(s.Z, 753, 1, 'RLC ex1 Z'); near(s.th, -51.4, 0.05, 'RLC ex1 θ'); }
  { const s = K.seriesRLC(1, 470, 829, 199); near(s.Z, 786, 1, 'RLC ex2 Z'); near(s.th, 53.3, 0.05, 'RLC ex2 θ'); }
  near(K.pctRise(1), 63.2, 0.05); near(K.pctFall(2), 13.5, 0.05); near(K.pctRise(5), 99.3, 0.05);
  key(K.capSeries([12e-6, 6e-6, 5e-6]) * 1e6, 2.22, 'C series');
  key(K.capParallel([12e-6, 6e-6, 5e-6]) * 1e6, 23, 'C parallel');
  key(K.lineFromPhase(120), 207.85, '120 V phase → line');
  const y = K.deltaToWye(30, 60, 90), d = K.wyeToDelta(y.A, y.B, y.C);
  near(d.AB, 30, 1e-9); near(d.BC, 60, 1e-9); near(d.CA, 90, 1e-9);
});

/* ------------------------------------------------------------------ generators */
test('every generator makes a complete question whose own answer is marked right', () => {
  const R = rng(11);
  const topics = ['complex', ...Object.keys(TOPIC_GEN)];
  for (let i = 0; i < 3000; i++) {
    const t = topics[i % topics.length];
    const q = t === 'complex' ? complexQ(R, ['r2p', 'p2r', 'mixed', 'ops'][i % 4], 1 + (i % 3), i % 2 ? 'mc' : 'in') : topicQ(R, t, ['mc', 'in', 'mix'][i % 3]);
    assert.ok(q.stem && q.steps.length, `${q.gen} has a stem and steps`);
    assert.doesNotMatch(JSON.stringify(q), /NaN|undefined|Infinity/, q.gen);
    if (q.kind === 'mc') {
      assert.equal(q.options.length, 4, q.gen);
      assert.equal(new Set(q.options).size, 4, `${q.gen} options distinct: ${q.options}`);
      assert.ok(q.correct >= 0 && q.correct < 4, q.gen);
    } else {
      assert.ok(q.fields.length >= 1, q.gen);
      for (const f of q.fields) assert.ok(isRight(f, r2(f.ans)), `${q.gen}: the rounded answer ${r2(f.ans)} is accepted`);
    }
  }
});

test('the R→P drill covers all quadrants at the top level and catches the calculator trap', () => {
  const R = rng(5), seen = new Set();
  for (let i = 0; i < 400; i++) {
    const q = complexQ(R, 'r2p', 3, 'in');
    seen.add(quadrant(q.plane.a, q.plane.b));
    if (q.plane.a < 0 && q.plane.b !== 0) {
      const th = q.fields[1];
      assert.ok(!isRight(th, naiveAtan(q.plane.a, q.plane.b)), 'the uncorrected tan⁻¹ is marked wrong');
    }
  }
  for (const qd of [1, 2, 3, 4]) assert.ok(seen.has(qd), `quadrant ${qd} appears`);
});

test('mock final: 20 questions, same set for the same seed, weighted to complex numbers', () => {
  const a = mockSet(1234), b = mockSet(1234);
  assert.equal(a.length, MOCK_PLAN.length);
  assert.ok(a.length >= 18 && a.length <= 22);
  assert.deepEqual(a.map(q => q.stem), b.map(q => q.stem));
  assert.ok(a.filter(q => q.topic === 'complex').length >= 5);
});

test('saved progress survives a reload (electra.final.v1)', async () => {
  const mem = {};
  globalThis.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); } };
  mem['electra.final.v1'] = JSON.stringify({ drill: { mode: 'p2r', level: 3, right: 4, tries: 5, streak: 2, best: 3 }, topics: { rc: { read: true, right: 1, tries: 2 } }, mock: { run: { seed: 9, answers: [], i: 2, started: 1, mins: 30 } } });
  const { finalStore } = await import('../src/final/finalstore.js?reload');
  assert.equal(finalStore.drill().mode, 'p2r');
  assert.equal(finalStore.drill().right, 4);
  assert.equal(finalStore.topic('rc').read, true);
  assert.equal(finalStore.mock().run.seed, 9);
  finalStore.drillResult(true);
  assert.equal(JSON.parse(mem['electra.final.v1']).drill.right, 5);
  delete globalThis.localStorage;
});

test('options are fair: no power factor over 100%, numeric options ≥4% apart, measured P never above S', () => {
  const R = rng(77);
  for (let i = 0; i < 3000; i++) {
    for (const t of ['impedance', 'power']) {
      const q = topicQ(R, t, 'mc');
      if (!q.fields || q.fields.length !== 1 || !q.options) continue;
      const vals = q.options.map(o => parseFloat(o.replace('−', '-')));
      if (q.fields[0].unit === '%') assert.ok(vals.every(v => v <= 100), `PF option over 100%: ${q.options}`);
      const s = vals.slice().sort((a, b) => a - b);
      for (let k = 1; k < s.length; k++) assert.ok(s[k] - s[k - 1] > Math.max(0.03 * Math.abs(s[k - 1]), 0.01), `options too close: ${q.options}`);
      if (q.gen === 'pq-meas') {
        const [, E, I] = q.stem.match(/reads (\d+) V and the clamp-on ammeter ([\d.]+) A/);
        assert.ok(q.fields[0].ans <= E * I, `P ${q.fields[0].ans} > S ${E * I}`);
      }
    }
  }
});

test('typed answers: text that is not a number is not "blank", so it gets a hint', async () => {
  const { grade } = await import('../src/final/qview.js');
  const q = { kind: 'in', fields: [{ ans: 5 }, { ans: 53.13, angle: true }] };
  assert.equal(grade(q, null).empty, true);
  const g = grade(q, { vals: ['abc', ''] });
  assert.equal(g.empty, false); assert.equal(g.ok, false); assert.deepEqual(g.per, [null, null]);
  assert.equal(grade(q, { vals: ['5', '53,13'] }).ok, true);
});

/* ------------------------------------------------------------------ full-course path & cumulative practice */
test('full-course study path: continuous order from Unit 1A through Unit 6 -> Unit 9 -> Power Triangle', () => {
  assert.equal(COURSE_PATH[0].id, 'unit1a');
  assert.equal(COURSE_PATH[0].lessonHash, '#/lesson/unit1a');
  const u6 = pathNeighbors('unit6');
  assert.equal(u6.prev.id, 'unit5');
  assert.equal(u6.next.id, 'threephase');
  assert.equal(u6.next.lessonHash, '#/final/threephase');
  const y3 = pathNeighbors('threephase');
  assert.equal(y3.prev.id, 'unit6');
  assert.equal(y3.prev.lessonHash, '#/lesson/unit6');
  assert.equal(COURSE_PATH[COURSE_PATH.length - 1].id, 'power');
  assert.equal(pathNeighbors('power').next, null);
  assert.equal(labelForPathHash('#/lesson/unit1a'), 'Unit 1A: Quantities & Units');
  assert.equal(labelForPathHash('#/lesson/unit6/do'), 'Unit 6: Series–Parallel Circuits (Interactive lab)');
  assert.equal(labelForPathHash('#/practice/unit3a'), 'Unit 3A practice');
  assert.equal(labelForPathHash('#/final/mock'), 'Later-topics practice');
  assert.equal(labelForPathHash('#/final/full-practice'), 'Full-course practice');
});

test('early-course generators produce valid worked questions across Units 1A-6', () => {
  const R = rng(42);
  const earlyTopics = Object.keys(EARLY_GEN);
  assert.equal(earlyTopics.length, 10);
  for (let i = 0; i < 600; i++) {
    const t = earlyTopics[i % earlyTopics.length];
    const q = earlyQ(R, t);
    assert.equal(q.topic, t);
    assert.ok(q.stem && q.steps.length, `${q.gen} has stem and steps`);
    assert.doesNotMatch(JSON.stringify(q), /NaN|undefined|Infinity/, q.gen);
    assert.equal(q.options.length, 4, q.gen);
    assert.equal(new Set(q.options).size, 4, `${q.gen} distinct options: ${q.options}`);
    assert.ok(q.correct >= 0 && q.correct < 4, q.gen);
  }
});

test('full-course practice set mixes early units, wye-delta, and later topics deterministically', () => {
  const a = fullMockSet(2026), b = fullMockSet(2026);
  assert.equal(a.length, FULL_PLAN.length);
  assert.deepEqual(a.map(q => q.stem), b.map(q => q.stem));
  const topics = new Set(a.map(q => q.topic));
  for (const must of ['unit1a', 'unit3a', 'unit5', 'unit6', 'threephase', 'rc', 'rl', 'ac', 'complex', 'reactance', 'impedance', 'power']) {
    assert.ok(topics.has(must), `full-course set includes ${must}`);
  }
});
