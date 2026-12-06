// fractions.js - Module 7 (sections 6.5 to 6.8): simplifying, multiplying, dividing, adding and subtracting
// algebraic fractions, and equations with fractions (including extraneous solutions).
import { M, D, checkExpr, checkNum, pickNZ } from './util.js';
import { fr, fadd, fsub, ftxt, poly, pmul, lin, join, term, m, lcm } from '../core/num.js';

const L = (k, v = 'x') => lin(1, k, v); // (x + k)
const P = (...fs) => poly(fs.reduce((acc, f) => pmul(acc, f), [1]));
const distinct = (rng, n, lo, hi) => { const out = []; while (out.length < n) { const v = pickNZ(rng, lo, hi); if (!out.includes(v)) out.push(v); } return out; };

// ---- simplify ----
export const simplify = {
  id: 'simplify', name: 'Simplifying fractions', short: 'Simplify',
  random(rng) {
    const t = rng.int(0, 2);
    const [a, b, c] = distinct(rng, 3, -6, 6);
    return { t, a, b, c, k: rng.pick([2, 3, 5]) };
  },
  parts(s) {
    if (s.t === 0) return { src: `(${P([1, s.a], [1, s.b])})/(${P([1, s.a], [1, s.c])})`, ans: `${L(s.b)}/${L(s.c)}`, cancel: L(s.a) };
    if (s.t === 1) return { src: `(${P([s.k], [1, s.a])})/(${P([1, s.a], [1, -s.a])})`, ans: `${s.k}/${L(-s.a)}`, cancel: L(s.a) };
    // factors that differ in sign: (x^2 - a^2)/(a - x) = -(x + a)
    const A = Math.abs(s.a);
    return { src: `(${poly([1, 0, -A * A])})/(${A} - x)`, ans: `-(x + ${A})`, cancel: `(x − ${A})`, flip: true, A };
  },
  given(s) { return D(this.parts(s).src); },
  question: () => 'Simplify. Factor the top and the bottom, then cancel common factors.',
  input: () => ({ kind: 'expr', placeholder: 'e.g. (x + 2)/(x − 3)', vars: ['x'] }),
  steps(s) {
    const p = this.parts(s);
    if (p.flip) return [
      `Top: difference of squares, ${M(`(x - ${p.A})(x + ${p.A})`)}.`,
      `Bottom: ${p.A} − x = −(x − ${p.A}). The factors differ only in sign.`,
      `Cancel (x − ${p.A}) and keep the −1: ${M(p.ans)}.`,
    ];
    const top = s.t === 0 ? `${L(s.a)}${L(s.b)}` : `${s.k}${L(s.a)}`, bot = s.t === 0 ? `${L(s.a)}${L(s.c)}` : `${L(s.a)}${L(-s.a)}`;
    return [
      `Factor the top: ${M(top)}. Factor the bottom: ${M(bot)}.`,
      `Cancel the common <b>factor</b> ${M(p.cancel)} (only factors cancel, never single terms).`,
      `Answer: ${M(p.ans)}.`,
    ];
  },
  answer(s) { return M(this.parts(s).ans); },
  typed(s) { return this.parts(s).ans; },
  check(v, s) { const p = this.parts(s); return checkExpr(v, p.ans, { form: ['shorter', { cancel: [p.flip ? p.A : -s.a] }], original: p.src, vars: ['x'] }); },
};

// ---- multiply and divide ----
export const mulDiv = {
  id: 'muldiv', name: 'Multiplying and dividing fractions', short: 'Multiply & divide',
  variants: [{ label: 'Multiply', spec: { div: false } }, { label: 'Divide', spec: { div: true } }],
  random(rng, spec = {}) {
    const [a, b, c] = distinct(rng, 3, -5, 5);
    return { div: spec.div ?? rng.bool(), a, b, c, k: rng.pick([2, 3, 4, 6]), j: rng.pick([1, 2, 3]) };
  },
  parts(s) {
    // (x+a)(x+b) / (j(x+c))  ×  k(x+c) / (x+a)   =  k(x+b)/j
    const f1 = `(${P([1, s.a], [1, s.b])})/(${s.j === 1 ? L(s.c) : `${s.j}${L(s.c)}`})`;
    const f2 = `(${P([s.k], [1, s.c])})/${L(s.a)}`;
    const f2flip = `${L(s.a)}/(${P([s.k], [1, s.c])})`;
    const g = fr(s.k, s.j), c = g.n === 1 ? "" : g.n, ans = g.d === 1 ? `${c}${L(s.b)}` : `${c}${L(s.b)}/${g.d}`;
    return { src: s.div ? `${f1} / (${f2flip})` : `${f1} * ${f2}`, ans, g, f1, f2, f2flip };
  },
  given(s) { const p = this.parts(s); return `<span class="m big">${M(p.f1)} ${s.div ? '÷' : '×'} ${M(s.div ? p.f2flip : p.f2)}</span>`; },
  question: () => 'Simplify. Factor everything first, then cancel.',
  input: () => ({ kind: 'expr', placeholder: 'e.g. 3(x + 2)/2', vars: ['x'] }),
  steps(s) {
    const p = this.parts(s), out = [];
    if (s.div) out.push(`Dividing by a fraction is multiplying by its reciprocal: flip ${M(p.f2flip)} to ${M(p.f2)} and multiply.`);
    out.push(`Factor: ${M(`(${L(s.a)}${L(s.b)})/(${s.j === 1 ? L(s.c) : `${s.j}${L(s.c)}`})`)} × ${M(`${s.k}${L(s.c)}/${L(s.a)}`)}.`);
    out.push(`Cancel ${M(L(s.a))} and ${M(L(s.c))}${s.j > 1 && fr(s.k, s.j).d !== s.j ? `, and reduce ${s.k}/${s.j}` : ''}.`);
    out.push(`Answer: ${M(p.ans)}.`);
    return out;
  },
  answer(s) { return M(this.parts(s).ans); },
  typed(s) { return this.parts(s).ans; },
  check(v, s) { const p = this.parts(s); return checkExpr(v, p.ans, { form: ['shorter', { cancel: [-s.a, -s.c] }], original: p.src, vars: ['x'] }); },
};

