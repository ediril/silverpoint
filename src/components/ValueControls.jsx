import { Switch, Slider, Stack, Text } from '@mantine/core';

/**
 * Value simplification (posterize) controls
 */
export function ValueControls({
  enabled,
  onEnabledChange,
  steps,
  onStepsChange,
  blend,
  onBlendChange
}) {
  return (
    <Stack gap="sm">
      <Text fw={600} size="sm">VALUES</Text>

      <Switch
        label="Simplify Values"
        checked={enabled}
        onChange={(e) => onEnabledChange(e.currentTarget.checked)}
      />

      <div>
        <Text size="xs" c="dimmed" mb={4}>
          Steps: {steps}
        </Text>
        <Slider
          value={steps}
          onChange={onStepsChange}
          min={3}
          max={10}
          step={1}
          disabled={!enabled}
          marks={[
            { value: 3, label: '3' },
            { value: 6, label: '6' },
            { value: 10, label: '10' }
          ]}
        />
      </div>

      <div>
        <Text size="xs" c="dimmed" mb={4}>
          Blend: {blend}%
        </Text>
        <Slider
          value={blend}
          onChange={onBlendChange}
          min={0}
          max={100}
          step={5}
          disabled={!enabled}
          marks={[
            { value: 0, label: '0%' },
            { value: 50, label: '50%' },
            { value: 100, label: '100%' }
          ]}
        />
        <Text size="xs" c="dimmed" mt={4}>
          Mix with original image
        </Text>
      </div>
    </Stack>
  );
}
