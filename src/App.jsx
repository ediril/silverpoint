import { useState, useCallback, useEffect } from 'react';
import {
  MantineProvider,
  AppShell,
  Group,
  Title,
  Button,
  FileButton,
  Box,
  Text
} from '@mantine/core';
import { useLocalStorage, useViewportSize } from '@mantine/hooks';
import '@mantine/core/styles.css';

import { Canvas } from './components/Canvas';
import { ControlPanel } from './components/ControlPanel';
import { useImageLoader } from './hooks/useImageLoader';
import { usePanZoom } from './hooks/usePanZoom';
import { useImageProcessing } from './hooks/useImageProcessing';

const MIN_WIDTH = 900;

function App() {
  const { width: viewportWidth } = useViewportSize();

  // Image loading
  const {
    image,
    imageData,
    imageDimensions,
    isLoading,
    error,
    loadImage
  } = useImageLoader();

  // Canvas size state
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });

  // Pan/Zoom
  const {
    zoom,
    panOffset,
    fitToView,
    handleWheel,
    handleMouseDown,
    handleMouseMove,
    handleMouseUp,
    handleMouseLeave
  } = usePanZoom(imageDimensions, canvasSize);

  // Grid settings with persistence
  const [gridEnabled, setGridEnabled] = useLocalStorage({
    key: 'sketch-helper-grid-enabled',
    defaultValue: true
  });
  const [gridOpacity, setGridOpacity] = useLocalStorage({
    key: 'sketch-helper-grid-opacity',
    defaultValue: 0.7
  });
  const [gridLevel, setGridLevel] = useLocalStorage({
    key: 'sketch-helper-grid-level',
    defaultValue: 0
  });

  // Image processing
  const {
    processedImage,
    edgeMap,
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
  } = useImageProcessing(imageData);

  // Fit to view when image is loaded or canvas size changes
  useEffect(() => {
    if (image && canvasSize.width > 0) {
      fitToView();
    }
  }, [image, canvasSize.width, canvasSize.height]);

  // Handle file drop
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

  // Track canvas size via ResizeObserver in the component
  const handleCanvasSizeChange = useCallback((width, height) => {
    setCanvasSize({ width, height });
  }, []);

  // Show message for small screens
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
              Please use a desktop browser for the best experience.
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
            <Title order={3}>Sketch Helper</Title>

            <Group>
              <FileButton
                onChange={loadImage}
                accept="image/jpeg,image/png,image/webp"
              >
                {(props) => (
                  <Button {...props} variant="filled" loading={isLoading}>
                    Upload Image
                  </Button>
                )}
              </FileButton>

              <Button
                variant="light"
                onClick={fitToView}
                disabled={!image}
              >
                Fit to View
              </Button>
            </Group>
          </Group>
        </AppShell.Header>

        <AppShell.Main
          style={{
            height: 'calc(100vh - 60px)',
            display: 'flex'
          }}
        >
          <Box
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden'
            }}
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
              processedImage={processedImage}
              edgeMap={edgeMap}
              imageDimensions={imageDimensions}
              zoom={zoom}
              panOffset={panOffset}
              onWheel={handleWheel}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseLeave}
              gridEnabled={gridEnabled}
              gridOpacity={gridOpacity}
              gridLevel={gridLevel}
              onSizeChange={handleCanvasSizeChange}
            />
          </Box>

          <ControlPanel
            // Grid controls
            gridEnabled={gridEnabled}
            onGridEnabledChange={setGridEnabled}
            gridOpacity={gridOpacity}
            onGridOpacityChange={setGridOpacity}
            gridLevel={gridLevel}
            onGridLevelChange={setGridLevel}

            // Edge controls
            edgesEnabled={edgesEnabled}
            onEdgesEnabledChange={setEdgesEnabled}
            edgeThreshold={edgeThreshold}
            onEdgeThresholdChange={setEdgeThreshold}
            edgeThickness={edgeThickness}
            onEdgeThicknessChange={setEdgeThickness}

            // Value controls
            posterizeEnabled={posterizeEnabled}
            onPosterizeEnabledChange={setPosterizeEnabled}
            posterizeSteps={posterizeSteps}
            onPosterizeStepsChange={setPosterizeSteps}
            posterizeBlend={posterizeBlend}
            onPosterizeBlendChange={setPosterizeBlend}

            // Contrast controls
            contrast={contrast}
            onContrastChange={setContrast}
          />
        </AppShell.Main>
      </AppShell>
    </MantineProvider>
  );
}

export default App;
