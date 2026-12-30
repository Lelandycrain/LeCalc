/**
 * The handwriting model works in a fixed-width logical coordinate system.
 * One logical unit must represent the same distance on both axes, otherwise
 * the recognizer sees horizontally stretched / vertically squashed strokes.
 */
export const HANDWRITING_LOGICAL_WIDTH = 720;

export interface HandwritingPoint {
  x: number;
  y: number;
}

export interface HandwritingCanvasRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/** Logical height of the visible canvas, derived from its real display aspect ratio. */
export function handwritingLogicalHeight(rect: Pick<HandwritingCanvasRect, 'width' | 'height'>): number {
  if (!(rect.width > 0) || !(rect.height > 0)) return 0;
  return (HANDWRITING_LOGICAL_WIDTH * rect.height) / rect.width;
}

/**
 * Map a pointer position to the isotropic logical canvas. Both axes use the
 * horizontal scale, so a square drawn on screen stays square for CoMER even
 * when the fullscreen canvas is much taller than it is wide.
 */
export function clientToHandwritingPoint(rect: HandwritingCanvasRect, clientX: number, clientY: number): HandwritingPoint {
  if (!(rect.width > 0) || !(rect.height > 0)) return { x: 0, y: 0 };
  const scale = HANDWRITING_LOGICAL_WIDTH / rect.width;
  return {
    x: clamp((clientX - rect.left) * scale, 0, HANDWRITING_LOGICAL_WIDTH),
    y: clamp((clientY - rect.top) * scale, 0, handwritingLogicalHeight(rect))
  };
}
