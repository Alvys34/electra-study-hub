// FinalPage.js - Full-course review for Test 2 (#/final), one continuous study path from Unit 1A
// through Units 9–14a + Complex Numbers:
//   #/final                  roadmap: Start from the beginning, Resume, Skip to AC review, progress
//   #/final/complex          complex numbers R⇄P lesson with the interactive plane
//   #/final/complex/drill    R⇄P drill (modes, difficulty, score and streak)
//   #/final/<topic>          study sheet (threephase, rc, rl, ac, reactance, impedance, power)
//   #/final/<topic>/practice practice questions in the sample-test style
//   #/final/mock             Later-topics practice (existing 20-question mock)
//   #/final/full-practice    Full-course practice (early + later cumulative mix)
//   #/final/formulas         printable formula summary
import '../labs/labs.css';
import './final.css';
import { store } from '../core/store.js';
import { labStore } from '../labs/labstore.js';
import { finalStore } from './finalstore.js';
import { COMPLEX, SHEETS } from './sheets.js';
import { COURSE_PATH, PATH_BY_ID, pathNeighbors, labelForPathHash } from './path.js';
import { FORMULAS } from './formulas.js';
import { mountPlane } from './plane.js';
import { Practice } from './practice.js';
import { Mock } from './mock.js';

const TEST_DAY = new Date(2026, 11, 8);   // Tuesday 8 December 2026
const ALL = { complex: COMPLEX, ...SHEETS };

export class FinalPage {
  constructor(root, arg, sub, nav) {
    this.root = root; this.nav = nav; this.arg = arg; this.sub = sub;
    if (!arg) this.view = 'index';
    else if (arg === 'mock') this.view = 'mock';
    else if (arg === 'full-practice') this.view = 'fullmock';
    else if (arg === 'formulas') this.view = 'formulas';
    else if (arg === 'complex' && sub === 'drill') this.view = 'drill';
    else if (ALL[arg] && sub === 'practice' && arg !== 'complex') this.view = 'practice';
    else if (ALL[arg]) this.view = 'sheet';
    else this.view = 'index';
    this.topic = ALL[arg] || null;
    this.parts = [];
  }

  mount() {
    document.body.classList.add('lw-on');
    this.offPrefs = labStore.on(w => { if (w === 'theme' || w === 'motion') this.applyPrefs(); });
    this.ac = new AbortController();
    this.render();
    if (this.view !== 'index') finalStore.setLast(location.hash || '#/final');
  }

  unmount() {
    this.parts.forEach(p => p.unmount?.());
    this.io?.disconnect();
    this.offPrefs?.();
    this.ac?.abort();
    document.body.classList.remove('lw-on');
    delete document.documentElement.dataset.lwTheme;
  }

  applyPrefs() {
    const el = this.root.querySelector('.lw');
    const theme = labStore.theme(), motion = labStore.motionOn() ? 'on' : 'off';
    document.documentElement.dataset.lwTheme = theme;
    if (!el) return;
    el.dataset.theme = theme; el.dataset.motion = motion;
    const tb = el.querySelector('[data-act="theme"]');
    if (tb) { tb.innerHTML = theme === 'dark' ? '☀︎<span> Light</span>' : '☾<span> Dark</span>'; tb.setAttribute('aria-label', `Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`); }
    const mb = el.querySelector('[data-act="motion"]');
    if (mb) { mb.innerHTML = motion === 'on' ? '〰<span> Motion on</span>' : '—<span> Motion off</span>'; mb.title = 'Animations on or off'; mb.setAttribute('aria-pressed', motion === 'on'); mb.setAttribute('aria-label', `Animations ${motion}`); }
  }

  header(back, backLabel, extra = '') {
    return `<header class="lw-top">
      <a class="lw-back" href="${back}">← <span>${backLabel}</span></a>${extra}
      <div class="lw-prefs">
        <button type="button" class="pill" data-act="motion" aria-pressed="true">Motion on</button>
        <button type="button" class="pill" data-act="theme">☾ Dark</button>
      </div></header>`;
  }

