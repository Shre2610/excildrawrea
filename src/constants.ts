import type { ElementOptions } from './types';

export const STROKE_COLORS = [
  '#1e1e1e', // black
  '#e03131', // red
  '#2f9e44', // green
  '#1971c2', // blue
  '#f08c00', // yellow/orange
  '#0c8599', // cyan
  '#9c36b5', // grape
  '#e8590c', // orange
  '#495057', // gray
  '#ffffff', // white
];

export const BACKGROUND_COLORS = [
  'transparent',
  '#ffc9c9', // light red
  '#b2f2bb', // light green
  '#a5d8ff', // light blue
  '#ffec99', // light yellow
  '#c5f6fa', // light cyan
  '#eebefa', // light grape
  '#ffd8a8', // light orange
  '#f1f3f5', // light gray
  '#ffffff', // white
];

export const CANVAS_BG_COLORS = {
  light: [
    '#ffffff',
    '#f8f9fa',
    '#f1f3f5',
    '#fff9db',
    '#e7f5ff',
    '#ebfbee',
    '#f8f0fc',
  ],
  dark: [
    '#121212',
    '#1e1e1e',
    '#25262b',
    '#1a1b1e',
    '#212529',
    '#2b2c37',
  ],
};

export const DEFAULT_ELEMENT_OPTIONS: ElementOptions = {
  strokeColor: '#1e1e1e',
  backgroundColor: 'transparent',
  fillStyle: 'solid',
  strokeWidth: 2.5,
  strokeStyle: 'solid',
  roughness: 1,
  roundness: 'round',
  opacity: 100,
  fontSize: 20,
  fontFamily: 'Virgil',
  textAlign: 'left',
};

export const TABLET_GESTURES = [
  { gesture: 'Pinch (2 fingers)', desc: 'Zoom in and out around pinch center' },
  { gesture: 'Drag (2 fingers)', desc: 'Pan across the infinite canvas' },
  { gesture: 'Double-tap text / note', desc: 'Edit text inline with on-screen keyboard' },
  { gesture: 'Double-tap empty space', desc: 'Create text when Selection tool is active' },
  { gesture: 'Pen-only mode (Palm Rejection)', desc: 'Stylus draws while single finger pans safely' },
];

export const SHORTCUTS = [
  { tool: 'Selection', key: 'V or 1', desc: 'Select, move, resize, rotate' },
  { tool: 'Rectangle', key: 'R or 2', desc: 'Draw a rectangle' },
  { tool: 'Diamond', key: 'D or 3', desc: 'Draw a rhombus / diamond' },
  { tool: 'Ellipse', key: 'O or 4', desc: 'Draw a circle or ellipse' },
  { tool: 'Arrow', key: 'A or 5', desc: 'Draw a pointing arrow' },
  { tool: 'Line', key: 'L or 6', desc: 'Draw a line' },
  { tool: 'Draw / Pen', key: 'P or 7', desc: 'Freehand sketching' },
  { tool: 'Text', key: 'T or 8', desc: 'Insert text box' },
  { tool: 'Sticky Note', key: 'N', desc: 'Insert sticky note' },
  { tool: 'Eraser', key: 'E or 0', desc: 'Erase drawings' },
  { tool: 'Hand / Pan', key: 'H', desc: 'Pan around the canvas' },
  { tool: 'Lock Tool', key: 'Q', desc: 'Keep current tool selected' },
  { tool: 'Zoom In / Out', key: 'Ctrl + / -', desc: 'Or Ctrl + Mouse Wheel' },
  { tool: 'Reset Zoom', key: 'Ctrl + 0', desc: 'Reset zoom to 100%' },
  { tool: 'Undo', key: 'Ctrl + Z', desc: 'Undo last change' },
  { tool: 'Redo', key: 'Ctrl + Y', desc: 'Or Ctrl + Shift + Z' },
  { tool: 'Duplicate', key: 'Ctrl + D', desc: 'Duplicate selected elements' },
  { tool: 'Delete', key: 'Del / Backspace', desc: 'Delete selected elements' },
  { tool: 'Select All', key: 'Ctrl + A', desc: 'Select all elements' },
  { tool: 'Save / Export', key: 'Ctrl + S', desc: 'Export drawing or image' },
  { tool: 'Toggle Grid', key: "Ctrl + '", desc: 'Show or hide grid' },
];
