// tasks.js - "draw a task card": a random but realistic bench task that combines several labs, built from
// the kit's real parts (Lab 0 lists), with a hand-method solution. Pure (no DOM); checked by the tests.
//
// A task: { tpl, level, seed, title, labs, brief, vs, res: [{ name, r, bands }], caps, svg,
//           rows: [{ key, label, unit, value, how, predict, kind, nominal? }], steps: [{ t, h }],
//           kvl?: { parts, total }, kcl?: { parts, total }, plan: [html], whatif? }
// `value` is the exact theory value. Nothing here is ever a measurement: the page leaves every "Measured"
// box empty for the student.
import { tidy, show, sig, isRounded, divWork, mulWork, posWork, rng } from './handmath.js';
import { encode, resistorArt, bandText, decodeSteps, MULT } from './colorcode.js';
import { svg, wire, dot, node, text, res, cap, battery, sw } from '../labs/svg.js';

export const LEVELS = [
  { id: 1, name: 'Warm-up', note: 'Values printed on the drawing. One lab idea at a time.' },
  { id: 2, name: 'Test-like', note: 'Colour bands only, like the bench. Two or three labs combined.' },
  { id: 3, name: 'Stretch', note: 'Bigger combinations, a bridge, capacitor pairs and a “what if” question.' },
];

export const TEMPLATES = {
  series: { title: 'Series string · KVL · divider', labs: [1, 2, 3, 4], levels: [1, 2] },
  parallel: { title: 'Parallel bank · KCL', labs: [1, 3, 5], levels: [1, 2] },
  combo: { title: 'Series-parallel circuit', labs: [1, 4, 5, 6], levels: [2, 3] },
  strings: { title: 'Two strings in parallel', labs: [1, 4, 5, 6], levels: [2, 3] },
  rc: { title: 'RC charging · time constant', labs: [1, 3, 8], levels: [1, 2, 3] },
  bridge: { title: 'Bridge · delta to wye', labs: [1, 6, 7], levels: [3] },
};
export const templatesFor = level => Object.keys(TEMPLATES).filter(k => TEMPLATES[k].levels.includes(level));

const MID = [220, 470, 820, 1e3, 2.2e3, 2.7e3, 3.3e3, 4.7e3, 5.6e3, 6.8e3, 10e3];
const BIG = [10e3, 33e3, 47e3, 68e3, 100e3];
const SUPPLY = [5, 6, 9, 10, 12];
const k = r => tidy(r / 1000);
const val = r => (r >= 1000 ? `${show(k(r), 4)} kΩ` : `${r} Ω`);
const sub = n => `<sub>${n}</sub>`;
const q = (x, u) => `${isRounded(x) ? '≈' : '='} ${show(x)} ${u}`;        // “= 2 mA” or “≈ 2.55 mA”
const qv = (x, u) => `${isRounded(x) ? 'about ' : ''}${show(x)} ${u}`;    // value only, flagged when rounded
const P_MAX = 0.125;            // keep each ¼ W resistor at half its rating or less

function mkRes(list) { return list.map((r, i) => ({ name: `R${i + 1}`, r, bands: encode(r, 4) })); }
const rowR = R => ({ key: R.name, label: `${R.name[0]}${sub(R.name.slice(1))} from its bands`, unit: 'kΩ', value: k(R.r), kind: 'R', nominal: R.r,
  how: 'Ohmmeter, resistor out of the circuit (or power off).', predict: true });
const row = (key, label, unit, value, how, kind) => ({ key, label, unit, value: tidy(value), how, kind, predict: true });
const supplyRow = vs => ({ key: 'Vs', label: `V${sub('s')} at the circuit`, unit: 'V', value: vs, kind: 'V', predict: false,
  how: 'Voltmeter across the supply leads where they join the breadboard.' });

const zerosTxt = m => { const z = Math.round(Math.log10(MULT[m])); return z > 0 ? `add ${z} zero${z === 1 ? '' : 's'}` : z === 0 ? 'no zeros' : `× ${MULT[m]}`; };
function colourStep(rs, level) {
  if (level < 2) return null;
  return { t: 'Read the colour bands (Lab 1)', h: `<ul>${rs.map(R => `<li><b>${R.name}</b>: ${bandText(R.bands)} → ${decodeSteps(R.bands)[0].replace(/^Digits: /, '').replace(/\.$/, '')}, ${R.bands[2]} = ${zerosTxt(R.bands[2])} → <b>${val(R.r)}</b> ±5%.</li>`).join('')}</ul>
    <p>Write each value down <i>before</i> you build, then check one or two with the ohmmeter.</p>` };
}
/** Pick the candidate with the fewest rounded answers (ties: the first one found, so a seed always gives the same card). */
function best(r, make, n = 70) {
  let top = null;
  for (let i = 0; i < n || (!top && i < 2000); i++) {
    const c = make();
    if (!c) continue;
    const score = c.rows.filter(x => isRounded(x.value)).length;
    if (!top || score < top.score) top = { c, score };
    if (score === 0 && i > 8) break;
  }
  return top.c;
}
const pFine = (I_mA, R) => (I_mA / 1000) ** 2 * R <= P_MAX;

