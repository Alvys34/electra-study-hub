// handmath.js - number helpers for the lab-test prep: rounding to what a person writes down, and short
// "how you'd do it on paper" explanations for division, multiplication and product-over-sum.
// Pure functions (no DOM), so the node tests can check every worked step.

/** Round to n significant figures (as a number). */
export function sig(x, n = 3) {
  if (!Number.isFinite(x) || x === 0) return x;
  const p = Math.floor(Math.log10(Math.abs(x)));
  const f = 10 ** (n - 1 - p);
  return Math.round(x * f + (x > 0 ? 1e-9 : -1e-9)) / f;
}

/** Clean a float (kill 0.30000000000000004) without rounding real digits. */
export const tidy = x => (Number.isFinite(x) ? Number(x.toPrecision(12)) : x);

/** Display a number with at most n significant figures, trailing zeros removed, proper minus sign. */
export function show(x, n = 3) {
  if (x == null || !Number.isFinite(x)) return '—';
  if (Math.abs(x) < 1e-9) return '0';
  const v = tidy(sig(tidy(x), n));
  let s = String(v);
  if (/e/.test(s)) s = v.toFixed(Math.max(0, n - 1 - Math.floor(Math.log10(Math.abs(v)))));
  return s.replace(/^-/, '−');
}

/** True if showing x to n s.f. hides digits (so the shown value is rounded). */
export const isRounded = (x, n = 3) => Math.abs(tidy(sig(x, n)) - tidy(x)) > Math.abs(x) * 1e-9;

/** "=" if exact at n s.f., otherwise "≈". */
export const eqs = (x, n = 3) => (isRounded(x, n) ? '≈' : '=');

/** Number of decimals a value needs (max 6). */
export function decimals(x) {
  const t = tidy(x);
  for (let d = 0; d <= 6; d++) if (Math.abs(Math.round(t * 10 ** d) - t * 10 ** d) < 1e-6) return d;
  return 7;
}

/** Significant digits of an exact value (e.g. 1.51 -> 3, 2000 -> 1). */
export function sigDigits(x) {
  if (!x) return 1;
  let s = String(tidy(Math.abs(x))).replace('.', '').replace(/^0+/, '').replace(/0+$/, '');
  return Math.max(1, s.length);
}

/** Leading "chunk" of q: its first significant digit at its own place value (5.45 -> 5, 0.255 -> 0.2). */
function leadChunk(q) {
  const p = Math.floor(Math.log10(Math.abs(q)));
  const unit = 10 ** p;
  return tidy(Math.floor(tidy(q / unit)) * unit);
}

/**
 * a ÷ b worked by hand to 3 s.f.: "2.2 × 5 = 11, leaves 1. 2.2 × 0.45 ≈ 1. So 12 ÷ 2.2 ≈ 5.45."
 * Returns { q (3 s.f.), exact (bool), text }.
 */
export function divWork(a, b, unit = '') {
  const u = unit ? ` ${unit}` : '';
  const qx = a / b, q = tidy(sig(qx, 3));
  const exact = !isRounded(qx, 3);
  const A = show(a, 4), B = show(b, 4);
  if (Math.abs(Math.log10(Math.abs(b)) % 1) < 1e-9) return { q, exact, text: `${b === 1 ? 'Dividing by 1 changes nothing' : 'Dividing by ' + B + ' just moves the point'}: ${A} ÷ ${B} ${exact ? '=' : '≈'} <b>${show(q)}${u}</b>.` };
  if (sigDigits(q) <= 1 || Number.isInteger(tidy(qx)) && qx < 1000) {
    return { q, exact, text: `${B} × ${show(q, 4)} = ${show(tidy(b * q), 4)}, so ${A} ÷ ${B} ${exact ? '=' : '≈'} <b>${show(q)}${u}</b>.` };
  }
  const c1 = leadChunk(q), p1 = tidy(b * c1), rem = tidy(a - p1);
  const c2 = tidy(q - c1), p2 = tidy(b * c2);
  const remTxt = show(rem, 3);
  const second = Math.abs(p2 - rem) < 1e-9 * Math.max(1, Math.abs(rem)) ? `${B} × ${show(c2, 3)} = ${remTxt}` : `${B} × ${show(c2, 3)} ≈ ${remTxt}`;
  return {
    q, exact,
    text: `Ask “${B} × what = ${A}?” ${B} × ${show(c1, 3)} = ${show(p1, 4)}, leaving ${remTxt}. ${second}. So ${A} ÷ ${B} ${exact ? '=' : '≈'} ${show(c1, 3)} + ${show(c2, 3)} = <b>${show(q)}${u}</b>.`,
  };
}

