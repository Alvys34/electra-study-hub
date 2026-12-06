// numbers.js - Module 1 (sections 1.1 to 1.3): kinds of numbers, signed numbers and order of operations,
// significant digits and rounding approximate numbers.
import { M, D, checkNum, choices } from './util.js';
import { m, neg } from '../core/num.js';

const KINDS = ['Integer', 'Rational (not an integer)', 'Irrational', 'Imaginary'];
const POOL = [
  ['-7', 0, 'A whole number with a sign. Every integer is also rational (−7 = −7/1), but “integer” is the most exact name.'],
  ['0', 0, 'Zero is an integer: it sits between −1 and 1 on the line.'],
  ['√16', 0, '√16 = 4, a whole number. Always work the root out first.'],
  ['-√25', 0, '−√25 = −5, an integer.'],
  ['∛(-27)', 0, 'The cube root of −27 is −3, because (−3)³ = −27. Odd roots of negatives are real.'],
  ['3/4', 1, 'A ratio of two integers that is not whole, so it is rational.'],
  ['-2.5', 1, '−2.5 = −5/2, a ratio of integers.'],
  ['22/7', 1, '22/7 is a ratio of integers. It is close to π but it is not π.'],
  ['√0.25', 1, '√0.25 = 0.5 = 1/2, a ratio of integers.'],
  ['0.333…', 1, 'A repeating decimal is rational: 0.333… = 1/3.'],
  ['√7', 2, '7 is not a perfect square, so √7 = 2.6457… never ends and never repeats.'],
  ['π', 2, 'π = 3.14159… never ends and never repeats.'],
  ['-√2', 2, '√2 = 1.4142… is irrational, and so is its negative.'],
  ['√(-9)', 3, 'No real number squared gives a negative. √(−9) = 3j (j = √−1), an imaginary number.'],
  ['√(-4)', 3, 'The square root of a negative number is imaginary: √(−4) = 2j.'],
];

export const classify = {
  id: 'classify', name: 'Kinds of numbers', short: 'Kinds of numbers',
  random(rng) { const i = rng.int(0, POOL.length - 1); return { i, ...choices(rng, KINDS[POOL[i][1]], KINDS.filter(k => k !== KINDS[POOL[i][1]])) }; },
  given: s => D(POOL[s.i][0]),
  question: () => 'What kind of number is this? Pick the most exact name.',
  input: s => ({ kind: 'mc', options: s.options }),
  steps: s => [POOL[s.i][2], `So it is <b>${KINDS[POOL[s.i][1]].toLowerCase()}</b>.`],
  answer: s => KINDS[POOL[s.i][1]],
  typed: s => s.correct,
  check: (v, s) => Number(v) === s.correct,
};

