import React, { useRef, useEffect, useState, useCallback } from 'react';
import rough from 'roughjs';
import type {
  ExcalidrawElement,
  ElementType,
  TransformHandleType,
  ElementOptions,
} from '../types';
import {
  renderElement,
  renderSelectionBox,
  renderMarquee,
  renderGrid,
} from '../utils/renderer';
import {
  getCommonBounds,
  isPointInElement,
  getTransformHandleAtPoint,
  isElementInBox,
} from '../utils/collision';

interface CanvasProps {
  elements: ExcalidrawElement[];
  setElements: React.Dispatch<React.SetStateAction<ExcalidrawElement[]>>;
  tool: ElementType;
  setTool: (tool: ElementType) => void;
  isToolLocked: boolean;
  selectedElementIds: string[];
  setSelectedElementIds: (ids: string[]) => void;
  zoom: number;
  setZoom: React.Dispatch<React.SetStateAction<number>>;
  pan: { x: number; y: number };
  setPan: React.Dispatch<React.SetStateAction<{ x: number; y: number }>>;
  theme: 'light' | 'dark';
  grid: boolean;
  canvasBgColor: string;
  elementOptions: ElementOptions;
  pushHistory: (newElements: ExcalidrawElement[]) => void;
}

type ActionMode =
  | 'none'
  | 'drawing'
  | 'moving'
  | 'resizing'
  | 'rotating'
  | 'selecting'
  | 'panning'
  | 'erasing';

