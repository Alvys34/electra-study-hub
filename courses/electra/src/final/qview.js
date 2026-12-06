// qview.js - how one question looks and is marked: the stem, an optional circuit, typed-answer boxes or
// four options, the worked solution (with the triangle drawn for complex numbers), and friendly hints
// for the classic mistakes. Used by the drill, the topic practice and the mock final.
import { parseAns, isRight, normDeg, naiveAtan, n2, r2 } from './cx.js';
import { planeSVG } from './figs.js';

let uid = 0;

/** Question body. o: { answer (saved answer for the mock), locked } */
export function qHTML(q, o = {}) {
  const id = ++uid;
  let body;
  if (q.kind === 'mc') {
    body = `<div class="fn-opts" role="group" aria-label="Answer options">${q.options.map((t, i) => `<button type="button" class="fn-opt${o.answer?.opt === i ? ' picked' : ''}" data-opt="${i}" aria-pressed="${o.answer?.opt === i}"><span class="fn-key" aria-hidden="true">${'abcd'[i]}</span><span>${t}</span></button>`).join('')}</div>`;
  } else {
    body = `<div class="fn-fields">${q.fields.map((f, i) => {
      const v = o.answer?.vals?.[i] ?? '';
      const pre = f.unit === 'j' ? '<span class="u pre">j</span>' : '';
      const post = f.unit && f.unit !== 'j' ? `<span class="u">${f.unit}</span>` : '';
      return `<div class="fld fn-fld"><label class="fld-l" for="fq${id}-${i}">${f.label}</label>
        <div class="inrow">${pre}<input id="fq${id}-${i}" data-f="${i}" inputmode="decimal" autocomplete="off" spellcheck="false" value="${String(v).replace(/"/g, '&quot;')}">${post}</div>
        <p class="fn-fmsg" data-fmsg="${i}" aria-live="polite"></p></div>`;
    }).join('')}</div>`;
  }
  return `<div class="fn-stem">${q.stem}</div>${q.fig ? `<div class="fig fn-qfig"><div class="fig-art">${q.fig}</div></div>` : ''}${body}`;
}

export function solutionHTML(q) {
  const steps = `<ol class="steps">${q.steps.filter(s => s.t !== 'Answer:').map(s => `<li>${s.t ? `<div class="rule">${s.t}</div>` : ''}${s.eq ? `<div class="eq">${s.eq}</div>` : ''}</li>`).join('')}</ol>`;
  const fig = q.plane ? `<div class="fig fn-solfig"><div class="fig-art">${planeSVG({ a: q.plane.a, b: q.plane.b })}</div><figcaption>The triangle for this one: a across, b up or down, M along the arrow, θ from the positive real axis.</figcaption></div>` : '';
  return `<div class="fn-sol"><h3>Worked solution</h3><div class="fn-sol-grid${fig ? ' has-fig' : ''}"><div>${steps}
    ${q.note ? `<p class="${/trap|Watch|Parallel/.test(q.note) ? 'warn' : 'tip'}">${q.note}</p>` : ''}
    <p class="fn-ans">Answer: <b>${q.answer}</b></p></div>${fig}</div></div>`;
}

/** What the student has entered so far. */
export function readAnswer(el, q) {
  if (q.kind === 'mc') { const b = el.querySelector('.fn-opt.picked'); return b ? { opt: +b.dataset.opt } : null; }
  const vals = q.fields.map((_, i) => el.querySelector(`[data-f="${i}"]`)?.value ?? '');
  return vals.some(v => v.trim() !== '') ? { vals } : null;
}

/** Mark an answer: { ok, per: [true|false|null per field], empty } */
export function grade(q, ans) {
  if (!ans) return { ok: false, per: [], empty: true };
  if (q.kind === 'mc') return { ok: ans.opt === q.correct, per: [ans.opt === q.correct] };
  const per = q.fields.map((f, i) => { const v = parseAns(ans.vals?.[i]); return v == null ? null : isRight(f, v); });
  // empty = nothing typed at all; text that isn't a number ('abc') is not empty, it gets a per-box hint
  return { ok: per.every(p => p === true), per, empty: (ans.vals || []).every(v => String(v ?? '').trim() === '') };
}

/** A specific nudge for a wrong typed value, or ''. */
export function hintFor(q, f, raw) {
  const v = parseAns(raw);
  if (v == null) return raw.trim() ? 'Type a plain number, like 53.13 or −3.5.' : 'Fill this in.';
  const ans = f.ans, close = (x, y, t) => Math.abs(x - y) <= t;
  if (f.angle || f.unit === '°') {
    if (q.plane && q.plane.a < 0 && close(normDeg(v - naiveAtan(q.plane.a, q.plane.b)), 0, 0.2)) return 'That’s the calculator’s raw tan⁻¹. The real part is negative, so the arrow points left: add or subtract 180°.';
    if (close(v, -ans, 0.2) && Math.abs(ans) > 0.2) return 'Right size, wrong sign. Sketch it: is the arrow above or below the real axis?';
    if (close(Math.abs(v), 90 - refInside(ans), 0.2)) return 'Looks like tan⁻¹(real ÷ imaginary). It’s the other way up: tan⁻¹(b ÷ a), or tan⁻¹(X ÷ R) in series.';
    if (close(v, ans * Math.PI / 180, 0.02)) return 'That looks like radians. Switch your calculator to degree mode.';
    return 'Not quite. Check which quadrant the point is in, then the angle inside the triangle.';
  }
  if (Math.abs(ans) > 1e-9) {
    if (close(v, -ans, Math.max(0.02, Math.abs(ans) * 0.01))) return 'Right size, wrong sign. Which way does that part point?';
    for (const m of [1000, 1e-3, 1e6, 1e-6]) if (close(v, ans * m, Math.abs(ans * m) * 0.01)) return `Check the unit: the answer box is in ${f.unit || 'plain numbers'}.`;
  }
  return 'Not quite. Open the worked solution if you’re stuck.';
}
function refInside(th) { const a = Math.abs(normDeg(th)); return a > 90 ? 180 - a : a; }

export { n2, r2 };
