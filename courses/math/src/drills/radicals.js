// radicals.js - Module 8 (sections 11.1 and 11.2): integer exponents in sums and quotients, fractional exponents,
// and switching between roots and fractional exponents.
import { M, D, checkExpr, checkNum } from './util.js';
import { fr, fadd, fmul, ftxt } from '../core/num.js';
import { numberOf } from '../core/expr.js';

// ---- integer exponents with sums: the bracket stops you from just moving terms ----
const INT = [
  { src: '(a^(-1) + b^(-1))^(-1)', ans: 'ab/(a + b)', steps: ['Rewrite: a⁻¹ + b⁻¹ = 1/a + 1/b.', 'Common denominator: (b + a)/(ab).', 'The −1 power flips the fraction: ab/(a + b).', 'Note: (a⁻¹ + b⁻¹)⁻¹ is <b>not</b> a + b. A negative exponent on a sum can’t be split.'] },
  { src: 'x^(-2) - y^(-2)', ans: '(y^2 - x^2)/(x^2 y^2)', steps: ['Rewrite: 1/x² − 1/y².', 'Common denominator x²y²: y²/(x²y²) − x²/(x²y²).', 'Answer: (y² − x²)/(x²y²).'] },
  { src: '2a^(-1) + b^(-2)', ans: '(2b^2 + a)/(a b^2)', steps: ['Only a is to the −1, not the 2: 2a⁻¹ = 2/a. And b⁻² = 1/b².', 'Common denominator ab²: 2b²/(ab²) + a/(ab²).', 'Answer: (2b² + a)/(ab²).'] },
  { src: '(x^(-1) - y^(-1))/(x^(-1) + y^(-1))', ans: '(y - x)/(y + x)', steps: ['Rewrite: (1/x − 1/y)/(1/x + 1/y).', 'Multiply top and bottom by xy to clear the small fractions: (y − x)/(y + x).'] },
  { src: '(2x^(-1))^(-2)', ans: 'x^2/4', steps: ['Power of a product: 2⁻²·x².', '2⁻² = 1/4, so the answer is x²/4.'] },
  { src: 'x^(-1) + x^(-2)', ans: '(x + 1)/x^2', steps: ['Rewrite: 1/x + 1/x².', 'Common denominator x²: x/x² + 1/x².', 'Answer: (x + 1)/x².'] },
  { src: '(a b^(-2))^(-1) + b^(-2)', ans: '(b^4 + a)/(a b^2)', steps: ['(ab⁻²)⁻¹ = a⁻¹b² = b²/a, and b⁻² = 1/b².', 'Common denominator ab²: b⁴/(ab²) + a/(ab²).', 'Answer: (b⁴ + a)/(ab²).'] },
];

export const intExp = {
  id: 'intexp', name: 'Integer exponents in sums', short: 'Negative exponents',
  random: rng => ({ i: rng.int(0, INT.length - 1) }),
  given: s => D(INT[s.i].src),
  question: () => 'Simplify. Write it as one fraction with <b>positive exponents only</b>.',
  input: () => ({ kind: 'expr', placeholder: 'e.g. ab/(a + b)' }),
  steps: s => INT[s.i].steps,
  answer: s => M(INT[s.i].ans),
  typed: s => INT[s.i].ans,
  check: (v, s) => checkExpr(v, INT[s.i].ans, { form: ['posExp', 'single'] }),
};

