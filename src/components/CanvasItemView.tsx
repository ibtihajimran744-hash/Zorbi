import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  FileText,
  HelpCircle,
  Sparkles,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  CanvasItem,
  PracticeItem,
  StickyColor,
  StudyAttachment,
} from '../types/zorbi';
import { DiagramRenderer } from './DiagramRenderer';
import { MathBlock } from './MathBlock';

interface CanvasItemViewProps {
  item: CanvasItem;
  selected: boolean;
  isSpotlight?: boolean;
  isSelectMode: boolean;
  onSelect: (e: React.PointerEvent) => void;
  onStartResize: (e: React.PointerEvent) => void;
  onUpdate: (patch: Partial<CanvasItem>) => void;
  onDelete: () => void;
  onPracticeAnswer: (item: PracticeItem, answer: string) => void;
  onAskAboutAttachment: (attachment: StudyAttachment) => void;
}

const STICKY_THEMES: Record<StickyColor, string> = {
  sky: 'bg-[#E8F4FF] border-[#BAE0FF] text-slate-900',
  cream: 'bg-[#FFFBE6] border-[#FDE68A] text-slate-900',
  mint: 'bg-[#EAFAF1] border-[#BBF7D0] text-slate-900',
  lavender: 'bg-[#F3EFFF] border-[#DDD6FE] text-slate-900',
  rose: 'bg-[#FFF0F3] border-[#FECDD3] text-slate-900',
};

const HIGHLIGHT_WASH: Record<string, string> = {
  blue: 'bg-blue-50 text-blue-700',
  emerald: 'bg-emerald-50 text-emerald-700',
  amber: 'bg-amber-50 text-amber-800',
  violet: 'bg-violet-50 text-violet-700',
};

