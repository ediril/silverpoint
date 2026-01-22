import { Switch, Slider, Stack, Text } from '@mantine/core';

/**
 * Edge detection controls
 */
export function EdgeControls({
  enabled,
  onEnabledChange,
  threshold,
  onThresholdChange,
  thickness,
  onThicknessChange
}) {
  return (
    <Stack gap="sm">
      <Text fw={600} size="sm">EDGES</Text>

      <Switch
        label="Show Edges"
        checked={enabled}
        onChange={(e) => onEnabledChange(e.currentTarget.checked)}
      />

      <div>
        <Text size="xs" c="dimmed" mb={4}>
          Threshold: {threshold}
        </Text>
        <Slider
          value={threshold}
          onChange={onThresholdChange}
          min={0}
          max={255}
          step={5}
          disabled={!enabled}
          marks={[
            { value: 0, label: '0' },
            { value: 128, label: '128' },
            { value: 255, label: '255' }
          ]}
        />
        <Text size="xs" c="dimmed" mt={4}>
          Higher = fewer edges
        </Text>
      </div>

      <div>
        <Text size="xs" c="dimmed" mb={4}>
          Thickness: {thickness}px
        </Text>
        <Slider
          value={thickness}
          onChange={onThicknessChange}
          min={1}
          max={5}
          step={1}
          disabled={!enabled}
          marks={[
            { value: 1, label: '1' },
            { value: 3, label: '3' },
            { value: 5, label: '5' }
          ]}
        />
      </div>
    </Stack>
  );
}
