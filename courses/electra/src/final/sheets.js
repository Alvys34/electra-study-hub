// sheets.js - the study sheets for Tuesday's theory final (Test 2). Written for this app in plain words
// from the EMNG1001 Units 9-14 slides and the Test 2 sample questions; every number in a worked
// example is checked in tests/final.test.js or by the same formulas in ckt.js / cx.js.
import { planeSVG, quadrantsFig, specialTrisFig, seriesCkt, parallelCkt, switchCkt, expCurve, sineFig, eliFig, rightTri, threePhaseFig, wyeDeltaFig } from './figs.js';

/** A worked example: steps are [rule, equation] pairs. */
export function ex(title, given, steps, answer) {
  return `<div class="fn-ex"><p class="fn-ex-h"><b>${title}</b>${given ? ` <span>${given}</span>` : ''}</p>
    <ol class="steps">${steps.map(([r, e]) => `<li>${r ? `<div class="rule">${r}</div>` : ''}${e ? `<div class="eq">${e}</div>` : ''}</li>`).join('')}</ol>
    ${answer ? `<p class="fn-ans">${answer}</p>` : ''}</div>`;
}
const F = (s, big) => `<div class="formula${big ? ' big' : ''}">${s}</div>`;

/* =================================================================== the complex-number lesson */
export const COMPLEX = {
  id: 'complex', title: 'Complex numbers: R ⇄ P', icon: '⟂', minutes: 15,
  tagline: 'Rectangular ⇄ polar, both ways, every quadrant. Your instructor’s top tip for Tuesday.',
  sections: [
    {
      kicker: 'Why bother', title: 'Why circuits use complex numbers',
      html: `<p>In an AC circuit, a resistor’s voltage and a coil’s or capacitor’s voltage peak at <b>different moments</b>, 90° apart. So you can’t just add them; they add like the two sides of a right triangle.</p>
        <p>A complex number holds two things at once: <b>how big</b> and <b>which direction</b>. That is exactly what an AC voltage, current or impedance needs. Engineers call these arrows <b>phasors</b>.</p>
        <div class="tip"><b>Why “j”?</b> Maths books use <i>i</i>, but in circuits <i>i</i> is already current, so we write <b>j</b>. It means “turn 90° counter-clockwise”: j = 1∠90°.</div>`,
    },
    {
      kicker: 'The map', title: 'The complex plane',
      html: `<p>It’s a graph with two axes:</p>
        <ul><li><b>Real axis</b> (left–right): resistance lives here.</li><li><b>Imaginary axis</b> (up–down), marked j: reactance lives here. <b>+j</b> (up) is inductive, <b>−j</b> (down) is capacitive.</li></ul>
        <p>Any point can be described two ways, and both describe the <b>same</b> point:</p>
        ${F('Rectangular: a + jb &nbsp;(go a across, then b up)<br>Polar: M∠θ &nbsp;(length M, at angle θ from the positive real axis)')}
        <p>The two forms are joined by a right triangle: a and b are the sides, M is the hypotenuse, θ is the angle at the origin.</p>
        {{plane}}`,
    },
    {
      kicker: 'By hand · 1', title: 'Rectangular → polar',
      fig: () => planeSVG({ a: -6, b: 8, range: 10 }),
      html: `<ol><li><b>Sketch it.</b> Which quadrant? (Signs of a and b.)</li><li><b>Magnitude:</b> M = √(a² + b²).</li><li><b>Angle in the triangle:</b> use the sizes only: tan⁻¹(|b| ÷ |a|).</li><li><b>Fix the quadrant</b> (next section), then write M∠θ.</li></ol>
        ${ex('Example 1', '30 + j40', [['Quadrant I (both positive).', ''], ['', 'M = √(30² + 40²) = √2500 = 50'], ['', 'θ = tan⁻¹(40 ÷ 30) = 53.13°']], '30 + j40 = <b>50∠53.13°</b>')}
        ${ex('Example 2', '40 − j30 (a series RC impedance)', [['Quadrant IV (a +, b −).', ''], ['', 'M = √(40² + 30²) = 50'], ['', 'angle inside = tan⁻¹(30 ÷ 40) = 36.87° → below the axis, so θ = −36.87°']], '40 − j30 = <b>50∠−36.87°</b>')}
        ${ex('Example 3 · the trap', '−6 + j8', [['Quadrant II (a −, b +).', ''], ['', 'M = √(36 + 64) = 10'], ['', 'angle inside = tan⁻¹(8 ÷ 6) = 53.13°'], ['In quadrant II, measure from the positive real axis:', 'θ = 180° − 53.13° = 126.87°'], ['A plain calculator tan⁻¹(8 ÷ −6) shows −53.13°. That arrow points the opposite way (quadrant IV).', '−53.13° + 180° = 126.87° ✓']], '−6 + j8 = <b>10∠126.87°</b>')}`,
    },
    {
      kicker: 'The rule', title: 'Getting the quadrant right',
      fig: () => quadrantsFig(),
      html: `<p>Find the angle inside the triangle first (always 0° to 90°), then place it:</p>
        <table class="map"><thead><tr><th>Quadrant</th><th>Signs</th><th>θ =</th></tr></thead><tbody>
          <tr><td>I</td><td>a +, b +</td><td>inside angle</td></tr>
          <tr><td>II</td><td>a −, b +</td><td>180° − inside</td></tr>
          <tr><td>III</td><td>a −, b −</td><td>−(180° − inside)</td></tr>
          <tr><td>IV</td><td>a +, b −</td><td>−inside</td></tr></tbody></table>
        <div class="warn"><b>Calculator trap.</b> tan⁻¹(b ÷ a) only ever answers between −90° and +90°. When <b>a is negative</b> (quadrants II and III) it is off by 180°: add 180° if b is positive, subtract 180° if b is negative.</div>
        <p class="small muted">Angles that differ by 360° are the same direction: −126.87° and 233.13° are the same answer. Quote the one between −180° and 180°.</p>`,
    },
    {
      kicker: 'By hand · 2', title: 'Polar → rectangular',
      fig: () => planeSVG({ a: -5, b: -8.66, range: 10 }),
      html: `${F('a = M × cos θ<br>b = M × sin θ', true)}
        <p>Put the signed angle straight into cos and sin: the signs come out right on their own. Still sketch it: the quadrant tells you which signs to expect.</p>
        ${ex('Example 4', '20∠30°', [['', 'a = 20 × cos 30° = 20 × 0.866 = 17.32'], ['', 'b = 20 × sin 30° = 20 × 0.5 = 10']], '20∠30° = <b>17.32 + j10</b>')}
        ${ex('Example 5', '10∠−120° (quadrant III)', [['', 'a = 10 × cos(−120°) = 10 × (−0.5) = −5'], ['', 'b = 10 × sin(−120°) = 10 × (−0.866) = −8.66'], ['Check: quadrant III, both negative ✓', '']], '10∠−120° = <b>−5 − j8.66</b>')}`,
    },
    {
      kicker: 'Shortcuts', title: 'Triangles you can do in your head',
      fig: () => specialTrisFig(),
      html: `<ul><li><b>3-4-5</b> (and 6-8-10, 30-40-50…): angle 36.87° opposite the 3, 53.13° opposite the 4.</li><li><b>5-12-13</b>: 22.62° and 67.38°. &nbsp;<b>8-15-17</b>: 28.07° and 61.93°.</li>
        <li><b>45°</b>: a = b, M = a × 1.414. Going back: a = b = M × 0.707.</li><li><b>30° / 60°</b>: sin 30° = cos 60° = 0.5; cos 30° = sin 60° = 0.866.</li></ul>
        <p><b>On an axis</b> there is no triangle:</p>
        ${F('j = 1∠90°<br>j5 = 5∠90°<br>−j = 1∠−90°<br>−j12 = 12∠−90°<br>−1 = 1∠180°<br>−7 = 7∠180°')}
        <p class="small muted">So a pure inductor’s reactance is X<sub>L</sub>∠90° and a pure capacitor’s is X<sub>C</sub>∠−90°.</p>`,
    },
    {
      kicker: 'Calculators are allowed', title: 'Using your scientific calculator',
      html: `<ol><li><b>Set it to degrees</b> (D or DEG on the screen). Radian mode gives wrong angles with no warning.</li>
        <li>Many models have <b>Pol(</b> (rectangular → polar) and <b>Rec(</b> (polar → rectangular), often as a second function. On the Casio fx series, Pol(a, b) gives r (= M) and θ, and Rec(M, θ) gives x (= a) and y (= b). Other brands and models differ, and some have a complex-number mode instead: <b>check your own calculator’s manual and practise with it before Tuesday</b>.</li>
        <li>Pol( usually places the angle in the right quadrant for you. A plain tan⁻¹ does not. Either way, compare the answer with your sketch.</li></ol>
        <div class="tip"><b>Show your work.</b> The test wants the working, not just the button result: write M = √(a² + b²) and θ = tan⁻¹(…) with your numbers, then the answer. Round to the hundredth after each step.</div>`,
    },
    {
      kicker: 'Putting it to work', title: 'Operations circuits need',
      html: `<ul><li><b>Add / subtract → rectangular.</b> Real with real, j with j: (3 + j4) + (1 − j2) = 4 + j2.</li>
        <li><b>Multiply → polar.</b> Multiply the sizes, add the angles: 5∠53.13° × 2∠10° = 10∠63.13°.</li>
        <li><b>Divide → polar.</b> Divide the sizes, subtract the angles (top − bottom): 120∠0° ÷ 50∠36.87° = 2.4∠−36.87°.</li>
        <li><b>1 ÷ Z</b>: 1∠0° ÷ M∠θ = (1/M)∠−θ. The angle flips sign.</li></ul>
        ${ex('Circuit example', 'Series RL: E = 120∠0° V, R = 40 Ω, X<sub>L</sub> = 30 Ω', [
          ['Write Z in rectangular, then convert:', 'Z = 40 + j30 Ω = 50∠36.87° Ω'],
          ['Ohm’s law, dividing in polar:', 'I = E ÷ Z = 120∠0° ÷ 50∠36.87° = 2.4∠−36.87° A'],
          ['Each voltage, multiplying in polar:', 'V<sub>R</sub> = I × R = 2.4∠−36.87° × 40∠0° = 96∠−36.87° V'],
          ['', 'V<sub>L</sub> = I × jX<sub>L</sub> = 2.4∠−36.87° × 30∠90° = 72∠53.13° V'],
          ['Check by adding in rectangular (KVL):', '(76.8 − j57.6) + (43.2 + j57.6) = 120 + j0 ✓'],
        ], 'The current lags the voltage by 36.87°: inductive, “ELI”. 96 V + 72 V is more than 120 V, but as phasors they add to exactly 120 V.')}`,
    },
  ],
};