/* ================================================================== series */
function series(r, level) {
  return best(r, () => {
    const n = level === 1 && r() < 0.4 ? 2 : 3;
    const list = r.shuffle(MID).slice(0, n), vs = r.pick(SUPPLY);
    const RT = k(list.reduce((a, b) => a + b, 0)), I = tidy(vs / RT);
    if (I > 20 || I < 0.4 || !list.every(R => pFine(I, R))) return null;
    const rs = mkRes(list);
    const Vs = rs.map(R => tidy(I * k(R.r)));
    const rows = [...(level >= 2 ? rs.map(rowR) : []),
      row('RT', `R${sub('T')}`, 'kΩ', RT, 'Ohmmeter across the whole string, supply disconnected.', 'R'),
      row('IT', `I (same everywhere)`, 'mA', I, 'Ammeter in series: open the wire between V<sub>s</sub>+ and R<sub>1</sub>.', 'I'),
      ...rs.map((R, i) => row(`V${i + 1}`, `V${sub(R.name.slice(1))} across ${R.name}`, 'V', Vs[i], `Voltmeter across ${R.name}, red lead on the side nearer +.`, 'V')),
      supplyRow(vs)];
    return { rs, vs, I, RT, Vs, rows };
  });
}
function seriesTask(r, level) {
  const { rs, vs, I, RT, Vs, rows } = series(r, level);
  const nodes = ['A', 'B', 'C', 'D'].slice(0, rs.length + 1);
  const d = divWork(vs, RT, 'mA');
  const Ir = d.q;
  const nodeV = nodes.map((n, i) => (i === 0 ? vs : tidy(Vs.slice(i).reduce((a, x) => a + x, 0))));
  const steps = [colourStep(rs, level),
    { t: 'Total resistance (series adds)', h: `R${sub('T')} = ${rs.map(R => show(k(R.r), 4)).join(' + ')} = <b>${show(RT, 4)} kΩ</b>.` },
    { t: 'Current (Ohm’s law, Lab 3)', h: `I = V${sub('s')} ÷ R${sub('T')} = ${vs} ÷ ${show(RT, 4)}. ${d.text} The same current flows through every part of a series circuit.` },
    { t: 'Each voltage (V = I × R, or the divider ratio)', h: `<ul>${rs.map((R, i) => `<li>V${sub(i + 1)}: ${mulWork(Ir, k(R.r), 'V').text}${isRounded(Ir) && Math.abs(Ir * k(R.r) - Vs[i]) > 0.0005 ? ` (with the unrounded current: ${qv(Vs[i], 'V')})` : ''}</li>`).join('')}</ul>
      <p>Sanity: the biggest resistor (${rs.reduce((a, b) => (b.r > a.r ? b : a)).name}) takes the biggest share.</p>` },
    { t: 'KVL check (Lab 4)', h: `${Vs.map(v => show(v)).join(' + ')} = ${show(Vs.reduce((a, b) => a + b, 0))} V ≈ V${sub('s')} = ${vs} V ✓. The drops add up to the supply.` },
    { t: `Node voltages, black lead on ${nodes[nodes.length - 1]} (Lab 2)`, h: `${nodes.map((n, i) => `V${sub(n)} ${q(nodeV[i], 'V')}`).join(', ')}. Each node is the supply minus the drops above it. Move the black lead to another node and every reading shifts by that node’s voltage.` },
    { t: 'Power check', h: `Biggest: P = I² × R = ${show(Ir)}² × ${show(k(rs.reduce((a, b) => (b.r > a.r ? b : a)).r), 4)} ${q(Ir * Ir * k(rs.reduce((a, b) => (b.r > a.r ? b : a)).r), 'mW')}, well under 250 mW (¼ W) ✓.` },
  ].filter(Boolean);
  let b = battery(50, 50, 230, { val: `${vs} V` });
  const lab = R => (level === 1 ? val(R.r) : '');
  if (rs.length === 2) {
    b += res(50, 50, 330, 50, { name: 'R_1', val: lab(rs[0]) }) + res(330, 50, 330, 230, { name: 'R_2', val: lab(rs[1]) }) + wire([[330, 230], [50, 230]]);
    b += node(50, 50, 'A', -10, -10) + node(330, 50, 'B', 10, -10, 'start') + node(330, 230, 'C', 10, 22, 'start');
  } else {
    b += res(50, 50, 330, 50, { name: 'R_1', val: lab(rs[0]) }) + res(330, 50, 330, 230, { name: 'R_2', val: lab(rs[1]) }) + res(50, 230, 330, 230, { name: 'R_3', val: lab(rs[2]), side: 'b' });
    b += node(50, 50, 'A', -10, -10) + node(330, 50, 'B', 10, -10, 'start') + node(330, 230, 'C', 10, 22, 'start') + node(50, 230, 'D', -10, 22);
  }
  return {
    rs, vs, rows, steps,
    svg: svg(420, 290, b, `Series circuit: ${rs.length} resistors on ${vs} volts`),
    brief: `Build ${rs.map(R => R.name).join(', ')} in <b>series</b> on V${sub('s')} = <b>${vs} V</b>. Predict R${sub('T')}, the current and the voltage across each resistor. Then measure them, check KVL and work out the % difference.`,
    kvl: { parts: rs.map((_, i) => `V${i + 1}`), total: 'Vs' },
    plan: [
      `<b>R${sub('T')}:</b> supply leads off. Ohmmeter across the two ends of the string (A to ${nodes[nodes.length - 1]}).`,
      `<b>Current:</b> power off, open the link between V${sub('s')}+ and R${sub(1)}. Red lead to the <b>mA</b> jack, dial on <b>DC 20 mA</b> (you expect ${qv(I, 'mA')}). Red towards +. Power on, read, power off, put the red lead back in V/Ω.`,
      `<b>Voltages:</b> DC 20 V. Meter <b>across</b> each resistor, red on the side nearer +.`,
    ],
  };
}

