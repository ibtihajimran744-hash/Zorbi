import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUp,
  Mic,
  Square,
  Paperclip,
  X,
  Check,
  Sparkles,
  Loader2,
  Volume2,
  VolumeX,
  ScanEye,
} from 'lucide-react';
import {
  MascotMood,
  StudyAttachment,
  TutorMessage,
} from '../types/zorbi';
import { ZorbiMascot } from './ZorbiMascot';
import { STARTER_PROMPTS } from '../data/demoLessons';

interface AiTutorPanelProps {
  open: boolean;
  onClose: () => void;
  mood: MascotMood;
  isLoading: boolean;
  apiConfigured: boolean | null;
  audioConfigured?: boolean;
  messages: TutorMessage[];
  onSend: (prompt: string, options?: { includeCanvas?: boolean }) => void;
  onReviewCanvas: () => void;
  hasCanvasContent: boolean;
  readAloud: boolean;
  isSpeaking: boolean;
  onToggleReadAloud: () => void;
  onSpeakText: (text: string) => void;
  attachment: StudyAttachment | null;
  onAttachClick: () => void;
  onClearAttachment: () => void;
  onMoodChange: (mood: MascotMood) => void;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

export function AiTutorPanel({
  open,
  onClose,
  mood,
  isLoading,
  apiConfigured,
  audioConfigured = false,
  messages,
  onSend,
  onReviewCanvas,
  hasCanvasContent,
  readAloud,
  isSpeaking,
  onToggleReadAloud,
  onSpeakText,
  attachment,
  onAttachClick,
  onClearAttachment,
  onMoodChange,
}: AiTutorPanelProps) {
  const [input, setInput] = useState('');
  const [includeCanvas, setIncludeCanvas] = useState(false);
  const [listening, setListening] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const cancelRecordingRef = useRef(false);

  const encodeWavFromBuffer = (audioBuffer: AudioBuffer): Blob => {
    const targetRate = 16000;
    const channelCount = audioBuffer.numberOfChannels;
    const sourceRate = audioBuffer.sampleRate;
    const sourceLength = audioBuffer.length;

    // Mix down to mono
    const mono = new Float32Array(sourceLength);
    for (let ch = 0; ch < channelCount; ch++) {
      const data = audioBuffer.getChannelData(ch);
      for (let i = 0; i < sourceLength; i++) {
        mono[i] += data[i] / channelCount;
      }
    }

    // Resample linearly to 16kHz for compact, universally supported WAV
    const outLength = Math.max(1, Math.round((sourceLength * targetRate) / sourceRate));
    const samples = new Int16Array(outLength);
    const ratio = sourceRate / targetRate;
    for (let i = 0; i < outLength; i++) {
      const pos = i * ratio;
      const idx = Math.floor(pos);
      const frac = pos - idx;
      const s0 = mono[idx] ?? 0;
      const s1 = mono[Math.min(idx + 1, sourceLength - 1)] ?? s0;
      const sample = Math.max(-1, Math.min(1, s0 + (s1 - s0) * frac));
      samples[i] = sample < 0 ? sample * 0x8000 : sample * 0x7fff;
    }

    const wavBuffer = new ArrayBuffer(44 + samples.length * 2);
    const view = new DataView(wavBuffer);
    const writeStr = (offset: number, str: string) => {
      for (let i = 0; i < str.length; i++) {
        view.setUint8(offset + i, str.charCodeAt(i));
      }
    };

    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + samples.length * 2, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true); // PCM chunk size
    view.setUint16(20, 1, true); // Linear PCM
    view.setUint16(22, 1, true); // Mono
    view.setUint32(24, targetRate, true);
    view.setUint32(28, targetRate * 2, true); // Byte rate
    view.setUint16(32, 2, true); // Block align
    view.setUint16(34, 16, true); // Bits per sample
    writeStr(36, 'data');
    view.setUint32(40, samples.length * 2, true);

    let offset = 44;
    for (let i = 0; i < samples.length; i++, offset += 2) {
      view.setInt16(offset, samples[i], true);
    }

    return new Blob([wavBuffer], { type: 'audio/wav' });
  };

