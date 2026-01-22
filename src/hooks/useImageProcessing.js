import { useState } from 'react';

// State management for image processing controls
// Edge detection is handled directly by WebGL in the Canvas component
export function useImageProcessing() {
  const [contrast, setContrast] = useState(1.0);
  const [grayscale, setGrayscale] = useState(false);
  const [edgesEnabled, setEdgesEnabled] = useState(false);
  const [edgeThreshold, setEdgeThreshold] = useState(20);

  return {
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