/* ================================================================== parallel */
function parallelTask(r, level) {
  const pick = best(r, () => {
    const n = level === 1 ? 2 : r() < 0.5 ? 2 : 3;
    const vs = r.pick(SUPPLY);
    const list = r.shuffle(MID.filter(R => (vs * vs) / R <= P_MAX)).slice(0, n);
    if (list.length < n) return null;
    const Is = list.map(R => tidy(vs / k(R))), IT = tidy(Is.reduce((a, b) => a + b, 0));
    if (IT > 20 || IT < 0.5) return null;
    const RT = tidy(vs / IT);
    const rs = mkRes(list);
    const rows = [...(level >= 2 ? rs.map(rowR) : []),
      ...rs.map((R, i) => row(`I${i + 1}`, `I${sub(i + 1)} through ${R.name}`, 'mA', Is[i], `Ammeter in ${R.name}’s branch: open the branch between the top rail and ${R.name}.`, 'I')),
      row('IT', `I${sub('T')} from the supply`, 'mA', IT, 'Ammeter between V<sub>s</sub>+ and the first junction.', 'I'),
      row('RT', `R${sub('T')}`, 'kΩ', RT, 'Ohmmeter across the bank, supply disconnected.', 'R'),
      supplyRow(vs)];
    return { rs, vs, Is, IT, RT, rows };
  });
  const { rs, vs, Is, IT, RT, rows } = pick;
  const smallest = rs.reduce((a, b) => (b.r < a.r ? b : a));
  const steps = [colourStep(rs, level),
    { t: 'Same voltage on every branch', h: `Every resistor sits across the supply, so each has V${sub('s')} = ${vs} V across it.` },
    { t: 'Branch currents (V ÷ kΩ = mA)', h: `<ul>${rs.map((R, i) => `<li>I${sub(i + 1)}: ${divWork(vs, k(R.r), 'mA').text}</li>`).join('')}</ul><p>The smallest resistor (${smallest.name}) takes the most current.</p>` },
    { t: 'Total current (KCL, Lab 5)', h: `I${sub('T')} = ${Is.map(x => show(x)).join(' + ')} <b>${q(IT, 'mA')}</b>. Current in = current out at the junction.` },
    { t: 'Total resistance, the easy way', h: `R${sub('T')} = V${sub('s')} ÷ I${sub('T')}. ${divWork(vs, sig(IT, 3), 'kΩ').text}${rs.length === 2 ? ` Check with product over sum: ${posWork(k(rs[0].r), k(rs[1].r)).text}` : ''} It’s less than the smallest resistor (${val(smallest.r)}) ✓.` },
  ].filter(Boolean);
  const xs = rs.map((_, i) => 210 + i * 130), xr = xs[xs.length - 1];
  const lab = R => (level === 1 ? val(R.r) : '');
  let b = battery(50, 50, 250, { val: `${vs} V` }) + wire([[50, 50], [xr, 50]]) + wire([[50, 250], [xr, 250]]);
  rs.forEach((R, i) => { b += res(xs[i], 50, xs[i], 250, { name: `R_${i + 1}`, val: lab(R) }); if (i < rs.length - 1) b += dot(xs[i], 50) + dot(xs[i], 250); });
  return {
    rs, vs, rows, steps,
    svg: svg(xr + 110, 290, b, `Parallel circuit: ${rs.length} resistors on ${vs} volts`),
    brief: `Build ${rs.map(R => R.name).join(', ')} in <b>parallel</b> on V${sub('s')} = <b>${vs} V</b>. Predict every branch current, I${sub('T')} and R${sub('T')}. Measure them, check KCL, and find the % differences.`,
    kcl: { parts: rs.map((_, i) => `I${i + 1}`), total: 'IT' },
    plan: [
      `<b>R${sub('T')}:</b> supply leads off, ohmmeter across the two rails.`,
      `<b>Branch current:</b> power off, lift one end of that resistor off the rail and put the ammeter in the gap (mA jack, DC 20 mA). Power on, read, power off, restore.`,
      `<b>I${sub('T')}:</b> same idea, but open the lead between V${sub('s')}+ and the first junction. Expect ${qv(IT, 'mA')}.`,
      `<b>Voltage:</b> every branch reads the same, about ${vs} V. Measure it once across any resistor.`,
    ],
  };
}

/* ================================================================== series-parallel */
const POOL = MID.filter(R => R >= 470);
/** n resistors: all different (like a mixed kit), or allowed to repeat (two of a value) when `dup`. */
const draw = (r, n, dup) => (dup ? Array.from({ length: n }, () => r.pick(POOL)) : r.shuffle(POOL).slice(0, n));

