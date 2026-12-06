// blocks.js - the three looks every problem uses, as in the Metrology course: Problem (accent rail),
// Steps (numbered, always open) and Answer (amber).
const inputOf = (drill, spec) => (typeof drill.input === 'function' ? drill.input(spec) : drill.input);
export { inputOf };

export function problemHtml(drill, spec, { tag = 'Problem', extra = '', shown = false } = {}) {
  const given = drill.given?.(spec) || '';
  const visual = drill.visual && (drill.visualFirst || (shown && !drill.visualOnAnswer)) ? `<div class="nl-wrap">${drill.visual(spec)}</div>` : '';
  return `<section class="blk blk-problem"><div class="blk-tag">${tag}</div>
    <p class="q">${drill.question(spec)}</p>
    ${given ? `<div class="given">${given}</div>` : ''}${visual}${extra}</section>`;
}

export const stepsHtml = (drill, spec) =>
  `<section class="blk blk-steps"><div class="blk-tag">Steps</div><ol class="steps">${drill.steps(spec).map(s => `<li>${s}</li>`).join('')}</ol></section>`;

export function answerHtml(drill, spec, tag = 'Answer') {
  const vis = drill.visual && drill.visualOnAnswer ? `<div class="nl-wrap on-answer">${drill.visual(spec)}</div>` : '';
  return `<section class="blk blk-answer"><div class="ans-row"><span class="blk-tag">${tag}</span><span class="ans">${drill.answer(spec)}</span></div>${vis}</section>`;
}

export const workedHtml = (drill, spec) =>
  `<div class="worked">${problemHtml(drill, spec, { tag: 'Worked example', shown: true })}${stepsHtml(drill, spec)}${answerHtml(drill, spec)}</div>`;
