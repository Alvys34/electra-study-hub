// exponents.js - Module 2 (sections 1.4 to 1.6): laws of exponents, zero and negative exponents,
// scientific notation, and roots.
import { M, D, checkExpr, checkNum, pickNZ } from './util.js';
import { fr, ftxt, m, neg, roundSig } from '../core/num.js';
import { numberOf } from '../core/expr.js';

// ---- laws of exponents on monomials in x and y ----
const ex = (v, p) => (p === 0 ? '' : p === 1 ? v : p < 0 ? `${v}^(${p})` : `${v}^${p}`);
const mono = (k, a, b) => {
  const body = ex('x', a) + ex('y', b);
  if (!body) return `${k}`;
  return (k === 1 ? '' : k === -1 ? '-' : `${k}`) + body;
};
// Answer with positive exponents only: 3x^2/(4y^5).
function posForm(c, a, b) {
  const top = [], bot = [];
  if (a > 0) top.push(ex('x', a)); if (a < 0) bot.push(ex('x', -a));
  if (b > 0) top.push(ex('y', b)); if (b < 0) bot.push(ex('y', -b));
  const sign = c.n < 0 ? '-' : '', n = Math.abs(c.n);
  const T = (n === 1 && top.length ? '' : `${n}`) + top.join(''), B = (c.d === 1 ? '' : `${c.d}`) + bot.join('');
  if (!B) return sign + (T || '1');
  const Bp = /^\d+$/.test(B) || (bot.length === 1 && c.d === 1) ? B : `(${B})`;
  return `${sign}${T || '1'}/${Bp}`;
}

export const laws = {
  id: 'laws', name: 'Laws of exponents', short: 'Exponent laws',
  variants: [{ label: 'Power of a product', spec: { t: 0 } }, { label: 'Multiply and divide', spec: { t: 1 } }],
  random(rng, spec = {}) {
    const t = spec.t ?? rng.int(0, 1);
    if (t === 0) {
      const k = rng.pick([1, 2, 3, -2, -1]), n = rng.pick([2, 3, -1, -2]);
      let a, b; do { a = rng.int(-3, 4); b = rng.int(-3, 3); } while (a === 0 && b === 0);
      return { t, k, a, b, n };
    }
    const k1 = rng.int(2, 8), k2 = pickNZ(rng, -5, 6), k3 = rng.pick([2, 3, 4, 6]);
    const e = [rng.int(-2, 5), rng.int(-3, 3), rng.int(-2, 4), rng.int(-2, 3), rng.int(-1, 5), rng.int(-2, 4)];
    return { t, k: [k1, k2, k3], e };
  },
  parts(s) {
    if (s.t === 0) {
      const c = s.n > 0 ? fr(s.k ** s.n) : fr(1, s.k ** -s.n);
      return { src: `(${mono(s.k, s.a, s.b)})^${s.n < 0 ? `(${s.n})` : s.n}`, c, a: s.a * s.n, b: s.b * s.n };
    }
    const [k1, k2, k3] = s.k, [a1, b1, a2, b2, a3, b3] = s.e;
    return {
      src: `(${mono(k1, a1, b1)})(${mono(k2, a2, b2)})/(${mono(k3, a3, b3)})`,
      c: fr(k1 * k2, k3), a: a1 + a2 - a3, b: b1 + b2 - b3,
    };
  },
  given(s) { return D(this.parts(s).src); },
  question: () => 'Simplify. Write the answer with <b>positive exponents only</b>.',
  input: () => ({ kind: 'expr', placeholder: 'e.g. 3x^2/(4y^5)', vars: ['x', 'y'] }),
  steps(s) {
    const p = this.parts(s), ans = posForm(p.c, p.a, p.b);
    if (s.t === 0) {
      return [
        `<b>Power of a product</b> (ab)<sup>n</sup> = a<sup>n</sup>b<sup>n</sup>: raise every factor to the power ${m(s.n)}.`,
        `Coefficient: ${neg(s.k)}<sup>${m(s.n)}</sup> = ${M(ftxt(p.c))}. ${s.n < 0 ? 'A negative exponent means one over the positive power.' : ''}`,
        `<b>Power of a power</b> (a<sup>m</sup>)<sup>n</sup> = a<sup>mn</sup>: x gets ${m(s.a)} × ${m(s.n)} = ${m(p.a)}, y gets ${m(s.b)} × ${m(s.n)} = ${m(p.b)}.`,
        `Move every negative exponent across the fraction line and make it positive: ${M(ans)}.`,
      ];
    }
    const [k1, k2, k3] = s.k, [a1, b1, a2, b2, a3, b3] = s.e;
    return [
      `<b>Coefficients:</b> ${k1} × ${neg(k2)} ÷ ${k3} = ${M(ftxt(p.c))}.`,
      `<b>Multiply, add exponents:</b> x<sup>${m(a1)}</sup>·x<sup>${m(a2)}</sup> = x<sup>${m(a1 + a2)}</sup>, y<sup>${m(b1)}</sup>·y<sup>${m(b2)}</sup> = y<sup>${m(b1 + b2)}</sup>.`,
      `<b>Divide, subtract exponents:</b> x<sup>${m(a1 + a2)} − ${a3 < 0 ? `(${m(a3)})` : a3}</sup> = x<sup>${m(p.a)}</sup>, y<sup>${m(b1 + b2)} − ${b3 < 0 ? `(${m(b3)})` : b3}</sup> = y<sup>${m(p.b)}</sup>.`,
      `Anything to the power 0 is 1. Negative exponents move to the denominator: ${M(ans)}.`,
    ];
  },
  answer(s) { const p = this.parts(s); return M(posForm(p.c, p.a, p.b)); },
  typed(s) { const p = this.parts(s); return posForm(p.c, p.a, p.b); },
  check(v, s) { const p = this.parts(s); return checkExpr(v, posForm(p.c, p.a, p.b), { form: 'posExp', vars: ['x', 'y'] }); },
};