export const Canvas: React.FC<CanvasProps> = ({
  elements,
  setElements,
  tool,
  setTool,
  isToolLocked,
  selectedElementIds,
  setSelectedElementIds,
  zoom,
  setZoom,
  pan,
  setPan,
  theme,
  grid,
  canvasBgColor,
  elementOptions,
  pushHistory,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Interaction State
  const [actionMode, setActionMode] = useState<ActionMode>('none');
  const [activeHandle, setActiveHandle] = useState<TransformHandleType | null>(null);
  const [cursorStyle, setCursorStyle] = useState<string>('default');

  // Text inline editing state
  const [editingElementId, setEditingElementId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState<string>('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Dragging & Interaction memory
  const startPointerRef = useRef<{ wx: number; wy: number; sx: number; sy: number }>({
    wx: 0,
    wy: 0,
    sx: 0,
    sy: 0,
  });
  const currentPointerRef = useRef<{ wx: number; wy: number; sx: number; sy: number }>({
    wx: 0,
    wy: 0,
    sx: 0,
    sy: 0,
  });
  const initialElementsRef = useRef<ExcalidrawElement[]>([]);
  const isSpacePressedRef = useRef<boolean>(false);

  // Convert screen coordinates to world coordinates
  const screenToWorld = useCallback(
    (sx: number, sy: number) => {
      return {
        wx: (sx - pan.x) / zoom,
        wy: (sy - pan.y) / zoom,
      };
    },
    [pan, zoom]
  );

  // Convert world coordinates to screen coordinates
  const worldToScreen = useCallback(
    (wx: number, wy: number) => {
      return {
        sx: wx * zoom + pan.x,
        sy: wy * zoom + pan.y,
      };
    },
    [pan, zoom]
  );

  // Selected elements array
  const selectedElements = elements.filter(
    (el) => selectedElementIds.includes(el.id) && !el.isDeleted
  );
  const selectionBounds = getCommonBounds(selectedElements);

  // Track window size and render canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Handle high DPI display
    const dpr = window.devicePixelRatio || 1;
    const width = window.innerWidth;
    const height = window.innerHeight;

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    ctx.scale(dpr, dpr);

    // Clear background
    ctx.fillStyle = canvasBgColor || (theme === 'dark' ? '#121212' : '#ffffff');
    ctx.fillRect(0, 0, width, height);

    // Draw Grid
    if (grid) {
      renderGrid(ctx, width, height, pan, zoom, theme === 'dark');
    }

    // Canvas Transformation for World Coordinates
    ctx.save();
    ctx.translate(pan.x, pan.y);
    ctx.scale(zoom, zoom);

    const rc = rough.canvas(canvas);

    // Render all elements
    elements.forEach((element) => {
      if (element.id === editingElementId) return; // Hide while editing in textarea
      renderElement(rc, ctx, element);
    });

    // Render Selection Box
    if (selectedElements.length > 0 && selectionBounds && actionMode !== 'erasing') {
      const isSingle = selectedElements.length === 1;
      const angle = isSingle ? selectedElements[0].angle : 0;
      renderSelectionBox(ctx, selectionBounds, isSingle, angle);
    }

    ctx.restore();

    // Render Marquee selection rectangle (Screen space)
    if (actionMode === 'selecting') {
      const { sx: startX, sy: startY } = startPointerRef.current;
      const { sx: currX, sy: currY } = currentPointerRef.current;
      renderMarquee(ctx, startX, startY, currX, currY);
    }

    // Render Eraser trail
    if (actionMode === 'erasing') {
      const { sx, sy } = currentPointerRef.current;
      ctx.save();
      ctx.beginPath();
      ctx.arc(sx, sy, 12, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(239, 68, 68, 0.25)';
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 1.5;
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }, [
    elements,
    pan,
    zoom,
    grid,
    theme,
    canvasBgColor,
    selectedElements,
    selectionBounds,
    actionMode,
    editingElementId,
  ]);

  // Pointer Down Handler
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    // If inline editing text, commit text
    if (editingElementId) {
      commitEditingText();
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);

    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const { wx, wy } = screenToWorld(sx, sy);

    startPointerRef.current = { wx, wy, sx, sy };
    currentPointerRef.current = { wx, wy, sx, sy };
    initialElementsRef.current = JSON.parse(JSON.stringify(elements));

    // Middle click or Space + Click or Hand tool -> Pan
    if (e.button === 1 || isSpacePressedRef.current || tool === 'hand') {
      setActionMode('panning');
      setCursorStyle('grabbing');
      return;
    }

    if (e.button !== 0) return; // Only primary button for tools

    // Eraser Tool
    if (tool === 'eraser') {
      setActionMode('erasing');
      eraseAtPoint(wx, wy);
      return;
    }

    // Selection Tool Mode
    if (tool === 'selection') {
      // 1. Check if clicked a transform handle on current selection
      if (selectedElements.length > 0 && selectionBounds) {
        const isSingle = selectedElements.length === 1;
        const angle = isSingle ? selectedElements[0].angle : 0;
        const handle = getTransformHandleAtPoint(wx, wy, selectionBounds, angle, zoom);
        if (handle) {
          if (handle === 'rot') {
            setActionMode('rotating');
          } else {
            setActionMode('resizing');
            setActiveHandle(handle);
          }
          return;
        }
      }

      // 2. Check if clicked an element
      const hitElement = [...elements].reverse().find((el) => isPointInElement(wx, wy, el));

      if (hitElement) {
        if (e.shiftKey) {
          // Toggle selection with Shift
          if (selectedElementIds.includes(hitElement.id)) {
            setSelectedElementIds(selectedElementIds.filter((id) => id !== hitElement.id));
          } else {
            setSelectedElementIds([...selectedElementIds, hitElement.id]);
          }
        } else {
          // Select element if not already selected
          if (!selectedElementIds.includes(hitElement.id)) {
            setSelectedElementIds([hitElement.id]);
          }
        }
        setActionMode('moving');
        return;
      }

      // 3. Clicked empty space -> start marquee selection
      setSelectedElementIds([]);
      setActionMode('selecting');
      return;
    }

    // Text Tool Click -> start inline editing
    if (tool === 'text') {
      startTextEditing(wx, wy);
      return;
    }

    // Sticky Note Tool Click -> create sticky note
    if (tool === 'stickynote') {
      const newElement: ExcalidrawElement = {
        id: `el_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        type: 'stickynote',
        x: wx - 90,
        y: wy - 90,
        width: 180,
        height: 180,
        angle: 0,
        strokeColor: elementOptions.strokeColor,
        backgroundColor: '#ffec99', // Warm sticky note yellow
        fillStyle: 'solid',
        strokeWidth: 2.5,
        strokeStyle: 'solid',
        roughness: 1,
        opacity: 100,
        roundness: 'sharp',
        seed: Math.floor(Math.random() * 1000000),
        text: 'Note',
        fontSize: 20,
        fontFamily: 'Virgil',
        textAlign: 'center',
      };
      const updated = [...elements, newElement];
      setElements(updated);
      pushHistory(updated);
      setSelectedElementIds([newElement.id]);
      if (!isToolLocked) setTool('selection');
      return;
    }

    // Shape Drawing Tool (rectangle, diamond, ellipse, arrow, line, freedraw)
    const newElement: ExcalidrawElement = {
      id: `el_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      type: tool,
      x: wx,
      y: wy,
      width: 0,
      height: 0,
      angle: 0,
      strokeColor: elementOptions.strokeColor,
      backgroundColor: elementOptions.backgroundColor,
      fillStyle: elementOptions.fillStyle,
      strokeWidth: elementOptions.strokeWidth,
      strokeStyle: elementOptions.strokeStyle,
      roughness: elementOptions.roughness,
      opacity: elementOptions.opacity,
      roundness: elementOptions.roundness,
      seed: Math.floor(Math.random() * 1000000),
      points: tool === 'freedraw' ? [{ x: 0, y: 0, pressure: e.pressure || 0.5 }] : undefined,
    };

    setElements((prev) => [...prev, newElement]);
    setSelectedElementIds([newElement.id]);
    setActionMode('drawing');
  };

  // Pointer Move Handler
  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const { wx, wy } = screenToWorld(sx, sy);

    currentPointerRef.current = { wx, wy, sx, sy };
    const { wx: startWX, wy: startWY } = startPointerRef.current;

    // Hover Cursor Updates when idle
    if (actionMode === 'none') {
      updateHoverCursor(wx, wy);
      return;
    }

    // Panning
    if (actionMode === 'panning') {
      const dx = sx - startPointerRef.current.sx;
      const dy = sy - startPointerRef.current.sy;
      startPointerRef.current.sx = sx;
      startPointerRef.current.sy = sy;
      setPan((prev) => ({ x: prev.x + dx, y: prev.y + dy }));
      return;
    }

    // Erasing
    if (actionMode === 'erasing') {
      eraseAtPoint(wx, wy);
      return;
    }

    // Drawing New Shape
    if (actionMode === 'drawing') {
      const activeId = selectedElementIds[0];
      if (!activeId) return;

      setElements((prev) =>
        prev.map((el) => {
          if (el.id !== activeId) return el;

          if (el.type === 'freedraw') {
            const relX = wx - el.x;
            const relY = wy - el.y;
            const pts = el.points || [];
            return {
              ...el,
              points: [...pts, { x: relX, y: relY, pressure: e.pressure || 0.5 }],
            };
          }

          let w = wx - startWX;
          let h = wy - startWY;

          // Square / Circle constraint with Shift
          if (e.shiftKey && (el.type === 'rectangle' || el.type === 'ellipse' || el.type === 'diamond')) {
            const max = Math.max(Math.abs(w), Math.abs(h));
            w = (w < 0 ? -1 : 1) * max;
            h = (h < 0 ? -1 : 1) * max;
          }

          return {
            ...el,
            width: w,
            height: h,
          };
        })
      );
      return;
    }

    // Moving Selected Elements
    if (actionMode === 'moving') {
      const dx = wx - startWX;
      const dy = wy - startWY;

      setElements((prev) =>
        prev.map((el) => {
          if (!selectedElementIds.includes(el.id)) return el;
          const initial = initialElementsRef.current.find((item) => item.id === el.id);
          if (!initial) return el;
          return {
            ...el,
            x: initial.x + dx,
            y: initial.y + dy,
          };
        })
      );
      return;
    }

    // Resizing
    if (actionMode === 'resizing' && activeHandle && selectedElements.length > 0) {
      handleResize(wx, wy, e.shiftKey);
      return;
    }

    // Rotating
    if (actionMode === 'rotating' && selectedElements.length > 0 && selectionBounds) {
      const cx = selectionBounds.centerX;
      const cy = selectionBounds.centerY;
      let angle = Math.atan2(wy - cy, wx - cx) + Math.PI / 2;

      // Snap to 15 degrees if Shift is held
      if (e.shiftKey) {
        const snap = Math.PI / 12; // 15 deg
        angle = Math.round(angle / snap) * snap;
      }

      setElements((prev) =>
        prev.map((el) => {
          if (!selectedElementIds.includes(el.id)) return el;
          return { ...el, angle };
        })
      );
      return;
    }

    // Marquee Selection Box
    if (actionMode === 'selecting') {
      const box = {
        minX: Math.min(startWX, wx),
        minY: Math.min(startWY, wy),
        maxX: Math.max(startWX, wx),
        maxY: Math.max(startWY, wy),
      };

      const matchingIds = elements
        .filter((el) => isElementInBox(el, box))
        .map((el) => el.id);

      setSelectedElementIds(matchingIds);
    }
  };

  // Pointer Up Handler
  const handlePointerUp = () => {
    if (actionMode === 'none') return;

    // Normalizing drawn elements (if drawn from bottom-right to top-left)
    if (actionMode === 'drawing') {
      const activeId = selectedElementIds[0];
      if (activeId) {
        setElements((prev) =>
          prev.map((el) => {
            if (el.id !== activeId) return el;
            if (el.type === 'freedraw') {
              // Bound freedraw points
              const pts = el.points || [];
              if (pts.length <= 1) return { ...el, isDeleted: true };
              return el;
            }
            if (Math.abs(el.width) < 4 && Math.abs(el.height) < 4) {
              return { ...el, isDeleted: true };
            }

            let { x, y, width, height } = el;
            if (width < 0 && el.type !== 'line' && el.type !== 'arrow') {
              x += width;
              width = Math.abs(width);
            }
            if (height < 0 && el.type !== 'line' && el.type !== 'arrow') {
              y += height;
              height = Math.abs(height);
            }
            return { ...el, x, y, width, height };
          })
        );

        if (!isToolLocked) {
          setTool('selection');
        }
      }
    }

    // Push action to history
    pushHistory(elements.filter((el) => !el.isDeleted));

    setActionMode('none');
    setActiveHandle(null);
    setCursorStyle(tool === 'hand' ? 'grab' : 'default');
  };

  // Resize calculation
  const handleResize = (wx: number, wy: number, _keepRatio: boolean) => {
    if (!selectionBounds || selectedElements.length === 0) return;

    const initial = initialElementsRef.current.filter((el) =>
      selectedElementIds.includes(el.id)
    );
    const initialBounds = getCommonBounds(initial);
    if (!initialBounds) return;

    const handle = activeHandle;
    let newMinX = initialBounds.minX;
    let newMinY = initialBounds.minY;
    let newMaxX = initialBounds.maxX;
    let newMaxY = initialBounds.maxY;

    if (handle?.includes('w')) newMinX = wx;
    if (handle?.includes('e')) newMaxX = wx;
    if (handle?.includes('n')) newMinY = wy;
    if (handle?.includes('s')) newMaxY = wy;

    let newWidth = newMaxX - newMinX;
    let newHeight = newMaxY - newMinY;

    if (newWidth === 0) newWidth = 1;
    if (newHeight === 0) newHeight = 1;

    const scaleX = newWidth / (initialBounds.width || 1);
    const scaleY = newHeight / (initialBounds.height || 1);

    setElements((prev) =>
      prev.map((el) => {
        if (!selectedElementIds.includes(el.id)) return el;
        const orig = initial.find((item) => item.id === el.id);
        if (!orig) return el;

        const relX = orig.x - initialBounds.minX;
        const relY = orig.y - initialBounds.minY;

        return {
          ...el,
          x: newMinX + relX * scaleX,
          y: newMinY + relY * scaleY,
          width: orig.width * scaleX,
          height: orig.height * scaleY,
        };
      })
    );
  };

  // Erase elements at point
  const eraseAtPoint = (wx: number, wy: number) => {
    const threshold = 16 / zoom;
    let hasDeleted = false;
    const updated = elements.map((el) => {
      if (el.isDeleted) return el;
      if (isPointInElement(wx, wy, el, threshold)) {
        hasDeleted = true;
        return { ...el, isDeleted: true };
      }
      return el;
    });

    if (hasDeleted) {
      setElements(updated);
      setSelectedElementIds([]);
    }
  };

  // Update hover cursor
  const updateHoverCursor = (wx: number, wy: number) => {
    if (isSpacePressedRef.current || tool === 'hand') {
      setCursorStyle('grab');
      return;
    }
    if (tool === 'eraser') {
      setCursorStyle('crosshair');
      return;
    }
    if (tool !== 'selection') {
      setCursorStyle('crosshair');
      return;
    }

    if (selectedElements.length > 0 && selectionBounds) {
      const isSingle = selectedElements.length === 1;
      const angle = isSingle ? selectedElements[0].angle : 0;
      const handle = getTransformHandleAtPoint(wx, wy, selectionBounds, angle, zoom);
      if (handle) {
        if (handle === 'rot') {
          setCursorStyle('grab');
          return;
        }
        if (handle === 'nw' || handle === 'se') {
          setCursorStyle('nwse-resize');
          return;
        }
        if (handle === 'ne' || handle === 'sw') {
          setCursorStyle('nesw-resize');
          return;
        }
        if (handle === 'n' || handle === 's') {
          setCursorStyle('ns-resize');
          return;
        }
        if (handle === 'e' || handle === 'w') {
          setCursorStyle('ew-resize');
          return;
        }
      }
    }

    const hit = [...elements].reverse().find((el) => isPointInElement(wx, wy, el));
    if (hit) {
      setCursorStyle('move');
    } else {
      setCursorStyle('default');
    }
  };

  // Start inline text editing
  const startTextEditing = (wx: number, wy: number) => {
    const newElement: ExcalidrawElement = {
      id: `el_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      type: 'text',
      x: wx,
      y: wy,
      width: 120,
      height: 30,
      angle: 0,
      strokeColor: elementOptions.strokeColor,
      backgroundColor: 'transparent',
      fillStyle: 'solid',
      strokeWidth: elementOptions.strokeWidth,
      strokeStyle: 'solid',
      roughness: 1,
      opacity: 100,
      roundness: 'round',
      seed: Math.floor(Math.random() * 1000000),
      text: '',
      fontSize: elementOptions.fontSize,
      fontFamily: elementOptions.fontFamily,
      textAlign: elementOptions.textAlign,
    };

    setElements((prev) => [...prev, newElement]);
    setSelectedElementIds([newElement.id]);
    setEditingElementId(newElement.id);
    setEditingText('');

    if (!isToolLocked) setTool('selection');
  };

  // Double click to edit existing text or sticky note
  const handleDoubleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const { wx, wy } = screenToWorld(sx, sy);

    const hit = [...elements]
      .reverse()
      .find(
        (el) =>
          (el.type === 'text' || el.type === 'stickynote') &&
          isPointInElement(wx, wy, el)
      );

    if (hit) {
      setEditingElementId(hit.id);
      setEditingText(hit.text || '');
      setSelectedElementIds([hit.id]);
    }
  };

  // Commit text editing
  const commitEditingText = () => {
    if (!editingElementId) return;

    setElements((prev) =>
      prev.map((el) => {
        if (el.id !== editingElementId) return el;
        const text = editingText.trim();
        if (!text && el.type === 'text') {
          return { ...el, isDeleted: true };
        }

        // Measure text bounding box
        const lines = text.split('\n');
        const fontSize = el.fontSize || 20;
        const lineHeight = fontSize * 1.35;
        const height = Math.max(30, lines.length * lineHeight);

        // Approximate width based on longest line
        const maxLen = Math.max(...lines.map((l) => l.length), 1);
        const width = Math.max(40, maxLen * fontSize * 0.65);

        return {
          ...el,
          text,
          width: el.type === 'stickynote' ? el.width : width,
          height: el.type === 'stickynote' ? el.height : height,
        };
      })
    );

    pushHistory(elements.filter((el) => !el.isDeleted));
    setEditingElementId(null);
    setEditingText('');
  };

  // Wheel Handler (Pinch Zoom & Scroll Pan)
  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();

    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;

    // Zoom if Ctrl key is pressed (pinch on trackpad sends ctrlKey: true)
    if (e.ctrlKey || e.metaKey) {
      const zoomFactor = -e.deltaY * 0.005;
      const newZoom = Math.min(Math.max(0.1, zoom * (1 + zoomFactor)), 5);

      // Zoom centered at cursor
      const wx = (sx - pan.x) / zoom;
      const wy = (sy - pan.y) / zoom;

      setPan({
        x: sx - wx * newZoom,
        y: sy - wy * newZoom,
      });
      setZoom(newZoom);
    } else {
      // Pan canvas
      setPan((prev) => ({
        x: prev.x - e.deltaX,
        y: prev.y - e.deltaY,
      }));
    }
  };

  // Space key tracking for Pan
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !editingElementId) {
        isSpacePressedRef.current = true;
        setCursorStyle('grab');
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        isSpacePressedRef.current = false;
        setCursorStyle(tool === 'hand' ? 'grab' : 'default');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [editingElementId, tool]);

  // Position of inline editing textarea
  const editingElement = elements.find((el) => el.id === editingElementId);
  const textScreenPos = editingElement
    ? worldToScreen(editingElement.x, editingElement.y)
    : { sx: 0, sy: 0 };

  return (
    <div
      ref={containerRef}
      className="relative w-screen h-screen overflow-hidden select-none"
      style={{ cursor: cursorStyle }}
    >
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onDoubleClick={handleDoubleClick}
        onWheel={handleWheel}
        className="block touch-none"
      />

      {/* Inline Text Editing Overlay */}
      {editingElement && (
        <textarea
          ref={textareaRef}
          value={editingText}
          onChange={(e) => setEditingText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              commitEditingText();
            }
          }}
          onBlur={commitEditingText}
          autoFocus
          className="absolute bg-transparent outline-none resize-none overflow-hidden z-40 p-0 border-b border-[#6965db]"
          style={{
            left: `${textScreenPos.sx}px`,
            top: `${textScreenPos.sy}px`,
            fontSize: `${(editingElement.fontSize || 20) * zoom}px`,
            fontFamily: `${editingElement.fontFamily || 'Virgil'}, cursive, sans-serif`,
            color: editingElement.strokeColor || '#1e1e1e',
            lineHeight: 1.35,
            width: `${Math.max(160, editingElement.width * zoom)}px`,
            height: `${Math.max(40, editingElement.height * zoom)}px`,
            textAlign: editingElement.textAlign || 'left',
          }}
        />
      )}
    </div>
  );
};
