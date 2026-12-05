import rough from 'roughjs';
import getStroke from 'perfect-freehand';
import type { ExcalidrawElement, SelectionBounds, TransformHandleType } from '../types';

export function getSvgPathFromStroke(stroke: number[][]): string {
  if (!stroke.length) return '';
  const d: (string | number)[] = ['M', stroke[0][0], stroke[0][1], 'Q'];
  for (let i = 0; i < stroke.length; i++) {
    const [x0, y0] = stroke[i];
    const [x1, y1] = stroke[(i + 1) % stroke.length];
    d.push(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2);
  }
  d.push('Z');
  return d.join(' ');
}

export function getRoughOptions(element: ExcalidrawElement) {
  const isFilled = element.backgroundColor && element.backgroundColor !== 'transparent';
  return {
    stroke: element.strokeColor,
    strokeWidth: element.strokeWidth,
    roughness: element.roughness,
    seed: element.seed,
    fill: isFilled ? element.backgroundColor : undefined,
    fillStyle: isFilled ? (element.fillStyle === 'none' ? undefined : element.fillStyle) : undefined,
    strokeLineDash:
      element.strokeStyle === 'dashed'
        ? [8, 8]
        : element.strokeStyle === 'dotted'
        ? [3, 6]
        : undefined,
  };
}

export function renderElement(
  rc: ReturnType<typeof rough.canvas>,
  ctx: CanvasRenderingContext2D,
  element: ExcalidrawElement
) {
  if (element.isDeleted) return;

  ctx.save();
  ctx.globalAlpha = (element.opacity ?? 100) / 100;

  const cx = element.x + element.width / 2;
  const cy = element.y + element.height / 2;

  if (element.angle) {
    ctx.translate(cx, cy);
    ctx.rotate(element.angle);
    ctx.translate(-cx, -cy);
  }

  const options = getRoughOptions(element);

  switch (element.type) {
    case 'rectangle': {
      if (element.roundness === 'round') {
        const radius = Math.min(Math.abs(element.width), Math.abs(element.height)) * 0.15;
        // Draw rounded rectangle with rough lines
        const x = element.x;
        const y = element.y;
        const w = element.width;
        const h = element.height;
        rc.path(
          `M ${x + radius} ${y} ` +
          `L ${x + w - radius} ${y} ` +
          `Q ${x + w} ${y} ${x + w} ${y + radius} ` +
          `L ${x + w} ${y + h - radius} ` +
          `Q ${x + w} ${y + h} ${x + w - radius} ${y + h} ` +
          `L ${x + radius} ${y + h} ` +
          `Q ${x} ${y + h} ${x} ${y + h - radius} ` +
          `L ${x} ${y + radius} ` +
          `Q ${x} ${y} ${x + radius} ${y} Z`,
          options
        );
      } else {
        rc.rectangle(element.x, element.y, element.width, element.height, options);
      }
      break;
    }

    case 'diamond': {
      const x = element.x;
      const y = element.y;
      const w = element.width;
      const h = element.height;
      const points: [number, number][] = [
        [x + w / 2, y],
        [x + w, y + h / 2],
        [x + w / 2, y + h],
        [x, y + h / 2],
      ];
      rc.polygon(points, options);
      break;
    }

    case 'ellipse': {
      rc.ellipse(
        element.x + element.width / 2,
        element.y + element.height / 2,
        Math.abs(element.width),
        Math.abs(element.height),
        options
      );
      break;
    }

    case 'line': {
      const x1 = element.x;
      const y1 = element.y;
      const x2 = element.x + element.width;
      const y2 = element.y + element.height;
      rc.line(x1, y1, x2, y2, options);
      break;
    }

    case 'arrow': {
      const x1 = element.x;
      const y1 = element.y;
      const x2 = element.x + element.width;
      const y2 = element.y + element.height;
      rc.line(x1, y1, x2, y2, options);

      // Arrowhead
      const angle = Math.atan2(y2 - y1, x2 - x1);
      const headLength = Math.max(16, element.strokeWidth * 4);
      const arrowAngle = Math.PI / 6; // 30 degrees

      const xHead1 = x2 - headLength * Math.cos(angle - arrowAngle);
      const yHead1 = y2 - headLength * Math.sin(angle - arrowAngle);
      const xHead2 = x2 - headLength * Math.cos(angle + arrowAngle);
      const yHead2 = y2 - headLength * Math.sin(angle + arrowAngle);

      rc.line(x2, y2, xHead1, yHead1, options);
      rc.line(x2, y2, xHead2, yHead2, options);
      break;
    }

    case 'freedraw': {
      if (element.points && element.points.length > 0) {
        const hasRealPressure = element.points.some(
          (p) => p.pressure !== undefined && p.pressure !== 0.5 && p.pressure > 0
        );
        const strokePoints = element.points.map((p) => [
          element.x + p.x,
          element.y + p.y,
          p.pressure ?? 0.5,
        ]);
        const stroke = getStroke(strokePoints, {
          size: Math.max(2, element.strokeWidth * 3),
          thinning: 0.5,
          smoothing: 0.6,
          streamline: 0.5,
          simulatePressure: !hasRealPressure,
        });
        const pathData = getSvgPathFromStroke(stroke);
        if (pathData) {
          const path = new Path2D(pathData);
          ctx.fillStyle = element.strokeColor;
          ctx.fill(path);
        }
      }
      break;
    }

    case 'text': {
      const fontSize = element.fontSize || 20;
      const fontFamily = element.fontFamily || 'Virgil';
      ctx.font = `${fontSize}px ${fontFamily}, Virgil, 'Patrick Hand', cursive, sans-serif`;
      ctx.fillStyle = element.strokeColor;
      ctx.textBaseline = 'top';
      ctx.textAlign = element.textAlign || 'left';

      const lines = (element.text || '').split('\n');
      const lineHeight = fontSize * 1.35;
      const alignX =
        element.textAlign === 'center'
          ? element.x + element.width / 2
          : element.textAlign === 'right'
          ? element.x + element.width
          : element.x;

      lines.forEach((line, index) => {
        ctx.fillText(line, alignX, element.y + index * lineHeight);
      });
      break;
    }

    case 'stickynote': {
      // Sticky note background
      const noteOptions = {
        ...options,
        fill: element.backgroundColor || '#ffec99',
        fillStyle: 'solid' as const,
        roughness: 1,
      };
      rc.rectangle(element.x, element.y, element.width, element.height, noteOptions);

      // Centered text
      if (element.text) {
        const fontSize = element.fontSize || 18;
        const fontFamily = element.fontFamily || 'Virgil';
        ctx.font = `${fontSize}px ${fontFamily}, Virgil, 'Patrick Hand', cursive, sans-serif`;
        ctx.fillStyle = element.strokeColor || '#1e1e1e';
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'center';

        const lines = element.text.split('\n');
        const lineHeight = fontSize * 1.3;
        const totalHeight = lines.length * lineHeight;
        const startY = element.y + element.height / 2 - totalHeight / 2 + lineHeight / 2;

        lines.forEach((line, index) => {
          ctx.fillText(line, element.x + element.width / 2, startY + index * lineHeight);
        });
      }
      break;
    }
  }

  ctx.restore();
}

