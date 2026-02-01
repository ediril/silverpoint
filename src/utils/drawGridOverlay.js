import { generateGridLines, generateCellLabels, getSubdivisionsPerCell } from './gridUtils';

export function drawGridOverlay(ctx, gridArea, gridLevel, zoom, lightMode, showLabels) {
  const lines = generateGridLines(gridArea, gridLevel);
  lines.sort((a, b) => b.level - a.level);

  const color = lightMode ? 'rgba(255, 255, 255, 0.8)' : 'rgba(0, 0, 0, 0.8)';

  lines.forEach(line => {
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = line.weight / zoom;
    const dashSize = Math.max(2, 4 / zoom);
    ctx.setLineDash([dashSize, dashSize]);
    ctx.moveTo(line.x1, line.y1);
    ctx.lineTo(line.x2, line.y2);
    ctx.stroke();
  });
  ctx.setLineDash([]);

  if (!showLabels) return;

  const labels = generateCellLabels(gridArea, gridLevel);
  const subsPerCell = getSubdivisionsPerCell(gridLevel);
  const subCellSize = gridArea.cellSize / subsPerCell;
  const fontScaleByLevel = [0.24, 0.23, 0.26][gridLevel] ?? 0.24;
  const minFontByLevel = [11, 10, 12][gridLevel] ?? 10;
  const maxFontByLevel = [18, 16, 18][gridLevel] ?? 16;
  const fontSize = Math.max(minFontByLevel, Math.min(subCellSize * fontScaleByLevel, maxFontByLevel)) / zoom;

  labels.forEach(({ x, y, label }) => {
    const padding = 4 / zoom;
    ctx.font = `bold ${fontSize}px monospace`;
    const textX = x + padding;
    const textY = y + padding + fontSize * 0.85;

    ctx.lineWidth = fontSize * 0.25;
    ctx.lineJoin = 'round';
    ctx.miterLimit = 2;
    if (lightMode) {
      ctx.strokeStyle = 'black';
      ctx.fillStyle = 'white';
    } else {
      ctx.strokeStyle = 'white';
      ctx.fillStyle = 'black';
    }
    ctx.strokeText(label, textX, textY);
    ctx.fillText(label, textX, textY);
  });
}
