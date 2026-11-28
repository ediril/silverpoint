import { useState } from 'react';
import { Switch, SegmentedControl, Stack, Text, Button, Group, Slider, Tooltip } from '@mantine/core';
import { LOOMIS_STEPS, isIdealProportions } from '../utils/loomis';

const HANDLE_HELP =
  'Drag inside the ball to move it. Red diamond: turn/nod. Blue square: size. White knob: tilt. ' +
  'Orange: base of nose. Yellow: chin. Purple: eye corners, nose wing, mouth corner (the other side mirrors).';

const RATIO_HELP =
  'R = ball radius, E = one eye width. "nose ¾R" = nose ¾R below the brow; "chin ⅔R" = chin ⅔R below the nose. ' +
  '+ / − = a little over / under.';

/**
 * Head construction controls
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
  // Local value while dragging; the canvas updates on release
  const [photo, setPhoto] = useState(null);

  return (
    <Stack gap="sm">
      <Text fw={600} size="sm">HEAD</Text>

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
      >
        Auto-place
      </Button>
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
            label="Proportions"
            checked={options.showRatios}
            onChange={(e) => set('showRatios')(e.currentTarget.checked)}
            disabled={!enabled}
          />
        </div>
      </Tooltip>

      <Switch
        label="Labels"
        checked={options.showLabels}
        onChange={(e) => set('showLabels')(e.currentTarget.checked)}
        disabled={!enabled}
      />

      <Switch
        label="Hidden Lines"
        checked={options.showHidden}
        onChange={(e) => set('showHidden')(e.currentTarget.checked)}
        disabled={!enabled}
      />

      <Switch
        label="Ideal Ghosts"
        checked={options.showIdeal}
        onChange={(e) => set('showIdeal')(e.currentTarget.checked)}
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
          disabled={!enabled}
        />
      </div>

      <Group grow gap="xs">
        <Button size="xs" variant="light" onClick={onResetPose} disabled={!enabled} title="Face the head straight at the viewer">
          Front
        </Button>
        <Button
          size="xs"
          variant="light"
          onClick={onResetThirds}
          disabled={!enabled || !params || isIdealProportions(params)}
        >
          Ideal
        </Button>
        <Button size="xs" variant="light" color="gray" onClick={onResetAll} disabled={!enabled}>
          Reset
        </Button>
      </Group>
    </Stack>
  );
}
