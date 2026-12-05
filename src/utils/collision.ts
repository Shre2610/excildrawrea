import type {
  ExcalidrawElement,
  SelectionBounds,
  TransformHandleType,
} from '../types';

export function distance(x1: number, y1: number, x2: number, y2: number): number {
  return Math.hypot(x2 - x1, y2 - y1);
}

export function distanceToSegment(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number {
  const l2 = (x2 - x1) ** 2 + (y2 - y1) ** 2;
  if (l2 === 0) return distance(px, py, x1, y1);
  let t = ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l2;
  t = Math.max(0, Math.min(1, t));
  return distance(px, py, x1 + t * (x2 - x1), y1 + t * (y2 - y1));
}

export function rotatePoint(
  x: number,
  y: number,
  cx: number,
  cy: number,
  angle: number
): [number, number] {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const nx = cos * (x - cx) - sin * (y - cy) + cx;
  const ny = sin * (x - cx) + cos * (y - cy) + cy;
  return [nx, ny];
}

export function getElementBounds(element: ExcalidrawElement): SelectionBounds {
  if (
    element.type === 'freedraw' &&
    element.points &&
    element.points.length > 0 &&
    element.width === 0 &&
    element.height === 0
  ) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const p of element.points) {
      if (p.x < minX) minX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.x > maxX) maxX = p.x;
      if (p.y > maxY) maxY = p.y;
    }
    const x = element.x + minX;
    const y = element.y + minY;
    const width = Math.max(1, maxX - minX);
    const height = Math.max(1, maxY - minY);
    return {
      minX: x,
      minY: y,
      maxX: x + width,
      maxY: y + height,
      width,
      height,
      centerX: x + width / 2,
      centerY: y + height / 2,
      angle: element.angle,
    };
  }

  const x = element.width < 0 ? element.x + element.width : element.x;
  const y = element.height < 0 ? element.y + element.height : element.y;
  const width = Math.abs(element.width);
  const height = Math.abs(element.height);

  return {
    minX: x,
    minY: y,
    maxX: x + width,
    maxY: y + height,
    width,
    height,
    centerX: x + width / 2,
    centerY: y + height / 2,
    angle: element.angle,
  };
}

export function getCommonBounds(elements: ExcalidrawElement[]): SelectionBounds | null {
  if (elements.length === 0) return null;

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  elements.forEach((el) => {
    if (el.isDeleted) return;
    const b = getElementBounds(el);
    minX = Math.min(minX, b.minX);
    minY = Math.min(minY, b.minY);
    maxX = Math.max(maxX, b.maxX);
    maxY = Math.max(maxY, b.maxY);
  });

  if (minX === Infinity) return null;

  const width = maxX - minX;
  const height = maxY - minY;

  return {
    minX,
    minY,
    maxX,
    maxY,
    width,
    height,
    centerX: minX + width / 2,
    centerY: minY + height / 2,
  };
}

