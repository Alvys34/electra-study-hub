// FinalPage.js - Tuesday's theory final (Test 2, 8 Dec) prep, a sibling of the in-class labs (#/labs):
//   #/final                  index: test rules, recommended order, progress
//   #/final/complex          complex numbers R⇄P lesson with the interactive plane
//   #/final/complex/drill    R⇄P drill (modes, difficulty, score and streak)
//   #/final/<topic>          study sheet (ac, reactance, impedance, power, rc, rl, threephase)
//   #/final/<topic>/practice practice questions in the sample-test style
//   #/final/mock             timed mock final with results and review
//   #/final/formulas         printable formula summary
import '../labs/labs.css';
import './final.css';
import { labStore } from '../labs/labstore.js';
import { finalStore } from './finalstore.js';
import { COMPLEX, SHEETS, ORDER, TOPIC_NAMES } from './sheets.js';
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

  render() {
    this.parts.forEach(p => p.unmount?.());
    this.parts = [];
    const html = {
      index: () => this.indexHTML(), sheet: () => this.sheetHTML(), drill: () => this.drillHTML(),
      practice: () => this.practiceHTML(), mock: () => this.mockHTML(), formulas: () => this.formulasHTML(),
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

  indexHTML() {
    const days = this.daysLeft();
    const when = days > 1 ? `In <b>${days} days</b>.` : days === 1 ? '<b>Tomorrow.</b>' : days === 0 ? '<b>Today.</b> You’ve got this.' : 'The test date has passed. It’s all still good revision.';
    const last = finalStore.get().last;
    const lastLabel = last && this.labelFor(last);
    const d = finalStore.drill();
    const prog = id => {
      if (id === 'complex') return { read: finalStore.topic('complex').read, right: d.right, tries: d.tries };
      const t = finalStore.topic(id); return { read: t.read, right: t.right, tries: t.tries };
    };
    const progText = p => `${p.read ? '<span class="fn-ok">Read ✓</span>' : 'Not read yet'}${p.tries ? ` · ${p.right}/${p.tries} right` : ''}`;
    const cp = prog('complex');
    const mk = finalStore.mock();
    return `${this.header('#/', 'Circuit Analysis')}
      <main class="lw-main">
        <section class="lw-hero">
          <p class="kick">EMNG1001 · Test 2</p>
          <h1>Theory final · Tue 8 Dec</h1>
          <p class="lead">${when} Units 9–14: capacitors and inductors on DC, AC, reactance, impedance and power. Your instructor’s top tip: <b>convert complex numbers between rectangular and polar form, both ways</b>.</p>
          ${lastLabel ? `<a class="resume" href="${last}">Continue: <b>${lastLabel}</b> →</a>` : ''}
        </section>

        <a class="fn-feature" href="#/final/complex">
          <span class="fn-feature-tag">Start here · most important</span>
          <span class="fn-feature-body">
            <span class="fn-feature-art" aria-hidden="true">${miniPlane()}</span>
            <span><b>Complex numbers: rectangular ⇄ polar</b>
            <span class="lc-t">The lesson with a drag-the-point plane, the quadrant trap, no-calculator triangles, then a drill that marks every answer and shows the triangle.</span>
            <span class="lc-p"><small>${progText(cp)}${d.best ? ` · best streak ${d.best}` : ''}</small></span></span>
          </span>
        </a>
        <div class="cta-row fn-under-feature"><a class="btn-go" href="#/final/complex/drill">Go straight to the R⇄P drill →</a></div>

        <div class="fn-rules">
          <div><h3>On the test</h3><ul>
            <li>30 marks, multiple choice and short answers.</li>
            <li><b>Calculators allowed</b> (not programmable). No notes, no phones.</li>
            <li>You get a formula sheet with <b>only P, Q and S</b>. Everything else is on you.</li></ul></div>
          <div><h3>How to answer</h3><ul>
            <li><b>Show your work</b>, even on multiple choice. Work that doesn’t lead to your answer can lose marks.</li>
            <li><b>Round to the hundredth</b> after each step. Use mA, kΩ, µF so you keep enough digits.</li>
            <li>Sketch every complex number before you convert it.</li></ul></div>
        </div>

        <h2 class="fn-h2">Recommended order</h2>
        <p class="muted">Read a sheet (5–12 min), then do 5–10 practice questions on it. Then the next one.</p>
        <ol class="lab-cards fn-cards">${ORDER.slice(1).map((id, i) => {
          const T = ALL[id], p = prog(id);
          return `<li><a class="lab-card" href="#/final/${id}">
            <span class="lc-n">${i + 2} · ${T.minutes} min</span>
            <span class="lc-i" aria-hidden="true">${T.icon}</span>
            <b>${T.title}</b>
            <span class="lc-t">${T.tagline}</span>
            <span class="lc-p"><small>${progText(p)}</small></span></a></li>`;
        }).join('')}
          <li><a class="lab-card fn-mockcard" href="#/final/mock">
            <span class="lc-n">${ORDER.length + 1} · ~45 min</span><span class="lc-i" aria-hidden="true">⏱</span>
            <b>Mock final</b><span class="lc-t">20 mixed questions like Test 2, optional timer, then your score by topic and every miss explained.</span>
            <span class="lc-p"><small>${mk.best ? `Best ${mk.best.score}/${mk.best.total}` : 'Not tried yet'}${mk.run ? ' · one in progress' : ''}</small></span></a></li>
          <li><a class="lab-card" href="#/final/formulas">
            <span class="lc-n">Night before</span><span class="lc-i" aria-hidden="true">∑</span>
            <b>Formula summary</b><span class="lc-t">Everything on one printable page. Read it, then close it: you won’t have it on Tuesday.</span>
            <span class="lc-p"><small>Printable</small></span></a></li>
        </ol>
        <p class="muted small fn-reset">Progress is saved in this browser only. <button type="button" class="linkish" data-act="reset">Reset my final-prep progress</button></p>
      </main>`;
  }

  labelFor(hash) {
    const [, , arg, sub] = hash.split('/');
    if (arg === 'mock') return 'Mock final';
    if (arg === 'formulas') return 'Formula summary';
    if (arg === 'complex' && sub === 'drill') return 'R⇄P drill';
    if (ALL[arg]) return sub === 'practice' ? `${TOPIC_NAMES[arg]} practice` : ALL[arg].title.replace(/<[^>]+>/g, '');
    return null;
  }

  /* ================================================================ study sheet */
  sheetHTML() {
    const T = this.topic, isC = T.id === 'complex';
    const nextId = ORDER[ORDER.indexOf(T.id) + 1];
    const practice = isC ? '#/final/complex/drill' : `#/final/${T.id}/practice`;
    const practiceLabel = isC ? 'Start the R⇄P drill' : 'Practise this topic';
    return `${this.header('#/final', 'Theory final')}
      <main class="lw-main">
        <section class="lw-hero">
          <p class="kick">Study sheet · about ${T.minutes} min</p>
          <h1>${T.title}</h1>
          <p class="lead">${T.tagline}</p>
          <div class="cta-row"><a class="btn-go" href="${practice}">${practiceLabel} →</a><span class="muted">Read first, then practise.</span></div>
        </section>
        <nav class="toc" aria-label="Sections"><b>On this sheet</b><ol>${T.sections.map((s, i) => `<li><a href="#/final/${T.id}" data-jump="s${i}">${s.title}</a></li>`).join('')}</ol></nav>
        ${T.sections.map((s, i) => `<section class="sec ${s.fig ? 'has-fig' : ''}" id="s${i}">
          <div class="sec-h"><p class="kick">${s.kicker}</p><h2>${s.title}</h2></div>
          <div class="sec-body"><div class="sec-txt">${s.html.replace('{{plane}}', '<div data-part="plane"></div>')}</div>
          ${s.fig ? `<div class="sec-fig"><figure class="fig"><div class="fig-art">${s.fig()}</div></figure></div>` : ''}</div>
        </section>`).join('')}
        <section class="sec end fn-end">
          <div class="sec-txt"><h2>Now try it</h2><p>${isC ? 'The drill gives you a fresh conversion each time, marks it, and draws the triangle in the worked solution.' : 'Questions in the style of the Test 2 samples, each with a worked solution.'}</p>
          <div class="cta-row"><a class="btn-go" href="${practice}">${practiceLabel} →</a>${nextId ? `<a class="btn-ghost" href="#/final/${nextId}">Next sheet: ${TOPIC_NAMES[nextId]} →</a>` : '<a class="btn-ghost" href="#/final/mock">Take the mock final →</a>'}</div></div>
        </section>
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
      </main>`;
  }

  practiceHTML() {
    const T = this.topic;
    return `${this.header(`#/final/${T.id}`, 'Study sheet')}
      <main class="lw-main fn-narrow">
        <section class="lw-hero"><p class="kick">Practice</p><h1>${T.title}</h1>
          <p class="lead">Fresh numbers every time, in the sample-test style. Wrong answers can be retried.</p></section>
        <div data-part="practice"></div>
        <p class="muted small"><a href="#/final/${T.id}">Back to the sheet</a> · <a href="#/final">All topics</a></p>
      </main>`;
  }

  /* ================================================================ mock */
  mockHTML() {
    return `${this.header('#/final', 'Theory final', '<span class="fn-timer" aria-live="off" hidden></span>')}
      <main class="lw-main fn-narrow">
        <section class="lw-hero"><p class="kick">Test 2 rehearsal</p><h1>Mock final</h1></section>
        <div data-part="mock"></div>
      </main>`;
  }

  /* ================================================================ formulas */
  formulasHTML() {
    return `${this.header('#/final', 'Theory final')}
      <main class="lw-main">
        <section class="lw-hero"><p class="kick">Test 2 · summary</p><h1>Formula summary</h1>
          <p class="lead">For studying only: on Tuesday you get a sheet with just P, Q and S. Round to the hundredth after each step.</p>
          <div class="cta-row"><button type="button" class="btn-go" data-act="print">Print this page</button></div></section>
        <div class="fn-fgrid">${FORMULAS.map(g => `<section class="fn-fcard"><h2>${g.title}</h2><dl>${g.rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></section>`).join('')}</div>
        <p class="muted small fn-print-foot">EMNG1001 Circuit Analysis · Test 2 study summary (written for this study app).</p>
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
      const m = new Mock(mk, { onTimer: (t, low) => { timer.hidden = !t; timer.textContent = t ? `⏱ ${t}` : ''; timer.classList.toggle('low', !!low); } });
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
      if (act === 'reset') { if (confirm('Reset all your final-prep scores, read marks and mock results?')) { finalStore.reset(); this.render(); } return; }
      if (b.dataset.jump) { e.preventDefault(); document.getElementById(b.dataset.jump)?.scrollIntoView({ behavior: labStore.motionOn() ? 'smooth' : 'auto' }); }
    }, opt);
  }
}

function miniPlane() {
  return `<svg viewBox="0 0 120 120" class="fn-mini"><path class="fn-grid" d="M10,60 H110 M60,10 V110"/><path class="fn-leg re" d="M60,60 H96"/><path class="fn-leg im" d="M96,60 V24"/><path class="fn-vec" d="M60,60 L96,24"/><circle class="fn-pt" cx="96" cy="24" r="6"/><path class="fn-arc" d="M80,60 A20,20 0 0 0 74.1,45.9"/></svg>`;
}
