// Edge detection Web Worker - runs off main thread for smooth UI

function quantize(value, levels) {
  const step = 1.0 / levels;
  return Math.floor(value / step) * step;
}

function computeGradients(data, width, height) {
  // Higher resolution for finer edges - 768px max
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
      const luminance = (data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114) / 255;
      gray[y * w + x] = quantize(luminance, 8);
    }
  }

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

function applyThreshold(gradients, w, h, threshold) {
  const thresh = 0.475 + (threshold / 100) * 0.125;

  // Single pass: threshold + noise removal combined
  const out = new Uint8ClampedArray(w * h * 4);

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;

      if (gradients[i] <= thresh) {
        const idx = i * 4;
        out[idx] = out[idx + 1] = out[idx + 2] = 255;
        out[idx + 3] = 255;
        continue;
      }

      // Count edge neighbors inline
      let neighbors = 0;
      if (gradients[i - w - 1] > thresh) neighbors++;
      if (gradients[i - w] > thresh) neighbors++;
      if (gradients[i - w + 1] > thresh) neighbors++;
      if (gradients[i - 1] > thresh) neighbors++;
      if (gradients[i + 1] > thresh) neighbors++;
      if (gradients[i + w - 1] > thresh) neighbors++;
      if (gradients[i + w] > thresh) neighbors++;
      if (gradients[i + w + 1] > thresh) neighbors++;

      const idx = i * 4;
      if (neighbors >= 2) {
        out[idx] = out[idx + 1] = out[idx + 2] = 0;
      } else {
        out[idx] = out[idx + 1] = out[idx + 2] = 255;
      }
      out[idx + 3] = 255;
    }
  }

  // Fill borders white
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

  return { data: out, width: w, height: h };
}

let cachedGradients = null;
let cachedWidth = 0;
let cachedHeight = 0;
let cachedImageId = null;

self.onmessage = function(e) {
  const { imageData, threshold, imageId } = e.data;

  if (cachedImageId !== imageId) {
    const result = computeGradients(imageData.data, imageData.width, imageData.height);
    cachedGradients = result.gradients;
    cachedWidth = result.width;
    cachedHeight = result.height;
    cachedImageId = imageId;
  }

  const result = applyThreshold(cachedGradients, cachedWidth, cachedHeight, threshold);

  self.postMessage({
    data: result.data,
    width: result.width,
    height: result.height
  }, [result.data.buffer]);
};
