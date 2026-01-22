import { Slider, Stack, Text } from '@mantine/core';

/**
 * Contrast adjustment controls
 */
export function ContrastControls({
  contrast,
  onContrastChange
}) {
  return (
    <Stack gap="sm">
      <Text fw={600} size="sm">CONTRAST</Text>

      <div>
        <Text size="xs" c="dimmed" mb={4}>
          Amount: {contrast.toFixed(2)}x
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
