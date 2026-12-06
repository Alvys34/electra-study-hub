// mock.js - the mock final (#/final/mock): 20 mixed questions like Test 2, an optional countdown, no
// marking until the end, then a score per topic and a review of every miss with its worked solution.
// A run in progress is saved (seed + answers), so a reload or a phone lock doesn't lose it.
import { mockSet } from './gen.js';
import { qHTML, solutionHTML, readAnswer, grade } from './qview.js';
import { finalStore } from './finalstore.js';
import { TOPIC_NAMES } from './sheets.js';

const TIMES = [[0, 'No timer'], [30, '30 min'], [45, '45 min'], [60, '60 min']];

export class Mock {
  constructor(el, o = {}) { this.el = el; this.o = o; this.ac = new AbortController(); this.mins = 45; }

  mount() {
    this.bind();
    const run = finalStore.mock().run;
    if (run) { this.run = run; this.qs = mockSet(run.seed); this.showQ(); }
    else this.intro();
  }
  unmount() { this.ac.abort(); clearInterval(this.tick); this.o.onTimer?.(''); }

  /* ------------------------------------------------------------ intro */
  intro() {
    clearInterval(this.tick); this.o.onTimer?.('');
    const m = finalStore.mock();
    const res = r => `${r.score}/${r.total} (${Math.round((r.score / r.total) * 100)}%) on ${new Date(r.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`;
    this.el.innerHTML = `<section class="sec fn-mock-intro">
      <h2>How it works</h2>
      <ul><li><b>20 questions</b> across everything on Test 2, weighted toward rectangular ⇄ polar and the sample-question styles.</li>
      <li>Mostly multiple choice, with a few typed answers. <b>No marking until you finish</b>, like the real thing.</li>
      <li>Have your calculator and scrap paper ready, and <b>write the working</b> as you go: on Tuesday the work earns the marks.</li></ul>
      <fieldset class="fn-time"><legend>Timer</legend><div class="seg" role="group">${TIMES.map(([v, l]) => `<button type="button" data-time="${v}" class="${v === this.mins ? 'on' : ''}" aria-pressed="${v === this.mins}">${l}</button>`).join('')}</div></fieldset>
      <div class="cta-row"><button type="button" class="btn-go" data-act="start">Start the mock →</button></div>
      ${m.last ? `<p class="muted small">Last attempt: ${res(m.last)}${m.best && m.best !== m.last ? ` · best ${res(m.best)}` : ''}. <button type="button" class="linkish" data-act="review">Review last attempt</button></p>` : ''}
    </section>`;
  }

