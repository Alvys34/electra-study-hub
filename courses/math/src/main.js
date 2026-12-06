// main.js - Mathematics for Engineering Technology I: top bar, theme and a small hash router.
import './app.css';
import { renderHome } from './ui/home.js';
import { renderLesson } from './ui/lesson.js';
import { renderLab } from './ui/lab.js';
import { renderPractice } from './ui/practice.js';
import { MODULES, TEST } from './content/modules.js';
import { getTheme, setTheme } from './core/store.js';

const root = document.documentElement;
const systemTheme = () => (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
const applyTheme = t => { root.dataset.theme = t; };
applyTheme(getTheme() || systemTheme());

function topbar() {
  const el = document.getElementById('topbar');
  el.innerHTML = `<a class="hub-link" href="../../" title="All courses" aria-label="Back to the study hub">⌂</a>
    <a class="brand" href="#/"><span>Engineering Math</span><small>MATH1160</small></a>
    <span class="spacer"></span>
    <a class="top-link" href="#/practice">Practice</a>
    <a class="top-link" href="#/test">Test</a>
    <button class="icon-btn" id="theme" title="Light / dark" aria-label="Switch light or dark theme">◐</button>`;
  el.querySelector('#theme').addEventListener('click', () => {
    const t = root.dataset.theme === 'light' ? 'dark' : 'light';
    applyTheme(t); setTheme(t);
  });
}

function route() {
  const view = document.getElementById('view');
  const [, page, a, b] = location.hash.replace(/^#/, '').split('/');
  const mod = MODULES.find(x => x.id === a);
  document.querySelectorAll('.top-link').forEach(l => l.classList.toggle('on', l.getAttribute('href') === `#/${page}`));
  if (page === 'm' && mod) renderLesson(view, mod);
  else if (page === 'lab' && mod) renderLab(view, mod);
  else if (page === 'test') renderLab(view, TEST);
  else if (page === 'practice') renderPractice(view, a, Number(b) || 0);
  else renderHome(view);
  window.scrollTo(0, 0);
}

topbar();
addEventListener('hashchange', route);
route();