  const convertBlobToWav = async (
    blob: Blob
  ): Promise<{ wavBlob: Blob; durationSec: number } | null> => {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    const ctx = new AudioCtx();
    try {
      const arrayBuf = await blob.arrayBuffer();
      if (arrayBuf.byteLength < 100) return null;
      const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));
      return {
        wavBlob: encodeWavFromBuffer(decoded),
        durationSec: decoded.duration,
      };
    } catch {
      return null;
    } finally {
      try {
        await ctx.close();
      } catch {
        // ignore
      }
    }
  };

  const stopTracks = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading, open]);

  useEffect(() => {
    if (open) {
      // Avoid popping up the virtual keyboard unexpectedly on small touch screens
      if (window.innerWidth >= 640) {
        const t = window.setTimeout(() => inputRef.current?.focus(), 320);
        return () => window.clearTimeout(t);
      }
      return;
    } else {
      // Ensure mic turns off and discards partial audio when panel closes
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        cancelRecordingRef.current = true;
        mediaRecorderRef.current.stop();
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
      stopTracks();
      setListening(false);
      setTranscribing(false);
    }
  }, [open]);

  useEffect(() => {
    return () => {
      stopTracks();
    };
  }, []);

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isLoading || transcribing) return;
    setInput('');
    onSend(trimmed, { includeCanvas: includeCanvas && hasCanvasContent });
  };

  const startBrowserSpeechFallback = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setVoiceNote(
        'Voice transcription requires a live API key or a browser with built-in speech recognition.'
      );
      return false;
    }

    const rec = new SpeechRec();
    rec.lang = 'en-US';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript;
      if (transcript) {
        setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    rec.onerror = () => {
      setVoiceNote('Browser speech recognition was blocked. Please type your question.');
      setListening(false);
      onMoodChange('idle');
    };
    rec.onend = () => {
      setListening(false);
      onMoodChange('idle');
    };

    try {
      recognitionRef.current = rec;
      setListening(true);
      onMoodChange('listening');
      rec.start();
      return true;
    } catch {
      setListening(false);
      onMoodChange('idle');
      setVoiceNote('Microphone access was blocked in this browser.');
      return false;
    }
  };

  const transcribeAudioBlob = async (rawBlob: Blob, rawMimeType: string) => {
    setTranscribing(true);
    onMoodChange('thinking');
    try {
      // Transcode to standard 16kHz mono PCM WAV so every browser/device sends pristine audio
      const converted = await convertBlobToWav(rawBlob);
      if (converted && converted.durationSec < 0.25) {
        setVoiceNote('Recording was too short. Hold the mic on for at least a moment while speaking.');
        return;
      }

      const uploadBlob = converted ? converted.wavBlob : rawBlob;
      const uploadMime = converted ? 'audio/wav' : rawMimeType.split(';')[0].trim() || 'audio/webm';

      if (uploadBlob.size < 256) {
        setVoiceNote('No audio was captured. Please check your microphone and try again.');
        return;
      }

      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const result = String(reader.result || '');
          const comma = result.indexOf(',');
          resolve(comma >= 0 ? result.slice(comma + 1) : result);
        };
        reader.onerror = () => reject(new Error('Failed to read audio'));
        reader.readAsDataURL(uploadBlob);
      });

      if (!base64 || base64.length < 200) {
        setVoiceNote('No audio was captured. Please try speaking again.');
        return;
      }

      const res = await fetch('/api/tutor/transcribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: base64, mimeType: uploadMime }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        if (err?.error === 'API_NOT_CONFIGURED') {
          setVoiceNote(
            'Live audio transcription is off. Please type your question or enable built-in browser speech.'
          );
        } else {
          setVoiceNote(
            err?.message || 'Could not transcribe that clip. Please try again.'
          );
        }
        return;
      }

      const data = await res.json();
      const text = typeof data?.transcript === 'string' ? data.transcript.trim() : '';
      if (!text) {
        setVoiceNote('No speech was detected. Try speaking closer to your microphone.');
        return;
      }
      setInput((prev) => (prev ? `${prev} ${text}` : text));
      inputRef.current?.focus();
    } catch {
      setVoiceNote('Network error while transcribing audio. Please try again.');
    } finally {
      setTranscribing(false);
      onMoodChange('idle');
    }
  };

  const toggleVoice = async () => {
    setVoiceNote(null);
    if (transcribing) return;

    // Stop active MediaRecorder recording
    if (listening && mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      setListening(false);
      return;
    }

    // Stop active Web Speech fallback
    if (listening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      setListening(false);
      onMoodChange('idle');
      return;
    }

    // If live audio transcription isn't configured on the server, try browser SpeechRecognition directly
    if (!audioConfigured) {
      startBrowserSpeechFallback();
      return;
    }

    // Preferred path: MediaRecorder -> /api/tutor/transcribe
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      startBrowserSpeechFallback();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const preferredTypes = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
        'audio/ogg;codecs=opus',
        'audio/ogg',
      ];
      const chosenType = preferredTypes.find((t) => MediaRecorder.isTypeSupported(t)) || '';
      const recorder = chosenType
        ? new MediaRecorder(stream, { mimeType: chosenType })
        : new MediaRecorder(stream);

      audioChunksRef.current = [];
      cancelRecordingRef.current = false;
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };
      recorder.onstop = () => {
        const wasCancelled = cancelRecordingRef.current;
        cancelRecordingRef.current = false;
        const mimeType = recorder.mimeType || chosenType || 'audio/webm';
        const blob = new Blob(audioChunksRef.current, { type: mimeType });
        audioChunksRef.current = [];
        stopTracks();
        setListening(false);
        setRecordSeconds(0);
        if (wasCancelled) {
          onMoodChange('idle');
          return;
        }
        if (blob.size < 400) {
          setVoiceNote('Recording was too short. Tap the mic and speak clearly.');
          onMoodChange('idle');
          return;
        }
        void transcribeAudioBlob(blob, mimeType);
      };

      mediaRecorderRef.current = recorder;
      recorder.start(250);
      setRecordSeconds(0);
      setListening(true);
      onMoodChange('listening');
      timerRef.current = window.setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } catch (err: unknown) {
      stopTracks();
      setListening(false);
      onMoodChange('idle');
      const name = (err as { name?: string })?.name || '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setVoiceNote('Microphone permission was denied. Allow mic access in your browser bar and try again.');
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setVoiceNote('No microphone was found on this device.');
      } else {
        // Fallback to Web Speech API if available
        const started = startBrowserSpeechFallback();
        if (!started) {
          setVoiceNote('Could not access your microphone. Please check browser permissions.');
        }
      }
    }
  };

  const moodLabel =
    mood === 'thinking'
      ? 'Drawing on canvas…'
      : mood === 'talking'
      ? 'Teaching'
      : mood === 'celebrating'
      ? 'Great answer!'
      : mood === 'listening'
      ? 'Listening…'
      : mood === 'encouraging'
      ? 'Right here to help'
      : 'Ready to teach';

  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          initial={{ opacity: 0, y: 40, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 32, scale: 0.98 }}
          transition={{ type: 'spring', stiffness: 280, damping: 28, mass: 0.85 }}
          aria-label="Zorbi AI Tutor"
          className="fixed bottom-0 left-0 right-0 max-h-[68dvh] sm:max-h-none sm:left-auto sm:bottom-6 sm:right-6 sm:top-24 z-30 flex sm:w-[356px] flex-col pointer-events-none"
        >
          {/* Expressive Mascot Companion floating beside the panel header */}
          <motion.div
            initial={{ y: 16, scale: 0.86, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: 10, scale: 0.86, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25, delay: 0.05 }}
            className="mb-1.5 sm:mb-2 flex items-center justify-between px-3 sm:px-1 pointer-events-auto"
          >
            <div className="flex items-center gap-2.5 sm:gap-3">
              <div className="relative">
                <ZorbiMascot size={48} mood={mood} float={true} trackCursor={true} />
              </div>
              <div className="zorbi-glass rounded-2xl px-3.5 py-2">
                <div className="flex items-center gap-2">
                  <span className="font-display text-[14.5px] font-semibold text-slate-900">
                    Zorbi
                  </span>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <span className="text-[11.5px] font-medium text-blue-600">
                    {apiConfigured === true
                      ? 'Live AI'
                      : apiConfigured === false
                      ? 'Demo Mode'
                      : 'Checking…'}
                  </span>
                </div>
                <p className="text-[12px] text-slate-500 leading-tight mt-0.5">
                  {moodLabel}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onToggleReadAloud}
                title={readAloud ? 'Mute Read Aloud' : 'Enable Read Aloud voice'}
                aria-label={readAloud ? 'Mute Read Aloud' : 'Enable Read Aloud'}
                className={`zorbi-glass flex h-9 w-9 items-center justify-center rounded-xl transition-colors ${
                  readAloud
                    ? 'text-blue-600 ring-1 ring-blue-300/70'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {readAloud ? (
                  <Volume2 className={`h-4 w-4 ${isSpeaking ? 'text-blue-600' : ''}`} />
                ) : (
                  <VolumeX className="h-4 w-4" />
                )}
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close AI Tutor"
                className="zorbi-glass flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 transition-colors hover:text-slate-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </motion.div>

          {/* Compact conversational companion card */}
          <div className="zorbi-glass-strong flex min-h-0 flex-1 flex-col rounded-t-3xl sm:rounded-3xl overflow-hidden pointer-events-auto">
            {/* Subtle bottom-sheet handle on mobile */}
            <div className="flex justify-center pt-2 pb-1 sm:hidden">
              <span className="h-1 w-9 rounded-full bg-slate-300/80" aria-hidden="true" />
            </div>
            {apiConfigured === false && (
              <div className="border-b border-blue-100/80 bg-blue-50/70 px-4 py-2 text-[11.5px] text-blue-800 leading-snug">
                Running in <strong className="font-semibold">Demo Mode</strong> — sample interactive lessons render directly on the canvas because no live API key is configured.
              </div>
            )}

            {/* Conversation Stream */}
            <div
              ref={scrollRef}
              className="zorbi-scroll flex-1 space-y-3 overflow-y-auto px-4 py-4"
            >
              {messages.length === 0 && (
                <div className="space-y-3">
                  <p className="text-[13.5px] leading-relaxed text-slate-600">
                    Ask me anything and I&apos;ll write the notes, draw the diagram, render the math, and add a quick practice check right on your canvas.
                  </p>
                  <div className="space-y-1.5 pt-1">
                    <p className="text-[11.5px] font-medium text-slate-400">
                      Try a lesson
                    </p>
                    {STARTER_PROMPTS.slice(0, 4).map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => onSend(prompt)}
                        className="group flex w-full items-center justify-between rounded-xl border border-slate-200/75 bg-white/80 px-3 py-2 text-left text-[13px] font-medium text-slate-700 transition-all hover:border-blue-300 hover:bg-blue-50/60 hover:text-blue-700"
                      >
                        <span className="truncate">{prompt}</span>
                        <Sparkles className="h-3.5 w-3.5 shrink-0 text-blue-400 opacity-70 transition-opacity group-hover:opacity-100" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((msg) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22 }}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {msg.role === 'user' ? (
                    <div className="max-w-[85%] rounded-2xl rounded-br-md bg-blue-500 px-3.5 py-2.5 text-[13px] leading-relaxed text-white shadow-sm">
                      {msg.text}
                    </div>
                  ) : (
                    <div className="max-w-[94%] space-y-1.5">
                      <div className="rounded-2xl rounded-tl-md bg-slate-50/90 border border-slate-200/70 px-3.5 py-2.5 text-[13px] leading-relaxed text-slate-700">
                        {msg.text}
                        {msg.stepSummary && msg.stepSummary.length > 0 && (
                          <div className="mt-2.5 space-y-1 border-t border-slate-200/70 pt-2">
                            {msg.stepSummary.map((step, i) => (
                              <div
                                key={`${msg.id}-step-${i}`}
                                className="flex items-center gap-1.5 text-[11.5px] text-slate-500"
                              >
                                <Check className="h-3 w-3 shrink-0 text-blue-500" />
                                <span>{step}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                      {msg.mode && (
                        <div className="flex items-center justify-between gap-2 px-1 text-[11px] text-slate-400">
                          <span>
                            {msg.mode === 'live' ? 'Live AI lesson' : 'Demo lesson'}
                            {msg.addedCount ? ` · ${msg.addedCount} steps` : ''}
                          </span>
                          <button
                            type="button"
                            onClick={() => onSpeakText(msg.text)}
                            className="flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] text-slate-400 hover:bg-slate-100 hover:text-blue-600 transition-colors"
                            aria-label="Read message aloud"
                          >
                            <Volume2 className="h-3 w-3" />
                            <span>Listen</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </motion.div>
              ))}

              {isLoading && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-center gap-2.5 rounded-2xl bg-blue-50/70 border border-blue-100 px-3.5 py-2.5 text-[12.5px] text-blue-700"
                >
                  <div className="flex items-center gap-1">
                    {[0, 1, 2].map((d) => (
                      <motion.span
                        key={d}
                        className="h-1.5 w-1.5 rounded-full bg-blue-500"
                        animate={{ y: [0, -4, 0], opacity: [0.45, 1, 0.45] }}
                        transition={{
                          duration: 0.9,
                          repeat: Infinity,
                          delay: d * 0.16,
                        }}
                      />
                    ))}
                  </div>
                  <span>Sketching your lesson on the canvas…</span>
                </motion.div>
              )}
            </div>

            {/* Attached material preview */}
            <AnimatePresence>
              {attachment && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="border-t border-slate-100 bg-blue-50/50 px-3.5 py-2"
                >
                  <div className="flex items-center justify-between gap-2 text-[12px] text-blue-800">
                    <span className="truncate font-medium">
                      Attached: {attachment.name}
                    </span>
                    <button
                      type="button"
                      onClick={onClearAttachment}
                      className="shrink-0 rounded-md p-0.5 text-blue-500 hover:bg-blue-100"
                      aria-label="Remove attachment"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {listening && (
              <div className="flex items-center justify-between px-4 py-2 text-[12px] text-rose-700 bg-rose-50/90 border-t border-rose-100">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-rose-500 animate-pulse" />
                  <span className="font-medium">Listening…</span>
                </div>
                <span className="font-mono-tech text-[11.5px]">
                  {Math.floor(recordSeconds / 60)}:{String(recordSeconds % 60).padStart(2, '0')} · tap stop
                </span>
              </div>
            )}

            {transcribing && (
              <div className="flex items-center gap-2 px-4 py-2 text-[12px] text-blue-700 bg-blue-50/90 border-t border-blue-100">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Transcribing your voice…</span>
              </div>
            )}

            {voiceNote && (
              <div className="px-4 py-1.5 text-[11.5px] text-amber-800 bg-amber-50/95 border-t border-amber-100 leading-snug">
                {voiceNote}
              </div>
            )}

            {/* Quick canvas review strip */}
            {hasCanvasContent && (
              <div className="flex items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-3 py-1.5">
                <button
                  type="button"
                  onClick={() => setIncludeCanvas((v) => !v)}
                  className={`flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11.5px] font-medium transition-colors ${
                    includeCanvas
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
                  }`}
                >
                  <ScanEye className="h-3.5 w-3.5" />
                  <span>{includeCanvas ? 'Sending canvas view' : 'Include canvas'}</span>
                </button>
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={onReviewCanvas}
                  className="rounded-lg px-2.5 py-1 text-[11.5px] font-semibold text-blue-600 hover:bg-blue-50 disabled:opacity-40 transition-colors"
                >
                  Review my canvas
                </button>
              </div>
            )}

            {/* Input composer */}
            <form
              onSubmit={handleSubmit}
              className="border-t border-slate-200/70 bg-white/85 px-3 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:p-3"
            >
              <div className="flex items-end gap-1.5 rounded-2xl border border-slate-200/90 bg-slate-50/60 p-1.5 focus-within:border-blue-400 focus-within:bg-white focus-within:ring-2 focus-within:ring-blue-500/15 transition-all">
                <button
                  type="button"
                  onClick={onAttachClick}
                  title="Attach study material"
                  aria-label="Attach study material"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
                >
                  <Paperclip className="h-4 w-4" />
                </button>
                <textarea
                  ref={inputRef}
                  rows={1}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSubmit();
                    }
                  }}
                  placeholder={listening ? 'Speak your question…' : 'Ask Zorbi to teach a concept…'}
                  className="max-h-24 min-h-[32px] flex-1 resize-none bg-transparent py-1.5 text-[13px] leading-snug text-slate-800 placeholder:text-slate-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => void toggleVoice()}
                  disabled={transcribing}
                  title={listening ? 'Stop recording' : 'Voice input'}
                  aria-label={listening ? 'Stop voice recording' : 'Start voice input'}
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-colors disabled:opacity-50 ${
                    listening
                      ? 'bg-rose-500 text-white hover:bg-rose-600'
                      : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
                  }`}
                >
                  {transcribing ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : listening ? (
                    <Square className="h-3.5 w-3.5 fill-current" />
                  ) : (
                    <Mic className="h-4 w-4" />
                  )}
                </button>
                <button
                  type="submit"
                  disabled={!input.trim() || isLoading || transcribing}
                  aria-label="Send message"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-500 text-white transition-all hover:bg-blue-600 disabled:bg-slate-200 disabled:text-slate-400"
                >
                  <ArrowUp className="h-4 w-4" strokeWidth={2.2} />
                </button>
              </div>
            </form>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
