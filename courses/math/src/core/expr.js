// expr.js - reads what the student types ("3x^2 - 2(x+1)", "x^(1/2)", "√72", "(a-b)/(2c)"), checks it against the
// right answer by trying both at several random points, and draws it back as typeset math for the live preview.
// Letters are single-letter variables unless the problem lists longer names (v0, R1, ΔT). Pure functions, no DOM.

export class ParseError extends Error {}

const FUNCS = ['sqrt', 'cbrt'];
const SUP = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-' };

// Turn the raw text into tokens. `names` are multi-letter variable names allowed in this problem.
function tokenize(src, names = []) {
  let s = String(src ?? '')
    .replace(/[−–—]/g, '-').replace(/[×·∙⋅]/g, '*').replace(/÷/g, '/').replace(/π/g, 'pi')
    .replace(/∞/g, 'inf');
  s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/g, m => `^(${[...m].map(c => SUP[c]).join('')})`);
  const long = [...names].filter(n => n.length > 1).sort((a, b) => b.length - a.length);
  const out = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) { i++; continue; }
    const num = s.slice(i).match(/^(\d+\.?\d*|\.\d+)/);
    if (num) { out.push({ t: 'num', v: parseFloat(num[1]), raw: num[1] }); i += num[1].length; continue; }
    if (c === '√') { out.push({ t: 'fn', v: 'sqrt' }); i++; continue; }
    if (c === '∛') { out.push({ t: 'fn', v: 'cbrt' }); i++; continue; }
    if ('+-*/^()[]{}|,'.includes(c)) { out.push({ t: c }); i++; continue; }
    const rest = s.slice(i);
    const fn = FUNCS.find(f => rest.toLowerCase().startsWith(f));
    if (fn) { out.push({ t: 'fn', v: fn }); i += fn.length; continue; }
    if (rest.startsWith('pi')) { out.push({ t: 'num', v: Math.PI, raw: 'π' }); i += 2; continue; }
    const nm = long.find(n => rest.startsWith(n));
    if (nm) { out.push({ t: 'var', v: nm }); i += nm.length; continue; }
    if (/[a-zA-ZΔαβθωλμρ]/.test(c)) { out.push({ t: 'var', v: c }); i++; continue; }
    throw new ParseError(`I can't read “${c}”.`);
  }
  return out;
}

const CLOSE = { '(': ')', '[': ']', '{': '}' };

// Recursive descent: sums, then products (including 2x and 3(x+1)), then unary minus, then powers.
export function parse(src, { names = [] } = {}) {
  const toks = tokenize(src, names);
  if (!toks.length) throw new ParseError('Type an answer first.');
  let p = 0;
  const peek = () => toks[p], eat = t => { if (toks[p]?.t !== t) throw new ParseError(t === ')' ? 'A bracket is not closed.' : `Expected “${t}”.`); return toks[p++]; };
  const startsAtom = k => k && (k.t === 'num' || k.t === 'var' || k.t === 'fn' || k.t === '(' || k.t === '[' || k.t === '{');

  function sum() {
    let a = product();
    while (peek()?.t === '+' || peek()?.t === '-') {
      const op = toks[p++].t;
      a = { t: op === '+' ? 'add' : 'sub', a, b: product() };
    }
    return a;
  }
  function product() {
    let a = unary();
    for (;;) {
      const k = peek();
      if (k?.t === '*' || k?.t === '/') { p++; a = { t: k.t === '*' ? 'mul' : 'div', a, b: unary() }; }
      else if (startsAtom(k)) a = { t: 'mul', a, b: power(), implicit: true };
      else return a;
    }
  }
  function unary() {
    if (peek()?.t === '-') { p++; return { t: 'neg', a: unary() }; }
    if (peek()?.t === '+') { p++; return unary(); }
    return power();
  }
  function power() {
    const base = atom();
    if (peek()?.t === '^') { p++; return { t: 'pow', a: base, b: unary() }; }
    return base;
  }
  function atom() {
    const k = toks[p++];
    if (!k) throw new ParseError('The answer stops too early.');
    if (k.t === 'num') return { t: 'num', v: k.v, raw: k.raw };
    if (k.t === 'var') return { t: 'var', v: k.v };
    if (k.t === '(' || k.t === '[' || k.t === '{') { const e = sum(); eat(CLOSE[k.t]); return { t: 'paren', a: e, br: k.t }; }
    if (k.t === '|') { const e = sum(); eat('|'); return { t: 'abs', a: e }; }
    if (k.t === 'fn') {
      if (peek()?.t === '(') { p++; const e = sum(); eat(')'); return { t: 'fn', f: k.v, a: e }; }
      return { t: 'fn', f: k.v, a: power() }; // √72, √x
    }
    throw new ParseError(k.t === ')' ? 'There is an extra “)”.' : `Something is missing before “${k.t}”.`);
  }

  const tree = sum();
  if (p < toks.length) throw new ParseError(toks[p].t === ')' ? 'There is an extra “)”.' : `I can't read the part from “${toks[p].t === 'num' ? toks[p].raw : toks[p].v || toks[p].t}”.`);
  return tree;
}

