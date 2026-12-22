import { AnimatePresence, motion } from 'framer-motion';
import {
  MousePointer2,
  Hand,
  PenTool,
  Highlighter,
  Eraser,
  Square,
  Circle,
  Diamond,
  ArrowUpRight,
  Minus,
  Type,
  StickyNote,
  Undo2,
  Redo2,
  X,
} from 'lucide-react';
import { ToolType } from '../types/zorbi';

interface DrawingToolbarProps {
  visible: boolean;
  activeTool: ToolType;
  onToolChange: (tool: ToolType) => void;
  color: string;
  onColorChange: (color: string) => void;
  strokeWidth: number;
  onStrokeWidthChange: (width: number) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onClose: () => void;
}

const SWATCHES = [
  '#0F172A',
  '#2563EB',
  '#0EA5E9',
  '#10B981',
  '#F59E0B',
  '#F43F5E',
  '#8B5CF6',
];

const PRIMARY_TOOLS: Array<{ id: ToolType; label: string; icon: typeof PenTool }> = [
  { id: 'select', label: 'Select', icon: MousePointer2 },
  { id: 'hand', label: 'Pan', icon: Hand },
  { id: 'pen', label: 'Pen', icon: PenTool },
  { id: 'highlighter', label: 'Highlighter', icon: Highlighter },
  { id: 'eraser', label: 'Eraser', icon: Eraser },
];

const SHAPE_TOOLS: Array<{ id: ToolType; label: string; icon: typeof Square }> = [
  { id: 'rect', label: 'Rectangle', icon: Square },
  { id: 'ellipse', label: 'Circle', icon: Circle },
  { id: 'diamond', label: 'Diamond', icon: Diamond },
  { id: 'arrow', label: 'Arrow', icon: ArrowUpRight },
  { id: 'line', label: 'Line', icon: Minus },
  { id: 'text', label: 'Text', icon: Type },
  { id: 'sticky', label: 'Sticky note', icon: StickyNote },
];

export function DrawingToolbar({
  visible,
  activeTool,
  onToolChange,
  color,
  onColorChange,
  strokeWidth,
  onStrokeWidthChange,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onClose,
}: DrawingToolbarProps) {
  const showBrushOptions =
    activeTool === 'pen' ||
    activeTool === 'highlighter' ||
    activeTool === 'rect' ||
    activeTool === 'ellipse' ||
    activeTool === 'diamond' ||
    activeTool === 'arrow' ||
    activeTool === 'line' ||
    activeTool === 'text';

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.96 }}
          transition={{ type: 'spring', stiffness: 310, damping: 28, mass: 0.8 }}
          className="fixed bottom-[max(0.875rem,env(safe-area-inset-bottom))] sm:bottom-6 left-1/2 z-30 -translate-x-1/2 flex flex-col items-center gap-2 max-w-[calc(100vw-20px)]"
        >
          {/* Secondary compact color & brush row */}
          <AnimatePresence>
            {showBrushOptions && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.96 }}
                transition={{ type: 'spring', stiffness: 340, damping: 28 }}
                className="zorbi-glass no-scrollbar flex items-center gap-2.5 sm:gap-3 overflow-x-auto rounded-2xl px-3 sm:px-3.5 py-2 max-w-[calc(100vw-20px)]"
              >
                <div className="flex items-center gap-1.5">
                  {SWATCHES.map((swatch) => {
                    const selected = color.toLowerCase() === swatch.toLowerCase();
                    return (
                      <button
                        key={swatch}
                        type="button"
                        aria-label={`Color ${swatch}`}
                        onClick={() => onColorChange(swatch)}
                        className={`h-5 w-5 rounded-full transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 ${
                          selected ? 'scale-110 ring-2 ring-blue-500 ring-offset-2' : ''
                        }`}
                        style={{ backgroundColor: swatch }}
                      />
                    );
                  })}
                </div>

                {activeTool !== 'text' && (
                  <>
                    <div className="h-4 w-px bg-slate-200" />
                    <label className="flex items-center gap-2 text-[11.5px] font-medium text-slate-500 whitespace-nowrap">
                      <span>Size</span>
                      <input
                        type="range"
                        min={activeTool === 'highlighter' ? 10 : 2}
                        max={activeTool === 'highlighter' ? 32 : 16}
                        value={strokeWidth}
                        onChange={(e) => onStrokeWidthChange(Number(e.target.value))}
                        className="w-20 accent-blue-500"
                      />
                      <span className="font-mono-tech w-5 text-right text-slate-700">
                        {strokeWidth}
                      </span>
                    </label>
                  </>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Main compact floating dock */}
          <div className="zorbi-glass-strong no-scrollbar flex items-center gap-1 overflow-x-auto rounded-2xl p-1.5 max-w-[calc(100vw-20px)]">
            {PRIMARY_TOOLS.map((tool) => {
              const Icon = tool.icon;
              const isActive = activeTool === tool.id;
              return (
                <button
                  key={tool.id}
                  type="button"
                  title={tool.label}
                  aria-label={tool.label}
                  onClick={() => onToolChange(tool.id)}
                  className={`relative flex h-10 w-10 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl transition-all duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50 ${
                    isActive
                      ? 'bg-blue-500 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-[17px] w-[17px]" strokeWidth={1.9} />
                </button>
              );
            })}

            <div className="mx-1 h-5 w-px shrink-0 bg-slate-200/80" />

            {SHAPE_TOOLS.map((tool) => {
              const Icon = tool.icon;
              const isActive = activeTool === tool.id;
              return (
                <button
                  key={tool.id}
                  type="button"
                  title={tool.label}
                  aria-label={tool.label}
                  onClick={() => onToolChange(tool.id)}
                  className={`relative flex h-10 w-10 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl transition-all duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50 ${
                    isActive
                      ? 'bg-blue-500 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-[17px] w-[17px]" strokeWidth={1.9} />
                </button>
              );
            })}

            <div className="mx-1 h-5 w-px shrink-0 bg-slate-200/80" />

            <button
              type="button"
              title="Undo"
              aria-label="Undo"
              disabled={!canUndo}
              onClick={onUndo}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:opacity-35 disabled:hover:bg-transparent"
            >
              <Undo2 className="h-[16px] w-[16px]" />
            </button>
            <button
              type="button"
              title="Redo"
              aria-label="Redo"
              disabled={!canRedo}
              onClick={onRedo}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:opacity-35 disabled:hover:bg-transparent"
            >
              <Redo2 className="h-[16px] w-[16px]" />
            </button>
            <button
              type="button"
              title="Hide toolbar"
              aria-label="Hide drawing toolbar"
              onClick={onClose}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-[16px] w-[16px]" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
