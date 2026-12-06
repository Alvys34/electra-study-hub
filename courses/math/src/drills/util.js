// util.js - shared pieces for the problem generators: typeset math, and answer checkers that explain what's wrong.
import { tex, sameValue, numberOf, isFactored, isExpanded, hasNegExp, isSingleFraction, radicalsSimplified, size, parse, evaluate, varsOf } from '../core/expr.js';

// Inline math from text in the typing syntax: M('2x^2 - 3') -> typeset HTML.
export const M = (src, opts) => `<span class="m">${tex(src, opts)}</span>`;
// Display math, centred and large, for the "given" line of a problem.
export const D = (src, opts) => `<span class="m big">${tex(src, opts)}</span>`;

const strip = n => (n.t === 'paren' ? strip(n.a) : n);
const hasBracketedSum = n => {
  let found = false;
  const walk = k => { if (k.t === 'paren' && ['add', 'sub'].includes(strip(k.a).t)) found = true; if (k.a) walk(k.a); if (k.b) walk(k.b); };
  walk(n);
  return found;
};

// ---- "fully factored": every factor is primitive (no number left to take out) and can't be split again ----
const flatten = n => {
  if (n.t === 'neg') return flatten(n.a);
  if (n.t === 'mul') return [...flatten(n.a), ...flatten(n.b)];
  if (n.t === 'pow') return flatten(n.a);
  if (n.t === 'paren') return ['add', 'sub'].includes(strip(n.a).t) ? [strip(n.a)] : flatten(n.a);
  return [n];
};
// Integer coefficients of a polynomial in x (highest first), or null if it isn't one of degree ≤ 4.
function coeffsOf(n) {
  const N = 5, xs = [0, 1, 2, 3, 4], ys = xs.map(x => evaluate(n, { x }));
  if (ys.some(y => !Number.isFinite(y))) return null;
  const A = xs.map((x, i) => [...Array.from({ length: N }, (_, j) => x ** (N - 1 - j)), ys[i]]);
  for (let c = 0; c < N; c++) {
    const piv = A.slice(c).reduce((b, r, i) => (Math.abs(r[c]) > Math.abs(A[b][c]) ? i + c : b), c);
    [A[c], A[piv]] = [A[piv], A[c]];
    for (let r = 0; r < N; r++) if (r !== c) { const f = A[r][c] / A[c][c]; for (let k = c; k <= N; k++) A[r][k] -= f * A[c][k]; }
  }
  const cs = A.map((r, i) => r[N] / r[i]).map(v => Math.round(v * 1e6) / 1e6);
  if (cs.some(v => Math.abs(v - Math.round(v)) > 1e-6)) return null;
  const out = cs.map(Math.round);
  if (Math.abs(out.reduce((acc, c) => acc * 7 + c, 0) - evaluate(n, { x: 7 })) > 1e-6) return null;
  while (out.length > 1 && out[0] === 0) out.shift();
  return out;
}
const gcdN = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
const val = (cs, x) => cs.reduce((acc, c) => acc * x + c, 0);
function hasRationalRoot(cs) {
  const lead = Math.abs(cs[0]), last = Math.abs(cs[cs.length - 1]);
  if (last === 0) return true;
  for (let p = 1; p <= last; p++) if (last % p === 0) for (let q = 1; q <= lead; q++) if (lead % q === 0)
    for (const r of [p / q, -p / q]) if (Math.abs(val(cs, r)) < 1e-9) return true;
  return false;
}
function factorIssue(tree) {
  for (const f of flatten(tree)) {
    if (!varsOf(f).size) continue;
    const cs = coeffsOf(f);
    if (!cs || cs.length < 2) continue;
    const g = cs.reduce(gcdN, 0);
    if (cs.length > 2 && g > 1) return `Right value, but ${g} still divides every term of one bracket. Take it out as a common factor.`;
    if (cs.length === 2 && g > 1 && cs.every(c => c !== 0)) return `Right value, but ${g} still divides every term of one bracket. Take it out as a common factor.`;
    if (cs.length === 3) { const D = cs[1] ** 2 - 4 * cs[0] * cs[2]; if (D >= 0 && Math.round(Math.sqrt(D)) ** 2 === D) return 'Right value, but one bracket can still be factored. Keep going until no bracket factors.'; }
    if (cs.length === 4 && hasRationalRoot(cs)) return 'Right value, but one bracket can still be factored. Keep going until no bracket factors.';
  }
  return null;
}

