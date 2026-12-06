// Lab 1 · Resistance measurement and the colour code. Content written for this app from the EMNG1001
// lab sheet (and the Lab 0 kit list); tables, the worked examples and the procedure order follow the sheet.
import { l1Bands, l1Pot, dmmOhm } from './figures.js';

const N = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const RU = ['kΩ', 'Ω'];
const POS = [['1', '0%', 'fully counter-clockwise'], ['2', '25%', '¼ turn clockwise'], ['3', '50%', '½ turn clockwise'], ['4', '75%', '¾ turn clockwise'], ['5', '100%', 'fully clockwise']];

const fields = [
  ...N.flatMap(n => [
    { key: `b${n}`, label: `Resistor ${n}: colour bands`, kind: 'obs', rows: 1, ph: 'e.g. brn blk red gld' },
    { key: `R${n}`, label: `Resistor ${n}: R from the colour code`, unit: 'kΩ', units: RU, kind: 'calc' },
    { key: `t${n}`, label: `Resistor ${n}: tolerance (from the last band)`, unit: '%', kind: 'calc' },
    { key: `mn${n}`, label: `Resistor ${n}: R<sub>min</sub>`, unit: 'kΩ', units: RU, kind: 'calc' },
    { key: `mx${n}`, label: `Resistor ${n}: R<sub>max</sub>`, unit: 'kΩ', units: RU, kind: 'calc' },
    { key: `m${n}`, label: `Resistor ${n}: R<sub>m</sub> measured`, unit: 'kΩ', units: RU, kind: 'meas' },
    { key: `ok${n}`, label: `Resistor ${n}: in spec?`, plain: `Resistor ${n} in spec`, kind: 'pf' },
    { key: `d${n}`, label: `Resistor ${n}: % difference`, unit: '%', kind: 'calc' },
  ]),
  { key: 'R13', label: 'R<sub>T</sub> = R<sub>1-3</sub>, between the two outer terminals', unit: 'kΩ', units: RU, kind: 'meas' },
  ...POS.flatMap(([p]) => [
    { key: `p${p}a`, label: `Position ${p}: R<sub>1-2</sub>`, unit: 'kΩ', units: RU, kind: 'meas' },
    { key: `p${p}b`, label: `Position ${p}: R<sub>2-3</sub>`, unit: 'kΩ', units: RU, kind: 'meas' },
    { key: `p${p}s`, label: `Position ${p}: R<sub>1-2</sub> + R<sub>2-3</sub>`, unit: 'kΩ', units: RU, kind: 'calc' },
  ]),
  { key: 'q1', label: 'Q1. Are all the resistances in Tables 1–3 written in engineering units? Explain any differences.', kind: 'ans' },
  { key: 'q2', label: 'Q2. From Table 2, are all your resistors within the manufacturer’s specification? If any are not, give reasons.', kind: 'ans' },
  { key: 'q3', label: 'Q3. What can you conclude from Table 3 about your potentiometer?', kind: 'ans' },
  { key: 'q4', label: 'Q4. In your own words, describe a potentiometer and give examples of where one might be used.', kind: 'ans' },
];

const tables = {
  t1: {
    id: 't1', title: 'Table 1 · Colour bands and the tolerance range',
    note: 'Ignore a 5th band if the resistor has only four. R and tolerance are extra working columns: R goes into Table 2 too. Write everything in engineering units (Ω or kΩ).',
    head: ['Resistor', 'Colour bands', 'R from the code', 'Tolerance', 'Rₘᵢₙ', 'Rₘₐₓ'],
    rows: N.map(n => ({ label: `${n}`, keys: [`b${n}`, `R${n}`, `t${n}`, `mn${n}`, `mx${n}`] })),
  },
  t2: {
    id: 't2', title: 'Table 2 · Code value against the DMM',
    note: 'Same resistors, same order as Table 1. In spec: Pass = Y, Fail = N. The % difference is always positive.',
    head: ['Resistor', 'R (from the code)', 'Rₘ measured', 'In spec?', '% difference'],
    rows: N.map(n => ({ label: `${n}`, keys: [`R${n}`, `m${n}`, `ok${n}`, `d${n}`] })),
  },
  t3: {
    id: 't3', title: 'Table 3 · Potentiometer readings',
    note: 'Dial facing you, terminals numbered 1, 2, 3. The sum column is your own addition.',
    head: ['Dial position', 'R₁₋₂', 'R₂₋₃', 'R₁₋₂ + R₂₋₃'],
    rows: POS.map(([p, pc, how]) => ({ label: `${p} · ${pc}<small>${how}</small>`, keys: [`p${p}a`, `p${p}b`, `p${p}s`] })),
  },
};

