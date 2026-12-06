// Lab 3 · Current and Ohm's law. Content written for this app from the EMNG1001 lab sheet; the four
// resistors (1, 2.7, 5.6, 10 kΩ), the 2 V steps to 12 V, the ¼ W power limit and Tables 1-5 follow the sheet.
import { l3Circuit, dmmOhm } from './figures.js';

const RS = [['a', 1000, '1'], ['b', 2700, '2.7'], ['c', 5600, '5.6'], ['d', 10000, '10']];
const STEPS = [2, 4, 6, 8, 10, 12];
const RU = ['kΩ', 'Ω'];

const fields = [
  { key: 'pRmin', label: 'R<sub>P,min</sub> = V<sub>s</sub>² ÷ P (your calculation)', unit: 'Ω', units: ['Ω', 'kΩ'], kind: 'calc' },
  { key: 'pYes', label: 'Does the smallest resistor in Table 1 respect the ¼ W limit? Yes or No, and why.', kind: 'ans', rows: 2 },
  ...RS.flatMap(([p, , k], i) => [
    { key: `${p}b`, label: `${k} kΩ: colour bands`, kind: 'obs', rows: 1, ph: 'e.g. brn blk red gld' },
    { key: `${p}Rm`, label: `R<sub>m</sub> of the ${k} kΩ (ohmmeter)`, plain: `R${i + 1}`, unit: 'kΩ', units: RU, kind: 'meas', nominal: `${k} kΩ` },
    { key: `${p}mn`, label: `${k} kΩ: R<sub>min</sub>`, unit: 'kΩ', units: RU, kind: 'calc' },
    { key: `${p}mx`, label: `${k} kΩ: R<sub>max</sub>`, unit: 'kΩ', units: RU, kind: 'calc' },
    ...STEPS.flatMap(v => [
      { key: `${p}V${v}`, label: `${k} kΩ at ${v} V: measured V<sub>s</sub>`, unit: 'V', kind: 'meas' },
      { key: `${p}I${v}`, label: `${k} kΩ at ${v} V: measured I`, unit: 'mA', kind: 'meas' },
      { key: `${p}R${v}`, label: `${k} kΩ at ${v} V: R<sub>Ohm’s</sub> = V<sub>s</sub> ÷ I`, unit: 'kΩ', units: RU, kind: 'calc' },
      { key: `${p}D${v}`, label: `${k} kΩ at ${v} V: % difference from R<sub>m</sub>`, unit: '%', kind: 'calc' },
    ]),
  ]),
  { key: 'q1', label: 'Q1. Your graph of I against V<sub>s</sub>: what did you draw, and where is it (paper, Excel, photo)?', kind: 'obs', rows: 2 },
  { key: 'q2', label: 'Q2. Why might R<sub>m</sub> and R<sub>Ohm’s</sub> differ?', kind: 'ans' },
  { key: 'q3', label: 'Q3. Which method was more accurate and more stable: the ohmmeter or Ohm’s law? Argue your answer.', kind: 'ans' },
  { key: 'q4', label: 'Q4. Do your results support Ohm’s law? Is each line straight? Explain any deviations.', kind: 'ans' },
  { key: 'q5', label: 'Q5. What does the slope of each line in your graph represent?', kind: 'ans' },
];

const tables = {
  t1: {
    id: 't1', title: 'Table 1 · The four resistors', note: 'Gold band = 5% tolerance. If a value is missing from your kit, use the closest one.',
    head: ['Resistor', 'Required R', 'Colour bands', 'Rₘ measured', 'Rₘᵢₙ', 'Rₘₐₓ'],
    rows: RS.map(([p, , k], i) => ({ label: `${i + 1}`, nominal: `${k} kΩ`, keys: [`${p}b`, `${p}Rm`, `${p}mn`, `${p}mx`] })),
  },
  ...Object.fromEntries(RS.map(([p, , k], i) => [`t${i + 2}`, {
    id: `t${i + 2}`, title: `Table ${i + 2} · Ohm’s law for R = ${k} kΩ`,
    note: 'Measure V<sub>s</sub> every time: don’t assume the supply sits exactly on the step. R<sub>Ohm’s</sub> and the % difference are your own working (✓ when they match your readings and R<sub>m</sub>).',
    head: ['Required Vₛ', 'Measured Vₛ', 'Measured I', 'R by Ohm’s law', '% difference'],
    rows: [{ label: '0 V<small>0 V, 0 mA, R and % not applicable</small>', keys: [] },
      ...STEPS.map(v => ({ label: `${v} V`, keys: [`${p}V${v}`, `${p}I${v}`, `${p}R${v}`, `${p}D${v}`] }))],
  }])),
};

