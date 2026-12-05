import React, { useState, useRef, useEffect } from 'react';
import {
  Menu,
  FolderOpen,
  Image as ImageIcon,
  Grid,
  Sun,
  Moon,
  Trash2,
  HelpCircle,
  FileCode,
  PenTool,
  Maximize2,
} from 'lucide-react';
import { CANVAS_BG_COLORS } from '../constants';

interface TopLeftMenuProps {
  theme: 'light' | 'dark';
  setTheme: (theme: 'light' | 'dark') => void;
  grid: boolean;
  setGrid: (grid: boolean | ((prev: boolean) => boolean)) => void;
  penOnlyMode: boolean;
  setPenOnlyMode: (enabled: boolean | ((prev: boolean) => boolean)) => void;
  canvasBgColor: string;
  setCanvasBgColor: (color: string) => void;
  onOpenFile: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onExportImage: () => void;
  onExportJSON: () => void;
  onZoomToFit: () => void;
  onClearCanvas: () => void;
  onOpenHelp: () => void;
}

export const TopLeftMenu: React.FC<TopLeftMenuProps> = ({
  theme,
  setTheme,
  grid,
  setGrid,
  penOnlyMode,
  setPenOnlyMode,
  canvasBgColor,
  setCanvasBgColor,
  onOpenFile,
  onExportImage,
  onExportJSON,
  onZoomToFit,
  onClearCanvas,
  onOpenHelp,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function handleClickOutside(event: PointerEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('pointerdown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('pointerdown', handleClickOutside);
    };
  }, [isOpen]);

  const bgPalette = theme === 'dark' ? CANVAS_BG_COLORS.dark : CANVAS_BG_COLORS.light;

  return (
    <div className="fixed top-4 left-4 z-30" ref={menuRef}>
      {/* Hidden file input */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={(e) => {
          onOpenFile(e);
          setIsOpen(false);
        }}
        accept=".excalidraw,.json"
        className="hidden"
      />

      {/* Hamburger Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Main menu"
        title="Main menu"
        className="p-2.5 bg-white/95 dark:bg-[#232329]/95 backdrop-blur-md border border-gray-200 dark:border-gray-700/60 rounded-xl shadow-md hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-200 transition-colors flex items-center justify-center"
      >
        <Menu size={18} strokeWidth={2} />
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute top-12 left-0 w-68 max-h-[calc(100dvh-5rem)] overflow-y-auto custom-scrollbar bg-white dark:bg-[#232329] border border-gray-200 dark:border-gray-700/60 rounded-xl shadow-2xl p-2 text-sm text-gray-800 dark:text-gray-200 z-50 animate-in fade-in zoom-in-95 duration-100">
          {/* Open File */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full px-3 py-2.5 rounded-lg flex items-center justify-between hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-left"
          >
            <div className="flex items-center gap-2.5">
              <FolderOpen size={16} className="text-gray-500" />
              <span>Open</span>
            </div>
            <span className="hidden lg:inline text-xs text-gray-400 font-mono">Ctrl+O</span>
          </button>

          {/* Export to Image */}
          <button
            type="button"
            onClick={() => {
              onExportImage();
              setIsOpen(false);
            }}
            className="w-full px-3 py-2.5 rounded-lg flex items-center justify-between hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-left"
          >
            <div className="flex items-center gap-2.5">
              <ImageIcon size={16} className="text-gray-500" />
              <span>Export image...</span>
            </div>
            <span className="hidden lg:inline text-xs text-gray-400 font-mono">Ctrl+Shift+E</span>
          </button>

          {/* Save Excalidraw file */}
          <button
            type="button"
            onClick={() => {
              onExportJSON();
              setIsOpen(false);
            }}
            className="w-full px-3 py-2.5 rounded-lg flex items-center justify-between hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-left"
          >
            <div className="flex items-center gap-2.5">
              <FileCode size={16} className="text-gray-500" />
              <span>Save to file</span>
            </div>
            <span className="hidden lg:inline text-xs text-gray-400 font-mono">Ctrl+S</span>
          </button>

          {/* Zoom to fit */}
          <button
            type="button"
            onClick={() => {
              onZoomToFit();
              setIsOpen(false);
            }}
            className="w-full px-3 py-2.5 rounded-lg flex items-center justify-between hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-left"
          >
            <div className="flex items-center gap-2.5">
              <Maximize2 size={16} className="text-gray-500" />
              <span>Zoom to fit</span>
            </div>
          </button>

          <div className="my-1.5 h-[1px] bg-gray-100 dark:bg-gray-800" />

          {/* Canvas Background Color */}
          <div className="px-3 py-2">
            <span className="text-xs text-gray-400 dark:text-gray-500 font-medium block mb-1.5">
              Canvas background
            </span>
            <div className="flex flex-wrap gap-1.5 items-center">
              {bgPalette.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setCanvasBgColor(color)}
                  style={{ backgroundColor: color }}
                  className={`w-7 h-7 lg:w-6 lg:h-6 rounded-md border transition-transform hover:scale-110 ${
                    canvasBgColor === color
                      ? 'ring-2 ring-[#6965db] ring-offset-1 border-white dark:border-gray-900'
                      : 'border-gray-300 dark:border-gray-600'
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="my-1.5 h-[1px] bg-gray-100 dark:bg-gray-800" />

          {/* Stylus Palm Rejection Toggle */}
          <button
            type="button"
            onClick={() => setPenOnlyMode((prev) => !prev)}
            className="w-full px-3 py-2.5 rounded-lg flex items-center justify-between hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-left"
          >
            <div className="flex items-center gap-2.5">
              <PenTool size={16} className="text-gray-500" />
              <span>Pen-only mode</span>
            </div>
            <span
              className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                penOnlyMode
                  ? 'bg-[#ececfc] dark:bg-[#343541] text-[#6965db]'
                  : 'text-gray-400'
              }`}
            >
              {penOnlyMode ? 'On' : 'Off'}
            </span>
          </button>

          {/* Grid Toggle */}
          <button
            type="button"
            onClick={() => setGrid((prev) => !prev)}
            className="w-full px-3 py-2.5 rounded-lg flex items-center justify-between hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-left"
          >
            <div className="flex items-center gap-2.5">
              <Grid size={16} className="text-gray-500" />
              <span>Grid mode</span>
            </div>
            <span
              className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                grid
                  ? 'bg-[#ececfc] dark:bg-[#343541] text-[#6965db]'
                  : 'text-gray-400'
              }`}
            >
              {grid ? 'On' : 'Off'}
            </span>
          </button>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={() => {
              const next = theme === 'dark' ? 'light' : 'dark';
              setTheme(next);
              setCanvasBgColor(next === 'dark' ? '#121212' : '#ffffff');
            }}
            className="w-full px-3 py-2.5 rounded-lg flex items-center justify-between hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-left"
          >
            <div className="flex items-center gap-2.5">
              {theme === 'dark' ? (
                <Sun size={16} className="text-gray-500" />
              ) : (
                <Moon size={16} className="text-gray-500" />
              )}
              <span>Dark mode</span>
            </div>
            <span className="text-xs text-gray-400 capitalize">{theme}</span>
          </button>

          {/* Help */}
          <button
            type="button"
            onClick={() => {
              onOpenHelp();
              setIsOpen(false);
            }}
            className="w-full px-3 py-2.5 rounded-lg flex items-center justify-between hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-left"
          >
            <div className="flex items-center gap-2.5">
              <HelpCircle size={16} className="text-gray-500" />
              <span>Help & gestures</span>
            </div>
            <span className="hidden lg:inline text-xs text-gray-400 font-mono">?</span>
          </button>

          <div className="my-1.5 h-[1px] bg-gray-100 dark:bg-gray-800" />

          {/* Clear Canvas */}
          <button
            type="button"
            onClick={() => {
              onClearCanvas();
              setIsOpen(false);
            }}
            className="w-full px-3 py-2.5 rounded-lg flex items-center gap-2.5 hover:bg-red-50 dark:hover:bg-red-950/40 text-red-600 dark:text-red-400 transition-colors text-left"
          >
            <Trash2 size={16} />
            <span>Reset the canvas</span>
          </button>
        </div>
      )}
    </div>
  );
};