  pathBarHTML(topicId, { pos = 'bottom', mode = 'lesson' } = {}) {
    const nav = pathNeighbors(topicId);
    if (!nav) return '';
    const { prev, cur, next, index, total } = nav;
    const isPractice = mode === 'practice';
    const leftHTML = isPractice
      ? `<a class="fn-pbtn" href="${cur.lessonHash}">← Back to ${cur.unitLabel === 'AC Tool' ? cur.title : cur.unitLabel}</a>`
      : prev
        ? `<a class="fn-pbtn" href="${prev.lessonHash}">← ${pos === 'top' ? 'Previous' : prev.shortTitle}</a>`
        : '<span class="fn-pbtn is-off" aria-disabled="true">← Start</span>';
    const rightHTML = next
      ? `<a class="fn-pbtn is-next" href="${next.lessonHash}">${pos === 'top' ? 'Next' : `${isPractice ? 'Continue: ' : ''}${next.shortTitle}`} →</a>`
      : `<a class="fn-pbtn is-next" href="#/final/full-practice">${pos === 'top' ? 'Practice' : 'Full-course practice'} →</a>`;
    return `<nav class="fn-pathbar fn-pathbar-${pos}" aria-label="Full-course study path">
      <div class="fn-path-meta">Full-course path · ${index + 1} of ${total}</div>
      <div class="fn-path-btns">
        ${leftHTML}
        <a class="fn-pbtn is-mid" href="#/final">Back to roadmap</a>
        ${rightHTML}
      </div>
    </nav>`;
  }

  crossLinksHTML(topicId) {
    const item = PATH_BY_ID[topicId];
    if (!item) return '';
    const prereqs = (item.prereqs || []).map(id => PATH_BY_ID[id]).filter(Boolean);
    const labs = item.labs || [];
    if (!prereqs.length && !labs.length) return '';
    return `<aside class="fn-crosslinks" aria-label="Helpful earlier lessons and labs">
      ${prereqs.length ? `<div><span class="fn-cl-tag">Helpful earlier lessons</span><div class="fn-cl-row">${prereqs.map(p => `<a href="${p.lessonHash}">${p.shortTitle}</a>`).join('')}</div></div>` : ''}
      ${labs.length ? `<div><span class="fn-cl-tag">Related in-class lab</span><div class="fn-cl-row">${labs.map(l => `<a href="#/labs/${l.n}">${l.label}</a>`).join('')}</div></div>` : ''}
    </aside>`;
  }

  render() {
    this.parts.forEach(p => p.unmount?.());
    this.parts = [];
    const html = {
      index: () => this.indexHTML(),
      sheet: () => this.sheetHTML(),
      drill: () => this.drillHTML(),
      practice: () => this.practiceHTML(),
      mock: () => this.mockHTML('later'),
      fullmock: () => this.mockHTML('full'),
      formulas: () => this.formulasHTML(),
    }[this.view]();
    this.root.innerHTML = `<div class="lw fnl" data-view="${this.view}">${html}</div>`;
    this.applyPrefs();
    this.bind();
    this.mountParts();
  }

  /* ================================================================ index */
  daysLeft() {
    const now = new Date(), d0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.round((TEST_DAY - d0) / 86400000);
  }

  earlyProgText(id) {
    const s = store.get();
    const doProg = s.learn[`lesson-${id}`];
    const isDoDone = !!doProg?.done;
    const isReadDone = !!(s.learn[`lesson-${id}-read`]?.done || isDoDone);
    const stars = store.stars(id);
    const parts = [];
    if (isReadDone) parts.push('<span class="fn-ok">Read ✓</span>');
    if (isDoDone) parts.push('<span class="fn-ok">Lab ✓</span>');
    if (stars) parts.push(`${stars}/3 ★`);
    return parts.length ? parts.join(' · ') : 'Not started yet';
  }

  laterProgText(id) {
    if (id === 'complex') {
      const t = finalStore.topic('complex');
      const d = finalStore.drill();
      const base = `${t.read ? '<span class="fn-ok">Read ✓</span>' : 'Not read yet'}${d.tries ? ` · ${d.right}/${d.tries} right` : ''}`;
      return `${base}${d.best ? ` · best streak ${d.best}` : ''}`;
    }
    const t = finalStore.topic(id);
    return `${t.read ? '<span class="fn-ok">Read ✓</span>' : 'Not read yet'}${t.tries ? ` · ${t.right}/${t.tries} right` : ''}`;
  }

