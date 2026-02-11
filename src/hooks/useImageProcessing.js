import { useState } from 'react';

// State management for image processing controls
// Edge detection and emboss are handled directly by WebGL in the Canvas component
export function useImageProcessing() {
  const [contrast, setContrast] = useState(1.0);
  const [grayscale, setGrayscale] = useState(false);
  const [edgesEnabled, setEdgesEnabled] = useState(false);
  const [edgeThreshold, setEdgeThreshold] = useState(22);
  const [edgeLightness, setEdgeLightness] = useState(0); // 0..1 (0=black, 1=white)

  // Emboss mode state
  const [embossEnabled, setEmbossEnabled] = useState(false);
  const [embossStrength, setEmbossStrength] = useState(50); // 0-100
  const [embossBackground, setEmbossBackground] = useState(1); // 0=gray, 1=white
  const [embossColor, setEmbossColor] = useState(0); // 0=black, 1=light gray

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
    setEdgeLightness,
    // Emboss
    embossEnabled,
    setEmbossEnabled,
    embossStrength,
    setEmbossStrength,
    embossBackground,
    setEmbossBackground,
    embossColor,
    setEmbossColor
  };
}
