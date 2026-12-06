// answer.js - the answer box for each kind of problem, and what makes it pleasant on a phone: a small key row
// for ^ √ ( ) ∞ ∪, a live typeset preview of what you typed, a number line you set by hand, and a synthetic
// division table that fills in its middle row as you go.
import { parse, toHtml, ParseError } from '../core/expr.js';
import { parseIntervals, numberLine, ivTxt, ineqTxt } from '../core/interval.js';
import { inputOf } from './blocks.js';

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const m = x => (x < 0 ? `−${-x}` : `${x}`);

const KEYS = {
  expr: [['x²', '^2'], ['^', '^'], ['√', '√'], ['(', '('], [')', ')'], ['/', '/'], ['−', '-']],
  num: [['/', '/'], ['−', '-'], ['^', '^']],
  interval: [['(', '('], ['[', '['], [')', ')'], [']', ']'], ['−∞', '-∞'], ['∞', '∞'], [',', ', '], ['∪', ' ∪ ']],
};

const keyRow = kind => `<div class="keys" aria-label="Math keys">${(KEYS[kind] || []).map(([l, v]) => `<button type="button" class="key" data-ins="${esc(v)}" tabindex="-1">${l}</button>`).join('')}</div>`;

function field(name, { placeholder = '', type = 'num', prefix = '', post = '', short = false, sup = false } = {}) {
  return `<label class="fld${short ? ' short' : ''}${sup ? ' sup' : ''}">${prefix ? `<span class="pre">${prefix}</span>` : ''}<input type="text" name="${name}" data-type="${type}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" inputmode="${type === 'num' ? 'text' : 'text'}" placeholder="${esc(placeholder)}">${post ? `<span class="post">${post}</span>` : ''}</label>`;
}

export function answerForm(drill, spec) {
  const inp = inputOf(drill, spec);
  let body = '';
  if (inp.kind === 'mc') {
    body = `<div class="mc" role="radiogroup">${inp.options.map((o, i) => `<label class="mc-opt"><input type="radio" name="mc" value="${i}"><span>${o}</span></label>`).join('')}</div>`;
  } else if (inp.kind === 'fields') {
    body = `<div class="fields">${inp.fields.map(f => `<div class="fld-wrap">${f.label ? `<span class="fld-label">${f.label}</span>` : ''}${field(f.name, f)}${f.type === 'expr' ? '<div class="preview" data-for="' + f.name + '" aria-live="polite"></div>' : ''}</div>`).join('')}</div>${keyRow(inp.fields.some(f => f.type === 'expr') ? 'expr' : 'num')}`;
  } else if (inp.kind === 'synth') {
    body = synthTable(inp);
  } else if (inp.kind === 'nline') {
    body = nlineHtml(inp);
  } else {
    const kind = inp.kind === 'interval' ? 'interval' : inp.kind === 'expr' ? 'expr' : 'num';
    body = `<div class="one">${field('v', { placeholder: inp.placeholder, type: kind, prefix: inp.prefix, post: inp.post })}</div>
      ${keyRow(kind)}<div class="preview" data-for="v" aria-live="polite"></div>${inp.hint ? `<p class="hint">${inp.hint}</p>` : ''}`;
  }
  return `<form class="answer-form kind-${inp.kind}" novalidate>${body}<div class="form-go"><button class="btn primary" type="submit">Check</button></div></form>`;
}

// ---- synthetic division table ----
function synthTable({ r, cs }) {
  const n = cs.length;
  const cells = (row, fn) => Array.from({ length: n }, (_, i) => `<td class="${row}${i === n - 1 ? ' rem' : ''}">${fn(i)}</td>`).join('');
  return `<div class="synth-wrap"><table class="synth" aria-label="Synthetic division">
    <tr><td class="r" rowspan="2"><span>${m(r)}</span></td>${cells('top', i => m(cs[i]))}</tr>
    <tr>${cells('mid', i => (i === 0 ? '' : `<span class="mid" data-mid="${i}"></span>`))}</tr>
    <tr class="line"><td></td>${cells('bot', i => `<input type="text" name="b${i}" data-type="num" autocomplete="off" inputmode="text" aria-label="${i === n - 1 ? 'Remainder' : `Bottom row box ${i + 1}`}">`)}</tr>
  </table><p class="hint">The middle row fills in by itself from your bottom row (box × ${m(r)}). The last box, past the line, is the remainder.</p></div>`;
}