function comboTask(r, level) {
  const dup = r() < 0.6;
  const pick = best(r, () => {
    const withR4 = r() < 0.5;
    const list = draw(r, withR4 ? 4 : 3, dup);
    const vs = r.pick([9, 10, 12]);
    const [R1, R2, R3, R4 = 0] = list.map(k);
    const R23 = tidy((R2 * R3) / (R2 + R3)), RT = tidy(R1 + R23 + R4), IT = tidy(vs / RT);
    if (IT > 20 || IT < 0.4 || !pFine(IT, list[0]) || (R4 && !pFine(IT, list[3]))) return null;
    const V1 = tidy(IT * R1), V4 = tidy(IT * R4), V23 = tidy(IT * R23), I2 = tidy(V23 / R2), I3 = tidy(V23 / R3);
    const rs = mkRes(list);
    const rows = [...rs.map(rowR),
      row('R23', `R${sub('2,3')} (R${sub(2)} ∥ R${sub(3)})`, 'kΩ', R23, 'Ohmmeter across the R2-R3 pair, supply disconnected.', 'R'),
      row('RT', `R${sub('T')}`, 'kΩ', RT, 'Ohmmeter across the whole circuit, supply disconnected.', 'R'),
      row('IT', `I${sub('T')}`, 'mA', IT, 'Ammeter between V<sub>s</sub>+ and R<sub>1</sub>.', 'I'),
      row('V1', `V${sub(1)} across R${sub(1)}`, 'V', V1, 'Voltmeter across R1.', 'V'),
      row('V23', `V${sub('2,3')} across the pair`, 'V', V23, 'Voltmeter across R2 (same as across R3).', 'V'),
      ...(R4 ? [row('V4', `V${sub(4)} across R${sub(4)}`, 'V', V4, 'Voltmeter across R4.', 'V')] : []),
      row('I2', `I${sub(2)} through R${sub(2)}`, 'mA', I2, 'Ammeter in R2’s branch.', 'I'),
      row('I3', `I${sub(3)} through R${sub(3)}`, 'mA', I3, 'Ammeter in R3’s branch.', 'I'),
      supplyRow(vs)];
    return { rs, vs, R1, R2, R3, R4, R23, RT, IT, V1, V4, V23, I2, I3, rows };
  });
  const { rs, vs, R1, R2, R3, R4, R23, RT, IT, V1, V4, V23, I2, I3, rows } = pick;
  const d = divWork(vs, sig(RT, 3), 'mA');
  const steps = [colourStep(rs, level),
    { t: 'Spot the parallel pair', h: `R${sub(2)} and R${sub(3)} share both ends, so they’re in parallel. ${posWork(R2, R3).text}` },
    { t: 'Redraw as one series string', h: `R${sub('T')} = R${sub(1)} + R${sub('2,3')}${R4 ? ` + R${sub(4)}` : ''} = ${show(R1, 4)} + ${show(R23)}${R4 ? ` + ${show(R4, 4)}` : ''} <b>${q(RT, 'kΩ')}</b>.` },
    { t: 'Total current', h: `I${sub('T')} = ${vs} ÷ ${show(RT)}. ${d.text}` },
    { t: 'Voltages', h: `V${sub(1)} = I${sub('T')} × R${sub(1)} ${q(V1, 'V')}${R4 ? `, V${sub(4)} = I${sub('T')} × R${sub(4)} ${q(V4, 'V')}` : ''}. The pair gets the rest (KVL): V${sub('2,3')} = ${vs} − ${show(V1)}${R4 ? ` − ${show(V4)}` : ''} ${q(V23, 'V')}.` },
    { t: 'Branch currents', h: `I${sub(2)} = V${sub('2,3')} ÷ R${sub(2)} = ${show(V23)} ÷ ${show(R2, 4)} ${q(I2, 'mA')}. I${sub(3)} = ${show(V23)} ÷ ${show(R3, 4)} ${q(I3, 'mA')}.` },
    { t: 'KCL and KVL checks', h: `KCL: I${sub(2)} + I${sub(3)} = ${show(I2)} + ${show(I3)} ${q(I2 + I3, 'mA')} = I${sub('T')} ✓. KVL: ${show(V1)} + ${show(V23)}${R4 ? ` + ${show(V4)}` : ''} ${q(V1 + V23 + V4, 'V')} = V${sub('s')} ✓.` },
  ].filter(Boolean);
  let whatif = null;
  if (level >= 3) {
    const ITn = tidy(vs / (R1 + R2 + R4));
    whatif = { q: `What if R${sub(3)} is pulled out (an open branch)? What would the ammeter in series with the supply read?`, unit: 'mA', value: ITn,
      h: `With R${sub(3)} open, only R${sub(2)} is left in the middle: R${sub('T')} = ${show(R1, 4)} + ${show(R2, 4)}${R4 ? ` + ${show(R4, 4)}` : ''} = ${show(tidy(R1 + R2 + R4), 4)} kΩ. ${divWork(vs, tidy(R1 + R2 + R4), 'mA').text} Less current than before (${qv(IT, 'mA')}), because opening a parallel branch <b>raises</b> R${sub('T')}.` };
  }
  let b = battery(50, 50, 210, { val: `${vs} V` });
  b += res(50, 50, 200, 50, { name: 'R_1' }) + wire([[200, 50], [260, 50]]);
  b += R4 ? res(50, 210, 230, 210, { name: 'R_4', side: 'b' }) + wire([[230, 210], [260, 210]]) : wire([[50, 210], [260, 210]]);
  b += res(260, 50, 260, 210, { name: 'R_2' }) + wire([[260, 50], [400, 50]]) + wire([[260, 210], [400, 210]]) + res(400, 50, 400, 210, { name: 'R_3' });
  b += dot(260, 50) + dot(260, 210);
  return {
    rs, vs, rows, steps, whatif,
    svg: svg(480, 260, b, `Series-parallel circuit on ${vs} volts`),
    brief: `Read the bands, build the circuit on V${sub('s')} = <b>${vs} V</b>, then predict R${sub('T')}, I${sub('T')}, every voltage and the two branch currents. Measure, check KCL at the junction and KVL round the loop.`,
    kvl: { parts: ['V1', 'V23', ...(R4 ? ['V4'] : [])], total: 'Vs' },
    kcl: { parts: ['I2', 'I3'], total: 'IT' },
    plan: [
      `<b>R${sub('2,3')} and R${sub('T')}:</b> supply off. Ohmmeter across the pair, then across the whole circuit.`,
      `<b>I${sub('T')}:</b> open the link between V${sub('s')}+ and R${sub(1)}, meter in the gap (mA jack, DC 20 mA). Expect ${qv(IT, 'mA')}.`,
      `<b>I${sub(2)}, I${sub(3)}:</b> open each branch at the top junction, meter in the gap. They should add to I${sub('T')}.`,
      `<b>Voltages:</b> DC 20 V, meter across each resistor. R${sub(2)} and R${sub(3)} read the same.`,
    ],
  };
}

