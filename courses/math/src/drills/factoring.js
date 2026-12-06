// factoring.js - Module 6 (sections 6.1 to 6.4): common factors, difference of squares, trinomials (the ac
// method), and the sum and difference of cubes.
import { M, D, checkExpr, pickNZ } from './util.js';
import { poly, pmul, lin, term, join, gcd, m } from '../core/num.js';

// A quadratic that does not factor over the integers (b² − 4ac is not a perfect square).
const prime2 = ([a, b, c]) => { const D = b * b - 4 * a * c; return D < 0 || Math.round(Math.sqrt(D)) ** 2 !== D; };

const factorInput = ph => ({ kind: 'expr', placeholder: ph, vars: ['x'] });

// ---- common factor and difference of squares ----
export const common = {
  id: 'common', name: 'Common factors and difference of squares', short: 'GCF & squares',
  variants: [{ label: 'Common factor', spec: { t: 0 } }, { label: 'Difference of squares', spec: { t: 1 } }, { label: 'Both', spec: { t: 2 } }],
  random(rng, spec = {}) {
    const t = spec.t ?? rng.int(0, 2);
    if (t === 0) {
      let cs; do cs = [rng.int(1, 6), rng.int(-6, 6), pickNZ(rng, -8, 8)]; while (gcd(gcd(cs[0], cs[1]), cs[2]) !== 1 || !prime2(cs));
      return { t, k: rng.pick([2, 3, 4, 5, 6]), p: rng.int(1, 2), cs };
    }
    let a, b; do { a = rng.int(1, 5); b = rng.int(1, 9); } while (gcd(a, b) !== 1);
    return { t, k: t === 2 ? rng.pick([2, 3, 5]) : 1, a, b };
  },
  target(s) {
    if (s.t === 0) return `${term(s.k, 'x', s.p)}(${poly(s.cs)})`;
    return `${s.k === 1 ? '' : s.k}${lin(s.a, -s.b)}${lin(s.a, s.b)}`;
  },
  expanded(s) {
    if (s.t === 0) return poly(pmul([s.k, ...Array(s.p).fill(0)], s.cs));
    return poly([s.k * s.a * s.a, 0, -s.k * s.b * s.b]);
  },
  given(s) { return D(this.expanded(s)); },
  question: () => 'Factor completely.',
  input: () => factorInput('e.g. 3x(x − 2)'),
  steps(s) {
    if (s.t === 0) return [
      `Find the greatest common factor of every term: the number ${s.k} and the lowest power of x, x${s.p > 1 ? `<sup>${s.p}</sup>` : ''}.`,
      `Divide each term by ${M(term(s.k, 'x', s.p))} and write what is left in the bracket: ${M(this.target(s))}.`,
      'Check: multiply it back out and you get the original.',
    ];
    const out = [];
    if (s.k > 1) out.push(`Take out the common factor first: ${M(`${s.k}(${poly([s.a * s.a, 0, -s.b * s.b])})`)}.`);
    out.push(`${M(poly([s.a * s.a, 0, -s.b * s.b]))} is a difference of two squares: (${term(s.a, 'x')})² − ${s.b}².`);
    out.push(`a² − b² = (a − b)(a + b), so the answer is ${M(this.target(s))}.`);
    return out;
  },
  answer(s) { return M(this.target(s)); },
  typed(s) { return this.target(s); },
  check(v, s) { return checkExpr(v, this.expanded(s), { form: 'factored', vars: ['x'] }); },
};

