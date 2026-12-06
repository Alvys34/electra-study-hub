// figures.js - every circuit drawing used by Labs 1-9, redrawn as clean SVG from the lab sheets' figures.
// Topology, labels and values follow the handouts. Tags (ga, gb, gc) mark the parts a figure can highlight.
import { svg, wire, dot, node, text, res, rres, cap, battery, acsrc, sw, led, ground, meter, arrow, flow, probe, bandres } from './svg.js';

const k = v => `${v} kΩ`;

/* ------------------------------------------------------------------ Lab 6 */

// Figure 1 of the sheet: the worked example (3.3 k, 4.7 k, 6.8 k), not the kit circuit.
export function l6Example(stage = 0) {
  let b = battery(50, 50, 190, { val: '12 V' });
  b += wire([[50, 50], [210, 50]]) + wire([[50, 190], [410, 190]]);
  if (stage === 0) {
    b += res(210, 50, 210, 190, { name: 'R_1', val: k(3.3), t: 'gb' });
    b += wire([[210, 50], [260, 50]]) + res(260, 50, 380, 50, { name: 'R_2', val: k(4.7), t: 'ga' }) + wire([[380, 50], [410, 50]]);
    b += res(410, 50, 410, 190, { name: 'R_3', val: k(6.8), t: 'ga' });
    b += dot(210, 50) + dot(210, 190);
  } else if (stage === 1) {
    b += res(210, 50, 210, 190, { name: 'R_1', val: k(3.3), t: 'gb' });
    b += wire([[210, 50], [410, 50]]) + res(410, 50, 410, 190, { name: 'R_a', val: k(11.5), t: 'gb' });
    b += dot(210, 50) + dot(210, 190);
  } else {
    b += wire([[210, 50], [300, 50]]) + wire([[210, 190], [50, 190]]);
    b += res(300, 50, 300, 190, { name: 'R_T', val: '≈ 2.564 kΩ' });
  }
  return svg(480, 230, b, ['Figure 1: example combination circuit', 'Figure 2: R2 and R3 replaced by Ra', 'Figure 3: total resistance'][stage]);
}

// Figure 4: Part 1 circuit. stage 0 = as built, 1 = R2,3 merged, 2 = RT.
export function l6Part1(stage = 0, o = {}) {
  let b = battery(50, 50, 210, { val: '12 V' });
  if (stage < 2) {
    b += res(50, 50, 200, 50, { name: 'R_1', val: k(2.2), t: 'ga' }) + wire([[200, 50], [260, 50]], 'ga');
    b += res(50, 210, 230, 210, { name: 'R_4', val: k(10), side: 'b', t: 'ga' }) + wire([[230, 210], [260, 210]]);
  }
  if (stage === 0) {
    b += res(260, 50, 260, 210, { name: 'R_2', val: k(4.7), t: 'gb' });
    b += wire([[260, 50], [420, 50]]) + wire([[260, 210], [420, 210]]);
    b += res(420, 50, 420, 210, { name: 'R_3', val: k(5.6), t: 'gb' });
    b += dot(260, 50) + dot(260, 210);
    if (o.arrows) b += arrow(232, 50, 'r', 'I_T') + arrow(260, 96, 'd', 'I_{R2}') + arrow(420, 96, 'd', 'I_{R3}');
    if (o.flow) b += flow([[50, 50], [260, 50], [260, 210], [50, 210]]) + flow([[260, 50], [420, 50], [420, 210], [260, 210]], 'thin');
  } else if (stage === 1) {
    b += res(260, 50, 260, 210, { name: 'R_{2,3}', val: '= R₂ ∥ R₃', t: 'gb' });
  } else {
    b += wire([[50, 50], [260, 50]]) + wire([[50, 210], [260, 210]]);
    b += res(260, 50, 260, 210, { name: 'R_T', val: '= R₁ + R₂,₃ + R₄' });
  }
  return svg(520, 260, b, 'Figure 4: Part 1 combination circuit');
}

