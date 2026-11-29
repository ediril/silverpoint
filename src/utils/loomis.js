import { approxFraction } from './proportions';

/**
 * Loomis head construction.
 *
 * The head is modelled in a local 3D frame where the cranial ball has radius 1:
 *   x → the head's right (viewer's right when facing front), y → down, z → toward the viewer.
 * Pose = yaw (turn), pitch (nod, positive = looking up), roll (tilt in the picture plane).
 * Everything is projected orthographically onto the image: image = center + radius * rotate(p).xy
 *
 * Proportions:
 *   - the sides of the ball are sliced off by planes at x = ±SIDE_X; the cut circle has radius UNIT
 *   - brow line = ball equator; the ideal hairline / nose line are the top / bottom of the side circle,
 *     so in the ideal head hairline→brow = brow→nose = nose→chin = UNIT
 *   - real faces differ: brow→nose = UNIT * noseRatio and nose→chin = UNIT * chinRatio are fitted
 *     to the subject with handles. The hairline stays an (ideal) dashed guide, since it's hair, not bone.
 *   - features (mirrored left/right) are fitted too: eye line height and eye corners, nose width,
 *     mouth line height and mouth corners. Defaults follow the "five eyes" rule.
 */

export const SIDE_X = 0.74;
export const UNIT = Math.sqrt(1 - SIDE_X * SIDE_X);
const EYE_W = (2 * SIDE_X) / 5; // "five eyes" across the face
const CHIN_Z = 0.85;
const CHIN_HALF_W = 0.28;
const IDEAL_EPS = 0.02;

/**
 * Ideal feature placement. Levels are fractions (eyes: of brow→nose, mouth: of nose→chin);
 * widths are half-distances from the center line in ball radii.
 */
export const IDEAL_FEATURES = {
  eyeLevel: 1 / 3,
  eyeInner: EYE_W / 2,
  eyeOuter: EYE_W * 1.5,
  noseHalfW: EYE_W / 2,
  mouthLevel: 1 / 3,
  mouthHalfW: EYE_W
};

export const LOOMIS_STEPS = [
  { value: 1, label: 'Ball' },
  { value: 2, label: 'Planes' },
  { value: 3, label: 'Thirds' },
  { value: 4, label: 'Features' }
];

export const DEFAULT_LOOMIS_OPTIONS = {
  step: 3,
  adjust: true,
  showHidden: false,
  showLabels: true,
  showRatios: true,
  showIdeal: false,
  photoOpacity: 100 // 0-100: photo under the construction, on screen and on the print
};

export function createDefaultLoomis(width, height) {
  return {
    cx: width / 2,
    cy: height * 0.42,
    radius: Math.min(width, height) * 0.2,
    yaw: 0,
    pitch: 0,
    roll: 0,
    noseRatio: 1,
    chinRatio: 1,
    ...IDEAL_FEATURES
  };
}

// ---------------------------------------------------------------------------
// Math helpers

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function rotate([x, y, z], { yaw, pitch, roll }) {
  // Ry(yaw)
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  let x1 = x * cy + z * sy;
  let z1 = -x * sy + z * cy;
  // Rx(pitch)
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  const y2 = y * cp - z1 * sp;
  const z2 = y * sp + z1 * cp;
  // Rz(roll)
  const cr = Math.cos(roll), sr = Math.sin(roll);
  return [x1 * cr - y2 * sr, x1 * sr + y2 * cr, z2];
}

function normalize([x, y, z]) {
  const len = Math.hypot(x, y, z) || 1;
  return [x / len, y / len, z / len];
}

function sample(count, from, to, fn) {
  const pts = [];
  for (let i = 0; i <= count; i++) {
    pts.push(fn(from + ((to - from) * i) / count));
  }
  return pts;
}

/**
 * Point on the front of the face below the brow. Across the face it spans the two side planes;
 * its outer edge slides from the front of the side circle (brow level) back to the ear line (nose level),
 * so the nose line always lands under the ear.
 */
