// earlygen.js - deterministic seeded early-course question generators (Units 1A-6) for the
// Full-course practice mode (#/final/full-practice). Uses EMNG1001 class notation (E, V, I, R, P, W),
// SI prefixes (kΩ, mA, µF), hundredth rounding, and show-your-work step-by-step solutions.
// Pure (no DOM): tests/final.test.js exercises every generator.
import { r2, n2 } from './cx.js';
import { seriesCkt, parallelCkt } from './figs.js';

const pick = (R, a) => a[Math.floor(R() * a.length)];
const chance = (R, p) => R() < p;
const st = (t, eq) => ({ t, eq });

function shuffle(R, arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(R() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function mcNumeric(R, { topic, gen, stem, fig = null, label, val, unit, steps, wrongs = [], note = null }) {
  const right = r2(val);
  const far = (v, list) => list.every(w => Math.abs(w - v) > Math.max(0.04 * Math.abs(w), 0.011));
  const opts = [right];
  for (const w of wrongs) {
    const v = r2(w);
    if (Number.isFinite(v) && v >= 0 && far(v, opts)) opts.push(v);
    if (opts.length === 4) break;
  }
  const fill = [1.25, 0.8, 1.5, 0.5, 2, 0.6, 1.1, 0.9, 3];
  for (let i = 0; opts.length < 4 && i < fill.length; i++) {
    const v = r2(right * fill[i]);
    if (v > 0 && far(v, opts)) opts.push(v);
  }
  const sorted = opts.slice().sort((a, b) => a - b);
  const fmt = v => (unit ? `${n2(v)} ${unit}` : n2(v));
  return {
    topic,
    gen,
    kind: 'mc',
    stem,
    fig,
    options: sorted.map(fmt),
    correct: sorted.indexOf(right),
    fields: [{ label, unit, ans: val, rel: 0.01 }],
    answer: `${label} = ${fmt(right)}`,
    steps,
    note,
    plane: null,
  };
}

function mcConcept(R, { topic, gen, stem, fig = null, options, why, note = null }) {
  const idx = shuffle(R, options.map((_, i) => i));
  return {
    topic,
    gen,
    kind: 'mc',
    stem,
    fig,
    options: idx.map(i => options[i]),
    correct: idx.indexOf(0),
    answer: options[0],
    steps: [st(why, '')],
    note,
    plane: null,
  };
}

/* =================================================================== Unit 1A: Quantities & Units */
function u1aQ(R) {
  const cases = [
    () => {
      const mA = pick(R, [25, 45, 120, 350, 680]);
      const A = mA / 1000;
      return mcNumeric(R, {
        topic: 'unit1a', gen: 'u1a-ma-a',
        stem: `Convert <b>${mA} mA</b> to amperes (A).`,
        label: 'I', val: A, unit: 'A',
        steps: [
          st('Milli (m) means × 10⁻³ (divide by 1000):', `I = ${mA} ÷ 1000 = <b>${n2(A)} A</b>`),
        ],
        wrongs: [mA * 1000, mA / 100, mA / 10],
      });
    },
    () => {
      const kOhm = pick(R, [2.2, 4.7, 6.8, 12, 33]);
      const ohm = kOhm * 1000;
      return mcNumeric(R, {
        topic: 'unit1a', gen: 'u1a-k-ohm',
        stem: `Convert <b>${kOhm} kΩ</b> to ohms (Ω).`,
        label: 'R', val: ohm, unit: 'Ω',
        steps: [
          st('Kilo (k) means × 10³ (multiply by 1000):', `R = ${kOhm} × 1000 = <b>${n2(ohm)} Ω</b>`),
        ],
        wrongs: [kOhm * 100, kOhm / 1000, kOhm * 10],
      });
    },
    () => {
      const uF = pick(R, [0.47, 2.2, 4.7, 10, 22]);
      const nF = uF * 1000;
      return mcNumeric(R, {
        topic: 'unit1a', gen: 'u1a-uf-nf',
        stem: `Convert <b>${uF} µF</b> to nanofarads (nF).`,
        label: 'C', val: nF, unit: 'nF',
        steps: [
          st('Micro (µ = 10⁻⁶) to nano (n = 10⁻⁹) is 1 step of × 1000:', `C = ${uF} × 1000 = <b>${n2(nF)} nF</b>`),
        ],
        wrongs: [uF / 1000, uF * 100, uF * 10],
      });
    },
  ];
  return pick(R, cases)();
}

/* =================================================================== Unit 1B: Resistors & Colour Codes */
const BANDS = [
  ['Black', 0], ['Brown', 1], ['Red', 2], ['Orange', 3], ['Yellow', 4],
  ['Green', 5], ['Blue', 6], ['Violet', 7], ['Grey', 8], ['White', 9],
];
const MULTS = [
  ['Black', 1, '× 1'], ['Brown', 10, '× 10'], ['Red', 100, '× 100'],
  ['Orange', 1000, '× 1000'], ['Yellow', 10000, '× 10 000'],
];

function u1bQ(R) {
  if (chance(R, 0.7)) {
    const d1 = pick(R, BANDS.slice(1, 8));
    const d2 = pick(R, BANDS.slice(0, 9));
    const m = pick(R, MULTS.slice(1, 4));
    const ohms = (d1[1] * 10 + d2[1]) * m[1];
    const inK = ohms >= 1000;
    const val = inK ? ohms / 1000 : ohms;
    const unit = inK ? 'kΩ' : 'Ω';
    return mcNumeric(R, {
      topic: 'unit1b', gen: 'u1b-color',
      stem: `A 4-band resistor has bands <b>${d1[0]} – ${d2[0]} – ${m[0]} – Gold</b>. What is its nominal resistance?`,
      label: 'R', val, unit,
      steps: [
        st('Read the first two digits:', `${d1[0]} = ${d1[1]}, ${d2[0]} = ${d2[1]} → ${d1[1]}${d2[1]}`),
        st('Apply the multiplier band:', `${d1[1]}${d2[1]} ${m[2]} = ${ohms} Ω = <b>${n2(val)} ${unit}</b>`),
        st('Tolerance band:', 'Gold = ±5%'),
      ],
      wrongs: [val * 10, val / 10, ((d2[1] * 10 + d1[1]) * m[1]) / (inK ? 1000 : 1)],
    });
  }
  const Rnom = pick(R, [220, 470, 1000, 2200, 4700]);
  const tolPct = pick(R, [5, 10]);
  const maxR = Rnom * (1 + tolPct / 100);
  return mcNumeric(R, {
    topic: 'unit1b', gen: 'u1b-tol',
    stem: `A <b>${Rnom} Ω ± ${tolPct}%</b> resistor is within tolerance up to what maximum value?`,
    label: 'R<sub>max</sub>', val: maxR, unit: 'Ω',
    steps: [
      st('Find the tolerance amount:', `${tolPct}% of ${Rnom} Ω = ${n2(Rnom * tolPct / 100)} Ω`),
      st('Add to the nominal value:', `R<sub>max</sub> = ${Rnom} + ${n2(Rnom * tolPct / 100)} = <b>${n2(maxR)} Ω</b>`),
    ],
    wrongs: [Rnom * (1 - tolPct / 100), Rnom + tolPct, Rnom * (1 + tolPct / 10)],
  });
}

/* =================================================================== Unit 1C: Voltage & Current */
function u1cQ(R) {
  if (chance(R, 0.5)) {
    const Q = pick(R, [2, 4, 5, 8, 12]);
    const t = pick(R, [2, 4, 5, 10]);
    const I = Q / t;
    return mcNumeric(R, {
      topic: 'unit1c', gen: 'u1c-i',
      stem: `A charge of <b>${Q} C</b> flows past a point in a wire in <b>${t} s</b>. What is the current I?`,
      label: 'I', val: I, unit: 'A',
      steps: [
        st('Current is charge per second (I = Q ÷ t):', `I = ${Q} C ÷ ${t} s = <b>${n2(I)} A</b>`),
      ],
      wrongs: [Q * t, t / Q, Q + t],
    });
  }
  const W = pick(R, [24, 36, 48, 60, 90]);
  const Q = pick(R, [2, 3, 4, 6]);
  const V = W / Q;
  return mcNumeric(R, {
    topic: 'unit1c', gen: 'u1c-v',
    stem: `It takes <b>${W} J</b> of energy to move <b>${Q} C</b> of charge between two points. What is the voltage V?`,
    label: 'V', val: V, unit: 'V',
    steps: [
      st('Voltage is energy per coulomb (V = W ÷ Q):', `V = ${W} J ÷ ${Q} C = <b>${n2(V)} V</b>`),
    ],
    wrongs: [W * Q, Q / W, W - Q],
  });
}

/* =================================================================== Unit 2A: Basic Circuit & Meters */
const U2A_CONCEPTS = [
  {
    stem: 'How must an <b>ammeter</b> be connected to measure current through a resistor?',
    options: [
      'In series with the resistor (break the path so current flows through the meter)',
      'In parallel across the resistor',
      'Across the power supply with the resistor removed',
      'With power turned off, like an ohmmeter',
    ],
    why: 'An ammeter has very low internal resistance and must be placed in series so the same current passes through it.',
  },
  {
    stem: 'How must a <b>voltmeter</b> be connected to measure the voltage drop across a resistor?',
    options: [
      'In parallel across the two ends of the resistor',
      'In series by breaking the circuit loop',
      'With the power supply switched off and disconnected',
      'Only between ground and the fuse',
    ],
    why: 'Voltage is a potential difference between two points, so a voltmeter is connected in parallel across the component.',
  },
  {
    stem: 'Before measuring a component’s resistance with an <b>ohmmeter</b>, you must…',
    options: [
      'Turn off power and isolate at least one end of the component',
      'Leave the circuit powered so the meter can read current',
      'Connect the meter in series with the battery',
      'Short the power supply terminals together',
    ],
    why: 'An ohmmeter supplies its own small test current; live circuit voltage can damage the meter or give false readings.',
  },
  {
    stem: 'In a simple DC loop, an <b>open circuit</b> has…',
    options: [
      'Infinite (very high) resistance and zero current',
      'Zero resistance and maximum current',
      'Normal current and zero voltage across the break',
      'Half the normal resistance',
    ],
    why: 'A break in the path stops current completely (I = 0 A), while full source voltage appears across the open.',
  },
];

function u2aQ(R) {
  return mcConcept(R, { topic: 'unit2a', gen: 'u2a-concept', ...pick(R, U2A_CONCEPTS) });
}

/* =================================================================== Unit 2B: Ohm's Law */
function u2bQ(R) {
  const E = pick(R, [9, 12, 15, 24, 30]);
  const Rk = pick(R, [1.2, 1.5, 2.2, 3.3, 4.7, 6.8]); // kΩ
  const ImA = E / Rk; // V / kΩ = mA
  if (chance(R, 0.6)) {
    return mcNumeric(R, {
      topic: 'unit2b', gen: 'u2b-i',
      stem: `A <b>${E} V</b> DC supply is connected across a <b>${Rk} kΩ</b> resistor. What current flows (in mA)?`,
      label: 'I', val: ImA, unit: 'mA',
      steps: [
        st("Ohm's law (I = E ÷ R). Volts divided by kΩ gives mA directly:", `I = ${E} V ÷ ${Rk} kΩ = <b>${n2(ImA)} mA</b>`),
      ],
      wrongs: [E * Rk, Rk / E, ImA / 1000],
    });
  }
  const Iset = pick(R, [5, 8, 12, 15, 20]); // mA
  const Vdrop = Iset * Rk; // mA * kΩ = V
  return mcNumeric(R, {
    topic: 'unit2b', gen: 'u2b-v',
    stem: `A current of <b>${Iset} mA</b> flows through a <b>${Rk} kΩ</b> resistor. What is the voltage drop V?`,
    label: 'V', val: Vdrop, unit: 'V',
    steps: [
      st("Ohm's law (V = I × R). mA × kΩ = V directly:", `V = ${Iset} mA × ${Rk} kΩ = <b>${n2(Vdrop)} V</b>`),
    ],
    wrongs: [Iset / Rk, Rk / Iset, Vdrop / 1000],
  });
}

/* =================================================================== Unit 3A: Series Circuits & KVL */
function u3aQ(R) {
  const E = pick(R, [12, 18, 24, 30, 36]);
  const r1 = pick(R, [100, 150, 220, 330]);
  const r2 = pick(R, [220, 330, 470, 680]);
  const r3 = pick(R, [100, 180, 270, 390]);
  const Rt = r1 + r2 + r3;
  const I = (E / Rt) * 1000; // mA
  const V2 = (E * r2) / Rt;
  const fig = seriesCkt({
    ac: false,
    src: `${E} V`,
    parts: [
      { k: 'R', name: 'R_1', val: `${r1} Ω` },
      { k: 'R', name: 'R_2', val: `${r2} Ω` },
      { k: 'R', name: 'R_3', val: `${r3} Ω` },
    ],
  });
  if (chance(R, 0.55)) {
    return mcNumeric(R, {
      topic: 'unit3a', gen: 'u3a-vdiv', fig,
      stem: `Three resistors (${r1} Ω, ${r2} Ω, and ${r3} Ω) are in series across <b>${E} V</b>. What is the voltage drop across <b>R<sub>2</sub> (${r2} Ω)</b>?`,
      label: 'V<sub>2</sub>', val: V2, unit: 'V',
      steps: [
        st('Total series resistance:', `R<sub>T</sub> = ${r1} + ${r2} + ${r3} = ${Rt} Ω`),
        st('Voltage divider (or I = E ÷ R<sub>T</sub>, then V<sub>2</sub> = I × R<sub>2</sub>):', `V<sub>2</sub> = ${E} × (${r2} ÷ ${Rt}) = <b>${n2(V2)} V</b>`),
      ],
      wrongs: [(E * r1) / Rt, (E * r3) / Rt, E / 3],
    });
  }
  return mcNumeric(R, {
    topic: 'unit3a', gen: 'u3a-i', fig,
    stem: `Three resistors (${r1} Ω, ${r2} Ω, and ${r3} Ω) are connected in series to a <b>${E} V</b> source. What is the circuit current (in mA)?`,
    label: 'I', val: I, unit: 'mA',
    steps: [
      st('Add series resistances:', `R<sub>T</sub> = ${r1} + ${r2} + ${r3} = ${Rt} Ω`),
      st("Ohm's law:", `I = ${E} ÷ ${Rt} = ${n2(I / 1000)} A = <b>${n2(I)} mA</b>`),
    ],
    wrongs: [(E / r1) * 1000, (E / r2) * 1000, I / 10],
  });
}

/* =================================================================== Unit 4A: Energy & Power */
function u4aQ(R) {
  if (chance(R, 0.6)) {
    const V = pick(R, [12, 24, 30, 48]);
    const Rv = pick(R, [100, 120, 150, 240, 400]);
    const P = (V * V) / Rv;
    return mcNumeric(R, {
      topic: 'unit4a', gen: 'u4a-p',
      stem: `A <b>${Rv} Ω</b> resistor is connected across a <b>${V} V</b> DC supply. How much power P does it dissipate?`,
      label: 'P', val: P, unit: 'W',
      steps: [
        st('Power formula using V and R:', `P = V² ÷ R = ${V}² ÷ ${Rv} = ${V * V} ÷ ${Rv} = <b>${n2(P)} W</b>`),
      ],
      wrongs: [V / Rv, V * Rv / 100, (V * 2) / Rv],
    });
  }
  const W = pick(R, [600, 1200, 1500, 2000]);
  const hrs = pick(R, [2, 3, 4, 5]);
  const kWh = (W / 1000) * hrs;
  return mcNumeric(R, {
    topic: 'unit4a', gen: 'u4a-kwh',
    stem: `A <b>${W} W</b> heater runs for <b>${hrs} hours</b>. How much energy does it use in kWh?`,
    label: 'W', val: kWh, unit: 'kWh',
    steps: [
      st('Convert watts to kilowatts:', `P = ${W} W ÷ 1000 = ${n2(W / 1000)} kW`),
      st('Multiply by hours:', `Energy = ${n2(W / 1000)} kW × ${hrs} h = <b>${n2(kWh)} kWh</b>`),
    ],
    wrongs: [W * hrs, kWh * 10, (W / 1000) / hrs],
  });
}

/* =================================================================== Unit 4B: Atomic Structure & Conduction */
const U4B_CONCEPTS = [
  {
    stem: 'What makes a material like copper a good <b>electrical conductor</b>?',
    options: [
      'It has 1–3 loosely held valence electrons that easily become free electrons',
      'Its outer shell is completely full with 8 valence electrons',
      'It has no protons in its nucleus',
      'Its electrons cannot move between atoms',
    ],
    why: 'Conductors (like copper, silver, aluminum) have 1–3 valence electrons that detach easily to form current.',
  },
  {
    stem: 'A <b>semiconductor</b> such as silicon or germanium has how many valence electrons in its outer shell?',
    options: ['4', '1', '8', '2'],
    why: 'Conductors typically have 1–3 valence electrons, semiconductors have 4, and insulators have 5–8.',
  },
  {
    stem: 'Which statement describes an <b>insulator</b>?',
    options: [
      'Its valence electrons are tightly bound, so very few free electrons exist',
      'It has 1 free valence electron per atom',
      'Its resistance drops to zero at room temperature',
      'It conducts current better than copper',
    ],
    why: 'Insulators have tightly bound valence shells (typically 5–8 valence electrons) and very high resistance.',
  },
];

function u4bQ(R) {
  return mcConcept(R, { topic: 'unit4b', gen: 'u4b-concept', ...pick(R, U4B_CONCEPTS) });
}

/* =================================================================== Unit 5: Parallel Circuits & KCL */
function u5Q(R) {
  const E = pick(R, [12, 24, 36, 48]);
  const [r1, r2] = pick(R, [[60, 30], [120, 40], [100, 100], [150, 100], [300, 600], [200, 300]]);
  const Rt = (r1 * r2) / (r1 + r2);
  const It = E / Rt;
  const fig = parallelCkt({
    ac: false,
    src: `${E} V`,
    parts: [
      { k: 'R', name: 'R_1', val: `${r1} Ω` },
      { k: 'R', name: 'R_2', val: `${r2} Ω` },
    ],
  });
  if (chance(R, 0.55)) {
    return mcNumeric(R, {
      topic: 'unit5', gen: 'u5-rt', fig,
      stem: `Two resistors, <b>R<sub>1</sub> = ${r1} Ω</b> and <b>R<sub>2</sub> = ${r2} Ω</b>, are connected in parallel. What is the total resistance R<sub>T</sub>?`,
      label: 'R<sub>T</sub>', val: Rt, unit: 'Ω',
      steps: [
        st('Product-over-sum for two parallel resistors:', `R<sub>T</sub> = (${r1} × ${r2}) ÷ (${r1} + ${r2}) = ${r1 * r2} ÷ ${r1 + r2} = <b>${n2(Rt)} Ω</b>`),
        st('Sense check:', `R<sub>T</sub> is smaller than the smallest branch (${Math.min(r1, r2)} Ω) ✓`),
      ],
      wrongs: [r1 + r2, (r1 + r2) / 2, Math.abs(r1 - r2) || r1 * 2],
    });
  }
  return mcNumeric(R, {
    topic: 'unit5', gen: 'u5-it', fig,
    stem: `A <b>${E} V</b> DC supply feeds <b>R<sub>1</sub> = ${r1} Ω</b> and <b>R<sub>2</sub> = ${r2} Ω</b> in parallel. What is the total current I<sub>T</sub>?`,
    label: 'I<sub>T</sub>', val: It, unit: 'A',
    steps: [
      st('Each branch gets the full supply voltage:', `I<sub>1</sub> = ${E} ÷ ${r1} = ${n2(E / r1)} A; I<sub>2</sub> = ${E} ÷ ${r2} = ${n2(E / r2)} A`),
      st('KCL at the node (add branch currents):', `I<sub>T</sub> = I<sub>1</sub> + I<sub>2</sub> = ${n2(E / r1)} + ${n2(E / r2)} = <b>${n2(It)} A</b>`),
    ],
    wrongs: [E / (r1 + r2), E / r1, E / r2],
  });
}

/* =================================================================== Unit 6: Combination (Series-Parallel) Circuits */
function u6Q(R) {
  const E = pick(R, [12, 24, 30, 36]);
  const r1 = pick(R, [20, 40, 60, 100]);
  const [r2, r3] = pick(R, [[60, 30], [120, 40], [100, 100], [300, 600], [150, 100]]);
  const Rp = (r2 * r3) / (r2 + r3);
  const Rt = r1 + Rp;
  const It = E / Rt;
  const Vp = It * Rp;
  if (chance(R, 0.55)) {
    return mcNumeric(R, {
      topic: 'unit6', gen: 'u6-rt',
      stem: `In a combination circuit, <b>R<sub>1</sub> = ${r1} Ω</b> is in series with the parallel pair <b>R<sub>2</sub> = ${r2} Ω ∥ R<sub>3</sub> = ${r3} Ω</b>. What is the total resistance R<sub>T</sub>?`,
      label: 'R<sub>T</sub>', val: Rt, unit: 'Ω',
      steps: [
        st('Reduce the parallel pair first:', `R<sub>2∥3</sub> = (${r2} × ${r3}) ÷ (${r2} + ${r3}) = ${n2(Rp)} Ω`),
        st('Add the series resistor:', `R<sub>T</sub> = R<sub>1</sub> + R<sub>2∥3</sub> = ${r1} + ${n2(Rp)} = <b>${n2(Rt)} Ω</b>`),
      ],
      wrongs: [r1 + r2 + r3, (r1 * (r2 + r3)) / (r1 + r2 + r3), Rp],
    });
  }
  return mcNumeric(R, {
    topic: 'unit6', gen: 'u6-vp',
    stem: `A <b>${E} V</b> DC source feeds <b>R<sub>1</sub> = ${r1} Ω</b> in series with <b>R<sub>2</sub> = ${r2} Ω ∥ R<sub>3</sub> = ${r3} Ω</b>. What is the voltage across the parallel pair?`,
    label: 'V<sub>2∥3</sub>', val: Vp, unit: 'V',
    steps: [
      st('Parallel pair:', `R<sub>2∥3</sub> = (${r2} × ${r3}) ÷ (${r2} + ${r3}) = ${n2(Rp)} Ω`),
      st('Total resistance and current:', `R<sub>T</sub> = ${r1} + ${n2(Rp)} = ${n2(Rt)} Ω; I<sub>T</sub> = ${E} ÷ ${n2(Rt)} = ${n2(It)} A`),
      st('Voltage across the parallel branch:', `V<sub>2∥3</sub> = I<sub>T</sub> × R<sub>2∥3</sub> = ${n2(It)} × ${n2(Rp)} = <b>${n2(Vp)} V</b>`),
    ],
    wrongs: [It * r1, E / 2, (E * r2) / (r1 + r2 + r3)],
  });
}

export const EARLY_GEN = {
  unit1a: u1aQ,
  unit1b: u1bQ,
  unit1c: u1cQ,
  unit2a: u2aQ,
  unit2b: u2bQ,
  unit3a: u3aQ,
  unit4a: u4aQ,
  unit4b: u4bQ,
  unit5: u5Q,
  unit6: u6Q,
};

export function earlyQ(R, topic) {
  return EARLY_GEN[topic](R);
}