// Figure 5: Part 2 circuit.
export function l6Part2(stage = 0, o = {}) {
  let b = battery(50, 40, 250, { val: '12 V' });
  b += wire([[50, 40], [410, 40]]) + wire([[50, 250], [410, 250]]);
  if (stage === 0) {
    b += res(230, 40, 230, 145, { name: 'R_1', val: k(2.2), t: 'ga' }) + res(230, 145, 230, 250, { name: 'R_2', val: k(4.7), t: 'ga' });
    b += res(410, 40, 410, 145, { name: 'R_3', val: k(5.6), t: 'gb' }) + res(410, 145, 410, 250, { name: 'R_4', val: k(10), t: 'gb' });
    b += dot(230, 40) + dot(230, 250);
    if (o.arrows) b += arrow(140, 40, 'r', 'I_T') + arrow(230, 66, 'd', 'I_{R1,2}') + arrow(410, 66, 'd', 'I_{R3,4}');
    if (o.flow) b += flow([[50, 40], [230, 40], [230, 250], [50, 250]]) + flow([[230, 40], [410, 40], [410, 250], [230, 250]], 'thin');
  } else if (stage === 1) {
    b += res(230, 40, 230, 250, { name: 'R_{1,2}', val: '= R₁ + R₂', t: 'ga' }) + res(410, 40, 410, 250, { name: 'R_{3,4}', val: '= R₃ + R₄', t: 'gb' });
    b += dot(230, 40) + dot(230, 250);
  } else {
    b += res(230, 40, 230, 250, { name: 'R_T', val: '= R₁,₂ ∥ R₃,₄' });
  }
  return svg(520, 290, b, 'Figure 5: Part 2 combination circuit');
}

/* -------------------------------------------- DMM hook-ups (explanations) */

export function dmmVolt() {
  let b = battery(50, 60, 200, { val: '12 V' });
  b += wire([[50, 60], [140, 60]]) + res(140, 60, 280, 60, { name: 'R', val: '' }) + wire([[280, 60], [330, 60], [330, 200], [50, 200]]);
  b += meter(210, 150, 'V');
  b += probe([[196, 172], [196, 186], [150, 186], [150, 60]], '+') + probe([[224, 172], [224, 186], [270, 186], [270, 60]], '-');
  b += dot(150, 60) + dot(270, 60);
  return svg(380, 240, b, 'Voltmeter connected across a resistor');
}
export function dmmAmp() {
  let b = battery(50, 60, 200, { val: '12 V' });
  b += wire([[50, 60], [110, 60]]) + wire([[180, 60], [210, 60]]) + res(210, 60, 330, 60, { name: 'R', val: '' }) + wire([[330, 60], [360, 60], [360, 200], [50, 200]]);
  b += meter(145, 130, 'A') + probe([[110, 60], [131, 60], [131, 152]], '+') + probe([[180, 60], [159, 60], [159, 152]], '-');
  b += text(145, 228, 'circuit opened here; the meter closes the gap', 'cap');
  return svg(400, 240, b, 'Ammeter connected in series');
}
export function dmmOhm() {
  let b = res(110, 70, 270, 70, { name: 'R', val: 'power disconnected' });
  b += meter(190, 160, 'Ω') + probe([[176, 182], [176, 196], [110, 196], [110, 70]], '+') + probe([[204, 182], [204, 196], [270, 196], [270, 70]], '-');
  return svg(380, 230, b, 'Ohmmeter across a resistor with power removed');
}

/* ------------------------------------------------------------------ Lab 7 */