/** a × b by splitting b into its digits: "4.7 × 2.2 = 4.7 × 2 + 4.7 × 0.2 = 9.4 + 0.94 = 10.34". */
export function mulWork(a, b, unit = '') {
  const r = tidy(a * b), u = unit ? ` ${unit}` : '';
  const A = show(a, 4), B = show(b, 4);
  const pow10 = v => Math.abs(Math.log10(Math.abs(v)) % 1) < 1e-9;
  if (pow10(a) || pow10(b)) return { r, text: `${A} × ${B} = <b>${show(r, 4)}${u}</b>${pow10(a) && pow10(b) || a === 1 || b === 1 ? '' : ' (×10, ×100… just move the point)'}.` };
  // split the factor with more significant digits; keep the simpler one whole
  let [x, y] = sigDigits(a) >= sigDigits(b) ? [b, a] : [a, b];
  if (sigDigits(y) <= 1 || sigDigits(x) > 2 && sigDigits(y) > 2) return { r, text: `${A} × ${B} = <b>${show(r, 4)}${u}</b>.` };
  const c1 = leadChunk(y), c2 = tidy(y - c1);
  const X = show(x, 4);
  return { r, text: `${A} × ${B}: split ${show(y, 4)} into ${show(c1, 4)} + ${show(c2, 4)}. ${X} × ${show(c1, 4)} = ${show(tidy(x * c1), 4)}, ${X} × ${show(c2, 4)} = ${show(tidy(x * c2), 4)}. Add: <b>${show(r, 4)}${u}</b>.` };
}

/** Product over sum for two resistors (or capacitors in series). */
export function posWork(a, b, unit = 'kΩ') {
  const exact = tidy((a * b) / (a + b));
  if (Math.abs(a - b) < 1e-12) {
    return { r: exact, text: `Two equal values: just halve it. ${show(a, 4)} ÷ 2 = <b>${show(exact, 4)} ${unit}</b>.` };
  }
  const P = tidy(a * b), S = tidy(a + b);
  const d = divWork(P, S, unit);
  return { r: exact, rounded: isRounded(exact, 3), text: `Product ÷ sum: (${show(a, 4)} × ${show(b, 4)}) ÷ (${show(a, 4)} + ${show(b, 4)}) = ${show(P, 4)} ÷ ${show(S, 4)}. ${d.text} Check: it’s less than ${show(Math.min(a, b), 4)}, the smaller one ✓.` };
}

/** % difference |m − t| / t × 100. */
export const pctDiff = (m, t) => (m == null || t == null || !t ? null : (Math.abs(m - t) / Math.abs(t)) * 100);

/** Seeded random generator (mulberry32) so a task card can be redrawn from its seed. */
export function rng(seed) {
  let a = Math.imul((seed >>> 0) ^ 0x9e3779b9, 0x85ebca6b) >>> 0;
  const f = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.int = (lo, hi) => lo + Math.floor(f() * (hi - lo + 1));
  f.pick = arr => arr[Math.floor(f() * arr.length)];
  f.shuffle = arr => { const c = arr.slice(); for (let i = c.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [c[i], c[j]] = [c[j], c[i]]; } return c; };
  return f;
}
export const newSeed = () => (Math.random() * 2 ** 31) >>> 0;

/** Resistance in ohms -> "4.7 kΩ" / "470 Ω" / "1 MΩ". */
export function ohms(r) {
  if (r >= 1e6) return `${show(r / 1e6, 4)} MΩ`;
  if (r >= 1e3) return `${show(r / 1e3, 4)} kΩ`;
  return `${show(r, 4)} Ω`;
}
