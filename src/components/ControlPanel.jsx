import { Paper, Stack, Divider, ScrollArea } from '@mantine/core';
import { GridControls } from './GridControls';
import { EmbossControls } from './EmbossControls';
import { ContrastControls } from './ContrastControls';
import { DrawingControls } from './DrawingControls';
import { LoomisControls } from './LoomisControls';

/**
 * Right sidebar with all image and grid controls
 */
export function ControlPanel({
  collapsed,

  // Loomis controls
  loomisEnabled,
  onLoomisEnabledChange,
  loomisParams,
  loomisOptions,
  onLoomisOptionsChange,
  onLoomisResetPose,
  onLoomisResetThirds,
  onLoomisResetAll,

  // Grid controls
  gridEnabled,
  onGridEnabledChange,
  gridLevel,
  onGridLevelChange,
  gridLightMode,
  onGridLightModeChange,
  gridShowLabels,
  onGridShowLabelsChange,
  gridCellCount,
  onGridCellCountChange,

  // Emboss controls
  embossEnabled,
  onEmbossEnabledChange,
  embossStrength,
  onEmbossStrengthChange,
  embossColor,
  onEmbossColorChange,
  embossSobel,
  onEmbossSobelChange,

  // Contrast/Image controls
  contrast,
  onContrastChange,
  grayscale,
  onGrayscaleChange,

  // Drawing controls (iOS only)
  isIOSApp,
  drawingEnabled,
  onDrawingEnabledChange,
  drawingTool,
  onDrawingToolChange,
  strokeWidth,
  onStrokeWidthChange,
  strokeOpacity,
  onStrokeOpacityChange,
  strokeColor,
  onStrokeColorChange,
  onClearDrawing
}) {
  return (
    <Paper
      shadow="md"
      p="md"
      style={{
        position: 'fixed',
        right: 0,
        top: 60,
        bottom: 0,
        width: 280,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        transform: collapsed ? 'translateX(100%)' : 'translateX(0)',
        transition: 'transform 150ms ease'
      }}
    >
      <ScrollArea style={{ flex: 1 }} offsetScrollbars scrollbarSize={8} scrollbars="y">
        <Stack gap="lg">
          <LoomisControls
            enabled={loomisEnabled}
            onEnabledChange={onLoomisEnabledChange}
            params={loomisParams}
            options={loomisOptions}
            onOptionsChange={onLoomisOptionsChange}
            onResetPose={onLoomisResetPose}
            onResetThirds={onLoomisResetThirds}
            onResetAll={onLoomisResetAll}
          />

          <Divider />

          <GridControls
            enabled={gridEnabled}
            onEnabledChange={onGridEnabledChange}
            level={gridLevel}
            onLevelChange={onGridLevelChange}
            lightMode={gridLightMode}
            onLightModeChange={onGridLightModeChange}
            showLabels={gridShowLabels}
            onShowLabelsChange={onGridShowLabelsChange}
            cellCount={gridCellCount}
            onCellCountChange={onGridCellCountChange}
          />

          <Divider />

          <EmbossControls
            enabled={embossEnabled}
            onEnabledChange={onEmbossEnabledChange}
            strength={embossStrength}
            onStrengthChange={onEmbossStrengthChange}
            color={embossColor}
            onColorChange={onEmbossColorChange}
            useSobel={embossSobel}
            onUseSobelChange={onEmbossSobelChange}
          />

          <Divider />

          <ContrastControls
            contrast={contrast}
            onContrastChange={onContrastChange}
            grayscale={grayscale}
            onGrayscaleChange={onGrayscaleChange}
          />

          {isIOSApp && (
            <>
              <Divider />

              <DrawingControls
                drawingEnabled={drawingEnabled}
                onDrawingEnabledChange={onDrawingEnabledChange}
                tool={drawingTool}
                onToolChange={onDrawingToolChange}
                strokeWidth={strokeWidth}
                onStrokeWidthChange={onStrokeWidthChange}
                strokeOpacity={strokeOpacity}
                onStrokeOpacityChange={onStrokeOpacityChange}
                strokeColor={strokeColor}
                onStrokeColorChange={onStrokeColorChange}
                onClearDrawing={onClearDrawing}
              />
            </>
          )}
        </Stack>
      </ScrollArea>
    </Paper>
  );
}