// Figure 1 of the sheet: wye (left) and delta (right) between nodes A, B, C.
export function l7WyeDelta() {
  let b = '';
  // wye
  b += node(120, 30, 'A', 0, -10, 'middle') + rres(120, 30, 120, 130) + dot(120, 130);
  b += rres(120, 130, 40, 215) + rres(120, 130, 200, 215);
  b += node(40, 215, 'B', -6, 18, 'end') + node(200, 215, 'C', 6, 18, 'start');
  b += text(134, 84, 'R_3', 'lb', 'start') + text(58, 166, 'R_1', 'lb', 'end') + text(182, 166, 'R_2', 'lb', 'start');
  b += text(120, 252, 'Wye (Y)', 'cap');
  // delta
  b += node(390, 30, 'A', 0, -10, 'middle') + node(310, 215, 'B', -6, 18, 'end') + node(470, 215, 'C', 6, 18, 'start');
  b += rres(390, 30, 310, 215, 'ga') + rres(390, 30, 470, 215, 'gc') + rres(310, 215, 470, 215, 'gb');
  b += text(334, 116, 'R_a', 'lb', 'end') + text(446, 116, 'R_c', 'lb', 'start') + text(390, 240, 'R_b', 'lb');
  b += text(390, 262, 'Delta (Δ)', 'cap');
  return svg(520, 272, b, 'Wye and delta networks between nodes A, B and C');
}

// Figure 3 of the sheet: the bridge, with XMM1 across R6 (+ on D, − on E).
export function l7Bridge(o = {}) {
  const r6 = o.r6 || k(2.2);
  let b = battery(60, 50, 270, { val: '12 V' });
  b += res(60, 50, 220, 50, { name: 'R_1', val: '220 Ω' }) + wire([[220, 50], [400, 50]]);
  b += res(220, 50, 220, 160, { name: 'R_3', val: '470 Ω', side: 'a', t: 'ga' });
  b += res(400, 50, 400, 160, { name: 'R_5', val: k(4.7), t: 'ga' });
  b += res(220, 160, 400, 160, { name: 'R_2', val: '100 Ω', side: 'b', t: 'ga gc' });
  b += res(220, 160, 220, 270, { name: 'R_4', val: k(1), side: 'a' });
  b += res(400, 160, 400, 270, { name: 'R_6', val: r6, t: o.r6hl ? 'gb' : '' });
  b += res(60, 270, 220, 270, { name: 'R_7', val: k(1), side: 'b' }) + wire([[220, 270], [400, 270]]);
  b += node(60, 50, 'A', -10, -8) + node(220, 50, 'B', 0, -12, 'middle') + node(220, 160, 'C', -12, -8) + node(400, 160, 'D', 12, 22, 'start');
  b += node(220, 270, 'E', 0, 26, 'middle') + node(60, 270, 'F', -14, 6) + ground(60, 270);
  if (o.meter !== false) {
    b += meter(530, 96, 'V', 'XMM1');
    b += probe([[516, 118], [516, 160], [400, 160]], '+') + probe([[544, 118], [544, 300], [400, 300], [400, 270]], '-');
  }
  return svg(590, 320, b, 'Figure 3: bridge circuit with the multimeter across R6');
}

// The delta B-C-D replaced by its wye (star point N). Used in Part 3.
export function l7Wye() {
  let b = battery(50, 60, 260, { val: '12 V' });
  b += res(50, 60, 190, 60, { name: 'R_1', val: '220 Ω' });
  b += res(190, 60, 330, 60, { name: 'R_B', val: 'arm at B', t: 'ga' }) + wire([[330, 60], [470, 60]]);
  b += res(330, 60, 330, 150, { name: 'R_C', val: 'arm at C', side: 'a', t: 'ga' }) + res(330, 150, 330, 260, { name: 'R_4', val: k(1), side: 'a' });
  b += res(470, 60, 470, 150, { name: 'R_D', val: 'arm at D', t: 'ga' }) + res(470, 150, 470, 260, { name: 'R_6', val: k(2.2) });
  b += res(50, 260, 190, 260, { name: 'R_7', val: k(1), side: 'b' }) + wire([[190, 260], [470, 260]]);
  b += node(50, 60, 'A', -10, -8) + node(190, 60, 'B', 0, -14, 'middle') + node(330, 60, 'N', 0, -14, 'middle');
  b += node(330, 150, 'C', -12, -6) + node(470, 150, 'D', 12, -6, 'start') + node(330, 260, 'E', 0, 26, 'middle') + node(50, 260, 'F', -14, 6);
  return svg(560, 300, b, 'Bridge after converting delta B-C-D into a wye');
}

