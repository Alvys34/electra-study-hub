// colorcode.js - resistor colour code (4- and 5-band), the kit's parts, and a small resistor drawing.
// Pure (no DOM). Kit values: the resistor and capacitor lists in the EMNG1001 Lab 0 handout.
import { tidy, ohms } from './handmath.js';

export const DIGITS = ['black', 'brown', 'red', 'orange', 'yellow', 'green', 'blue', 'violet', 'grey', 'white'];
export const MULT = { black: 1, brown: 10, red: 100, orange: 1e3, yellow: 1e4, green: 1e5, blue: 1e6, gold: 0.1, silver: 0.01 };
export const TOL = { brown: 1, red: 2, green: 0.5, blue: 0.25, violet: 0.1, grey: 0.05, gold: 5, silver: 10 };
export const HEX = {
  black: '#1b1b1b', brown: '#7a4524', red: '#d42a2a', orange: '#f07c12', yellow: '#f6c915', green: '#2f8f3a',
  blue: '#1f5fc8', violet: '#7d3cc2', grey: '#8d8d8d', white: '#f7f7f7', gold: '#c9a23a', silver: '#b9bec6',
};
/** A short memory hook for the digit colours (black 0 … white 9). */
export const MNEMONIC = 'Big Brown Rabbits Often Yield Great Big Vocal Groans When Gingerly Slapped';

/** Kit resistors (Lab 0 list), in ohms, all ¼ W, gold ±5 %. */
export const KIT_R = [100, 220, 470, 820, 1e3, 2.2e3, 2.7e3, 3.3e3, 4.7e3, 5.6e3, 6.8e3, 10e3, 33e3, 47e3, 68e3, 100e3, 150e3, 220e3, 330e3];
/** Kit capacitors (Lab 0 list; Lab 8 also uses 10 µF), in µF. */
export const KIT_C = [100, 47, 10, 0.1, 0.01];

/** Bands for a value. bands = 4 (2 digits + multiplier + tolerance) or 5 (3 digits + multiplier + tolerance). */
export function encode(r, bands = 4, tol = bands === 5 ? 'brown' : 'gold') {
  const nd = bands === 5 ? 3 : 2;
  for (const [mc, m] of Object.entries(MULT).sort((a, b) => a[1] - b[1])) {
    const d = tidy(r / m);
    if (Number.isInteger(d) && d >= 10 ** (nd - 1) && d < 10 ** nd) {
      return [...String(d)].map(c => DIGITS[+c]).concat(mc, tol);
    }
  }
  return null;
}

/** Value and tolerance from a band list. */
export function decode(b) {
  const digits = b.slice(0, b.length - 2).map(c => DIGITS.indexOf(c));
  if (digits.some(d => d < 0)) return null;
  const mult = MULT[b[b.length - 2]], tol = TOL[b[b.length - 1]];
  if (mult == null || tol == null) return null;
  const r = tidy(Number(digits.join('')) * mult);
  return { r, tol, min: tidy(r * (1 - tol / 100)), max: tidy(r * (1 + tol / 100)) };
}

/** "brown · black · red · gold" */
export const bandText = b => b.join(' · ');

/** Drawing of a through-hole resistor with its bands. Colour names are listed under it for anyone who can't tell the colours apart. */
export function resistorArt(b, o = {}) {
  const w = 220, h = 64, x0 = 46, x1 = 174;
  const n = b.length;
  const gaps = n === 5 ? [62, 80, 98, 116, 150] : [66, 86, 106, 150];
  let g = `<path class="lt-lead" d="M4,32 L${x0},32 M${x1},32 L${w - 4},32"/>`;
  g += `<rect class="lt-rbody" x="${x0}" y="14" width="${x1 - x0}" height="36" rx="16"/>`;
  b.forEach((c, i) => { g += `<rect x="${gaps[i] - 5}" y="14.5" width="10" height="35" fill="${HEX[c]}" class="lt-band${c === 'white' || c === 'yellow' || c === 'silver' ? ' lt-band-light' : ''}"/>`; });
  const label = o.label || `Resistor with bands ${b.join(', ')}`;
  return `<svg class="lt-rart" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${g}</svg>`;
}

/** Plain-language decode steps for a band list. */
export function decodeSteps(b) {
  const d = decode(b);
  const digs = b.slice(0, b.length - 2);
  const m = b[b.length - 2], t = b[b.length - 1];
  const zeros = Math.round(Math.log10(MULT[m]));
  const digitStr = digs.map(c => DIGITS.indexOf(c)).join('');
  const multTxt = zeros >= 0 ? `${m} = ×${MULT[m] === 1 ? '1 (no zeros)' : `${MULT[m].toLocaleString('en-US')} (add ${zeros} zero${zeros === 1 ? '' : 's'})`}` : `${m} = ×${MULT[m]} (move the point left ${-zeros})`;
  return [
    `Digits: ${digs.map(c => `${c} = ${DIGITS.indexOf(c)}`).join(', ')} → “${digitStr}”.`,
    `Multiplier: ${multTxt} → ${d.r.toLocaleString('en-US')} Ω = <b>${ohms(d.r)}</b>.`,
    `Tolerance: ${t} = ±${d.tol}%.`,
  ];
}