// ---- number line you set by hand ----
const SHAPES = [['left', 'x < a'], ['right', 'x > a'], ['between', 'a < x < b'], ['outside', 'x < a or x > b']];
export function nlineHtml() {
  return `<div class="nline-in">
    <div class="seg" role="group" aria-label="Shape">${SHAPES.map(([k, l], i) => `<button type="button" class="seg-btn${i === 1 ? ' on' : ''}" data-shape="${k}">${l}</button>`).join('')}</div>
    <div class="nl-box nl-live"></div>
    <div class="ends">
      <div class="end" data-end="a"><span class="end-lbl">a</span><button type="button" class="icon-btn" data-step="-1" aria-label="a smaller">−</button><b class="end-v">0</b><button type="button" class="icon-btn" data-step="1" aria-label="a bigger">+</button><label class="toggle"><input type="checkbox" data-inc="a"> include a (●)</label></div>
      <div class="end" data-end="b" hidden><span class="end-lbl">b</span><button type="button" class="icon-btn" data-step="-1" aria-label="b smaller">−</button><b class="end-v">3</b><button type="button" class="icon-btn" data-step="1" aria-label="b bigger">+</button><label class="toggle"><input type="checkbox" data-inc="b"> include b (●)</label></div>
    </div>
    <p class="nl-read"></p>
  </div>`;
}

// The interactive number line, also used on its own in the lessons. Calls onChange(set) after every change.
export function mountNumberLine(host, { min = -12, max = 12, start, onChange } = {}) {
  const st = { shape: 'right', a: 0, b: 3, aIn: false, bIn: false, ...start };
  const live = host.querySelector('.nl-live'), read = host.querySelector('.nl-read');
  const toSet = () => {
    const { shape, a, b, aIn, bIn } = st;
    if (shape === 'left') return [{ lo: -Infinity, hi: a, loIn: false, hiIn: aIn }];
    if (shape === 'right') return [{ lo: a, hi: Infinity, loIn: aIn, hiIn: false }];
    if (shape === 'between') return [{ lo: a, hi: b, loIn: aIn, hiIn: bIn }];
    return [{ lo: -Infinity, hi: a, loIn: false, hiIn: aIn }, { lo: b, hi: Infinity, loIn: bIn, hiIn: false }];
  };
  const draw = () => {
    const two = st.shape === 'between' || st.shape === 'outside';
    if (two && st.b <= st.a) st.b = Math.min(max, st.a + 1);
    if (two && st.b <= st.a) st.a = st.b - 1;
    host.querySelector('[data-end="b"]').hidden = !two;
    host.querySelectorAll('.seg-btn').forEach(b => { b.classList.toggle('on', b.dataset.shape === st.shape); b.setAttribute('aria-pressed', b.dataset.shape === st.shape); });
    host.querySelector('[data-end="a"] .end-v').textContent = m(st.a);
    host.querySelector('[data-end="b"] .end-v').textContent = m(st.b);
    host.querySelector('[data-inc="a"]').checked = st.aIn;
    host.querySelector('[data-inc="b"]').checked = st.bIn;
    const set = toSet();
    live.innerHTML = numberLine(set, { min, max });
    read.innerHTML = `<span>${ineqTxt(set)}</span><span class="sep">·</span><span class="m">${ivTxt(set)}</span>`;
    onChange?.(set);
  };
  host.querySelectorAll('.seg-btn').forEach(b => b.addEventListener('click', () => { st.shape = b.dataset.shape; draw(); }));
  host.querySelectorAll('.end').forEach(e => {
    const k = e.dataset.end;
    e.querySelectorAll('[data-step]').forEach(b => b.addEventListener('click', () => {
      st[k] = Math.max(min, Math.min(max, st[k] + Number(b.dataset.step)));
      if (k === 'a' && (st.shape === 'between' || st.shape === 'outside') && st.a >= st.b) st.b = Math.min(max, st.a + 1);
      if (k === 'b' && st.b <= st.a) st.a = Math.max(min, st.b - 1);
      draw();
    }));
  });
  host.querySelectorAll('[data-inc]').forEach(c => c.addEventListener('change', () => { st[`${c.dataset.inc}In`] = c.checked; draw(); }));
  // Clicking the line: a click near a dot fills or empties it, anywhere else moves the nearest end point there.
  live.addEventListener('click', e => {
    const svg = live.querySelector('svg'); if (!svg) return;
    const box = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal, x = ((e.clientX - box.left) / box.width) * vb.width;
    const v = Math.round(min + ((x - 34) / (vb.width - 68)) * (max - min));
    const val = Math.max(min, Math.min(max, v));
    const two = st.shape === 'between' || st.shape === 'outside';
    const near = k => Math.abs(st[k] - val) < 0.5;
    if (near('a')) st.aIn = !st.aIn;
    else if (two && near('b')) st.bIn = !st.bIn;
    else if (!two || Math.abs(val - st.a) <= Math.abs(val - st.b)) { if (!two || val < st.b) st.a = val; }
    else if (val > st.a) st.b = val;
    draw();
  });
  draw();
  return { get: toSet, state: () => ({ ...st }) };
}

