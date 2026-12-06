// lesson.js (view) - one module: short reading, hands-on tools, worked examples, then the lab.
import { markRead, getLab } from '../core/store.js';
import { DRILLS } from '../drills/index.js';
import { makeRng } from '../../../../shared/rng.js';
import { MODULES } from '../content/modules.js';
import { mountExplore } from '../explore/index.js';
import { workedHtml } from './blocks.js';
import { countOf } from './problems.js';

// Worked examples come from the same generators as the labs, with a fixed seed so the page never changes.
const exampleSpec = b => DRILLS[b.example].random(makeRng(b.seed ?? 1), b.spec);

function block(b, k) {
  if (b.h) return `<h2 id="s${k}">${b.h}</h2>`;
  if (b.p) return `<p>${b.p}</p>`;
  if (b.ul) return `<ul>${b.ul.map(x => `<li>${x}</li>`).join('')}</ul>`;
  if (b.ol) return `<ol class="plain">${b.ol.map(x => `<li>${x}</li>`).join('')}</ol>`;
  if (b.tip) return `<div class="tip">${b.tip}</div>`;
  if (b.rule) return `<div class="rule"><span class="rule-name">${b.rule[0]}</span><span class="rule-body">${b.rule[1]}</span></div>`;
  if (b.rules) return `<div class="rules">${b.rules.map(r => `<div class="rule"><span class="rule-name">${r[0]}</span><span class="rule-body">${r[1]}</span></div>`).join('')}</div>`;
  if (b.table) return `<div class="table-wrap"><table class="ref"><thead><tr>${b.table.head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${b.table.rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  if (b.explore) return `<div data-explore="${k}"></div>`;
  if (b.example) return workedHtml(DRILLS[b.example], exampleSpec(b));
  if (b.link) return `<a class="cta link-cta" href="${b.link.href}"><p>${b.link.text}</p><span class="btn">${b.link.cta} →</span></a>`;
  return '';
}

export function renderLesson(view, mod) {
  const i = MODULES.indexOf(mod);
  markRead(mod.id);
  const prev = MODULES[i - 1], next = MODULES[i + 1], lab = getLab(`lab-${mod.id}`), n = countOf(mod.lab);
  view.innerHTML = `<p class="crumbs"><a href="#/">Course</a> / Module ${mod.num} · ${mod.sections}</p>
    <h1 class="page-title">${mod.title}</h1>
    <p class="lede">${mod.intro}</p>
    <article class="lesson">
      <div class="goals"><h3>By the end you can</h3><ul>${mod.goals.map(g => `<li>${g}</li>`).join('')}</ul></div>
      ${mod.blocks.map(block).join('')}
      <h2>Lab</h2>
      <div class="cta"><p><b>${n} problems</b> on this module, a new set every time you ask. ${lab ? `${lab.solved.length}/${n} solved so far.` : 'Your progress is saved as you go.'}</p><a class="btn primary" href="#/lab/${mod.id}">${lab?.solved.length ? 'Continue the lab' : 'Start the lab'} →</a></div>
      <p class="more">Or drill one skill at a time: ${mod.drills.map(id => `<a class="chip" href="#/practice/${id}">${DRILLS[id].short}</a>`).join(' ')}</p>
    </article>
    <nav class="page-nav">${prev ? `<a class="btn" href="#/m/${prev.id}">← ${prev.num}. ${prev.title}</a>` : '<span></span>'}${next ? `<a class="btn" href="#/m/${next.id}">${next.num}. ${next.title} →</a>` : ''}</nav>`;
  view.querySelectorAll('[data-explore]').forEach(el => {
    const b = mod.blocks[Number(el.dataset.explore)];
    mountExplore(el, b.explore, { caption: b.caption });
  });
}
