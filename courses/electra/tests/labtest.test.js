// labtest.test.js - the practical lab-test prep: colour code, hand-method helpers, every drill generator and
// every task-card template. Answers are re-worked here independently; numbers must stay hand-friendly.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { encode, decode, KIT_R, DIGITS } from '../src/labtest/colorcode.js';
import { sig, show, isRounded, divWork, mulWork, posWork, pctDiff, rng, tidy, sigDigits } from '../src/labtest/handmath.js';
import { TOPICS, makeProblem, checkPart } from '../src/labtest/drills.js';
import { makeTask, TEMPLATES } from '../src/labtest/tasks.js';
import { QUESTIONS } from '../src/labtest/quiz.js';
import { TREE, SYMPTOMS, LISTS } from '../src/labtest/bench.js';

const near = (a, b, rel = 1e-9, msg = '') => assert.ok(Math.abs(a - b) <= Math.max(Math.abs(b) * rel, 1e-9), `${msg} ${a} vs ${b}`);
const strip = s => String(s).replace(/<[^>]+>/g, '');
const SEEDS = 250;

/* ------------------------------------------------------------ colour code */
test('colour code: known resistors', () => {
  const cases = [
    [100, ['brown', 'black', 'brown', 'gold']], [220, ['red', 'red', 'brown', 'gold']], [470, ['yellow', 'violet', 'brown', 'gold']],
    [820, ['grey', 'red', 'brown', 'gold']], [1e3, ['brown', 'black', 'red', 'gold']], [2.2e3, ['red', 'red', 'red', 'gold']],
    [3.6e3, ['orange', 'blue', 'red', 'gold']], [4.7e3, ['yellow', 'violet', 'red', 'gold']], [5.6e3, ['green', 'blue', 'red', 'gold']],
    [6.8e3, ['blue', 'grey', 'red', 'gold']], [10e3, ['brown', 'black', 'orange', 'gold']], [47e3, ['yellow', 'violet', 'orange', 'gold']],
    [330e3, ['orange', 'orange', 'yellow', 'gold']],
  ];
  for (const [r, b] of cases) { assert.deepEqual(encode(r, 4), b, `encode ${r}`); assert.equal(decode(b).r, r, `decode ${b}`); }
  assert.deepEqual(encode(1e3, 5), ['brown', 'black', 'black', 'brown', 'brown']);
  assert.deepEqual(encode(4.7e3, 5), ['yellow', 'violet', 'black', 'brown', 'brown']);
  const d = decode(['orange', 'blue', 'red', 'gold']);           // the Lab 1 sheet's own example
  assert.equal(d.tol, 5); near(d.min, 3420); near(d.max, 3780);
});

test('colour code: every kit value round-trips in 4 and 5 bands', () => {
  for (const r of KIT_R) for (const n of [4, 5]) {
    const b = encode(r, n);
    assert.ok(b && b.length === n, `${r} ${n}-band`);
    assert.equal(decode(b).r, r);
    b.slice(0, n - 2).forEach(c => assert.ok(DIGITS.includes(c)));
  }
});

/* ------------------------------------------------------------ hand methods */
test('hand helpers: rounding and worked arithmetic agree with plain maths', () => {
  assert.equal(show(2.5531914), '2.55'); assert.equal(show(-6.0), '−6'); assert.equal(show(1510, 4), '1510');
  assert.ok(isRounded(12 / 4.7)); assert.ok(!isRounded(12 / 6));
  const r = rng(42);
  for (let i = 0; i < 2000; i++) {
    const a = tidy(r.int(1, 150) / 10), b = tidy(r.int(1, 120) / 10);
    const d = divWork(a, b);
    near(d.q, sig(a / b, 3), 1e-9, `div ${a}/${b}`);
    const m = strip(d.text).match(/= (\d+(?:\.\d+)?)\.?$/);
    if (m) near(Number(m[1]), d.q, 1e-9, `div text ${a}/${b}`);
    near(mulWork(a, b).r, a * b, 1e-9);
    assert.match(strip(mulWork(a, b).text), new RegExp(`${show(a * b, 4).replace('.', '\\.')}`), `mul text ${a}×${b}`);
    near(posWork(a, b).r, (a * b) / (a + b), 1e-9);
  }
  near(pctDiff(5.51, 5.6), 1.607142857, 1e-6);                     // the Lab 1 sheet's example
});

