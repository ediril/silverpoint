import { useRef, useEffect } from 'react';
import { Text, Stack, Box } from '@mantine/core';
import { useResizeObserver } from '@mantine/hooks';
import { calculateGridArea, generateGridLines, generateCellLabels, getSubdivisionsPerCell } from '../utils/gridUtils';

/**
 * Main canvas component for rendering image and grid overlay
 */
// Module-level caches for offscreen canvases
let edgeCanvasCache = null;
let edgeCacheKey = null;
let processedImageCanvas = null;
let processedImageKey = null;
let lastCanvasWidth = 0;
let lastCanvasHeight = 0;

// Process image with contrast/grayscale - returns cached canvas
function getProcessedImage(image, imageDimensions, contrast, grayscale) {
  const key = `${imageDimensions.width}_${imageDimensions.height}_${contrast}_${grayscale}`;

  if (processedImageKey === key && processedImageCanvas) {
    return processedImageCanvas;
  }

  // Create/resize canvas
  if (!processedImageCanvas || processedImageCanvas.width !== imageDimensions.width || processedImageCanvas.height !== imageDimensions.height) {
    processedImageCanvas = document.createElement('canvas');
    processedImageCanvas.width = imageDimensions.width;
    processedImageCanvas.height = imageDimensions.height;
  }

  const ctx = processedImageCanvas.getContext('2d');
  ctx.drawImage(image, 0, 0);

  // Only process if needed
  if (grayscale || Math.abs(contrast - 1) >= 0.01) {
    const imageData = ctx.getImageData(0, 0, imageDimensions.width, imageDimensions.height);
    const data = imageData.data;

    if (grayscale) {
      for (let i = 0; i < data.length; i += 4) {
        const gray = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
        data[i] = gray;
        data[i + 1] = gray;
        data[i + 2] = gray;
      }
    }

    if (Math.abs(contrast - 1) >= 0.01) {
      if (contrast < 1) {
        for (let i = 0; i < data.length; i += 4) {
          data[i] = 128 + (data[i] - 128) * contrast;
          data[i + 1] = 128 + (data[i + 1] - 128) * contrast;
          data[i + 2] = 128 + (data[i + 2] - 128) * contrast;
        }
      } else {
        const strength = (contrast - 1) * 2;
        for (let i = 0; i < data.length; i += 4) {
          for (let c = 0; c < 3; c++) {
            const val = data[i + c] / 255;
            const curved = val < 0.5
              ? 0.5 * Math.pow(2 * val, 1 + strength)
              : 1 - 0.5 * Math.pow(2 * (1 - val), 1 + strength);
            data[i + c] = curved * 255;
          }
        }
      }
    }

    ctx.putImageData(imageData, 0, 0);
  }

  processedImageKey = key;
  return processedImageCanvas;
}

// Get cached edge canvas - only updates when edgeMap changes
function getEdgeCanvas(edgeMap) {
  if (!edgeMap) return null;

  // Use edgeMap reference as cache key (it's a new object when changed)
  if (edgeCacheKey === edgeMap && edgeCanvasCache) {
    return edgeCanvasCache;
  }

  if (!edgeCanvasCache || edgeCanvasCache.width !== edgeMap.width || edgeCanvasCache.height !== edgeMap.height) {
    edgeCanvasCache = document.createElement('canvas');
    edgeCanvasCache.width = edgeMap.width;
    edgeCanvasCache.height = edgeMap.height;
  }

  edgeCanvasCache.getContext('2d').putImageData(edgeMap, 0, 0);
  edgeCacheKey = edgeMap;
  return edgeCanvasCache;
}

