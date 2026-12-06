// inequalities.js - Module 5 (sections 17.1 and 17.2): reading and writing inequalities, interval notation,
// the number line, and solving linear and three-member inequalities.
import { M, pickNZ } from './util.js';
import { parseIntervals, sameIntervals, ivTxt, ineqTxt, numberLine, numTxt } from '../core/interval.js';
import { fr, ftxt, term, join, m } from '../core/num.js';

const I = (lo, hi, loIn, hiIn) => ({ lo, hi, loIn: !!loIn, hiIn: !!hiIn });
const INF = Infinity;

function checkIv(v, want) {
  const r = parseIntervals(v);
  if (!r.ok) return { ok: false, msg: r.msg, parseOnly: true };
  if (sameIntervals(r.value, want)) return { ok: true };
  const ends = (a, b) => a.length === b.length && a.every((x, i) => x.lo === b[i].lo && x.hi === b[i].hi);
  const sort = l => [...l].sort((x, y) => x.lo - y.lo);
  if (ends(sort(r.value), sort(want))) return { ok: false, msg: 'Right numbers, but check the brackets: [ ] includes the end, ( ) leaves it out.' };
  return { ok: false };
}
const ivInput = { kind: 'interval', placeholder: 'e.g. (−∞, 3] ∪ (5, ∞)' };

// ---- words to an inequality / interval ----
const W = {
  ge: 'greater than or equal to', gt: 'greater than', le: 'less than or equal to', lt: 'less than',
};
function ray(rng) {
  const a = rng.int(-12, 12), k = rng.pick(['ge', 'gt', 'le', 'lt']);
  return { words: `${W[k]} ${numTxt(a)}`, iv: k[0] === 'g' ? I(a, INF, k === 'ge', false) : I(-INF, a, false, k === 'le') };
}
export const words = {
  id: 'words', name: 'Inequalities from words', short: 'From words',
  random(rng) {
    const t = rng.int(0, 2);
    if (t === 0) { const r = ray(rng); return { text: r.words, set: [r.iv] }; }
    if (t === 1) {
      const a = rng.int(-20, 5) * rng.pick([1, 10]), b = a + rng.int(3, 40) * (Math.abs(a) >= 10 ? 10 : 1), lo = rng.bool(), hi = rng.bool();
      return { text: `${lo ? W.ge : W.gt} ${numTxt(a)} and ${hi ? W.le : W.lt} ${numTxt(b)}`, set: [I(a, b, lo, hi)] };
    }
    const a = rng.int(-10, 4), b = a + rng.int(2, 9), lo = rng.bool(), hi = rng.bool();
    return { text: `${lo ? W.le : W.lt} ${numTxt(a)}, or ${hi ? W.ge : W.gt} ${numTxt(b)}`, set: [I(-INF, a, false, lo), I(b, INF, hi, false)] };
  },
  given: () => '',
  question: s => `Write the set of numbers <i>x</i> that are <b>${s.text}</b> in interval notation.`,
  input: () => ivInput,
  steps: s => [
    `As an inequality: ${M(ineqTxt(s.set))}.`,
    '“And” means both at once: one piece between two numbers. “Or” means either one: two separate pieces joined with ∪.',
    '“Or equal to” (≤, ≥) gets a square bracket [ ]; strict (&lt;, &gt;) gets a round bracket ( ). Infinity always gets a round bracket.',
    `Interval notation: <b>${ivTxt(s.set)}</b>.`,
  ],
  visual: s => numberLine(s.set),
  answer: s => ivTxt(s.set),
  typed: s => ivTxt(s.set),
  check: (v, s) => checkIv(v, s.set),
};