// ---- zero and negative exponents, by hand ----
const ZN = [
  rng => { const a = rng.int(2, 9), b = rng.int(2, 5); return [`${a}^0 + ${b}^(-1)`, `${a}⁰ = 1 (anything but 0 to the power 0 is 1).|${b}⁻¹ = 1/${b}.|Add: 1 + 1/${b}.`]; },
  rng => { const a = rng.int(2, 4), n = rng.int(2, 3); return [`(-${a})^(-${n})`, `A negative exponent flips it: (−${a})⁻${n === 2 ? '²' : '³'} = 1/(−${a})${n === 2 ? '²' : '³'}.|(−${a})${n === 2 ? '²' : '³'} = ${(-a) ** n}: an ${n === 2 ? 'even power is positive' : 'odd power keeps the minus'}.`]; },
  rng => { const p = rng.int(2, 5), q = rng.int(2, 7); if (p === q) return null; return [`(${p}/${q})^(-2)`, `Flip the fraction to make the exponent positive: (${p}/${q})⁻² = (${q}/${p})².|Square top and bottom: ${q * q}/${p * p}.`]; },
  rng => { const a = rng.int(2, 6); return [`-${a}^2 + (-${a})^2`, `−${a}² means −(${a}²) = −${a * a}: the exponent only touches the ${a}.|(−${a})² = ${a * a}: the bracket squares the minus too.|Add: −${a * a} + ${a * a}.`]; },
  rng => { const a = rng.int(2, 3), b = rng.pick([2, 4]); return [`${a}^(-2) + ${b}^(-1)`, `${a}⁻² = 1/${a * a} and ${b}⁻¹ = 1/${b}.|Common denominator, then add.`]; },
  rng => { const a = rng.int(2, 5), b = rng.int(2, 5); if (a === b) return null; return [`(${a}^(-1) - ${b}^(-1))^(-1)`, `Inside first: 1/${a} − 1/${b} = (${b} − ${a})/${a * b} = ${ftxt(fr(b - a, a * b)).replace('-', '−')}.|The outer −1 power flips it: ${ftxt(fr(a * b, b - a)).replace('-', '−')}.`]; },
];
function fracTxt(v) {
  for (let d = 1; d <= 2000; d++) { const n = Math.round(v * d); if (Math.abs(n / d - v) < 1e-9) return ftxt(fr(n, d)); }
  return String(v);
}

