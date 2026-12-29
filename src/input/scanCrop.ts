/** Normalised crop rectangle: each coordinate is a fraction of the source image (0..1). */
export interface ScanRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export const FULL_IMAGE: ScanRect = { x: 0, y: 0, width: 1, height: 1 };

export function clampRect(rect: ScanRect): ScanRect {
  const round = (value: number) => Math.round(value * 1e6) / 1e6;
  const x = Math.min(1, Math.max(0, rect.x));
  const y = Math.min(1, Math.max(0, rect.y));
  const right = Math.min(1, Math.max(x, rect.x + rect.width));
  const bottom = Math.min(1, Math.max(y, rect.y + rect.height));
  return { x: round(x), y: round(y), width: round(right - x), height: round(bottom - y) };
}

function otsuThreshold(histogram: number[], total: number): number {
  let sum = 0;
  for (let i = 0; i < 256; i++) sum += i * histogram[i];
  let sumB = 0;
  let countB = 0;
  let bestVariance = -1;
  let threshold = 127;
  for (let t = 0; t < 256; t++) {
    countB += histogram[t];
    if (countB === 0) continue;
    const countF = total - countB;
    if (countF === 0) break;
    sumB += t * histogram[t];
    const meanB = sumB / countB;
    const meanF = (sum - sumB) / countF;
    const variance = countB * countF * (meanB - meanF) * (meanB - meanF);
    if (variance > bestVariance) {
      bestVariance = variance;
      threshold = t;
    }
  }
  return threshold;
}

/**
 * Split an RGBA image into horizontal formula bands by looking for rows with
 * very little ink. Works for dark ink on a light page and (after inversion)
 * light ink on a dark background. Coordinates are normalised to the image.
 */
export function detectFormulaRegions(data: Uint8ClampedArray, width: number, height: number): ScanRect[] {
  if (width < 8 || height < 8 || data.length < width * height * 4) return [];
  const total = width * height;
  const lum = new Uint8Array(total);
  const histogram = new Array<number>(256).fill(0);
  for (let i = 0, p = 0; i < total; i++, p += 4) {
    const a = data[p + 3] / 255;
    // Composite transparent pixels onto white paper before measuring ink.
    const r = data[p] * a + 255 * (1 - a);
    const g = data[p + 1] * a + 255 * (1 - a);
    const b = data[p + 2] * a + 255 * (1 - a);
    const value = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
    lum[i] = value;
    histogram[value]++;
  }
  let background = 255;
  let cumulative = 0;
  for (let value = 0; value < 256; value++) {
    cumulative += histogram[value];
    if (cumulative >= total / 2) { background = value; break; }
  }
  if (background < 128) {
    for (let i = 0; i < total; i++) lum[i] = 255 - lum[i];
  }
  const threshold = Math.min(240, Math.max(1, otsuThreshold(histogram, total)));
  const ink = new Uint8Array(total);
  let inkTotal = 0;
  for (let i = 0; i < total; i++) {
    if (lum[i] <= threshold) { ink[i] = 1; inkTotal++; }
  }
  if (inkTotal < Math.max(16, Math.round(total * 0.0008))) return [];

  const rowInk = new Uint32Array(height);
  let brightestThreshold = threshold;
  for (let y = 0; y < height; y++) {
    let count = 0;
    const start = y * width;
    for (let x = 0; x < width; x++) if (ink[start + x]) count++;
    rowInk[y] = count;
  }
  const rowMin = Math.max(2, Math.round(width * 0.003));
  const mergeGap = Math.max(2, Math.round(height * 0.016));
  const bands: Array<{ top: number; bottom: number }> = [];
  let top = -1;
  let lastInk = -1;
  for (let y = 0; y < height; y++) {
    if (rowInk[y] >= rowMin) {
      if (top < 0) top = y;
      else if (y - lastInk - 1 > mergeGap) {
        bands.push({ top, bottom: lastInk });
        top = y;
      }
      lastInk = y;
    }
  }
  if (top >= 0) bands.push({ top, bottom: lastInk });

  const rects: ScanRect[] = [];
  const minBandHeight = Math.max(3, Math.round(height * 0.006));
  const padX = Math.max(2, Math.round(width * 0.012));
  const padY = Math.max(1, Math.round(height * 0.004));
  for (const band of bands) {
    if (band.bottom - band.top + 1 < minBandHeight) continue;
    let minX = width;
    let maxX = -1;
    let bandInk = 0;
    for (let y = band.top; y <= band.bottom; y++) {
      const start = y * width;
      for (let x = 0; x < width; x++) {
        if (ink[start + x]) {
          bandInk++;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
        }
      }
    }
    if (maxX < 0 || bandInk < Math.max(10, Math.round(total * 0.0002))) continue;
    const left = Math.max(0, minX - padX);
    const rightPixel = Math.min(width - 1, maxX + padX);
    const topPixel = Math.max(0, band.top - padY);
    const bottomPixel = Math.min(height - 1, band.bottom + padY);
    rects.push(clampRect({
      x: left / width,
      y: topPixel / height,
      width: (rightPixel - left + 1) / width,
      height: (bottomPixel - topPixel + 1) / height
    }));
  }
  // Guard against pathological pages (a photo of a full book etc.).
  return rects.slice(0, 12);
}
