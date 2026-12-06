// drills.js - the no-calculator toolkit: one short lesson and one problem generator per skill the lab
// test needs. Every generator takes a seeded random function and returns:
//   { q, fig?, parts: [{ label, unit, ans, tol?, est? } | { label, choices: [..], ans: index }], steps: [html] }
// Numbers are picked so they can be done on paper. Pure (no DOM), checked by tests/labtest.test.js.
import { tidy, show, sig, isRounded, divWork, mulWork, posWork, decimals, sigDigits } from './handmath.js';
import { DIGITS, MULT, TOL, KIT_R, encode, decode, decodeSteps, resistorArt, bandText } from './colorcode.js';

const K = r => tidy(r / 1000);                         // ohms -> kΩ number
const kOhm = r => (r >= 1000 ? `${show(K(r), 4)} kΩ` : `${show(r, 4)} Ω`);
const clean = (x, d = 2) => decimals(x) <= d;           // at most d decimals
const MID = KIT_R.filter(r => r >= 220 && r <= 10e3);   // the values the bench circuits use
const MIDK = MID.map(K);
const num = (label, unit, ans, o = {}) => ({ label, unit, ans: tidy(ans), ...o });
const choice = (label, choices, ans) => ({ label, choices, ans });
/** Retry a generator until its numbers pass `ok` (keeps every problem hand-friendly). */
function until(r, make, ok, tries = 400) {
  for (let i = 0; i < tries; i++) { const v = make(); if (ok(v)) return v; }
  throw new Error('drill generator could not find friendly numbers');
}