// ---- order of operations with signed numbers (BEDMAS) ----
// Each template returns { src (typing syntax), show (HTML), steps, value } or null when it doesn't divide evenly.
const TEMPLATES = [
  rng => { // a − b(c − d)² ÷ e
    const a = rng.int(-9, 12), b = rng.int(2, 6), c = rng.int(-5, 6), d = rng.int(-6, 5), e = rng.pick([2, 3, 4, 6]);
    const sq = (c - d) ** 2; if (sq === 0 || (b * sq) % e) return null;
    const v = a - (b * sq) / e;
    return {
      src: `${a} - ${b}(${c} - ${neg(d)})^2 / ${e}`.replace('- (−', '- (-').replace(/−/g, '-'),
      steps: [
        `<b>Brackets first:</b> ${m(c)} − ${neg(d)} = ${m(c - d)}.`,
        `<b>Exponent:</b> (${m(c - d)})² = ${sq}. A square is never negative.`,
        `<b>Multiply and divide, left to right:</b> ${b} × ${sq} = ${b * sq}, then ${b * sq} ÷ ${e} = ${(b * sq) / e}.`,
        `<b>Subtract last:</b> ${m(a)} − ${(b * sq) / e} = <b>${m(v)}</b>.`,
      ], value: v,
    };
  },
  rng => { // |a − b| − c × (−d) + e
    const a = rng.int(-8, 8), b = rng.int(-8, 9), c = rng.int(2, 7), d = rng.int(2, 6), e = rng.int(-10, 10);
    const ab = Math.abs(a - b), v = ab + c * d + e;
    return {
      src: `|${a} - ${neg(b).replace('(−', '(-')}| - ${c}(-${d}) + ${neg(e).replace('(−', '(-')}`,
      steps: [
        `<b>Inside the absolute value:</b> ${m(a)} − ${neg(b)} = ${m(a - b)}, and |${m(a - b)}| = ${ab}.`,
        `<b>Multiply:</b> ${c} × (−${d}) = −${c * d}.`,
        `<b>Add and subtract, left to right:</b> ${ab} − (−${c * d}) + ${neg(e)} = ${ab} + ${c * d} ${e < 0 ? '−' : '+'} ${Math.abs(e)} = <b>${m(v)}</b>.`,
        'Two minus signs in a row (− −) make a plus.',
      ], value: v,
    };
  },
  rng => { // (a + b) ÷ (−c) − d²   (the −d² trap)
    const c = rng.int(2, 6), q = rng.int(-6, 6), b = rng.int(-9, 9), a = -c * q - b, d = rng.int(2, 5);
    const v = (a + b) / -c - d * d;
    return {
      src: `(${a} + ${neg(b).replace('(−', '(-')}) / (-${c}) - ${d}^2`,
      steps: [
        `<b>Brackets:</b> ${m(a)} + ${neg(b)} = ${m(a + b)}.`,
        `<b>Exponent:</b> ${d}² = ${d * d}. Only the ${d} is squared, the minus in front stays a subtraction.`,
        `<b>Divide:</b> ${m(a + b)} ÷ (−${c}) = ${m((a + b) / -c)}. Unlike signs give a negative, like signs a positive.`,
        `<b>Subtract:</b> ${m((a + b) / -c)} − ${d * d} = <b>${m(v)}</b>.`,
      ], value: v,
    };
  },
  rng => { // a − [b − (c − d)] × e
    const a = rng.int(-10, 15), b = rng.int(-6, 9), c = rng.int(-5, 8), d = rng.int(-5, 8), e = rng.int(-4, 5) || 2;
    const inner = c - d, sq = b - inner, v = a - sq * e;
    return {
      src: `${a} - [${b} - (${c} - ${neg(d).replace('(−', '(-')})] * ${neg(e).replace('(−', '(-')}`,
      steps: [
        `<b>Innermost brackets first:</b> ${m(c)} − ${neg(d)} = ${m(inner)}.`,
        `<b>Then the square brackets:</b> ${m(b)} − ${neg(inner)} = ${m(sq)}.`,
        `<b>Multiply:</b> ${m(sq)} × ${neg(e)} = ${m(sq * e)}.`,
        `<b>Subtract:</b> ${m(a)} − ${neg(sq * e)} = <b>${m(v)}</b>.`,
      ], value: v,
    };
  },
];

export const bedmas = {
  id: 'bedmas', name: 'Order of operations with signed numbers', short: 'BEDMAS',
  random(rng) {
    for (;;) {
      const t = rng.int(0, TEMPLATES.length - 1), r = TEMPLATES[t](rng);
      if (r && Number.isInteger(r.value)) return { t, src: r.src, steps: r.steps, value: r.value };
    }
  },
  given: s => D(s.src),
  question: () => 'Evaluate. Work it out by hand in BEDMAS order (Brackets, Exponents, Division and Multiplication, Addition and Subtraction).',
  input: () => ({ kind: 'num', placeholder: 'e.g. −14' }),
  steps: s => s.steps,
  answer: s => m(s.value),
  typed: s => String(s.value),
  check: (v, s) => checkNum(v, s.value),
};

// ---- significant digits and approximate numbers ----
function sigCount(str) {
  const s = str.replace('-', '');
  if (s.includes('.')) { const digits = s.replace('.', '').replace(/^0+/, ''); return digits.length; }
  return s.replace(/^0+/, '').replace(/0+$/, '').length;
}
const roundSig = (x, n) => { if (x === 0) return 0; const p = n - 1 - Math.floor(Math.log10(Math.abs(x))); return Math.round(x * 10 ** p) / 10 ** p; };
const fmtSig = (x, n) => { const p = n - 1 - Math.floor(Math.log10(Math.abs(x))); return p > 0 ? x.toFixed(p) : String(Math.round(x)); };
const decimals = s => (s.includes('.') ? s.split('.')[1].length : 0);

