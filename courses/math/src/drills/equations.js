// equations.js - Module 4 (sections 1.10 to 1.12): solving linear equations, rearranging formulas (literal
// equations) and word problems.
import { M, D, checkExpr, checkNum, pickNZ } from './util.js';
import { fr, ftxt, term, join, m, neg, lcm } from '../core/num.js';
import { makeRng } from '../../../../shared/rng.js';

// Word problems are rebuilt from their own seed, so the text always matches the answer after a refresh.
const rngFrom = makeRng;

// ---- linear equations ----
export const linear = {
  id: 'linear', name: 'Solving linear equations', short: 'Linear equations',
  variants: [{ label: 'Brackets', spec: { t: 0 } }, { label: 'Fractions', spec: { t: 1 } }, { label: 'Decimals', spec: { t: 2 } }],
  random(rng, spec = {}) {
    const t = spec.t ?? rng.int(0, 2);
    if (t === 0) {
      let a, d; do { a = pickNZ(rng, -5, 6); d = pickNZ(rng, -4, 5); } while (a === d);
      return { t, a, b: pickNZ(rng, -6, 6), c: rng.int(-9, 9), d, e: rng.int(-15, 15) };
    }
    if (t === 1) {
      for (;;) {
        const p = rng.pick([2, 3, 4, 5]), q = rng.pick([2, 3, 4, 6]), b = pickNZ(rng, -6, 6), c = pickNZ(rng, -6, 6), x = rng.int(-10, 12);
        if (p === q) continue;
        const k = fr((x + b) * q - (x - c) * p, p * q);
        if (k.d === 1 && k.n !== 0) return { t, p, q, b, c, x, k: k.n };
      }
    }
    const a = rng.int(2, 9) / 10, b = rng.pick([0.05, 0.25, 0.4, 0.15]), c = rng.int(1, 6) * 2, x = rng.int(2, 20) * 5;
    return { t, a, b, c, x, rhs: Math.round((a * x + b * (x - c)) * 1000) / 1000 };
  },
  solution(s) {
    if (s.t === 0) return fr(s.e + s.c - s.a * s.b, s.a - s.d);
    return fr(s.x);
  },
  src(s) {
    if (s.t === 0) return `${s.a === 1 ? '' : s.a === -1 ? '-' : s.a}(x ${s.b < 0 ? '-' : '+'} ${Math.abs(s.b)})${s.c ? ` ${s.c < 0 ? '+' : '-'} ${Math.abs(s.c)}` : ''} = ${join([term(s.d, 'x'), term(s.e, 'x', 0)])}`;
    if (s.t === 1) return `(x ${s.b < 0 ? '-' : '+'} ${Math.abs(s.b)})/${s.p} = (x ${s.c < 0 ? '+' : '-'} ${Math.abs(s.c)})/${s.q} ${s.k < 0 ? '-' : '+'} ${Math.abs(s.k)}`;
    return `${s.a}x + ${s.b}(x - ${s.c}) = ${s.rhs}`;
  },
  given(s) { return `<span class="m big">${this.src(s).split(' = ').map(x => M(x)).join(' = ')}</span>`; },
  question: () => 'Solve for <i>x</i>. Give an exact answer (whole number, fraction or decimal).',
  input: () => ({ kind: 'num', placeholder: 'e.g. −3/2' }),
  steps(s) {
    const x = this.solution(s);
    if (s.t === 0) {
      const L = join([term(s.a, 'x'), term(s.a * s.b - s.c, 'x', 0)]);
      return [
        `<b>Expand</b> the bracket: ${M(`${term(s.a, 'x')}${s.a * s.b < 0 ? ' - ' : ' + '}${Math.abs(s.a * s.b)}`)}${s.c ? `, then collect the numbers: ${M(L)}` : ''}.`,
        `<b>Move x terms to one side</b> and numbers to the other (change the sign when a term crosses): ${M(term(s.a, 'x'))} − ${neg(s.d)}x = ${m(s.e)} − ${neg(s.a * s.b - s.c)}.`,
        `So ${M(term(s.a - s.d, 'x'))} = ${m(s.e - (s.a * s.b - s.c))}.`,
        `<b>Divide</b> both sides by ${m(s.a - s.d)}: x = ${M(ftxt(x))}.`,
        `<b>Check:</b> put x = ${M(ftxt(x))} back into both sides; they come out equal.`,
      ];
    }
    if (s.t === 1) {
      const L = lcm(s.p, s.q), A = L / s.p, B = L / s.q;
      const br = (k, inner) => (k === 1 ? `(${inner})` : `${k}(${inner})`);
      return [
        `<b>Clear the fractions:</b> multiply every term by the lowest common denominator ${L}.`,
        `${M(br(A, `x ${s.b < 0 ? '-' : '+'} ${Math.abs(s.b)}`))} = ${M(br(B, `x ${s.c < 0 ? '+' : '-'} ${Math.abs(s.c)}`))} ${s.k < 0 ? '−' : '+'} ${Math.abs(s.k * L)}.`,
        `Expand: ${M(join([term(A, 'x'), term(A * s.b, 'x', 0)]))} = ${M(join([term(B, 'x'), term(-B * s.c + s.k * L, 'x', 0)]))}.`,
        `x terms left, numbers right: ${M(term(A - B, 'x'))} = ${m(-B * s.c + s.k * L - A * s.b)}, so x = <b>${M(ftxt(x))}</b>.`,
        `<b>Check:</b> both sides come out to ${M(ftxt(fr(s.x + s.b, s.p)))}.`,
      ];
    }
    return [
      `Expand: ${s.a}x + ${s.b}x − ${+(s.b * s.c).toFixed(3)} = ${s.rhs}.`,
      `Collect: ${+(s.a + s.b).toFixed(3)}x = ${s.rhs} + ${+(s.b * s.c).toFixed(3)} = ${+(s.rhs + s.b * s.c).toFixed(3)}.`,
      `Divide: x = ${+(s.rhs + s.b * s.c).toFixed(3)} ÷ ${+(s.a + s.b).toFixed(3)} = <b>${s.x}</b>.`,
      'Tip: you can multiply every term by 100 first to get rid of the decimals.',
    ];
  },
  answer(s) { return M(ftxt(this.solution(s))); },
  typed(s) { return ftxt(this.solution(s)); },
  check(v, s) { const x = this.solution(s); return checkNum(v, x.n / x.d); },
};

