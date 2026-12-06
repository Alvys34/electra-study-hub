// labs.test.js - the in-class lab content: every token resolves, every check points at a real step,
// and the theory numbers match a hand calculation.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import lab1 from '../src/labs/lab1.js';
import lab2 from '../src/labs/lab2.js';
import lab3 from '../src/labs/lab3.js';
import lab4 from '../src/labs/lab4.js';
import lab5 from '../src/labs/lab5.js';
import lab6 from '../src/labs/lab6.js';
import lab7 from '../src/labs/lab7.js';
import lab8 from '../src/labs/lab8.js';
import lab9 from '../src/labs/lab9.js';
import * as W from '../src/labs/widgets.js';
import { codeOf, decode, KIT } from '../src/labs/widgets.js';

const LABS = [lab1, lab2, lab3, lab4, lab5, lab6, lab7, lab8, lab9];
const nom = c => Object.fromEntries(c.inputs.map(i => [i.sym, i.nom]));
const step = (c, id) => c.steps(nom(c), true).find(s => s.id === id).r;
const near = (a, b, tol = 1e-3) => assert.ok(Math.abs(a - b) <= Math.abs(b) * tol, `${a} vs ${b}`);

for (const L of LABS) {
  test(`${L.id}: every token, field, table, figure and calc exists`, () => {
    const keys = new Set(L.fields.map(f => f.key));
    for (const s of L.sections) {
      for (const [, kind, arg] of s.html.matchAll(/\{\{(\w+)(?::(\w+))?\}\}/g)) {
        if (kind === 'field') assert.ok(keys.has(arg), `field ${arg}`);
        if (kind === 'table') assert.ok(L.tables[arg], `table ${arg}`);
        if (kind === 'calc') assert.ok(L.calcs[arg], `calc ${arg}`);
      }
      if (s.fig) assert.ok(L.figs[s.fig], `fig ${s.fig}`);
      for (const [, kind, arg] of s.html.matchAll(/\{\{(\w+)(?::(\w+))?\}\}/g)) {
        if (['field', 'table', 'calc'].includes(kind)) continue;
        widgetOk(L, kind, arg);
      }
    }
    for (const g of L.guide) {
      (g.fields || []).forEach(k => assert.ok(keys.has(k), `guide field ${k}`));
      if (g.table) assert.ok(L.tables[g.table], `guide table ${g.table}`);
      if (g.calc) assert.ok(L.calcs[g.calc], `guide calc ${g.calc}`);
      if (g.fig) assert.ok(L.figs[g.fig], `guide fig ${g.fig}`);
      if (g.widget) widgetOk(L, ...g.widget.split(':'));
      if (g.figStage != null) assert.ok(L.figs[g.fig]?.stages?.[g.figStage] || g.figStage === 0, `guide fig stage ${g.title}`);
      assert.ok(g.do, `guide step "${g.title}" says what to do`);
    }
    for (const t of Object.values(L.tables)) t.rows.forEach(r => r.keys.forEach(k => assert.ok(keys.has(k), `table key ${k}`)));
    assert.equal(new Set(L.fields.map(f => f.key)).size, L.fields.length, 'field keys are unique');
    for (const f of L.fields) assert.ok(f.kind && f.label, `field ${f.key} has a kind and a label`);
    for (const [k, ck] of Object.entries(L.checks || {})) {
      assert.ok(keys.has(k), `check on ${k}`);
      if (Array.isArray(ck)) assert.ok(L.calcs[ck[0]].steps(nom(L.calcs[ck[0]]), true).some(s => s.id === ck[1]), `check step ${ck}`);
    }
    for (const f of Object.values(L.figs)) {
      (f.stages || [0]).forEach((_, j) => assert.match(f.draw(j, { arrows: true, flow: true }), /^<svg[^]*<\/svg>$/));
    }
  });
}

function widgetOk(L, kind, arg) {
  assert.equal(typeof W[kind], 'function', `widget ${kind}`);
  if (kind === 'sums') assert.ok(L.sums?.[arg], `sums ${arg}`);
  if (kind === 'ivplot') assert.ok(L.plot, 'plot config');
  if (kind === 'rowcalc') {
    const rc = L.rowcalcs?.[arg];
    assert.ok(rc, `rowcalc ${arg}`);
    const keys = new Set(L.fields.map(f => f.key));
    const sizes = rc.pickers.map(p => p[1].length);
    const idx = sizes.map(() => 0);
    for (;;) {    // every combination of the pickers builds a calculator on real fields
      const c = rc.make(...idx);
      c.inputs.forEach(i => assert.ok(i.fixed || keys.has(i.key), `rowcalc input ${i.key}`));
      assert.ok(!L.calcs?.[c.id], 'rowcalc id must not clash with a lab calc');
      c.steps(Object.fromEntries(c.inputs.map(i => [i.sym, null])), false);
      let k = 0;
      while (k < idx.length && ++idx[k] === sizes[k]) idx[k++] = 0;
      if (k === idx.length) break;
    }
  }
  for (const r of L.sums?.[arg]?.rows || []) {
    const keys = new Set(L.fields.map(f => f.key));
    [...(r.parts || []), ...(r.items || []), ...(r.total ? [r.total] : [])].forEach(([k]) => assert.ok(keys.has(k), `sums key ${k}`));
  }
}

