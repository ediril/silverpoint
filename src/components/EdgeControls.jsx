import { Switch, Slider, Stack, Text } from '@mantine/core';

/**
 * Edge detection controls
 */
export function EdgeControls({
  enabled,
  onEnabledChange,
  threshold,
  onThresholdChange
}) {
  return (
    <Stack gap="sm">
      <Text fw={600} size="sm">EDGES</Text>

      <Switch
        label="Show Edges"
        checked={enabled}
        onChange={(e) => {
          console.log('[EdgeControls] Toggle clicked, new value:', e.currentTarget.checked);
          onEnabledChange(e.currentTarget.checked);
        }}
      />

      <div>
        <Text size="xs" c="dimmed" mb={4}>
          Sensitivity: {100 - Math.round(threshold / 2.55)}%
        </Text>
        <Slider
          value={threshold}
          onChange={onThresholdChange}
          min={0}
          max={255}
          step={5}
          disabled={!enabled}
          marks={[
            { value: 0, label: 'High' },
            { value: 255, label: 'Low' }
          ]}
        />
      </div>
    </Stack>
  );
}
