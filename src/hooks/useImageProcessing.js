import { useState, useEffect } from 'react';

export function useImageProcessing(originalImageData) {
  const [contrast, setContrast] = useState(1.0);
  const [grayscale, setGrayscale] = useState(false);

  const [edgesEnabled, setEdgesEnabled] = useState(false);
  const [edgeThreshold, setEdgeThreshold] = useState(30);

  const [edgeMap, setEdgeMap] = useState(null);

  // Compute edges with aggressive downsampling for speed
  useEffect(() => {
    console.log('[Edge Detection] Effect triggered:', {
      hasImageData: !!originalImageData,
      edgesEnabled,
      edgeThreshold
    });

    if (!originalImageData || !edgesEnabled) {
      setEdgeMap(null);
      return;
    }

    console.log('[Edge Detection] Starting processing...', {
      width: originalImageData.width,
      height: originalImageData.height
    });

    const startTime = performance.now();

    // Process asynchronously to not block UI
    requestAnimationFrame(() => {
      try {
        const result = detectEdgesFast(originalImageData, edgeThreshold);
        const elapsed = performance.now() - startTime;
        console.log('[Edge Detection] Complete in', elapsed.toFixed(1), 'ms', {
          resultWidth: result?.width,
          resultHeight: result?.height
        });
        setEdgeMap(result);
      } catch (err) {
        console.error('[Edge Detection] Error:', err);
      }
    });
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

// Fast edge detection with aggressive downsampling
function detectEdgesFast(imageData, threshold) {
  const { data, width, height } = imageData;

  // Downsample to max 500px for speed
  const maxSize = 500;
  const scale = Math.min(1, maxSize / Math.max(width, height));
  const w = Math.max(1, Math.round(width * scale));
  const h = Math.max(1, Math.round(height * scale));

  // Downsample and grayscale in one pass
  const gray = new Uint8Array(w * h);
  const stepX = width / w;
  const stepY = height / h;

  for (let y = 0; y < h; y++) {
    const srcY = Math.floor(y * stepY);
    for (let x = 0; x < w; x++) {
      const srcX = Math.floor(x * stepX);
      const i = (srcY * width + srcX) * 4;
      gray[y * w + x] = (data[i] * 77 + data[i + 1] * 150 + data[i + 2] * 29) >> 8;
    }
  }

  // Sobel edge detection
  const edges = new Uint8Array(w * h);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const gx = -gray[i - w - 1] + gray[i - w + 1]
               - 2 * gray[i - 1] + 2 * gray[i + 1]
               - gray[i + w - 1] + gray[i + w + 1];
      const gy = -gray[i - w - 1] - 2 * gray[i - w] - gray[i - w + 1]
               + gray[i + w - 1] + 2 * gray[i + w] + gray[i + w + 1];
      edges[i] = Math.sqrt(gx * gx + gy * gy) > threshold ? 1 : 0;
    }
  }

  // Create small output ImageData
  const output = new ImageData(w, h);
  const out = output.data;
  for (let i = 0; i < edges.length; i++) {
    const idx = i * 4;
    if (edges[i]) {
      out[idx] = 0;
      out[idx + 1] = 0;
      out[idx + 2] = 0;
      out[idx + 3] = 255;
    }
  }

  return output;
}
