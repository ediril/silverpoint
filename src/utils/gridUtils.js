/**
 * Grid utility functions for the Sketch Helper app
 */

// Level 0: A-D columns, 1-4 rows
const LEVEL0_COLS = ['A', 'B', 'C', 'D'];
const LEVEL0_ROWS = ['1', '2', '3', '4'];

// Level 1: a-d subcells (top-left, top-right, bottom-left, bottom-right)
const LEVEL1_SUBCELLS = ['a', 'b', 'c', 'd'];

// Level 2: 1-4 subcells (same order)
const LEVEL2_SUBCELLS = ['1', '2', '3', '4'];

// Line weights for each level
const LINE_WEIGHTS = {
  0: 3,
  1: 2,
  2: 1
};

/**
 * Calculate the grid square area within an image
 * Grid covers a centered square region
 */
export function calculateGridArea(imageWidth, imageHeight) {
  const size = Math.min(imageWidth, imageHeight);
  const left = (imageWidth - size) / 2;
  const top = (imageHeight - size) / 2;

  return { left, top, size };
}

/**
 * Get the number of cells per side for a given detail level
 */
export function getCellCount(level) {
  return Math.pow(2, level + 2); // Level 0: 4, Level 1: 8, Level 2: 16
}

/**
 * Generate a cell label for given coordinates and level
 * @param {number} col - Column index (0-based)
 * @param {number} row - Row index (0-based)
 * @param {number} level - Detail level (0, 1, or 2)
 */
export function getCellLabel(col, row, level) {
  // Level 0 base cell
  const level0Col = Math.floor(col / Math.pow(2, level));
  const level0Row = Math.floor(row / Math.pow(2, level));
  let label = LEVEL0_COLS[level0Col] + LEVEL0_ROWS[level0Row];

  if (level >= 1) {
    // Level 1 subcell
    const level1Col = Math.floor((col % Math.pow(2, level)) / Math.pow(2, level - 1));
    const level1Row = Math.floor((row % Math.pow(2, level)) / Math.pow(2, level - 1));
    const level1Index = level1Row * 2 + level1Col;
    label += '-' + LEVEL1_SUBCELLS[level1Index];
  }

  if (level >= 2) {
    // Level 2 subcell
    const level2Col = col % 2;
    const level2Row = row % 2;
    const level2Index = level2Row * 2 + level2Col;
    label += '-' + LEVEL2_SUBCELLS[level2Index];
  }

  return label;
}

/**
 * Get line weight for a given level
 */
export function getLineWeight(level) {
  return LINE_WEIGHTS[level] || 1;
}

/**
 * Determine the grid level of a line at a specific position
 * Used to determine line thickness when drawing
 * @param {number} index - Line index
 * @param {number} totalLines - Total number of lines at current detail level
 * @param {number} currentLevel - Current detail level
 * @returns {number} The effective level (0, 1, or 2) for line thickness
 */
export function getLineLevel(index, totalLines, currentLevel) {
  if (currentLevel === 0) return 0;

  const cellsAtLevel0 = 4;
  const cellsAtLevel1 = 8;

  // Check if this line aligns with Level 0 boundaries
  const cellSizeAtLevel0 = totalLines / cellsAtLevel0;
  if (index % cellSizeAtLevel0 === 0) return 0;

  if (currentLevel === 1) return 1;

  // Check if this line aligns with Level 1 boundaries
  const cellSizeAtLevel1 = totalLines / cellsAtLevel1;
  if (index % cellSizeAtLevel1 === 0) return 1;

  return 2;
}

/**
 * Generate grid lines data for rendering
 * @param {object} gridArea - { left, top, size }
 * @param {number} level - Detail level (0, 1, or 2)
 */
export function generateGridLines(gridArea, level) {
  const { left, top, size } = gridArea;
  const cellCount = getCellCount(level);
  const cellSize = size / cellCount;

  const lines = [];

  // Vertical lines
  for (let i = 0; i <= cellCount; i++) {
    const x = left + i * cellSize;
    const lineLevel = getLineLevel(i, cellCount, level);
    lines.push({
      x1: x,
      y1: top,
      x2: x,
      y2: top + size,
      level: lineLevel,
      weight: getLineWeight(lineLevel)
    });
  }

  // Horizontal lines
  for (let i = 0; i <= cellCount; i++) {
    const y = top + i * cellSize;
    const lineLevel = getLineLevel(i, cellCount, level);
    lines.push({
      x1: left,
      y1: y,
      x2: left + size,
      y2: y,
      level: lineLevel,
      weight: getLineWeight(lineLevel)
    });
  }

  return lines;
}

/**
 * Generate cell labels data for rendering
 * @param {object} gridArea - { left, top, size }
 * @param {number} level - Detail level (0, 1, or 2)
 */
export function generateCellLabels(gridArea, level) {
  const { left, top, size } = gridArea;
  const cellCount = getCellCount(level);
  const cellSize = size / cellCount;

  const labels = [];

  for (let row = 0; row < cellCount; row++) {
    for (let col = 0; col < cellCount; col++) {
      const x = left + col * cellSize;
      const y = top + row * cellSize;
      const label = getCellLabel(col, row, level);

      labels.push({
        x,
        y,
        label,
        cellSize
      });
    }
  }

  return labels;
}
