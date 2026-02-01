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
    setEdgeThreshold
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