export const sigfig = {
  id: 'sigfig', name: 'Significant digits and approximate numbers', short: 'Sig. digits',
  variants: [
    { label: 'Count them', spec: { kind: 'count' } },
    { label: 'Round', spec: { kind: 'round' } },
    { label: 'Add approximate numbers', spec: { kind: 'add' } },
    { label: 'Multiply approximate numbers', spec: { kind: 'mul' } },
  ],
  random(rng, spec = {}) {
    const kind = spec.kind || rng.pick(['count', 'round', 'add', 'mul']);
    if (kind === 'count') {
      const pool = ['0.03040', '20 500', '3.600', '0.0072', '40.06', '1 800', '5.0', '0.100', '300.0', '7.05', '0.000 410', '12 000', '6.020'];
      return { kind, str: rng.pick(pool) };
    }
    if (kind === 'round') {
      const x = rng.pick([rng.int(10000, 99999) / 1000, rng.int(1000, 99999) / 1e5, rng.int(10000, 999999)]);
      const n = rng.int(2, 3);
      return { kind, x, n };
    }
    if (kind === 'add') {
      const a = (rng.int(100, 999) / 10).toFixed(1), b = (rng.int(1000, 9999) / 1000).toFixed(3), c = (rng.int(100, 999) / 100).toFixed(2);
      return { kind, nums: rng.pick([[a, b, c], [b, a, c], [c, b, a]]) };
    }
    const a = (rng.int(100, 999) / 100).toFixed(2), b = (rng.int(10, 99) / 10).toFixed(1);
    return { kind, nums: [a, b] };
  },
  given(s) {
    if (s.kind === 'count') return `<span class="m big">${s.str}</span>`;
    if (s.kind === 'round') return `<span class="m big">${s.x}</span>`;
    return D(s.nums.join(s.kind === 'add' ? ' + ' : ' × ').replace(/×/g, '*'));
  },
  question(s) {
    if (s.kind === 'count') return 'How many significant digits does this approximate number have?';
    if (s.kind === 'round') return `Round to <b>${s.n} significant digits</b>.`;
    if (s.kind === 'add') return 'These are measured (approximate) numbers. Add them and round the result the way the textbook rule says.';
    return 'These are measured (approximate) numbers. Multiply them and round the result the way the textbook rule says.';
  },
  input: s => ({ kind: 'num', placeholder: s.kind === 'count' ? 'e.g. 3' : 'e.g. 12.4' }),
  steps(s) {
    if (s.kind === 'count') {
      const c = sigCount(s.str.replace(/\s/g, ''));
      return [
        'Zeros that only place the decimal point (at the start of a decimal) don’t count.',
        'Zeros between other digits always count. Zeros at the end count when there is a decimal point; in a whole number like 20 500 they are only place holders.',
        `${s.str} has <b>${c}</b> significant digit${c > 1 ? 's' : ''}.`,
      ];
    }
    if (s.kind === 'round') {
      const r = roundSig(s.x, s.n);
      return [
        `Count ${s.n} digits from the first non-zero digit of ${s.x}.`,
        'Look at the next digit: 5 or more rounds up, 4 or less leaves it.',
        `Answer: <b>${fmtSig(r, s.n)}</b>.`,
      ];
    }
    if (s.kind === 'add') {
      const p = Math.min(...s.nums.map(decimals)), sum = s.nums.reduce((a, b) => a + Number(b), 0);
      return [
        `Add as usual: ${s.nums.join(' + ')} = ${+sum.toFixed(4)}.`,
        `When adding or subtracting, the answer keeps the <b>precision</b> (decimal places) of the least precise number. The least precise has ${p} decimal place${p === 1 ? '' : 's'}.`,
        `Round to ${p} place${p === 1 ? '' : 's'}: <b>${sum.toFixed(p)}</b>.`,
      ];
    }
    const n = Math.min(...s.nums.map(x => sigCount(x))), pr = s.nums.reduce((a, b) => a * Number(b), 1);
    return [
      `Multiply as usual: ${s.nums.join(' × ')} = ${+pr.toFixed(4)}.`,
      `When multiplying or dividing, the answer keeps the <b>accuracy</b> (significant digits) of the least accurate number: ${n} significant digits.`,
      `Round to ${n} significant digits: <b>${fmtSig(roundSig(pr, n), n)}</b>.`,
    ];
  },
  answer(s) {
    if (s.kind === 'count') return String(sigCount(s.str.replace(/\s/g, '')));
    if (s.kind === 'round') return fmtSig(roundSig(s.x, s.n), s.n);
    if (s.kind === 'add') { const p = Math.min(...s.nums.map(decimals)); return s.nums.reduce((a, b) => a + Number(b), 0).toFixed(p); }
    const n = Math.min(...s.nums.map(x => sigCount(x))); return fmtSig(roundSig(s.nums.reduce((a, b) => a * Number(b), 1), n), n);
  },
  typed(s) { return this.answer(s); },
  check(v, s) {
    const want = Number(this.answer(s)), raw = String(v).trim();
    const r = checkNum(raw, want, { tol: 1e-9 });
    if (r.ok || s.kind === 'count') return r;
    const x = Number(raw.replace(/[−–]/g, '-'));
    if (Number.isFinite(x) && Math.abs(x - want) < Math.abs(want) * 0.02) return { ok: false, msg: 'Close: check how many digits you kept.' };
    return r;
  },
};

export const NUMBER_DRILLS = [classify, bedmas, sigfig];
