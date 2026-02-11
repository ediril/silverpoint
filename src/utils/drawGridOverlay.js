import { generateGridLines, generateLineLabels, getSubdivisionsPerCell } from './gridUtils';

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

  const labels = generateLineLabels(gridArea, gridLevel);
  const subsPerCell = getSubdivisionsPerCell(gridLevel);
  const subCellSize = gridArea.cellSize / subsPerCell;
  const fontScaleByLevel = [0.18, 0.16, 0.14][gridLevel] ?? 0.16;
  const minFontByLevel = [9, 8, 7][gridLevel] ?? 8;
  const maxFontByLevel = [14, 12, 10][gridLevel] ?? 12;
  const fontSize = Math.max(minFontByLevel, Math.min(subCellSize * fontScaleByLevel, maxFontByLevel)) / zoom;

  labels.forEach(({ x, y, label, type }) => {
    const padding = 3 / zoom;
    ctx.font = `bold ${fontSize}px monospace`;

    let textX, textY;
    if (type === 'horizontal') {
      // Number labels on the left of horizontal lines
      const textWidth = ctx.measureText(label).width;
      textX = x - textWidth - padding;
      textY = y + fontSize * 0.35;
    } else {
      // Letter labels on top of vertical lines
      const textWidth = ctx.measureText(label).width;
      textX = x - textWidth / 2;
      textY = y - padding;
    }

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