/* ------------------------------------------------------------------ Lab 8 */

// Lab 8 Figure 1: the ohmmeter test.
export function l8OhmTest() {
  let b = '';
  b += wire([[40, 110], [90, 110]]) + cap(90, 110, 150, 110, { name: 'C', polar: true }) + wire([[150, 110], [200, 110], [200, 170], [40, 170], [40, 110]]);
  b += text(120, 205, '1. Short the leads to discharge', 'cap');
  b += meter(370, 50, 'Ω', 'Ohmmeter');
  b += cap(320, 150, 420, 150, { name: 'C', polar: true });
  b += probe([[356, 72], [356, 92], [300, 92], [300, 150], [320, 150]], '+') + probe([[384, 72], [384, 92], [440, 92], [440, 150], [420, 150]], '-');
  b += text(370, 205, '2. Meter + to capacitor +', 'cap');
  return svg(490, 220, b, 'Two steps of the ohmmeter test');
}

// Lab 8 Figure 2 (variant: 'one' = C1 only, 'series' = C1 over C2, 'parallel' = C1 beside C2).
export function l8Circuit(o = {}) {
  const v = o.variant || 'one';
  const s1 = !!o.s1, s2 = !!o.s2;
  const cx = 360, cx2 = v === 'parallel' ? 430 : cx;
  const s2a = cx2, s2b = cx2 + 100, r2x = s2b + 30;
  let b = battery(50, 60, 280, { val: '12 V' });
  b += sw(50, 60, 140, { name: 'S_1', closed: s1, id: 's1' });
  b += res(140, 60, 240, 60, { name: 'R_1', val: k(1) });
  b += led(240, 60, 335, 60, { name: 'LED_1', dir: 'r', id: 'led1' }) + wire([[335, 60], [cx2, 60]]);
  if (v === 'series') {
    b += cap(cx, 60, cx, 170, { name: 'C_1', val: '100 µF', polar: true }) + cap(cx, 170, cx, 280, { name: 'C_2', val: '47 µF', polar: true });
  } else {
    b += cap(cx, 60, cx, 280, { name: 'C_1', val: '100 µF', polar: true, side: v === 'parallel' ? 'a' : 'b' });
    if (v === 'parallel') b += cap(cx2, 60, cx2, 280, { name: 'C_2', val: '47 µF', polar: true }) + dot(cx, 60) + dot(cx, 280);
  }
  b += dot(cx2, 60) + dot(cx2, 280);
  b += sw(s2a, 60, s2b, { name: 'S_2', closed: s2, id: 's2' }) + wire([[s2b, 60], [r2x, 60]]);
  b += res(r2x, 60, r2x, 165, { name: 'R_2', val: k(1) });
  b += led(r2x, 165, r2x, 265, { name: 'LED_2', dir: 'd', id: 'led2' }) + wire([[r2x, 265], [r2x, 280]]);
  b += wire([[50, 280], [r2x, 280]]);
  return svg(r2x + 80, 312, b, 'Figure 2: LED and switch RC circuit');
}

/* ------------------------------------------------------------------ Lab 9 */

