// Lab 4 · Series circuits and Kirchhoff's voltage law. Content written for this app from the EMNG1001 lab
// sheet; the circuit (220 Ω, 470 Ω, 820 Ω on 12 V, R_T = 1.51 kΩ), Tables 1-3 and the steps follow the sheet.
import { l4Series, dmmOhm } from './figures.js';

const RES = [['1', 220], ['2', 470], ['3', 820]];
const RU = ['Ω', 'kΩ'];

const fields = [
  ...RES.map(([n, nom]) => ({ key: `R${n}m`, label: `R<sub>${n}</sub> measured`, plain: `R${n}`, unit: 'Ω', units: RU, kind: 'meas', nominal: `${nom} Ω` })),
  { key: 'RTm', label: 'R<sub>T</sub> measured (supply disconnected)', unit: 'Ω', units: RU, kind: 'meas', nominal: '1.51 kΩ' },
  ...RES.map(([n]) => ({ key: `V${n}m`, label: `V<sub>${n}</sub> measured`, unit: 'V', kind: 'meas' })),
  { key: 'Vsm', label: 'V<sub>s</sub> measured', unit: 'V', kind: 'meas' },
  { key: 'kvl', label: 'Step 4. Does Table 2 confirm KVL? Explain.', kind: 'ans' },
  ...RES.map(([n]) => ({ key: `I${n}c`, label: `I<sub>${n}</sub> = V<sub>${n}</sub> ÷ R<sub>${n}</sub> (estimated)`, unit: 'mA', kind: 'calc' })),
  { key: 'ITc', label: 'I = V<sub>s</sub> ÷ R<sub>T</sub> (estimated)', unit: 'mA', kind: 'calc' },
  ...RES.map(([n]) => ({ key: `I${n}m`, label: `Current measured at R<sub>${n}</sub>`, unit: 'mA', kind: 'meas' })),
  { key: 'ITm', label: 'Circuit current measured (supply line)', unit: 'mA', kind: 'meas' },
  { key: 's6a', label: 'Step 6. How do your estimated I₁, I₂ and I₃ compare?', kind: 'ans', rows: 2 },
  { key: 's6b', label: 'Step 6. What does that tell you about the current in a series circuit?', kind: 'ans', rows: 2 },
  ...RES.map(([n]) => ({ key: `V${n}c`, label: `V<sub>${n}</sub> by the voltage divider rule`, unit: 'V', kind: 'calc' })),
  { key: 'q1a', label: 'Q1a. How do your divider-rule voltages (step 7) compare with Table 2?', kind: 'ans' },
  { key: 'q1b', label: 'Q1b. Does the voltage divider rule work in this circuit? Explain.', kind: 'ans' },
  { key: 'q2', label: 'Q2. In your own words, describe KVL and show how your results confirm it.', kind: 'ans' },
];

const tables = {
  t1: {
    id: 't1', title: 'Table 1 · Measuring resistances', note: 'Measure R<sub>T</sub> across the whole chain with the supply leads removed.',
    head: ['Resistor', 'Theoretical', 'Measured'],
    rows: [...RES.map(([n, nom]) => ({ label: `R<sub>${n}</sub>`, nominal: `${nom} Ω`, keys: [`R${n}m`] })), { label: 'R<sub>T</sub>', nominal: '1.51 kΩ', keys: ['RTm'] }],
  },
  t2: {
    id: 't2', title: 'Table 2 · Measuring voltages', note: 'Voltmeter across each resistor, then across the supply.',
    head: ['Parameter', 'Measured (V)'],
    rows: [...RES.map(([n]) => ({ label: `V<sub>${n}</sub>`, keys: [`V${n}m`] })), { label: 'V<sub>s</sub>', keys: ['Vsm'] }],
  },
  t3: {
    id: 't3', title: 'Table 3 · The circuit current',
    note: 'Measured R and voltage drop repeat your Tables 1 and 2. Estimated current = drop ÷ resistance (your calculation). Measured current: the ammeter in series.',
    head: ['Resistor', 'Measured R (Table 1)', 'Voltage drop (Table 2)', 'Estimated current', 'Measured current'],
    rows: [...RES.map(([n]) => ({ label: `R<sub>${n}</sub>`, keys: [`R${n}m`, `V${n}m`, `I${n}c`, `I${n}m`] })),
      { label: 'R<sub>T</sub>', keys: ['RTm', 'Vsm', 'ITc', 'ITm'] }],
  },
  t4: {
    id: 't4', title: 'Step 7 against Table 2', note: 'Not a sheet table: it puts your step 7 answers next to your measurements for Part 2, Q1.',
    head: ['Voltage', 'Divider rule (step 7)', 'Measured (Table 2)'], diff: [0, 1],
    rows: RES.map(([n]) => ({ label: `V<sub>${n}</sub>`, keys: [`V${n}c`, `V${n}m`] })),
  },
};

