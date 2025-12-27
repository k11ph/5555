import React, { useState, useRef, useEffect, useCallback } from 'react';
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
  Palette,
  FileImage,
  ZoomIn,
  ZoomOut,
  FileDown,
  Eye,
  EyeOff,
  Layers,
  Triangle,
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
} from "@/components/ui/tooltip";
import { toast } from 'sonner';

type Tool = 'select' | 'pen' | 'eraser' | 'text' | 'rectangle' | 'circle' | 'triangle' | 'arrow' | 'line' | 'sticky';

interface StickyNote {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
}

interface DrawPath {
  points: { x: number; y: number }[];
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
}

const StudyWhiteboard: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [tool, setTool] = useState<Tool>('pen');
  const [color, setColor] = useState('#00d4ff');
  const [brushSize, setBrushSize] = useState(3);
  const [isDrawing, setIsDrawing] = useState(false);
  const [paths, setPaths] = useState<DrawPath[]>([]);
  const currentPathRef = useRef<DrawPath | null>(null);
  // Removed useState for currentPath to avoid re-renders during draw
  const [shapes, setShapes] = useState<Shape[]>([]);
  const [stickyNotes, setStickyNotes] = useState<StickyNote[]>([]);
  const [editingNote, setEditingNote] = useState<string | null>(null);
  const [historyStack, setHistoryStack] = useState<{ paths: DrawPath[]; shapes: Shape[] }[]>([]);
  const [redoStack, setRedoStack] = useState<{ paths: DrawPath[]; shapes: Shape[] }[]>([]);
  const [isRecallMode, setIsRecallMode] = useState(false);
  const [zoom, setZoom] = useState(100);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const lastTouchRef = useRef<{ x: number; y: number } | null>(null);
  const lastPinchDistRef = useRef<number | null>(null);

  const colors = [
    '#00d4ff', '#ff00ff', '#00ff88', '#ffaa00', '#ff4444',
    '#ffffff', '#8b5cf6', '#f472b6', '#fbbf24', '#6ee7b7',
  ];

  const stickyColors = ['#fef08a', '#bbf7d0', '#bfdbfe', '#fecaca', '#e9d5ff'];

  // Initialize canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const updateSize = () => {
      canvas.width = container.clientWidth;
      canvas.height = 550;
      redrawCanvas();
    };

    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  // Redraw canvas whenever paths or shapes change
  useEffect(() => {
    redrawCanvas();
  }, [paths, shapes, isRecallMode, zoom, panOffset]);

  // Redraw canvas including current active path from ref
  const redrawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();

    // Clear canvas
    ctx.fillStyle = 'hsl(230, 25%, 10%)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Apply transformations
    ctx.translate(panOffset.x, panOffset.y);
    ctx.scale(zoom / 100, zoom / 100);

    // Draw grid
    ctx.strokeStyle = 'hsla(var(--primary), 0.1)';
    ctx.lineWidth = 0.5;
    const gridSize = 30;
    const startX = -panOffset.x / (zoom / 100);
    const startY = -panOffset.y / (zoom / 100);
    const endX = (canvas.width - panOffset.x) / (zoom / 100);
    const endY = (canvas.height - panOffset.y) / (zoom / 100);

    for (let x = Math.floor(startX / gridSize) * gridSize; x < endX; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, startY);
      ctx.lineTo(x, endY);
      ctx.stroke();
    }
    for (let y = Math.floor(startY / gridSize) * gridSize; y < endY; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(startX, y);
      ctx.lineTo(endX, y);
      ctx.stroke();
    }

    // Set opacity for recall mode
    ctx.globalAlpha = isRecallMode ? 0.1 : 1;

    // Helper to draw path
    const drawPath = (path: DrawPath) => {
      if (!path || !path.points || path.points.length < 2) return;

      try {
        ctx.beginPath();
        ctx.strokeStyle = path.color || 'white';
        ctx.lineWidth = path.width || 3;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.moveTo(path.points[0].x, path.points[0].y);

        // Quadratic curve for smoothness
        for (let i = 1; i < path.points.length - 1; i++) {
          const p1 = path.points[i];
          const p2 = path.points[i + 1];
          if (p1 && p2) {
            const midX = (p1.x + p2.x) / 2;
            const midY = (p1.y + p2.y) / 2;
            ctx.quadraticCurveTo(p1.x, p1.y, midX, midY);
          }
        }
        // Last point
        const last = path.points[path.points.length - 1];
        if (last) ctx.lineTo(last.x, last.y);
        ctx.stroke();
      } catch (e) {
        console.error("Error drawing path in StudyWhiteboard:", e);
      }
    };

    try {
      // Draw saved paths
      if (Array.isArray(paths)) {
        paths.forEach(drawPath);
      }

      // Draw current active path (from ref)
      if (currentPathRef.current) {
        drawPath(currentPathRef.current);
      }

      // Draw shapes
      if (Array.isArray(shapes)) {
        shapes.forEach(shape => {
          ctx.strokeStyle = shape.color || 'white';
          ctx.lineWidth = shape.strokeWidth || 3;
          ctx.fillStyle = 'transparent';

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
              ctx.lineTo(endX - 10, shape.y - 8);
              ctx.moveTo(endX, shape.y);
              ctx.lineTo(endX - 10, shape.y + 8);
              ctx.stroke();
              break;
            case 'text':
              ctx.fillStyle = shape.color;
              ctx.font = '20px Cairo';
              ctx.textAlign = 'right';
              ctx.fillText(shape.text || 'نص', shape.x, shape.y);
              break;
          }
        });
      }
    } catch (e) {
      console.error("Error drawing StudyWhiteboard:", e);
    }

    ctx.restore();
  }, [paths, shapes, isRecallMode, zoom, panOffset]);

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

  const getCanvasPoint = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left - panOffset.x) / (zoom / 100),
      y: (clientY - rect.top - panOffset.y) / (zoom / 100),
    };
  };

  // Mouse events
  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (tool !== 'pen' && tool !== 'eraser') return;

    const point = getCanvasPoint(e.clientX, e.clientY);
    setIsDrawing(true);
    currentPathRef.current = {
      points: [point],
      color: tool === 'eraser' ? 'hsl(230, 25%, 10%)' : color,
      width: tool === 'eraser' ? brushSize * 4 : brushSize,
      tool,
    };
    // Force one imperative draw or wait for move?
    // Usually point is 1, nothing to draw yet for line.
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement>) => {
    // Check ref directly, ignore stale isDrawing state
    if (!currentPathRef.current) return;

    const point = getCanvasPoint(e.clientX, e.clientY);
    const path = currentPathRef.current;

    // Update ref only
    path.points.push(point);

    // Imperative draw for performance
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx || !canvas) return;

    ctx.save();
    ctx.translate(panOffset.x, panOffset.y);
    ctx.scale(zoom / 100, zoom / 100);

    ctx.beginPath();
    ctx.strokeStyle = path.color;
    ctx.lineWidth = path.width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const pts = path.points;
    if (pts.length > 1) {
      // Simple line or curve
      const p1 = pts[pts.length - 2];
      const p2 = pts[pts.length - 1];

      ctx.moveTo(p1.x, p1.y);

      if (pts.length > 2) {
        ctx.lineTo(p2.x, p2.y);
      } else {
        ctx.lineTo(p2.x, p2.y);
      }

      ctx.stroke();
    }

    ctx.restore();
  };

  const stopDrawing = () => {
    if (currentPathRef.current && currentPathRef.current.points.length > 1) {
      saveState();
      // Clone path
      const path = { ...currentPathRef.current };
      setPaths(prev => [...prev, path]);
    }
    setIsDrawing(false);
    currentPathRef.current = null;
  };

  // Touch events for mobile
  const gestureMode = useRef<'zoom' | 'pan' | null>(null);
  const pinchStartDist = useRef<number>(0);
  const pinchStartZoom = useRef<number>(100);

  const handleTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (e.touches.length === 2) {
      // Two finger gesture - prepare
      e.preventDefault();
      const touch1 = e.touches[0];
      const touch2 = e.touches[1];

      const dist = Math.hypot(touch2.clientX - touch1.clientX, touch2.clientY - touch1.clientY);
      const midX = (touch1.clientX + touch2.clientX) / 2;
      const midY = (touch1.clientY + touch2.clientY) / 2;

      lastPinchDistRef.current = dist;
      pinchStartDist.current = dist;
      pinchStartZoom.current = zoom;

      lastTouchRef.current = { x: midX, y: midY };
      gestureMode.current = null; // Reset gesture mode

    } else if (e.touches.length === 1 && (tool === 'pen' || tool === 'eraser')) {
      // Single finger - draw
      const touch = e.touches[0];
      const point = getCanvasPoint(touch.clientX, touch.clientY);
      setIsDrawing(true);
      currentPathRef.current = {
        points: [point],
        color: tool === 'eraser' ? 'hsl(230, 25%, 10%)' : color,
        width: tool === 'eraser' ? brushSize * 4 : brushSize,
        tool,
      };
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (e.touches.length === 2) {
      e.preventDefault();
      const touch1 = e.touches[0];
      const touch2 = e.touches[1];

      const dist = Math.hypot(touch2.clientX - touch1.clientX, touch2.clientY - touch1.clientY);
      const midX = (touch1.clientX + touch2.clientX) / 2;
      const midY = (touch1.clientY + touch2.clientY) / 2;

      // Determine Gesture Mode if not yet set
      if (!gestureMode.current && lastTouchRef.current && lastPinchDistRef.current) {
        const deltaDist = Math.abs(dist - lastPinchDistRef.current);
        const deltaPanX = Math.abs(midX - lastTouchRef.current.x);
        const deltaPanY = Math.abs(midY - lastTouchRef.current.y);
        const deltaPan = Math.max(deltaPanX, deltaPanY);

        // Heuristic: Zoom needs significant distance change, Pan needs significant movement
        // We prioritize Zoom if both happen, or lock based on which threshold is crossed first
        if (deltaDist > 10) {
          gestureMode.current = 'zoom';
        } else if (deltaPan > 10) {
          gestureMode.current = 'pan';
          setIsPanning(true);
        }
      }

      // Execute locked gesture
      if (gestureMode.current === 'zoom') {
        const scale = dist / pinchStartDist.current;
        const newZoom = Math.max(50, Math.min(200, pinchStartZoom.current * scale));
        setZoom(newZoom);
        // Note: we strictly do NOT pan here
      } else if (gestureMode.current === 'pan') {
        if (lastTouchRef.current) {
          const deltaX = midX - lastTouchRef.current.x;
          const deltaY = midY - lastTouchRef.current.y;

          setPanOffset(prev => ({
            x: prev.x + deltaX,
            y: prev.y + deltaY,
          }));
          lastTouchRef.current = { x: midX, y: midY };
        }
      }

      // Always update last refs to keep state current (though mostly used for pan deltas)
      // For zoom we used pinchStartDist strategy which is more stable than incremental
      if (gestureMode.current === 'pan') {
        lastTouchRef.current = { x: midX, y: midY };
      }

    } else if (e.touches.length === 1 && currentPathRef.current) {
      // Single finger drawing
      const touch = e.touches[0];
      const point = getCanvasPoint(touch.clientX, touch.clientY);

      const path = currentPathRef.current;
      path.points.push(point);

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (!ctx || !canvas) return;

      ctx.save();
      ctx.translate(panOffset.x, panOffset.y);
      ctx.scale(zoom / 100, zoom / 100);

      ctx.beginPath();
      ctx.strokeStyle = path.color;
      ctx.lineWidth = path.width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      const pts = path.points;
      if (pts.length > 1) {
        ctx.moveTo(pts[pts.length - 2].x, pts[pts.length - 2].y);
        ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
        ctx.stroke();
      }

      ctx.restore();
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (e.touches.length < 2) {
      gestureMode.current = null;
      lastPinchDistRef.current = null;
      lastTouchRef.current = null;
      setIsPanning(false);
    }
    if (e.touches.length === 0 && currentPathRef.current && currentPathRef.current.points.length > 1) {
      saveState();
      // Clone path
      const path = { ...currentPathRef.current };
      setPaths(prev => [...prev, path]);
    }
    if (e.touches.length === 0) {
      setIsDrawing(false);
      currentPathRef.current = null;
    }
  };

  const addShape = (type: Shape['type']) => {
    const newShape: Shape = {
      id: Date.now().toString(),
      type,
      x: 100 - panOffset.x / (zoom / 100),
      y: 100 - panOffset.y / (zoom / 100),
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
    setTool(newTool);
    if (newTool === 'rectangle' || newTool === 'circle' || newTool === 'triangle' || newTool === 'line' || newTool === 'arrow') {
      addShape(newTool);
      setTool('select');
    } else if (newTool === 'text') {
      addShape('text');
      setTool('select');
    }
  };

  const handleStickyClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (tool !== 'sticky') return;

    const rect = containerRef.current?.getBoundingClientRect();
    if (rect) {
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const newNote: StickyNote = {
        id: Date.now().toString(),
        x: Math.min(x, rect.width - 180),
        y: Math.min(y, rect.height - 120),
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
    setPanOffset({ x: 0, y: 0 });
    setZoom(100);
    toast.success('تم مسح السبورة');
  };

  const downloadAsImage = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Create a new canvas with full content
    const exportCanvas = document.createElement('canvas');
    const ctx = exportCanvas.getContext('2d');
    if (!ctx) return;

    // Calculate bounds of all content
    let minX = 0, minY = 0, maxX = canvas.width, maxY = canvas.height;

    paths.forEach(path => {
      path.points.forEach(p => {
        minX = Math.min(minX, p.x);
        minY = Math.min(minY, p.y);
        maxX = Math.max(maxX, p.x);
        maxY = Math.max(maxY, p.y);
      });
    });

    shapes.forEach(shape => {
      minX = Math.min(minX, shape.x);
      minY = Math.min(minY, shape.y);
      maxX = Math.max(maxX, shape.x + (shape.width || 100));
      maxY = Math.max(maxY, shape.y + (shape.height || 100));
    });

    const padding = 50;
    exportCanvas.width = maxX - minX + padding * 2;
    exportCanvas.height = maxY - minY + padding * 2;

    // Draw background
    ctx.fillStyle = 'hsl(230, 25%, 10%)';
    ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);

    // Translate to include all content
    ctx.translate(-minX + padding, -minY + padding);

    // Draw paths
    paths.forEach(path => {
      if (path.points.length < 2) return;
      ctx.beginPath();
      ctx.strokeStyle = path.color;
      ctx.lineWidth = path.width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.moveTo(path.points[0].x, path.points[0].y);
      path.points.forEach(point => {
        ctx.lineTo(point.x, point.y);
      });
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
          ctx.font = '20px Cairo';
          ctx.textAlign = 'right';
          ctx.fillText(shape.text || 'نص', shape.x, shape.y);
          break;
      }
    });

    const link = document.createElement('a');
    link.download = `krony-whiteboard-${Date.now()}.png`;
    link.href = exportCanvas.toDataURL('image/png');
    link.click();
    toast.success('تم تحميل الصورة بنجاح');
  };

  const downloadAsPDF = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    try {
      // Create export canvas with all content
      const exportCanvas = document.createElement('canvas');
      const ctx = exportCanvas.getContext('2d');
      if (!ctx) return;

      let minX = 0, minY = 0, maxX = canvas.width, maxY = canvas.height;

      paths.forEach(path => {
        path.points.forEach(p => {
          minX = Math.min(minX, p.x);
          minY = Math.min(minY, p.y);
          maxX = Math.max(maxX, p.x);
          maxY = Math.max(maxY, p.y);
        });
      });

      const padding = 50;
      exportCanvas.width = maxX - minX + padding * 2;
      exportCanvas.height = maxY - minY + padding * 2;

      ctx.fillStyle = 'hsl(230, 25%, 10%)';
      ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
      ctx.translate(-minX + padding, -minY + padding);

      paths.forEach(path => {
        if (path.points.length < 2) return;
        ctx.beginPath();
        ctx.strokeStyle = path.color;
        ctx.lineWidth = path.width;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.moveTo(path.points[0].x, path.points[0].y);
        path.points.forEach(point => {
          ctx.lineTo(point.x, point.y);
        });
        ctx.stroke();
      });

      const pdf = new jsPDF({
        orientation: exportCanvas.width > exportCanvas.height ? 'landscape' : 'portrait',
        unit: 'px',
        format: [exportCanvas.width, exportCanvas.height]
      });

      pdf.addImage(exportCanvas.toDataURL('image/png'), 'PNG', 0, 0, exportCanvas.width, exportCanvas.height);
      pdf.save(`krony-whiteboard-${Date.now()}.pdf`);
      toast.success('تم تصدير PDF بنجاح');
    } catch {
      toast.error('حدث خطأ أثناء التصدير');
    }
  };

  const handleZoom = (delta: number) => {
    setZoom(prev => Math.max(50, Math.min(200, prev + delta)));
  };

  const toggleRecallMode = () => {
    setIsRecallMode(!isRecallMode);
    toast.info(isRecallMode ? 'تم إظهار المحتوى' : 'وضع التذكر - حاول تذكر المحتوى');
  };

  const tools = [
    { id: 'select' as Tool, icon: Move, label: 'تحديد', shortcut: 'V' },
    { id: 'pen' as Tool, icon: Pencil, label: 'قلم', shortcut: 'P' },
    { id: 'eraser' as Tool, icon: Eraser, label: 'ممحاة', shortcut: 'E' },
    { id: 'text' as Tool, icon: Type, label: 'نص', shortcut: 'T' },
    { id: 'rectangle' as Tool, icon: Square, label: 'مربع', shortcut: 'R' },
    { id: 'circle' as Tool, icon: Circle, label: 'دائرة', shortcut: 'C' },
    { id: 'triangle' as Tool, icon: Triangle, label: 'مثلث', shortcut: 'G' },
    { id: 'line' as Tool, icon: Minus, label: 'خط', shortcut: 'L' },
    { id: 'arrow' as Tool, icon: ArrowRight, label: 'سهم', shortcut: 'A' },
    { id: 'sticky' as Tool, icon: StickyNote, label: 'ملاحظة', shortcut: 'S' },
  ];

  return (
    <div className="glass-card overflow-hidden" dir="rtl">
      {/* Header */}
      <div className="p-4 border-b border-border/50 bg-gradient-to-l from-primary/5 to-accent/5">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center">
              <Layers className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <h3 className="font-bold text-lg">السبورة</h3>
              <p className="text-xs text-muted-foreground">ارسم وخطط أفكارك</p>
            </div>
          </div>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant={isRecallMode ? "default" : "outline"}
                size="sm"
                onClick={toggleRecallMode}
                className="gap-2"
              >
                {isRecallMode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                <span className="hidden sm:inline">وضع التذكر</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent>إخفاء المحتوى للمراجعة</TooltipContent>
          </Tooltip>
        </div>
      </div>

      {/* Tools Bar */}
      <div className="p-3 border-b border-border/30 bg-muted/30">
        <div className="flex items-center justify-between flex-wrap gap-3">
          {/* Drawing Tools */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-background/50">
            {tools.map((t) => (
              <Tooltip key={t.id}>
                <TooltipTrigger asChild>
                  <Button
                    variant={tool === t.id ? 'default' : 'ghost'}
                    size="icon"
                    onClick={() => handleToolClick(t.id)}
                    className={cn(
                      "w-9 h-9 transition-all",
                      tool === t.id && 'neon-glow-subtle scale-105'
                    )}
                  >
                    <t.icon className="w-4 h-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom">
                  <span>{t.label}</span>
                  <kbd className="mr-2 text-xs opacity-60">{t.shortcut}</kbd>
                </TooltipContent>
              </Tooltip>
            ))}
          </div>

          {/* Color Picker */}
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2 px-3">
                <div
                  className="w-5 h-5 rounded-full border-2 border-white/30"
                  style={{ backgroundColor: color }}
                />
                <Palette className="w-4 h-4" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-3" align="center">
              <div className="grid grid-cols-5 gap-2">
                {colors.map((c) => (
                  <button
                    key={c}
                    onClick={() => setColor(c)}
                    className={cn(
                      'w-8 h-8 rounded-lg border-2 transition-all hover:scale-110',
                      color === c ? 'border-white scale-110 ring-2 ring-primary/50' : 'border-transparent'
                    )}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </PopoverContent>
          </Popover>

          {/* Brush Size */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-background/50">
            <span className="text-xs text-muted-foreground">الحجم:</span>
            <Slider
              value={[brushSize]}
              onValueChange={([v]) => setBrushSize(v)}
              min={1}
              max={30}
              step={1}
              className="w-24"
            />
            <span className="text-xs font-medium w-6">{brushSize}</span>
          </div>

          {/* Zoom Controls */}
          <div className="flex items-center gap-1 p-1 rounded-lg bg-background/50">
            <Button variant="ghost" size="icon" onClick={() => handleZoom(-10)} className="w-8 h-8">
              <ZoomOut className="w-4 h-4" />
            </Button>
            <button
              onClick={() => { setZoom(100); setPanOffset({ x: 0, y: 0 }); }}
              className="px-2 text-xs font-medium hover:text-primary transition-colors"
            >
              {zoom}%
            </button>
            <Button variant="ghost" size="icon" onClick={() => handleZoom(10)} className="w-8 h-8">
              <ZoomIn className="w-4 h-4" />
            </Button>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-1">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={handleUndo} disabled={historyStack.length === 0}>
                  <Undo className="w-4 h-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>تراجع</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={handleRedo} disabled={redoStack.length === 0}>
                  <Redo className="w-4 h-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>إعادة</TooltipContent>
            </Tooltip>

            <div className="w-px h-6 bg-border mx-1" />

            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={clearCanvas}>
                  <Trash2 className="w-4 h-4 text-destructive" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>مسح الكل</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={downloadAsImage}>
                  <FileImage className="w-4 h-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>تحميل كصورة</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="outline" size="sm" onClick={downloadAsPDF} className="gap-2">
                  <FileDown className="w-4 h-4" />
                  <span className="hidden sm:inline">PDF</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent>تصدير كـ PDF</TooltipContent>
            </Tooltip>
          </div>
        </div>
      </div>

      {/* Canvas */}
      <div
        ref={containerRef}
        className="relative bg-[hsl(230,25%,8%)] overflow-hidden"
        onClick={handleStickyClick}
        style={{ minHeight: '550px' }}
      >
        <canvas
          ref={canvasRef}
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          className="relative z-10"
          style={{
            cursor: tool === 'pen' ? 'crosshair' : tool === 'eraser' ? 'cell' : tool === 'sticky' ? 'copy' : 'default',
            touchAction: 'none'
          }}
        />

        {/* Sticky Notes */}
        {stickyNotes.map((note) => (
          <div
            key={note.id}
            className="absolute z-20 w-44 rounded-lg shadow-2xl transition-transform hover:scale-105 animate-scale-in"
            style={{ left: note.x, top: note.y, backgroundColor: note.color }}
          >
            <div className="p-3">
              {editingNote === note.id ? (
                <textarea
                  autoFocus
                  value={note.text}
                  onChange={(e) => {
                    setStickyNotes(notes =>
                      notes.map(n => n.id === note.id ? { ...n, text: e.target.value } : n)
                    );
                  }}
                  onBlur={() => setEditingNote(null)}
                  className="w-full h-24 bg-transparent border-none resize-none text-gray-800 text-sm focus:outline-none font-medium"
                  placeholder="اكتب ملاحظتك..."
                  dir="rtl"
                />
              ) : (
                <p
                  onClick={() => setEditingNote(note.id)}
                  className="text-gray-800 text-sm min-h-[5rem] cursor-text font-medium leading-relaxed"
                >
                  {note.text || 'اضغط للكتابة...'}
                </p>
              )}
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setStickyNotes(notes => notes.filter(n => n.id !== note.id));
              }}
              className="absolute -top-2 -left-2 w-6 h-6 bg-destructive rounded-full text-white text-xs flex items-center justify-center hover:bg-destructive/80 shadow-lg transition-all hover:scale-110"
            >
              ×
            </button>
          </div>
        ))}

        {tool === 'sticky' && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30 px-4 py-2 bg-primary/90 text-primary-foreground rounded-full text-sm font-medium animate-bounce">
            اضغط في أي مكان لإضافة ملاحظة
          </div>
        )}

        {isPanning && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 px-4 py-2 bg-accent/90 text-accent-foreground rounded-full text-sm font-medium">
            تحريك السبورة
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="px-4 py-2 border-t border-border/30 bg-muted/20 flex items-center justify-between text-xs text-muted-foreground">
        <div className="flex items-center gap-4">
          <span>الأداة: <span className="text-foreground font-medium">{tools.find(t => t.id === tool)?.label}</span></span>
          <span>الملاحظات: <span className="text-foreground font-medium">{stickyNotes.length}</span></span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
          <span>الحفظ التلقائي مفعّل</span>
        </div>
      </div>
    </div>
  );
};

export default StudyWhiteboard;