/* =================================================================== topic sheets */
export const SHEETS = {
  ac: {
    id: 'ac', title: 'AC basics', icon: '∿', minutes: 6, tagline: 'Peak, peak-to-peak, rms, average, period, frequency, phase and phasors.',
    sections: [
      { kicker: 'AC vs DC', title: 'What alternating current is', fig: () => sineFig(),
        html: `<p>DC pushes one way at a steady value. AC keeps reversing: the voltage rises, falls through zero, goes negative and comes back, usually as a <b>sine wave</b>. It’s what generators make and what the grid carries (high voltage, low current, so less I²R loss in the lines).</p>
          ${F('v = V<sub>p</sub> sin θ &nbsp;&nbsp;(instantaneous value at angle θ)')}
          ${ex('Example', 'V<sub>p</sub> = 25 V, θ = 50°', [['', 'v = 25 × sin 50° = 25 × 0.766 = 19.15 V']])}` },
      { kicker: 'Sizes', title: 'Peak, peak-to-peak, rms and average',
        html: `${F('V<sub>pp</sub> = 2 × V<sub>p</sub><br>V<sub>rms</sub> = 0.707 × V<sub>p</sub> &nbsp;&nbsp;(V<sub>p</sub> = 1.414 × V<sub>rms</sub>)<br>V<sub>avg</sub> = 0.637 × V<sub>p</sub> &nbsp;(over a half cycle; a full cycle averages 0)', true)}
          <p><b>rms</b> (the “effective” value) is the DC voltage that heats a resistor just as much. Meters and outlets quote rms: a 120 V outlet peaks at 120 × √2 ≈ 169.71 V.</p>
          ${ex('Example', 'A wave measures 20 V<sub>pp</sub>. Find V<sub>rms</sub>.', [['Peak first:', 'V<sub>p</sub> = 20 ÷ 2 = 10 V'], ['', 'V<sub>rms</sub> = 0.707 × 10 = 7.07 V']])}
          <div class="warn"><b>Trap.</b> Halve peak-to-peak <i>before</i> using 0.707.</div>` },
      { kicker: 'Timing', title: 'Period, frequency and ω',
        html: `${F('T = 1 ÷ f<br>f = 1 ÷ T<br>ω = 2πf (rad/s)')}
          <ul><li>Canada: 120 V, <b>60 Hz</b>, so T = 1 ÷ 60 = 16.67 ms and ω = 377 rad/s.</li><li>A 60 Hz, 200 V-peak supply is written v = 200 sin(377t).</li><li>In 10 s, a 60 Hz wave completes 60 × 10 = 600 cycles.</li></ul>` },
      { kicker: 'Phase', title: 'Phase, leading and lagging',
        html: `<p>One cycle is 360°, or 2π radians. The <b>phase</b> of a point is how far into the cycle it is: θ = 360° × t ÷ T.</p>
          <p>Two waves of the same frequency are <b>in phase</b> if they peak together. If one gets there first, it <b>leads</b>; the later one <b>lags</b>. If one crosses zero (going up) at 10° and the other at 45°, they are 35° apart, and the first one leads.</p>` },
      { kicker: 'Phasors', title: 'From waves to arrows',
        html: `<p>A sine wave is the shadow of an arrow spinning at f turns per second. Freeze it: the arrow’s <b>length</b> is the size (rms, usually) and its <b>angle</b> is the phase. That frozen arrow is a <b>phasor</b>, written in polar form, like 120∠0° V.</p>
          <p>So adding AC voltages is adding arrows. That is where the <a href="#/final/complex">complex numbers</a> come in.</p>
          <div class="tip">In a pure resistor, voltage and current are in phase (angle 0°).</div>` },
    ],
  },
  reactance: {
    id: 'reactance', title: 'Reactance · ELI the ICE man', icon: '⏚', minutes: 6, tagline: 'X<sub>L</sub> = 2πfL, X<sub>C</sub> = 1 ÷ 2πfC, and which one leads.',
    sections: [
      { kicker: 'Coils', title: 'Inductive reactance X<sub>L</sub>', fig: () => eliFig('L'),
        html: `<p>A coil fights <b>changes</b> in current. AC changes all the time, so the coil always pushes back. That opposition is X<sub>L</sub>, in ohms:</p>
          ${F('X<sub>L</sub> = 2πfL &nbsp;&nbsp;(at 60 Hz: X<sub>L</sub> = 377 × L)', true)}
          <p>Higher frequency or bigger L → more opposition. In a pure coil the <b>current lags the voltage by 90°</b>.</p>
          ${ex('Example', '0.8 H on 120 V, 60 Hz', [['', 'X<sub>L</sub> = 2π × 60 × 0.8 = 301.59 Ω'], ['Ohm’s law with X instead of R:', 'I = 120 ÷ 301.59 = 0.40 A']])}` },
      { kicker: 'Capacitors', title: 'Capacitive reactance X<sub>C</sub>', fig: () => eliFig('C'),
        html: `<p>A capacitor keeps charging and discharging on AC, so current flows “through” it. Its opposition falls as frequency rises:</p>
          ${F('X<sub>C</sub> = 1 ÷ (2πfC)<br>C = 1 ÷ (2πf X<sub>C</sub>)', true)}
          <p>In a pure capacitor the <b>current leads the voltage by 90°</b>.</p>
          ${ex('Example', 'Find C if X<sub>C</sub> = 30 Ω at 60 Hz (sample Q12)', [['', 'C = 1 ÷ (2π × 60 × 30) = 0.00008842 F = 88.42 µF']], 'R and the supply voltage don’t matter for this one.')}
          <div class="warn"><b>Units!</b> Put C in farads (µF × 10⁻⁶) and L in henrys (mH × 10⁻³).</div>` },
      { kicker: 'Memory hook', title: 'ELI the ICE man',
        html: `${F('E L I &nbsp;→ in an inductor (L), E comes before I: voltage leads current<br>I C E &nbsp;→ in a capacitor (C), I comes before E: current leads voltage', true)}
          <p>In complex form: <b>R</b> sits on the real axis (0°), <b>X<sub>L</sub></b> is <b>+jX<sub>L</sub></b> (90°), <b>X<sub>C</sub></b> is <b>−jX<sub>C</sub></b> (−90°).</p>
          <ul><li>Reactance uses no real power (no heat): it stores energy and gives it back.</li><li>You can’t measure it with an ohmmeter: the meter uses DC. Use an LCR meter.</li><li>Reactances of the same kind combine like resistors: series add, parallel use reciprocals.</li></ul>` },
    ],
  },
  impedance: {
    id: 'impedance', title: 'Impedance: series & parallel RC, RL, RLC', icon: 'Z', minutes: 12, tagline: 'The sample-question core: Z, θ, branch currents and voltage drops.',
    sections: [
      { kicker: 'The idea', title: 'Impedance Z',
        fig: () => rightTri({ base: 'R', up: 'X<tspan class="sb" dy="4">L</tspan>', hyp: 'Z', title: 'Impedance triangle: R across, X up, Z the hypotenuse' }),
        html: `<p><b>Impedance</b> is the total opposition to AC, in ohms. R and X are 90° apart, so they combine as a right triangle, never by simple adding:</p>
          ${F('Z = √(R² + X²)<br>θ = tan⁻¹(X ÷ R)<br>Complex: Z = R + jX<sub>L</sub> (RL) &nbsp;or&nbsp; R − jX<sub>C</sub> (RC)', true)}
          <p>Ohm’s law still works with Z: I = E ÷ Z.</p>` },
      { kicker: 'Series', title: 'Series RL and RC',
        fig: () => seriesCkt({ ac: true, src: '120 V', parts: [{ k: 'R', name: 'R', val: '40 Ω' }, { k: 'L', name: 'X_L', val: '30 Ω' }] }),
        html: `<ul><li>Same <b>current</b> through everything. Add all the R’s, add all the X’s (of one kind), then use the triangle.</li><li>E<sub>R</sub> = I × R, E<sub>X</sub> = I × X, and E<sub>T</sub> = √(E<sub>R</sub>² + E<sub>X</sub>²). The drops add up to <i>more</i> than the supply, because they peak at different times.</li><li>RL: E leads I by θ. RC: E lags I by θ (Z angle negative).</li></ul>
          ${ex('Example (sample Q5 and Q9)', 'Series RL, E<sub>T</sub> = 120 V, R = 40 Ω, X<sub>L</sub> = 30 Ω', [['', 'Z = √(40² + 30²) = 50 Ω'], ['', 'I = 120 ÷ 50 = 2.4 A'], ['', 'E<sub>R</sub> = 2.4 × 40 = 96 V; E<sub>L</sub> = 2.4 × 30 = 72 V'], ['', 'θ = tan⁻¹(30 ÷ 40) = 36.87° → Z = 50∠36.87° Ω']])}
          ${ex('Two resistors, two coils (sample Q6, Q19)', 'R = 33 Ω and 47 Ω, X<sub>L</sub> = 60 Ω and 30 Ω, 120 V', [['Add like parts:', 'R<sub>T</sub> = 80 Ω; X<sub>LT</sub> = 90 Ω'], ['', 'Z = √(80² + 90²) = 120.42 Ω; θ = tan⁻¹(90 ÷ 80) = 48.37°'], ['', 'I = 120 ÷ 120.42 = 0.9965 A (keep the digits, or 996.5 mA)'], ['', 'drop on 33 Ω = 0.9965 × 33 = 32.89 V']])}` },
      { kicker: 'Parallel', title: 'Parallel RC and RL',
        fig: () => parallelCkt({ ac: true, src: '120 V', parts: [{ k: 'R', name: 'R', val: '40 Ω' }, { k: 'C', name: 'X_C', val: '30 Ω' }] }),
        html: `<ul><li>Same <b>voltage</b> across every branch, and in phase. Work with branch <b>currents</b>.</li></ul>
          ${F('I<sub>R</sub> = E ÷ R<br>I<sub>X</sub> = E ÷ X<br>I<sub>T</sub> = √(I<sub>R</sub>² + I<sub>X</sub>²)<br>Z = E ÷ I<sub>T</sub><br>θ = tan⁻¹(I<sub>X</sub> ÷ I<sub>R</sub>) = tan⁻¹(R ÷ X)<br>PF = I<sub>R</sub> ÷ I<sub>T</sub>', true)}
          ${ex('Example (sample Q13, Q19)', 'Parallel RC, E<sub>T</sub> = 120 V, R = 40 Ω, X<sub>C</sub> = 30 Ω', [['', 'I<sub>R</sub> = 120 ÷ 40 = 3 A; I<sub>C</sub> = 120 ÷ 30 = 4 A'], ['', 'I<sub>T</sub> = √(3² + 4²) = 5 A; Z = 120 ÷ 5 = 24 Ω'], ['', 'θ = tan⁻¹(4 ÷ 3) = 53.13° (current leads); PF = 3 ÷ 5 = 60%'], ['Same answer with complex numbers (product over sum):', 'Z = (40 × 30∠−90°) ÷ (40 − j30) = 1200∠−90° ÷ 50∠−36.87° = 24∠−53.13° Ω']])}
          <div class="warn"><b>Parallel trap.</b> The angle uses <b>R ÷ X</b> (it comes from the currents). In series it is X ÷ R. Same 40 Ω and 30 Ω: series PF = 80%, parallel PF = 60%.</div>` },
      { kicker: 'All three', title: 'RLC and resonance',
        fig: () => seriesCkt({ ac: true, src: 'E', parts: [{ k: 'R', name: 'R', val: '470 Ω' }, { k: 'L', name: 'X_L', val: '207 Ω' }, { k: 'C', name: 'X_C', val: '796 Ω' }] }),
        html: `<p>X<sub>L</sub> points up, X<sub>C</sub> points down, so they cancel:</p>
          ${F('Series: X = X<sub>L</sub> − X<sub>C</sub><br>Z = √(R² + X²)<br>Parallel: I<sub>X</sub> = I<sub>C</sub> − I<sub>L</sub><br>I<sub>T</sub> = √(I<sub>R</sub>² + I<sub>X</sub>²)')}
          <ul><li>X<sub>L</sub> bigger → acts inductive (like RL). X<sub>C</sub> bigger → acts capacitive (like RC).</li><li><b>Resonance</b>: X<sub>L</sub> = X<sub>C</sub>, so Z = R and θ = 0°. It happens at f<sub>r</sub> = 1 ÷ (2π√(LC)).</li></ul>
          ${ex('Example', 'Series R = 470 Ω, X<sub>L</sub> = 207 Ω, X<sub>C</sub> = 796 Ω', [['', 'X = 207 − 796 = −589 Ω (capacitive)'], ['', 'Z = √(470² + 589²) = 753.54 Ω'], ['', 'θ = tan⁻¹(−589 ÷ 470) = −51.41° → Z = 470 − j589 = 753.54∠−51.41° Ω']])}
          ${ex('Parallel example', 'I<sub>R</sub> = 10 mA, I<sub>C</sub> = 15 mA, I<sub>L</sub> = 5 mA', [['', 'I<sub>X</sub> = 15 − 5 = 10 mA (capacitive)'], ['', 'I<sub>T</sub> = √(10² + 10²) = 14.14 mA, leading by 45°']])}` },
    ],
  },
  power: {
    id: 'power', title: 'The power triangle: P, Q, S, PF', icon: '△', minutes: 7, tagline: 'True, reactive and apparent power, and the power factor.',
    sections: [
      { kicker: 'Three powers', title: 'P, Q and S',
        fig: () => rightTri({ base: 'P (W)', up: 'Q (VAR)', hyp: 'S (VA)', title: 'Power triangle: P across, Q up, S the hypotenuse' }),
        html: `<table class="map"><thead><tr><th></th><th>Where</th><th>Unit</th><th>Formulas</th></tr></thead><tbody>
          <tr><td><b>P</b> true</td><td>resistors (heat, work)</td><td>W</td><td>I²R, E<sub>R</sub>·I, E·I·cos θ</td></tr>
          <tr><td><b>Q</b> reactive</td><td>L and C (stored, returned)</td><td>VAR</td><td>I²X, E<sub>X</sub>·I, E·I·sin θ</td></tr>
          <tr><td><b>S</b> apparent</td><td>what the supply delivers</td><td>VA</td><td>E·I, I²Z</td></tr></tbody></table>
          ${F('S = √(P² + Q²)<br>PF = P ÷ S = cos θ', true)}
          <p>Reactive power is also called <b>wattless</b> or <b>quadrature</b> power. In RLC, Q<sub>net</sub> = Q<sub>L</sub> − Q<sub>C</sub>.</p>
          <p class="small muted">What exact formula sheet is handed out in the exam room is unconfirmed (earlier notes mentioned P, Q and S only, while the pre-test PDF also shows wye–delta, RC/RL transients, and impedance/phase summaries). Memorise the core formulas so you’re covered either way.</p>` },
      { kicker: 'Power factor', title: 'Power factor',
        html: `<ul><li>PF = 1 (100%): purely resistive, θ = 0°. PF = 0: purely reactive.</li><li>Series: PF = R ÷ Z. Parallel: PF = I<sub>R</sub> ÷ I<sub>T</sub>.</li><li>Inductive loads (motors) have a <b>lagging</b> PF; capacitive loads a <b>leading</b> PF.</li><li>Low PF means the supply carries extra current for the same useful power. Industry aims for about 95% or better.</li></ul>
          ${ex('Example (sample Q7 style)', 'Series RL, 120 V, R = 40 Ω, X<sub>L</sub> = 30 Ω, I = 2.4 A', [['', 'P = 2.4² × 40 = 230.4 W'], ['', 'Q = 2.4² × 30 = 172.8 VAR'], ['', 'S = 120 × 2.4 = 288 VA; check √(230.4² + 172.8²) = 288 ✓'], ['', 'PF = 230.4 ÷ 288 = 80%; θ = 36.87° lagging']])}` },
      { kicker: 'Adding loads', title: 'Several parts: add P’s, add Q’s',
        html: `${ex('Example (sample RL Q20)', 'Resistors use 7 W and 12 W; coils take 15 VAR and 8 VAR; E = 240 V. Find I.', [['', 'P = 19 W; Q = 23 VAR'], ['', 'S = √(19² + 23²) = 29.83 VA'], ['S = E × I, so', 'I = S ÷ E = 29.83 ÷ 240 = 0.12 A']])}
          <div class="warn"><b>Two slips in the sample keys</b>, so you don’t get thrown:<br>• RL Q20: the key’s 8.045 A is E ÷ S (240 ÷ 29.83), which isn’t a current. The working above gives 0.12 A.<br>• RC Q6 (parallel RC, 120 V, R = 300 Ω, X<sub>C</sub> = 400 Ω): P = E² ÷ R = 120² ÷ 300 = 48 W. The key’s 36 is Q (36 VAR). Ask your instructor if you see these on the real test.</div>` },
    ],
  },
  rc: {
    id: 'rc', title: 'Capacitors & RC on DC', icon: '⊣⊢', minutes: 8, tagline: 'τ = RC, 5τ, the 63% points, charge and discharge.',
    sections: [
      { kicker: 'The part', title: 'What a capacitor does',
        html: `<p>Two metal plates with an insulator (the <b>dielectric</b>) between them. It stores energy in an <b>electric field</b> and <b>opposes changes in voltage</b>: its voltage can’t jump.</p>
          ${F('Q = C × V &nbsp;&nbsp; (coulombs = farads × volts)')}
          <ul><li>Unit: farad (F). Real parts are µF, nF or pF.</li><li>More plate area or a better dielectric → more C. Plates further apart → less C.</li><li>Electrolytics are polarised (+ lead matters). A capacitor can hold a dangerous charge: discharge it before handling.</li></ul>` },
      { kicker: 'Combining', title: 'Series and parallel capacitors',
        html: `${F('Parallel: C<sub>T</sub> = C<sub>1</sub> + C<sub>2</sub> + …<br>Series: 1/C<sub>T</sub> = 1/C<sub>1</sub> + 1/C<sub>2</sub> + … &nbsp;(the opposite of resistors)', true)}
          <p>In series every capacitor holds the <b>same charge</b> Q<sub>T</sub>, and the smallest capacitor takes the biggest voltage (V = Q ÷ C).</p>
          ${ex('Example', '10 µF and 40 µF in series on 20 V', [['', 'C<sub>T</sub> = (10 × 40) ÷ (10 + 40) = 8 µF'], ['', 'Q = 8 µF × 20 V = 160 µC (on each)'], ['', 'V<sub>1</sub> = 160 ÷ 10 = 16 V; V<sub>2</sub> = 160 ÷ 40 = 4 V; 16 + 4 = 20 ✓']])}` },
      { kicker: 'Charging', title: 'Charging through a resistor',
        fig: () => switchCkt({ k: 'C', src: '12 V', r1: '2.2 kΩ', val: '10 µF', closed: true }) + expCurve({ kind: 'rise', label: 'V_C while charging' }),
        html: `<ul><li>At the instant the switch closes: V<sub>C</sub> = 0, so all of E is across R and the current is at its <b>maximum</b>, E ÷ R.</li><li>As V<sub>C</sub> rises, the current falls. After <b>5τ</b> V<sub>C</sub> = E and I = 0: the capacitor acts like an <b>open circuit</b>.</li></ul>
          ${F('τ = R × C<br>V<sub>C</sub> = E(1 − e<sup>−t/τ</sup>)<br>I = (E ÷ R)e<sup>−t/τ</sup><br>V<sub>R</sub> = E − V<sub>C</sub>', true)}
          <table class="map"><thead><tr><th>after</th><th>1τ</th><th>2τ</th><th>3τ</th><th>4τ</th><th>5τ</th></tr></thead><tbody><tr><td>charged</td><td>63.2%</td><td>86.5%</td><td>95.0%</td><td>98.2%</td><td>99.3%</td></tr></tbody></table>
          ${ex('Example', 'E = 12 V, R = 2.2 kΩ, C = 10 µF, t = 33 ms', [['', 'τ = 2.2 kΩ × 10 µF = 22 ms; full charge ≈ 5τ = 110 ms'], ['', 't ÷ τ = 33 ÷ 22 = 1.5'], ['', 'V<sub>C</sub> = 12(1 − e<sup>−1.5</sup>) = 12 × 0.7769 = 9.32 V'], ['', 'V<sub>R</sub> = 12 − 9.32 = 2.68 V; I = 2.68 V ÷ 2.2 kΩ = 1.22 mA']])}` },
      { kicker: 'Discharging', title: 'Discharging',
        fig: () => expCurve({ kind: 'fall', label: 'V_C while discharging' }),
        html: `${F('V<sub>C</sub> = V<sub>0</sub> e<sup>−t/τ</sup><br>I = (V<sub>0</sub> ÷ R)e<sup>−t/τ</sup>')}
          <p>After 1τ only <b>36.8%</b> is left; after 5τ it’s gone (0.7%). The discharge τ uses the resistor the discharge current flows through, so it can differ from the charge τ.</p>
          ${ex('Example', '10 µF charged to 12 V, discharged through 4.7 kΩ, t = 94 ms', [['', 'τ = 4.7 kΩ × 10 µF = 47 ms; t ÷ τ = 2'], ['', 'V<sub>C</sub> = 12 × e<sup>−2</sup> = 12 × 0.1353 = 1.62 V']])}
          <div class="warn"><b>While discharging</b>, the resistor sits straight across the capacitor, so V<sub>R</sub> = V<sub>C</sub> (not E − V<sub>C</sub>).</div>` },
    ],
  },
  rl: {
    id: 'rl', title: 'Inductors & RL on DC', icon: '⌇', minutes: 6, tagline: 'τ = L ÷ R: the coil fights changes in current.',
    sections: [
      { kicker: 'The part', title: 'What an inductor does',
        html: `<p>A coil of wire. Current builds a <b>magnetic field</b>; when the current changes, the changing field induces a voltage that <b>opposes the change</b>. A steady current is not opposed at all.</p>
          <ul><li>Unit: henry (H); usually mH or µH.</li><li>Combine like resistors: series add (L<sub>T</sub> = L<sub>1</sub> + L<sub>2</sub>), parallel use reciprocals (if their fields don’t interact).</li><li>Q factor of a coil = X<sub>L</sub> ÷ its wire resistance: higher is better.</li></ul>` },
      { kicker: 'Energising', title: 'Switching on',
        fig: () => switchCkt({ k: 'L', src: '24 V', r1: '1.2 kΩ', val: '60 mH', closed: true }) + expCurve({ kind: 'rise', label: 'I_L while energising' }),
        html: `<ul><li>At t = 0 the current is still 0: the coil acts like an <b>open circuit</b>, V<sub>L</sub> = E.</li><li>After 5τ the current is steady at E ÷ R: an ideal coil acts like a <b>short</b>, V<sub>L</sub> = 0.</li></ul>
          ${F('τ = L ÷ R<br>I = I<sub>max</sub>(1 − e<sup>−t/τ</sup>), I<sub>max</sub> = E ÷ R<br>V<sub>L</sub> = E e<sup>−t/τ</sup><br>V<sub>R</sub> = E − V<sub>L</sub>', true)}
          ${ex('Example', 'E = 24 V, R = 1.2 kΩ, L = 60 mH, t = 50 µs', [['', 'τ = 60 mH ÷ 1.2 kΩ = 50 µs; I<sub>max</sub> = 24 ÷ 1.2 k = 20 mA'], ['t = 1τ:', 'I = 20 × (1 − e<sup>−1</sup>) = 20 × 0.632 = 12.64 mA'], ['', 'V<sub>L</sub> = 24 × e<sup>−1</sup> = 8.83 V; V<sub>R</sub> = 24 − 8.83 = 15.17 V']])}` },
      { kicker: 'De-energising', title: 'Switching off',
        html: `${F('I = I<sub>0</sub> e<sup>−t/τ</sup> &nbsp; (τ = L ÷ R of the path the current decays through)')}
          <p>The collapsing field keeps the current flowing the same way. If the switch just opens, there is nowhere for it to go and the voltage <b>spikes</b>, which can arc across the switch. A diode across the coil gives the current a safe path.</p>
          <table class="map"><thead><tr><th></th><th>Capacitor (RC)</th><th>Inductor (RL)</th></tr></thead><tbody>
          <tr><td>τ</td><td>R × C</td><td>L ÷ R</td></tr><tr><td>can’t change instantly</td><td>voltage</td><td>current</td></tr>
          <tr><td>at switch-on acts like</td><td>a short (V<sub>C</sub> = 0)</td><td>an open (I = 0)</td></tr><tr><td>after 5τ acts like</td><td>an open</td><td>a short</td></tr></tbody></table>` },
    ],
  },
  threephase: {
    id: 'threephase', title: 'Wye–delta & 3-phase', icon: 'Y', minutes: 5, tagline: 'Δ ⇄ Y conversion and 208/120 V wye systems.',
    sections: [
      { kicker: 'Supply', title: 'Single, split and three-phase', fig: () => threePhaseFig(),
        html: `<ul><li><b>Single-phase</b>: one hot and a neutral (120 V in North America).</li><li><b>Homes</b>: two 120 V hots and a neutral give 120 V circuits and a 240 V circuit.</li><li><b>Three-phase</b>: three hots peaking <b>120°</b> apart, so power never drops to zero. Used for big motors and industry; less copper for the power moved.</li></ul>
          ${F('Wye (4-wire): V<sub>line</sub> = √3 × V<sub>phase</sub> &nbsp; → 120 V × 1.732 = 208 V')}
          <p>A <b>wye</b> has a neutral, so you get 120 V line-to-neutral and 208 V line-to-line. A plain <b>delta</b> has no neutral: line-to-line voltages only.</p>` },
      { kicker: 'Networks', title: 'Delta ⇄ wye conversion', fig: () => wyeDeltaFig(),
        html: `${F('Δ → Y: R<sub>A</sub> = (R<sub>AB</sub> × R<sub>CA</sub>) ÷ (R<sub>AB</sub> + R<sub>BC</sub> + R<sub>CA</sub>) &nbsp;(the two sides touching A, over the sum)<br>Y → Δ: R<sub>AB</sub> = (R<sub>A</sub>R<sub>B</sub> + R<sub>B</sub>R<sub>C</sub> + R<sub>C</sub>R<sub>A</sub>) ÷ R<sub>C</sub> &nbsp;(over the arm opposite)', true)}
          <p>Balanced (all equal): R<sub>Y</sub> = R<sub>Δ</sub> ÷ 3. Converting is how you solve a bridge that won’t reduce with series and parallel (Lab 7).</p>
          ${ex('Example', 'Δ: R<sub>AB</sub> = 30 Ω, R<sub>BC</sub> = 60 Ω, R<sub>CA</sub> = 90 Ω', [['', 'Sum = 180 Ω'], ['', 'R<sub>A</sub> = 30 × 90 ÷ 180 = 15 Ω; R<sub>B</sub> = 30 × 60 ÷ 180 = 10 Ω; R<sub>C</sub> = 60 × 90 ÷ 180 = 30 Ω'], ['Check back:', '(15·10 + 10·30 + 30·15) ÷ 30 = 900 ÷ 30 = 30 Ω = R<sub>AB</sub> ✓']])}` },
    ],
  },
};

/** Course order on the later-topics section (matches Brightspace Units 9-14a + Complex numbers). */
export const ORDER = ['threephase', 'rc', 'rl', 'ac', 'complex', 'reactance', 'impedance', 'power'];
export const TOPIC_NAMES = { complex: 'Complex numbers', ac: 'AC basics', reactance: 'Reactance', impedance: 'Impedance', power: 'Power triangle', rc: 'RC on DC', rl: 'RL on DC', threephase: 'Wye–delta & 3-phase' };
