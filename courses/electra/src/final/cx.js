// cx.js - complex numbers for the theory final: rectangular <-> polar, the four quadrants, the
// calculator trap, and the operations circuits need (add/sub in rectangular, multiply/divide in polar).
// Pure functions only (no DOM), so tests/final.test.js can check them.

export const DEG = 180 / Math.PI;

/** Round to the nearest hundredth, like the test asks. -0 becomes 0. */
export function r2(x) {
  if (!Number.isFinite(x)) return x;
  const v = Math.sign(x) * Math.round(Math.abs(x) * 100 + 1e-9) / 100;
  return Object.is(v, -0) ? 0 : v;
}

/** Number as the student would write it: up to 2 decimals, no trailing zeros, real minus sign. */
export function n2(x) {
  const v = r2(x);
  const s = String(v);
  return s.replace(/^-/, '−');
}

/** Angle into (-180, 180]. */
export function normDeg(t) {
  let a = ((t % 360) + 360) % 360;
  if (a > 180) a -= 360;
  return Object.is(a, -0) ? 0 : a;
}

/** Rectangular a + jb -> polar { M, th } (th in degrees, in (-180, 180]). */
export function toPolar(a, b) {
  const M = Math.hypot(a, b);
  if (M === 0) return { M: 0, th: 0 };
  return { M, th: normDeg(Math.atan2(b, a) * DEG) };
}

/** Polar M∠θ (degrees) -> rectangular { a, b }. Tiny float noise is cleaned to 0. */
export function toRect(M, th) {
  const t = th / DEG;
  const clean = v => (Math.abs(v) < 1e-12 * Math.max(1, M) ? 0 : v);
  return { a: clean(M * Math.cos(t)), b: clean(M * Math.sin(t)) };
}

/** 1, 2, 3, 4, or the axis the point sits on. */
export function quadrant(a, b) {
  if (a === 0 && b === 0) return 'origin';
  if (b === 0) return a > 0 ? '+real' : '−real';
  if (a === 0) return b > 0 ? '+imag' : '−imag';
  if (a > 0) return b > 0 ? 1 : 4;
  return b > 0 ? 2 : 3;
}

/** The angle inside the triangle (always 0..90), from the two side lengths. */
export function refAngle(a, b) {
  if (a === 0) return b === 0 ? 0 : 90;
  return Math.atan(Math.abs(b) / Math.abs(a)) * DEG;
}

/** What a plain tan⁻¹(b ÷ a) on a calculator shows. Wrong by 180° whenever a < 0. */
export function naiveAtan(a, b) {
  if (a === 0) return b >= 0 ? 90 : -90;
  return Math.atan(b / a) * DEG;
}

/** How to fix the calculator angle for this point: { add: 0 | 180 | -180, why } */
export function correction(a, b) {
  if (a >= 0) return { add: 0, why: 'The real part is positive (right half), so the calculator angle is already correct.' };
  if (b >= 0) return { add: 180, why: 'The real part is negative and the imaginary part positive: quadrant II. Add 180°.' };
  return { add: -180, why: 'Both parts are negative: quadrant III. Subtract 180°.' };
}

/* ------------------------------------------------------------ operations on {re, im} */
export const C = (re, im = 0) => ({ re, im });
export const fromPolar = (M, th) => { const r = toRect(M, th); return C(r.a, r.b); };
export const add = (x, y) => C(x.re + y.re, x.im + y.im);
export const sub = (x, y) => C(x.re - y.re, x.im - y.im);
export const mul = (x, y) => C(x.re * y.re - x.im * y.im, x.re * y.im + x.im * y.re);
export function div(x, y) {
  const d = y.re * y.re + y.im * y.im;
  return C((x.re * y.re + x.im * y.im) / d, (x.im * y.re - x.re * y.im) / d);
}
export const inv = x => div(C(1, 0), x);
export const pol = x => toPolar(x.re, x.im);

/* ------------------------------------------------------------ display */
/** "3 + j4", "−3 − j4", "j5", "−5", "0" (values rounded to the hundredth). */
export function fmtRect(a, b) {
  const A = r2(a), B = r2(b);
  if (B === 0) return n2(A);
  const jb = `j${n2(Math.abs(B))}`;
  if (A === 0) return B < 0 ? `−${jb}` : jb;
  return `${n2(A)} ${B < 0 ? '−' : '+'} ${jb}`;
}
/** "5∠53.13°" */
export const fmtPolar = (M, th) => `${n2(M)}∠${n2(th)}°`;

/* ------------------------------------------------------------ grading */
/** Read what the student typed: "4.68", "4,68", "−3", "53.13°". Returns a number or null. */
export function parseAns(s) {
  if (s == null) return null;
  const t = String(s).trim().replace(/[−–]/g, '-').replace(/°$/, '').replace(/\s+/g, '').replace(',', '.');
  if (!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(t)) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

/**
 * Is the typed value right? field: { ans, tol?, rel?, angle?, abs? }
 *  - default: within max(0.02, 0.6%) of the exact answer (rounding at each step moves the last digit);
 *  - angle: within ±0.15° (also counts the same angle written +360°, e.g. 233.13 for −126.87);
 *  - abs: the sign is not marked (a "phase angle θ" quoted as a size, like the sample answers).
 */
export function isRight(field, v) {
  if (v == null || !Number.isFinite(v)) return false;
  let x = v, ans = field.ans;
  if (field.abs) { x = Math.abs(x); ans = Math.abs(ans); }
  if (field.angle) {
    const d = Math.abs(normDeg(x - ans));
    return d <= (field.tol ?? 0.15);
  }
  const tol = field.tol ?? Math.max(0.02, Math.abs(ans) * (field.rel ?? 0.006));
  return Math.abs(x - ans) <= tol;
}
