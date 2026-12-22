import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { Minus, Plus } from 'lucide-react';
import {
  ActiveLessonPlayback,
  Board,
  Camera,
  CanvasItem,
  GridStyle,
  LessonPlanResponse,
  MascotMood,
  Point,
  PracticeItem,
  StickyColor,
  StudyAttachment,
  ToolType,
  TutorMessage,
} from './types/zorbi';
import { InfiniteCanvas } from './components/InfiniteCanvas';
import {
  FloatingActionMenu,
  FloatingMenuAction,
} from './components/FloatingActionMenu';
import { DrawingToolbar } from './components/DrawingToolbar';
import { NotesPopover } from './components/NotesPopover';
import { CanvasToolsPopover } from './components/CanvasToolsPopover';
import { AiTutorPanel } from './components/AiTutorPanel';
import { ZorbiMascot } from './components/ZorbiMascot';
import { BoardSwitcher } from './components/BoardSwitcher';
import { LessonPlaybackBar } from './components/LessonPlaybackBar';
import {
  buildCanvasReviewDemoLesson,
  buildDemoLesson,
  checkAnswerDemo,
} from './data/demoLessons';
import { computeFocusCamera, layoutLessonOnCanvas } from './utils/lessonLayout';
import { createBoard, loadBoardsState, saveBoardsState } from './utils/boardStorage';
import { captureCanvasForTutor } from './utils/canvasSnapshot';

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function App() {
  const initialState = useMemo(() => loadBoardsState(), []);
  const initialBoard =
    initialState.boards.find((b) => b.id === initialState.activeBoardId) ||
    initialState.boards[0];

  const [boards, setBoards] = useState<Board[]>(initialState.boards);
  const [activeBoardId, setActiveBoardId] = useState<string>(initialBoard.id);

  const [items, setItems] = useState<CanvasItem[]>(initialBoard.items);
  const [messages, setMessages] = useState<TutorMessage[]>(initialBoard.messages || []);
  const [gridStyle, setGridStyle] = useState<GridStyle>(initialBoard.gridStyle || 'dots');
  const [past, setPast] = useState<CanvasItem[][]>([]);
  const [future, setFuture] = useState<CanvasItem[][]>([]);

  const [camera, setCamera] = useState<Camera>(() =>
    initialBoard.camera
      ? initialBoard.camera
      : {
          x: window.innerWidth / 2,
          y: window.innerHeight / 2,
          zoom: 1,
        }
  );

  const [menuOpen, setMenuOpen] = useState(false);
  const [tutorOpen, setTutorOpen] = useState(false);
  const [drawToolbarOpen, setDrawToolbarOpen] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);

  const [activeTool, setActiveTool] = useState<ToolType>('select');
  const [drawColor, setDrawColor] = useState('#2563EB');
  const [strokeWidth, setStrokeWidth] = useState(3);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [mood, setMood] = useState<MascotMood>('idle');
  const [tutorLoading, setTutorLoading] = useState(false);
  const [apiConfigured, setApiConfigured] = useState<boolean | null>(null);
  const [audioConfigured, setAudioConfigured] = useState<boolean>(false);
  const [attachment, setAttachment] = useState<StudyAttachment | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Guided live whiteboard lesson state
  const [playback, setPlayback] = useState<ActiveLessonPlayback | null>(null);

  // Optional Read Aloud voice state
  const [readAloud, setReadAloud] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isLoadingAudio, setIsLoadingAudio] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const attachInputRef = useRef<HTMLInputElement>(null);
  const animFrameRef = useRef<number | null>(null);
  const cameraRef = useRef<Camera>(camera);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);
  const ttsCacheRef = useRef<Map<string, string>>(new Map());
  const speakRequestIdRef = useRef(0);
  const autoAdvanceTimerRef = useRef<number | null>(null);

  useEffect(() => {
    cameraRef.current = camera;
  }, [camera]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((curr) => (curr === message ? null : curr));
    }, 2800);
  }, []);

  // Stop any active speech playback cleanly
  const stopSpeaking = useCallback(() => {
    speakRequestIdRef.current += 1;
    if (activeAudioRef.current) {
      activeAudioRef.current.pause();
      activeAudioRef.current.src = '';
      activeAudioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    setIsSpeaking(false);
    setIsLoadingAudio(false);
  }, []);

  // Speak text aloud via Gemini TTS (with graceful browser speechSynthesis fallback in Demo Mode)
  const speakText = useCallback(
    async (text: string, onEnd?: () => void) => {
      const cleaned = text.trim();
      if (!cleaned) {
        onEnd?.();
        return;
      }

      stopSpeaking();
      const reqId = speakRequestIdRef.current;

      const speakWithBrowser = () => {
        if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
          onEnd?.();
          return;
        }
        try {
          const utter = new SpeechSynthesisUtterance(cleaned);
          utter.rate = 1.02;
          utter.pitch = 1.04;
          utter.onstart = () => {
            if (speakRequestIdRef.current !== reqId) return;
            setIsSpeaking(true);
            setMood('talking');
          };
          utter.onend = () => {
            if (speakRequestIdRef.current !== reqId) return;
            setIsSpeaking(false);
            setMood('happy');
            onEnd?.();
          };
          utter.onerror = () => {
            if (speakRequestIdRef.current !== reqId) return;
            setIsSpeaking(false);
            setMood('idle');
            onEnd?.();
          };
          window.speechSynthesis.speak(utter);
        } catch {
          setIsSpeaking(false);
          onEnd?.();
        }
      };

      // Check cache first
      const cachedUrl = ttsCacheRef.current.get(cleaned);
      if (cachedUrl) {
        const audio = new Audio(cachedUrl);
        activeAudioRef.current = audio;
        audio.onplay = () => {
          if (speakRequestIdRef.current !== reqId) return;
          setIsSpeaking(true);
          setMood('talking');
        };
        audio.onended = () => {
          if (speakRequestIdRef.current !== reqId) return;
          setIsSpeaking(false);
          setMood('happy');
          onEnd?.();
        };
        audio.onerror = () => {
          if (speakRequestIdRef.current !== reqId) return;
          setIsSpeaking(false);
          onEnd?.();
        };
        audio.play().catch(() => speakWithBrowser());
        return;
      }

      if (!audioConfigured) {
        speakWithBrowser();
        return;
      }

      setIsLoadingAudio(true);
      try {
        const res = await fetch('/api/tutor/speak', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: cleaned }),
        });
        if (speakRequestIdRef.current !== reqId) return;

        if (!res.ok) {
          setIsLoadingAudio(false);
          speakWithBrowser();
          return;
        }

        const data = await res.json();
        if (speakRequestIdRef.current !== reqId) return;

        if (data?.audioBase64) {
          const dataUrl = `data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`;
          ttsCacheRef.current.set(cleaned, dataUrl);
          const audio = new Audio(dataUrl);
          activeAudioRef.current = audio;
          setIsLoadingAudio(false);
          audio.onplay = () => {
            if (speakRequestIdRef.current !== reqId) return;
            setIsSpeaking(true);
            setMood('talking');
          };
          audio.onended = () => {
            if (speakRequestIdRef.current !== reqId) return;
            setIsSpeaking(false);
            setMood('happy');
            onEnd?.();
          };
          audio.onerror = () => {
            if (speakRequestIdRef.current !== reqId) return;
            setIsSpeaking(false);
            onEnd?.();
          };
          audio.play().catch(() => speakWithBrowser());
        } else {
          setIsLoadingAudio(false);
          speakWithBrowser();
        }
      } catch {
        if (speakRequestIdRef.current !== reqId) return;
        setIsLoadingAudio(false);
        speakWithBrowser();
      }
    },
    [audioConfigured, stopSpeaking]
  );

  // Sync active board edits into boards list & persist to localStorage (debounced for silky 60fps pan/zoom)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setBoards((prev) => {
        const updated = prev.map((b) =>
          b.id === activeBoardId
            ? {
                ...b,
                items,
                messages,
                gridStyle,
                camera,
                updatedAt: Date.now(),
              }
            : b
        );
        saveBoardsState(updated, activeBoardId);
        return updated;
      });
    }, 280);
    return () => window.clearTimeout(timer);
  }, [items, messages, gridStyle, camera, activeBoardId]);

  // Check whether live OpenRouter AI (and optional neural audio) are configured on the server
  const checkTutorStatus = useCallback(async (retries = 2) => {
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        const res = await fetch('/api/tutor/status', { cache: 'no-store' });
        if (!res.ok) {
          throw new Error(`Status ${res.status}`);
        }
        const data = await res.json();
        setApiConfigured(Boolean(data?.configured));
        setAudioConfigured(Boolean(data?.audioConfigured));
        return;
      } catch {
        if (attempt < retries) {
          await new Promise((r) => window.setTimeout(r, 800 * (attempt + 1)));
        }
      }
    }
  }, []);

  useEffect(() => {
    void checkTutorStatus();
  }, [checkTutorStatus]);

  // Re-verify live AI status whenever the tutor opens if not already confirmed live
  useEffect(() => {
    if (tutorOpen && apiConfigured !== true) {
      void checkTutorStatus(1);
    }
  }, [tutorOpen, apiConfigured, checkTutorStatus]);

  // Cleanup audio & timers on unmount
  useEffect(() => {
    return () => {
      stopSpeaking();
      if (autoAdvanceTimerRef.current) {
        window.clearTimeout(autoAdvanceTimerRef.current);
      }
    };
  }, [stopSpeaking]);

  // Smooth spring-like camera glide
  const animateCameraTo = useCallback((target: Camera) => {
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    const start = { ...cameraRef.current };
    const startTime = performance.now();
    const duration = 560;
    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setCamera({
        x: start.x + (target.x - start.x) * eased,
        y: start.y + (target.y - start.y) * eased,
        zoom: start.zoom + (target.zoom - start.zoom) * eased,
      });
      if (t < 1) {
        animFrameRef.current = requestAnimationFrame(tick);
      } else {
        animFrameRef.current = null;
      }
    };
    animFrameRef.current = requestAnimationFrame(tick);
  }, []);

  // Multi-board actions
  const handleSelectBoard = (boardId: string) => {
    if (boardId === activeBoardId) return;
    stopSpeaking();
    setPlayback(null);
    const next = boards.find((b) => b.id === boardId);
    if (!next) return;
    setActiveBoardId(next.id);
    setItems(next.items || []);
    setMessages(next.messages || []);
    setGridStyle(next.gridStyle || 'dots');
    setPast([]);
    setFuture([]);
    setSelectedId(null);
    setCamera(
      next.camera || {
        x: window.innerWidth / 2,
        y: window.innerHeight / 2,
        zoom: 1,
      }
    );
  };

  const handleCreateBoard = (name: string) => {
    stopSpeaking();
    setPlayback(null);
    const newBoard = createBoard(name, gridStyle);
    const nextBoards = [...boards, newBoard];
    setBoards(nextBoards);
    setActiveBoardId(newBoard.id);
    setItems([]);
    setMessages([]);
    setPast([]);
    setFuture([]);
    setSelectedId(null);
    setCamera({
      x: window.innerWidth / 2,
      y: window.innerHeight / 2,
      zoom: 1,
    });
    saveBoardsState(nextBoards, newBoard.id);
    showToast(`Created "${name}".`);
  };

  const handleRenameBoard = (boardId: string, name: string) => {
    setBoards((prev) => {
      const updated = prev.map((b) => (b.id === boardId ? { ...b, name } : b));
      saveBoardsState(updated, activeBoardId);
      return updated;
    });
  };

  const handleDeleteBoard = (boardId: string) => {
    if (boards.length <= 1) return;
    const remaining = boards.filter((b) => b.id !== boardId);
    setBoards(remaining);
    if (boardId === activeBoardId) {
      const fallback = remaining[0];
      setActiveBoardId(fallback.id);
      setItems(fallback.items || []);
      setMessages(fallback.messages || []);
      setGridStyle(fallback.gridStyle || 'dots');
      setPlayback(null);
      setPast([]);
      setFuture([]);
      setSelectedId(null);
      saveBoardsState(remaining, fallback.id);
    } else {
      saveBoardsState(remaining, activeBoardId);
    }
    showToast('Board deleted.');
  };

  // Focus camera gently on the active guided lesson step
  const focusOnItem = useCallback(
    (item: CanvasItem | undefined, isTutorVisible: boolean) => {
      if (!item) return;
      const cam = computeFocusCamera(
        {
          x: item.x - 40,
          y: item.y - 30,
          width: item.width + 80,
          height: item.height + 110,
        },
        window.innerWidth,
        window.innerHeight,
        isTutorVisible
      );
      // Keep zoom comfortable so steps feel crisp and readable on desktop and mobile
      const minStepZoom = window.innerWidth < 640 ? 0.38 : 0.68;
      animateCameraTo({
        ...cam,
        zoom: Math.min(0.98, Math.max(minStepZoom, cam.zoom)),
      });
    },
    [animateCameraTo]
  );

  // Active lesson step side-effects: camera focus + optional Read Aloud + auto-advance
  const activeStepItemId = playback
    ? playback.itemIds[playback.currentStepIndex]
    : null;
  const activeStepItem = activeStepItemId
    ? items.find((i) => i.id === activeStepItemId)
    : undefined;

  useEffect(() => {
    if (autoAdvanceTimerRef.current) {
      window.clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }

    if (!playback || !activeStepItem) return;

    focusOnItem(activeStepItem, tutorOpen);
    const narration = activeStepItem.narration || '';
    const isLast = playback.currentStepIndex >= playback.itemIds.length - 1;

    const scheduleAdvance = (delayMs: number) => {
      if (!playback.autoPlay || isLast) return;
      autoAdvanceTimerRef.current = window.setTimeout(() => {
        setPlayback((curr) => {
          if (!curr || !curr.autoPlay) return curr;
          if (curr.currentStepIndex >= curr.itemIds.length - 1) {
            return { ...curr, autoPlay: false };
          }
          return { ...curr, currentStepIndex: curr.currentStepIndex + 1 };
        });
      }, delayMs);
    };

    if (readAloud && narration) {
      void speakText(narration, () => {
        scheduleAdvance(900);
      });
    } else {
      scheduleAdvance(3600);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playback?.lessonId, playback?.currentStepIndex, playback?.autoPlay, readAloud]);

  // Compute hidden IDs and spotlight ID for guided whiteboard reveal
  const { hiddenItemIds, spotlightItemId } = useMemo(() => {
    if (!playback) {
      return { hiddenItemIds: undefined, spotlightItemId: null };
    }
    const hidden = new Set<string>();
    playback.itemIds.forEach((id, idx) => {
      if (idx > playback.currentStepIndex) {
        hidden.add(id);
      }
    });
    return {
      hiddenItemIds: hidden,
      spotlightItemId: playback.itemIds[playback.currentStepIndex] || null,
    };
  }, [playback]);

  const commitItems = useCallback((updater: (prev: CanvasItem[]) => CanvasItem[]) => {
    setItems((prev) => {
      setPast((p) => [...p.slice(-29), prev]);
      setFuture([]);
      return updater(prev);
    });
  }, []);

  const handleUpdateItemLive = useCallback((id: string, patch: Partial<CanvasItem>) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? ({ ...item, ...patch } as CanvasItem) : item))
    );
  }, []);

  const handleDeleteItem = useCallback(
    (id: string) => {
      commitItems((prev) => prev.filter((item) => item.id !== id));
      setSelectedId((curr) => (curr === id ? null : curr));
    },
    [commitItems]
  );

  const handleUndo = useCallback(() => {
    setPast((p) => {
      if (p.length === 0) return p;
      const previous = p[p.length - 1];
      setFuture((f) => [items, ...f.slice(0, 29)]);
      setItems(previous);
      setSelectedId(null);
      return p.slice(0, -1);
    });
  }, [items]);

  const handleRedo = useCallback(() => {
    setFuture((f) => {
      if (f.length === 0) return f;
      const next = f[0];
      setPast((p) => [...p.slice(-29), items]);
      setItems(next);
      setSelectedId(null);
      return f.slice(1);
    });
  }, [items]);

  // Keyboard shortcuts for Undo / Redo / Escape
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === 'z') {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      }
      if (e.key === 'Escape') {
        setSelectedId(null);
        setMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo]);

  const getViewportCenterWorld = useCallback((): Point => {
    const rightReserve = tutorOpen && window.innerWidth >= 1024 ? 360 : 0;
    const sx = (window.innerWidth - rightReserve) / 2;
    const sy = window.innerHeight / 2;
    return {
      x: (sx - camera.x) / camera.zoom,
      y: (sy - camera.y) / camera.zoom,
    };
  }, [camera, tutorOpen]);

  const handleMenuSelect = (action: FloatingMenuAction) => {
    if (action === 'tutor') {
      setNotesOpen(false);
      setToolsOpen(false);
      setTutorOpen(true);
      setActiveTool('select');
    } else if (action === 'draw') {
      setNotesOpen(false);
      setToolsOpen(false);
      setDrawToolbarOpen(true);
      setActiveTool((curr) => (curr === 'select' || curr === 'hand' ? 'pen' : curr));
    } else if (action === 'notes') {
      setToolsOpen(false);
      setTutorOpen(false);
      setNotesOpen(true);
      setActiveTool('select');
    } else if (action === 'upload') {
      setNotesOpen(false);
      setToolsOpen(false);
      fileInputRef.current?.click();
    } else if (action === 'tools') {
      setNotesOpen(false);
      setTutorOpen(false);
      setToolsOpen(true);
    }
  };

  const launchGuidedLesson = useCallback(
    (lesson: LessonPlanResponse) => {
      const maxZ = items.reduce((m, it) => Math.max(m, it.zIndex), 10);
      const { lessonId, lessonTitle, items: newItems } = layoutLessonOnCanvas(
        lesson,
        items,
        maxZ
      );

      commitItems((prev) => [...prev, ...newItems]);

      // Close draw toolbar while stepping through guided lesson so controls stay clean
      setDrawToolbarOpen(false);
      setActiveTool('select');

      setPlayback({
        lessonId,
        title: lessonTitle,
        itemIds: newItems.map((i) => i.id),
        currentStepIndex: 0,
        autoPlay: true,
        mode: lesson.mode,
      });

      setMood('talking');
      window.setTimeout(() => {
        setMood(lesson.mood || 'happy');
      }, 2200);

      setMessages((prev) => [
        ...prev,
        {
          id: `msg-z-${Date.now()}`,
          role: 'zorbi',
          text: lesson.reply,
          timestamp: Date.now(),
          mode: lesson.mode,
          addedCount: newItems.length,
          stepSummary: lesson.stepSummary,
        },
      ]);
    },
    [commitItems, items]
  );

  const handleSendToTutor = useCallback(
    async (prompt: string, options?: { includeCanvas?: boolean }) => {
      const trimmed = prompt.trim();
      if (!trimmed) return;

      stopSpeaking();
      setTutorOpen(true);
      setNotesOpen(false);
      setToolsOpen(false);
      setActiveTool('select');

      const userMsg: TutorMessage = {
        id: `msg-u-${Date.now()}`,
        role: 'user',
        text: trimmed,
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, userMsg]);
      setTutorLoading(true);
      setMood('thinking');

      const currentAttachment = attachment;
      setAttachment(null);

      let canvasSnapshot: string | null = null;
      let canvasSummary = '';
      if (options?.includeCanvas && items.length > 0) {
        const cap = captureCanvasForTutor(items);
        canvasSnapshot = cap.snapshotDataUrl;
        canvasSummary = cap.summary;
      }

      let lesson: LessonPlanResponse;
      try {
        let res = await fetch('/api/tutor', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt: trimmed,
            history: messages.slice(-6).map((m) => ({ role: m.role, text: m.text })),
            attachment: currentAttachment,
            canvasSnapshot,
            canvasSummary,
          }),
        });

        // Auto-retry once on transient proxy/gateway hiccups
        if (!res.ok && (res.status === 502 || res.status === 503 || res.status === 504)) {
          await new Promise((r) => window.setTimeout(r, 700));
          res = await fetch('/api/tutor', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              prompt: trimmed,
              history: messages.slice(-6).map((m) => ({ role: m.role, text: m.text })),
              attachment: currentAttachment,
              canvasSnapshot,
              canvasSummary,
            }),
          });
        }

        if (res.ok) {
          lesson = await res.json();
          setApiConfigured(true);
        } else {
          const errData = await res.json().catch(() => ({}));
          if (errData?.error === 'API_NOT_CONFIGURED') {
            setApiConfigured(false);
            lesson = buildDemoLesson(trimmed);
          } else {
            setMood('encouraging');
            setTutorLoading(false);
            setMessages((prev) => [
              ...prev,
              {
                id: `msg-e-${Date.now()}`,
                role: 'zorbi',
                text:
                  errData?.message ||
                  `The AI service returned an error (HTTP ${res.status}). Please try again in a moment.`,
                timestamp: Date.now(),
              },
            ]);
            return;
          }
        }
      } catch (err) {
        setMood('encouraging');
        setTutorLoading(false);
        const detail = err instanceof Error ? err.message : '';
        setMessages((prev) => [
          ...prev,
          {
            id: `msg-e-${Date.now()}`,
            role: 'zorbi',
            text: detail
              ? `Could not reach the tutor server (${detail}). Please try sending your question again.`
              : 'Could not reach the tutor server just now. Please try sending your question again.',
            timestamp: Date.now(),
          },
        ]);
        return;
      }

      launchGuidedLesson(lesson);
      setTutorLoading(false);
    },
    [attachment, items, launchGuidedLesson, messages, stopSpeaking]
  );

  const handleReviewCanvas = useCallback(async () => {
    stopSpeaking();
    setTutorOpen(true);
    setNotesOpen(false);
    setToolsOpen(false);
    setActiveTool('select');

    const cap = captureCanvasForTutor(items);

    const userMsg: TutorMessage = {
      id: `msg-u-${Date.now()}`,
      role: 'user',
      text: 'Review my canvas drawings and notes.',
      timestamp: Date.now(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setTutorLoading(true);
    setMood('thinking');

    let lesson: LessonPlanResponse;
    try {
      let res = await fetch('/api/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt:
            'Carefully review my current canvas drawings, shapes, sticky notes, and text. Praise what is clear, spot any mistakes or missing pieces, and draw a helpful feedback & next-steps lesson right on my canvas.',
          history: messages.slice(-6).map((m) => ({ role: m.role, text: m.text })),
          canvasSnapshot: cap.snapshotDataUrl,
          canvasSummary: cap.summary,
        }),
      });

      if (!res.ok && (res.status === 502 || res.status === 503 || res.status === 504)) {
        await new Promise((r) => window.setTimeout(r, 700));
        res = await fetch('/api/tutor', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt:
              'Carefully review my current canvas drawings, shapes, sticky notes, and text. Praise what is clear, spot any mistakes or missing pieces, and draw a helpful feedback & next-steps lesson right on my canvas.',
            history: messages.slice(-6).map((m) => ({ role: m.role, text: m.text })),
            canvasSnapshot: cap.snapshotDataUrl,
            canvasSummary: cap.summary,
          }),
        });
      }

      if (res.ok) {
        lesson = await res.json();
        setApiConfigured(true);
      } else {
        const errData = await res.json().catch(() => ({}));
        if (errData?.error === 'API_NOT_CONFIGURED') {
          setApiConfigured(false);
          lesson = buildCanvasReviewDemoLesson(cap.stats, cap.summary);
        } else {
          setMood('encouraging');
          setTutorLoading(false);
          setMessages((prev) => [
            ...prev,
            {
              id: `msg-e-${Date.now()}`,
              role: 'zorbi',
              text:
                errData?.message ||
                `Could not review your canvas right now (HTTP ${res.status}). Please try again.`,
              timestamp: Date.now(),
            },
          ]);
          return;
        }
      }
    } catch (err) {
      setMood('encouraging');
      setTutorLoading(false);
      const detail = err instanceof Error ? err.message : '';
      setMessages((prev) => [
        ...prev,
        {
          id: `msg-e-${Date.now()}`,
          role: 'zorbi',
          text: detail
            ? `Could not reach the tutor server (${detail}). Please try again.`
            : 'Could not reach the tutor server to review your canvas right now. Please try again.',
          timestamp: Date.now(),
        },
      ]);
      return;
    }

    launchGuidedLesson(lesson);
    setTutorLoading(false);
  }, [items, launchGuidedLesson, messages, stopSpeaking]);

  const handlePracticeAnswer = useCallback(
    async (practice: PracticeItem, userAnswer: string) => {
      setMood('thinking');
      let result: {
        correct: boolean;
        feedback: string;
        hint?: string;
        mood: MascotMood;
      };

      if (apiConfigured) {
        try {
          const res = await fetch('/api/tutor/check', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              question: practice.question,
              userAnswer,
              correctAnswer: practice.correctAnswer,
              hint: practice.hint,
            }),
          });
          if (res.ok) {
            result = await res.json();
          } else {
            result = checkAnswerDemo(
              userAnswer,
              practice.correctAnswer,
              practice.hint,
              practice.explanation
            );
          }
        } catch {
          result = checkAnswerDemo(
            userAnswer,
            practice.correctAnswer,
            practice.hint,
            practice.explanation
          );
        }
      } else {
        result = checkAnswerDemo(
          userAnswer,
          practice.correctAnswer,
          practice.hint,
          practice.explanation
        );
      }

      const fullFeedback = result.correct
        ? result.feedback
        : result.hint
        ? `${result.feedback} Hint: ${result.hint}`
        : result.feedback;

      handleUpdateItemLive(practice.id, {
        userAnswer,
        status: result.correct ? 'correct' : 'incorrect',
        feedback: fullFeedback,
        showHint: result.correct ? practice.showHint : true,
      });

      setMood(result.correct ? 'celebrating' : 'encouraging');
      if (readAloud) {
        void speakText(fullFeedback);
      } else {
        window.setTimeout(() => setMood('happy'), 2400);
      }
    },
    [apiConfigured, handleUpdateItemLive, readAloud, speakText]
  );

  const handleAddSticky = (title: string, content: string, color: StickyColor) => {
    const center = getViewportCenterWorld();
    const id = `sticky-${Date.now()}`;
    commitItems((prev) => [
      ...prev,
      {
        id,
        type: 'sticky',
        x: center.x - 115 + (Math.random() - 0.5) * 40,
        y: center.y - 95 + (Math.random() - 0.5) * 40,
        width: 230,
        height: 190,
        zIndex: Date.now() % 100000,
        createdBy: 'user',
        createdAt: Date.now(),
        title: title || undefined,
        content,
        color,
      },
    ]);
    setSelectedId(id);
    setActiveTool('select');
  };

  const handleAddText = (content: string) => {
    const center = getViewportCenterWorld();
    const id = `text-${Date.now()}`;
    commitItems((prev) => [
      ...prev,
      {
        id,
        type: 'text',
        x: center.x - 110,
        y: center.y - 24,
        width: 260,
        height: 44,
        zIndex: Date.now() % 100000,
        createdBy: 'user',
        createdAt: Date.now(),
        content,
        color: '#0F172A',
        fontSize: 20,
      },
    ]);
    setSelectedId(id);
    setActiveTool('select');
  };

  const handleCreateNoteAt = (world: Point, type: 'text' | 'sticky') => {
    const id = `${type}-${Date.now()}`;
    if (type === 'sticky') {
      commitItems((prev) => [
        ...prev,
        {
          id,
          type: 'sticky',
          x: world.x - 110,
          y: world.y - 80,
          width: 220,
          height: 170,
          zIndex: Date.now() % 100000,
          createdBy: 'user',
          createdAt: Date.now(),
          title: 'Note',
          content: 'Double-click to edit…',
          color: 'sky',
        },
      ]);
    } else {
      commitItems((prev) => [
        ...prev,
        {
          id,
          type: 'text',
          x: world.x,
          y: world.y - 14,
          width: 240,
          height: 42,
          zIndex: Date.now() % 100000,
          createdBy: 'user',
          createdAt: Date.now(),
          content: 'Double-click to edit…',
          color: drawColor,
          fontSize: 18,
        },
      ]);
    }
    setSelectedId(id);
    setActiveTool('select');
  };

  const handleFileUpload = (file: File, attachToTutorOnly = false) => {
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    const isImage = file.type.startsWith('image/');

    if (!isPdf && !isImage) {
      showToast('Please upload an image (PNG, JPG, WebP) or a PDF file.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      if (attachToTutorOnly) {
        setAttachment({
          name: file.name,
          mimeType: file.type || (isPdf ? 'application/pdf' : 'image/png'),
          dataUrl,
          kind: isPdf ? 'pdf' : 'image',
        });
        showToast(`Attached ${file.name} to Zorbi.`);
        return;
      }

      const center = getViewportCenterWorld();
      const id = `upload-${Date.now()}`;
      if (isImage) {
        commitItems((prev) => [
          ...prev,
          {
            id,
            type: 'image',
            x: center.x - 190,
            y: center.y - 150,
            width: 380,
            height: 300,
            zIndex: Date.now() % 100000,
            createdBy: 'user',
            createdAt: Date.now(),
            src: dataUrl,
            name: file.name,
          },
        ]);
      } else {
        commitItems((prev) => [
          ...prev,
          {
            id,
            type: 'pdf',
            x: center.x - 210,
            y: center.y - 240,
            width: 420,
            height: 480,
            zIndex: Date.now() % 100000,
            createdBy: 'user',
            createdAt: Date.now(),
            src: dataUrl,
            name: file.name,
            sizeLabel: formatFileSize(file.size),
          },
        ]);
      }
      setSelectedId(id);
      setActiveTool('select');
      showToast(`Added ${file.name} to the canvas.`);
    };
    reader.readAsDataURL(file);
  };

  const handleFitView = () => {
    if (items.length === 0) {
      animateCameraTo({
        x: window.innerWidth / 2,
        y: window.innerHeight / 2,
        zoom: 1,
      });
      return;
    }
    const minX = Math.min(...items.map((i) => i.x));
    const minY = Math.min(...items.map((i) => i.y));
    const maxX = Math.max(...items.map((i) => i.x + i.width));
    const maxY = Math.max(...items.map((i) => i.y + i.height));
    const cam = computeFocusCamera(
      { x: minX, y: minY, width: maxX - minX, height: maxY - minY },
      window.innerWidth,
      window.innerHeight,
      tutorOpen
    );
    animateCameraTo(cam);
  };

  const handleStepZoom = (factor: number) => {
    const cam = cameraRef.current;
    const rightReserve = tutorOpen && window.innerWidth >= 1024 ? 360 : 0;
    const sx = (window.innerWidth - rightReserve) / 2;
    const sy = window.innerHeight / 2;
    const nextZoom = Math.min(4.0, Math.max(0.2, cam.zoom * factor));
    const worldX = (sx - cam.x) / cam.zoom;
    const worldY = (sy - cam.y) / cam.zoom;
    animateCameraTo({
      zoom: nextZoom,
      x: sx - worldX * nextZoom,
      y: sy - worldY * nextZoom,
    });
  };

  const handleResetZoom = () => {
    const center = getViewportCenterWorld();
    animateCameraTo({
      zoom: 1,
      x: window.innerWidth / 2 - center.x,
      y: window.innerHeight / 2 - center.y,
    });
  };

  const handleClearCanvas = () => {
    stopSpeaking();
    setPlayback(null);
    commitItems(() => []);
    setSelectedId(null);
    animateCameraTo({
      x: window.innerWidth / 2,
      y: window.innerHeight / 2,
      zoom: 1,
    });
    showToast('Canvas cleared.');
  };

  const handleExportSnapshot = () => {
    const blob = new Blob([JSON.stringify({ items, gridStyle }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `zorbi-board-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Workspace snapshot saved.');
  };

  const handleToggleReadAloud = () => {
    setReadAloud((prev) => {
      const next = !prev;
      if (!next) {
        stopSpeaking();
      } else {
        showToast(
          audioConfigured
            ? 'Read Aloud enabled (live voice).'
            : 'Read Aloud enabled (browser voice).'
        );
      }
      return next;
    });
  };

  const activePanel: FloatingMenuAction | null = tutorOpen
    ? 'tutor'
    : drawToolbarOpen
    ? 'draw'
    : notesOpen
    ? 'notes'
    : toolsOpen
    ? 'tools'
    : null;

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative h-dvh w-screen overflow-hidden bg-[#F8FAFE]">
        {/* Hidden file inputs */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,application/pdf"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFileUpload(file, false);
            e.target.value = '';
          }}
        />
        <input
          ref={attachInputRef}
          type="file"
          accept="image/*,application/pdf"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFileUpload(file, true);
            e.target.value = '';
          }}
        />

        {/* Full-screen Infinite Canvas */}
        <InfiniteCanvas
          items={items}
          camera={camera}
          onCameraChange={setCamera}
          gridStyle={gridStyle}
          activeTool={activeTool}
          drawColor={drawColor}
          strokeWidth={strokeWidth}
          selectedId={selectedId}
          hiddenItemIds={hiddenItemIds}
          spotlightItemId={spotlightItemId}
          onSelectId={setSelectedId}
          onCommitItems={commitItems}
          onUpdateItemLive={handleUpdateItemLive}
          onDeleteItem={handleDeleteItem}
          onPracticeAnswer={handlePracticeAnswer}
          onAskAboutAttachment={(att) => {
            setAttachment(att);
            setTutorOpen(true);
            showToast(`Ready to teach from ${att.name}`);
          }}
          onQuickPrompt={(p) => void handleSendToTutor(p)}
          onCreateNoteAt={handleCreateNoteAt}
        />

        {/* Minimal Wordmark + Multi-Board Switcher — Top Left */}
        <BoardSwitcher
          boards={boards}
          activeBoardId={activeBoardId}
          onSelectBoard={handleSelectBoard}
          onCreateBoard={handleCreateBoard}
          onRenameBoard={handleRenameBoard}
          onDeleteBoard={handleDeleteBoard}
        />

        {/* Subtle Floating Corner Zorbi Mascot (when tutor is closed) */}
        <AnimatePresence>
          {!tutorOpen && (
            <motion.button
              type="button"
              onClick={() => handleMenuSelect('tutor')}
              aria-label="Open Zorbi AI Tutor"
              initial={{ opacity: 0, scale: 0.7, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.65, x: 24 }}
              whileHover={{ scale: 1.07 }}
              whileTap={{ scale: 0.94 }}
              transition={{ type: 'spring', stiffness: 300, damping: 25 }}
              className={`group fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-[max(1rem,env(safe-area-inset-left))] sm:bottom-6 sm:left-7 z-20 flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50 rounded-full ${
                drawToolbarOpen || playback ? 'hidden sm:flex' : 'flex'
              }`}
            >
              <ZorbiMascot size={50} mood={mood} float={true} trackCursor={true} />
              <span className="hidden sm:inline-block zorbi-glass rounded-full px-3.5 py-1.5 text-[12.5px] font-medium text-slate-700 opacity-0 -translate-x-2 transition-all duration-200 group-hover:opacity-100 group-hover:translate-x-0 whitespace-nowrap">
                Ask Zorbi to teach
              </span>
            </motion.button>
          )}
        </AnimatePresence>

        {/* Whisper-quiet Zoom Controls */}
        <div
          className={`fixed bottom-[max(1rem,env(safe-area-inset-bottom))] sm:bottom-6 z-20 items-center transition-all duration-300 ${
            tutorOpen ? 'left-4 sm:left-7' : 'right-4 sm:right-6'
          } ${drawToolbarOpen || playback ? 'hidden lg:flex' : tutorOpen ? 'hidden sm:flex' : 'flex'}`}
        >
          <div className="zorbi-glass flex items-center gap-0.5 rounded-full p-1">
            <button
              type="button"
              onClick={() => handleStepZoom(0.8)}
              title="Zoom out"
              aria-label="Zoom out"
              className="flex h-7 w-7 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={handleFitView}
              title="Fit content to view"
              className="rounded-full px-2 py-1 font-mono-tech text-[11.5px] font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors min-w-[46px] text-center"
            >
              {Math.round(camera.zoom * 100)}%
            </button>
            <button
              type="button"
              onClick={() => handleStepZoom(1.25)}
              title="Zoom in"
              aria-label="Zoom in"
              className="flex h-7 w-7 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Guided Whiteboard Lesson Playback Bar */}
        <LessonPlaybackBar
          playback={drawToolbarOpen ? null : playback}
          narration={activeStepItem?.narration || ''}
          readAloud={readAloud}
          isSpeaking={isSpeaking}
          isLoadingAudio={isLoadingAudio}
          onToggleReadAloud={handleToggleReadAloud}
          onPrev={() => {
            stopSpeaking();
            setPlayback((curr) =>
              curr
                ? {
                    ...curr,
                    autoPlay: false,
                    currentStepIndex: Math.max(0, curr.currentStepIndex - 1),
                  }
                : null
            );
          }}
          onNext={() => {
            stopSpeaking();
            setPlayback((curr) =>
              curr
                ? {
                    ...curr,
                    autoPlay: false,
                    currentStepIndex: Math.min(
                      curr.itemIds.length - 1,
                      curr.currentStepIndex + 1
                    ),
                  }
                : null
            );
          }}
          onToggleAutoPlay={() => {
            setPlayback((curr) =>
              curr ? { ...curr, autoPlay: !curr.autoPlay } : null
            );
          }}
          onReplay={() => {
            stopSpeaking();
            setPlayback((curr) =>
              curr ? { ...curr, currentStepIndex: 0, autoPlay: true } : null
            );
          }}
          onShowAll={() => {
            stopSpeaking();
            setPlayback((curr) =>
              curr
                ? {
                    ...curr,
                    autoPlay: false,
                    currentStepIndex: curr.itemIds.length - 1,
                  }
                : null
            );
            handleFitView();
          }}
          onDismiss={() => {
            stopSpeaking();
            setPlayback(null);
            handleFitView();
          }}
        />

        {/* Floating Zorbi Action Button & Spring Menu */}
        <FloatingActionMenu
          open={menuOpen}
          onToggle={() => setMenuOpen((o) => !o)}
          onClose={() => setMenuOpen(false)}
          onSelect={handleMenuSelect}
          activePanel={activePanel}
        />

        {/* AI Tutor Panel */}
        <AiTutorPanel
          open={tutorOpen}
          onClose={() => {
            stopSpeaking();
            setTutorOpen(false);
          }}
          mood={mood}
          isLoading={tutorLoading}
          apiConfigured={apiConfigured}
          audioConfigured={audioConfigured}
          messages={messages}
          onSend={(p, opts) => void handleSendToTutor(p, opts)}
          onReviewCanvas={() => void handleReviewCanvas()}
          hasCanvasContent={items.length > 0}
          readAloud={readAloud}
          isSpeaking={isSpeaking}
          onToggleReadAloud={handleToggleReadAloud}
          onSpeakText={(t) => void speakText(t)}
          attachment={attachment}
          onAttachClick={() => attachInputRef.current?.click()}
          onClearAttachment={() => setAttachment(null)}
          onMoodChange={setMood}
        />

        {/* Compact Floating Drawing Toolbar */}
        <DrawingToolbar
          visible={drawToolbarOpen}
          activeTool={activeTool}
          onToolChange={setActiveTool}
          color={drawColor}
          onColorChange={setDrawColor}
          strokeWidth={strokeWidth}
          onStrokeWidthChange={setStrokeWidth}
          canUndo={past.length > 0}
          canRedo={future.length > 0}
          onUndo={handleUndo}
          onRedo={handleRedo}
          onClose={() => {
            setDrawToolbarOpen(false);
            setActiveTool('select');
          }}
        />

        {/* Notes Popover */}
        <NotesPopover
          visible={notesOpen}
          onClose={() => setNotesOpen(false)}
          onAddSticky={handleAddSticky}
          onAddText={handleAddText}
        />

        {/* Canvas Tools Popover */}
        <CanvasToolsPopover
          visible={toolsOpen}
          onClose={() => setToolsOpen(false)}
          gridStyle={gridStyle}
          onGridStyleChange={setGridStyle}
          canUndo={past.length > 0}
          canRedo={future.length > 0}
          onUndo={handleUndo}
          onRedo={handleRedo}
          onFitView={handleFitView}
          onResetZoom={handleResetZoom}
          onClearCanvas={handleClearCanvas}
          onExportJson={handleExportSnapshot}
          itemCount={items.length}
        />

        {/* Subtle Transient Toast */}
        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: -14, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95 }}
              className="zorbi-glass-strong fixed left-1/2 top-5 z-50 -translate-x-1/2 rounded-full px-4 py-2 text-[12.5px] font-medium text-slate-800 whitespace-nowrap"
            >
              {toast}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
