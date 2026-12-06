// figs.js - SVG drawings for the theory-final section: the complex plane with its right triangle,
// circuits with R, L and C, exponential curves, sine waves, phasor and power triangles, wye and delta.
// Strings only (no DOM), coloured through CSS classes so light and dark both work.
import { svg, wire, dot, node, text, res, cap, battery, acsrc, sw, rres, sub } from '../labs/svg.js';
import { toPolar, refAngle, n2, fmtRect, fmtPolar, DEG } from './cx.js';

const f1 = x => Number(x.toFixed(1));

/* =================================================================== complex plane */
/**
 * The complex plane with a point a + jb, its vector, the right triangle (a along the real axis,
 * b straight up or down), and the angle θ measured from the positive real axis.
 * o: { a, b, range, tri, angle, ref, size, labels, title }
 */
export function planeBody(o) {
  const { a, b } = o;
  const S = o.size || 400, c = S / 2, pad = 34;
  const range = o.range || niceRange(Math.max(Math.abs(a), Math.abs(b), 1));
  const k = (c - pad) / range;
  const X = v => f1(c + v * k), Y = v => f1(c - v * k);
  const step = gridStep(range);
  let g = '';
  for (let v = -range; v <= range + 1e-9; v += step) {
    if (Math.abs(v) < 1e-9) continue;
    g += `<path class="fn-grid" d="M${X(v)},${Y(-range)} V${Y(range)} M${X(-range)},${Y(v)} H${X(range)}"/>`;
  }
  // tick labels at the ends of the axes
  const tl = (x, y, s, an = 'middle') => `<text class="fn-tick" x="${x}" y="${y}" text-anchor="${an}">${s}</text>`;
  g += tl(X(range), c + 18, n2(range)) + tl(X(-range), c + 18, '−' + n2(range));
  g += tl(c - 6, Y(range) + 5, 'j' + n2(range), 'end') + tl(c - 6, Y(-range) + 5, '−j' + n2(range), 'end');
  // axes
  g += `<path class="fn-axis" d="M${X(-range) - 8},${c} H${X(range) + 10} M${c},${Y(-range) + 8} V${Y(range) - 10}"/>`;
  g += `<path class="fn-axhead" d="M${X(range) + 10},${c} l-9,-5 v10 Z M${c},${Y(range) - 10} l-5,9 h10 Z"/>`;
  // 'Real' sits above the axis end, unless the point's b label would land there (point far right, above the axis)
  const realLow = a != null && b != null && a > 0.55 * range && b > 0;
  g += `<text class="fn-axl" x="${X(range) + 4}" y="${realLow ? c + 40 : c - 10}" text-anchor="end">Real</text>`;
  g += `<text class="fn-axl" x="${c + 10}" y="${Y(range) - 2}" text-anchor="start">Imaginary (j)</text>`;
  if (o.quads) {
    const q = (x, y, s) => `<text class="fn-quad" x="${x}" y="${y}" text-anchor="middle">${s}</text>`;
    g += q(c + (c - pad) / 2, pad + 22, 'I') + q(c - (c - pad) / 2, pad + 22, 'II') + q(c - (c - pad) / 2, S - pad - 10, 'III') + q(c + (c - pad) / 2, S - pad - 10, 'IV');
  }
  if (a == null || b == null) return { body: g, S };

  const px = X(a), py = Y(b);
  const { M, th } = toPolar(a, b);
  let t = '';
  if (o.tri !== false && a !== 0 && b !== 0) {
    t += `<path class="fn-leg re" d="M${c},${c} H${px}"/>`;
    t += `<path class="fn-leg im" d="M${px},${c} V${py}"/>`;
    // right-angle box
    const sx = a > 0 ? -1 : 1, sy = b > 0 ? -1 : 1, bx = 9;
    t += `<path class="fn-rt" d="M${px + sx * bx},${c} V${c + sy * bx} H${px}"/>`;
  }
  if (M > 0) {
    // θ arc from +real axis, going counter-clockwise for + angles, clockwise for − angles
    if (o.angle !== false && th !== 0) {
      const r = Math.min(46, Math.max(22, Math.hypot(px - c, py - c) * 0.32));
      const ex = c + r * Math.cos(th / DEG), ey = c - r * Math.sin(th / DEG);
      const large = Math.abs(th) > 180 ? 1 : 0, sweep = th > 0 ? 0 : 1;
      t += `<path class="fn-arc" d="M${c + r},${c} A${r},${r} 0 ${large} ${sweep} ${f1(ex)},${f1(ey)}"/>`;
      const mid = th / 2 / DEG, lr = r + 16;
      t += `<text class="fn-angl" x="${f1(c + lr * Math.cos(mid))}" y="${f1(c - lr * Math.sin(mid) + 5)}" text-anchor="middle">θ</text>`;
    }
    // the reference angle inside the triangle, when it differs from θ (quadrants II and III)
    if (o.ref !== false && a < 0 && b !== 0) {
      const r = 30, ra = refAngle(a, b);
      const ex = c - r * Math.cos(ra / DEG), ey = c - Math.sign(b) * r * Math.sin(ra / DEG);
      t += `<path class="fn-arc ref" d="M${c - r},${c} A${r},${r} 0 0 ${b > 0 ? 1 : 0} ${f1(ex)},${f1(ey)}"/>`;
    }
    t += `<path class="fn-vec" d="M${c},${c} L${px},${py}"/>`;
  }
  t += `<circle class="fn-pt" cx="${px}" cy="${py}" r="7"/>`;
  if (o.labels !== false) {
    const lab = (x, y, s, cl, an = 'middle') => `<text class="${cl}" x="${f1(x)}" y="${f1(y)}" text-anchor="${an}">${s}</text>`;
    const thin = Math.abs(py - c) < 60 && a !== 0 && b !== 0;   // a flat triangle: no room for labels inside it
    if (a !== 0 && b !== 0 && o.tri !== false) {
      t += lab((c + px) / 2, c + (b > 0 ? 20 : -10), `a = ${n2(a)}`, 'fn-lre');
      const edge = Math.abs(a) > 0.6 * range;
      if (thin || edge) {
        // beside the point, above it (b > 0) or below it (b < 0); toward the middle when the point is near the edge
        const toward = a > 0 ? 'end' : 'start', away = a > 0 ? 'start' : 'end';
        t += lab(edge ? px : px + (a > 0 ? 12 : -12), edge ? py + (b > 0 ? -16 : 30) : py + 6, `b = ${n2(b)}`, 'fn-lim', edge ? toward : away);
      } else {
        t += lab(px + (a > 0 ? 8 : -8), (c + py) / 2 + 5, `b = ${n2(b)}`, 'fn-lim', a > 0 ? 'start' : 'end');
      }
    }
    if (M > 0) {
      if (thin) {
        // a flat triangle has no room for M beside the arrow: right half, stack it clear above (or below) the point;
        // left half, put it across the axis under (or over) the a label, away from the big θ arc
        if (a > 0) t += lab(c + 8, b > 0 ? Math.min(py, c) - 44 : Math.max(py, c) + 54, `M = ${n2(M)}`, 'fn-lm', 'start');
        else t += lab((c + px) / 2, b > 0 ? c + 44 : c - 32, `M = ${n2(M)}`, 'fn-lm');
      } else {
        // left half: slide M out toward the point, clear of the big θ arc round the origin
        const f = a < 0 ? 0.64 : 0.5, mx = c + (px - c) * f, my = c + (py - c) * f, nx = -(py - c), ny = (px - c), nl = Math.hypot(nx, ny) || 1;
        // put M on the side of the arrow away from the triangle's right-angle corner (px, c);
        // on the imaginary axis, put it on the left, away from the θ label
        let side = (nx * (px - mx) + ny * (c - my)) > 0 ? -1 : 1;
        if (a === 0) side = (nx / nl) * side > 0 ? -side : side;
        const ox = side * (nx / nl) * 12, oy = side * (ny / nl) * 12;
        t += lab(mx + ox, my + oy + 5, `M = ${n2(M)}`, 'fn-lm', Math.abs(ox) < 3 ? 'middle' : ox < 0 ? 'end' : 'start');
      }
    }
  }
  return { body: g + t, S };
}