export function evaluate(n, env = {}) {
  switch (n.t) {
    case 'num': return n.v;
    case 'var': if (!(n.v in env)) throw new ParseError(`Unknown letter “${n.v}”.`); return env[n.v];
    case 'paren': return evaluate(n.a, env);
    case 'neg': return -evaluate(n.a, env);
    case 'abs': return Math.abs(evaluate(n.a, env));
    case 'add': return evaluate(n.a, env) + evaluate(n.b, env);
    case 'sub': return evaluate(n.a, env) - evaluate(n.b, env);
    case 'mul': return evaluate(n.a, env) * evaluate(n.b, env);
    case 'div': return evaluate(n.a, env) / evaluate(n.b, env);
    case 'pow': return realPow(evaluate(n.a, env), evaluate(n.b, env));
    case 'fn': { const x = evaluate(n.a, env); return n.f === 'sqrt' ? Math.sqrt(x) : Math.cbrt(x); }
    default: throw new ParseError('Unknown piece.');
  }
}

// a^b for real numbers: negative bases only with integer or odd-denominator exponents.
export function realPow(a, b) {
  if (a >= 0 || Number.isInteger(b)) return Math.pow(a, b);
  for (const q of [3, 5, 7, 9, 11]) {
    const pn = Math.round(b * q);
    if (Math.abs(b * q - pn) < 1e-9) { const m = Math.pow(-a, pn / q); return pn % 2 === 0 ? m : -m; }
  }
  return NaN;
}

export const varsOf = (n, out = new Set()) => {
  if (n.t === 'var') out.add(n.v);
  for (const k of ['a', 'b']) if (n[k]) varsOf(n[k], out);
  return out;
};

export const size = n => 1 + (n.a ? size(n.a) : 0) + (n.b ? size(n.b) : 0);

// A number answer: "-7/3", "2.5", "3^2", "√2". NaN when it can't be read or has letters in it.
export function numberOf(src) {
  try { const t = parse(src); return varsOf(t).size ? NaN : evaluate(t); } catch { return NaN; }
}

// Sample points for checking: positive, away from 0 and 1, so roots and fractions stay defined and tests are strict.
const SAMPLES = [1.37, 2.11, 0.53, 3.29, 1.83, 0.71, 2.57];

// Same value as the target at every sample point (vars come from the target). Returns { ok, msg }.
export function sameValue(input, target, { names = [], vars } = {}) {
  let a, b;
  try { a = typeof input === 'string' ? parse(input, { names }) : input; } catch (e) { return { ok: false, msg: e.message, parseError: true }; }
  b = typeof target === 'string' ? parse(target, { names }) : target;
  const want = vars || [...varsOf(b)];
  const extra = [...varsOf(a)].filter(v => !want.includes(v));
  if (extra.length) return { ok: false, msg: `Your answer uses “${extra[0]}”, which isn't in this problem.`, tree: a };
  let tried = 0;
  for (let k = 0; k < SAMPLES.length; k++) {
    const env = Object.fromEntries(want.map((v, j) => [v, SAMPLES[(k + j * 3) % SAMPLES.length] + j * 0.17]));
    const y = evaluate(b, env);
    if (!Number.isFinite(y)) continue;
    const x = evaluate(a, env);
    tried++;
    if (!Number.isFinite(x) || Math.abs(x - y) > 1e-7 * Math.max(1, Math.abs(y))) return { ok: false, tree: a };
  }
  return { ok: tried > 0, tree: a };
}

// ---- form checks: equal is not enough when the question asks for a particular form ----

const strip = n => (n.t === 'paren' ? strip(n.a) : n);
const isSum = n => { n = strip(n); return n.t === 'add' || n.t === 'sub'; };
const walk = (n, f) => { f(n); if (n.a) walk(n.a, f); if (n.b) walk(n.b, f); };

