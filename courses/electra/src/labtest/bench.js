// bench.js - bench routines for the practical test: checklists and a troubleshooting tree.
// Written for this app from the EMNG1001 lab sheets (Labs 0-8), the lab policies and the evaluation form.

export const SAFETY = [
  'Follow your instructor’s directions. Use only the college’s kit and equipment.',
  'Switch off or disconnect the power before you measure resistance or change the circuit.',
  'Check the polarity of electrolytic capacitors and LEDs before you apply power.',
  'Don’t use damaged cords or mains-powered equipment. Don’t go beyond the settings you were given.',
  'If anything gets hot or smells, switch off first, then look for the short.',
];

/** Checklists: { id, title, kicker, icon, items: [{ id, t, why? }] } */
export const LISTS = [
  {
    id: 'setup', title: 'Supply and build', kicker: 'Before power', items: [
      { id: 's1', t: 'Read the whole task card once. Circle what you must <b>predict</b>, <b>measure</b> and <b>show</b>.' },
      { id: 's2', t: 'Identify every resistor (bands, then a quick ohmmeter check). Write the values on your sheet.' },
      { id: 's3', t: 'Work out R<sub>T</sub> and I<sub>T</sub> by hand <i>before</i> building. Now you know which ranges to use.' },
      { id: 's4', t: 'Build with the supply <b>off</b>. Each junction is one 5-hole strip; two leads of one part never share a strip.', why: 'A part with both leads in one strip is shorted out.' },
      { id: 's5', t: 'Trace the build against the drawing, part by part, with your finger.' },
      { id: 's6', t: 'Supply: right output port, current limit turned up enough, voltage set with the leads <b>disconnected</b>.', why: 'The lab evaluation marks you down for the wrong port or a current limit that stops the voltage rising.' },
      { id: 's7', t: 'Output off. Red lead to +, black to −. Electrolytic + and LED long leg towards +.' },
      { id: 's8', t: 'Power on. Measure V<sub>s</sub> at the board (not the supply’s display) and use that number.' },
    ],
  },
  {
    id: 'volt', title: 'Voltmeter', kicker: 'DMM on V', items: [
      { id: 'v1', t: 'Black lead in <b>COM</b>, red lead in <b>V/Ω</b>.' },
      { id: 'v2', t: 'Dial on <b>DC V</b>, a range above what you expect (20 V for a 12 V circuit).' },
      { id: 'v3', t: 'Probes <b>across</b> the part (in parallel). No rewiring needed.' },
      { id: 'v4', t: 'Red on the end nearer +. A minus sign means the leads are the other way round; the size is still right.' },
      { id: 'v5', t: 'For node voltages, keep the black lead on the reference (ground) node.' },
    ],
  },
  {
    id: 'amp', title: 'Ammeter', kicker: 'DMM on mA', items: [
      { id: 'a1', t: 'Power <b>off</b> before you touch the wiring.' },
      { id: 'a2', t: '<b>Move the red lead</b> to the <b>mA</b> jack. Dial on DC 20 mA (200 mA if you expect more).' },
      { id: 'a3', t: 'Open the circuit where you want the current, and let the meter close the gap: <b>in series</b>.' },
      { id: 'a4', t: 'Red towards +. Power on, read, power off.' },
      { id: 'a5', t: 'Put the link back, and the red lead back in <b>V/Ω</b> straight away.', why: 'A meter left on mA and put across a part is a short circuit: the fuse goes.' },
    ],
  },
  {
    id: 'ohm', title: 'Ohmmeter', kicker: 'DMM on Ω', items: [
      { id: 'o1', t: 'Supply <b>disconnected</b> from the circuit (not just set to 0 V).', why: 'The ohmmeter sends its own small current. Any other source spoils the reading.' },
      { id: 'o2', t: 'One resistor: take it out, or lift one lead, so no other path is in parallel.' },
      { id: 'o3', t: 'Don’t hold both ends with your fingers: your body is a parallel path, worst on big values.' },
      { id: 'o4', t: 'Range above the value (20 kΩ for 4.7 kΩ). “1” or OL on the left means go up a range.' },
      { id: 'o5', t: '% difference from the nominal value; inside the tolerance (gold ±5%) means in spec.' },
    ],
  },
  {
    id: 'cap', title: 'Capacitors and LEDs', kicker: 'Lab 8', items: [
      { id: 'c1', t: 'Discharge the capacitor first: power off, short its leads for a moment.' },
      { id: 'c2', t: 'Electrolytic: + lead to the higher voltage. Reversed, it can overheat and fail.' },
      { id: 'c3', t: 'Ohmmeter test: + to +. A good one starts low and climbs towards OL. Stuck near 0 = shorted; OL at once on a big one = open.' },
      { id: 'c4', t: 'LED: long leg (anode) towards +, always with a series resistor.' },
    ],
  },
];