export function planeSVG(o) {
  const { body, S } = planeBody(o);
  const label = o.title || (o.a != null ? `Complex plane showing ${fmtRect(o.a, o.b)} = ${fmtPolar(toPolar(o.a, o.b).M, toPolar(o.a, o.b).th)}` : 'Complex plane');
  return `<svg class="fn-plane" viewBox="0 0 ${S} ${S}" role="img" aria-label="${label}">${body}</svg>`;
}

export function niceRange(m) {
  const steps = [1, 2, 5, 10, 15, 20, 25, 30, 40, 50, 60, 80, 100, 120, 150, 200, 250, 300, 400, 500, 600, 800, 1000, 1500, 2000, 5000, 10000];
  return steps.find(s => s >= m * 1.15) || Math.ceil(m * 1.2);
}
function gridStep(range) {
  const raw = range / 5;
  const p = 10 ** Math.floor(Math.log10(raw));
  const m = raw / p;
  return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p;
}

/** The four quadrants: sign of each part and where θ lands. */
export function quadrantsFig() {
  const { body } = planeBody({ a: null, b: null, range: 10, size: 400 });
  const box = (x, y, l1, l2, l3) => `<g class="fn-qbox"><text class="fn-qt" x="${x}" y="${y}" text-anchor="middle">${l1}</text>
    <text class="fn-qs" x="${x}" y="${y + 22}" text-anchor="middle">${l2}</text><text class="fn-qs" x="${x}" y="${y + 42}" text-anchor="middle">${l3}</text></g>`;
  const b = body + box(292, 92, 'I', 'a +, b +', 'θ 0° to 90°') + box(108, 92, 'II', 'a −, b +', 'θ 90° to 180°')
    + box(108, 262, 'III', 'a −, b −', 'θ −90° to −180°') + box(292, 262, 'IV', 'a +, b −', 'θ 0° to −90°');
  return `<svg class="fn-plane" viewBox="0 0 400 400" role="img" aria-label="The four quadrants: signs of the real and imaginary parts and the angle range of each">${b}</svg>`;
}

