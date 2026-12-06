// home.js (view) - the course page: modules in class order, the practice test, and the complex-number bridge
// to Circuit Analysis.
import { MODULES, TEST } from '../content/modules.js';
import { getLab, isRead } from '../core/store.js';
import { countOf } from './problems.js';

export function renderHome(view) {
  const card = mod => {
    const n = countOf(mod.lab), done = getLab(`lab-${mod.id}`)?.solved.length || 0;
    return `<a class="mod-card" href="#/m/${mod.id}">
      <span class="mod-num">MODULE ${mod.num} · ${mod.sections}</span><h3>${mod.title}</h3><p>${mod.intro}</p>
      <span class="meter" aria-hidden="true"><i style="width:${(done / n) * 100}%"></i></span>
      <span class="mod-meta">${done ? `Lab ${done}/${n}` : isRead(mod.id) ? 'Started' : 'Not started'}</span>
    </a>`;
  };
  const t = getLab(TEST.labId), tn = countOf(TEST.lab);
  view.innerHTML = `<header class="home-head">
      <p class="crumbs"><a href="../../">Mechanical &amp; CNC Study Hub</a></p>
      <h1 class="page-title">Mathematics for Engineering Technology I</h1>
      <p class="lede">MATH1160, in class order: Chapter 1 (algebra), Chapter 17 (inequalities), Chapter 6 (factoring and fractions) and Chapter 11 (exponents and radicals). Each module has a short read, tools you can move, worked examples and a lab with fresh problems every time.</p>
    </header>
    <div class="mod-grid">${MODULES.map(card).join('')}</div>
    <h2 class="section-title">Before a test</h2>
    <div class="mod-grid two">
      <a class="mod-card test-card" href="#/test">
        <span class="mod-num">PRACTICE TEST · ${tn} PROBLEMS</span><h3>Mixed review</h3><p>${TEST.intro}</p>
        <span class="meter" aria-hidden="true"><i style="width:${((t?.solved.length || 0) / tn) * 100}%"></i></span>
        <span class="mod-meta">${t ? `${t.solved.length}/${tn} solved` : 'Not started'}</span>
      </a>
      <a class="mod-card" href="#/practice">
        <span class="mod-num">PRACTICE</span><h3>Drill one skill</h3><p>Pick any skill, from BEDMAS to fractional exponents, and get a new problem every time. Nothing is saved, so practise freely.</p>
      </a>
    </div>
    <h2 class="section-title">Complex numbers</h2>
    <a class="cta link-cta" href="../electra/#/final/complex"><p><b>Rectangular ⇄ polar is in Circuit Analysis.</b> Complex numbers (3 + j4 = 5∠53.1°) aren’t in these MATH1160 chapters, but the Circuit Analysis final leans on them. The converter and drills live with the AC circuits they’re used for.</p><span class="btn">Open in Circuit Analysis →</span></a>`;
}
