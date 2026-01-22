import { useRef, useEffect } from 'react';
import { Text, Stack, Box } from '@mantine/core';
import { useResizeObserver } from '@mantine/hooks';
import { calculateGridArea, generateGridLines, generateCellLabels, getSubdivisionsPerCell } from '../utils/gridUtils';

// Apply grayscale filter
function applyGrayscale(ctx, width, height) {
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;

  for (let i = 0; i < data.length; i += 4) {
    const gray = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
    data[i] = gray;
    data[i + 1] = gray;
    data[i + 2] = gray;
  }

  ctx.putImageData(imageData, 0, 0);
}

// Manual contrast adjustment for browsers that don't support ctx.filter (Safari/WebKit)
function applyContrast(ctx, width, height, contrast) {
  if (Math.abs(contrast - 1) < 0.01) return; // No change needed (with tolerance)

  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;

  if (contrast < 1) {
    // Reduce contrast: move values toward 128
    for (let i = 0; i < data.length; i += 4) {
      data[i] = Math.round(128 + (data[i] - 128) * contrast);
      data[i + 1] = Math.round(128 + (data[i + 1] - 128) * contrast);
      data[i + 2] = Math.round(128 + (data[i + 2] - 128) * contrast);
    }
  } else {
    // Increase contrast: use S-curve for more natural look
    // Map 1-2 slider range to stronger effect
    const strength = (contrast - 1) * 2; // 0 to 2

    for (let i = 0; i < data.length; i += 4) {
      for (let c = 0; c < 3; c++) {
        const val = data[i + c] / 255; // Normalize to 0-1
        // S-curve: pushes midtones toward black or white
        const curved = val < 0.5
          ? 0.5 * Math.pow(2 * val, 1 + strength)
          : 1 - 0.5 * Math.pow(2 * (1 - val), 1 + strength);
        data[i + c] = Math.round(curved * 255);
      }
    }
  }

  ctx.putImageData(imageData, 0, 0);
}

/**
 * Main canvas component for rendering image and grid overlay
 */
// Cached offscreen canvases (module level for persistence)
let edgeCanvasCache = null;
let imageCanvasCache = null;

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

    // Set canvas size to match container
    canvas.width = width;
    canvas.height = height;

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

    // 1. Draw image or edge map
    if (edgeMap) {
      // Reuse cached canvas for edge map
      if (!edgeCanvasCache || edgeCanvasCache.width !== edgeMap.width || edgeCanvasCache.height !== edgeMap.height) {
        edgeCanvasCache = document.createElement('canvas');
        edgeCanvasCache.width = edgeMap.width;
        edgeCanvasCache.height = edgeMap.height;
      }
      const edgeCtx = edgeCanvasCache.getContext('2d');
      edgeCtx.putImageData(edgeMap, 0, 0);

      // Scale up with smoothing for softer look
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(edgeCanvasCache, 0, 0, imageDimensions.width, imageDimensions.height);
    } else {
      // Reuse cached canvas for image processing
      if (!imageCanvasCache || imageCanvasCache.width !== imageDimensions.width || imageCanvasCache.height !== imageDimensions.height) {
        imageCanvasCache = document.createElement('canvas');
        imageCanvasCache.width = imageDimensions.width;
        imageCanvasCache.height = imageDimensions.height;
      }
      const offCtx = imageCanvasCache.getContext('2d');

      offCtx.drawImage(image, 0, 0);

      // Apply grayscale if enabled
      if (grayscale) {
        applyGrayscale(offCtx, imageDimensions.width, imageDimensions.height);
      }

      // Apply contrast manually (WebKit doesn't support ctx.filter)
      applyContrast(offCtx, imageDimensions.width, imageDimensions.height, contrast);

      ctx.drawImage(imageCanvasCache, 0, 0);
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
