import { useState } from 'react';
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
  // Local state for smooth slider dragging
  const [localThreshold, setLocalThreshold] = useState(threshold);

  // Sync local state when prop changes (e.g., from parent)
  if (Math.abs(localThreshold - threshold) > 1 && !document.querySelector('.mantine-Slider-thumb:active')) {
    setLocalThreshold(threshold);
  }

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
          Sensitivity: {Math.round(100 - localThreshold)}%
        </Text>
        <Slider
          value={localThreshold}
          onChange={setLocalThreshold}
          onChangeEnd={onThresholdChange}
          min={0}
          max={100}
          step={1}
          disabled={!enabled}
          marks={[
            { value: 0, label: 'High' },
            { value: 100, label: 'Low' }
          ]}
        />
      </div>
    </Stack>
  );
}