function frontPoint(x, y, noseY) {
  const edgeZ = UNIT * clamp(1 - y / noseY, 0, 1);
  const s = Math.sqrt(Math.max(1e-6, 1 - (x / SIDE_X) ** 2));
  const z = edgeZ + (1 - edgeZ) * s;
  return { p: [x, y, z], ns: [normalize([((1 - edgeZ) * x) / (SIDE_X * SIDE_X), 0, s])] };
}

/** Short vertical tick on the face surface (feature placement hint). */
function tick(x, y, noseY, half = 0.05) {
  return [frontPoint(x, y - half, noseY), frontPoint(x, y + half, noseY)];
}

/** Vertical layout along the center line, in ball-radius units below the brow. */
export function getLoomisLevels(params) {
  const noseY = UNIT * params.noseRatio;
  const chinY = noseY + UNIT * params.chinRatio;
  return {
    noseY,
    chinY,
    lower: chinY - noseY,
    eyeY: noseY * params.eyeLevel,
    mouthY: noseY + (chinY - noseY) * params.mouthLevel
  };
}

/**
 * Proportions as short labels. Heights are thirds along the center line, measured against the
 * top third (hairline → brow), which is fixed by the ball: it ends at the top of the side circle.
 * Widths are in eye widths (E).
 */
function getRatioTexts(params) {
  const { noseY, eyeY, mouthY } = getLoomisLevels(params);
  const eyeW = params.eyeOuter - params.eyeInner;
  const inE = (w) => approxFraction(w / eyeW, 'E');
  return {
    hairToBrow: '1',
    browToNose: approxFraction(params.noseRatio),
    noseToChin: approxFraction(params.chinRatio),
    brow: inE(2 * SIDE_X),
    eyes: `${inE(eyeY)} below brow`,
    mouth: `${inE(mouthY - noseY)} below nose`,
    eyeGap: inE(2 * params.eyeInner),
    noseW: inE(2 * params.noseHalfW),
    mouthW: inE(2 * params.mouthHalfW)
  };
}

/** Which side (+1 / -1) of the face is turned more toward the viewer; feature handles go there. */
function nearSide(params) {
  return rotate([1, 0, 0], params)[2] >= 0 ? 1 : -1;
}

// ---------------------------------------------------------------------------
// Geometry

/**
 * Returns a list of strokes: { group, label?, dashed?, minFacing?, pts: [{ p: [x,y,z], ns: [normals] }] }
 * A point is visible if any of its normals faces the viewer (rotated z > minFacing).
 */