/* ================================================================== two strings */
function stringsTask(r, level) {
  const dup = r() < 0.6;
  const pick = best(r, () => {
    const list = draw(r, 4, dup);
    const vs = r.pick([9, 10, 12]);
    const [R1, R2, R3, R4] = list.map(k);
    const Ia = tidy(vs / (R1 + R2)), Ib = tidy(vs / (R3 + R4)), IT = tidy(Ia + Ib), RT = tidy(vs / IT);
    if (IT > 20 || Ia < 0.3 || Ib < 0.3 || !list.every((R, i) => pFine(i < 2 ? Ia : Ib, R))) return null;
    const V = [Ia * R1, Ia * R2, Ib * R3, Ib * R4].map(tidy);
    const rs = mkRes(list);
    const rows = [...rs.map(rowR),
      row('RT', `R${sub('T')}`, 'kΩ', RT, 'Ohmmeter across the supply terminals of the circuit, supply disconnected.', 'R'),
      row('Ia', `I in the R${sub(1)}-R${sub(2)} string`, 'mA', Ia, 'Ammeter at the top of the left string.', 'I'),
      row('Ib', `I in the R${sub(3)}-R${sub(4)} string`, 'mA', Ib, 'Ammeter at the top of the right string.', 'I'),
      row('IT', `I${sub('T')}`, 'mA', IT, 'Ammeter between V<sub>s</sub>+ and the first junction.', 'I'),
      ...V.map((v, i) => row(`V${i + 1}`, `V${sub(i + 1)} across R${sub(i + 1)}`, 'V', v, `Voltmeter across R${i + 1}.`, 'V')),
      supplyRow(vs)];
    return { rs, vs, R1, R2, R3, R4, Ia, Ib, IT, RT, V, rows };
  });
  const { rs, vs, R1, R2, R3, R4, Ia, Ib, IT, RT, V, rows } = pick;
  const steps = [colourStep(rs, level),
    { t: 'Each string is its own series circuit', h: `Both strings sit right across the supply. R${sub('1,2')} = ${show(R1, 4)} + ${show(R2, 4)} = ${show(tidy(R1 + R2), 4)} kΩ, R${sub('3,4')} = ${show(R3, 4)} + ${show(R4, 4)} = ${show(tidy(R3 + R4), 4)} kΩ.` },
    { t: 'String currents (no R<sub>T</sub> needed yet)', h: `Left: ${divWork(vs, tidy(R1 + R2), 'mA').text} Right: ${divWork(vs, tidy(R3 + R4), 'mA').text}` },
    { t: 'Total current and R_T', h: `KCL: I${sub('T')} = ${show(Ia)} + ${show(Ib)} ${q(IT, 'mA')}. Then R${sub('T')} = ${vs} ÷ ${show(IT)} ${q(RT, 'kΩ')}. Check: ${posWork(tidy(R1 + R2), tidy(R3 + R4)).text}` },
    { t: 'Voltages, string by string', h: `V${sub(1)} ${q(V[0], 'V')}, V${sub(2)} ${q(V[1], 'V')} (they add to ${vs} V). V${sub(3)} ${q(V[2], 'V')}, V${sub(4)} ${q(V[3], 'V')} (also ${vs} V). KVL holds round each string ✓.` },
  ].filter(Boolean);
  let whatif = null;
  if (level >= 3) {
    const vm = tidy(V[1] - V[3]);
    whatif = { q: `What if you put the voltmeter between the two middle points, red on M (between R${sub(1)} and R${sub(2)}) and black on N (between R${sub(3)} and R${sub(4)})? What does it read?`, unit: 'V', value: vm, signed: true,
      h: `Use the bottom rail as ground. V${sub('M')} = V${sub(2)} ${q(V[1], 'V')}, V${sub('N')} = V${sub(4)} ${q(V[3], 'V')}. The meter reads V${sub('M')} − V${sub('N')} ${q(vm, 'V')}. ${Math.abs(vm) < 0.01 ? 'Zero: the bridge is balanced.' : vm < 0 ? 'Negative: N is higher than M.' : 'Positive: M is higher than N.'} This is the idea behind the Lab 7 bridge.` };
  }
  let b = battery(50, 40, 250, { val: `${vs} V` }) + wire([[50, 40], [410, 40]]) + wire([[50, 250], [410, 250]]);
  b += res(230, 40, 230, 145, { name: 'R_1' }) + res(230, 145, 230, 250, { name: 'R_2' }) + res(410, 40, 410, 145, { name: 'R_3' }) + res(410, 145, 410, 250, { name: 'R_4' });
  b += dot(230, 40) + dot(230, 250);
  if (level >= 3) b += node(230, 145, 'M', -14, 6) + node(410, 145, 'N', -14, 6);
  return {
    rs, vs, rows, steps, whatif,
    svg: svg(500, 290, b, `Two series strings in parallel on ${vs} volts`),
    brief: `Two series strings side by side on V${sub('s')} = <b>${vs} V</b>. Identify the resistors, predict the current in each string, I${sub('T')}, R${sub('T')} and all four voltages. Measure, then check KCL and KVL.`,
    kvl: { parts: ['V1', 'V2'], total: 'Vs' },
    kcl: { parts: ['Ia', 'Ib'], total: 'IT' },
    plan: [
      `<b>R${sub('T')}:</b> supply off, ohmmeter across the two rails.`,
      `<b>String currents:</b> open each string at its top, meter in the gap (mA jack, DC 20 mA). Then I${sub('T')} between V${sub('s')}+ and the first junction.`,
      `<b>Voltages:</b> DC 20 V, across each resistor. Each string’s two readings should add to V${sub('s')}.`,
    ],
  };
}

