import { BaseRole, DuetCellRole, GameVariant, GridSize, TeamColor } from '../types/game';

export interface ScanSample {
  r: number;
  g: number;
  b: number;
  h: number;
  s: number;
  v: number;
}

export interface ScanResult {
  variant: GameVariant;
  gridSize: GridSize;
  cells: Array<BaseRole | DuetCellRole>;
  firstTurn: TeamColor;
  samples: ScanSample[];
  confidenceNote: string;
}

function rgbToHsv(r: number, g: number, b: number): { h: number; s: number; v: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : d / max;
  const v = max;
  return { h, s, v };
}

/**
 * Samples a robust trimmed mean RGB color from a ring/patch inside a cell
 * (skipping the very center 18% where white X/circle/diamond icons often sit on real key cards!).
 */
function sampleCellColor(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  cellW: number,
  cellH: number
): ScanSample {
  const halfW = Math.max(4, Math.floor(cellW * 0.34));
  const halfH = Math.max(4, Math.floor(cellH * 0.34));
  const x0 = Math.max(0, Math.floor(cx - halfW));
  const y0 = Math.max(0, Math.floor(cy - halfH));
  const w = Math.max(1, Math.min(ctx.canvas.width - x0, halfW * 2));
  const h = Math.max(1, Math.min(ctx.canvas.height - y0, halfH * 2));

  const img = ctx.getImageData(x0, y0, w, h).data;
  const pixels: Array<{ r: number; g: number; b: number; lum: number }> = [];

  for (let py = 0; py < h; py += 2) {
    for (let px = 0; px < w; px += 2) {
      // Skip very center icon area (25% radius) so white X / diamond icons don't skew black/red cells
      const nx = (px - w / 2) / (w / 2 || 1);
      const ny = (py - h / 2) / (h / 2 || 1);
      if (nx * nx + ny * ny < 0.08) continue;

      const idx = (py * w + px) * 4;
      const r = img[idx];
      const g = img[idx + 1];
      const b = img[idx + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      pixels.push({ r, g, b, lum });
    }
  }

  if (pixels.length === 0) {
    return { r: 128, g: 128, b: 128, h: 0, s: 0, v: 0.5 };
  }

  // Sort by luminance and take middle 50% (trimmed mean rejects specular glare and dark borders)
  pixels.sort((a, b) => a.lum - b.lum);
  const start = Math.floor(pixels.length * 0.2);
  const end = Math.max(start + 1, Math.floor(pixels.length * 0.78));

  let sr = 0;
  let sg = 0;
  let sb = 0;
  const count = end - start;
  for (let i = start; i < end; i++) {
    sr += pixels[i].r;
    sg += pixels[i].g;
    sb += pixels[i].b;
  }
  const r = Math.round(sr / count);
  const g = Math.round(sg / count);
  const b = Math.round(sb / count);
  const hsv = rgbToHsv(r, g, b);
  return { r, g, b, ...hsv };
}

/**
 * Analyzes an image or video frame drawn onto a canvas to recognize a real Codenames / Duet key card.
 * Supports adaptive classification (handles warm indoor lights, screens, and paper cards).
 */
export function scanKeyCardFromSource(
  source: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement,
  options: {
    variant: GameVariant;
    gridSize: GridSize;
    /** Normalized inner grid inset (0.05..0.35) inside the square crop */
    insetRatio: number;
    offsetX: number; // -0.15..0.15
    offsetY: number; // -0.15..0.15
    rotation: 0 | 90 | 180 | 270;
  }
): ScanResult {
  const workSize = 500;
  const canvas = document.createElement('canvas');
  canvas.width = workSize;
  canvas.height = workSize;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;

  const srcW =
    source instanceof HTMLVideoElement
      ? source.videoWidth
      : source instanceof HTMLImageElement
      ? source.naturalWidth
      : source.width;
  const srcH =
    source instanceof HTMLVideoElement
      ? source.videoHeight
      : source instanceof HTMLImageElement
      ? source.naturalHeight
      : source.height;

  // Center square crop from source
  const minSide = Math.min(srcW, srcH);
  const cropX = (srcW - minSide) / 2 + options.offsetX * minSide;
  const cropY = (srcH - minSide) / 2 + options.offsetY * minSide;

  ctx.save();
  ctx.translate(workSize / 2, workSize / 2);
  ctx.rotate((options.rotation * Math.PI) / 180);
  ctx.drawImage(
    source,
    Math.max(0, cropX),
    Math.max(0, cropY),
    minSide,
    minSide,
    -workSize / 2,
    -workSize / 2,
    workSize,
    workSize
  );
  ctx.restore();

  const n = Math.round(Math.sqrt(options.gridSize));
  const pad = workSize * options.insetRatio;
  const gridSpan = workSize - pad * 2;
  const cellStep = gridSpan / n;

  const samples: ScanSample[] = [];
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const cx = pad + (c + 0.5) * cellStep;
      const cy = pad + (r + 0.5) * cellStep;
      samples.push(sampleCellColor(ctx, cx, cy, cellStep, cellStep));
    }
  }

  if (options.variant === 'classic') {
    const cells = classifyClassicSamples(samples, options.gridSize);

    // Count red vs blue to determine firstTurn, and also check border tabs as tie-breaker
    const redCount = cells.filter((c) => c === 'R').length;
    const blueCount = cells.filter((c) => c === 'B').length;
    let firstTurn: TeamColor = redCount >= blueCount ? 'red' : 'blue';

    if (redCount === blueCount) {
      // Sample 4 border markers outside the inner grid
      const borderPoints = [
        [workSize / 2, pad * 0.45],
        [workSize / 2, workSize - pad * 0.45],
        [pad * 0.45, workSize / 2],
        [workSize - pad * 0.45, workSize / 2],
      ];
      let redScore = 0;
      let blueScore = 0;
      for (const [bx, by] of borderPoints) {
        const s = sampleCellColor(ctx, bx, by, 28, 28);
        if (s.s > 0.25) {
          if (s.h < 35 || s.h > 325) redScore++;
          else if (s.h >= 175 && s.h <= 255) blueScore++;
        }
      }
      if (blueScore > redScore) firstTurn = 'blue';
      else if (redScore > blueScore) firstTurn = 'red';
    }

    const xCount = cells.filter((c) => c === 'X').length;
    const valid =
      options.gridSize === 25
        ? xCount === 1 && ((redCount === 9 && blueCount === 8) || (redCount === 8 && blueCount === 9))
        : xCount === 1 && ((redCount === 6 && blueCount === 5) || (redCount === 5 && blueCount === 6));

    return {
      variant: 'classic',
      gridSize: options.gridSize,
      cells,
      firstTurn,
      samples,
      confidenceNote: valid
        ? 'Карта распознана идеально — количество клеток совпадает с правилами.'
        : 'Проверьте клетки при необходимости: нажмите на любую клетку ниже, чтобы скорректировать цвет.',
    };
  } else {
    const cells = classifyDuetSamples(samples, options.gridSize);
    const gCount = cells.filter((c) => c === 'G').length;
    const xCount = cells.filter((c) => c === 'X').length;
    const valid =
      options.gridSize === 25
        ? gCount === 9 && xCount === 3
        : gCount === 6 && xCount === 2;

    return {
      variant: 'duet',
      gridSize: options.gridSize,
      cells,
      firstTurn: 'red',
      samples,
      confidenceNote: valid
        ? 'Сторона ключа Дуэт распознана точно (9 зелёных, 3 убийцы).'
        : 'Убедитесь, что сетка точно совпадает с картой, или поправьте отдельные клетки нажатием.',
    };
  }
}

