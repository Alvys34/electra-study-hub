// Lab 2 · Voltage measurements. Content written for this app from the EMNG1001 lab sheet; the series
// circuit of Figure 3 (220 Ω, 470 Ω, 1 kΩ on 12 V, points A-D), Tables 1-6 and the procedure follow the sheet.
import { l2Series, breadboard, dmmVolt, dmmOhm } from './figures.js';

const RES = [['1', 220, '220 Ω'], ['2', 470, '470 Ω'], ['3', 1000, '1 kΩ']];
const RU = ['Ω', 'kΩ'];
// Tables 3-6: the reference (ground) point of each, in the sheet's order
const REFS = [['d', 'D', 3, 4], ['c', 'C', 4, 5], ['b', 'B', 5, 6], ['a', 'A', 6, 7]];
const PTS = ['A', 'B', 'C', 'D'];
const DROPS = [['AB', 'A', 'B'], ['BC', 'B', 'C'], ['CD', 'C', 'D']];

const fields = [
  ...RES.flatMap(([n, , nom]) => [
    { key: `b${n}`, label: `R<sub>${n}</sub> colour bands`, kind: 'obs', rows: 1, ph: 'e.g. red red brn gld' },
    { key: `R${n}m`, label: `R<sub>${n}</sub> measured`, plain: `R${n}`, unit: 'Ω', units: RU, kind: 'meas', nominal: nom },
  ]),
  { key: 'VS', label: 'V<sub>S</sub> = V<sub>AD</sub> (the supply, at the circuit)', unit: 'V', kind: 'meas' },
  { key: 'V1', label: 'V<sub>R1</sub> = V<sub>AB</sub>', unit: 'V', kind: 'meas' },
  { key: 'V2', label: 'V<sub>R2</sub> = V<sub>BC</sub>', unit: 'V', kind: 'meas' },
  { key: 'V3', label: 'V<sub>R3</sub> = V<sub>CD</sub>', unit: 'V', kind: 'meas' },
  ...REFS.flatMap(([p, ref, tn]) => [
    ...PTS.filter(x => x !== ref).map(x => ({ key: `${p}${x}`, label: `Table ${tn}: V<sub>${x}</sub> (black probe on ${ref})`, unit: 'V', kind: 'meas' })),
    ...DROPS.map(([d, x, y]) => ({ key: `${p}${d}`, label: `Table ${tn}: V<sub>${d}</sub> = V<sub>${x}</sub> − V<sub>${y}</sub>`, unit: 'V', kind: 'calc' })),
  ]),
  { key: 'q1', label: 'Q1. Are the voltage drops of the three resistors in Tables 2–6 consistent with each other? Give the largest variation as a percentage.', kind: 'ans' },
  { key: 'q2', label: 'Q2. In your own words, describe circuit ground.', kind: 'ans' },
  { key: 'q3', label: 'Q3. In your own words, describe earth ground.', kind: 'ans' },
  { key: 'q4', label: 'Q4. Can circuit ground be made the same as earth ground? Explain how.', kind: 'ans' },
];

const refTable = ([p, ref, tn]) => ({
  id: `t${tn}`, title: `Table ${tn} · Point ${ref} as the reference`,
  note: `Black probe stays on ${ref}. Red probe on each other point. Then subtract to get each drop: your own working, ✓ when it matches your readings.`,
  head: ['Quantity', 'Your value (V)'],
  rows: [
    ...PTS.map(x => (x === ref
      ? { label: `V<sub>${x}</sub> = 0 V<small>circuit ground, nothing to measure</small>`, keys: [] }
      : { label: `V<sub>${x}</sub><small>measured</small>`, keys: [`${p}${x}`] })),
    ...DROPS.map(([d, x, y]) => ({ label: `V<sub>${d}</sub> = V<sub>${x}</sub> − V<sub>${y}</sub><small>your calculation</small>`, keys: [`${p}${d}`] })),
  ],
});

