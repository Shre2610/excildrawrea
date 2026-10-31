import React from 'react';
import type { ElementType } from '../types';
import {
  Lock,
  Unlock,
  Hand,
  MousePointer2,
  Square,
  Diamond,
  Circle,
  ArrowRight,
  Minus,
  Pencil,
  Type,
  StickyNote,
  Eraser,
} from 'lucide-react';

interface ToolbarProps {
  tool: ElementType;
  setTool: (tool: ElementType) => void;
  isToolLocked: boolean;
  setIsToolLocked: (locked: boolean | ((prev: boolean) => boolean)) => void;
}

interface ToolButtonConfig {
  type: ElementType;
  title: string;
  keybinding: string;
  icon: React.ReactNode;
}

export const Toolbar: React.FC<ToolbarProps> = ({
  tool,
  setTool,
  isToolLocked,
  setIsToolLocked,
}) => {
  const tools: ToolButtonConfig[] = [
    {
      type: 'hand',
      title: 'Hand (panning tool) — H',
      keybinding: 'H',
      icon: <Hand size={18} strokeWidth={1.75} />,
    },
    {
      type: 'selection',
      title: 'Selection — V or 1',
      keybinding: '1',
      icon: <MousePointer2 size={18} strokeWidth={1.75} />,
    },
    {
      type: 'rectangle',
      title: 'Rectangle — R or 2',
      keybinding: '2',
      icon: <Square size={18} strokeWidth={1.75} />,
    },
    {
      type: 'diamond',
      title: 'Diamond — D or 3',
      keybinding: '3',
      icon: <Diamond size={18} strokeWidth={1.75} />,
    },
    {
      type: 'ellipse',
      title: 'Ellipse — O or 4',
      keybinding: '4',
      icon: <Circle size={18} strokeWidth={1.75} />,
    },
    {
      type: 'arrow',
      title: 'Arrow — A or 5',
      keybinding: '5',
      icon: <ArrowRight size={18} strokeWidth={1.75} />,
    },
    {
      type: 'line',
      title: 'Line — L or 6',
      keybinding: '6',
      icon: <Minus size={18} strokeWidth={2} />,
    },
    {
      type: 'freedraw',
      title: 'Draw — P or 7',
      keybinding: '7',
      icon: <Pencil size={18} strokeWidth={1.75} />,
    },
    {
      type: 'text',
      title: 'Text — T or 8',
      keybinding: '8',
      icon: <Type size={18} strokeWidth={1.75} />,
    },
    {
      type: 'stickynote',
      title: 'Sticky note — N',
      keybinding: 'N',
      icon: <StickyNote size={18} strokeWidth={1.75} />,
    },
    {
      type: 'eraser',
      title: 'Eraser — E or 0',
      keybinding: '0',
      icon: <Eraser size={18} strokeWidth={1.75} />,
    },
  ];

  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1 p-1 bg-white dark:bg-[#232329] border border-gray-200 dark:border-gray-700/60 rounded-xl shadow-lg backdrop-blur-md">
      {/* Lock Button */}
      <button
        type="button"
        onClick={() => setIsToolLocked((prev) => !prev)}
        title={
          isToolLocked
            ? 'Keep selected tool active after drawing — Click to unlock'
            : 'Keep selected tool active after drawing — Q'
        }
        className={`relative p-2 rounded-lg transition-colors flex items-center justify-center ${
          isToolLocked
            ? 'bg-[#ececfc] dark:bg-[#343541] text-[#6965db]'
            : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
        }`}
      >
        {isToolLocked ? (
          <Lock size={16} strokeWidth={2} />
        ) : (
          <Unlock size={16} strokeWidth={1.75} />
        )}
      </button>

      <div className="w-[1px] h-6 bg-gray-200 dark:bg-gray-700 mx-0.5" />

      {/* Main Tools */}
      {tools.map((item) => {
        const isActive = tool === item.type;
        return (
          <button
            key={item.type}
            type="button"
            onClick={() => setTool(item.type)}
            title={item.title}
            className={`relative p-2 rounded-lg transition-colors flex items-center justify-center group ${
              isActive
                ? 'bg-[#ececfc] dark:bg-[#343541] text-[#6965db]'
                : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
            }`}
          >
            {item.icon}
            <span className="absolute bottom-0.5 right-1 text-[9px] font-mono text-gray-400 group-hover:text-gray-600 dark:group-hover:text-gray-200 pointer-events-none select-none">
              {item.keybinding}
            </span>
          </button>
        );
      })}
    </div>
  );
};