export function renderSelectionBox(
  ctx: CanvasRenderingContext2D,
  bounds: SelectionBounds,
  _isSingleElement: boolean,
  angle: number = 0,
  isTouch: boolean = false
) {
  ctx.save();

  const cx = bounds.centerX;
  const cy = bounds.centerY;

  if (angle) {
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.translate(-cx, -cy);
  }

  // Draw bounding box
  ctx.strokeStyle = '#6965db';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 4]);
  const padding = 4;
  const x = bounds.minX - padding;
  const y = bounds.minY - padding;
  const w = bounds.width + padding * 2;
  const h = bounds.height + padding * 2;

  ctx.strokeRect(x, y, w, h);
  ctx.setLineDash([]);

  // Draw handles (larger on coarse/touch pointers)
  const handleSize = isTouch ? 11 : 8;
  const halfHandle = handleSize / 2;

  const handlePositions: { [key in TransformHandleType]?: [number, number] } = {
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

  // Draw connector line for rotation handle
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w / 2, y - 24);
  ctx.strokeStyle = '#6965db';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Draw resize handles (squares)
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#6965db';
  ctx.lineWidth = 1.5;

  (['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'] as TransformHandleType[]).forEach((type) => {
    const pos = handlePositions[type];
    if (pos) {
      ctx.fillRect(pos[0] - halfHandle, pos[1] - halfHandle, handleSize, handleSize);
      ctx.strokeRect(pos[0] - halfHandle, pos[1] - halfHandle, handleSize, handleSize);
    }
  });

  // Draw rotation handle (circle)
  const rotPos = handlePositions.rot;
  if (rotPos) {
    ctx.beginPath();
    ctx.arc(rotPos[0], rotPos[1], halfHandle + 1, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

export function renderMarquee(
  ctx: CanvasRenderingContext2D,
  startX: number,
  startY: number,
  currentX: number,
  currentY: number
) {
  ctx.save();
  const x = Math.min(startX, currentX);
  const y = Math.min(startY, currentY);
  const w = Math.abs(currentX - startX);
  const h = Math.abs(currentY - startY);

  ctx.fillStyle = 'rgba(105, 101, 219, 0.1)';
  ctx.strokeStyle = '#6965db';
  ctx.lineWidth = 1;
  ctx.setLineDash([3, 3]);
  ctx.fillRect(x, y, w, h);
  ctx.strokeRect(x, y, w, h);
  ctx.restore();
}

export function renderGrid(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  pan: { x: number; y: number },
  zoom: number,
  isDark: boolean
) {
  ctx.save();
  const gridSize = 20 * zoom;
  const dotColor = isDark ? 'rgba(255, 255, 255, 0.15)' : 'rgba(0, 0, 0, 0.12)';

  const startX = (pan.x % gridSize);
  const startY = (pan.y % gridSize);

  ctx.fillStyle = dotColor;

  for (let x = startX; x < width; x += gridSize) {
    for (let y = startY; y < height; y += gridSize) {
      ctx.beginPath();
      ctx.arc(x, y, 1.2 * Math.min(zoom, 1.5), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}
