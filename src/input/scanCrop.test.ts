import { describe, expect, it } from 'vitest';
import { clampRect, detectFormulaRegions, FULL_IMAGE } from './scanCrop';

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

  it('clamps crop rectangles to the image and keeps the full image constant', () => {
    expect(clampRect({ x: -0.2, y: 0.8, width: 0.5, height: 0.5 })).toEqual({ x: 0, y: 0.8, width: 0.3, height: 0.2 });
    expect(clampRect({ x: 0.9, y: 0.9, width: 0.5, height: 0.5 })).toEqual({ x: 0.9, y: 0.9, width: 0.1, height: 0.1 });
    expect(FULL_IMAGE).toEqual({ x: 0, y: 0, width: 1, height: 1 });
  });
});
