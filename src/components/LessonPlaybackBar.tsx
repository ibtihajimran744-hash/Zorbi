import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
  Loader2,
} from 'lucide-react';
import { ActiveLessonPlayback } from '../types/zorbi';

interface LessonPlaybackBarProps {
  playback: ActiveLessonPlayback | null;
  narration: string;
  readAloud: boolean;
  isSpeaking: boolean;
  isLoadingAudio: boolean;
  onToggleReadAloud: () => void;
  onPrev: () => void;
  onNext: () => void;
  onToggleAutoPlay: () => void;
  onReplay: () => void;
  onShowAll: () => void;
  onDismiss: () => void;
}

export function LessonPlaybackBar({
  playback,
  narration,
  readAloud,
  isSpeaking,
  isLoadingAudio,
  onToggleReadAloud,
  onPrev,
  onNext,
  onToggleAutoPlay,
  onReplay,
  onShowAll,
  onDismiss,
}: LessonPlaybackBarProps) {
  const total = playback?.itemIds.length || 0;
  const current = playback ? playback.currentStepIndex + 1 : 0;
  const isAtStart = playback ? playback.currentStepIndex <= 0 : true;
  const isAtEnd = playback ? playback.currentStepIndex >= total - 1 : true;

  return (
    <AnimatePresence>
      {playback && total > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.96 }}
          transition={{ type: 'spring', stiffness: 300, damping: 28, mass: 0.8 }}
          className="fixed bottom-[max(0.875rem,env(safe-area-inset-bottom))] sm:bottom-6 left-1/2 z-30 -translate-x-1/2 w-[calc(100vw-20px)] max-w-[540px] flex flex-col items-center gap-2 pointer-events-none"
        >
          {/* Guided narration caption */}
          <AnimatePresence mode="wait">
            {narration && (
              <motion.div
                key={`${playback.lessonId}-${playback.currentStepIndex}`}
                initial={{ opacity: 0, y: 8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.98 }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                className="zorbi-glass pointer-events-auto rounded-2xl px-3.5 sm:px-4 py-2 sm:py-2.5 text-center text-[12.5px] sm:text-[13px] leading-snug text-slate-700 max-w-full"
              >
                {narration}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Compact playback pill */}
          <div className="zorbi-glass-strong pointer-events-auto flex items-center gap-0.5 sm:gap-1 rounded-full px-1.5 sm:px-2 py-1.5 shadow-lg max-w-full overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={onReplay}
              title="Replay lesson from step 1"
              aria-label="Replay lesson"
              className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={onPrev}
              disabled={isAtStart}
              title="Previous step"
              aria-label="Previous step"
              className="flex h-8 w-8 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-35 transition-colors"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={isAtEnd ? onReplay : onToggleAutoPlay}
              title={isAtEnd ? 'Replay' : playback.autoPlay ? 'Pause' : 'Auto-play'}
              aria-label={isAtEnd ? 'Replay lesson' : playback.autoPlay ? 'Pause lesson' : 'Auto-play lesson'}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-500 text-white hover:bg-blue-600 transition-colors"
            >
              {isAtEnd ? (
                <RotateCcw className="h-3.5 w-3.5" />
              ) : playback.autoPlay ? (
                <Pause className="h-3.5 w-3.5" />
              ) : (
                <Play className="h-3.5 w-3.5 ml-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={onNext}
              disabled={isAtEnd}
              title="Next step"
              aria-label="Next step"
              className="flex h-8 w-8 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-35 transition-colors"
            >
              <ChevronRight className="h-4 w-4" />
            </button>

            <div className="mx-1 h-4 w-px bg-slate-200/80" />

            <span className="font-mono-tech px-1.5 text-[11.5px] font-medium text-slate-600 whitespace-nowrap">
              {current}/{total}
            </span>

            <button
              type="button"
              onClick={onToggleReadAloud}
              title={readAloud ? 'Mute Read Aloud' : 'Enable Read Aloud voice'}
              aria-label={readAloud ? 'Mute Read Aloud' : 'Enable Read Aloud'}
              className={`flex h-8 items-center gap-1 rounded-full px-2.5 text-[11.5px] font-medium transition-colors whitespace-nowrap ${
                readAloud
                  ? 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                  : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
              }`}
            >
              {isLoadingAudio ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : readAloud ? (
                <Volume2 className={`h-3.5 w-3.5 ${isSpeaking ? 'text-blue-600' : ''}`} />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">{readAloud ? 'Voice on' : 'Voice'}</span>
            </button>

            {!isAtEnd && (
              <button
                type="button"
                onClick={onShowAll}
                className="rounded-full px-2 sm:px-2.5 py-1 text-[11px] sm:text-[11.5px] font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors whitespace-nowrap"
              >
                <span className="sm:hidden">All</span>
                <span className="hidden sm:inline">Show all</span>
              </button>
            )}

            <button
              type="button"
              onClick={onDismiss}
              aria-label="Close lesson controls"
              className="flex h-7 w-7 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
