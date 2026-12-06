// ckt.js - the circuit formulas for Test 2 (Units 9-14): RC and RL transients, AC basics, reactance,
// series and parallel RC / RL / RLC, the power triangle, wye-delta and 3-phase.
// Pure functions in SI units (ohms, farads, henrys, seconds, hertz, volts, amps). Angles in degrees.
import { DEG } from './cx.js';

const TAU = 2 * Math.PI;

/* ------------------------------------------------------------ reactance */
export const xc = (f, C) => 1 / (TAU * f * C);
export const xl = (f, L) => TAU * f * L;
export const cFromXc = (f, Xc) => 1 / (TAU * f * Xc);
export const lFromXl = (f, Xl) => Xl / (TAU * f);

/* ------------------------------------------------------------ combining parts */
export const sum = list => list.reduce((s, v) => s + v, 0);
export const recip = list => 1 / list.reduce((s, v) => s + 1 / v, 0);
/** Capacitors: parallel add, series use reciprocals (the opposite of resistors). */
export const capSeries = recip;
export const capParallel = sum;
/** Inductors (and reactances of the same kind) combine like resistors. */
export const indSeries = sum;
export const indParallel = recip;

/* ------------------------------------------------------------ DC transients */
export const tauRC = (R, C) => R * C;
export const tauRL = (L, R) => L / R;
/** Capacitor charging from 0 V toward E. */
export const vcCharge = (E, t, tau) => E * (1 - Math.exp(-t / tau));
/** Charging current (also the resistor's current): starts at E/R and dies away. */
export const icCharge = (E, R, t, tau) => (E / R) * Math.exp(-t / tau);
/** Capacitor discharging from V0 through a resistor. */
export const vcDischarge = (V0, t, tau) => V0 * Math.exp(-t / tau);
/** Inductor current building toward Imax = E/R. */
export const ilRise = (Imax, t, tau) => Imax * (1 - Math.exp(-t / tau));
/** Inductor voltage when energising: starts at E and dies away. */
export const vlRise = (E, t, tau) => E * Math.exp(-t / tau);
/** Inductor current decaying from I0. */
export const ilDecay = (I0, t, tau) => I0 * Math.exp(-t / tau);
/** The table every slide shows: % of the final value after n time constants (charging / building). */
export const pctRise = n => 100 * (1 - Math.exp(-n));
export const pctFall = n => 100 * Math.exp(-n);

/* ------------------------------------------------------------ AC basics */
export const RMS = Math.SQRT1_2;        // 0.707
export const AVG = 2 / Math.PI;          // 0.637 (average of one half cycle)
export const rmsFromPeak = Vp => Vp * RMS;
export const peakFromRms = Vr => Vr / RMS;
export const avgFromPeak = Vp => Vp * AVG;
export const period = f => 1 / f;
export const omega = f => TAU * f;
export const inst = (Vp, thDeg) => Vp * Math.sin(thDeg / DEG);
export const phaseFromTime = (t, T) => (360 * t) / T;

/* ------------------------------------------------------------ series circuits */
/**
 * Series R with a net reactance X (X > 0 inductive, X < 0 capacitive).
 * Returns Z, theta (signed: + voltage leads, − voltage lags), I, ER, EX, P, Q (= I²|X|), S, PF.
 */
export function seriesRX(E, R, X) {
  const Z = Math.hypot(R, X);
  const th = Math.atan2(X, R) * DEG;
  const I = E / Z;
  return { Z, th, I, ER: I * R, EX: I * Math.abs(X), P: I * I * R, Q: I * I * Math.abs(X), S: E * I, PF: R / Z };
}
/** Series R, L, C: net reactance XL − XC decides the nature. */
export function seriesRLC(E, R, XL, XC) {
  const X = XL - XC;
  const r = seriesRX(E, R, X);
  return { ...r, X, EL: r.I * XL, EC: r.I * XC, nature: X > 0 ? 'inductive' : X < 0 ? 'capacitive' : 'resistive (resonance)' };
}

/* ------------------------------------------------------------ parallel circuits */
/**
 * Parallel R with reactive branches. XL / XC may be null (branch missing).
 * IT = √(IR² + (IC − IL)²); theta is the angle of the total current to the voltage
 * (+ current leads = capacitive, − current lags = inductive). Z = E / IT.
 */
export function parallelRLC(E, R, XL = null, XC = null) {
  const IR = E / R, IL = XL ? E / XL : 0, IC = XC ? E / XC : 0;
  const IX = IC - IL;
  const IT = Math.hypot(IR, IX);
  const th = Math.atan2(IX, IR) * DEG;
  const Z = E / IT;
  return { IR, IL, IC, IX, IT, th, Z, P: E * IR, Q: E * Math.abs(IX), S: E * IT, PF: IR / IT };
}
export const parallelRC = (E, R, XC) => parallelRLC(E, R, null, XC);
export const parallelRL = (E, R, XL) => parallelRLC(E, R, XL, null);

/** Resonant frequency of an L and a C: where XL = XC. */
export const fRes = (L, C) => 1 / (TAU * Math.sqrt(L * C));

/* ------------------------------------------------------------ power triangle */
export function powerFromPQ(P, Q) {
  const S = Math.hypot(P, Q);
  return { S, PF: P / S, th: Math.atan2(Q, P) * DEG };
}

/* ------------------------------------------------------------ wye-delta and 3-phase */
/** Delta (Ra between A-B, Rb between B-C, Rc between C-A) -> wye arms at A, B, C. */
export function deltaToWye(Rab, Rbc, Rca) {
  const s = Rab + Rbc + Rca;
  return { A: (Rab * Rca) / s, B: (Rab * Rbc) / s, C: (Rbc * Rca) / s };
}
/** Wye arms at A, B, C -> delta sides. */
export function wyeToDelta(A, B, Cc) {
  const p = A * B + B * Cc + Cc * A;
  return { AB: p / Cc, BC: p / A, CA: p / B };
}
export const lineFromPhase = Vph => Vph * Math.sqrt(3);
export const phaseFromLine = VL => VL / Math.sqrt(3);
