// Edge detection with cached gradients for instant threshold changes

let cachedGradients = null;
let cachedWidth = 0;
let cachedHeight = 0;
let cachedImageDataId = null;

// Compute gradients once, cache them
function computeGradients(imageData) {
  const { data, width, height } = imageData;

  // Small for speed - 512px max
  const maxSize = 512;
  const scale = Math.min(1, maxSize / Math.max(width, height));
  const w = Math.round(width * scale);
  const h = Math.round(height * scale);

  // Downsample and convert to grayscale
  const gray = new Float32Array(w * h);
  const stepX = width / w;
  const stepY = height / h;

  for (let y = 0; y < h; y++) {
    const srcY = Math.floor(y * stepY);
    for (let x = 0; x < w; x++) {
      const srcX = Math.floor(x * stepX);
      const i = (srcY * width + srcX) * 4;
      gray[y * w + x] = (data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114) / 255;
    }
  }

  // Compute Sobel gradients (no blur - sharper edges)
  const gradients = new Float32Array(w * h);

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;

      const tl = gray[i - w - 1], t = gray[i - w], tr = gray[i - w + 1];
      const l = gray[i - 1], r = gray[i + 1];
      const bl = gray[i + w - 1], b = gray[i + w], br = gray[i + w + 1];

      const gx = -tl + tr - 2 * l + 2 * r - bl + br;
      const gy = -tl - 2 * t - tr + bl + 2 * b + br;

      gradients[i] = Math.sqrt(gx * gx + gy * gy);
    }
  }

  return { gradients, width: w, height: h };
}

// Reusable output buffer
let outputBuffer = null;
let outputBufferSize = 0;

// Apply threshold to cached gradients (fast!)
function applyThreshold(gradients, w, h, threshold) {
  const size = w * h * 4;

  // Reuse buffer if possible
  if (!outputBuffer || outputBufferSize !== size) {
    outputBuffer = new Uint8ClampedArray(size);
    outputBufferSize = size;
  }

  const out = outputBuffer;

  // Map 0-100 slider to useful threshold range (0.35 to 0.6)
  // 0 = high sensitivity (show more edges), 100 = low sensitivity (only strong edges)
  const thresh = 0.35 + (threshold / 100) * 0.25;

  for (let i = 0; i < gradients.length; i++) {
    const mag = gradients[i];
    // Sharp threshold - edge or no edge
    const edge = mag > thresh ? 1 : 0;
    const gray = 255 - edge * 255;

    const idx = i * 4;
    out[idx] = gray;
    out[idx + 1] = gray;
    out[idx + 2] = gray;
    out[idx + 3] = 255;
  }

  return new ImageData(out, w, h);
}

// Main function - computes gradients only when image changes
export function detectEdges(imageData, threshold) {
  const imageId = imageData.width + 'x' + imageData.height;

  if (cachedImageDataId !== imageId) {
    const result = computeGradients(imageData);
    cachedGradients = result.gradients;
    cachedWidth = result.width;
    cachedHeight = result.height;
    cachedImageDataId = imageId;
  }

  return applyThreshold(cachedGradients, cachedWidth, cachedHeight, threshold);
}

export function clearEdgeCache() {
  cachedGradients = null;
  cachedWidth = 0;
  cachedHeight = 0;
  cachedImageDataId = null;
}
