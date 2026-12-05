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
  penOnlyMode: boolean;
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
  onCanvasInteract?: () => void;
}

type ActionMode =
  | 'none'
  | 'drawing'
  | 'moving'
  | 'resizing'
  | 'rotating'
  | 'selecting'
  | 'panning'
  | 'pinch-pan'
  | 'erasing';

interface ActivePointer {
  sx: number;
  sy: number;
  pointerType: string;
}

export const Canvas: React.FC<CanvasProps> = ({
  elements,
  setElements,
  tool,
  setTool,
  isToolLocked,
  penOnlyMode,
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
  onCanvasInteract,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Viewport size tracking (handles tablet orientation & split-screen resize)
  const [viewportSize, setViewportSize] = useState<{ width: number; height: number }>(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1024,
    height: typeof window !== 'undefined' ? window.innerHeight : 768,
  }));

  // Track whether user is interacting via touch for larger selection handles
  const [isTouchInput, setIsTouchInput] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(pointer: coarse)').matches : false
  );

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

  // Latest state refs for accurate synchronous history & multi-touch math
  const latestElementsRef = useRef<ExcalidrawElement[]>(elements);
  const zoomRef = useRef<number>(zoom);
  const panRef = useRef<{ x: number; y: number }>(pan);

  useEffect(() => {
    latestElementsRef.current = elements;
  }, [elements]);

  useEffect(() => {
    zoomRef.current = zoom;
  }, [zoom]);

  useEffect(() => {
    panRef.current = pan;
  }, [pan]);

  // Multi-touch pinch & pan tracking
  const activePointersRef = useRef<Map<number, ActivePointer>>(new Map());
  const pinchStateRef = useRef<{
    prevDist: number;
    prevMidX: number;
    prevMidY: number;
  } | null>(null);

  // Double-tap tracking for touch text editing
  const lastTapRef = useRef<{ time: number; sx: number; sy: number } | null>(null);

  // Listen to window resize / tablet orientation change
  useEffect(() => {
    const updateSize = () => {
      setViewportSize({
        width: window.innerWidth,
        height: window.innerHeight,
      });
    };

    window.addEventListener('resize', updateSize);
    window.visualViewport?.addEventListener('resize', updateSize);
    return () => {
      window.removeEventListener('resize', updateSize);
      window.visualViewport?.removeEventListener('resize', updateSize);
    };
  }, []);

  // Focus textarea reliably on touch & desktop when inline editing starts
  useEffect(() => {
    if (editingElementId && textareaRef.current) {
      const el = textareaRef.current;
      el.focus();
      const len = el.value.length;
      el.setSelectionRange(len, len);
    }
  }, [editingElementId]);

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
    const width = viewportSize.width;
    const height = viewportSize.height;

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
      renderSelectionBox(ctx, selectionBounds, isSingle, angle, isTouchInput);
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
      ctx.arc(sx, sy, isTouchInput ? 18 : 12, 0, Math.PI * 2);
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
    viewportSize,
    isTouchInput,
  ]);

  // Start inline text editing
  const startTextEditing = useCallback(
    (wx: number, wy: number) => {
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

      setElements((prev) => {
        const next = [...prev, newElement];
        latestElementsRef.current = next;
        return next;
      });
      setSelectedElementIds([newElement.id]);
      setEditingElementId(newElement.id);
      setEditingText('');

      if (!isToolLocked) setTool('selection');
    },
    [elementOptions, isToolLocked, setElements, setSelectedElementIds, setTool]
  );

  // Commit text editing
  const commitEditingText = useCallback(() => {
    if (!editingElementId) return;

    const updated = latestElementsRef.current.map((el) => {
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
    });

    latestElementsRef.current = updated;
    setElements(updated);
    pushHistory(updated.filter((el) => !el.isDeleted));
    setEditingElementId(null);
    setEditingText('');
  }, [editingElementId, editingText, pushHistory, setElements]);

  // Erase elements at point
  const eraseAtPoint = useCallback(
    (wx: number, wy: number, isTouch: boolean) => {
      const threshold = (isTouch ? 24 : 16) / zoom;
      let hasDeleted = false;
      const updated = latestElementsRef.current.map((el) => {
        if (el.isDeleted) return el;
        if (isPointInElement(wx, wy, el, threshold)) {
          hasDeleted = true;
          return { ...el, isDeleted: true };
        }
        return el;
      });

      if (hasDeleted) {
        latestElementsRef.current = updated;
        setElements(updated);
        setSelectedElementIds([]);
      }
    },
    [setElements, setSelectedElementIds, zoom]
  );

  // Pointer Down Handler
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    onCanvasInteract?.();

    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const { wx, wy } = screenToWorld(sx, sy);

    const isTouch = e.pointerType === 'touch';
    setIsTouchInput(isTouch);

    // Track pointer for multi-touch gestures
    activePointersRef.current.set(e.pointerId, {
      sx,
      sy,
      pointerType: e.pointerType,
    });

    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // Some browsers restrict capture on synthetic events
    }

    // Two-finger pinch-zoom & pan takes priority over any single-finger action
    if (activePointersRef.current.size === 2) {
      // Revert any in-progress single-finger draw/move/resize started moments ago
      if (
        actionMode === 'drawing' ||
        actionMode === 'moving' ||
        actionMode === 'resizing' ||
        actionMode === 'rotating' ||
        actionMode === 'selecting' ||
        actionMode === 'erasing'
      ) {
        const reverted = initialElementsRef.current;
        latestElementsRef.current = reverted;
        setElements(reverted);
        if (actionMode === 'drawing' || actionMode === 'selecting') {
          setSelectedElementIds([]);
        }
      }

      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[1].sx - pts[0].sx, pts[1].sy - pts[0].sy);
      const midX = (pts[0].sx + pts[1].sx) / 2;
      const midY = (pts[0].sy + pts[1].sy) / 2;
      pinchStateRef.current = {
        prevDist: dist,
        prevMidX: midX,
        prevMidY: midY,
      };
      setActionMode('pinch-pan');
      setCursorStyle('grabbing');
      return;
    }

    if (activePointersRef.current.size > 2) {
      return;
    }

    // If inline editing text, commit text
    if (editingElementId) {
      commitEditingText();
      return;
    }

    startPointerRef.current = { wx, wy, sx, sy };
    currentPointerRef.current = { wx, wy, sx, sy };
    initialElementsRef.current = JSON.parse(JSON.stringify(latestElementsRef.current));

    // Stylus / Palm Rejection mode: single-finger touch pans while pen draws
    if (penOnlyMode && e.pointerType === 'touch') {
      setActionMode('panning');
      setCursorStyle('grabbing');
      return;
    }

    // Middle click or Space + Click or Hand tool -> Pan
    if (e.button === 1 || isSpacePressedRef.current || tool === 'hand') {
      setActionMode('panning');
      setCursorStyle('grabbing');
      return;
    }

    if (e.button !== 0) return; // Only primary button for tools

    const hitThreshold = (isTouch ? 22 : 10) / zoom;

    // Touch / Pen double-tap detection for inline text editing
    if (e.pointerType !== 'mouse') {
      const now = Date.now();
      const prevTap = lastTapRef.current;
      if (
        prevTap &&
        now - prevTap.time < 350 &&
        Math.hypot(sx - prevTap.sx, sy - prevTap.sy) < 28
      ) {
        lastTapRef.current = null;
        const textHit = [...latestElementsRef.current]
          .reverse()
          .find(
            (el) =>
              (el.type === 'text' || el.type === 'stickynote') &&
              isPointInElement(wx, wy, el, hitThreshold)
          );
        if (textHit) {
          setEditingElementId(textHit.id);
          setEditingText(textHit.text || '');
          setSelectedElementIds([textHit.id]);
          setActionMode('none');
          return;
        }
        if (tool === 'selection') {
          startTextEditing(wx, wy);
          setActionMode('none');
          return;
        }
      } else {
        lastTapRef.current = { time: now, sx, sy };
      }
    }

    // Eraser Tool
    if (tool === 'eraser') {
      setActionMode('erasing');
      eraseAtPoint(wx, wy, isTouch);
      return;
    }

    // Selection Tool Mode
    if (tool === 'selection') {
      // 1. Check if clicked a transform handle on current selection
      if (selectedElements.length > 0 && selectionBounds) {
        const isSingle = selectedElements.length === 1;
        const angle = isSingle ? selectedElements[0].angle : 0;
        const handle = getTransformHandleAtPoint(
          wx,
          wy,
          selectionBounds,
          angle,
          zoom,
          isTouch
        );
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
      const hitElement = [...latestElementsRef.current]
        .reverse()
        .find((el) => isPointInElement(wx, wy, el, hitThreshold));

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
      const updated = [...latestElementsRef.current, newElement];
      latestElementsRef.current = updated;
      setElements(updated);
      pushHistory(updated.filter((el) => !el.isDeleted));
      setSelectedElementIds([newElement.id]);
      if (!isToolLocked) setTool('selection');
      return;
    }

    // Shape Drawing Tool (rectangle, diamond, ellipse, arrow, line, freedraw)
    const initialPressure = e.pointerType === 'pen' ? e.pressure || 0.5 : 0.5;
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
      points:
        tool === 'freedraw' ? [{ x: 0, y: 0, pressure: initialPressure }] : undefined,
    };

    setElements((prev) => {
      const next = [...prev, newElement];
      latestElementsRef.current = next;
      return next;
    });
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

    // Update tracked pointer coordinates
    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, {
        sx,
        sy,
        pointerType: e.pointerType,
      });
    }

    // Multi-touch Pinch-Zoom & Two-Finger Pan
    if (actionMode === 'pinch-pan' && activePointersRef.current.size >= 2) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[1].sx - pts[0].sx, pts[1].sy - pts[0].sy);
      const midX = (pts[0].sx + pts[1].sx) / 2;
      const midY = (pts[0].sy + pts[1].sy) / 2;

      const prev = pinchStateRef.current;
      if (prev) {
        const currentZoom = zoomRef.current;
        const currentPan = panRef.current;
        const scaleFactor = prev.prevDist > 10 ? dist / prev.prevDist : 1;
        const nextZoom = Math.min(Math.max(0.1, currentZoom * scaleFactor), 5);

        // World point under previous pinch center
        const wxCenter = (prev.prevMidX - currentPan.x) / currentZoom;
        const wyCenter = (prev.prevMidY - currentPan.y) / currentZoom;

        // Keep world center anchored at new midpoint (handles simultaneous zoom + pan!)
        const nextPan = {
          x: midX - wxCenter * nextZoom,
          y: midY - wyCenter * nextZoom,
        };

        zoomRef.current = nextZoom;
        panRef.current = nextPan;
        setZoom(nextZoom);
        setPan(nextPan);
      }

      pinchStateRef.current = {
        prevDist: dist,
        prevMidX: midX,
        prevMidY: midY,
      };
      return;
    }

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
      setPan((prev) => {
        const next = { x: prev.x + dx, y: prev.y + dy };
        panRef.current = next;
        return next;
      });
      return;
    }

    // Erasing
    if (actionMode === 'erasing') {
      eraseAtPoint(wx, wy, e.pointerType === 'touch');
      return;
    }

    // Drawing New Shape
    if (actionMode === 'drawing') {
      const activeId = selectedElementIds[0];
      if (!activeId) return;

      // Capture high-frequency coalesced stylus/touch events for smooth curves
      const coalesced =
        e.nativeEvent.getCoalescedEvents?.().length
          ? e.nativeEvent.getCoalescedEvents()
          : [e.nativeEvent];

      setElements((prev) => {
        const next = prev.map((el) => {
          if (el.id !== activeId) return el;

          if (el.type === 'freedraw') {
            const pts = el.points || [];
            const added = coalesced.map((ev) => {
              const cx = ev.clientX - rect.left;
              const cy = ev.clientY - rect.top;
              const worldPt = screenToWorld(cx, cy);
              const pressure = ev.pointerType === 'pen' ? ev.pressure || 0.5 : 0.5;
              return {
                x: worldPt.wx - el.x,
                y: worldPt.wy - el.y,
                pressure,
              };
            });
            return {
              ...el,
              points: [...pts, ...added],
            };
          }

          let w = wx - startWX;
          let h = wy - startWY;

          // Square / Circle constraint with Shift
          if (
            e.shiftKey &&
            (el.type === 'rectangle' || el.type === 'ellipse' || el.type === 'diamond')
          ) {
            const max = Math.max(Math.abs(w), Math.abs(h));
            w = (w < 0 ? -1 : 1) * max;
            h = (h < 0 ? -1 : 1) * max;
          }

          return {
            ...el,
            width: w,
            height: h,
          };
        });
        latestElementsRef.current = next;
        return next;
      });
      return;
    }

    // Moving Selected Elements
    if (actionMode === 'moving') {
      const dx = wx - startWX;
      const dy = wy - startWY;

      setElements((prev) => {
        const next = prev.map((el) => {
          if (!selectedElementIds.includes(el.id)) return el;
          const initial = initialElementsRef.current.find((item) => item.id === el.id);
          if (!initial) return el;
          return {
            ...el,
            x: initial.x + dx,
            y: initial.y + dy,
          };
        });
        latestElementsRef.current = next;
        return next;
      });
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

      setElements((prev) => {
        const next = prev.map((el) => {
          if (!selectedElementIds.includes(el.id)) return el;
          return { ...el, angle };
        });
        latestElementsRef.current = next;
        return next;
      });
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

      const matchingIds = latestElementsRef.current
        .filter((el) => isElementInBox(el, box))
        .map((el) => el.id);

      setSelectedElementIds(matchingIds);
    }
  };

  // Pointer Up Handler
  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    activePointersRef.current.delete(e.pointerId);
    const canvas = canvasRef.current;
    if (canvas) {
      try {
        if (canvas.hasPointerCapture(e.pointerId)) {
          canvas.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore
      }
    }

    if (actionMode === 'pinch-pan') {
      if (activePointersRef.current.size < 2) {
        pinchStateRef.current = null;
      }
      if (activePointersRef.current.size === 0) {
        setActionMode('none');
        setCursorStyle(tool === 'hand' ? 'grab' : 'default');
      }
      return;
    }

    if (actionMode === 'none') return;

    let finalElements = latestElementsRef.current;

    // Normalizing drawn elements (if drawn from bottom-right to top-left, or freedraw bounds)
    if (actionMode === 'drawing') {
      const activeId = selectedElementIds[0];
      if (activeId) {
        finalElements = finalElements.map((el) => {
          if (el.id !== activeId) return el;
          if (el.type === 'freedraw') {
            const pts = el.points || [];
            if (pts.length <= 1) return { ...el, isDeleted: true };

            let minX = Infinity;
            let minY = Infinity;
            let maxX = -Infinity;
            let maxY = -Infinity;
            for (const p of pts) {
              if (p.x < minX) minX = p.x;
              if (p.y < minY) minY = p.y;
              if (p.x > maxX) maxX = p.x;
              if (p.y > maxY) maxY = p.y;
            }
            const normalizedPts = pts.map((p) => ({
              ...p,
              x: p.x - minX,
              y: p.y - minY,
            }));
            return {
              ...el,
              x: el.x + minX,
              y: el.y + minY,
              width: Math.max(2, maxX - minX),
              height: Math.max(2, maxY - minY),
              points: normalizedPts,
            };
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
        });

        latestElementsRef.current = finalElements;
        setElements(finalElements);

        const activeDrawn = finalElements.find((el) => el.id === activeId);
        if (activeDrawn?.isDeleted) {
          setSelectedElementIds([]);
        }

        if (!isToolLocked) {
          setTool('selection');
        }
      }
    }

    // Push action to history only when elements were potentially mutated
    if (
      actionMode === 'drawing' ||
      actionMode === 'moving' ||
      actionMode === 'resizing' ||
      actionMode === 'rotating' ||
      actionMode === 'erasing'
    ) {
      pushHistory(finalElements.filter((el) => !el.isDeleted));
    }

    setActionMode('none');
    setActiveHandle(null);
    setCursorStyle(tool === 'hand' ? 'grab' : 'default');
  };

  // Pointer Cancel Handler (e.g. OS palm rejection / edge swipe interruption)
  const handlePointerCancel = (e: React.PointerEvent<HTMLCanvasElement>) => {
    activePointersRef.current.delete(e.pointerId);
    if (activePointersRef.current.size < 2) {
      pinchStateRef.current = null;
    }
    if (activePointersRef.current.size === 0 && actionMode !== 'none') {
      if (actionMode === 'drawing') {
        const reverted = initialElementsRef.current;
        latestElementsRef.current = reverted;
        setElements(reverted);
        setSelectedElementIds([]);
      }
      setActionMode('none');
      setActiveHandle(null);
      setCursorStyle(tool === 'hand' ? 'grab' : 'default');
    }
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

    setElements((prev) => {
      const next = prev.map((el) => {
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
          points:
            orig.type === 'freedraw' && orig.points
              ? orig.points.map((p) => ({
                  ...p,
                  x: p.x * scaleX,
                  y: p.y * scaleY,
                }))
              : orig.points,
        };
      });
      latestElementsRef.current = next;
      return next;
    });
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
      const handle = getTransformHandleAtPoint(
        wx,
        wy,
        selectionBounds,
        angle,
        zoom,
        isTouchInput
      );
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

    const hit = [...latestElementsRef.current]
      .reverse()
      .find((el) => isPointInElement(wx, wy, el, (isTouchInput ? 22 : 10) / zoom));
    if (hit) {
      setCursorStyle('move');
    } else {
      setCursorStyle('default');
    }
  };

  // Double click to edit existing text or sticky note (desktop)
  const handleDoubleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const { wx, wy } = screenToWorld(sx, sy);

    const hit = [...latestElementsRef.current]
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
    } else if (tool === 'selection') {
      startTextEditing(wx, wy);
    }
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

      const nextPan = {
        x: sx - wx * newZoom,
        y: sy - wy * newZoom,
      };
      zoomRef.current = newZoom;
      panRef.current = nextPan;
      setPan(nextPan);
      setZoom(newZoom);
    } else {
      // Pan canvas
      setPan((prev) => {
        const next = {
          x: prev.x - e.deltaX,
          y: prev.y - e.deltaY,
        };
        panRef.current = next;
        return next;
      });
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
      className="relative w-screen h-dvh overflow-hidden select-none"
      style={{ cursor: cursorStyle }}
    >
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onContextMenu={(e) => e.preventDefault()}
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
          onPointerDown={(e) => e.stopPropagation()}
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
