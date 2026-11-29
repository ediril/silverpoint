/**
 * Short ratio labels for the on-screen construction: "1⅛", "⅓", "E", "1¼E".
 * Rounded to the nearest third, quarter or eighth.
 */

const FRACTIONS = [
  [0, ''],
  [1 / 8, '⅛'],
  [1 / 4, '¼'],
  [1 / 3, '⅓'],
  [3 / 8, '⅜'],
  [1 / 2, '½'],
  [5 / 8, '⅝'],
  [2 / 3, '⅔'],
  [3 / 4, '¾'],
  [7 / 8, '⅞']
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

/** Nearest easy value with its unit. */
export function approxFraction(x, unit = '') {
  const { label } = nearest(Math.max(x, 0.01));
  return label === '1' && unit ? unit : `${label}${unit}`; // "E", not "1E"
}
