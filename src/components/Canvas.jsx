import { useRef, useEffect } from 'react';
import { Text, Stack, Box } from '@mantine/core';
import { useResizeObserver } from '@mantine/hooks';
import { calculateGridArea, generateGridLines, generateCellLabels, getSubdivisionsPerCell } from '../utils/gridUtils';
import { renderEdgesWebGL } from '../utils/webglEdgeRenderer';

/**
 * Canvas with GPU-accelerated rendering:
 * - CSS filters for contrast/grayscale (instant, hardware accelerated)
 * - WebGL for edge detection (renders directly to GPU, no CPU readback)
 */

// Draw grid overlay
function drawGrid(ctx, gridArea, gridLevel, zoom, lightMode, showLabels) {
  const lines = generateGridLines(gridArea, gridLevel);
  lines.sort((a, b) => b.level - a.level);

  const color = lightMode ? 'rgba(255, 255, 255, 0.8)' : 'rgba(0, 0, 0, 0.8)';

  lines.forEach(line => {
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = line.weight / zoom;
    const dashSize = Math.max(2, 4 / zoom);
    ctx.setLineDash([dashSize, dashSize]);
    ctx.moveTo(line.x1, line.y1);
    ctx.lineTo(line.x2, line.y2);
    ctx.stroke();
  });
  ctx.setLineDash([]);

  if (showLabels) {
    const labels = generateCellLabels(gridArea, gridLevel);
    const subsPerCell = getSubdivisionsPerCell(gridLevel);
    const subCellSize = gridArea.cellSize / subsPerCell;
    const fontScaleByLevel = [0.24, 0.23, 0.26][gridLevel] ?? 0.24;
    const minFontByLevel = [11, 10, 12][gridLevel] ?? 10;
    const maxFontByLevel = [18, 16, 18][gridLevel] ?? 16;
    const fontSize = Math.max(minFontByLevel, Math.min(subCellSize * fontScaleByLevel, maxFontByLevel)) / zoom;

    labels.forEach(({ x, y, label }) => {
      const padding = 4 / zoom;
      ctx.font = `bold ${fontSize}px monospace`;
      const textX = x + padding;
      const textY = y + padding + fontSize * 0.85;

      // Scale outline width with font size for consistent appearance
      ctx.lineWidth = fontSize * 0.25;
      ctx.lineJoin = 'round';
      ctx.miterLimit = 2;
      if (lightMode) {
        // White text with black outline
        ctx.strokeStyle = 'black';
        ctx.fillStyle = 'white';
      } else {
        // Black text with white outline
        ctx.strokeStyle = 'white';
        ctx.fillStyle = 'black';
      }
      ctx.strokeText(label, textX, textY);
      ctx.fillText(label, textX, textY);
    });
  }
}