  indexHTML() {
    const days = this.daysLeft();
    const when = days > 1 ? `Test 2 is in <b>${days} days</b>.` : days === 1 ? 'Test 2 is <b>tomorrow</b>.' : days === 0 ? 'Test 2 is <b>today</b>. You’ve got this.' : 'The Test 2 date has passed — everything here still works for review.';
    const last = finalStore.get().last;
    const lastLabel = last && labelForPathHash(last);
    const mk = finalStore.mock();
    const fmk = finalStore.fullMock();
    const earlyItems = COURSE_PATH.filter(x => x.part === 'early');
    const laterItems = COURSE_PATH.filter(x => x.part === 'later');

    const cardHTML = (item, idx) => {
      const prog = item.part === 'early' ? this.earlyProgText(item.id) : this.laterProgText(item.id);
      return `<li><a class="lab-card" href="${item.lessonHash}">
        <span class="lc-n">${idx + 1} · ${item.unitLabel} · ${item.minutes} min</span>
        <span class="lc-i" aria-hidden="true">${item.icon}</span>
        <b>${item.title}</b>
        <span class="lc-t">${item.blurb}</span>
        <span class="lc-p"><small>${prog}</small></span></a></li>`;
    };

    return `${this.header('#/', 'Circuit Analysis')}
      <main class="lw-main">
        <section class="lw-hero">
          <p class="kick">EMNG1001 · Circuit Analysis</p>
          <h1>Full-course review for Test 2</h1>
          <p class="lead">${when} One continuous study path from <b>Unit 1A: Quantities &amp; Units</b> all the way through AC, impedance, power, and wye–delta — tap <b>Next</b> at the bottom of any lesson without bouncing back to the home page.</p>
          <div class="cta-row fn-hero-acts">
            <a class="btn-go" href="#/lesson/unit1a">Start from the beginning →</a>
            ${lastLabel ? `<a class="btn-ghost fn-resume-btn" href="${last}"><span class="fn-res-k">Resume where I left off</span><b class="fn-res-v">${lastLabel} →</b></a>` : ''}
          </div>
          <div class="fn-skip-row">
            <a class="fn-skip-link" href="#/final/ac">Skip to AC review (Unit 12) →</a>
            <span aria-hidden="true">·</span>
            <a class="fn-skip-link" href="#/final/complex/drill">R ⇄ P drill →</a>
          </div>
        </section>

        <div class="fn-rules">
          <div><h3>Study coverage vs. exam scope</h3><ul>
            <li><b>Your choice to study everything:</b> This path covers the whole EMNG1001 course in order. Studying every unit does <b>not</b> mean your instructor has confirmed every unit is on Test 2.</li>
            <li><b>About unit numbers:</b> Brightspace goes straight from Unit 6 to Unit 9 (Weeks 7–9 were Midterm, Intersession, and Multisim / Lab 6; there are no separate Unit 7 or 8 slide decks).</li>
            <li><b>Practical lab test is separate:</b> Use <a href="#/labtest">Practical lab test prep</a> for Friday’s bench exam.</li></ul></div>
          <div><h3>Test 2 rules &amp; formula sheet</h3><ul>
            <li><b>30 marks</b>, multiple choice and short answers. Calculators allowed (non-programmable). No notes or phones.</li>
            <li><b>Show your work</b> on every calculation, including multiple choice, and <b>round to the hundredth</b> after each step.</li>
            <li><b>Formula sheet is unconfirmed:</b> Earlier notes mentioned only P, Q, and S, while the pre-test PDF also includes wye–delta, RC/RL transients, and impedance/phase summaries. Confirm with your instructor and memorize core formulas to be safe.</li></ul></div>
        </div>

        <h2 class="fn-h2">Part 1 · Early-course foundations (Units 1A–6)</h2>
        <p class="muted">Reuses your existing lessons, labs, and practice with all saved progress kept intact. At the end of Unit 6, tap <b>Next</b> to move straight into Unit 9.</p>
        <ol class="lab-cards fn-cards">${earlyItems.map((item, i) => cardHTML(item, i)).join('')}</ol>

        <h2 class="fn-h2">Part 2 · Later-course topics (Units 9–14a &amp; Complex Numbers)</h2>
        <p class="muted">Ordered to match the Brightspace lecture sequence: Wye–Delta &amp; 3-Phase, DC RC &amp; RL transients, AC Basics, Complex Numbers (R ⇄ P), Reactance, Impedance, and the Power Triangle.</p>
        <ol class="lab-cards fn-cards">${laterItems.map((item, i) => cardHTML(item, earlyItems.length + i)).join('')}</ol>

        <h2 class="fn-h2">Cumulative practice &amp; reference</h2>
        <p class="muted">Practice sets give worked solutions and a score by topic. Neither practice mix represents official exam weighting.</p>
        <ol class="lab-cards fn-cards">
          <li><a class="lab-card fn-mockcard" href="#/final/full-practice">
            <span class="lc-n">Cumulative · 22 questions</span><span class="lc-i" aria-hidden="true">🧭</span>
            <b>Full-course practice</b>
            <span class="lc-t">Mixes Units 1A–6 with Wye–Delta, RC/RL, AC, complex numbers, reactance, impedance, and power. Score by topic + worked solutions.</span>
            <span class="lc-p"><small>${fmk.best ? `Best ${fmk.best.score}/${fmk.best.total}` : 'Not tried yet'}${fmk.run ? ' · one in progress' : ''}</small></span></a></li>
          <li><a class="lab-card fn-mockcard" href="#/final/mock">
            <span class="lc-n">Later units · 20 questions</span><span class="lc-i" aria-hidden="true">⏱</span>
            <b>Later-topics practice</b>
            <span class="lc-t">Focused on Units 9–14 and complex numbers in the sample-test style, with optional timer and worked solutions.</span>
            <span class="lc-p"><small>${mk.best ? `Best ${mk.best.score}/${mk.best.total}` : 'Not tried yet'}${mk.run ? ' · one in progress' : ''}</small></span></a></li>
          <li><a class="lab-card" href="#/final/complex/drill">
            <span class="lc-n">Focused trainer</span><span class="lc-i" aria-hidden="true">⟂</span>
            <b>Complex numbers R ⇄ P drill</b>
            <span class="lc-t">Endless rectangular ⇄ polar conversions across all four quadrants with triangle sketches in every solution.</span>
            <span class="lc-p"><small>${finalStore.drill().tries ? `${finalStore.drill().right}/${finalStore.drill().tries} right · best streak ${finalStore.drill().best}` : 'Not tried yet'}</small></span></a></li>
          <li><a class="lab-card" href="#/final/formulas">
            <span class="lc-n">Study reference</span><span class="lc-i" aria-hidden="true">∑</span>
            <b>Formula summary</b>
            <span class="lc-t">Printable one-page summary for studying. Remember: what will actually be handed out on Test 2 is unconfirmed.</span>
            <span class="lc-p"><small>Printable</small></span></a></li>
        </ol>
        <p class="muted small fn-reset">Progress is saved in this browser only. <button type="button" class="linkish" data-act="reset">Reset my later-topics &amp; practice progress</button></p>
      </main>`;
  }

