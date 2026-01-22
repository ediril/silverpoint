// Edge detection with cached gradients for instant threshold changes

let cachedGradients = null;
let cachedWidth = 0;
let cachedHeight = 0;
let cachedImageDataId = null;

// Quantize grayscale value to reduce color levels
function quantize(value, levels) {
  const step = 1.0 / levels;
  return Math.floor(value / step) * step;
}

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
      const luminance = (data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114) / 255;
      // Quantize to 8 levels to create distinct regions
      gray[y * w + x] = quantize(luminance, 8);
    }
  }

  // Compute Sobel gradients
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

// Remove isolated edge pixels (noise) - single pass
function removeNoisePass(edges, w, h, minNeighbors) {
  const cleaned = new Uint8Array(edges.length);

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (edges[i] === 0) continue;

      // Count neighboring edge pixels
      let neighbors = 0;
      if (edges[i - w - 1]) neighbors++;
      if (edges[i - w]) neighbors++;
      if (edges[i - w + 1]) neighbors++;
      if (edges[i - 1]) neighbors++;
      if (edges[i + 1]) neighbors++;
      if (edges[i + w - 1]) neighbors++;
      if (edges[i + w]) neighbors++;
      if (edges[i + w + 1]) neighbors++;

      if (neighbors >= minNeighbors) {
        cleaned[i] = 1;
      }
    }
  }

  return cleaned;
}

// Remove noise with multiple passes for more aggressive cleanup
function removeNoise(edges, w, h) {
  // First pass: require at least 2 neighbors
  let cleaned = removeNoisePass(edges, w, h, 2);
  // Second pass: require at least 3 neighbors (removes small clusters)
  cleaned = removeNoisePass(cleaned, w, h, 2);
  // Third pass: final cleanup
  cleaned = removeNoisePass(cleaned, w, h, 2);
  return cleaned;
}

// Light blur for smoothing edges - center-weighted
function blurEdges(edges, w, h) {
  const blurred = new Float32Array(edges.length);

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;

      // Center-weighted: 60% center, 40% neighbors
      const neighbors =
        edges[i - w - 1] + edges[i - w] + edges[i - w + 1] +
        edges[i - 1] + edges[i + 1] +
        edges[i + w - 1] + edges[i + w] + edges[i + w + 1];

      blurred[i] = edges[i] * 0.6 + (neighbors / 8) * 0.4;
    }
  }

  return blurred;
}

// Apply threshold
function applyThreshold(gradients, w, h, threshold) {
  const size = w * h * 4;

  if (!outputBuffer || outputBufferSize !== size) {
    outputBuffer = new Uint8ClampedArray(size);
    outputBufferSize = size;
  }

  const thresh = 0.475 + (threshold / 100) * 0.125;

  // First pass: binary threshold
  const edges = new Uint8Array(gradients.length);
  for (let i = 0; i < gradients.length; i++) {
    edges[i] = gradients[i] > thresh ? 1 : 0;
  }

  // Second pass: remove isolated pixels
  const cleaned = removeNoise(edges, w, h);

  // Third pass: light blur for smoothing
  const blurred = blurEdges(cleaned, w, h);

  // Output with soft edges
  const out = outputBuffer;
  for (let i = 0; i < blurred.length; i++) {
    const gray = Math.round(255 * (1 - blurred[i]));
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
