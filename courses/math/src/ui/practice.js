// practice.js (view) - endless problems of one kind, or the list of every kind. Nothing here is saved: it's a
// place to drill one skill until it's automatic.
import { DRILLS } from '../drills/index.js';
import { MODULES } from '../content/modules.js';
import { checkAnswer } from '../drills/index.js';
import { makeRng, newSeed } from '../../../../shared/rng.js';
import { problemHtml, stepsHtml, answerHtml } from './blocks.js';
import { answerForm, mountAnswer } from './answer.js';

export function renderPractice(view, drillId, variantIdx = 0) {
  const drill = DRILLS[drillId];
  if (!drill) {
    view.innerHTML = `<p class="crumbs"><a href="#/">Course</a> / Practice</p>
      <h1 class="page-title">Practice</h1>
      <p class="lede">Pick a skill and get a new problem every time. Nothing is saved here, so try as many as you like. For a scored set, use the labs or the <a href="#/test">practice test</a>.</p>
      <div class="drill-groups">${MODULES.map(mod => `<section class="drill-group"><h2><span class="mod-num">MODULE ${mod.num}</span>${mod.title}</h2>
        <div class="chips">${mod.drills.map(id => `<a class="chip" href="#/practice/${id}">${DRILLS[id].name}</a>`).join('')}</div></section>`).join('')}</div>`;
    return;
  }
  const mod = MODULES.find(x => x.drills.includes(drill.id));
  const variants = drill.variants || [];
  const variant = variants[variantIdx] || variants[0];
  const rng = makeRng(newSeed());
  view.innerHTML = `<p class="crumbs"><a href="#/">Course</a> / <a href="#/practice">Practice</a>${mod ? ` / <a href="#/m/${mod.id}">Module ${mod.num}</a>` : ''}</p>
    <h1 class="page-title">${drill.name}</h1>
    ${mod ? `<div class="chips" style="margin-bottom:10px">${mod.drills.map(id => `<a class="chip${id === drill.id ? ' on' : ''}" href="#/practice/${id}">${DRILLS[id].short}</a>`).join('')}</div>` : ''}
    ${variants.length > 1 ? `<div class="chips sub">${variants.map((v, k) => `<a class="chip${v === variant ? ' on' : ''}" href="#/practice/${drill.id}/${k}">${v.label}</a>`).join('')}</div>` : ''}
    <div id="quiz" class="lab-body" style="margin-top:18px"></div>`;

  const quiz = view.querySelector('#quiz');
  let spec, solved, tries, fb, keep, streak = 0;
  const fresh = () => { spec = drill.random(rng, variant?.spec); solved = false; tries = 0; fb = null; keep = null; draw(); };
  function draw() {
    const shown = solved || tries >= 3;
    quiz.innerHTML = problemHtml(drill, spec, { tag: streak > 1 ? `Problem · ${streak} in a row` : 'Problem', shown, extra: (shown ? '' : answerForm(drill, spec)) + `<p class="fb ${fb ? (fb.ok ? 'ok' : 'no') : ''}" role="status">${fb ? fb.text : ''}</p>` })
      + (shown ? stepsHtml(drill, spec) + answerHtml(drill, spec) : '')
      + `<div class="lab-nav"><span>${!shown && tries >= 1 ? '<button class="btn" data-show>Show the solution</button>' : ''}</span><button class="btn${solved ? ' go' : ''}" data-new>New problem →</button></div>`;
    quiz.querySelector('[data-new]').addEventListener('click', () => { fresh(); quiz.querySelector('input[type=text]')?.focus({ preventScroll: true }); });
    quiz.querySelector('[data-show]')?.addEventListener('click', () => { tries = 3; streak = 0; fb = null; draw(); });
    const form = quiz.querySelector('form');
    if (!form) return;
    const ctl = mountAnswer(form, drill, spec, v => {
      if (v === null) { fb = { ok: false, text: 'Pick an answer first.' }; keep = ctl.snapshot(); draw(); return; }
      const r = checkAnswer(drill, v, spec);
      if (r.ok) { solved = true; streak++; fb = { ok: true, text: streak > 2 ? `✓ Correct! ${streak} in a row.` : '✓ Correct!' }; draw(); quiz.querySelector('[data-new]').focus({ preventScroll: true }); return; }
      keep = ctl.snapshot();
      if (!r.parseOnly) { tries++; streak = 0; }
      fb = { ok: false, text: r.msg || (tries >= 3 ? 'Here is how it works.' : 'Not quite. Try again.') };
      draw();
    }, keep);
    if (fb && !fb.ok) ctl.focus();
  }
  fresh();
}
