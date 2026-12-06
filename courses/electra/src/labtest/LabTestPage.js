// LabTestPage.js - Friday practical lab test prep: #/labtest (overview), #/labtest/mental (no-calculator toolkit),
// #/labtest/mental/<topic|mix> (lesson + drill), #/labtest/task (task-card generator), #/labtest/bench (bench routines),
// #/labtest/quiz (rapid self-check). A sibling of #/labs: same look, same theme and motion prefs.
import '../labs/labs.css';
import './labtest.css';
import { labStore } from '../labs/labstore.js';
import { parseNum, esc } from '../labs/labkit.js';
import { ltStore } from './ltstore.js';
import { TOPICS, TOPIC, makeProblem, checkPart } from './drills.js';
import { makeTask, TEMPLATES, LEVELS, templatesFor, surprise } from './tasks.js';
import { LISTS, ORDER, PRESENT, TREE, SYMPTOMS, SAFETY } from './bench.js';
import { QUESTIONS } from './quiz.js';
import { HEX } from './colorcode.js';
import { rng, newSeed, show, pctDiff, isRounded } from './handmath.js';

const LABMAP = [
  [1, 'Resistance & colour code', 'Bands → value, tolerance range, ohmmeter, % difference'],
  [2, 'Voltage', 'Voltmeter across a part, node voltages, moving the reference'],
  [3, 'Current & Ohm’s law', 'Ammeter in series, R = V ÷ I, power and the ¼ W limit'],
  [4, 'Series & KVL', 'R<sub>T</sub> adds, same current, drops add to V<sub>s</sub>, divider'],
  [5, 'Parallel & KCL', 'Same voltage, branch currents add, R<sub>T</sub> below the smallest'],
  [6, 'Combination', 'Spot the parallel pair, redraw, solve step by step'],
  [7, 'Multisim & wye-delta', 'Bridge circuits, R<sub>Δ</sub> = 3R<sub>Y</sub>, simulate to check'],
  [8, 'Capacitors & RC', 'τ = RC, 63% per τ, full at 5τ, polarity, ohmmeter test'],
];
const QUIZ_N = 8;
const UNIT_ABS = { V: 0.02, mA: 0.005, kΩ: 0.005, Ω: 1, ms: 0.5, µF: 0.05 };
const sub = s => `<sub>${s}</sub>`;
let uid = 0;

export class LabTestPage {
  constructor(root, arg, sub, nav) {
    this.root = root; this.nav = nav;
    this.view = ['mental', 'task', 'bench', 'quiz'].includes(arg) ? arg : 'index';
    this.topicId = this.view === 'mental' && (TOPIC[sub] || sub === 'mix') ? sub : null;
    this.quiz = null; this.tree = null; this.timerT = null; this.answers = {};
  }

  mount() {
    document.body.classList.add('lw-on');
    this.offStore = labStore.on(w => { if (w === 'theme' || w === 'motion') this.applyPrefs(); });
    this.offLt = ltStore.on(() => this.render());
    this.bind();
    this.render();
  }

  unmount() {
    clearInterval(this.timerT);
    this.offStore?.(); this.offLt?.();
    this.ac?.abort();
    document.body.classList.remove('lw-on');
    delete document.documentElement.dataset.lwTheme;
  }

  /* ------------------------------------------------------------------ shell */
  applyPrefs() {
    const el = this.root.querySelector('.lw');
    const theme = labStore.theme(), motion = labStore.motionOn() ? 'on' : 'off';
    document.documentElement.dataset.lwTheme = theme;
    if (!el) return;
    el.dataset.theme = theme; el.dataset.motion = motion;
    const tb = el.querySelector('[data-act="theme"]');
    if (tb) { tb.innerHTML = theme === 'dark' ? '☀︎<span> Light</span>' : '☾<span> Dark</span>'; tb.setAttribute('aria-label', `Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`); }
    const mb = el.querySelector('[data-act="motion"]');
    if (mb) { mb.innerHTML = motion === 'on' ? '〰<span> Motion on</span>' : '—<span> Motion off</span>'; mb.title = 'Animations on or off'; mb.setAttribute('aria-pressed', motion === 'on'); mb.setAttribute('aria-label', 'Animations'); }
  }

  header(back, label) {
    return `<header class="lw-top">
      <a class="lw-back" href="${back}" aria-label="Back to ${label}">← <span>${label}</span></a>
      <div class="lw-prefs"><button type="button" class="pill" data-act="motion">Motion on</button><button type="button" class="pill" data-act="theme">☾ Dark</button></div>
    </header>`;
  }

  render() {
    const keep = this.captureFocus();
    let body;
    if (this.view === 'mental') body = this.topicId ? this.drillHTML() : this.toolkitHTML();
    else if (this.view === 'task') body = this.taskHTML();
    else if (this.view === 'bench') body = this.benchHTML();
    else if (this.view === 'quiz') body = this.quizHTML();
    else body = this.indexHTML();
    this.root.innerHTML = `<div class="lw lt">${body}</div>`;
    this.applyPrefs();
    this.fitAll();
    this.refreshTask();
    this.restoreFocus(keep);
  }

  captureFocus() {
    const a = document.activeElement;
    if (!a || !this.root.contains(a)) return null;
    return { sel: a.id ? `#${CSS.escape(a.id)}` : a.dataset.focus ? `[data-focus="${a.dataset.focus}"]` : null, s: a.selectionStart, e: a.selectionEnd };
  }
  restoreFocus(k) {
    if (!k?.sel) return;
    const el = this.root.querySelector(k.sel);
    if (!el) return;
    el.focus({ preventScroll: true });
    try { if (k.s != null) el.setSelectionRange(k.s, k.e); } catch { /* not a text input */ }
  }