/** Three triangles that need no calculator. */
export function specialTrisFig() {
  const tri = (ox, oy, w, h, lw, lh, lm, ang, cap) => {
    let s = `<path class="fn-tri" d="M${ox},${oy} H${ox + w} V${oy - h} Z"/>`;
    s += `<path class="fn-rt" d="M${ox + w - 10},${oy} V${oy - 10} H${ox + w}"/>`;
    s += `<text class="fn-lre" x="${ox + w / 2}" y="${oy + 22}" text-anchor="middle">${lw}</text>`;
    s += `<text class="fn-lim" x="${ox + w + 8}" y="${oy - h / 2 + 5}" text-anchor="start">${lh}</text>`;
    s += `<text class="fn-lm" x="${ox + w / 2 - 14}" y="${oy - h / 2 - 8}" text-anchor="end">${lm}</text>`;
    s += `<path class="fn-arc" d="M${ox + 24},${oy} A24,24 0 0 0 ${f1(ox + 24 * Math.cos(Math.atan2(h, w)))},${f1(oy - 24 * Math.sin(Math.atan2(h, w)))}"/>`;
    s += `<text class="fn-angl sm" x="${ox + 28}" y="${oy - 6}" text-anchor="start">${ang}</text>`;
    s += `<text class="fn-cap" x="${ox + w / 2}" y="${oy + 44}" text-anchor="middle">${cap}</text>`;
    return s;
  };
  let b = tri(14, 120, 84, 63, '4', '3', '5', '36.87°', '3-4-5');
  b += tri(150, 120, 76, 76, '1', '1', '1.41', '45°', '1-1-√2');
  b += tri(280, 120, 84, 48, '0.87', '0.5', '1', '30°', '30°-60°');
  return svg(400, 180, b, 'Special triangles: 3-4-5, 45 degree, 30-60 degree').replace('<svg', '<svg data-fn="tris"');
}