  /* ================================================================ study sheet */
  sheetHTML() {
    const T = this.topic, isC = T.id === 'complex';
    const item = PATH_BY_ID[T.id];
    const practice = isC ? '#/final/complex/drill' : `#/final/${T.id}/practice`;
    const practiceLabel = isC ? 'Start the R⇄P drill' : 'Practise this topic';
    return `${this.header('#/final', 'Back to roadmap')}
      <main class="lw-main">
        ${this.pathBarHTML(T.id, { pos: 'top', mode: 'lesson' })}
        <section class="lw-hero">
          <p class="kick">${item ? `${item.unitLabel} · ` : ''}Study sheet · about ${T.minutes} min</p>
          <h1>${T.title}</h1>
          <p class="lead">${T.tagline}</p>
          <div class="cta-row"><a class="btn-go" href="${practice}">${practiceLabel} →</a><span class="muted">Read first, then practise.</span></div>
        </section>
        ${this.crossLinksHTML(T.id)}
        <nav class="toc" aria-label="Sections"><b>On this sheet</b><ol>${T.sections.map((s, i) => `<li><a href="#/final/${T.id}" data-jump="s${i}">${s.title}</a></li>`).join('')}</ol></nav>
        ${T.sections.map((s, i) => `<section class="sec ${s.fig ? 'has-fig' : ''}" id="s${i}">
          <div class="sec-h"><p class="kick">${s.kicker}</p><h2>${s.title}</h2></div>
          <div class="sec-body"><div class="sec-txt">${s.html.replace('{{plane}}', '<div data-part="plane"></div>')}</div>
          ${s.fig ? `<div class="sec-fig"><figure class="fig"><div class="fig-art">${s.fig()}</div></figure></div>` : ''}</div>
        </section>`).join('')}
        <section class="sec end fn-end">
          <div class="sec-txt"><h2>Now try it</h2><p>${isC ? 'The drill gives you a fresh conversion each time, marks it, and draws the triangle in the worked solution.' : 'Questions in the style of the Test 2 samples, each with a worked solution.'}</p>
          <div class="cta-row"><a class="btn-go" href="${practice}">${practiceLabel} →</a></div></div>
        </section>
        ${this.pathBarHTML(T.id, { pos: 'bottom', mode: 'lesson' })}
      </main>`;
  }

