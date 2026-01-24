import { Switch, SegmentedControl, Stack, Text } from '@mantine/core';

/**
 * Grid visibility and detail level controls
 */
export function GridControls({
  enabled,
  onEnabledChange,
  level,
  onLevelChange,
  lightMode,
  onLightModeChange,
  showLabels,
  onShowLabelsChange
}) {
  return (
    <Stack gap="sm">
      <Text fw={600} size="sm">GRID</Text>

      <Switch
        label="Show Grid"
        checked={enabled}
        onChange={(e) => onEnabledChange(e.currentTarget.checked)}
      />

      <Switch
        label="Light Grid"
        checked={lightMode}
        onChange={(e) => onLightModeChange(e.currentTarget.checked)}
        disabled={!enabled}
      />

      <Switch
        label="Show Labels"
        checked={showLabels}
        onChange={(e) => onShowLabelsChange(e.currentTarget.checked)}
        disabled={!enabled}
      />

      <div>
        <Text size="xs" c="dimmed" mb={4}>
          Detail Level
        </Text>
        <SegmentedControl
          fullWidth
          value={String(level)}
          onChange={(val) => onLevelChange(Number(val))}
          disabled={!enabled}
          data={[
            { label: 'L', value: '0' },
            { label: 'M', value: '1' },
            { label: 'S', value: '2' },
            { label: 'XS', value: '3' }
          ]}
        />
      </div>
    </Stack>
  );
}