const checks = { pRmin: ['pmin', 'Rp'] };
for (const [p, nom] of RS) {
  checks[`${p}mn`] = () => nom * 0.95;
  checks[`${p}mx`] = () => nom * 1.05;
  for (const v of STEPS) {
    const ohm = nb => { const V = nb.num(`${p}V${v}`), I = nb.num(`${p}I${v}`); return V == null || !I ? null : V / I; };
    checks[`${p}R${v}`] = ohm;
    checks[`${p}D${v}`] = nb => {
      const R = nb.num(`${p}R${v}`) ?? ohm(nb), Rm = nb.num(`${p}Rm`);
      return R == null || !Rm ? null : (Math.abs(R - Rm) / Rm) * 100;
    };
  }
}

const kv = (x, u) => (x == null ? '?' : `${Number((x / ({ 'Ω': 1, 'kΩ': 1e3, mA: 1e-3, V: 1, W: 1, mW: 1e-3 }[u])).toPrecision(4))} ${u}`);

const calcs = {
  pmin: {
    id: 'pmin', title: 'Step 1 · The smallest resistor that is safe', sources: ['nom'],
    nomLabel: 'Uses the sheet’s own numbers: the supply could reach up to 15 V, and each resistor is rated ¼ W.',
    inputs: [{ key: null, sym: 'Vs', nom: 15, unit: 'V', fixed: true }, { key: null, sym: 'P', nom: 0.25, unit: 'W', fixed: true }],
    steps: v => [
      { id: 'Rp', rule: '<b>Power in a resistor</b> is P = V²/R. Solve for the R that would take exactly ¼ W.', f: 'R<sub>P,min</sub> = V<sub>s</sub>² ÷ P', s: `(${v.Vs} V)² ÷ ${v.P} W = ${v.Vs ** 2} ÷ ${v.P}`, r: v.Vs ** 2 / v.P, unit: 'Ω',
        mean: 'Anything smaller than this would draw more than ¼ W at 15 V and overheat.' },
      { rule: '<b>Explanation, check the smallest resistor in the lab:</b> the power the 1 kΩ would take at 15 V.', f: 'P = V<sub>s</sub>² ÷ R', s: `${v.Vs ** 2} ÷ 1000 Ω`, r: v.Vs ** 2 / 1000, unit: 'mW',
        mean: 'Compare it with 250 mW (¼ W) to answer the Yes/No question.' },
    ],
  },
};

const rowcalcs = {
  ohm: {
    pickers: [['Resistor', RS.map(([, , k]) => `${k} kΩ`)], ['Supply step', STEPS.map(v => `${v} V`)]],
    make: (i, j) => {
      const [p, , k] = RS[i], v = STEPS[j];
      return {
        id: 'l3ohm', title: `${k} kΩ at the ${v} V step, from your readings`, where: `Table ${i + 2}, ${v} V row, and R<sub>m</sub> in Table 1`, sources: ['meas'],
        inputs: [{ key: `${p}V${v}`, sym: 'Vs', nom: v, unit: 'V' }, { key: `${p}I${v}`, sym: 'I', nom: null, unit: 'mA' }, { key: `${p}Rm`, sym: 'Rm', nom: null, unit: 'kΩ' }],
        steps: x => {
          const R = x.Vs != null && x.I ? x.Vs / x.I : null;
          return [
            { rule: '<b>Ohm’s law</b> gives the resistance from your voltage and current.', f: 'R<sub>Ohm’s</sub> = V<sub>s</sub> ÷ I', s: `${kv(x.Vs, 'V')} ÷ ${kv(x.I, 'mA')}`, r: R, unit: 'kΩ', mean: 'Volts ÷ milliamps = kilohms.' },
            { rule: '<b>Compare</b> with what the ohmmeter said.', f: '% difference = |R<sub>Ohm’s</sub> − R<sub>m</sub>| ÷ R<sub>m</sub> × 100%', s: `|${kv(R, 'kΩ')} − ${kv(x.Rm, 'kΩ')}| ÷ ${kv(x.Rm, 'kΩ')} × 100%`, r: R != null && x.Rm ? (Math.abs(R - x.Rm) / x.Rm) * 100 : null, unit: '%' },
            { rule: '<b>Explanation, power:</b> what the resistor turns into heat at this step.', f: 'P = V<sub>s</sub> × I', s: `${kv(x.Vs, 'V')} × ${kv(x.I, 'mA')}`, r: x.Vs != null && x.I != null ? x.Vs * x.I : null, unit: 'mW', mean: 'Well under 250 mW (¼ W) means the resistor is safe.' },
          ];
        },
      };
    },
  },
};

