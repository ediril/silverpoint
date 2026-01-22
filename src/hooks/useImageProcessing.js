import { useState, useEffect, useRef } from 'react';
import { processImage, applySobelEdgeDetection } from '../utils/imageProcessing';

export function useImageProcessing(originalImageData) {
  const [contrast, setContrast] = useState(1.0);

  const [edgesEnabled, setEdgesEnabled] = useState(false);
  const [edgeThreshold, setEdgeThreshold] = useState(50);
  const [edgeThickness, setEdgeThickness] = useState(1);

  const [posterizeEnabled, setPosterizeEnabled] = useState(false);
  const [posterizeSteps, setPosterizeSteps] = useState(5);
  const [posterizeBlend, setPosterizeBlend] = useState(100);

  const [processedImage, setProcessedImage] = useState(null);
  const [edgeMap, setEdgeMap] = useState(null);

  const lastProcessedParams = useRef(null);
  const lastEdgeParams = useRef(null);
  const lastImageDataRef = useRef(null);

  // Process main image when settings change
  useEffect(() => {
    if (!originalImageData) {
      setProcessedImage(null);
      return;
    }

    // Skip processing if contrast is 1.0 and posterize is disabled
    const needsProcessing = contrast !== 1.0 || posterizeEnabled;

    if (!needsProcessing) {
      setProcessedImage(null); // Use original directly
      lastProcessedParams.current = null;
      return;
    }

    const currentParams = {
      contrast,
      posterizeEnabled,
      posterizeSteps,
      posterizeBlend
    };

    const imageChanged = originalImageData !== lastImageDataRef.current;
    const paramsChanged = !lastProcessedParams.current ||
      JSON.stringify(currentParams) !== JSON.stringify(lastProcessedParams.current);

    if (!paramsChanged && !imageChanged) return;

    // Defer processing to avoid blocking UI
    const timeoutId = setTimeout(() => {
      const result = processImage(originalImageData, currentParams);
      setProcessedImage(result);
      lastProcessedParams.current = currentParams;
      lastImageDataRef.current = originalImageData;
    }, 50);

    return () => clearTimeout(timeoutId);
  }, [originalImageData, contrast, posterizeEnabled, posterizeSteps, posterizeBlend]);

  // Process edge detection when enabled
  useEffect(() => {
    if (!originalImageData || !edgesEnabled) {
      setEdgeMap(null);
      return;
    }

    const currentParams = {
      threshold: edgeThreshold,
      thickness: edgeThickness
    };

    const paramsChanged = !lastEdgeParams.current ||
      JSON.stringify(currentParams) !== JSON.stringify(lastEdgeParams.current);

    if (!paramsChanged && edgeMap) return;

    // Defer edge detection
    const timeoutId = setTimeout(() => {
      const sourceData = processedImage || originalImageData;
      const result = applySobelEdgeDetection(sourceData, edgeThreshold, edgeThickness);
      setEdgeMap(result);
      lastEdgeParams.current = currentParams;
    }, 100);

    return () => clearTimeout(timeoutId);
  }, [originalImageData, processedImage, edgesEnabled, edgeThreshold, edgeThickness, edgeMap]);

  // Reset when original image changes
  useEffect(() => {
    lastProcessedParams.current = null;
    lastEdgeParams.current = null;
  }, [originalImageData]);

  return {
    // Return null for processedImage when no processing needed (Canvas will use original)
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