function buildStrokes(params, step, showIdeal) {
  const strokes = [];
  const { noseY, chinY, eyeY, mouthY } = getLoomisLevels(params);
  const chinArc = (y, group, label) => ({
    group,
    label,
    dashed: group === 'ideal',
    pts: sample(16, -CHIN_HALF_W, CHIN_HALF_W, (x) => ({
      p: [x, y, CHIN_Z - 0.4 * x * x],
      ns: [normalize([x, 0.3, 1])]
    }))
  });

  if (step >= 2) {
    for (const s of [-1, 1]) {
      const planeN = [s, 0, 0];
      // Side plane circle (rim between ball and cut plane)
      strokes.push({
        group: 'planes',
        pts: sample(64, 0, Math.PI * 2, (t) => {
          const p = [s * SIDE_X, UNIT * Math.sin(t), UNIT * Math.cos(t)];
          return { p, ns: [planeN, p] };
        })
      });
      // Vertical through the side circle (the ear line)
      strokes.push({
        group: 'planes',
        pts: sample(8, -UNIT, UNIT, (y) => ({ p: [s * SIDE_X, y, 0], ns: [planeN] }))
      });
      // Brow line across the side plane
      strokes.push({
        group: 'center',
        pts: sample(8, -UNIT, UNIT, (z) => ({ p: [s * SIDE_X, 0, z], ns: [planeN] }))
      });
    }

    // Brow line across the front of the ball
    strokes.push({
      group: 'center',
      label: 'brow',
      pts: sample(40, -SIDE_X, SIDE_X, (x) => {
        const p = [x, 0, Math.sqrt(1 - x * x)];
        return { p, ns: [p] };
      })
    });

    // Center line over the ball: from the brow, over the crown, down the back
    strokes.push({
      group: 'center',
      pts: sample(72, 0, Math.PI * 1.5, (a) => {
        const p = [0, -Math.sin(a), Math.cos(a)];
        return { p, ns: [p] };
      })
    });
  }

  if (step >= 3) {
    // Hairline (ideal guide only): on the ball, meets the top of the side circles
    strokes.push({
      group: 'thirds',
      label: 'hair',
      dashed: true,
      pts: sample(40, -SIDE_X, SIDE_X, (x) => {
        const p = [x, -UNIT, Math.sqrt(Math.max(0, 1 - UNIT * UNIT - x * x))];
        return { p, ns: [p] };
      })
    });

    // Nose line: across the face, ending under the ears
    strokes.push({
      group: 'thirds',
      label: 'nose',
      pts: sample(40, -SIDE_X, SIDE_X, (x) => frontPoint(x, noseY, noseY))
    });

    // Where the ideal (equal thirds) nose and chin would be, for comparison
    if (showIdeal && Math.abs(noseY - UNIT) > IDEAL_EPS) {
      strokes.push({
        group: 'ideal',
        dashed: true,
        pts: sample(40, -SIDE_X, SIDE_X, (x) => frontPoint(x, UNIT, UNIT))
      });
    }
    if (showIdeal && Math.abs(chinY - 2 * UNIT) > IDEAL_EPS) {
      strokes.push(chinArc(2 * UNIT, 'ideal'));
    }

    // Center line down the face: brow → nose → chin
    strokes.push({
      group: 'center',
      pts: [
        { p: [0, 0, 1], ns: [[0, 0, 1]] },
        { p: [0, noseY, 0.98], ns: [[0, 0, 1]] },
        { p: [0, chinY, CHIN_Z], ns: [[0, 0.3, 1]] }
      ]
    });

    // Chin
    strokes.push(chinArc(chinY, 'thirds', 'chin'));

    for (const s of [-1, 1]) {
      // Ear: between brow and nose lines, just behind the side plane's vertical.
      // Hidden when the side is seen nearly edge-on (it would collapse onto the side-plane line).
      const earCz = -0.18, earHalfH = noseY / 2, earHalfW = 0.16;
      strokes.push({
        group: 'thirds',
        minFacing: 0.15,
        pts: sample(32, 0, Math.PI * 2, (t) => ({
          p: [s * SIDE_X, earHalfH + earHalfH * Math.sin(t), earCz + earHalfW * Math.cos(t)],
          ns: [[s, 0, 0]]
        }))
      });
    }
  }

  if (step >= 4) {
    const { eyeInner, eyeOuter, noseHalfW, mouthHalfW } = params;
    // Eye line with ticks at the eye corners
    strokes.push({
      group: 'features',
      label: 'eyes',
      pts: sample(40, -SIDE_X, SIDE_X, (x) => frontPoint(x, eyeY, noseY))
    });
    for (const x of [-eyeOuter, -eyeInner, eyeInner, eyeOuter]) {
      strokes.push({ group: 'features', pts: tick(x, eyeY, noseY) });
    }

    // Nose width (ideally ≈ distance between the inner eye corners)
    for (const x of [-noseHalfW, noseHalfW]) {
      strokes.push({ group: 'features', pts: tick(x, noseY - 0.03, noseY, 0.04) });
    }

    // Mouth line with ticks at the mouth corners (ideally under the pupils)
    const mouthExtent = Math.min(SIDE_X, mouthHalfW * 1.2);
    strokes.push({
      group: 'features',
      label: 'mouth',
      pts: sample(20, -mouthExtent, mouthExtent, (x) => frontPoint(x, mouthY, noseY))
    });
    for (const x of [-mouthHalfW, mouthHalfW]) {
      strokes.push({ group: 'features', pts: tick(x, mouthY, noseY, 0.04) });
    }
  }

  return strokes;
}