const checks = {
  ITc: nb => { const V = nb.num('Vsm'), R = nb.num('RTm'); return V == null || !R ? null : V / R; },
  V1c: ['vdr', 'V1'], V2c: ['vdr', 'V2'], V3c: ['vdr', 'V3'],
};
for (const [n] of RES) checks[`I${n}c`] = nb => { const V = nb.num(`V${n}m`), R = nb.num(`R${n}m`); return V == null || !R ? null : V / R; };

const kv = (x, u) => (x == null ? '?' : `${Number((x / ({ 'Ω': 1, 'kΩ': 1e3, mA: 1e-3, V: 1 }[u])).toPrecision(4))} ${u}`);

const calcs = {
  vdr: {
    id: 'vdr', title: 'Step 7 · The voltage divider rule', where: 'Tables 1 and 2',
    intro: 'Uses your measured R₁, R₂, R₃ (added up for R<sub>T</sub>) and your measured V<sub>s</sub>.',
    inputs: [...RES.map(([n, nom]) => ({ key: `R${n}m`, sym: `R${n}`, nom, unit: 'Ω' })), { key: 'Vsm', sym: 'Vs', nom: 12, unit: 'V' }],
    steps: v => {
      const RT = v.R1 != null && v.R2 != null && v.R3 != null ? v.R1 + v.R2 + v.R3 : null;
      const div = (R, n) => ({ id: `V${n}`, rule: n === 1 ? '<b>Each resistor gets its share of V<sub>s</sub></b>, in proportion to its resistance.' : '', f: `V<sub>${n}</sub> = V<sub>s</sub> × R<sub>${n}</sub> ÷ R<sub>T</sub>`, s: `${kv(v.Vs, 'V')} × ${kv(R, 'Ω')} ÷ ${kv(RT, 'Ω')}`, r: RT ? (v.Vs * R) / RT : null, unit: 'V' });
      return [
        { id: 'RT', rule: '<b>Total resistance</b>: series resistances add.', f: 'R<sub>T</sub> = R₁ + R₂ + R₃', s: `${kv(v.R1, 'Ω')} + ${kv(v.R2, 'Ω')} + ${kv(v.R3, 'Ω')}`, r: RT, unit: 'Ω' },
        div(v.R1, 1), div(v.R2, 2),
        { ...div(v.R3, 3), mean: 'Check: V₁ + V₂ + V₃ comes back to V<sub>s</sub>. That is KVL.' },
        { rule: '<b>Explanation, the current</b> (the same everywhere in the loop).', f: 'I = V<sub>s</sub> ÷ R<sub>T</sub>', s: `${kv(v.Vs, 'V')} ÷ ${kv(RT, 'Ω')}`, r: RT ? v.Vs / RT : null, unit: 'mA' },
      ];
    },
  },
};

const sums = {
  kvl: {
    title: 'KVL from your Table 2',
    rows: [{ title: 'Drops added up against the supply', parts: [['V1m', 'V₁'], ['V2m', 'V₂'], ['V3m', 'V₃']], total: ['Vsm', 'V<sub>s</sub>'], unit: 'V', bar: true }],
    note: 'Worked only from numbers you typed. The coloured bar shows each drop’s share; the grey bar under it is V<sub>s</sub>.',
  },
  same: {
    title: 'Is the current the same everywhere?',
    rows: [
      { title: 'Your estimated currents (Table 3)', unit: 'mA', items: [['ITc', 'I'], ['I1c', 'I₁'], ['I2c', 'I₂'], ['I3c', 'I₃']] },
      { title: 'Your measured currents (Table 3)', unit: 'mA', items: [['ITm', 'I'], ['I1m', 'at R₁'], ['I2m', 'at R₂'], ['I3m', 'at R₃']] },
    ],
    note: 'Worked only from numbers you typed. Small spreads come from meter accuracy and rounding.',
  },
};

