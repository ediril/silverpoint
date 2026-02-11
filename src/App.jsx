import { useState, useCallback, useEffect, useRef } from 'react';
import {
  MantineProvider,
  AppShell,
  Group,
  Title,
  Button,
  FileButton,
  Box,
  Text,
  ActionIcon,
  Tooltip,
  Menu
} from '@mantine/core';
import { useLocalStorage, useViewportSize } from '@mantine/hooks';
import '@mantine/core/styles.css';

import { Canvas } from './components/Canvas';
import { ControlPanel } from './components/ControlPanel';
import { useImageLoader } from './hooks/useImageLoader';
import { usePanZoom } from './hooks/usePanZoom';
import { useImageProcessing } from './hooks/useImageProcessing';
import { useIOSBridge } from './hooks/useIOSBridge';
import { calculateGridArea } from './utils/gridUtils';
import { drawGridOverlay } from './utils/drawGridOverlay';
import { renderEdgesWebGL } from './utils/webglEdgeRenderer';
import { renderEmbossWebGL } from './utils/webglEmbossRenderer';
import { detectEdges } from './utils/edgeDetection';

import jenniferImageUrl from './assets/people/jennifer.jpg';
import einsteinImageUrl from './assets/people/einstein.jpeg';

const MIN_WIDTH = 600; // Lowered for iPad support

