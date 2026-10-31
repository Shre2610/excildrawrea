import React, { useState, useEffect, useRef } from 'react';
import { X, FileImage, FileCode } from 'lucide-react';
import type { ExcalidrawElement } from '../types';
import { exportToCanvas, exportToPNG, exportToJSON } from '../utils/export';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  elements: ExcalidrawElement[];
  canvasBgColor: string;
  theme: 'light' | 'dark';
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  elements,
  canvasBgColor,
  theme,
}) => {
  const [scale, setScale] = useState<number>(2);
  const [withBackground, setWithBackground] = useState<boolean>(true);
  const previewDark = theme === 'dark';
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);

  const activeElements = elements.filter((el) => !el.isDeleted);

  // Update preview canvas
  useEffect(() => {
    if (!isOpen || !previewCanvasRef.current) return;

    const previewBg = withBackground
      ? previewDark
        ? '#121212'
        : canvasBgColor || '#ffffff'
      : undefined;

    const exported = exportToCanvas(activeElements, {
      padding: 24,
      scale: 1,
      exportBackground: withBackground,
      viewBackgroundColor: previewBg,
    });

    const targetCanvas = previewCanvasRef.current;
    const ctx = targetCanvas.getContext('2d');
    if (!ctx) return;

    if (!exported) {
      targetCanvas.width = 300;
      targetCanvas.height = 180;
      ctx.clearRect(0, 0, 300, 180);
      ctx.fillStyle = '#888888';
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Canvas is empty', 150, 90);
      return;
    }

    targetCanvas.width = exported.width;
    targetCanvas.height = exported.height;
    ctx.drawImage(exported, 0, 0);
  }, [isOpen, scale, withBackground, previewDark, activeElements, canvasBgColor]);

  if (!isOpen) return null;

  const handleExportPNG = () => {
    const bgColor = withBackground
      ? previewDark
        ? '#121212'
        : canvasBgColor || '#ffffff'
      : 'transparent';

    exportToPNG(activeElements, 'excalidraw-drawing.png', {
      scale,
      exportBackground: withBackground,
      viewBackgroundColor: bgColor,
    });
    onClose();
  };

  const handleExportJSON = () => {
    exportToJSON(activeElements, canvasBgColor, 'drawing.excalidraw');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-150">
      <div
        className="w-full max-w-xl bg-white dark:bg-[#232329] border border-gray-200 dark:border-gray-700/60 rounded-2xl shadow-2xl overflow-hidden text-gray-800 dark:text-gray-100 flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
          <h2 className="font-semibold text-base font-hand">Export Drawing</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 rounded-lg transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 overflow-y-auto space-y-4 custom-scrollbar">
          {/* Preview Box */}
          <div
            className={`w-full h-52 rounded-xl border border-gray-200 dark:border-gray-700 flex items-center justify-center overflow-hidden p-2 ${
              previewDark ? 'bg-[#121212]' : 'bg-[#f8f9fa]'
            }`}
          >
            <canvas
              ref={previewCanvasRef}
              className="max-h-full max-w-full object-contain rounded shadow-sm"
            />
          </div>

          {/* Options */}
          <div className="grid grid-cols-2 gap-4">
            {/* Scale */}
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">
                Scale
              </label>
              <div className="grid grid-cols-3 gap-1 p-0.5 bg-gray-100 dark:bg-gray-800 rounded-lg">
                {[1, 2, 3].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setScale(s)}
                    className={`py-1 text-xs rounded-md font-mono font-medium transition-colors ${
                      scale === s
                        ? 'bg-white dark:bg-[#343541] text-[#6965db] shadow-sm'
                        : 'text-gray-600 dark:text-gray-400'
                    }`}
                  >
                    {s}x
                  </button>
                ))}
              </div>
            </div>

            {/* Background Toggle */}
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">
                Background
              </label>
              <div className="grid grid-cols-2 gap-1 p-0.5 bg-gray-100 dark:bg-gray-800 rounded-lg">
                <button
                  type="button"
                  onClick={() => setWithBackground(true)}
                  className={`py-1 text-xs rounded-md font-medium transition-colors ${
                    withBackground
                      ? 'bg-white dark:bg-[#343541] text-[#6965db] shadow-sm'
                      : 'text-gray-600 dark:text-gray-400'
                  }`}
                >
                  Opaque
                </button>
                <button
                  type="button"
                  onClick={() => setWithBackground(false)}
                  className={`py-1 text-xs rounded-md font-medium transition-colors ${
                    !withBackground
                      ? 'bg-white dark:bg-[#343541] text-[#6965db] shadow-sm'
                      : 'text-gray-600 dark:text-gray-400'
                  }`}
                >
                  Transparent
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3 border-t border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/40 flex items-center justify-between">
          <button
            type="button"
            onClick={handleExportJSON}
            className="px-3 py-2 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-200 rounded-xl text-xs font-medium transition-colors flex items-center gap-1.5"
          >
            <FileCode size={15} />
            <span>Save .excalidraw</span>
          </button>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-xl text-xs font-medium transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleExportPNG}
              className="px-4 py-2 bg-[#6965db] hover:bg-[#5853c9] text-white rounded-xl text-xs font-medium transition-colors shadow-sm flex items-center gap-1.5"
            >
              <FileImage size={15} />
              <span>Export PNG</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