export const zeroNeg = {
  id: 'zeroneg', name: 'Zero and negative exponents', short: 'Zero & negative',
  random(rng) { for (;;) { const t = rng.int(0, ZN.length - 1), r = ZN[t](rng); if (r) return { src: r[0], why: r[1] }; } },
  given: s => D(s.src),
  question: () => 'Evaluate without a calculator. Give an exact answer (a whole number or a fraction).',
  input: () => ({ kind: 'num', placeholder: 'e.g. 9/4' }),
  steps: s => [...s.why.split('|'), `Answer: ${M(fracTxt(numberOf(s.src)))}.`],
  answer: s => M(fracTxt(numberOf(s.src))),
  typed: s => fracTxt(numberOf(s.src)),
  check: (v, s) => checkNum(v, numberOf(s.src)),
};

// ---- scientific notation: digits + power of ten, written without float noise ----
function plain(digits, exp) { // digits "352", exp = power of the first digit: 352, 2 -> "352"; 352, -3 -> "0.00352"
  const d = digits.replace(/^0+/, '');
  if (exp >= d.length - 1) return d + '0'.repeat(exp - d.length + 1);
  if (exp >= 0) return `${d.slice(0, exp + 1)}.${d.slice(exp + 1)}`;
  return `0.${'0'.repeat(-exp - 1)}${d}`;
}
const group = s => { const [i, f] = s.split('.'); return i.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + (f ? `.${f}` : ''); };
const mant = d => (d.length > 1 ? `${d[0]}.${d.slice(1)}` : d);
const sup = n => String(n).replace('-', '−');