test('no field is ever pre-filled with a value', () => {
  for (const L of LABS) for (const f of L.fields) assert.equal(f.value, undefined, f.key);
});

test('lab 6: nominal worked example', () => {
  const c = lab6.calcs.p1;
  near(step(c, 'p1R23c'), 4700 * 5600 / 10300);
  near(step(c, 'p1RTc'), 2200 + 4700 * 5600 / 10300 + 10000);
  near(step(lab6.calcs.p2, 'p2RTc'), 6900 * 15600 / 22500);
});

test('lab 7: balance and wye-delta', () => {
  near(step(lab7.calcs.bal, 'R6bal'), 10000);
  near(step(lab7.calcs.wye, 'tRBE'), 1119.46, 1e-4);
  near(step(lab7.calcs.wye, 'tRT'), 2339.46, 1e-4);
});

test('lab 9: time constant and the 1.6 kHz theory', () => {
  near(step(lab9.calcs.tau, 'tau'), 1e-4);
  near(step(lab9.calcs.th, 'V2pp'), 3.5257, 1e-3);
  near(step(lab9.calcs.th, 'th'), -45.15, 1e-3);
});

test('colour code: every kit resistor round-trips, and the sheet example decodes', () => {
  for (const r of KIT) near(decode(codeOf(r)).R, r, 1e-9);
  const d = decode(['org', 'blu', 'red', 'gld']);
  near(d.R, 3600); near(d.min, 3420); near(d.max, 3780);
  near(decode(['brn', 'blk', 'blk', 'brn', 'brn']).R, 1000);
  assert.deepEqual(codeOf(4700), ['ylw', 'vlt', 'red', 'gld']);
  assert.deepEqual(codeOf(820), ['gry', 'red', 'brn', 'gld']);
});

const fakeNb = vals => ({ num: k => (k in vals ? vals[k] : null) });

test('lab 1: the sheet example and the row checks', () => {
  const c = lab1.rowcalcs.res.make(0);
  const st = c.steps(nom(c), true);
  near(st[0].r, 5320); near(st[1].r, 5880); near(st[2].r, (0.09 / 5.6) * 100);   // 1.61 %
  const nb = fakeNb({ R1: 3600, t1: 5, m1: 3550 });
  near(lab1.checks.mn1(nb), 3420); near(lab1.checks.mx1(nb), 3780); near(lab1.checks.d1(nb), (50 / 3600) * 100);
});

test('lab 2: drops from node readings, whatever the reference', () => {
  near(lab2.checks.dAB(fakeNb({ dA: 12, dB: 10.4 })), 1.6);
  near(lab2.checks.dCD(fakeNb({ dC: 7.1 })), 7.1);                // D is the reference: 0 V
  near(lab2.checks.cCD(fakeNb({ cD: -7.1 })), 7.1);               // C is the reference
  near(lab2.checks.aAB(fakeNb({ aB: -1.56 })), 1.56);             // A is the reference
  const st = lab2.calcs.expect.steps(nom(lab2.calcs.expect), true);
  near(st[1].r, 12 / 1690); near(st[4].r, 12000 / 1690);
});

test('lab 3: smallest safe resistor and Ohm’s law rows', () => {
  near(step(lab3.calcs.pmin, 'Rp'), 900);
  near(lab3.checks.amn(), 950); near(lab3.checks.dmx(), 10500);
  const nb = fakeNb({ bV4: 4, bI4: 0.0015, bRm: 2650 });
  near(lab3.checks.bR4(nb), 4 / 0.0015);
  near(lab3.checks.bD4(nb), (Math.abs(4 / 0.0015 - 2650) / 2650) * 100);
});

test('lab 4: series circuit, divider rule', () => {
  const c = lab4.calcs.vdr;
  near(step(c, 'RT'), 1510);
  near(step(c, 'V1'), 12 * 220 / 1510); near(step(c, 'V2'), 12 * 470 / 1510); near(step(c, 'V3'), 12 * 820 / 1510);
  near(step(c, 'V1') + step(c, 'V2') + step(c, 'V3'), 12);
  near(lab4.checks.I2c(fakeNb({ V2m: 3.7, R2m: 468 })), 3.7 / 468);
});

test('lab 5: parallel circuit, KCL and the current divider', () => {
  const st = lab5.calcs.rt.steps(nom(lab5.calcs.rt), true);
  near(st[1].r, 3300 * 4700 / 8000); near(st[3].r, 1 / (1 / 3300 + 1 / 4700 + 1 / 6800 + 1 / 10000));
  const br = lab5.calcs.br.steps(nom(lab5.calcs.br), true);
  near(br[3].r, 1.2e-3); near(br[4].r, 12 / st[3].r);
  const cdf = lab5.calcs.cdf.steps(nom(lab5.calcs.cdf), true);
  near(cdf[4].r, 12 / st[3].r);
  near(lab5.checks.J1c(fakeNb({ RT4m: 1300, IT4m: 0.0092, R1m: 3280 })), (1300 / 3280) * 0.0092);
});