/* =================================================================== circuit symbols */
/** Inductor (coil) between two points on one axis. o: { name, val, side } */
export function ind(x1, y1, x2, y2, o = {}) {
  const horiz = y1 === y2, len = horiz ? x2 - x1 : y2 - y1, body = 48, s0 = (len - body) / 2, n = 4, r = body / n / 2;
  let d;
  if (horiz) {
    d = `M${x1},${y1} H${x1 + s0}`;
    for (let i = 0; i < n; i++) d += ` a${r},${r} 0 0 1 ${2 * r},0`;
    d += ` H${x2}`;
  } else {
    d = `M${x1},${y1} V${y1 + s0}`;
    for (let i = 0; i < n; i++) d += ` a${r},${r} 0 0 1 0,${2 * r}`;
    d += ` V${y2}`;
  }
  let l = '';
  if (horiz) {
    const cx = (x1 + x2) / 2;
    l = text(cx, y1 - 18, o.name || 'L', 'lb') + (o.val ? text(cx, y1 + 26, o.val, 'lv') : '');
  } else {
    const cy = (y1 + y2) / 2, left = o.side === 'a', x = left ? x1 - 16 : x1 + 20, an = left ? 'end' : 'start';
    l = text(x, cy - 3, o.name || 'L', 'lb', an) + (o.val ? text(x, cy + 15, o.val, 'lv', an) : '');
  }
  return `<g class="el"><path class="w" d="${d}"/>${l}</g>`;
}

function part(p, x1, y1, x2, y2, side) {
  const o = { name: p.name, val: p.val, side };
  if (p.k === 'L') return ind(x1, y1, x2, y2, o);
  if (p.k === 'C') return cap(x1, y1, x2, y2, o);
  return res(x1, y1, x2, y2, o);
}

/**
 * Series loop: source on the left, parts along the top (and the last one down the right side).
 * o: { ac, src: label value, parts: [{ k: 'R'|'L'|'C', name, val }] }
 */
export function seriesCkt(o) {
  // up to three parts: along the top and down the right side; four or more: one also goes along the bottom,
  // so the loop stays compact and its labels stay readable on a phone
  const ps = o.parts, bottom = ps.length >= 4, nTop = ps.length - (bottom ? 2 : 1), seg = 120;
  const xr = 70 + nTop * seg + 40, yT = 50, yB = 210;
  let b = o.ac ? acsrc(70, yT, yB, { name: 'E_T', val: o.src }) : battery(70, yT, yB, { name: 'E', val: o.src });
  let x = 70;
  ps.slice(0, nTop).forEach(p => { b += part(p, x, yT, x + seg, yT); x += seg; });
  b += wire([[x, yT], [xr, yT]]);
  b += part(ps[nTop], xr, yT, xr, yB, 'b');
  if (bottom) {
    const bx = Math.max(70, xr - 40 - seg);
    b += wire([[xr, yB], [bx + seg, yB]]) + part(ps[nTop + 1], bx, yB, bx + seg, yB) + wire([[70, yB], [bx, yB]]);
  } else b += wire([[70, yB], [xr, yB]]);
  return svg(xr + 90, bottom ? 250 : 240, b, `Series circuit: ${ps.map(p => p.name.replace(/_/g, '')).join(', ')}`);
}

/** Parallel: source on the left, one vertical branch per part. */
export function parallelCkt(o) {
  const ps = o.parts, seg = 110, yT = 50, yB = 210;
  const xs = ps.map((_, i) => 190 + i * seg), xr = xs[xs.length - 1];
  let b = o.ac ? acsrc(70, yT, yB, { name: 'E_T', val: o.src }) : battery(70, yT, yB, { name: 'E', val: o.src });
  b += wire([[70, yT], [xr, yT]]) + wire([[70, yB], [xr, yB]]);
  ps.forEach((p, i) => { b += part(p, xs[i], yT, xs[i], yB, 'b'); if (i < ps.length - 1) b += dot(xs[i], yT) + dot(xs[i], yB); });
  return svg(xr + 90, 240, b, `Parallel circuit: ${ps.map(p => p.name.replace(/_/g, '')).join(', ')}`);
}