const plot = {
  title: 'Your I–V graph (Figure 2), drawn from your tables',
  series: RS.map(([p, , k]) => ({ label: `${k} kΩ`, pts: STEPS.map(v => [`${p}V${v}`, `${p}I${v}`]) })),
};

const figs = {
  circ: { draw: s => l3Circuit(s), stages: ['Circuit', 'Measure V', 'Measure I'], caption: 'Figure 1 · One resistor on the variable DC supply. Voltmeter <b>across</b> it; ammeter <b>in series</b>, in the gap left by the removed link.' },
  volt: { draw: () => l3Circuit(1), caption: 'Voltmeter in parallel with the resistor, 20 V DC range.' },
  amp: { draw: () => l3Circuit(2), caption: 'Ammeter in series: the link is removed and the meter closes the gap. 20 mA DC range.' },
  ohm: { draw: () => dmmOhm(), caption: 'R<sub>m</sub>: each resistor on its own, no power.' },
};

export default {
  id: 'lab3', num: 3, title: 'Current and Ohm’s law', icon: '⚡', minutes: 90,
  tagline: 'Step four resistors from 0 to 12 V, measure the current each time, and see V ÷ I give back the same resistance.',
  overview: {
    about: '<b>Ohm’s law</b>: for a resistor, voltage and current keep a fixed ratio, and that ratio is its resistance, R = V/I. The power it turns into heat is P = VI.',
    build: 'One resistor at a time (1, 2.7, 5.6 and 10 kΩ) on the variable DC supply. At 2, 4, 6, 8, 10 and 12 V you measure the voltage and the current, then work out R.',
    understand: ['How to connect an ammeter in series, and why', 'Why R = V/I comes out (almost) the same at every voltage', 'How to plot I against V and read the slope', 'How to keep a resistor inside its power rating'],
  },
  fields, tables, calcs, checks, rowcalcs, plot, figs,
  sections: [
    { kicker: 'Concept', title: 'Ohm’s law and power', fig: 'circ', html: `
        <div class="formula big">R = V ÷ I &nbsp;·&nbsp; V = I R &nbsp;·&nbsp; I = V ÷ R</div>
        <p>For a fixed resistor, double the voltage and the current doubles. The ratio between them stays the same, and that ratio <b>is</b> the resistance.</p>
        <div class="formula">P = V I = V² ÷ R = I² R</div>
        <p>P is the power turned into heat (the “ohmic losses”), in watts.</p>
        <p class="explain"><b>Explanation, without a calculator:</b> volts ÷ kΩ = mA. 12 V on 1 kΩ is 12 mA; on 10 kΩ it is 1.2 mA. And V × mA = mW: 12 V × 12 mA = 144 mW.</p>` },
    { kicker: 'Concept', title: 'Voltmeter across, ammeter in series', fig: 'amp', html: `
        <p>A <b>voltmeter</b> goes <b>across</b> the part (in parallel), like in Lab 2. An <b>ammeter</b> must have the current flow <b>through</b> it, so it goes <b>in series</b>: open the circuit at one point and let the meter close the gap.</p>
        <p>On the breadboard, short <b>link wires</b> make this easy. Pull out one link and put the meter’s probes into the two holes it leaves.</p>
        <p class="warn"><b>Watch out:</b> an ammeter has almost no resistance. Put it <i>across</i> a part or the supply and it becomes a short circuit, which can blow the meter’s fuse.</p>` },
    { kicker: 'Part 1 · Step 1', title: 'Which resistor is too small to be safe?', html: `
        <p>The supply could go up to 15 V, and the resistors are rated ¼ W. Any resistor smaller than R<sub>P,min</sub> would overheat at that voltage.</p>
        {{calc:pmin}}{{field:pRmin}}{{field:pYes}}` },
    { kicker: 'Part 1 · Step 2', title: 'Table 1: the four resistors', html: `
        <p>Note each colour code, measure R<sub>m</sub> with the ohmmeter, and work out the tolerance range: R<sub>min</sub> = 0.95 R and R<sub>max</sub> = 1.05 R from the colour-code value.</p>
        {{table:t1}}` },
    { kicker: 'Part 1 · Steps 3–4', title: 'Step the supply and measure', html: `
        <p>Build Figure 1 with the first resistor. For each step (2, 4, … 12 V): set the supply, measure V<sub>s</sub> across the resistor, then measure the current with the meter in series. Work out R<sub>Ohm’s</sub> = V<sub>s</sub> ÷ I and compare it with R<sub>m</sub>.</p>
        {{table:t2}}{{table:t3}}{{table:t4}}{{table:t5}}
        {{rowcalc:ohm}}` },
    { kicker: 'Part 2', title: 'Plot I against V, then the questions', html: `
        <p>Plot the measured current (vertical) against the measured voltage (horizontal) for all four resistors, one line each. The sheet allows paper, Excel, or a photo of your graph.</p>
        {{ivplot}}
        <p class="explain"><b>Explanation:</b> I = V ÷ R is a straight line through 0. The steeper the line, the more current per volt, so the <b>smaller</b> the resistance.</p>
        {{field:q1}}{{field:q2}}{{field:q3}}{{field:q4}}{{field:q5}}` },
  ],
  guide: [
    { part: 'Before you start', title: 'Two meter jobs today', fig: 'circ',
      do: 'Read the figure: the voltmeter goes across the resistor, the ammeter goes in series. Supply off.',
      why: 'This lab uses both. Swapping them is the classic mistake.',
      watch: 'After measuring current, check the leads are back in the right jacks for voltage.' },
    { part: 'Part 1 · Step 1', title: 'Smallest safe resistor', calc: 'pmin', fields: ['pRmin', 'pYes'],
      do: 'Work out R<sub>P,min</sub> = V<sub>s</sub>² ÷ P with V<sub>s</sub> = 15 V and P = ¼ W. Then say whether the smallest resistor you will use is big enough.',
      hint: '15² = 225. Dividing by ¼ is the same as multiplying by 4.' },
    { part: 'Part 1 · Step 2', title: 'Measure the four resistors', fig: 'ohm', table: 't1',
      do: 'Take 1 kΩ, 2.7 kΩ, 5.6 kΩ and 10 kΩ. Note their bands, measure each with the ohmmeter, and work out R<sub>min</sub> and R<sub>max</sub>.',
      hint: '2.7 kΩ = red violet red. 5.6 kΩ = green blue red.' },
    { part: 'Part 1 · Step 3', title: 'Build Figure 1 with 1 kΩ', fig: 'circ', figStage: 0,
      do: 'Supply off. Put the 1 kΩ on the breadboard with short link wires to the supply. Red clip to +, black clip to −.',
      observe: 'The supply leads come in from the left, as in the sheet’s photos.',
      watch: 'Set the supply’s current limit high enough that the voltage can reach 12 V.' },
    ...RS.map(([, , k], i) => ({
      part: `Part 1 · Step 4 · ${k} kΩ`, title: `Sweep ${k} kΩ from 2 V to 12 V`, fig: 'circ', figStage: 1, table: `t${i + 2}`,
      do: `${i ? `Supply off. Swap in the ${k} kΩ. ` : ''}For each step, set the supply, measure V<sub>s</sub> across the resistor (20 V range), then move the meter into series to read I (20 mA range). Type both, then R<sub>Ohm’s</sub> and the % difference.`,
      observe: i === 0 ? 'About 2 mA more for every 2 V added.' : 'The current climbs in equal steps as the voltage does.',
      why: 'If the resistance stays put, current follows voltage in a straight line.',
      hint: i === 0 ? 'V ÷ mA gives kΩ directly: for example, 4 V ÷ 4 mA = 1 kΩ.' : 'Use the calculator below the table to see one row worked out.',
    })),
    { part: 'Part 1 · Step 4', title: 'One row, worked through', widget: 'rowcalc:ohm',
      do: 'Pick any resistor and step and compare your numbers with the working.',
      why: 'R<sub>Ohm’s</sub> uses two meter readings, each with its own small error, so it wanders a little from step to step. The ohmmeter makes one direct reading.' },
    { part: 'Part 2', title: 'Plot and answer', widget: 'ivplot', fields: ['q1', 'q2', 'q3', 'q4', 'q5'],
      do: 'Draw I against V<sub>s</sub> for all four resistors on one graph, then answer Q1–Q5.',
      hint: 'For Q5, think of what I ÷ V is for a straight line through zero.' },
  ],
};