// every "your calculation" box is checked against the student's own entries in the same row
const get = (nb, k) => nb.num(k);
const checks = {};
for (const n of N) {
  checks[`mn${n}`] = nb => { const R = get(nb, `R${n}`), t = get(nb, `t${n}`); return R == null || t == null ? null : R * (1 - t / 100); };
  checks[`mx${n}`] = nb => { const R = get(nb, `R${n}`), t = get(nb, `t${n}`); return R == null || t == null ? null : R * (1 + t / 100); };
  checks[`d${n}`] = nb => { const R = get(nb, `R${n}`), m = get(nb, `m${n}`); return R == null || m == null || !R ? null : (Math.abs(m - R) / R) * 100; };
}
for (const [p] of POS) checks[`p${p}s`] = nb => { const a = get(nb, `p${p}a`), b = get(nb, `p${p}b`); return a == null || b == null ? null : a + b; };

const kv = x => (x == null ? '?' : x >= 1e3 ? `${Number((x / 1e3).toPrecision(4))} kΩ` : `${Number(x.toPrecision(4))} Ω`);

const rowcalcs = {
  res: {
    pickers: [['Resistor', N.map(String)]],
    make: i => {
      const n = i + 1;
      return {
        id: 'l1res', title: `Resistor ${n}: range, % difference, in spec?`, where: `row ${n} of Tables 1 and 2`,
        nomLabel: 'Example from the lab sheet: a 5.6 kΩ, ±5% resistor that the DMM read as 5.51 kΩ. <b>Not your resistor.</b> Switch to <b>My readings</b> for your own rows.',
        inputs: [{ key: `R${n}`, sym: 'R', nom: 5600, unit: 'kΩ' }, { key: `t${n}`, sym: 'tol', nom: 5, unit: '%' }, { key: `m${n}`, sym: 'Rm', nom: 5510, unit: 'kΩ' }],
        steps: v => {
          const ok = v.R != null && v.tol != null;
          const d = v.R && v.Rm != null ? (Math.abs(v.Rm - v.R) / v.R) * 100 : null;
          const inSpec = d != null && v.tol != null ? d <= v.tol : null;
          return [
            { rule: '<b>Lowest value allowed.</b> Take the tolerance off.', f: 'R<sub>min</sub> = (1 − tol) × R', s: `(1 − ${ok ? v.tol / 100 : '?'}) × ${kv(v.R)}`, r: ok ? v.R * (1 - v.tol / 100) : null, unit: v.R >= 1e3 ? 'kΩ' : 'Ω' },
            { rule: '<b>Highest value allowed.</b> Add the tolerance on.', f: 'R<sub>max</sub> = (1 + tol) × R', s: `(1 + ${ok ? v.tol / 100 : '?'}) × ${kv(v.R)}`, r: ok ? v.R * (1 + v.tol / 100) : null, unit: v.R >= 1e3 ? 'kΩ' : 'Ω' },
            { rule: '<b>How far the DMM reading is from the code value.</b>', f: '% difference = |R<sub>m</sub> − R| ÷ R × 100%', s: `|${kv(v.Rm)} − ${kv(v.R)}| ÷ ${kv(v.R)} × 100%`, r: d, unit: '%' },
            { rule: '<b>In spec?</b> Yes if the % difference is no bigger than the tolerance (the same as R<sub>min</sub> ≤ R<sub>m</sub> ≤ R<sub>max</sub>).', f: '% difference ≤ tolerance → Y, otherwise N', s: '', r: null,
              mean: d == null ? '' : `${Number(d.toPrecision(3))}% against ±${v.tol}% → <b>${inSpec ? 'Y, in spec' : 'N, out of spec'}</b>` },
          ];
        },
      };
    },
  },
};

