// practice.js - one question at a time with instant marking: the R⇄P drill (#/final/complex/drill)
// and each topic's practice (#/final/<topic>/practice). Wrong answers can be retried; the worked solution
// is always one tap away. Score and streak are saved in finalStore.
import { rng, complexQ, topicQ } from './gen.js';
import { qHTML, solutionHTML, readAnswer, grade, hintFor } from './qview.js';
import { finalStore } from './finalstore.js';

const MODES = [['r2p', 'Rect → Polar'], ['p2r', 'Polar → Rect'], ['mixed', 'Mixed'], ['ops', 'Operations']];
const LEVELS = [[1, 'Nice triangles'], [2, 'Any numbers'], [3, 'All quadrants']];
const FORMS = [['mix', 'Mixed'], ['mc', 'Multiple choice'], ['in', 'Type the answer']];

export class Practice {
  /** o: { topic: 'complex' | topic id, drill: bool } */
  constructor(el, o) {
    this.el = el; this.o = o;
    this.R = rng((Date.now() ^ (Math.random() * 1e9)) >>> 0);
    this.form = 'mix';
    this.ac = new AbortController();
  }

  mount() {
    this.el.innerHTML = `${this.o.drill ? this.drillCtl() : this.formCtl()}
      <div class="fn-score" aria-live="polite"></div>
      <article class="fn-qcard" tabindex="-1"></article>`;
    this.bind();
    this.next();
  }
  unmount() { this.ac.abort(); }

  drillCtl() {
    const d = finalStore.drill();
    const seg = (key, list, cur) => `<div class="seg" role="group" data-set="${key}">${list.map(([v, l]) => `<button type="button" data-v="${v}" class="${String(v) === String(cur) ? 'on' : ''}" aria-pressed="${String(v) === String(cur)}">${l}</button>`).join('')}</div>`;
    return `<div class="fn-ctl"><div><span class="fn-ctl-l">Direction</span>${seg('mode', MODES, d.mode)}</div>
      <div><span class="fn-ctl-l">Difficulty</span>${seg('level', LEVELS, d.level)}</div></div>`;
  }
  formCtl() {
    return `<div class="fn-ctl"><div><span class="fn-ctl-l">Answer style</span><div class="seg" role="group" data-set="form">${FORMS.map(([v, l]) => `<button type="button" data-v="${v}" class="${v === this.form ? 'on' : ''}" aria-pressed="${v === this.form}">${l}</button>`).join('')}</div></div></div>`;
  }

  score() {
    const s = this.o.drill ? finalStore.drill() : finalStore.topic(this.o.topic);
    this.el.querySelector('.fn-score').innerHTML = `<span><b>${s.right}</b> right of ${s.tries}</span><span>Streak <b>${s.streak}</b></span><span>Best <b>${s.best}</b></span>`;
  }

  next() {
    const d = finalStore.drill();
    this.q = this.o.drill ? complexQ(this.R, d.mode, +d.level, 'in') : topicQ(this.R, this.o.topic, this.form);
    this.state = { counted: false, solved: false, shown: false };
    const card = this.el.querySelector('.fn-qcard');
    card.innerHTML = `${qHTML(this.q)}
      <p class="fn-fb" aria-live="polite"></p>
      <div class="fn-acts">
        ${this.q.kind === 'in' ? '<button type="button" class="btn-go sm" data-act="check">Check</button>' : ''}
        <button type="button" class="btn-ghost" data-act="show">Show worked solution</button>
        <button type="button" class="btn-go sm" data-act="next" hidden>Next question →</button>
      </div>
      <div class="fn-solwrap" hidden></div>`;
    this.score();
    const first = card.querySelector('input, .fn-opt');
    if (first && this.started && matchMedia('(pointer: fine)').matches) first.focus({ preventScroll: true });
    this.started = true;
  }

  record(ok) {
    if (this.state.counted) return;
    this.state.counted = true;
    if (this.o.drill) finalStore.drillResult(ok); else finalStore.topicResult(this.o.topic, ok);
    this.score();
  }