  fitAll(scope = this.root) {
    scope.querySelectorAll('.fig svg.sch').forEach(svg => {
      try {
        const bb = svg.getBBox();
        if (bb.width > 0) svg.setAttribute('viewBox', `${bb.x - 10} ${bb.y - 10} ${bb.width + 20} ${bb.height + 20}`);
      } catch { /* not rendered yet */ }
    });
  }

  safetyHTML() {
    return `<aside class="safety"><h3>Lab safety</h3><ul>${SAFETY.map(s => `<li>${s}</li>`).join('')}</ul></aside>`;
  }

  /* ------------------------------------------------------------------ index */
  indexHTML() {
    const st = ltStore.get();
    const practised = TOPICS.filter(t => ltStore.drillStats(t.id).n > 0).length;
    const solid = TOPICS.filter(t => ltStore.drillStats(t.id).best >= 3).length;
    const benchN = LISTS.reduce((a, l) => a + l.items.length, 0), benchDone = Object.keys(st.bench).length;
    const q = st.quiz;
    const cards = [
      { href: '#/labtest/mental', n: 'Part 1', icon: '✎', t: 'No-calculator toolkit', d: 'Short lessons and instant drills for every sum the labs need.', p: solid / TOPICS.length,
        s: practised ? `${solid}/${TOPICS.length} skills with 3 in a row · ${practised} tried` : 'Not started' },
      { href: '#/labtest/task', n: 'Part 2', icon: '🂠', t: 'Draw a task card', d: 'A random combined task from the kit’s parts. Predict, measure, check.', p: Math.min(1, st.tasksDone / 5),
        s: st.task && !st.task.done ? `Card in progress · ${st.tasksDone} finished` : st.tasksDone ? `${st.tasksDone} card${st.tasksDone === 1 ? '' : 's'} finished` : 'Not started' },
      { href: '#/labtest/bench', n: 'Part 3', icon: '⚙', t: 'Bench routines', d: 'Meter set-ups, the order to work in, and a troubleshooter.', p: benchDone / benchN,
        s: benchDone ? `${benchDone}/${benchN} checklist items ticked` : 'Not started' },
      { href: '#/labtest/quiz', n: 'Part 4', icon: '?', t: 'Rapid self-check', d: `${QUIZ_N} quick concept questions from Labs 1–8.`, p: q.best ? q.best.score / q.best.of : 0,
        s: q.best ? `Best ${q.best.score}/${q.best.of} · ${q.rounds} round${q.rounds === 1 ? '' : 's'}` : 'Not started' },
    ];
    return `${this.header('#/', 'Circuit Analysis')}
      <main class="lw-main">
        <section class="lw-hero">
          <p class="kick">EMNG1001 · Practical lab test</p>
          <h1>Practical lab test · Fri 11 Dec</h1>
          <p class="lead">Everyone gets a <b>unique task</b> that mixes Labs 1–8. No calculator. Practise the sums by hand, then practise whole tasks.</p>
        </section>
        <div class="lt-expect">
          <div><b>Unique task</b><span>Likely a mix of several labs, maybe all of them. Expect to build, predict, measure and explain.</span></div>
          <div><b>No calculator</b><span>Keep R in kΩ and I in mA so the zeros cancel. Round, then correct.</span></div>
          <div><b>Labs 1–8</b><span>Lab 9 was skipped. Multisim (Lab 7) may be part of it.</span></div>
        </div>
        <h2 class="lt-h2">Your four parts</h2>
        <div class="lab-cards lt-parts">${cards.map(c => `<a class="lab-card" href="${c.href}">
          <span class="lc-n">${c.n}</span><span class="lc-i" aria-hidden="true">${c.icon}</span>
          <b>${c.t}</b><span class="lc-t">${c.d}</span>
          <span class="lc-p"><span class="bar"><i style="width:${Math.round(c.p * 100)}%"></i></span><small>${c.s}</small></span></a>`).join('')}</div>
        <h2 class="lt-h2">Skills from each lab</h2>
        <p class="muted lt-sub">Tap a lab to open its lesson.</p>
        <ol class="lt-map">${LABMAP.map(([n, t, d]) => `<li><a href="#/labs/${n}"><span class="lt-mapn">Lab ${n}</span><b>${t}</b><span>${d}</span></a></li>`).join('')}</ol>
        ${this.safetyHTML()}
        <p class="muted small">Your progress is saved only in this browser. <button type="button" class="linkish" data-act="reset-all">Reset lab-test progress</button></p>
      </main>`;
  }

  /* ------------------------------------------------------------------ toolkit */
  toolkitHTML() {
    return `${this.header('#/labtest', 'Lab test prep')}
      <main class="lw-main">
        <section class="lw-hero">
          <p class="kick">Part 1 · No calculator</p>
          <h1>The no-calculator toolkit</h1>
          <p class="lead">Each skill: a 30-second lesson, then problems with numbers you can do on paper. Get <b>3 in a row</b> and move on.</p>
          <div class="cta-row"><a class="btn-go" href="#/labtest/mental/mix">Mixed drill: everything →</a><span class="muted">Random skills, like the test.</span></div>
        </section>
        <div class="lt-topics">${TOPICS.map(t => {
          const s = ltStore.drillStats(t.id), done = s.best >= 3;
          return `<a class="lt-topic ${done ? 'done' : ''}" href="#/labtest/mental/${t.id}">
            <span class="lt-tl">${t.labs.map(n => `Lab ${n}`).join(' · ')}</span>
            <b>${t.title}</b><span class="lt-ts">${t.short}</span>
            <span class="lt-tp">${done ? '✓ 3 in a row' : s.n ? `${s.ok}/${s.n} right · ${s.streak} in a row` : 'Not tried'}</span></a>`;
        }).join('')}</div>
      </main>`;
  }

