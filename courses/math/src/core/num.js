// num.js - exact fractions and polynomial text. Problems build their expressions as plain text in the same syntax
// the student types (2x^2 - 3x + 1), so one parser checks answers and typesets questions, steps and answers.
export const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
export const lcm = (a, b) => Math.abs(a * b) / gcd(a, b);

// Reduced fraction { n, d } with d > 0.
export function fr(n, d = 1) {
  if (d === 0) throw new Error('zero denominator');
  const g = gcd(n, d) || 1, s = d < 0 ? -1 : 1;
  return { n: (s * n) / g, d: (s * d) / g };
}
export const fadd = (a, b) => fr(a.n * b.d + b.n * a.d, a.d * b.d);
export const fsub = (a, b) => fr(a.n * b.d - b.n * a.d, a.d * b.d);
export const fmul = (a, b) => fr(a.n * b.n, a.d * b.d);
export const fdiv = (a, b) => fr(a.n * b.d, a.d * b.n);
export const fval = a => a.n / a.d;

// "-7/3", "4" - the typed form of a fraction.
export const ftxt = a => (a.d === 1 ? `${a.n}` : `${a.n}/${a.d}`);

// A signed term joined onto an expression: join(['2x^2', '-3x', '+1']) -> "2x^2 - 3x + 1".
export function join(terms) {
  let out = '';
  for (const t of terms.filter(Boolean)) {
    const neg = t.startsWith('-'), body = neg || t.startsWith('+') ? t.slice(1) : t;
    out += out ? (neg ? ` - ${body}` : ` + ${body}`) : (neg ? `-${body}` : body);
  }
  return out || '0';
}

// One term c·v^p as text: term(-1, 'x', 2) -> "-x^2", term(3, 'x', 0) -> "3".
export function term(c, v = 'x', p = 1) {
  if (c === 0) return '';
  const cs = typeof c === 'object' ? c : fr(c);
  const sign = cs.n < 0 ? '-' : '';
  const abs = { n: Math.abs(cs.n), d: cs.d };
  const pv = p === 0 ? '' : p === 1 ? v : `${v}^${p}`;
  if (!pv) return sign + ftxt(abs);
  if (abs.d !== 1) return `${sign}${abs.n === 1 ? '' : abs.n}${pv}/${abs.d}`;
  return sign + (abs.n === 1 ? '' : abs.n) + pv;
}

// Coefficients from the highest power down: poly([2, -3, 1]) -> "2x^2 - 3x + 1".
export function poly(cs, v = 'x') {
  const deg = cs.length - 1;
  return join(cs.map((c, i) => term(c, v, deg - i)));
}

// Polynomial helpers on coefficient arrays (highest power first).
export function pmul(a, b) {
  const out = Array(a.length + b.length - 1).fill(0);
  a.forEach((x, i) => b.forEach((y, j) => { out[i + j] += x * y; }));
  return out;
}
export const padd = (a, b) => {
  const n = Math.max(a.length, b.length), A = [...Array(n - a.length).fill(0), ...a], B = [...Array(n - b.length).fill(0), ...b];
  return A.map((x, i) => x + B[i]);
};
export const peval = (cs, x) => cs.reduce((acc, c) => acc * x + c, 0);

// Synthetic division by (x - r): bottom row (quotient coefficients then remainder) and the middle row.
export function synth(cs, r) {
  const bottom = [], mid = [];
  cs.forEach((c, i) => {
    const m = i === 0 ? 0 : bottom[i - 1] * r;
    mid.push(i === 0 ? null : m);
    bottom.push(c + m);
  });
  return { quotient: bottom.slice(0, -1), remainder: bottom[bottom.length - 1], mid, bottom };
}

// Text for a factor: lin(2, -3) -> "(2x - 3)"; lin(1, 0) -> "x".
export function lin(a, b, v = 'x') {
  const inner = join([term(a, v, 1), term(b, v, 0)]);
  return b === 0 ? term(a, v, 1) : `(${inner})`;
}

// Signed number for steps: sn(-3) -> "(−3)" when it follows an operation, "−3" otherwise.
export const neg = x => (x < 0 ? `(−${Math.abs(x)})` : `${x}`);
export const m = x => (x < 0 ? `−${Math.abs(x)}` : `${x}`);

// Round to a number of decimal places without float noise; trims to a clean display string.
// Round half up without float surprises (4.550 + 40.3 + 9.60 = 54.45 must round to 54.5, not 54.4).
export const round = (x, p) => { const r = Math.round(+(x * 10 ** p).toPrecision(12)) / 10 ** p; return +r.toPrecision(12); };
export const roundSig = (x, n) => (x === 0 ? 0 : round(x, n - 1 - Math.floor(Math.log10(Math.abs(x)))));
export function clean(x, p = 6) {
  const r = round(x, p);
  return (Object.is(r, -0) ? 0 : r).toString();
}