export const ORDER = [
  ['Read and plan', '2 min. What do they want to see?'],
  ['Identify parts', 'Bands → values, written down. Spot-check with the ohmmeter.'],
  ['Predict', 'R<sub>T</sub>, I<sub>T</sub>, then the rest. Rough numbers first, tidy later.'],
  ['Build and check', 'Power off. Trace it against the drawing.'],
  ['Resistances', 'Before power: R<sub>T</sub> and any sub-network with the ohmmeter.'],
  ['Power and V<sub>s</sub>', 'Set the supply, connect, measure V<sub>s</sub> at the board.'],
  ['Voltages', 'All of them now: no rewiring needed.'],
  ['Currents last', 'Each one means breaking the circuit. Red lead back afterwards.'],
  ['Check', 'KVL and KCL sums, % differences. Anything over ~5%: look again.'],
  ['Present', 'Table with units, sums shown, ready for questions.'],
];

export const PRESENT = [
  'One neat table: quantity · predicted · measured · % difference. Units on every number.',
  'Show the KVL sum (drops add to V<sub>s</sub>) and the KCL sum (branches add to I<sub>T</sub>) with your own readings.',
  'Explain any gap over about 5%: resistor tolerance, the supply not exactly at the set value, rounding, meter range or a loose contact.',
  'Keep the circuit built. Be ready to repeat one measurement in front of the instructor.',
  'Expect a spoken question or two about why: why the ammeter is in series, why power is off for Ω, why R<sub>T</sub> went down.',
];