  currentProblem() {
    const st = ltStore.get();
    let d = st.drill;
    if (!d || d.route !== this.topicId || !TOPIC[d.topic]) {
      d = { route: this.topicId, topic: this.topicId === 'mix' ? TOPICS[Math.floor(Math.random() * TOPICS.length)].id : this.topicId, seed: newSeed() };
      ltStore.setDrill(d, true);
    }
    if (!this.prob || this.prob.seed !== d.seed || this.prob.topic !== d.topic) {
      this.prob = { ...makeProblem(d.topic, rng(d.seed)), seed: d.seed, topic: d.topic };
      this.answers = {}; this.result = null; this.peek = false;
    }
    return this.prob;
  }

  drillHTML() {
    const mix = this.topicId === 'mix';
    const p = this.currentProblem();
    const T = TOPIC[p.topic];
    const s = ltStore.drillStats(mix ? p.topic : this.topicId);
    const res = this.result;
    const parts = p.parts.map((pt, i) => {
      const r = res?.parts[i];
      const mark = r ? `<span class="chk ${r.ok ? 'ok' : 'no'}">${r.ok ? '✓ right' : `✗ not yet${r.hint ? ` · ${r.hint}` : ''}`}</span>` : '';
      if (pt.choices) {
        const sw = pt.choices.every(c => HEX[c]);
        return `<fieldset class="lt-choice"><legend>${pt.label}</legend>
          <div class="lt-opts">${pt.choices.map((c, j) => `<button type="button" class="lt-opt" data-part="${i}" data-opt="${j}" data-focus="o${i}-${j}" aria-pressed="${this.answers[i] === j}">${sw ? `<i class="lt-sw" style="background:${HEX[c]}"></i>` : ''}${c}</button>`).join('')}</div>
          <div class="meta">${mark}</div></fieldset>`;
      }
      const id = `dp${i}`;
      return `<div class="fld k-calc"><label class="fld-l" for="${id}">${pt.label}${pt.est ? ' <span class="muted">(estimate)</span>' : ''}</label>
        <div class="inrow"><input id="${id}" data-part="${i}" inputmode="decimal" autocomplete="off" enterkeyhint="done" placeholder="?" value="${esc(this.answers[i] ?? '')}"><span class="u">${pt.unit}</span></div>
        <div class="meta">${mark}</div></div>`;
    }).join('');
    const allOk = res && res.parts.every(x => x.ok);
    const showSteps = res || this.peek;
    return `${this.header('#/labtest/mental', 'Toolkit')}
      <main class="lw-main lt-drill">
        <section class="lw-hero">
          <p class="kick">${mix ? 'Mixed drill' : 'Skill'} · ${T.labs.map(n => `Lab ${n}`).join(' · ')}</p>
          <h1>${mix ? `Mixed: ${T.title}` : T.title}</h1>
        </section>
        <details class="lt-lesson" ${mix || s.n > 0 ? '' : 'open'}><summary>How to do it by hand</summary><div class="lt-lesson-b">${T.lesson}</div></details>
        <section class="lt-card lt-prob" aria-labelledby="pq">
          <div class="lt-stat"><span>${s.streak} in a row</span><span>${s.ok}/${s.n} right</span>${s.best >= 3 ? '<span class="lt-good">✓ solid</span>' : ''}</div>
          <p class="lt-q" id="pq">${p.q}</p>
          ${p.fig ? `<div class="lt-rfig">${p.fig}${p.bands ? `<p class="muted small">Bands: ${p.bands.join(' · ')}</p>` : ''}</div>` : ''}
          <div class="lt-parts-in">${parts}</div>
          ${res ? `<p class="banner ${allOk ? 'ok' : 'wait'}" role="status">${allOk ? '✓ Right. Read the hand method once, then go again.' : 'Not yet. Fix it and check again, or read the hand method below.'}</p>` : ''}
          <div class="lt-actions">
            ${allOk ? `<button type="button" class="btn sm" data-act="next" data-focus="next">Next problem →</button>`
              : `<button type="button" class="btn sm" data-act="check" data-focus="check">Check</button>`}
            ${!allOk ? `<button type="button" class="btn sm ghost" data-act="next" data-focus="skip">${res ? 'Next problem' : 'Skip'}</button>` : ''}
            ${!showSteps ? `<button type="button" class="btn sm ghost" data-act="peek">Show me how</button>` : ''}
          </div>
          ${showSteps ? `<div class="lt-sol"><h3>Hand method</h3><ol class="steps">${p.steps.map(x => `<li><div class="rule">${x}</div></li>`).join('')}</ol></div>` : ''}
        </section>
        ${mix ? '' : `<p class="muted small lt-foot">Numbers are picked so they work on paper. Answers marked “estimate” accept 3%.</p>`}
      </main>`;
  }

  checkDrill() {
    const p = this.prob;
    const parts = p.parts.map((pt, i) => {
      const v = this.answers[i];
      if (pt.choices) return v == null ? { ok: false, hint: 'Pick one.' } : checkPart(pt, v);
      const c = checkPart(pt, parseNum(v));
      if (!c.ok && /^\s*[-+]?\d{1,3},\d{3}\s*$/.test(v ?? '')) c.hint = 'Use a dot for decimals: 1.234, or 1234 with no comma.';
      return c;
    });
    const d = ltStore.get().drill;
    const first = !this.result && !(d && d.seed === p.seed && d.counted);   // a reload must not count the same problem twice
    this.result = { parts };
    if (first && !this.peek) { ltStore.setDrill({ ...d, counted: true }, true); ltStore.recordDrill(p.topic, parts.every(x => x.ok)); }
    else this.render();
  }

