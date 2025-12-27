import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import {
  Pencil,
  Eraser,
  Type,
  Square,
  Circle,
  ArrowRight,
  Trash2,
  Download,
  Undo,
  Redo,
  Minus,
  Move,
  StickyNote,
  ZoomIn,
  ZoomOut,
  FileDown,
  Eye,
  EyeOff,
  ArrowLeft,
  Triangle,
  Hand,
  Ban,
  Maximize2,
  MousePointer2,
  Save,
  Grid,
  RotateCcw,
  ImageIcon
} from 'lucide-react';
import { cn } from '@/lib/utils';
import jsPDF from 'jspdf';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  TooltipProvider,
} from "@/components/ui/tooltip";
import { toast } from 'sonner';

// Types
type Tool = 'select' | 'pan' | 'pen' | 'eraser' | 'image';

interface Point {
  x: number;
  y: number;
  pressure?: number;
}

interface DrawPath {
  points: Point[];
  color: string;
  width: number;
  tool: 'pen' | 'eraser';
}

interface Shape {
  id: string;
  type: 'rectangle' | 'circle' | 'triangle' | 'line' | 'arrow' | 'text';
  x: number;
  y: number;
  width?: number;
  height?: number;
  radius?: number;
  color: string;
  strokeWidth: number;
  text?: string;
  points?: Point[];
}

interface StickyNote {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
}

