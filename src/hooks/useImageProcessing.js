import { useState } from 'react';

// State management for image processing controls
// Emboss is handled directly by WebGL in the Canvas component
export function useImageProcessing() {
  const [contrast, setContrast] = useState(1.0);
  const [grayscale, setGrayscale] = useState(false);

  // Emboss mode state
  const [embossEnabled, setEmbossEnabled] = useState(false);
  const [embossStrength, setEmbossStrength] = useState(50); // 0-100
  const [embossColor, setEmbossColor] = useState(0); // 0=black, 1=light gray
  const [embossSobel, setEmbossSobel] = useState(false); // false=simple gradient, true=Sobel

  return {
    contrast,
    setContrast,
    grayscale,
    setGrayscale,
    // Emboss
    embossEnabled,
    setEmbossEnabled,
    embossStrength,
    setEmbossStrength,
    embossColor,
    setEmbossColor,
    embossSobel,
    setEmbossSobel
  };
}