const figs = {
  bands: { draw: () => l1Bands(), caption: 'The sheet’s example: orange (3), blue (6), red (× 100), gold (±5%) → 3600 Ω = <b>3.6 kΩ ±5%</b>.' },
  ohm: { draw: () => dmmOhm(), caption: 'Resistance: the part out of the circuit, no power, black lead in COM and red in VΩmA.' },
  pot: { draw: s => l1Pot(s / 4), stages: POS.map(([p, pc]) => `${p} · ${pc}`), hl: [{ t: 'ga', label: 'R₁₋₂' }, { t: 'gb', label: 'R₂₋₃' }], caption: 'Turning the shaft slides the wiper (terminal 2) along the track. The track between 1 and 3 never changes.' },
};

export default {
  id: 'lab1', num: 1, title: 'Resistance and the colour code', icon: '🎨', minutes: 90,
  tagline: 'Read a resistor’s colour bands, work out its tolerance range, check it with the DMM, then see how a potentiometer splits its resistance.',
  overview: {
    about: '<b>Resistance</b> is how much a part opposes current, measured in ohms (Ω). Fixed resistors carry their value as <b>colour bands</b>. A <b>potentiometer</b> is a variable resistor with a moving middle contact.',
    build: 'Nothing is powered in this lab. You read and measure ten resistors from your kit, then measure a potentiometer at five shaft positions.',
    understand: ['How to turn 4-band and 5-band colours into a value in engineering units', 'What tolerance means, and how to find R<sub>min</sub> and R<sub>max</sub>', 'How to measure resistance correctly with the DMM, and the % difference', 'Why R<sub>1-2</sub> + R<sub>2-3</sub> stays equal to R<sub>1-3</sub> on a potentiometer'],
  },
  fields, tables, checks, rowcalcs, figs, calcs: {},
  sections: [
    { kicker: 'Concept', title: 'What a resistor does', html: `
        <p>A <b>resistor</b> is made to have a set resistance and a power (wattage) rating. It limits current, and the energy it takes turns into heat. A physically <b>bigger</b> resistor can get rid of more heat, so it has a higher wattage rating. Its size tells you nothing about its resistance.</p>
        <p>Resistors are <b>fixed</b> (one value, printed as colour bands) or <b>variable</b>, such as the potentiometer in Part 2.</p>
        <p class="note">Every resistor in your kit is ¼ W with a gold band (±5%).</p>` },
    { kicker: 'Concept', title: 'Reading the colour code', fig: 'bands', html: `
        <p>Hold the resistor so the tolerance band (gold or silver, usually a little apart from the rest) is on the <b>right</b>, then read left to right:</p>
        <ul><li><b>4 bands:</b> 1st digit, 2nd digit, multiplier, tolerance.</li>
        <li><b>5 bands:</b> 1st, 2nd and 3rd digit, multiplier, tolerance.</li></ul>
        <p>The multiplier colour is also the <b>number of zeros</b> to write after the digits: red = 2 zeros (× 100), orange = 3 (× 1 k), yellow = 4 (× 10 k). Gold as a multiplier means × 0.1.</p>
        <div class="formula">orange 3 · blue 6 · red “00” → 3600 Ω = 3.6 kΩ, gold = ±5%</div>
        <p>The value from the first bands is the <b>nominal</b> (theoretical) value. The tolerance says how far a real part may be from it:</p>
        <div class="two"><div class="formula">R<sub>min</sub> = (1 − tol) R = 0.95 × 3.6 k = 3.42 kΩ</div><div class="formula">R<sub>max</sub> = (1 + tol) R = 1.05 × 3.6 k = 3.78 kΩ</div></div>
        <p class="explain"><b>Explanation, without a calculator:</b> 5% of a value is half of 10%. For 3.6 kΩ: 10% is 0.36, half is 0.18, so the range is 3.6 ± 0.18 = 3.42 to 3.78 kΩ.</p>
        {{colorcode}}` },
    { kicker: 'Lab 0 · Your kit', title: 'Know the resistors in your kit', html: `
        <p>The Lab 0 handout lists every resistor used in these labs. Learning a few of these by sight saves time on the practical test.</p>
        {{kitcodes}}
        <p class="note">The same handout lists the capacitors used later (100 µF and 47 µF electrolytic, 50 V; 0.1 µF = 100 nF and 0.01 µF = 10 nF ceramic) and the bench equipment: breadboard, DMM, dual DC power supply, function generator and oscilloscope.</p>` },
    { kicker: 'Concept', title: 'Measuring resistance with the DMM', fig: 'ohm', html: `
        <ul><li><b>Take the resistor out of the circuit.</b> Other parts connected to it would change the reading. When you measure part of a circuit, disconnect the supply wires first.</li>
        <li><b>Don’t hold both leads in your fingers.</b> Your body’s resistance joins in parallel and lowers the reading, especially for large values.</li>
        <li>Black lead in <b>COM</b>, red lead in <b>VΩmA</b>.</li>
        <li>Pick the <b>smallest range above the expected value</b>. Too low and the meter can’t show it (many DMMs show “1.” on the left). Too high and you lose accuracy.</li></ul>
        <p>The sheet’s example: a 5.6 kΩ resistor on the 20 kΩ range reads R<sub>m</sub> = 5.51 kΩ.</p>
        <div class="formula">% difference = |R<sub>m</sub> − R| ÷ R × 100% = |5.51 − 5.6| ÷ 5.6 × 100% = 1.61%</div>
        <p>1.61% is less than the gold ±5%, so this resistor is <b>within the manufacturer’s specification</b>.</p>` },
    { kicker: 'Part 1 · Steps 1–4', title: 'Table 1: ten resistors, bands and range', html: `
        <p>Pick 10 different four-band resistors. Write the colours (blk, brn, red, org, ylw, grn, blu, vlt, gry, wht, gld, slv), the value they give, and the R<sub>min</sub> to R<sub>max</sub> range.</p>
        {{table:t1}}
        <p class="tip">A ✓ appears when your R<sub>min</sub> and R<sub>max</sub> match the R and tolerance you typed in the same row.</p>` },
    { kicker: 'Part 1 · Steps 5–8', title: 'Table 2: measure and compare', html: `
        <p>Measure each resistor with the DMM and work out the % difference. Then decide: is it inside the tolerance?</p>
        {{table:t2}}
        {{rowcalc:res}}` },
    { kicker: 'Part 2', title: 'The potentiometer', fig: 'pot', html: `
        <p>A <b>potentiometer</b> has three terminals. Between the outer two (1 and 3) is a fixed resistance track. The middle terminal (2) is the <b>wiper</b>: it slides along the track as you turn the shaft, so it splits the track into R<sub>1-2</sub> and R<sub>2-3</sub>.</p>
        <p>It can divide a voltage (all three terminals used), or act as a <b>variable resistor</b> when the wiper is joined to one of the outer terminals.</p>
        <p>Turn the dial to face you and number the legs 1, 2, 3. Measure R<sub>1-3</sub> first, then R<sub>1-2</sub> and R<sub>2-3</sub> at each of the five positions.</p>
        {{field:R13}}
        {{table:t3}}
        <p class="explain"><b>Explanation:</b> on most pots, turning clockwise moves the wiper away from terminal 1, so R<sub>1-2</sub> grows while R<sub>2-3</sub> shrinks. Your own table decides what yours does.</p>` },
    { kicker: 'Part 3', title: 'Questions', html: `
        <p>Answer from your own tables.</p>
        {{field:q1}}{{field:q2}}{{field:q3}}{{field:q4}}
        <p class="tip">Q2: an out-of-spec reading can come from a damaged or overheated part, a poor probe contact, your fingers on the leads, or misreading a band. Q4: think of a volume knob or a dimmer.</p>` },
  ],
  guide: [
    { part: 'Before you start', title: 'Set up the meter', fig: 'ohm',
      do: 'Plug the black lead into <b>COM</b> and the red lead into <b>VΩmA</b>. Turn the selector to the Ω ranges.',
      observe: 'With the probes not touching, the display shows out of range (often “1.” on the left).',
      why: 'An ohmmeter pushes its own small current through the part. That is why nothing else may power it while you measure.',
      watch: 'Nothing in this lab needs the DC supply. Leave it off.' },
    { part: 'Part 1 · Step 1', title: 'Pick ten resistors and read their bands', fig: 'bands', table: 't1',
      do: 'Take 10 <b>different</b> four-band resistors. Hold each with the gold band on the right and type its colours in the Colour bands column.',
      observe: 'Four bands: digit, digit, multiplier, tolerance.',
      hint: 'Use short names: brn blk red gld. Red–red–red is 2.2 kΩ, not 222.' },
    { part: 'Part 1 · Steps 2–4', title: 'Value, tolerance and range', table: 't1',
      do: 'For each row, write R from the code, the tolerance, then R<sub>min</sub> = (1 − tol)R and R<sub>max</sub> = (1 + tol)R. Use Ω or kΩ, never long strings of zeros.',
      observe: 'A ✓ next to R<sub>min</sub> and R<sub>max</sub> means they match your R and tolerance.',
      why: 'The range is where a good resistor of that value is allowed to be.',
      hint: 'Gold = ±5%. Without a calculator: 5% is half of 10%.' },
    { part: 'Part 1 · Steps 5–6', title: 'Measure each resistor', fig: 'ohm', table: 't2',
      do: 'Copy R into Table 2 (it fills in from Table 1 automatically here). Measure each resistor on its own, on the smallest range that is above its value, and type R<sub>m</sub>.',
      observe: 'Readings close to the code value.',
      watch: 'Hold the resistor by one lead only, or lay it on the bench. Your fingers on both leads lower the reading.',
      hint: 'If the display shows “1.”, the range is too low. Move up one range.' },
    { part: 'Part 1 · Steps 7–8', title: 'Percent difference and in spec', table: 't2', widget: 'rowcalc:res',
      do: 'Work out |R<sub>m</sub> − R| ÷ R × 100% for each row. Mark Pass (Y) if it is no bigger than the tolerance, otherwise Fail (N).',
      observe: 'The % difference is always positive.',
      why: 'You can also check it the other way: R<sub>m</sub> should sit between R<sub>min</sub> and R<sub>max</sub> from Table 1.' },
    { part: 'Part 2 · Step 1', title: 'Number the pot and measure R<sub>1-3</sub>', fig: 'pot', fields: ['R13'],
      do: 'Dial facing you, number the legs 1, 2, 3. Measure between 1 and 3.',
      observe: 'This is the pot’s full track resistance. It does not change when you turn the shaft.',
      why: 'Terminals 1 and 3 are the two ends of the track. The wiper is not between them.' },
    { part: 'Part 2 · Step 2', title: 'Position 1: fully counter-clockwise', fig: 'pot', figStage: 0, fields: ['p1a', 'p1b', 'p1s'],
      do: 'Turn the shaft fully counter-clockwise. Measure R<sub>1-2</sub>, then R<sub>2-3</sub>. Add them.',
      observe: 'One of them should be close to zero, the other close to R<sub>1-3</sub>.' },
    { part: 'Part 2 · Step 3', title: 'Position 2: ¼ turn', fig: 'pot', figStage: 1, fields: ['p2a', 'p2b', 'p2s'],
      do: 'Turn ¼ of the way clockwise. Measure R<sub>1-2</sub> and R<sub>2-3</sub> again, then add them.' },
    { part: 'Part 2 · Step 4', title: 'Position 3: ½ turn', fig: 'pot', figStage: 2, fields: ['p3a', 'p3b', 'p3s'],
      do: 'Turn to halfway. Measure both and add them.', observe: 'About equal halves on a linear pot.' },
    { part: 'Part 2 · Step 5', title: 'Position 4: ¾ turn', fig: 'pot', figStage: 3, fields: ['p4a', 'p4b', 'p4s'],
      do: 'Turn to ¾. Measure both and add them.' },
    { part: 'Part 2 · Step 6', title: 'Position 5: fully clockwise', fig: 'pot', figStage: 4, fields: ['p5a', 'p5b', 'p5s'], table: 't3',
      do: 'Turn fully clockwise. Measure both and add them. Look down the sum column.',
      observe: 'The sums should all be close to R<sub>1-3</sub>.',
      why: 'Wherever the wiper sits, the two pieces of the track together make the whole track.' },
    { part: 'Part 3', title: 'Answer the questions', fields: ['q1', 'q2', 'q3', 'q4'],
      do: 'Answer Q1–Q4 using your own tables as evidence.',
      hint: 'Q1: look for any value written as a long string of zeros instead of kΩ.' },
  ],
};
