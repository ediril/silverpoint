import { useState } from 'react';
import { Switch, SegmentedControl, Stack, Text, Button, Group, Slider, Tooltip } from '@mantine/core';
import { LOOMIS_STEPS } from '../utils/loomis';

const HANDLE_HELP =
  'Blue cross (lower left of the ball): move. Blue square: size. Red diamond: turn/nod. White knob: tilt. ' +
  'Orange: base of nose. Yellow: chin. Purple: eye corners, nose wing, mouth corner (the other side mirrors).';

const RATIO_HELP =
  'Line names (on screen and in print) and measurements (on screen only). ' +
  'All measurements are in eye widths (E). Red numbers: the thirds along the center line ' +
  '(hairline → brow → nose → chin). Eyes are measured below the brow, the mouth below the nose.';

/**
 * Head construction controls
 */
export function LoomisControls({
  enabled,
  onEnabledChange,
  options,
  onOptionsChange,
  onResetAll,
  canAutoPlace,
  autoPlacing,
  autoPlaceError,
  onAutoPlace
}) {
  const set = (key) => (value) => onOptionsChange({ ...options, [key]: value });
  // Local value while dragging; the canvas updates on release
  const [photo, setPhoto] = useState(null);
  const [lines, setLines] = useState(null);

  return (
    <Stack gap="sm">
      <Text fw={600} size="sm">LOOMIS</Text>

      <Switch
        label="Show Construction"
        checked={enabled}
        onChange={(e) => onEnabledChange(e.currentTarget.checked)}
      />

      <Group grow gap="xs">
        <Button
          size="xs"
          variant="light"
          onClick={onAutoPlace}
          loading={autoPlacing}
          disabled={!enabled || !canAutoPlace}
        >
          Auto-place
        </Button>
        <Button size="xs" variant="light" color="gray" onClick={onResetAll} disabled={!enabled}>
          Reset
        </Button>
      </Group>
      {autoPlaceError && <Text size="xs" c="red.4">{autoPlaceError}</Text>}

      <Tooltip label={HANDLE_HELP} multiline w={260} openDelay={400} position="right" withArrow>
        <div>
          <Switch
            label="Adjust (handles)"
            checked={options.adjust}
            onChange={(e) => set('adjust')(e.currentTarget.checked)}
            disabled={!enabled}
          />
        </div>
      </Tooltip>

      <SegmentedControl
        fullWidth
        size="xs"
        value={String(options.step)}
        onChange={(val) => set('step')(Number(val))}
        disabled={!enabled}
        data={LOOMIS_STEPS.map((s) => ({ label: s.label, value: String(s.value) }))}
      />

      <Tooltip label={RATIO_HELP} multiline w={260} openDelay={400} position="right" withArrow>
        <div>
          <Switch
            label="Labels"
            checked={options.showLabels}
            onChange={(e) => set('showLabels')(e.currentTarget.checked)}
            disabled={!enabled}
          />
        </div>
      </Tooltip>

      <Switch
        label="Hidden Lines"
        checked={options.showHidden}
        onChange={(e) => set('showHidden')(e.currentTarget.checked)}
        disabled={!enabled}
      />

      <div>
        <Text size="xs" c="dimmed" mb={4}>Photo: {photo ?? options.photoOpacity}%</Text>
        <Slider
          value={photo ?? options.photoOpacity}
          onChange={setPhoto}
          onChangeEnd={(value) => {
            setPhoto(null);
            set('photoOpacity')(value);
          }}
          min={0}
          max={100}
          step={5}
          label={null}
        />
      </div>

      <div>
        <Text size="xs" c="dimmed" mb={4}>Lines: {lines ?? options.lineOpacity}%</Text>
        <Slider
          value={lines ?? options.lineOpacity}
          onChange={setLines}
          onChangeEnd={(value) => {
            setLines(null);
            set('lineOpacity')(value);
          }}
          min={0}
          max={100}
          step={5}
          label={null}
          disabled={!enabled}
        />
      </div>
    </Stack>
  );
}
