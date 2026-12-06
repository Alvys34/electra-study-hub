// store.js - everything this course saves, under one localStorage key (the hub reads it for its title block).
export const KEY = 'math.progress.v1';

const blank = () => ({ labs: {}, read: {} });

function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    return d && typeof d === 'object' ? { ...blank(), ...d, labs: d.labs && typeof d.labs === 'object' ? d.labs : {}, read: d.read && typeof d.read === 'object' ? d.read : {} } : blank();
  } catch { return blank(); }
}

let data = load();

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* private mode: progress lasts until the tab closes */ }
}

// Another tab (or the hub) may have saved since this page loaded: always re-read before changing.
const fresh = () => { data = load(); };

export const getLab = id => { fresh(); return data.labs[id] || null; };
export function putLab(state) { fresh(); data.labs[state.id] = state; save(); }

export const isRead = id => !!data.read[id];
export function markRead(id) { fresh(); if (!data.read[id]) { data.read[id] = true; save(); } }

export function getTheme() { try { return localStorage.getItem('math.theme'); } catch { return null; } }
export function setTheme(t) { try { localStorage.setItem('math.theme', t); } catch { /* ignore */ } }