export function Canvas({
  image,
  edgesEnabled,
  edgeThreshold,
  imageDimensions,
  zoom,
  panOffset,
  onWheel,
  onMouseDown,
  onMouseMove,
  onMouseUp,
  onMouseLeave,
  onTouchStart,
  onTouchMove,
  onTouchEnd,
  gridEnabled,
  gridLevel,
  gridLightMode,
  gridShowLabels,
  gridCellCount = 2,
  onSizeChange,
  contrast = 1,
  grayscale = false
}) {
  const imageCanvasRef = useRef(null);
  const edgeCanvasRef = useRef(null);
  const gridCanvasRef = useRef(null);
  const [containerRef, containerRect] = useResizeObserver();
  const showEdges = edgesEnabled && image;

  // Build CSS filter string for GPU-accelerated contrast/grayscale
  const cssFilter = [
    grayscale ? 'grayscale(1)' : '',
    contrast !== 1 ? `contrast(${contrast})` : ''
  ].filter(Boolean).join(' ') || 'none';

  // Instant visibility toggle via direct DOM manipulation
  useEffect(() => {
    if (imageCanvasRef.current) {
      imageCanvasRef.current.style.visibility = showEdges ? 'hidden' : 'visible';
    }
    if (edgeCanvasRef.current) {
      edgeCanvasRef.current.style.visibility = showEdges ? 'visible' : 'hidden';
    }
  }, [showEdges]);

  // Render image layer (just draws image, CSS handles contrast/grayscale)
  useEffect(() => {
    const canvas = imageCanvasRef.current;
    if (!canvas || !containerRect.width || !containerRect.height) return;
    if (!image || !imageDimensions.width) return;

    const ctx = canvas.getContext('2d');

    if (canvas.width !== containerRect.width || canvas.height !== containerRect.height) {
      canvas.width = containerRect.width;
      canvas.height = containerRect.height;
    }

    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.translate(panOffset.x, panOffset.y);
    ctx.scale(zoom, zoom);

    // Just draw the image - CSS filter handles contrast/grayscale (GPU accelerated)
    ctx.drawImage(image, 0, 0);

    ctx.restore();
  }, [image, imageDimensions, zoom, panOffset, containerRect.width, containerRect.height]);

  // Render edge layer using WebGL (GPU-accelerated, no CPU readback)
  useEffect(() => {
    const canvas = edgeCanvasRef.current;
    if (!canvas || !containerRect.width || !containerRect.height) return;
    if (!showEdges) return;

    if (canvas.width !== containerRect.width || canvas.height !== containerRect.height) {
      canvas.width = containerRect.width;
      canvas.height = containerRect.height;
    }

    renderEdgesWebGL(canvas, image, edgeThreshold, contrast, panOffset, zoom, imageDimensions);
  }, [image, edgeThreshold, contrast, imageDimensions, zoom, panOffset, containerRect.width, containerRect.height, showEdges]);

  // Render grid layer (separate so it's not affected by image filters)
  useEffect(() => {
    const canvas = gridCanvasRef.current;
    if (!canvas || !containerRect.width || !containerRect.height) return;
    if (!image || !imageDimensions.width) return;

    const ctx = canvas.getContext('2d');

    if (canvas.width !== containerRect.width || canvas.height !== containerRect.height) {
      canvas.width = containerRect.width;
      canvas.height = containerRect.height;
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (gridEnabled) {
      ctx.save();
      ctx.translate(panOffset.x, panOffset.y);
      ctx.scale(zoom, zoom);

      const gridArea = calculateGridArea(imageDimensions.width, imageDimensions.height, gridCellCount);
      drawGrid(ctx, gridArea, gridLevel, zoom, gridLightMode, gridShowLabels);

      ctx.restore();
    }
  }, [image, imageDimensions, zoom, panOffset, gridEnabled, gridLevel, gridLightMode, gridShowLabels, gridCellCount, containerRect.width, containerRect.height]);

  // Handle wheel event
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleWheelEvent = (e) => {
      e.preventDefault();
      onWheel(e);
    };

    container.addEventListener('wheel', handleWheelEvent, { passive: false });
    return () => container.removeEventListener('wheel', handleWheelEvent);
  }, [onWheel, containerRef]);

  // Notify parent of size changes
  useEffect(() => {
    if (containerRect.width && containerRect.height && onSizeChange) {
      onSizeChange(containerRect.width, containerRect.height);
    }
  }, [containerRect.width, containerRect.height, onSizeChange]);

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
          <Text size="xl" c="dimmed">No image loaded</Text>
          <Text size="sm" c="dimmed">Upload an image using the button above to get started</Text>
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
      onMouseDown={onMouseDown}
      onMouseMove={onMouseMove}
      onMouseUp={onMouseUp}
      onMouseLeave={onMouseLeave}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
    >
      {/* Image layer - CSS filter for GPU-accelerated contrast/grayscale */}
      <canvas
        ref={imageCanvasRef}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          cursor: 'grab',
          filter: cssFilter
        }}
      />
      {/* Edge layer - WebGL rendered with contrast applied in shader */}
      <canvas
        ref={edgeCanvasRef}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          cursor: 'grab',
          visibility: 'hidden',
          pointerEvents: 'none'
        }}
      />
      {/* Grid layer (on top, not affected by filters) */}
      <canvas
        ref={gridCanvasRef}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          cursor: 'grab',
          pointerEvents: 'none'
        }}
      />
    </Box>
  );
}