function App() {
  const { width: viewportWidth } = useViewportSize();
  const [panelCollapsed, setPanelCollapsed] = useLocalStorage({
    key: 'sketch-helper-panel-collapsed',
    defaultValue: false
  });

  const {
    image,
    imageName,
    imageDimensions,
    isLoading,
    error,
    loadImage,
    loadImageFromUrl
  } = useImageLoader();

  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });
  const [isPrinting, setIsPrinting] = useState(false);

  // iOS bridge for drawing controls
  const {
    isIOSApp,
    drawingEnabled,
    setDrawingEnabled,
    tool: drawingTool,
    setTool: setDrawingTool,
    strokeWidth,
    setStrokeWidth,
    strokeOpacity,
    setStrokeOpacity,
    strokeColor,
    setStrokeColor,
    clearDrawing
  } = useIOSBridge();

  const {
    zoom,
    panOffset,
    fitToView,
    handleWheel,
    handleMouseDown,
    handleMouseMove,
    handleMouseUp,
    handleMouseLeave,
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd
  } = usePanZoom(imageDimensions, canvasSize);

  const [gridEnabled, setGridEnabled] = useLocalStorage({
    key: 'sketch-helper-grid-enabled',
    defaultValue: true
  });
  const [gridLevel, setGridLevel] = useLocalStorage({
    key: 'sketch-helper-grid-level',
    defaultValue: 0
  });
  const [gridLightMode, setGridLightMode] = useLocalStorage({
    key: 'sketch-helper-grid-light-mode',
    defaultValue: false
  });
  const [gridShowLabels, setGridShowLabels] = useLocalStorage({
    key: 'sketch-helper-grid-show-labels',
    defaultValue: true
  });
  const [gridCellCount, setGridCellCount] = useLocalStorage({
    key: 'sketch-helper-grid-cell-count',
    defaultValue: 2
  });
  useEffect(() => {
    if (typeof gridCellCount !== 'number') return;
    if (gridCellCount < 2) setGridCellCount(2);
    if (gridCellCount > 4) setGridCellCount(4);
  }, [gridCellCount, setGridCellCount]);

  const {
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
    embossEnabled,
    setEmbossEnabled,
    embossStrength,
    setEmbossStrength,
    embossBackground,
    setEmbossBackground,
    embossColor,
    setEmbossColor
  } = useImageProcessing();

  // Start each session with defaults (ignore previously-saved localStorage params)
  useEffect(() => {
    setGridEnabled(true);
    setGridLevel(0);
    setGridLightMode(false);
    setGridShowLabels(true);
    setGridCellCount(2);

    setContrast(1.0);
    setGrayscale(false);
    setEdgesEnabled(false);
    setEdgeThreshold(22);
    setEdgeLightness(0);

    setEmbossEnabled(false);
    setEmbossStrength(50);
    setEmbossBackground(1);
    setEmbossColor(0);

    setDrawingEnabled(true);
    setDrawingTool('pencil');
    setStrokeWidth(3);
    setStrokeOpacity(1);
    setStrokeColor('#000000');
    clearDrawing();
  }, [
    setGridEnabled,
    setGridLevel,
    setGridLightMode,
    setGridShowLabels,
    setGridCellCount,
    setContrast,
    setGrayscale,
    setEdgesEnabled,
    setEdgeThreshold,
    setEdgeLightness,
    setEmbossEnabled,
    setEmbossStrength,
    setEmbossBackground,
    setEmbossColor,
    setDrawingEnabled,
    setDrawingTool,
    setStrokeWidth,
    setStrokeOpacity,
    setStrokeColor,
    clearDrawing
  ]);

  const prevImageRef = useRef(null);
  useEffect(() => {
    if (image && image !== prevImageRef.current && canvasSize.width > 0) {
      prevImageRef.current = image;

      // Reset parameters to defaults for each newly loaded image
      setGridEnabled(true);
      setGridLevel(0);
      setGridLightMode(false);
      setGridShowLabels(true);
      setGridCellCount(2);

      setContrast(1.0);
      setGrayscale(false);
      setEdgesEnabled(false);
      setEdgeThreshold(22);
      setEdgeLightness(0);

      setEmbossEnabled(false);
      setEmbossStrength(50);
      setEmbossBackground(1);
      setEmbossColor(0);

      setDrawingEnabled(true);
      setDrawingTool('pencil');
      setStrokeWidth(3);
      setStrokeOpacity(1);
      setStrokeColor('#000000');
      clearDrawing();

      fitToView();
    }
  }, [
    image,
    canvasSize.width,
    canvasSize.height,
    fitToView,
    setGridEnabled,
    setGridLevel,
    setGridLightMode,
    setGridShowLabels,
    setGridCellCount,
    setContrast,
    setGrayscale,
    setEdgesEnabled,
    setEdgeThreshold,
    setEdgeLightness,
    setEmbossEnabled,
    setEmbossStrength,
    setEmbossBackground,
    setEmbossColor,
    setDrawingEnabled,
    setDrawingTool,
    setStrokeWidth,
    setStrokeOpacity,
    setStrokeColor,
    clearDrawing
  ]);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) {
      loadImage(file);
    }
  }, [loadImage]);

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
  }, []);

  const handleCanvasSizeChange = useCallback((width, height) => {
    setCanvasSize(prev => {
      if (prev.width === width && prev.height === height) {
        return prev;
      }
      return { width, height };
    });
  }, []);

  const handlePrint = useCallback(async () => {
    if (!image || isPrinting) return;

    const imageWidth = imageDimensions.width;
    const imageHeight = imageDimensions.height;
    if (!imageWidth || !imageHeight) return;

    setIsPrinting(true);
    let didEndPrinting = false;
    const endPrinting = () => {
      if (didEndPrinting) return;
      didEndPrinting = true;
      setIsPrinting(false);
    };

    try {
      const maxPixels = 10_000_000; // keep memory bounded
      const desiredScale = Math.min(2, window.devicePixelRatio || 1);
      const maxScale = Math.sqrt(maxPixels / (imageWidth * imageHeight));
      const scale = Math.max(0.25, Math.min(desiredScale, maxScale));

      const outputWidth = Math.max(1, Math.round(imageWidth * scale));
      const outputHeight = Math.max(1, Math.round(imageHeight * scale));

      const compositeCanvas = document.createElement('canvas');
      compositeCanvas.width = outputWidth;
      compositeCanvas.height = outputHeight;
      const ctx = compositeCanvas.getContext('2d', { alpha: false });
      if (!ctx) {
        endPrinting();
        return;
      }

      // Base layer: full image fit-to-page (ignore current pan/zoom)
      if (embossEnabled) {
        // Render emboss effect
        const embossCanvas = document.createElement('canvas');
        embossCanvas.width = outputWidth;
        embossCanvas.height = outputHeight;
        const didRender = renderEmbossWebGL(
          embossCanvas,
          image,
          embossStrength,
          { x: 0, y: 0 },
          scale,
          { width: imageWidth, height: imageHeight },
          embossBackground,
          embossColor
        );
        if (didRender) {
          ctx.drawImage(embossCanvas, 0, 0);
        } else {
          // Fallback: just draw white background if WebGL fails
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, outputWidth, outputHeight);
        }
      } else if (edgesEnabled) {
        const edgeCanvas = document.createElement('canvas');
        edgeCanvas.width = outputWidth;
        edgeCanvas.height = outputHeight;
        const didRender = renderEdgesWebGL(
          edgeCanvas,
          image,
          edgeThreshold,
          contrast,
          { x: 0, y: 0 },
          scale,
          { width: imageWidth, height: imageHeight },
          edgeLightness
        );
        if (didRender) {
          ctx.drawImage(edgeCanvas, 0, 0);
        } else {
          // WebGL can fail on some offscreen canvases/GPUs; fall back to CPU edge detection.
          const srcCanvas = document.createElement('canvas');
          srcCanvas.width = imageWidth;
          srcCanvas.height = imageHeight;
          const srcCtx = srcCanvas.getContext('2d');
          if (!srcCtx) {
            endPrinting();
            return;
          }

          const filterParts = [];
          if (contrast !== 1) filterParts.push(`contrast(${contrast})`);
          if (grayscale) filterParts.push('grayscale(1)');
          srcCtx.filter = filterParts.join(' ') || 'none';
          srcCtx.drawImage(image, 0, 0);
          srcCtx.filter = 'none';

          const imageData = srcCtx.getImageData(0, 0, imageWidth, imageHeight);
          const edgeImageData = detectEdges(imageData, edgeThreshold, edgeLightness);

          const edges2dCanvas = document.createElement('canvas');
          edges2dCanvas.width = edgeImageData.width;
          edges2dCanvas.height = edgeImageData.height;
          const edges2dCtx = edges2dCanvas.getContext('2d');
          if (!edges2dCtx) {
            endPrinting();
            return;
          }
          edges2dCtx.putImageData(edgeImageData, 0, 0);
          ctx.drawImage(edges2dCanvas, 0, 0, outputWidth, outputHeight);
        }
      } else {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, outputWidth, outputHeight);

        const filterParts = [];
        if (grayscale) filterParts.push('grayscale(1)');
        if (contrast !== 1) filterParts.push(`contrast(${contrast})`);
        ctx.filter = filterParts.join(' ') || 'none';
        ctx.drawImage(image, 0, 0, outputWidth, outputHeight);
        ctx.filter = 'none';
      }

      // Overlay: full-image grid (ignore current pan/zoom)
      if (gridEnabled) {
        ctx.save();
        ctx.scale(scale, scale);
        const gridArea = calculateGridArea(imageWidth, imageHeight, gridCellCount);
        drawGridOverlay(ctx, gridArea, gridLevel, scale, gridLightMode, gridShowLabels);
        ctx.restore();
      }

      const blob = await new Promise((resolve) => compositeCanvas.toBlob(resolve, 'image/png'));
      if (!blob) {
        // Likely a tainted canvas (cross-origin image without CORS). Fall back to printing the raw image URL.
        const fallbackUrl = image?.src;
        if (fallbackUrl) {
          const iframe = document.createElement('iframe');
          iframe.style.position = 'fixed';
          iframe.style.left = '-10000px';
          iframe.style.top = '0';
          // Give the print document a real viewport; some print engines won't center correctly in a 0x0 iframe.
          iframe.style.width = '1000px';
          iframe.style.height = '1000px';
          iframe.style.border = '0';
          iframe.setAttribute('aria-hidden', 'true');
          document.body.appendChild(iframe);

          const doc = iframe.contentDocument || iframe.contentWindow?.document;
          const win = iframe.contentWindow;
          if (!doc || !win) {
            iframe.remove();
            endPrinting();
            return;
          }

          const title = imageName || 'Sketch Helper';
          const safeTitle = title.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
          doc.open();
          doc.write(`<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${safeTitle}</title>
    <style>
      @page { margin: 0; }
      :root { --print-pad: 12mm; }
      html, body { height: 100%; width: 100%; margin: 0; }
      html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      body { background: #fff; overflow: hidden; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      .frame { position: fixed; top: var(--print-pad); right: var(--print-pad); bottom: var(--print-pad); left: var(--print-pad); overflow: hidden; }
      img { position: absolute; top: 0; right: 0; bottom: 0; left: 0; margin: auto; max-width: 100%; max-height: 100%; width: auto; height: auto; display: block; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    </style>
  </head>
  <body>
    <div class="frame">
      <img id="print-image" alt="${safeTitle}" />
    </div>
  </body>
</html>`);
          doc.close();
          const imgEl = doc.getElementById('print-image');
          if (!imgEl) {
            iframe.remove();
            endPrinting();
            return;
          }

          const cleanup = () => {
            iframe.remove();
            endPrinting();
          };
          const cleanupTimeout = setTimeout(cleanup, 30_000);
          win.addEventListener('afterprint', () => {
            clearTimeout(cleanupTimeout);
            cleanup();
          }, { once: true });

          imgEl.onload = () => {
            win.focus();
            win.print();
          };
          imgEl.onerror = () => {
            clearTimeout(cleanupTimeout);
            cleanup();
          };
          imgEl.src = fallbackUrl;
          return;
        }

        endPrinting();
        return;
      }

      const objectUrl = URL.createObjectURL(blob);

      const iframe = document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.left = '-10000px';
      iframe.style.top = '0';
      // Give the print document a real viewport; some print engines won't center correctly in a 0x0 iframe.
      iframe.style.width = '1000px';
      iframe.style.height = '1000px';
      iframe.style.border = '0';
      iframe.setAttribute('aria-hidden', 'true');
      document.body.appendChild(iframe);

      const doc = iframe.contentDocument || iframe.contentWindow?.document;
      const win = iframe.contentWindow;
      if (!doc || !win) {
        URL.revokeObjectURL(objectUrl);
        iframe.remove();
        endPrinting();
        return;
      }

      const title = imageName || 'Sketch Helper';
      const safeTitle = title.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
      doc.open();
      doc.write(`<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${safeTitle}</title>
    <style>
      @page { margin: 0; }
      :root { --print-pad: 12mm; }
      html, body { height: 100%; width: 100%; margin: 0; }
      html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      body { background: #fff; overflow: hidden; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      .frame { position: fixed; top: var(--print-pad); right: var(--print-pad); bottom: var(--print-pad); left: var(--print-pad); overflow: hidden; }
      img { position: absolute; top: 0; right: 0; bottom: 0; left: 0; margin: auto; max-width: 100%; max-height: 100%; width: auto; height: auto; display: block; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    </style>
  </head>
  <body>
    <div class="frame">
      <img id="print-image" alt="${safeTitle}" />
    </div>
  </body>
</html>`);
      doc.close();

      const imgEl = doc.getElementById('print-image');
      if (!imgEl) {
        URL.revokeObjectURL(objectUrl);
        iframe.remove();
        endPrinting();
        return;
      }

      const cleanup = () => {
        URL.revokeObjectURL(objectUrl);
        iframe.remove();
        endPrinting();
      };
      // Some browsers render print preview asynchronously and may re-fetch resources;
      // keep the object URL alive until after printing (plus a fallback timeout).
      const cleanupTimeout = setTimeout(cleanup, 30_000);
      win.addEventListener('afterprint', () => {
        clearTimeout(cleanupTimeout);
        cleanup();
      }, { once: true });

      imgEl.onload = () => {
        win.focus();
        win.print();
      };
      imgEl.onerror = () => {
        clearTimeout(cleanupTimeout);
        cleanup();
      };
      imgEl.src = objectUrl;
    } catch (err) {
      endPrinting();
      throw err;
    }
  }, [
    contrast,
    edgesEnabled,
    edgeThreshold,
    edgeLightness,
    embossEnabled,
    embossStrength,
    embossBackground,
    embossColor,
    grayscale,
    gridEnabled,
    gridCellCount,
    gridLevel,
    gridLightMode,
    gridShowLabels,
    image,
    imageDimensions.width,
    imageDimensions.height,
    imageName,
    isPrinting,
  ]);

  if (viewportWidth < MIN_WIDTH && viewportWidth > 0) {
    return (
      <MantineProvider defaultColorScheme="dark">
        <Box
          style={{
            height: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
            textAlign: 'center'
          }}
        >
          <div>
            <Title order={2} mb="md">Desktop Required</Title>
            <Text c="dimmed">
              This application requires a screen width of at least {MIN_WIDTH}px.
            </Text>
          </div>
        </Box>
      </MantineProvider>
    );
  }

  return (
    <MantineProvider defaultColorScheme="dark">
      <AppShell
        header={{ height: 60 }}
        padding={0}
        style={{ height: '100vh' }}
      >
        <AppShell.Header>
          <Group h="100%" px="md" justify="space-between">
            <Group gap="xs" wrap="nowrap" style={{ minWidth: 0 }}>
              <Title order={3}>Sketch Helper</Title>
              {imageName && (
                <Tooltip label={imageName}>
                  <Text
                    size="sm"
                    c="dimmed"
                    truncate
                    style={{ maxWidth: 320 }}
                  >
                    {imageName}
                  </Text>
                </Tooltip>
              )}
            </Group>

            <Group>
              <FileButton onChange={loadImage} accept="image/jpeg,image/png,image/webp">
                {(props) => (
                  <Button {...props} variant="filled" loading={isLoading}>
                    Load Image
                  </Button>
                )}
              </FileButton>

              <Menu withinPortal position="bottom-end">
                <Menu.Target>
                  <Button variant="light" loading={isLoading}>
                    Sample Images
                  </Button>
                </Menu.Target>
                <Menu.Dropdown>
                  <Menu.Item onClick={() => loadImageFromUrl(jenniferImageUrl, 'Jennifer (built-in)')}>
                    Jennifer
                  </Menu.Item>
                  <Menu.Item onClick={() => loadImageFromUrl(einsteinImageUrl, 'Einstein (built-in)')}>
                    Einstein
                  </Menu.Item>
                </Menu.Dropdown>
              </Menu>

              <Button variant="light" onClick={fitToView} disabled={!image}>
                Fit to View
              </Button>

              <Button variant="light" onClick={handlePrint} disabled={!image || isPrinting} loading={isPrinting}>
                Print
              </Button>

              <Tooltip label={panelCollapsed ? 'Show Controls' : 'Hide Controls'}>
                <ActionIcon
                  variant="light"
                  size="lg"
                  onClick={() => setPanelCollapsed(!panelCollapsed)}
                >
                  {panelCollapsed ? '◀' : '▶'}
                </ActionIcon>
              </Tooltip>
            </Group>
          </Group>
        </AppShell.Header>

        <AppShell.Main style={{ height: 'calc(100vh - 60px)', position: 'relative' }}>
          <Box
            style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
          >
            {error && (
              <Box p="xs" bg="red.9">
                <Text size="sm" c="white">{error}</Text>
              </Box>
            )}

            <Canvas
              image={image}
              edgesEnabled={edgesEnabled}
              edgeThreshold={edgeThreshold}
              edgeLightness={edgeLightness}
              embossEnabled={embossEnabled}
              embossStrength={embossStrength}
              embossBackground={embossBackground}
              embossColor={embossColor}
              imageDimensions={imageDimensions}
              zoom={zoom}
              panOffset={panOffset}
              onWheel={handleWheel}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseLeave}
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
              gridEnabled={gridEnabled}
              gridLevel={gridLevel}
              gridLightMode={gridLightMode}
              gridShowLabels={gridShowLabels}
              gridCellCount={gridCellCount}
              onSizeChange={handleCanvasSizeChange}
              contrast={contrast}
              grayscale={grayscale}
            />
          </Box>

            <ControlPanel
              collapsed={panelCollapsed}
            gridEnabled={gridEnabled}
            onGridEnabledChange={setGridEnabled}
            gridLevel={gridLevel}
            onGridLevelChange={setGridLevel}
            gridLightMode={gridLightMode}
            onGridLightModeChange={setGridLightMode}
            gridShowLabels={gridShowLabels}
            onGridShowLabelsChange={setGridShowLabels}
            gridCellCount={gridCellCount}
            onGridCellCountChange={setGridCellCount}
              edgesEnabled={edgesEnabled}
              onEdgesEnabledChange={setEdgesEnabled}
              edgeThreshold={edgeThreshold}
              onEdgeThresholdChange={setEdgeThreshold}
              edgeLightness={edgeLightness}
              onEdgeLightnessChange={setEdgeLightness}
              embossEnabled={embossEnabled}
              onEmbossEnabledChange={setEmbossEnabled}
              embossStrength={embossStrength}
              onEmbossStrengthChange={setEmbossStrength}
              embossBackground={embossBackground}
              onEmbossBackgroundChange={setEmbossBackground}
              embossColor={embossColor}
              onEmbossColorChange={setEmbossColor}
              contrast={contrast}
              onContrastChange={setContrast}
              grayscale={grayscale}
              onGrayscaleChange={setGrayscale}
            // iOS drawing controls
            isIOSApp={isIOSApp}
            drawingEnabled={drawingEnabled}
            onDrawingEnabledChange={setDrawingEnabled}
            drawingTool={drawingTool}
            onDrawingToolChange={setDrawingTool}
            strokeWidth={strokeWidth}
            onStrokeWidthChange={setStrokeWidth}
            strokeOpacity={strokeOpacity}
            onStrokeOpacityChange={setStrokeOpacity}
            strokeColor={strokeColor}
            onStrokeColorChange={setStrokeColor}
            onClearDrawing={clearDrawing}
          />
        </AppShell.Main>
      </AppShell>
    </MantineProvider>
  );
}

export default App;
