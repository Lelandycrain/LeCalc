import { describe, expect, it } from 'vitest';
import { clampRect, defaultQuad, detectDocumentQuad, detectFormulaRegions, FULL_IMAGE, isConvexQuad, quadBounds, warpQuadPixels } from './scanCrop';

function makeImage(width: number, height: number, background = 250, ink = 20) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    data[i * 4] = background; data[i * 4 + 1] = background; data[i * 4 + 2] = background; data[i * 4 + 3] = 255;
  }
  return data;
}

function fill(data: Uint8ClampedArray, width: number, x0: number, y0: number, x1: number, y1: number, ink: number) {
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const p = (y * width + x) * 4;
      data[p] = ink; data[p + 1] = ink; data[p + 2] = ink;
    }
  }
}

describe('scan crop helpers', () => {
  it('detects two separated formula lines as two regions', () => {
    const width = 200, height = 120;
    const data = makeImage(width, height);
    fill(data, width, 20, 20, 180, 36, 20);
    fill(data, width, 40, 72, 160, 88, 20);
    const regions = detectFormulaRegions(data, width, height);
    expect(regions).toHaveLength(2);
    expect(regions[0].y).toBeLessThan(regions[1].y);
    expect(regions[0].x).toBeLessThan(0.2);
    expect(regions[0].x + regions[0].width).toBeGreaterThan(0.8);
    expect(regions[0].y).toBeLessThan(20 / height);
    expect(regions[1].y).toBeGreaterThan(60 / height);
  });

  it('returns no regions for a blank page and ignores a single stray pixel row', () => {
    const blank = makeImage(100, 80);
    expect(detectFormulaRegions(blank, 100, 80)).toEqual([]);
    fill(blank, 100, 30, 10, 31, 11, 10);
    expect(detectFormulaRegions(blank, 100, 80)).toEqual([]);
  });

  it('handles light ink on a dark background', () => {
    const width = 160, height = 100;
    const data = makeImage(width, height, 18, 240);
    fill(data, width, 30, 30, 130, 58, 245);
    const regions = detectFormulaRegions(data, width, height);
    expect(regions).toHaveLength(1);
    expect(regions[0].y).toBeLessThan(0.35);
    expect(regions[0].x).toBeGreaterThan(0.05);
  });

  it('merges rows separated by a tiny gap (accents or fraction bars)', () => {
    const width = 200, height = 100;
    const data = makeImage(width, height);
    fill(data, width, 40, 30, 160, 34, 10);
    fill(data, width, 40, 36, 160, 47, 10);
    expect(detectFormulaRegions(data, width, height)).toHaveLength(1);
  });

  it('splits side-by-side formulas in the same row into separate regions', () => {
    const width = 240, height = 100;
    const data = makeImage(width, height);
    fill(data, width, 20, 30, 105, 48, 20);
    fill(data, width, 150, 30, 225, 48, 20);
    const regions = detectFormulaRegions(data, width, height);
    expect(regions).toHaveLength(2);
    expect(regions[0].x).toBeLessThan(regions[1].x);
    expect(regions[0].x + regions[0].width).toBeLessThan(regions[1].x + 0.05);
    expect(Math.abs(regions[0].y - regions[1].y)).toBeLessThan(0.05);
  });

  it('keeps a single formula with ordinary spaces in one region', () => {
    const width = 240, height = 100;
    const data = makeImage(width, height);
    fill(data, width, 20, 30, 55, 48, 20);
    fill(data, width, 61, 30, 96, 48, 20);
    fill(data, width, 102, 30, 137, 48, 20);
    expect(detectFormulaRegions(data, width, height)).toHaveLength(1);
  });

  it('validates and bounds perspective quads', () => {
    const quad = defaultQuad();
    expect(isConvexQuad(quad)).toBe(true);
    expect(quadBounds(quad).width).toBeCloseTo(0.92);
    expect(isConvexQuad({ topLeft: { x: 0.2, y: 0.2 }, topRight: { x: 0.8, y: 0.8 }, bottomRight: { x: 0.8, y: 0.2 }, bottomLeft: { x: 0.2, y: 0.8 } })).toBe(false);
  });

  it('warps a perspective quad into a rectangular image', () => {
    const width = 200, height = 100;
    const data = makeImage(width, height);
    fill(data, width, 80, 35, 121, 66, 10);
    const quad = { topLeft: { x: 0.2, y: 0.2 }, topRight: { x: 0.8, y: 0.2 }, bottomRight: { x: 0.8, y: 0.8 }, bottomLeft: { x: 0.2, y: 0.8 } };
    const result = warpQuadPixels(data, width, height, quad, 1000);
    expect(result?.width).toBe(120);
    expect(result?.height).toBe(60);
    const center = (30 * 120 + 60) * 4;
    expect(result!.data[center]).toBeLessThan(80);
    expect(warpQuadPixels(data, width, height, { ...quad, topRight: quad.bottomLeft }, 1000)).toBeNull();
  });

  it('clamps crop rectangles to the image and keeps the full image constant', () => {
    expect(clampRect({ x: -0.2, y: 0.8, width: 0.5, height: 0.5 })).toEqual({ x: 0, y: 0.8, width: 0.3, height: 0.2 });
    expect(clampRect({ x: 0.9, y: 0.9, width: 0.5, height: 0.5 })).toEqual({ x: 0.9, y: 0.9, width: 0.1, height: 0.1 });
    expect(FULL_IMAGE).toEqual({ x: 0, y: 0, width: 1, height: 1 });
  });
});

describe('document edge detection', () => {
  it('detects an interior bright document and falls back on a uniform image', () => {
    const width = 240; const height = 160;
    const data = makeImage(width, height, 20, 245);
    fill(data, width, 30, 25, 210, 135, 245);
    const quad = detectDocumentQuad(data, width, height);
    expect(quad).not.toBeNull();
    if (!quad) return;
    expect(isConvexQuad(quad)).toBe(true);
    expect(quad.topLeft.x).toBeLessThan(0.2); expect(quad.topLeft.y).toBeLessThan(0.25);
    expect(quad.bottomRight.x).toBeGreaterThan(0.8); expect(quad.bottomRight.y).toBeGreaterThan(0.75);
    expect(detectDocumentQuad(makeImage(width, height, 250), width, height)).toBeNull();
  });
});
