import React from 'react';
import { FolderOpen, HelpCircle, Sparkles } from 'lucide-react';

interface WelcomeScreenProps {
  onOpenFile: () => void;
  onOpenHelp: () => void;
  onQuickStart: () => void;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  onOpenFile,
  onOpenHelp,
  onQuickStart,
}) => {
  return (
    <div className="fixed inset-0 pointer-events-none flex flex-col items-center justify-center z-10 select-none px-4 animate-in fade-in duration-300">
      <div className="pointer-events-auto bg-white/90 dark:bg-[#232329]/90 backdrop-blur-md border border-gray-200/80 dark:border-gray-700/60 p-6 rounded-2xl shadow-xl w-full max-w-sm text-center flex flex-col items-center">
        {/* Logo */}
        <div className="flex items-center gap-2 mb-3">
          <div className="w-10 h-10 rounded-xl bg-[#6965db] flex items-center justify-center text-white shadow-md">
            <svg
              viewBox="0 0 24 24"
              width="24"
              height="24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M4 20h4l10.5 -10.5a2.828 2.828 0 1 0 -4 -4L4 16v4z" />
              <path d="M13.5 6.5l4 4" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold font-hand text-gray-800 dark:text-gray-100 tracking-wide">
            Excalidraw
          </h1>
        </div>

        {/* Subtitle */}
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-5 leading-relaxed font-hand">
          Sketch diagrams with a hand-drawn feel. Pinch with two fingers to zoom or drag to pan.
        </p>

        {/* Buttons */}
        <div className="flex flex-col w-full gap-2 text-xs">
          <button
            type="button"
            onClick={onQuickStart}
            className="w-full py-3 px-3 bg-[#6965db] hover:bg-[#5853c9] text-white rounded-xl font-medium transition-colors shadow-sm flex items-center justify-center gap-2"
          >
            <Sparkles size={15} />
            <span>Start Drawing</span>
          </button>

          <button
            type="button"
            onClick={onOpenFile}
            className="w-full py-2.5 px-3 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-xl font-medium transition-colors flex items-center justify-between"
          >
            <div className="flex items-center gap-2">
              <FolderOpen size={15} className="text-gray-500" />
              <span>Open File</span>
            </div>
            <kbd className="hidden lg:inline text-[10px] text-gray-400 font-mono">Ctrl+O</kbd>
          </button>

          <button
            type="button"
            onClick={onOpenHelp}
            className="w-full py-2.5 px-3 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-xl font-medium transition-colors flex items-center justify-between"
          >
            <div className="flex items-center gap-2">
              <HelpCircle size={15} className="text-gray-500" />
              <span>Gestures & Help</span>
            </div>
            <kbd className="hidden lg:inline text-[10px] text-gray-400 font-mono">?</kbd>
          </button>
        </div>
      </div>
    </div>
  );
};
