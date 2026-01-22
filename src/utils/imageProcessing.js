/**
 * Image processing utilities for the Sketch Helper app
 */

/**
 * Convert RGB to grayscale
 */
function rgbToGray(r, g, b) {
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

/**
 * RGB to HSL conversion
 */
function rgbToHsl(r, g, b) {
  r /= 255;
  g /= 255;
  b /= 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h, s;
  const l = (max + min) / 2;

  if (max === min) {
    h = s = 0;
  } else {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);

    switch (max) {
      case r:
        h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
        break;
      case g:
        h = ((b - r) / d + 2) / 6;
        break;
      case b:
        h = ((r - g) / d + 4) / 6;
        break;
    }
  }

  return [h, s, l];
}

/**
 * HSL to RGB conversion
 */
function hslToRgb(h, s, l) {
  let r, g, b;

  if (s === 0) {
    r = g = b = l;
  } else {
    const hue2rgb = (p, q, t) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };

    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;

    r = hue2rgb(p, q, h + 1 / 3);
    g = hue2rgb(p, q, h);
    b = hue2rgb(p, q, h - 1 / 3);
  }

  return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
}

/**
 * Apply contrast adjustment to image data
 * Formula: ((pixel - 128) * contrast) + 128
 */
export function applyContrast(imageData, contrast) {
  const data = imageData.data;
  const result = new ImageData(
    new Uint8ClampedArray(data),
    imageData.width,
    imageData.height
  );
  const resultData = result.data;

  for (let i = 0; i < data.length; i += 4) {
    resultData[i] = Math.max(0, Math.min(255, ((data[i] - 128) * contrast) + 128));
    resultData[i + 1] = Math.max(0, Math.min(255, ((data[i + 1] - 128) * contrast) + 128));
    resultData[i + 2] = Math.max(0, Math.min(255, ((data[i + 2] - 128) * contrast) + 128));
    // Alpha unchanged
  }

  return result;
}

/**
 * Apply value simplification (posterization)
 * Quantizes lightness into N bands - optimized version
 */
export function applyPosterize(imageData, steps, blend) {
  const data = imageData.data;
  const width = imageData.width;
  const height = imageData.height;
  const result = new ImageData(
    new Uint8ClampedArray(data),
    width,
    height
  );
  const resultData = result.data;

  const blendFactor = blend / 100;
  const stepSize = 255 / (steps - 1);

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    // Fast luminance calculation
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;

    // Quantize luminance
    const quantizedLum = Math.round(lum / stepSize) * stepSize;

    // Scale factor to adjust RGB while preserving color
    const scale = lum > 0 ? quantizedLum / lum : 1;

    // Blend between original and quantized
    const finalScale = 1 + (scale - 1) * blendFactor;

    resultData[i] = Math.min(255, r * finalScale);
    resultData[i + 1] = Math.min(255, g * finalScale);
    resultData[i + 2] = Math.min(255, b * finalScale);
  }

  return result;
}

/**
 * Apply Sobel edge detection
 * Returns a binary edge map as ImageData (black lines on transparent)
 */
export function applySobelEdgeDetection(imageData, threshold, thickness) {
  const width = imageData.width;
  const height = imageData.height;
  const data = imageData.data;

  // First convert to grayscale
  const gray = new Float32Array(width * height);
  for (let i = 0; i < width * height; i++) {
    const idx = i * 4;
    gray[i] = rgbToGray(data[idx], data[idx + 1], data[idx + 2]);
  }

  // Sobel kernels
  const sobelX = [-1, 0, 1, -2, 0, 2, -1, 0, 1];
  const sobelY = [-1, -2, -1, 0, 0, 0, 1, 2, 1];

  // Apply Sobel filter
  const magnitude = new Float32Array(width * height);

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      let gx = 0;
      let gy = 0;

      for (let ky = -1; ky <= 1; ky++) {
        for (let kx = -1; kx <= 1; kx++) {
          const idx = (y + ky) * width + (x + kx);
          const kernelIdx = (ky + 1) * 3 + (kx + 1);
          gx += gray[idx] * sobelX[kernelIdx];
          gy += gray[idx] * sobelY[kernelIdx];
        }
      }

      magnitude[y * width + x] = Math.sqrt(gx * gx + gy * gy);
    }
  }

  // Threshold to binary
  const binary = new Uint8Array(width * height);
  for (let i = 0; i < magnitude.length; i++) {
    binary[i] = magnitude[i] > threshold ? 1 : 0;
  }

  // Apply dilation for thickness
  let dilated = binary;
  for (let d = 1; d < thickness; d++) {
    const newDilated = new Uint8Array(width * height);
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const idx = y * width + x;
        if (dilated[idx] ||
            dilated[idx - 1] || dilated[idx + 1] ||
            dilated[idx - width] || dilated[idx + width]) {
          newDilated[idx] = 1;
        }
      }
    }
    dilated = newDilated;
  }

  // Create output ImageData (black lines on transparent background)
  const result = new ImageData(width, height);
  const resultData = result.data;

  for (let i = 0; i < dilated.length; i++) {
    const idx = i * 4;
    if (dilated[i]) {
      resultData[idx] = 0;     // R
      resultData[idx + 1] = 0; // G
      resultData[idx + 2] = 0; // B
      resultData[idx + 3] = 255; // A
    } else {
      resultData[idx + 3] = 0; // Transparent
    }
  }

  return result;
}

/**
 * Process image with all enabled effects
 * Applied in order: contrast -> posterize
 */
export function processImage(imageData, options) {
  const {
    contrast = 1.0,
    posterizeEnabled = false,
    posterizeSteps = 5,
    posterizeBlend = 100
  } = options;

  let result = imageData;

  // Apply contrast first
  if (contrast !== 1.0) {
    result = applyContrast(result, contrast);
  }

  // Apply posterization
  if (posterizeEnabled) {
    result = applyPosterize(result, posterizeSteps, posterizeBlend);
  }

  return result;
}
