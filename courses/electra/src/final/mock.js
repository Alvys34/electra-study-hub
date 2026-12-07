// mock.js - Later-topics practice (#/final/mock, 20 questions) and Full-course practice
// (#/final/full-practice, 22 questions mixing Units 1A-6 and Units 9-14a including wye-delta).
// Optional countdown, no marking until the end, then score by topic and worked solutions.
// A run in progress is saved (seed + answers), so a reload or phone lock doesn't lose it.
import { mockSet, fullMockSet } from './gen.js';
import { qHTML, solutionHTML, readAnswer, grade } from './qview.js';
import { finalStore } from './finalstore.js';
import { PATH_BY_ID, ALL_TOPIC_NAMES } from './path.js';

const TIMES = [[0, 'No timer'], [30, '30 min'], [45, '45 min'], [60, '60 min']];

export class Mock {
  constructor(el, o = {}) {
    this.el = el;
    this.o = o;
    this.mode = o.mode === 'full' ? 'full' : 'later';
    this.ac = new AbortController();
    this.mins = 45;
  }

  isFull() { return this.mode === 'full'; }
  getStore() { return this.isFull() ? finalStore.fullMock() : finalStore.mock(); }
  makeSet(seed) { return this.isFull() ? fullMockSet(seed) : mockSet(seed); }
  topicName(id) { return ALL_TOPIC_NAMES[id] || id; }
  topicHref(id) { return PATH_BY_ID[id]?.lessonHash || `#/final/${id}`; }

  mount() {
    this.bind();
    const run = this.getStore().run;
    if (run) { this.run = run; this.qs = this.makeSet(run.seed); this.showQ(); }
    else this.intro();
  }
  unmount() { this.ac.abort(); clearInterval(this.tick); this.o.onTimer?.(''); }

  /* ------------------------------------------------------------ intro */
  intro() {
    clearInterval(this.tick); this.o.onTimer?.('');
    const m = this.getStore();
    const isFull = this.isFull();
    const res = r => `${r.score}/${r.total} (${Math.round((r.score / r.total) * 100)}%) on ${new Date(r.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`;
    const descList = isFull
      ? `<li><b>22 cumulative questions</b> mixing early-course foundations (Units 1A–6) with later topics (Wye–Delta &amp; 3-phase, DC RC/RL transients, AC basics, complex R ⇄ P, reactance, impedance, and the power triangle).</li>
         <li><b>Not official exam weighting:</b> this mix is designed to test your whole-course recall and show you which topics need review.</li>
         <li><b>No marking until you finish</b>, then a score breakdown by topic (linking straight back to each lesson) and full worked solutions.</li>
         <li>Have your calculator and scrap paper ready: <b>show your work</b> and <b>round to the hundredth</b> after each step.</li>`
      : `<li><b>20 questions</b> focused on later-course topics (complex numbers R ⇄ P, impedance, power triangle, reactance, RC/RL on DC, and AC basics).</li>
         <li><b>Not official exam weighting:</b> use this to drill later-unit problem styles; use <a href="#/final/full-practice">Full-course practice</a> to mix in Units 1A–6 and wye–delta.</li>
         <li><b>No marking until you finish</b>, then your score by topic and worked solutions for every miss.</li>
         <li>Have your calculator and scrap paper ready, and <b>write the working</b> as you go: round to the hundredth after each step.</li>`;
    this.el.innerHTML = `<section class="sec fn-mock-intro">
      <h2>How it works</h2>
      <ul>${descList}</ul>
      <fieldset class="fn-time"><legend>Timer</legend><div class="seg" role="group">${TIMES.map(([v, l]) => `<button type="button" data-time="${v}" class="${v === this.mins ? 'on' : ''}" aria-pressed="${v === this.mins}">${l}</button>`).join('')}</div></fieldset>
      <div class="cta-row"><button type="button" class="btn-go" data-act="start">Start ${isFull ? 'full-course practice' : 'later-topics practice'} →</button></div>
      ${m.last ? `<p class="muted small">Last attempt: ${res(m.last)}${m.best && m.best !== m.last ? ` · best ${res(m.best)}` : ''}. <button type="button" class="linkish" data-act="review">Review last attempt</button></p>` : ''}
    </section>`;
  }