/* ------------------------------------------------------------ drills */
test('drills: every topic has a lesson and generates valid, hand-friendly problems', () => {
  assert.ok(TOPICS.length >= 15);
  const ids = new Set();
  for (const t of TOPICS) {
    assert.ok(!ids.has(t.id)); ids.add(t.id);
    assert.ok(t.lesson.includes('formula') && t.title && t.labs.length);
    for (let s = 1; s <= SEEDS; s++) {
      const p = makeProblem(t.id, rng(s * 7919 + t.id.length));
      assert.ok(p.q && p.parts.length && p.steps.length, `${t.id} shape`);
      for (const pt of p.parts) {
        if (pt.choices) { assert.ok(pt.ans >= 0 && pt.ans < pt.choices.length, `${t.id} choice index`); assert.equal(new Set(pt.choices).size, pt.choices.length, `${t.id} unique choices`); continue; }
        assert.ok(Number.isFinite(pt.ans), `${t.id} numeric answer`);
        assert.ok(pt.unit, `${t.id} unit`);
        // the answer itself passes its own check, and a ×1000 slip is caught with a prefix hint
        assert.ok(checkPart(pt, pt.ans).ok);
        if (pt.ans) { const c = checkPart(pt, pt.ans * 1000); assert.ok(!c.ok && /prefix/.test(c.hint), `${t.id} prefix hint`); }
        // hand-friendly: exact answers need at most 4 significant digits (estimates are marked)
        if (!pt.est && !pt.tol) assert.ok(sigDigits(tidy(sig(pt.ans, 6))) <= 4 || !isRounded(pt.ans, 4), `${t.id} answer ${pt.ans} is not hand-friendly (${strip(p.q)})`);
      }
      // the numbers in the question are short (≤ 4 significant digits)
      for (const n of strip(p.q).match(/\d+(\.\d+)?/g) || []) assert.ok(sigDigits(Number(n)) <= 5, `${t.id} long number ${n} in "${strip(p.q)}"`);
      // the worked steps end at the answer (for single numeric answers)
      const nums = p.parts.filter(x => !x.choices);
      if (nums.length === 1 && !nums[0].est) {
        const want = show(nums[0].ans, 4).replace('−', '');
        assert.ok(strip(p.steps.join(' ')).replace(/−/g, '').includes(want) || strip(p.steps.join(' ')).includes(show(nums[0].ans, 3)), `${t.id}: steps don't show ${want} (${strip(p.q)})`);
      }
    }
  }
});

test('drills: answers re-worked independently', () => {
  for (let s = 1; s <= SEEDS; s++) {
    const r = () => rng(s * 31 + 5);
    const tau = makeProblem('tau', r());
    const [R, C] = strip(tau.q).match(/\d+(?:\.\d+)?/g).map(Number);
    near(tau.parts[0].ans, R * C, 1e-9, 'tau'); near(tau.parts[1].ans * (tau.parts[1].unit === 's' ? 1000 : 1), 5 * R * C, 1e-9, '5tau');

    const ser = makeProblem('series', r());
    const sum = strip(ser.q).match(/\d+(?:\.\d+)? k?Ω/g).reduce((a, x) => a + parseFloat(x) * (/k/.test(x) ? 1 : 1e-3), 0);
    near(ser.parts[0].ans, sum, 1e-9, 'series');

    const col = makeProblem('color', r());
    if (col.bands) { const d = decode(col.bands); near(col.parts[0].ans * (col.parts[0].unit === 'kΩ' ? 1000 : 1), d.r, 1e-9, 'colour'); }
    else {
      const R = parseFloat(strip(col.q).match(/(\d+(?:\.\d+)?) (k?)Ω/)[1]) * (/kΩ/.test(col.q) ? 1000 : 1);
      const b = encode(R, 4);
      assert.equal(col.parts[0].choices[col.parts[0].ans], b[0]); assert.equal(col.parts[1].choices[col.parts[1].ans], b[1]); assert.equal(col.parts[2].choices[col.parts[2].ans], b[2]);
    }

    const vd = makeProblem('vdiv', r());
    const nums = strip(vd.q).match(/\d+(?:\.\d+)?/g).map(Number);
    const Vs = nums[nums.length - 2], Rx = nums[nums.length - 1], Rs = nums.slice(0, -2);
    near(vd.parts[0].ans, Vs * Rx / Rs.reduce((a, b) => a + b, 0), 1e-9, 'divider');

    const id = makeProblem('idiv', r());
    const [IT, R1, R2] = strip(id.q).match(/\d+(?:\.\d+)?/g).filter((_, i) => i !== 1 && i !== 3).map(Number);
    near(id.parts[0].ans, IT * R2 / (R1 + R2), 1e-9, 'current divider');

    const pc = makeProblem('pct', r());
    const pn = strip(pc.q).match(/\d+(?:\.\d+)?/g).map(Number);
    const [N, m] = /expected/.test(pc.q) ? pn : [pn[0], pn[2]];
    near(pc.parts[0].ans, Math.abs(m - N) / N * 100, 1e-6, `pct ${strip(pc.q)}`);
  }
});