export const sci = {
  id: 'sci', name: 'Scientific notation', short: 'Scientific notation',
  variants: [
    { label: 'Number → scientific', spec: { kind: 'to' } },
    { label: 'Scientific → number', spec: { kind: 'from' } },
    { label: 'Multiply and divide', spec: { kind: 'calc' } },
  ],
  random(rng, spec = {}) {
    const kind = spec.kind || rng.pick(['to', 'from', 'calc']);
    if (kind === 'calc') {
      const a = rng.int(11, 95) / 10, b = rng.pick([2, 3, 4, 5, 1.5, 2.5]), p = rng.int(-6, 8), q = rng.int(-5, 6), op = rng.pick(['*', '/']);
      return { kind, a, b, p, q, op };
    }
    let digits; do digits = String(rng.int(1, 9)) + String(rng.int(0, 999)).padStart(rng.int(1, 3), '0').replace(/0+$/, ''); while (!digits);
    return { kind, digits, exp: rng.pick([rng.int(3, 9), rng.int(-7, -2)]) };
  },
  value(s) {
    if (s.kind !== 'calc') return Number(plain(s.digits, s.exp));
    const A = s.a * 10 ** s.p, B = s.b * 10 ** s.q;
    return s.op === '*' ? A * B : A / B;
  },
  norm(s) { // mantissa (1 ≤ m < 10) and exponent of the result
    if (s.kind !== 'calc') return { mt: Number(mant(s.digits)), e: s.exp };
    let mt = s.op === '*' ? s.a * s.b : s.a / s.b, e = s.op === '*' ? s.p + s.q : s.p - s.q;
    while (mt >= 10) { mt /= 10; e++; }
    while (mt < 1) { mt *= 10; e--; }
    mt = +mt.toPrecision(12);
    let m3 = roundSig(mt, 3), e3 = e;
    if (m3 >= 10) { m3 /= 10; e3++; }
    return { mt, e, m3, e3 };
  },
  given(s) {
    if (s.kind === 'to') return `<span class="m big">${group(plain(s.digits, s.exp))}</span>`;
    if (s.kind === 'from') return `<span class="m big">${mant(s.digits)} × 10<sup>${sup(s.exp)}</sup></span>`;
    return `<span class="m big">(${s.a} × 10<sup>${sup(s.p)}</sup>) ${s.op === '*' ? '×' : '÷'} (${s.b} × 10<sup>${sup(s.q)}</sup>)</span>`;
  },
  question(s) {
    if (s.kind === 'to') return 'Write this number in scientific notation.';
    if (s.kind === 'from') return 'Write this as an ordinary number.';
    return 'Work it out and give the answer in scientific notation (round the first number to 3 significant digits if needed).';
  },
  input(s) {
    if (s.kind === 'from') return { kind: 'num', placeholder: 'e.g. 0.000352' };
    return { kind: 'fields', fields: [{ name: 'mt', type: 'num', placeholder: 'e.g. 3.52', post: '× 10' }, { name: 'e', type: 'num', placeholder: 'e.g. −4', sup: true, short: true }] };
  },
  steps(s) {
    const { mt, e } = this.norm(s);
    if (s.kind === 'to') {
      const p = plain(s.digits, s.exp);
      return [
        'Scientific notation is P × 10<sup>k</sup> with 1 ≤ P &lt; 10: one non-zero digit before the decimal point.',
        `Move the decimal point to just after the first non-zero digit: ${mant(s.digits)}.`,
        e > 0 ? `It moved ${e} places to the <b>left</b>, so the number was big: the exponent is <b>+${e}</b>.` : `It moved ${-e} places to the <b>right</b>, so the number was small: the exponent is <b>${sup(e)}</b>.`,
        `${group(p)} = ${mant(s.digits)} × 10<sup>${sup(e)}</sup>.`,
      ];
    }
    if (s.kind === 'from') {
      return [
        e > 0 ? `A positive exponent ${e} makes it bigger: move the decimal point ${e} places to the <b>right</b>, adding zeros.` : `A negative exponent ${sup(e)} makes it smaller: move the decimal point ${-e} places to the <b>left</b>, adding zeros.`,
        `${mant(s.digits)} × 10<sup>${sup(e)}</sup> = <b>${group(plain(s.digits, s.exp))}</b>.`,
      ];
    }
    const raw = s.op === '*' ? s.a * s.b : s.a / s.b, re = s.op === '*' ? s.p + s.q : s.p - s.q;
    return [
      s.op === '*' ? `Multiply the numbers: ${s.a} × ${s.b} = ${+raw.toFixed(6)}. Add the exponents: ${sup(s.p)} + ${s.q < 0 ? `(${sup(s.q)})` : s.q} = ${sup(re)}.`
        : `Divide the numbers: ${s.a} ÷ ${s.b} = ${+raw.toFixed(6)}. Subtract the exponents: ${sup(s.p)} − ${s.q < 0 ? `(${sup(s.q)})` : s.q} = ${sup(re)}.`,
      raw >= 10 ? `${+raw.toFixed(6)} is 10 or more, so move the point one place left and add 1 to the exponent.` : raw < 1 ? `${+raw.toFixed(6)} is less than 1, so move the point one place right and take 1 off the exponent.` : 'The number is already between 1 and 10.',
      `Answer: <b>${this.norm(s).m3} × 10<sup>${sup(this.norm(s).e3)}</sup></b>.`,
    ];
  },
  answer(s) {
    if (s.kind === 'from') return group(plain(s.digits, s.exp));
    const { e, m3, e3 } = this.norm(s);
    return s.kind === 'calc' ? `${m3} × 10<sup>${sup(e3)}</sup>` : `${mant(s.digits)} × 10<sup>${sup(e)}</sup>`;
  },
  typed(s) {
    if (s.kind === 'from') return plain(s.digits, s.exp);
    const { mt, e } = this.norm(s);
    const n = this.norm(s);
    return s.kind === 'calc' ? { mt: String(n.m3), e: String(n.e3) } : { mt: mant(s.digits), e: String(e) };
  },
  check(v, s) {
    if (s.kind === 'from') return checkNum(v, this.value(s), { tol: 1e-12 });
    const { mt, e } = this.norm(s), a = numberOf(v.mt), b = numberOf(v.e);
    if (Number.isNaN(a) || Number.isNaN(b)) return { ok: false, parseOnly: true, msg: 'Fill in both boxes: the number and the power of ten.' };
    if (!Number.isInteger(b)) return { ok: false, msg: 'The power of ten is a whole number.' };
    // to: exact. calc: the exact value, or the mantissa rounded to 3 significant digits.
    const n = this.norm(s), eq = (x, y) => Math.abs(x - y) <= 1e-9 * Math.abs(y);
    const val = a * 10 ** b, same = eq(val, mt * 10 ** e) || (s.kind === 'calc' && eq(val, n.m3 * 10 ** n.e3));
    if (same && (a < 1 || a >= 10)) return { ok: false, msg: 'Right value, but the first number must be at least 1 and less than 10.' };
    if (!same && (eq(a, mt) || eq(a, n.m3 ?? mt)) && b === -e && e !== 0) return { ok: false, msg: 'Check the sign of the exponent.' };
    return same;
  },
};

