// expr.test.js - the answer reader: parsing, values, and the form rules (factored, expanded, positive exponents).
import test from 'node:test';
import assert from 'node:assert/strict';
import { parse, evaluate, sameValue, numberOf, isFactored, isExpanded, hasNegExp, isSingleFraction, radicalsSimplified, toHtml } from '../src/core/expr.js';

test('implicit multiplication, powers and unary minus', () => {
  const v = (s, env = {}) => evaluate(parse(s), env);
  assert.equal(v('2x^2', { x: 3 }), 18);
  assert.equal(v('-x^2', { x: 3 }), -9);
  assert.equal(v('(-3)^2'), 9);
  assert.equal(v('3(x+1)(x-1)', { x: 2 }), 9);
  assert.equal(v('2x^-1', { x: 4 }), 0.5);
  assert.equal(v('x^(1/2)', { x: 9 }), 3);
  assert.ok(Math.abs(v('√72') ** 2 - 72) < 1e-9);
  assert.equal(v('6√2'), 6 * Math.SQRT2);
  assert.equal(v('|−3| + 4'), 7);
  assert.equal(v('x²y³', { x: 2, y: 1 }), 4);
  assert.equal(numberOf('(-8)^(1/3)'), -2);
  assert.equal(numberOf('-7/3'), -7 / 3);
  assert.ok(Number.isNaN(numberOf('2x')));
});

test('multi-letter names (subscripts) are read as one variable', () => {
  assert.equal(evaluate(parse('(v - v0)/t', { names: ['v0'] }), { v: 10, v0: 4, t: 2 }), 3);
  assert.ok(sameValue('R R1/(R1 - R)', 'R*R1/(R1-R)', { names: ['R1', 'R2'] }).ok);
});

test('sameValue compares at many points and rejects stray letters', () => {
  assert.ok(sameValue('(x+3)(x-2)', 'x^2 + x - 6').ok);
  assert.ok(!sameValue('(x+3)(x+2)', 'x^2 + x - 6').ok);
  assert.ok(!sameValue('y', 'x').ok);
  assert.ok(sameValue('ab/(a+b)', '(a^(-1)+b^(-1))^(-1)').ok);
  assert.ok(sameValue('3((', 'x').parseError);
});

test('form rules', () => {
  assert.ok(isFactored(parse('(x+3)(x-2)')));
  assert.ok(isFactored(parse('2(x+1)^2')));
  assert.ok(!isFactored(parse('x^2+x-6')));
  assert.ok(isExpanded(parse('x^2+x-6')));
  assert.ok(!isExpanded(parse('(x+1)(x-1)')));
  assert.ok(hasNegExp(parse('x^-2')));
  assert.ok(!hasNegExp(parse('1/x^2')));
  assert.ok(isSingleFraction(parse('(5x+3)/(x(x+1))')));
  assert.ok(!isSingleFraction(parse('3/x + 2/(x+1)')));
  assert.ok(radicalsSimplified(parse('6√2')));
  assert.ok(!radicalsSimplified(parse('√72')));
});

test('typesetting keeps the structure', () => {
  assert.match(toHtml(parse('(a-b)/(2c)')), /class="fr"/);
  assert.match(toHtml(parse('x^2')), /<sup>2<\/sup>/);
});
