import { useState } from 'react';

// State management for image processing controls
// Edge detection is handled directly by WebGL in the Canvas component
export function useImageProcessing() {
  const [contrast, setContrast] = useState(1.0);
  const [grayscale, setGrayscale] = useState(false);
  const [edgesEnabled, setEdgesEnabled] = useState(false);
  const [edgeThreshold, setEdgeThreshold] = useState(22);
  const [edgeLightness, setEdgeLightness] = useState(0); // 0..1 (0=black, 1=white)

  return {
    contrast,
    setContrast,
    grayscale,
    setGrayscale,
    edgesEnabled,
    setEdgesEnabled,
    edgeThreshold,
    setEdgeThreshold,
    edgeLightness,
    setEdgeLightness
  };
}
