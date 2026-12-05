import React from 'react';
import { Minus, Plus, Undo2, Redo2, Maximize2, Copy, Trash2 } from 'lucide-react';

interface BottomLeftControlsProps {
  zoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
  onZoomToFit: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  hasSelection: boolean;
  onDuplicate: () => void;
  onDelete: () => void;
}

export const BottomLeftControls: React.FC<BottomLeftControlsProps> = ({
  zoom,
  onZoomIn,
  onZoomOut,
  onResetZoom,
  onZoomToFit,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  hasSelection,
  onDuplicate,
  onDelete,
}) => {
  const percentage = Math.round(zoom * 100);

  return (
    <div className="fixed z-20 bottom-[4.5rem] right-3 md:right-auto md:bottom-4 md:left-4 flex items-center gap-2 select-none">
      {/* Zoom Controls Island (hidden on narrow phones to keep canvas open, shown on tablet+ >= 768px) */}
      <div className="hidden md:flex items-center bg-white/95 dark:bg-[#232329]/95 backdrop-blur-md border border-gray-200 dark:border-gray-700/60 rounded-xl shadow-md p-0.5 text-gray-700 dark:text-gray-300">
        <button
          type="button"
          onClick={onZoomOut}
          title="Zoom out"
          className="p-2.5 lg:p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors flex items-center justify-center"
        >
          <Minus size={15} strokeWidth={2} />
        </button>

        <button
          type="button"
          onClick={onResetZoom}
          title="Reset zoom to 100%"
          className="px-2.5 py-1.5 text-xs font-mono font-medium hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors min-w-[52px] text-center"
        >
          {percentage}%
        </button>

        <button
          type="button"
          onClick={onZoomIn}
          title="Zoom in"
          className="p-2.5 lg:p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors flex items-center justify-center"
        >
          <Plus size={15} strokeWidth={2} />
        </button>

        <button
          type="button"
          onClick={onZoomToFit}
          title="Zoom to fit all elements"
          className="p-2.5 lg:p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors flex items-center justify-center"
        >
          <Maximize2 size={14} strokeWidth={2} />
        </button>
      </div>

      {/* Undo & Redo Island */}
      <div className="flex items-center bg-white/95 dark:bg-[#232329]/95 backdrop-blur-md border border-gray-200 dark:border-gray-700/60 rounded-xl shadow-md p-0.5 text-gray-700 dark:text-gray-300">
        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          title="Undo — Ctrl+Z"
          className={`p-2.5 lg:p-2 rounded-lg transition-colors flex items-center justify-center ${
            canUndo
              ? 'hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300'
              : 'text-gray-300 dark:text-gray-600 cursor-not-allowed'
          }`}
        >
          <Undo2 size={16} strokeWidth={2} />
        </button>

        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo}
          title="Redo — Ctrl+Y"
          className={`p-2.5 lg:p-2 rounded-lg transition-colors flex items-center justify-center ${
            canRedo
              ? 'hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300'
              : 'text-gray-300 dark:text-gray-600 cursor-not-allowed'
          }`}
        >
          <Redo2 size={16} strokeWidth={2} />
        </button>
      </div>

      {/* Quick Tablet Selection Actions (Duplicate / Delete without needing keyboard or opening drawer) */}
      {hasSelection && (
        <div className="flex lg:hidden items-center bg-white/95 dark:bg-[#232329]/95 backdrop-blur-md border border-gray-200 dark:border-gray-700/60 rounded-xl shadow-md p-0.5 text-gray-700 dark:text-gray-300">
          <button
            type="button"
            onClick={onDuplicate}
            title="Duplicate selected"
            className="p-2.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors flex items-center justify-center"
          >
            <Copy size={16} strokeWidth={2} />
          </button>
          <button
            type="button"
            onClick={onDelete}
            title="Delete selected"
            className="p-2.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/40 text-red-600 dark:text-red-400 transition-colors flex items-center justify-center"
          >
            <Trash2 size={16} strokeWidth={2} />
          </button>
        </div>
      )}
    </div>
  );
};