// ---- live preview ----
function preview(input, box, kind, names) {
  const raw = input.value.trim();
  if (!raw) { box.innerHTML = ''; box.className = 'preview'; return; }
  if (kind === 'interval') {
    const r = parseIntervals(raw);
    box.className = `preview${r.ok ? '' : ' err'}`;
    box.innerHTML = r.ok ? `<div class="nl-mini">${numberLine(r.value)}</div>` : esc(r.msg);
    return;
  }
  try {
    const t = parse(raw, { names });
    box.className = 'preview';
    box.innerHTML = `<span class="pv-lbl">You typed</span> <span class="m">${toHtml(t)}</span>`;
  } catch (e) {
    box.className = 'preview err';
    box.textContent = e instanceof ParseError ? e.message : 'I can’t read that yet.';
  }
}

// Wire up a form made by answerForm. onSubmit(value) gets what read() returns.
// `keep` is a snapshot from an earlier mount of the same problem: what was typed comes back after a wrong answer.
export function mountAnswer(form, drill, spec, onSubmit, keep = null) {
  const inp = inputOf(drill, spec);
  let line = null, lastFocus = form.querySelector('input[type=text]');
  if (inp.kind === 'nline') line = mountNumberLine(form.querySelector('.nline-in'), { min: inp.min, max: inp.max, start: keep?.line });
  if (keep?.values) for (const [k, v] of Object.entries(keep.values)) { const el = form.querySelector(`input[type=text][name="${k}"]`); if (el) el.value = v; }
  if (keep?.mc != null) { const r = form.querySelector(`input[name=mc][value="${keep.mc}"]`); if (r) r.checked = true; }

  form.querySelectorAll('input[type=text]').forEach(el => {
    el.addEventListener('focus', () => { lastFocus = el; });
    const box = form.querySelector(`.preview[data-for="${el.name}"]`);
    const kind = el.dataset.type;
    if (box) el.addEventListener('input', () => preview(el, box, kind, inp.names || []));
  });
  form.querySelectorAll('.key').forEach(k => {
    k.addEventListener('pointerdown', e => e.preventDefault()); // keep the phone keyboard open
    k.addEventListener('click', () => {
      const el = lastFocus || form.querySelector('input[type=text]'); if (!el) return;
      const s = el.selectionStart ?? el.value.length, e = el.selectionEnd ?? el.value.length, v = k.dataset.ins;
      el.value = el.value.slice(0, s) + v + el.value.slice(e);
      el.focus(); el.setSelectionRange(s + v.length, s + v.length);
      el.dispatchEvent(new Event('input'));
    });
  });
  if (keep) form.querySelectorAll('input[type=text]').forEach(el => el.dispatchEvent(new Event('input')));
  if (inp.kind === 'synth') {
    const n = inp.cs.length;
    const upd = () => {
      for (let i = 1; i < n; i++) {
        const prev = form.querySelector(`[name=b${i - 1}]`).value.trim().replace(/[−–]/g, '-');
        const v = prev === '' || Number.isNaN(Number(prev)) ? '' : m(Number(prev) * inp.r);
        form.querySelector(`[data-mid="${i}"]`).textContent = v;
      }
    };
    form.querySelectorAll('.bot input').forEach((el, i, all) => {
      el.addEventListener('input', upd);
      el.addEventListener('keydown', e => { if (e.key === 'Enter' && i < all.length - 1 && !all[i + 1].value) { e.preventDefault(); all[i + 1].focus(); } });
    });
    upd();
  }

  const read = () => {
    if (inp.kind === 'mc') return form.querySelector('input[name=mc]:checked')?.value ?? '';
    if (inp.kind === 'nline') return line.get();
    if (inp.kind === 'fields' || inp.kind === 'synth') return Object.fromEntries([...form.querySelectorAll('input[type=text]')].map(el => [el.name, el.value]));
    return form.querySelector('[name=v]').value;
  };
  form.addEventListener('submit', e => {
    e.preventDefault();
    const v = read();
    if (inp.kind === 'mc' && v === '') { onSubmit(null); return; }
    onSubmit(v);
  });
  const snapshot = () => ({
    values: Object.fromEntries([...form.querySelectorAll('input[type=text]')].map(el => [el.name, el.value])),
    mc: form.querySelector('input[name=mc]:checked')?.value ?? null,
    line: line?.state(),
  });
  return {
    snapshot,
    focus: () => (lastFocus || form.querySelector('input[type=text]'))?.focus({ preventScroll: true }),
    markBad: i => form.querySelector(`[name=b${i}]`)?.classList.add('bad'),
  };
}