// Lab 9 Figure 2: series RC on the function generator, CH1 on the source, CH2 on the capacitor.
export function l9Circuit() {
  let b = acsrc(70, 80, 250, { val: 'function gen.' });
  b += res(70, 80, 270, 80, { name: 'R', val: k(1) }) + cap(270, 80, 270, 250, { name: 'C', val: '0.1 µF' });
  b += wire([[70, 250], [270, 250]]) + ground(170, 250) + dot(70, 80) + dot(270, 80) + dot(170, 250);
  b += `<rect class="mtr" x="340" y="16" width="130" height="66" rx="8"/><text class="lv" x="405" y="10" text-anchor="middle">Oscilloscope</text>`;
  b += `<circle class="term ch1" cx="340" cy="38" r="4.5"/><circle class="term ch2" cx="340" cy="62" r="4.5"/>`;
  b += text(352, 42, 'CH1', 'il ch1', 'start') + text(352, 66, 'CH2', 'il ch2', 'start');
  b += `<path class="probe ch1" d="M70,80 L70,30 L310,30 L310,38 L340,38"/><path class="probe ch2" d="M270,80 L270,62 L340,62"/>`;
  b += text(430, 52, '∿', 'mtr-l', 'middle');
  return svg(500, 290, b, 'Figure 2: series RC circuit with the oscilloscope');
}

/* ------------------------------------------------------------------ Lab 1 */

// The colour code, read band by band. Default: the sheet's own example, orange-blue-red-gold = 3.6 kΩ ±5%.
export function l1Bands(cols = ['org', 'blu', 'red', 'gld'], labels = ['1st digit', '2nd digit', 'multiplier', 'tolerance']) {
  const b = bandres(90, 50, 260, cols, { labels });
  return svg(440, 120, b, 'Resistor colour bands read from left to right');
}

// Potentiometer: front view (dial facing you, legs 1-2-3) and its symbol. frac = wiper position 0 (fully CCW) .. 1 (fully CW).
export function l1Pot(frac = 0.5) {
  const f = Math.max(0, Math.min(1, frac));
  let b = '';
  // front view
  const cx = 150, cy = 80, ang = (-135 + 270 * f) * Math.PI / 180;
  b += `<circle class="pot-body" cx="${cx}" cy="${cy}" r="58"/><circle class="pot-knob" cx="${cx}" cy="${cy}" r="30"/>`;
  b += `<path class="pot-ptr" d="M${cx},${cy} L${(cx + 26 * Math.sin(ang)).toFixed(1)},${(cy - 26 * Math.cos(ang)).toFixed(1)}"/>`;
  const a0 = cx - 44 * Math.SQRT1_2, a1 = cx + 44 * Math.SQRT1_2, ay = cy + 44 * Math.SQRT1_2;
  b += `<path class="pot-arc" d="M${a0.toFixed(1)},${ay.toFixed(1)} A44,44 0 1 1 ${a1.toFixed(1)},${ay.toFixed(1)}"/>`;
  b += text(cx - 66, cy - 40, 'CCW', 'cap', 'end') + text(cx + 66, cy - 40, 'CW', 'cap', 'start');
  [cx - 40, cx, cx + 40].forEach((x, i) => { b += `<path class="w" d="M${x},${cy + 58} L${x},${cy + 100}"/>` + text(x, cy + 120, String(i + 1), 'lb'); });
  // symbol
  const x1 = 30, x2 = 270, y = 290, L = 160, s0 = x1 + (x2 - x1 - L) / 2;
  let z = `M${x1},${y} L${s0},${y}`;
  for (let i = 0; i < 12; i++) z += ` L${s0 + (L / 12) * (i + 0.5)},${y + (i % 2 ? 8 : -8)}`;
  z += ` L${s0 + L},${y} L${x2},${y}`;
  b += `<path class="rz" d="${z}"/>`;
  const wx = s0 + L * f;
  b += `<path class="w pot-span ga" d="M${s0},${y - 30} L${wx},${y - 30}"/><path class="w pot-span gb" d="M${wx},${y - 30} L${s0 + L},${y - 30}"/>`;
  b += `<path class="tick" d="M${s0},${y - 36} L${s0},${y - 24} M${wx},${y - 36} L${wx},${y - 24} M${s0 + L},${y - 36} L${s0 + L},${y - 24}"/>`;
  if (f > 0.15) b += text((s0 + wx) / 2, y - 42, 'R_{1-2}', 'il pot-l ga');
  if (f < 0.85) b += text((wx + s0 + L) / 2, y - 42, 'R_{2-3}', 'il pot-l gb');
  b += `<path class="w" d="M${wx},${y + 56} L${wx},${y + 14}"/><path class="ia" d="M${wx - 7},${y + 22} L${wx},${y + 10} L${wx + 7},${y + 22} Z"/>`;
  b += node(x1, y, '1', 0, 30, 'middle') + node(x2, y, '3', 0, 30, 'middle') + node(wx, y + 56, '2', 14, 6, 'start');
  b += text(150, y + 92, 'the wiper (2) slides along the track', 'cap');
  return svg(300, 400, b, 'Potentiometer front view and symbol with terminals 1, 2 and 3');
}

