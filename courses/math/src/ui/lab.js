// lab.js (view) - a module's lab (and the mixed test). The saved lab state is the only source of truth: every
// click changes it through shared/lab.js, saves it, then redraws the page from it.
import * as L from '../../../../shared/lab.js';
import { newSeed } from '../../../../shared/rng.js';
import { getLab, putLab } from '../core/store.js';
import { checkAnswer } from '../drills/index.js';
import { makeProblems, countOf } from './problems.js';
import { problemHtml, stepsHtml, answerHtml } from './blocks.js';
import { answerForm, mountAnswer } from './answer.js';

export function renderLab(view, mod) {
  const id = mod.labId || `lab-${mod.id}`, count = countOf(mod.lab);
  let s = L.restore(getLab(id), id, count) || L.createLab(id, count, newSeed());
  let problems = makeProblems(mod.lab, s.seed);
  let fb = null; // feedback for the open problem only: { ok, text }
  let keep = null, ctlNow = null; // what was typed, kept across a redraw after a wrong answer
  const isTest = !!mod.isTest;

  const commit = (next, keepFb = false) => {
    if (!keepFb) { fb = null; keep = null; }
    s = next; putLab(s); draw();
  };

  function draw() {
    const solvedN = s.solved.length, i = s.current;
    const pills = Array.from({ length: count }, (_, k) =>
      `<button class="pill${k === i ? ' cur' : ''}${L.isSolved(s, k) ? ' done' : ''}${s.tries[k] ? ' seen' : ''}" data-go="${k}" aria-label="Problem ${k + 1}${L.isSolved(s, k) ? ', solved' : ''}"${k === i ? ' aria-current="step"' : ''}>${k + 1}</button>`).join('')
      + `<button class="pill sum${L.onSummary(s) ? ' cur' : ''}" data-go="${count}">Results</button>`;

    let body;
    if (L.onSummary(s)) {
      const open = Array.from({ length: count }, (_, k) => k).filter(k => !L.isSolved(s, k));
      const helped = s.revealed.length;
      body = `<div class="summary">
        <h2>${solvedN === count ? (isTest ? 'Test complete' : 'Lab complete') : `${solvedN} of ${count} solved`}</h2>
        <p>${open.length ? `Still open: ${open.map(k => `<button class="chip" data-go="${k}">${k + 1}</button>`).join(' ')}` : 'Every problem is solved. Nice work.'}</p>
        ${helped ? `<p class="mod-meta">You opened the solution on ${helped} problem${helped > 1 ? 's' : ''}. Try a new set to check you can do them alone.</p>` : ''}
        <div class="chips">${isTest ? '<a class="btn" href="#/">Back to the course</a>' : `<a class="btn" href="#/m/${mod.id}">Back to the lesson</a>`}<button class="btn" data-new>New set of problems</button></div>
      </div>`;
    } else {
      const { drill, spec } = problems[i], solved = L.isSolved(s, i), shown = solved || L.isRevealed(s, i);
      const form = solved ? '' : answerForm(drill, spec);
      const fbHtml = `<p class="fb ${fb ? (fb.ok ? 'ok' : 'no') : solved ? 'ok' : ''}" role="status">${fb ? fb.text : solved ? '✓ Solved' : ''}</p>`;
      body = `${problemHtml(drill, spec, { tag: `Problem ${i + 1} of ${count}${isTest ? ` · ${drill.short}` : ''}`, shown, extra: form + fbHtml })}
        ${shown ? stepsHtml(drill, spec) + answerHtml(drill, spec) : ''}
        <div class="lab-nav">
          <button class="btn" data-go="${i - 1}"${i === 0 ? ' disabled' : ''}>← Back</button>
          ${!shown && L.triesAt(s) >= 2 ? '<button class="btn" data-reveal>Show the solution</button>' : ''}
          <button class="btn${solved ? ' go' : ''}" data-next>${i === count - 1 ? 'Results →' : solved ? 'Next →' : 'Skip →'}</button>
        </div>`;
    }

    view.innerHTML = `<p class="crumbs"><a href="#/">Course</a> / ${isTest ? 'Practice test' : `<a href="#/m/${mod.id}">Module ${mod.num}</a> / Lab`}</p>
      <div class="lab-head"><h1 class="page-title">${isTest ? mod.title : `Lab: ${mod.title}`}</h1><span class="mod-meta">${solvedN}/${count} solved · saved in this browser</span></div>
      ${isTest ? `<p class="lede">${mod.intro}</p>` : ''}
      <div class="pills">${pills}</div>
      <div class="lab-body">${body}</div>`;

    view.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => commit(L.goTo(s, Number(b.dataset.go)))));
    view.querySelector('[data-next]')?.addEventListener('click', () => commit(L.next(s)));
    view.querySelector('[data-reveal]')?.addEventListener('click', () => commit(L.reveal(s)));
    view.querySelector('[data-new]')?.addEventListener('click', () => {
      if (!confirm(`Start a new set of ${count} problems? Your solved marks for this ${isTest ? 'test' : 'lab'} will be cleared.`)) return;
      const fresh = L.createLab(id, count, newSeed());
      problems = makeProblems(mod.lab, fresh.seed);
      commit(fresh);
    });
    const form = view.querySelector('form.answer-form');
    if (form) {
      const { drill, spec } = problems[s.current];
      const ctl = mountAnswer(form, drill, spec, v => {
        if (v === null) { fb = { ok: false, text: 'Pick an answer first.' }; draw(); return; }
        const r = checkAnswer(drill, v, spec);
        if (r.ok) { keep = null; fb = { ok: true, text: '✓ Correct!' }; commit(L.solve(s), true); view.querySelector('[data-next]')?.focus({ preventScroll: true }); return; }
        keep = { at: s.current, ...ctl.snapshot() };
        if (r.parseOnly) { fb = { ok: false, text: r.msg }; draw(); return; } // a typo isn't a wrong try
        const t = L.triesAt(s) + 1;
        fb = { ok: false, text: r.msg || (t >= 2 ? 'Not quite. Try again, or open the solution.' : 'Not quite. Try again.') };
        commit(L.miss(s), true);
        if (r.bad != null) ctlNow?.markBad(r.bad);
      }, keep && keep.at === s.current ? keep : null);
      ctlNow = ctl;
      if (fb && !fb.ok) ctl.focus();
    }
  }
  draw();
}
