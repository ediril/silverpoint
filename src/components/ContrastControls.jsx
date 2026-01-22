import { Slider, Stack, Text, Switch } from '@mantine/core';

/**
 * Contrast and color mode controls
 */
export function ContrastControls({
  contrast,
  onContrastChange,
  grayscale,
  onGrayscaleChange
}) {
  return (
    <Stack gap="sm">
      <Text fw={600} size="sm">IMAGE</Text>

      <Switch
        label="Black & White"
        checked={grayscale}
        onChange={(e) => onGrayscaleChange(e.currentTarget.checked)}
      />

      <div>
        <Text size="xs" c="dimmed" mb={4}>
          Contrast: {contrast.toFixed(2)}x
        </Text>
        <Slider
          value={contrast}
          onChange={onContrastChange}
          min={0}
          max={2.0}
          step={0.05}
          marks={[
            { value: 0, label: '0' },
            { value: 1.0, label: '1x' },
            { value: 2.0, label: '2x' }
          ]}
        />
      </div>
    </Stack>
  );
}