/* ------------------------------------------------------------------ Lab 2 */

// Breadboard: what is connected inside. Rails run along the board; each 5-hole strip is one node.
export function breadboard() {
  const x0 = 30, dx = 22, cols = 13, hole = (x, y, c = '') => `<rect class="bbh ${c}" x="${x - 4}" y="${y - 4}" width="8" height="8" rx="2"/>`;
  let b = `<rect class="bb" x="10" y="6" width="${cols * dx + 20}" height="356" rx="10"/>`;
  const rails = [[22, 'rp', '+'], [42, 'rn', '−'], [326, 'rp', '+'], [346, 'rn', '−']];
  rails.forEach(([y, c, s]) => {
    b += `<path class="rail ${c}" d="M${x0 - 8},${y} L${x0 + (cols - 1) * dx + 8},${y}"/>`;
    for (let i = 0; i < cols; i++) b += hole(x0 + i * dx, y);
    b += text(x0 + cols * dx - 4, y + 5, s, 'pm', 'start');
  });
  const rowsTop = [80, 100, 120, 140, 160], rowsBot = [208, 228, 248, 268, 288];
  for (let i = 0; i < cols; i++) [...rowsTop, ...rowsBot].forEach(y => { b += hole(x0 + i * dx, y); });
  ['a', 'b', 'c', 'd', 'e'].forEach((r, j) => { b += text(16, rowsTop[j] + 5, r, 'pm'); });
  ['f', 'g', 'h', 'i', 'j'].forEach((r, j) => { b += text(16, rowsBot[j] + 5, r, 'pm'); });
  // two highlighted strips, and a resistor bridging them
  const sx = c => x0 + c * dx;
  b += `<rect class="strip ga" x="${sx(3) - 8}" y="72" width="16" height="96" rx="6"/><rect class="strip gb" x="${sx(8) - 8}" y="72" width="16" height="96" rx="6"/>`;
  b += `<rect class="strip gc" x="${sx(3) - 8}" y="200" width="16" height="96" rx="6"/>`;
  b += `<path class="w" d="M${sx(3)},100 L${sx(3)},92 L${sx(8)},92 L${sx(8)},100"/>` + res(sx(3), 92, sx(8), 92, { name: '', val: '' });
  b += text(cols * dx + 46, 98, 'Each column of 5 holes', 'cap', 'start') + text(cols * dx + 46, 118, 'is one node (a–e, f–j)', 'cap', 'start');
  b += text(cols * dx + 46, 190, 'The centre gap splits', 'cap', 'start') + text(cols * dx + 46, 210, 'top from bottom', 'cap', 'start');
  b += text(cols * dx + 46, 30, 'Rails: the whole row', 'cap', 'start') + text(cols * dx + 46, 50, 'is connected', 'cap', 'start');
  return svg(560, 370, b, 'Breadboard: rails and five-hole strips');
}