// ---------------------------------------------------------------------------
// Drawing

const SCREEN_COLORS = {
  ball: '#4dabf7',
  planes: '#4dabf7',
  center: '#ff6b6b',
  thirds: '#ffd43b',
  features: '#e599f7',
  ideal: '#ffffff'
};
const PRINT_COLOR = '#8a8a8a';
const PRINT_HIDDEN_COLOR = '#c8c8c8';

function project(p, params) {
  const q = rotate(p, params);
  return [params.cx + params.radius * q[0], params.cy + params.radius * q[1]];
}

function isVisible(ns, params, minFacing = -0.01) {
  return ns.some((n) => rotate(n, params)[2] > minFacing);
}

function strokePath(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.stroke();
}

/**
 * Draws the construction in image coordinates.
 * @param {object} opts
 *   step       1..4, how much of the construction to show
 *   lineWidth  base line width in image units
 *   mode       'screen' (colored with halo) | 'print' (light gray)
 *   showHidden draw back-facing lines dashed
 *   showLabels label brow / nose / chin lines
 *   showRatios (screen only) write the proportions on the lines, in ball radii (R) and eye widths (E)
 *   showIdeal  ghost lines where the ideal (equal thirds) nose and chin would be
 *   fontSize   label size in image units (default: from lineWidth)
 */
export function drawLoomis(ctx, params, {
  step, lineWidth, mode = 'screen', showHidden = true, showLabels = true, showRatios = false, showIdeal = false,
  fontSize = lineWidth * 7.5
}) {
  const screen = mode === 'screen';
  const ratios = screen && showRatios ? getRatioTexts(params) : null;

  const drawRun = (pts, group, visible, dashed) => {
    if (pts.length < 2) return;
    if (!visible && !showHidden) return;
    const ideal = group === 'ideal';
    const color = screen ? SCREEN_COLORS[group] : (visible && !ideal ? PRINT_COLOR : PRINT_HIDDEN_COLOR);
    if (!visible) ctx.setLineDash([lineWidth * 4, lineWidth * 3]);
    else if (dashed) ctx.setLineDash([lineWidth * 6, lineWidth * 4]);
    else ctx.setLineDash([]);
    if (screen && visible) {
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.lineWidth = lineWidth * 2.6;
      strokePath(ctx, pts);
    }
    ctx.globalAlpha = ideal ? 0.6 : visible ? 1 : (screen ? 0.55 : 1);
    ctx.strokeStyle = color;
    ctx.lineWidth = visible ? lineWidth : lineWidth * 0.8;
    strokePath(ctx, pts);
    ctx.globalAlpha = 1;
  };

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Ball outline is always a circle under orthographic projection
  {
    const pts = [];
    for (let i = 0; i <= 96; i++) {
      const t = (i / 96) * Math.PI * 2;
      pts.push([params.cx + params.radius * Math.cos(t), params.cy + params.radius * Math.sin(t)]);
    }
    drawRun(pts, 'ball', true);
  }

  const labels = [];
  for (const stroke of buildStrokes(params, step, showIdeal)) {
    const projected = stroke.pts.map(({ p, ns }) => ({
      xy: project(p, params),
      visible: isVisible(ns, params, stroke.minFacing)
    }));

    // Split into runs of equal visibility (runs share their boundary point)
    let run = [projected[0].xy];
    let runVisible = projected[0].visible;
    for (let i = 1; i < projected.length; i++) {
      const pt = projected[i];
      if (pt.visible !== runVisible) {
        run.push(pt.xy);
        drawRun(run, stroke.group, runVisible, stroke.dashed);
        run = [pt.xy];
        runVisible = pt.visible;
      } else {
        run.push(pt.xy);
      }
    }
    drawRun(run, stroke.group, runVisible, stroke.dashed);

    const text = [showLabels && stroke.label, ratios?.[stroke.label]].filter(Boolean).join(' ');
    if (text) {
      const first = projected[0];
      const last = projected[projected.length - 1];
      const candidates = [first, last].filter((c) => c.visible);
      if (candidates.length) {
        const leftmost = candidates.reduce((a, b) => (b.xy[0] < a.xy[0] ? b : a));
        const anchor = candidates.length === 2 ? leftmost : candidates[0];
        const toLeft = anchor.xy[0] <= params.cx;
        labels.push({ text, xy: anchor.xy, toLeft, group: stroke.group });
      }
    }
  }

  if (labels.length) {
    ctx.setLineDash([]);
    ctx.font = `600 ${fontSize}px system-ui, sans-serif`;
    ctx.textBaseline = 'middle';
    for (const { text, xy, toLeft, group } of labels) {
      const pad = fontSize * 0.5;
      ctx.textAlign = toLeft ? 'right' : 'left';
      const x = xy[0] + (toLeft ? -pad : pad);
      if (screen) {
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.lineWidth = fontSize * 0.3;
        ctx.strokeText(text, x, xy[1]);
        ctx.fillStyle = SCREEN_COLORS[group];
      } else {
        ctx.fillStyle = PRINT_COLOR;
      }
      ctx.fillText(text, x, xy[1]);
    }
  }

  if (ratios) drawRatioNotes(ctx, params, step, ratios, fontSize);

  ctx.restore();
}