/** DC switching circuit: E, switch, R, then C or L to ground. Optional discharge path through R2 (switch position B). */
export function switchCkt(o) {
  const k = o.k || 'C';
  let b = battery(60, 60, 220, { val: o.src || 'E' });
  if (o.r2) {
    // two-position switch: A charges through R1, B discharges through R2
    b += wire([[60, 60], [120, 60]]);
    b += `<circle class="sw-c" cx="124" cy="60" r="3.5"/><circle class="sw-c" cx="176" cy="60" r="3.5"/>`;
    b += `<path class="pl" d="M176,60 L128,58"/>` + text(124, 44, 'A', 'nl') + text(176, 44, 'pivot', 'cap');
    b += res(180, 60, 300, 60, { name: 'R_1', val: o.r1 });
    b += wire([[300, 60], [360, 60]]) + dot(360, 60);
    b += part({ k, name: k === 'C' ? 'C' : 'L', val: o.val }, 360, 60, 360, 220, 'b');
    b += wire([[150, 60], [150, 110]]);
    b += `<circle class="sw-c" cx="150" cy="114" r="3.5"/>` + text(136, 126, 'B', 'nl');
    b += wire([[150, 118], [150, 140]]) + res(150, 140, 150, 220, { name: 'R_2', val: o.r2, side: 'b' });
    b += wire([[60, 220], [360, 220]]) + dot(150, 220);
    return svg(450, 250, b, `Switch at A charges ${k} through R1; at B it discharges through R2`);
  }
  b += sw(60, 60, 150, { name: 'S', closed: !!o.closed });
  b += res(150, 60, 280, 60, { name: 'R', val: o.r1 });
  b += wire([[280, 60], [340, 60]]);
  b += part({ k, name: k === 'C' ? 'C' : 'L', val: o.val }, 340, 60, 340, 220, 'b');
  b += wire([[60, 220], [340, 220]]);
  return svg(430, 250, b, `DC circuit: source, switch, resistor and ${k === 'C' ? 'capacitor' : 'inductor'}`);
}

/* =================================================================== curves and waves */
/** Exponential rise (charging / building) or fall (discharging / decaying), marked at 1τ ... 5τ. */
export function expCurve(o = {}) {
  const rise = o.kind !== 'fall';
  const W = 520, H = 250, x0 = 56, y0 = 210, w = 430, h = 170;
  const X = n => f1(x0 + (n / 5) * w), Y = p => f1(y0 - (p / 100) * h);
  const fn = n => (rise ? 100 * (1 - Math.exp(-n)) : 100 * Math.exp(-n));
  let d = '';
  for (let i = 0; i <= 100; i++) { const n = (i / 100) * 5; d += `${i ? 'L' : 'M'}${X(n)},${Y(fn(n))}`; }
  let b = `<path class="fn-axis" d="M${x0},${y0 - h - 10} V${y0} H${x0 + w + 12}"/>`;
  for (let n = 1; n <= 5; n++) {
    b += `<path class="fn-grid" d="M${X(n)},${y0} V${y0 - h}"/>`;
    b += `<text class="fn-tick" x="${X(n)}" y="${y0 + 18}" text-anchor="middle">${n}τ</text>`;
  }
  b += `<path class="fn-grid" d="M${x0},${Y(100)} H${x0 + w}"/><text class="fn-tick" x="${x0 - 8}" y="${Y(100) + 5}" text-anchor="end">100%</text>`;
  b += `<text class="fn-tick" x="${x0 - 8}" y="${y0 + 5}" text-anchor="end">0</text>`;
  const p1 = fn(1);
  b += `<path class="fn-mark" d="M${X(1)},${y0} V${Y(p1)} H${x0}"/><text class="fn-markl" x="${x0 - 8}" y="${Y(p1) + 5}" text-anchor="end">${rise ? '63.2' : '36.8'}%</text>`;
  b += `<path class="fn-curve" d="${d}"/>`;
  b += `<text class="fn-cap" x="${x0 + w}" y="${rise ? y0 - h + 34 : y0 - 24}" text-anchor="end">${sub(o.label || (rise ? 'V_C charging, or I_L building' : 'V_C discharging, or I_L decaying'))}</text>`;
  b += `<text class="fn-cap" x="${x0 + w + 4}" y="${y0 + 36}" text-anchor="end">time →</text>`;
  return svg(W, H + 10, b, rise ? 'Exponential rise: 63.2 percent after one time constant, about 100 percent after five' : 'Exponential fall: 36.8 percent left after one time constant, about 0 after five').replace('<svg', '<svg data-fn="curve"');
}

