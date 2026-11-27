import { Switch, SegmentedControl, Stack, Text, Button, Group } from '@mantine/core';
import { LOOMIS_STEPS, isIdealProportions } from '../utils/loomis';

const pct = (ratio) => {
  const d = Math.round((ratio - 1) * 100);
  return d === 0 ? 'ideal' : `${d > 0 ? '+' : ''}${d}%`;
};

/**
 * Loomis head construction controls
 */
export function LoomisControls({
  enabled,
  onEnabledChange,
  params,
  options,
  onOptionsChange,
  onResetPose,
  onResetThirds,
  onResetAll,
  canAutoPlace,
  autoPlacing,
  autoPlaceError,
  onAutoPlace
}) {
  const set = (key) => (value) => onOptionsChange({ ...options, [key]: value });

  return (
    <Stack gap="sm">
      <Text fw={600} size="sm">LOOMIS HEAD</Text>

      <Switch
        label="Show Construction"
        checked={enabled}
        onChange={(e) => onEnabledChange(e.currentTarget.checked)}
      />

      <Button
        size="xs"
        variant="light"
        onClick={onAutoPlace}
        loading={autoPlacing}
        disabled={!enabled || !canAutoPlace}
        title="Detect the face and fit the head to it"
      >
        Auto-place
      </Button>
      {autoPlaceError && <Text size="xs" c="red.4">{autoPlaceError}</Text>}

      <Switch
        label="Adjust (handles)"
        checked={options.adjust}
        onChange={(e) => set('adjust')(e.currentTarget.checked)}
        disabled={!enabled}
      />

      {enabled && options.adjust && (
        <Text size="xs" c="dimmed">
          Drag inside the ball to move it. <Text span c="red.4" inherit>◆</Text> between the brows (turn/nod),
          {' '}<Text span c="blue.4" inherit>■</Text> size,
          {' '}<Text span inherit>●</Text> tilt,
          {' '}<Text span c="orange.4" inherit>●</Text> base of nose,
          {' '}<Text span c="yellow.4" inherit>●</Text> chin.
          {options.step >= 4 && (
            <>
              {' '}<Text span c="grape.3" inherit>●</Text> eye corners, nose wing, mouth corner
              (one side; the other mirrors it).
            </>
          )}
        </Text>
      )}

      {enabled && params && (
        <Group justify="space-between" align="flex-start" wrap="nowrap">
          <Text size="xs">
            Brow → nose: <b>{pct(params.noseRatio)}</b>
            <br />
            Nose → chin: <b>{pct(params.chinRatio)}</b>
          </Text>
          <Button
            size="compact-xs"
            variant="subtle"
            onClick={onResetThirds}
            disabled={isIdealProportions(params)}
            title="Reset thirds and features to the ideal proportions"
          >
            Ideal
          </Button>
        </Group>
      )}

      <div>
        <Text size="xs" c="dimmed" mb={4}>Steps</Text>
        <SegmentedControl
          fullWidth
          size="xs"
          value={String(options.step)}
          onChange={(val) => set('step')(Number(val))}
          disabled={!enabled}
          data={LOOMIS_STEPS.map((s) => ({ label: s.label, value: String(s.value) }))}
        />
      </div>

      <Switch
        label="Hidden Lines"
        checked={options.showHidden}
        onChange={(e) => set('showHidden')(e.currentTarget.checked)}
        disabled={!enabled}
      />

      <Switch
        label="Ideal Thirds (ghost)"
        checked={options.showIdeal}
        onChange={(e) => set('showIdeal')(e.currentTarget.checked)}
        disabled={!enabled}
      />

      <Switch
        label="Labels"
        checked={options.showLabels}
        onChange={(e) => set('showLabels')(e.currentTarget.checked)}
        disabled={!enabled}
      />

      <div>
        <Text size="xs" c="dimmed" mb={4}>Photo (screen &amp; print)</Text>
        <SegmentedControl
          fullWidth
          size="xs"
          value={options.printPhoto}
          onChange={set('printPhoto')}
          disabled={!enabled}
          data={[
            { label: 'None', value: 'none' },
            { label: 'Faint', value: 'faint' },
            { label: 'Full', value: 'full' }
          ]}
        />
      </div>

      <Group grow gap="xs">
        <Button size="xs" variant="light" onClick={onResetPose} disabled={!enabled}>
          Face Front
        </Button>
        <Button size="xs" variant="light" color="gray" onClick={onResetAll} disabled={!enabled}>
          Reset
        </Button>
      </Group>
    </Stack>
  );
}
