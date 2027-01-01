/** Normalised crop rectangle: each coordinate is a fraction of the source image (0..1). */
export interface ScanRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export const FULL_IMAGE: ScanRect = { x: 0, y: 0, width: 1, height: 1 };

export interface ScanPoint {
  x: number;
  y: number;
}

export interface ScanQuad {
  topLeft: ScanPoint;
  topRight: ScanPoint;
  bottomRight: ScanPoint;
  bottomLeft: ScanPoint;
}

export interface WarpedImage {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

export function defaultQuad(margin = 0.04): ScanQuad {
  const low = margin;
  const high = 1 - margin;
  return {
    topLeft: { x: low, y: low },
    topRight: { x: high, y: low },
    bottomRight: { x: high, y: high },
    bottomLeft: { x: low, y: high }
  };
}

export function quadBounds(quad: ScanQuad): ScanRect {
  const points = [quad.topLeft, quad.topRight, quad.bottomRight, quad.bottomLeft];
  const minX = Math.min(...points.map(p => p.x));
  const maxX = Math.max(...points.map(p => p.x));
  const minY = Math.min(...points.map(p => p.y));
  const maxY = Math.max(...points.map(p => p.y));
  return clampRect({ x: minX, y: minY, width: maxX - minX, height: maxY - minY });
}

export function isConvexQuad(quad: ScanQuad): boolean {
  const points = [quad.topLeft, quad.topRight, quad.bottomRight, quad.bottomLeft];
  let sign = 0;
  let area = 0;
  for (let index = 0; index < 4; index += 1) {
    const a = points[index];
    const b = points[(index + 1) % 4];
    const c = points[(index + 2) % 4];
    const cross = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
    if (Math.abs(cross) < 1e-7) return false;
    const current = Math.sign(cross);
    if (sign === 0) sign = current;
    else if (current !== sign) return false;
    area += a.x * b.y - b.x * a.y;
  }
  return Math.abs(area / 2) > 0.002;
}

function solveLinearSystem(matrix: number[][], vector: number[]): number[] | null {
  const size = vector.length;
  for (let column = 0; column < size; column += 1) {
    let pivot = column;
    for (let row = column + 1; row < size; row += 1) {
      if (Math.abs(matrix[row][column]) > Math.abs(matrix[pivot][column])) pivot = row;
    }
    if (Math.abs(matrix[pivot][column]) < 1e-10) return null;
    if (pivot !== column) {
      [matrix[pivot], matrix[column]] = [matrix[column], matrix[pivot]];
      [vector[pivot], vector[column]] = [vector[column], vector[pivot]];
    }
    const divisor = matrix[column][column];
    for (let j = column; j < size; j += 1) matrix[column][j] /= divisor;
    vector[column] /= divisor;
    for (let row = 0; row < size; row += 1) {
      if (row === column) continue;
      const factor = matrix[row][column];
      if (!factor) continue;
      for (let j = column; j < size; j += 1) matrix[row][j] -= factor * matrix[column][j];
      vector[row] -= factor * vector[column];
    }
  }
  return vector;
}

function sampleBilinear(data: Uint8ClampedArray, width: number, height: number, x: number, y: number, out: Uint8ClampedArray, offset: number): void {
  if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || y < 0 || x > width - 1 || y > height - 1) {
    out[offset] = 255; out[offset + 1] = 255; out[offset + 2] = 255; out[offset + 3] = 255;
    return;
  }
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const x1 = Math.min(width - 1, x0 + 1);
  const y1 = Math.min(height - 1, y0 + 1);
  const fx = x - x0;
  const fy = y - y0;
  const p00 = (y0 * width + x0) * 4;
  const p10 = (y0 * width + x1) * 4;
  const p01 = (y1 * width + x0) * 4;
  const p11 = (y1 * width + x1) * 4;
  for (let channel = 0; channel < 4; channel += 1) {
    const top = data[p00 + channel] * (1 - fx) + data[p10 + channel] * fx;
    const bottom = data[p01 + channel] * (1 - fx) + data[p11 + channel] * fx;
    let value = top * (1 - fy) + bottom * fy;
    if (channel < 3) {
      const alpha = (data[p00 + 3] * (1 - fx) + data[p10 + 3] * fx) * (1 - fy) + (data[p01 + 3] * (1 - fx) + data[p11 + 3] * fx) * fy;
      value = value * (alpha / 255) + 255 * (1 - alpha / 255);
    }
    out[offset + channel] = Math.round(value);
  }
}

/**
 * Rectify the chosen quadrilateral with a perspective transform. The result
 * keeps the longer opposite edges as the output width/height and is limited
 * to maxSide pixels. Returns null for a degenerate or crossed quad.
 */