// ---- graph an inequality on the number line (interactive) ----
export const graph = {
  id: 'graph', name: 'Graph on a number line', short: 'Graph it',
  random(rng) {
    const t = rng.int(0, 2), a = rng.int(-8, 5), b = a + rng.int(2, 7);
    if (t === 0) { const r = ray(rng); return { set: [r.iv] }; }
    if (t === 1) return { set: [I(a, b, rng.bool(), rng.bool())] };
    return { set: [I(-INF, a, false, rng.bool()), I(b, INF, rng.bool(), false)] };
  },
  given: s => `<span class="m big">${ineqTxt(s.set)}</span>`,
  question: () => 'Draw this on the number line. Pick the shape, move the end points, and click a dot to fill it in or empty it.',
  input: () => ({ kind: 'nline', min: -12, max: 12 }),
  steps: s => [
    'A solid dot ● means the end number is included (≤ or ≥). An open dot ○ means it is left out (&lt; or &gt;).',
    'x &gt; a or x ≥ a shades to the right; x &lt; a or x ≤ a shades to the left. Between two numbers shades the piece in the middle; “or” shades both outer pieces.',
    `In interval notation: ${ivTxt(s.set)}.`,
  ],
  visual: s => numberLine(s.set, { min: -12, max: 12 }),
  visualOnAnswer: true,
  answer: s => ivTxt(s.set),
  typed: s => s.set,
  check(v, s) {
    if (!v || !Array.isArray(v)) return { ok: false, msg: 'Set up the number line first.' };
    if (sameIntervals(v, s.set)) return { ok: true };
    const ends = v.length === s.set.length && v.every((x, i) => x.lo === s.set[i].lo && x.hi === s.set[i].hi);
    return ends ? { ok: false, msg: 'The shape and numbers are right. Check which dots are filled in.' } : { ok: false };
  },
};

// ---- read a number line ----
export const readLine = {
  id: 'readline', name: 'Read a number line', short: 'Read the line',
  random: graph.random,
  given: () => '',
  question: () => 'Write the set shown on this number line in interval notation.',
  visual: s => numberLine(s.set, { min: -12, max: 12 }),
  visualFirst: true,
  input: () => ivInput,
  steps: s => [
    'Read each end point and look at its dot: solid ● → [ or ], open ○ → ( or ).',
    'An arrow to the edge means it goes on forever: −∞ or ∞, always with a round bracket.',
    `As an inequality: ${ineqTxt(s.set)}. In interval notation: <b>${ivTxt(s.set)}</b>.`,
  ],
  answer: s => ivTxt(s.set),
  typed: s => ivTxt(s.set),
  check: (v, s) => checkIv(v, s.set),
};

// ---- solve a linear inequality ----
const OPS = ['<', '≤', '>', '≥'];
const flip = o => ({ '<': '>', '≤': '≥', '>': '<', '≥': '≤' })[o];
const setOf = (op, x) => (op === '<' ? [I(-INF, x, 0, 0)] : op === '≤' ? [I(-INF, x, 0, 1)] : op === '>' ? [I(x, INF, 0, 0)] : [I(x, INF, 1, 0)]);
const val = f => f.n / f.d;

export const solveIneq = {
  id: 'solveineq', name: 'Solving linear inequalities', short: 'Solve',
  random(rng) {
    for (;;) {
      const a = pickNZ(rng, -6, 6), c = pickNZ(rng, -5, 5), k = rng.pick([1, 1, 2, 3]);
      if (k * a !== c) return { a, b: rng.int(-12, 12), c, d: rng.int(-12, 12), op: rng.pick(OPS), k };
    }
  },
  parts(s) {
    // k(ax + b) op cx + d  ->  (ka - c)x op d - kb
    const A = s.k * s.a - s.c, B = s.d - s.k * s.b, x = fr(B, A), op = A < 0 ? flip(s.op) : s.op;
    const left = s.k === 1 ? join([term(s.a, 'x'), term(s.b, 'x', 0)]) : `${s.k}(${join([term(s.a, 'x'), term(s.b, 'x', 0)])})`;
    return { A, B, x, op, left, right: join([term(s.c, 'x'), term(s.d, 'x', 0)]) };
  },
  given(s) { const p = this.parts(s); return `<span class="m big">${M(p.left)} ${s.op} ${M(p.right)}</span>`; },
  question: () => 'Solve the inequality. Write the solution in interval notation.',
  input: () => ivInput,
  steps(s) {
    const p = this.parts(s);
    return [
      s.k === 1 ? 'Solve it like an equation, keeping the inequality sign.' : `Expand: ${M(join([term(s.k * s.a, 'x'), term(s.k * s.b, 'x', 0)]))} ${s.op} ${M(p.right)}.`,
      `x terms left, numbers right: ${M(term(p.A, 'x'))} ${s.op} ${m(p.B)}.`,
      p.A < 0 ? `Divide by ${m(p.A)}. <b>Dividing by a negative number reverses the sign</b>: ${s.op} becomes ${p.op}. x ${p.op} ${M(ftxt(p.x))}.` : `Divide by ${p.A} (positive, so the sign stays): x ${p.op} ${M(ftxt(p.x))}.`,
      `Interval notation: <b>${ivTxt(setOf(p.op, val(p.x)))}</b>. Check with an easy number from the interval.`,
    ];
  },
  visual(s) { const p = this.parts(s); return numberLine(setOf(p.op, val(p.x))); },
  visualOnAnswer: true,
  answer(s) { const p = this.parts(s); return ivTxt(setOf(p.op, val(p.x))); },
  typed(s) { return this.answer(s); },
  check(v, s) { const p = this.parts(s); return checkIv(v, setOf(p.op, val(p.x))); },
};

