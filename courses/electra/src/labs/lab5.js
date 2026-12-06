// Lab 5 · Parallel circuits and Kirchhoff's current law. Content written for this app from the EMNG1001
// lab sheet; the resistors (3.3, 4.7, 6.8, 10 kΩ), the 12 V supply, Tables 1-5 and the steps follow the sheet.
import { l5Parallel, l5Junction, dmmOhm } from './figures.js';

const RES = [['1', 3300, '3.3'], ['2', 4700, '4.7'], ['3', 6800, '6.8'], ['4', 10000, '10']];
const CASES = ['R₁', 'R₁ ∥ R₂', 'R₁ ∥ R₂ ∥ R₃', 'R₁ ∥ R₂ ∥ R₃ ∥ R₄'];
const RU = ['kΩ', 'Ω'];
const par = rs => (rs.every(r => r) ? 1 / rs.reduce((a, r) => a + 1 / r, 0) : null);
const NOM_RT = par(RES.map(r => r[1])), NOM_IT = 12 / NOM_RT;

const fields = [
  ...RES.map(([n, , k]) => ({ key: `R${n}m`, label: `R<sub>${n}</sub> measured`, plain: `R${n}`, unit: 'kΩ', units: RU, kind: 'meas', nominal: `${k} kΩ` })),
  ...CASES.flatMap((c, i) => [
    { key: `RT${i + 1}m`, label: `R<sub>T</sub> measured with ${c}`, unit: 'kΩ', units: RU, kind: 'meas' },
    { key: `IT${i + 1}m`, label: `I<sub>T</sub> measured with ${c}`, unit: 'mA', kind: 'meas' },
  ]),
  { key: 's4', label: 'Step 4. Did R<sub>T</sub> go up or down as you added resistors? Why?', kind: 'ans' },
  { key: 's5', label: 'Step 5. Did I<sub>T</sub> go up or down as you added resistors? Why?', kind: 'ans' },
  { key: 'Vsm', label: 'Step 6. DC supply voltage V<sub>s</sub>, measured', unit: 'V', kind: 'meas' },
  ...CASES.map((c, i) => ({ key: `IT${i + 1}c`, label: `I<sub>T</sub> = V<sub>s</sub> ÷ R<sub>T</sub> with ${c}`, unit: 'mA', kind: 'calc' })),
  ...RES.map(([n]) => ({ key: `I${n}c`, label: `I<sub>${n}</sub> = V<sub>s</sub> ÷ R<sub>${n}</sub> (Ohm’s law)`, unit: 'mA', kind: 'calc' })),
  ...RES.map(([n]) => ({ key: `J${n}c`, label: `I<sub>${n}</sub> = (R<sub>T</sub> ÷ R<sub>${n}</sub>) × I<sub>T</sub> (current divider)`, unit: 'mA', kind: 'calc' })),
  { key: 'q1', label: 'Q1. How do your Table 3 currents compare with the measured ones in Table 2? Expected? What makes them close or different?', kind: 'ans' },
  { key: 'q2', label: 'Q2. How do Table 4 and Table 5 compare? Expected? What makes them close or different?', kind: 'ans' },
  { key: 'q3', label: 'Q3. Show that Tables 4 and 5 each support KCL: the branch currents add up to the total.', kind: 'ans' },
];

