import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Grid3x3,
  Maximize2,
  RotateCcw,
  Trash2,
  Undo2,
  Redo2,
  X,
  Download,
} from 'lucide-react';
import { GridStyle } from '../types/zorbi';

interface CanvasToolsPopoverProps {
  visible: boolean;
  onClose: () => void;
  gridStyle: GridStyle;
  onGridStyleChange: (style: GridStyle) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onFitView: () => void;
  onResetZoom: () => void;
  onClearCanvas: () => void;
  onExportJson: () => void;
  itemCount: number;
}

export function CanvasToolsPopover({
  visible,
  onClose,
  gridStyle,
  onGridStyleChange,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onFitView,
  onResetZoom,
  onClearCanvas,
  onExportJson,
  itemCount,
}: CanvasToolsPopoverProps) {
  const [confirmClear, setConfirmClear] = useState(false);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: -12, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, scale: 0.96 }}
          transition={{ type: 'spring', stiffness: 310, damping: 28, mass: 0.8 }}
          className="zorbi-glass-strong fixed left-4 right-4 top-[max(4.75rem,calc(env(safe-area-inset-top)+4rem))] sm:left-auto sm:right-6 sm:top-24 sm:w-[292px] z-30 rounded-2xl p-4"
        >
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-[15px] font-semibold text-slate-900">
              Canvas Tools
            </h2>
            <button
              type="button"
              onClick={() => {
                setConfirmClear(false);
                onClose();
              }}
              aria-label="Close canvas tools"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-3.5">
            {/* Background grid */}
            <div>
              <span className="flex items-center gap-1.5 text-[11.5px] font-medium text-slate-500 mb-1.5">
                <Grid3x3 className="h-3.5 w-3.5" />
                Background
              </span>
              <div className="flex items-center gap-1 rounded-xl bg-slate-100/90 p-1">
                {(['dots', 'grid', 'blank'] as GridStyle[]).map((style) => (
                  <button
                    key={style}
                    type="button"
                    onClick={() => onGridStyleChange(style)}
                    className={`flex-1 rounded-lg py-1.5 text-[12px] font-medium capitalize transition-all ${
                      gridStyle === style
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {style}
                  </button>
                ))}
              </div>
            </div>

            {/* History & Navigation */}
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                disabled={!canUndo}
                onClick={onUndo}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200/80 bg-white py-2 text-[12.5px] font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition-colors"
              >
                <Undo2 className="h-3.5 w-3.5" />
                Undo
              </button>
              <button
                type="button"
                disabled={!canRedo}
                onClick={onRedo}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200/80 bg-white py-2 text-[12.5px] font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition-colors"
              >
                <Redo2 className="h-3.5 w-3.5" />
                Redo
              </button>
              <button
                type="button"
                onClick={onFitView}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200/80 bg-white py-2 text-[12.5px] font-medium text-slate-700 hover:bg-slate-50 transition-colors"
              >
                <Maximize2 className="h-3.5 w-3.5" />
                Fit content
              </button>
              <button
                type="button"
                onClick={onResetZoom}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200/80 bg-white py-2 text-[12.5px] font-medium text-slate-700 hover:bg-slate-50 transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset 100%
              </button>
            </div>

            <button
              type="button"
              onClick={onExportJson}
              disabled={itemCount === 0}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200/80 bg-white py-2 text-[12.5px] font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition-colors"
            >
              <Download className="h-3.5 w-3.5" />
              Save workspace snapshot
            </button>

            <div className="pt-2 border-t border-slate-200/70">
              {!confirmClear ? (
                <button
                  type="button"
                  disabled={itemCount === 0}
                  onClick={() => setConfirmClear(true)}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-[12.5px] font-medium text-rose-600 hover:bg-rose-50 disabled:opacity-35 transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear canvas
                </button>
              ) : (
                <div className="rounded-xl bg-rose-50 p-2.5">
                  <p className="text-[12px] font-medium text-rose-900 mb-2 text-center">
                    Clear all {itemCount} items?
                  </p>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setConfirmClear(false)}
                      className="flex-1 rounded-lg bg-white py-1.5 text-[12px] font-medium text-slate-700 hover:bg-slate-100"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClearCanvas();
                        setConfirmClear(false);
                        onClose();
                      }}
                      className="flex-1 rounded-lg bg-rose-600 py-1.5 text-[12px] font-semibold text-white hover:bg-rose-700"
                    >
                      Clear all
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