export const TOPICS = [
  /* ------------------------------------------------------------ prefixes */
  {
    id: 'prefix', title: 'Prefix shortcuts', labs: [3, 4, 8], short: 'V ÷ kΩ = mA, mA × kΩ = V, kΩ × µF = ms',
    lesson: `<p>Keep resistance in <b>kΩ</b> and current in <b>mA</b>. Then the powers of ten cancel and you never write a zero.</p>
      <div class="formula">V ÷ kΩ = mA  ·  mA × kΩ = V  ·  V ÷ mA = kΩ<br>kΩ × µF = ms  ·  V × mA = mW</div>
      <p class="tip"><b>Example:</b> 12 V across 4 kΩ → 12 ÷ 4 = <b>3 mA</b>. No 0.003, no 4000.</p>`,
    gen(r) {
      const kind = r.pick(['I', 'V', 'R', 'tau', 'P']);
      if (kind === 'tau') {
        const [R, C] = until(r, () => [r.pick([1, 2.2, 4.7, 10, 47, 100]), r.pick([100, 47, 10, 1, 0.1])], ([R, C]) => sigDigits(tidy(R * C)) <= 3);
        const t = tidy(R * C);
        return { q: `R = ${R} kΩ and C = ${C} µF. What is the time constant τ = RC?`, parts: [num('τ', 'ms', t)],
          steps: [`kΩ × µF gives ms (10³ × 10⁻⁶ = 10⁻³).`, mulWork(R, C, 'ms').text + (t >= 1000 ? ` That’s ${show(t / 1000, 4)} s.` : '')] };
      }
      const [I, R] = until(r, () => [r.pick([0.5, 1, 1.2, 1.5, 2, 2.5, 3, 4, 5]), r.pick(MIDK.filter(x => x >= 1))], ([i, R]) => i * R <= 15 && clean(i * R, 3));
      const V = tidy(I * R);
      if (kind === 'I') {
                return { q: `${show(V, 4)} V across ${show(R, 4)} kΩ. What current flows?`, parts: [num('I', 'mA', I)],
          steps: [`V ÷ kΩ = mA, so I = ${show(V, 4)} ÷ ${show(R, 4)}.`, divWork(V, R, 'mA').text] };
      }
      if (kind === 'V') {
        return { q: `${show(I, 3)} mA flows through ${show(R, 4)} kΩ. What is the voltage across it?`, parts: [num('V', 'V', V)],
          steps: [`mA × kΩ = V, so V = ${show(I, 3)} × ${show(R, 4)}.`, mulWork(I, R, 'V').text] };
      }
      if (kind === 'R') {
                return { q: `The voltmeter reads ${show(V, 4)} V and the ammeter reads ${show(I, 3)} mA. What resistance is that (Ohm’s law, Lab 3)?`, parts: [num('R', 'kΩ', R)],
          steps: [`V ÷ mA = kΩ, so R = ${show(V, 4)} ÷ ${show(I, 3)}.`, divWork(V, I, 'kΩ').text] };
      }
      const Vp = r.pick([2, 4, 5, 6, 8, 9, 10, 12]), Ip = r.pick([0.5, 1, 1.5, 2, 2.5, 3, 4]);
      const P = tidy(Vp * Ip);
      return { q: `${Vp} V across a resistor and ${Ip} mA through it. What power does it use?`, parts: [num('P', 'mW', P)],
        steps: [`V × mA = mW, so P = ${Vp} × ${Ip}.`, mulWork(Vp, Ip, 'mW').text, `A ¼ W resistor is fine up to 250 mW.`] };
    },
  },
  /* ------------------------------------------------------------ colour code */
  {
    id: 'color', title: 'Colour code ↔ value', labs: [1, 3], short: '4- and 5-band, both ways',
    lesson: `<p><b>4-band:</b> digit, digit, multiplier (number of zeros), tolerance. <b>5-band:</b> three digits, then multiplier, then tolerance.</p>
      <div class="formula">black 0 · brown 1 · red 2 · orange 3 · yellow 4 · green 5 · blue 6 · violet 7 · grey 8 · white 9<br>gold ±5% · silver ±10% · brown ±1% · red ±2%</div>
      <p class="tip"><b>Example:</b> yellow, violet, red, gold → 4, 7, two zeros → 4700 Ω = <b>4.7 kΩ ±5%</b>. Read from the end <i>away</i> from the gold band.</p>`,
    gen(r) {
      const R = r.pick(KIT_R);
      const kind = r.pick(['d4', 'd4', 'd5', 'enc']);
      const unit = R >= 1000 ? 'kΩ' : 'Ω', val = R >= 1000 ? K(R) : R;
      if (kind === 'enc') {
        const b = encode(R, 4);
        const mults = ['black', 'brown', 'red', 'orange', 'yellow'];
        return {
          q: `Which bands does a <b>${kOhm(R)}</b> ±5% resistor have? (4-band)`,
          parts: [choice('1st band', DIGITS.slice(1), DIGITS.indexOf(b[0]) - 1), choice('2nd band', DIGITS, DIGITS.indexOf(b[1])), choice('3rd band (multiplier)', mults, mults.indexOf(b[2]))],
          steps: [`Write it in ohms: ${R.toLocaleString('en-US')} Ω.`, `First two digits: ${String(R).slice(0, 2)} → ${b[0]}, ${b[1]}.`,
            `Zeros after them: ${Math.round(Math.log10(MULT[b[2]]))} → ${b[2]}. Gold for ±5%.`, `Answer: <b>${bandText(b)}</b>.`],
        };
      }
      const b = encode(R, kind === 'd5' ? 5 : 4);
      return { q: `What is this resistor’s value? (${kind === 'd5' ? '5-band' : '4-band'})`, fig: resistorArt(b), bands: b,
        parts: [num('R', unit, val)], steps: [...decodeSteps(b)] };
    },
  },
  /* ------------------------------------------------------------ tolerance */
  {
    id: 'tol', title: 'Tolerance range', labs: [1, 3], short: 'R<sub>min</sub>, R<sub>max</sub> and “in spec?”',
    lesson: `<p>10% of a value: move the decimal point one place left. 5% is half of that. 1% is two places left.</p>
      <div class="formula">R<sub>min</sub> = R − tol% of R  ·  R<sub>max</sub> = R + tol% of R</div>
      <p class="tip"><b>Example:</b> 4.7 kΩ ±5% → 10% = 0.47, 5% = 0.235 → <b>4.465 to 4.935 kΩ</b>.</p>`,
    gen(r) {
      const R = r.pick(MID), tc = r.pick(['gold', 'gold', 'silver', 'brown', 'red']), t = TOL[tc];
      const val = R >= 1000 ? K(R) : R, unit = R >= 1000 ? 'kΩ' : 'Ω';
      const d = tidy(val * t / 100);
      const mode = r.pick(['range', 'spec']);
      const steps = [
        t === 5 ? `10% of ${show(val, 4)} = ${show(val / 10, 4)} (move the point). Half of that is 5% = ${show(d, 4)}.`
          : t === 10 ? `10% of ${show(val, 4)} = ${show(d, 4)} (move the point one place).`
            : `1% of ${show(val, 4)} = ${show(val / 100, 4)} (move the point two places)${t === 2 ? `, so 2% = ${show(d, 4)}` : ''}.`,
        `R<sub>min</sub> = ${show(val, 4)} − ${show(d, 4)} = <b>${show(val - d, 4)} ${unit}</b>; R<sub>max</sub> = ${show(val, 4)} + ${show(d, 4)} = <b>${show(val + d, 4)} ${unit}</b>.`,
      ];
      if (mode === 'range') {
        return { q: `A ${kOhm(R)} resistor has a <b>${tc}</b> tolerance band (±${t}%). What is its allowed range?`,
          parts: [num('R<sub>min</sub>', unit, val - d), num('R<sub>max</sub>', unit, val + d)], steps };
      }
      const inSpec = r() < 0.5;
      const off = inSpec ? r.pick([0.2, 0.4, 0.6, 0.8]) : r.pick([1.2, 1.4, 1.6]);
      const m = tidy(sig(val + (r() < 0.5 ? -1 : 1) * d * off, 3));
      const ok = m >= val - d - 1e-9 && m <= val + d + 1e-9;
      return { q: `A ${kOhm(R)} ±${t}% (${tc}) resistor measures <b>${show(m, 4)} ${unit}</b> on the ohmmeter. Is it within the manufacturer’s tolerance?`,
        parts: [choice('In spec?', ['Yes, in spec', 'No, out of spec'], ok ? 0 : 1)],
        steps: [...steps, `${show(m, 4)} ${unit} is ${ok ? 'inside' : 'outside'} that range, so <b>${ok ? 'yes, in spec' : 'no, out of spec'}</b>.`] };
    },
  },
  /* ------------------------------------------------------------ series */
  {
    id: 'series', title: 'Series sums', labs: [2, 4], short: 'Add them up, in one unit',
    lesson: `<p>Series: one path, so the resistances simply add. Put everything in <b>kΩ</b> first (220 Ω = 0.22 kΩ).</p>
      <div class="formula">R<sub>T</sub> = R<sub>1</sub> + R<sub>2</sub> + R<sub>3</sub> + …</div>
      <p class="tip"><b>Example (Lab 4):</b> 220 Ω + 470 Ω + 820 Ω = 0.22 + 0.47 + 0.82 = <b>1.51 kΩ</b>.</p>`,
    gen(r) {
      const n = r.int(2, 4);
      const rs = r.shuffle(MID).slice(0, n);
      const T = tidy(rs.reduce((a, b) => a + K(b), 0));
      return { q: `Total resistance of ${rs.map(kOhm).join(' + ')} in series?`, parts: [num('R<sub>T</sub>', 'kΩ', T)],
        steps: [`In kΩ: ${rs.map(x => show(K(x), 4)).join(' + ')}.`, `Add: <b>${show(T, 4)} kΩ</b>${T < 1 ? ` (= ${show(T * 1000, 4)} Ω)` : ''}.`] };
    },
  },
  /* ------------------------------------------------------------ equal parallel */
  {
    id: 'equal', title: 'Equal resistors in parallel', labs: [5], short: 'R ÷ N',
    lesson: `<p>N equal resistors in parallel: divide one of them by N. Two equal ones: halve it.</p>
      <div class="formula">R<sub>T</sub> = R ÷ N</div>
      <p class="tip"><b>Example:</b> three 3.3 kΩ in parallel → 3.3 ÷ 3 = <b>1.1 kΩ</b>.</p>`,
    gen(r) {
      const [R, N] = until(r, () => [r.pick(MIDK), r.int(2, 4)], ([R, N]) => clean(R / N, 3) && sigDigits(tidy(R / N)) <= 3);
      const T = tidy(R / N);
      return { q: `${N} × ${show(R, 4)} kΩ resistors, all in parallel. R<sub>T</sub>?`, parts: [num('R<sub>T</sub>', 'kΩ', T)],
        steps: [`Equal resistors: R ÷ N = ${show(R, 4)} ÷ ${N}.`, divWork(R, N, 'kΩ').text, `Less than one resistor on its own ✓.`] };
    },
  },
  /* ------------------------------------------------------------ product over sum */
  {
    id: 'pos', title: 'Product over sum', labs: [5, 6], short: 'Two in parallel, and the sanity check',
    lesson: `<p>Two resistors in parallel: multiply them, divide by their sum. The answer is <b>always less than the smaller one</b>; use that to catch mistakes.</p>
      <div class="formula">R<sub>T</sub> = (R<sub>1</sub> × R<sub>2</sub>) ÷ (R<sub>1</sub> + R<sub>2</sub>)</div>
      <p class="tip"><b>Example:</b> 2.2 kΩ ∥ 3.3 kΩ → 7.26 ÷ 5.5 = <b>1.32 kΩ</b> (less than 2.2 ✓).</p>`,
    gen(r) {
      if (r() < 0.3) {
        const [a, b] = r.shuffle(MIDK.filter(x => x >= 1)).slice(0, 2).sort((x, y) => x - y);
        const t = tidy((a * b) / (a + b));
        const right = `${show(sig(t, 2), 3)} kΩ`;
        const opts = r.shuffle([right, `${show(a + b, 3)} kΩ`, `${show(tidy((a + b) / 2), 3)} kΩ`, `${show(b, 3)} kΩ`]);
        return { q: `Without working it out: which one could be ${show(a, 3)} kΩ ∥ ${show(b, 3)} kΩ?`, parts: [choice('R<sub>T</sub>', opts, opts.indexOf(right))],
          steps: [`Parallel is always <b>less than the smallest</b> resistor (${show(a, 3)} kΩ).`, `Only ${right} is below ${show(a, 3)} kΩ, so that’s it. (Exact: ${posWork(a, b).text})`] };
      }
      const pairs = [[1, 1], [2.2, 2.2], [4.7, 4.7], [10, 10], [3.3, 3.3], [6.8, 6.8], [2.2, 3.3], [1, 4], [3, 6], [4, 12], [6, 12], [10, 15], [2, 3], [4, 6], [10, 40], [5, 20], [1.5, 3], [2, 8]];
      const [a, b] = r.shuffle(r.pick(pairs));
      const w = posWork(a, b);
      return { q: `${show(a, 3)} kΩ ∥ ${show(b, 3)} kΩ. R<sub>T</sub>?`, parts: [num('R<sub>T</sub>', 'kΩ', w.r)], steps: [w.text] };
    },
  },
  /* ------------------------------------------------------------ voltage divider */
  {
    id: 'vdiv', title: 'Voltage divider by ratio', labs: [4, 6], short: 'V<sub>x</sub> = V<sub>s</sub> × R<sub>x</sub> ÷ R<sub>T</sub>',
    lesson: `<p>In series, each resistor takes a share of the supply in proportion to its size. Bigger R, bigger share.</p>
      <div class="formula">V<sub>x</sub> = V<sub>s</sub> × R<sub>x</sub> ÷ R<sub>T</sub></div>
      <p class="tip"><b>Shortcut:</b> work out I = V<sub>s</sub> ÷ R<sub>T</sub> once, then V<sub>x</sub> = I × R<sub>x</sub> for every resistor. Example: 1 kΩ and 2.2 kΩ on 12 V → I = 12 ÷ 3.2 = 3.75 mA → V<sub>2.2k</sub> = 3.75 × 2.2 = <b>8.25 V</b>.</p>`,
    gen(r) {
      const [Vs, rs, i] = until(r, () => {
        const n = r() < 0.6 ? 2 : 3;
        return [r.pick([5, 6, 9, 10, 12]), r.shuffle(MIDK).slice(0, n), r.int(0, n - 1)];
      }, ([Vs, rs, i]) => { const T = rs.reduce((a, b) => a + b, 0); const I = Vs / T; return clean(I, 2) && clean(I * rs[i], 3) && Vs / T <= 20; });
      const T = tidy(rs.reduce((a, b) => a + b, 0)), I = tidy(Vs / T), Vx = tidy(I * rs[i]);
      return { q: `${rs.map(x => `${show(x, 4)} kΩ`).join(', ')} in series on ${Vs} V. Voltage across the <b>${show(rs[i], 4)} kΩ</b>?`,
        parts: [num(`V`, 'V', Vx)],
        steps: [`R<sub>T</sub> = ${rs.map(x => show(x, 4)).join(' + ')} = ${show(T, 4)} kΩ.`, `I = V<sub>s</sub> ÷ R<sub>T</sub>. ${divWork(Vs, T, 'mA').text}`,
          `V = I × R. ${mulWork(I, rs[i], 'V').text}`, `Sanity: it’s ${show(rs[i] / T * 100, 2)}% of the resistance, so about ${show(rs[i] / T * 100, 2)}% of ${Vs} V ✓.`] };
    },
  },
  /* ------------------------------------------------------------ current divider */
  {
    id: 'idiv', title: 'Current divider', labs: [5, 6], short: 'The other resistor goes on top',
    lesson: `<p>Two branches share the total current. The <b>smaller</b> resistor takes the <b>bigger</b> current.</p>
      <div class="formula">I<sub>1</sub> = I<sub>T</sub> × R<sub>2</sub> ÷ (R<sub>1</sub> + R<sub>2</sub>)  ·  or I<sub>x</sub> = I<sub>T</sub> × R<sub>T</sub> ÷ R<sub>x</sub></div>
      <p class="tip"><b>Example:</b> 6 mA into 1 kΩ ∥ 2 kΩ → the 1 kΩ gets 6 × 2 ÷ 3 = <b>4 mA</b>, the 2 kΩ gets 2 mA. 4 + 2 = 6 ✓ (KCL).</p>`,
    gen(r) {
      const [IT, a, b] = until(r, () => [r.pick([1, 2, 3, 4, 5, 6, 8, 10, 12]), ...r.shuffle(MIDK).slice(0, 2)],
        ([IT, a, b]) => clean(IT * b / (a + b), 2));
      const I1 = tidy(IT * b / (a + b)), I2 = tidy(IT - I1);
      return { q: `I<sub>T</sub> = ${IT} mA splits between R<sub>1</sub> = ${show(a, 4)} kΩ and R<sub>2</sub> = ${show(b, 4)} kΩ in parallel. Current in R<sub>1</sub>?`,
        parts: [num('I<sub>1</sub>', 'mA', I1)],
        steps: [`I<sub>1</sub> = I<sub>T</sub> × R<sub>2</sub> ÷ (R<sub>1</sub> + R<sub>2</sub>) = ${IT} × ${show(b, 4)} ÷ ${show(tidy(a + b), 4)}.`,
          `${IT} × ${show(b, 4)} = ${show(tidy(IT * b), 4)}. ${divWork(tidy(IT * b), tidy(a + b), 'mA').text}`,
          `I<sub>1</sub> = <b>${show(I1, 4)} mA</b>, and I<sub>2</sub> = ${IT} − ${show(I1, 4)} = ${show(I2, 4)} mA (KCL). ${a < b ? 'R₁ is smaller, so it takes more ✓' : a > b ? 'R₁ is bigger, so it takes less ✓' : 'Equal resistors share equally ✓'}`] };
    },
  },
  /* ------------------------------------------------------------ power */
  {
    id: 'power', title: 'Power with easy numbers', labs: [3], short: 'V × I, I²R, V²/R, and the ¼ W limit',
    lesson: `<p>Pick the formula that uses what you already know. In lab units: V × mA = mW, mA² × kΩ = mW, V² ÷ kΩ = mW.</p>
      <div class="formula">P = V × I = I² × R = V² ÷ R  ·  ¼ W = 250 mW</div>
      <p class="tip"><b>Lab 3:</b> the smallest safe resistor on 15 V at ¼ W is R = V² ÷ P = 225 ÷ 0.25 = <b>900 Ω</b>.</p>`,
    gen(r) {
      const kind = r.pick(['VI', 'I2R', 'V2R', 'Rmin', 'safe']);
      if (kind === 'VI') {
        const V = r.pick([2, 4, 5, 6, 8, 10, 12]), I = r.pick([0.5, 1, 1.5, 2, 2.5, 3, 4, 5]);
        return { q: `${V} V across a resistor, ${I} mA through it. Power?`, parts: [num('P', 'mW', V * I)], steps: [`P = V × I = ${V} × ${I} = <b>${show(V * I, 4)} mW</b>.`] };
      }
      if (kind === 'I2R') {
        const I = r.pick([1, 2, 3, 4, 5]), R = r.pick([1, 2.2, 4.7, 10, 3.3]);
        const P = tidy(I * I * R);
        return { q: `${I} mA through ${R} kΩ. Power (use I²R)?`, parts: [num('P', 'mW', P)], steps: [`I² = ${I} × ${I} = ${I * I}.`, `P = I² × R. ${mulWork(I * I, R, 'mW').text}`] };
      }
      if (kind === 'V2R') {
        const [V, R] = until(r, () => [r.pick([2, 3, 4, 5, 6, 8, 10, 12]), r.pick([1, 2, 4, 5, 10, 0.5])], ([V, R]) => clean(V * V / R, 2));
        const P = tidy(V * V / R);
        return { q: `${V} V across ${R} kΩ. Power (use V²/R)?`, parts: [num('P', 'mW', P)], steps: [`V² = ${V} × ${V} = ${V * V}.`, `P = ${V * V} ÷ ${R} = <b>${show(P, 4)} mW</b> (V² ÷ kΩ = mW).`] };
      }
      if (kind === 'Rmin') {
        const V = r.pick([5, 10, 12, 15]);
        const R = tidy(V * V / 0.25);
        return { q: `Supply up to ${V} V, resistors rated ¼ W. Smallest resistor you may connect straight across the supply (Lab 3 step 1)?`, parts: [num('R<sub>min</sub>', 'Ω', R)],
          steps: [`R = V² ÷ P = ${V * V} ÷ 0.25.`, `Dividing by ¼ is multiplying by 4: ${V * V} × 4 = <b>${show(R, 4)} Ω</b>.`, `Anything smaller would get hotter than ¼ W.`] };
      }
      const V = r.pick([10, 12, 15]), R = r.pick([0.22, 0.47, 0.82, 1, 2.2]);
      const P = tidy(V * V / R), safe = P <= 250;
      return { q: `${R < 1 ? `${R * 1000} Ω` : `${R} kΩ`} (¼ W) straight across ${V} V. Is it safe?`, parts: [choice('Safe?', ['Yes, under ¼ W', 'No, over ¼ W'], safe ? 0 : 1)],
        steps: [`P = V² ÷ R = ${V * V} ÷ ${R} ${eqsTxt(P)} ${show(P, 3)} mW.`, `¼ W = 250 mW, so <b>${safe ? 'yes, it’s safe' : 'no, it will overheat'}</b>.`] };
    },
  },
  /* ------------------------------------------------------------ estimating */
  {
    id: 'est', title: 'Round, then correct', labs: [3, 4, 5, 6], short: 'Estimate fast, then fix the estimate',
    lesson: `<p>Round the awkward number to a friendly one, do the easy sum, then nudge the answer back the other way.</p>
      <div class="formula">12 ÷ 4.7 → 12 ÷ 5 = 2.4. I rounded 4.7 <b>up</b> by about 6%, so the answer goes <b>up</b> about 6% → ≈ 2.55 mA</div>
      <p class="tip">Answers within <b>3%</b> count here. On the test, show the estimate and the corrected value.</p>`,
    gen(r) {
      const [V, R] = until(r, () => [r.pick([5, 6, 9, 10, 12]), r.pick([2.2, 2.7, 3.3, 4.7, 5.6, 6.8, 0.47, 0.82])], ([V, R]) => !clean(V / R, 2));
      const nice = R < 1 ? (R < 0.65 ? 0.5 : 1) : Math.round(R);
      const est = tidy(V / nice), exact = V / R;
      const pc = Math.round(Math.abs(nice - R) / R * 100);
      return { q: `Estimate the current: ${V} V across ${show(R, 3)} kΩ. (within 3%)`, parts: [num('I', 'mA', exact, { tol: 0.03, est: true })],
        steps: [`Round ${show(R, 3)} → ${show(nice, 3)} kΩ: ${V} ÷ ${show(nice, 3)} = ${show(est, 3)} mA.`,
          `I rounded R ${nice > R ? 'up' : 'down'} by about ${pc}%, so the real current is about ${pc}% ${nice > R ? 'bigger' : 'smaller'}.`,
          `Long way: ${divWork(V, R, 'mA').text}`] };
    },
  },
  /* ------------------------------------------------------------ % difference */
  {
    id: 'pct', title: '% difference by hand', labs: [1, 3, 4, 5, 6], short: '|measured − expected| ÷ expected × 100',
    lesson: `<p>Find the difference, then ask “how many 1%s is that?”. 1% of a value is the value with the point moved two places.</p>
      <div class="formula">% diff = |measured − expected| ÷ expected × 100</div>
      <p class="tip"><b>Example:</b> 4.7 kΩ measures 4.606 kΩ. Difference 0.094. 1% of 4.7 = 0.047. 0.094 ÷ 0.047 = <b>2%</b>, inside ±5% ✓.</p>`,
    gen(r) {
      const volt = r() < 0.3;
      const N = volt ? r.pick([5, 10, 12, 6, 9]) : r.pick(MIDK.filter(x => x >= 1));
      const p = r.pick([0.5, 1, 1.5, 2, 2.5, 3, 4, 6, 8]), sgn = r() < 0.5 ? -1 : 1;
      const m = tidy(N * (1 + sgn * p / 100)), unit = volt ? 'V' : 'kΩ', one = tidy(N / 100), d = tidy(Math.abs(m - N));
      const parts = [num('% difference', '%', p, { abs: 0.05 })];
      if (!volt) parts.push(choice('Within ±5% (gold)?', ['Yes', 'No'], p <= 5 ? 0 : 1));
      return { q: volt ? `You expected ${N} V and measured <b>${show(m, 5)} V</b>. % difference?` : `A ${show(N, 4)} kΩ ±5% resistor measures <b>${show(m, 5)} kΩ</b>. % difference?`,
        parts, steps: [`Difference: |${show(m, 5)} − ${show(N, 4)}| = ${show(d, 4)} ${unit}.`, `1% of ${show(N, 4)} = ${show(one, 4)} ${unit}.`,
          `${show(d, 4)} ÷ ${show(one, 4)} = <b>${show(p, 3)}%</b>.${volt ? '' : ` ${p <= 5 ? 'Within' : 'Outside'} ±5% → <b>${p <= 5 ? 'in spec' : 'out of spec'}</b>.`}`] };
    },
  },
  /* ------------------------------------------------------------ tau */
  {
    id: 'tau', title: 'τ = RC and 5τ', labs: [8], short: 'kΩ × µF = ms; full charge ≈ 5τ',
    lesson: `<p>The time constant tells you how fast a capacitor charges through a resistor. After about <b>5τ</b> it’s fully charged (or discharged).</p>
      <div class="formula">τ = R × C  ·  kΩ × µF = ms  ·  full ≈ 5τ</div>
      <p class="tip"><b>Lab 8:</b> 1 kΩ and 100 µF → τ = <b>100 ms</b>, full in about 5τ = <b>0.5 s</b>. That’s why the LED only flashes.</p>`,
    gen(r) {
      const [R, C] = until(r, () => [r.pick([1, 2.2, 4.7, 10, 22, 47, 100]), r.pick([100, 47, 10, 1])], ([R, C]) => sigDigits(tidy(R * C)) <= 2);
      const t = tidy(R * C), five = tidy(5 * t), inS = five >= 1000;
      return { q: `R = ${R} kΩ, C = ${C} µF. Find τ, and how long until it’s fully charged (5τ).`,
        parts: [num('τ', 'ms', t), num('5τ', inS ? 's' : 'ms', inS ? five / 1000 : five)],
        steps: [`τ = R × C. ${mulWork(R, C, 'ms').text}`, `5τ = 5 × ${show(t, 4)} = ${show(five, 4)} ms${inS ? ` = <b>${show(five / 1000, 4)} s</b>` : ''}. (×5 = ×10 then halve.)`] };
    },
  },
  /* ------------------------------------------------------------ charging steps */
  {
    id: 'charge', title: 'Charging steps 63-86-95-98-99', labs: [8], short: 'V<sub>C</sub> after 1τ … 5τ',
    lesson: `<p>Charging: after each τ the capacitor has <b>63, 86, 95, 98, 99%</b> of the supply. Discharging is the mirror: <b>37, 14, 5, 2, 1%</b> left.</p>
      <div class="formula">1τ 63% · 2τ 86% · 3τ 95% · 4τ 98% · 5τ ≈ 99% (“full”)</div>
      <p class="tip"><b>Example:</b> 10 V supply, after 2τ: 86% of 10 = <b>8.6 V</b>. For 12 V: 12 × 0.86 = 12 × 0.8 + 12 × 0.06 = 9.6 + 0.72 = 10.32 V.</p>`,
    gen(r) {
      const CH = [63, 86, 95, 98, 99], DIS = [37, 14, 5, 2, 1];
      const Vs = r.pick([10, 10, 12, 5, 20]), n = r.int(1, 5);
      const kind = r.pick(['ch', 'ch', 'dis', 'when']);
      if (kind === 'when') {
        const tau = r.pick([100, 47, 220, 470, 1000, 2]);
        const unit = tau < 10 ? 's' : 'ms';
        return { q: `τ = ${tau} ${unit}. After how long has the capacitor reached about <b>${CH[n - 1]}%</b> of the supply?`,
          parts: [num('t', unit, tidy(n * tau))], steps: [`${CH[n - 1]}% is the ${n}${['st', 'nd', 'rd', 'th', 'th'][n - 1]} step, so t = ${n}τ.`, `t = ${n} × ${tau} = <b>${show(n * tau, 4)} ${unit}</b>.`] };
      }
      const pc = (kind === 'ch' ? CH : DIS)[n - 1], V = tidy(Vs * pc / 100);
      return { q: kind === 'ch' ? `A capacitor charges from 0 V towards ${Vs} V. Voltage after <b>${n}τ</b>?` : `A capacitor charged to ${Vs} V discharges through a resistor. Voltage left after <b>${n}τ</b>?`,
        parts: [num('V<sub>C</sub>', 'V', V)],
        steps: [`${kind === 'ch' ? 'Charging' : 'Discharging'} after ${n}τ: ${pc}%${kind === 'ch' ? '' : ' left'}.`, `${pc}% of ${Vs}. ${mulWork(Vs, pc / 100, 'V').text}`] };
    },
  },
  /* ------------------------------------------------------------ capacitors */
  {
    id: 'caps', title: 'Capacitors in series / parallel', labs: [8], short: 'The opposite of resistors',
    lesson: `<p>Capacitors combine the <b>opposite</b> way to resistors. Parallel: add. Series: product over sum (smaller than the smallest).</p>
      <div class="formula">parallel C<sub>T</sub> = C<sub>1</sub> + C<sub>2</sub>  ·  series C<sub>T</sub> = C<sub>1</sub>C<sub>2</sub> ÷ (C<sub>1</sub> + C<sub>2</sub>)</div>
      <p class="tip">In series the <b>smaller</b> capacitor takes the <b>bigger</b> voltage: V<sub>1</sub> ÷ V<sub>2</sub> = C<sub>2</sub> ÷ C<sub>1</sub>. Example: 100 µF and 50 µF on 12 V → 4 V and <b>8 V</b>.</p>`,
    gen(r) {
      const kind = r.pick(['par', 'ser', 'ser', 'split']);
      if (kind === 'par') {
        const [a, b] = r.shuffle([100, 47, 10, 22, 1]).slice(0, 2);
        return { q: `${a} µF and ${b} µF in <b>parallel</b>. C<sub>T</sub>?`, parts: [num('C<sub>T</sub>', 'µF', a + b)], steps: [`Parallel capacitors add: ${a} + ${b} = <b>${a + b} µF</b>.`] };
      }
      if (kind === 'ser') {
        const [a, b] = r.pick([[100, 100], [47, 47], [10, 10], [100, 50], [100, 25], [20, 30], [10, 40], [100, 47]]);
        const w = posWork(a, b, 'µF'), est = isRounded(w.r, 3);
        return { q: `${a} µF and ${b} µF in <b>series</b>. C<sub>T</sub>?${est ? ' (within 1%)' : ''}`, parts: [num('C<sub>T</sub>', 'µF', w.r, { tol: est ? 0.01 : undefined })], steps: [w.text] };
      }
      const [a, b, Vs] = r.pick([[100, 50, 12], [100, 50, 9], [100, 100, 12], [30, 60, 9], [20, 60, 12], [10, 40, 10]]);
      const Vb = tidy(Vs * a / (a + b));
      return { q: `C<sub>1</sub> = ${a} µF and C<sub>2</sub> = ${b} µF in series on ${Vs} V, fully charged. Voltage across C<sub>2</sub>?`, parts: [num('V<sub>C2</sub>', 'V', Vb)],
        steps: [`Same charge on both, so V<sub>1</sub> ÷ V<sub>2</sub> = C<sub>2</sub> ÷ C<sub>1</sub> = ${b} ÷ ${a}.`, `C<sub>2</sub> gets ${a} parts out of ${a + b}: ${Vs} × ${a} ÷ ${a + b} = <b>${show(Vb, 4)} V</b>.`,
          a === b ? 'Equal capacitors split it evenly ✓.' : `${b < a ? 'C₂ is smaller, so it takes more' : 'C₂ is bigger, so it takes less'} ✓.`] };
    },
  },
  /* ------------------------------------------------------------ wye-delta */
  {
    id: 'wye', title: 'Delta ↔ wye', labs: [7], short: 'R<sub>Δ</sub> = 3R<sub>Y</sub> when they’re equal',
    lesson: `<p>Equal resistors: a delta is three times a wye. Unequal: each wye arm = (the two delta resistors touching that corner) ÷ (sum of all three).</p>
      <div class="formula">equal: R<sub>Y</sub> = R<sub>Δ</sub> ÷ 3, R<sub>Δ</sub> = 3R<sub>Y</sub>  ·  R<sub>arm</sub> = R<sub>a</sub>R<sub>b</sub> ÷ (R<sub>a</sub> + R<sub>b</sub> + R<sub>c</sub>)</div>
      <p class="tip"><b>Example:</b> a delta of three 3.3 kΩ → wye of three <b>1.1 kΩ</b>.</p>`,
    gen(r) {
      const kind = r.pick(['d2y', 'y2d', 'uneq']);
      if (kind === 'd2y') {
        const R = r.pick([3.3, 6.6, 3, 9, 1.5, 33, 12]);
        return { q: `A delta of three equal ${R} kΩ resistors. Each arm of the equivalent wye?`, parts: [num('R<sub>Y</sub>', 'kΩ', tidy(R / 3))], steps: [`Equal: R<sub>Y</sub> = R<sub>Δ</sub> ÷ 3 = ${R} ÷ 3 = <b>${show(R / 3, 4)} kΩ</b>.`] };
      }
      if (kind === 'y2d') {
        const R = r.pick([1, 2.2, 4.7, 1.1, 0.47, 10]);
        return { q: `A wye of three equal ${R} kΩ resistors. Each side of the equivalent delta?`, parts: [num('R<sub>Δ</sub>', 'kΩ', tidy(3 * R))], steps: [`Equal: R<sub>Δ</sub> = 3 × R<sub>Y</sub> = 3 × ${R} = <b>${show(3 * R, 4)} kΩ</b>.`] };
      }
      const [a, b, c] = r.shuffle(r.pick([[2, 4, 4], [3, 3, 6], [1, 2, 2], [5, 10, 5], [2, 3, 5], [1, 4, 5]]));
      const S = a + b + c, arm = tidy(a * b / S);
      return { q: `Delta: R<sub>a</sub> = ${a} kΩ, R<sub>b</sub> = ${b} kΩ, R<sub>c</sub> = ${c} kΩ. The wye arm at the corner where R<sub>a</sub> and R<sub>b</sub> meet?`, parts: [num('R<sub>arm</sub>', 'kΩ', arm)],
        steps: [`Sum of all three: ${a} + ${b} + ${c} = ${S} kΩ.`, `Product of the two touching that corner: ${a} × ${b} = ${a * b}.`, `${a * b} ÷ ${S} = <b>${show(arm, 4)} kΩ</b>.`] };
    },
  },
  /* ------------------------------------------------------------ meter sense */
  {
    id: 'meter', title: 'Meter sense', labs: [2, 3], short: 'Node voltages, moving ground, ranges',
    lesson: `<p>A node voltage is measured with the <b>black lead on the reference (ground)</b>. Move the reference and every node voltage changes, but the drops across resistors don’t.</p>
      <div class="formula">V<sub>AB</sub> = V<sub>A</sub> − V<sub>B</sub>  ·  pick the smallest range that is bigger than what you expect</div>
      <p class="tip"><b>Example:</b> drops 2 V, 4 V, 6 V from A to D. Ground at C: V<sub>A</sub> = 2 + 4 = <b>6 V</b>, V<sub>D</sub> = <b>−6 V</b>.</p>`,
    gen(r) {
      if (r() < 0.35) {
        const t = r.pick(['V', 'mA', 'k']);
        const opts = t === 'V' ? ['200 mV', '2 V', '20 V', '200 V'] : t === 'mA' ? ['2 mA', '20 mA', '200 mA', '10 A'] : ['2 kΩ', '20 kΩ', '200 kΩ', '2 MΩ'];
        const lims = t === 'V' ? [0.2, 2, 20, 200] : t === 'mA' ? [2, 20, 200, 10000] : [2, 20, 200, 2000];
        const val = t === 'V' ? r.pick([1.5, 5, 7.6, 12, 14.8]) : t === 'mA' ? r.pick([0.8, 3.6, 12, 25, 1.5]) : r.pick([0.82, 1, 4.7, 10, 33, 150]);
        const ans = lims.findIndex(l => val < l);
        const what = t === 'V' ? `${val} V` : t === 'mA' ? `${val} mA` : `${show(val, 3)} kΩ`;
        return { q: `You expect about <b>${what}</b>. Which DMM range do you start on?`, parts: [choice('Range', opts, ans)],
          steps: [`Use the smallest range that is still above ${what}: <b>${opts[ans]}</b>.`, `Too small a range shows “1” or OL (over range). Much too big a range loses digits. If you have no idea, start high and step down.`] };
      }
      const [d1, d2, d3, Vs] = until(r, () => { const Vs = r.pick([9, 10, 12]); const a = r.int(1, Vs - 2), b = r.int(1, Vs - a - 1); return [a, b, Vs - a - b, Vs]; }, () => true);
      const names = ['A', 'B', 'C', 'D'];
      const pot = [Vs, Vs - d1, Vs - d1 - d2, 0];          // relative to D
      const g = r.int(0, 3);
      const choices = [0, 1, 2, 3].filter(i => i !== g);
      const x = r.pick(choices);
      const v = pot[x] - pot[g];
      return { q: `Series string A → B → C → D on ${Vs} V (A is +, D is −). Drops: V<sub>AB</sub> = ${d1} V, V<sub>BC</sub> = ${d2} V, V<sub>CD</sub> = ${d3} V. With the black lead on <b>${names[g]}</b> (reference), what does the meter read at <b>${names[x]}</b>?`,
        parts: [num(`V<sub>${names[x]}</sub>`, 'V', v, { abs: 0.01 })],
        steps: [`Walk from ${names[g]} to ${names[x]}. Going towards A (towards +) you climb; going towards D you drop.`,
          `${x < g ? `Climb: ${[d1, d2, d3].slice(x, g).join(' + ')}` : `Drop: −(${[d1, d2, d3].slice(g, x).join(' + ')})`} = <b>${show(v, 3)} V</b>.`,
          v < 0 ? 'A minus sign is a real reading: the red lead is on a lower point than the black lead.' : 'Positive: the red lead is on the higher point.'] };
    },
  },
];

