import { useRef, useEffect, useCallback } from 'react';
import { Text, Stack, Box } from '@mantine/core';
import { useResizeObserver } from '@mantine/hooks';
import { calculateGridArea, generateGridLines, generateCellLabels, getCellCount } from '../utils/gridUtils';

/**
 * Main canvas component for rendering image and grid overlay
 */
export function Canvas({
  image,
  processedImage,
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
  gridOpacity,
  gridLevel,
  onSizeChange
}) {
  const canvasRef = useRef(null);
  const [containerRef, containerRect] = useResizeObserver();
  const animationFrameRef = useRef(null);

  // Store container dimensions in a ref to avoid re-creating render callback
  const containerSizeRef = useRef({ width: 0, height: 0 });
  if (containerRect.width && containerRect.height) {
    containerSizeRef.current = { width: containerRect.width, height: containerRect.height };
  }

  // Render everything to canvas
  const render = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const { width, height } = containerSizeRef.current;

    if (!width || !height) return;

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

    // 1. Draw processed image (or original if no processing)
    if (processedImage) {
      // Create a temporary canvas for the processed image
      const tempCanvas = document.createElement('canvas');
      tempCanvas.width = processedImage.width;
      tempCanvas.height = processedImage.height;
      const tempCtx = tempCanvas.getContext('2d');
      tempCtx.putImageData(processedImage, 0, 0);
      ctx.drawImage(tempCanvas, 0, 0);
    } else {
      ctx.drawImage(image, 0, 0);
    }

    // 2. Draw edge overlay (if enabled)
    if (edgeMap) {
      const edgeCanvas = document.createElement('canvas');
      edgeCanvas.width = edgeMap.width;
      edgeCanvas.height = edgeMap.height;
      const edgeCtx = edgeCanvas.getContext('2d');
      edgeCtx.putImageData(edgeMap, 0, 0);
      ctx.drawImage(edgeCanvas, 0, 0);
    }

    // Calculate grid area
    const gridArea = calculateGridArea(imageDimensions.width, imageDimensions.height);

    // 3. Draw dim overlay on non-grid margins
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';

    // Left margin
    if (gridArea.left > 0) {
      ctx.fillRect(0, 0, gridArea.left, imageDimensions.height);
    }

    // Right margin
    const rightMarginStart = gridArea.left + gridArea.size;
    if (rightMarginStart < imageDimensions.width) {
      ctx.fillRect(rightMarginStart, 0, imageDimensions.width - rightMarginStart, imageDimensions.height);
    }

    // Top margin
    if (gridArea.top > 0) {
      ctx.fillRect(gridArea.left, 0, gridArea.size, gridArea.top);
    }

    // Bottom margin
    const bottomMarginStart = gridArea.top + gridArea.size;
    if (bottomMarginStart < imageDimensions.height) {
      ctx.fillRect(gridArea.left, bottomMarginStart, gridArea.size, imageDimensions.height - bottomMarginStart);
    }

    // 4 & 5. Draw grid lines and labels (if enabled)
    if (gridEnabled) {
      ctx.globalAlpha = gridOpacity;

      // Draw grid lines
      const lines = generateGridLines(gridArea, gridLevel);

      // Sort lines by level (draw thicker lines last so they're on top)
      lines.sort((a, b) => b.level - a.level);

      lines.forEach(line => {
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.lineWidth = line.weight / zoom; // Adjust for zoom to keep consistent appearance
        ctx.moveTo(line.x1, line.y1);
        ctx.lineTo(line.x2, line.y2);
        ctx.stroke();
      });

      // Draw cell labels
      const labels = generateCellLabels(gridArea, gridLevel);
      const cellCount = getCellCount(gridLevel);
      const cellSize = gridArea.size / cellCount;

      // Calculate font size based on cell size (readable but not dominant)
      const fontSize = Math.max(8, Math.min(cellSize * 0.2, 16)) / zoom;

      labels.forEach(labelData => {
        const { x, y, label } = labelData;
        const padding = 4 / zoom;

        ctx.font = `${fontSize}px monospace`;

        // Measure text for background
        const textMetrics = ctx.measureText(label);
        const textWidth = textMetrics.width;
        const textHeight = fontSize;

        // Draw semi-transparent background
        ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
        ctx.fillRect(x + padding, y + padding, textWidth + padding * 2, textHeight + padding);

        // Draw text
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.fillText(label, x + padding * 2, y + padding + textHeight * 0.85);
      });

      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }, [image, processedImage, edgeMap, imageDimensions, zoom, panOffset, gridEnabled, gridOpacity, gridLevel]);

  // Render on changes using requestAnimationFrame
  useEffect(() => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
    animationFrameRef.current = requestAnimationFrame(render);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [render]);

  // Re-render when container size changes
  useEffect(() => {
    if (containerRect.width && containerRect.height) {
      containerSizeRef.current = { width: containerRect.width, height: containerRect.height };
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      animationFrameRef.current = requestAnimationFrame(render);
    }
  }, [containerRect.width, containerRect.height, render]);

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