  check() {
    const card = this.el.querySelector('.fn-qcard'), q = this.q, fb = card.querySelector('.fn-fb');
    const ans = readAnswer(card, q), g = grade(q, ans);
    if (q.kind === 'in') {
      if (g.empty) { fb.className = 'fn-fb'; fb.textContent = 'Type your answer first.'; card.querySelector('input')?.focus(); return; }
      q.fields.forEach((f, i) => {
        const inp = card.querySelector(`[data-f="${i}"]`), row = inp.closest('.inrow'), msg = card.querySelector(`[data-fmsg="${i}"]`);
        row.classList.toggle('ok', g.per[i] === true); row.classList.toggle('no', g.per[i] !== true);
        inp.setAttribute('aria-invalid', g.per[i] !== true);
        msg.textContent = g.per[i] === true ? '✓' : hintFor(q, f, inp.value);
        msg.className = `fn-fmsg ${g.per[i] === true ? 'ok' : 'no'}`;
      });
    }
    if (q.kind === 'in' && g.per.some(p => p == null)) {
      // a blank or non-number box: point at it, but don't count a try for a typo
      fb.className = 'fn-fb no'; fb.textContent = 'Fill every box with a number, then check again.';
      card.querySelector('[aria-invalid="true"]')?.focus();
      return;
    }
    this.record(g.ok);
    if (g.ok) this.solved();
    else {
      fb.className = 'fn-fb no';
      fb.textContent = q.kind === 'mc' ? 'Not that one. Try again, or open the worked solution.' : 'Not yet. Fix the red box and check again, or open the worked solution.';
      if (q.kind === 'in') card.querySelector('[aria-invalid="true"]')?.select();
    }
  }

  solved() {
    const card = this.el.querySelector('.fn-qcard'), fb = card.querySelector('.fn-fb');
    this.state.solved = true;
    fb.className = 'fn-fb ok';
    fb.innerHTML = `<b>✓ Right.</b> ${this.state.shown ? '' : 'The worked solution is below if you want to compare your steps.'}`;
    card.querySelectorAll('input').forEach(i => { i.readOnly = true; });
    card.querySelectorAll('.fn-opt').forEach(b => { b.disabled = true; });
    card.querySelector('[data-act="check"]')?.setAttribute('hidden', '');
    this.showSolution(false);
    const nx = card.querySelector('[data-act="next"]');
    nx.hidden = false; nx.focus({ preventScroll: true });
  }

  showSolution(open = true) {
    const card = this.el.querySelector('.fn-qcard'), w = card.querySelector('.fn-solwrap');
    if (!w.innerHTML) w.innerHTML = solutionHTML(this.q);
    w.hidden = false;
    card.querySelector('[data-act="show"]').hidden = true;
    if (open) {
      this.state.shown = true;
      this.record(false);   // seeing the answer first counts as a miss, so the score stays honest
      const nx = card.querySelector('[data-act="next"]'); nx.hidden = false;
      if (this.q.kind === 'mc') card.querySelectorAll('.fn-opt').forEach((b, i) => { b.disabled = true; if (i === this.q.correct) b.classList.add('right'); });
      w.scrollIntoView({ block: 'nearest', behavior: document.querySelector('.lw[data-motion="on"]') ? 'smooth' : 'auto' });
    }
  }

  bind() {
    const opt = { signal: this.ac.signal };
    this.el.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b || !this.el.contains(b)) return;
      const set = b.closest('[data-set]');
      if (set) {
        set.querySelectorAll('button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
        if (set.dataset.set === 'form') this.form = b.dataset.v;
        else finalStore.setDrill({ [set.dataset.set]: set.dataset.set === 'level' ? +b.dataset.v : b.dataset.v });
        this.next();
        return;
      }
      if (b.dataset.opt != null && !this.state.solved) {
        const card = this.el.querySelector('.fn-qcard');
        card.querySelectorAll('.fn-opt').forEach(x => { x.classList.toggle('picked', x === b); x.setAttribute('aria-pressed', x === b); });
        const ok = +b.dataset.opt === this.q.correct;
        b.classList.add(ok ? 'right' : 'wrong');
        if (!ok) b.disabled = true;
        this.check();
        return;
      }
      if (b.dataset.act === 'check') this.check();
      if (b.dataset.act === 'show') this.showSolution(true);
      if (b.dataset.act === 'next') { this.next(); this.el.querySelector('.fn-qcard').scrollIntoView({ block: 'nearest' }); }
    }, opt);
    this.el.addEventListener('keydown', e => {
      if (e.key === 'Enter' && e.target.matches('.fn-qcard input')) {
        e.preventDefault();
        if (this.state.solved) this.next(); else this.check();
      }
    }, opt);
    this.el.addEventListener('input', e => {
      const row = e.target.closest?.('.inrow');
      if (row && !this.state.solved) { row.classList.remove('ok', 'no'); const m = this.el.querySelector(`[data-fmsg="${e.target.dataset.f}"]`); if (m) m.textContent = ''; }
    }, opt);
    window.addEventListener('keydown', e => {
      if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) return;
      if (this.q?.kind === 'mc' && !this.state.solved && /^[1-4a-d]$/i.test(e.key)) {
        const i = /\d/.test(e.key) ? +e.key - 1 : 'abcd'.indexOf(e.key.toLowerCase());
        const b = this.el.querySelector(`.fn-opt[data-opt="${i}"]`);
        if (b && !b.disabled) { e.preventDefault(); b.click(); }
      }
    }, opt);
  }
}