// Lab 2 Figure 3: A-R1-B-R2-C-R3-D across the supply. o.ref = node used as ground, o.v = { A: '…' } labels.
export function l2Series(o = {}) {
  const P = { A: [60, 50], B: [330, 50], C: [330, 260], D: [60, 260] };
  let b = battery(60, 50, 260, { val: '12 V' });
  b += res(60, 50, 330, 50, { name: 'R_1', val: '220 Ω', t: 'ga' });
  b += res(330, 50, 330, 260, { name: 'R_2', val: '470 Ω', t: 'gb' });
  b += res(60, 260, 330, 260, { name: 'R_3', val: k(1), side: 'b', t: 'gc' });
  b += node(60, 50, 'A', -12, -10) + node(330, 50, 'B', 12, -10, 'start') + node(330, 260, 'C', 12, 26, 'start') + node(60, 260, 'D', -12, 26);
  if (o.ref) {
    const [x, y] = P[o.ref];
    if (o.ref === 'D') b += ground(x, y);
    else if (o.ref === 'A') b += wire([[x, y], [x - 40, y]]) + ground(x - 40, y);
    else b += wire([[x, y], [x + 46, y]]) + ground(x + 46, y);
  }
  if (o.v) {
    const at = { A: [40, 12, 'start'], B: [350, 12, 'end'], C: [350, 318, 'end'], D: [40, 318, 'start'] };
    for (const [n, s] of Object.entries(o.v)) b += text(at[n][0], at[n][1], `V_${n} = ${s}`, n === o.ref ? 'il gnd' : 'il', at[n][2]);
  }
  return svg(420, 330, b, 'Figure 3: three resistors in series with points A, B, C and D');
}

/* ------------------------------------------------------------------ Lab 3 */

// Lab 3 Figure 1: one resistor on the variable supply. stage 0 = circuit, 1 = voltmeter across R, 2 = ammeter in series.
export function l3Circuit(stage = 0) {
  let b = battery(60, 60, 230, { val: '0–12 V' });
  b += res(320, 60, 320, 230, { name: 'R', val: 'under test' }) + wire([[60, 230], [320, 230]]);
  if (stage === 2) {
    b += wire([[60, 60], [140, 60]]) + wire([[220, 60], [320, 60]]);
    b += meter(180, 140, 'A') + probe([[140, 60], [166, 60], [166, 162]], '+') + probe([[220, 60], [194, 60], [194, 162]], '-');
    b += text(180, 46, 'link removed', 'cap');
  } else {
    b += wire([[60, 60], [320, 60]]);
  }
  if (stage === 1) {
    b += meter(470, 110, 'V') + probe([[456, 132], [456, 150], [420, 150], [420, 84], [320, 84]], '+') + probe([[484, 132], [484, 206], [320, 206]], '-');
    b += dot(320, 84) + dot(320, 206);
  }
  return svg(stage === 1 ? 530 : 380, 260, b, ['Figure 1: one resistor on the DC supply', 'Voltmeter across the resistor', 'Ammeter in series with the resistor'][stage]);
}

/* ------------------------------------------------------------------ Lab 4 */

