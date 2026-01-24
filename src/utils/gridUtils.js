/**
 * Grid utility functions for the Sketch Helper app
 * Supports rectangular images with square cells
 */

// Column labels: A-Z, then AA-AZ, etc.
function getColumnLabel(index) {
  let label = '';
  let i = index;
  do {
    label = String.fromCharCode(65 + (i % 26)) + label;
    i = Math.floor(i / 26) - 1;
  } while (i >= 0);
  return label;
}

// Row labels: 1, 2, 3, etc.
function getRowLabel(index) {
  return String(index + 1);
}

// Level 1 subcells: ^, >, V, < (2x2 within each cell)
const LEVEL1_SUBCELLS = ['T<', 'T>', 'B<', 'B>'];

// Level 2 subcells: a, b, c, d (2x2 within each level 1 cell)
const LEVEL2_SUBCELLS = ['t<', 't>', 'b<', 'b>'];

// Line weights for each level
const LINE_WEIGHTS = {
  0: 3,
  1: 2,
  2: 1,
  3: 0.5
};

/**
 * Calculate the grid area covering the full image
 * Returns cell size and counts for columns/rows
 */
export function calculateGridArea(imageWidth, imageHeight) {
  // Base cell count is 4 for the shorter dimension
  const baseCellCount = 4;
  const minDimension = Math.min(imageWidth, imageHeight);
  const cellSize = minDimension / baseCellCount;

  // Calculate how many cells fit in each dimension
  const cols = Math.ceil(imageWidth / cellSize);
  const rows = Math.ceil(imageHeight / cellSize);

  // Actual grid size (may extend slightly beyond image)
  const gridWidth = cols * cellSize;
  const gridHeight = rows * cellSize;

  // Align grid to top-left of image
  const left = 0;
  const top = 0;

  return {
    left,
    top,
    width: gridWidth,
    height: gridHeight,
    cellSize,
    cols,
    rows
  };
}

/**
 * Get the number of subdivisions per cell for a given detail level
 */
export function getSubdivisionsPerCell(level) {
  return Math.pow(2, level); // Level 0: 1, Level 1: 2, Level 2: 4
}

/**
 * Get total cell count (for backward compatibility)
 */
export function getCellCount(level) {
  return 4 * getSubdivisionsPerCell(level);
}

/**
 * Generate a cell label for given coordinates and level
 */
export function getCellLabel(col, row, level, gridArea) {
  const subsPerCell = getSubdivisionsPerCell(level);

  // Base cell coordinates
  const baseCol = Math.floor(col / subsPerCell);
  const baseRow = Math.floor(row / subsPerCell);

  let label = getRowLabel(baseRow) + getColumnLabel(baseCol);

  if (level >= 1) {
    // Level 1 subcell (2x2 within base cell)
    const level1Col = Math.floor((col % subsPerCell) / (subsPerCell / 2));
    const level1Row = Math.floor((row % subsPerCell) / (subsPerCell / 2));
    const level1Index = level1Row * 2 + level1Col;
    label += ' ' + LEVEL1_SUBCELLS[level1Index];
  }

  if (level >= 2) {
    // Level 2 subcell (2x2 within level 1 cell)
    const level2Col = col % 2;
    const level2Row = row % 2;
    const level2Index = level2Row * 2 + level2Col;
    label += ' ' + LEVEL2_SUBCELLS[level2Index];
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
 */
export function getLineLevel(index, subsPerCell, currentLevel) {
  if (currentLevel === 0) return 0;
  if (index % subsPerCell === 0) return 0;
  if (currentLevel === 1) return 1;
  if (index % (subsPerCell / 2) === 0) return 1;
  if (currentLevel === 2) return 2;
  if (index % (subsPerCell / 4) === 0) return 2;
  return 3;
}

/**
 * Generate grid lines data for rendering
 */
export function generateGridLines(gridArea, level) {
  const { left, top, cellSize, cols, rows } = gridArea;
  const subsPerCell = getSubdivisionsPerCell(level);
  const subCellSize = cellSize / subsPerCell;

  const totalCols = cols * subsPerCell;
  const totalRows = rows * subsPerCell;

  const lines = [];

  // Vertical lines
  for (let i = 0; i <= totalCols; i++) {
    const x = left + i * subCellSize;
    const lineLevel = getLineLevel(i, subsPerCell, level);
    lines.push({
      x1: x,
      y1: top,
      x2: x,
      y2: top + rows * cellSize,
      level: lineLevel,
      weight: getLineWeight(lineLevel)
    });
  }

  // Horizontal lines
  for (let i = 0; i <= totalRows; i++) {
    const y = top + i * subCellSize;
    const lineLevel = getLineLevel(i, subsPerCell, level);
    lines.push({
      x1: left,
      y1: y,
      x2: left + cols * cellSize,
      y2: y,
      level: lineLevel,
      weight: getLineWeight(lineLevel)
    });
  }

  return lines;
}

/**
 * Generate cell labels data for rendering
 * Labels are capped at level 2 (no labels for level 3/XS subdivisions)
 */
export function generateCellLabels(gridArea, level) {
  const { left, top, cellSize, cols, rows } = gridArea;
  // Cap label level at 2 - XS (level 3) doesn't get its own labels
  const labelLevel = Math.min(level, 2);
  const subsPerCell = getSubdivisionsPerCell(labelLevel);
  const subCellSize = cellSize / subsPerCell;

  const totalCols = cols * subsPerCell;
  const totalRows = rows * subsPerCell;

  const labels = [];

  for (let row = 0; row < totalRows; row++) {
    for (let col = 0; col < totalCols; col++) {
      const x = left + col * subCellSize;
      const y = top + row * subCellSize;
      const label = getCellLabel(col, row, labelLevel, gridArea);

      labels.push({
        x,
        y,
        label,
        cellSize: subCellSize
      });
    }
  }

  return labels;
}
