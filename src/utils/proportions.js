/**
 * Short, easy-to-judge ratio labels for the on-screen construction: "¾R", "1¼E", "⅔R+", "⅓−".
 * A trailing + / − means "a little over / under" (more than 5% off the nearest easy value).
 */

const FRACTIONS = [
  [0, ''],
  [1 / 4, '¼'],
  [1 / 3, '⅓'],
  [1 / 2, '½'],
  [2 / 3, '⅔'],
  [3 / 4, '¾']
];

/** Nearest easy value, e.g. 0.74 → { value: 0.75, label: '¾' }, 1.27 → { value: 1.25, label: '1¼' }. */
function nearest(x) {
  let best = null;
  const whole = Math.floor(x);
  for (const w of [whole - 1, whole, whole + 1]) {
    if (w < 0) continue;
    for (const [f, sym] of FRACTIONS) {
      const value = w + f;
      if (value <= 0) continue;
      if (!best || Math.abs(x - value) < Math.abs(x - best.value)) {
        best = { value, label: w === 0 ? sym : `${w}${sym}` };
      }
    }
  }
  return best;
}

/** Nearest easy value with its unit, then + / − when it's a little over / under. */
export function approxFraction(x, unit = '') {
  const { value, label } = nearest(Math.max(x, 0.01));
  if (Math.abs(x - value) / value <= 0.05) return `${label}${unit}`;
  return `${label}${unit}${x > value ? '+' : '−'}`;
}
