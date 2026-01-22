import { Paper, Stack, Divider, ScrollArea } from '@mantine/core';
import { GridControls } from './GridControls';
import { EdgeControls } from './EdgeControls';
import { ValueControls } from './ValueControls';
import { ContrastControls } from './ContrastControls';

/**
 * Right sidebar with all image and grid controls
 */
export function ControlPanel({
  // Grid controls
  gridEnabled,
  onGridEnabledChange,
  gridOpacity,
  onGridOpacityChange,
  gridLevel,
  onGridLevelChange,

  // Edge controls
  edgesEnabled,
  onEdgesEnabledChange,
  edgeThreshold,
  onEdgeThresholdChange,
  edgeThickness,
  onEdgeThicknessChange,

  // Value/Posterize controls
  posterizeEnabled,
  onPosterizeEnabledChange,
  posterizeSteps,
  onPosterizeStepsChange,
  posterizeBlend,
  onPosterizeBlendChange,

  // Contrast controls
  contrast,
  onContrastChange
}) {
  return (
    <Paper
      shadow="md"
      p="md"
      style={{
        width: 280,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        flexShrink: 0
      }}
    >
      <ScrollArea style={{ flex: 1 }} offsetScrollbars>
        <Stack gap="lg">
          <GridControls
            enabled={gridEnabled}
            onEnabledChange={onGridEnabledChange}
            opacity={gridOpacity}
            onOpacityChange={onGridOpacityChange}
            level={gridLevel}
            onLevelChange={onGridLevelChange}
          />

          <Divider />

          <EdgeControls
            enabled={edgesEnabled}
            onEnabledChange={onEdgesEnabledChange}
            threshold={edgeThreshold}
            onThresholdChange={onEdgeThresholdChange}
            thickness={edgeThickness}
            onThicknessChange={onEdgeThicknessChange}
          />

          <Divider />

          <ValueControls
            enabled={posterizeEnabled}
            onEnabledChange={onPosterizeEnabledChange}
            steps={posterizeSteps}
            onStepsChange={onPosterizeStepsChange}
            blend={posterizeBlend}
            onBlendChange={onPosterizeBlendChange}
          />

          <Divider />

          <ContrastControls
            contrast={contrast}
            onContrastChange={onContrastChange}
          />
        </Stack>
      </ScrollArea>
    </Paper>
  );
}
