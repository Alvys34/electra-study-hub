// interval.js - interval notation ("(-∞, 3] ∪ (5, ∞)"), set-builder text and the number line drawing.
// An interval is { lo, hi, loIn, hiIn } with lo/hi = ±Infinity for rays. A solution set is a list of them.
import { numberOf } from './expr.js';
import { fr, ftxt } from './num.js';

const INF = /^\+?(inf|infinity|∞|oo)$/i, NINF = /^-(inf|infinity|∞|oo)$/i;

function endpoint(s) {
  const t = s.trim().replace(/[−–]/g, '-').replace(/^([+-])\s+/, '$1');
  if (INF.test(t)) return Infinity;
  if (NINF.test(t)) return -Infinity;
  return numberOf(t);
}

// "(-∞, 3] U [5, ∞)" -> [{...}, {...}]. Returns { ok:false, msg } when it can't be read.
export function parseIntervals(raw) {
  const src = String(raw ?? '').trim();
  if (!src) return { ok: false, msg: 'Type an interval, like (-∞, 3].' };
  const parts = src.split(/\s*(?:∪|\bU\b|\bu\b|\bor\b)\s*/);
  const out = [];
  for (const part of parts) {
    const m = part.match(/^([([])\s*([^,;]+?)\s*[,;]\s*([^,;]+?)\s*([)\]])$/);
    if (!m) return { ok: false, msg: 'Write each piece as (a, b) or [a, b], with a comma. Join pieces with ∪.' };
    const lo = endpoint(m[2]), hi = endpoint(m[3]);
    if (Number.isNaN(lo) || Number.isNaN(hi)) return { ok: false, msg: 'One of the end numbers can’t be read.' };
    if (lo > hi) return { ok: false, msg: 'Write the smaller number first, like (−2, 5).' };
    if ((m[1] === '[' && lo === -Infinity) || (m[4] === ']' && hi === Infinity)) return { ok: false, msg: 'Infinity never gets a square bracket: use ( or ) next to ∞.' };
    out.push({ lo, hi, loIn: m[1] === '[', hiIn: m[4] === ']' });
  }
  return { ok: true, value: out };
}

const near = (a, b) => (a === b) || Math.abs(a - b) < 1e-9;
const same = (a, b) => near(a.lo, b.lo) && near(a.hi, b.hi) && (a.lo === -Infinity || a.loIn === b.loIn) && (a.hi === Infinity || a.hiIn === b.hiIn);

// Same set, in any order. Brackets matter; that's half the question.
export function sameIntervals(a, b) {
  if (a.length !== b.length) return false;
  const A = [...a].sort((x, y) => x.lo - y.lo), B = [...b].sort((x, y) => x.lo - y.lo);
  return A.every((x, i) => same(x, B[i]));
}

// Numbers as students write them: 2.5 stays 2.5, 7/3 stays a fraction.
export function numTxt(v) {
  if (v === Infinity) return '∞';
  if (v === -Infinity) return '−∞';
  if (Number.isInteger(v)) return v < 0 ? `−${-v}` : `${v}`;
  for (let d = 2; d <= 100; d++) {
    const n = Math.round(v * d);
    if (Math.abs(n / d - v) < 1e-9) {
      if ([2, 4, 5, 8, 10, 20, 25, 50, 100].includes(d)) return (v < 0 ? '−' : '') + String(Math.abs(n / d));
      const f = fr(n, d);
      return ftxt(f).replace('-', '−');
    }
  }
  return String(Math.round(v * 1000) / 1000).replace('-', '−');
}

export const ivTxt = list => list.map(i => `${i.loIn ? '[' : '('}${numTxt(i.lo)}, ${numTxt(i.hi)}${i.hiIn ? ']' : ')'}`).join(' ∪ ');

// The inequality in words of symbols: x ≥ −6, −200 ≤ x < 650, x < −9 or x ≥ −4.
export function ineqTxt(list, v = 'x') {
  const one = i => {
    if (i.lo === -Infinity && i.hi === Infinity) return `all real ${v}`;
    if (i.lo === -Infinity) return `${v} ${i.hiIn ? '≤' : '<'} ${numTxt(i.hi)}`;
    if (i.hi === Infinity) return `${v} ${i.loIn ? '≥' : '>'} ${numTxt(i.lo)}`;
    return `${numTxt(i.lo)} ${i.loIn ? '≤' : '<'} ${v} ${i.hiIn ? '≤' : '<'} ${numTxt(i.hi)}`;
  };
  return list.map(one).join(' or ');
}

// Number line as SVG: open/closed dots and a thick ray or segment for each interval.
// `ticks` = [min, max] whole-number range; picks a step so labels never crowd.
export function numberLine(list, { min, max, ghost = false, title = 'Number line' } = {}) {
  const ends = list.flatMap(i => [i.lo, i.hi]).filter(Number.isFinite);
  const lo = min ?? Math.floor(Math.min(...ends, 0) - 2), hi = max ?? Math.ceil(Math.max(...ends, 0) + 2);
  const W = 700, H = 112, pad = 34, y = 56;
  const X = v => Math.round((pad + ((Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo)) * (W - 2 * pad)) * 10) / 10;
  const span = hi - lo, step = span <= 14 ? 1 : span <= 30 ? 2 : span <= 70 ? 5 : span <= 140 ? 10 : span <= 700 ? 50 : 100;
  let g = `<line class="nl-axis" x1="10" y1="${y}" x2="${W - 10}" y2="${y}"/>`
    + `<path class="nl-axis-head" d="M${W - 10} ${y} l-14 -8 v16 z M10 ${y} l14 -8 v16 z"/>`;
  for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) {
    g += `<line class="nl-tick" x1="${X(v)}" y1="${y - 9}" x2="${X(v)}" y2="${y + 9}"/><text class="nl-lbl" x="${X(v)}" y="${y + 42}" text-anchor="middle">${v < 0 ? '−' + -v : v}</text>`;
  }
  for (const i of list) {
    const a = i.lo === -Infinity ? 14 : X(i.lo), b = i.hi === Infinity ? W - 14 : X(i.hi);
    g += `<line class="nl-set${ghost ? ' ghost' : ''}" x1="${a}" y1="${y}" x2="${b}" y2="${y}"/>`;
    if (i.lo === -Infinity) g += `<path class="nl-arrow" d="M8 ${y} l20 -12 v24 z"/>`;
    if (i.hi === Infinity) g += `<path class="nl-arrow" d="M${W - 8} ${y} l-20 -12 v24 z"/>`;
    for (const [v, inc] of [[i.lo, i.loIn], [i.hi, i.hiIn]]) {
      if (!Number.isFinite(v)) continue;
      g += `<circle class="nl-dot ${inc ? 'closed' : 'open'}" cx="${X(v)}" cy="${y}" r="11"/>`;
      if (v < lo || v > hi || !Number.isInteger(v / step)) g += `<text class="nl-lbl nl-val" x="${X(v)}" y="${y - 22}" text-anchor="middle">${numTxt(v)}</text>`;
    }
  }
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${title}">${g}</svg>`;
}