// ---- roots and radicals ----
const SQF = [2, 3, 5, 6, 7, 10, 11];
export const roots = {
  id: 'roots', name: 'Roots and radicals', short: 'Roots',
  variants: [{ label: 'Simplify √', spec: { kind: 'simp' } }, { label: 'Evaluate', spec: { kind: 'eval' } }],
  random(rng, spec = {}) {
    const kind = spec.kind || rng.pick(['simp', 'simp', 'eval']);
    if (kind === 'simp') return { kind, k: rng.int(2, 9), r: rng.pick(SQF) };
    const t = rng.int(0, 2);
    if (t === 0) { const [a, b, c] = rng.pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15]]); return { kind, t, a, b, c }; }
    if (t === 1) { const a = rng.int(2, 5); return { kind, t, a }; }
    const a = rng.int(2, 9), b = rng.int(2, 4); return { kind, t, a, b };
  },
  src(s) {
    if (s.kind === 'simp') return `√${s.k * s.k * s.r}`;
    if (s.t === 0) return `√(${s.a}^2 + ${s.b}^2)`;
    if (s.t === 1) return `∛(-${s.a ** 3})`;
    return `√${s.a * s.a} * √${s.b * s.b}`.replace('*', '·');
  },
  given(s) { return D(this.src(s)); },
  question: s => (s.kind === 'simp' ? 'Simplify: take the largest perfect square out of the root. Type √ as sqrt or use the √ key.' : 'Evaluate by hand.'),
  input: s => (s.kind === 'simp' ? { kind: 'expr', placeholder: 'e.g. 6√2', vars: [] } : { kind: 'num', placeholder: 'e.g. 13' }),
  steps(s) {
    if (s.kind === 'simp') {
      const n = s.k * s.k * s.r;
      return [`Find the largest perfect square that divides ${n}: ${s.k * s.k} (= ${s.k}²).`, `√${n} = √(${s.k * s.k} · ${s.r}) = √${s.k * s.k} · √${s.r}.`, `√${s.k * s.k} = ${s.k}, so the answer is <b>${s.k}√${s.r}</b>.`];
    }
    if (s.t === 0) return [`Under the root first: ${s.a}² + ${s.b}² = ${s.a * s.a} + ${s.b * s.b} = ${s.c * s.c}.`, `√${s.c * s.c} = <b>${s.c}</b>.`, `Watch out: √(a² + b²) is <b>not</b> a + b (${s.a} + ${s.b} = ${s.a + s.b}).`];
    if (s.t === 1) return [`Which number times itself three times gives −${s.a ** 3}?`, `(−${s.a})³ = −${s.a ** 3}, so the cube root is <b>−${s.a}</b>. Odd roots of negative numbers are real.`];
    return [`√${s.a * s.a} = ${s.a} and √${s.b * s.b} = ${s.b}.`, `Multiply: ${s.a} × ${s.b} = <b>${s.a * s.b}</b>.`];
  },
  answer(s) {
    if (s.kind === 'simp') return M(`${s.k}√${s.r}`);
    return m([s.c, -s.a, s.a * s.b][s.t]);
  },
  typed(s) { return s.kind === 'simp' ? `${s.k}√${s.r}` : String([s.c, -s.a, s.a * s.b][s.t]); },
  check(v, s) {
    if (s.kind === 'simp') {
      const r = checkExpr(v, `${s.k}*sqrt(${s.r})`, { form: 'radical', vars: [] });
      if (r.ok && !/√|sqrt/i.test(String(v))) return { ok: false, msg: 'Right value, but keep the exact root: write it like 6√2, not as a decimal.' };
      return r;
    }
    return checkNum(v, [s.c, -s.a, s.a * s.b][s.t]);
  },
};

export const EXPONENT_DRILLS = [laws, zeroNeg, sci, roots];
