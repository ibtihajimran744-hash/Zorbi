import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Brush,
  Sparkles,
  StickyNote,
  Upload,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { ZorbiMascot } from './ZorbiMascot';

export type FloatingMenuAction =
  | 'tutor'
  | 'draw'
  | 'notes'
  | 'upload'
  | 'tools';

interface FloatingActionMenuProps {
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  onSelect: (action: FloatingMenuAction) => void;
  activePanel: FloatingMenuAction | null;
}

const MENU_ITEMS: Array<{
  id: FloatingMenuAction;
  label: string;
  hint: string;
  icon: typeof Sparkles;
}> = [
  { id: 'tutor', label: 'AI Tutor', hint: 'Ask Zorbi to teach', icon: Sparkles },
  { id: 'draw', label: 'Draw / Paint', hint: 'Pen, highlighter, shapes', icon: Brush },
  { id: 'notes', label: 'Notes', hint: 'Text & sticky notes', icon: StickyNote },
  { id: 'upload', label: 'Upload Material', hint: 'Images & PDFs', icon: Upload },
  { id: 'tools', label: 'Canvas Tools', hint: 'Grid, undo, clear', icon: SlidersHorizontal },
];

export function FloatingActionMenu({
  open,
  onToggle,
  onClose,
  onSelect,
  activePanel,
}: FloatingActionMenuProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: PointerEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('pointerdown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('pointerdown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [open, onClose]);

  return (
    <div
      ref={wrapperRef}
      className="fixed right-[max(0.875rem,env(safe-area-inset-right))] top-[max(0.875rem,env(safe-area-inset-top))] sm:right-6 sm:top-6 z-40 flex flex-col items-end"
    >
      {/* Floating Zorbi Action Button */}
      <motion.button
        type="button"
        onClick={onToggle}
        aria-label={open ? 'Close Zorbi menu' : 'Open Zorbi menu'}
        aria-expanded={open}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.93 }}
        transition={{ type: 'spring', stiffness: 360, damping: 26, mass: 0.72 }}
        className="zorbi-fab-glow relative flex h-12 w-12 sm:h-[58px] sm:w-[58px] items-center justify-center rounded-2xl bg-white/95 backdrop-blur-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 focus-visible:ring-offset-2"
      >
        <AnimatePresence mode="wait" initial={false}>
          {open ? (
            <motion.div
              key="close"
              initial={{ rotate: -60, opacity: 0, scale: 0.7 }}
              animate={{ rotate: 0, opacity: 1, scale: 1 }}
              exit={{ rotate: 60, opacity: 0, scale: 0.7 }}
              transition={{ type: 'spring', stiffness: 380, damping: 24 }}
              className="flex items-center justify-center text-slate-700"
            >
              <X className="h-5 w-5" />
            </motion.div>
          ) : (
            <motion.div
              key="mascot"
              initial={{ scale: 0.75, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.75, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 360, damping: 22 }}
              className="flex items-center justify-center"
            >
              <ZorbiMascot size={42} mood="happy" float={false} trackCursor={true} />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.button>

      {/* Spring-expanded Vertical Action Menu */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28, mass: 0.78 }}
            className="zorbi-glass-strong mt-2.5 sm:mt-3 w-[min(14.5rem,calc(100vw-2rem))] origin-top-right rounded-2xl p-2"
            role="menu"
          >
            {MENU_ITEMS.map((item, idx) => {
              const Icon = item.icon;
              const isActive = activePanel === item.id;
              return (
                <motion.button
                  key={item.id}
                  type="button"
                  role="menuitem"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{
                    type: 'spring',
                    stiffness: 340,
                    damping: 27,
                    delay: idx * 0.032,
                  }}
                  whileHover={{ x: -2 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => {
                    onSelect(item.id);
                    onClose();
                  }}
                  className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 ${
                    isActive
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-800 hover:bg-slate-50/90'
                  }`}
                >
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors ${
                      isActive
                        ? 'bg-blue-500 text-white'
                        : 'bg-blue-50/80 text-blue-600 group-hover:bg-blue-100'
                    }`}
                  >
                    <Icon className="h-[18px] w-[18px]" strokeWidth={1.9} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-display text-[13.5px] font-semibold leading-tight">
                      {item.label}
                    </span>
                    <span className="mt-0.5 block truncate text-[11.5px] text-slate-500">
                      {item.hint}
                    </span>
                  </span>
                </motion.button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
