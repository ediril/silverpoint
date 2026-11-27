/**
 * Auto-placement of the Loomis construction using MediaPipe Face Landmarker.
 *
 * Everything runs in the browser. The MediaPipe runtime (WASM) and the face model are fetched
 * from public CDNs the first time auto-place is used; the photo itself never leaves the page.
 */
import { SIDE_X, UNIT } from './loomis';

// Keep in sync with the @mediapipe/tasks-vision version in package.json
const MEDIAPIPE_VERSION = '1.2.3';
const WASM_URL = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MEDIAPIPE_VERSION}/wasm`;
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

// Face mesh landmark indices
const LM = {
  forehead: 10, // top of the forehead, on the center line
  brow: 9, // between the eyebrows (glabella)
  noseBase: 2, // where the nose meets the upper lip
  chin: 152, // bottom of the chin
  sideA: 234, // face edges in front of the ears (side planes)
  sideB: 454,
  eyeOuter: [33, 263],
  eyeInner: [133, 362],
  noseWing: [64, 294], // widest point of the nostril wings
  mouth: [61, 291] // mouth corners
};

let landmarkerPromise = null;

function getLandmarker() {
  if (!landmarkerPromise) {
    landmarkerPromise = (async () => {
      const { FaceLandmarker, FilesetResolver } = await import('@mediapipe/tasks-vision');
      const fileset = await FilesetResolver.forVisionTasks(WASM_URL);
      return FaceLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: MODEL_URL, delegate: 'CPU' },
        runningMode: 'IMAGE',
        numFaces: 1,
        outputFacialTransformationMatrixes: true
      });
    })();
    // Allow a retry after a failed (e.g. offline) load
    landmarkerPromise.catch(() => { landmarkerPromise = null; });
  }
  return landmarkerPromise;
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const scale = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => scale(a, 1 / (Math.hypot(...a) || 1));
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/**
 * Head axes (image space: x right, y down, z toward the viewer) from a few landmarks.
 * Fallback only: it leans on the chin, so an open mouth tips the estimate.
 */
function axesFromLandmarks(point) {
  let xAxis = norm(sub(point(LM.sideB), point(LM.sideA)));
  const down = sub(point(LM.chin), point(LM.forehead));
  const yAxis = norm(sub(down, scale(xAxis, dot(down, xAxis))));
  let zAxis = cross(xAxis, yAxis);
  if (zAxis[2] < 0) {
    // Landmark sides came out mirrored; flip x so the face points toward the viewer
    xAxis = scale(xAxis, -1);
    zAxis = cross(xAxis, yAxis);
  }
  return { xAxis, yAxis, zAxis };
}

/**
 * Head axes from MediaPipe's facial transformation matrix (fitted to the whole mesh).
 * The matrix is column-major in camera space (x right, y up, z toward the viewer); flip y for image space.
 */
function axesFromMatrix(m) {
  const col = (c) => [m[c * 4], -m[c * 4 + 1], m[c * 4 + 2]];
  const up = norm(col(1));
  return { xAxis: norm(col(0)), yAxis: scale(up, -1), zAxis: norm(col(2)) };
}

/**
 * Fits Loomis params to face landmarks.
 * @param point  (index) => [x, y, z] in image pixels, z pointing toward the viewer
 * @param matrix optional facial transformation matrix (column-major 4x4) for the head pose
 */
export function fitLoomisToLandmarks(point, matrix) {
  const sideA = point(LM.sideA);
  const sideB = point(LM.sideB);
  const brow = point(LM.brow);
  const chin = point(LM.chin);

  // Head axes in image space: y down the face, z out of the face
  const { xAxis, yAxis, zAxis } = matrix ? axesFromMatrix(matrix) : axesFromLandmarks(point);

  // Pose: rotation = Rz(roll) · Rx(pitch) · Ry(yaw), columns are the head axes
  const pitch = Math.asin(clamp(yAxis[2], -1, 1));
  const roll = Math.atan2(-yAxis[0], yAxis[1]);
  const fx = zAxis[0] * Math.cos(roll) + zAxis[1] * Math.sin(roll);
  const yaw = Math.atan2(fx, zAxis[2] / Math.max(1e-6, Math.cos(pitch)));

  // Ball: the side planes sit at the face edges, the brow is the front of the ball
  const radius = Math.hypot(...sub(sideB, sideA)) / (2 * SIDE_X);
  const center = sub(brow, scale(zAxis, radius));

  // Thirds along the head's down axis
  const levelOf = (p) => dot(sub(p, center), yAxis) / radius;
  const noseY = levelOf(point(LM.noseBase));
  const chinY = levelOf(chin);

  // Features: average left/right pairs (the construction mirrors them)
  const pairLevel = ([a, b]) => (levelOf(point(a)) + levelOf(point(b))) / 2;
  const pairHalfWidth = ([a, b]) =>
    (Math.abs(dot(sub(point(a), center), xAxis)) + Math.abs(dot(sub(point(b), center), xAxis))) / 2 / radius;
  const eyeY = (pairLevel(LM.eyeInner) + pairLevel(LM.eyeOuter)) / 2;
  const eyeInner = clamp(pairHalfWidth(LM.eyeInner), 0.03, SIDE_X - 0.06);
  const eyeOuter = clamp(pairHalfWidth(LM.eyeOuter), eyeInner + 0.06, SIDE_X);
  const lower = Math.max(1e-6, chinY - noseY);

  return {
    cx: center[0],
    cy: center[1],
    radius,
    yaw,
    pitch,
    roll,
    noseRatio: clamp(noseY / UNIT, 0.5, 1.8),
    chinRatio: clamp((chinY - noseY) / UNIT, 0.5, 1.8),
    eyeLevel: clamp(eyeY / noseY, 0.05, 0.9),
    eyeInner,
    eyeOuter,
    noseHalfW: clamp(pairHalfWidth(LM.noseWing), 0.04, 0.5),
    mouthLevel: clamp((pairLevel(LM.mouth) - noseY) / lower, 0.1, 0.85),
    mouthHalfW: clamp(pairHalfWidth(LM.mouth), 0.06, 0.6)
  };
}

/**
 * Detects the face in `image` and returns fitted Loomis params, or null if no face is found.
 */
export async function autoPlaceLoomis(image, width, height) {
  const landmarker = await getLandmarker();
  const result = landmarker.detect(image);
  const landmarks = result.faceLandmarks?.[0];
  if (!landmarks) return null;
  // Normalized → pixels. MediaPipe z uses roughly the x scale and grows away from the camera.
  return fitLoomisToLandmarks(
    (i) => [landmarks[i].x * width, landmarks[i].y * height, -landmarks[i].z * width],
    result.facialTransformationMatrixes?.[0]?.data
  );
}
