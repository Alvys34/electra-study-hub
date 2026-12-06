// modules.js - the eight modules of MATH1160 in class order (chapters 1, 17, 6 and 11). The text is written for
// this site in our own words, following the course's section list; the textbook and the class slides stay out of
// the repo. Block types: h, p, ul, ol, tip, rule(s), table, explore (a hands-on tool), example (a worked problem
// from a generator, fixed by its seed) and link. `drills` are the skills practised; `lab` is the 10-problem recipe.

export const MODULES = [
  {
    id: '1', num: '1', sections: '1.1–1.3', title: 'Numbers and operations',
    intro: 'Kinds of numbers, signed numbers, the order of operations, and how to round measured numbers.',
    goals: ['Name a number as integer, rational, irrational or imaginary', 'Work out signed-number expressions in BEDMAS order without a calculator', 'Count significant digits and round sums and products of measured numbers correctly'],
    drills: ['classify', 'bedmas', 'sigfig'],
    blocks: [
      { h: 'Kinds of numbers' },
      { p: 'Every number you meet in this course fits in one of these boxes. The boxes nest: every integer is also rational, every rational and irrational number is real.' },
      { table: { head: ['Kind', 'What it is', 'Examples'], rows: [
        ['Integer', 'Whole numbers and their negatives', '−7, 0, 12, √16 = 4'],
        ['Rational', 'Any ratio of two integers, including decimals that end or repeat', '3/4, −2.5, 0.333…'],
        ['Irrational', 'A real number that is not a ratio: its decimals never end and never repeat', 'π, √2, √7'],
        ['Imaginary', 'The square root of a negative number, written with j = √−1', '√−9 = 3j'],
      ] } },
      { tip: 'Always work a root out before you classify it: √16 is the integer 4, but √15 is irrational. Electrical work writes j for √−1 (i is current), which is the j you meet in Circuit Analysis.' },
      { example: 'classify', seed: 5 },

      { h: 'Signed numbers' },
      { rules: [
        ['Add', 'Same signs: add and keep the sign. Different signs: subtract the sizes and keep the sign of the bigger one.'],
        ['Subtract', 'Change the sign of the number you subtract, then add: 5 − (−3) = 5 + 3 = 8.'],
        ['× and ÷', 'Like signs give a positive, unlike signs give a negative. An even number of minus signs makes a plus.'],
        ['Zero', '0 ÷ 5 = 0, but 5 ÷ 0 is undefined: you can never divide by zero.'],
        ['Absolute value', '|−6| = 6: the distance from zero, so never negative.'],
      ] },

      { h: 'Order of operations (BEDMAS)' },
      { ol: ['<b>B</b>rackets, innermost first: ( ), then [ ], then { }.', '<b>E</b>xponents and roots.', '<b>D</b>ivision and <b>M</b>ultiplication, left to right.', '<b>A</b>ddition and <b>S</b>ubtraction, left to right.'] },
      { tip: 'The classic trap: −3² = −9 (only the 3 is squared) but (−3)² = 9 (the bracket squares the minus too).' },
      { example: 'bedmas', seed: 2 },
      { example: 'bedmas', seed: 9 },

      { h: 'Approximate numbers and significant digits' },
      { p: 'A measured number is approximate: 3.60 mm says “to the nearest hundredth”. Its <b>accuracy</b> is the number of significant digits; its <b>precision</b> is the position of the last digit (tenths, hundredths…).' },
      { ul: [
        'Non-zero digits always count. Zeros between them count (40.06 has 4).',
        'Zeros at the start of a decimal only place the point and don’t count (0.0072 has 2).',
        'Zeros at the end count when there is a decimal point (3.600 has 4), but not in a whole number like 20 500 (3).',
      ] },
      { rules: [['+ and −', 'Round the answer to the precision of the least precise number.'], ['× and ÷', 'Round the answer to the accuracy (significant digits) of the least accurate number.']] },
      { example: 'sigfig', seed: 3, spec: { kind: 'add' } },
      { example: 'sigfig', seed: 4, spec: { kind: 'mul' } },
    ],
    lab: [{ drill: 'classify', n: 2 }, { drill: 'bedmas', n: 4 }, { drill: 'sigfig', n: 4 }],
  },

  {
    id: '2', num: '2', sections: '1.4–1.6', title: 'Exponents, scientific notation and roots',
    intro: 'The laws of exponents, zero and negative exponents, very big and very small numbers, and square roots.',
    goals: ['Simplify products, quotients and powers of monomials, with positive exponents in the answer', 'Evaluate zero and negative exponents by hand', 'Move between ordinary numbers and scientific notation', 'Simplify square roots like √72 = 6√2'],
    drills: ['laws', 'zeroneg', 'sci', 'roots'],
    blocks: [
      { h: 'The laws of exponents' },
      { p: 'x<sup>3</sup> is short for x · x · x. Every law below is just counting x’s. Try it:' },
      { explore: 'laws' },
      { rules: [
        ['Product', 'x<sup>m</sup> · x<sup>n</sup> = x<sup>m+n</sup>'],
        ['Quotient', 'x<sup>m</sup> ÷ x<sup>n</sup> = x<sup>m−n</sup>'],
        ['Power of a power', '(x<sup>m</sup>)<sup>n</sup> = x<sup>mn</sup>'],
        ['Power of a product', '(ab)<sup>n</sup> = a<sup>n</sup>b<sup>n</sup>, and (a/b)<sup>n</sup> = a<sup>n</sup>/b<sup>n</sup>'],
        ['Zero', 'x<sup>0</sup> = 1 (x ≠ 0)'],
        ['Negative', 'x<sup>−n</sup> = 1/x<sup>n</sup>: a negative exponent moves the factor across the fraction line'],
      ] },
      { tip: 'The laws only work on <b>products</b>. (x + y)<sup>2</sup> is not x<sup>2</sup> + y<sup>2</sup>, and (a + b)<sup>−1</sup> is not a<sup>−1</sup> + b<sup>−1</sup>.' },
      { example: 'laws', seed: 6, spec: { t: 0 } },
      { example: 'laws', seed: 3, spec: { t: 1 } },
      { example: 'zeroneg', seed: 4 },

      { h: 'Scientific notation' },
      { p: 'A number in scientific notation is P × 10<sup>k</sup>, with exactly one non-zero digit before the point (1 ≤ P &lt; 10) and k a whole number. Engineers use it for things like 0.000 004 7 F = 4.7 × 10<sup>−6</sup> F.' },
      { explore: 'sci' },
      { example: 'sci', seed: 2, spec: { kind: 'to' } },
      { example: 'sci', seed: 5, spec: { kind: 'calc' } },
      { tip: 'Multiply: multiply the numbers, add the powers. Divide: divide the numbers, subtract the powers. Then fix the first number back to between 1 and 10.' },

      { h: 'Roots' },
      { p: '√a is the positive number that squares to a. ∛a is the number that cubes to a, and it can be negative: ∛(−8) = −2.' },
      { rule: ['Simplify', '√(ab) = √a · √b, so pull out the largest perfect square: √72 = √(36 · 2) = 6√2.'] },
      { tip: '√(a + b) is <b>not</b> √a + √b: √(9 + 16) = √25 = 5, but √9 + √16 = 7.' },
      { example: 'roots', seed: 3, spec: { kind: 'simp' } },
    ],
    lab: [{ drill: 'laws', n: 3 }, { drill: 'zeroneg', n: 2 }, { drill: 'sci', n: 3 }, { drill: 'roots', n: 2 }],
  },

  {
    id: '3', num: '3', sections: '1.7–1.9', title: 'Algebraic expressions',
    intro: 'Grouping symbols, multiplying and dividing polynomials, long division, the remainder and factor theorems, and synthetic division.',
    goals: ['Remove nested brackets and collect like terms', 'Multiply polynomials (FOIL and beyond)', 'Divide by a monomial and by a binomial with long division', 'Find a remainder without dividing, and test a factor', 'Divide by x − r with synthetic division'],
    drills: ['grouping', 'multiply', 'divmono', 'longdiv', 'remainder', 'synthetic'],
    blocks: [
      { h: 'Like terms and grouping symbols' },
      { p: 'Like terms have exactly the same letters and powers: 3x²y and −5x²y can be added, 3x²y and 3xy² can’t.' },
      { rules: [['+ ( )', 'A plus sign in front of a bracket: drop the bracket, keep every sign.'], ['− ( )', 'A minus sign in front: drop the bracket and change every sign inside.'], ['k( )', 'A number in front: multiply every term inside by it.']] },
      { tip: 'Work from the inside out: ( ) first, then [ ], then { }. Re-write the line after each bracket you remove; most mistakes are skipped signs.' },
      { example: 'grouping', seed: 4 },

      { h: 'Multiplying' },
      { p: 'Every term in the first bracket multiplies every term in the second, then you collect like terms. For two binomials that is FOIL: First, Outer, Inner, Last.' },
      { rules: [['Square', '(a + b)² = a² + 2ab + b²'], ['Difference of squares', '(a + b)(a − b) = a² − b²']] },
      { example: 'multiply', seed: 2, spec: { t: 1 } },
      { example: 'multiply', seed: 5, spec: { t: 3 } },

      { h: 'Dividing by a monomial' },
      { p: 'Divide every term on top by the bottom: (6x³ − 9x²) ÷ 3x = 2x² − 3x.' },
      { example: 'divmono', seed: 7 },

      { h: 'Long division of polynomials' },
      { p: 'It works exactly like long division of numbers: divide the leading terms, multiply back, subtract, bring down the next term, repeat. Write the dividend in descending powers and put 0 for any missing power.' },
      { example: 'longdiv', seed: 3 },
      { tip: 'Check every division: (divisor)(quotient) + remainder = dividend.' },

      { h: 'The remainder and factor theorems' },
      { rule: ['Remainder theorem', 'When P(x) is divided by x − r, the remainder is P(r). Set the divisor to zero to find r: x + 3 → r = −3.'] },
      { rule: ['Factor theorem', 'If P(r) = 0, then x − r is a factor of P(x). If P(r) ≠ 0, it isn’t.'] },
      { p: 'Here is the reason, on a graph: slide r and watch the remainder. It is always the height of the curve at r, and it is 0 exactly where the curve crosses the axis.' },
      { explore: 'synth' },
      { example: 'remainder', seed: 2, spec: { kind: 'factor' } },

      { h: 'Synthetic division' },
      { p: 'A short form of long division for divisors x − r. Write r in the box and the coefficients in a row (0 for missing powers). Bring the first one down; then multiply by r, write it under the next coefficient, add, and repeat. The bottom row is the quotient (one power lower) and the last number is the remainder.' },
      { example: 'synthetic', seed: 6 },
    ],
    lab: [{ drill: 'grouping', n: 2 }, { drill: 'multiply', n: 2 }, { drill: 'divmono', n: 1 }, { drill: 'longdiv', n: 2 }, { drill: 'remainder', n: 1 }, { drill: 'synthetic', n: 2 }],
  },

  {
    id: '4', num: '4', sections: '1.10–1.12', title: 'Equations, formulas and word problems',
    intro: 'Solving linear equations, rearranging engineering formulas for any letter, and turning word problems into equations.',
    goals: ['Solve linear equations with brackets, fractions and decimals, and check the answer', 'Solve a formula for any of its letters', 'Set up and solve word problems: cost, mixtures, motion, perimeter, ratio'],
    drills: ['linear', 'literal', 'word'],
    blocks: [
      { h: 'Solving a linear equation' },
      { p: 'An equation is a balance: whatever you do to one side, do to the other. The goal is x alone on one side.' },
      { ol: ['Clear fractions: multiply <b>every</b> term by the lowest common denominator.', 'Expand brackets.', 'Move x terms to one side and numbers to the other.', 'Divide by the number in front of x.', 'Check: put the answer back into the <b>original</b> equation.'] },
      { example: 'linear', seed: 2, spec: { t: 0 } },
      { example: 'linear', seed: 3, spec: { t: 1 } },

      { h: 'Formulas (literal equations)' },
      { p: 'Same steps, but the answer is a formula instead of a number. Undo what is done to the unknown, in reverse order: last thing done, first thing undone.' },
      { tip: 'Subscripts are different letters: v₀ and v are two separate quantities, and so are R₁ and R₂. When the unknown shows up twice, collect those terms and factor it out (the parallel-resistor formula needs this).' },
      { example: 'literal', seed: 4 },
      { example: 'literal', seed: 11 },

      { h: 'Word problems' },
      { ol: ['Read it twice. Write down what you are asked to find and call it x (with units).', 'Write every other unknown in terms of x.', 'Find the sentence that says two things are equal and write it as an equation.', 'Solve, then check the answer against the words, not just the equation.'] },
      { example: 'word', seed: 1 },
      { example: 'word', seed: 2 },
    ],
    lab: [{ drill: 'linear', n: 4 }, { drill: 'literal', n: 3 }, { drill: 'word', n: 3 }],
  },

  {
    id: '5', num: '5', sections: '17.1–17.2', title: 'Inequalities',
    intro: 'Reading and writing inequalities, interval notation, the number line, and solving linear and three-member inequalities.',
    goals: ['Turn words into an inequality and into interval notation', 'Draw and read solution sets on the number line', 'Solve linear inequalities, reversing the sign when you multiply or divide by a negative', 'Solve three-member inequalities like −3 &lt; 2x + 3 ≤ 7'],
    drills: ['words', 'graph', 'readline', 'solveineq', 'three'],
    blocks: [
      { h: 'Three ways to write the same set' },
      { table: { head: ['Symbol', 'Number line', 'Interval'], rows: [['&lt; or &gt;', 'open dot ○ (end not included)', 'round bracket ( )'], ['≤ or ≥', 'solid dot ● (end included)', 'square bracket [ ]'], ['goes on forever', 'arrow to the edge', '−∞ or ∞, always with ( )']] } },
      { explore: 'numberline' },
      { p: '“And” means both conditions at once, which is the overlap: one piece between two numbers, like −200 ≤ x &lt; 650 = [−200, 650). “Or” means either one, which is the union: separate pieces joined with ∪, like x &lt; −9 or x ≥ −4 = (−∞, −9) ∪ [−4, ∞).' },
      { example: 'words', seed: 8 },

      { h: 'The properties' },
      { rules: [
        ['Add or subtract', 'The same number on both sides: the sign stays.'],
        ['× or ÷ by a positive', 'The sign stays.'],
        ['× or ÷ by a negative', '<b>The sign reverses</b>: &lt; becomes &gt;, ≤ becomes ≥. This is where most mistakes happen.'],
      ] },
      { p: 'Why: 4 &gt; −2. Multiply both by −3: −12 and 6. Now −12 &lt; 6, so the sign had to flip.' },
      { example: 'solveineq', seed: 3 },
      { tip: 'Check your answer with an easy number from your interval (0 is often easiest). It should make the original inequality true. A number outside should make it false.' },

      { h: 'Three-member inequalities' },
      { p: 'An inequality like −3 &lt; 2x + 3 ≤ 7 has three parts. Do every step to all three parts at once, until x is alone in the middle. Dividing by a negative reverses <b>both</b> signs.' },
      { example: 'three', seed: 5 },
    ],
    lab: [{ drill: 'words', n: 2 }, { drill: 'graph', n: 2 }, { drill: 'readline', n: 1 }, { drill: 'solveineq', n: 3 }, { drill: 'three', n: 2 }],
  },

  {
    id: '6', num: '6', sections: '6.1–6.4', title: 'Factoring',
    intro: 'Common factors, the difference of squares, trinomials with the ac method, and the sum and difference of cubes.',
    goals: ['Take out the greatest common factor', 'Factor a difference of squares', 'Factor any trinomial ax² + bx + c with the ac method', 'Factor sums and differences of cubes'],
    drills: ['common', 'trinomial', 'cubes'],
    blocks: [
      { h: 'Factoring is multiplying backwards' },
      { p: 'Multiplying turns (x + 2)(x − 5) into x² − 3x − 10. Factoring goes the other way. You can always check a factoring by multiplying it back out.' },
      { ol: ['Take out any <b>common factor</b> first.', 'Two terms? Look for a <b>difference of squares</b> or <b>cubes</b>.', 'Three terms? Use the <b>ac method</b>.', 'Check every bracket: can it be factored again?'] },
      { example: 'common', seed: 3, spec: { t: 2 } },

      { h: 'Trinomials: the ac method' },
      { p: 'For ax² + bx + c: multiply a × c, find two numbers that multiply to ac and add to b, split the middle term with them, then group in pairs. When a = 1 you can skip the splitting: the two numbers go straight into (x + _)(x + _).' },
      { explore: 'ac' },
      { example: 'trinomial', seed: 2, spec: { lead: 1 } },
      { example: 'trinomial', seed: 7, spec: { lead: 2 } },

      { h: 'Sum and difference of cubes' },
      { rules: [['Sum', 'a³ + b³ = (a + b)(a² − ab + b²)'], ['Difference', 'a³ − b³ = (a − b)(a² + ab + b²)']] },
      { tip: 'Know your cubes: 1, 8, 27, 64, 125. Sign pattern SOAP: Same, Opposite, Always Positive. The sum of two squares, x² + 9, does not factor.' },
      { example: 'cubes', seed: 4 },
    ],
    lab: [{ drill: 'common', n: 3 }, { drill: 'trinomial', n: 5 }, { drill: 'cubes', n: 2 }],
  },

  {
    id: '7', num: '7', sections: '6.5–6.8', title: 'Algebraic fractions',
    intro: 'Simplifying, multiplying, dividing, adding and subtracting fractions with letters, and solving equations that have them.',
    goals: ['Simplify by factoring and cancelling factors (never terms)', 'Multiply and divide algebraic fractions', 'Add and subtract with the lowest common denominator', 'Solve equations with fractions and reject extraneous solutions'],
    drills: ['simplify', 'muldiv', 'addsub', 'fraceq'],
    blocks: [
      { h: 'Simplifying' },
      { p: 'Factor the top and the bottom completely, then cancel factors that appear in both. A factor is something multiplied; you can never cancel a term that is added: (x + 3)/3 is <b>not</b> x.' },
      { tip: 'Factors that differ only in sign: (3 − x) = −(x − 3). They cancel and leave a −1.' },
      { example: 'simplify', seed: 2 },
      { example: 'simplify', seed: 6 },

      { h: 'Multiplying and dividing' },
      { p: 'Multiply: factor everything, cancel, then multiply what’s left. Divide: flip the second fraction and multiply.' },
      { example: 'muldiv', seed: 4, spec: { div: true } },

      { h: 'Adding and subtracting' },
      { ol: ['Factor each denominator.', 'The lowest common denominator (LCD) uses every factor, each as many times as it appears most in any one denominator.', 'Multiply each top by whatever its bottom is missing.', 'Add or subtract the tops (a minus sign changes every sign of the next top), then simplify.'] },
      { example: 'addsub', seed: 3, spec: { t: 0 } },
      { example: 'addsub', seed: 5, spec: { t: 1 } },

      { h: 'Equations with fractions' },
      { p: 'Multiply every term by the LCD to clear the fractions, then solve as usual. If there is one fraction each side, that is the same as cross-multiplying.' },
      { tip: 'Always check: an answer that makes any denominator zero is <b>extraneous</b> and must be thrown out. If that was the only answer, there is no solution.' },
      { example: 'fraceq', seed: 2, spec: { t: 0 } },
      { example: 'fraceq', seed: 3, spec: { t: 1 } },
    ],
    lab: [{ drill: 'simplify', n: 3 }, { drill: 'muldiv', n: 2 }, { drill: 'addsub', n: 3 }, { drill: 'fraceq', n: 2 }],
  },

  {
    id: '8', num: '8', sections: '11.1–11.2', title: 'Exponents and radicals',
    intro: 'Negative exponents inside sums, fractional exponents, and switching between roots and exponents.',
    goals: ['Simplify sums with negative exponents into one fraction', 'Evaluate fractional exponents like 27^(−2/3) by hand', 'Use the exponent laws with fractions, and write roots as exponents'],
    drills: ['intexp', 'fraceval', 'fracsimp'],
    blocks: [
      { h: 'Negative exponents in sums' },
      { p: 'The laws of exponents (module 2) still hold, but only for factors. With a sum you must rewrite each negative power as a fraction and use a common denominator.' },
      { example: 'intexp', seed: 1 },
      { tip: 'Only the base touching the exponent moves: 2a<sup>−1</sup> = 2/a, but (2a)<sup>−1</sup> = 1/(2a).' },

      { h: 'Fractional exponents' },
      { rule: ['Definition', 'a<sup>1/n</sup> = <sup class="idx">n</sup>√a, and a<sup>m/n</sup> = (<sup class="idx">n</sup>√a)<sup>m</sup> = <sup class="idx">n</sup>√(a<sup>m</sup>). The bottom is the root, the top is the power.'] },
      { p: 'By hand, take the root first so the numbers stay small: 8<sup>2/3</sup> = (∛8)² = 2² = 4. A negative exponent then flips the result: 8<sup>−2/3</sup> = 1/4.' },
      { example: 'fraceval', seed: 2 },
      { example: 'fraceval', seed: 9 },

      { h: 'The laws with fractions' },
      { p: 'Add, subtract or multiply the fractional exponents exactly as you would whole ones; you just need a common denominator.' },
      { example: 'fracsimp', seed: 3, spec: { t: 0 } },
      { example: 'fracsimp', seed: 4, spec: { t: 1 } },
    ],
    lab: [{ drill: 'intexp', n: 3 }, { drill: 'fraceval', n: 4 }, { drill: 'fracsimp', n: 3 }],
  },
];

// A mixed test across every module, saved like a lab.
export const TEST = {
  id: 'test', labId: 'test-mixed', isTest: true, num: '', title: 'Practice test',
  intro: '20 problems mixed from all eight modules, no hints until you try. Do it without a calculator where you can, then check the steps for anything you missed.',
  lab: [
    { drill: 'bedmas' }, { drill: 'sigfig' }, { drill: 'laws' }, { drill: 'sci' },
    { drill: 'grouping' }, { drill: 'multiply' }, { drill: 'longdiv' }, { drill: 'synthetic' },
    { drill: 'linear' }, { drill: 'literal' }, { drill: 'word' },
    { drill: 'words' }, { drill: 'solveineq' }, { drill: 'three' },
    { drill: 'trinomial' }, { drill: 'cubes' },
    { drill: 'simplify' }, { drill: 'addsub' },
    { drill: 'fraceval' }, { drill: 'intexp' },
  ],
};