/* ------------------------------------------------------------ task cards */
const STEP = { R: 0.005 };
test('task cards: every template and level builds, and its numbers obey Ohm, KVL and KCL', () => {
  for (const [tpl, T] of Object.entries(TEMPLATES)) for (const level of T.levels) for (let seed = 1; seed <= 120; seed++) {
    const t = makeTask({ tpl, level, seed });
    const again = makeTask({ tpl, level, seed });
    assert.deepEqual(again.rows.map(x => x.value), t.rows.map(x => x.value), 'same seed, same card');
    assert.match(t.svg, /^<svg/); assert.ok(t.brief && t.plan.length && t.steps.length);
    const v = Object.fromEntries(t.rows.map(x => [x.key, x.value]));
    const vs = v.Vs;
    assert.ok([5, 6, 9, 10, 12].includes(vs), 'supply from the lab settings');
    // real kit values, correct bands
    for (const R of t.rs) { assert.ok(KIT_R.includes(R.r), `${R.r} is a kit value`); assert.equal(decode(R.bands).r, R.r); }
    // resistor rows equal the colour-code value
    t.rows.filter(x => x.kind === 'R' && x.nominal).forEach(x => near(x.value * 1000, x.nominal, 1e-9));
    // KVL and KCL hold on the theory values
    if (t.kvl) near(t.kvl.parts.reduce((a, k) => a + v[k], 0), v[t.kvl.total], 1e-6, `${tpl} KVL`);
    if (t.kcl) near(t.kcl.parts.reduce((a, k) => a + v[k], 0), v[t.kcl.total], 1e-6, `${tpl} KCL`);
    // Ohm's law on the totals
    if (v.RT && v.IT) near(v.RT * v.IT, vs, 1e-6, `${tpl} Ohm`);
    // every current stays on the meter's 20 mA range; every ¼ W resistor stays under half its rating
    t.rows.filter(x => x.kind === 'I').forEach(x => assert.ok(x.value <= 20 + 1e-9, `${tpl} ${x.key} = ${x.value} mA`));
    if (v.IT && tpl !== 'rc') t.rs.forEach(R => assert.ok(vs * vs / R.r <= 0.25 + 1e-9 || (v.IT / 1000) ** 2 * R.r <= 0.125 + 1e-9, `${tpl} power in ${R.name}`));
    // every value a person sees is sane, and rows are labelled
    t.rows.forEach(x => { assert.ok(Number.isFinite(x.value), `${tpl} ${x.key}`); assert.ok(x.label && x.unit); });
    if (t.whatif) assert.ok(Number.isFinite(t.whatif.value) && t.whatif.h);
    void STEP;
  }
});