  nextDrill() {
    const route = this.topicId;
    const topic = route === 'mix' ? TOPICS[Math.floor(Math.random() * TOPICS.length)].id : route;
    this.prob = null;
    ltStore.setDrill({ route, topic, seed: newSeed() });
    window.scrollTo(0, 0);
    this.root.querySelector('#dp0')?.focus({ preventScroll: true });
  }

  /* ------------------------------------------------------------------ task */
  taskObj() {
    const t = ltStore.get().task;
    if (!t || !TEMPLATES[t.tpl]) return null;
    if (!this.task || this.task.seed !== t.seed || this.task.tpl !== t.tpl || this.task.level !== t.level) this.task = makeTask(t);
    return this.task;
  }

  taskHTML() {
    const st = ltStore.get(), saved = st.task;
    const T = saved && this.taskObj();
    const level = st.taskLevel || 2;
    const setup = `<section class="lt-card lt-setup">
        <h2>Draw a card</h2>
        <div class="lt-row"><span class="lt-lab" id="lvl-l">Level</span><div class="seg" role="group" aria-labelledby="lvl-l">${LEVELS.map(L => `<button type="button" data-level="${L.id}" class="${L.id === level ? 'on' : ''}" aria-pressed="${L.id === level}">${L.name}</button>`).join('')}</div></div>
        <p class="muted small">${LEVELS.find(L => L.id === level).note}</p>
        <div class="lt-row"><span class="lt-lab" id="tpl-l">Circuit</span><div class="chips" role="group" aria-labelledby="tpl-l">
          <button type="button" class="chip" data-tpl="" aria-pressed="${!this.tplPick}">Any</button>
          ${templatesFor(level).map(k => `<button type="button" class="chip" data-tpl="${k}" aria-pressed="${this.tplPick === k}">${TEMPLATES[k].title}</button>`).join('')}</div></div>
        <div class="cta-row"><button type="button" class="btn-go" data-act="draw">${T ? 'Draw a new card' : 'Draw a task card'}</button>
          <button type="button" class="btn sm ghost" data-act="surprise">Surprise me</button></div>
      </section>`;
    if (!T) {
      return `${this.header('#/labtest', 'Lab test prep')}
        <main class="lw-main">
          <section class="lw-hero"><p class="kick">Part 2 · Combined task</p><h1>Task cards</h1>
            <p class="lead">Like the real test: one circuit from the kit, several labs at once. Predict by hand first, then build and measure, then reveal the hand method step by step.</p></section>
          ${setup}
          <aside class="tip lt-tipbox"><b>How a card works:</b> 1. read the card · 2. write predictions · 3. build and measure, typing what your meter shows · 4. compare (% difference, KVL, KCL) · 5. reveal the hand method.</aside>
        </main>`;
    }
    const L = LEVELS.find(x => x.id === T.level);
    const anyRounded = T.rows.some(x => x.rounded && x.predict);
    const n = T.steps.length, shown = Math.min(saved.shown || 0, n);
    const rows = T.rows.map(rw => {
      const pv = saved.pred[rw.key] ?? '', mv = saved.meas[rw.key] ?? '';
      const pid = `p-${rw.key}`, mid = `m-${rw.key}`;
      const predCell = rw.predict
        ? `<div class="fld compact"><div class="inrow"><input id="${pid}" data-g="pred" data-k="${rw.key}" inputmode="decimal" autocomplete="off" value="${esc(pv)}" placeholder="?" aria-label="${stripTags(rw.label)}, your prediction in ${rw.unit}"><span class="u">${rw.unit}</span></div>
            <div class="meta"><span class="chk" data-pchk="${rw.key}"></span></div></div>`
        : `<span class="nomc">set to ${rw.value} ${rw.unit}</span>`;
      const measCell = rw.how
        ? `<div class="fld compact k-meas"><div class="inrow"><input id="${mid}" data-g="meas" data-k="${rw.key}" inputmode="decimal" autocomplete="off" value="${esc(mv)}" placeholder="—" aria-label="${stripTags(rw.label)}, measured in ${rw.unit}"><span class="u">${rw.unit}</span></div></div>`
        : `<span class="muted small">not measured</span>`;
      return `<tr><th scope="row">${rw.label}${rw.how ? `<span class="lt-how">${rw.how}</span>` : ''}</th>
        <td data-h="Your prediction">${predCell}</td>
        <td data-h="Measured">${measCell}</td>
        <td class="diff" data-h="% difference" data-pd="${rw.key}">—</td></tr>`;
    }).join('');
    const checks = [T.kvl && `<div class="kc" data-kvl></div>`, T.kcl && `<div class="kc" data-kcl></div>`].filter(Boolean).join('');
    const timer = saved.timer || {};
    return `${this.header('#/labtest', 'Lab test prep')}
      <main class="lw-main lt-task">
        <section class="lt-card lt-tcard">
          <div class="lt-thead">
            <div><p class="kick">Task card · ${L.name}</p><h1 class="lt-ttitle">${T.title}</h1>
              <p class="lt-labs">${T.labs.map(x => `<a href="#/labs/${x}">Lab ${x}</a>`).join('')}</p></div>
            <div class="lt-timer" data-timer>
              <label class="sr" for="tmins">Timer length</label>
              <select id="tmins" data-act="tmins">${[0, 15, 20, 30, 45].map(m => `<option value="${m}" ${(timer.mins || 0) === m ? 'selected' : ''}>${m ? `${m} min` : 'No timer'}</option>`).join('')}</select>
              ${timer.mins ? `<b class="lt-clock" data-clock aria-label="Time left">--:--</b><button type="button" class="btn sm ghost" data-act="tgo">${timer.end ? 'Pause' : 'Start'}</button>` : ''}
            </div>
          </div>
          <p class="lt-brief">${T.brief}</p>
          <div class="lt-tgrid">
            <figure class="fig lt-fig"><div class="fig-art">${T.svg}</div>
              <figcaption>${T.level === 1 ? 'Values are printed on the drawing.' : 'Values are not printed: read them from the bands below.'}</figcaption></figure>
            ${T.level >= 2 ? `<div class="lt-bands"><h3>Your resistors</h3><ul>${T.bandsArt.map(b => `<li><b>${b.name}</b>${b.art}<span class="muted small">${b.text}</span></li>`).join('')}</ul></div>` : ''}
          </div>
        </section>

        <section class="lt-card">
          <h2><span class="lt-num">1</span> Predict, then measure</h2>
          <p class="muted small">Write your hand predictions first. Then type exactly what your meter shows in the <b>Measured</b> boxes. Nothing is filled in for you. % difference compares your measurement with <i>your</i> prediction.</p>
          ${anyRounded ? `<p class="banner ex">Some answers on this card don’t come out exact. They’re rounded to 3 figures in the hand method and marked ≈. A prediction within 2% counts as right.</p>` : ''}
          <figure class="tbl lt-tbl"><div class="tbl-scroll"><table>
            <thead><tr><th>Quantity</th><th>Your prediction</th><th>Measured</th><th>% difference</th></tr></thead>
            <tbody>${rows}</tbody></table></div></figure>
          <div class="lt-actions"><button type="button" class="btn sm" data-act="pcheck">Check my predictions</button><span class="muted small" data-pscore role="status"></span></div>
          ${checks ? `<div class="kcl lt-kc"><h4>Your KVL / KCL check (from your measurements)</h4>${checks}</div>` : ''}
        </section>

        <section class="lt-card">
          <h2><span class="lt-num">2</span> Where do the meters go?</h2>
          <details class="lt-plan"><summary>Say it out loud first, then open</summary><ul>${T.plan.map(x => `<li>${x}</li>`).join('')}</ul></details>
        </section>

        ${T.whatif ? `<section class="lt-card">
          <h2><span class="lt-num">?</span> What if…</h2>
          <p>${T.whatif.q}</p>
          <div class="fld k-calc"><label class="fld-l" for="wi">Your answer</label>
            <div class="inrow"><input id="wi" data-g="wi" inputmode="decimal" autocomplete="off" placeholder="?" value="${esc(saved.wi ?? '')}"><span class="u">${T.whatif.unit}</span></div>
            <div class="meta"><span class="chk" data-wichk></span></div></div>
          <div class="lt-actions"><button type="button" class="btn sm" data-act="wicheck">Check</button>${saved.wiShow ? '' : `<button type="button" class="btn sm ghost" data-act="wishow">Show the working</button>`}</div>
          ${saved.wiShow ? `<p class="lt-wi">${T.whatif.h}</p>` : ''}
        </section>` : ''}

        <section class="lt-card">
          <h2><span class="lt-num">3</span> The hand method, step by step</h2>
          <ol class="steps lt-steps">${T.steps.slice(0, shown).map((s, i) => `<li ${i === shown - 1 ? 'data-focus="laststep" tabindex="-1"' : ''}><div class="rule"><b>${s.t}</b></div><div class="lt-sh">${s.h}</div></li>`).join('')}</ol>
          ${shown < n ? `<div class="lt-actions"><button type="button" class="btn sm" data-act="reveal">${shown ? 'Next step' : 'Show step 1'} (${shown + 1} of ${n})</button><button type="button" class="btn sm ghost" data-act="revealall">Show all</button></div>`
            : `<h3 class="lt-keyh">Answer key (theory, nominal values)</h3>
              <ul class="lt-key">${T.rows.filter(r => r.predict).map(r => `<li><span>${r.label}</span><b>${r.rounded ? '≈ ' : ''}${show(r.value)} ${r.unit}</b></li>`).join('')}</ul>
              <p class="muted small">Theory from the nominal (colour-code) values. Your measured numbers will differ a little: that’s what % difference is for.</p>`}
        </section>

        <div class="lt-done">
          ${saved.done ? '<p class="banner ok">✓ Card finished. Draw another when you’re ready.</p>' : `<button type="button" class="btn-go" data-act="finish">I’m done with this card ✓</button>`}
        </div>
        ${setup}
      </main>`;
  }