/** Troubleshooting tree. A node is { q, yes, no } or { fix }. Start nodes are listed in SYMPTOMS. */
export const TREE = {
  noI_supply: { q: 'Does the voltmeter show the right V<sub>s</sub> at the board?', yes: 'noI_meter', no: 'fix_supply' },
  noI_meter: { q: 'Is the red lead in the mA jack, the dial on DC mA, and the meter in series (in the gap)?', yes: 'noI_open', no: 'fix_meterjack' },
  noI_open: { q: 'In a series path: is there one part with (almost) the whole supply voltage across it?', yes: 'fix_open', no: 'fix_fuse' },
  fix_supply: { fix: 'The supply isn’t reaching the circuit. Check the output is on, you used the right output port, the current limit isn’t at zero, and the leads sit in the right breadboard rows.' },
  fix_meterjack: { fix: 'Set it up as an ammeter: power off, red lead to mA, dial to DC mA, open the circuit and put the meter in the gap.' },
  fix_open: { fix: 'That part is the <b>open</b>: a broken link, a lead not pushed into its hole, or the wrong row. An open circuit takes the whole voltage and passes no current.' },
  fix_fuse: { fix: 'If the circuit looks fine and voltages are normal, the meter’s mA fuse may be blown (often from putting the ammeter across something). Tell the instructor and use another meter.' },

  zeroV_all: { q: 'Do the other parts in the circuit show a voltage?', yes: 'fix_short', no: 'zeroV_dial' },
  zeroV_dial: { q: 'Is the dial on DC V and the red lead in V/Ω?', yes: 'fix_nocurrent', no: 'fix_vdial' },
  fix_short: { fix: 'This part is <b>shorted</b>: both its leads in the same 5-hole strip, or a jumper across it. A short has no voltage across it.' },
  fix_vdial: { fix: 'Wrong setting: DC V (not AC, not mV) and the red lead in V/Ω.' },
  fix_nocurrent: { fix: 'No current is flowing anywhere: follow the “ammeter reads 0” path, starting with V<sub>s</sub> at the board.' },

  ol_which: { q: 'Are you measuring resistance?', yes: 'ol_range', no: 'fix_vrange' },
  ol_range: { q: 'Is the range already above the value you expect?', yes: 'fix_olopen', no: 'fix_olup' },
  fix_olup: { fix: 'Over range: turn up to the next range (for 33 kΩ use 200 kΩ, not 20 kΩ).' },
  fix_olopen: { fix: 'The meter sees an open: the resistor isn’t in the path, a lead is loose, or it’s far bigger than you think (re-read the bands: 4.7 kΩ vs 470 kΩ is a band colour away). A charging capacitor also ends at OL, which is normal.' },
  fix_vrange: { fix: 'The value is bigger than the range: go up one range. If you have no idea, start on the highest and come down.' },

  neg: { fix: 'The leads are the other way round: red is on the lower-potential point. The size is right. Swap the leads, or record the minus sign if the task asks for that direction (like V<sub>CD</sub>).' },

  off_bands: { q: 'Is the reading about 10× (or 1/10) of what you predicted?', yes: 'fix_band', no: 'off_vs' },
  off_vs: { q: 'Did you use the V<sub>s</sub> measured at the board in your prediction?', yes: 'off_ohm', no: 'fix_vs' },
  off_ohm: { q: 'Was it a resistance measured with power on, or still in the circuit?', yes: 'fix_ohmpower', no: 'fix_tol' },
  fix_band: { fix: 'A multiplier band or prefix mix-up: red (×100) vs orange (×1000), or mA vs A, kΩ vs Ω. Re-read the bands and the dial.' },
  fix_vs: { fix: 'Redo the prediction with the real V<sub>s</sub>. 11.8 V instead of 12 V is already a 1.7% difference.' },
  fix_ohmpower: { fix: 'Power off and take the part out (or lift one lead). Parallel paths and the supply spoil an ohmmeter reading.' },
  fix_tol: { fix: 'A few % is normal: ±5% resistors, rounding, meter accuracy. Over about 10%: check for a wrong resistor, a loose contact, or a wrong row on the breadboard.' },

  hot: { fix: '<b>Switch off now.</b> Then look for a short across the supply (often an ammeter connected across it), a very small resistor across the supply (over ¼ W), or a reversed electrolytic.' },
  cc_light: { fix: 'The supply is current-limiting. Turn the output off and look for a short first. If there’s none, raise the current limit a little and set the voltage again.' },
  led: { q: 'Is the long leg (anode) towards + and the flat side (cathode) towards −?', yes: 'fix_led2', no: 'fix_led1' },
  fix_led1: { fix: 'Turn the LED round. A reversed LED doesn’t light (and usually isn’t damaged in these circuits).' },
  fix_led2: { fix: 'Check it has a current path and a series resistor, and that the supply is on. In an RC circuit an LED only flashes while the capacitor charges or discharges.' },
};

export const SYMPTOMS = [
  ['noI_supply', 'Ammeter reads 0'],
  ['zeroV_all', 'Voltmeter reads 0 across a part'],
  ['ol_which', '“1” or OL on the display'],
  ['neg', 'Reading has a minus sign'],
  ['off_bands', 'Reading is far from my prediction'],
  ['cc_light', 'Supply won’t reach the voltage'],
  ['led', 'LED doesn’t light'],
  ['hot', 'Something is hot or smells'],
];