/* ================================================================== RC */
function rcTask(r, level) {
  const vs = r.pick([10, 12]);
  const two = level >= 2 && r() < 0.6;
  let list;
  if (two) list = r.shuffle([[10e3, 10e3], [33e3, 47e3], [10e3, 47e3], [47e3, 47e3], [68e3, 33e3], [100e3, 100e3], [2.2e3, 2.7e3], [4.7e3, 5.6e3]].map(p => r.shuffle(p)))[0];
  else list = [r.pick([1e3, 4.7e3, 10e3, 33e3, 47e3, 68e3, 100e3])];
  const rs = mkRes(list);
  const RT = k(list.reduce((a, b) => a + b, 0));
  let caps, CT, cMode = 'one';
  if (level >= 3 && r() < 0.7) {
    cMode = r.pick(['par', 'ser']);
    caps = cMode === 'par' ? [100, 47] : r.pick([[100, 100], [47, 47], [100, 47]]);
    CT = cMode === 'par' ? 147 : tidy(caps[0] * caps[1] / (caps[0] + caps[1]));
  } else { caps = [r.pick([100, 47, 10])]; CT = caps[0]; }
  const tau = tidy(RT * CT), I0 = tidy(vs / RT), V1t = tidy(vs * 0.63);
  const ms = t => (t >= 1000 ? `${show(t / 1000)} s` : `${show(t)} ms`);
  const rows = [...(level >= 2 ? rs.map(rowR) : []),
    ...(rs.length > 1 ? [row('RT', `R${sub('T')}`, 'kΩ', RT, 'Ohmmeter across both resistors, supply off.', 'R')] : []),
    ...(caps.length > 1 ? [row('CT', `C${sub('T')}`, 'µF', CT, null, 'C')] : []),
    row('tau', 'τ = R × C', 'ms', tau, tau >= 1000 ? 'Stopwatch: time from closing S1 until V<sub>C</sub> reaches 63% of V<sub>s</sub>.' : null, 't'),
    row('t5', '5τ (looks full)', 'ms', 5 * tau, tau >= 600 ? 'Stopwatch: time until the voltmeter on C stops rising.' : null, 't'),
    row('I0', `I at the instant S${sub(1)} closes`, 'mA', I0, null, 'I'),
    row('V1t', `V${sub('C')} after 1τ`, 'V', V1t, null, 'V'),
    row('Vf', `V${sub('C')} after 5τ or more`, 'V', vs, 'Voltmeter across C (red on +) once it has stopped rising.', 'V'),
    supplyRow(vs)];
  const capTxt = cMode === 'par' ? `C${sub(1)} = 100 µF and C${sub(2)} = 47 µF in parallel` : cMode === 'ser' ? `C${sub(1)} = ${caps[0]} µF and C${sub(2)} = ${caps[1]} µF in series` : `C = ${caps[0]} µF`;
  const steps = [colourStep(rs, level),
    ...(rs.length > 1 ? [{ t: 'Total resistance', h: `Series: ${rs.map(R => show(k(R.r), 4)).join(' + ')} = <b>${show(RT, 4)} kΩ</b>.` }] : []),
    ...(caps.length > 1 ? [{ t: 'Total capacitance (opposite of resistors)', h: cMode === 'par' ? `Parallel capacitors add: 100 + 47 = <b>147 µF</b>.` : posWork(caps[0], caps[1], 'µF').text }] : []),
    { t: 'Time constant (Lab 8)', h: `τ = R × C, and kΩ × µF = ms. ${mulWork(RT, CT, 'ms').text}${isRounded(tau) ? ` (rounded: ${qv(tau, 'ms')})` : ''} ${tau >= 1000 ? `That’s ${show(tau / 1000)} s.` : ''}` },
    { t: 'How long until it’s full', h: `5τ = 5 × ${show(tau)} ${q(5 * tau, 'ms')}${5 * tau >= 1000 ? ` = ${show(5 * tau / 1000)} s` : ''}. ${tau < 200 ? 'That’s quick: an LED in the charging path only flashes.' : 'Slow enough to watch the voltmeter climb.'}` },
    { t: 'The first instant', h: `An empty capacitor acts like a wire, so all of V${sub('s')} is across R: I = ${vs} ÷ ${show(RT, 4)}. ${divWork(vs, RT, 'mA').text} Then the current dies away as C fills.` },
    { t: 'The 63% step', h: `After 1τ, V${sub('C')} = 63% of ${vs}: ${mulWork(vs, 0.63, 'V').text} Then 86%, 95%, 98%, 99%: after 5τ it’s ≈ ${vs} V and no current flows (C acts like an open switch).` },
    { t: 'Polarity and safety', h: `Electrolytic <b>+</b> towards the supply’s +. Discharge C (short its leads briefly with power off) before testing it with the ohmmeter or moving it.` },
  ].filter(Boolean);
  // drawing
  const cx = 420;
  let b = battery(50, 60, 260, { val: `${vs} V` }) + sw(50, 60, 140, { name: 'S_1' });
  if (rs.length === 1) b += res(140, 60, 300, 60, { name: 'R_1', val: level === 1 ? val(rs[0].r) : '' }) + wire([[300, 60], [cx, 60]]);
  else b += res(140, 60, 250, 60, { name: 'R_1' }) + res(250, 60, 360, 60, { name: 'R_2' }) + wire([[360, 60], [cx, 60]]);
  if (cMode === 'ser') b += cap(cx, 60, cx, 160, { name: 'C_1', val: `${caps[0]} µF`, polar: true }) + cap(cx, 160, cx, 260, { name: 'C_2', val: `${caps[1]} µF`, polar: true });
  else if (cMode === 'par') b += cap(cx - 70, 60, cx - 70, 260, { name: 'C_1', val: '100 µF', polar: true, side: 'a' }) + cap(cx, 60, cx, 260, { name: 'C_2', val: '47 µF', polar: true }) + dot(cx - 70, 60) + dot(cx - 70, 260);
  else b += cap(cx, 60, cx, 260, { name: 'C', val: `${caps[0]} µF`, polar: true });
  b += wire([[50, 260], [cx, 260]]);
  return {
    rs, vs, rows, steps, caps,
    svg: svg(520, 300, b, `RC charging circuit on ${vs} volts`),
    brief: `${level >= 2 ? 'Identify the resistor' + (rs.length > 1 ? 's' : '') + ' from the bands, then build' : 'Build'} the RC circuit (${capTxt}) on V${sub('s')} = <b>${vs} V</b>, capacitor discharged and S${sub(1)} open. Predict τ, 5τ, the first-instant current and V${sub('C')} after 1τ. Close S${sub(1)} and watch V${sub('C')} climb.`,
    plan: [
      `<b>Before power:</b> discharge C, check its polarity (+ towards V${sub('s')}+). Ohmmeter on R${rs.length > 1 ? sub('T') : ''} with the supply off.`,
      `<b>V${sub('C')}:</b> DC 20 V, red on C’s + lead, black on −. Close S${sub(1)} and watch it rise to about ${vs} V.`,
      tau >= 1000 ? `<b>Timing:</b> τ ${qv(tau, 'ms')} is long enough for a phone stopwatch: note the time when V${sub('C')} passes ${show(V1t)} V (63%).` : `<b>Timing:</b> τ ${qv(tau, 'ms')} is too quick for a stopwatch; the meter jumps up almost at once.`,
    ],
  };
}

