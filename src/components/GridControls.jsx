import { Switch, SegmentedControl, Stack, Text } from '@mantine/core';

/**
 * Grid visibility and detail level controls
 */
export function GridControls({
  enabled,
  onEnabledChange,
  level,
  onLevelChange
}) {
  return (
    <Stack gap="sm">
      <Text fw={600} size="sm">GRID</Text>

      <Switch
        label="Show Grid"
        checked={enabled}
        onChange={(e) => onEnabledChange(e.currentTarget.checked)}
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
            { label: '0 (4×4)', value: '0' },
            { label: '1 (8×8)', value: '1' },
            { label: '2 (16×16)', value: '2' }
          ]}
        />
      </div>
    </Stack>
  );
}