interface WhiteboardImage {
  id: string;
  src: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

const WhiteboardPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // State
  const [tool, setTool] = useState<Tool>('pen');
  const [color, setColor] = useState('#00d4ff');
  const [brushSize, setBrushSize] = useState(3);
  const [paths, setPaths] = useState<DrawPath[]>([]);
  const currentPathRef = useRef<DrawPath | null>(null);
  const [shapes, setShapes] = useState<Shape[]>([]);
  const [stickyNotes, setStickyNotes] = useState<StickyNote[]>([]);
  const [editingNote, setEditingNote] = useState<string | null>(null);
  const [historyStack, setHistoryStack] = useState<{ paths: DrawPath[]; shapes: Shape[] }[]>([]);
  const [redoStack, setRedoStack] = useState<{ paths: DrawPath[]; shapes: Shape[] }[]>([]);
  const [isRecallMode, setIsRecallMode] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);
  const [zoom, setZoom] = useState(100);

  // Professional Features
  const [usePressure, setUsePressure] = useState(true);
  const [onlyPen, setOnlyPen] = useState(false);
  const [showGrid, setShowGrid] = useState(true);

  // Eraser modes: 'stroke' (delete whole object) or 'precise' (free erase)
  const [eraserMode, setEraserMode] = useState<'stroke' | 'precise'>('precise');

  // Selection state
  const [selectedObjects, setSelectedObjects] = useState<string[]>([]);

  // Shape drawing state (for click-drag resize)
  const [isDrawingShape, setIsDrawingShape] = useState(false);
  const shapeStartPoint = useRef<Point | null>(null);

  // Text editing state
  const [editingText, setEditingText] = useState<string | null>(null);
  const [textInput, setTextInput] = useState('');

  // Image state
  const [images, setImages] = useState<WhiteboardImage[]>([]);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [draggingImage, setDraggingImage] = useState<string | null>(null);
  const [resizingImage, setResizingImage] = useState<string | null>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const imageDragOffset = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const loadedImagesCache = useRef<Map<string, HTMLImageElement>>(new Map());

  // Infinite canvas - pan offset
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const lastPanPoint = useRef({ x: 0, y: 0 }); // Converted to ref for performance

  // Gesture Refs (Pointer Events)
  const activePointers = useRef<Map<number, Point>>(new Map());
  const pinchStartDist = useRef<number>(0);
  const pinchStartZoom = useRef<number>(100);

  const colors = [
    '#00d4ff', '#a855f7', '#00ff88', '#ff6b6b', '#fbbf24',
    '#ffffff', '#f472b6', '#38bdf8', '#4ade80', '#fb923c',
  ];

  const stickyColors = ['#fef08a', '#bbf7d0', '#bfdbfe', '#fecaca', '#e9d5ff'];

  // Load saved whiteboard by ID
  useEffect(() => {
    if (!id) return;
    try {
      const key = `krony-whiteboard-${id}`;
      const saved = localStorage.getItem(key);
      if (saved) {
        const data = JSON.parse(saved);

        // Sanitize loaded data
        const safePan = (data.panOffset && !isNaN(data.panOffset.x) && !isNaN(data.panOffset.y))
          ? data.panOffset
          : { x: 0, y: 0 };

        setPaths(Array.isArray(data.paths) ? data.paths : []);
        setShapes(Array.isArray(data.shapes) ? data.shapes : []);
        setStickyNotes(Array.isArray(data.stickyNotes) ? data.stickyNotes : []);
        setImages(Array.isArray(data.images) ? data.images : []);
        setPanOffset(safePan);
      }
    } catch (e) {
      console.error('Failed to load whiteboard:', e);
      // Don't show toast on load error to avoid annoyance, just log
    }
  }, [id]);

  // Auto-save
  useEffect(() => {
    if (!id) return;
    const timeout = setTimeout(() => {
      const data = { paths, shapes, stickyNotes, images, panOffset };
      localStorage.setItem(`krony-whiteboard-${id}`, JSON.stringify(data));

      // Update session timestamp
      const sessionsRaw = localStorage.getItem('krony-whiteboard-sessions');
      if (sessionsRaw) {
        const sessions = JSON.parse(sessionsRaw);
        const idx = sessions.findIndex((s: any) => s.id === id);
        if (idx !== -1) {
          sessions[idx].updatedAt = Date.now();
          localStorage.setItem('krony-whiteboard-sessions', JSON.stringify(sessions));
        }
      }
    }, 1000); // Debounce save
    return () => clearTimeout(timeout);
  }, [id, paths, shapes, stickyNotes, images, panOffset]);

  // Global mouse handlers for image drag/resize
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      // Handle image dragging
      if (draggingImage) {
        const newX = (e.clientX - imageDragOffset.current.x - panOffset.x) / (zoom / 100);
        const newY = (e.clientY - imageDragOffset.current.y - panOffset.y) / (zoom / 100);
        setImages(prev => prev.map(img =>
          img.id === draggingImage ? { ...img, x: newX, y: newY } : img
        ));
      }

      // Handle image resizing
      if (resizingImage) {
        const img = images.find(i => i.id === resizingImage);
        if (img) {
          const containerRect = containerRef.current?.getBoundingClientRect();
          if (containerRect) {
            const imgScreenX = img.x * (zoom / 100) + panOffset.x + containerRect.left;
            const imgScreenY = img.y * (zoom / 100) + panOffset.y + containerRect.top;
            const newWidth = Math.max(50, (e.clientX - imgScreenX) / (zoom / 100));
            const newHeight = Math.max(50, (e.clientY - imgScreenY) / (zoom / 100));
            setImages(prev => prev.map(i =>
              i.id === resizingImage ? { ...i, width: newWidth, height: newHeight } : i
            ));
          }
        }
      }
    };

    const handleMouseUp = () => {
      setDraggingImage(null);
      setResizingImage(null);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [draggingImage, resizingImage, images, panOffset, zoom]);

  // Preload images into cache
  useEffect(() => {
    images.forEach(img => {
      if (!loadedImagesCache.current.has(img.src)) {
        const imageEl = new Image();
        imageEl.src = img.src;
        imageEl.onload = () => {
          loadedImagesCache.current.set(img.src, imageEl);
          // Trigger redraw
          const canvas = canvasRef.current;
          if (canvas) {
            // Force redraw logic if needed, but the image load usually keeps it fast enough
            // or we depend on next render cycle. 
            // Better: Since caching is async, we might want to force a dummy state update or just trust auto-save/redraw loop if generic.
            // But here redrawCanvas is called in useEffect [paths, shapes...]
            // Changing images state triggers re-render, but image LOADING finishes later.
            // We can just rely on user interaction or adding 'loadedImagesCache.current.size' to dependency (not really possible).
            // A simple force update or re-calling redrawCanvas directly here would work.
          }
        };
      }
    });
  }, [images]);

  // Initialize canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const updateSize = () => {
      canvas.width = container.clientWidth;
      canvas.height = container.clientHeight;
      redrawCanvas();
    };

    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  // Redraw canvas
  useEffect(() => {
    redrawCanvas();
  }, [paths, shapes, isRecallMode, zoom, panOffset]);

  const redrawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();

    // Clear canvas
    ctx.fillStyle = 'hsl(235, 30%, 8%)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Apply zoom and pan
    ctx.translate(panOffset.x, panOffset.y);
    ctx.scale(zoom / 100, zoom / 100);

    // Draw infinite grid
    const gridSize = 40;
    const startX = Math.floor((-panOffset.x / (zoom / 100) - 1000) / gridSize) * gridSize;
    const startY = Math.floor((-panOffset.y / (zoom / 100) - 1000) / gridSize) * gridSize;
    const endX = startX + (canvas.width / (zoom / 100)) + 2000;
    const endY = startY + (canvas.height / (zoom / 100)) + 2000;

    ctx.strokeStyle = 'rgba(0, 212, 255, 0.03)';
    ctx.lineWidth = 0.5;

    for (let x = startX; x < endX; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, startY);
      ctx.lineTo(x, endY);
      ctx.stroke();
    }
    for (let y = startY; y < endY; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(startX, y);
      ctx.lineTo(endX, y);
      ctx.stroke();
    }

    // Draw dots at intersections
    ctx.fillStyle = 'rgba(0, 212, 255, 0.06)';
    for (let x = startX; x < endX; x += gridSize) {
      for (let y = startY; y < endY; y += gridSize) {
        ctx.beginPath();
        ctx.arc(x, y, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Set opacity for recall mode
    ctx.globalAlpha = isRecallMode ? 0.05 : 1;

    // Helper to draw path
    const drawPath = (path: DrawPath) => {
      if (!path || !path.points || path.points.length < 2) return;

      try {
        ctx.beginPath();
        ctx.strokeStyle = path.color || '#00d4ff'; // Fallback color
        ctx.lineWidth = path.width || 3;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // Glow effect
        ctx.shadowColor = path.tool === 'pen' ? (path.color || '#00d4ff') : 'transparent';
        ctx.shadowBlur = path.tool === 'pen' ? 8 : 0;

        // Quadratic curve for smoother lines
        if (path.points && path.points.length > 0) {
          ctx.beginPath();
          ctx.moveTo(path.points[0].x, path.points[0].y);

          if (path.points.length === 1) {
            ctx.lineTo(path.points[0].x, path.points[0].y);
          } else {
            for (let i = 1; i < path.points.length - 1; i++) {
              const p1 = path.points[i];
              const p2 = path.points[i + 1];
              if (p1 && p2) {
                const midX = (p1.x + p2.x) / 2;
                const midY = (p1.y + p2.y) / 2;
                ctx.quadraticCurveTo(p1.x, p1.y, midX, midY);
              }
            }
            const last = path.points[path.points.length - 1];
            if (last) ctx.lineTo(last.x, last.y);
          }
          ctx.stroke();
        }
        ctx.shadowBlur = 0;
      } catch (e) {
        console.error('Error drawing path:', e);
      }
    };

    try {
      // Draw images first (so paths appear on top)
      if (Array.isArray(images)) {
        images.forEach(img => {
          const cachedImg = loadedImagesCache.current.get(img.src);
          if (cachedImg && cachedImg.complete) {
            ctx.drawImage(cachedImg, img.x, img.y, img.width, img.height);
          } else {
            // Fallback for first load
            const imageEl = new Image();
            imageEl.src = img.src;
            if (imageEl.complete) {
              ctx.drawImage(imageEl, img.x, img.y, img.width, img.height);
            }
          }
        });
      }

      // Draw saved paths
      if (Array.isArray(paths)) {
        paths.forEach(drawPath);
      }

      // Draw current active path (from ref)
      if (currentPathRef.current) {
        drawPath(currentPathRef.current);
      }

      // Draw shapes with glow
      if (Array.isArray(shapes)) {
        shapes.forEach(shape => {
          if (!shape) return;
          ctx.strokeStyle = shape.color || '#00d4ff';
          ctx.lineWidth = shape.strokeWidth || 3;
          ctx.fillStyle = 'transparent';
          ctx.shadowColor = shape.color || '#00d4ff';
          ctx.shadowBlur = 8;

          switch (shape.type) {
            case 'rectangle':
              ctx.strokeRect(shape.x, shape.y, shape.width || 100, shape.height || 70);
              break;
            case 'circle':
              ctx.beginPath();
              ctx.arc(shape.x + (shape.radius || 40), shape.y + (shape.radius || 40), shape.radius || 40, 0, Math.PI * 2);
              ctx.stroke();
              break;
            case 'triangle':
              ctx.beginPath();
              const w = shape.width || 80;
              const h = shape.height || 70;
              ctx.moveTo(shape.x + w / 2, shape.y);
              ctx.lineTo(shape.x + w, shape.y + h);
              ctx.lineTo(shape.x, shape.y + h);
              ctx.closePath();
              ctx.stroke();
              break;
            case 'line':
              ctx.beginPath();
              ctx.moveTo(shape.x, shape.y);
              ctx.lineTo(shape.x + (shape.width || 100), shape.y);
              ctx.stroke();
              break;
            case 'arrow':
              ctx.beginPath();
              const endX = shape.x + (shape.width || 100);
              ctx.moveTo(shape.x, shape.y);
              ctx.lineTo(endX, shape.y);
              ctx.lineTo(endX - 12, shape.y - 10);
              ctx.moveTo(endX, shape.y);
              ctx.lineTo(endX - 12, shape.y + 10);
              ctx.stroke();
              break;
            case 'text':
              ctx.fillStyle = shape.color || '#00d4ff';
              ctx.font = 'bold 22px Cairo';
              ctx.textAlign = 'right';
              ctx.fillText(shape.text || 'نص', shape.x, shape.y);
              break;
          }
          ctx.shadowBlur = 0;
        });
      }
    } catch (e) {
      console.error("Error in redrawCanvas loop:", e);
    }


    ctx.restore();
  }, [paths, shapes, images, isRecallMode, zoom, panOffset]);

  // Trigger redraw automatically when dependencies change
  useEffect(() => {
    redrawCanvas();
  }, [redrawCanvas]);

  const saveState = useCallback(() => {
    setHistoryStack(prev => [...prev.slice(-20), { paths: [...paths], shapes: [...shapes] }]);
    setRedoStack([]);
  }, [paths, shapes]);

  const handleUndo = () => {
    if (historyStack.length === 0) return;
    const lastState = historyStack[historyStack.length - 1];
    setRedoStack(prev => [...prev, { paths: [...paths], shapes: [...shapes] }]);
    setPaths(lastState.paths);
    setShapes(lastState.shapes);
    setHistoryStack(prev => prev.slice(0, -1));
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const nextState = redoStack[redoStack.length - 1];
    setHistoryStack(prev => [...prev, { paths: [...paths], shapes: [...shapes] }]);
    setPaths(nextState.paths);
    setShapes(nextState.shapes);
    setRedoStack(prev => prev.slice(0, -1));
  };

  // --- Pointer Events System (Professional Logic) ---

  const getCanvasPoint = useCallback((e: React.PointerEvent | PointerEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0, pressure: 0.5 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left - panOffset.x) / (zoom / 100),
      y: (e.clientY - rect.top - panOffset.y) / (zoom / 100),
      pressure: e.pressure || 0.5,
    };
  }, [panOffset, zoom]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    activePointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // Palm Rejection: If Pen Mode is on, ignore non-pen inputs for drawing
    if (onlyPen && e.pointerType !== 'pen' && tool === 'pen') return;

    // Handle Panning (Middle Click / Space+Click / Pan Tool)
    if (tool === 'pan' || e.button === 1 || activePointers.current.size === 2) {
      setIsPanning(true);
      lastPanPoint.current = { x: e.clientX, y: e.clientY };
      return;
    }

    // Stroke Eraser: Delete entire object on click
    if (tool === 'eraser' && eraserMode === 'stroke' && activePointers.current.size === 1) {
      const point = getCanvasPoint(e);

      // Check if clicking on a shape
      const clickedShapeIndex = shapes.findIndex(shape => {
        if (shape.type === 'rectangle') {
          return point.x >= shape.x && point.x <= shape.x + (shape.width || 100) &&
            point.y >= shape.y && point.y <= shape.y + (shape.height || 70);
        } else if (shape.type === 'circle') {
          const cx = shape.x + (shape.radius || 40);
          const cy = shape.y + (shape.radius || 40);
          const dist = Math.hypot(point.x - cx, point.y - cy);
          return dist <= (shape.radius || 40);
        }
        return false;
      });

      if (clickedShapeIndex !== -1) {
        saveState();
        setShapes(prev => prev.filter((_, i) => i !== clickedShapeIndex));
        toast.success('تم حذف الشكل');
        return;
      }

      // Check if clicking on a path (within 10px tolerance)
      const clickedPathIndex = paths.findIndex(path => {
        return path.points.some(p => Math.hypot(p.x - point.x, p.y - point.y) < 10);
      });

      if (clickedPathIndex !== -1) {
        saveState();
        setPaths(prev => prev.filter((_, i) => i !== clickedPathIndex));
        toast.success('تم حذف الخط');
        return;
      }
      return;
    }

    // Select Tool: Select objects with better detection
    if (tool === 'select' && activePointers.current.size === 1) {
      const point = getCanvasPoint(e);

      // Check shapes with improved hit detection
      const clickedShape = shapes.find(shape => {
        if (shape.type === 'rectangle') {
          return point.x >= shape.x && point.x <= shape.x + (shape.width || 100) &&
            point.y >= shape.y && point.y <= shape.y + (shape.height || 70);
        } else if (shape.type === 'circle') {
          const cx = shape.x + (shape.radius || 40);
          const cy = shape.y + (shape.radius || 40);
          const dist = Math.hypot(point.x - cx, point.y - cy);
          return dist <= (shape.radius || 40);
        } else if (shape.type === 'triangle') {
          const w = shape.width || 80;
          const h = shape.height || 70;
          return point.x >= shape.x && point.x <= shape.x + w &&
            point.y >= shape.y && point.y <= shape.y + h;
        } else if (shape.type === 'text') {
          // Approximate text bounds
          return point.x >= shape.x - 100 && point.x <= shape.x + 20 &&
            point.y >= shape.y - 30 && point.y <= shape.y + 10;
        }
        return false;
      });

      if (clickedShape) {
        setSelectedObjects([clickedShape.id]);
        toast.success('تم التحديد ✓');
      } else {
        setSelectedObjects([]);
      }
      return;
    }

    // Shape Tools: Start interactive drag-to-resize
    if (['rectangle', 'circle', 'triangle', 'line', 'arrow'].includes(tool) && activePointers.current.size === 1) {
      const point = getCanvasPoint(e);
      setIsDrawingShape(true);
      shapeStartPoint.current = point;
      toast('اسحب لتحديد الحجم...', { duration: 1000 });
      return;
    }

    // Text Tool: Place and show input dialog
    if (tool === 'text' && activePointers.current.size === 1) {
      const point = getCanvasPoint(e);
      const newShape: Shape = {
        id: Date.now().toString(),
        type: 'text',
        x: point.x,
        y: point.y,
        color,
        strokeWidth: brushSize,
        text: '',
      };
      saveState();
      setShapes(prev => [...prev, newShape]);
      setEditingText(newShape.id);
      setTextInput('');
      return;
    }

    // Drawing (Pen or Precise Eraser)
    if ((tool === 'pen' || (tool === 'eraser' && eraserMode === 'precise')) && activePointers.current.size === 1) {
      const point = getCanvasPoint(e);
      setIsDrawing(true);

      const baseWidth = tool === 'eraser' ? brushSize * 4 : brushSize;

      currentPathRef.current = {
        points: [point],
        color: tool === 'eraser' ? 'hsl(235, 30%, 8%)' : color,
        width: baseWidth,
        tool,
      };
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    if (!activePointers.current.has(e.pointerId)) return;

    activePointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // --- Gesture Handling (Zoom/Pan with 2 fingers) ---
    if (activePointers.current.size === 2) {
      const points = Array.from(activePointers.current.values());
      const p1 = points[0];
      const p2 = points[1];

      const midX = (p1.x + p2.x) / 2;
      const midY = (p1.y + p2.y) / 2;
      const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);

      if (pinchStartDist.current === 0) {
        pinchStartDist.current = dist;
        pinchStartZoom.current = zoom;
        lastPanPoint.current = { x: midX, y: midY };
      } else {
        const scale = dist / pinchStartDist.current;
        const newZoom = Math.max(10, Math.min(500, pinchStartZoom.current * scale));
        setZoom(newZoom);

        const deltaX = midX - lastPanPoint.current.x;
        const deltaY = midY - lastPanPoint.current.y;
        setPanOffset(prev => ({ x: prev.x + deltaX, y: prev.y + deltaY }));
        lastPanPoint.current = { x: midX, y: midY };
      }
      return;
    }

    // --- Single Pointer Logic ---

    if (isPanning || tool === 'pan') {
      const deltaX = e.clientX - lastPanPoint.current.x;
      const deltaY = e.clientY - lastPanPoint.current.y;
      setPanOffset(prev => ({ x: prev.x + deltaX, y: prev.y + deltaY }));
      lastPanPoint.current = { x: e.clientX, y: e.clientY };
      return;
    }

    // Shape resizing during drag
    if (isDrawingShape && shapeStartPoint.current) {
      // Live preview will be handled in render
      return;
    }

    if (!currentPathRef.current) return;
    if (onlyPen && e.pointerType !== 'pen' && tool === 'pen') return;

    const point = getCanvasPoint(e);
    const path = currentPathRef.current;
    path.points.push(point);

    requestAnimationFrame(() => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (!ctx || !canvas) return;

      ctx.save();
      ctx.translate(panOffset.x, panOffset.y);
      ctx.scale(zoom / 100, zoom / 100);

      ctx.beginPath();
      ctx.strokeStyle = path.color;
      ctx.lineWidth = path.width * (usePressure ? (point.pressure || 0.5) * 1.5 : 1);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      const len = path.points.length;
      if (len > 1) {
        const p1 = path.points[len - 2];
        const p2 = path.points[len - 1];
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }
      ctx.restore();
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.releasePointerCapture(e.pointerId);
    activePointers.current.delete(e.pointerId);

    if (activePointers.current.size < 2) {
      pinchStartDist.current = 0;
    }

    if (activePointers.current.size === 0) {
      setIsPanning(false);

      // Finalize shape if drawing
      if (isDrawingShape && shapeStartPoint.current) {
        const point = getCanvasPoint(e);
        const startX = Math.min(shapeStartPoint.current.x, point.x);
        const startY = Math.min(shapeStartPoint.current.y, point.y);
        const width = Math.abs(point.x - shapeStartPoint.current.x);
        const height = Math.abs(point.y - shapeStartPoint.current.y);

        // Only add if size is reasonable (at least 10px)
        if (width > 10 || height > 10) {
          const newShape: Shape = {
            id: Date.now().toString(),
            type: tool as Shape['type'],
            x: startX,
            y: startY,
            width: width || 50,
            height: height || 50,
            radius: tool === 'circle' ? Math.max(width, height) / 2 : undefined,
            color,
            strokeWidth: brushSize,
          };
          saveState();
          setShapes(prev => [...prev, newShape]);
          toast.success('تمت إضافة الشكل');
        }
        setIsDrawingShape(false);
        shapeStartPoint.current = null;
        setTool('select');
        return;
      }

      if (currentPathRef.current && currentPathRef.current.points.length > 1) {
        saveState();
        const path = { ...currentPathRef.current };
        setPaths(prev => [...prev, path]);
      }
      setIsDrawing(false);
      currentPathRef.current = null;
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    if (e.ctrlKey || e.metaKey) {
      const delta = e.deltaY > 0 ? -10 : 10;
      handleZoom(delta);
    } else {
      setPanOffset(prev => ({
        x: prev.x - e.deltaX,
        y: prev.y - e.deltaY,
      }));
    }
  };

  const addShape = (type: Shape['type']) => {
    const centerX = (-panOffset.x / (zoom / 100)) + 400;
    const centerY = (-panOffset.y / (zoom / 100)) + 300;

    const newShape: Shape = {
      id: Date.now().toString(),
      type,
      x: centerX + Math.random() * 100,
      y: centerY + Math.random() * 100,
      color,
      strokeWidth: brushSize,
      width: type === 'text' ? undefined : 100,
      height: type === 'text' ? undefined : 70,
      radius: type === 'circle' ? 40 : undefined,
      text: type === 'text' ? 'اكتب هنا...' : undefined,
    };
    saveState();
    setShapes(prev => [...prev, newShape]);
    toast.success('تمت إضافة الشكل');
  };

  const handleToolClick = (newTool: Tool) => {
    if (newTool === 'image') {
      // Trigger file input for image upload
      imageInputRef.current?.click();
      return;
    }
    setTool(newTool);
  };

  const handleStickyClick = (e: React.MouseEvent<HTMLDivElement>) => {
    // Handle shape placement when shape tool is active
    if (['rectangle', 'circle', 'triangle', 'line', 'arrow', 'text'].includes(tool)) {
      const rect = containerRef.current?.getBoundingClientRect();
      if (rect) {
        const canvasX = e.clientX - rect.left;
        const canvasY = e.clientY - rect.top;

        // Convert to canvas coordinates
        const x = (canvasX - panOffset.x) / (zoom / 100);
        const y = (canvasY - panOffset.y) / (zoom / 100);

        const newShape: Shape = {
          id: Date.now().toString(),
          type: tool as Shape['type'],
          x,
          y,
          color,
          strokeWidth: brushSize,
          width: tool === 'text' ? undefined : 100,
          height: tool === 'text' ? undefined : 70,
          radius: tool === 'circle' ? 40 : undefined,
          text: tool === 'text' ? 'اكتب هنا...' : undefined,
        };
        saveState();
        setShapes(prev => [...prev, newShape]);
        toast.success('تمت إضافة الشكل');
        setTool('select'); // Switch back to select tool
      }
      return;
    }

    // Handle sticky note creation
    if (tool !== 'sticky') return;

    const rect = containerRef.current?.getBoundingClientRect();
    if (rect) {
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const newNote: StickyNote = {
        id: Date.now().toString(),
        x: Math.min(x, rect.width - 200),
        y: Math.min(y, rect.height - 150),
        text: '',
        color: stickyColors[Math.floor(Math.random() * stickyColors.length)],
      };
      setStickyNotes([...stickyNotes, newNote]);
      setEditingNote(newNote.id);
      toast.success('تمت إضافة ملاحظة جديدة');
    }
  };

  const clearCanvas = () => {
    saveState();
    setPaths([]);
    setShapes([]);
    setStickyNotes([]);
    setImages([]);
    setPanOffset({ x: 0, y: 0 });
    toast.success('تم مسح السبورة');
  };

  const resetView = () => {
    setPanOffset({ x: 0, y: 0 });
    setZoom(100);
    toast.success('تم إعادة ضبط العرض');
  };

  const getFullCanvasBounds = () => {
    let minX = 0, minY = 0, maxX = 1920, maxY = 1080;

    paths.forEach(path => {
      path.points.forEach(point => {
        minX = Math.min(minX, point.x - 50);
        minY = Math.min(minY, point.y - 50);
        maxX = Math.max(maxX, point.x + 50);
        maxY = Math.max(maxY, point.y + 50);
      });
    });

    shapes.forEach(shape => {
      minX = Math.min(minX, shape.x - 50);
      minY = Math.min(minY, shape.y - 50);
      maxX = Math.max(maxX, shape.x + (shape.width || 100) + 50);
      maxY = Math.max(maxY, shape.y + (shape.height || 100) + 50);
    });

    // Include images in bounds
    images.forEach(img => {
      minX = Math.min(minX, img.x - 10);
      minY = Math.min(minY, img.y - 10);
      maxX = Math.max(maxX, img.x + img.width + 10);
      maxY = Math.max(maxY, img.y + img.height + 10);
    });

    return { minX, minY, maxX, maxY, width: maxX - minX, height: maxY - minY };
  };

  const downloadAsImage = () => {
    const bounds = getFullCanvasBounds();

    // Create a new canvas with full content size
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = bounds.width;
    exportCanvas.height = bounds.height;
    const ctx = exportCanvas.getContext('2d');
    if (!ctx) return;

    // Draw background
    ctx.fillStyle = 'hsl(235, 30%, 8%)';
    ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);

    // Translate to center content
    ctx.translate(-bounds.minX, -bounds.minY);

    // Create a promise-based export for images
    const loadedImages: { img: HTMLImageElement; data: WhiteboardImage }[] = [];

    // Preload all images
    const imagePromises = images.map(imgData => {
      return new Promise<void>((resolve) => {
        const img = new Image();
        img.onload = () => {
          loadedImages.push({ img, data: imgData });
          resolve();
        };
        img.onerror = () => resolve();
        img.src = imgData.src;
      });
    });

    Promise.all(imagePromises).then(() => {
      // Draw images first
      loadedImages.forEach(({ img, data }) => {
        ctx.drawImage(img, data.x, data.y, data.width, data.height);
      });

      // Draw paths
      paths.forEach(path => {
        if (path.points.length < 2) return;
        ctx.beginPath();
        ctx.strokeStyle = path.color;
        ctx.lineWidth = path.width;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        ctx.moveTo(path.points[0].x, path.points[0].y);
        for (let i = 1; i < path.points.length - 1; i++) {
          const midX = (path.points[i].x + path.points[i + 1].x) / 2;
          const midY = (path.points[i].y + path.points[i + 1].y) / 2;
          ctx.quadraticCurveTo(path.points[i].x, path.points[i].y, midX, midY);
        }
        const last = path.points[path.points.length - 1];
        ctx.lineTo(last.x, last.y);
        ctx.stroke();
      });

      // Draw shapes
      shapes.forEach(shape => {
        ctx.strokeStyle = shape.color;
        ctx.lineWidth = shape.strokeWidth;

        switch (shape.type) {
          case 'rectangle':
            ctx.strokeRect(shape.x, shape.y, shape.width || 100, shape.height || 70);
            break;
          case 'circle':
            ctx.beginPath();
            ctx.arc(shape.x + (shape.radius || 40), shape.y + (shape.radius || 40), shape.radius || 40, 0, Math.PI * 2);
            ctx.stroke();
            break;
          case 'text':
            ctx.fillStyle = shape.color;
            ctx.font = 'bold 22px Cairo';
            ctx.textAlign = 'right';
            ctx.fillText(shape.text || 'نص', shape.x, shape.y);
            break;
        }
      });

      const link = document.createElement('a');
      link.download = `krony-whiteboard-${Date.now()}.png`;
      link.href = exportCanvas.toDataURL('image/png');
      link.click();
      toast.success('تم تحميل الصورة');
    });
  };

  const downloadAsPDF = () => {
    const bounds = getFullCanvasBounds();

    // Create a new canvas with full content size
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = bounds.width;
    exportCanvas.height = bounds.height;
    const ctx = exportCanvas.getContext('2d');
    if (!ctx) return;

    // Draw background
    ctx.fillStyle = 'hsl(235, 30%, 8%)';
    ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);

    // Translate to center content
    ctx.translate(-bounds.minX, -bounds.minY);

    // Preload images and then export
    const loadedImages: { img: HTMLImageElement; data: WhiteboardImage }[] = [];

    const imagePromises = images.map(imgData => {
      return new Promise<void>((resolve) => {
        const img = new Image();
        img.onload = () => {
          loadedImages.push({ img, data: imgData });
          resolve();
        };
        img.onerror = () => resolve();
        img.src = imgData.src;
      });
    });

    Promise.all(imagePromises).then(() => {
      // Draw images first
      loadedImages.forEach(({ img, data }) => {
        ctx.drawImage(img, data.x, data.y, data.width, data.height);
      });

      // Draw paths
      paths.forEach(path => {
        if (path.points.length < 2) return;
        ctx.beginPath();
        ctx.strokeStyle = path.color;
        ctx.lineWidth = path.width;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        ctx.moveTo(path.points[0].x, path.points[0].y);
        for (let i = 1; i < path.points.length - 1; i++) {
          const midX = (path.points[i].x + path.points[i + 1].x) / 2;
          const midY = (path.points[i].y + path.points[i + 1].y) / 2;
          ctx.quadraticCurveTo(path.points[i].x, path.points[i].y, midX, midY);
        }
        const last = path.points[path.points.length - 1];
        ctx.lineTo(last.x, last.y);
        ctx.stroke();
      });

      // Draw shapes
      shapes.forEach(shape => {
        ctx.strokeStyle = shape.color;
        ctx.lineWidth = shape.strokeWidth;

        switch (shape.type) {
          case 'rectangle':
            ctx.strokeRect(shape.x, shape.y, shape.width || 100, shape.height || 70);
            break;
          case 'circle':
            ctx.beginPath();
            ctx.arc(shape.x + (shape.radius || 40), shape.y + (shape.radius || 40), shape.radius || 40, 0, Math.PI * 2);
            ctx.stroke();
            break;
          case 'text':
            ctx.fillStyle = shape.color;
            ctx.font = 'bold 22px Cairo';
            ctx.textAlign = 'right';
            ctx.fillText(shape.text || 'نص', shape.x, shape.y);
            break;
        }
      });

      try {
        const pdf = new jsPDF({
          orientation: bounds.width > bounds.height ? 'landscape' : 'portrait',
          unit: 'px',
          format: [bounds.width, bounds.height]
        });

        pdf.addImage(exportCanvas.toDataURL('image/png'), 'PNG', 0, 0, bounds.width, bounds.height);
        pdf.save(`krony-whiteboard-${Date.now()}.pdf`);
        toast.success('تم تصدير PDF');
      } catch {
        toast.error('حدث خطأ أثناء التصدير');
      }
    });
  };

  const handleZoom = (delta: number) => {
    setZoom(prev => Math.max(25, Math.min(300, prev + delta)));
  };

  // Image upload handler
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('يرجى اختيار ملف صورة');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const maxSize = 300;
        let width = img.width;
        let height = img.height;

        // Scale down if too large
        if (width > maxSize || height > maxSize) {
          const scale = maxSize / Math.max(width, height);
          width *= scale;
          height *= scale;
        }

        const newImage: WhiteboardImage = {
          id: Date.now().toString(),
          src: event.target?.result as string,
          x: (-panOffset.x / (zoom / 100)) + 200,
          y: (-panOffset.y / (zoom / 100)) + 200,
          width,
          height,
        };

        setImages(prev => [...prev, newImage]);
        toast.success('تمت إضافة الصورة');
        setTool('select');
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);

    // Reset input
    if (e.target) e.target.value = '';
  };

  const tools = [
    { id: 'select' as Tool, icon: MousePointer2, label: 'تحديد' },
    { id: 'pan' as Tool, icon: Hand, label: 'تحريك' },
    { id: 'pen' as Tool, icon: Pencil, label: 'قلم' },
    { id: 'eraser' as Tool, icon: Eraser, label: 'ممحاة' },
    { id: 'image' as Tool, icon: ImageIcon, label: 'صورة' },
  ];

  return (
    <TooltipProvider>
      <div className="h-screen flex flex-col bg-background overflow-hidden" dir="rtl">
        {/* Header Toolbar */}
        <header className="glass-card m-2 px-4 py-2 flex items-center justify-between gap-4 flex-wrap z-10">
          {/* Back & Title */}
          <div className="flex items-center gap-4">
            <Tooltip>
              <TooltipTrigger asChild>
                <Link to="/study-rooms">
                  <Button variant="ghost" size="icon" className="rounded-xl">
                    <ArrowLeft className="w-5 h-5" />
                  </Button>
                </Link>
              </TooltipTrigger>
              <TooltipContent>العودة لغرفة المذاكرة</TooltipContent>
            </Tooltip>
            <h1 className="text-lg font-bold gradient-text">السبورة</h1>
          </div>

          {/* Tools */}
          <div className="flex items-center gap-1 p-1.5 rounded-2xl bg-muted/50 overflow-x-auto">
            {tools.map((t) => (
              <Tooltip key={t.id}>
                <TooltipTrigger asChild>
                  <button
                    onClick={() => handleToolClick(t.id)}
                    className={cn(
                      'p-2 rounded-xl transition-all shrink-0',
                      tool === t.id
                        ? 'bg-primary text-primary-foreground shadow-lg'
                        : 'hover:bg-muted text-muted-foreground hover:text-foreground'
                    )}
                  >
                    <t.icon className="w-5 h-5" />
                  </button>
                </TooltipTrigger>
                <TooltipContent>{t.label}</TooltipContent>
              </Tooltip>
            ))}
          </div>

          {/* Eraser Mode Toggle - Show when eraser is active */}
          {tool === 'eraser' && (
            <div className="flex items-center gap-2 p-1 rounded-xl bg-muted/50">
              <Button
                variant={eraserMode === 'stroke' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setEraserMode('stroke')}
                className="rounded-lg h-8 px-3 text-xs"
              >
                <Ban className="w-3 h-3 ml-1" />
                محو كامل
              </Button>
              <Button
                variant={eraserMode === 'precise' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setEraserMode('precise')}
                className="rounded-lg h-8 px-3 text-xs"
              >
                <Eraser className="w-3 h-3 ml-1" />
                محو دقيق
              </Button>
            </div>
          )}

          {/* Color & Size */}
          <div className="flex items-center gap-3">
            <Popover>
              <PopoverTrigger asChild>
                <button
                  className="w-8 h-8 rounded-full ring-2 ring-white/30 transition-transform hover:scale-110"
                  style={{ backgroundColor: color }}
                />
              </PopoverTrigger>
              <PopoverContent className="w-auto p-3">
                <div className="grid grid-cols-5 gap-2">
                  {colors.map((c) => (
                    <button
                      key={c}
                      onClick={() => setColor(c)}
                      className={cn(
                        'w-8 h-8 rounded-full transition-all hover:scale-110',
                        color === c && 'ring-2 ring-white scale-110'
                      )}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </PopoverContent>
            </Popover>

            <div className="w-28">
              <Slider
                value={[brushSize]}
                onValueChange={([v]) => setBrushSize(v)}
                min={1}
                max={20}
                step={1}
              />
            </div>
          </div>

          {/* Zoom & Actions */}
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 bg-muted/50 rounded-xl p-1">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="icon" onClick={() => handleZoom(-10)} className="rounded-lg w-8 h-8">
                    <ZoomOut className="w-4 h-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>تصغير</TooltipContent>
              </Tooltip>
              <span className="text-sm w-12 text-center font-medium">{zoom}%</span>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="icon" onClick={() => handleZoom(10)} className="rounded-lg w-8 h-8">
                    <ZoomIn className="w-4 h-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>تكبير</TooltipContent>
              </Tooltip>
            </div>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={resetView} className="rounded-xl">
                  <RotateCcw className="w-5 h-5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>إعادة ضبط العرض</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={handleUndo} disabled={historyStack.length === 0} className="rounded-xl">
                  <Undo className="w-5 h-5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>تراجع</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={handleRedo} disabled={redoStack.length === 0} className="rounded-xl">
                  <Redo className="w-5 h-5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>إعادة</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setIsRecallMode(!isRecallMode)}
                  className={cn('rounded-xl', isRecallMode && 'bg-accent text-accent-foreground')}
                >
                  {isRecallMode ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </Button>
              </TooltipTrigger>
              <TooltipContent>وضع التذكر</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={clearCanvas} className="rounded-xl text-destructive hover:text-destructive">
                  <Trash2 className="w-5 h-5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>مسح الكل</TooltipContent>
            </Tooltip>

            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" size="icon" className="rounded-xl">
                  <Download className="w-5 h-5" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-2" align="end">
                <div className="flex flex-col gap-2">
                  <Button variant="ghost" onClick={downloadAsImage} className="justify-start">
                    <Download className="w-4 h-4 ml-2" />
                    تحميل PNG
                  </Button>
                  <Button variant="ghost" onClick={downloadAsPDF} className="justify-start">
                    <FileDown className="w-4 h-4 ml-2" />
                    تصدير PDF
                  </Button>
                </div>
              </PopoverContent>
            </Popover>
          </div>
        </header>

        {/* Canvas Area */}
        <div
          ref={containerRef}
          className="flex-1 relative overflow-hidden"
          onClick={handleStickyClick}
        >
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
            onWheel={handleWheel}
            className={cn(
              'absolute inset-0',
              tool === 'pen' && 'cursor-crosshair',
              tool === 'eraser' && 'cursor-cell',
              tool === 'pan' && (isPanning ? 'cursor-grabbing' : 'cursor-grab'),
              tool === 'sticky' && 'cursor-copy',
            )}
            style={{ touchAction: 'none' }}
          />

          {/* Sticky Notes */}
          {stickyNotes.map((note) => (
            <div
              key={note.id}
              className="absolute w-48 min-h-32 p-3 rounded-lg shadow-xl cursor-move transition-transform hover:scale-105"
              style={{
                left: note.x + panOffset.x,
                top: note.y + panOffset.y,
                backgroundColor: note.color,
                transform: `scale(${zoom / 100})`,
                transformOrigin: 'top left',
              }}
            >
              <textarea
                value={note.text}
                onChange={(e) => {
                  setStickyNotes(notes =>
                    notes.map(n => n.id === note.id ? { ...n, text: e.target.value } : n)
                  );
                }}
                onFocus={() => setEditingNote(note.id)}
                onBlur={() => setEditingNote(null)}
                placeholder="اكتب ملاحظتك..."
                className="w-full h-full min-h-24 bg-transparent border-none resize-none focus:outline-none text-gray-800 placeholder-gray-500 text-sm"
                dir="rtl"
              />
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setStickyNotes(notes => notes.filter(n => n.id !== note.id));
                }}
                className="absolute top-1 left-1 w-5 h-5 rounded-full bg-black/20 flex items-center justify-center text-gray-700 hover:bg-black/30"
              >
                ×
              </button>
            </div>
          ))}

          {/* Hidden file input for images */}
          <input
            type="file"
            ref={imageInputRef}
            accept="image/*"
            onChange={handleImageUpload}
            className="hidden"
          />

          {/* Whiteboard Images */}
          {images.map((img) => (
            <div
              key={img.id}
              className={cn(
                "absolute transition-shadow",
                tool === 'select' && "cursor-move",
                tool === 'select' && selectedImage === img.id && "ring-2 ring-primary shadow-xl",
                tool !== 'select' && "pointer-events-none" // Allow drawing over images
              )}
              style={{
                left: img.x * (zoom / 100) + panOffset.x,
                top: img.y * (zoom / 100) + panOffset.y,
                width: img.width * (zoom / 100),
                height: img.height * (zoom / 100),
                zIndex: tool === 'select' ? 10 : 1,
              }}
              onClick={(e) => {
                if (tool !== 'select') return;
                e.stopPropagation();
                setSelectedImage(img.id);
              }}
              onMouseDown={(e) => {
                if (tool !== 'select') return;
                e.preventDefault();
                setDraggingImage(img.id);
                setSelectedImage(img.id);
                imageDragOffset.current = {
                  x: e.clientX - (img.x * (zoom / 100) + panOffset.x),
                  y: e.clientY - (img.y * (zoom / 100) + panOffset.y),
                };
              }}
            >
              <img
                src={img.src}
                alt="صورة"
                className="w-full h-full object-contain pointer-events-none opacity-0" // Hide HTML img, use canvas render
                draggable={false}
              />

              {/* Show controls only in select mode and when image is selected */}
              {tool === 'select' && selectedImage === img.id && (
                <>
                  {/* Delete button */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setImages(prev => prev.filter(i => i.id !== img.id));
                      setSelectedImage(null);
                      toast.success('تم حذف الصورة');
                    }}
                    className="absolute -top-2 -left-2 w-6 h-6 rounded-full bg-destructive text-white flex items-center justify-center text-sm hover:scale-110 transition-transform shadow-lg"
                  >
                    ×
                  </button>

                  {/* Resize handle */}
                  <div
                    className="absolute -bottom-2 -right-2 w-5 h-5 bg-primary rounded-full cursor-se-resize flex items-center justify-center shadow-lg"
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      setResizingImage(img.id);
                    }}
                  >
                    <Maximize2 className="w-3 h-3 text-white" />
                  </div>
                </>
              )}
            </div>
          ))}

          {/* Help text for mobile */}
          <div className="absolute bottom-4 right-4 glass-card px-3 py-1.5 text-xs text-muted-foreground md:hidden">
            <span>إصبعين للتكبير والتحريك</span>
          </div>

          {/* Debug Overlay */}
          <div className="absolute bottom-4 left-4 glass-card px-3 py-1.5 text-xs text-muted-foreground flex flex-col gap-1 z-50">
            <span>P: {Math.round(-panOffset.x)}:{Math.round(-panOffset.y)} | Z: {zoom}%</span>
            <span>Paths: {paths.length} | Shapes: {shapes.length}</span>
            <span>Tool: {tool} | Drawing: {currentPathRef.current ? 'YES' : 'NO'}</span>
            <span>Size: {canvasRef.current?.width}x{canvasRef.current?.height}</span>
          </div>

          {/* Text Input Dialog - Modal */}
          {editingText && (
            <div
              className="fixed inset-0 bg-black/60 flex items-center justify-center z-[100]"
              onClick={() => {
                const shape = shapes.find(s => s.id === editingText);
                if (shape && !textInput.trim()) {
                  setShapes(prev => prev.filter(s => s.id !== editingText));
                }
                setEditingText(null);
              }}
            >
              <div
                className="bg-card p-6 rounded-2xl shadow-2xl max-w-md w-full mx-4 border border-primary/20"
                onClick={(e) => e.stopPropagation()}
              >
                <h3 className="text-xl font-bold mb-4 gradient-text">✍️ أدخل النص</h3>
                <input
                  autoFocus
                  type="text"
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && textInput.trim()) {
                      setShapes(prev => prev.map(s =>
                        s.id === editingText ? { ...s, text: textInput } : s
                      ));
                      setEditingText(null);
                      setTool('select');
                      toast.success('تم حفظ النص');
                    } else if (e.key === 'Escape') {
                      setShapes(prev => prev.filter(s => s.id !== editingText));
                      setEditingText(null);
                    }
                  }}
                  className="w-full px-4 py-3 rounded-xl bg-muted border-2 border-primary/30 text-foreground text-lg focus:border-primary focus:outline-none"
                  placeholder="اكتب هنا واضغط Enter..."
                  dir="rtl"
                />
                <div className="flex gap-3 mt-4">
                  <Button
                    onClick={() => {
                      if (textInput.trim()) {
                        setShapes(prev => prev.map(s =>
                          s.id === editingText ? { ...s, text: textInput } : s
                        ));
                        setEditingText(null);
                        setTool('select');
                        toast.success('تم حفظ النص');
                      }
                    }}
                    className="flex-1 bg-primary hover:bg-primary/90"
                    disabled={!textInput.trim()}
                  >
                    ✓ حفظ
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setShapes(prev => prev.filter(s => s.id !== editingText));
                      setEditingText(null);
                    }}
                    className="flex-1"
                  >
                    ✕ إلغاء
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </TooltipProvider>
  );
};

export default WhiteboardPage;