const tables = {
  t1: {
    id: 't1', title: 'Table 1 · Measuring resistances', note: 'Each resistor on its own, out of the circuit.',
    head: ['Resistor', 'Theoretical', 'Measured'],
    rows: RES.map(([n, , k]) => ({ label: `R<sub>${n}</sub>`, nominal: `${k} kΩ`, keys: [`R${n}m`] })),
  },
  t2: {
    id: 't2', title: 'Table 2 · Adding resistors one at a time',
    note: 'R<sub>T</sub>: supply leads removed, ohmmeter across the two rails. I<sub>T</sub>: supply on, ammeter in the supply line.',
    head: ['Circuit case', 'Measured total resistance', 'Measured total current'],
    rows: CASES.map((c, i) => ({ label: c, keys: [`RT${i + 1}m`, `IT${i + 1}m`] })),
  },
  t3: {
    id: 't3', title: 'Table 3 · Total current from Ohm’s law', note: 'Your measured V<sub>s</sub> (step 6) ÷ your measured R<sub>T</sub> (Table 2).',
    head: ['Circuit case', 'Total current = Vₛ ÷ total R'],
    rows: CASES.map((c, i) => ({ label: c, keys: [`IT${i + 1}c`] })),
  },
  t4: {
    id: 't4', title: 'Table 4 · Branch currents from Ohm’s law', note: 'Your measured V<sub>s</sub> ÷ each measured resistor from Table 1.',
    head: ['Branch', 'Current'],
    rows: RES.map(([n]) => ({ label: `I<sub>${n}</sub> = V<sub>s</sub> ÷ R<sub>${n}</sub>`, keys: [`I${n}c`] })),
  },
  t5: {
    id: 't5', title: 'Table 5 · Branch currents from the current divider',
    note: 'R<sub>T</sub> and I<sub>T</sub> are your measured values with all four resistors (last row of Table 2). R<sub>x</sub> from Table 1.',
    head: ['Branch', 'Current'],
    rows: RES.map(([n]) => ({ label: `I<sub>${n}</sub> = (R<sub>T</sub> ÷ R<sub>${n}</sub>) × I<sub>T</sub>`, keys: [`J${n}c`] })),
  },
  c23: {
    id: 'c23', title: 'Table 3 against Table 2', note: 'Not a sheet table: your Ohm’s-law totals beside your measured totals, for Q1.',
    head: ['Circuit case', 'Ohm’s law (Table 3)', 'Measured (Table 2)'], diff: [0, 1],
    rows: CASES.map((c, i) => ({ label: c, keys: [`IT${i + 1}c`, `IT${i + 1}m`] })),
  },
  c45: {
    id: 'c45', title: 'Table 4 against Table 5', note: 'Not a sheet table: the two ways of getting each branch current, for Q2.',
    head: ['Branch', 'Ohm’s law (Table 4)', 'Current divider (Table 5)'], diff: [0, 1],
    rows: RES.map(([n]) => ({ label: `I<sub>${n}</sub>`, keys: [`I${n}c`, `J${n}c`] })),
  },
};

const checks = {};
CASES.forEach((_, i) => { checks[`IT${i + 1}c`] = nb => { const V = nb.num('Vsm'), R = nb.num(`RT${i + 1}m`); return V == null || !R ? null : V / R; }; });
for (const [n] of RES) {
  checks[`I${n}c`] = nb => { const V = nb.num('Vsm'), R = nb.num(`R${n}m`); return V == null || !R ? null : V / R; };
  checks[`J${n}c`] = nb => { const RT = nb.num('RT4m'), IT = nb.num('IT4m'), R = nb.num(`R${n}m`); return RT == null || IT == null || !R ? null : (RT / R) * IT; };
}

const kv = (x, u) => (x == null ? '?' : `${Number((x / ({ 'Ω': 1, 'kΩ': 1e3, mA: 1e-3, V: 1 }[u])).toPrecision(4))} ${u}`);
const inR = RES.map(([n, nom]) => ({ key: `R${n}m`, sym: `R${n}`, nom, unit: 'kΩ' }));

