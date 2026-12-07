// path.js - Single source of truth for the continuous EMNG1001 full-course study path (#/final).
// Sequence verified against Brightspace Class Lectures Notes (items 1-20) and Course Outline:
//   Units 1A-6 (early DC foundations) -> Unit 9 (Wye-Delta & 3-Phase) -> Unit 10 (RC on DC)
//   -> Unit 11 (RL on DC) -> Unit 12 (AC Basics) -> Complex Numbers (R <-> P) -> Reactance (12a/13)
//   -> Impedance (12a/13/14) -> Power Triangle (14a).
// Note: There are no separate Unit 7 or Unit 8 lecture slides in Brightspace (Weeks 7-9 in the
// course outline were Midterm, Intersession, and Multisim / Lab 6).

export const COURSE_PATH = [
  // ---- Part 1: Early-course foundations (existing #/lesson/* & #/practice/*) ----
  {
    id: 'unit1a',
    part: 'early',
    unitLabel: 'Unit 1A',
    title: 'Quantities & Units',
    shortTitle: '1A · Quantities & Units',
    icon: '📏',
    minutes: 8,
    blurb: 'Metric prefixes, scientific & engineering notation, significant figures.',
    lessonHash: '#/lesson/unit1a',
    labHash: '#/lesson/unit1a/do',
    practiceHash: '#/practice/unit1a',
    practiceLabel: 'Practice 1A',
  },
  {
    id: 'unit1b',
    part: 'early',
    unitLabel: 'Unit 1B',
    title: 'Resistors & Colour Codes',
    shortTitle: '1B · Resistors',
    icon: '🌈',
    minutes: 8,
    blurb: 'Resistance, 4-band colour codes, tolerance, wire resistance.',
    lessonHash: '#/lesson/unit1b',
    labHash: '#/lesson/unit1b/do',
    practiceHash: '#/practice/unit1b',
    practiceLabel: 'Practice 1B',
    labs: [{ n: 1, label: 'Lab 1: Resistance & Colour Code' }],
  },
  {
    id: 'unit1c',
    part: 'early',
    unitLabel: 'Unit 1C',
    title: 'Voltage & Current',
    shortTitle: '1C · Voltage & Current',
    icon: '⚡',
    minutes: 7,
    blurb: 'Electric charge, V = W/Q, I = Q/t, voltage sources.',
    lessonHash: '#/lesson/unit1c',
    labHash: '#/lesson/unit1c/do',
    practiceHash: '#/practice/unit1c',
    practiceLabel: 'Practice 1C',
    labs: [{ n: 2, label: 'Lab 2: Voltage Measurements' }],
  },
  {
    id: 'unit2a',
    part: 'early',
    unitLabel: 'Unit 2A',
    title: 'Basic Circuits & Meters',
    shortTitle: '2A · Basic Circuit',
    icon: '💡',
    minutes: 7,
    blurb: 'Open, closed, and short circuits; voltmeter, ammeter, ohmmeter.',
    lessonHash: '#/lesson/unit2a',
    labHash: '#/lesson/unit2a/do',
    practiceHash: '#/practice/unit2a',
    practiceLabel: 'Practice 2A',
    labs: [{ n: 2, label: 'Lab 2: Voltage Measurements' }],
  },
  {
    id: 'unit2b',
    part: 'early',
    unitLabel: 'Unit 2B',
    title: "Ohm's Law",
    shortTitle: "2B · Ohm's Law",
    icon: '🔺',
    minutes: 8,
    blurb: 'V = I × R, solving with mA and kΩ, linear I–V relationship.',
    lessonHash: '#/lesson/unit2b',
    labHash: '#/lesson/unit2b/do',
    practiceHash: '#/practice/unit2b',
    practiceLabel: 'Practice 2B',
    labs: [{ n: 3, label: "Lab 3: Current & Ohm's Law" }],
  },
  {
    id: 'unit3a',
    part: 'early',
    unitLabel: 'Unit 3A',
    title: 'Series Circuits & KVL',
    shortTitle: '3A · Series & KVL',
    icon: '🔗',
    minutes: 9,
    blurb: 'One path, total resistance, Kirchhoff’s Voltage Law, voltage divider.',
    lessonHash: '#/lesson/unit3a',
    labHash: '#/lesson/unit3a/do',
    practiceHash: '#/practice/unit3a',
    practiceLabel: 'Practice 3A',
    labs: [{ n: 4, label: 'Lab 4: Series Circuits & KVL' }],
  },
  {
    id: 'unit4a',
    part: 'early',
    unitLabel: 'Unit 4A',
    title: 'Energy & Power',
    shortTitle: '4A · Energy & Power',
    icon: '🔥',
    minutes: 7,
    blurb: 'P = VI = I²R = V²/R, watt ratings, energy in J and kWh.',
    lessonHash: '#/lesson/unit4a',
    labHash: '#/lesson/unit4a/do',
    practiceHash: '#/practice/unit4a',
    practiceLabel: 'Practice 4A',
  },
  {
    id: 'unit4b',
    part: 'early',
    unitLabel: 'Unit 4B',
    title: 'Atomic Theory & Conduction',
    shortTitle: '4B · Atomic Structure',
    icon: '⚛️',
    minutes: 6,
    blurb: 'Shells, valence electrons, conductors, insulators, semiconductors.',
    lessonHash: '#/lesson/unit4b',
    labHash: '#/lesson/unit4b/do',
    practiceHash: '#/practice/unit4b',
    practiceLabel: 'Practice 4B',
  },
  {
    id: 'unit5',
    part: 'early',
    unitLabel: 'Unit 5',
    title: 'Parallel Circuits & KCL',
    shortTitle: '5 · Parallel & KCL',
    icon: '🔀',
    minutes: 9,
    blurb: 'Branch voltages, reciprocals, Kirchhoff’s Current Law, current divider.',
    lessonHash: '#/lesson/unit5',
    labHash: '#/lesson/unit5/do',
    practiceHash: '#/practice/unit5',
    practiceLabel: 'Practice 5',
    labs: [{ n: 5, label: 'Lab 5: Parallel Circuits & KCL' }],
  },
  {
    id: 'unit6',
    part: 'early',
    unitLabel: 'Unit 6',
    title: 'Series–Parallel Circuits',
    shortTitle: '6 · Combination',
    icon: '🧩',
    minutes: 10,
    blurb: 'Redrawing combination circuits, step-by-step reduction, loading.',
    lessonHash: '#/lesson/unit6',
    labHash: '#/lesson/unit6/do',
    practiceHash: '#/practice/unit6',
    practiceLabel: 'Practice 6',
    labs: [{ n: 6, label: 'Lab 6: Combination Circuits' }],
  },

  // ---- Part 2: Later-course material (existing #/final/*) ----
  {
    id: 'threephase',
    part: 'later',
    unitLabel: 'Unit 9',
    title: 'Wye–Delta & 3-Phase',
    shortTitle: '9 · Wye–Delta & 3-Phase',
    icon: 'Y',
    minutes: 5,
    blurb: 'Δ ⇄ Y conversions and 208/120 V wye systems.',
    lessonHash: '#/final/threephase',
    practiceHash: '#/final/threephase/practice',
    practiceLabel: 'Practise Wye–Delta',
    prereqs: ['unit6'],
    labs: [{ n: 7, label: 'Lab 7: Multisim & Wye–Delta Networks' }],
  },
  {
    id: 'rc',
    part: 'later',
    unitLabel: 'Unit 10',
    title: 'Capacitors & RC on DC',
    shortTitle: '10 · RC on DC',
    icon: '⊣⊢',
    minutes: 8,
    blurb: 'τ = RC, 5τ, 63.2% / 36.8% points, charging & discharging.',
    lessonHash: '#/final/rc',
    practiceHash: '#/final/rc/practice',
    practiceLabel: 'Practise RC on DC',
    prereqs: ['unit1a', 'unit3a', 'unit5'],
    labs: [
      { n: 8, label: 'Lab 8: RC Circuits' },
      { n: 9, label: 'Lab 9: Response of RC Circuits' },
    ],
  },
  {
    id: 'rl',
    part: 'later',
    unitLabel: 'Unit 11',
    title: 'Inductors & RL on DC',
    shortTitle: '11 · RL on DC',
    icon: '⌇',
    minutes: 6,
    blurb: 'τ = L/R, storage & decay curves, coil Q factor.',
    lessonHash: '#/final/rl',
    practiceHash: '#/final/rl/practice',
    practiceLabel: 'Practise RL on DC',
    prereqs: ['unit2b', 'unit3a'],
  },
  {
    id: 'ac',
    part: 'later',
    acStart: true,
    unitLabel: 'Unit 12',
    title: 'AC Basics',
    shortTitle: '12 · AC Basics',
    icon: '∿',
    minutes: 6,
    blurb: 'Peak, peak-to-peak, rms, average, period, frequency, phase & phasors.',
    lessonHash: '#/final/ac',
    practiceHash: '#/final/ac/practice',
    practiceLabel: 'Practise AC Basics',
    prereqs: ['unit1a'],
  },
  {
    id: 'complex',
    part: 'later',
    unitLabel: 'AC Tool',
    title: 'Complex Numbers: R ⇄ P',
    shortTitle: 'Complex Numbers (R ⇄ P)',
    icon: '⟂',
    minutes: 15,
    blurb: 'Rectangular ⇄ polar conversions in all 4 quadrants + phasor operations.',
    lessonHash: '#/final/complex',
    practiceHash: '#/final/complex/drill',
    practiceLabel: 'Start R ⇄ P drill',
    prereqs: ['ac'],
  },
  {
    id: 'reactance',
    part: 'later',
    unitLabel: 'Units 12a–13',
    title: 'Reactance · ELI the ICE Man',
    shortTitle: '12a–13 · Reactance',
    icon: '⏚',
    minutes: 6,
    blurb: 'XL = 2πfL, XC = 1/(2πfC), phase lead/lag in pure L and C.',
    lessonHash: '#/final/reactance',
    practiceHash: '#/final/reactance/practice',
    practiceLabel: 'Practise Reactance',
    prereqs: ['unit2b', 'ac'],
  },
  {
    id: 'impedance',
    part: 'later',
    unitLabel: 'Units 12a–14',
    title: 'AC Impedance & Phase (RC, RL, RLC)',
    shortTitle: '12a–14 · Impedance',
    icon: 'Z',
    minutes: 12,
    blurb: 'Series & parallel RC, RL, RLC impedance, phase angle, resonance.',
    lessonHash: '#/final/impedance',
    practiceHash: '#/final/impedance/practice',
    practiceLabel: 'Practise Impedance',
    prereqs: ['unit2b', 'unit3a', 'unit5', 'complex'],
  },
  {
    id: 'power',
    part: 'later',
    unitLabel: 'Unit 14a',
    title: 'The Power Triangle (P, Q, S, PF)',
    shortTitle: '14a · Power Triangle',
    icon: '△',
    minutes: 7,
    blurb: 'True (W), reactive (VAR), apparent (VA) power, and power factor.',
    lessonHash: '#/final/power',
    practiceHash: '#/final/power/practice',
    practiceLabel: 'Practise Power Triangle',
    prereqs: ['unit4a', 'impedance'],
  },
];