/** Text with a dark halo at (x, y). */
function haloText(ctx, text, x, y, color, fontSize, align = 'center') {
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.7)';
  ctx.lineWidth = fontSize * 0.3;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

/** Screen-space unit vector of a head-frame direction (falls back to `fallback` when edge-on). */
function screenDir(v, params, fallback) {
  const r = rotate(v, params);
  const len = Math.hypot(r[0], r[1]);
  return len > 0.2 ? [r[0] / len, r[1] / len] : fallback;
}

/**
 * The thirds along the center line (hairline → brow = 1), E over one eye,
 * and the eye gap, nose and mouth widths in eyes.
 */
function drawRatioNotes(ctx, params, step, ratios, fontSize) {
  if (step < 3) return;
  ctx.setLineDash([]);
  ctx.font = `600 ${fontSize}px system-ui, sans-serif`;

  const { noseY, chinY, eyeY, mouthY } = getLoomisLevels(params);
  const s = nearSide(params);

  // Thirds: beside the middle of each segment of the red center line, on the far side
  // (the feature handles are on the near side)
  const side = screenDir([-s, 0, 0], params, [-s, 0]);
  const hairA = Math.asin(UNIT);
  const thirds = [
    [ratios.hairToBrow, [0, -Math.sin(hairA / 2), Math.cos(hairA / 2)]],
    [ratios.browToNose, [0, noseY / 2, 0.99]],
    // below the mouth notes
    [ratios.noseToChin, [0, noseY + (chinY - noseY) * 0.62, 0.98 + (CHIN_Z - 0.98) * 0.62]]
  ];
  ctx.font = `700 ${fontSize * 1.25}px system-ui, sans-serif`;
  for (const [text, p] of thirds) {
    if (!isVisible([p, [0, 0, 1]], params)) continue;
    const [px, py] = project(p, params);
    const d = fontSize * 0.8;
    haloText(ctx, text, px + side[0] * d, py + side[1] * d, SCREEN_COLORS.center, fontSize,
      side[0] >= 0 ? 'left' : 'right');
  }
  ctx.font = `600 ${fontSize}px system-ui, sans-serif`;

  if (step < 4) return;

  // Screen direction of the head's "up", so the notes follow the tilt
  const upXY = screenDir([0, -1, 0], params, [0, -1]);
  const note = (text, x, y, above, color = SCREEN_COLORS.features) => {
    const { p, ns } = frontPoint(x, y, noseY);
    if (!isVisible(ns, params)) return;
    const [px, py] = project(p, params);
    const d = fontSize * (above ? 0.95 : -1.25);
    haloText(ctx, text, px + upXY[0] * d, py + upXY[1] * d, color, fontSize);
  };
  note('E', s * (params.eyeInner + params.eyeOuter) / 2, eyeY, true);
  note(ratios.eyeGap, 0, eyeY, true);
  note(ratios.noseW, 0, noseY, false, SCREEN_COLORS.thirds); // on the (yellow) nose line
  note(ratios.mouthW, 0, mouthY, false);
}

