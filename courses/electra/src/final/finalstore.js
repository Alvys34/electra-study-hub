// finalstore.js - what the theory-final section saves in this browser, as one JSON object under
// `electra.final.v1`: drill settings and score, per-topic read/practice progress, mock-final results and
// a mock in progress. Theme and motion come from the labs' store (labStore), so both sections match.

const KEY = 'electra.final.v1';

const blankScore = () => ({ right: 0, tries: 0, streak: 0, best: 0 });
const blank = () => ({
  drill: { mode: 'r2p', level: 1, ...blankScore() },
  topics: {},          // id -> { read: bool, right, tries, streak, best }
  mock: { best: null, last: null, run: null },
  fullMock: { best: null, last: null, run: null },
  last: null,          // last page visited, e.g. '#/lesson/unit1a' or '#/final/complex/drill'
});

function num(v) { return Number.isFinite(v) ? v : 0; }

let state = load();
const listeners = new Set();

if (typeof window !== 'undefined') window.addEventListener('storage', e => {
  if (e.key !== KEY) return;
  state = load();
  listeners.forEach(fn => fn('sync'));
});

function obj(v) { return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; }

function load() {
  try {
    const raw = typeof localStorage !== 'undefined' && localStorage.getItem(KEY);
    if (!raw) return blank();
    const s = obj(JSON.parse(raw)), b = blank();
    const d = obj(s.drill);
    return {
      drill: { ...b.drill, ...d, right: num(d.right), tries: num(d.tries), streak: num(d.streak), best: num(d.best) },
      topics: obj(s.topics),
      mock: { ...b.mock, ...obj(s.mock) },
      fullMock: { ...b.fullMock, ...obj(s.fullMock) },
      last: typeof s.last === 'string' ? s.last : null,
    };
  } catch {
    return blank();
  }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage unavailable: keep going in memory */ }
}

function bump(sc, ok) {
  sc.tries = num(sc.tries) + 1;
  if (ok) { sc.right = num(sc.right) + 1; sc.streak = num(sc.streak) + 1; sc.best = Math.max(num(sc.best), sc.streak); }
  else sc.streak = 0;
}

export const finalStore = {
  on(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  get() { return state; },

  drill() { return state.drill; },
  setDrill(patch) { Object.assign(state.drill, patch); save(); },
  drillResult(ok) { bump(state.drill, ok); save(); },

  topic(id) { return { read: false, ...blankScore(), ...obj(state.topics[id]) }; },
  markRead(id) { state.topics[id] = { ...this.topic(id), read: true }; save(); },
  topicResult(id, ok) { const t = this.topic(id); bump(t, ok); state.topics[id] = t; save(); },

  mock() { return state.mock; },
  startMock(run) { state.mock.run = run; save(); },
  saveRun(run) { state.mock.run = run; save(); },
  finishMock(result) {
    state.mock.run = null;
    state.mock.last = result;
    if (!state.mock.best || result.score / result.total > state.mock.best.score / state.mock.best.total) state.mock.best = result;
    save();
  },
  dropRun() { state.mock.run = null; save(); },

  fullMock() { return state.fullMock; },
  startFullMock(run) { state.fullMock.run = run; save(); },
  saveFullRun(run) { state.fullMock.run = run; save(); },
  finishFullMock(result) {
    state.fullMock.run = null;
    state.fullMock.last = result;
    if (!state.fullMock.best || result.score / result.total > state.fullMock.best.score / state.fullMock.best.total) state.fullMock.best = result;
    save();
  },
  dropFullRun() { state.fullMock.run = null; save(); },

  setLast(hash) { state.last = hash; save(); },
  reset() { state = blank(); save(); listeners.forEach(fn => fn('reset')); },
};
