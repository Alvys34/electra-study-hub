// algebra.js - Module 3 (sections 1.7 to 1.9): grouping symbols, multiplying and dividing algebraic expressions,
// long division, the remainder and factor theorems, and synthetic division.
import { M, D, checkExpr, checkNum, pickNZ } from './util.js';
import { term, join, poly, pmul, padd, peval, synth, lin, m, neg } from '../core/num.js';

const sgnT = (k, body) => `${k < 0 ? '-' : '+'} ${Math.abs(k) === 1 ? '' : Math.abs(k)}${body}`; // typing syntax

// ---- removing grouping symbols ----
export const grouping = {
  id: 'grouping', name: 'Removing grouping symbols', short: 'Grouping',
  random(rng) {
    for (;;) {
      const s = { A: pickNZ(rng, -6, 7), B: rng.pick([-3, -2, -1, 1, 2, 3]), C: pickNZ(rng, -5, 6), D: rng.pick([-3, -2, -1, 1, 2]), E: pickNZ(rng, -5, 5), F: pickNZ(rng, -6, 6) };
      const x = s.A + s.B * s.D * s.E, y = s.B * s.C + s.B * s.D * s.F;
      if (x !== 0 || y !== 0) return s;
    }
  },
  src: s => `${term(s.A, 'x')} ${sgnT(s.B, `[${term(s.C, 'y')} ${sgnT(s.D, `(${join([term(s.E, 'x'), term(s.F, 'y')])})`)}]`)}`,
  target: s => join([term(s.A + s.B * s.D * s.E, 'x'), term(s.B * s.C + s.B * s.D * s.F, 'y')]),
  given(s) { return D(this.src(s)); },
  question: () => 'Remove the grouping symbols and collect like terms.',
  input: () => ({ kind: 'expr', placeholder: 'e.g. 5x − 2y', vars: ['x', 'y'] }),
  steps(s) {
    const inner = join([term(s.D * s.E, 'x'), term(s.D * s.F, 'y')]);
    const sq = join([term(s.C, 'y'), term(s.D * s.E, 'x'), term(s.D * s.F, 'y')]);
    const out = join([term(s.B * s.C, 'y'), term(s.B * s.D * s.E, 'x'), term(s.B * s.D * s.F, 'y')]);
    return [
      `<b>Innermost first.</b> ${s.D === 1 ? 'A + in front of ( ) leaves the signs alone' : s.D === -1 ? 'A − in front of ( ) changes every sign inside' : `Multiply every term in ( ) by ${m(s.D)}`}: ${M(inner)}.`,
      `The square bracket now holds ${M(sq)}.`,
      `${s.B === 1 ? 'A + in front of [ ] leaves the signs alone' : s.B === -1 ? 'A − in front of [ ] changes every sign inside' : `Multiply every term in [ ] by ${m(s.B)}`}: ${M(out)}.`,
      `<b>Collect like terms</b> with ${M(term(s.A, 'x'))}: ${M(this.target(s))}.`,
    ];
  },
  answer(s) { return M(this.target(s)); },
  typed(s) { return this.target(s); },
  check(v, s) { return checkExpr(v, this.target(s), { form: 'noBrackets', vars: ['x', 'y'] }); },
};

