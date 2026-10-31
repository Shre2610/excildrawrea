export type ElementType =
  | 'selection'
  | 'rectangle'
  | 'diamond'
  | 'ellipse'
  | 'arrow'
  | 'line'
  | 'freedraw'
  | 'text'
  | 'stickynote'
  | 'eraser'
  | 'hand';

export type FillStyle = 'none' | 'hachure' | 'cross-hatch' | 'solid' | 'dots';
export type StrokeStyle = 'solid' | 'dashed' | 'dotted';
export type StrokeWidth = 1 | 2.5 | 4 | 6;
export type Roughness = 0 | 1 | 2.5; // Architect, Artist, Cartoonist
export type Roundness = 'sharp' | 'round';
export type TextAlign = 'left' | 'center' | 'right';
export type FontFamily = 'Virgil' | 'Nunito' | 'Fira Code';

export interface Point {
  x: number;
  y: number;
  pressure?: number;
}

export interface ExcalidrawElement {
  id: string;
  type: ElementType;
  x: number;
  y: number;
  width: number;
  height: number;
  angle: number; // in radians
  strokeColor: string;
  backgroundColor: string;
  fillStyle: FillStyle;
  strokeWidth: StrokeWidth;
  strokeStyle: StrokeStyle;
  roughness: Roughness;
  opacity: number; // 0 to 100
  roundness: Roundness;
  seed: number;
  // Freehand, arrow, line
  points?: Point[];
  // Text and Sticky note
  text?: string;
  fontSize?: number;
  fontFamily?: FontFamily;
  textAlign?: TextAlign;
  // State
  isDeleted?: boolean;
}

export type TransformHandleType =
  | 'nw'
  | 'n'
  | 'ne'
  | 'e'
  | 'se'
  | 's'
  | 'sw'
  | 'w'
  | 'rot';

export interface SelectionBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
  centerX: number;
  centerY: number;
  angle?: number;
}

export interface ElementOptions {
  strokeColor: string;
  backgroundColor: string;
  fillStyle: FillStyle;
  strokeWidth: StrokeWidth;
  strokeStyle: StrokeStyle;
  roughness: Roughness;
  roundness: Roundness;
  opacity: number;
  fontSize: number;
  fontFamily: FontFamily;
  textAlign: TextAlign;
}

export interface AppState {
  tool: ElementType;
  isToolLocked: boolean;
  selectedElementIds: string[];
  zoom: number;
  pan: { x: number; y: number };
  theme: 'light' | 'dark';
  grid: boolean;
  canvasBgColor: string;
  elementOptions: ElementOptions;
}