// ---- fractional exponents, evaluated by hand: root first, then power ----
const BASES = [[4, 2], [8, 3], [9, 2], [16, 2], [16, 4], [27, 3], [25, 2], [32, 5], [64, 3], [64, 2], [81, 4], [100, 2], [125, 3]];
export const fracEval = {
  id: 'fraceval', name: 'Fractional exponents', short: 'Fractional exponents',
  random(rng) {
    const [b, q] = rng.pick(BASES);
    let p; do p = rng.int(1, 4); while (p % q === 0 || (q % 2 === 0 && p % 2 === 0 && q !== 2) || (p > 1 && b ** (p / q) > 1100));
    return { b, q, p, neg: rng.pick([false, false, true]), recip: rng.pick([false, false, true]) };
  },
  src(s) { const base = s.recip ? `(1/${s.b})` : `${s.b}`; return `${base}^(${s.neg ? '-' : ''}${s.p}/${s.q})`; },
  value(s) { return numberOf(this.src(s)); },
  given(s) { return D(this.src(s)); },
  question: () => 'Evaluate without a calculator. Exact answer.',
  input: () => ({ kind: 'num', placeholder: 'e.g. 1/9' }),
  steps(s) {
    const r = Math.round(s.b ** (1 / s.q)), pw = r ** s.p, idx = s.q === 2 ? '√' : `${s.q}th root`;
    const out = [`a<sup>p/q</sup> means: take the q-th root, then raise to the power p. Root first keeps the numbers small.`];
    if (s.recip) out.push(`The base is a fraction: work on ${s.b} and put it under 1 at the end${s.neg ? ' (or flip first: the negative exponent flips it back)' : ''}.`);
    out.push(`${idx === '√' ? `√${s.b}` : `The ${idx} of ${s.b}`} = ${r}, because ${r}${s.q === 2 ? '²' : `<sup>${s.q}</sup>`} = ${s.b}.`);
    if (s.p > 1) out.push(`Raise to the power ${s.p}: ${r}<sup>${s.p}</sup> = ${pw}.`);
    if (s.neg !== s.recip) out.push(`${s.neg ? 'The negative exponent' : 'The fraction base'} puts it under 1: 1/${pw}.`);
    else if (s.neg && s.recip) out.push(`The negative exponent flips 1/${s.b} to ${s.b}, so the answer is ${pw}.`);
    out.push(`Answer: <b>${M(ftxt(this.exact(s)))}</b>.`);
    return out;
  },
  exact(s) { const pw = Math.round(s.b ** (1 / s.q)) ** s.p; return s.neg !== s.recip ? fr(1, pw) : fr(pw); },
  answer(s) { return M(ftxt(this.exact(s))); },
  typed(s) { return ftxt(this.exact(s)); },
  check(v, s) { const e = this.exact(s); return checkNum(v, e.n / e.d); },
};