// ---- multiplying ----
export const multiply = {
  id: 'multiply', name: 'Multiplying algebraic expressions', short: 'Multiply',
  variants: [{ label: 'Monomial × polynomial', spec: { t: 0 } }, { label: 'Binomial × binomial', spec: { t: 1 } }, { label: 'Square a binomial', spec: { t: 2 } }, { label: 'Binomial × trinomial', spec: { t: 3 } }],
  random(rng, spec = {}) {
    const t = spec.t ?? rng.int(0, 3);
    if (t === 0) return { t, k: pickNZ(rng, -4, 5), p: rng.int(1, 3), q: [pickNZ(rng, -5, 5), rng.int(-6, 6), pickNZ(rng, -7, 7)] };
    if (t === 1) return { t, a: [pickNZ(rng, -3, 4), pickNZ(rng, -7, 7)], b: [pickNZ(rng, -3, 4), pickNZ(rng, -7, 7)] };
    if (t === 2) return { t, a: [rng.int(1, 4), pickNZ(rng, -6, 6)] };
    return { t, a: [rng.int(1, 3), pickNZ(rng, -5, 5)], b: [pickNZ(rng, -3, 3), pickNZ(rng, -5, 5), pickNZ(rng, -6, 6)] };
  },
  factors(s) {
    if (s.t === 0) return [[s.k, ...Array(s.p).fill(0)], s.q];
    if (s.t === 2) return [s.a, s.a];
    return [s.a, s.b];
  },
  src(s) {
    if (s.t === 0) return `${term(s.k, 'x', s.p)}(${poly(s.q)})`;
    if (s.t === 2) return `(${poly(s.a)})^2`;
    return `(${poly(s.a)})(${poly(s.b)})`;
  },
  target(s) { const [a, b] = this.factors(s); return poly(pmul(a, b)); },
  given(s) { return D(this.src(s)); },
  question: () => 'Multiply out and collect like terms.',
  input: () => ({ kind: 'expr', placeholder: 'e.g. 6x^2 − 7x − 3', vars: ['x'] }),
  steps(s) {
    const [A, B] = this.factors(s), da = A.length - 1, db = B.length - 1;
    const prods = [];
    A.forEach((x, i) => { if (x) B.forEach((y, j) => { if (y) prods.push(term(x * y, 'x', da - i + db - j)); }); });
    const first = s.t === 0 ? `Multiply ${M(term(s.k, 'x', s.p))} by every term in the bracket. Add exponents of x.`
      : s.t === 2 ? `Squaring means multiplying it by itself: (${M(poly(s.a))})(${M(poly(s.a))}). Don’t just square each term: (a + b)² = a² + 2ab + b².`
        : s.t === 1 ? 'FOIL: First, Outer, Inner, Last. Every term of the first bracket times every term of the second.'
          : 'Multiply each term of the binomial by every term of the trinomial (6 products).';
    return [first, `Products: ${M(join(prods))}.`, `Collect like terms: ${M(this.target(s))}.`];
  },
  answer(s) { return M(this.target(s)); },
  typed(s) { return this.target(s); },
  check(v, s) { return checkExpr(v, this.target(s), { form: 'expanded', vars: ['x'] }); },
};

// ---- dividing by a monomial ----
export const divMono = {
  id: 'divmono', name: 'Dividing by a monomial', short: 'Divide by monomial',
  random(rng) {
    const k = rng.pick([2, 3, 4, 5, -2, -3]), p = rng.int(1, 2);
    const q = [rng.int(1, 4) * rng.pick([1, -1]), pickNZ(rng, -5, 5), pickNZ(rng, -6, 6)];
    return { k, p, q, fracLast: rng.bool() };
  },
  parts(s) {
    // quotient terms q0 x^2 + q1 x + q2 (q2 may become a fraction term c/x when fracLast)
    const num = s.q.map(c => c * s.k);
    const degs = [s.p + 2, s.p + 1, s.fracLast ? s.p - 1 : s.p];
    const numTxt = join(num.map((c, i) => term(c, 'x', degs[i])));
    const ans = join([term(s.q[0], 'x', 2), term(s.q[1], 'x', 1), s.fracLast ? (s.q[2] < 0 ? `-${Math.abs(s.q[2])}/x` : `${s.q[2]}/x`) : term(s.q[2], 'x', 0)]);
    return { numTxt, den: term(s.k, 'x', s.p), ans, num, degs };
  },
  given(s) { const p = this.parts(s); return D(`(${p.numTxt})/(${p.den})`); },
  question: () => 'Divide. Write each term in simplest form (a term can be left as a fraction, like 3/x).',
  input: () => ({ kind: 'expr', placeholder: 'e.g. 2x^2 − x + 3/x', vars: ['x'] }),
  steps(s) {
    const p = this.parts(s);
    return [
      `Divide <b>every</b> term on top by ${M(p.den)}: divide the numbers, subtract the exponents.`,
      ...p.num.map((c, i) => `${M(`(${term(c, 'x', p.degs[i])})/(${p.den})`)} = ${M(i === 2 && s.fracLast ? (s.q[2] < 0 ? `-${Math.abs(s.q[2])}/x` : `${s.q[2]}/x`) : term(s.q[i], 'x', 2 - i) || '0')}`),
      `Together: ${M(p.ans)}.`,
    ];
  },
  answer(s) { return M(this.parts(s).ans); },
  typed(s) { return this.parts(s).ans; },
  check(v, s) { return checkExpr(v, this.parts(s).ans, { form: 'expanded', vars: ['x'] }); },
};

// ---- long division of polynomials, written out step by step ----
export function longDivide(num, den) {
  const rows = [], q = Array(Math.max(1, num.length - den.length + 1)).fill(0);
  let r = [...num];
  const dq = den.length - 1;
  while (r.length - 1 >= dq && r.some(c => c !== 0)) {
    if (r[0] === 0) { r = r.slice(1); continue; } // that power of the quotient is 0: nothing to write
    const deg = r.length - 1, lead = r[0] / den[0], k = deg - dq;
    q[q.length - 1 - k] = lead;
    const sub = [...den.map(c => c * lead), ...Array(k).fill(0)];
    const next = r.map((c, i) => c - sub[i]).slice(1);
    rows.push({ deg, lead, k, sub, rest: next });
    r = next;
    if (!r.length) break;
  }
  return { q, rows, rem: r.length ? r : [0] };
}

