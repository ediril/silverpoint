/**
 * Turns the fitted Loomis construction into a drawing recipe in plain fractions
 * ("¾ of the radius below the brow", "just over ⅓ of the way from brow to nose"),
 * each step measured against something already on the paper.
 *
 * Distances are the head's true proportions (along the head's own axes), like Loomis's rules.
 */
import { SIDE_X, getLoomisLevels } from './loomis';

const FRACTIONS = [
  [0, ''],
  [1 / 4, '¼'],
  [1 / 3, '⅓'],
  [1 / 2, '½'],
  [2 / 3, '⅔'],
  [3 / 4, '¾']
];
const HALVES = [
  [0, ''],
  [1 / 2, '½']
];

/** Nearest easy-to-judge value, e.g. 0.74 → { value: 0.75, label: '¾' }, 1.27 → '1¼'. */
function nearest(x, fractions) {
  let best = null;
  const whole = Math.floor(x);
  for (const w of [whole - 1, whole, whole + 1]) {
    if (w < 0) continue;
    for (const [f, sym] of fractions) {
      const value = w + f;
      if (value <= 0) continue;
      if (!best || Math.abs(x - value) < Math.abs(x - best.value)) {
        best = { value, label: w === 0 ? sym : `${w}${sym}` };
      }
    }
  }
  return best;
}

/** How far off the nearest easy value is: '' (close enough), 'just', or 'a bit'. */
function closeness(x, value) {
  const rel = Math.abs(x - value) / value;
  if (rel <= 0.05) return '';
  return rel <= 0.12 ? 'just' : 'a bit';
}

/** "⅓", "just over ⅓", "a bit under ⅔" */
function amount(x, fractions = FRACTIONS) {
  const { value, label } = nearest(x, fractions);
  const q = closeness(x, value);
  return q ? `${q} ${x > value ? 'over' : 'under'} ${label}` : label;
}

/**
 * Compares a length to a reference length that's already drawn:
 * "same as brow → nose", "just longer than …", "¾ of …", "1¼ × …"
 */
function compare(ratio, reference, [more, less] = ['longer', 'shorter']) {
  const { value, label } = nearest(ratio, FRACTIONS);
  const q = closeness(ratio, value);
  if (value === 1) {
    return q ? `${q} ${ratio > 1 ? more : less} than ${reference}` : `same as ${reference}`;
  }
  const prefix = q ? `${q} ${ratio > value ? 'over' : 'under'} ` : '';
  return ratio < 1 ? `${prefix}${label} of ${reference}` : `${prefix}${label} × ${reference}`;
}

/** "1 eye width", "just over 1¼ eye widths" */
function eyeWidths(ratio) {
  const text = amount(ratio);
  return `${text} eye width${text === '1' ? '' : 's'}`;
}

/**
 * Recipe lines for the construction up to `step`.
 * @returns {{ label: string, text: string }[]}
 */
export function getProportionRecipe(params, step) {
  const { noseY, lower } = getLoomisLevels(params);
  const lines = [{ label: 'Ball', text: 'any size: its radius is your unit' }];

  if (step >= 2) {
    lines.push({ label: 'Brow', text: 'through the center of the ball' });
    lines.push({ label: 'Sides', text: `side planes ${amount(SIDE_X)} of the radius out from the center` });
  }

  if (step >= 3) {
    lines.push({ label: 'Nose', text: `${amount(noseY)} of the radius below the brow` });
    lines.push({ label: 'Chin', text: `below the nose: ${compare(lower / noseY, 'brow → nose')}` });
  }

  if (step >= 4) {
    const { eyeLevel, eyeInner, eyeOuter, noseHalfW, mouthLevel, mouthHalfW } = params;
    const eyeW = eyeOuter - eyeInner;
    const pupil = (eyeInner + eyeOuter) / 2;
    lines.push({ label: 'Eyes', text: `${amount(eyeLevel)} of the way from brow to nose` });
    lines.push({
      label: 'Eye width',
      text: `face (side to side) is ${amount((2 * SIDE_X) / eyeW, HALVES)} eyes wide; ` +
        `gap between eyes: ${eyeWidths((2 * eyeInner) / eyeW)}`
    });
    lines.push({
      label: 'Nose width',
      text: compare(noseHalfW / eyeInner, 'the gap between the eyes', ['wider', 'narrower'])
    });
    lines.push({ label: 'Mouth', text: `${amount(mouthLevel)} of the way from nose to chin` });
    lines.push({
      label: 'Mouth width',
      text: compare(mouthHalfW / pupil, 'pupil to pupil', ['wider', 'narrower'])
    });
  }

  return lines;
}

/** Note shown when the head is nodded enough that vertical distances look shorter on paper. */
export function getForeshorteningNote(params) {
  return Math.abs(params.pitch) > (15 * Math.PI) / 180
    ? 'The head is nodded, so up-down distances look shorter on paper than these.'
    : null;
}