export function Canvas({
  image,
  edgeMap,
  imageDimensions,
  zoom,
  panOffset,
  onWheel,
  onMouseDown,
  onMouseMove,
  onMouseUp,
  onMouseLeave,
  gridEnabled,
  gridLevel,
  onSizeChange,
  contrast = 1,
  grayscale = false
}) {
  const canvasRef = useRef(null);
  const [containerRef, containerRect] = useResizeObserver();

  // Single effect that renders whenever any dependency changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const width = containerRect.width;
    const height = containerRect.height;
    if (!width || !height) return;

    const ctx = canvas.getContext('2d');

    // Only set canvas size when it actually changes (setting clears the canvas - slow!)
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      lastCanvasWidth = width;
      lastCanvasHeight = height;
    }

    // Clear canvas
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(0, 0, width, height);

    if (!image || !imageDimensions.width) {
      return;
    }

    // Apply transform
    ctx.save();
    ctx.translate(panOffset.x, panOffset.y);
    ctx.scale(zoom, zoom);

    // Draw image or edge map (using cached canvases)
    if (edgeMap) {
      const edgeCanvas = getEdgeCanvas(edgeMap);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(edgeCanvas, 0, 0, imageDimensions.width, imageDimensions.height);
    } else {
      const processedCanvas = getProcessedImage(image, imageDimensions, contrast, grayscale);
      ctx.drawImage(processedCanvas, 0, 0);
    }

    // Calculate grid area (now covers full image)
    const gridArea = calculateGridArea(imageDimensions.width, imageDimensions.height);

    // Draw grid lines and labels (if enabled)
    if (gridEnabled) {

      // Draw grid lines
      const lines = generateGridLines(gridArea, gridLevel);

      // Sort lines by level (draw thicker lines last so they're on top)
      lines.sort((a, b) => b.level - a.level);

      lines.forEach(line => {
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.8)';
        ctx.lineWidth = line.weight / zoom;
        // Dotted line pattern (scaled by zoom)
        const dashSize = Math.max(2, 4 / zoom);
        ctx.setLineDash([dashSize, dashSize]);
        ctx.moveTo(line.x1, line.y1);
        ctx.lineTo(line.x2, line.y2);
        ctx.stroke();
      });
      ctx.setLineDash([]); // Reset dash pattern

      // Draw cell labels
      const labels = generateCellLabels(gridArea, gridLevel);
      const subsPerCell = getSubdivisionsPerCell(gridLevel);
      const subCellSize = gridArea.cellSize / subsPerCell;

      // Calculate font size based on cell size (readable but not dominant)
      const fontSize = Math.max(8, Math.min(subCellSize * 0.2, 16)) / zoom;

      labels.forEach(labelData => {
        const { x, y, label } = labelData;
        const padding = 4 / zoom;

        ctx.font = `bold ${fontSize}px monospace`;
        ctx.fillStyle = 'black';
        ctx.fillText(label, x + padding, y + padding + fontSize * 0.85);
      });

    }

    ctx.restore();
  }, [image, edgeMap, imageDimensions, zoom, panOffset, gridEnabled, gridLevel, contrast, grayscale, containerRect.width, containerRect.height]);

  // Pre-compute processed image when contrast/grayscale changes WHILE viewing edges
  // This ensures instant toggle when switching back to image view
  useEffect(() => {
    if (edgeMap && image && imageDimensions.width) {
      // Use requestIdleCallback if available (non-blocking), otherwise setTimeout
      if (typeof requestIdleCallback !== 'undefined') {
        const id = requestIdleCallback(() => {
          getProcessedImage(image, imageDimensions, contrast, grayscale);
        }, { timeout: 1000 });
        return () => cancelIdleCallback(id);
      } else {
        const id = setTimeout(() => {
          getProcessedImage(image, imageDimensions, contrast, grayscale);
        }, 100);
        return () => clearTimeout(id);
      }
    }
  }, [edgeMap, image, imageDimensions, contrast, grayscale]);

  // Handle wheel event with passive: false
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const handleWheelEvent = (e) => {
      e.preventDefault();
      onWheel(e);
    };

    canvas.addEventListener('wheel', handleWheelEvent, { passive: false });

    return () => {
      canvas.removeEventListener('wheel', handleWheelEvent);
    };
  }, [onWheel]);

  // Notify parent of size changes
  useEffect(() => {
    if (containerRect.width && containerRect.height && onSizeChange) {
      onSizeChange(containerRect.width, containerRect.height);
    }
  }, [containerRect.width, containerRect.height, onSizeChange]);

  // Placeholder when no image is loaded
  if (!image) {
    return (
      <Box
        ref={containerRef}
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#1a1a1a',
          minHeight: 400
        }}
      >
        <Stack align="center" gap="md">
          <Text size="xl" c="dimmed">
            No image loaded
          </Text>
          <Text size="sm" c="dimmed">
            Upload an image using the button above to get started
          </Text>
        </Stack>
      </Box>
    );
  }

  return (
    <Box
      ref={containerRef}
      style={{
        flex: 1,
        overflow: 'hidden',
        position: 'relative',
        minHeight: 400
      }}
    >
      <canvas
        ref={canvasRef}
        style={{
          display: 'block',
          width: '100%',
          height: '100%',
          cursor: 'grab'
        }}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
        onMouseLeave={onMouseLeave}
      />
    </Box>
  );
}
