import { useState } from 'react';
import { Switch, Slider, Stack, Text } from '@mantine/core';

/**
 * Emboss effect controls - "emboss in all directions" like Krita
 */
export function EmbossControls({
  enabled,
  onEnabledChange,
  strength,
  onStrengthChange,
  background,
  onBackgroundChange,
  color,
  onColorChange
}) {
  // Local state for smooth slider dragging
  const [localStrength, setLocalStrength] = useState(strength);
  const [localBackground, setLocalBackground] = useState(Math.round((background ?? 1) * 100));
  const [localColor, setLocalColor] = useState(Math.round((color ?? 0) * 100));

  // Sync local state when prop changes
  if (Math.abs(localStrength - strength) > 1 && !document.querySelector('.mantine-Slider-thumb:active')) {
    setLocalStrength(strength);
  }
  if (Math.abs(localBackground - Math.round((background ?? 1) * 100)) > 1) {
    setLocalBackground(Math.round((background ?? 1) * 100));
  }
  if (Math.abs(localColor - Math.round((color ?? 0) * 100)) > 1) {
    setLocalColor(Math.round((color ?? 0) * 100));
  }

  return (
    <Stack gap="sm">
      <Text fw={600} size="sm">EMBOSS</Text>

      <Switch
        label="Show Emboss"
        checked={enabled}
        onChange={(e) => onEnabledChange(e.currentTarget.checked)}
      />

      <div>
        <Text size="xs" c="dimmed" mb={4}>
          Strength: {localStrength}%
        </Text>
        <Slider
          value={localStrength}
          onChange={setLocalStrength}
          onChangeEnd={onStrengthChange}
          min={0}
          max={100}
          step={1}
          disabled={!enabled}
          marks={[
            { value: 0, label: 'Subtle' },
            { value: 100, label: 'Strong' }
          ]}
        />
      </div>

      <div>
        <Text size="xs" c="dimmed" mb={4}>
          Background: {localBackground}%
        </Text>
        <Slider
          value={localBackground}
          onChange={setLocalBackground}
          onChangeEnd={(value) => onBackgroundChange?.(value / 100)}
          min={0}
          max={100}
          step={1}
          disabled={!enabled}
          marks={[
            { value: 0, label: 'Gray' },
            { value: 100, label: 'White' }
          ]}
        />
      </div>

      <div>
        <Text size="xs" c="dimmed" mb={4}>
          Line Lightness: {localColor}%
        </Text>
        <Slider
          value={localColor}
          onChange={setLocalColor}
          onChangeEnd={(value) => onColorChange?.(value / 100)}
          min={0}
          max={100}
          step={1}
          disabled={!enabled}
          marks={[
            { value: 0, label: 'Black' },
            { value: 70, label: 'Gray' },
            { value: 100, label: 'Light' }
          ]}
        />
      </div>
    </Stack>
  );
}