const figs = {
  circ: { draw: (s, o) => l4Series(0, o), hl: [{ t: 'ga', label: 'The one current path' }], arrows: true, flow: true, caption: 'Figure 2 · R₁ = 220 Ω, R₂ = 470 Ω, R₃ = 820 Ω in series on 12 V. One path, so one current.' },
  meas: { draw: s => l4Series(s ? 2 : 1), stages: ['Measure V₁', 'Measure I'], caption: 'Figure 1 of the sheet, redrawn: voltmeter across R₁ (left), ammeter in series (right).' },
  volt: { draw: () => l4Series(1), caption: 'Voltmeter across R₁. Move it across R₂, R₃, then the supply.' },
  amp: { draw: () => l4Series(2), caption: 'Ammeter in series. Anywhere in the loop gives the same current.' },
  ohm: { draw: () => dmmOhm(), caption: 'Resistance with no power: each resistor, then the whole chain for R<sub>T</sub>.' },
};

export default {
  id: 'lab4', num: 4, title: 'Series circuits and KVL', icon: '➰', minutes: 90,
  tagline: 'Three resistors on one path: check that the current is the same everywhere, that the drops add up to the supply, and that the divider rule predicts them.',
  overview: {
    about: 'In a <b>series</b> circuit there is only one path, so the <b>same current</b> flows through every part. <b>Kirchhoff’s voltage law (KVL)</b>: the drops around the loop add up to the supply.',
    build: '220 Ω, 470 Ω and 820 Ω in series on a 12 V supply. You measure every resistance, every voltage drop and the current, then predict the drops with the voltage divider rule.',
    understand: ['Why R<sub>T</sub> = R₁ + R₂ + R₃', 'Why the current is the same at every point of a series loop', 'KVL: V<sub>s</sub> = V₁ + V₂ + V₃', 'The voltage divider rule, V<sub>x</sub> = V<sub>s</sub> R<sub>x</sub> ÷ R<sub>T</sub>'],
  },
  fields, tables, calcs, checks, sums, figs,
  sections: [
    { kicker: 'Concept', title: 'One path, one current', fig: 'circ', html: `
        <div class="formula big">R<sub>T</sub> = R₁ + R₂ + R₃ &nbsp;·&nbsp; I = V<sub>s</sub> ÷ R<sub>T</sub></div>
        <p>Every charge that leaves the + terminal has to pass through R₁, then R₂, then R₃ to get back. So the current is the <b>same</b> through all three: I = I₁ = I₂ = I₃.</p>
        <p class="tip">Press <b>Show current</b> on the figure to see the single path.</p>` },
    { kicker: 'Concept', title: 'KVL and the voltage divider', fig: 'meas', html: `
        <div class="formula big">KVL: V<sub>s</sub> = V₁ + V₂ + V₃</div>
        <p>The supply’s voltage is shared out along the loop. Each resistor’s share is in proportion to its resistance:</p>
        <div class="formula">V₁ = V<sub>s</sub> × R₁ ÷ R<sub>T</sub> &nbsp;·&nbsp; V₂ = V<sub>s</sub> × R₂ ÷ R<sub>T</sub> &nbsp;·&nbsp; V₃ = V<sub>s</sub> × R₃ ÷ R<sub>T</sub></div>
        <p>The biggest resistor gets the biggest drop.</p>
        <p class="explain"><b>Explanation, without a calculator:</b> with nominal values, R<sub>T</sub> = 220 + 470 + 820 = 1510 Ω. R₃ is a bit over half of that (820 of 1510), so V₃ is a bit over half of 12 V, around 6.5 V. R₁ is about a seventh, so V₁ is under 2 V.</p>` },
    { kicker: 'Part 1 · Steps 1–2', title: 'Build Figure 2 and measure resistances', fig: 'ohm', html: `
        <p>Build the circuit, then, <b>with the supply leads removed</b>, measure each resistor and the total across the whole chain.</p>
        {{table:t1}}
        <p class="note">The theoretical R<sub>T</sub> is 220 + 470 + 820 = 1510 Ω = 1.51 kΩ. Your measured R<sub>T</sub> should be close to the sum of your three measured values.</p>` },
    { kicker: 'Part 1 · Steps 3–4', title: 'Measure the voltages and check KVL', fig: 'volt', html: `
        <p>Connect the 12 V supply. Measure the drop across each resistor, then the supply itself.</p>
        {{table:t2}}
        {{sums:kvl}}
        {{field:kvl}}` },
    { kicker: 'Part 1 · Steps 5–6', title: 'The current: estimated and measured', html: `
        <p>Use Ohm’s law with your own readings: each drop from Table 2 divided by that resistor from Table 1. Then put the ammeter in series and measure the current.</p>
        {{table:t3}}
        {{sums:same}}
        {{field:s6a}}{{field:s6b}}` },
    { kicker: 'Part 1 · Step 7', title: 'Predict the drops with the divider rule', fig: 'circ', html: `
        {{calc:vdr}}
        {{field:V1c}}{{field:V2c}}{{field:V3c}}
        <p class="tip">A ✓ appears when your answer matches the working above.</p>` },
    { kicker: 'Part 2', title: 'Questions', html: `
        {{table:t4}}
        <p class="note">The Difference column is (measured − divider rule) ÷ divider rule.</p>
        {{field:q1a}}{{field:q1b}}{{field:q2}}` },
  ],
  guide: [
    { part: 'Part 1 · Step 1', title: 'Build Figure 2', fig: 'circ',
      do: 'Supply off. Build R₁ (220 Ω), R₂ (470 Ω) and R₃ (820 Ω) end to end. Set the supply to 12 V but don’t connect it yet.',
      observe: 'Each junction between two resistors is its own breadboard column.',
      hint: '220 Ω = red red brown. 470 Ω = yellow violet brown. 820 Ω = grey red brown.' },
    { part: 'Part 1 · Step 2', title: 'Measure R₁, R₂, R₃ and R<sub>T</sub>', fig: 'ohm', table: 't1',
      do: 'Supply leads off the circuit. Measure across each resistor, then across the whole chain for R<sub>T</sub>.',
      observe: 'R<sub>T</sub> should be close to R₁ + R₂ + R₃.',
      watch: 'The supply must be disconnected: its insides would join the reading.' },
    { part: 'Part 1 · Step 3', title: 'Connect 12 V and measure the drops', fig: 'volt', table: 't2',
      do: 'Connect the supply. DMM on DC V. Measure across R₁, R₂, R₃, then across the supply.',
      observe: 'The 820 Ω takes the biggest share.' },
    { part: 'Part 1 · Step 4', title: 'Check KVL', widget: 'sums:kvl', fields: ['kvl'],
      do: 'Add your three drops and compare the total with V<sub>s</sub>. Write your explanation.',
      why: 'Energy given by the supply to each charge is all used up in the resistors by the time it gets back.' },
    { part: 'Part 1 · Step 5', title: 'Estimate the current from each drop', table: 't3',
      do: 'For each resistor, current = its drop ÷ its measured resistance. For R<sub>T</sub>, use V<sub>s</sub> ÷ R<sub>T</sub>.',
      hint: 'V ÷ kΩ = mA. 220 Ω = 0.22 kΩ.' },
    { part: 'Part 1 · Step 5', title: 'Measure the current', fig: 'amp', table: 't3',
      do: 'Supply off. Open the circuit at one point, put the DMM in series on the mA range (red lead in the mA jack), supply on. Repeat at other points if you want a reading at each resistor.',
      observe: 'The same current wherever you break the loop.',
      watch: 'Never put the ammeter across a resistor or the supply.' },
    { part: 'Part 1 · Step 6', title: 'Compare the currents', widget: 'sums:same', fields: ['s6a', 's6b'],
      do: 'Look at your four estimated currents side by side and write what you notice.' },
    { part: 'Part 1 · Step 7', title: 'Voltage divider rule', calc: 'vdr', fields: ['V1c', 'V2c', 'V3c'],
      do: 'Work out V₁, V₂ and V₃ with V<sub>x</sub> = V<sub>s</sub> × R<sub>x</sub> ÷ R<sub>T</sub>, using your measured values. Show your working on the sheet.' },
    { part: 'Part 2', title: 'Answer the questions', table: 't4', fields: ['q1a', 'q1b', 'q2'],
      do: 'Compare step 7 with Table 2, then answer Q1 and Q2.',
      hint: 'If the divider rule matches your meter within a few percent, it works.' },
  ],
};
