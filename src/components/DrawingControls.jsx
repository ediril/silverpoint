import { Stack, Text, Switch, Slider, SegmentedControl, Button, ColorInput, Group } from '@mantine/core';

/**
 * Drawing controls for iOS PencilKit integration
 * Sends messages to native iOS app via webkit message handler
 */
export function DrawingControls({
  drawingEnabled,
  onDrawingEnabledChange,
  tool,
  onToolChange,
  strokeWidth,
  onStrokeWidthChange,
  strokeOpacity,
  onStrokeOpacityChange,
  strokeColor,
  onStrokeColorChange,
  onClearDrawing
}) {
  return (
    <Stack gap="sm">
      <Group justify="space-between">
        <Text fw={500}>Drawing</Text>
        <Switch
          checked={drawingEnabled}
          onChange={(e) => onDrawingEnabledChange(e.currentTarget.checked)}
          size="sm"
        />
      </Group>

      {drawingEnabled && (
        <>
          <Text size="sm" c="dimmed">Tool</Text>
          <SegmentedControl
            value={tool}
            onChange={onToolChange}
            data={[
              { label: 'Pencil', value: 'pencil' },
              { label: 'Eraser', value: 'eraser' }
            ]}
            fullWidth
            size="xs"
          />

          <Text size="sm" c="dimmed">Stroke Width: {strokeWidth}pt</Text>
          <Slider
            value={strokeWidth}
            onChange={onStrokeWidthChange}
            min={1}
            max={20}
            step={1}
            size="sm"
          />

          <Text size="sm" c="dimmed">Opacity: {Math.round(strokeOpacity * 100)}%</Text>
          <Slider
            value={strokeOpacity}
            onChange={onStrokeOpacityChange}
            min={0.1}
            max={1}
            step={0.1}
            size="sm"
          />

          <Text size="sm" c="dimmed">Color</Text>
          <ColorInput
            value={strokeColor}
            onChange={onStrokeColorChange}
            format="hex"
            swatches={['#000000', '#ffffff', '#ff0000', '#0000ff']}
            swatchesPerRow={4}
            size="xs"
            styles={{ input: { width: '100%' } }}
          />

          <Button
            variant="light"
            color="red"
            size="xs"
            onClick={onClearDrawing}
            fullWidth
            mt="xs"
          >
            Clear Drawing
          </Button>
        </>
      )}
    </Stack>
  );
}
