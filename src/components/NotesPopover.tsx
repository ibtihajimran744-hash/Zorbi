import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { StickyNote, Type, X, Plus } from 'lucide-react';
import { StickyColor } from '../types/zorbi';

interface NotesPopoverProps {
  visible: boolean;
  onClose: () => void;
  onAddSticky: (title: string, content: string, color: StickyColor) => void;
  onAddText: (content: string) => void;
}

const STICKY_COLORS: Array<{ id: StickyColor; label: string; swatch: string }> = [
  { id: 'sky', label: 'Sky', swatch: '#E0F2FE' },
  { id: 'cream', label: 'Cream', swatch: '#FEF9C3' },
  { id: 'mint', label: 'Mint', swatch: '#DCFCE7' },
  { id: 'lavender', label: 'Lavender', swatch: '#EDE9FE' },
  { id: 'rose', label: 'Rose', swatch: '#FFE4E6' },
];

export function NotesPopover({
  visible,
  onClose,
  onAddSticky,
  onAddText,
}: NotesPopoverProps) {
  const [noteType, setNoteType] = useState<'sticky' | 'text'>('sticky');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [color, setColor] = useState<StickyColor>('sky');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = content.trim();
    if (!trimmed) {
      if (noteType === 'sticky') {
        onAddSticky(title.trim() || 'Study Note', 'Double-click to edit this note.', color);
      } else {
        onAddText('Double-click to write your idea…');
      }
    } else if (noteType === 'sticky') {
      onAddSticky(title.trim(), trimmed, color);
    } else {
      onAddText(trimmed);
    }
    setTitle('');
    setContent('');
    onClose();
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: -12, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, scale: 0.96 }}
          transition={{ type: 'spring', stiffness: 310, damping: 28, mass: 0.8 }}
          className="zorbi-glass-strong fixed left-4 right-4 top-[max(4.75rem,calc(env(safe-area-inset-top)+4rem))] sm:left-auto sm:right-6 sm:top-24 sm:w-[304px] z-30 rounded-2xl p-4"
        >
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-[15px] font-semibold text-slate-900">
              Add Note
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close notes panel"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Segmented switcher */}
          <div className="flex items-center gap-1 rounded-xl bg-slate-100/90 p-1 mb-3">
            <button
              type="button"
              onClick={() => setNoteType('sticky')}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1.5 text-[12.5px] font-medium transition-all ${
                noteType === 'sticky'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <StickyNote className="h-3.5 w-3.5" />
              Sticky note
            </button>
            <button
              type="button"
              onClick={() => setNoteType('text')}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1.5 text-[12.5px] font-medium transition-all ${
                noteType === 'text'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Type className="h-3.5 w-3.5" />
              Text block
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            {noteType === 'sticky' && (
              <>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Title (optional)"
                  className="w-full rounded-xl border border-slate-200/80 bg-white/80 px-3 py-2 text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
                />
                <div className="flex items-center gap-2">
                  <span className="text-[11.5px] text-slate-500 mr-1">Tint</span>
                  {STICKY_COLORS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      aria-label={c.label}
                      onClick={() => setColor(c.id)}
                      className={`h-6 w-6 rounded-full border border-slate-300/60 transition-transform hover:scale-110 ${
                        color === c.id ? 'ring-2 ring-blue-500 ring-offset-2' : ''
                      }`}
                      style={{ backgroundColor: c.swatch }}
                    />
                  ))}
                </div>
              </>
            )}

            <textarea
              rows={3}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={
                noteType === 'sticky'
                  ? 'Capture a key idea, reminder, or summary…'
                  : 'Write cleanly onto the canvas…'
              }
              className="w-full resize-none rounded-xl border border-slate-200/80 bg-white/80 px-3 py-2 text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
            />

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-blue-500 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50"
            >
              <Plus className="h-4 w-4" />
              Place on canvas
            </button>
          </form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