/**
 * Adaptive classifier for Classic Codenames keys:
 * Finds the darkest low-saturation cell as Assassin, then classifies Red vs Blue vs Beige Neutral
 * using both HSV hue/saturation and relative luminance/chroma ranking.
 */
function classifyClassicSamples(samples: ScanSample[], gridSize: GridSize): BaseRole[] {
  const result: BaseRole[] = new Array(samples.length).fill('N');

  // 1. Identify darkest cell (Assassin X) — low value and low saturation or darkest overall
  let assassinIdx = 0;
  let bestAssassinScore = Infinity;
  samples.forEach((s, i) => {
    // Black cell has very low brightness and typically low saturation
    const score = s.v * 1.4 + s.s * 0.35;
    if (score < bestAssassinScore) {
      bestAssassinScore = score;
      assassinIdx = i;
    }
  });
  result[assassinIdx] = 'X';

  // 2. Score remaining cells for Redness and Blueness
  const scored = samples.map((s, i) => {
    const isRedHue = s.h <= 34 || s.h >= 325;
    const isBlueHue = s.h >= 170 && s.h <= 255;

    // Red dominance over green/blue
    const redExcess = (s.r - Math.max(s.g, s.b)) / 255;
    // Blue dominance over red
    const blueExcess = (s.b - s.r) / 255;

    const redScore = (isRedHue ? 0.35 : 0) + redExcess * 1.5 + (isRedHue ? s.s * 0.6 : 0);
    const blueScore = (isBlueHue ? 0.35 : 0) + blueExcess * 1.5 + (isBlueHue ? s.s * 0.6 : 0);
    return { i, s, redScore, blueScore, isRedHue, isBlueHue };
  });

  // First pass threshold classification
  for (const item of scored) {
    if (item.i === assassinIdx) continue;
    if (item.isBlueHue && item.s.s > 0.22 && item.blueScore > 0.22) {
      result[item.i] = 'B';
    } else if (item.isRedHue && item.s.s > 0.28 && item.redScore > 0.28) {
      result[item.i] = 'R';
    } else {
      result[item.i] = 'N';
    }
  }

  // Gentle auto-balance only if close to expected counts (helps under dim lighting)
  const expectedTotalColored = gridSize === 25 ? 17 : 11;
  const coloredCount = result.filter((c) => c === 'R' || c === 'B').length;
  if (Math.abs(coloredCount - expectedTotalColored) <= 3 && coloredCount !== expectedTotalColored) {
    // Rank non-assassin cells by max(redScore, blueScore)
    const candidates = scored
      .filter((x) => x.i !== assassinIdx)
      .sort((a, b) => Math.max(b.redScore, b.blueScore) - Math.max(a.redScore, a.blueScore));

    candidates.forEach((c, rank) => {
      if (rank < expectedTotalColored) {
        result[c.i] = c.redScore >= c.blueScore ? 'R' : 'B';
      } else {
        result[c.i] = 'N';
      }
    });
  }

  return result;
}

