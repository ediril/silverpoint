import { useState, useEffect, useMemo, useRef } from 'react';
import { processImage, applySobelEdgeDetection } from '../utils/imageProcessing';

/**
 * Hook for managing image processing state and cached results
 */
export function useImageProcessing(originalImageData) {
  // Processing settings
  const [contrast, setContrast] = useState(1.0);

  const [edgesEnabled, setEdgesEnabled] = useState(false);
  const [edgeThreshold, setEdgeThreshold] = useState(50);
  const [edgeThickness, setEdgeThickness] = useState(1);

  const [posterizeEnabled, setPosterizeEnabled] = useState(false);
  const [posterizeSteps, setPosterizeSteps] = useState(5);
  const [posterizeBlend, setPosterizeBlend] = useState(100);

  // Cached results
  const [processedImage, setProcessedImage] = useState(null);
  const [edgeMap, setEdgeMap] = useState(null);

  // Track last processed params to avoid unnecessary reprocessing
  const lastProcessedParams = useRef(null);
  const lastEdgeParams = useRef(null);

  // Process main image when settings change
  useEffect(() => {
    if (!originalImageData) {
      setProcessedImage(null);
      return;
    }

    const currentParams = {
      contrast,
      posterizeEnabled,
      posterizeSteps,
      posterizeBlend
    };

    // Check if params changed
    const paramsChanged = !lastProcessedParams.current ||
      JSON.stringify(currentParams) !== JSON.stringify(lastProcessedParams.current);

    if (!paramsChanged) return;

    // Use requestAnimationFrame for smoother performance
    const frameId = requestAnimationFrame(() => {
      const result = processImage(originalImageData, currentParams);
      setProcessedImage(result);
      lastProcessedParams.current = currentParams;
    });

    return () => cancelAnimationFrame(frameId);
  }, [originalImageData, contrast, posterizeEnabled, posterizeSteps, posterizeBlend]);

  // Process edge detection when settings change
  useEffect(() => {
    if (!originalImageData || !edgesEnabled) {
      setEdgeMap(null);
      return;
    }

    const currentParams = {
      threshold: edgeThreshold,
      thickness: edgeThickness
    };

    // Check if params changed
    const paramsChanged = !lastEdgeParams.current ||
      JSON.stringify(currentParams) !== JSON.stringify(lastEdgeParams.current);

    if (!paramsChanged && edgeMap) return;

    // Use requestAnimationFrame for smoother performance
    const frameId = requestAnimationFrame(() => {
      // Use processed image for edge detection if available, otherwise original
      const sourceData = processedImage || originalImageData;
      const result = applySobelEdgeDetection(sourceData, edgeThreshold, edgeThickness);
      setEdgeMap(result);
      lastEdgeParams.current = currentParams;
    });

    return () => cancelAnimationFrame(frameId);
  }, [originalImageData, processedImage, edgesEnabled, edgeThreshold, edgeThickness]);

  // Reset cached params when original image changes
  useEffect(() => {
    lastProcessedParams.current = null;
    lastEdgeParams.current = null;
  }, [originalImageData]);

  return {
    // Processed results
    processedImage: processedImage || originalImageData,
    edgeMap: edgesEnabled ? edgeMap : null,

    // Contrast
    contrast,
    setContrast,

    // Edge detection
    edgesEnabled,
    setEdgesEnabled,
    edgeThreshold,
    setEdgeThreshold,
    edgeThickness,
    setEdgeThickness,

    // Posterize
    posterizeEnabled,
    setPosterizeEnabled,
    posterizeSteps,
    setPosterizeSteps,
    posterizeBlend,
    setPosterizeBlend
  };
}