const tables = {
  t1: {
    id: 't1', title: 'Table 1 · Measuring the resistors', note: 'Measure each one on its own, out of the circuit. If you don’t have the exact value, use the closest one.',
    head: ['Resistor', 'Nominal', 'Colour bands', 'Measured'],
    rows: RES.map(([n, , nom]) => ({ label: `R<sub>${n}</sub>`, nominal: nom, keys: [`b${n}`, `R${n}m`] })),
  },
  t2: {
    id: 't2', title: 'Table 2 · Voltage across each part', note: 'Red probe on the first letter, black on the second.',
    head: ['Parameter', 'Measured (V)'],
    rows: [['V<sub>S</sub> = V<sub>AD</sub>', 'VS'], ['V<sub>R1</sub> = V<sub>AB</sub>', 'V1'], ['V<sub>R2</sub> = V<sub>BC</sub>', 'V2'], ['V<sub>R3</sub> = V<sub>CD</sub>', 'V3']].map(([label, k]) => ({ label, keys: [k] })),
  },
  ...Object.fromEntries(REFS.map(r => [`t${r[2]}`, refTable(r)])),
};

// each drop is checked against the student's own two node readings (the reference counts as 0 V)
const checks = {};
for (const [p, ref] of REFS) {
  for (const [d, x, y] of DROPS) {
    checks[`${p}${d}`] = nb => {
      const a = x === ref ? 0 : nb.num(`${p}${x}`), b = y === ref ? 0 : nb.num(`${p}${y}`);
      return a == null || b == null ? null : a - b;
    };
  }
}

const sums = {
  agree: {
    title: 'Do your drops agree across Tables 2–6?',
    rows: DROPS.map(([d], i) => ({
      title: `V<sub>${d}</sub> (across R<sub>${i + 1}</sub>)`, unit: 'V',
      items: [[`V${i + 1}`, 'Table 2'], ...REFS.map(([p, , tn]) => [`${p}${d}`, `Table ${tn}`])],
    })),
    note: 'Worked only from numbers you typed. The percentage is the spread (largest − smallest) compared with your Table 2 reading.',
  },
  kvl: {
    title: 'Explanation: a look ahead to Lab 4 (KVL)',
    rows: [{ title: 'Table 2 drops added up', parts: [['V1', 'V<sub>AB</sub>'], ['V2', 'V<sub>BC</sub>'], ['V3', 'V<sub>CD</sub>']], total: ['VS', 'V<sub>S</sub>'], unit: 'V', bar: true }],
    note: 'Not asked in this lab. The three drops should add up to the supply: that is Kirchhoff’s voltage law, the topic of Lab 4.',
  },
};

const kv = (x, u) => (x == null ? '?' : `${Number((x / ({ 'Ω': 1, 'kΩ': 1e3, mA: 1e-3, V: 1 }[u])).toPrecision(4))} ${u}`);
const calcs = {
  expect: {
    id: 'expect', title: 'Explanation: what the meter should show', where: 'Table 1 and Table 2 (V<sub>S</sub>)',
    intro: 'Not part of the sheet. A quick prediction with Ohm’s law, so you can spot a wrong reading while you are still at the bench.',
    inputs: [...RES.map(([n, nom]) => ({ key: `R${n}m`, sym: `R${n}`, nom, unit: 'Ω' })), { key: 'VS', sym: 'Vs', nom: 12, unit: 'V' }],
    steps: v => {
      const RT = v.R1 != null && v.R2 != null && v.R3 != null ? v.R1 + v.R2 + v.R3 : null;
      const I = RT ? v.Vs / RT : null;
      return [
        { rule: '<b>Total resistance.</b> One path, so the resistances add.', f: 'R<sub>T</sub> = R₁ + R₂ + R₃', s: `${kv(v.R1, 'Ω')} + ${kv(v.R2, 'Ω')} + ${kv(v.R3, 'Ω')}`, r: RT, unit: 'Ω' },
        { rule: '<b>Current</b>, the same through all three.', f: 'I = V<sub>S</sub> ÷ R<sub>T</sub>', s: `${kv(v.Vs, 'V')} ÷ ${kv(RT, 'Ω')}`, r: I, unit: 'mA' },
        { rule: '<b>Drop on each resistor</b> (Ohm’s law).', f: 'V<sub>AB</sub> = I R₁', s: `${kv(I, 'mA')} × ${kv(v.R1, 'Ω')}`, r: I != null ? I * v.R1 : null, unit: 'V' },
        { rule: '', f: 'V<sub>BC</sub> = I R₂', s: `${kv(I, 'mA')} × ${kv(v.R2, 'Ω')}`, r: I != null ? I * v.R2 : null, unit: 'V' },
        { rule: '', f: 'V<sub>CD</sub> = I R₃', s: `${kv(I, 'mA')} × ${kv(v.R3, 'Ω')}`, r: I != null ? I * v.R3 : null, unit: 'V', mean: 'The biggest resistor takes the biggest share of the voltage.' },
      ];
    },
  },
};

