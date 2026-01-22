import { useState, useEffect, useRef } from 'react';

export function useImageProcessing(originalImageData) {
  // Contrast is now applied via canvas filter in Canvas component
  const [contrast, setContrast] = useState(1.0);

  const [edgesEnabled, setEdgesEnabled] = useState(false);
  const [edgeThreshold, setEdgeThreshold] = useState(50);
  const [edgeThickness, setEdgeThickness] = useState(1);

  const [posterizeEnabled, setPosterizeEnabled] = useState(false);
  const [posterizeSteps, setPosterizeSteps] = useState(5);
  const [posterizeBlend, setPosterizeBlend] = useState(100);

  const [processedImage, setProcessedImage] = useState(null);
  const [edgeMap, setEdgeMap] = useState(null);

  const processingIdRef = useRef(0);

  // Process posterize only (contrast is CSS-based now)
  useEffect(() => {
    if (!originalImageData) {
      setProcessedImage(null);
      return;
    }

    if (!posterizeEnabled) {
      setProcessedImage(null);
      return;
    }

    const currentId = ++processingIdRef.current;

    const timeoutId = setTimeout(() => {
      const result = applyPosterize(originalImageData, posterizeSteps, posterizeBlend);
      if (currentId === processingIdRef.current) {
        setProcessedImage(result);
      }
    }, 100);

    return () => {
      clearTimeout(timeoutId);
      processingIdRef.current++;
    };
  }, [originalImageData, posterizeEnabled, posterizeSteps, posterizeBlend]);

  // Simple edge detection - runs synchronously but shows warning for large images
  useEffect(() => {
    if (!originalImageData || !edgesEnabled) {
      setEdgeMap(null);
      return;
    }

    const currentId = ++processingIdRef.current;

    // Warn user about large images
    const pixelCount = originalImageData.width * originalImageData.height;
    if (pixelCount > 2000000) {
      console.warn('Edge detection on large images may cause brief UI freeze');
    }

    const timeoutId = setTimeout(() => {
      const sourceData = processedImage || originalImageData;
      const result = applySimpleEdgeDetection(sourceData, edgeThreshold, edgeThickness);
      if (currentId === processingIdRef.current) {
        setEdgeMap(result);
      }
    }, 200);

    return () => {
      clearTimeout(timeoutId);
      processingIdRef.current++;
    };
  }, [originalImageData, processedImage, edgesEnabled, edgeThreshold, edgeThickness]);

  return {
    processedImage,
    edgeMap: edgesEnabled ? edgeMap : null,

    contrast,
    setContrast,

    edgesEnabled,
    setEdgesEnabled,
    edgeThreshold,
    setEdgeThreshold,
    edgeThickness,
    setEdgeThickness,

    posterizeEnabled,
    setPosterizeEnabled,
    posterizeSteps,
    setPosterizeSteps,
    posterizeBlend,
    setPosterizeBlend
  };
}

// Simple posterize implementation
function applyPosterize(imageData, steps, blend) {
  const { data, width, height } = imageData;
  const result = new ImageData(new Uint8ClampedArray(data), width, height);
  const resultData = result.data;

  const stepSize = 255 / (steps - 1);
  const blendFactor = blend / 100;

  for (let i = 0; i < data.length; i += 4) {
    const lum = 0.299 * data[i] + 0.587 * data[i+1] + 0.114 * data[i+2];
    const quantized = Math.round(lum / stepSize) * stepSize;
    const scale = lum > 0 ? (lum + (quantized - lum) * blendFactor) / lum : 1;

    resultData[i] = Math.min(255, data[i] * scale);
    resultData[i+1] = Math.min(255, data[i+1] * scale);
    resultData[i+2] = Math.min(255, data[i+2] * scale);
  }

  return result;
}

// Simple edge detection using gradient magnitude
function applySimpleEdgeDetection(imageData, threshold, thickness) {
  const { data, width, height } = imageData;

  // Convert to grayscale first
  const gray = new Uint8Array(width * height);
  for (let i = 0; i < width * height; i++) {
    const idx = i * 4;
    gray[i] = Math.round(0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2]);
  }

  // Compute gradient magnitude
  const edges = new Uint8Array(width * height);
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = y * width + x;
      const gx = gray[idx + 1] - gray[idx - 1];
      const gy = gray[idx + width] - gray[idx - width];
      const mag = Math.sqrt(gx * gx + gy * gy);
      edges[idx] = mag > threshold ? 1 : 0;
    }
  }

  // Dilate for thickness
  let result = edges;
  for (let d = 1; d < thickness; d++) {
    const dilated = new Uint8Array(width * height);
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const idx = y * width + x;
        if (result[idx] || result[idx-1] || result[idx+1] ||
            result[idx-width] || result[idx+width]) {
          dilated[idx] = 1;
        }
      }
    }
    result = dilated;
  }

  // Create output ImageData
  const output = new ImageData(width, height);
  for (let i = 0; i < result.length; i++) {
    if (result[i]) {
      output.data[i * 4] = 0;
      output.data[i * 4 + 1] = 0;
      output.data[i * 4 + 2] = 0;
      output.data[i * 4 + 3] = 255;
    }
  }

  return output;
}