/** One sine wave with peak, peak-to-peak, rms and the period marked. */
export function sineFig() {
  const W = 580, H = 270, x0 = 30, yc = 135, A = 95, w = 460;
  const X = t => f1(x0 + t * w), Y = v => f1(yc - v * A);
  let d = '';
  for (let i = 0; i <= 200; i++) { const t = i / 200; d += `${i ? 'L' : 'M'}${X(t)},${Y(Math.sin(2 * Math.PI * t))}`; }
  let b = `<path class="fn-axis" d="M${x0},${yc - A - 18} V${yc + A + 18} M${x0},${yc} H${x0 + w + 14}"/>`;
  b += `<path class="fn-mark" d="M${x0},${Y(Math.SQRT1_2)} H${x0 + w}"/><text class="fn-markl" x="${X(0.5) + 6}" y="${Y(Math.SQRT1_2) - 6}" text-anchor="start">rms = 0.707 V<tspan class="sb" dy="4">p</tspan></text>`;
  b += `<path class="fn-curve" d="${d}"/>`;
  b += `<path class="fn-dim" d="M${X(0.25)},${yc} V${Y(1)}"/><text class="fn-lre" x="${X(0.25) + 8}" y="${Y(0.45)}" text-anchor="start">V<tspan class="sb" dy="4">p</tspan></text>`;
  const xd = x0 + w + 22;
  b += `<path class="fn-grid" d="M${X(0.25)},${Y(1)} H${xd + 6} M${X(0.75)},${Y(-1)} H${xd + 6}"/><path class="fn-dim" d="M${xd},${Y(1)} V${Y(-1)}"/>`;
  b += `<text class="fn-lim" x="${xd + 8}" y="${yc + 5}" text-anchor="start">V<tspan class="sb" dy="4">pp</tspan></text>`;
  b += `<path class="fn-dim" d="M${x0},${yc + A + 14} H${X(1)}"/><text class="fn-lm" x="${X(0.5)}" y="${yc + A + 34}" text-anchor="middle">one cycle = period T</text>`;
  b += `<text class="fn-tick" x="${X(0.5) - 6}" y="${yc - 8}" text-anchor="end">180°</text><text class="fn-tick" x="${X(1) - 4}" y="${yc - 8}" text-anchor="end">360°</text>`;
  return svg(W, H + 20, b, 'Sine wave with peak, peak-to-peak, rms and period');
}

/** Voltage and current waves for a coil (ELI) or a capacitor (ICE). */
export function eliFig(kind = 'L') {
  const W = 520, H = 200, x0 = 40, yc = 100, w = 440;
  const X = t => f1(x0 + t * w);
  const wave = (ph, A) => { let d = ''; for (let i = 0; i <= 200; i++) { const t = i / 200 * 1.25; d += `${i ? 'L' : 'M'}${X(t / 1.25)},${f1(yc - A * Math.sin(2 * Math.PI * t + ph))}`; } return d; };
  const lag = kind === 'L' ? -Math.PI / 2 : Math.PI / 2;
  let b = `<path class="fn-axis" d="M${x0},${yc} H${x0 + w + 10} M${x0},${yc - 80} V${yc + 80}"/>`;
  b += `<path class="fn-curve" d="${wave(0, 70)}"/><path class="fn-curve i" d="${wave(lag, 45)}"/>`;
  b += `<text class="fn-lre" x="${X(0.2)}" y="${yc - 76}" text-anchor="middle">E</text>`;
  b += `<text class="fn-lim" x="${kind === 'L' ? X(0.4) : X(0.04) + 14}" y="${yc - 52}" text-anchor="middle">I</text>`;
  b += `<text class="fn-cap" x="${x0 + w}" y="${yc + 92}" text-anchor="end">${kind === 'L' ? 'Coil (L): E peaks first, I comes 90° later' : 'Capacitor (C): I peaks first, E comes 90° later'}</text>`;
  return svg(W, H + 10, b, kind === 'L' ? 'In an inductor the voltage leads the current by 90 degrees' : 'In a capacitor the current leads the voltage by 90 degrees');
}

