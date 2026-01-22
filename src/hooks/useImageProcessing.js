import { useState, useEffect } from 'react';

// Inline optimized edge detection - no worker overhead
let cachedGradients = null;
let cachedWidth = 0;
let cachedHeight = 0;
let cachedImageId = null;

function computeGradients(data, width, height) {
  const maxSize = 768;
  const scale = Math.min(1, maxSize / Math.max(width, height));
  const w = Math.round(width * scale);
  const h = Math.round(height * scale);

  const gray = new Float32Array(w * h);
  const stepX = width / w;
  const stepY = height / h;

  for (let y = 0; y < h; y++) {
    const srcY = Math.floor(y * stepY);
    for (let x = 0; x < w; x++) {
      const srcX = Math.floor(x * stepX);
      const i = (srcY * width + srcX) * 4;
      const lum = (data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114) / 255;
      // Quantize to 8 levels
      gray[y * w + x] = Math.floor(lum * 8) / 8;
    }
  }

  const gradients = new Float32Array(w * h);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const gx = -gray[i - w - 1] + gray[i - w + 1] - 2 * gray[i - 1] + 2 * gray[i + 1] - gray[i + w - 1] + gray[i + w + 1];
      const gy = -gray[i - w - 1] - 2 * gray[i - w] - gray[i - w + 1] + gray[i + w - 1] + 2 * gray[i + w] + gray[i + w + 1];
      gradients[i] = Math.sqrt(gx * gx + gy * gy);
    }
  }

  return { gradients, w, h };
}

function detectEdges(imageData, threshold) {
  const imageId = imageData.width + 'x' + imageData.height;

  if (cachedImageId !== imageId) {
    const result = computeGradients(imageData.data, imageData.width, imageData.height);
    cachedGradients = result.gradients;
    cachedWidth = result.w;
    cachedHeight = result.h;
    cachedImageId = imageId;
  }

  const w = cachedWidth;
  const h = cachedHeight;
  const gradients = cachedGradients;
  const thresh = 0.475 + (threshold / 100) * 0.125;

  const out = new Uint8ClampedArray(w * h * 4);

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const idx = i * 4;

      if (gradients[i] <= thresh) {
        out[idx] = out[idx + 1] = out[idx + 2] = 255;
        out[idx + 3] = 255;
        continue;
      }

      // Inline neighbor check
      let n = 0;
      if (gradients[i - w - 1] > thresh) n++;
      if (gradients[i - w] > thresh) n++;
      if (gradients[i - w + 1] > thresh) n++;
      if (gradients[i - 1] > thresh) n++;
      if (gradients[i + 1] > thresh) n++;
      if (gradients[i + w - 1] > thresh) n++;
      if (gradients[i + w] > thresh) n++;
      if (gradients[i + w + 1] > thresh) n++;

      out[idx] = out[idx + 1] = out[idx + 2] = n >= 2 ? 0 : 255;
      out[idx + 3] = 255;
    }
  }

  // Borders white
  for (let x = 0; x < w; x++) {
    out[x * 4] = out[x * 4 + 1] = out[x * 4 + 2] = 255; out[x * 4 + 3] = 255;
    const b = (h - 1) * w + x;
    out[b * 4] = out[b * 4 + 1] = out[b * 4 + 2] = 255; out[b * 4 + 3] = 255;
  }
  for (let y = 0; y < h; y++) {
    const l = y * w;
    out[l * 4] = out[l * 4 + 1] = out[l * 4 + 2] = 255; out[l * 4 + 3] = 255;
    const r = y * w + w - 1;
    out[r * 4] = out[r * 4 + 1] = out[r * 4 + 2] = 255; out[r * 4 + 3] = 255;
  }

  return new ImageData(out, w, h);
}

export function useImageProcessing(originalImageData) {
  const [contrast, setContrast] = useState(1.0);
  const [grayscale, setGrayscale] = useState(false);

  const [edgesEnabled, setEdgesEnabled] = useState(false);
  const [edgeThreshold, setEdgeThreshold] = useState(20);

  const [edgeMap, setEdgeMap] = useState(null);

  useEffect(() => {
    if (!originalImageData || !edgesEnabled) {
      setEdgeMap(null);
      return;
    }

    const result = detectEdges(originalImageData, edgeThreshold);
    setEdgeMap(result);
  }, [originalImageData, edgesEnabled, edgeThreshold]);

  return {
    edgeMap: edgesEnabled ? edgeMap : null,
    contrast,
    setContrast,
    grayscale,
    setGrayscale,
    edgesEnabled,
    setEdgesEnabled,
    edgeThreshold,
    setEdgeThreshold
  };
}
