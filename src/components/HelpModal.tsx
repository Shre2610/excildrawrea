import React from 'react';
import { X, Keyboard, TabletSmartphone } from 'lucide-react';
import { SHORTCUTS, TABLET_GESTURES } from '../constants';

interface HelpModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const HelpModal: React.FC<HelpModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white dark:bg-[#232329] border border-gray-200 dark:border-gray-700/60 rounded-2xl shadow-2xl overflow-hidden text-gray-800 dark:text-gray-100 flex flex-col max-h-[85dvh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Keyboard className="text-[#6965db]" size={20} />
            <h2 className="font-semibold text-base font-hand">Tablet Gestures & Shortcuts</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 rounded-lg transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 overflow-y-auto space-y-5 custom-scrollbar">
          {/* Tablet & Stylus Gestures */}
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#6965db] mb-2">
              <TabletSmartphone size={14} />
              <span>Tablet & Stylus Gestures</span>
            </div>
            <div className="grid grid-cols-1 divide-y divide-gray-100 dark:divide-gray-800 bg-gray-50/70 dark:bg-gray-800/40 rounded-xl px-3">
              {TABLET_GESTURES.map((item) => (
                <div
                  key={item.gesture}
                  className="py-2.5 flex items-center justify-between gap-3 text-xs"
                >
                  <span className="font-medium text-gray-800 dark:text-gray-200">
                    {item.gesture}
                  </span>
                  <span className="text-gray-500 dark:text-gray-400 text-right">
                    {item.desc}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Keyboard Shortcuts */}
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-2">
              Keyboard Shortcuts
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400 mb-2">
              Hold <kbd className="px-1.5 py-0.5 bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded text-xs font-mono">Space</kbd> or <kbd className="px-1.5 py-0.5 bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded text-xs font-mono">Mouse Wheel</kbd> to pan the canvas freely.
            </div>

            <div className="grid grid-cols-1 divide-y divide-gray-100 dark:divide-gray-800">
              {SHORTCUTS.map((item) => (
                <div
                  key={item.tool}
                  className="py-2.5 flex items-center justify-between text-xs"
                >
                  <div>
                    <span className="font-medium text-gray-800 dark:text-gray-200">
                      {item.tool}
                    </span>
                    <span className="text-gray-400 dark:text-gray-500 ml-2">
                      {item.desc}
                    </span>
                  </div>
                  <kbd className="px-2 py-1 bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md font-mono text-gray-600 dark:text-gray-300 font-semibold shadow-sm shrink-0">
                    {item.key}
                  </kbd>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/40 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-[#6965db] hover:bg-[#5853c9] text-white rounded-xl text-xs font-medium transition-colors shadow-sm"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
};