// ---- simplify with fractional exponents ----
export const fracSimp = {
  id: 'fracsimp', name: 'Simplifying with fractional exponents', short: 'Exponent fractions',
  variants: [{ label: 'Laws with fractions', spec: { t: 0 } }, { label: 'Root ⇄ exponent', spec: { t: 1 } }],
  random(rng, spec = {}) {
    const t = spec.t ?? rng.int(0, 1);
    if (t === 0) {
      const k = rng.int(0, 2);
      const fracPair = (n1, d1, n2, d2) => n1 % d1 !== 0 && n2 % d2 !== 0 && n1 * d2 !== n2 * d1;
      if (k === 0) { let a, b; do { a = [rng.int(1, 3), rng.pick([2, 3, 4])]; b = [rng.int(1, 3), rng.pick([2, 3, 5, 6])]; } while (!fracPair(...a, ...b)); return { t, k, a, b, div: rng.bool() }; }
      if (k === 1) { let a, b; do { a = [rng.int(1, 5), rng.pick([2, 3, 4])]; b = [rng.pick([2, 3, 4]), rng.pick([3, 5])]; } while (!fracPair(...a, ...b)); return { t, k, a, b }; }
      const [c, q] = rng.pick([[8, 3], [27, 3], [4, 2], [16, 4], [9, 2], [16, 2]]);
      let p; do p = rng.pick([1, 2, 3]); while (p % q === 0);
      return { t, k, c, q, e: q * rng.int(1, 3), p };
    }
    let n, p; do { n = rng.pick([3, 4, 5]); p = rng.pick([1, 2, 3, 5]); } while (p % n === 0);
    return { t, n, p, toExp: rng.bool() };
  },
  parts(s) {
    if (s.t === 1) {
      const e = fr(s.p, s.n), root = `x^${s.p}`.replace('^1', '');
      const rootHtml = `<sup class="idx">${s.n}</sup>√<span class="rad"><i>x</i>${s.p > 1 ? `<sup>${s.p}</sup>` : ''}</span>`;
      return { e, rootHtml, ans: `x^(${ftxt(e)})`, root };
    }
    if (s.k === 0) {
      const A = fr(...s.a), B = fr(...s.b), e = s.div ? fadd(A, fr(-B.n, B.d)) : fadd(A, B);
      return { src: s.div ? `x^(${ftxt(A)})/x^(${ftxt(B)})` : `x^(${ftxt(A)}) * x^(${ftxt(B)})`, A, B, e };
    }
    if (s.k === 1) { const A = fr(...s.a), B = fr(...s.b), e = fmul(A, B); return { src: `(x^(${ftxt(A)}))^(${ftxt(B)})`, A, B, e }; }
    const pe = fr(s.p, s.q), coef = Math.round(s.c ** (1 / s.q)) ** s.p, e = fmul(fr(s.e), pe);
    return { src: `(${s.c}x^${s.e})^(${ftxt(pe)})`, pe, coef, e };
  },
  target(s) {
    const p = this.parts(s);
    if (s.t === 1) return s.toExp ? p.ans : p.ans;
    const e = p.e, xs = e.n === 0 ? '' : e.n < 0 ? null : e.d === 1 ? (e.n === 1 ? 'x' : `x^${e.n}`) : `x^(${ftxt(e)})`;
    const coef = s.k === 2 ? p.coef : 1;
    if (xs === null) { const pos = fr(-e.n, e.d), d = pos.d === 1 ? (pos.n === 1 ? 'x' : `x^${pos.n}`) : `x^(${ftxt(pos)})`; return `${coef}/${d}`; }
    return xs ? `${coef === 1 ? '' : coef}${xs}` : `${coef}`;
  },
  given(s) {
    const p = this.parts(s);
    if (s.t === 1) return s.toExp ? `<span class="m big">${p.rootHtml}</span>` : D(p.ans);
    return D(p.src);
  },
  question: s => (s.t === 1 ? (s.toExp ? 'Write it with a fractional exponent.' : 'Which root (radical) is the same as this?') : 'Simplify. Positive exponents only; fractions in exponents are fine.'),
  input(s) {
    if (s.t === 1 && !s.toExp) return { kind: 'mc', options: this.rootChoices(s) };
    return { kind: 'expr', placeholder: 'e.g. x^(5/6)', vars: ['x'] };
  },
  rootChoices(s) {
    const r = (n, p) => `<sup class="idx">${n}</sup>√<span class="rad"><i>x</i>${p > 1 ? `<sup>${p}</sup>` : ''}</span>`;
    const opts = [r(s.n, s.p), r(s.p === 1 ? 2 : s.p, s.n), `(<sup class="idx">${s.n}</sup>√<i>x</i>)${s.p > 1 ? `<sup>${s.p}</sup>` : ''} ÷ ${s.n}`, `<i>x</i><sup>${s.p}</sup> ÷ ${s.n}`];
    return [...new Set(opts)].sort((a, b) => ((s.n * 7 + s.p * 3) % 2 ? a.length - b.length : b.length - a.length));
  },
  steps(s) {
    const p = this.parts(s);
    if (s.t === 1) return [
      'The bottom of the exponent is the root, the top is the power: x<sup>p/n</sup> = <sup class="idx">n</sup>√(x<sup>p</sup>) = (<sup class="idx">n</sup>√x)<sup>p</sup>.',
      `Here n = ${s.n} and p = ${s.p}: ${p.rootHtml} = ${M(p.ans)}.`,
    ];
    if (s.k === 0) return [
      s.div ? 'Dividing powers of the same base: subtract the exponents.' : 'Multiplying powers of the same base: add the exponents.',
      `${M(ftxt(p.A))} ${s.div ? '−' : '+'} ${M(ftxt(p.B))}: use a common denominator, ${M(ftxt(p.e))}.`,
      `Answer: ${M(this.target(s))}.`,
    ];
    if (s.k === 1) return ['A power of a power: multiply the exponents.', `${M(ftxt(p.A))} × ${M(ftxt(p.B))} = ${M(ftxt(p.e))}.`, `Answer: ${M(this.target(s))}.`];
    return [
      `Raise each factor to the ${M(ftxt(p.pe))} power.`,
      `${s.c}<sup>${ftxt(p.pe)}</sup>: the ${s.q === 2 ? 'square' : s.q === 3 ? 'cube' : `${s.q}th`} root of ${s.c} is ${Math.round(s.c ** (1 / s.q))}${s.p > 1 ? `, then to the power ${s.p} = ${p.coef}` : ''}.`,
      `x<sup>${s.e}</sup> to the ${ftxt(p.pe)}: ${s.e} × ${ftxt(p.pe)} = ${ftxt(p.e)}.`,
      `Answer: ${M(this.target(s))}.`,
    ];
  },
  answer(s) {
    if (s.t === 1 && !s.toExp) return this.parts(s).rootHtml;
    return M(this.target(s));
  },
  typed(s) { return s.t === 1 && !s.toExp ? this.rootChoices(s).indexOf(this.parts(s).rootHtml) : this.target(s); },
  check(v, s) {
    if (s.t === 1 && !s.toExp) { const opts = this.rootChoices(s); return opts[Number(v)] === this.parts(s).rootHtml; }
    const r = checkExpr(v, this.target(s), { form: 'posExp', vars: ['x'] });
    if (r.ok && s.t === 1 && /√|sqrt|cbrt|root/i.test(String(v))) return { ok: false, msg: 'Right value, but write it with an exponent, like x^(3/4).' };
    return r;
  },
};

export const RADICAL_DRILLS = [intExp, fracEval, fracSimp];
