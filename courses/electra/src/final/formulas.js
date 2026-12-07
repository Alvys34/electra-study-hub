// formulas.js - the printable one-page summary for Test 2 (#/final/formulas), in our own words.
// What exact formula sheet is handed out in the exam room is unconfirmed: this is for studying, not to bring in.

export const FORMULAS = [
  { title: 'Complex numbers', rows: [
    ['Rect → polar', 'M = √(a² + b²) &nbsp; θ = tan⁻¹(b ÷ a), then fix the quadrant'],
    ['Quadrant fix', 'Sketch first. If a &lt; 0, the calculator’s tan⁻¹ is off by 180°: b &gt; 0 add 180°, b &lt; 0 subtract 180°'],
    ['Polar → rect', 'a = M cos θ &nbsp; b = M sin θ'],
    ['On the axes', 'j = 1∠90° · −j = 1∠−90° · −1 = 1∠180°'],
    ['Operations', '± in rectangular · × ÷ in polar (× adds angles, ÷ subtracts) · 1/(M∠θ) = (1/M)∠−θ'],
  ] },
  { title: 'AC basics', rows: [
    ['Sizes', 'V<sub>pp</sub> = 2V<sub>p</sub> · V<sub>rms</sub> = 0.707V<sub>p</sub> · V<sub>p</sub> = 1.414V<sub>rms</sub> · V<sub>avg</sub> = 0.637V<sub>p</sub>'],
    ['Timing', 'T = 1 ÷ f · ω = 2πf (377 rad/s at 60 Hz)'],
    ['Instant', 'v = V<sub>p</sub> sin θ · θ = 360° × t ÷ T · 2π rad = 360°'],
  ] },
  { title: 'Reactance', rows: [
    ['Coil', 'X<sub>L</sub> = 2πfL · L = X<sub>L</sub> ÷ 2πf · voltage leads (ELI)'],
    ['Capacitor', 'X<sub>C</sub> = 1 ÷ 2πfC · C = 1 ÷ 2πfX<sub>C</sub> · current leads (ICE)'],
    ['Ohm’s law', 'I = E ÷ X · same-kind reactances combine like resistors'],
  ] },
  { title: 'Series RL / RC / RLC', rows: [
    ['Impedance', 'Z = √(R² + X²) · X = X<sub>L</sub> − X<sub>C</sub> · Z = R + jX<sub>L</sub> − jX<sub>C</sub>'],
    ['Angle', 'θ = tan⁻¹(X ÷ R) · + inductive (E leads), − capacitive (E lags)'],
    ['Current, drops', 'I = E ÷ Z · E<sub>R</sub> = IR · E<sub>X</sub> = IX · E = √(E<sub>R</sub>² + E<sub>X</sub>²)'],
    ['Resonance', 'X<sub>L</sub> = X<sub>C</sub> → Z = R · f<sub>r</sub> = 1 ÷ 2π√(LC)'],
  ] },
  { title: 'Parallel RL / RC / RLC', rows: [
    ['Branches', 'I<sub>R</sub> = E ÷ R · I<sub>L</sub> = E ÷ X<sub>L</sub> · I<sub>C</sub> = E ÷ X<sub>C</sub> · I<sub>X</sub> = I<sub>C</sub> − I<sub>L</sub>'],
    ['Total', 'I<sub>T</sub> = √(I<sub>R</sub>² + I<sub>X</sub>²) · Z = E ÷ I<sub>T</sub> = RX ÷ √(R² + X²)'],
    ['Angle, PF', 'θ = tan⁻¹(I<sub>X</sub> ÷ I<sub>R</sub>) = tan⁻¹(R ÷ X) · PF = I<sub>R</sub> ÷ I<sub>T</sub>'],
  ] },
  { title: 'Power triangle', rows: [
    ['True P (W)', 'I²R = E<sub>R</sub>I = EI cos θ'],
    ['Reactive Q (VAR)', 'I²X = E<sub>X</sub>I = EI sin θ · Q<sub>net</sub> = Q<sub>L</sub> − Q<sub>C</sub>'],
    ['Apparent S (VA)', 'EI = I²Z = √(P² + Q²)'],
    ['Power factor', 'PF = P ÷ S = cos θ (series R ÷ Z, parallel I<sub>R</sub> ÷ I<sub>T</sub>)'],
  ] },
  { title: 'RC on DC', rows: [
    ['Basics', 'Q = CV · parallel C add · series 1/C<sub>T</sub> = Σ 1/C'],
    ['Time', 'τ = RC · full after 5τ · 63.2 / 86.5 / 95 / 98.2 / 99.3%'],
    ['Charge', 'V<sub>C</sub> = E(1 − e<sup>−t/τ</sup>) · I = (E ÷ R)e<sup>−t/τ</sup> · V<sub>R</sub> = E − V<sub>C</sub>'],
    ['Discharge', 'V<sub>C</sub> = V<sub>0</sub>e<sup>−t/τ</sup> (36.8% left after 1τ)'],
  ] },
  { title: 'RL on DC', rows: [
    ['Time', 'τ = L ÷ R · steady after 5τ'],
    ['Build', 'I = (E ÷ R)(1 − e<sup>−t/τ</sup>) · V<sub>L</sub> = E e<sup>−t/τ</sup>'],
    ['Decay', 'I = I<sub>0</sub>e<sup>−t/τ</sup> · series L add · parallel 1/L<sub>T</sub> = Σ 1/L'],
  ] },
  { title: 'Wye–delta, 3-phase', rows: [
    ['Wye', 'V<sub>line</sub> = √3 × V<sub>phase</sub> (120 → 208 V)'],
    ['Δ → Y', 'R<sub>A</sub> = R<sub>AB</sub>R<sub>CA</sub> ÷ (R<sub>AB</sub> + R<sub>BC</sub> + R<sub>CA</sub>)'],
    ['Y → Δ', 'R<sub>AB</sub> = (R<sub>A</sub>R<sub>B</sub> + R<sub>B</sub>R<sub>C</sub> + R<sub>C</sub>R<sub>A</sub>) ÷ R<sub>C</sub> · balanced R<sub>Y</sub> = R<sub>Δ</sub> ÷ 3'],
  ] },
];