// ---------------------------------------------------------------------------
// Handles

const ROLL_KNOB_DIST = 1.22;
const RADIUS_KNOB_ANGLE = -Math.PI / 4;

/**
 * Handle positions in image coordinates. Feature handles (eye corners, nose wing, mouth corner)
 * exist only from the Features step on, on the side of the face turned toward the viewer;
 * the other side mirrors them.
 */
export function getLoomisHandles(params, step = 4) {
  const { cx, cy, radius, roll } = params;
  const { noseY, chinY, eyeY, mouthY } = getLoomisLevels(params);
  const handles = {
    face: project([0, 0, 1], params),
    nose: project([0, noseY, 0.98], params),
    chin: project([0, chinY, CHIN_Z], params),
    radius: [cx + radius * Math.cos(RADIUS_KNOB_ANGLE), cy + radius * Math.sin(RADIUS_KNOB_ANGLE)],
    roll: [cx + radius * ROLL_KNOB_DIST * Math.sin(roll), cy - radius * ROLL_KNOB_DIST * Math.cos(roll)]
  };
  if (step >= 4) {
    const s = nearSide(params);
    const onFace = (x, y) => project(frontPoint(s * x, y, noseY).p, params);
    handles.eyeInner = onFace(params.eyeInner, eyeY);
    handles.eyeOuter = onFace(params.eyeOuter, eyeY);
    handles.noseWing = onFace(params.noseHalfW, noseY - 0.03);
    handles.mouth = onFace(params.mouthHalfW, mouthY);
  }
  return handles;
}

/** Where the roll knob's stem starts (on the ball outline). */
export function getRollStemStart(params) {
  const { cx, cy, radius, roll } = params;
  return [cx + radius * Math.sin(roll), cy - radius * Math.cos(roll)];
}

const MIN_THIRD = 0.5;
const MAX_THIRD = 1.8;

/**
 * Distance (in ball radii) from `origin` along the head's down axis to the point under the pointer,
 * or null when the head is nodded so far that the axis is too foreshortened to drag along.
 */
function slideAlongCenterLine(params, origin, [mx, my]) {
  const base = project(origin, params);
  const down = rotate([0, 1, 0], params);
  const dir = [down[0] * params.radius, down[1] * params.radius];
  const len2 = dir[0] * dir[0] + dir[1] * dir[1];
  if (len2 < (0.15 * params.radius) ** 2) return null;
  return ((mx - base[0]) * dir[0] + (my - base[1]) * dir[1]) / len2;
}

/**
 * Finds face-surface coordinates (u across, v down) whose projection lands under the pointer.
 * Gauss-Newton on the projection; `fixV` keeps v and only solves for u.
 */
function solveOnFace(params, side, noseY, [u0, v0], target, fixV = false) {
  const at = (u, v) => project(frontPoint(side * u, v, noseY).p, params);
  let u = u0, v = v0;
  const h = 1e-3;
  for (let i = 0; i < 8; i++) {
    const p = at(u, v);
    const r = [target[0] - p[0], target[1] - p[1]];
    const pu = at(u + h, v);
    const ju = [(pu[0] - p[0]) / h, (pu[1] - p[1]) / h];
    const a = ju[0] * ju[0] + ju[1] * ju[1];
    const d1 = ju[0] * r[0] + ju[1] * r[1];
    if (fixV) {
      if (a < 1e-9) break;
      u += d1 / a;
      continue;
    }
    const pv = at(u, v + h);
    const jv = [(pv[0] - p[0]) / h, (pv[1] - p[1]) / h];
    const b = ju[0] * jv[0] + ju[1] * jv[1];
    const c = jv[0] * jv[0] + jv[1] * jv[1];
    const d2 = jv[0] * r[0] + jv[1] * r[1];
    const det = a * c - b * b;
    if (Math.abs(det) < 1e-12) break;
    u += (c * d1 - b * d2) / det;
    v += (a * d2 - b * d1) / det;
  }
  return [u, v];
}