// Lab 4 Figure 2: R1 220 Ω, R2 470 Ω, R3 820 Ω in series on 12 V. stage 0 = circuit, 1 = voltmeter across R1, 2 = ammeter in series.
export function l4Series(stage = 0, o = {}) {
  let b = battery(50, 50, 250, { val: '12 V' });
  b += wire([[50, 50], [110, 50]], 'ga') + res(110, 50, 250, 50, { name: 'R_1', val: '220 Ω', t: 'ga' });
  if (stage === 2) {
    b += wire([[250, 50], [270, 50]], 'ga') + wire([[350, 50], [400, 50]], 'ga');
    b += meter(310, 130, 'A') + probe([[270, 50], [296, 50], [296, 152]], '+') + probe([[350, 50], [324, 50], [324, 152]], '-');
    b += text(310, 36, 'circuit opened', 'cap');
  } else b += wire([[250, 50], [400, 50]], 'ga');
  b += res(400, 50, 400, 250, { name: 'R_2', val: '470 Ω', t: 'ga' });
  b += res(50, 250, 400, 250, { name: 'R_3', val: '820 Ω', side: 'b', t: 'ga' });
  if (stage === 1) {
    b += meter(180, 150, 'V') + probe([[166, 172], [166, 186], [124, 186], [124, 50]], '+') + probe([[194, 172], [194, 186], [236, 186], [236, 50]], '-');
    b += dot(124, 50) + dot(236, 50);
  }
  if (o.arrows && stage !== 2) b += arrow(80, 50, 'r', 'I') + arrow(400, 112, 'd', 'I') + arrow(140, 250, 'l', 'I');
  if (o.flow && stage !== 2) b += flow([[50, 50], [400, 50], [400, 250], [50, 250], [50, 50]]);
  return svg(470, 300, b, ['Figure 2: three resistors in series', 'Voltmeter across R1', 'Ammeter in series'][stage]);
}

/* ------------------------------------------------------------------ Lab 5 */

const L5 = [['R_1', k(3.3)], ['R_2', k(4.7)], ['R_3', k(6.8)], ['R_4', k(10)]];
// Lab 5 Figure 3: resistors added one at a time in parallel. stage = number added − 1. o.amm puts the ammeter in the supply line.
export function l5Parallel(stage = 3, o = {}) {
  const n = stage + 1, all = [190, 290, 390, 490], xs = all.slice(0, n), last = xs[n - 1];
  let b = battery(50, 60, 260, { val: '12 V' });
  if (o.amm) {
    b += wire([[50, 60], [80, 60]]) + wire([[150, 60], [last, 60]]);
    b += meter(115, 140, 'A') + probe([[80, 60], [101, 60], [101, 162]], '+') + probe([[150, 60], [129, 60], [129, 162]], '-');
  } else b += wire([[50, 60], [last, 60]]);
  b += wire([[50, 260], [last, 260]]);
  xs.forEach((x, i) => {
    b += res(x, 60, x, 260, { name: L5[i][0], val: L5[i][1], t: i % 2 ? 'gb' : 'ga' });
    if (i < n - 1) b += dot(x, 60) + dot(x, 260);
    if (o.arrows) b += arrow(x, 96, 'd', `I_${i + 1}`);
  });
  all.slice(n).forEach((x, j) => {   // branches still to be added, drawn faintly so the figure keeps its size
    const i = n + j;
    b += `<g class="ghost">${wire([[x - 100, 60], [x, 60]]) + wire([[x - 100, 260], [x, 260]]) + res(x, 60, x, 260, { name: L5[i][0], val: L5[i][1] })}</g>`;
  });
  if (o.arrows && !o.amm) b += arrow(130, 60, 'r', 'I_T');
  if (o.flow) xs.forEach((x, i) => { b += flow([[50, 60], [x, 60], [x, 260], [50, 260]], i ? 'thin' : ''); });
  return svg(580, 300, b, `Figure 3: ${n} resistor${n > 1 ? 's' : ''} in parallel on the supply`);
}

// Lab 5 Figure 2: KCL at a junction J1, I1 in, I2 and I3 out.
export function l5Junction() {
  let b = wire([[40, 80], [200, 80], [360, 80]]) + wire([[200, 80], [200, 200]]) + dot(200, 80);
  b += text(214, 70, 'J_1', 'nl', 'start');
  b += arrow(110, 80, 'r', 'I_1') + arrow(290, 80, 'r', 'I_2') + arrow(200, 150, 'd', 'I_3');
  b += text(200, 236, 'in = out:  I₁ = I₂ + I₃', 'cap');
  return svg(400, 250, b, 'Figure 2: currents at junction J1');
}