  start() {
    const seed = (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0;
    this.run = { seed, answers: [], i: 0, started: Date.now(), mins: this.mins };
    this.qs = this.makeSet(seed);
    if (this.isFull()) finalStore.startFullMock(this.run);
    else finalStore.startMock(this.run);
    this.showQ();
  }

  /* ------------------------------------------------------------ taking it */
  left() { return this.run.mins ? this.run.started + this.run.mins * 60000 - Date.now() : null; }
  timer() {
    clearInterval(this.tick);
    if (!this.run.mins) { this.o.onTimer?.(''); return; }
    const upd = () => {
      const l = this.left();
      if (l <= 0) { clearInterval(this.tick); this.save(); this.finish(true); return; }
      const m = Math.floor(l / 60000), s = Math.floor((l % 60000) / 1000);
      this.o.onTimer?.(`${m}:${String(s).padStart(2, '0')}`, l < 5 * 60000);
    };
    upd();
    this.tick = setInterval(upd, 1000);
  }

  showQ() {
    const i = this.run.i, q = this.qs[i], n = this.qs.length;
    if (this.run.mins && this.left() <= 0) { this.finish(true); return; }
    this.el.innerHTML = `<div class="fn-mock">
      <div class="fn-mock-top"><span>Question <b>${i + 1}</b> of ${n} · ${this.topicName(q.topic)}</span><span class="bar"><i style="width:${((i + 1) / n) * 100}%"></i></span></div>
      <article class="fn-qcard">${qHTML(q, { answer: this.run.answers[i] })}
        <p class="muted small">${q.kind === 'mc' ? 'Pick one. You can change it until you finish.' : 'Type your answer, rounded to the hundredth.'}</p></article>
      <nav class="fn-mock-nav" aria-label="Questions">${this.qs.map((_, j) => `<button type="button" data-go="${j}" class="${j === i ? 'on' : ''} ${this.run.answers[j] ? 'done' : ''}" aria-label="Question ${j + 1}${this.run.answers[j] ? ', answered' : ''}" ${j === i ? 'aria-current="true"' : ''}>${j + 1}</button>`).join('')}</nav>
      <div class="fn-acts fn-mock-acts">
        <button type="button" class="btn-ghost" data-act="prev" ${i === 0 ? 'disabled' : ''}>← Back</button>
        ${i < n - 1 ? '<button type="button" class="btn-go sm" data-act="nextq">Next →</button>' : ''}
        <button type="button" class="btn-ghost" data-act="finish">Finish and mark</button>
        <button type="button" class="linkish small" data-act="quit">Quit</button>
      </div></div>`;
    this.timer();
  }

  save() {
    const card = this.el.querySelector('.fn-qcard');
    if (!card || !this.run) return;
    this.run.answers[this.run.i] = readAnswer(card, this.qs[this.run.i]);
    if (this.isFull()) finalStore.saveFullRun(this.run);
    else finalStore.saveRun(this.run);
  }

  go(j) {
    this.save();
    this.run.i = Math.max(0, Math.min(this.qs.length - 1, j));
    if (this.isFull()) finalStore.saveFullRun(this.run);
    else finalStore.saveRun(this.run);
    this.showQ();
    this.el.scrollIntoView({ block: 'start' });
  }

  finish(timeUp = false) {
    clearInterval(this.tick); this.o.onTimer?.('');
    const left = this.qs.length - this.run.answers.filter(Boolean).length;
    if (!timeUp && left && !confirm(`${left} question${left > 1 ? 's are' : ' is'} still blank. Finish and mark anyway?`)) { this.timer(); return; }
    const marks = this.qs.map((q, i) => grade(q, this.run.answers[i]).ok);
    const byTopic = {};
    this.qs.forEach((q, i) => { const t = (byTopic[q.topic] ||= { right: 0, total: 0 }); t.total++; if (marks[i]) t.right++; });
    const took = Math.min(Date.now() - this.run.started, this.run.mins ? this.run.mins * 60000 : Infinity);
    const result = { score: marks.filter(Boolean).length, total: this.qs.length, date: Date.now(), byTopic, seed: this.run.seed, answers: this.run.answers, timeUp, mins: this.run.mins, took };
    if (this.isFull()) finalStore.finishFullMock(result);
    else finalStore.finishMock(result);
    this.results(result);
  }

  /* ------------------------------------------------------------ results */
  results(r) {
    clearInterval(this.tick); this.o.onTimer?.('');
    if (r.mins != null) this.mins = r.mins;
    const qs = this.makeSet(r.seed), pct = Math.round((r.score / r.total) * 100);
    const title = this.isFull() ? 'Full-course practice' : 'Later-topics practice';
    const msg = pct >= 85 ? 'Strong across the board. Keep it warm with a few targeted drill rounds.' : pct >= 65 ? 'Good base. Open the red topics below to review, then try a fresh set.' : 'Worth another pass: tap the red topics below to jump straight to those lessons, then retry.';
    const mins = Math.max(1, Math.round(r.took / 60000));
    const misses = qs.map((q, i) => ({ q, i, a: r.answers[i] })).filter(x => !grade(x.q, x.a).ok);
    const yours = (q, a) => (!a ? '<i>blank</i>' : q.kind === 'mc' ? q.options[a.opt] : q.fields.map((f, k) => `${f.label}: ${a.vals[k] || '—'}`).join(', '));
    this.el.innerHTML = `<section class="sec fn-res">
      <p class="kick">${title} · results${r.timeUp ? ' · time ran out' : ''}</p>
      <div class="fn-res-top"><div class="fn-big">${r.score}<small>/${r.total}</small></div><div><h2>${pct}%</h2><p>${msg}</p><p class="muted small">${mins} min${r.mins ? ` of ${r.mins}` : ''} · tap any topic to open its lesson.</p></div></div>
      <h3>Score by topic</h3>
      <ul class="fn-bytopic">${Object.entries(r.byTopic).map(([t, v]) => `<li><a href="${this.topicHref(t)}">${this.topicName(t)}</a><span class="bar"><i style="width:${(v.right / v.total) * 100}%" class="${v.right / v.total < 0.6 ? 'low' : ''}"></i></span><b>${v.right}/${v.total}</b></li>`).join('')}</ul>
      <div class="cta-row"><button type="button" class="btn-go" data-act="again">Try a fresh set →</button><a class="btn-ghost" href="#/final">Back to roadmap</a></div>
    </section>
    ${misses.length ? `<section class="sec"><h2>Review your ${misses.length} miss${misses.length > 1 ? 'es' : ''}</h2>
      ${misses.map(({ q, i, a }) => `<details class="fn-miss"><summary><span class="fn-miss-n">Q${i + 1}</span> <span>${this.topicName(q.topic)}</span></summary>
        <div class="fn-stem">${q.stem}</div>${q.fig ? `<div class="fig fn-qfig"><div class="fig-art">${q.fig}</div></div>` : ''}
        <p class="fn-yours">You answered: ${yours(q, a)}</p>${solutionHTML(q)}</details>`).join('')}</section>`
      : '<section class="sec"><h2>No misses</h2><p>Every question right. Nice work.</p></section>'}`;
    window.scrollTo(0, 0);
  }

  bind() {
    const opt = { signal: this.ac.signal };
    this.el.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.time != null) {
        this.mins = +b.dataset.time;
        b.parentElement.querySelectorAll('button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
        return;
      }
      if (b.dataset.opt != null) {
        b.closest('.fn-opts').querySelectorAll('.fn-opt').forEach(x => { x.classList.toggle('picked', x === b); x.setAttribute('aria-pressed', x === b); });
        this.save();
        this.el.querySelector(`[data-go="${this.run.i}"]`)?.classList.add('done');
        return;
      }
      if (b.dataset.go != null) return this.go(+b.dataset.go);
      const act = b.dataset.act;
      if (act === 'start' || act === 'again') return this.start();
      if (act === 'prev') return this.go(this.run.i - 1);
      if (act === 'nextq') return this.go(this.run.i + 1);
      if (act === 'finish') { this.save(); return this.finish(false); }
      if (act === 'quit') {
        if (confirm('Quit this practice set? Your answers will be thrown away.')) {
          if (this.isFull()) finalStore.dropFullRun();
          else finalStore.dropRun();
          this.run = null;
          this.intro();
        }
        return;
      }
      if (act === 'review') return this.results(this.getStore().last);
    }, opt);
    this.el.addEventListener('input', e => {
      if (e.target.matches('.fn-qcard input')) {
        this.save();
        this.el.querySelector(`[data-go="${this.run.i}"]`)?.classList.toggle('done', !!this.run.answers[this.run.i]);
      }
    }, opt);
    this.el.addEventListener('keydown', e => {
      if (e.key === 'Enter' && e.target.matches('.fn-qcard input')) { e.preventDefault(); this.el.querySelector('[data-act="nextq"]')?.click(); }
    }, opt);
  }
}