/* ================================================================== bridge */
function bridgeTask(r, level) {
  const D = 3.3, Y = 1.1;                       // a delta of three 3.3 kΩ is a wye of three 1.1 kΩ
  const balanced = r() < 0.25;
  const pick = best(r, () => {
    const R1 = r.pick([0.22, 0.47, 1]), R4 = r.pick([1, 2.2, 4.7]), R7 = r.pick([0, 1]);
    const R6 = balanced ? R4 : r.pick([1, 2.2, 4.7, 10].filter(x => x !== R4));
    const vs = 12;
    const La = tidy(Y + R4), Lb = tidy(Y + R6), Lp = tidy(La * Lb / (La + Lb));
    const RT = tidy(R1 + Y + Lp + R7), IT = tidy(vs / RT);
    const Ia = tidy(IT * Lb / (La + Lb)), Ib = tidy(IT - Ia);
    const V4 = tidy(Ia * R4), V6 = tidy(Ib * R6), VCD = tidy(V4 - V6);
    if (IT > 20) return null;
    const vals = { R1, R3: D, R5: D, R2: D, R4, R6, R7 };
    const rs = Object.entries(vals).filter(([, v]) => v).map(([n, v]) => ({ name: n, r: v * 1000, bands: encode(v * 1000, 4) }))
      .sort((a, b) => +a.name.slice(1) - +b.name.slice(1));
    const rows = [
      row('RT', `R${sub('T')}`, 'kΩ', RT, 'Ohmmeter across the supply terminals of the circuit, supply disconnected.', 'R'),
      row('IT', `I${sub('T')}`, 'mA', IT, 'Ammeter between V<sub>s</sub>+ and R<sub>1</sub>.', 'I'),
      row('I4', `I through R${sub(4)}`, 'mA', Ia, 'Ammeter in series with R4.', 'I'),
      row('I6', `I through R${sub(6)}`, 'mA', Ib, 'Ammeter in series with R6.', 'I'),
      row('V4', `V${sub(4)} across R${sub(4)}`, 'V', V4, 'Voltmeter across R4.', 'V'),
      row('V6', `V${sub(6)} across R${sub(6)}`, 'V', V6, 'Voltmeter across R6 (XMM1 in Lab 7).', 'V'),
      { ...row('VCD', `V${sub('CD')} (red on C, black on D)`, 'V', VCD, 'Voltmeter from C to D, across R2.', 'V'), signed: true },
      supplyRow(vs)];
    return { rs, vs, R1, R4, R6, R7, La, Lb, Lp, RT, IT, Ia, Ib, V4, V6, VCD, rows };
  });
  const { rs, vs, R1, R4, R6, R7, La, Lb, Lp, RT, IT, Ia, Ib, V4, V6, VCD, rows } = pick;
  const steps = [colourStep(rs, level),
    { t: 'Nothing is in plain series or parallel', h: `R${sub(3)}, R${sub(5)} and R${sub(2)} form a <b>delta</b> between B, C and D. Convert it to a wye (Lab 7).` },
    { t: 'Delta to wye, equal resistors', h: `All three are 3.3 kΩ, so each wye arm = 3.3 ÷ 3 = <b>1.1 kΩ</b> (R${sub('Δ')} = 3R${sub('Y')}). Star point N joins B, C and D through 1.1 kΩ each.` },
    { t: 'Now it’s series-parallel', h: `Leg through C: 1.1 + ${show(R4, 3)} = ${show(La, 3)} kΩ. Leg through D: 1.1 + ${show(R6, 3)} = ${show(Lb, 3)} kΩ. In parallel: ${posWork(La, Lb).text}` },
    { t: 'Total resistance and current', h: `R${sub('T')} = R${sub(1)} + 1.1 + ${show(Lp)}${R7 ? ` + R${sub(7)}` : ''} = ${show(R1, 3)} + 1.1 + ${show(Lp)}${R7 ? ` + ${show(R7)}` : ''} ${q(RT, 'kΩ')}. I${sub('T')} = ${vs} ÷ ${show(RT)}. ${divWork(vs, sig(RT, 3), 'mA').text}` },
    { t: 'Split between the two legs', h: `Current divider: the leg through C gets I${sub('T')} × ${show(Lb, 3)} ÷ ${show(tidy(La + Lb), 3)} ${q(Ia, 'mA')}; the leg through D gets the rest, ${qv(Ib, 'mA')}. ${Math.abs(La - Lb) < 1e-9 ? 'Equal legs share equally.' : 'The leg with less resistance takes more.'}` },
    { t: 'Voltages and the bridge reading', h: `V${sub(4)} = ${show(Ia)} × ${show(R4, 3)} ${q(V4, 'V')}, V${sub(6)} = ${show(Ib)} × ${show(R6, 3)} ${q(V6, 'V')}. With E as reference, V${sub('C')} = V${sub(4)} and V${sub('D')} = V${sub(6)}, so V${sub('CD')} ${q(VCD, 'V')}${Math.abs(VCD) < 1e-9 ? ': the bridge is balanced, no current in R₂.' : `, and R${sub(2)} carries ${show(Math.abs(VCD))} ÷ 3.3 ${q(Math.abs(VCD) / 3.3, 'mA')} from ${VCD > 0 ? 'C to D' : 'D to C'}.`}` },
    { t: 'KCL at E', h: `Everything comes back through R${sub(4)} and R${sub(6)}: ${show(Ia)} + ${show(Ib)} ${q(Ia + Ib, 'mA')} = I${sub('T')} ✓.` },
  ].filter(Boolean);
  // layout follows the Lab 7 figure (A-B-C-D-E-F)
  let b = battery(60, 50, 270, { val: `${vs} V` });
  b += res(60, 50, 220, 50, { name: 'R_1' }) + wire([[220, 50], [400, 50]]);
  b += res(220, 50, 220, 160, { name: 'R_3', side: 'a' }) + res(400, 50, 400, 160, { name: 'R_5' }) + res(220, 160, 400, 160, { name: 'R_2', side: 'b' });
  b += res(220, 160, 220, 270, { name: 'R_4', side: 'a' }) + res(400, 160, 400, 270, { name: 'R_6' });
  b += R7 ? res(60, 270, 220, 270, { name: 'R_7', side: 'b' }) : wire([[60, 270], [220, 270]]);
  b += wire([[220, 270], [400, 270]]);
  b += node(60, 50, 'A', -10, -10) + (R7 ? node(60, 270, 'F', -10, 22) : '') + node(220, 50, 'B', 0, -12, 'middle') + node(220, 160, 'C', -12, -8) + node(400, 160, 'D', 12, 22, 'start') + node(220, 270, 'E', 0, 26, 'middle');
  return {
    rs, vs, rows, steps,
    svg: svg(480, 310, b, 'Bridge circuit with a delta of R2, R3 and R5'),
    brief: `The Lab 7 bridge, your version: R${sub(2)} = R${sub(3)} = R${sub(5)} = 3.3 kΩ on V${sub('s')} = <b>${vs} V</b>. Read the bands, build it, and predict R${sub('T')}, I${sub('T')}, the currents in R${sub(4)} and R${sub(6)}, and V${sub('CD')} across the bridge resistor. Measure and compare (Multisim can confirm if you have it).`,
    kcl: { parts: ['I4', 'I6'], total: 'IT' },
    plan: [
      `<b>R${sub('T')}:</b> supply off, ohmmeter from A to ${R7 ? 'F' : 'E'}.`,
      `<b>Currents:</b> one at a time, open the link and put the ammeter in the gap (mA jack, DC 20 mA). I${sub('T')} at R${sub(1)}; I${sub(4)} under C; I${sub(6)} under D.`,
      `<b>V${sub('CD')}:</b> red on C, black on D. A minus sign just means D is higher. Near zero means the bridge is almost balanced.`,
    ],
  };
}

const BUILD = { series: seriesTask, parallel: parallelTask, combo: comboTask, strings: stringsTask, rc: rcTask, bridge: bridgeTask };

/** Build a task card. Same { tpl, level, seed } always gives the same card. */
export function makeTask({ tpl, level, seed }) {
  const r = rng(seed);
  const t = BUILD[tpl](r, level);
  const T = TEMPLATES[tpl];
  t.rows.forEach(x => { x.rounded = isRounded(x.value); });
  return { tpl, level, seed, title: T.title, labs: T.labs, ...t, bandsArt: t.rs.map(R => ({ name: R.name, art: resistorArt(R.bands, { label: `${R.name}: ${R.bands.join(', ')}` }), text: bandText(R.bands) })) };
}

/** A random template and level for "Surprise me". */
export function surprise(r) {
  const level = r.pick([2, 2, 3]);
  return { tpl: r.pick(templatesFor(level)), level };
}
