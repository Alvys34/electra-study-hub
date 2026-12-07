// gen.js - question generators for the theory final, in the style of the Test 2 sample questions:
// a short stem, a number to find, and either a typed answer or four options whose wrong answers come
// from real mistakes (wrong formula, forgot 2π, used R instead of X, the tan⁻¹ quadrant trap...).
// Every question carries a worked solution. Pure (no DOM): tests/final.test.js runs these.
import { r2, n2, toPolar, toRect, refAngle, naiveAtan, quadrant, fmtRect, fmtPolar, normDeg, C, add, sub, mul, div, pol } from './cx.js';
import * as K from './ckt.js';
import { seriesCkt, parallelCkt, switchCkt } from './figs.js';
import { EARLY_GEN, earlyQ } from './earlygen.js';

/* =================================================================== random */
export function rng(seed = Date.now()) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (R, a) => a[Math.floor(R() * a.length)];
const int = (R, lo, hi) => lo + Math.floor(R() * (hi - lo + 1));
const chance = (R, p) => R() < p;
function shuffle(R, arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/* =================================================================== units */
const PFX = [['M', 1e6], ['k', 1e3], ['', 1], ['m', 1e-3], ['µ', 1e-6], ['n', 1e-9]];
const NOPFX = new Set(['°', '%', 'rad/s', 'cycles', '']);
/** SI value -> { v (rounded, in the chosen unit), unit, m (multiplier), s (text) } */
export function eng(x, u, force) {
  if (NOPFX.has(u)) return { v: r2(x), unit: u, m: 1, s: u === '°' ? `${n2(x)}°` : u === '%' ? `${n2(x)}%` : `${n2(x)} ${u}`.trim() };
  let p, m;
  if (force != null) [p, m] = PFX.find(([q]) => q === force);
  else if (x === 0) [p, m] = ['', 1];
  else {
    const a = Math.abs(x);
    [p, m] = PFX.find(([, k]) => a >= k * 0.99995) || PFX[PFX.length - 1];
    if (u === 'Hz' && p === 'M') [p, m] = ['k', 1e3];
  }
  const v = r2(x / m);
  return { v, unit: p + u, m, s: `${n2(v)} ${p}${u}` };
}
const show = (x, u) => eng(x, u).s;
/** Intermediate values keep 4 significant figures, so later steps don't drift. */
const show4 = (x, u) => { const e = eng(x, u); const v = Number((x / e.m).toPrecision(4)); return `${String(v).replace(/^-/, '−')} ${e.unit}`; };
const n4 = x => String(Number(x.toPrecision(4))).replace(/^-/, '−');
const sq = s => `${s}²`;

/* =================================================================== question builders */
/** Numeric question. Builds the typed-answer field and four options (correct + wrongs from real mistakes). */
function numQ(R, o) {
  const e = eng(o.x, o.u, o.force);
  const field = { label: o.label, unit: e.unit, ans: o.x / e.m, rel: o.rel ?? 0.01, abs: !!o.abs, angle: o.u === '°' && !o.abs };
  const q = base(o);
  q.fields = [field];
  q.answer = `${o.label} = ${o.abs ? e.s.replace(/^−/, '') : e.s}`;
  // options
  const val = x => r2((o.abs ? Math.abs(x) : x) / e.m);
  const right = val(o.x);
  const far = (v, list) => list.every(w => Math.abs(w - v) > Math.max(0.04 * Math.abs(w), 0.011)); // options at least 4% apart: rounding mid-way must not land on a wrong option
  const opts = [right];
  for (const w of o.wrongs || []) {
    const v = val(w);
    if (Number.isFinite(v) && (o.allowNeg || v > 0) && !(o.max != null && v > o.max) && far(v, opts)) opts.push(v);
    if (opts.length === 4) break;
  }
  const fill = [1.25, 0.8, 1.5, 0.6, 2, 0.5, 1.1, 0.9, 3];
  for (let i = 0; opts.length < 4 && i < fill.length; i++) { const v = r2(right * fill[i]); if (!(o.max != null && v > o.max) && far(v, opts)) opts.push(v); }
  const sorted = opts.slice().sort((a, b) => a - b);
  const fmt = v => (e.unit === '°' ? `${n2(v)}°` : e.unit === '%' ? `${n2(v)}%` : `${n2(v)} ${e.unit}`);
  q.options = sorted.map(fmt);
  q.correct = sorted.indexOf(right);
  return finish(R, q, o.form);
}
/** Concept question: options[0] is right; they get shuffled (unless keep). */
function mcQ(R, o) {
  const q = base(o);
  const idx = o.keep ? o.options.map((_, i) => i) : shuffle(R, o.options.map((_, i) => i));
  q.options = idx.map(i => o.options[i]);
  q.correct = idx.indexOf(0);
  q.answer = o.options[0];
  if (o.why) q.steps = [...q.steps, st(o.why, '')];
  q.kind = 'mc';
  return q;
}
function base(o) {
  return { topic: o.topic, gen: o.gen, stem: o.stem, fig: o.fig || null, steps: o.steps || [], note: o.note || null, plane: o.plane || null, why: o.why || null };
}
function finish(R, q, form = 'mix') {
  const canMC = q.options && q.options.length === 4;
  q.kind = form === 'in' || !canMC ? 'in' : form === 'mc' ? 'mc' : chance(R, 0.6) ? 'mc' : 'in';
  return q;
}
const st = (t, eq) => ({ t, eq });

/* =================================================================== complex numbers */
const TRIPLES = [[3, 4], [4, 3], [6, 8], [8, 6], [5, 12], [12, 5], [8, 15], [15, 8], [9, 12], [12, 9], [1, 1]];

function rectSteps(a, b) {
  const { M, th } = toPolar(a, b), q = quadrant(a, b), ra = refAngle(a, b);
  const steps = [];
  steps.push(st('Sketch it first: which way do a and b point?', `a = ${n2(a)}, b = ${n2(b)} → ${typeof q === 'number' ? `quadrant ${['', 'I', 'II', 'III', 'IV'][q]}` : `on the ${q.replace('real', 'real axis').replace('imag', 'imaginary axis')}`}`));
  if (a === 0 || b === 0) {
    steps.push(st('A point on an axis needs no triangle: M is just the size, the angle is the direction.', `M = ${n2(M)}, θ = ${n2(th)}°`));
    return steps;
  }
  steps.push(st('Magnitude (Pythagoras):', `M = √(a² + b²) = √(${n2(a * a)} + ${n2(b * b)}) = √${n2(a * a + b * b)} = <b>${n2(M)}</b>`));
  steps.push(st('Angle inside the triangle (use the sizes, no signs):', `tan⁻¹(|b| ÷ |a|) = tan⁻¹(${n2(Math.abs(b))} ÷ ${n2(Math.abs(a))}) = ${n2(ra)}°`));
  const rule = { 1: `quadrant I: θ = ${n2(ra)}°`, 2: `quadrant II: θ = 180° − ${n2(ra)}° = ${n2(th)}°`, 3: `quadrant III: θ = −(180° − ${n2(ra)}°) = ${n2(th)}°`, 4: `quadrant IV: θ = −${n2(ra)}°` }[q];
  steps.push(st('Put the angle in the right quadrant:', `${rule}`));
  return steps;
}

function r2pQ(R, o = {}) {
  const lv = o.level || 1;
  let a, b;
  if (lv === 1) {
    const [x, y] = pick(R, TRIPLES), k = pick(R, x === 1 ? [2, 5, 10, 20] : [1, 2, 3, 5, 10]);
    a = x * k; b = y * k * (chance(R, 0.4) ? -1 : 1);
  } else if (lv === 2) {
    const d = chance(R, 0.3);
    a = d ? int(R, 10, 400) / 10 : int(R, 2, 90); b = (d ? int(R, 10, 400) / 10 : int(R, 2, 90)) * (chance(R, 0.5) ? -1 : 1);
  } else {
    if (chance(R, 0.12)) { const v = int(R, 2, 50); [a, b] = pick(R, [[0, v], [0, -v], [-v, 0]]); }
    else {
      const qd = pick(R, [2, 3, 2, 3, 1, 4]);
      a = int(R, 2, 60) * (qd === 2 || qd === 3 ? -1 : 1); b = int(R, 2, 60) * (qd === 3 || qd === 4 ? -1 : 1);
    }
  }
  const { M, th } = toPolar(a, b);
  const steps = rectSteps(a, b);
  steps.push(st('Answer:', `${fmtRect(a, b)} = <b>${fmtPolar(M, th)}</b>`));
  let note = null;
  if (a < 0 && b !== 0) note = `Calculator trap: a plain tan⁻¹(b ÷ a) = tan⁻¹(${n2(b)} ÷ ${n2(a)}) shows ${n2(naiveAtan(a, b))}°. That points into the opposite quadrant, so it’s off by 180°. Check your sketch every time.`;
  const q = base({ topic: 'complex', gen: 'r2p', stem: `Convert to polar form: <span class="fn-z">${fmtRect(a, b)}</span>`, steps, note, plane: { a, b } });
  q.fields = [{ label: 'Magnitude M', unit: '', ans: M, tol: Math.max(0.011, M * 0.004) }, { label: 'Angle θ', unit: '°', ans: th, angle: true }];
  q.answer = fmtPolar(M, th);
  // options with the classic mistakes
  const opts = [fmtPolar(M, th)];
  const wr = [];
  if (a < 0 && b !== 0) wr.push(fmtPolar(M, naiveAtan(a, b)));
  if (a !== 0 && b !== 0) wr.push(fmtPolar(M, Math.sign(th) * (90 - Math.abs(refAngle(a, b))) + (a < 0 ? Math.sign(b) * 90 : 0)));
  wr.push(fmtPolar(M, -th), fmtPolar(Math.abs(a) + Math.abs(b), th), fmtPolar(M * M, th), fmtPolar(M, normDeg(th + 90)));
  for (const w of wr) if (!opts.includes(w) && opts.length < 4) opts.push(w);
  const idx = shuffle(R, [0, 1, 2, 3]);
  q.options = idx.map(i => opts[i]); q.correct = idx.indexOf(0);
  return finish(R, q, o.form || 'in');
}

const NICE_ANG = [[30, 'cos 30° = 0.87, sin 30° = 0.5'], [45, 'cos 45° = sin 45° = 0.71'], [60, 'cos 60° = 0.5, sin 60° = 0.87'], [90, 'cos 90° = 0, sin 90° = 1'], [53.13, '53.13° is the 3-4-5 angle: cos = 0.6, sin = 0.8'], [36.87, '36.87° is the 3-4-5 angle: cos = 0.8, sin = 0.6']];

function p2rQ(R, o = {}) {
  const lv = o.level || 1;
  let M, th, hint = null;
  if (lv === 1) {
    const [ang, h] = pick(R, NICE_ANG);
    hint = h;
    M = ang === 53.13 || ang === 36.87 ? pick(R, [5, 10, 15, 20, 50, 100]) : pick(R, [2, 4, 6, 10, 12, 20, 50, 100]);
    th = ang * (chance(R, 0.4) ? -1 : 1);
  } else if (lv === 2) {
    M = chance(R, 0.3) ? int(R, 20, 900) / 10 : int(R, 2, 150); th = int(R, 5, 85) * (chance(R, 0.5) ? -1 : 1);
  } else {
    M = int(R, 2, 120); th = chance(R, 0.12) ? pick(R, [90, -90, 180]) : int(R, 95, 175) * (chance(R, 0.5) ? -1 : 1);
    if (chance(R, 0.25)) th = int(R, 5, 85) * (chance(R, 0.5) ? -1 : 1);
  }
  const { a, b } = toRect(M, th);
  const c = Math.cos(th * Math.PI / 180), s = Math.sin(th * Math.PI / 180);
  const q4 = quadrant(r2(a), r2(b));
  const steps = [
    st('Sketch it first: the angle tells you the quadrant, and so the signs.', `θ = ${n2(th)}° → ${typeof q4 === 'number' ? `quadrant ${['', 'I', 'II', 'III', 'IV'][q4]}: a ${a < 0 ? '−' : '+'}, b ${b < 0 ? '−' : '+'}` : `on the ${q4.replace('real', 'real axis').replace('imag', 'imaginary axis')}`}`),
    st('Real part (the side along the real axis):', `a = M cos θ = ${n2(M)} × cos(${n2(th)}°) = ${n2(M)} × ${c.toFixed(4).replace(/^-/, '−')} = <b>${n2(a)}</b>`),
    st('Imaginary part (the side straight up or down):', `b = M sin θ = ${n2(M)} × sin(${n2(th)}°) = ${n2(M)} × ${s.toFixed(4).replace(/^-/, '−')} = <b>${n2(b)}</b>`),
    st('Answer:', `${fmtPolar(M, th)} = <b>${fmtRect(a, b)}</b>`),
  ];
  const q = base({ topic: 'complex', gen: 'p2r', stem: `Convert to rectangular form: <span class="fn-z">${fmtPolar(M, th)}</span>`, steps, plane: { a: r2(a), b: r2(b) }, note: hint ? `No calculator needed: ${hint}.` : null });
  q.fields = [{ label: 'Real part a', unit: '', ans: a, tol: Math.max(0.011, Math.abs(M) * 0.004) }, { label: 'Imaginary part b', unit: 'j', ans: b, tol: Math.max(0.011, Math.abs(M) * 0.004) }];
  q.answer = fmtRect(a, b);
  const opts = [fmtRect(a, b)];
  for (const w of [fmtRect(b, a), fmtRect(a, -b), fmtRect(-a, b), fmtRect(M * c * c, M * s * s), fmtRect(M, th)]) if (!opts.includes(w) && opts.length < 4) opts.push(w);
  const idx = shuffle(R, [0, 1, 2, 3]);
  q.options = idx.map(i => opts[i]); q.correct = idx.indexOf(0);
  return finish(R, q, o.form || 'in');
}

/** Operations: add/subtract in rectangular, multiply/divide in polar, 1/Z, and I = V/Z. */
function opsQ(R, o = {}) {
  const lv = o.level || 1;
  const kinds = lv === 1 ? ['add', 'sub', 'mul', 'div'] : lv === 2 ? ['add', 'sub', 'mul', 'div', 'inv', 'ohm', 'ohm'] : ['sub', 'div', 'inv', 'ohm', 'ohm', 'series', 'mixed'];
  const k = pick(R, kinds);
  const sgn = () => (chance(R, 0.5) ? -1 : 1);
  let stem, steps, ans, form, plane = null, note = null;
  if (k === 'add' || k === 'sub') {
    const z1 = C(int(R, 1, 40), int(R, 1, 40) * sgn()), z2 = C(int(R, 1, 30) * (lv > 1 ? sgn() : 1), int(R, 1, 30) * sgn());
    const r = k === 'add' ? add(z1, z2) : sub(z1, z2);
    stem = `Work out (${fmtRect(z1.re, z1.im)}) ${k === 'add' ? '+' : '−'} (${fmtRect(z2.re, z2.im)}). Give the answer in rectangular form.`;
    steps = [
      st(`${k === 'add' ? 'Add' : 'Subtract'} in rectangular form: real with real, j with j.`, `real: ${n2(z1.re)} ${k === 'add' ? '+' : '−'} (${n2(z2.re)}) = ${n2(r.re)}`),
      st('', `j part: ${n2(z1.im)} ${k === 'add' ? '+' : '−'} (${n2(z2.im)}) = ${n2(r.im)}`),
      st('Answer:', `<b>${fmtRect(r.re, r.im)}</b>`),
    ];
    if (k === 'sub') note = 'Subtracting flips the sign of both parts of the second number. Brackets help.';
    ans = { form: 'rect', z: r }; plane = { a: r.re, b: r.im };
  } else if (k === 'mul' || k === 'div' || k === 'inv') {
    const M1 = k === 'inv' ? 1 : int(R, 2, 60), t1 = k === 'inv' ? 0 : int(R, -80, 80);
    const M2 = k === 'inv' ? pick(R, [2, 4, 5, 8, 10, 20, 25, 40, 50]) : int(R, 2, 20), t2 = int(R, -85, 85) || 30;
    const Mr = k === 'mul' ? M1 * M2 : M1 / M2, tr = normDeg(k === 'mul' ? t1 + t2 : t1 - t2);
    if (k === 'inv') {
      stem = `Work out 1 ÷ (${fmtPolar(M2, t2)}). Give the answer in polar form.`;
      steps = [st('Write 1 as a polar number:', '1 = 1∠0°'), st('Divide: divide the sizes, subtract the angles.', `M = 1 ÷ ${n2(M2)} = ${n2(Mr)}; θ = 0° − (${n2(t2)}°) = ${n2(tr)}°`), st('Answer:', `<b>${fmtPolar(Mr, tr)}</b>`)];
      note = 'Taking 1 ÷ Z flips the sign of the angle. That’s how a parallel branch’s admittance is found.';
    } else {
      stem = `Work out (${fmtPolar(M1, t1)}) ${k === 'mul' ? '×' : '÷'} (${fmtPolar(M2, t2)}). Give the answer in polar form.`;
      steps = k === 'mul'
        ? [st('Multiply in polar form: multiply the sizes, add the angles.', `M = ${n2(M1)} × ${n2(M2)} = ${n2(Mr)}`), st('', `θ = ${n2(t1)}° + (${n2(t2)}°) = ${n2(tr)}°`), st('Answer:', `<b>${fmtPolar(Mr, tr)}</b>`)]
        : [st('Divide in polar form: divide the sizes, subtract the angles (top minus bottom).', `M = ${n2(M1)} ÷ ${n2(M2)} = ${n2(Mr)}`), st('', `θ = ${n2(t1)}° − (${n2(t2)}°) = ${n2(tr)}°`), st('Answer:', `<b>${fmtPolar(Mr, tr)}</b>`)];
    }
    ans = { form: 'polar', M: Mr, th: tr };
  } else if (k === 'ohm') {
    const E = pick(R, [12, 24, 50, 100, 120, 240]);
    let Rr, X;
    if (lv === 2) { const [x, y] = pick(R, TRIPLES.slice(0, 10)); const kk = pick(R, [1, 2, 5, 10]); Rr = x * kk; X = y * kk * sgn(); }
    else { Rr = int(R, 5, 150); X = int(R, 5, 150) * sgn(); }
    const Z = toPolar(Rr, X), Ir = E / Z.M, ti = -Z.th;
    const kindX = X > 0 ? 'inductive reactance' : 'capacitive reactance';
    stem = `A ${n2(E)}∠0° V source drives Z = ${fmtRect(Rr, X)} Ω (R = ${Rr} Ω with ${Math.abs(X)} Ω of ${kindX}). Find the current I = V ÷ Z in polar form (amps).`;
    steps = [
      st('Convert Z to polar first (dividing is easy in polar):', `|Z| = √(${Rr}² + ${Math.abs(X)}²) = ${n2(Z.M)} Ω; θ = tan⁻¹(${n2(X)} ÷ ${Rr}) = ${n2(Z.th)}° → Z = ${fmtPolar(Z.M, Z.th)} Ω`),
      st('Divide: sizes divide, angles subtract.', `I = ${n2(E)}∠0° ÷ ${fmtPolar(Z.M, Z.th)} = (${n2(E)} ÷ ${n2(Z.M)})∠(0° − ${n2(Z.th)}°)`),
      st('Answer:', `<b>I = ${fmtPolar(Ir, ti)} A</b>`),
      st('Sense check (ELI the ICE man):', X > 0 ? 'Inductive circuit, so the current lags the voltage: negative current angle ✓' : 'Capacitive circuit, so the current leads the voltage: positive current angle ✓'),
    ];
    ans = { form: 'polar', M: Ir, th: ti, unit: 'A' }; plane = { a: Rr, b: X };
  } else if (k === 'series') {
    const Rr = int(R, 10, 120), XL = int(R, 10, 150), XC = int(R, 10, 150);
    const X = XL - XC || 5, Z = toPolar(Rr, X);
    stem = `A series circuit has R = ${Rr} Ω, X<sub>L</sub> = ${XL} Ω and X<sub>C</sub> = ${XL - X} Ω. Write the total impedance Z<sub>T</sub> in polar form.`;
    steps = [
      st('Write each part as a complex number: R is real, X<sub>L</sub> is +j, X<sub>C</sub> is −j.', `Z<sub>T</sub> = ${Rr} + j${XL} − j${XL - X}`),
      st('Add in rectangular form:', `Z<sub>T</sub> = ${fmtRect(Rr, X)} Ω`),
      st('Convert to polar:', `|Z| = √(${Rr}² + ${Math.abs(X)}²) = ${n2(Z.M)} Ω; θ = tan⁻¹(${n2(X)} ÷ ${Rr}) = ${n2(Z.th)}°`),
      st('Answer:', `<b>Z<sub>T</sub> = ${fmtPolar(Z.M, Z.th)} Ω</b> (${X > 0 ? 'inductive' : 'capacitive'})`),
    ];
    ans = { form: 'polar', M: Z.M, th: Z.th, unit: 'Ω' }; plane = { a: Rr, b: X };
  } else {
    // mixed forms: one number given each way
    const z1 = C(int(R, 2, 20), int(R, 2, 20) * sgn()), M2 = int(R, 2, 12), t2 = int(R, -80, 80) || 20;
    const p1 = pol(z1), Mr = p1.M * M2, tr = normDeg(p1.th + t2);
    stem = `Work out (${fmtRect(z1.re, z1.im)}) × (${fmtPolar(M2, t2)}). Give the answer in polar form.`;
    steps = [
      st('Multiplying is easy in polar, so convert the first number:', `${fmtRect(z1.re, z1.im)} → M = ${n2(p1.M)}, θ = ${n2(p1.th)}°`),
      st('Multiply the sizes, add the angles:', `M = ${n2(p1.M)} × ${n2(M2)} = ${n2(Mr)}; θ = ${n2(p1.th)}° + (${n2(t2)}°) = ${n2(tr)}°`),
      st('Answer:', `<b>${fmtPolar(Mr, tr)}</b>`),
    ];
    ans = { form: 'polar', M: Mr, th: tr };
  }
  const q = base({ topic: 'complex', gen: 'ops-' + k, stem, steps, plane, note });
  if (ans.form === 'rect') {
    q.fields = [{ label: 'Real part', unit: '', ans: ans.z.re, tol: 0.011 }, { label: 'Imaginary part', unit: 'j', ans: ans.z.im, tol: 0.011 }];
    q.answer = fmtRect(ans.z.re, ans.z.im);
  } else {
    q.fields = [{ label: 'Magnitude', unit: ans.unit || '', ans: ans.M, tol: Math.max(0.011, ans.M * 0.006) }, { label: 'Angle θ', unit: '°', ans: ans.th, angle: true, tol: 0.2 }];
    q.answer = fmtPolar(ans.M, ans.th) + (ans.unit ? ` ${ans.unit}` : '');
  }
  void form;
  return finish(R, q, 'in');
}

/** Complex drill entry point. mode: 'r2p' | 'p2r' | 'mixed' | 'ops' */
export function complexQ(R, mode = 'mixed', level = 1, form) {
  const m = mode === 'mixed' ? pick(R, ['r2p', 'p2r', 'r2p', 'p2r', 'ops']) : mode;
  if (m === 'r2p') return r2pQ(R, { level, form });
  if (m === 'p2r') return p2rQ(R, { level, form });
  return opsQ(R, { level });
}

/* =================================================================== values like the samples */
const EAC = [120, 120, 208, 240, 240, 277, 480];
const OHMS = [27, 30, 33, 39, 40, 47, 50, 56, 60, 68, 82, 100, 120, 150, 155, 220, 270, 300, 330, 390, 420, 470, 500, 560, 680, 820];
const KOHMS = [1, 1.5, 2.2, 3.3, 3.6, 4, 4.7, 5.6, 6.8, 8.2, 10, 12, 15, 22, 24, 27, 33, 39, 42, 47, 56, 68, 82];
function rxPair(R) {
  if (chance(R, 0.3)) { const [x, y] = pick(R, [[4, 3], [3, 4], [40, 30], [30, 40], [8, 6], [6, 8], [12, 5], [5, 12]]); const k = pick(R, [1, 10, 100]); return [x * k, y * k]; }
  if (chance(R, 0.35)) return [pick(R, KOHMS) * 1e3, pick(R, KOHMS) * 1e3];
  let a = pick(R, OHMS), b = pick(R, OHMS);
  while (b === a) b = pick(R, OHMS);
  return [a, b];
}

/* =================================================================== RC and RL DC transients */
const CAPS = [1, 2.2, 4, 4.7, 10, 22, 47, 100];
const RES_T = [1, 2, 2.2, 3.3, 4, 4.7, 5, 6.8, 10, 15, 22];

function rcQ(R, o = {}) {
  const k = o.only || pick(R, ['tau', 'full', 'vc', 'vr', 'ic', 'dis', 'cser', 'cpar', 'q', 'pct', 'imax', 'concept']);
  const E = pick(R, [9, 10, 12, 15, 20, 24, 40, 50]);
  const Rv = pick(R, RES_T) * 1e3, Cv = pick(R, CAPS) * 1e-6, tau = K.tauRC(Rv, Cv);
  const fig = switchCkt({ k: 'C', src: `${E} V`, r1: show(Rv, 'Ω'), val: show(Cv, 'F'), closed: true });
  const given = `E = ${E} V, R = ${show(Rv, 'Ω')}, C = ${show(Cv, 'F')}`;
  const tauStep = st('Time constant:', `τ = R × C = ${show(Rv, 'Ω')} × ${show(Cv, 'F')} = <b>${show(tau, 's')}</b>`);
  const tPick = () => { const n = pick(R, [0.5, 1, 1.5, 2, 2.5, 3]); return Number((n * tau).toPrecision(2)); };
  const T = { topic: 'rc', form: o.form };
  switch (k) {
    case 'tau': return numQ(R, { ...T, gen: 'rc-tau', fig, stem: `An RC charging circuit has ${given}. What is the time constant τ?`, label: 'τ', x: tau, u: 's', steps: [tauStep], wrongs: [5 * tau, tau * 1e3, 0.632 * tau] });
    case 'full': return numQ(R, { ...T, gen: 'rc-full', fig, stem: `${given}. About how long does the capacitor take to charge fully?`, label: 't (full)', x: 5 * tau, u: 's', steps: [tauStep, st('Full charge takes five time constants:', `5τ = 5 × ${show(tau, 's')} = <b>${show(5 * tau, 's')}</b>`)], wrongs: [tau, 0.632 * tau, 10 * tau] });
    case 'vc': case 'vr': case 'ic': {
      const t = tPick(), vc = K.vcCharge(E, t, tau), vr = E - vc, i = K.icCharge(E, Rv, t, tau), x = t / tau;
      const st1 = st('How many time constants is that?', `t ÷ τ = ${show(t, 's')} ÷ ${show(tau, 's')} = ${n2(x)}`);
      if (k === 'vc') return numQ(R, { ...T, gen: 'rc-vc', fig, stem: `${given}. The capacitor starts empty. What is V<sub>C</sub> ${show(t, 's')} after the switch closes?`, label: 'V<sub>C</sub>', x: vc, u: 'V', steps: [tauStep, st1, st('Charging formula:', `V<sub>C</sub> = E(1 − e<sup>−t/τ</sup>) = ${E}(1 − e<sup>−${n2(x)}</sup>) = <b>${n2(vc)} V</b>`)], wrongs: [vr, 0.632 * E, E * (1 - Math.exp(-1 / x))] });
      if (k === 'vr') return numQ(R, { ...T, gen: 'rc-vr', fig, stem: `${given}. The capacitor starts empty. What is the voltage across the resistor ${show(t, 's')} after the switch closes?`, label: 'V<sub>R</sub>', x: vr, u: 'V', steps: [tauStep, st1, st('Capacitor first:', `V<sub>C</sub> = ${E}(1 − e<sup>−${n2(x)}</sup>) = ${n2(vc)} V`), st('Then KVL around the loop:', `V<sub>R</sub> = E − V<sub>C</sub> = ${E} − ${n2(vc)} = <b>${n2(vr)} V</b>`)], wrongs: [vc, 0.368 * E, E] });
      return numQ(R, { ...T, gen: 'rc-ic', fig, stem: `${given}. The capacitor starts empty. What is the charging current ${show(t, 's')} after the switch closes?`, label: 'I', x: i, u: 'A', steps: [tauStep, st1, st('The current starts at E ÷ R and dies away:', `I = (E ÷ R)e<sup>−t/τ</sup> = (${E} ÷ ${show(Rv, 'Ω')}) × e<sup>−${n2(x)}</sup> = <b>${show(i, 'A')}</b>`)], wrongs: [E / Rv, (E / Rv) * (1 - Math.exp(-x)), 0.368 * E / Rv] });
    }
    case 'dis': {
      const R2 = pick(R, RES_T) * 1e3, tauD = K.tauRC(R2, Cv), t = Number((pick(R, [0.5, 1, 2, 3]) * tauD).toPrecision(2)), v = K.vcDischarge(E, t, tauD);
      return numQ(R, { ...T, gen: 'rc-dis', fig: switchCkt({ k: 'C', src: `${E} V`, r1: show(Rv, 'Ω'), r2: show(R2, 'Ω'), val: show(Cv, 'F') }), stem: `C = ${show(Cv, 'F')} is fully charged to ${E} V through R<sub>1</sub> = ${show(Rv, 'Ω')}. The switch then moves to B and it discharges through R<sub>2</sub> = ${show(R2, 'Ω')}. What is V<sub>C</sub> ${show(t, 's')} later?`, label: 'V<sub>C</sub>', x: v, u: 'V', steps: [st('Discharge uses the resistor in the discharge path:', `τ<sub>D</sub> = R<sub>2</sub> × C = ${show(R2, 'Ω')} × ${show(Cv, 'F')} = ${show(tauD, 's')}`), st('Discharging formula:', `V<sub>C</sub> = V<sub>0</sub>e<sup>−t/τ</sup> = ${E} × e<sup>−${n2(t / tauD)}</sup> = <b>${n2(v)} V</b>`)], wrongs: [K.vcDischarge(E, t, tau), E - v, K.vcCharge(E, t, tauD)], note: 'Charge and discharge can have different time constants: use the R the current actually flows through.' });
    }
    case 'cser': case 'cpar': {
      const cs = [pick(R, CAPS), pick(R, CAPS), pick(R, [2.2, 4.7, 10, 22])].slice(0, pick(R, [2, 3])).map(c => c * 1e-6);
      const tot = k === 'cser' ? K.capSeries(cs) : K.capParallel(cs), other = k === 'cser' ? K.capParallel(cs) : K.capSeries(cs);
      const list = cs.map(c => show(c, 'F')).join(', ');
      return numQ(R, { ...T, gen: 'rc-' + k, stem: `Capacitors of ${list} are connected in ${k === 'cser' ? 'series' : 'parallel'}. What is the total capacitance?`, label: 'C<sub>T</sub>', x: tot, u: 'F', force: 'µ', steps: k === 'cser' ? [st('Series capacitors combine like parallel resistors (reciprocals):', `1/C<sub>T</sub> = ${cs.map(c => `1/${n2(c * 1e6)}`).join(' + ')} → C<sub>T</sub> = <b>${eng(tot, 'F', 'µ').s}</b>`), st('Check:', 'C<sub>T</sub> is smaller than the smallest capacitor ✓')] : [st('Parallel capacitors simply add:', `C<sub>T</sub> = ${cs.map(c => n2(c * 1e6)).join(' + ')} = <b>${eng(tot, 'F', 'µ').s}</b>`)], wrongs: [other, tot * 2, tot / 2], note: 'Capacitors are the opposite of resistors: parallel adds, series uses reciprocals.' });
    }
    case 'q': {
      const q = Cv * E;
      return numQ(R, { ...T, gen: 'rc-q', stem: `A ${show(Cv, 'F')} capacitor is charged to ${E} V. How much charge does it hold?`, label: 'Q', x: q, u: 'C', force: 'µ', steps: [st('Charge = capacitance × voltage:', `Q = C × V = ${show(Cv, 'F')} × ${E} V = <b>${show(q, 'C')}</b>`)], wrongs: [Cv / E, E / Cv * 1e-12, q * 2] });
    }
    case 'pct': {
      const n = pick(R, [1, 2, 3, 4, 5]), chg = chance(R, 0.6);
      const val = chg ? K.pctRise(n) : K.pctFall(n);
      const ops = (chg ? [1, 2, 3, 4, 5].map(K.pctRise) : [1, 2, 3, 4, 5].map(K.pctFall)).map(v => Number(v.toFixed(1)));
      const right = Number(val.toFixed(1));
      const others = ops.filter(v => v !== right);
      return mcQ(R, { topic: 'rc', gen: 'rc-pct', stem: `A capacitor is ${chg ? 'charging from 0 V' : 'discharging'}. After ${n} time constant${n > 1 ? 's' : ''}, its voltage is about what percent of ${chg ? 'the supply voltage' : 'where it started'}?`, options: [`${right}%`, ...shuffle(R, others).slice(0, 3).map(v => `${v}%`)], steps: [st(chg ? 'Charging: 1 − e<sup>−n</sup>' : 'Discharging: e<sup>−n</sup>', `${chg ? '1 − ' : ''}e<sup>−${n}</sup> = ${right}%`), st('Memorise the table:', chg ? '63.2, 86.5, 95.0, 98.2, 99.3%' : '36.8, 13.5, 5.0, 1.8, 0.7%')] });
    }
    case 'imax': return numQ(R, { ...T, gen: 'rc-imax', fig, stem: `${given}. What is the maximum charging current (the instant the switch closes)?`, label: 'I<sub>max</sub>', x: E / Rv, u: 'A', steps: [st('At t = 0 the empty capacitor has 0 V across it, so all of E is across R:', `I<sub>max</sub> = E ÷ R = ${E} ÷ ${show(Rv, 'Ω')} = <b>${show(E / Rv, 'A')}</b>`)], wrongs: [0.632 * E / Rv, E / Rv * 0.368, E * Rv / 1e6] });
    default: return mcQ(R, { topic: 'rc', gen: 'rc-concept', ...pick(R, RC_CONCEPTS) });
  }
}
const RC_CONCEPTS = [
  { stem: 'After five time constants on DC, a fully charged capacitor acts like…', options: ['an open circuit (no current)', 'a short circuit', 'a resistor equal to R', 'a current source'], why: 'Charged to E, there is no voltage left to push current, so no current flows.' },
  { stem: 'What is the voltage across an empty capacitor the instant the switch closes?', options: ['0 V: a capacitor’s voltage can’t change instantly', 'The full supply voltage', '63.2% of the supply', 'It depends on R only'], why: 'The voltage has to build up as charge arrives, so at t = 0 it is still 0 V and the current is at its maximum, E ÷ R.' },
  { stem: 'Capacitance increases when…', options: ['the plate area increases', 'the plates move further apart', 'the dielectric constant decreases', 'the applied voltage increases'], why: 'C is proportional to plate area and dielectric constant, and inversely proportional to the gap.' },
  { stem: 'A capacitor stores its energy in…', options: ['an electrostatic (electric) field', 'a magnetic field', 'the resistance of its leads', 'heat in the dielectric'], why: 'Capacitors store energy in the electric field between the plates; inductors use a magnetic field.' },
  { stem: 'Doubling R in an RC charging circuit makes the charging time…', options: ['twice as long', 'half as long', 'unchanged', 'four times as long'], why: 'τ = RC, so doubling R doubles τ and the 5τ charging time.' },
];

function rlQ(R, o = {}) {
  const k = o.only || pick(R, ['tau', 'full', 'i', 'vl', 'vr', 'steady', 'decay', 'lser', 'lpar', 'concept', 'concept']);
  const E = pick(R, [10, 12, 20, 24, 36, 50, 100]);
  const L = pick(R, [10, 20, 40, 50, 60, 100, 200, 500]) * 1e-3, Rv = pick(R, [0.5, 1, 2, 2.5, 4, 5, 6, 10]) * 1e3, tau = K.tauRL(L, Rv), Imax = E / Rv;
  const fig = switchCkt({ k: 'L', src: `${E} V`, r1: show(Rv, 'Ω'), val: show(L, 'H'), closed: true });
  const given = `E = ${E} V, R = ${show(Rv, 'Ω')}, L = ${show(L, 'H')}`;
  const tauStep = st('Time constant (L over R):', `τ = L ÷ R = ${show(L, 'H')} ÷ ${show(Rv, 'Ω')} = <b>${show(tau, 's')}</b>`);
  const t = Number((pick(R, [0.5, 1, 1.5, 2, 3]) * tau).toPrecision(2)), x = t / tau;
  const T = { topic: 'rl', form: o.form };
  switch (k) {
    case 'tau': return numQ(R, { ...T, gen: 'rl-tau', fig, stem: `A series RL circuit has ${given}. What is the time constant τ?`, label: 'τ', x: tau, u: 's', steps: [tauStep], wrongs: [5 * tau, 0.632 * tau, tau * 1e3] });
    case 'full': return numQ(R, { ...T, gen: 'rl-full', fig, stem: `${given}. About how long until the current reaches its steady value?`, label: 't', x: 5 * tau, u: 's', steps: [tauStep, st('Steady state after five time constants:', `5τ = <b>${show(5 * tau, 's')}</b>`)], wrongs: [tau, 5 * L * Rv * 1e-6, 0.632 * tau] });
    case 'i': return numQ(R, { ...T, gen: 'rl-i', fig, stem: `${given}. What is the current ${show(t, 's')} after the switch closes?`, label: 'I', x: K.ilRise(Imax, t, tau), u: 'A', steps: [tauStep, st('Final (steady) current: the coil ends up acting like a short.', `I<sub>max</sub> = E ÷ R = ${show4(Imax, 'A')}`), st('Current builds up:', `I = I<sub>max</sub>(1 − e<sup>−t/τ</sup>) = ${show4(Imax, 'A')} × (1 − e<sup>−${n2(x)}</sup>) = <b>${show(K.ilRise(Imax, t, tau), 'A')}</b>`)], wrongs: [Imax * Math.exp(-x), Imax, 0.632 * Imax] });
    case 'vl': return numQ(R, { ...T, gen: 'rl-vl', fig, stem: `${given}. What is the voltage across the inductor ${show(t, 's')} after the switch closes?`, label: 'V<sub>L</sub>', x: K.vlRise(E, t, tau), u: 'V', steps: [tauStep, st('The coil takes all of E at first, then its voltage dies away:', `V<sub>L</sub> = E × e<sup>−t/τ</sup> = ${E} × e<sup>−${n2(x)}</sup> = <b>${n2(K.vlRise(E, t, tau))} V</b>`)], wrongs: [E * (1 - Math.exp(-x)), 0.368 * E, E] });
    case 'vr': { const vl = K.vlRise(E, t, tau); return numQ(R, { ...T, gen: 'rl-vr', fig, stem: `${given}. What is the voltage across the resistor ${show(t, 's')} after the switch closes?`, label: 'V<sub>R</sub>', x: E - vl, u: 'V', steps: [tauStep, st('Coil voltage first:', `V<sub>L</sub> = ${E} × e<sup>−${n2(x)}</sup> = ${n2(vl)} V`), st('KVL:', `V<sub>R</sub> = E − V<sub>L</sub> = <b>${n2(E - vl)} V</b>`)], wrongs: [vl, 0.632 * E, E] }); }
    case 'steady': return numQ(R, { ...T, gen: 'rl-steady', fig, stem: `${given}. What is the current long after the switch closes (steady state)?`, label: 'I', x: Imax, u: 'A', steps: [st('After 5τ an ideal coil acts like a short (0 V across it):', `I = E ÷ R = ${E} ÷ ${show(Rv, 'Ω')} = <b>${show(Imax, 'A')}</b>`)], wrongs: [0.632 * Imax, Imax * 0.368, E / (Rv + 2 * Math.PI * 60 * L)] });
    case 'decay': {
      const R2 = pick(R, [5, 8, 10, 12, 15, 20]) * 1e3, tD = K.tauRL(L, R2), td = Number((pick(R, [0.5, 1, 2, 3]) * tD).toPrecision(2)), i = K.ilDecay(Imax, td, tD);
      return numQ(R, { ...T, gen: 'rl-decay', fig: switchCkt({ k: 'L', src: `${E} V`, r1: show(Rv, 'Ω'), r2: show(R2, 'Ω'), val: show(L, 'H') }), stem: `L = ${show(L, 'H')} carries a steady ${show4(Imax, 'A')}. The switch moves to B and the current decays through R<sub>2</sub> = ${show(R2, 'Ω')}. What is the current ${show(td, 's')} later?`, label: 'I', x: i, u: 'A', steps: [st('Decay uses the resistor in the decay path:', `τ<sub>D</sub> = L ÷ R<sub>2</sub> = ${show(L, 'H')} ÷ ${show(R2, 'Ω')} = ${show(tD, 's')}`), st('Decay formula:', `I = I<sub>0</sub>e<sup>−t/τ</sup> = ${show4(Imax, 'A')} × e<sup>−${n2(td / tD)}</sup> = <b>${show(i, 'A')}</b>`)], wrongs: [K.ilDecay(Imax, td, tau), Imax - i, Imax * 0.368] });
    }
    case 'lser': case 'lpar': {
      const ls = [pick(R, [10, 20, 30, 40, 60]), pick(R, [15, 20, 40, 50, 60])].map(v => v * 1e-3);
      const tot = k === 'lser' ? K.indSeries(ls) : K.indParallel(ls);
      return numQ(R, { ...T, gen: 'rl-' + k, stem: `Inductors of ${ls.map(v => show(v, 'H')).join(' and ')} are in ${k === 'lser' ? 'series' : 'parallel'} (no mutual inductance). What is the total inductance?`, label: 'L<sub>T</sub>', x: tot, u: 'H', force: 'm', steps: [k === 'lser' ? st('Inductors combine like resistors: series adds.', `L<sub>T</sub> = ${ls.map(v => n2(v * 1e3)).join(' + ')} = <b>${show(tot, 'H')}</b>`) : st('Inductors combine like resistors: parallel uses reciprocals (product over sum for two).', `L<sub>T</sub> = (${ls.map(v => n2(v * 1e3)).join(' × ')}) ÷ (${ls.map(v => n2(v * 1e3)).join(' + ')}) = <b>${show(tot, 'H')}</b>`)], wrongs: [k === 'lser' ? K.indParallel(ls) : K.indSeries(ls), tot * 2, tot / 2] });
    }
    default: return mcQ(R, { topic: 'rl', gen: 'rl-concept', ...pick(R, RL_CONCEPTS) });
  }
}
const RL_CONCEPTS = [
  { stem: 'The instant the switch closes on an un-energised inductor, the inductor acts like…', options: ['an open circuit: I = 0 and V<sub>L</sub> = E', 'a short circuit: V<sub>L</sub> = 0', 'a resistor equal to R', 'a capacitor'], why: 'A coil opposes any change in current. Current was 0, so it stays 0 at t = 0 and the coil takes the whole supply voltage.' },
  { stem: 'After 5τ on DC, an ideal inductor acts like…', options: ['a short circuit (0 V across it)', 'an open circuit', 'a voltage source', 'a capacitor'], why: 'Once the current stops changing there is no induced voltage, so the ideal coil is just wire.' },
  { stem: 'An inductor stores its energy in…', options: ['a magnetic field', 'an electrostatic field', 'its dielectric', 'its resistance'], why: 'Current through the coil builds a magnetic field; that is where the energy is stored.' },
  { stem: 'When the switch feeding an inductor opens suddenly, what happens?', options: ['The collapsing field makes a large voltage spike that can arc across the switch', 'The current stops instantly with no effect', 'The coil acts like an open circuit with no voltage', 'The inductor charges up like a capacitor'], why: 'The coil tries to keep the current flowing; with nowhere to go, the voltage spikes. A diode across the coil gives the current a safe path.' },
  { stem: 'The induced voltage in a coil is proportional to…', options: ['how fast the current changes', 'the size of the steady current', 'the resistance of the wire', 'the supply frequency only'], why: 'A coil reacts only to change: a steady current induces nothing.' },
  { stem: 'The time constant of an RL circuit is…', options: ['τ = L ÷ R', 'τ = R × L', 'τ = R ÷ L', 'τ = R × C'], why: 'For RL it is L over R. A bigger coil takes longer; a bigger resistor makes it faster.' },
];

/* =================================================================== AC basics */
function acQ(R, o = {}) {
  const k = o.only || pick(R, ['rms', 'rmspp', 'peak', 'avg', 'pp', 'T', 'f', 'inst', 'omega', 'cycles', 'phase', 'concept']);
  const T = { topic: 'ac', form: o.form };
  const Vp = pick(R, [10, 12, 20, 25, 50, 100, 120, 155.6, 169.7, 200, 340]);
  switch (k) {
    case 'rms': return numQ(R, { ...T, gen: 'ac-rms', stem: `A sine wave has a peak voltage of ${n2(Vp)} V. What is its rms (effective) value?`, label: 'V<sub>rms</sub>', x: K.rmsFromPeak(Vp), u: 'V', steps: [st('rms = peak × 0.707 (exactly: peak ÷ √2):', `V<sub>rms</sub> = ${n2(Vp)} ÷ √2 = <b>${n2(K.rmsFromPeak(Vp))} V</b>`)], wrongs: [K.avgFromPeak(Vp), Vp / 0.707, 2 * Vp] });
    case 'rmspp': { const Vpp = pick(R, [10, 20, 30, 40, 100, 340]); return numQ(R, { ...T, gen: 'ac-rmspp', stem: `What is the rms voltage of a sine wave that measures ${Vpp} V peak-to-peak?`, label: 'V<sub>rms</sub>', x: K.rmsFromPeak(Vpp / 2), u: 'V', steps: [st('Peak first (half of peak-to-peak):', `V<sub>p</sub> = ${Vpp} ÷ 2 = ${n2(Vpp / 2)} V`), st('Then rms:', `V<sub>rms</sub> = ${n2(Vpp / 2)} ÷ √2 = <b>${n2(K.rmsFromPeak(Vpp / 2))} V</b>`)], wrongs: [K.rmsFromPeak(Vpp), Vpp / 2, 0.637 * Vpp / 2] }); }
    case 'peak': { const Vr = pick(R, [120, 240, 12, 24, 208, 277, 347]); return numQ(R, { ...T, gen: 'ac-peak', stem: `An outlet measures ${Vr} V rms. What is the peak voltage?`, label: 'V<sub>p</sub>', x: K.peakFromRms(Vr), u: 'V', steps: [st('Peak = rms × 1.414 (exactly: rms × √2):', `V<sub>p</sub> = ${Vr} × √2 = <b>${n2(K.peakFromRms(Vr))} V</b>`)], wrongs: [Vr * 0.707, 2 * Vr, 2 * K.peakFromRms(Vr)] }); }
    case 'avg': return numQ(R, { ...T, gen: 'ac-avg', stem: `A sine wave peaks at ${n2(Vp)} V. What is its average value over one half cycle?`, label: 'V<sub>avg</sub>', x: K.avgFromPeak(Vp), u: 'V', steps: [st('Half-cycle average = 0.637 × peak (over a full cycle the average is 0):', `V<sub>avg</sub> = 2 × ${n2(Vp)} ÷ π = <b>${n2(K.avgFromPeak(Vp))} V</b>`)], wrongs: [K.rmsFromPeak(Vp), Vp / 2, 0] });
    case 'pp': return numQ(R, { ...T, gen: 'ac-pp', stem: `A sine wave has a peak of ${n2(Vp)} V. What is its peak-to-peak value?`, label: 'V<sub>pp</sub>', x: 2 * Vp, u: 'V', steps: [st('Peak-to-peak is twice the peak:', `V<sub>pp</sub> = 2 × ${n2(Vp)} = <b>${n2(2 * Vp)} V</b>`)], wrongs: [Vp, K.rmsFromPeak(Vp) * 2, Vp / 2] });
    case 'T': { const f = pick(R, [50, 60, 400, 1000, 2000, 20000]); return numQ(R, { ...T, gen: 'ac-T', stem: `What is the period of a ${show(f, 'Hz')} sine wave?`, label: 'T', x: 1 / f, u: 's', steps: [st('Period and frequency are reciprocals:', `T = 1 ÷ f = 1 ÷ ${show(f, 'Hz')} = <b>${show(1 / f, 's')}</b>`)], wrongs: [2 * Math.PI / f, 1 / f * 1000, 0.5 / f] }); }
    case 'f': { const Tp = pick(R, [50e-6, 20e-3, 16.67e-3, 1e-3, 250e-6, 2e-3]); return numQ(R, { ...T, gen: 'ac-f', stem: `A waveform repeats every ${show(Tp, 's')}. What is its frequency?`, label: 'f', x: 1 / Tp, u: 'Hz', steps: [st('f = 1 ÷ T:', `f = 1 ÷ ${show(Tp, 's')} = <b>${show(1 / Tp, 'Hz')}</b>`)], wrongs: [1 / Tp / 1000, 1 / Tp / (2 * Math.PI), 2 / Tp] }); }
    case 'inst': { const ang = pick(R, [30, 45, 50, 60, 120, 210, 300, 75]); const v = K.inst(Vp, ang); return numQ(R, { ...T, gen: 'ac-inst', allowNeg: true, stem: `A sine wave peaks at ${n2(Vp)} V. What is the instantaneous voltage at ${ang}°?`, label: 'v', x: v, u: 'V', steps: [st('Instantaneous value = peak × sin(angle):', `v = V<sub>p</sub> sin θ = ${n2(Vp)} × sin ${ang}° = <b>${n2(v)} V</b>`), ...(v < 0 ? [st('Past 180° the wave is in its negative half, so v is negative.', '')] : [])], wrongs: [Vp * Math.cos(ang * Math.PI / 180), K.rmsFromPeak(Vp), -v] }); }
    case 'omega': { const f = pick(R, [50, 60, 400, 1000]); return numQ(R, { ...T, gen: 'ac-omega', stem: `What is the angular frequency ω of a ${f} Hz supply?`, label: 'ω', x: K.omega(f), u: 'rad/s', steps: [st('ω = 2πf:', `ω = 2π × ${f} = <b>${n2(K.omega(f))} rad/s</b>`), st('So a 60 Hz, 200 V-peak supply is written v = 200 sin(377t).', '')], wrongs: [Math.PI * f, f / (2 * Math.PI), 360 * f] }); }
    case 'cycles': { const f = pick(R, [50, 60]), s = pick(R, [2, 5, 10]); return numQ(R, { ...T, gen: 'ac-cycles', stem: `How many cycles does a ${f} Hz sine wave complete in ${s} s?`, label: 'cycles', x: f * s, u: 'cycles', steps: [st('Frequency is cycles per second:', `${f} × ${s} = <b>${f * s} cycles</b>`)], wrongs: [f / s, f, s] }); }
    case 'phase': { const a = pick(R, [0, 10, 15, 20, 30]), b = a + pick(R, [25, 35, 45, 60, 90]); return numQ(R, { ...T, gen: 'ac-phase', stem: `One sine wave crosses zero going positive at ${a}°, another at ${b}°. What is the phase angle between them?`, label: 'phase', x: b - a, u: '°', steps: [st('Phase difference = the gap between matching points:', `${b}° − ${a}° = <b>${b - a}°</b>`), st('The one that crosses first leads.', '')], wrongs: [a + b, 90, 0] }); }
    default: return mcQ(R, { topic: 'ac', gen: 'ac-concept', ...pick(R, AC_CONCEPTS) });
  }
}
const AC_CONCEPTS = [
  { stem: 'How many radians are in one full cycle of a sine wave?', options: ['2π', 'π', 'π/2', '4π'], why: '360° = 2π radians.' },
  { stem: 'In a purely resistive AC circuit, voltage and current are…', options: ['in phase', '90° out of phase, current leading', '90° out of phase, current lagging', '180° out of phase'], why: 'A resistor has no stored energy to shift anything: V and I peak together.' },
  { stem: 'Why do utilities transmit power at high voltage?', options: ['Lower current means less I²R loss in the lines', 'High voltage is safer to handle', 'It raises the frequency', 'Transformers only work at high voltage'], why: 'For the same power, higher V means lower I, and line loss is I²R.' },
  { stem: 'The rms value of an AC voltage is…', options: ['the DC voltage that would heat a resistor the same amount', 'the highest voltage reached', 'the average over a full cycle', 'the voltage from peak to peak'], why: 'rms is the "effective" value: same heating as that much DC.' },
  { stem: 'The standard supply in Canada is…', options: ['120 V at 60 Hz', '230 V at 50 Hz', '120 V at 50 Hz', '240 V at 400 Hz'], why: '120 V rms, 60 Hz (T ≈ 16.67 ms).' },
];

/* =================================================================== reactance */
function xQ(R, o = {}) {
  const k = o.only || pick(R, ['xc', 'xl', 'cfrom', 'lfrom', 'ic', 'il', 'eli', 'freq', 'xser']);
  const T = { topic: 'reactance', form: o.form };
  const f = pick(R, [60, 60, 60, 50, 400, 1000]);
  switch (k) {
    case 'xc': { const Cv = pick(R, [1, 2.2, 4.7, 10, 22, 47, 100, 0.1]) * 1e-6, x = K.xc(f, Cv); return numQ(R, { ...T, gen: 'x-xc', stem: `What is the reactance of a ${show(Cv, 'F')} capacitor at ${show(f, 'Hz')}?`, label: 'X<sub>C</sub>', x, u: 'Ω', steps: [st('Capacitive reactance:', `X<sub>C</sub> = 1 ÷ (2πfC) = 1 ÷ (2π × ${f} × ${show(Cv, 'F')}) = <b>${show(x, 'Ω')}</b>`), st('Enter C in farads: µ = × 10⁻⁶.', '')], wrongs: [2 * Math.PI * f * Cv * 1e6, 1 / (f * Cv), x * 1000] }); }
    case 'xl': { const L = pick(R, [10, 50, 100, 200, 500, 800, 1000]) * 1e-3, x = K.xl(f, L); return numQ(R, { ...T, gen: 'x-xl', stem: `What is the reactance of a ${show(L, 'H')} inductor at ${show(f, 'Hz')}?`, label: 'X<sub>L</sub>', x, u: 'Ω', steps: [st('Inductive reactance:', `X<sub>L</sub> = 2πfL = 2π × ${f} × ${show(L, 'H')} = <b>${show(x, 'Ω')}</b>`), ...(f === 60 ? [st('At 60 Hz, 2πf = 377, so X<sub>L</sub> = 377 × L.', '')] : [])], wrongs: [1 / (2 * Math.PI * f * L), f * L, x * 1000] }); }
    case 'cfrom': {
      // sample style: parallel RC at 120 V, 60 Hz, R and XC given -> C
      const [Rr, Xc] = rxPair(R), Cv = K.cFromXc(60, Xc);
      return numQ(R, { ...T, gen: 'x-cfrom', stem: `In an RC parallel circuit the supply is 120 V, 60 Hz. R = ${show(Rr, 'Ω')} and X<sub>C</sub> = ${show(Xc, 'Ω')}. What is the value of the capacitor?`, label: 'C', x: Cv, u: 'F', steps: [st('Rearrange X<sub>C</sub> = 1 ÷ (2πfC):', `C = 1 ÷ (2πf X<sub>C</sub>) = 1 ÷ (2π × 60 × ${show(Xc, 'Ω')}) = <b>${show(Cv, 'F')}</b>`), st('R and the voltage don’t matter here: only f and X<sub>C</sub>.', '')], wrongs: [K.cFromXc(60, Rr), K.cFromXc(60, Math.hypot(Rr, Xc)), K.cFromXc(60, Rr + Xc)] });
    }
    case 'lfrom': { const Xl = pick(R, [30, 75, 150, 155, 270, 377, 500]), L = K.lFromXl(60, Xl); return numQ(R, { ...T, gen: 'x-lfrom', stem: `A coil has ${Xl} Ω of inductive reactance at 60 Hz. What is its inductance?`, label: 'L', x: L, u: 'H', steps: [st('Rearrange X<sub>L</sub> = 2πfL:', `L = X<sub>L</sub> ÷ (2πf) = ${Xl} ÷ (2π × 60) = <b>${show(L, 'H')}</b>`)], wrongs: [Xl * 2 * Math.PI * 60 * 1e-6, Xl / 60, K.cFromXc(60, Xl)] }); }
    case 'ic': { const Vr = pick(R, [120, 240]), Cv = pick(R, [10, 22, 47]) * 1e-6, x = K.xc(60, Cv), I = Vr / x; return numQ(R, { ...T, gen: 'x-ic', stem: `A ${show(Cv, 'F')} capacitor is connected across ${Vr} V, 60 Hz. What current flows?`, label: 'I', x: I, u: 'A', steps: [st('Reactance first:', `X<sub>C</sub> = 1 ÷ (2π × 60 × ${show(Cv, 'F')}) = ${show(x, 'Ω')}`), st('Ohm’s law with X instead of R:', `I = E ÷ X<sub>C</sub> = ${Vr} ÷ ${n2(x)} = <b>${show(I, 'A')}</b>`)], wrongs: [I / (2 * Math.PI), I * 2, I / 2] }); }
    case 'il': { const L = pick(R, [0.2, 0.5, 0.8, 1]), x = K.xl(60, L), I = 120 / x; return numQ(R, { ...T, gen: 'x-il', stem: `A ${show(L, 'H')} coil (ignore its resistance) is connected to 120 V, 60 Hz. What current flows?`, label: 'I', x: I, u: 'A', steps: [st('Reactance first:', `X<sub>L</sub> = 2π × 60 × ${n2(L)} = ${n2(x)} Ω`), st('Then I = E ÷ X<sub>L</sub>:', `I = 120 ÷ ${n2(x)} = <b>${show(I, 'A')}</b>`)], wrongs: [120 / (60 * L), I / 2, I * 2] }); }
    case 'freq': return mcQ(R, { topic: 'reactance', gen: 'x-freq', ...pick(R, [
      { stem: 'If the frequency doubles, the capacitive reactance X<sub>C</sub>…', options: ['halves', 'doubles', 'stays the same', 'drops to zero'], why: 'X<sub>C</sub> = 1 ÷ (2πfC): f is on the bottom, so X<sub>C</sub> goes down as f goes up.' },
      { stem: 'If the frequency doubles, the inductive reactance X<sub>L</sub>…', options: ['doubles', 'halves', 'stays the same', 'quadruples'], why: 'X<sub>L</sub> = 2πfL: straight proportion.' },
      { stem: 'Why can’t you measure reactance with an ohmmeter?', options: ['An ohmmeter uses DC, and reactance only exists with AC', 'Reactance is too large for the meter', 'The meter would damage the part', 'Reactance is measured in VARs'], why: 'At DC, f = 0: a capacitor looks open and a coil looks like its wire resistance. Use an LCR meter.' },
    ]) });
    case 'xser': {
      const a = pick(R, [30, 40, 60, 100]), b = pick(R, [20, 50, 60, 150]), ser = chance(R, 0.5), kind = pick(R, ['capacitive', 'inductive']);
      const tot = ser ? a + b : (a * b) / (a + b);
      return numQ(R, { ...T, gen: 'x-xser', stem: `Two ${kind} reactances of ${a} Ω and ${b} Ω are in ${ser ? 'series' : 'parallel'}. What is the total reactance?`, label: 'X<sub>T</sub>', x: tot, u: 'Ω', steps: [ser ? st('Reactances of the same kind in series add:', `X<sub>T</sub> = ${a} + ${b} = <b>${n2(tot)} Ω</b>`) : st('In parallel use product over sum:', `X<sub>T</sub> = (${a} × ${b}) ÷ (${a} + ${b}) = <b>${n2(tot)} Ω</b>`)], wrongs: [ser ? (a * b) / (a + b) : a + b, Math.hypot(a, b), Math.abs(a - b)], note: 'This works for X<sub>C</sub> values too (reactances in ohms), even though capacitance values combine the opposite way.' });
    }
    default: return mcQ(R, { topic: 'reactance', gen: 'x-eli', ...pick(R, ELI) });
  }
}
const ELI = [
  { stem: 'In a pure inductor, the current…', options: ['lags the voltage by 90°', 'leads the voltage by 90°', 'is in phase with the voltage', 'lags the voltage by 180°'], why: 'ELI: in L, E comes before I.' },
  { stem: 'In a pure capacitor, the current…', options: ['leads the voltage by 90°', 'lags the voltage by 90°', 'is in phase with the voltage', 'leads the voltage by 45°'], why: 'ICE: in C, I comes before E.' },
  { stem: 'What does “ELI the ICE man” tell you?', options: ['In an inductor E leads I; in a capacitor I leads E', 'Inductors lead and capacitors lag both ways', 'E and I are always in phase', 'Inductors store charge, capacitors store flux'], why: 'Read the letters left to right: E-L-I (E before I in L), I-C-E (I before E in C).' },
  { stem: 'In a series RL circuit, the total voltage ___ the current.', options: ['leads', 'lags', 'is in phase with', 'is 180° from'], why: 'Inductive: ELI, so E leads I, by an angle between 0° and 90°.' },
  { stem: 'In a series RC circuit, the total voltage ___ the current.', options: ['lags', 'leads', 'is in phase with', 'is 180° from'], why: 'Capacitive: ICE, current leads, so the voltage lags.' },
];

/* =================================================================== impedance (series / parallel RC, RL, RLC) */
function zQ(R, o = {}) {
  const k = o.only || pick(R, ['serRL', 'serRL', 'serRL2', 'serRC', 'parRC', 'parRC', 'parRL', 'rlc', 'polar', 'res', 'concept']);
  const T = { topic: 'impedance', form: o.form };
  const E = pick(R, EAC);
  switch (k) {
    case 'serRL': case 'serRC': {
      const [Rr, X] = rxPair(R), L = k === 'serRL', s = K.seriesRX(E, Rr, L ? X : -X), xs = L ? 'X<sub>L</sub>' : 'X<sub>C</sub>', es = L ? 'E<sub>L</sub>' : 'E<sub>C</sub>';
      const fig = seriesCkt({ ac: true, src: `${E} V`, parts: [{ k: 'R', name: 'R', val: show(Rr, 'Ω') }, { k: L ? 'L' : 'C', name: L ? 'X_L' : 'X_C', val: show(X, 'Ω') }] });
      const given = `In a series ${L ? 'RL' : 'RC'} circuit, E<sub>T</sub> = ${E} V, R = ${show(Rr, 'Ω')}, and ${xs} = ${show(X, 'Ω')}.`;
      const ku = Rr >= 1000 ? 1000 : 1, ks = ku > 1 ? ' (in kΩ)' : '';
      const zS = st(`Impedance (Pythagoras, never R + X)${ks}:`, `Z = √(R² + ${xs}²) = √(${n2(Rr / ku)}² + ${n2(X / ku)}²) = ${show(s.Z, 'Ω')}`);
      const iS = st('Current (same everywhere in series):', `I = E ÷ Z = ${E} ÷ ${show(s.Z, 'Ω')} = ${show4(s.I, 'A')}`);
      const what = o.what || pick(R, ['Z', 'I', 'ER', 'EX', 'th', 'P', 'Q', 'S', 'PF']);
      const W = {
        Z: ['Z', s.Z, 'Ω', [zS], [Rr + X, Math.abs(Rr - X), (Rr * X) / Math.hypot(Rr, X)]],
        I: ['I', s.I, 'A', [zS, iS], [E / (Rr + X), E / Rr, E / X]],
        ER: ['E<sub>R</sub>', s.ER, 'V', [zS, iS, st('Resistor voltage:', `E<sub>R</sub> = I × R = ${show4(s.I, 'A')} × ${show(Rr, 'Ω')} = <b>${n2(s.ER)} V</b>`)], [s.EX, E * Rr / (Rr + X), E - s.EX]],
        EX: [es, s.EX, 'V', [zS, iS, st(`${L ? 'Inductor' : 'Capacitor'} voltage:`, `${es} = I × ${xs} = ${show4(s.I, 'A')} × ${show(X, 'Ω')} = <b>${n2(s.EX)} V</b>`)], [s.ER, E * X / (Rr + X), E - s.ER]],
        th: ['θ', Math.abs(s.th), '°', [st('Phase angle from the impedance triangle:', `θ = tan⁻¹(${xs} ÷ R) = tan⁻¹(${n2(X / ku)} ÷ ${n2(Rr / ku)}) = <b>${n2(Math.abs(s.th))}°</b>${L ? ' (E leads I)' : ' (E lags I, so Z = …∠−θ)'}`)], [Math.atan(Rr / X) * 180 / Math.PI, Math.atan(X / Rr), 90 - Math.abs(s.th) * 0.5]],
        P: ['P (true power)', s.P, 'W', [zS, iS, st('True power is used only by R:', `P = I²R = ${n4(s.I)}² × ${n2(Rr)} = <b>${show(s.P, 'W')}</b>`)], [E * E / Rr, E * s.I, s.Q]],
        Q: ['Q (reactive power)', s.Q, 'VAR', [zS, iS, st(`Reactive power is the ${L ? 'coil' : 'capacitor'}’s:`, `Q = I²${xs} = ${n4(s.I)}² × ${n2(X)} = <b>${show(s.Q, 'VAR')}</b>`)], [E * E / X, s.P, E * s.I]],
        S: ['S (apparent power)', s.S, 'VA', [zS, iS, st('Apparent power:', `S = E × I = ${E} × ${show4(s.I, 'A')} = <b>${show(s.S, 'VA')}</b> (or I²Z)`)], [s.P + s.Q, E * E / Rr, s.P]],
        PF: ['PF', s.PF * 100, '%', [zS, st('Power factor = cos θ = R ÷ Z (= P ÷ S):', `PF = ${n2(Rr)} ÷ ${n2(s.Z)} = ${(s.PF).toFixed(4)} = <b>${n2(s.PF * 100)}%</b>`)], [X / s.Z * 100, Rr / (Rr + X) * 100, 100]],
      }[what];
      if (Rr >= 1000) { W[3].unshift(st('Tip: work in kΩ and mA together, it keeps the numbers readable.', '')); }
      return numQ(R, { ...T, gen: `z-${k}-${what}`, fig, stem: `${given} What is ${W[0]}?`, label: W[0], x: W[1], u: W[2], steps: W[3], wrongs: W[4], abs: what === 'th', max: what === 'PF' ? 100 : null });
    }
    case 'serRL2': {
      // two resistors and two inductors in series, like the RL samples
      const r1 = pick(R, [27, 33, 43, 47, 60]), r2v = pick(R, [30, 47, 54, 56, 68]), x1 = pick(R, [40, 50, 60, 70]), x2 = pick(R, [30, 40, 50]);
      const Rt = r1 + r2v, Xt = x1 + x2, s = K.seriesRX(E, Rt, Xt);
      const fig = seriesCkt({ ac: true, src: `${E} V`, parts: [{ k: 'R', name: 'R_1', val: `${r1} Ω` }, { k: 'L', name: 'X_{L1}', val: `${x1} Ω` }, { k: 'R', name: 'R_2', val: `${r2v} Ω` }, { k: 'L', name: 'X_{L2}', val: `${x2} Ω` }] });
      const what = pick(R, ['Z', 'th', 'ER1', 'EL2', 'I']);
      const base0 = [st('Add like parts first:', `R<sub>T</sub> = ${r1} + ${r2v} = ${Rt} Ω; X<sub>LT</sub> = ${x1} + ${x2} = ${Xt} Ω`)];
      const zS = st('Impedance:', `Z = √(${Rt}² + ${Xt}²) = ${n2(s.Z)} Ω`), iS = st('Current:', `I = ${E} ÷ ${n2(s.Z)} = ${show4(s.I, 'A')}`);
      const W = {
        Z: ['Z<sub>T</sub>', s.Z, 'Ω', [...base0, zS], [Rt + Xt, Math.hypot(Rt, x1), Math.hypot(r1, Xt)]],
        th: ['θ', s.th, '°', [...base0, st('Angle:', `θ = tan⁻¹(${Xt} ÷ ${Rt}) = <b>${n2(s.th)}°</b>`)], [Math.atan(Rt / Xt) * 180 / Math.PI, Math.atan(x1 / r1) * 180 / Math.PI, Math.atan(x2 / r2v) * 180 / Math.PI]],
        ER1: [`the voltage drop on the ${r1} Ω resistor`, s.I * r1, 'V', [...base0, zS, iS, st('Ohm’s law on that resistor:', `E<sub>R1</sub> = ${show4(s.I, 'A')} × ${r1} = <b>${n2(s.I * r1)} V</b>`)], [E * r1 / Rt, s.I * Rt, E * r1 / (Rt + Xt)]],
        EL2: [`the voltage drop on the ${x2} Ω inductor`, s.I * x2, 'V', [...base0, zS, iS, st('Ohm’s law on that reactance:', `E<sub>L2</sub> = ${show4(s.I, 'A')} × ${x2} = <b>${n2(s.I * x2)} V</b>`)], [E * x2 / Xt, s.I * Xt, E * x2 / (Rt + Xt)]],
        I: ['the circuit current', s.I, 'A', [...base0, zS, iS], [E / (Rt + Xt), E / Rt, E / Xt]],
      }[what];
      return numQ(R, { ...T, gen: `z-serRL2-${what}`, fig, stem: `A series RL circuit has two resistors (${r1} Ω and ${r2v} Ω) and two inductors (X<sub>L</sub> = ${x1} Ω and ${x2} Ω). The applied voltage is ${E} V. What is ${W[0]}?`, label: W[0].startsWith('the') ? (what === 'I' ? 'I' : what === 'ER1' ? 'E<sub>R1</sub>' : 'E<sub>L2</sub>') : W[0], x: W[1], u: W[2], steps: W[3], wrongs: W[4], abs: what === 'th' });
    }
    case 'parRC': case 'parRL': {
      const [Rr, X] = rxPair(R), C1 = k === 'parRC', p = C1 ? K.parallelRC(E, Rr, X) : K.parallelRL(E, Rr, X);
      const xs = C1 ? 'X<sub>C</sub>' : 'X<sub>L</sub>', ix = C1 ? 'I<sub>C</sub>' : 'I<sub>L</sub>', IX = C1 ? p.IC : p.IL;
      const fig = parallelCkt({ ac: true, src: `${E} V`, parts: [{ k: 'R', name: 'R', val: show(Rr, 'Ω') }, { k: C1 ? 'C' : 'L', name: C1 ? 'X_C' : 'X_L', val: show(X, 'Ω') }] });
      const given = `In an ${C1 ? 'RC' : 'RL'} parallel circuit, E<sub>T</sub> = ${E} V, R = ${show(Rr, 'Ω')}, and ${xs} = ${show(X, 'Ω')}.`;
      const irS = st('Each branch has the full voltage across it:', `I<sub>R</sub> = E ÷ R = ${E} ÷ ${show(Rr, 'Ω')} = ${show4(p.IR, 'A')}`);
      const ixS = st('', `${ix} = E ÷ ${xs} = ${E} ÷ ${show(X, 'Ω')} = ${show4(IX, 'A')}`);
      const itS = st('Total current (Pythagoras on the branch currents):', `I<sub>T</sub> = √(I<sub>R</sub>² + ${ix}²) = ${show4(p.IT, 'A')}`);
      const what = o.what || pick(R, ['IR', 'IX', 'IT', 'Z', 'th', 'P', 'Q', 'S', 'PF']);
      const W = {
        IR: ['I<sub>R</sub>', p.IR, 'A', [st('The resistor has the full source voltage across it:', `I<sub>R</sub> = E ÷ R = ${E} ÷ ${show(Rr, 'Ω')} = <b>${show(p.IR, 'A')}</b>`)], [IX, p.IT, E / Math.hypot(Rr, X)]],
        IX: [ix, IX, 'A', [st(`The ${C1 ? 'capacitor' : 'coil'} has the full source voltage across it:`, `${ix} = E ÷ ${xs} = ${E} ÷ ${show(X, 'Ω')} = <b>${show(IX, 'A')}</b>`)], [p.IR, p.IT, E / Math.hypot(Rr, X)]],
        IT: ['I<sub>T</sub>', p.IT, 'A', [irS, ixS, itS], [p.IR + IX, E / Math.hypot(Rr, X), Math.abs(p.IR - IX)]],
        Z: ['Z', p.Z, 'Ω', [irS, ixS, itS, st('Impedance from Ohm’s law (or R·X ÷ √(R² + X²)):', `Z = E ÷ I<sub>T</sub> = ${E} ÷ ${show4(p.IT, 'A')} = <b>${show(p.Z, 'Ω')}</b>`)], [Math.hypot(Rr, X), (Rr * X) / (Rr + X), Rr + X]],
        th: ['the phase angle θ', Math.abs(p.th), '°', [irS, ixS, st('Angle of the current triangle (in parallel use the currents, so R is on top):', `θ = tan⁻¹(${ix} ÷ I<sub>R</sub>) = tan⁻¹(R ÷ ${xs}) = tan⁻¹(${n2(Rr / (Rr >= 1000 ? 1000 : 1))} ÷ ${n2(X / (Rr >= 1000 ? 1000 : 1))}) = <b>${n2(Math.abs(p.th))}°</b>`)], [Math.atan(X / Rr) * 180 / Math.PI, Math.atan(Rr / X), 90]],
        P: ['P', p.P, 'W', [irS, st('True power is only in the resistor:', `P = E × I<sub>R</sub> = ${E} × ${show4(p.IR, 'A')} = <b>${show(p.P, 'W')}</b>`)], [E * IX, E * p.IT, E * E / X]],
        Q: ['the reactive power', p.Q, 'VAR', [ixS, st('Reactive power is only in the reactive branch:', `Q = E × ${ix} = ${E} × ${show4(IX, 'A')} = <b>${show(p.Q, 'VAR')}</b>`)], [E * p.IR, E * p.IT, E * E / Math.hypot(Rr, X)]],
        S: ['the apparent power', p.S, 'VA', [irS, ixS, itS, st('Apparent power:', `S = E × I<sub>T</sub> = ${E} × ${show4(p.IT, 'A')} = <b>${show(p.S, 'VA')}</b>`)], [p.P + p.Q, E * E / (Rr + X), p.P]],
        PF: ['the power factor', p.PF * 100, '%', [irS, ixS, itS, st('PF = P ÷ S = I<sub>R</sub> ÷ I<sub>T</sub> (= cos θ):', `PF = ${show4(p.IR, 'A')} ÷ ${show4(p.IT, 'A')} = <b>${n2(p.PF * 100)}%</b>`)], [IX / p.IT * 100, Rr / Math.hypot(Rr, X) * 100, 100]],
      }[what];
      return numQ(R, { ...T, gen: `z-${k}-${what}`, fig, stem: `${given} What is ${W[0]}?`, label: W[0].replace(/^the /, '').replace('phase angle ', ''), x: W[1], u: W[2], steps: W[3], wrongs: W[4], abs: what === 'th', max: what === 'PF' ? 100 : null, note: what === 'th' ? 'Parallel trap: the angle uses R ÷ X (currents), not X ÷ R like a series circuit.' : null });
    }
    case 'rlc': {
      const Rr = pick(R, [100, 220, 330, 470, 560]), XL = pick(R, [150, 207, 300, 500, 829]), XC = pick(R, [100, 199, 400, 600, 796].filter(v => v !== XL));
      const s = K.seriesRLC(E, Rr, XL, XC);
      const fig = seriesCkt({ ac: true, src: `${E} V`, parts: [{ k: 'R', name: 'R', val: `${Rr} Ω` }, { k: 'L', name: 'X_L', val: `${XL} Ω` }, { k: 'C', name: 'X_C', val: `${XC} Ω` }] });
      const what = pick(R, ['Z', 'th', 'I', 'nature']);
      const base0 = [st('Net reactance (X<sub>L</sub> and X<sub>C</sub> cancel each other):', `X = X<sub>L</sub> − X<sub>C</sub> = ${XL} − ${XC} = ${n2(s.X)} Ω (${s.nature})`), st('Impedance:', `Z = √(R² + X²) = √(${Rr}² + ${Math.abs(s.X)}²) = ${n2(s.Z)} Ω`)];
      if (what === 'nature') return mcQ(R, { topic: 'impedance', gen: 'z-rlc-nature', fig, stem: `A series RLC circuit has R = ${Rr} Ω, X<sub>L</sub> = ${XL} Ω and X<sub>C</sub> = ${XC} Ω. The circuit behaves as…`, options: [XL > XC ? 'inductive: E leads I' : 'capacitive: E lags I', XL > XC ? 'capacitive: E lags I' : 'inductive: E leads I', 'purely resistive (resonant)', 'open circuit'], steps: base0.slice(0, 1), why: 'The bigger reactance wins.' });
      const W = {
        Z: ['Z', s.Z, 'Ω', base0, [Math.hypot(Rr, XL + XC), Rr + XL - XC, Math.hypot(Rr, XL)]],
        th: ['θ (with its sign: + inductive, − capacitive)', s.th, '°', [...base0, st('Angle:', `θ = tan⁻¹(X ÷ R) = tan⁻¹(${n2(s.X)} ÷ ${Rr}) = <b>${n2(s.th)}°</b>`)], [-s.th, Math.atan(Rr / s.X) * 180 / Math.PI, Math.atan((XL + XC) / Rr) * 180 / Math.PI]],
        I: ['I', s.I, 'A', [...base0, st('Current:', `I = E ÷ Z = ${E} ÷ ${n2(s.Z)} = <b>${show(s.I, 'A')}</b>`)], [E / (Rr + XL + XC), E / Rr, E / Math.hypot(Rr, XL + XC)]],
      }[what];
      return numQ(R, { ...T, gen: `z-rlc-${what}`, fig, stem: `A series RLC circuit: E = ${E} V, R = ${Rr} Ω, X<sub>L</sub> = ${XL} Ω, X<sub>C</sub> = ${XC} Ω. What is ${W[0]}?`, label: what === 'th' ? 'θ' : W[0], x: W[1], u: W[2], steps: W[3], wrongs: W[4], allowNeg: what === 'th' });
    }
    case 'polar': {
      const [Rr, X0] = rxPair(R), X = X0 * (chance(R, 0.5) ? -1 : 1), Z = toPolar(Rr, X);
      const q = complexLikeZ(R, Rr, X, Z);
      return q;
    }
    case 'res': {
      if (chance(R, 0.5)) {
        const L = pick(R, [10, 50, 100, 200]) * 1e-3, Cv = pick(R, [1, 10, 22, 47, 100]) * 1e-6, fr = K.fRes(L, Cv);
        return numQ(R, { ...T, gen: 'z-fres', stem: `At what frequency does a ${show(L, 'H')} inductor resonate with a ${show(Cv, 'F')} capacitor?`, label: 'f<sub>r</sub>', x: fr, u: 'Hz', steps: [st('Resonance is where X<sub>L</sub> = X<sub>C</sub>, which gives', `f<sub>r</sub> = 1 ÷ (2π√(LC)) = 1 ÷ (2π√(${show(L, 'H')} × ${show(Cv, 'F')})) = <b>${show(fr, 'Hz')}</b>`)], wrongs: [1 / (2 * Math.PI * L * Cv), 1 / Math.sqrt(L * Cv), fr * 2 * Math.PI] });
      }
      const Rr = pick(R, [47, 100, 220, 330]), X = pick(R, [200, 500, 1000]);
      return mcQ(R, { topic: 'impedance', gen: 'z-res', stem: `A series RLC circuit has R = ${Rr} Ω and X<sub>L</sub> = X<sub>C</sub> = ${X} Ω. What is Z?`, options: [`${Rr} Ω (resonance: the reactances cancel)`, `${n2(Math.hypot(Rr, X))} Ω`, `${Rr + 2 * X} Ω`, '0 Ω'], why: 'At resonance X<sub>L</sub> − X<sub>C</sub> = 0, so Z = R and θ = 0°: current is at its maximum and in phase with the voltage.' });
    }
    default: return mcQ(R, { topic: 'impedance', gen: 'z-concept', ...pick(R, Z_CONCEPTS) });
  }
}
function complexLikeZ(R, Rr, X, Z) {
  const L = X > 0;
  const q = base({ topic: 'impedance', gen: 'z-polar', stem: `A series circuit has R = ${show(Rr, 'Ω')} and ${L ? 'X<sub>L</sub>' : 'X<sub>C</sub>'} = ${show(Math.abs(X), 'Ω')}. Write Z in rectangular and then polar form. What is Z in polar form?`, plane: Rr < 1000 ? { a: Rr, b: X } : { a: Rr / 1000, b: X / 1000 },
    steps: [st(`Rectangular: R is real, ${L ? 'X<sub>L</sub> is +j' : 'X<sub>C</sub> is −j'}.`, `Z = ${fmtRect(Rr, X)} Ω`), st('Magnitude:', `|Z| = √(${n2(Rr)}² + ${n2(Math.abs(X))}²) = ${show(Z.M, 'Ω')}`), st('Angle:', `θ = tan⁻¹(${n2(X)} ÷ ${n2(Rr)}) = ${n2(Z.th)}°`), st('Answer:', `<b>Z = ${show(Z.M, 'Ω')} ∠${n2(Z.th)}°</b>`)] });
  const e = eng(Z.M, 'Ω');
  q.fields = [{ label: '|Z|', unit: e.unit, ans: Z.M / e.m, rel: 0.006 }, { label: 'Angle θ', unit: '°', ans: Z.th, angle: true, tol: 0.2 }];
  q.answer = `${e.s} ∠${n2(Z.th)}°`;
  const opt = (M, th) => `${eng(M, 'Ω').s} ∠${n2(th)}°`;
  const opts = [opt(Z.M, Z.th), opt(Z.M, -Z.th), opt(Rr + Math.abs(X), Z.th), opt(Z.M, Math.sign(X) * (90 - Math.abs(Z.th)))];
  const uniq = [...new Set(opts)];
  while (uniq.length < 4) uniq.push(opt(Z.M * (1 + uniq.length * 0.2), Z.th));
  const idx = shuffle(R, [0, 1, 2, 3]);
  q.options = idx.map(i => uniq[i]); q.correct = idx.indexOf(0);
  return finish(R, q, 'mix');
}
const Z_CONCEPTS = [
  { stem: 'In an RC parallel circuit, the voltage across the resistor and the voltage across the capacitor are…', options: ['in phase (it’s the same voltage)', 'less than 90° apart, resistor lagging', '90° apart', '180° apart'], why: 'Parallel branches share the same two nodes, so they have the same voltage, at the same moment.' },
  { stem: 'In an RC parallel circuit, the capacitor current is ___ out of phase with the resistor current.', options: ['90°', '60°', '180°', '0°'], why: 'I<sub>R</sub> is in phase with E; I<sub>C</sub> leads E by 90°. So they are 90° apart.' },
  { stem: 'Dividing a circuit’s total applied voltage by its total impedance gives the total…', options: ['current', 'power', 'VA', 'VARs'], why: 'Ohm’s law for AC: I = E ÷ Z.' },
  { stem: 'In a series circuit, the total ___ is the sum of the individual resistors.', options: ['resistance', 'current', 'voltage', 'amperage'], why: 'Resistances in series add. (Voltages add too, but as phasors once reactance is involved.)' },
  { stem: 'The impedance of a series RC circuit written in polar form has a ___ angle.', options: ['negative', 'positive', 'zero', '90°'], why: 'Z = R − jX<sub>C</sub> sits below the real axis (quadrant IV).' },
  { stem: 'The phase angle of a series RL or RC circuit is always…', options: ['between 0° and 90°', 'exactly 90°', 'more than 90°', 'exactly 0°'], why: 'With some R and some X the triangle has an angle between 0° and 90°.' },
  { stem: 'In a series RL circuit, why can’t you just add E<sub>R</sub> and E<sub>L</sub> to get E<sub>T</sub>?', options: ['They are 90° out of phase, so they add as a right triangle', 'Because the current is different in each part', 'Because inductors have no voltage', 'You can: E<sub>T</sub> = E<sub>R</sub> + E<sub>L</sub>'], why: 'E<sub>T</sub> = √(E<sub>R</sub>² + E<sub>L</sub>²). Measured drops "add up" to more than the supply because they peak at different times.' },
];

/* =================================================================== power triangle */
function pqQ(R, o = {}) {
  const k = o.only || pick(R, ['sumPQ', 'measured', 'fromPQ', 'pfS', 'names', 'names', 'rlc', 'serRLP']);
  const T = { topic: 'power', form: o.form };
  switch (k) {
    case 'sumPQ': {
      const P1 = pick(R, [5, 7, 10, 12, 20]), P2 = pick(R, [8, 12, 15, 30]), Q1 = pick(R, [6, 15, 20]), Q2 = pick(R, [8, 10, 25]), E = pick(R, [120, 240]);
      const P = P1 + P2, Q = Q1 + Q2, S = Math.hypot(P, Q), I = S / E;
      return numQ(R, { ...T, gen: 'pq-sum', stem: `A series RL circuit has two resistors and two inductors. The resistors dissipate ${P1} W and ${P2} W. The inductors take ${Q1} VAR and ${Q2} VAR. The applied voltage is ${E} V. What is the circuit current?`, label: 'I', x: I, u: 'A', steps: [st('Add like powers:', `P = ${P1} + ${P2} = ${P} W; Q = ${Q1} + ${Q2} = ${Q} VAR`), st('Apparent power (power triangle):', `S = √(P² + Q²) = √(${P}² + ${Q}²) = ${n2(S)} VA`), st('S = E × I, so', `I = S ÷ E = ${n2(S)} ÷ ${E} = <b>${show(I, 'A')}</b>`)], wrongs: [E / S, (P + Q) / E, P / E], note: 'Watch the division: I = S ÷ E. Dividing E ÷ S gives a big number that isn’t a current.' });
    }
    case 'measured': {
      const E = 120, Rr = pick(R, [100, 150, 200, 75]), I = pick(R, [0.5, 0.715, 0.8, 1.2, 0.4].filter(i => i * Rr <= 0.9 * E)); // I·R < E, else P would exceed S = E·I
      const P = I * I * Rr;
      return numQ(R, { ...T, gen: 'pq-meas', stem: `You measure a series LR circuit on 60 Hz: the voltmeter reads ${E} V and the clamp-on ammeter ${I} A. The resistor is ${Rr} Ω. What is the true power?`, label: 'P', x: P, u: 'W', steps: [st('True power is only what the resistor turns into heat:', `P = I²R = ${I}² × ${Rr} = <b>${n2(P)} W</b>`)], wrongs: [E * I, E * E / Rr, I * Rr], note: 'E × I gives VA (apparent), not watts.' });
    }
    case 'fromPQ': {
      const [P, Q] = pick(R, [[30, 40], [60, 80], [120, 90], [500, 1200], [800, 600], [24, 7], [150, 200]]), r = K.powerFromPQ(P, Q);
      const what = pick(R, ['S', 'PF', 'th']);
      const W = {
        S: ['S', r.S, 'VA', [st('Pythagoras on the power triangle:', `S = √(P² + Q²) = √(${P}² + ${Q}²) = <b>${n2(r.S)} VA</b>`)], [P + Q, Math.abs(P - Q), P * Q / 100]],
        PF: ['PF', r.PF * 100, '%', [st('Apparent power:', `S = √(${P}² + ${Q}²) = ${n2(r.S)} VA`), st('PF = P ÷ S:', `PF = ${P} ÷ ${n2(r.S)} = <b>${n2(r.PF * 100)}%</b>`)], [Q / r.S * 100, P / (P + Q) * 100, Q / P * 100]],
        th: ['θ', r.th, '°', [st('Angle of the power triangle:', `θ = tan⁻¹(Q ÷ P) = tan⁻¹(${Q} ÷ ${P}) = <b>${n2(r.th)}°</b>`)], [90 - r.th, Math.atan(P / Q), r.th / 2]],
      }[what];
      return numQ(R, { ...T, gen: `pq-from-${what}`, stem: `A load takes P = ${P} W of true power and Q = ${Q} VAR of reactive power. What is ${what === 'S' ? 'the apparent power S' : what === 'PF' ? 'the power factor' : 'the power-factor angle θ'}?`, label: W[0], x: W[1], u: W[2], steps: W[3], wrongs: W[4], max: what === 'PF' ? 100 : null });
    }
    case 'pfS': {
      const S = pick(R, [100, 250, 500, 1000, 1500]), pf = pick(R, [0.6, 0.75, 0.8, 0.85, 0.9]);
      const P = S * pf, Q = S * Math.sqrt(1 - pf * pf);
      const what = pick(R, ['P', 'Q']);
      return numQ(R, { ...T, gen: `pq-pfS-${what}`, stem: `A motor draws S = ${S} VA at a power factor of ${n2(pf * 100)}% (lagging). What is ${what === 'P' ? 'the true power P' : 'the reactive power Q'}?`, label: what, x: what === 'P' ? P : Q, u: what === 'P' ? 'W' : 'VAR', steps: what === 'P' ? [st('PF = P ÷ S, so', `P = S × PF = ${S} × ${pf} = <b>${n2(P)} W</b>`)] : [st('True power first:', `P = S × PF = ${S} × ${pf} = ${n2(P)} W`), st('Then the triangle:', `Q = √(S² − P²) = √(${S}² − ${n2(P)}²) = <b>${n2(Q)} VAR</b>`)], wrongs: what === 'P' ? [Q, S / pf, S * (1 - pf)] : [P, S - P, S * (1 - pf)] });
    }
    case 'rlc': {
      const QL = pick(R, [50, 80, 120, 200]), QC = pick(R, [30, 60, 90, 150].filter(v => v !== QL)), P = pick(R, [60, 100, 160]);
      const Qn = QL - QC, S = Math.hypot(P, Qn);
      return numQ(R, { ...T, gen: 'pq-rlc', stem: `In an RLC circuit, P = ${P} W, the inductor takes ${QL} VAR and the capacitor ${QC} VAR. What is the apparent power?`, label: 'S', x: S, u: 'VA', steps: [st('Inductive and capacitive VARs cancel:', `Q<sub>net</sub> = Q<sub>L</sub> − Q<sub>C</sub> = ${QL} − ${QC} = ${n2(Qn)} VAR`), st('Power triangle:', `S = √(${P}² + ${Math.abs(Qn)}²) = <b>${n2(S)} VA</b>`)], wrongs: [Math.hypot(P, QL + QC), P + QL + QC, Math.hypot(P, QL)] });
    }
    case 'serRLP': { const q = zQ(R, { ...o, only: pick(R, ['serRL', 'parRC']), what: pick(R, ['P', 'Q', 'S', 'PF']) }); q.topic = 'power'; return q; }
    default: return mcQ(R, { topic: 'power', gen: 'pq-names', ...pick(R, PQ_CONCEPTS) });
  }
}
const PQ_CONCEPTS = [
  { stem: 'Which power is called “wattless” power?', options: ['Reactive power (VAR)', 'True power (W)', 'Apparent power (VA)', 'Peak power'], why: 'Reactive power sloshes back and forth between source and L or C; it does no lasting work.' },
  { stem: 'Which power is called “quadrature” power?', options: ['VARs (reactive)', 'Watts (true)', 'VA (apparent)', 'None of these'], why: 'Reactive power sits at 90° (in quadrature) to true power on the triangle.' },
  { stem: 'Apparent power is measured in…', options: ['volt-amperes (VA)', 'watts (W)', 'VARs', 'joules'], why: 'S = E × I with no angle: VA.' },
  { stem: 'Power factor is the ratio of…', options: ['true power to apparent power', 'apparent power to true power', 'apparent to reactive power', 'reactive to apparent power'], why: 'PF = P ÷ S = cos θ.' },
  { stem: 'The cosine of the angle θ between voltage and current is equal to the…', options: ['power factor', 'watts', 'VARs', 'volt-amperes'], why: 'PF = cos θ.' },
  { stem: 'A power factor of 1 (100%) means the load is…', options: ['purely resistive', 'purely reactive', 'shorted', 'open'], why: 'θ = 0°, so S = P and Q = 0.' },
  { stem: 'In a power triangle, true power lies on the…', options: ['horizontal axis', 'vertical axis', '45° line', 'hypotenuse'], why: 'P is the base (real axis), Q goes straight up or down, S is the hypotenuse.' },
  { stem: 'An inductive load (a motor) has a ___ power factor.', options: ['lagging', 'leading', 'unity', 'negative'], why: 'In an inductive load the current lags the voltage (ELI).' },
];

/* =================================================================== wye-delta and 3-phase */
function y3Q(R, o = {}) {
  const k = o.only || pick(R, ['line', 'phase', 'd2y', 'y2d', 'concept']);
  const T = { topic: 'threephase', form: o.form };
  switch (k) {
    case 'line': { const v = pick(R, [120, 277, 347, 127]); return numQ(R, { ...T, gen: 'y3-line', stem: `A wye (star) supply has ${v} V from each line to neutral. What is the line-to-line voltage?`, label: 'V<sub>line</sub>', x: K.lineFromPhase(v), u: 'V', steps: [st('In a wye, line voltage = √3 (1.732) × phase voltage:', `V<sub>L</sub> = √3 × ${v} = <b>${n2(K.lineFromPhase(v))} V</b>`), st('So 120 V phase gives the familiar 208 V.', '')], wrongs: [2 * v, v / 1.732, 3 * v] }); }
    case 'phase': { const v = pick(R, [208, 480, 600]); return numQ(R, { ...T, gen: 'y3-phase', stem: `A 4-wire wye system is ${v} V line to line. What is the voltage from any line to neutral?`, label: 'V<sub>phase</sub>', x: K.phaseFromLine(v), u: 'V', steps: [st('Divide by √3 (1.732):', `V<sub>ph</sub> = ${v} ÷ √3 = <b>${n2(K.phaseFromLine(v))} V</b>`)], wrongs: [v / 2, v * 1.732, v / 3] }); }
    case 'd2y': {
      const [a, b, c] = [pick(R, [30, 60, 90, 100, 120]), pick(R, [30, 60, 90, 100, 150]), pick(R, [20, 60, 80, 100, 120])];
      const y = K.deltaToWye(a, b, c);
      return numQ(R, { ...T, gen: 'y3-d2y', stem: `A delta has R<sub>AB</sub> = ${a} Ω, R<sub>BC</sub> = ${b} Ω and R<sub>CA</sub> = ${c} Ω. Convert it to a wye. What is the arm at A (R<sub>A</sub>)?`, label: 'R<sub>A</sub>', x: y.A, u: 'Ω', steps: [st('Delta → wye: product of the two sides touching that node, over the sum of all three.', `R<sub>A</sub> = (R<sub>AB</sub> × R<sub>CA</sub>) ÷ (R<sub>AB</sub> + R<sub>BC</sub> + R<sub>CA</sub>) = (${a} × ${c}) ÷ ${a + b + c} = <b>${n2(y.A)} Ω</b>`)], wrongs: [y.B, y.C, (a * b) / (a + b)] });
    }
    case 'y2d': {
      const [A, B, Cc] = [pick(R, [10, 20, 30, 40]), pick(R, [10, 20, 30, 60]), pick(R, [10, 20, 40, 50])];
      const d = K.wyeToDelta(A, B, Cc), p = A * B + B * Cc + Cc * A;
      return numQ(R, { ...T, gen: 'y3-y2d', stem: `A wye has arms R<sub>A</sub> = ${A} Ω, R<sub>B</sub> = ${B} Ω and R<sub>C</sub> = ${Cc} Ω. Convert it to a delta. What is R<sub>AB</sub>?`, label: 'R<sub>AB</sub>', x: d.AB, u: 'Ω', steps: [st('Wye → delta: sum of the products of pairs, over the arm opposite that side.', `ΣRR = ${A}·${B} + ${B}·${Cc} + ${Cc}·${A} = ${p}`), st('R<sub>AB</sub> is opposite arm C:', `R<sub>AB</sub> = ${p} ÷ ${Cc} = <b>${n2(d.AB)} Ω</b>`)], wrongs: [d.BC, d.CA, A + B] });
    }
    default: return mcQ(R, { topic: 'threephase', gen: 'y3-concept', ...pick(R, Y3_CONCEPTS) });
  }
}
const Y3_CONCEPTS = [
  { stem: 'In a three-phase supply, the phases are ___ apart.', options: ['120°', '90°', '180°', '60°'], why: '360° shared by three phases.' },
  { stem: 'A standard delta connection (no neutral) gives you…', options: ['line-to-line voltages only', 'both line-to-neutral and line-to-line voltages', 'only 120 V circuits', 'DC'], why: 'There is no neutral point, so every measurement is between two lines.' },
  { stem: 'A 4-wire 208/120 V wye system provides…', options: ['120 V line to neutral and 208 V line to line', '208 V line to neutral and 120 V line to line', 'only 208 V', 'only 120 V'], why: '208 ÷ 1.732 ≈ 120.' },
  { stem: 'In a wye network, how many resistors are between any two terminals?', options: ['two', 'one', 'three', 'none'], why: 'In a wye every path between terminals goes through two arms; in a delta there is one resistor directly between each pair.' },
  { stem: 'Why is three-phase used for big motors and industry?', options: ['More power, smoother delivery, less conductor material', 'It is cheaper for homes', 'It needs no neutral ever', 'It runs at a higher frequency'], why: 'The phases overlap so power never drops to zero, and it moves more power per kilogram of copper.' },
];

/* =================================================================== registry */
export const TOPIC_GEN = { rc: rcQ, rl: rlQ, ac: acQ, reactance: xQ, impedance: zQ, power: pqQ, threephase: y3Q };

/** One practice question for a topic. form: 'mc' | 'in' | 'mix' */
export function topicQ(R, topic, form = 'mix') {
  if (topic === 'complex') return complexQ(R, 'mixed', 2, form === 'mix' ? undefined : form);
  return TOPIC_GEN[topic](R, { form });
}

/** The mock final: ~20 questions, weighted toward R⇄P and the sample styles. Deterministic for a seed. */
export const MOCK_PLAN = [
  ['complex', 'r2p', 1], ['complex', 'p2r', 1], ['complex', 'r2p', 3], ['complex', 'p2r', 3], ['complex', 'ops', 2], ['impedance', 'polar'],
  ['impedance', 'serRL'], ['impedance', 'serRL2'], ['impedance', 'parRC'], ['impedance', 'parRC'], ['impedance', 'rlc'], ['impedance', 'concept'],
  ['power', 'sumPQ'], ['power', 'fromPQ'], ['power', 'names'],
  ['reactance', 'cfrom'], ['reactance', 'eli'],
  ['rc', 'vc'], ['rl', 'tau'], ['ac', 'rmspp'],
];
export function mockSet(seed) {
  const R = rng(seed);
  return MOCK_PLAN.map(([topic, only, level]) => {
    if (topic === 'complex') return complexQ(R, only, level, 'mc');
    return TOPIC_GEN[topic](R, { only, form: 'mc' });
  });
}

/** Full-course practice mix (22 questions): 10 early-course units (1A-6) + 12 later-course topics
 *  including wye-delta & 3-phase, RC/RL transients, AC basics, complex R<->P, reactance, impedance,
 *  and the power triangle. Deterministic for a seed. Not presented as official exam weighting. */
export const FULL_PLAN = [
  ['unit1a'], ['unit1b'], ['unit1c'], ['unit2a'], ['unit2b'],
  ['unit3a'], ['unit4a'], ['unit4b'], ['unit5'], ['unit6'],
  ['threephase', 'd2y'], ['threephase', 'line'],
  ['rc', 'vc'], ['rl', 'tau'],
  ['ac', 'rmspp'],
  ['complex', 'r2p', 2], ['complex', 'p2r', 3],
  ['reactance', 'cfrom'],
  ['impedance', 'serRL'], ['impedance', 'parRC'],
  ['power', 'sumPQ'], ['power', 'fromPQ'],
];

export function fullMockSet(seed) {
  const R = rng(seed);
  return FULL_PLAN.map(([topic, only, level]) => {
    if (EARLY_GEN[topic]) return earlyQ(R, topic);
    if (topic === 'complex') return complexQ(R, only, level, 'mc');
    return TOPIC_GEN[topic](R, { only, form: 'mc' });
  });
}

export { shuffle, pick, EARLY_GEN, earlyQ };