// ---- rearranging formulas ----
// [formula as typed, unknown, answer, names (multi-letter variables), steps, where it is used]
const FORMULAS = [
  ['v = v0 + at', 'a', '(v - v0)/t', ['v0'], ['Take v₀ to the other side: v − v₀ = at.', 'Divide both sides by t: a = (v − v₀)/t.'], 'velocity with constant acceleration'],
  ['P = 2l + 2w', 'w', '(P - 2l)/2', [], ['Subtract 2l from both sides: P − 2l = 2w.', 'Divide by 2: w = (P − 2l)/2.'], 'perimeter of a rectangle'],
  ['F = 9C/5 + 32', 'C', '5(F - 32)/9', [], ['Subtract 32: F − 32 = 9C/5.', 'Multiply by 5 and divide by 9: C = 5(F − 32)/9.'], 'Fahrenheit and Celsius'],
  ['A = h(a + b)/2', 'b', '2A/h - a', [], ['Multiply by 2: 2A = h(a + b).', 'Divide by h: 2A/h = a + b.', 'Subtract a: b = 2A/h − a.'], 'area of a trapezoid'],
  ['L = L0(1 + aT)', 'T', '(L - L0)/(L0 a)', ['L0'], ['Expand: L = L₀ + L₀aT.', 'Subtract L₀: L − L₀ = L₀aT.', 'Divide by L₀a: T = (L − L₀)/(L₀a).'], 'thermal expansion of a bar'],
  ['R = R1 R2/(R1 + R2)', 'R2', 'R R1/(R1 - R)', ['R1', 'R2'], ['Multiply by (R₁ + R₂): R(R₁ + R₂) = R₁R₂.', 'Expand: RR₁ + RR₂ = R₁R₂.', 'Get the R₂ terms together: RR₁ = R₁R₂ − RR₂ = R₂(R₁ − R).', 'Divide by (R₁ − R): R₂ = RR₁/(R₁ − R).'], 'two resistors in parallel'],
  ['V = IR + E', 'I', '(V - E)/R', [], ['Subtract E: V − E = IR.', 'Divide by R: I = (V − E)/R.'], 'a circuit with a source and a resistor'],
  ['Q = mc(T2 - T1)', 'T2', 'Q/(mc) + T1', ['T1', 'T2'], ['Divide by mc: Q/(mc) = T₂ − T₁.', 'Add T₁: T₂ = Q/(mc) + T₁.'], 'heat to warm a part'],
  ['s = v0 t + a t^2/2', 'a', '2(s - v0 t)/t^2', ['v0'], ['Subtract v₀t: s − v₀t = at²/2.', 'Multiply by 2 and divide by t²: a = 2(s − v₀t)/t².'], 'distance with constant acceleration'],
  ['C = 2 pi r', 'r', 'C/(2 pi)', [], ['Divide both sides by 2π: r = C/(2π).'], 'circumference of a circle'],
  ['F = k(x - x0)', 'x', 'F/k + x0', ['x0'], ['Divide by k: F/k = x − x₀.', 'Add x₀: x = F/k + x₀.'], 'a spring stretched from x₀'],
];
const sub = t => t.replace(/([A-Za-z])(\d)/g, '$1<sub>$2</sub>');

