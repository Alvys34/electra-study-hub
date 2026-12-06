// plane.js - the interactive complex plane: drag the point (mouse, touch or pen), nudge it with the arrow
// keys, or type a + jb or M∠θ. Live rectangular and polar readouts, the triangle, θ, and what a plain
// calculator tan⁻¹ would show (the quadrant trap).
import { planeBody } from './figs.js';
import { toPolar, toRect, quadrant, refAngle, naiveAtan, correction, fmtRect, fmtPolar, n2, r2, parseAns } from './cx.js';

const RANGE = 10;
const PRESETS = [[3, 4], [-6, 8], [-4, -3], [8, -6], [0, 5], [-7, 0], [5, 5]];

export function mountPlane(root) {
  let a = 3, b = 4, snap = true, drag = false;
  const qName = q => (typeof q === 'number' ? `Quadrant ${['', 'I', 'II', 'III', 'IV'][q]}` : q === 'origin' ? 'Origin' : `On the ${q[0] === '+' ? 'positive' : 'negative'} ${q.slice(1) === 'real' ? 'real' : 'imaginary'} axis`);
  root.innerHTML = `<div class="fn-pw widget">
    <h4>Try it: drag the point</h4>
    <p class="small muted">Drag the dot, or click it and use the arrow keys (Shift for small steps). You can also type a number below.</p>
    <div class="fn-pw-grid">
      <svg class="fn-plane fn-live" viewBox="0 0 400 400" role="application" aria-label="Interactive complex plane"><g class="fn-layer"></g>
        <circle class="fn-hit" r="22" tabindex="0" role="slider" aria-label="Point on the complex plane. Arrow keys move it." aria-valuetext=""/></svg>
      <div class="fn-pw-side">
        <div class="fn-read" aria-live="polite">
          <div><span class="muted">Rectangular</span><b class="fn-rect"></b></div>
          <div><span class="muted">Polar</span><b class="fn-pol"></b></div>
          <div class="fn-where"></div>
        </div>
        <div class="fn-type">
          <div class="fn-type-row"><label>a <input inputmode="decimal" data-in="a" aria-label="Real part a"></label><label>b (j) <input inputmode="decimal" data-in="b" aria-label="Imaginary part b"></label></div>
          <div class="fn-type-row"><label>M <input inputmode="decimal" data-in="M" aria-label="Magnitude M"></label><label>θ° <input inputmode="decimal" data-in="t" aria-label="Angle theta in degrees"></label></div>
        </div>
        <label class="chk"><input type="checkbox" data-snap checked> Snap to whole numbers</label>
        <div class="chips" aria-label="Try these points">${PRESETS.map(([x, y]) => `<button type="button" class="chip" data-p="${x},${y}">${fmtRect(x, y)}</button>`).join('')}</div>
      </div>
    </div>
    <div class="fn-trap"></div>
  </div>`;
  const svg = root.querySelector('svg'), layer = svg.querySelector('.fn-layer'), hit = svg.querySelector('.fn-hit');
  const k = (200 - 34) / RANGE;

  const draw = (from) => {
    const { body } = planeBody({ a, b, range: RANGE, size: 400 });
    layer.innerHTML = body;
    hit.setAttribute('cx', 200 + a * k); hit.setAttribute('cy', 200 - b * k);
    const { M, th } = toPolar(a, b), q = quadrant(a, b);
    root.querySelector('.fn-rect').textContent = fmtRect(a, b);
    root.querySelector('.fn-pol').textContent = fmtPolar(M, th);
    root.querySelector('.fn-where').innerHTML = `${qName(q)}${typeof q === 'number' ? ` · angle inside the triangle ${n2(refAngle(a, b))}°` : ''}`;
    hit.setAttribute('aria-valuetext', `${fmtRect(a, b)}, which is ${fmtPolar(M, th)}`);
    const trap = root.querySelector('.fn-trap');
    if (a < 0 && b !== 0) {
      const c = correction(a, b);
      trap.className = 'fn-trap warn';
      trap.innerHTML = `<b>Calculator trap.</b> A plain tan⁻¹(b ÷ a) = tan⁻¹(${n2(b)} ÷ ${n2(a)}) shows <b>${n2(naiveAtan(a, b))}°</b>, which points into quadrant ${b > 0 ? 'IV' : 'I'}. ${c.why.replace(/\.$/, '')}: ${n2(naiveAtan(a, b))}° ${c.add > 0 ? '+' : '−'} 180° = <b>${n2(th)}°</b>.`;
    } else if (a > 0 && b !== 0) {
      trap.className = 'fn-trap tip';
      trap.innerHTML = `Real part positive: tan⁻¹(${n2(b)} ÷ ${n2(a)}) = <b>${n2(th)}°</b> straight from the calculator.`;
    } else {
      trap.className = 'fn-trap tip';
      trap.innerHTML = a === 0 && b === 0 ? 'At the origin M = 0 and the angle doesn’t matter.' : `On an axis: no triangle needed. ${b === 0 ? (a > 0 ? 'Pointing right: 0°.' : 'Pointing left: 180°.') : b > 0 ? 'Straight up: +90° (that’s +j).' : 'Straight down: −90° (that’s −j).'}`;
    }
    const set = (key, v) => { const el = root.querySelector(`[data-in="${key}"]`); if (el !== from && document.activeElement !== el) el.value = v; };
    set('a', n2(a).replace('−', '-')); set('b', n2(b).replace('−', '-')); set('M', n2(M)); set('t', n2(th).replace('−', '-'));
  };

  const fromEvent = e => {
    const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM().inverse());
    let x = (p.x - 200) / k, y = (200 - p.y) / k;
    x = Math.max(-RANGE, Math.min(RANGE, x)); y = Math.max(-RANGE, Math.min(RANGE, y));
    a = snap ? Math.round(x) : r2(x); b = snap ? Math.round(y) : r2(y);
    draw();
  };
  svg.addEventListener('pointerdown', e => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    drag = true; svg.setPointerCapture(e.pointerId); e.preventDefault(); hit.focus({ preventScroll: true }); fromEvent(e);
  });
  svg.addEventListener('pointermove', e => { if (drag) fromEvent(e); });
  const end = () => { drag = false; };
  svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end); svg.addEventListener('lostpointercapture', end);
  hit.addEventListener('keydown', e => {
    const d = e.shiftKey ? 0.1 : 1, mv = { ArrowRight: [d, 0], ArrowLeft: [-d, 0], ArrowUp: [0, d], ArrowDown: [0, -d] }[e.key];
    if (!mv) return;
    e.preventDefault();
    a = r2(Math.max(-RANGE, Math.min(RANGE, a + mv[0]))); b = r2(Math.max(-RANGE, Math.min(RANGE, b + mv[1])));
    draw();
  });
  root.querySelectorAll('[data-in]').forEach(inp => inp.addEventListener('input', () => {
    const v = parseAns(inp.value);
    inp.classList.toggle('bad', inp.value.trim() !== '' && v == null);
    if (v == null) return;
    const key = inp.dataset.in;
    if (key === 'a' || key === 'b') { if (key === 'a') a = v; else b = v; }
    else {
      const M = key === 'M' ? Math.abs(v) : parseAns(root.querySelector('[data-in="M"]').value) ?? 0;
      const t = key === 't' ? v : parseAns(root.querySelector('[data-in="t"]').value) ?? 0;
      const r = toRect(M, t); a = r2(r.a); b = r2(r.b);
    }
    a = Math.max(-RANGE, Math.min(RANGE, a)); b = Math.max(-RANGE, Math.min(RANGE, b));
    draw(inp);
  }));
  root.querySelectorAll('[data-in]').forEach(inp => inp.addEventListener('blur', () => draw()));
  root.querySelector('[data-snap]').onchange = e => { snap = e.target.checked; };
  root.querySelector('.fn-pw .chips').addEventListener('click', e => {
    const btn = e.target.closest('[data-p]'); if (!btn) return;
    [a, b] = btn.dataset.p.split(',').map(Number); draw();
  });
  draw();
  return { unmount() {} };
}