  /* ================================================================ drill & practice */
  drillHTML() {
    return `${this.header('#/final/complex', 'R⇄P lesson')}
      <main class="lw-main fn-narrow">
        <section class="lw-hero"><p class="kick">Complex numbers · drill</p><h1>Rectangular ⇄ polar</h1>
          <p class="lead">Pick a direction and a difficulty. Round to the hundredth; angles within about ±0.15° count.</p></section>
        <div data-part="practice"></div>
        <p class="muted small">Stuck? <a href="#/final/complex">Re-read the lesson</a> · <a href="#/final/formulas">Formula summary</a></p>
        ${this.pathBarHTML('complex', { pos: 'bottom', mode: 'practice' })}
      </main>`;
  }

  practiceHTML() {
    const T = this.topic;
    return `${this.header(`#/final/${T.id}`, 'Back to lesson')}
      <main class="lw-main fn-narrow">
        <section class="lw-hero"><p class="kick">Practice</p><h1>${T.title}</h1>
          <p class="lead">Fresh numbers every time, in the sample-test style. Wrong answers can be retried.</p></section>
        <div data-part="practice"></div>
        ${this.pathBarHTML(T.id, { pos: 'bottom', mode: 'practice' })}
      </main>`;
  }

  /* ================================================================ mock (later / full) */
  mockHTML(mode = 'later') {
    const isFull = mode === 'full';
    return `${this.header('#/final', 'Back to roadmap', '<span class="fn-timer" aria-live="off" hidden></span>')}
      <main class="lw-main fn-narrow">
        <section class="lw-hero">
          <p class="kick">${isFull ? 'Cumulative review · Units 1A–14a' : 'Later units · Test 2 style'}</p>
          <h1>${isFull ? 'Full-course practice' : 'Later-topics practice'}</h1>
        </section>
        <div data-part="mock" data-mode="${mode}"></div>
      </main>`;
  }

  /* ================================================================ formulas */
  formulasHTML() {
    return `${this.header('#/final', 'Back to roadmap')}
      <main class="lw-main">
        <section class="lw-hero"><p class="kick">Test 2 · study reference</p><h1>Formula summary</h1>
          <p class="lead">For studying only. What exact formula sheet will be handed out on Test 2 is <b>unconfirmed</b> (earlier notes mentioned only P, Q, and S, while the pre-test PDF also shows wye–delta, RC/RL transients, and impedance/phase summaries). Round to the hundredth after each step.</p>
          <div class="cta-row"><button type="button" class="btn-go" data-act="print">Print this page</button></div></section>
        <div class="fn-fgrid">${FORMULAS.map(g => `<section class="fn-fcard"><h2>${g.title}</h2><dl>${g.rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></section>`).join('')}</div>
        <p class="muted small fn-print-foot">EMNG1001 Circuit Analysis · Full-course study summary (written for this study app).</p>
      </main>`;
  }

  /* ================================================================ wiring */
  mountParts() {
    const r = this.root;
    const plane = r.querySelector('[data-part="plane"]');
    if (plane) this.parts.push(mountPlane(plane));
    const pr = r.querySelector('[data-part="practice"]');
    if (pr) { const p = new Practice(pr, { topic: this.topic.id, drill: this.view === 'drill' }); p.mount(); this.parts.push(p); }
    const mk = r.querySelector('[data-part="mock"]');
    if (mk) {
      const timer = r.querySelector('.fn-timer');
      const mode = mk.dataset.mode === 'full' ? 'full' : 'later';
      const m = new Mock(mk, { mode, onTimer: (t, low) => { timer.hidden = !t; timer.textContent = t ? `⏱ ${t}` : ''; timer.classList.toggle('low', !!low); } });
      m.mount(); this.parts.push(m);
    }
    if (this.view === 'sheet') {
      // reaching the end of a sheet marks it read
      const end = r.querySelector('.fn-end');
      if (end && 'IntersectionObserver' in window) {
        this.io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { finalStore.markRead(this.topic.id); this.io.disconnect(); } });
        this.io.observe(end);
      }
    }
  }

  bind() {
    const r = this.root, opt = { signal: this.ac.signal };
    r.addEventListener('click', e => {
      const b = e.target.closest('button, a');
      if (!b) return;
      const act = b.dataset.act;
      if (act === 'theme') return labStore.toggleTheme();
      if (act === 'motion') return labStore.toggleMotion();
      if (act === 'print') return window.print();
      if (act === 'reset') { if (confirm('Reset all your later-topics scores, read marks and practice mock results? (Your Units 1A–6 progress stays intact.)')) { finalStore.reset(); this.render(); } return; }
      if (b.dataset.jump) { e.preventDefault(); document.getElementById(b.dataset.jump)?.scrollIntoView({ behavior: labStore.motionOn() ? 'smooth' : 'auto' }); }
    }, opt);
  }
}