export const longDiv = {
  id: 'longdiv', name: 'Long division of polynomials', short: 'Long division',
  random(rng) {
    const a = rng.pick([1, 1, 2, 3]), b = pickNZ(rng, -5, 5);
    const qd = rng.int(1, 2), q = [rng.int(1, 3), ...Array.from({ length: qd }, () => rng.int(-5, 5))];
    const R = rng.pick([0, 0, rng.int(-9, 9)]);
    const num = padd(pmul([a, b], q), [R]);
    return { a, b, q, R, num };
  },
  given(s) { return D(`(${poly(s.num)}) / (${poly([s.a, s.b])})`); },
  question: () => 'Divide by long division. Give the quotient and the remainder.',
  input: () => ({ kind: 'fields', fields: [{ name: 'q', type: 'expr', label: 'Quotient', placeholder: 'e.g. 2x^2 + x − 3', vars: ['x'] }, { name: 'r', type: 'num', label: 'Remainder', placeholder: 'e.g. 0', short: true }] }),
  steps(s) {
    const { rows, rem } = longDivide(s.num, [s.a, s.b]);
    const missing = s.num.slice(1).some(c => c === 0);
    const out = [];
    if (missing) out.push(`Write the dividend with every power, using 0 for missing terms: ${M(join(s.num.map((c, i) => { const p = s.num.length - 1 - i; return `${c < 0 ? '-' : '+'}${Math.abs(c) === 1 && p ? '' : Math.abs(c)}${p === 0 ? '' : p === 1 ? 'x' : `x^${p}`}`; })))}.`);
    rows.forEach(r => {
      const qt = term(r.lead, 'x', r.k);
      out.push(`Divide the leading terms: ${M(`(${term(r.lead * s.a, 'x', r.deg)})/(${term(s.a, 'x', 1)})`)} = ${M(qt || '0')}. Multiply back: ${M(qt || '0')}·${M(lin(s.a, s.b))} = ${M(join([term(r.lead * s.a, 'x', r.k + 1), term(r.lead * s.b, 'x', r.k)]))}. Subtract (change the signs and add) and bring down the next term.`);
    });
    out.push(`Nothing left to divide (its degree is lower than the divisor’s). Quotient ${M(poly(s.q))}, remainder <b>${m(rem[rem.length - 1])}</b>.`);
    out.push(`Check: (divisor)(quotient) + remainder = dividend. ${s.R === 0 ? `Remainder 0 means ${M(lin(s.a, s.b))} is a factor.` : ''}`);
    return out;
  },
  answer(s) { return `${M(poly(s.q))} &nbsp;remainder ${m(s.R)}`; },
  typed: s => ({ q: poly(s.q), r: String(s.R) }),
  check(v, s) {
    const a = checkExpr(v.q ?? '', poly(s.q), { form: 'expanded', vars: ['x'] });
    if (!a.ok) return { ok: false, parseOnly: a.parseOnly, msg: a.msg ? `Quotient: ${a.msg}` : 'The quotient isn’t right yet.' };
    const b = checkNum(v.r, s.R);
    return b.ok ? b : { ok: false, parseOnly: b.parseOnly, msg: b.msg ? `Remainder: ${b.msg}` : 'The quotient is right; check the remainder.' };
  },
};

