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
  color,
  onColorChange,
  useSobel,
  onUseSobelChange
}) {
  // Local state for smooth slider dragging
  const [localStrength, setLocalStrength] = useState(strength);
  const [localColor, setLocalColor] = useState(Math.round((color ?? 0) * 100));

  // Sync local state when prop changes
  if (Math.abs(localStrength - strength) > 1 && !document.querySelector('.mantine-Slider-thumb:active')) {
    setLocalStrength(strength);
  }
  if (Math.abs(localColor - Math.round((color ?? 0) * 100)) > 1) {
    setLocalColor(Math.round((color ?? 0) * 100));
  }

  return (
    <Stack gap="sm">
      <Text fw={600} size="sm">OUTLINES</Text>

      <Switch
        label="Show Outlines"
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
        />
      </div>

      <Switch
        label="Sobel (bolder lines)"
        checked={useSobel}
        onChange={(e) => onUseSobelChange?.(e.currentTarget.checked)}
        disabled={!enabled}
      />
    </Stack>
  );
}