const figs = {
  circ: { draw: () => l2Series(), hl: [{ t: 'ga', label: 'V<sub>AB</sub>' }, { t: 'gb', label: 'V<sub>BC</sub>' }, { t: 'gc', label: 'V<sub>CD</sub>' }], caption: 'Figure 3 · R₁, R₂, R₃ in series on 12 V. A is the supply’s +, D its −.' },
  ground: { draw: s => l2Series({ ref: 'DCBA'[s] }), stages: ['Ground at D', 'at C', 'at B', 'at A'], caption: 'The ground symbol marks the reference point: the black probe goes there for the whole table.' },
  bb: { draw: () => breadboard(), caption: 'Inside the breadboard: each column of 5 holes is one node; the long rails carry the supply. A resistor bridges two strips.' },
  volt: { draw: () => dmmVolt(), caption: 'Voltmeter across the part, red probe on the first point named (A for V<sub>AB</sub>), black on the second.' },
  ohm: { draw: () => dmmOhm(), caption: 'Resistance: the part on its own, no power.' },
};

export default {
  id: 'lab2', num: 2, title: 'Voltage measurements', icon: '📏', minutes: 90,
  tagline: 'Build a three-resistor circuit on the breadboard, measure the drop on each part, then move the reference point and watch every reading shift.',
  overview: {
    about: '<b>Voltage</b> is energy per charge, the “push” between two points. A node’s voltage only means something compared with a <b>reference</b> point, called <b>circuit ground</b>.',
    build: 'A 12 V series circuit of 220 Ω, 470 Ω and 1 kΩ on the breadboard, with points A, B, C and D. You measure each drop, then every point against D, C, B and A in turn.',
    understand: ['How the breadboard connects things inside', 'How to put the voltmeter across a part, and which probe goes where', 'Why node voltages change with the reference but the drops don’t', 'The difference between circuit ground and earth ground'],
  },
  fields, tables, calcs, checks, sums, figs,
  sections: [
    { kicker: 'Concept', title: 'Voltage is always between two points', fig: 'circ', html: `
        <p>Moving a charge “uphill” to a higher potential takes energy. <b>Voltage</b> is that energy per unit of charge. Charges flowing back “downhill” through a resistor give that energy up as heat.</p>
        <p>The voltage <b>at a point</b> (a node) is always measured from some <b>reference point</b>. In a circuit that reference is called <b>circuit ground</b> (or reference ground). It is different from <b>earth ground</b>, the potential of the earth itself.</p>
        <p>V<sub>AB</sub> means “A compared with B”: red probe on A, black on B. Since V<sub>AB</sub> = V<sub>A</sub> − V<sub>B</sub>, swapping the probes only flips the sign.</p>` },
    { kicker: 'Concept', title: 'How the breadboard is wired inside', fig: 'bb', html: `
        <p>A breadboard lets you build without soldering. Inside, each short column of <b>5 holes</b> shares one metal clip: anything pushed into those 5 holes is joined, so that column is <b>one node</b>.</p>
        <ul><li>The two halves are separated by a <b>centre gap</b>. A column above the gap is not joined to the one below it. (The gap matches the leg spacing of a chip.)</li>
        <li>The long <b>rails</b> along the edges run the whole length. They carry the supply voltages to the circuit.</li>
        <li>Two leads of the <b>same resistor</b> must never sit in the same 5-hole column: that would short it out.</li></ul>
        <p class="note">Finished products use printed circuit boards. Prototypes are often soldered on strip boards. The breadboard is for quick, temporary lab circuits.</p>` },
    { kicker: 'Part 1 · Step 1', title: 'Measure the three resistors', fig: 'ohm', html: `
        <p>Get 220 Ω, 470 Ω and 1 kΩ from your kit (the closest values if you don’t have them). Note the colour bands and measure each one.</p>
        {{table:t1}}` },
    { kicker: 'Part 1 · Steps 2–3', title: 'Build Figure 3 and measure the drops', fig: 'volt', html: `
        <p>Build R₁, R₂ and R₃ in series and set the supply to 12 V. Point A is where the supply’s + joins R₁. D is where R₃ returns to −. Set the DMM to a DC voltage range that covers 12 V, such as 20 V.</p>
        {{table:t2}}
        {{calc:expect}}` },
    { kicker: 'Part 1 · Step 4', title: 'Point D as the reference', fig: 'ground', html: `
        <p>Leave the black probe on <b>D</b> the whole time. Touch the red probe to A, then B, then C. Then subtract neighbouring readings to get each drop.</p>
        {{table:t3}}
        <p class="tip">The drops you calculate here should agree with the ones you measured directly in Table 2.</p>` },
    { kicker: 'Part 1 · Steps 5–7', title: 'Move the reference to C, B, then A', fig: 'ground', figStage: 1, html: `
        <p>Same circuit, nothing rewired. Only the black probe moves. Points “above” the reference read positive. Points “below” it read <b>negative</b>.</p>
        {{groundsim}}
        {{table:t4}}{{table:t5}}{{table:t6}}
        {{sums:agree}}` },
    { kicker: 'Part 2', title: 'Questions', html: `
        <p class="explain"><b>Explanation:</b> circuit ground is simply the point you <i>choose</i> to call 0 V. Earth ground is a real connection to the earth, usually through the third (round) pin of a mains plug. A supply’s ground terminal can be wired to its − output to tie the two together.</p>
        {{sums:kvl}}
        {{field:q1}}{{field:q2}}{{field:q3}}{{field:q4}}` },
  ],
  guide: [
    { part: 'Before you start', title: 'Look at the breadboard', fig: 'bb',
      do: 'Find the rails along the edges and the 5-hole columns in the middle. Decide which columns you will use for A, B, C and D.',
      observe: 'Each node of the circuit needs its own column.',
      why: 'Most “my circuit doesn’t work” problems are a lead in the wrong column.' },
    { part: 'Part 1 · Step 1', title: 'Measure R₁, R₂, R₃', fig: 'ohm', table: 't1',
      do: 'Take 220 Ω, 470 Ω and 1 kΩ. Note the bands, then measure each one on its own with the DMM on Ω.',
      hint: '220 Ω = red red brown. 470 Ω = yellow violet brown. 1 kΩ = brown black red.' },
    { part: 'Part 1 · Step 2', title: 'Build Figure 3', fig: 'circ',
      do: 'Supply off. Build R₁ → R₂ → R₃ in series. Connect the supply’s + (red lead) to A and − (black lead) to D. Switch on and set 12 V.',
      observe: 'There is only one path from + back to −.',
      watch: 'Use the supply’s correct output and raise its current limit enough to reach 12 V.' },
    { part: 'Part 1 · Step 3', title: 'Measure V<sub>S</sub> and each drop', fig: 'volt', table: 't2', calc: 'expect',
      do: 'DMM on DC V (20 V range). For V<sub>AB</sub>: red on A, black on B. Then V<sub>BC</sub>, V<sub>CD</sub>, and V<sub>AD</sub> for the supply.',
      observe: 'The 1 kΩ resistor takes the largest share.',
      why: 'The same current flows through all three, so the bigger the resistance, the bigger its drop (V = IR).' },
    { part: 'Part 1 · Step 4', title: 'Reference at D', fig: 'ground', figStage: 0, table: 't3',
      do: 'Black probe on D and keep it there. Red probe on A, B, C. Type each reading, then subtract to get V<sub>AB</sub>, V<sub>BC</sub>, V<sub>CD</sub>.',
      observe: 'All three readings are positive.',
      why: 'D is the lowest point in the circuit, so everything else is above it.' },
    { part: 'Part 1 · Step 5', title: 'Reference at C', fig: 'ground', figStage: 1, table: 't4',
      do: 'Move the black probe to C. Measure A, B and D. Subtract as before.',
      observe: 'D now reads negative.',
      hint: 'V<sub>CD</sub> = V<sub>C</sub> − V<sub>D</sub> = 0 − (a negative number), which comes out positive again.' },
    { part: 'Part 1 · Step 6', title: 'Reference at B', fig: 'ground', figStage: 2, table: 't5',
      do: 'Black probe on B. Measure A, C and D. Subtract.' },
    { part: 'Part 1 · Step 7', title: 'Reference at A', fig: 'ground', figStage: 3, table: 't6',
      do: 'Black probe on A. Measure B, C and D. Subtract.',
      observe: 'Every reading is negative now: A is the highest point.' },
    { part: 'Part 2', title: 'Compare and answer', widget: 'sums:agree', fields: ['q1', 'q2', 'q3', 'q4'],
      do: 'Check that your drops agree across all five tables, then answer Q1–Q4.',
      why: 'The node voltages changed every time, but the drops across each resistor did not. A drop depends only on the two ends of the part, not on where you put “zero”.' },
  ],
};