// ---- remainder theorem and factor theorem ----
export const remainder = {
  id: 'remainder', name: 'Remainder and factor theorems', short: 'Remainder theorem',
  variants: [{ label: 'Find the remainder', spec: { kind: 'rem' } }, { label: 'Is it a factor?', spec: { kind: 'factor' } }],
  random(rng, spec = {}) {
    const kind = spec.kind || rng.pick(['rem', 'factor']);
    const r = pickNZ(rng, -3, 3);
    let cs = [rng.int(1, 3), rng.int(-6, 6), rng.int(-9, 9), rng.int(-12, 12)];
    if (kind === 'factor' && rng.bool()) cs[3] -= peval(cs, r); // make (x - r) a real factor half the time
    return { kind, r, cs };
  },
  given(s) { return D(`(${poly(s.cs)}) / (${lin(1, -s.r)})`); },
  question: s => (s.kind === 'rem' ? 'Use the remainder theorem to find the remainder, without dividing.' : `Use the factor theorem: is ${M(lin(1, -s.r))} a factor of ${M(poly(s.cs))}?`),
  input: s => (s.kind === 'rem' ? { kind: 'num', placeholder: 'e.g. −7' } : { kind: 'mc', options: ['Yes, it is a factor', 'No, it is not a factor'] }),
  steps(s) {
    const R = peval(s.cs, s.r), deg = s.cs.length - 1;
    const live = s.cs.map((c, i) => [c, deg - i]).filter(([c]) => c !== 0);
    const sub = live.map(([c, p], i) => `${i ? (c < 0 ? ' − ' : ' + ') : c < 0 ? '−' : ''}${Math.abs(c) === 1 && p ? '' : Math.abs(c)}${p ? `(${m(s.r)})${p > 1 ? `<sup>${p}</sup>` : ''}` : ''}`).join('');
    const vals = live.map(([c, p]) => c * s.r ** p);
    return [
      `Dividing by ${M(lin(1, -s.r))} leaves the remainder P(${m(s.r)}). Set x − ${neg(s.r)} = 0, so x = ${m(s.r)}.`,
      `P(${m(s.r)}) = ${sub}`,
      `= ${vals.map((v, i) => (i ? (v < 0 ? ` − ${-v}` : ` + ${v}`) : m(v))).join('')} = <b>${m(R)}</b>.`,
      s.kind === 'rem' ? `The remainder is <b>${m(R)}</b>.` : R === 0 ? `The remainder is 0, so ${M(lin(1, -s.r))} <b>is</b> a factor.` : `The remainder is ${m(R)}, not 0, so ${M(lin(1, -s.r))} is <b>not</b> a factor.`,
    ];
  },
  answer(s) { const R = peval(s.cs, s.r); return s.kind === 'rem' ? m(R) : R === 0 ? 'Yes, remainder 0' : `No, remainder ${m(R)}`; },
  typed(s) { const R = peval(s.cs, s.r); return s.kind === 'rem' ? String(R) : R === 0 ? 0 : 1; },
  check(v, s) {
    const R = peval(s.cs, s.r);
    return s.kind === 'rem' ? checkNum(v, R) : Number(v) === (R === 0 ? 0 : 1);
  },
};

// ---- synthetic division: fill in the bottom row ----
export const synthetic = {
  id: 'synthetic', name: 'Synthetic division', short: 'Synthetic division',
  random(rng) {
    const deg = rng.pick([3, 3, 4]), r = pickNZ(rng, -3, 3);
    const cs = [rng.int(1, 3), ...Array.from({ length: deg }, () => rng.int(-7, 7))];
    if (deg === 4 && rng.bool()) cs[2] = 0; // a missing term
    if (rng.bool()) cs[deg] -= peval(cs, r);
    return { r, cs };
  },
  given(s) { return D(`(${poly(s.cs)}) / (${lin(1, -s.r)})`); },
  question: s => `Divide with synthetic division. The box on the left holds ${m(s.r)} (from x − ${neg(s.r)} = 0). Fill in the bottom row: the last box is the remainder.`,
  input: s => ({ kind: 'synth', r: s.r, cs: s.cs }),
  steps(s) {
    const { mid, bottom, quotient, remainder: R } = synth(s.cs, s.r);
    const out = [
      `Write the coefficients in order, with 0 for any missing power: ${s.cs.map(m).join(', ')}.`,
      `Bring the first one straight down: ${m(bottom[0])}.`,
    ];
    for (let i = 1; i < s.cs.length; i++) out.push(`Multiply ${m(bottom[i - 1])} × ${neg(s.r)} = ${m(mid[i])}, write it under ${m(s.cs[i])}, add: ${m(s.cs[i])} + ${neg(mid[i])} = <b>${m(bottom[i])}</b>.`);
    out.push(`The bottom row is the quotient, one power lower: ${M(poly(quotient))}, remainder <b>${m(R)}</b>.`);
    return out;
  },
  answer(s) { const { quotient, remainder: R } = synth(s.cs, s.r); return `${M(poly(quotient))} &nbsp;remainder ${m(R)}`; },
  typed(s) { return Object.fromEntries(synth(s.cs, s.r).bottom.map((b, i) => [`b${i}`, String(b)])); },
  check(v, s) {
    const { bottom } = synth(s.cs, s.r);
    const got = bottom.map((_, i) => v[`b${i}`]);
    if (got.some(x => String(x ?? '').trim() === '')) return { ok: false, parseOnly: true, msg: 'Fill in every box of the bottom row.' };
    const wrong = got.findIndex((x, i) => !checkNum(x, bottom[i]).ok);
    if (wrong === -1) return { ok: true };
    return { ok: false, msg: wrong === bottom.length - 1 ? 'The quotient row is right; check the remainder box.' : `Box ${wrong + 1} isn’t right. Multiply the box before it by ${m(s.r)} and add.`, bad: wrong };
  },
};

export const ALGEBRA_DRILLS = [grouping, multiply, divMono, longDiv, remainder, synthetic];