const calcs = {
  rt: {
    id: 'rt', title: 'Explanation: R<sub>T</sub> in theory, case by case', where: 'Table 1',
    intro: 'Not asked by the sheet. Use it to see whether your measured R<sub>T</sub> in Table 2 makes sense.',
    inputs: inR,
    steps: v => {
      const r = [v.R1, v.R2, v.R3, v.R4];
      return [
        { rule: '<b>One resistor</b>: R<sub>T</sub> is just R₁.', f: 'R<sub>T</sub> = R₁', s: kv(v.R1, 'kΩ'), r: v.R1, unit: 'kΩ' },
        { rule: '<b>Two in parallel</b>: product over sum.', f: 'R<sub>T</sub> = R₁R₂ ÷ (R₁ + R₂)', s: `(${kv(v.R1, 'kΩ')} × ${kv(v.R2, 'kΩ')}) ÷ (${kv(v.R1, 'kΩ')} + ${kv(v.R2, 'kΩ')})`, r: par(r.slice(0, 2)), unit: 'kΩ' },
        { rule: '<b>Three</b>: add the reciprocals, then flip.', f: 'R<sub>T</sub> = [1/R₁ + 1/R₂ + 1/R₃]<sup>−1</sup>', s: `[1/${kv(v.R1, 'kΩ')} + 1/${kv(v.R2, 'kΩ')} + 1/${kv(v.R3, 'kΩ')}]<sup>−1</sup>`, r: par(r.slice(0, 3)), unit: 'kΩ' },
        { rule: '<b>All four.</b>', f: 'R<sub>T</sub> = [1/R₁ + 1/R₂ + 1/R₃ + 1/R₄]<sup>−1</sup>', s: `[… + 1/${kv(v.R4, 'kΩ')}]<sup>−1</sup>`, r: par(r), unit: 'kΩ', mean: 'Each new path makes R<sub>T</sub> smaller, and it is always below the smallest resistor.' },
      ];
    },
  },
  br: {
    id: 'br', title: 'Table 4 worked: Ohm’s law on each branch', where: 'Table 1 and step 6',
    inputs: [{ key: 'Vsm', sym: 'Vs', nom: 12, unit: 'V' }, ...inR],
    steps: v => {
      const I = [v.R1, v.R2, v.R3, v.R4].map(R => (v.Vs != null && R ? v.Vs / R : null));
      return [
        ...I.map((x, i) => ({ id: `I${i + 1}`, rule: i === 0 ? '<b>Every branch is straight across the supply</b>, so each one gets the full V<sub>s</sub>.' : '', f: `I<sub>${i + 1}</sub> = V<sub>s</sub> ÷ R<sub>${i + 1}</sub>`, s: `${kv(v.Vs, 'V')} ÷ ${kv([v.R1, v.R2, v.R3, v.R4][i], 'kΩ')}`, r: x, unit: 'mA' })),
        { rule: '<b>KCL</b>: the branch currents add up to the total.', f: 'I<sub>T</sub> = I₁ + I₂ + I₃ + I₄', s: I.map(x => kv(x, 'mA')).join(' + '), r: I.every(x => x != null) ? I.reduce((a, b) => a + b, 0) : null, unit: 'mA', mean: 'The biggest resistor carries the smallest current.' },
      ];
    },
  },
  cdf: {
    id: 'cdf', title: 'Table 5 worked: the current divider', where: 'Table 1 and the last row of Table 2',
    nomLabel: `Example worked from the <b>nominal</b> values: R<sub>T</sub> = ${kv(NOM_RT, 'kΩ')} and I<sub>T</sub> = ${kv(NOM_IT, 'mA')} come from theory with 12 V, not from a meter. For your sheet, switch to <b>My readings</b>.`,
    inputs: [{ key: 'RT4m', sym: 'RT', nom: NOM_RT, unit: 'kΩ' }, { key: 'IT4m', sym: 'IT', nom: NOM_IT, unit: 'mA' }, ...inR],
    steps: v => {
      const J = [v.R1, v.R2, v.R3, v.R4].map(R => (v.RT != null && v.IT != null && R ? (v.RT / R) * v.IT : null));
      return [
        ...J.map((x, i) => ({ id: `J${i + 1}`, rule: i === 0 ? '<b>Share of the total</b>: each branch takes R<sub>T</sub> ÷ R<sub>x</sub> of I<sub>T</sub>.' : '', f: `I<sub>${i + 1}</sub> = (R<sub>T</sub> ÷ R<sub>${i + 1}</sub>) × I<sub>T</sub>`, s: `(${kv(v.RT, 'kΩ')} ÷ ${kv([v.R1, v.R2, v.R3, v.R4][i], 'kΩ')}) × ${kv(v.IT, 'mA')}`, r: x, unit: 'mA' })),
        { rule: '<b>KCL check.</b>', f: 'I₁ + I₂ + I₃ + I₄', s: J.map(x => kv(x, 'mA')).join(' + '), r: J.every(x => x != null) ? J.reduce((a, b) => a + b, 0) : null, unit: 'mA', mean: 'Should come back to I<sub>T</sub>, because the fractions R<sub>T</sub>/R<sub>x</sub> add up to 1 when R<sub>T</sub> is exact.' },
      ];
    },
  },
};

const sums = {
  kcl: {
    title: 'KCL from your Tables 4 and 5',
    rows: [
      { title: 'Table 4 branch currents against Table 3 (all four)', parts: RES.map(([n]) => [`I${n}c`, `I<sub>${n}</sub>`]), total: ['IT4c', 'I<sub>T</sub>'], unit: 'mA', bar: true },
      { title: 'Table 5 branch currents against the measured I<sub>T</sub> (Table 2)', parts: RES.map(([n]) => [`J${n}c`, `I<sub>${n}</sub>`]), total: ['IT4m', 'I<sub>T</sub>'], unit: 'mA', bar: true },
    ],
    note: 'Worked only from numbers you typed. Each colour is one branch’s share; the grey bar under it is the total.',
  },
};