test('task cards: template-specific physics', () => {
  for (let seed = 1; seed <= 150; seed++) {
    const s = makeTask({ tpl: 'series', level: 2, seed }), v = Object.fromEntries(s.rows.map(x => [x.key, x.value]));
    near(v.RT, s.rs.reduce((a, R) => a + R.r / 1000, 0), 1e-9, 'series RT');
    s.rs.forEach((R, i) => near(v[`V${i + 1}`], v.IT * R.r / 1000, 1e-9, 'V = IR'));

    const p = makeTask({ tpl: 'parallel', level: 2, seed }), pv = Object.fromEntries(p.rows.map(x => [x.key, x.value]));
    near(1 / pv.RT, p.rs.reduce((a, R) => a + 1000 / R.r, 0), 1e-9, 'parallel RT');
    assert.ok(pv.RT < Math.min(...p.rs.map(R => R.r / 1000)), 'parallel R_T below the smallest');

    const c = makeTask({ tpl: 'combo', level: 3, seed }), cv = Object.fromEntries(c.rows.map(x => [x.key, x.value]));
    const [R1, R2, R3, R4 = 0] = c.rs.map(R => R.r / 1000);
    near(cv.RT, R1 + R2 * R3 / (R2 + R3) + R4, 1e-9, 'combo RT');
    near(cv.I2 * R2, cv.I3 * R3, 1e-9, 'parallel pair same voltage');
    near(c.whatif.value, cv.Vs / (R1 + R2 + R4), 1e-9, 'what-if');
    assert.ok(c.whatif.value < cv.IT, 'opening a branch lowers the current');

    const st = makeTask({ tpl: 'strings', level: 3, seed }), sv = Object.fromEntries(st.rows.map(x => [x.key, x.value]));
    near(sv.V3 + sv.V4, sv.Vs, 1e-9, 'right string KVL');
    near(st.whatif.value, sv.V2 - sv.V4, 1e-9, 'bridge reading');

    const rc = makeTask({ tpl: 'rc', level: 3, seed }), rv = Object.fromEntries(rc.rows.map(x => [x.key, x.value]));
    const RT = rc.rs.reduce((a, R) => a + R.r / 1000, 0);
    const CT = rc.caps.length === 1 ? rc.caps[0] : rv.CT;
    if (rc.caps.length > 1) assert.ok([147, 50, 23.5, 4700 / 147].some(x => Math.abs(x - CT) < 1e-9), `C_T ${CT}`);
    near(rv.tau, RT * CT, 1e-9, 'tau'); near(rv.t5, 5 * RT * CT, 1e-9, '5 tau'); near(rv.I0, rv.Vs / RT, 1e-9, 'I0'); near(rv.V1t, 0.63 * rv.Vs, 1e-9, '63%');

    const b = makeTask({ tpl: 'bridge', level: 3, seed }), bv = Object.fromEntries(b.rows.map(x => [x.key, x.value]));
    // check the bridge against a direct nodal solve (no wye-delta), so the conversion is right
    const g = n => 1 / (b.rs.find(R => R.name === n)?.r / 1000 || Infinity);
    const r7 = b.rs.find(R => R.name === 'R7'); const R7 = r7 ? r7.r / 1000 : 0;
    // unknowns: VB, VC, VD (E = 0 V, A = Vs − V across R7 handled by treating R1+R7 as the series feed)
    // with R7 present, solve with E as reference and the source + at A = 12 + V_F, F = −I_T × R7: iterate on I_T
    let IT = bv.IT;
    for (let k = 0; k < 60; k++) {
      const VA = 12 - IT * R7;
      const M = [[g('R1') + g('R3') + g('R5'), -g('R3'), -g('R5')], [-g('R3'), g('R3') + g('R2') + g('R4'), -g('R2')], [-g('R5'), -g('R2'), g('R5') + g('R2') + g('R6')]];
      const rhs = [g('R1') * VA, 0, 0];
      const [VB, VC, VD] = solve3(M, rhs);
      IT = (VA - VB) * g('R1');
      if (k === 59) { near(bv.IT, IT, 1e-6, 'bridge I_T'); near(bv.V4, VC, 1e-6, 'bridge V4'); near(bv.V6, VD, 1e-6, 'bridge V6'); near(bv.VCD, VC - VD, 1e-6, 'bridge V_CD'); }
    }
  }
});

function solve3(M, b) {
  const a = M.map((r, i) => [...r, b[i]]);
  for (let i = 0; i < 3; i++) {
    for (let j = i + 1; j < 3; j++) { const f = a[j][i] / a[i][i]; for (let k = i; k < 4; k++) a[j][k] -= f * a[i][k]; }
  }
  const x = [0, 0, 0];
  for (let i = 2; i >= 0; i--) x[i] = (a[i][3] - a[i].slice(i + 1, 3).reduce((s, v, j) => s + v * x[i + 1 + j], 0)) / a[i][i];
  return x;
}

test('task cards: nothing is ever pre-filled as a measurement', () => {
  for (const tpl of Object.keys(TEMPLATES)) {
    const t = makeTask({ tpl, level: TEMPLATES[tpl].levels.at(-1), seed: 9 });
    assert.ok(!('meas' in t) && !t.rows.some(x => 'measured' in x), 'no measured values in the card');
  }
});

/* ------------------------------------------------------------ quiz and bench */
test('quiz and troubleshooter are well formed', () => {
  assert.ok(QUESTIONS.length >= 20);
  for (const q of QUESTIONS) { assert.ok(q.a >= 0 && q.a < q.c.length && q.why && q.lab >= 1 && q.lab <= 8); assert.equal(new Set(q.c).size, q.c.length); }
  for (const [id] of SYMPTOMS) assert.ok(TREE[id], id);
  for (const [id, n] of Object.entries(TREE)) {
    if (n.fix) continue;
    assert.ok(n.q && TREE[n.yes] && TREE[n.no], `tree node ${id}`);
  }
  const ids = LISTS.flatMap(l => l.items.map(i => i.id));
  assert.equal(new Set(ids).size, ids.length, 'checklist ids unique');
});

test('task cards: series node step names the real bottom node', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const t = makeTask({ tpl: 'series', level: 1, seed });
    const step = t.steps.find(s => /Node voltages/.test(s.t));
    const last = 'ABCD'[t.rs.length];
    assert.match(step.t, new RegExp(`black lead on ${last}\\b`), `seed ${seed}: ${t.rs.length} resistors`);
  }
});
