import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Camera,
  CanvasItem,
  GridStyle,
  Point,
  PracticeItem,
  ShapeItem,
  StrokeItem,
  StudyAttachment,
  ToolType,
} from '../types/zorbi';
import { CanvasItemView } from './CanvasItemView';
import { STARTER_PROMPTS } from '../data/demoLessons';

interface InfiniteCanvasProps {
  items: CanvasItem[];
  camera: Camera;
  onCameraChange: (camera: Camera) => void;
  gridStyle: GridStyle;
  activeTool: ToolType;
  drawColor: string;
  strokeWidth: number;
  selectedId: string | null;
  hiddenItemIds?: Set<string>;
  spotlightItemId?: string | null;
  onSelectId: (id: string | null) => void;
  onCommitItems: (updater: (prev: CanvasItem[]) => CanvasItem[]) => void;
  onUpdateItemLive: (id: string, patch: Partial<CanvasItem>) => void;
  onDeleteItem: (id: string) => void;
  onPracticeAnswer: (item: PracticeItem, answer: string) => void;
  onAskAboutAttachment: (attachment: StudyAttachment) => void;
  onQuickPrompt: (prompt: string) => void;
  onCreateNoteAt: (worldPoint: Point, type: 'text' | 'sticky') => void;
}

function buildSmoothPath(points: Point[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) {
    return `M ${points[0].x} ${points[0].y} L ${points[0].x + 0.1} ${points[0].y + 0.1}`;
  }
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length - 1; i++) {
    const mx = (points[i].x + points[i + 1].x) / 2;
    const my = (points[i].y + points[i + 1].y) / 2;
    d += ` Q ${points[i].x} ${points[i].y} ${mx} ${my}`;
  }
  const last = points[points.length - 1];
  d += ` L ${last.x} ${last.y}`;
  return d;
}