// ---- three-member inequalities: lo < ax + b ≤ hi ----
export const threeMember = {
  id: 'three', name: 'Three-member inequalities', short: 'Three members',
  random(rng) {
    const a = rng.pick([2, 3, 4, 5, -2, -3, 2]), b = rng.int(-9, 9);
    const x1 = rng.int(-6, 2), x2 = x1 + rng.int(2, 7);
    const lo = a > 0 ? a * x1 + b : a * x2 + b, hi = a > 0 ? a * x2 + b : a * x1 + b;
    return { a, b, lo, hi, loIn: rng.bool(), hiIn: rng.bool() };
  },
  sol(s) {
    const L = fr(s.lo - s.b, s.a), H = fr(s.hi - s.b, s.a);
    return s.a > 0 ? [I(val(L), val(H), s.loIn, s.hiIn)] : [I(val(H), val(L), s.hiIn, s.loIn)];
  },
  given(s) { return `<span class="m big">${m(s.lo)} ${s.loIn ? '≤' : '<'} ${M(join([term(s.a, 'x'), term(s.b, 'x', 0)]))} ${s.hiIn ? '≤' : '<'} ${m(s.hi)}</span>`; },
  question: () => 'Solve. Do the same thing to all three parts. Write the solution in interval notation.',
  input: () => ivInput,
  steps(s) {
    const L = fr(s.lo - s.b, s.a), H = fr(s.hi - s.b, s.a), o1 = s.loIn ? '≤' : '<', o2 = s.hiIn ? '≤' : '<';
    return [
      s.b === 0 ? 'Nothing to add or subtract: only the number in front of x is left.' : `${s.b < 0 ? 'Add' : 'Subtract'} ${Math.abs(s.b)} in all three parts: ${m(s.lo - s.b)} ${o1} ${M(term(s.a, 'x'))} ${o2} ${m(s.hi - s.b)}.`,
      s.a > 0 ? `Divide all three parts by ${s.a}: ${M(ftxt(L))} ${o1} x ${o2} ${M(ftxt(H))}.`
        : `Divide all three parts by ${m(s.a)}. It’s negative, so <b>both signs reverse</b>: ${M(ftxt(L))} ${flip(o1)} x ${flip(o2)} ${M(ftxt(H))}, which reads ${M(ftxt(H))} ${o2} x ${o1} ${M(ftxt(L))}.`,
      `Interval notation: <b>${ivTxt(this.sol(s))}</b>.`,
    ];
  },
  visual(s) { return numberLine(this.sol(s)); },
  visualOnAnswer: true,
  answer(s) { return ivTxt(this.sol(s)); },
  typed(s) { return this.answer(s); },
  check(v, s) { return checkIv(v, this.sol(s)); },
};

export const INEQUALITY_DRILLS = [words, graph, readLine, solveIneq, threeMember];