  start() {
    const seed = (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0;
    this.run = { seed, answers: [], i: 0, started: Date.now(), mins: this.mins };
    this.qs = mockSet(seed);
    finalStore.startMock(this.run);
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
      <div class="fn-mock-top"><span>Question <b>${i + 1}</b> of ${n} · ${TOPIC_NAMES[q.topic]}</span><span class="bar"><i style="width:${((i + 1) / n) * 100}%"></i></span></div>
      <article class="fn-qcard">${qHTML(q, { answer: this.run.answers[i] })}
        <p class="muted small">${q.kind === 'mc' ? 'Pick one. You can change it until you finish.' : 'Type your answer, rounded to the hundredth.'}</p></article>
      <nav class="fn-mock-nav" aria-label="Questions">${this.qs.map((_, j) => `<button type="button" data-go="${j}" class="${j === i ? 'on' : ''} ${this.run.answers[j] ? 'done' : ''}" aria-label="Question ${j + 1}${this.run.answers[j] ? ', answered' : ''}" ${j === i ? 'aria-current="true"' : ''}>${j + 1}</button>`).join('')}</nav>
      <div class="fn-acts fn-mock-acts">
        <button type="button" class="btn-ghost" data-act="prev" ${i === 0 ? 'disabled' : ''}>← Back</button>
        ${i < n - 1 ? '<button type="button" class="btn-go sm" data-act="nextq">Next →</button>' : ''}
        <button type="button" class="btn-ghost" data-act="finish">Finish and mark</button>
        <button type="button" class="linkish small" data-act="quit">Quit this mock</button>
      </div></div>`;
    this.timer();
  }

  save() {
    const card = this.el.querySelector('.fn-qcard');
    if (!card || !this.run) return;
    this.run.answers[this.run.i] = readAnswer(card, this.qs[this.run.i]);
    finalStore.saveRun(this.run);
  }

  go(j) { this.save(); this.run.i = Math.max(0, Math.min(this.qs.length - 1, j)); finalStore.saveRun(this.run); this.showQ(); this.el.scrollIntoView({ block: 'start' }); }

  finish(timeUp = false) {
    clearInterval(this.tick); this.o.onTimer?.('');
    const left = this.qs.length - this.run.answers.filter(Boolean).length;
    if (!timeUp && left && !confirm(`${left} question${left > 1 ? 's are' : ' is'} still blank. Finish and mark anyway?`)) { this.timer(); return; }
    const marks = this.qs.map((q, i) => grade(q, this.run.answers[i]).ok);
    const byTopic = {};
    this.qs.forEach((q, i) => { const t = (byTopic[q.topic] ||= { right: 0, total: 0 }); t.total++; if (marks[i]) t.right++; });
    const took = Math.min(Date.now() - this.run.started, this.run.mins ? this.run.mins * 60000 : Infinity);   // a run that timed out while the page was closed counts as the full time
    const result = { score: marks.filter(Boolean).length, total: this.qs.length, date: Date.now(), byTopic, seed: this.run.seed, answers: this.run.answers, timeUp, mins: this.run.mins, took };
    finalStore.finishMock(result);
    this.results(result);
  }

  /* ------------------------------------------------------------ results */
  results(r) {
    clearInterval(this.tick); this.o.onTimer?.('');
    if (r.mins != null) this.mins = r.mins;   // "Try a fresh mock" keeps the timer you chose
    const qs = mockSet(r.seed), pct = Math.round((r.score / r.total) * 100);
    const msg = pct >= 85 ? 'Strong. Keep it warm with a few drill rounds.' : pct >= 65 ? 'Good base. Go over the misses below, then drill your weakest topic.' : 'Worth another pass: read the sheets for the red topics, drill, and try a fresh mock.';
    const mins = Math.max(1, Math.round(r.took / 60000));
    const misses = qs.map((q, i) => ({ q, i, a: r.answers[i] })).filter(x => !grade(x.q, x.a).ok);
    const yours = (q, a) => (!a ? '<i>blank</i>' : q.kind === 'mc' ? q.options[a.opt] : q.fields.map((f, k) => `${f.label}: ${a.vals[k] || '—'}`).join(', '));
    this.el.innerHTML = `<section class="sec fn-res">
      <p class="kick">Mock final · results${r.timeUp ? ' · time ran out' : ''}</p>
      <div class="fn-res-top"><div class="fn-big">${r.score}<small>/${r.total}</small></div><div><h2>${pct}%</h2><p>${msg}</p><p class="muted small">${mins} min${r.mins ? ` of ${r.mins}` : ''}.</p></div></div>
      <h3>By topic</h3>
      <ul class="fn-bytopic">${Object.entries(r.byTopic).map(([t, v]) => `<li><a href="#/final/${t}">${TOPIC_NAMES[t]}</a><span class="bar"><i style="width:${(v.right / v.total) * 100}%" class="${v.right / v.total < 0.6 ? 'low' : ''}"></i></span><b>${v.right}/${v.total}</b></li>`).join('')}</ul>
      <div class="cta-row"><button type="button" class="btn-go" data-act="again">Try a fresh mock →</button><a class="btn-ghost" href="#/final">Back to the final</a></div>
    </section>
    ${misses.length ? `<section class="sec"><h2>Review your ${misses.length} miss${misses.length > 1 ? 'es' : ''}</h2>
      ${misses.map(({ q, i, a }) => `<details class="fn-miss"><summary><span class="fn-miss-n">Q${i + 1}</span> <span>${TOPIC_NAMES[q.topic]}</span></summary>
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
      if (act === 'quit') { if (confirm('Quit this mock? Your answers will be thrown away.')) { finalStore.dropRun(); this.run = null; this.intro(); } return; }
      if (act === 'review') return this.results(finalStore.mock().last);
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