export function warpQuadPixels(
  source: Uint8ClampedArray,
  sourceWidth: number,
  sourceHeight: number,
  quad: ScanQuad,
  maxSide = 1600
): WarpedImage | null {
  if (sourceWidth < 2 || sourceHeight < 2 || source.length < sourceWidth * sourceHeight * 4 || !isConvexQuad(quad)) return null;
  const pixelQuad = {
    topLeft: { x: quad.topLeft.x * sourceWidth, y: quad.topLeft.y * sourceHeight },
    topRight: { x: quad.topRight.x * sourceWidth, y: quad.topRight.y * sourceHeight },
    bottomRight: { x: quad.bottomRight.x * sourceWidth, y: quad.bottomRight.y * sourceHeight },
    bottomLeft: { x: quad.bottomLeft.x * sourceWidth, y: quad.bottomLeft.y * sourceHeight }
  };
  const distance = (a: ScanPoint, b: ScanPoint) => Math.hypot(b.x - a.x, b.y - a.y);
  const rawWidth = Math.max(distance(pixelQuad.topLeft, pixelQuad.topRight), distance(pixelQuad.bottomLeft, pixelQuad.bottomRight));
  const rawHeight = Math.max(distance(pixelQuad.topLeft, pixelQuad.bottomLeft), distance(pixelQuad.topRight, pixelQuad.bottomRight));
  const scale = Math.min(1, maxSide / Math.max(1, rawWidth, rawHeight));
  const destWidth = Math.max(1, Math.round(rawWidth * scale));
  const destHeight = Math.max(1, Math.round(rawHeight * scale));
  const destinations: Array<[number, number]> = [[0, 0], [destWidth, 0], [destWidth, destHeight], [0, destHeight]];
  const sources = [pixelQuad.topLeft, pixelQuad.topRight, pixelQuad.bottomRight, pixelQuad.bottomLeft];
  const matrix: number[][] = [];
  const vector: number[] = [];
  for (let index = 0; index < 4; index += 1) {
    const [u, v] = destinations[index];
    const sourceX = sources[index].x;
    const sourceY = sources[index].y;
    matrix.push([u, v, 1, 0, 0, 0, -sourceX * u, -sourceX * v]);
    vector.push(sourceX);
    matrix.push([0, 0, 0, u, v, 1, -sourceY * u, -sourceY * v]);
    vector.push(sourceY);
  }
  const h = solveLinearSystem(matrix, vector);
  if (!h) return null;
  const output = new Uint8ClampedArray(destWidth * destHeight * 4);
  for (let y = 0; y < destHeight; y += 1) {
    for (let x = 0; x < destWidth; x += 1) {
      const u = x + 0.5;
      const v = y + 0.5;
      const denominator = h[6] * u + h[7] * v + 1;
      const sourceX = (h[0] * u + h[1] * v + h[2]) / denominator - 0.5;
      const sourceY = (h[3] * u + h[4] * v + h[5]) / denominator - 0.5;
      sampleBilinear(source, sourceWidth, sourceHeight, sourceX, sourceY, output, (y * destWidth + x) * 4);
    }
  }
  return { data: output, width: destWidth, height: destHeight };
}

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
  // A blank column gap wider than this separates side-by-side formulas.
  const columnGap = Math.max(6, Math.round(width * 0.04));
  const minInk = Math.max(10, Math.round(total * 0.0002));
  for (const band of bands) {
    if (band.bottom - band.top + 1 < minBandHeight) continue;
    const columnInk = new Uint32Array(width);
    let bandInk = 0;
    for (let y = band.top; y <= band.bottom; y++) {
      const start = y * width;
      for (let x = 0; x < width; x++) {
        if (ink[start + x]) {
          columnInk[x]++;
          bandInk++;
        }
      }
    }
    if (bandInk < minInk) continue;

    // Split the band into columns at wide vertical gaps; each segment keeps
    // its own tight horizontal bounds so side-by-side formulas are separate.
    const segments: Array<{ left: number; right: number }> = [];
    let start = -1;
    let lastInk = -1;
    for (let x = 0; x < width; x++) {
      if (columnInk[x] === 0) continue;
      if (start < 0) start = x;
      else if (x - lastInk - 1 > columnGap) {
        segments.push({ left: start, right: lastInk });
        start = x;
      }
      lastInk = x;
    }
    if (start >= 0) segments.push({ left: start, right: lastInk });

    for (const segment of segments) {
      let segmentInk = 0;
      for (let x = segment.left; x <= segment.right; x++) segmentInk += columnInk[x];
      if (segmentInk < minInk) continue;
      const left = Math.max(0, segment.left - padX);
      const rightPixel = Math.min(width - 1, segment.right + padX);
      const topPixel = Math.max(0, band.top - padY);
      const bottomPixel = Math.min(height - 1, band.bottom + padY);
      rects.push(clampRect({
        x: left / width,
        y: topPixel / height,
        width: (rightPixel - left + 1) / width,
        height: (bottomPixel - topPixel + 1) / height
      }));
    }
  }
  // Guard against pathological pages (a photo of a full book etc.).
  return rects.slice(0, 12);
}