// ---- trinomials with the ac method ----
export const trinomial = {
  id: 'trinomial', name: 'Factoring trinomials', short: 'Trinomials',
  variants: [{ label: 'x² + bx + c', spec: { lead: 1 } }, { label: 'ax² + bx + c', spec: { lead: 2 } }],
  random(rng, spec = {}) {
    const lead = spec.lead ?? rng.pick([1, 2]);
    const p = lead === 1 ? 1 : rng.pick([2, 3]), r = lead === 1 ? 1 : rng.pick([1, 2, 3]);
    let q, t; do { q = pickNZ(rng, -7, 7); t = pickNZ(rng, -7, 7); } while (gcd(p, q) !== 1 || gcd(r, t) !== 1 || p * t + q * r === 0);
    const g = lead === 1 ? 1 : rng.pick([1, 1, 2]);
    return { p, q, r, t, g };
  },
  coef(s) { return pmul([s.g], pmul([s.p, s.q], [s.r, s.t])); },
  target(s) { return `${s.g === 1 ? '' : s.g}${lin(s.p, s.q)}${lin(s.r, s.t)}`; },
  given(s) { return D(poly(this.coef(s))); },
  question: () => 'Factor completely.',
  input: () => factorInput('e.g. (2x − 1)(x + 3)'),
  steps(s) {
    const [a, b, c] = pmul([s.p, s.q], [s.r, s.t]), ac = a * c, n1 = s.p * s.t, n2 = s.q * s.r;
    const out = [];
    if (s.g > 1) out.push(`Common factor first: ${M(`${s.g}(${poly([a, b, c])})`)}. Now factor the bracket.`);
    if (a === 1) {
      out.push(`Find two numbers that <b>multiply to ${m(c)}</b> and <b>add to ${m(b)}</b>: ${m(s.q)} and ${m(s.t)}.`);
      out.push(`So ${M(poly([a, b, c]))} = ${M(`${lin(1, s.q)}${lin(1, s.t)}`)}.`);
    } else {
      out.push(`ac method: a × c = ${a} × ${m(c)} = ${m(ac)}. Find two numbers that <b>multiply to ${m(ac)}</b> and <b>add to ${m(b)}</b>: ${m(n1)} and ${m(n2)}.`);
      out.push(`Split the middle term: ${M(join([term(a, 'x', 2), term(n1, 'x'), term(n2, 'x'), term(c, 'x', 0)]))}.`);
      out.push(`Group in pairs and take out a factor from each: ${M(`${term(s.p, 'x')}${lin(s.r, s.t)}`)} ${s.q < 0 ? '−' : '+'} ${Math.abs(s.q)}${M(lin(s.r, s.t))}.`);
      out.push(`The bracket is common: ${M(`${lin(s.p, s.q)}${lin(s.r, s.t)}`)}.`);
    }
    out.push(`Answer: ${M(this.target(s))}. Check by multiplying out (FOIL).`);
    return out;
  },
  answer(s) { return M(this.target(s)); },
  typed(s) { return this.target(s); },
  check(v, s) { return checkExpr(v, poly(this.coef(s)), { form: 'factored', vars: ['x'] }); },
};

// ---- sum and difference of cubes ----
export const cubes = {
  id: 'cubes', name: 'Sum and difference of cubes', short: 'Cubes',
  random(rng) { let a, b; do { a = rng.int(1, 4); b = rng.int(1, 5); } while (gcd(a, b) !== 1); return { a, b, plus: rng.bool() }; },
  sign: s => (s.plus ? 1 : -1),
  target(s) { const k = this.sign(s); return `${lin(s.a, k * s.b)}(${poly([s.a * s.a, -k * s.a * s.b, s.b * s.b])})`; },
  expanded(s) { return poly([s.a ** 3, 0, 0, this.sign(s) * s.b ** 3]); },
  given(s) { return D(this.expanded(s)); },
  question: () => 'Factor.',
  input: () => factorInput('e.g. (2x − 3)(4x^2 + 6x + 9)'),
  steps(s) {
    const A = term(s.a, 'x');
    return [
      `Both terms are cubes: ${M(term(s.a ** 3, 'x', 3))} = (${M(A)})³ and ${s.b ** 3} = ${s.b}³.`,
      s.plus ? 'Sum of cubes: a³ + b³ = (a + b)(a² − ab + b²).' : 'Difference of cubes: a³ − b³ = (a − b)(a² + ab + b²).',
      'Memory trick SOAP: the first bracket has the Same sign, the second starts with the Opposite sign, then Always Positive.',
      `With a = ${M(A)} and b = ${s.b}: ${M(this.target(s))}.`,
    ];
  },
  answer(s) { return M(this.target(s)); },
  typed(s) { return this.target(s); },
  check(v, s) { return checkExpr(v, this.expanded(s), { form: 'factored', vars: ['x'] }); },
};

export const FACTORING_DRILLS = [common, trinomial, cubes];