  /** Live parts of the task page: prediction ticks, % differences, KVL/KCL, timer. */
  refreshTask() {
    if (this.view !== 'task') return;
    const saved = ltStore.get().task, T = saved && this.taskObj();
    if (!T) return;
    const r = this.root;
    const num = (g, k) => parseNum(saved[g][k]);
    T.rows.forEach(rw => {
      const el = r.querySelector(`[data-pd="${rw.key}"]`);
      if (!el) return;
      const m = num('meas', rw.key), p = rw.predict ? num('pred', rw.key) : rw.value;
      const d = pctDiff(m, p);
      let txt = d == null ? (m != null && rw.predict ? 'add a prediction' : '—') : `${show(d, 2)}%`;
      if (rw.kind === 'R' && rw.nominal && m != null) {
        const dn = pctDiff(m, rw.value);
        txt += `<span class="lt-spec ${dn <= 5 ? 'ok' : 'no'}">${show(dn, 2)}% from nominal · ${dn <= 5 ? 'in spec' : 'out of spec'}</span>`;
      }
      el.innerHTML = txt;
    });
    T.rows.forEach(rw => {
      const el = r.querySelector(`[data-pchk="${rw.key}"]`);
      if (!el) return;
      const p = num('pred', rw.key);
      if (!saved.checked || p == null) { el.textContent = ''; el.className = 'chk'; return; }
      const ok = this.predOk(rw, p);
      el.textContent = ok ? '✓' : '✗ check again'; el.className = `chk ${ok ? 'ok' : 'no'}`;
    });
    const ps = r.querySelector('[data-pscore]');
    if (ps && saved.checked) {
      const pr = T.rows.filter(x => x.predict), done = pr.filter(x => num('pred', x.key) != null), ok = done.filter(x => this.predOk(x, num('pred', x.key)));
      ps.textContent = done.length ? `${ok.length} of ${pr.length} right${done.length < pr.length ? ` · ${pr.length - done.length} still empty` : ''}` : 'Type some predictions first.';
    }
    const sumLine = (cfg, word, unit) => {
      const parts = cfg.parts.map(k => num('meas', k)), tot = num('meas', cfg.total);
      const lab = k => ({ Ia: 'I<sub>left</sub>', Ib: 'I<sub>right</sub>' })[k] || `${k[0]}${k.length > 1 ? sub(k.slice(1)) : ''}`;   // V1 -> V₁, IT -> I_T
      if (parts.some(x => x == null) || tot == null) return `<b>${word}:</b> <span class="muted">type the measured ${cfg.parts.map(lab).join(', ')} and ${lab(cfg.total)} to check.</span>`;
      const s = parts.reduce((a, b) => a + b, 0), d = pctDiff(s, tot);
      return `<b>${word}:</b> <span class="eq">${parts.map(x => show(x, 4)).join(' + ')} = ${show(s, 4)} ${unit}</span> vs ${lab(cfg.total)} = ${show(tot, 4)} ${unit} → <b class="${d <= 3 ? 'lt-okc' : 'lt-noc'}">${show(d, 2)}% apart</b>${d <= 3 ? ' ✓' : '. Over 3%: look for a misread or a missing branch.'}`;
    };
    const kv = r.querySelector('[data-kvl]'); if (kv && T.kvl) kv.innerHTML = sumLine(T.kvl, 'KVL', 'V');
    const kc = r.querySelector('[data-kcl]'); if (kc && T.kcl) kc.innerHTML = sumLine(T.kcl, 'KCL', 'mA');
    const wi = r.querySelector('[data-wichk]');
    if (wi && T.whatif && saved.wiChecked) {
      const v = parseNum(saved.wi);
      const ok = v != null && this.predOk({ value: T.whatif.value, unit: T.whatif.unit }, v);
      wi.textContent = v == null ? '' : ok ? '✓ right' : '✗ not yet'; wi.className = `chk ${ok ? 'ok' : 'no'}`;
    }
    this.tickTimer();
  }

