/**
 * Grid utility functions for the Sketch Helper app
 * Supports rectangular images with square cells
 */

// Column labels: A-Z (skipping I and O), then AA-AZ, etc.
function getColumnLabel(index) {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // no I/O (too easy to confuse with 1/0)
  const base = alphabet.length;
  let label = '';
  let i = index;
  do {
    label = alphabet[i % base] + label;
    i = Math.floor(i / base) - 1;
  } while (i >= 0);
  return label;
}

// Row labels: 0, 1, 2, etc.
function getRowLabel(index) {
  return String(index);
}

// Line weights for each level
const LINE_WEIGHTS = {
  0: 3,
  1: 2,
  2: 1
};

/**
 * Calculate the grid area covering the full image
 * Returns cell size and counts for columns/rows
 */
export function calculateGridArea(imageWidth, imageHeight, baseCellCount = 2) {
  const minDimension = Math.min(imageWidth, imageHeight);
  const cellSize = minDimension / baseCellCount;

  // Calculate how many cells fit in each dimension
  // Only add extra column/row if overhang is more than 10% of a cell
  const rawCols = imageWidth / cellSize;
  const rawRows = imageHeight / cellSize;
  const cols = Math.floor(rawCols) + (rawCols % 1 > 0.1 ? 1 : 0);
  const rows = Math.floor(rawRows) + (rawRows % 1 > 0.1 ? 1 : 0);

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
 * Uses flat coordinate system based on finest level (S/level 2)
 * Coarser levels show the S-level coordinates of their top-left corner
 */
export function getCellLabel(col, row, level) {
  // Step size: how many S-level cells each cell at this level spans
  // Level 0 (L): step = 4, Level 1 (M): step = 2, Level 2 (S): step = 1
  const subsPerCell = getSubdivisionsPerCell(level);
  const stepSize = 4 / subsPerCell;

  // Convert to S-level coordinates (0-indexed)
  const sRow = row * stepSize;
  const sCol = col * stepSize;

  // Generate label (getRowLabel and getColumnLabel expect 0-indexed)
  return getRowLabel(sRow) + getColumnLabel(sCol);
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
  return 2;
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
 * Generate cell labels data for rendering (legacy, not used)
 */
export function generateCellLabels(gridArea, level) {
  const { left, top, cellSize, cols, rows } = gridArea;
  const subsPerCell = getSubdivisionsPerCell(level);
  const subCellSize = cellSize / subsPerCell;

  const totalCols = cols * subsPerCell;
  const totalRows = rows * subsPerCell;

  const labels = [];

  for (let row = 0; row < totalRows; row++) {
    for (let col = 0; col < totalCols; col++) {
      const x = left + col * subCellSize;
      const y = top + row * subCellSize;
      const label = getCellLabel(col, row, level);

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

/**
 * Generate line labels data for rendering
 * Returns labels for horizontal lines (numbers on left) and vertical lines (letters on top)
 */
export function generateLineLabels(gridArea, level) {
  const { left, top, cellSize, cols, rows } = gridArea;
  const subsPerCell = getSubdivisionsPerCell(level);
  const subCellSize = cellSize / subsPerCell;

  const totalCols = cols * subsPerCell;
  const totalRows = rows * subsPerCell;

  const labels = [];

  // Horizontal line labels (numbers on the left side)
  for (let i = 0; i <= totalRows; i++) {
    const y = top + i * subCellSize;
    const lineLevel = getLineLevel(i, subsPerCell, level);
    labels.push({
      x: left,
      y: y,
      label: String(i),
      type: 'horizontal',
      lineLevel
    });
  }

  // Vertical line labels (letters on the top)
  for (let i = 0; i <= totalCols; i++) {
    const x = left + i * subCellSize;
    const lineLevel = getLineLevel(i, subsPerCell, level);
    labels.push({
      x: x,
      y: top,
      label: getColumnLabel(i),
      type: 'vertical',
      lineLevel
    });
  }

  return labels;
}
