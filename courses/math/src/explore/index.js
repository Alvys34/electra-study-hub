// explore/index.js - the hands-on part of each lesson: small tools you move with sliders and buttons, and the
// maths underneath updates as you go. Each one is mounted into a lesson block by id.
import { nlineHtml, mountNumberLine } from '../ui/answer.js';
import { synth, poly, peval, lin, m } from '../core/num.js';
import { tex } from '../core/expr.js';

const M = s => `<span class="m">${tex(s)}</span>`;
const slider = (name, lo, hi, v, label) => `<label class="sl"><span>${label}</span><input type="range" name="${name}" min="${lo}" max="${hi}" step="1" value="${v}"><b data-out="${name}"></b></label>`;

const WIDGETS = {
  // Set an inequality on the line and read it three ways.
  numberline(host) {
    host.innerHTML = `${nlineHtml()}<p class="cap">Pick a shape, move a and b with − and +, and tick “include” (or click a dot) to fill it in. The line underneath reads it back as an inequality and in interval notation.</p>`;
    mountNumberLine(host.querySelector('.nline-in'), { start: { shape: 'between', a: -2, b: 4, aIn: true } });
  },

  // Slide the decimal point: the power of ten counts the places it moved.
  sci(host) {
    const digits = '352';
    host.innerHTML = `<div class="sci-show"><div class="sci-plain m big" data-plain></div><div class="sci-eq">=</div><div class="sci-form m big" data-sci></div></div>
      ${slider('e', -6, 8, 4, 'Power of ten')}<p class="cap" data-why></p>`;
    const plain = e => {
      if (e >= 2) return digits + '0'.repeat(e - 2);
      if (e >= 0) return `${digits.slice(0, e + 1)}.${digits.slice(e + 1)}`;
      return `0.${'0'.repeat(-e - 1)}${digits}`;
    };
    const group = str => { const [i, f] = str.split('.'); return i.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + (f ? `.${f}` : ''); };
    const r = host.querySelector('input');
    const draw = () => {
      const e = Number(r.value);
      host.querySelector('[data-out="e"]').textContent = m(e);
      host.querySelector('[data-plain]').textContent = group(plain(e));
      host.querySelector('[data-sci]').innerHTML = `3.52 × 10<sup>${m(e)}</sup>`;
      host.querySelector('[data-why]').innerHTML = e === 0 ? '10⁰ = 1: the number is already between 1 and 10.'
        : e > 0 ? `A positive power: the point moves <b>${e} place${e > 1 ? 's' : ''} right</b>. Big numbers have positive exponents.`
          : `A negative power: the point moves <b>${-e} place${e < -1 ? 's' : ''} left</b>. Numbers smaller than 1 have negative exponents.`;
    };
    r.addEventListener('input', draw); draw();
  },

  // x^m · x^n: count the x's.
  laws(host) {
    host.innerHTML = `${slider('m', 1, 6, 3, 'm')}${slider('n', 1, 6, 2, 'n')}
      <div class="tiles" data-tiles></div><p class="law" data-law></p>
      <label class="toggle"><input type="checkbox" data-div> Divide instead (x<sup>m</sup> ÷ x<sup>n</sup>)</label>`;
    const [a, b] = host.querySelectorAll('input[type=range]'), div = host.querySelector('[data-div]');
    const draw = () => {
      const mm = Number(a.value), n = Number(b.value);
      host.querySelector('[data-out="m"]').textContent = mm; host.querySelector('[data-out="n"]').textContent = n;
      const t = (k, cls) => Array.from({ length: k }, () => `<span class="tile ${cls}">x</span>`).join('');
      if (!div.checked) {
        host.querySelector('[data-tiles]').innerHTML = `<span class="grp">${t(mm, 'a')}</span><span class="op">·</span><span class="grp">${t(n, 'b')}</span>`;
        host.querySelector('[data-law]').innerHTML = `x<sup>${mm}</sup> · x<sup>${n}</sup> = ${mm + n} x’s multiplied = <b>x<sup>${mm + n}</sup></b>. Multiplying adds the exponents.`;
      } else {
        const keep = mm - n, cancel = Math.min(mm, n);
        host.querySelector('[data-tiles]').innerHTML = `<span class="frac-tiles"><span class="grp">${t(cancel, 'a gone')}${t(Math.max(0, keep), 'a')}</span><span class="bar"></span><span class="grp">${t(cancel, 'b gone')}${t(Math.max(0, -keep), 'b')}</span></span>`;
        host.querySelector('[data-law]').innerHTML = `x<sup>${mm}</sup> ÷ x<sup>${n}</sup>: ${cancel} pair${cancel > 1 ? 's' : ''} cancel, leaving <b>${keep === 0 ? '1 = x<sup>0</sup>' : keep > 0 ? `x<sup>${keep}</sup>` : `1/x<sup>${-keep}</sup> = x<sup>${m(keep)}</sup>`}</b>. Dividing subtracts: ${mm} − ${n} = ${m(keep)}. That is where x<sup>0</sup> = 1 and negative exponents come from.`;
      }
    };
    [a, b, div].forEach(el => el.addEventListener('input', draw)); draw();
  },

  // Synthetic division for any test value r, with the graph: the remainder is the height P(r).
  synth(host) {
    const cs = [1, -2, -5, 6]; // (x - 1)(x + 2)(x - 3)
    host.innerHTML = `<p class="cap">P(x) = ${M(poly(cs))}. Slide r and watch the remainder: it is always P(r), the height of the curve at x = r.</p>
      ${slider('r', -4, 4, 2, 'Divide by x − r, r =')}<div class="synth-live" data-table></div><div class="plot" data-plot></div><p class="law" data-law></p>`;
    const r = host.querySelector('input');
    const W = 1000, H = 380, X = x => 60 + ((x + 4.5) / 9) * (W - 120), Y = y => H / 2 - y * 6;
    let curve = '';
    for (let x = -4.5; x <= 4.5001; x += 0.05) { const y = peval(cs, x); curve += `${curve ? 'L' : 'M'}${X(x).toFixed(1)} ${Math.max(-40, Math.min(H + 40, Y(y))).toFixed(1)} `; }
    const draw = () => {
      const k = Number(r.value), { mid, bottom, remainder: R, quotient } = synth(cs, k);
      host.querySelector('[data-out="r"]').textContent = m(k);
      host.querySelector('[data-table]').innerHTML = `<table class="synth"><tr><td class="r" rowspan="2"><span>${m(k)}</span></td>${cs.map((c, i) => `<td class="top${i === cs.length - 1 ? ' rem' : ''}">${m(c)}</td>`).join('')}</tr>
        <tr>${mid.map((v, i) => `<td class="mid${i === cs.length - 1 ? ' rem' : ''}">${v === null ? '' : m(v)}</td>`).join('')}</tr>
        <tr class="line"><td></td>${bottom.map((v, i) => `<td class="bot${i === cs.length - 1 ? ' rem' : ''}"><b>${m(v)}</b></td>`).join('')}</tr></table>`;
      let g = `<line class="ax" x1="20" y1="${H / 2}" x2="${W - 20}" y2="${H / 2}"/>`;
      for (let x = -4; x <= 4; x++) g += `<line class="tk" x1="${X(x)}" y1="${H / 2 - 6}" x2="${X(x)}" y2="${H / 2 + 6}"/><text class="tl" x="${X(x)}" y="${H / 2 + 28}" text-anchor="middle">${m(x)}</text>`;
      g += `<path class="cv" d="${curve}"/>`;
      const py = Y(R), clipped = py < 0 || py > H;
      g += `<line class="drop${R === 0 ? ' zero' : ''}" x1="${X(k)}" y1="${H / 2}" x2="${X(k)}" y2="${Math.max(8, Math.min(H - 8, py))}"/>`;
      if (!clipped) g += `<circle class="pt${R === 0 ? ' zero' : ''}" cx="${X(k)}" cy="${py}" r="11"/>`;
      g += `<text class="pl" x="${X(k) + (k > 2 ? -16 : 16)}" y="${Math.max(30, Math.min(H - 14, py - 14))}" text-anchor="${k > 2 ? 'end' : 'start'}">P(${m(k)}) = ${m(R)}</text>`;
      host.querySelector('[data-plot]').innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Graph of P(x) with the point at x = ${k}">${g}</svg>`;
      host.querySelector('[data-law]').innerHTML = R === 0
        ? `Remainder <b>0</b>: the curve crosses zero at x = ${m(k)}, so ${M(lin(1, -k))} <b>is a factor</b>. P(x) = ${M(lin(1, -k))}(${M(poly(quotient))}).`
        : `Remainder <b>${m(R)}</b> = P(${m(k)}). Not zero, so ${M(lin(1, -k))} is not a factor.`;
    };
    r.addEventListener('input', draw); draw();
  },

  // The ac method: list the factor pairs of ac and find the one that adds to b.
  ac(host) {
    const LIST = [[1, 7, 12], [1, -1, -12], [2, 7, 3], [6, -7, -3], [3, -10, 8], [4, 4, -15], [2, -5, -12]];
    host.innerHTML = `<div class="chips" data-pick>${LIST.map((t, i) => `<button type="button" class="chip${i === 2 ? ' on' : ''}" data-i="${i}">${M(poly(t))}</button>`).join('')}</div><div data-out></div>`;
    const draw = i => {
      const [a, b, c] = LIST[i], ac = a * c, pairs = [];
      for (let d = 1; d <= Math.abs(ac); d++) if (ac % d === 0) { const e = ac / d; if (d <= Math.abs(e)) { pairs.push([d, e]); pairs.push([-d, -e]); } }
      const hit = pairs.find(([p, q]) => p + q === b);
      host.querySelector('[data-out]').innerHTML = `<p class="law">a × c = ${a} × ${m(c)} = <b>${m(ac)}</b>. Which pair multiplies to ${m(ac)} and adds to <b>${m(b)}</b>?</p>
        <div class="pairs">${pairs.map(([p, q]) => `<span class="pair${hit && p === hit[0] && q === hit[1] ? ' hit' : ''}">${m(p)} × ${m(q)}<small>sum ${m(p + q)}</small></span>`).join('')}</div>
        ${hit ? `<p class="law">Split ${M(`${b}x`)} into ${M(`${hit[0]}x`)} and ${M(`${hit[1]}x`)}, group in pairs, and take out the common bracket.</p>` : ''}`;
      host.querySelectorAll('[data-i]').forEach(bt => bt.classList.toggle('on', Number(bt.dataset.i) === i));
    };
    host.querySelectorAll('[data-i]').forEach(bt => bt.addEventListener('click', () => draw(Number(bt.dataset.i))));
    draw(2);
  },
};

export function mountExplore(host, id, { caption = '' } = {}) {
  host.classList.add('explore');
  const inner = document.createElement('div');
  host.innerHTML = caption ? `<p class="cap">${caption}</p>` : '';
  host.appendChild(inner);
  WIDGETS[id]?.(inner);
}
