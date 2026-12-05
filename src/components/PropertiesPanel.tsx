import React from 'react';
import type {
  ElementOptions,
  ElementType,
  ExcalidrawElement,
  FillStyle,
  Roughness,
  Roundness,
  StrokeStyle,
  StrokeWidth,
  FontFamily,
  TextAlign,
} from '../types';
import {
  STROKE_COLORS,
  BACKGROUND_COLORS,
} from '../constants';
import {
  ChevronsUp,
  ChevronUp,
  ChevronDown,
  ChevronsDown,
  Copy,
  Trash2,
  AlignLeft,
  AlignCenter,
  AlignRight,
  SlidersHorizontal,
  X,
} from 'lucide-react';

interface PropertiesPanelProps {
  tool: ElementType;
  options: ElementOptions;
  onChangeOptions: (newOptions: Partial<ElementOptions>) => void;
  selectedElements: ExcalidrawElement[];
  onLayerAction: (action: 'front' | 'forward' | 'backward' | 'back') => void;
  onDuplicate: () => void;
  onDelete: () => void;
  isCompactOpen: boolean;
  setIsCompactOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

export const PropertiesPanel: React.FC<PropertiesPanelProps> = ({
  tool,
  options,
  onChangeOptions,
  selectedElements,
  onLayerAction,
  onDuplicate,
  onDelete,
  isCompactOpen,
  setIsCompactOpen,
}) => {
  const isSelected = selectedElements.length > 0;
  const isDrawingTool =
    tool !== 'selection' && tool !== 'hand' && tool !== 'eraser';

  if (!isSelected && !isDrawingTool) {
    return null;
  }

  const hasTextElement =
    tool === 'text' ||
    tool === 'stickynote' ||
    selectedElements.some((el) => el.type === 'text' || el.type === 'stickynote');

  const panelBody = (
    <>
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <div className="text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
          {isSelected ? `${selectedElements.length} Selected` : 'Tool Styles'}
        </div>
        <button
          type="button"
          onClick={() => setIsCompactOpen(false)}
          aria-label="Close properties"
          className="lg:hidden p-1.5 -mr-1 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 rounded-lg"
        >
          <X size={16} />
        </button>
      </div>

      {/* Stroke Color */}
      <div className="mb-3">
        <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">
          Stroke
        </label>
        <div className="flex flex-wrap gap-1.5 items-center">
          {STROKE_COLORS.slice(0, 8).map((color) => (
            <button
              key={color}
              type="button"
              onClick={() => onChangeOptions({ strokeColor: color })}
              style={{ backgroundColor: color }}
              className={`w-7 h-7 lg:w-6 lg:h-6 rounded-md border transition-transform hover:scale-110 ${
                options.strokeColor === color
                  ? 'ring-2 ring-[#6965db] ring-offset-1 border-white dark:border-gray-900'
                  : 'border-gray-300 dark:border-gray-600'
              }`}
            />
          ))}
          {/* Custom color picker */}
          <div className="relative w-7 h-7 lg:w-6 lg:h-6 rounded-md border border-gray-300 dark:border-gray-600 overflow-hidden flex items-center justify-center cursor-pointer hover:scale-110 transition-transform">
            <input
              type="color"
              value={options.strokeColor}
              onChange={(e) => onChangeOptions({ strokeColor: e.target.value })}
              className="absolute inset-0 w-8 h-8 opacity-0 cursor-pointer"
              title="Custom stroke color"
            />
            <div
              className="w-full h-full"
              style={{ backgroundColor: options.strokeColor }}
            />
          </div>
        </div>
      </div>

      {/* Background Fill Color */}
      <div className="mb-3">
        <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">
          Background
        </label>
        <div className="flex flex-wrap gap-1.5 items-center">
          {/* Transparent option */}
          <button
            type="button"
            onClick={() => onChangeOptions({ backgroundColor: 'transparent' })}
            title="Transparent"
            className={`w-7 h-7 lg:w-6 lg:h-6 rounded-md border relative overflow-hidden transition-transform hover:scale-110 ${
              options.backgroundColor === 'transparent'
                ? 'ring-2 ring-[#6965db] ring-offset-1 border-white dark:border-gray-900'
                : 'border-gray-300 dark:border-gray-600'
            }`}
          >
            <div className="absolute inset-0 bg-white dark:bg-gray-800" />
            <div className="absolute inset-0 flex items-center justify-center text-red-500 font-bold text-xs">
              /
            </div>
          </button>

          {BACKGROUND_COLORS.slice(1, 8).map((color) => (
            <button
              key={color}
              type="button"
              onClick={() => onChangeOptions({ backgroundColor: color })}
              style={{ backgroundColor: color }}
              className={`w-7 h-7 lg:w-6 lg:h-6 rounded-md border transition-transform hover:scale-110 ${
                options.backgroundColor === color
                  ? 'ring-2 ring-[#6965db] ring-offset-1 border-white dark:border-gray-900'
                  : 'border-gray-300 dark:border-gray-600'
              }`}
            />
          ))}

          {/* Custom fill color */}
          <div className="relative w-7 h-7 lg:w-6 lg:h-6 rounded-md border border-gray-300 dark:border-gray-600 overflow-hidden flex items-center justify-center cursor-pointer hover:scale-110 transition-transform">
            <input
              type="color"
              value={
                options.backgroundColor === 'transparent'
                  ? '#ffffff'
                  : options.backgroundColor
              }
              onChange={(e) =>
                onChangeOptions({ backgroundColor: e.target.value })
              }
              className="absolute inset-0 w-8 h-8 opacity-0 cursor-pointer"
              title="Custom fill color"
            />
            <div
              className="w-full h-full"
              style={{
                backgroundColor:
                  options.backgroundColor === 'transparent'
                    ? '#ffffff'
                    : options.backgroundColor,
              }}
            />
          </div>
        </div>
      </div>

      {/* Fill Style */}
      {options.backgroundColor !== 'transparent' && (
        <div className="mb-3">
          <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">
            Fill
          </label>
          <div className="grid grid-cols-4 gap-1 p-0.5 bg-gray-100 dark:bg-gray-800 rounded-lg">
            {(
              [
                { id: 'hachure', label: 'Hachure' },
                { id: 'cross-hatch', label: 'Cross' },
                { id: 'solid', label: 'Solid' },
                { id: 'dots', label: 'Dots' },
              ] as { id: FillStyle; label: string }[]
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeOptions({ fillStyle: item.id })}
                className={`py-1.5 lg:py-1 text-xs rounded-md transition-colors ${
                  options.fillStyle === item.id
                    ? 'bg-white dark:bg-[#343541] text-[#6965db] font-medium shadow-sm'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Stroke Width */}
      <div className="mb-3">
        <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">
          Stroke width
        </label>
        <div className="grid grid-cols-4 gap-1 p-0.5 bg-gray-100 dark:bg-gray-800 rounded-lg">
          {(
            [
              { width: 1, label: 'Thin' },
              { width: 2.5, label: 'Normal' },
              { width: 4, label: 'Bold' },
              { width: 6, label: 'Thick' },
            ] as { width: StrokeWidth; label: string }[]
          ).map((item) => (
            <button
              key={item.width}
              type="button"
              onClick={() => onChangeOptions({ strokeWidth: item.width })}
              className={`py-2 lg:py-1.5 text-xs rounded-md transition-colors flex items-center justify-center ${
                options.strokeWidth === item.width
                  ? 'bg-white dark:bg-[#343541] text-[#6965db] font-medium shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              <div
                className="w-4 bg-current rounded-full"
                style={{ height: `${item.width}px` }}
              />
            </button>
          ))}
        </div>
      </div>

      {/* Stroke Style */}
      <div className="mb-3">
        <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">
          Stroke style
        </label>
        <div className="grid grid-cols-3 gap-1 p-0.5 bg-gray-100 dark:bg-gray-800 rounded-lg">
          {(
            [
              { id: 'solid', label: 'Solid' },
              { id: 'dashed', label: 'Dashed' },
              { id: 'dotted', label: 'Dotted' },
            ] as { id: StrokeStyle; label: string }[]
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeOptions({ strokeStyle: item.id })}
              className={`py-1.5 lg:py-1 text-xs rounded-md transition-colors ${
                options.strokeStyle === item.id
                  ? 'bg-white dark:bg-[#343541] text-[#6965db] font-medium shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Sloppiness / Roughness */}
      <div className="mb-3">
        <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">
          Sloppiness
        </label>
        <div className="grid grid-cols-3 gap-1 p-0.5 bg-gray-100 dark:bg-gray-800 rounded-lg">
          {(
            [
              { val: 0, label: 'Architect' },
              { val: 1, label: 'Artist' },
              { val: 2.5, label: 'Cartoonist' },
            ] as { val: Roughness; label: string }[]
          ).map((item) => (
            <button
              key={item.val}
              type="button"
              onClick={() => onChangeOptions({ roughness: item.val })}
              className={`py-1.5 lg:py-1 text-xs rounded-md transition-colors ${
                options.roughness === item.val
                  ? 'bg-white dark:bg-[#343541] text-[#6965db] font-medium shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Corners / Roundness */}
      <div className="mb-3">
        <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">
          Edges
        </label>
        <div className="grid grid-cols-2 gap-1 p-0.5 bg-gray-100 dark:bg-gray-800 rounded-lg">
          {(
            [
              { id: 'sharp', label: 'Sharp' },
              { id: 'round', label: 'Round' },
            ] as { id: Roundness; label: string }[]
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeOptions({ roundness: item.id })}
              className={`py-1.5 lg:py-1 text-xs rounded-md transition-colors ${
                options.roundness === item.id
                  ? 'bg-white dark:bg-[#343541] text-[#6965db] font-medium shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Text Options (if text is selected or active) */}
      {hasTextElement && (
        <div className="mb-3 border-t border-gray-100 dark:border-gray-800 pt-3">
          <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">
            Font & Alignment
          </label>
          {/* Font Family */}
          <div className="grid grid-cols-3 gap-1 p-0.5 bg-gray-100 dark:bg-gray-800 rounded-lg mb-2">
            {(['Virgil', 'Nunito', 'Fira Code'] as FontFamily[]).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => onChangeOptions({ fontFamily: f })}
                className={`py-1.5 lg:py-1 text-xs rounded-md transition-colors truncate px-1 ${
                  options.fontFamily === f
                    ? 'bg-white dark:bg-[#343541] text-[#6965db] font-medium shadow-sm'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          {/* Text Alignment */}
          <div className="grid grid-cols-3 gap-1 p-0.5 bg-gray-100 dark:bg-gray-800 rounded-lg">
            {(
              [
                { id: 'left', icon: <AlignLeft size={14} /> },
                { id: 'center', icon: <AlignCenter size={14} /> },
                { id: 'right', icon: <AlignRight size={14} /> },
              ] as { id: TextAlign; icon: React.ReactNode }[]
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeOptions({ textAlign: item.id })}
                className={`py-1.5 lg:py-1 text-xs rounded-md transition-colors flex items-center justify-center ${
                  options.textAlign === item.id
                    ? 'bg-white dark:bg-[#343541] text-[#6965db] font-medium shadow-sm'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                {item.icon}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Opacity Slider */}
      <div className="mb-3">
        <div className="flex justify-between items-center text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">
          <span>Opacity</span>
          <span>{options.opacity}%</span>
        </div>
        <input
          type="range"
          min="10"
          max="100"
          step="5"
          value={options.opacity}
          onChange={(e) =>
            onChangeOptions({ opacity: parseInt(e.target.value, 10) })
          }
          className="w-full accent-[#6965db] cursor-pointer"
        />
      </div>

      {/* Actions (Layers, Duplicate, Delete) */}
      {isSelected && (
        <div className="pt-2 border-t border-gray-100 dark:border-gray-800">
          <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">
            Actions
          </label>
          {/* Layer order buttons */}
          <div className="grid grid-cols-4 gap-1 p-0.5 bg-gray-100 dark:bg-gray-800 rounded-lg mb-2">
            <button
              type="button"
              onClick={() => onLayerAction('back')}
              title="Send to back"
              className="p-2 lg:p-1.5 flex items-center justify-center text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white rounded hover:bg-gray-200 dark:hover:bg-gray-700"
            >
              <ChevronsDown size={16} />
            </button>
            <button
              type="button"
              onClick={() => onLayerAction('backward')}
              title="Send backward"
              className="p-2 lg:p-1.5 flex items-center justify-center text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white rounded hover:bg-gray-200 dark:hover:bg-gray-700"
            >
              <ChevronDown size={16} />
            </button>
            <button
              type="button"
              onClick={() => onLayerAction('forward')}
              title="Bring forward"
              className="p-2 lg:p-1.5 flex items-center justify-center text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white rounded hover:bg-gray-200 dark:hover:bg-gray-700"
            >
              <ChevronUp size={16} />
            </button>
            <button
              type="button"
              onClick={() => onLayerAction('front')}
              title="Bring to front"
              className="p-2 lg:p-1.5 flex items-center justify-center text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white rounded hover:bg-gray-200 dark:hover:bg-gray-700"
            >
              <ChevronsUp size={16} />
            </button>
          </div>

          {/* Duplicate & Delete */}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onDuplicate}
              className="flex-1 py-2 lg:py-1.5 px-2 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-colors"
            >
              <Copy size={14} />
              <span>Duplicate</span>
            </button>
            <button
              type="button"
              onClick={onDelete}
              className="py-2 lg:py-1.5 px-3 bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-900/40 text-red-600 dark:text-red-400 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-colors"
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>
      )}
    </>
  );

  return (
    <>
      {/* Desktop (>= 1024px): Full floating side panel */}
      <aside
        aria-label="Element Properties"
        className="hidden lg:block fixed top-20 left-4 z-20 w-64 max-h-[calc(100dvh-6rem)] overflow-y-auto bg-white/95 dark:bg-[#232329]/95 backdrop-blur-md border border-gray-200 dark:border-gray-700/60 rounded-xl shadow-xl p-3 text-sm text-gray-800 dark:text-gray-200 select-none custom-scrollbar"
      >
        {panelBody}
      </aside>

      {/* Tablet / Compact (< 1024px): Excalidraw-style 3-button compact pill + popover */}
      <div className="lg:hidden fixed z-20 bottom-[4.5rem] left-3 md:bottom-auto md:top-20 md:left-4 select-none">
        {!isCompactOpen ? (
          <div className="flex flex-row md:flex-col items-center gap-1.5 p-1.5 bg-white/95 dark:bg-[#232329]/95 backdrop-blur-md border border-gray-200 dark:border-gray-700/60 rounded-xl shadow-lg">
            {/* Stroke Swatch */}
            <button
              type="button"
              onClick={() => setIsCompactOpen(true)}
              aria-label="Stroke properties"
              title="Stroke color & style"
              className="w-8 h-8 rounded-lg border border-gray-300 dark:border-gray-600 flex items-center justify-center shadow-inner"
              style={{ backgroundColor: options.strokeColor }}
            />
            {/* Background Swatch */}
            <button
              type="button"
              onClick={() => setIsCompactOpen(true)}
              aria-label="Background fill properties"
              title="Background fill"
              className="w-8 h-8 rounded-lg border border-gray-300 dark:border-gray-600 relative overflow-hidden flex items-center justify-center"
              style={{
                backgroundColor:
                  options.backgroundColor === 'transparent'
                    ? '#ffffff'
                    : options.backgroundColor,
              }}
            >
              {options.backgroundColor === 'transparent' && (
                <span className="text-red-500 font-bold text-xs">/</span>
              )}
            </button>
            {/* Sliders Toggle */}
            <button
              type="button"
              onClick={() => setIsCompactOpen(true)}
              aria-label="Toggle properties"
              title="More properties"
              className="w-8 h-8 rounded-lg text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 flex items-center justify-center"
            >
              <SlidersHorizontal size={16} strokeWidth={2} />
            </button>
          </div>
        ) : (
          <aside
            aria-label="Element Properties"
            className="w-68 max-h-[calc(100dvh-10rem)] md:max-h-[calc(100dvh-6.5rem)] overflow-y-auto bg-white/95 dark:bg-[#232329]/95 backdrop-blur-md border border-gray-200 dark:border-gray-700/60 rounded-xl shadow-2xl p-3 text-sm text-gray-800 dark:text-gray-200 custom-scrollbar"
          >
            {panelBody}
          </aside>
        )}
      </div>
    </>
  );
};