export const TOPIC = Object.fromEntries(TOPICS.map(t => [t.id, t]));

function eqsTxt(x) { return isRounded(x, 3) ? '≈' : '='; }

/** Check one answer. Returns { ok, hint }. */
export function checkPart(p, input) {
  if (p.choices) return { ok: Number(input) === p.ans, hint: '' };
  const v = input;
  if (v == null || !Number.isFinite(v)) return { ok: false, hint: 'Type a number.' };
  const tol = p.abs != null ? p.abs : Math.abs(p.ans) * (p.tol ?? 0.006);
  if (Math.abs(v - p.ans) <= Math.max(tol, 1e-9)) return { ok: true, hint: '' };
  if (p.ans !== 0) {
    const ratio = Math.abs(v / p.ans);
    if ([1000, 0.001, 1e6, 1e-6].some(k => Math.abs(ratio / k - 1) < 0.02)) return { ok: false, hint: `Right digits, wrong prefix: you’re off by a factor of ${ratio > 1 ? show(ratio) : `1/${show(1 / ratio)}`}. Check the unit (${p.unit}).` };
    if (Math.abs(v + p.ans) <= Math.max(tol, 1e-9)) return { ok: false, hint: 'Right size, wrong sign. Which point is higher?' };
    if (Math.abs(ratio - 10) < 0.2 || Math.abs(ratio - 0.1) < 0.02) return { ok: false, hint: 'Off by ×10: check where the decimal point goes.' };
  }
  return { ok: false, hint: '' };
}

/** Make a problem for a topic from a seed (so a reload shows the same problem). */
export function makeProblem(topicId, r) {
  const t = TOPIC[topicId];
  const p = t.gen(r);
  return { ...p, topic: topicId };
}
export { decode };