// Expression answer: same value as `target`, plus an optional form rule. Messages say what to fix.
export function checkExpr(input, target, { form, names, original, vars } = {}) {
  const r = sameValue(input, target, { names, vars });
  if (r.parseError) return { ok: false, msg: r.msg, parseOnly: true };
  if (!r.ok) return { ok: false, msg: r.msg };
  const t = r.tree;
  const forms = [].concat(form || []);
  for (const f of forms) {
    if (f === 'factored' && !isFactored(t)) return { ok: false, msg: 'Right value, but it isn’t factored. Write it as a product, like (x + 2)(x − 5).' };
    if (f === 'factored') { const issue = factorIssue(t); if (issue) return { ok: false, msg: issue }; }
    if (f === 'expanded' && !isExpanded(t)) return { ok: false, msg: 'Right value, but it isn’t simplified yet: work the brackets out (multiply or divide every term).' };
    if (f === 'noBrackets' && hasBracketedSum(t)) return { ok: false, msg: 'Right value, but remove every grouping symbol and collect like terms.' };
    if (f === 'posExp' && hasNegExp(t)) return { ok: false, msg: 'Right value, but write it with positive exponents only (x⁻² → 1/x²).' };
    if (f === 'single' && !isSingleFraction(t)) return { ok: false, msg: 'Right value, but combine it into one fraction over a common denominator.' };
    if (f === 'radical' && !radicalsSimplified(t)) return { ok: false, msg: 'Right value, but take every perfect square out of the root (√72 = 6√2).' };
    if (f === 'radical3' && !radicalsSimplified(t, 'cbrt')) return { ok: false, msg: 'Right value, but take every perfect cube out of the root.' };
    if (f.cancel) { // a factor that should have been cancelled makes the answer 0/0 at its root
      for (const x of f.cancel) { let y; try { y = evaluate(t, { x }); } catch { y = 0; } if (!Number.isFinite(y)) return { ok: false, msg: 'Right value, but a common factor is still there. Cancel it from the top and the bottom.' }; }
    }
    if (f === 'shorter' && original) {
      let o; try { o = parse(original, { names }); } catch { o = null; }
      if (o && size(t) >= size(o)) return { ok: false, msg: 'Right value, but it isn’t simplified yet. Cancel the common factors.' };
    }
  }
  return { ok: true };
}

// Number answer: exact fractions or decimals. `tol` is the allowed error for decimals (default: tiny).
export function checkNum(input, value, { tol = 1e-9, places } = {}) {
  const raw = String(input ?? '').trim().replace(/(\d)[\s\u202f\u00a0]+(?=\d{3}(?!\d))/g, '$1');
  if (!raw) return { ok: false, parseOnly: true, msg: 'Type a number first.' };
  const x = numberOf(raw);
  if (Number.isNaN(x)) return { ok: false, parseOnly: true, msg: 'That isn’t a number I can read. Use digits, a minus sign, a decimal point or a fraction like −7/3.' };
  if (Math.abs(x - value) <= tol * Math.max(1, Math.abs(value))) return { ok: true };
  if (places != null && Math.abs(x - value) <= 0.5 * 10 ** -places + 1e-12) return { ok: true };
  if (!Number.isInteger(value) && Math.abs(x - value) < 0.006 * Math.max(1, Math.abs(value)) && /\./.test(raw)) return { ok: false, msg: 'Close, but rounded. Give the exact value as a fraction.' };
  if (Math.abs(x + value) <= 1e-9 * Math.max(1, Math.abs(value)) && value !== 0) return { ok: false, msg: 'Check the sign.' };
  return { ok: false };
}

export const shuffle = (rng, list) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng.next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

// Multiple choice built from a right answer and distractors (deduplicated). Stores the order in the spec.
export function choices(rng, right, wrong) {
  const opts = [right, ...wrong.filter((w, i) => w !== right && wrong.indexOf(w) === i)].slice(0, 4);
  const order = shuffle(rng, opts);
  return { options: order, correct: order.indexOf(right) };
}

export const pickNZ = (rng, lo, hi) => { let v; do v = rng.int(lo, hi); while (v === 0); return v; };