export const PATH_BY_ID = Object.fromEntries(COURSE_PATH.map(item => [item.id, item]));

export function pathIndex(id) {
  return COURSE_PATH.findIndex(item => item.id === id);
}

export function pathNeighbors(id) {
  const index = pathIndex(id);
  if (index < 0) return null;
  return {
    prev: index > 0 ? COURSE_PATH[index - 1] : null,
    cur: COURSE_PATH[index],
    next: index < COURSE_PATH.length - 1 ? COURSE_PATH[index + 1] : null,
    index,
    total: COURSE_PATH.length,
  };
}

/** Map any study-path hash back to a human-readable label for "Resume where I left off". */
export function labelForPathHash(hash) {
  if (!hash || typeof hash !== 'string') return null;
  const [, kind, arg, sub] = hash.split('/');
  if (kind === 'lesson' && PATH_BY_ID[arg]) {
    const it = PATH_BY_ID[arg];
    return `${it.unitLabel}: ${it.title}${sub === 'do' ? ' (Interactive lab)' : ''}`;
  }
  if (kind === 'practice' && PATH_BY_ID[arg]) {
    const it = PATH_BY_ID[arg];
    return `${it.unitLabel} practice`;
  }
  if (kind === 'final') {
    if (arg === 'mock') return 'Later-topics practice';
    if (arg === 'full-practice') return 'Full-course practice';
    if (arg === 'formulas') return 'Formula summary';
    if (arg === 'complex' && sub === 'drill') return 'Complex numbers R ⇄ P drill';
    if (PATH_BY_ID[arg]) {
      const it = PATH_BY_ID[arg];
      return sub === 'practice' ? `${it.title} practice` : `${it.unitLabel}: ${it.title}`;
    }
  }
  return null;
}

/** Display names for both early and later topics (used by Full-course practice & results). */
export const ALL_TOPIC_NAMES = Object.fromEntries(
  COURSE_PATH.map(item => [item.id, item.part === 'early' ? `${item.unitLabel}: ${item.title}` : item.title])
);
