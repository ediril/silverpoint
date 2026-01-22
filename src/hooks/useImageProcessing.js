import { useState, useEffect } from 'react';
import { detectEdgesWebGL } from '../utils/webglEdgeDetection';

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

    // Use WebGL for GPU-accelerated edge detection
    const result = detectEdgesWebGL(originalImageData, edgeThreshold);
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
