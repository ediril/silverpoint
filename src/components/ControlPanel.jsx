import { Paper, Stack, Divider, ScrollArea } from '@mantine/core';
import { GridControls } from './GridControls';
import { EdgeControls } from './EdgeControls';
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

  // Contrast/Image controls
  contrast,
  onContrastChange,
  grayscale,
  onGrayscaleChange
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
          />

          <Divider />

          <ContrastControls
            contrast={contrast}
            onContrastChange={onContrastChange}
            grayscale={grayscale}
            onGrayscaleChange={onGrayscaleChange}
          />
        </Stack>
      </ScrollArea>
    </Paper>
  );
}