// Factored: the whole thing is a product (or a negated product) with at least one bracketed sum in it.
export function isFactored(n) {
  let top = n;
  while (top.t === 'neg') top = top.a;
  if (top.t === 'paren' && !isSum(top.a)) top = strip(top);
  if (top.t !== 'mul' && top.t !== 'pow') return false;
  let hasSum = false;
  walk(top, k => { if (k.t === 'paren' && isSum(k.a)) hasSum = true; });
  return hasSum;
}

// Expanded: no bracket that holds a sum is multiplied, divided or raised to a power.
export function isExpanded(n) {
  let ok = true;
  walk(n, k => {
    if ((k.t === 'mul' || k.t === 'pow' || k.t === 'div') && [k.a, k.b].some(c => c && c.t === 'paren' && isSum(c.a))) ok = false;
    if (k.t === 'neg' && k.a.t === 'paren' && isSum(k.a.a)) ok = false;
  });
  return ok;
}

// No negative or zero exponents anywhere (x^-2 must be written 1/x^2).
export function hasNegExp(n) {
  let bad = false;
  walk(n, k => {
    if (k.t !== 'pow') return;
    let v; try { v = evaluate(k.b, {}); } catch { return; }
    if (v <= 0) bad = true;
  });
  return bad;
}

// One fraction: the top level is a single division (or a whole expression with no division).
export function isSingleFraction(n) {
  let top = n;
  while (top.t === 'neg' || (top.t === 'paren')) top = top.a;
  let divs = 0; // a number over a number, like (1/4)x², is a coefficient, not a fraction to combine
  walk(top, k => { if (k.t === 'div' && (varsOf(k.a).size || varsOf(k.b).size)) divs++; });
  return top.t === 'div' ? divs === 1 : divs === 0;
}

// Radicals simplified: every number left under a square root has no square factor (√72 -> 6√2).
export function radicalsSimplified(n, index = 'sqrt') {
  let ok = true;
  walk(n, k => {
    if (k.t !== 'fn' || k.f !== index) return;
    let v; try { v = evaluate(k.a, {}); } catch { return; }
    if (!Number.isInteger(v)) return;
    const pw = index === 'sqrt' ? 2 : 3;
    for (let f = 2; f ** pw <= Math.abs(v); f++) if (v % f ** pw === 0) ok = false;
  });
  return ok;
}

// ---- typesetting: the parsed tree back to HTML, for the live preview and for showing answers ----

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const SUBNAME = v => (/^[A-Za-zΔ]+\d+$/.test(v) ? `${esc(v.replace(/\d+$/, ''))}<sub>${v.match(/\d+$/)[0]}</sub>` : esc(v));

function fmtNum(n) {
  if (n.raw) return n.raw;
  return String(Math.round(n.v * 1e9) / 1e9);
}

export function toHtml(n) {
  switch (n.t) {
    case 'num': return fmtNum(n);
    case 'var': return `<i>${SUBNAME(n.v)}</i>`;
    case 'paren': { const c = CLOSE[n.br || '('] || ')'; return `${n.br || '('}${toHtml(n.a)}${c}`; }
    case 'neg': return `−${toHtml(n.a)}`;
    case 'abs': return `|${toHtml(n.a)}|`;
    case 'add': return `${toHtml(n.a)} + ${toHtml(n.b)}`;
    case 'sub': return `${toHtml(n.a)} − ${toHtml(n.b)}`;
    case 'mul': {
      const tight = n.implicit && n.b.t !== 'num';
      return `${toHtml(n.a)}${tight ? '' : ' · '}${toHtml(n.b)}`;
    }
    case 'div': return frac(toHtml(strip(n.a)), toHtml(strip(n.b)));
    case 'pow': return `${toHtml(n.a)}<sup>${toHtml(strip(n.b))}</sup>`;
    case 'fn': return n.f === 'sqrt' ? `√<span class="rad">${toHtml(strip(n.a))}</span>` : `∛<span class="rad">${toHtml(strip(n.a))}</span>`;
    default: return '';
  }
}

export const frac = (top, bot) => `<span class="fr"><span>${top}</span><span>${bot}</span></span>`;

// Typeset a string we wrote ourselves (answers, steps). Falls back to the plain text if it doesn't parse.
export function tex(src, opts) {
  try { return toHtml(parse(src, opts)); } catch { return esc(src); }
}