/** Right triangle for impedance, voltages, currents or power. o: { base, up, hyp, angle, down, title } */
export function rightTri(o) {
  const W = 400, H = 230, ox = 50, w = 260, h = 130, down = !!o.down;
  const oy = down ? 50 : 180, ty = down ? oy + h : oy - h;
  let b = `<path class="fn-leg re" d="M${ox},${oy} H${ox + w}"/><path class="fn-leg im" d="M${ox + w},${oy} V${ty}"/><path class="fn-vec" d="M${ox},${oy} L${ox + w},${ty}"/>`;
  b += `<path class="fn-rt" d="M${ox + w - 10},${oy} V${oy + (down ? 10 : -10)} H${ox + w}"/>`;
  const ang = Math.atan2(h, w), r = 46;
  b += `<path class="fn-arc" d="M${ox + r},${oy} A${r},${r} 0 0 ${down ? 1 : 0} ${f1(ox + r * Math.cos(ang))},${f1(oy + (down ? 1 : -1) * r * Math.sin(ang))}"/>`;
  b += `<text class="fn-angl" x="${ox + r + 10}" y="${oy + (down ? 22 : -8)}" text-anchor="start">${o.angle || 'θ'}</text>`;
  b += `<text class="fn-lre" x="${ox + w / 2}" y="${oy + (down ? -10 : 24)}" text-anchor="middle">${o.base}</text>`;
  b += `<text class="fn-lim" x="${ox + w + 10}" y="${(oy + ty) / 2 + 5}" text-anchor="start">${o.up}</text>`;
  b += `<text class="fn-lm" x="${ox + w / 2 - 16}" y="${(oy + ty) / 2 + (down ? 26 : -12)}" text-anchor="end">${o.hyp}</text>`;
  return svg(W, H, b, o.title || 'Right triangle');
}

/** Three phases, 120° apart. */
export function threePhaseFig() {
  const W = 540, H = 200, x0 = 40, yc = 100, w = 460, A = 70;
  const X = t => f1(x0 + t * w);
  const wave = ph => { let d = ''; for (let i = 0; i <= 200; i++) { const t = i / 200; d += `${i ? 'L' : 'M'}${X(t)},${f1(yc - A * Math.sin(2 * Math.PI * t - ph))}`; } return d; };
  let b = `<path class="fn-axis" d="M${x0},${yc} H${x0 + w + 10} M${x0},${yc - 84} V${yc + 84}"/>`;
  b += `<path class="fn-curve" d="${wave(0)}"/><path class="fn-curve i" d="${wave(2 * Math.PI / 3)}"/><path class="fn-curve k" d="${wave(4 * Math.PI / 3)}"/>`;
  b += `<text class="fn-lre" x="${X(0.25)}" y="${yc - A - 8}" text-anchor="middle">A</text><text class="fn-lim" x="${X(0.583)}" y="${yc - A - 8}" text-anchor="middle">B</text><text class="fn-lk" x="${X(0.917)}" y="${yc - A - 8}" text-anchor="middle">C</text>`;
  b += `<text class="fn-cap" x="${x0 + w}" y="${yc + 98}" text-anchor="end">peaks 120° apart</text>`;
  return svg(W, H + 14, b, 'Three-phase: three sine waves 120 degrees apart');
}

/** Wye and delta with the labels the conversion formulas use. */
export function wyeDeltaFig() {
  let b = '';
  b += node(120, 30, 'A', 0, -10, 'middle') + rres(120, 30, 120, 130) + dot(120, 130);
  b += rres(120, 130, 40, 215) + rres(120, 130, 200, 215);
  b += node(40, 215, 'B', -6, 18, 'end') + node(200, 215, 'C', 6, 18, 'start');
  b += text(134, 84, 'R_A', 'lb', 'start') + text(64, 160, 'R_B', 'lb', 'end') + text(176, 160, 'R_C', 'lb', 'start');
  b += text(120, 262, 'Wye (Y, star)', 'cap');
  b += node(390, 30, 'A', 0, -10, 'middle') + node(310, 215, 'B', -6, 18, 'end') + node(470, 215, 'C', 6, 18, 'start');
  b += rres(390, 30, 310, 215) + rres(390, 30, 470, 215) + rres(310, 215, 470, 215);
  b += text(336, 116, 'R_{AB}', 'lb', 'end') + text(444, 116, 'R_{CA}', 'lb', 'start') + text(390, 244, 'R_{BC}', 'lb');
  b += text(390, 268, 'Delta (Δ)', 'cap');
  return svg(520, 280, b, 'Wye with arms RA, RB, RC and delta with sides RAB, RBC, RCA');
}
