import React from 'react';
import { Minus, Plus, Undo2, Redo2 } from 'lucide-react';

interface BottomLeftControlsProps {
  zoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
}

export const BottomLeftControls: React.FC<BottomLeftControlsProps> = ({
  zoom,
  onZoomIn,
  onZoomOut,
  onResetZoom,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
}) => {
  const percentage = Math.round(zoom * 100);

  return (
    <div className="fixed bottom-4 left-4 z-20 flex items-center gap-2 select-none">
      {/* Zoom Controls Island */}
      <div className="flex items-center bg-white dark:bg-[#232329] border border-gray-200 dark:border-gray-700/60 rounded-xl shadow-md p-0.5 text-gray-700 dark:text-gray-300">
        <button
          type="button"
          onClick={onZoomOut}
          title="Zoom out"
          className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors flex items-center justify-center"
        >
          <Minus size={15} strokeWidth={2} />
        </button>

        <button
          type="button"
          onClick={onResetZoom}
          title="Reset zoom to 100%"
          className="px-2.5 py-1 text-xs font-mono font-medium hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors min-w-[52px] text-center"
        >
          {percentage}%
        </button>

        <button
          type="button"
          onClick={onZoomIn}
          title="Zoom in"
          className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors flex items-center justify-center"
        >
          <Plus size={15} strokeWidth={2} />
        </button>
      </div>

      {/* Undo & Redo Island */}
      <div className="flex items-center bg-white dark:bg-[#232329] border border-gray-200 dark:border-gray-700/60 rounded-xl shadow-md p-0.5 text-gray-700 dark:text-gray-300">
        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          title="Undo — Ctrl+Z"
          className={`p-2 rounded-lg transition-colors flex items-center justify-center ${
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
          className={`p-2 rounded-lg transition-colors flex items-center justify-center ${
            canRedo
              ? 'hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300'
              : 'text-gray-300 dark:text-gray-600 cursor-not-allowed'
          }`}
        >
          <Redo2 size={16} strokeWidth={2} />
        </button>
      </div>
    </div>
  );
};