export function isPointInElement(
  px: number,
  py: number,
  element: ExcalidrawElement,
  threshold = 10
): boolean {
  if (element.isDeleted) return false;

  const bounds = getElementBounds(element);
  const cx = bounds.centerX;
  const cy = bounds.centerY;

  // Un-rotate the query point if element is rotated
  const [unrotX, unrotY] = element.angle
    ? rotatePoint(px, py, cx, cy, -element.angle)
    : [px, py];

  const { minX, minY, maxX, maxY, width, height } = bounds;

  switch (element.type) {
    case 'rectangle':
    case 'stickynote': {
      const isFilled = element.backgroundColor && element.backgroundColor !== 'transparent';
      if (isFilled || element.type === 'stickynote') {
        return (
          unrotX >= minX - threshold &&
          unrotX <= maxX + threshold &&
          unrotY >= minY - threshold &&
          unrotY <= maxY + threshold
        );
      }
      // Outlines only: check distance to 4 segments
      const d1 = distanceToSegment(unrotX, unrotY, minX, minY, maxX, minY);
      const d2 = distanceToSegment(unrotX, unrotY, maxX, minY, maxX, maxY);
      const d3 = distanceToSegment(unrotX, unrotY, maxX, maxY, minX, maxY);
      const d4 = distanceToSegment(unrotX, unrotY, minX, maxY, minX, minY);
      return Math.min(d1, d2, d3, d4) <= threshold;
    }

    case 'diamond': {
      const d1 = distanceToSegment(unrotX, unrotY, cx, minY, maxX, cy);
      const d2 = distanceToSegment(unrotX, unrotY, maxX, cy, cx, maxY);
      const d3 = distanceToSegment(unrotX, unrotY, cx, maxY, minX, cy);
      const d4 = distanceToSegment(unrotX, unrotY, minX, cy, cx, minY);

      const isFilled = element.backgroundColor && element.backgroundColor !== 'transparent';
      if (isFilled) {
        // Point in diamond formula: |x-cx|/w2 + |y-cy|/h2 <= 1
        const w2 = width / 2;
        const h2 = height / 2;
        if (w2 > 0 && h2 > 0) {
          return Math.abs(unrotX - cx) / w2 + Math.abs(unrotY - cy) / h2 <= 1 + threshold / w2;
        }
      }
      return Math.min(d1, d2, d3, d4) <= threshold;
    }

    case 'ellipse': {
      const rx = width / 2;
      const ry = height / 2;
      if (rx === 0 || ry === 0) return false;
      const norm = ((unrotX - cx) / rx) ** 2 + ((unrotY - cy) / ry) ** 2;
      const isFilled = element.backgroundColor && element.backgroundColor !== 'transparent';
      if (isFilled) {
        return norm <= 1.1;
      }
      // Check ring
      const d = Math.abs(Math.sqrt(norm) - 1) * Math.min(rx, ry);
      return d <= threshold;
    }

    case 'line':
    case 'arrow': {
      const x1 = element.x;
      const y1 = element.y;
      const x2 = element.x + element.width;
      const y2 = element.y + element.height;
      return distanceToSegment(unrotX, unrotY, x1, y1, x2, y2) <= threshold;
    }

    case 'freedraw': {
      if (!element.points || element.points.length === 0) return false;
      for (let i = 0; i < element.points.length - 1; i++) {
        const p1 = element.points[i];
        const p2 = element.points[i + 1];
        const d = distanceToSegment(
          unrotX,
          unrotY,
          element.x + p1.x,
          element.y + p1.y,
          element.x + p2.x,
          element.y + p2.y
        );
        if (d <= threshold + element.strokeWidth) return true;
      }
      return false;
    }

    case 'text': {
      return (
        unrotX >= minX - threshold &&
        unrotX <= maxX + threshold &&
        unrotY >= minY - threshold &&
        unrotY <= maxY + threshold
      );
    }
  }

  return false;
}

export function getTransformHandleAtPoint(
  px: number,
  py: number,
  bounds: SelectionBounds,
  angle = 0,
  zoom = 1,
  isTouch = false
): TransformHandleType | null {
  const handleSize = (isTouch ? 24 : 13) / zoom;
  const padding = 4;
  const x = bounds.minX - padding;
  const y = bounds.minY - padding;
  const w = bounds.width + padding * 2;
  const h = bounds.height + padding * 2;

  const [unrotX, unrotY] = angle
    ? rotatePoint(px, py, bounds.centerX, bounds.centerY, -angle)
    : [px, py];

  const handlePositions: { [key in TransformHandleType]: [number, number] } = {
    nw: [x, y],
    n: [x + w / 2, y],
    ne: [x + w, y],
    e: [x + w, y + h / 2],
    se: [x + w, y + h],
    s: [x + w / 2, y + h],
    sw: [x, y + h],
    w: [x, y + h / 2],
    rot: [x + w / 2, y - 24],
  };

  for (const [handleType, [hx, hy]] of Object.entries(handlePositions) as [
    TransformHandleType,
    [number, number]
  ][]) {
    if (distance(unrotX, unrotY, hx, hy) <= handleSize) {
      return handleType;
    }
  }

  return null;
}

export function isElementInBox(
  element: ExcalidrawElement,
  box: { minX: number; minY: number; maxX: number; maxY: number }
): boolean {
  if (element.isDeleted) return false;
  const b = getElementBounds(element);
  return (
    b.minX >= box.minX &&
    b.maxX <= box.maxX &&
    b.minY >= box.minY &&
    b.maxY <= box.maxY
  );
}