/**
 * Adaptive classifier for Duet key card side (5x5: 9 Green, 3 Black, 13 Beige; 4x4: 6 Green, 2 Black, 8 Beige)
 */
function classifyDuetSamples(samples: ScanSample[], gridSize: GridSize): DuetCellRole[] {
  const expectedGreen = gridSize === 25 ? 9 : 6;
  const expectedBlack = gridSize === 25 ? 3 : 2;
  const result: DuetCellRole[] = new Array(samples.length).fill('N');

  // 1. Pick darkest cells as Black assassins
  const byDarkness = samples
    .map((s, i) => ({
      i,
      s,
      darkScore: s.v * 1.4 + (s.h >= 75 && s.h <= 170 ? s.s * 0.9 : s.s * 0.25),
    }))
    .sort((a, b) => a.darkScore - b.darkScore);

  const blackSet = new Set<number>();
  for (let k = 0; k < expectedBlack && k < byDarkness.length; k++) {
    if (byDarkness[k].s.v < 0.58) {
      blackSet.add(byDarkness[k].i);
      result[byDarkness[k].i] = 'X';
    }
  }

  // 2. Rank remaining cells by Greenness
  const byGreenness = samples
    .map((s, i) => {
      const isGreenHue = s.h >= 68 && s.h <= 172;
      const greenExcess = (s.g - Math.max(s.r, s.b)) / 255;
      const greenScore = (isGreenHue ? 0.4 : 0) + greenExcess * 1.8 + (isGreenHue ? s.s * 0.7 : 0);
      return { i, s, greenScore, isGreenHue };
    })
    .filter((x) => !blackSet.has(x.i))
    .sort((a, b) => b.greenScore - a.greenScore);

  for (let k = 0; k < byGreenness.length; k++) {
    const item = byGreenness[k];
    if (k < expectedGreen && (item.greenScore > 0.16 || item.isGreenHue)) {
      result[item.i] = 'G';
    } else {
      result[item.i] = 'N';
    }
  }

  return result;
}

export function validateClassicGrid(grid: BaseRole[], gridSize: GridSize) {
  const r = grid.filter((c) => c === 'R').length;
  const b = grid.filter((c) => c === 'B').length;
  const n = grid.filter((c) => c === 'N').length;
  const x = grid.filter((c) => c === 'X').length;
  const valid =
    gridSize === 25
      ? x === 1 && n === 7 && ((r === 9 && b === 8) || (r === 8 && b === 9))
      : x === 1 && n === 4 && ((r === 6 && b === 5) || (r === 5 && b === 6));
  return { r, b, n, x, valid };
}

export function validateDuetGrid(grid: DuetCellRole[], gridSize: GridSize) {
  const g = grid.filter((c) => c === 'G').length;
  const n = grid.filter((c) => c === 'N').length;
  const x = grid.filter((c) => c === 'X').length;
  const valid = gridSize === 25 ? g === 9 && x === 3 && n === 13 : g === 6 && x === 2 && n === 8;
  return { g, n, x, valid };
}