function renderHighlightedBody(body: string, highlights: string[] = [], accent = 'blue') {
  if (!highlights.length) return body;
  const escaped = highlights
    .filter(Boolean)
    .map((h) => h.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (!escaped.length) return body;

  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = body.split(regex);
  const washClass = HIGHLIGHT_WASH[accent] || HIGHLIGHT_WASH.blue;

  return parts.map((part, idx) => {
    const isMatch = highlights.some((h) => h.toLowerCase() === part.toLowerCase());
    if (!isMatch) return <span key={idx}>{part}</span>;
    return (
      <mark
        key={idx}
        className={`rounded-md px-1 py-0.5 font-medium ${washClass}`}
      >
        {part}
      </mark>
    );
  });
}

export function CanvasItemView({
  item,
  selected,
  isSpotlight = false,
  isSelectMode,
  onSelect,
  onStartResize,
  onUpdate,
  onDelete,
  onPracticeAnswer,
  onAskAboutAttachment,
}: CanvasItemViewProps) {
  const [editing, setEditing] = useState(false);
  const [freeAnswer, setFreeAnswer] = useState('');

  const delay = item.animationDelay ?? 0;

  const wrapperInteractive = isSelectMode
    ? 'cursor-move'
    : 'pointer-events-none';

  const handleDoubleClick = (e: React.MouseEvent) => {
    if (!isSelectMode) return;
    if (item.type === 'text' || item.type === 'sticky') {
      e.stopPropagation();
      setEditing(true);
    }
  };

  return (
    <motion.div
      data-canvas-item="true"
      initial={
        item.createdBy === 'zorbi'
          ? { opacity: 0, y: 18, scale: 0.96 }
          : { opacity: 0, scale: 0.95 }
      }
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{
        type: 'spring',
        stiffness: 280,
        damping: 26,
        delay: Math.min(delay, 1.8),
      }}
      onPointerDown={(e) => {
        if (editing) {
          e.stopPropagation();
          return;
        }
        onSelect(e);
      }}
      onDoubleClick={handleDoubleClick}
      style={{
        position: 'absolute',
        left: item.x,
        top: item.y,
        width: item.width,
        height: item.type === 'text' || item.type === 'lesson-header' || item.type === 'definition' || item.type === 'practice' || item.type === 'highlight' || item.type === 'math' ? 'auto' : item.height,
        minHeight: item.type === 'text' ? 40 : item.height,
        zIndex: selected ? item.zIndex + 500 : item.zIndex,
      }}
      className={`group select-none ${wrapperInteractive}`}
    >
      {/* Soft spotlight halo for active guided lesson step */}
      {isSpotlight && !selected && (
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          className="pointer-events-none absolute -inset-2 rounded-[28px] ring-2 ring-blue-400/70 shadow-[0_0_32px_rgba(59,130,246,0.22)]"
        />
      )}

      {/* Selection Ring + Controls */}
      {selected && isSelectMode && (
        <>
          <div className="pointer-events-none absolute -inset-1.5 rounded-[22px] border-2 border-blue-500/75" />
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
            aria-label="Delete item"
            className="absolute -right-3 -top-3 z-20 flex h-7 w-7 items-center justify-center rounded-full bg-white text-rose-500 shadow-md ring-1 ring-slate-200 transition-transform hover:scale-110 hover:bg-rose-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
          {(item.type === 'image' || item.type === 'pdf' || item.type === 'sticky' || item.type === 'diagram') && (
            <div
              onPointerDown={(e) => {
                e.stopPropagation();
                onStartResize(e);
              }}
              aria-label="Resize item"
              className="absolute -bottom-2.5 -right-2.5 z-20 h-5 w-5 cursor-nwse-resize rounded-full border-2 border-blue-500 bg-white shadow-sm"
            />
          )}
        </>
      )}

      {/* LESSON HEADER */}
      {item.type === 'lesson-header' && (
        <div className="rounded-3xl bg-white/95 border border-slate-200/80 px-7 py-6 shadow-[0_12px_36px_-18px_rgba(30,64,175,0.16)]">
          <div className="text-[12px] font-medium text-blue-600 mb-1.5">
            {item.kicker}
          </div>
          <h2 className="font-display text-[30px] font-bold tracking-tight text-slate-900 leading-tight">
            {item.title}
          </h2>
          {item.subtitle && (
            <p className="mt-2 text-[15px] leading-relaxed text-slate-600 max-w-2xl">
              {item.subtitle}
            </p>
          )}
        </div>
      )}

      {/* DEFINITION */}
      {item.type === 'definition' && (
        <div className="rounded-3xl bg-white/95 border border-slate-200/80 p-6 shadow-[0_10px_30px_-16px_rgba(15,23,42,0.08)]">
          <div className="flex items-center gap-2 text-[12px] font-medium text-slate-400 mb-1.5">
            {item.stepNumber !== undefined && (
              <span className="font-mono-tech text-blue-600 font-medium">
                0{item.stepNumber}.
              </span>
            )}
            <span className="font-display text-[15px] font-semibold text-slate-900">
              {item.heading}
            </span>
          </div>
          <p className="text-[14.5px] leading-[1.65] text-slate-700">
            {renderHighlightedBody(item.body, item.highlights, item.accent)}
          </p>
        </div>
      )}

      {/* MATH (KaTeX) */}
      {item.type === 'math' && (
        <div className="rounded-3xl bg-[#F4F8FF] border border-blue-200/70 p-6 shadow-[0_10px_28px_-16px_rgba(37,99,235,0.15)]">
          <div className="text-[12px] font-medium text-blue-700 mb-2">
            {item.label}
          </div>
          <div className="rounded-2xl bg-white border border-blue-100 px-4 py-3 text-center">
            <MathBlock latex={item.latex} displayMode={true} />
          </div>
          {item.explanation && (
            <p className="mt-3 text-[13px] leading-relaxed text-slate-600">
              {item.explanation}
            </p>
          )}
        </div>
      )}

      {/* DIAGRAM */}
      {item.type === 'diagram' && (
        <div className="flex h-full flex-col rounded-3xl bg-white/95 border border-slate-200/80 p-5 shadow-[0_12px_32px_-16px_rgba(15,23,42,0.09)]">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-display text-[14.5px] font-semibold text-slate-900">
              {item.title}
            </h3>
            <span className="text-[11px] font-medium text-slate-400">
              Diagram
            </span>
          </div>
          <div className="flex-1 min-h-[190px] w-full flex items-center justify-center rounded-2xl bg-[#FAFCFF] border border-slate-100 p-2">
            <DiagramRenderer
              preset={item.preset}
              customFlow={item.customFlow}
              animationDelay={Math.min(delay + 0.12, 1.4)}
            />
          </div>
          {item.caption && (
            <p className="mt-2.5 text-[12.5px] leading-snug text-slate-500">
              {item.caption}
            </p>
          )}
        </div>
      )}

      {/* HIGHLIGHT / TAKEAWAYS */}
      {item.type === 'highlight' && (
        <div className="rounded-3xl bg-white/95 border border-slate-200/80 p-6 shadow-[0_10px_28px_-16px_rgba(15,23,42,0.07)]">
          <h3 className="font-display text-[14.5px] font-semibold text-slate-900 mb-3">
            {item.label}
          </h3>
          <ul className="space-y-2.5">
            {item.points.map((pt, i) => (
              <li
                key={i}
                className="flex items-start gap-2.5 text-[13.5px] leading-relaxed text-slate-700"
              >
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500" />
                <span>{pt}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* INTERACTIVE PRACTICE */}
      {item.type === 'practice' && (
        <div
          className="rounded-3xl bg-white/95 border border-blue-200/80 p-6 shadow-[0_14px_34px_-16px_rgba(37,99,235,0.14)]"
          onPointerDown={(e) => {
            // Allow clicking quiz answers without accidentally dragging card
            const target = e.target as HTMLElement;
            if (target.closest('button, input')) {
              e.stopPropagation();
            }
          }}
        >
          <div className="flex items-center justify-between gap-4 mb-2">
            <span className="text-[12px] font-semibold text-blue-600">
              Practice Check
            </span>
            <button
              type="button"
              onClick={() => onUpdate({ showHint: !item.showHint })}
              className="flex items-center gap-1 rounded-lg px-2 py-1 text-[12px] font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              {item.showHint ? 'Hide hint' : 'Hint'}
            </button>
          </div>

          <p className="font-display text-[16px] font-semibold text-slate-900 leading-snug mb-4">
            {item.question}
          </p>

          {item.showHint && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-4 rounded-xl bg-amber-50 border border-amber-200/70 px-3.5 py-2.5 text-[13px] text-amber-900"
            >
              <strong className="font-semibold">Hint:</strong> {item.hint}
            </motion.div>
          )}

          {item.options && item.options.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {item.options.map((opt) => {
                const isChosen = item.userAnswer === opt;
                const isCorrect =
                  item.status === 'correct' && isChosen;
                const isWrong =
                  item.status === 'incorrect' && isChosen;

                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => onPracticeAnswer(item, opt)}
                    className={`flex items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-left text-[13.5px] font-medium transition-all ${
                      isCorrect
                        ? 'border-emerald-400 bg-emerald-50 text-emerald-900'
                        : isWrong
                        ? 'border-rose-300 bg-rose-50 text-rose-900'
                        : 'border-slate-200 bg-slate-50/60 text-slate-800 hover:border-blue-400 hover:bg-blue-50/50'
                    }`}
                  >
                    <span>{opt}</span>
                    {isCorrect && (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                    )}
                    {isWrong && (
                      <XCircle className="h-4 w-4 shrink-0 text-rose-500" />
                    )}
                  </button>
                );
              })}
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!freeAnswer.trim()) return;
                onPracticeAnswer(item, freeAnswer.trim());
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={freeAnswer}
                onChange={(e) => setFreeAnswer(e.target.value)}
                placeholder="Type your answer…"
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-[13.5px] text-slate-900 focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15"
              />
              <button
                type="submit"
                className="rounded-xl bg-blue-500 px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-blue-600 transition-colors"
              >
                Check
              </button>
            </form>
          )}

          {item.feedback && (
            <motion.div
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              className={`mt-4 flex items-start gap-2 rounded-2xl px-4 py-3 text-[13px] leading-relaxed ${
                item.status === 'correct'
                  ? 'bg-emerald-50 text-emerald-900 border border-emerald-200/70'
                  : 'bg-blue-50 text-blue-900 border border-blue-200/70'
              }`}
            >
              {item.status === 'correct' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600" />
              ) : (
                <Sparkles className="h-4 w-4 shrink-0 mt-0.5 text-blue-500" />
              )}
              <span>{item.feedback}</span>
            </motion.div>
          )}
        </div>
      )}

      {/* STICKY NOTE */}
      {item.type === 'sticky' && (
        <div
          className={`flex h-full w-full flex-col rounded-2xl border p-4 shadow-[0_10px_24px_-12px_rgba(15,23,42,0.12)] ${
            STICKY_THEMES[item.color] || STICKY_THEMES.sky
          }`}
        >
          {item.title && (
            <div className="font-display text-[13px] font-semibold mb-1.5 opacity-80">
              {item.title}
            </div>
          )}
          {editing ? (
            <textarea
              autoFocus
              value={item.content}
              onChange={(e) => onUpdate({ content: e.target.value })}
              onBlur={() => setEditing(false)}
              className="flex-1 w-full resize-none bg-transparent text-[13.5px] leading-relaxed focus:outline-none select-text"
            />
          ) : (
            <div className="flex-1 whitespace-pre-wrap text-[13.5px] leading-relaxed overflow-y-auto">
              {item.content}
            </div>
          )}
        </div>
      )}

      {/* TEXT BLOCK */}
      {item.type === 'text' && (
        <div className="rounded-xl px-2 py-1">
          {editing ? (
            <textarea
              autoFocus
              value={item.content}
              rows={Math.max(1, item.content.split('\n').length)}
              onChange={(e) => onUpdate({ content: e.target.value })}
              onBlur={() => setEditing(false)}
              style={{ color: item.color, fontSize: item.fontSize }}
              className="w-full min-w-[140px] resize-none bg-white/80 rounded-lg px-2 py-1 font-display leading-snug focus:outline-none focus:ring-2 focus:ring-blue-400/50 select-text"
            />
          ) : (
            <p
              style={{ color: item.color, fontSize: item.fontSize }}
              className="whitespace-pre-wrap font-display font-medium leading-snug"
            >
              {item.content}
            </p>
          )}
        </div>
      )}

      {/* IMAGE */}
      {item.type === 'image' && (
        <div className="flex h-full w-full flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_12px_28px_-14px_rgba(15,23,42,0.14)]">
          <img
            src={item.src}
            alt={item.name}
            draggable={false}
            className="h-full w-full object-contain bg-slate-50"
          />
          <div className="flex items-center justify-between gap-2 border-t border-slate-100 px-3 py-2 bg-white">
            <span className="truncate text-[11.5px] font-medium text-slate-500">
              {item.name}
            </span>
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() =>
                onAskAboutAttachment({
                  name: item.name,
                  mimeType: item.src.match(/^data:([^;]+);/)?.[1] || 'image/png',
                  dataUrl: item.src,
                  kind: 'image',
                })
              }
              className="shrink-0 flex items-center gap-1 rounded-lg bg-blue-50 px-2 py-1 text-[11px] font-semibold text-blue-600 hover:bg-blue-100 transition-colors"
            >
              <Sparkles className="h-3 w-3" />
              Ask Zorbi
            </button>
          </div>
        </div>
      )}

      {/* PDF */}
      {item.type === 'pdf' && (
        <div className="flex h-full w-full flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_12px_28px_-14px_rgba(15,23,42,0.14)]">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-3.5 py-2.5 bg-slate-50/70">
            <div className="flex items-center gap-2 min-w-0">
              <FileText className="h-4 w-4 shrink-0 text-blue-600" />
              <span className="truncate font-display text-[12.5px] font-semibold text-slate-800">
                {item.name}
              </span>
            </div>
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() =>
                onAskAboutAttachment({
                  name: item.name,
                  mimeType: 'application/pdf',
                  dataUrl: item.src,
                  kind: 'pdf',
                })
              }
              className="shrink-0 flex items-center gap-1 rounded-lg bg-blue-500 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-blue-600 transition-colors"
            >
              <Sparkles className="h-3 w-3" />
              Teach me
            </button>
          </div>
          <iframe
            src={item.src}
            title={item.name}
            className="flex-1 w-full bg-slate-100 pointer-events-auto"
          />
          {item.sizeLabel && (
            <div className="border-t border-slate-100 px-3 py-1.5 text-[11px] text-slate-400">
              PDF Document · {item.sizeLabel}
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
}