// ---- add and subtract ----
export const addSub = {
  id: 'addsub', name: 'Adding and subtracting fractions', short: 'Add & subtract',
  variants: [{ label: 'Numbers', spec: { t: 0 } }, { label: 'Algebraic', spec: { t: 1 } }],
  random(rng, spec = {}) {
    const t = spec.t ?? rng.int(0, 1);
    if (t === 0) {
      const d1 = rng.pick([3, 4, 6, 8, 9, 10, 12]), d2 = rng.pick([2, 3, 4, 5, 6, 8, 15]);
      return { t, n1: pickNZ(rng, -7, 11), d1, n2: rng.int(1, 9), d2, minus: rng.bool(), n3: rng.int(1, 5), d3: rng.pick([2, 3, 6]) };
    }
    const [p, q] = [pickNZ(rng, -5, 5), pickNZ(rng, -5, 5)];
    return { t, a: pickNZ(rng, -5, 6), b: rng.int(1, 6), p, q: q === p ? p + 1 || 2 : q, minus: rng.bool() };
  },
  value(s) {
    const a = fr(s.n1, s.d1), b = fr(s.n2, s.d2), c = fr(s.n3, s.d3);
    return fadd(s.minus ? fsub(a, b) : fadd(a, b), c);
  },
  parts(s) {
    // a/(x+p) ± b/(x+q) = (a(x+q) ± b(x+p)) / ((x+p)(x+q))
    const k = s.minus ? -1 : 1, top = [s.a + k * s.b, s.a * s.q + k * s.b * s.p];
    return { src: `${s.a}/${L(s.p)} ${s.minus ? '-' : '+'} ${s.b}/${L(s.q)}`, ans: `(${poly(top)})/(${L(s.p)}${L(s.q)})`, top, k };
  },
  given(s) {
    if (s.t === 0) return D(`${s.n1}/${s.d1} ${s.minus ? '-' : '+'} ${s.n2}/${s.d2} + ${s.n3}/${s.d3}`);
    return D(this.parts(s).src);
  },
  question: s => (s.t === 0 ? 'Work it out by hand. Give the answer as a fraction in lowest terms.' : 'Combine into a single fraction.'),
  input: s => (s.t === 0 ? { kind: 'num', placeholder: 'e.g. 17/24' } : { kind: 'expr', placeholder: 'e.g. (5x + 3)/((x + 1)(x − 2))', vars: ['x'] }),
  steps(s) {
    if (s.t === 0) {
      const D3 = lcm(lcm(s.d1, s.d2), s.d3), v = this.value(s);
      return [
        `Lowest common denominator of ${s.d1}, ${s.d2} and ${s.d3}: <b>${D3}</b>.`,
        `Rewrite each: ${M(`${s.n1 * D3 / s.d1}/${D3}`)} ${s.minus ? '−' : '+'} ${M(`${s.n2 * D3 / s.d2}/${D3}`)} + ${M(`${s.n3 * D3 / s.d3}/${D3}`)}.`,
        `Add the tops: ${M(`${s.n1 * D3 / s.d1 + (s.minus ? -1 : 1) * s.n2 * D3 / s.d2 + s.n3 * D3 / s.d3}/${D3}`)}.`,
        `Lowest terms: <b>${M(ftxt(v))}</b>.`,
      ];
    }
    const p = this.parts(s);
    return [
      `The common denominator is ${M(`${L(s.p)}${L(s.q)}`)}.`,
      `Multiply each top by the factor it is missing: ${M(`${s.a}${L(s.q)}`)} ${s.minus ? '−' : '+'} ${M(`${s.b}${L(s.p)}`)}.`,
      `Expand and collect the top${s.minus ? ' (the minus changes both signs of the second bracket)' : ''}: ${M(poly(p.top))}.`,
      `Answer: ${M(p.ans)}.`,
    ];
  },
  answer(s) { return s.t === 0 ? M(ftxt(this.value(s))) : M(this.parts(s).ans); },
  typed(s) { return s.t === 0 ? ftxt(this.value(s)) : this.parts(s).ans; },
  check(v, s) {
    if (s.t === 0) {
      const r = checkNum(v, (x => x.n / x.d)(this.value(s)));
      if (r.ok && !/\//.test(String(v)) && this.value(s).d !== 1) return { ok: false, msg: 'Right value. Give it as a fraction, like 17/24.' };
      if (r.ok) { const mm = String(v).match(/(-?\d+)\s*\/\s*(\d+)/); if (mm && Math.abs(fr(+mm[1], +mm[2]).d) !== +mm[2]) return { ok: false, msg: 'Right value, but reduce it to lowest terms.' }; }
      return r;
    }
    return checkExpr(v, this.parts(s).ans, { form: 'single', vars: ['x'] });
  },
};

// ---- equations with fractions ----
export const fracEq = {
  id: 'fraceq', name: 'Equations with fractions', short: 'Fraction equations',
  variants: [{ label: 'Cross-multiply', spec: { t: 0 } }, { label: 'Extraneous check', spec: { t: 1 } }],
  random(rng, spec = {}) {
    const t = spec.t ?? rng.pick([0, 0, 1]);
    if (t === 0) {
      for (;;) {
        const a = rng.int(1, 7), b = rng.int(1, 7), p = pickNZ(rng, -6, 6), q = pickNZ(rng, -6, 6);
        if (a === b || p === q) continue;
        const x = fr(b * p - a * q, a - b);
        if (x.d <= 3 && x.n / x.d !== -p && x.n / x.d !== -q) return { t, a, b, p, q };
      }
    }
    return { t, k: rng.int(1, 6), c: rng.pick([2, 3, -2, 4]) };
  },
  solution(s) {
    if (s.t === 0) return fr(s.b * s.p - s.a * s.q, s.a - s.b);
    return null; // x = k makes a denominator 0: no solution
  },
  given(s) {
    if (s.t === 0) return `<span class="m big">${M(`${s.a}/${L(s.p)}`)} = ${M(`${s.b}/${L(s.q)}`)}</span>`;
    return `<span class="m big">${M(`x/(x - ${s.k})`)} = ${M(`${s.k}/(x - ${s.k})`)} ${s.c < 0 ? '−' : '+'} ${Math.abs(s.c)}</span>`;
  },
  question: () => 'Solve for <i>x</i>, and check the answer in the original equation. If there is no solution, type <b>none</b>.',
  input: () => ({ kind: 'num', placeholder: 'a number, or none', allowNone: true }),
  steps(s) {
    if (s.t === 0) {
      const x = this.solution(s);
      return [
        `Cross-multiply: ${M(`${s.a}${L(s.q)}`)} = ${M(`${s.b}${L(s.p)}`)}.`,
        `Expand: ${M(join([term(s.a, 'x'), term(s.a * s.q, 'x', 0)]))} = ${M(join([term(s.b, 'x'), term(s.b * s.p, 'x', 0)]))}.`,
        `Collect: ${M(term(s.a - s.b, 'x'))} = ${m(s.b * s.p - s.a * s.q)}, so x = <b>${M(ftxt(x))}</b>.`,
        `Check: x = ${M(ftxt(x))} doesn’t make any denominator zero, so it is a real solution.`,
      ];
    }
    return [
      `Multiply every term by the denominator (x − ${s.k}): x = ${s.k} ${s.c < 0 ? '−' : '+'} ${Math.abs(s.c)}(x − ${s.k}).`,
      `Expand and collect: x ${s.c < 0 ? '+' : '−'} ${Math.abs(s.c)}x = ${s.k} ${s.c < 0 ? '+' : '−'} ${Math.abs(s.c * s.k)}, so x = ${s.k}.`,
      `<b>Check:</b> x = ${s.k} makes x − ${s.k} = 0, and you can’t divide by zero. x = ${s.k} is an <b>extraneous</b> solution.`,
      'So the equation has <b>no solution</b>.',
    ];
  },
  answer(s) { const x = this.solution(s); return x ? M(ftxt(x)) : 'No solution'; },
  typed(s) { const x = this.solution(s); return x ? ftxt(x) : 'none'; },
  check(v, s) {
    const x = this.solution(s), none = /^\s*(none|no\s*solution|no|ø|∅|\{\s*\})\s*$/i.test(String(v));
    if (!x) {
      if (none) return { ok: true };
      if (Math.abs(Number(String(v).replace(/[−–]/g, '-')) - s.k) < 1e-9) return { ok: false, msg: `Check it: x = ${s.k} makes a denominator zero.` };
      return { ok: false };
    }
    if (none) return { ok: false, msg: 'This one does have a solution.' };
    return checkNum(v, x.n / x.d);
  },
};

export const FRACTION_DRILLS = [simplify, mulDiv, addSub, fracEq];