export const literal = {
  id: 'literal', name: 'Formulas and literal equations', short: 'Formulas',
  random: rng => ({ i: rng.int(0, FORMULAS.length - 1) }),
  given(s) { const [f, , , names] = FORMULAS[s.i]; const [l, r] = f.split(' = '); return `<span class="m big">${M(l, { names })} = ${M(r, { names })}</span>`; },
  question(s) { const f = FORMULAS[s.i]; return `This formula is used for ${f[5]}. Solve it for <b><i>${sub(f[1])}</i></b>.`; },
  input(s) { const f = FORMULAS[s.i]; return { kind: 'expr', names: f[3], placeholder: `${f[1]} = …`, prefix: `${sub(f[1])} =`, hint: f[3].length ? `Type subscripts as plain digits: ${f[3].join(', ')}.` : '' }; },
  steps(s) { const f = FORMULAS[s.i]; return [`Goal: get ${sub(f[1])} alone on one side. Undo what is done to it, in reverse order.`, ...f[4]]; },
  answer(s) { const f = FORMULAS[s.i]; return `${sub(f[1])} = ${M(f[2], { names: f[3] })}`; },
  typed: s => FORMULAS[s.i][2],
  check(v, s) {
    const f = FORMULAS[s.i];
    const raw = String(v).replace(new RegExp(`^\\s*${f[1]}\\s*=`), '');
    return checkExpr(raw, f[2], { names: f[3] });
  },
};

