// util.js - shared pieces for the problem generators: typeset math, and answer checkers that explain what's wrong.
import { tex, sameValue, numberOf, isFactored, isExpanded, hasNegExp, isSingleFraction, radicalsSimplified, size, parse } from '../core/expr.js';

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

// Expression answer: same value as `target`, plus an optional form rule. Messages say what to fix.
export function checkExpr(input, target, { form, names, original, vars } = {}) {
  const r = sameValue(input, target, { names, vars });
  if (r.parseError) return { ok: false, msg: r.msg, parseOnly: true };
  if (!r.ok) return { ok: false, msg: r.msg };
  const t = r.tree;
  const forms = [].concat(form || []);
  for (const f of forms) {
    if (f === 'factored' && !isFactored(t)) return { ok: false, msg: 'Right value, but it isn’t factored. Write it as a product, like (x + 2)(x − 5).' };
    if (f === 'expanded' && !isExpanded(t)) return { ok: false, msg: 'Right value, but multiply out the brackets.' };
    if (f === 'noBrackets' && hasBracketedSum(t)) return { ok: false, msg: 'Right value, but remove every grouping symbol and collect like terms.' };
    if (f === 'posExp' && hasNegExp(t)) return { ok: false, msg: 'Right value, but write it with positive exponents only (x⁻² → 1/x²).' };
    if (f === 'single' && !isSingleFraction(t)) return { ok: false, msg: 'Right value, but combine it into one fraction over a common denominator.' };
    if (f === 'radical' && !radicalsSimplified(t)) return { ok: false, msg: 'Right value, but take every perfect square out of the root (√72 = 6√2).' };
    if (f === 'radical3' && !radicalsSimplified(t, 'cbrt')) return { ok: false, msg: 'Right value, but take every perfect cube out of the root.' };
    if (f === 'shorter' && original) {
      let o; try { o = parse(original, { names }); } catch { o = null; }
      if (o && size(t) >= size(o)) return { ok: false, msg: 'Right value, but it isn’t simplified yet. Cancel the common factors.' };
    }
  }
  return { ok: true };
}

// Number answer: exact fractions or decimals. `tol` is the allowed error for decimals (default: tiny).
export function checkNum(input, value, { tol = 1e-9, places } = {}) {
  const raw = String(input ?? '').trim();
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
