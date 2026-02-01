import { useState } from 'react';
import { Switch, Slider, Stack, Text } from '@mantine/core';

/**
 * Edge detection controls
 */
export function EdgeControls({
  enabled,
  onEnabledChange,
  threshold,
  onThresholdChange,
  lightness,
  onLightnessChange
}) {
  // Local state for smooth slider dragging
  const [localThreshold, setLocalThreshold] = useState(threshold);
  const [localLightness, setLocalLightness] = useState(Math.round((lightness ?? 0) * 100));

  // Sync local state when prop changes (e.g., from parent)
  if (Math.abs(localThreshold - threshold) > 1 && !document.querySelector('.mantine-Slider-thumb:active')) {
    setLocalThreshold(threshold);
  }
  if (Math.abs(localLightness - Math.round((lightness ?? 0) * 100)) > 1) {
    setLocalLightness(Math.round((lightness ?? 0) * 100));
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

      <div>
        <Text size="xs" c="dimmed" mb={4}>
          Line Lightness: {localLightness}%
        </Text>
        <Slider
          value={localLightness}
          onChange={setLocalLightness}
          onChangeEnd={(value) => onLightnessChange?.(value / 100)}
          min={0}
          max={100}
          step={1}
          disabled={!enabled}
          marks={[
            { value: 0, label: 'Black' },
            { value: 70, label: 'Gray' },
            { value: 100, label: 'White' }
          ]}
        />
      </div>
    </Stack>
  );
}
