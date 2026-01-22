import { useState, useEffect } from 'react';
import { detectEdges, clearEdgeCache } from '../utils/edgeDetection';

export function useImageProcessing(originalImageData) {
  const [contrast, setContrast] = useState(1.0);
  const [grayscale, setGrayscale] = useState(false);

  const [edgesEnabled, setEdgesEnabled] = useState(false);
  const [edgeThreshold, setEdgeThreshold] = useState(20);

  const [edgeMap, setEdgeMap] = useState(null);

  // Compute edges - gradients are cached, threshold is instant
  useEffect(() => {
    if (!originalImageData || !edgesEnabled) {
      setEdgeMap(null);
      clearEdgeCache();
      return;
    }

    // detectEdges caches gradients internally - only threshold application runs on repeat calls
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