const figs = {
  build: { draw: (s, o) => l5Parallel(s, o), stages: ['R₁', '+ R₂', '+ R₃', '+ R₄'], arrows: true, flow: true, caption: 'Figure 3 · Add one resistor at a time across the same two rails. Every branch sees the full 12 V.' },
  amm: { draw: () => l5Parallel(3, { amm: true }), caption: 'Total current: the ammeter goes in the supply line, before the first branch, so all of I<sub>T</sub> flows through it.' },
  junction: { draw: () => l5Junction(), caption: 'Figure 2 · KCL at junction J₁: what flows in equals what flows out.' },
  ohm: { draw: () => dmmOhm(), caption: 'R<sub>T</sub> of the network: supply leads removed, ohmmeter across the two rails.' },
};

export default {
  id: 'lab5', num: 5, title: 'Parallel circuits and KCL', icon: '🔱', minutes: 90,
  tagline: 'Add resistors side by side, watch the total resistance fall and the current rise, then check the branch currents add up to the total.',
  overview: {
    about: 'In a <b>parallel</b> circuit every branch sits across the same two points, so every branch gets the <b>same voltage</b>. <b>Kirchhoff’s current law (KCL)</b>: current into a junction equals current out.',
    build: 'Four resistors (3.3, 4.7, 6.8 and 10 kΩ) added one at a time across a 12 V supply. You measure R<sub>T</sub> and I<sub>T</sub> after each one, then work out every branch current two ways.',
    understand: ['Why adding a resistor in parallel <b>lowers</b> R<sub>T</sub>', 'R<sub>T</sub> = [1/R₁ + 1/R₂ + …]<sup>−1</sup> and product over sum', 'KCL: I<sub>T</sub> = I₁ + I₂ + I₃ + I₄', 'The current divider rule, I<sub>x</sub> = (R<sub>T</sub> ÷ R<sub>x</sub>) I<sub>T</sub>'],
  },
  fields, tables, calcs, checks, sums, figs,
  sections: [
    { kicker: 'Concept', title: 'Same voltage, many paths', fig: 'build', html: `
        <p>Picture two lines, one from + and one from −, with resistors bridging between them. Each bridge is a <b>branch</b>, and each branch gets the full supply voltage:</p>
        <div class="formula">I₁ = V<sub>s</sub> ÷ R₁ &nbsp;·&nbsp; I₂ = V<sub>s</sub> ÷ R₂ &nbsp;·&nbsp; I₃ = V<sub>s</sub> ÷ R₃</div>
        <p>The supply has to provide all of them at once, so the total current is their sum. Every extra branch is another path, so <b>more current</b> flows for the same voltage, which means a <b>smaller total resistance</b>.</p>
        <div class="formula big">R<sub>T</sub> = [ 1/R₁ + 1/R₂ + … + 1/R<sub>N</sub> ]<sup>−1</sup></div>
        <div class="two"><div class="formula">Two: R<sub>T</sub> = R₁R₂ ÷ (R₁ + R₂)</div><div class="formula">N equal ones: R<sub>T</sub> = R ÷ N</div></div>
        <p class="note">R<sub>T</sub> is always <b>smaller than the smallest</b> resistor in parallel. Use that as a quick check.</p>` },
    { kicker: 'Concept', title: 'KCL and the current divider', fig: 'junction', html: `
        <div class="formula big">Σ I<sub>in</sub> = Σ I<sub>out</sub> &nbsp;→&nbsp; at J₁: I₁ = I₂ + I₃</div>
        <p>Current doesn’t pile up or vanish at a junction. For the whole circuit, I<sub>T</sub> = I₁ + I₂ + I₃ + I₄.</p>
        <p>A parallel circuit <b>divides</b> the current: the larger a branch’s resistance, the smaller its share.</p>
        <div class="formula">I<sub>x</sub> = (R<sub>T</sub> ÷ R<sub>x</sub>) × I<sub>T</sub></div>
        <p class="explain"><b>Explanation, without a calculator:</b> 12 V ÷ 3.3 kΩ is a little under 4 mA (12 ÷ 3 = 4). 12 V ÷ 10 kΩ = 1.2 mA. Two equal resistors in parallel give half of one: 10 k ∥ 10 k = 5 k.</p>` },
    { kicker: 'Part 1 · Steps 1–2', title: 'Measure the four resistors', fig: 'ohm', html: `{{table:t1}}` },
    { kicker: 'Part 1 · Steps 3–5', title: 'Add one resistor at a time', fig: 'build', html: `
        <p>Start with R₁ alone across the 12 V supply. After each new resistor, measure R<sub>T</sub> (supply leads removed) and I<sub>T</sub> (supply on, ammeter in the supply line).</p>
        {{table:t2}}
        {{calc:rt}}
        {{field:s4}}{{field:s5}}` },
    { kicker: 'Part 1 · Steps 6–7', title: 'V<sub>s</sub>, then the total current by Ohm’s law', fig: 'amm', html: `
        {{field:Vsm}}
        {{table:t3}}
        <p class="tip">A ✓ appears when your number matches your V<sub>s</sub> ÷ your R<sub>T</sub>.</p>` },
    { kicker: 'Part 1 · Step 8', title: 'Branch currents by Ohm’s law', fig: 'build', figStage: 3, html: `
        {{table:t4}}{{calc:br}}` },
    { kicker: 'Part 1 · Step 9', title: 'Branch currents by the current divider', fig: 'junction', html: `
        {{table:t5}}{{calc:cdf}}` },
    { kicker: 'Part 2', title: 'Questions', html: `
        {{table:c23}}{{table:c45}}
        {{sums:kcl}}
        {{field:q1}}{{field:q2}}{{field:q3}}` },
  ],
  guide: [
    { part: 'Part 1 · Step 1', title: 'Get the four resistors', table: 't1',
      do: 'Take 3.3 kΩ, 4.7 kΩ, 6.8 kΩ and 10 kΩ from your kit.',
      hint: '3.3 kΩ = orange orange red. 4.7 kΩ = yellow violet red. 6.8 kΩ = blue grey red. 10 kΩ = brown black orange.' },
    { part: 'Part 1 · Step 2', title: 'Measure each one', fig: 'ohm', table: 't1',
      do: 'DMM on Ω. Measure each resistor on its own and type the reading.' },
    { part: 'Part 1 · Step 3', title: 'R₁ alone', fig: 'build', figStage: 0, fields: ['RT1m', 'IT1m'],
      do: 'Supply off. Put R₁ across the two rails. With the supply leads removed, measure R<sub>T</sub>. Then connect 12 V and measure I<sub>T</sub> with the ammeter in the supply line.',
      watch: 'Measure R<sub>T</sub> with the supply disconnected, and current with the meter in series.' },
    { part: 'Part 1 · Step 3', title: 'Add R₂', fig: 'build', figStage: 1, fields: ['RT2m', 'IT2m'],
      do: 'Supply off. Add R₂ across the same two rails. Measure R<sub>T</sub> (leads removed), then I<sub>T</sub> (supply on).',
      observe: 'R<sub>T</sub> drops below R₁ and I<sub>T</sub> rises.' },
    { part: 'Part 1 · Step 3', title: 'Add R₃', fig: 'build', figStage: 2, fields: ['RT3m', 'IT3m'],
      do: 'Add R₃ the same way and measure both again.' },
    { part: 'Part 1 · Step 3', title: 'Add R₄', fig: 'build', figStage: 3, fields: ['RT4m', 'IT4m'], table: 't2',
      do: 'Add R₄ and measure both again.',
      observe: 'R<sub>T</sub> is now smaller than 3.3 kΩ, the smallest resistor.' },
    { part: 'Part 1 · Steps 4–5', title: 'What happened, and why?', calc: 'rt', fields: ['s4', 's5'],
      do: 'Look down Table 2 and answer: did R<sub>T</sub> go up or down? Did I<sub>T</sub>?',
      why: 'Each resistor added is one more path for the current, like opening another checkout lane.' },
    { part: 'Part 1 · Step 6', title: 'Measure V<sub>s</sub>', fields: ['Vsm'],
      do: 'With all four connected and the supply on, measure the voltage across the rails.' },
    { part: 'Part 1 · Step 7', title: 'Table 3: I<sub>T</sub> by Ohm’s law', table: 't3',
      do: 'For each case, divide your V<sub>s</sub> by that case’s measured R<sub>T</sub> from Table 2.',
      hint: 'V ÷ kΩ = mA.' },
    { part: 'Part 1 · Step 8', title: 'Table 4: each branch by Ohm’s law', table: 't4', calc: 'br',
      do: 'Divide V<sub>s</sub> by each measured resistor from Table 1.' },
    { part: 'Part 1 · Step 9', title: 'Table 5: the current divider', table: 't5', calc: 'cdf',
      do: 'Use R<sub>T</sub> and I<sub>T</sub> from the last row of Table 2: I<sub>x</sub> = (R<sub>T</sub> ÷ R<sub>x</sub>) × I<sub>T</sub>.' },
    { part: 'Part 2', title: 'Compare, check KCL, answer', widget: 'sums:kcl', fields: ['q1', 'q2', 'q3'],
      do: 'Compare Table 3 with Table 2, and Table 4 with Table 5, then show KCL for both.',
      hint: 'Small differences come from meter accuracy and rounding: each table uses different measured numbers.' },
  ],
};
