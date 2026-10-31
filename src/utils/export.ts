import rough from 'roughjs';
import type { ExcalidrawElement } from '../types';
import { getCommonBounds } from './collision';
import { renderElement } from './renderer';

export interface ExportOptions {
  padding?: number;
  scale?: number;
  exportBackground?: boolean;
  viewBackgroundColor?: string;
}

export function exportToCanvas(
  elements: ExcalidrawElement[],
  options: ExportOptions = {}
): HTMLCanvasElement | null {
  const activeElements = elements.filter((el) => !el.isDeleted);
  if (activeElements.length === 0) return null;

  const bounds = getCommonBounds(activeElements);
  if (!bounds) return null;

  const padding = options.padding ?? 40;
  const scale = options.scale ?? 2;
  const exportBg = options.exportBackground ?? true;
  const bgColor = options.viewBackgroundColor ?? '#ffffff';

  const width = (bounds.width + padding * 2) * scale;
  const height = (bounds.height + padding * 2) * scale;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.scale(scale, scale);

  if (exportBg && bgColor) {
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, bounds.width + padding * 2, bounds.height + padding * 2);
  }

  ctx.translate(padding - bounds.minX, padding - bounds.minY);

  const rc = rough.canvas(canvas);
  activeElements.forEach((el) => {
    renderElement(rc, ctx, el);
  });

  return canvas;
}

export function exportToPNG(
  elements: ExcalidrawElement[],
  filename = 'drawing.png',
  options: ExportOptions = {}
) {
  const canvas = exportToCanvas(elements, options);
  if (!canvas) return;

  const dataUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.download = filename;
  link.href = dataUrl;
  link.click();
}

export function exportToJSON(
  elements: ExcalidrawElement[],
  canvasBgColor: string,
  filename = 'drawing.excalidraw'
) {
  const data = {
    type: 'excalidraw',
    version: 2,
    source: 'https://excalidraw.com',
    elements: elements.filter((el) => !el.isDeleted),
    appState: {
      viewBackgroundColor: canvasBgColor,
      gridSize: null,
    },
    files: {},
  };

  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.download = filename;
  link.href = url;
  link.click();
  URL.revokeObjectURL(url);
}

export function loadFromJSON(file: File): Promise<{
  elements: ExcalidrawElement[];
  viewBackgroundColor?: string;
}> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        const parsed = JSON.parse(text);
        if (parsed.elements && Array.isArray(parsed.elements)) {
          resolve({
            elements: parsed.elements,
            viewBackgroundColor: parsed.appState?.viewBackgroundColor,
          });
        } else if (Array.isArray(parsed)) {
          resolve({ elements: parsed });
        } else {
          reject(new Error('Invalid Excalidraw file format'));
        }
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsText(file);
  });
}
