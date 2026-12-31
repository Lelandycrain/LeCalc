import { describe, expect, it } from 'vitest';
import {
  clientToHandwritingPoint,
  HANDWRITING_LOGICAL_WIDTH,
  handwritingLogicalHeight
} from './handwritingGeometry';

describe('handwriting coordinate mapping', () => {
  const tallFullscreen = { left: 12, top: 80, width: 390, height: 700 };

  it('maps equal screen distances to equal logical distances on a tall canvas', () => {
    const start = clientToHandwritingPoint(tallFullscreen, tallFullscreen.left + 100, tallFullscreen.top + 100);
    const right = clientToHandwritingPoint(tallFullscreen, tallFullscreen.left + 200, tallFullscreen.top + 100);
    const down = clientToHandwritingPoint(tallFullscreen, tallFullscreen.left + 100, tallFullscreen.top + 200);

    expect(right.x - start.x).toBeCloseTo(720 / 390 * 100, 6);
    expect(down.y - start.y).toBeCloseTo(right.x - start.x, 6);
  });

  it('keeps stroke shape independent of the canvas display aspect ratio', () => {
    const tall = { left: 0, top: 0, width: 390, height: 700 };
    const short = { left: 0, top: 0, width: 390, height: 200 };
    const vector = (rect: typeof tall) => {
      const from = clientToHandwritingPoint(rect, 100, 50);
      const to = clientToHandwritingPoint(rect, 200, 100);
      return { dx: to.x - from.x, dy: to.y - from.y };
    };

    const tallVector = vector(tall);
    const shortVector = vector(short);
    expect(tallVector.dy / tallVector.dx).toBeCloseTo(0.5, 6);
    expect(shortVector.dy / shortVector.dx).toBeCloseTo(0.5, 6);
    expect(tallVector.dx).toBeCloseTo(shortVector.dx, 6);
    expect(tallVector.dy).toBeCloseTo(shortVector.dy, 6);
  });

  it('uses the full tall canvas and clamps points to its bounds', () => {
    expect(handwritingLogicalHeight(tallFullscreen)).toBeCloseTo(720 * 700 / 390, 6);
    expect(clientToHandwritingPoint(tallFullscreen, -50, -50)).toEqual({ x: 0, y: 0 });
    const corner = clientToHandwritingPoint(tallFullscreen, tallFullscreen.left + 1000, tallFullscreen.top + 1000);
    expect(corner.x).toBe(HANDWRITING_LOGICAL_WIDTH);
    expect(corner.y).toBeCloseTo(handwritingLogicalHeight(tallFullscreen), 6);
  });
});
