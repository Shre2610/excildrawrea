import React, { useState, useEffect, useCallback } from 'react';
import type {
  ExcalidrawElement,
  ElementType,
  ElementOptions,
} from './types';
import { DEFAULT_ELEMENT_OPTIONS } from './constants';
import { Canvas } from './components/Canvas';
import { Toolbar } from './components/Toolbar';
import { PropertiesPanel } from './components/PropertiesPanel';
import { TopLeftMenu } from './components/TopLeftMenu';
import { BottomLeftControls } from './components/BottomLeftControls';
import { HelpModal } from './components/HelpModal';
import { ExportModal } from './components/ExportModal';
import { WelcomeScreen } from './components/WelcomeScreen';
import { getCommonBounds } from './utils/collision';
import { loadFromJSON, exportToJSON } from './utils/export';

const STORAGE_KEY = 'excalidraw_elements_v1';
const STORAGE_THEME_KEY = 'excalidraw_theme_v1';
const STORAGE_BG_KEY = 'excalidraw_canvas_bg_v1';
const STORAGE_PEN_KEY = 'excalidraw_pen_only_v1';

export function App() {
  // Elements state
  const [elements, setElements] = useState<ExcalidrawElement[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {
      console.error('Failed to load saved elements', e);
    }
    return [];
  });

  // App tool and view state
  const [tool, setTool] = useState<ElementType>('selection');
  const [isToolLocked, setIsToolLocked] = useState<boolean>(false);
  const [penOnlyMode, setPenOnlyMode] = useState<boolean>(() => {
    return localStorage.getItem(STORAGE_PEN_KEY) === 'true';
  });
  const [selectedElementIds, setSelectedElementIds] = useState<string[]>([]);
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isPropertiesCompactOpen, setIsPropertiesCompactOpen] = useState<boolean>(false);

  // Theme & Grid
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    return (localStorage.getItem(STORAGE_THEME_KEY) as 'light' | 'dark') || 'light';
  });
  const [grid, setGrid] = useState<boolean>(false);
  const [canvasBgColor, setCanvasBgColor] = useState<string>(() => {
    return localStorage.getItem(STORAGE_BG_KEY) || '#ffffff';
  });

  // Default Element Options
  const [elementOptions, setElementOptions] = useState<ElementOptions>(
    DEFAULT_ELEMENT_OPTIONS
  );

  // Modals
  const [isHelpOpen, setIsHelpOpen] = useState<boolean>(false);
  const [isExportOpen, setIsExportOpen] = useState<boolean>(false);

  // History for Undo / Redo
  const [history, setHistory] = useState<ExcalidrawElement[][]>([elements]);
  const [historyIndex, setHistoryIndex] = useState<number>(0);

  // Sync dark class on documentElement
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem(STORAGE_THEME_KEY, theme);
  }, [theme]);

  // Save to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(elements));
    } catch (e) {
      console.error('Failed to save elements', e);
    }
  }, [elements]);

  useEffect(() => {
    localStorage.setItem(STORAGE_BG_KEY, canvasBgColor);
  }, [canvasBgColor]);

  useEffect(() => {
    localStorage.setItem(STORAGE_PEN_KEY, String(penOnlyMode));
  }, [penOnlyMode]);

  // Push to history
  const pushHistory = useCallback(
    (newElements: ExcalidrawElement[]) => {
      setHistory((prev) => {
        const sliced = prev.slice(0, historyIndex + 1);
        return [...sliced, newElements];
      });
      setHistoryIndex((prev) => prev + 1);
    },
    [historyIndex]
  );

  // Undo
  const handleUndo = useCallback(() => {
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1;
      setHistoryIndex(newIndex);
      setElements(history[newIndex]);
      setSelectedElementIds([]);
    }
  }, [historyIndex, history]);

  // Redo
  const handleRedo = useCallback(() => {
    if (historyIndex < history.length - 1) {
      const newIndex = historyIndex + 1;
      setHistoryIndex(newIndex);
      setElements(history[newIndex]);
      setSelectedElementIds([]);
    }
  }, [historyIndex, history]);

  // Selected elements list
  const selectedElements = elements.filter(
    (el) => selectedElementIds.includes(el.id) && !el.isDeleted
  );

  // Sync displayed options with single selected element so compact swatches reflect it
  const displayedOptions: ElementOptions =
    selectedElements.length === 1
      ? {
          strokeColor: selectedElements[0].strokeColor,
          backgroundColor: selectedElements[0].backgroundColor,
          fillStyle: selectedElements[0].fillStyle,
          strokeWidth: selectedElements[0].strokeWidth,
          strokeStyle: selectedElements[0].strokeStyle,
          roughness: selectedElements[0].roughness,
          roundness: selectedElements[0].roundness,
          opacity: selectedElements[0].opacity,
          fontSize: selectedElements[0].fontSize ?? elementOptions.fontSize,
          fontFamily: selectedElements[0].fontFamily ?? elementOptions.fontFamily,
          textAlign: selectedElements[0].textAlign ?? elementOptions.textAlign,
        }
      : elementOptions;

  // Update options from PropertiesPanel
  const handleChangeOptions = useCallback(
    (newOpts: Partial<ElementOptions>) => {
      setElementOptions((prev) => ({ ...prev, ...newOpts }));

      if (selectedElementIds.length > 0) {
        setElements((prev) => {
          const updated = prev.map((el) => {
            if (!selectedElementIds.includes(el.id)) return el;
            return {
              ...el,
              ...newOpts,
              // If changing stroke color or bg, generate new seed so rough.js refreshes fill
              seed: Math.floor(Math.random() * 1000000),
            };
          });
          pushHistory(updated.filter((item) => !item.isDeleted));
          return updated;
        });
      }
    },
    [selectedElementIds, pushHistory]
  );

  // Layer ordering
  const handleLayerAction = useCallback(
    (action: 'front' | 'forward' | 'backward' | 'back') => {
      if (selectedElementIds.length === 0) return;

      setElements((prev) => {
        const list = [...prev];
        const selectedSet = new Set(selectedElementIds);

        if (action === 'front') {
          const unselected = list.filter((el) => !selectedSet.has(el.id));
          const selected = list.filter((el) => selectedSet.has(el.id));
          const updated = [...unselected, ...selected];
          pushHistory(updated);
          return updated;
        }

        if (action === 'back') {
          const unselected = list.filter((el) => !selectedSet.has(el.id));
          const selected = list.filter((el) => selectedSet.has(el.id));
          const updated = [...selected, ...unselected];
          pushHistory(updated);
          return updated;
        }

        if (action === 'forward') {
          for (let i = list.length - 2; i >= 0; i--) {
            if (selectedSet.has(list[i].id) && !selectedSet.has(list[i + 1].id)) {
              const temp = list[i];
              list[i] = list[i + 1];
              list[i + 1] = temp;
            }
          }
          pushHistory(list);
          return list;
        }

        if (action === 'backward') {
          for (let i = 1; i < list.length; i++) {
            if (selectedSet.has(list[i].id) && !selectedSet.has(list[i - 1].id)) {
              const temp = list[i];
              list[i] = list[i - 1];
              list[i - 1] = temp;
            }
          }
          pushHistory(list);
          return list;
        }

        return prev;
      });
    },
    [selectedElementIds, pushHistory]
  );

  // Duplicate
  const handleDuplicate = useCallback(() => {
    if (selectedElementIds.length === 0) return;

    const offset = 24;
    const duplicatedElements: ExcalidrawElement[] = [];
    const newSelectedIds: string[] = [];

    elements.forEach((el) => {
      if (selectedElementIds.includes(el.id) && !el.isDeleted) {
        const newId = `el_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        newSelectedIds.push(newId);
        duplicatedElements.push({
          ...el,
          id: newId,
          x: el.x + offset,
          y: el.y + offset,
          seed: Math.floor(Math.random() * 1000000),
        });
      }
    });

    const updated = [...elements, ...duplicatedElements];
    setElements(updated);
    setSelectedElementIds(newSelectedIds);
    pushHistory(updated.filter((el) => !el.isDeleted));
  }, [selectedElementIds, elements, pushHistory]);

  // Delete
  const handleDelete = useCallback(() => {
    if (selectedElementIds.length === 0) return;

    const updated = elements.map((el) => {
      if (selectedElementIds.includes(el.id)) {
        return { ...el, isDeleted: true };
      }
      return el;
    });

    setElements(updated);
    setSelectedElementIds([]);
    pushHistory(updated.filter((el) => !el.isDeleted));
  }, [selectedElementIds, elements, pushHistory]);

  // Zoom to fit all elements on screen
  const handleZoomToFit = useCallback(() => {
    const active = elements.filter((el) => !el.isDeleted);
    if (active.length === 0) {
      setZoom(1);
      setPan({ x: 0, y: 0 });
      return;
    }
    const bounds = getCommonBounds(active);
    if (!bounds) return;

    const padding = 80;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const scaleX = (vw - padding * 2) / Math.max(bounds.width, 40);
    const scaleY = (vh - padding * 2) / Math.max(bounds.height, 40);
    const nextZoom = Math.min(Math.max(0.1, Math.min(scaleX, scaleY)), 2);

    setZoom(nextZoom);
    setPan({
      x: vw / 2 - bounds.centerX * nextZoom,
      y: vh / 2 - bounds.centerY * nextZoom,
    });
  }, [elements]);

  // Clear Canvas
  const handleClearCanvas = useCallback(() => {
    if (window.confirm('Are you sure you want to clear the entire canvas?')) {
      setElements([]);
      setSelectedElementIds([]);
      pushHistory([]);
    }
  }, [pushHistory]);

  // Open file
  const handleOpenFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const data = await loadFromJSON(file);
      setElements(data.elements);
      if (data.viewBackgroundColor) {
        setCanvasBgColor(data.viewBackgroundColor);
      }
      setSelectedElementIds([]);
      pushHistory(data.elements);
    } catch (err) {
      alert('Failed to load file. Please check that it is a valid Excalidraw file.');
      console.error(err);
    }
  };

  // Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't intercept if user is typing in an input or textarea
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
        return;
      }

      // Undo / Redo
      if ((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z')) {
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
        return;
      }

      if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || e.key === 'Y')) {
        e.preventDefault();
        handleRedo();
        return;
      }

      // Select All
      if ((e.ctrlKey || e.metaKey) && (e.key === 'a' || e.key === 'A')) {
        e.preventDefault();
        setSelectedElementIds(
          elements.filter((el) => !el.isDeleted).map((el) => el.id)
        );
        return;
      }

      // Duplicate
      if ((e.ctrlKey || e.metaKey) && (e.key === 'd' || e.key === 'D')) {
        e.preventDefault();
        handleDuplicate();
        return;
      }

      // Delete
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        handleDelete();
        return;
      }

      // Save / Export
      if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'S')) {
        e.preventDefault();
        exportToJSON(elements, canvasBgColor, 'drawing.excalidraw');
        return;
      }

      // Export Image
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'e' || e.key === 'E')) {
        e.preventDefault();
        setIsExportOpen(true);
        return;
      }

      // Zoom
      if ((e.ctrlKey || e.metaKey) && (e.key === '=' || e.key === '+')) {
        e.preventDefault();
        setZoom((prev) => Math.min(5, prev * 1.15));
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key === '-') {
        e.preventDefault();
        setZoom((prev) => Math.max(0.1, prev / 1.15));
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key === '0') {
        e.preventDefault();
        setZoom(1);
        setPan({ x: 0, y: 0 });
        return;
      }

      // Grid toggle
      if ((e.ctrlKey || e.metaKey) && e.key === "'") {
        e.preventDefault();
        setGrid((prev) => !prev);
        return;
      }

      // Help
      if (e.key === '?') {
        e.preventDefault();
        setIsHelpOpen((prev) => !prev);
        return;
      }

      // Lock tool toggle
      if (e.key.toLowerCase() === 'q') {
        setIsToolLocked((prev) => !prev);
        return;
      }

      // Tool Switching
      switch (e.key.toLowerCase()) {
        case '1':
        case 'v':
          setTool('selection');
          break;
        case '2':
        case 'r':
          setTool('rectangle');
          break;
        case '3':
        case 'd':
          setTool('diamond');
          break;
        case '4':
        case 'o':
          setTool('ellipse');
          break;
        case '5':
        case 'a':
          setTool('arrow');
          break;
        case '6':
        case 'l':
          setTool('line');
          break;
        case '7':
        case 'p':
          setTool('freedraw');
          break;
        case '8':
        case 't':
          setTool('text');
          break;
        case 'n':
          setTool('stickynote');
          break;
        case '0':
        case 'e':
          setTool('eraser');
          break;
        case 'h':
          setTool('hand');
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    elements,
    canvasBgColor,
    handleUndo,
    handleRedo,
    handleDuplicate,
    handleDelete,
  ]);

  const activeElements = elements.filter((el) => !el.isDeleted);
  const showWelcome = activeElements.length === 0;

  return (
    <div
      className={`relative w-screen h-dvh overflow-hidden ${
        theme === 'dark' ? 'dark' : ''
      }`}
    >
      {/* Top Left Menu */}
      <TopLeftMenu
        theme={theme}
        setTheme={setTheme}
        grid={grid}
        setGrid={setGrid}
        penOnlyMode={penOnlyMode}
        setPenOnlyMode={setPenOnlyMode}
        canvasBgColor={canvasBgColor}
        setCanvasBgColor={setCanvasBgColor}
        onOpenFile={handleOpenFile}
        onExportImage={() => setIsExportOpen(true)}
        onExportJSON={() => exportToJSON(elements, canvasBgColor, 'drawing.excalidraw')}
        onZoomToFit={handleZoomToFit}
        onClearCanvas={handleClearCanvas}
        onOpenHelp={() => setIsHelpOpen(true)}
      />

      {/* Responsive Toolbar (Top on tablet/desktop >= 768px, Bottom on compact < 768px) */}
      <Toolbar
        tool={tool}
        setTool={setTool}
        isToolLocked={isToolLocked}
        setIsToolLocked={setIsToolLocked}
        penOnlyMode={penOnlyMode}
        setPenOnlyMode={setPenOnlyMode}
      />

      {/* Properties Panel (Full side panel >= 1024px, Compact 3-button pill + popover < 1024px) */}
      <PropertiesPanel
        tool={tool}
        options={displayedOptions}
        onChangeOptions={handleChangeOptions}
        selectedElements={selectedElements}
        onLayerAction={handleLayerAction}
        onDuplicate={handleDuplicate}
        onDelete={handleDelete}
        isCompactOpen={isPropertiesCompactOpen}
        setIsCompactOpen={setIsPropertiesCompactOpen}
      />

      {/* Interactive Canvas */}
      <Canvas
        elements={elements}
        setElements={setElements}
        tool={tool}
        setTool={setTool}
        isToolLocked={isToolLocked}
        penOnlyMode={penOnlyMode}
        selectedElementIds={selectedElementIds}
        setSelectedElementIds={setSelectedElementIds}
        zoom={zoom}
        setZoom={setZoom}
        pan={pan}
        setPan={setPan}
        theme={theme}
        grid={grid}
        canvasBgColor={canvasBgColor}
        elementOptions={elementOptions}
        pushHistory={pushHistory}
        onCanvasInteract={() => setIsPropertiesCompactOpen(false)}
      />

      {/* Bottom Controls (Zoom, Fit, Undo/Redo, Quick Selection Actions on Tablet) */}
      <BottomLeftControls
        zoom={zoom}
        onZoomIn={() => setZoom((prev) => Math.min(5, prev * 1.15))}
        onZoomOut={() => setZoom((prev) => Math.max(0.1, prev / 1.15))}
        onResetZoom={() => {
          setZoom(1);
          setPan({ x: 0, y: 0 });
        }}
        onZoomToFit={handleZoomToFit}
        canUndo={historyIndex > 0}
        canRedo={historyIndex < history.length - 1}
        onUndo={handleUndo}
        onRedo={handleRedo}
        hasSelection={selectedElements.length > 0}
        onDuplicate={handleDuplicate}
        onDelete={handleDelete}
      />

      {/* Welcome Screen on Empty Canvas */}
      {showWelcome && (
        <WelcomeScreen
          onOpenFile={() => {
            const input = document.querySelector('input[type="file"]') as HTMLInputElement;
            input?.click();
          }}
          onOpenHelp={() => setIsHelpOpen(true)}
          onQuickStart={() => setTool('rectangle')}
        />
      )}

      {/* Help Modal */}
      <HelpModal isOpen={isHelpOpen} onClose={() => setIsHelpOpen(false)} />

      {/* Export Modal */}
      <ExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        elements={elements}
        canvasBgColor={canvasBgColor}
        theme={theme}
      />
    </div>
  );
}

export default App;