function renderShapeSvg(shape: ShapeItem, isSelected: boolean) {
  const s = shape.start || { x: shape.x, y: shape.y };
  const e = shape.end || { x: shape.x + shape.width, y: shape.y + shape.height };
  const x = Math.min(s.x, e.x);
  const y = Math.min(s.y, e.y);
  const w = Math.max(2, Math.abs(e.x - s.x));
  const h = Math.max(2, Math.abs(e.y - s.y));
  const stroke = isSelected ? '#2563EB' : shape.color;

  if (shape.shape === 'rect') {
    return (
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={10}
        fill={shape.fillColor || 'rgba(59, 130, 246, 0.06)'}
        stroke={stroke}
        strokeWidth={shape.strokeWidth}
      />
    );
  }
  if (shape.shape === 'ellipse') {
    return (
      <ellipse
        cx={x + w / 2}
        cy={y + h / 2}
        rx={w / 2}
        ry={h / 2}
        fill={shape.fillColor || 'rgba(59, 130, 246, 0.06)'}
        stroke={stroke}
        strokeWidth={shape.strokeWidth}
      />
    );
  }
  if (shape.shape === 'diamond') {
    const pts = `${x + w / 2},${y} ${x + w},${y + h / 2} ${x + w / 2},${y + h} ${x},${y + h / 2}`;
    return (
      <polygon
        points={pts}
        fill={shape.fillColor || 'rgba(59, 130, 246, 0.06)'}
        stroke={stroke}
        strokeWidth={shape.strokeWidth}
        strokeLinejoin="round"
      />
    );
  }
  if (shape.shape === 'line') {
    return (
      <line
        x1={s.x}
        y1={s.y}
        x2={e.x}
        y2={e.y}
        stroke={stroke}
        strokeWidth={shape.strokeWidth}
        strokeLinecap="round"
      />
    );
  }
  // Arrow
  const angle = Math.atan2(e.y - s.y, e.x - s.x);
  const head = Math.max(10, shape.strokeWidth * 3.6);
  const ax1 = e.x - head * Math.cos(angle - Math.PI / 6);
  const ay1 = e.y - head * Math.sin(angle - Math.PI / 6);
  const ax2 = e.x - head * Math.cos(angle + Math.PI / 6);
  const ay2 = e.y - head * Math.sin(angle + Math.PI / 6);
  return (
    <g>
      <line
        x1={s.x}
        y1={s.y}
        x2={e.x}
        y2={e.y}
        stroke={stroke}
        strokeWidth={shape.strokeWidth}
        strokeLinecap="round"
      />
      <path
        d={`M ${ax1} ${ay1} L ${e.x} ${e.y} L ${ax2} ${ay2}`}
        fill="none"
        stroke={stroke}
        strokeWidth={shape.strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  );
}

function pointNearStroke(point: Point, stroke: StrokeItem, radius = 16): boolean {
  for (let i = 0; i < stroke.points.length; i++) {
    const p = stroke.points[i];
    if (Math.hypot(p.x - point.x, p.y - point.y) <= radius + stroke.strokeWidth / 2) {
      return true;
    }
  }
  return false;
}

export function InfiniteCanvas({
  items,
  camera,
  onCameraChange,
  gridStyle,
  activeTool,
  drawColor,
  strokeWidth,
  selectedId,
  hiddenItemIds,
  spotlightItemId,
  onSelectId,
  onCommitItems,
  onUpdateItemLive,
  onDeleteItem,
  onPracticeAnswer,
  onAskAboutAttachment,
  onQuickPrompt,
  onCreateNoteAt,
}: InfiniteCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const cameraRef = useRef<Camera>(camera);
  const onCameraChangeRef = useRef(onCameraChange);
  const pinchRef = useRef<{
    distance: number;
    midX: number;
    midY: number;
    startZoom: number;
    startCamX: number;
    startCamY: number;
  } | null>(null);
  const [spacePressed, setSpacePressed] = useState(false);

  useEffect(() => {
    cameraRef.current = camera;
  }, [camera]);

  useEffect(() => {
    onCameraChangeRef.current = onCameraChange;
  }, [onCameraChange]);

  // Transient gesture state (smooth 60fps preview)
  const [draftStroke, setDraftStroke] = useState<StrokeItem | null>(null);
  const [draftShape, setDraftShape] = useState<ShapeItem | null>(null);

  const interactionRef = useRef<
    | { kind: 'pan'; startX: number; startY: number; camX: number; camY: number }
    | { kind: 'draw'; stroke: StrokeItem }
    | { kind: 'shape'; shape: ShapeItem }
    | { kind: 'drag-item'; id: string; startWorld: Point; origX: number; origY: number }
    | { kind: 'resize-item'; id: string; startWorld: Point; origW: number; origH: number }
    | { kind: 'erase' }
    | null
  >(null);

  // Track space bar for temporary panning
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag !== 'INPUT' && tag !== 'TEXTAREA') {
          setSpacePressed(true);
        }
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag !== 'INPUT' && tag !== 'TEXTAREA') {
          onDeleteItem(selectedId);
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpacePressed(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [selectedId, onDeleteItem]);

  const screenToWorld = (clientX: number, clientY: number): Point => {
    const rect = containerRef.current?.getBoundingClientRect();
    const sx = clientX - (rect?.left ?? 0);
    const sy = clientY - (rect?.top ?? 0);
    return {
      x: (sx - camera.x) / camera.zoom,
      y: (sy - camera.y) / camera.zoom,
    };
  };

  // Native non-passive wheel, trackpad pinch, Safari gesture, touch pinch, and keyboard zoom
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const MIN_ZOOM = 0.2;
    const MAX_ZOOM = 4.0;

    let gestureStartZoom = 1;
    let gestureClientX = 0;
    let gestureClientY = 0;

    const zoomAtScreenPoint = (clientX: number, clientY: number, nextZoomRaw: number) => {
      const cam = cameraRef.current;
      const rect = el.getBoundingClientRect();
      const sx = clientX - rect.left;
      const sy = clientY - rect.top;
      const nextZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, nextZoomRaw));
      if (Math.abs(nextZoom - cam.zoom) < 0.0001) return;
      const worldX = (sx - cam.x) / cam.zoom;
      const worldY = (sy - cam.y) / cam.zoom;
      const nextCam: Camera = {
        zoom: nextZoom,
        x: sx - worldX * nextZoom,
        y: sy - worldY * nextZoom,
      };
      cameraRef.current = nextCam;
      onCameraChangeRef.current(nextCam);
    };

    const handleWheelNative = (e: WheelEvent) => {
      const target = e.target as HTMLElement | null;
      const isPinch = e.ctrlKey || e.metaKey;

      // Always intercept trackpad/Ctrl pinch on the canvas area to prevent browser tab zoom
      if (!isPinch && target && (target.tagName === 'TEXTAREA' || target.closest('iframe'))) {
        return;
      }

      e.preventDefault();
      e.stopPropagation();

      const cam = cameraRef.current;
      const unitScale = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? 400 : 1;
      const dx = e.deltaX * unitScale;
      const dy = e.deltaY * unitScale;

      const isHorizontalPan =
        !isPinch && (e.shiftKey || (Math.abs(dx) > 0 && Math.abs(dx) >= Math.abs(dy) * 0.6));

      if (!isHorizontalPan && Math.abs(dy) > 0) {
        const clampedDy = Math.max(-180, Math.min(180, dy));
        // Higher sensitivity for trackpad pinch (ctrlKey/metaKey) so small deltas feel immediate
        const sensitivity = isPinch ? 0.01 : 0.0022;
        const zoomFactor = Math.exp(-clampedDy * sensitivity);
        zoomAtScreenPoint(e.clientX, e.clientY, cam.zoom * zoomFactor);
      } else {
        const nextCam: Camera = {
          ...cam,
          x: cam.x - (e.shiftKey ? dy : dx),
          y: cam.y - (e.shiftKey ? 0 : dy),
        };
        cameraRef.current = nextCam;
        onCameraChangeRef.current(nextCam);
      }
    };

    // Safari / WebKit trackpad pinch events (GestureEvent)
    interface WebKitGestureEvent extends Event {
      scale: number;
      clientX?: number;
      clientY?: number;
    }

    const handleGestureStart = (e: Event) => {
      const ge = e as WebKitGestureEvent;
      ge.preventDefault();
      gestureStartZoom = cameraRef.current.zoom;
      const rect = el.getBoundingClientRect();
      gestureClientX = typeof ge.clientX === 'number' && ge.clientX > 0 ? ge.clientX : rect.left + rect.width / 2;
      gestureClientY = typeof ge.clientY === 'number' && ge.clientY > 0 ? ge.clientY : rect.top + rect.height / 2;
    };

    const handleGestureChange = (e: Event) => {
      const ge = e as WebKitGestureEvent;
      ge.preventDefault();
      const cx = typeof ge.clientX === 'number' && ge.clientX > 0 ? ge.clientX : gestureClientX;
      const cy = typeof ge.clientY === 'number' && ge.clientY > 0 ? ge.clientY : gestureClientY;
      if (typeof ge.scale === 'number' && ge.scale > 0) {
        zoomAtScreenPoint(cx, cy, gestureStartZoom * ge.scale);
      }
    };

    const handleGestureEnd = (e: Event) => {
      e.preventDefault();
    };

    // Keep trackpad pinch from zooming the browser window even if pointer drifts over floating controls
    const preventWindowPinchZoom = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
      }
    };

    const handleZoomKeydown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;

      if (e.key === '=' || e.key === '+') {
        e.preventDefault();
        zoomAtScreenPoint(cx, cy, cameraRef.current.zoom * 1.2);
      } else if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        zoomAtScreenPoint(cx, cy, cameraRef.current.zoom / 1.2);
      } else if (e.key === '0') {
        e.preventDefault();
        zoomAtScreenPoint(cx, cy, 1);
      }
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        // Cancel any in-progress stroke/shape/drag so pinch-to-zoom never leaves stray marks
        interactionRef.current = null;
        setDraftStroke(null);
        setDraftShape(null);

        const t1 = e.touches[0];
        const t2 = e.touches[1];
        const distance = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY) || 1;
        const rect = el.getBoundingClientRect();
        pinchRef.current = {
          distance,
          midX: (t1.clientX + t2.clientX) / 2 - rect.left,
          midY: (t1.clientY + t2.clientY) / 2 - rect.top,
          startZoom: cameraRef.current.zoom,
          startCamX: cameraRef.current.x,
          startCamY: cameraRef.current.y,
        };
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2 && pinchRef.current) {
        e.preventDefault();
        const t1 = e.touches[0];
        const t2 = e.touches[1];
        const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY) || 1;
        const rect = el.getBoundingClientRect();
        const midX = (t1.clientX + t2.clientX) / 2 - rect.left;
        const midY = (t1.clientY + t2.clientY) / 2 - rect.top;
        const scaleRatio = dist / pinchRef.current.distance;
        const nextZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, pinchRef.current.startZoom * scaleRatio));
        const worldX = (pinchRef.current.midX - pinchRef.current.startCamX) / pinchRef.current.startZoom;
        const worldY = (pinchRef.current.midY - pinchRef.current.startCamY) / pinchRef.current.startZoom;
        const nextCam: Camera = {
          zoom: nextZoom,
          x: midX - worldX * nextZoom,
          y: midY - worldY * nextZoom,
        };
        cameraRef.current = nextCam;
        onCameraChangeRef.current(nextCam);
      }
    };

    const handleTouchEnd = () => {
      pinchRef.current = null;
    };

    el.addEventListener('wheel', handleWheelNative, { passive: false });
    el.addEventListener('gesturestart', handleGestureStart, { passive: false });
    el.addEventListener('gesturechange', handleGestureChange, { passive: false });
    el.addEventListener('gestureend', handleGestureEnd, { passive: false });
    el.addEventListener('touchstart', handleTouchStart, { passive: true });
    el.addEventListener('touchmove', handleTouchMove, { passive: false });
    el.addEventListener('touchend', handleTouchEnd, { passive: true });
    el.addEventListener('touchcancel', handleTouchEnd, { passive: true });
    window.addEventListener('wheel', preventWindowPinchZoom, { passive: false });
    window.addEventListener('keydown', handleZoomKeydown);

    return () => {
      el.removeEventListener('wheel', handleWheelNative);
      el.removeEventListener('gesturestart', handleGestureStart);
      el.removeEventListener('gesturechange', handleGestureChange);
      el.removeEventListener('gestureend', handleGestureEnd);
      el.removeEventListener('touchstart', handleTouchStart);
      el.removeEventListener('touchmove', handleTouchMove);
      el.removeEventListener('touchend', handleTouchEnd);
      el.removeEventListener('touchcancel', handleTouchEnd);
      window.removeEventListener('wheel', preventWindowPinchZoom);
      window.removeEventListener('keydown', handleZoomKeydown);
    };
  }, []);

  const effectiveTool: ToolType = spacePressed ? 'hand' : activeTool;

  const handleCanvasPointerDown = (e: React.PointerEvent) => {
    if (pinchRef.current) return;
    // Middle button always pans
    if (e.button === 1 || effectiveTool === 'hand') {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      interactionRef.current = {
        kind: 'pan',
        startX: e.clientX,
        startY: e.clientY,
        camX: camera.x,
        camY: camera.y,
      };
      return;
    }

    if (e.button !== 0) return;
    const world = screenToWorld(e.clientX, e.clientY);

    if (effectiveTool === 'text' || effectiveTool === 'sticky') {
      onCreateNoteAt(world, effectiveTool);
      return;
    }

    if (effectiveTool === 'pen' || effectiveTool === 'highlighter') {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      const newStroke: StrokeItem = {
        id: `stroke-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type: 'stroke',
        tool: effectiveTool,
        points: [world],
        color: drawColor,
        strokeWidth: effectiveTool === 'highlighter' ? Math.max(12, strokeWidth) : strokeWidth,
        opacity: effectiveTool === 'highlighter' ? 0.34 : 1,
        x: world.x,
        y: world.y,
        width: 1,
        height: 1,
        zIndex: Date.now() % 100000,
        createdBy: 'user',
        createdAt: Date.now(),
      };
      interactionRef.current = { kind: 'draw', stroke: newStroke };
      setDraftStroke(newStroke);
      onSelectId(null);
      return;
    }

    if (
      effectiveTool === 'rect' ||
      effectiveTool === 'ellipse' ||
      effectiveTool === 'diamond' ||
      effectiveTool === 'arrow' ||
      effectiveTool === 'line'
    ) {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      const shape: ShapeItem = {
        id: `shape-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type: 'shape',
        shape: effectiveTool,
        color: drawColor,
        strokeWidth: Math.min(8, Math.max(2, strokeWidth)),
        start: world,
        end: world,
        x: world.x,
        y: world.y,
        width: 1,
        height: 1,
        zIndex: Date.now() % 100000,
        createdBy: 'user',
        createdAt: Date.now(),
      };
      interactionRef.current = { kind: 'shape', shape };
      setDraftShape(shape);
      onSelectId(null);
      return;
    }

    if (effectiveTool === 'eraser') {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      interactionRef.current = { kind: 'erase' };
      const hit = items.find(
        (item) => item.type === 'stroke' && pointNearStroke(world, item)
      );
      if (hit) onDeleteItem(hit.id);
      return;
    }

    // Select mode on empty canvas deselects and lets user pan smoothly!
    onSelectId(null);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    interactionRef.current = {
      kind: 'pan',
      startX: e.clientX,
      startY: e.clientY,
      camX: camera.x,
      camY: camera.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (pinchRef.current) return;
    const act = interactionRef.current;
    if (!act) return;

    if (act.kind === 'pan') {
      onCameraChange({
        ...camera,
        x: act.camX + (e.clientX - act.startX),
        y: act.camY + (e.clientY - act.startY),
      });
      return;
    }

    const world = screenToWorld(e.clientX, e.clientY);

    if (act.kind === 'draw') {
      const updated = {
        ...act.stroke,
        points: [...act.stroke.points, world],
      };
      act.stroke = updated;
      setDraftStroke(updated);
      return;
    }

    if (act.kind === 'shape') {
      const s = act.shape.start!;
      const updated: ShapeItem = {
        ...act.shape,
        end: world,
        x: Math.min(s.x, world.x),
        y: Math.min(s.y, world.y),
        width: Math.max(2, Math.abs(world.x - s.x)),
        height: Math.max(2, Math.abs(world.y - s.y)),
      };
      act.shape = updated;
      setDraftShape(updated);
      return;
    }

    if (act.kind === 'erase') {
      const hit = items.find(
        (item) => item.type === 'stroke' && pointNearStroke(world, item)
      );
      if (hit) onDeleteItem(hit.id);
      return;
    }

    if (act.kind === 'drag-item') {
      onUpdateItemLive(act.id, {
        x: act.origX + (world.x - act.startWorld.x),
        y: act.origY + (world.y - act.startWorld.y),
      });
      return;
    }

    if (act.kind === 'resize-item') {
      const nextW = Math.max(160, act.origW + (world.x - act.startWorld.x));
      const nextH = Math.max(120, act.origH + (world.y - act.startWorld.y));
      onUpdateItemLive(act.id, { width: nextW, height: nextH });
    }
  };

  const handlePointerUp = () => {
    const act = interactionRef.current;
    if (!act) return;

    if (act.kind === 'draw' && act.stroke.points.length > 0) {
      const xs = act.stroke.points.map((p) => p.x);
      const ys = act.stroke.points.map((p) => p.y);
      const minX = Math.min(...xs);
      const minY = Math.min(...ys);
      const finalStroke: StrokeItem = {
        ...act.stroke,
        x: minX,
        y: minY,
        width: Math.max(10, Math.max(...xs) - minX),
        height: Math.max(10, Math.max(...ys) - minY),
      };
      onCommitItems((prev) => [...prev, finalStroke]);
      setDraftStroke(null);
    }

    if (act.kind === 'shape') {
      if (act.shape.width > 6 || act.shape.height > 6) {
        onCommitItems((prev) => [...prev, act.shape]);
      }
      setDraftShape(null);
    }

    interactionRef.current = null;
  };

  // Dynamic infinite grid background synchronized with camera
  const spacing = 28 * camera.zoom;
  const bgPosX = ((camera.x % spacing) + spacing) % spacing;
  const bgPosY = ((camera.y % spacing) + spacing) % spacing;
  const dotSize = Math.max(1, Math.min(2, 1.35 * camera.zoom));

  const backgroundStyle =
    gridStyle === 'dots'
      ? {
          backgroundImage: `radial-gradient(circle, rgba(148, 163, 184, 0.38) ${dotSize}px, transparent ${dotSize + 0.4}px)`,
          backgroundSize: `${spacing}px ${spacing}px`,
          backgroundPosition: `${bgPosX}px ${bgPosY}px`,
        }
      : gridStyle === 'grid'
      ? {
          backgroundImage: `linear-gradient(to right, rgba(148, 163, 184, 0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(148, 163, 184, 0.16) 1px, transparent 1px)`,
          backgroundSize: `${spacing}px ${spacing}px`,
          backgroundPosition: `${bgPosX}px ${bgPosY}px`,
        }
      : {};

  const cursorClass =
    effectiveTool === 'hand'
      ? 'cursor-grab active:cursor-grabbing'
      : effectiveTool === 'pen' || effectiveTool === 'highlighter'
      ? 'cursor-crosshair'
      : effectiveTool === 'eraser'
      ? 'cursor-cell'
      : effectiveTool === 'text' || effectiveTool === 'sticky'
      ? 'cursor-text'
      : 'cursor-default';

  const visibleItems = hiddenItemIds
    ? items.filter((i) => !hiddenItemIds.has(i.id))
    : items;
  const strokes = visibleItems.filter((i): i is StrokeItem => i.type === 'stroke');
  const shapes = visibleItems.filter((i): i is ShapeItem => i.type === 'shape');
  const cards = visibleItems.filter((i) => i.type !== 'stroke' && i.type !== 'shape');

  return (
    <div
      ref={containerRef}
      onPointerDown={handleCanvasPointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className={`relative h-full w-full overflow-hidden bg-[#F8FAFE] ${cursorClass}`}
      style={backgroundStyle}
    >
      {/* Subtle whisper-quiet empty canvas arrival state */}
      {items.length === 0 && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="pointer-events-none absolute inset-0 flex items-center justify-center px-6"
        >
          <div className="max-w-lg text-center pointer-events-auto">
            <h1 className="font-display text-[clamp(1.85rem,3.4vw,2.7rem)] font-semibold tracking-tight text-slate-900/90 leading-[1.15]">
              Your infinite space to think, sketch, and learn.
            </h1>
            <p className="mt-3 text-[15px] text-slate-500">
              Ask Zorbi to map a lesson directly onto this canvas, or open the menu on the right to start drawing.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
              {STARTER_PROMPTS.slice(0, 3).map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => onQuickPrompt(prompt)}
                  className="zorbi-glass rounded-full px-4 py-2 text-[13px] font-medium text-slate-700 transition-all hover:border-blue-300 hover:text-blue-700 hover:scale-[1.02] active:scale-[0.98]"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        </motion.div>
      )}

      {/* GPU-accelerated infinite world layer */}
      <div
        className="absolute left-0 top-0 origin-top-left will-change-transform"
        style={{
          transform: `translate3d(${camera.x}px, ${camera.y}px, 0) scale(${camera.zoom})`,
        }}
      >
        {/* Vector layer for strokes & shapes */}
        <svg
          className="pointer-events-none overflow-visible"
          style={{ position: 'absolute', left: 0, top: 0, width: 1, height: 1 }}
        >
          {strokes.map((stroke) => (
            <path
              key={stroke.id}
              d={buildSmoothPath(stroke.points)}
              fill="none"
              stroke={stroke.color}
              strokeWidth={stroke.strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeOpacity={stroke.opacity}
            />
          ))}

          {shapes.map((shape) => (
            <g
              key={shape.id}
              style={{
                pointerEvents: effectiveTool === 'select' ? 'stroke' : 'none',
                cursor: effectiveTool === 'select' ? 'pointer' : 'default',
              }}
              onPointerDown={(e) => {
                if (effectiveTool === 'select') {
                  e.stopPropagation();
                  onSelectId(shape.id);
                }
              }}
            >
              {renderShapeSvg(shape, selectedId === shape.id)}
            </g>
          ))}

          {/* Active drafting previews */}
          {draftStroke && (
            <path
              d={buildSmoothPath(draftStroke.points)}
              fill="none"
              stroke={draftStroke.color}
              strokeWidth={draftStroke.strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeOpacity={draftStroke.opacity}
            />
          )}
          {draftShape && renderShapeSvg(draftShape, true)}
        </svg>

        {/* Rich interactive HTML/React object layer */}
        {cards.map((item) => (
          <CanvasItemView
            key={item.id}
            item={item}
            selected={selectedId === item.id}
            isSpotlight={spotlightItemId === item.id}
            isSelectMode={effectiveTool === 'select'}
            onSelect={(e) => {
              if (effectiveTool === 'eraser') {
                e.stopPropagation();
                onDeleteItem(item.id);
                return;
              }
              if (effectiveTool !== 'select') return;
              e.stopPropagation();
              onSelectId(item.id);
              const startWorld = screenToWorld(e.clientX, e.clientY);
              interactionRef.current = {
                kind: 'drag-item',
                id: item.id,
                startWorld,
                origX: item.x,
                origY: item.y,
              };
              containerRef.current?.setPointerCapture(e.pointerId);
            }}
            onStartResize={(e) => {
              const startWorld = screenToWorld(e.clientX, e.clientY);
              interactionRef.current = {
                kind: 'resize-item',
                id: item.id,
                startWorld,
                origW: item.width,
                origH: item.height,
              };
              containerRef.current?.setPointerCapture(e.pointerId);
            }}
            onUpdate={(patch) => onUpdateItemLive(item.id, patch)}
            onDelete={() => onDeleteItem(item.id)}
            onPracticeAnswer={onPracticeAnswer}
            onAskAboutAttachment={onAskAboutAttachment}
          />
        ))}
      </div>
    </div>
  );
}
