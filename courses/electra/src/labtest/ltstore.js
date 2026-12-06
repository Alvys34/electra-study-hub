// ltstore.js - what the lab-test prep saves in this browser, as one JSON object under `electra.labtest.v1`.
// Theme and motion are shared with the in-class labs (labStore), so both sections look the same.
// The task notebook only ever holds what the student typed.

const KEY = 'electra.labtest.v1';

const blank = () => ({
  drills: {},       // topicId -> { n, ok, streak, best }
  drill: null,      // { topic, seed } the problem on screen, so a reload shows the same one
  task: null,       // { tpl, level, seed, pred: {}, meas: {}, shown: n, checked: bool, started: ms }
  tasksDone: 0,
  taskLevel: 2,
  bench: {},        // checklist item id -> true
  quiz: { best: null, last: null, rounds: 0 },
});

let state = load();
const listeners = new Set();
if (typeof window !== 'undefined') window.addEventListener('storage', e => { if (e.key === KEY) { state = load(); listeners.forEach(f => f('sync')); } });

function obj(v) { return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; }
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    const b = blank();
    if (!s || typeof s !== 'object') return b;
    return { ...b, ...s, drills: obj(s.drills), bench: obj(s.bench), quiz: { ...b.quiz, ...obj(s.quiz) },
      task: s.task && typeof s.task === 'object' ? { ...s.task, pred: obj(s.task.pred), meas: obj(s.task.meas) } : null };
  } catch { return blank(); }
}
/** Save; then tell the page to redraw unless `quiet` (typing into a box must not redraw the page). */
function save(quiet = false) {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode: keep working in memory */ }
  if (!quiet) listeners.forEach(f => f('change'));
}

export const ltStore = {
  KEY,
  on(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  get: () => state,

  drillStats(id) { return state.drills[id] || { n: 0, ok: 0, streak: 0, best: 0 }; },
  recordDrill(id, ok) {
    const d = this.drillStats(id);
    d.n++; if (ok) { d.ok++; d.streak++; d.best = Math.max(d.best, d.streak); } else d.streak = 0;
    state.drills[id] = d; save();
  },
  setDrill(cur, quiet = false) { state.drill = cur; save(quiet); },

  setTask(t) { state.task = t; save(); },
  patchTask(p) { if (state.task) { Object.assign(state.task, p); save(); } },
  setTaskVal(group, key, v) {
    if (!state.task) return;
    if (v === '' || v == null) delete state.task[group][key]; else state.task[group][key] = String(v);
    save(true);
  },
  setWhatIf(v) { if (state.task) { state.task.wi = v; save(true); } },
  finishTask() { if (state.task && !state.task.done) { state.task.done = true; state.tasksDone++; save(); } },
  setLevel(l) { state.taskLevel = l; save(); },

  benchToggle(id) { if (state.bench[id]) delete state.bench[id]; else state.bench[id] = true; save(); },
  benchClear() { state.bench = {}; save(); },

  quizDone(score, of) {
    const q = state.quiz;
    q.rounds++; q.last = { score, of };
    if (!q.best || score / of > q.best.score / q.best.of) q.best = { score, of };
    save();
  },
  clearAll() { state = blank(); save(); },
};