/** Heuristic document-edge detector: Otsu threshold, an interior connected region, then extreme-corner fitting. */
export function detectDocumentQuad(data: Uint8ClampedArray, width: number, height: number): ScanQuad | null {
  if (width < 16 || height < 16) return null;
  const step = Math.max(1, Math.ceil(Math.max(width, height) / 180));
  const w = Math.floor((width - 1) / step) + 1;
  const h = Math.floor((height - 1) / step) + 1;
  const lum = new Uint8Array(w * h);
  const hist = new Array<number>(256).fill(0);
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    const offset = ((y * step) * width + x * step) * 4;
    const value = Math.round(0.299 * data[offset] + 0.587 * data[offset + 1] + 0.114 * data[offset + 2]);
    lum[y * w + x] = value;
    hist[value] += 1;
  }
  const total = w * h;
  let sum = 0;
  for (let value = 0; value < 256; value += 1) sum += value * hist[value];
  let sumBack = 0;
  let weightBack = 0;
  let bestVariance = -1;
  let threshold = 127;
  for (let value = 0; value < 256; value += 1) {
    weightBack += hist[value];
    if (weightBack === 0) continue;
    sumBack += value * hist[value];
    const weightFront = total - weightBack;
    if (weightFront === 0) break;
    const meanBack = sumBack / weightBack;
    const meanFront = (sum - sumBack) / weightFront;
    const variance = weightBack * weightFront * (meanBack - meanFront) * (meanBack - meanFront);
    if (variance > bestVariance) { bestVariance = variance; threshold = value; }
  }
  let best: { quad: ScanQuad; area: number } | null = null;
  for (const bright of [true, false]) {
    const candidate = documentComponent(lum, w, h, threshold, bright);
    if (candidate && (!best || candidate.area > best.area)) best = candidate;
  }
  return best?.quad ?? null;
}

function documentComponent(lum: Uint8Array, w: number, h: number, threshold: number, bright: boolean): { quad: ScanQuad; area: number } | null {
  const total = w * h;
  const mask = new Uint8Array(total);
  for (let index = 0; index < total; index += 1) mask[index] = (bright ? lum[index] > threshold : lum[index] <= threshold) ? 1 : 0;
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let best: { quad: ScanQuad; area: number } | null = null;
  for (let start = 0; start < total; start += 1) {
    if (!mask[start] || visited[start]) continue;
    let head = 0;
    let tail = 0;
    queue[tail++] = start;
    visited[start] = 1;
    let count = 0;
    let touchesBorder = false;
    let minS = Infinity;
    let maxD = -Infinity;
    let maxS = -Infinity;
    let minD = Infinity;
    let topLeft = { x: 0, y: 0 };
    let topRight = { x: 0, y: 0 };
    let bottomRight = { x: 0, y: 0 };
    let bottomLeft = { x: 0, y: 0 };
    while (head < tail) {
      const index = queue[head++];
      const x = index % w;
      const y = Math.floor(index / w);
      count += 1;
      if (x === 0 || y === 0 || x === w - 1 || y === h - 1) touchesBorder = true;
      const sum = x + y;
      const diff = x - y;
      if (sum < minS) { minS = sum; topLeft = { x, y }; }
      if (diff > maxD) { maxD = diff; topRight = { x, y }; }
      if (sum > maxS) { maxS = sum; bottomRight = { x, y }; }
      if (diff < minD) { minD = diff; bottomLeft = { x, y }; }
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const next = ny * w + nx;
        if (!mask[next] || visited[next]) continue;
        visited[next] = 1;
        queue[tail++] = next;
      }
    }
    if (touchesBorder) continue;
    const area = count / total;
    if (area < 0.05 || area > 0.92) continue;
    const quad: ScanQuad = {
      topLeft: { x: topLeft.x / (w - 1), y: topLeft.y / (h - 1) },
      topRight: { x: topRight.x / (w - 1), y: topRight.y / (h - 1) },
      bottomRight: { x: bottomRight.x / (w - 1), y: bottomRight.y / (h - 1) },
      bottomLeft: { x: bottomLeft.x / (w - 1), y: bottomLeft.y / (h - 1) }
    };
    if (!isConvexQuad(quad)) continue;
    const bounds = quadBounds(quad);
    if (bounds.width * bounds.height < 0.05 || bounds.width * bounds.height > 0.95) continue;
    if (!best || area > best.area) best = { quad, area };
  }
  return best;
}