  predOk(rw, v) {
    const tol = Math.max(Math.abs(rw.value) * 0.02, UNIT_ABS[rw.unit] ?? 0.01);
    return Math.abs(v - rw.value) <= tol;
  }

  newTask(spec) {
    const saved = ltStore.get().task;
    const has = saved && !saved.done && (Object.keys(saved.pred).length || Object.keys(saved.meas).length);
    if (has && !confirm('Start a new card? What you typed on this card will be cleared.')) return;
    const timer = saved?.timer?.mins ? { mins: saved.timer.mins } : {};
    this.task = null;
    ltStore.setTask({ ...spec, seed: newSeed(), pred: {}, meas: {}, shown: 0, checked: false, done: false, timer });
    window.scrollTo(0, 0);
  }

  tickTimer() {
    clearInterval(this.timerT);
    const t = ltStore.get().task?.timer;
    const el = this.root.querySelector('[data-clock]');
    if (!t?.mins || !el) return;
    const draw = () => {
      const left = t.end ? Math.max(0, t.end - Date.now()) : (t.left ?? t.mins * 60000);
      const s = Math.ceil(left / 1000);
      el.textContent = left <= 0 ? 'Time!' : `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
      el.classList.toggle('low', left < 5 * 60000);
      if (left <= 0) clearInterval(this.timerT);
    };
    draw();
    if (t.end) this.timerT = setInterval(draw, 1000);
  }

  /* ------------------------------------------------------------------ bench */
  benchHTML() {
    const b = ltStore.get().bench;
    const tr = this.tree;
    let tree;
    if (!tr) tree = `<p>What’s going wrong?</p><div class="lt-sym">${SYMPTOMS.map(([id, t]) => `<button type="button" class="lt-opt" data-tree="${id}">${t}</button>`).join('')}</div>`;
    else {
      const nd = TREE[tr.at];
      tree = `<ol class="lt-trail">${tr.path.map(p => `<li>${p}</li>`).join('')}</ol>`;
      tree += nd.fix ? `<div class="gblk do lt-fix" tabindex="-1" data-focus="fix"><h3>Try this</h3><p>${nd.fix}</p></div>`
        : `<div class="lt-ask"><p><b>${nd.q}</b></p><div class="lt-actions"><button type="button" class="btn sm" data-yn="yes" data-focus="yes">Yes</button><button type="button" class="btn sm ghost" data-yn="no">No</button></div></div>`;
      tree += `<div class="lt-actions"><button type="button" class="btn sm ghost" data-act="tree-reset">Start over</button></div>`;
    }
    const total = LISTS.reduce((a, l) => a + l.items.length, 0), ticked = Object.keys(b).length;
    return `${this.header('#/labtest', 'Lab test prep')}
      <main class="lw-main">
        <section class="lw-hero"><p class="kick">Part 3 · Bench routines</p><h1>Bench routines</h1>
          <p class="lead">Do these the same way every time and the meter never surprises you. Tick items as you practise them at the bench.</p></section>
        <section class="sec"><div class="sec-h"><p class="kick">Under time pressure</p><h2>The order to work in</h2></div>
          <ol class="lt-order">${ORDER.map(([t, d]) => `<li><b>${t}</b><span>${d}</span></li>`).join('')}</ol>
          <p class="tip"><b>Why voltages before currents:</b> a voltage needs no rewiring. Every current means opening the circuit, so do them last, together.</p></section>
        <div class="lt-lists">${LISTS.map(l => `<section class="lt-card lt-list"><p class="kick">${l.kicker}</p><h2>${l.title}</h2>
          <ul>${l.items.map(it => { const id = `bk-${it.id}`; return `<li><input type="checkbox" id="${id}" data-bench="${it.id}" ${b[it.id] ? 'checked' : ''}><label for="${id}">${it.t}${it.why ? `<span class="lt-why">${it.why}</span>` : ''}</label></li>`; }).join('')}</ul></section>`).join('')}</div>
        <p class="muted small">${ticked}/${total} ticked. <button type="button" class="linkish" data-act="bench-clear">Clear ticks</button></p>
        <section class="sec"><div class="sec-h"><p class="kick">Lab evaluation</p><h2>Presenting to the instructor</h2></div><ul>${PRESENT.map(x => `<li>${x}</li>`).join('')}</ul></section>
        <section class="sec lt-tree" id="tree"><div class="sec-h"><p class="kick">Troubleshooter</p><h2>Something’s not right</h2></div>${tree}</section>
        ${this.safetyHTML()}
      </main>`;
  }

  /* ------------------------------------------------------------------ quiz */
  startQuiz() {
    const r = rng(newSeed());
    const qs = r.shuffle(QUESTIONS).slice(0, QUIZ_N).map(q => {
      const order = r.shuffle(q.c.map((_, i) => i));
      return { ...q, c: order.map(i => q.c[i]), a: order.indexOf(q.a) };
    });
    this.quiz = { qs, i: 0, pick: null, score: 0, log: [] };
  }

  quizHTML() {
    const st = ltStore.get().quiz;
    const head = `${this.header('#/labtest', 'Lab test prep')}<main class="lw-main lt-quiz">
      <section class="lw-hero"><p class="kick">Part 4 · Rapid self-check</p><h1>Rapid self-check</h1></section>`;
    const Q = this.quiz;
    if (!Q) {
      return `${head}<section class="lt-card"><p class="lead">${QUIZ_N} quick questions, mixed from Labs 1–8. The kind of “why” question the instructor asks at the bench.</p>
        ${st.best ? `<p class="muted">Best: <b>${st.best.score}/${st.best.of}</b> · last: ${st.last.score}/${st.last.of}</p>` : ''}
        <div class="cta-row"><button type="button" class="btn-go" data-act="qstart">Start</button></div></section></main>`;
    }
    if (Q.i >= Q.qs.length) {
      return `${head}<section class="lt-card"><h2>${Q.score}/${Q.qs.length}</h2>
        <p>${Q.score === Q.qs.length ? 'All right. Explain each one out loud and you’re ready.' : Q.score >= Q.qs.length * 0.75 ? 'Solid. Re-read the ones you missed.' : 'Worth another round. Read the explanations below first.'}</p>
        <ul class="lt-review">${Q.log.filter(x => !x.ok).map(x => `<li><b>${x.q}</b><span>${x.right}. ${x.why}</span><a href="#/labs/${x.lab}">Lab ${x.lab}</a></li>`).join('')}</ul>
        <div class="cta-row"><button type="button" class="btn-go" data-act="qstart" data-focus="qstart">Another round</button><a class="btn sm ghost" href="#/labtest">Back to overview</a></div></section></main>`;
    }
    const q = Q.qs[Q.i], picked = Q.pick != null;
    return `${head}<section class="lt-card lt-qcard">
      <div class="g-prog"><span>Question <b>${Q.i + 1}</b> of ${Q.qs.length} · Lab ${q.lab}</span><span class="bar"><i style="width:${(Q.i / Q.qs.length) * 100}%"></i></span></div>
      <h2 class="lt-qq" id="qq">${q.q}</h2>
      <div class="lt-qopts" role="group" aria-labelledby="qq">${q.c.map((c, j) => `<button type="button" class="lt-qopt ${picked ? (j === q.a ? 'right' : j === Q.pick ? 'wrong' : '') : ''}" data-q="${j}" data-focus="q${j}" ${picked ? 'aria-disabled="true"' : ''}>${c}${picked && j === q.a ? ' ✓' : picked && j === Q.pick ? ' ✗' : ''}</button>`).join('')}</div>
      ${picked ? `<p class="banner ${Q.pick === q.a ? 'ok' : 'wait'}" role="status"><b>${Q.pick === q.a ? 'Right.' : 'Not quite.'}</b> ${q.why}</p>
        <div class="lt-actions"><button type="button" class="btn sm" data-act="qnext" data-focus="qnext">${Q.i === Q.qs.length - 1 ? 'See my score' : 'Next question →'}</button></div>` : ''}
    </section></main>`;
  }

  /* ------------------------------------------------------------------ events */
  bind() {
    const r = this.root;
    this.ac = new AbortController();
    const opt = { signal: this.ac.signal };
    r.addEventListener('input', e => {
      const t = e.target;
      if (t.dataset.part != null && t.tagName === 'INPUT') { this.answers[+t.dataset.part] = t.value; return; }
      if (t.dataset.g === 'wi') { ltStore.setWhatIf(t.value); this.refreshTask(); return; }
      if (t.dataset.g) {
        const bad = t.value.trim() !== '' && parseNum(t.value) == null;
        t.classList.toggle('bad', bad);
        if (bad) t.title = 'Type a plain number, e.g. 4.7 or 0.25'; else t.removeAttribute('title');
        ltStore.setTaskVal(t.dataset.g, t.dataset.k, t.value);
        this.refreshTask();
      }
    }, opt);
    r.addEventListener('change', e => {
      const t = e.target;
      if (t.dataset.bench) { ltStore.benchToggle(t.dataset.bench); return; }
      if (t.dataset.act === 'tmins') {
        const mins = +t.value;
        ltStore.patchTask({ timer: mins ? { mins } : {} });
      }
    }, opt);
    r.addEventListener('keydown', e => {
      if (e.key !== 'Enter' || e.target.tagName !== 'INPUT') return;
      if (e.target.dataset.part != null) { e.preventDefault(); this.result?.parts.every(x => x.ok) ? this.nextDrill() : this.checkDrill(); }
      else if (e.target.dataset.g === 'wi') { e.preventDefault(); r.querySelector('[data-act="wicheck"]')?.click(); }
    }, opt);
    r.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b || !r.contains(b)) return;
      const act = b.dataset.act;
      if (act === 'theme') return labStore.toggleTheme();
      if (act === 'motion') return labStore.toggleMotion();
      if (act === 'reset-all') { if (confirm('Reset all lab-test progress on this device? (Your in-class lab notebooks are not touched.)')) ltStore.clearAll(); return; }
      // drills
      if (b.dataset.opt != null) { this.answers[+b.dataset.part] = +b.dataset.opt; this.render(); return; }
      if (act === 'check') return this.checkDrill();
      if (act === 'next') return this.nextDrill();
      if (act === 'peek') { this.peek = true; const d = ltStore.get().drill; if (d) ltStore.setDrill({ ...d, counted: true }, true); this.render(); return; }
      // task
      if (b.dataset.level) { ltStore.setLevel(+b.dataset.level); if (this.tplPick && !templatesFor(+b.dataset.level).includes(this.tplPick)) this.tplPick = null; this.render(); return; }
      if (b.dataset.tpl != null) { this.tplPick = b.dataset.tpl || null; this.render(); return; }
      if (act === 'draw') {
        const level = ltStore.get().taskLevel || 2;
        const opts = templatesFor(level);
        const tpl = this.tplPick && opts.includes(this.tplPick) ? this.tplPick : opts[Math.floor(Math.random() * opts.length)];
        return this.newTask({ tpl, level });
      }
      if (act === 'surprise') return this.newTask(surprise(rng(newSeed())));
      if (act === 'pcheck') { ltStore.patchTask({ checked: true }); return; }
      if (act === 'reveal') { ltStore.patchTask({ shown: (ltStore.get().task.shown || 0) + 1 }); return; }
      if (act === 'revealall') { ltStore.patchTask({ shown: 99 }); return; }
      if (act === 'wicheck') { ltStore.patchTask({ wiChecked: true }); return; }
      if (act === 'wishow') { ltStore.patchTask({ wiShow: true }); return; }
      if (act === 'finish') { ltStore.finishTask(); return; }
      if (act === 'tgo') {
        const t = ltStore.get().task.timer;
        if (t.end) ltStore.patchTask({ timer: { mins: t.mins, left: Math.max(0, t.end - Date.now()) } });
        else ltStore.patchTask({ timer: { mins: t.mins, end: Date.now() + (t.left ?? t.mins * 60000) } });
        return;
      }
      // bench
      if (b.dataset.tree) { this.tree = { at: b.dataset.tree, path: [SYMPTOMS.find(s => s[0] === b.dataset.tree)[1]] }; this.render(); this.focusTree(); return; }
      if (b.dataset.yn) {
        const nd = TREE[this.tree.at];
        this.tree.path.push(`${stripTags(nd.q)} <b>${b.dataset.yn === 'yes' ? 'Yes' : 'No'}</b>`);
        this.tree.at = nd[b.dataset.yn];
        this.render(); this.focusTree(); return;
      }
      if (act === 'tree-reset') { this.tree = null; this.render(); r.querySelector('[data-tree]')?.focus(); return; }
      if (act === 'bench-clear') { if (confirm('Clear all ticks?')) ltStore.benchClear(); return; }
      // quiz
      if (act === 'qstart') { this.startQuiz(); this.render(); r.querySelector('[data-q]')?.focus(); return; }
      if (b.dataset.q != null && this.quiz && this.quiz.pick == null) {
        const Q = this.quiz, q = Q.qs[Q.i], j = +b.dataset.q;
        Q.pick = j;
        if (j === q.a) Q.score++;
        Q.log.push({ q: q.q, ok: j === q.a, right: q.c[q.a], why: q.why, lab: q.lab });
        this.render(); r.querySelector('[data-act="qnext"]')?.focus();
        return;
      }
      if (act === 'qnext') {
        const Q = this.quiz;
        Q.i++; Q.pick = null;
        if (Q.i >= Q.qs.length) ltStore.quizDone(Q.score, Q.qs.length); else this.render();
        r.querySelector('[data-q], [data-act="qstart"]')?.focus();
      }
    }, opt);
  }

  focusTree() {
    const el = this.root.querySelector('.lt-fix, [data-yn="yes"]');
    el?.focus({ preventScroll: true });
    this.root.querySelector('#tree')?.scrollIntoView({ block: 'nearest', behavior: labStore.motionOn() ? 'smooth' : 'auto' });
  }
}

function stripTags(s) { return String(s).replace(/<[^>]+>/g, ''); }
void uid; void isRounded;