/**
 * Applies a handle drag. `pt` is the pointer in image coordinates.
 * `start` = { pt, params } captured at drag start (used for moving).
 */
export function dragLoomisHandle(handle, pt, start) {
  const params = start.params;
  const [mx, my] = pt;

  switch (handle) {
    case 'move':
      return { ...params, cx: params.cx + mx - start.pt[0], cy: params.cy + my - start.pt[1] };

    case 'radius':
      return { ...params, radius: Math.max(8, Math.hypot(mx - params.cx, my - params.cy)) };

    case 'roll':
      return { ...params, roll: Math.atan2(mx - params.cx, -(my - params.cy)) };

    case 'face': {
      // Undo roll, then solve the brow point (sin yaw, -cos yaw sin pitch) for yaw/pitch
      const dx = (mx - params.cx) / params.radius;
      const dy = (my - params.cy) / params.radius;
      const cr = Math.cos(-params.roll), sr = Math.sin(-params.roll);
      let a = dx * cr - dy * sr;
      let b = dx * sr + dy * cr;
      const len = Math.hypot(a, b);
      if (len > 0.97) { a *= 0.97 / len; b *= 0.97 / len; }
      const yaw = Math.asin(a);
      const pitch = Math.asin(clamp(-b / Math.cos(yaw), -1, 1));
      return { ...params, yaw, pitch };
    }

    case 'nose': {
      // Nose slides along the center line; the chin stays where it was
      const { chinY } = getLoomisLevels(params);
      const t = slideAlongCenterLine(params, [0, 0, 0.98], pt);
      if (t === null) return params;
      const noseRatio = clamp(t / UNIT, MIN_THIRD, MAX_THIRD);
      const chinRatio = clamp((chinY - noseRatio * UNIT) / UNIT, MIN_THIRD, MAX_THIRD);
      return { ...params, noseRatio, chinRatio };
    }

    case 'chin': {
      const { noseY } = getLoomisLevels(params);
      const t = slideAlongCenterLine(params, [0, noseY, CHIN_Z], pt);
      if (t === null) return params;
      return { ...params, chinRatio: clamp(t / UNIT, MIN_THIRD, MAX_THIRD) };
    }

    case 'eyeInner':
    case 'eyeOuter':
    case 'noseWing':
    case 'mouth': {
      const side = nearSide(params);
      const { noseY, lower, eyeY, mouthY } = getLoomisLevels(params);
      if (handle === 'noseWing') {
        const [u] = solveOnFace(params, side, noseY, [params.noseHalfW, noseY - 0.03], pt, true);
        return { ...params, noseHalfW: clamp(u, 0.04, 0.5) };
      }
      if (handle === 'eyeOuter') {
        const [u] = solveOnFace(params, side, noseY, [params.eyeOuter, eyeY], pt, true);
        return { ...params, eyeOuter: clamp(u, params.eyeInner + 0.06, SIDE_X) };
      }
      if (handle === 'eyeInner') {
        // Inner corner sets both the eye line height and the inner corner position
        const [u, v] = solveOnFace(params, side, noseY, [params.eyeInner, eyeY], pt);
        return {
          ...params,
          eyeInner: clamp(u, 0.03, params.eyeOuter - 0.06),
          eyeLevel: clamp(v / noseY, 0.05, 0.9)
        };
      }
      // Mouth corner sets both the mouth line height and the mouth width
      const [u, v] = solveOnFace(params, side, noseY, [params.mouthHalfW, mouthY], pt);
      return {
        ...params,
        mouthHalfW: clamp(u, 0.06, 0.6),
        mouthLevel: clamp((v - noseY) / lower, 0.1, 0.85)
      };
    }

    default:
      return params;
  }
}