// ---- word problems ----
const WORD = [
  rng => { // CNC job cost
    const setup = rng.int(6, 20) * 10, per = rng.pick([4.5, 6, 7.5, 8, 12.5]), n = rng.int(12, 60);
    return { text: `A CNC shop charges a setup fee of $${setup} plus $${per.toFixed(2)} for every part. A job costs $${(setup + per * n).toFixed(2)} in total. How many parts were made?`, ans: n, unit: 'parts',
      steps: [`Let n be the number of parts. Cost = setup + (price per part)(n).`, `${setup} + ${per}n = ${setup + per * n}.`, `${per}n = ${setup + per * n} − ${setup} = ${per * n}.`, `n = ${per * n} ÷ ${per} = <b>${n}</b> parts.`] };
  },
  rng => { // mixture
    const V = rng.pick([20, 40, 50, 60, 80]), p = rng.pick([10, 20, 25]), q = rng.pick([50, 60, 80]), x = rng.pick([10, 20, 30, 40]);
    const r = ((p * V + q * x) / (V + x));
    if (!Number.isInteger(r * 2)) return null;
    return { text: `A tank holds ${V} L of coolant that is ${p}% concentrate. How many litres of ${q}% concentrate must be added to get a ${r}% mix?`, ans: x, unit: 'L',
      steps: [`Let x be the litres added. Count only the pure concentrate: before + added = after.`, `${p / 100}(${V}) + ${q / 100}x = ${r / 100}(${V} + x).`, `${p * V / 100} + ${q / 100}x = ${r * V / 100} + ${r / 100}x.`, `${+((q - r) / 100).toFixed(3)}x = ${+((r - p) * V / 100).toFixed(3)}, so x = <b>${x}</b> L.`] };
  },
  rng => { // two vehicles
    const v1 = rng.pick([40, 50, 60]), v2 = v1 + rng.pick([10, 20, 30]), lag = rng.pick([1, 2]);
    const tt = (v1 * lag) / (v2 - v1); if (!Number.isInteger(tt * 2)) return null;
    return { text: `A delivery van leaves the shop at ${v1} km/h. ${lag} h later a car follows the same road at ${v2} km/h. How many hours after the car leaves does it catch the van?`, ans: tt, unit: 'h',
      steps: [`Let t be the car's time. The van has driven ${lag} h longer: t + ${lag}.`, `They meet when the distances are equal: ${v2}t = ${v1}(t + ${lag}).`, `${v2}t − ${v1}t = ${v1 * lag}, so ${v2 - v1}t = ${v1 * lag}.`, `t = ${v1 * lag} ÷ ${v2 - v1} = <b>${tt}</b> h.`] };
  },
  rng => { // plate perimeter
    const w = rng.int(15, 60) * 2, k = rng.int(3, 20), len = 2 * w + k, P = 2 * (len + w);
    return { text: `A rectangular steel plate is ${k} mm longer than twice its width. Its perimeter is ${P} mm. Find the width.`, ans: w, unit: 'mm',
      steps: [`Let w be the width. Then the length is 2w + ${k}.`, `Perimeter: 2w + 2(2w + ${k}) = ${P}.`, `6w + ${2 * k} = ${P}, so 6w = ${P - 2 * k}.`, `w = <b>${w}</b> mm (length ${len} mm).`] };
  },
  rng => { // lights, like the example in class
    const a = 25, b = 40, n = rng.int(10, 40), x = rng.int(2, n - 2), P = a * x + b * (n - x);
    return { text: `A room has ${n} light fixtures, some ${a} W and the rest ${b} W. Together they use ${P} W. How many ${a} W fixtures are there?`, ans: x, unit: 'fixtures',
      steps: [`Let x be the number of ${a} W fixtures, so ${n} − x are ${b} W.`, `${a}x + ${b}(${n} − x) = ${P}.`, `${a}x + ${b * n} − ${b}x = ${P}, so −${b - a}x = ${P - b * n}.`, `x = <b>${x}</b> fixtures.`] };
  },
  rng => { // ratio of sides
    const a = rng.int(2, 5), b = a + rng.int(1, 4), k = rng.pick([0.2, 0.25, 0.5, 0.75, 1.2]), total = +(k * (a + b)).toFixed(2);
    return { text: `A ${total} m bar is cut into two pieces whose lengths are in the ratio ${a} : ${b}. How long is the shorter piece, in metres?`, ans: +(k * a).toFixed(3), unit: 'm',
      steps: [`Ratio ${a} : ${b} means the bar is ${a + b} equal parts.`, `One part: ${total} ÷ ${a + b} = ${k} m.`, `The shorter piece is ${a} parts: ${a} × ${k} = <b>${+(k * a).toFixed(3)}</b> m.`] };
  },
];

export const word = {
  id: 'word', name: 'Word problems', short: 'Word problems',
  random(rng) { for (;;) { const t = rng.int(0, WORD.length - 1), seed = rng.int(0, 2 ** 30); const r = WORD[t](rngFrom(seed)); if (r) return { t, seed }; } },
  data: s => WORD[s.t](rngFrom(s.seed)),
  given: () => '',
  question(s) { return this.data(s).text; },
  input(s) { return { kind: 'num', placeholder: 'number only', post: this.data(s).unit }; },
  steps(s) { return this.data(s).steps; },
  answer(s) { const d = this.data(s); return `${d.ans} ${d.unit}`; },
  typed(s) { return String(this.data(s).ans); },
  check(v, s) { return checkNum(String(v).replace(/[a-z$%]+\s*$/i, ''), this.data(s).ans, { tol: 1e-6 }); },
};

export const EQUATION_DRILLS = [linear, literal, word];
