import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const OPENROUTER_ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions';
const OPENROUTER_PRIMARY_MODEL =
  process.env.OPENROUTER_MODEL?.trim() || 'google/gemini-2.5-flash-lite';
const OPENROUTER_FALLBACK_MODEL = 'openai/gpt-4o-mini';

function getOpenRouterApiKey(): string | null {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_OPENROUTER_API_KEY') {
    return null;
  }
  return apiKey;
}

function hasConfiguredGeminiKey(): boolean {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  return Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY');
}

let cachedAudioGeminiClient: GoogleGenAI | null = null;
let cachedAudioGeminiKey: string | null = null;

function getAudioGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  if (cachedAudioGeminiClient && cachedAudioGeminiKey === apiKey) {
    return cachedAudioGeminiClient;
  }
  // Audio transcription and TTS require v1beta (SDK 3.0+ defaults to v1).
  cachedAudioGeminiKey = apiKey;
  cachedAudioGeminiClient = new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
  return cachedAudioGeminiClient;
}

function detectAudioMimeFromBytes(buf: Buffer, fallbackMime: string): string {
  if (buf.length >= 12) {
    const ascii0_4 = buf.subarray(0, 4).toString('ascii');
    const ascii4_8 = buf.subarray(4, 8).toString('ascii');
    const ascii8_12 = buf.subarray(8, 12).toString('ascii');
    if (ascii0_4 === 'RIFF' && ascii8_12 === 'WAVE') return 'audio/wav';
    if (ascii0_4 === 'OggS') return 'audio/ogg';
    if (ascii0_4 === 'fLaC') return 'audio/flac';
    if (ascii4_8 === 'ftyp') return 'audio/mp4';
    if (buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3) {
      return 'audio/webm';
    }
    if (ascii0_4.startsWith('ID3') || (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0)) {
      return 'audio/mp3';
    }
  }
  return fallbackMime;
}

function extractJsonObject(raw: string): Record<string, unknown> {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  try {
    return JSON.parse(candidate) as Record<string, unknown>;
  } catch {
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start >= 0 && end > start) {
      return JSON.parse(candidate.slice(start, end + 1)) as Record<string, unknown>;
    }
    throw new Error('Could not parse JSON from model output.');
  }
}

type OpenRouterContentPart =
  | { type: 'text'; text: string }
  | { type: 'image_url'; image_url: { url: string } };

async function requestOpenRouterCompletion(
  apiKey: string,
  model: string,
  systemPrompt: string,
  userContent: string | OpenRouterContentPart[]
): Promise<globalThis.Response> {
  const referer = process.env.APP_URL?.trim() || 'http://localhost:3000';
  return fetch(OPENROUTER_ENDPOINT, {
    method: 'POST',
    signal: AbortSignal.timeout(30000),
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': referer,
      'X-Title': 'Zorbi Learning Canvas',
    },
    body: JSON.stringify({
      model,
      temperature: 0.4,
      max_tokens: 3000,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userContent },
      ],
    }),
  });
}

async function callOpenRouterJson(options: {
  system: string;
  userContent: string | OpenRouterContentPart[];
}): Promise<{ data: Record<string, unknown>; model: string }> {
  const apiKey = getOpenRouterApiKey();
  if (!apiKey) {
    const err = new Error('No OPENROUTER_API_KEY configured on the server.') as Error & {
      code?: string;
      status?: number;
    };
    err.code = 'API_NOT_CONFIGURED';
    err.status = 503;
    throw err;
  }

  const modelsToTry =
    OPENROUTER_PRIMARY_MODEL === OPENROUTER_FALLBACK_MODEL
      ? [OPENROUTER_PRIMARY_MODEL]
      : [OPENROUTER_PRIMARY_MODEL, OPENROUTER_FALLBACK_MODEL];

  let lastStatus = 500;
  let lastMessage = 'OpenRouter request failed.';

  for (let i = 0; i < modelsToTry.length; i++) {
    const model = modelsToTry[i];
    const response = await requestOpenRouterCompletion(
      apiKey,
      model,
      options.system,
      options.userContent
    );

    if (response.ok) {
      const payload = (await response.json()) as {
        choices?: Array<{ message?: { content?: string | Array<{ text?: string }> } }>;
      };
      const rawContent = payload?.choices?.[0]?.message?.content;
      const text =
        typeof rawContent === 'string'
          ? rawContent
          : Array.isArray(rawContent)
          ? rawContent.map((part) => part?.text || '').join('')
          : '';
      if (!text.trim()) {
        lastStatus = 502;
        lastMessage = 'The tutor returned an empty lesson.';
        continue;
      }
      try {
        return { data: extractJsonObject(text), model };
      } catch {
        lastStatus = 502;
        lastMessage = 'The tutor returned an invalid lesson format.';
        continue;
      }
    }

    lastStatus = response.status;
    const errBody = (await response.json().catch(() => ({}))) as {
      error?: { message?: string };
    };
    lastMessage = errBody?.error?.message || `OpenRouter error (${response.status}).`;

    // Retry once on fallback model for model-unavailable / transient upstream errors
    const shouldFallback =
      i === 0 &&
      modelsToTry.length > 1 &&
      (response.status === 404 || response.status === 400 || response.status >= 500 || response.status === 429);
    if (!shouldFallback) {
      break;
    }
    console.warn(`OpenRouter model ${model} returned ${response.status}; trying fallback ${OPENROUTER_FALLBACK_MODEL}`);
  }

  const err = new Error(lastMessage) as Error & { status?: number };
  err.status = lastStatus;
  throw err;
}

const LESSON_SYSTEM_INSTRUCTION = `You are Zorbi, a warm, brilliant, calm AI tutor inside an infinite digital learning canvas.
Students learn directly ON the canvas—NOT in long chat messages.
Return ONLY a valid JSON object (no markdown fences, no extra prose) that places a beautiful, well-paced visual lesson onto the canvas.

Exact JSON structure:
{
  "reply": "1 to 2 friendly, encouraging sentences. Do NOT dump the full explanation here; put teaching in elements.",
  "mood": "happy" | "thinking" | "talking" | "celebrating" | "encouraging",
  "stepSummary": ["short bullet 1", "short bullet 2", "short bullet 3"],
  "elements": [
    // Build 5 to 6 elements in logical teaching order. Every element MUST have "kind" and a warm 1-sentence "narration" string spoken aloud as that step appears.
    // 1. Header:
    { "kind": "lesson-header", "narration": "...", "kicker": "Subject · Topic", "title": "Short Title", "subtitle": "1 crisp sentence", "topic": "Concept" },
    // 2. Definition:
    { "kind": "definition", "narration": "...", "stepNumber": 1, "heading": "Core Idea", "body": "Clear explanation", "highlights": ["key term 1", "key term 2"], "accent": "blue" | "emerald" | "amber" | "violet" },
    // 3. Diagram (use preset "photosynthesis", "pythagorean", "water-cycle", "bohr-atom", or "newton-law" ONLY when it matches directly; otherwise use "custom-flow" with 3-5 nodes & directed edges):
    { "kind": "diagram", "narration": "...", "preset": "custom-flow", "title": "Diagram Title", "caption": "Short caption", "customFlow": { "title": "Flow Title", "layout": "horizontal" | "cycle" | "vertical", "nodes": [{ "id": "n1", "label": "Short Label", "sublabel": "Brief detail", "color": "blue" | "emerald" | "amber" | "violet" | "slate" | "rose" }], "edges": [{ "from": "n1", "to": "n2", "label": "short" }] } },
    // 4. Math / Formula (valid LaTeX with NO surrounding $$ delimiters):
    { "kind": "math", "narration": "...", "label": "Key Formula", "latex": "F = m \\cdot a", "explanation": "Brief explanation" },
    // 5. Key takeaways:
    { "kind": "highlight", "narration": "...", "label": "Key Takeaways", "points": ["Point 1", "Point 2", "Point 3"] },
    // 6. Practice check (always end with ONE question, 4 short options, exact match in correctAnswer):
    { "kind": "practice", "narration": "...", "question": "Question text?", "options": ["A", "B", "C", "D"], "correctAnswer": "A", "hint": "Helpful nudge", "explanation": "Concise why" }
  ]
}

Guidelines:
- When a student shares a canvas snapshot image or notes summary, carefully inspect their actual drawings, sticky notes, text, or equations—praise what is right, gently point out any gaps or mistakes, and draw helpful clarifying visuals on the canvas.
- Keep all copy crisp, accurate, student-friendly, and free of markdown asterisks or code blocks.`;

const CHECK_SYSTEM_INSTRUCTION = `You are Zorbi, a warm and encouraging AI tutor checking a student answer.
Return ONLY a valid JSON object (no markdown fences) matching:
{
  "correct": true | false,
  "feedback": "Concise, helpful feedback in 1-2 sentences.",
  "hint": "Optional gentle nudge if incorrect.",
  "mood": "celebrating" | "encouraging" | "happy"
}`;

function sanitizeImageDataUrl(dataUrl: string): string | null {
  const match = dataUrl.match(/^data:(image\/(?:png|jpeg|webp|gif));base64,[A-Za-z0-9+/=]+$/);
  return match ? dataUrl : null;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/tutor/status', (_req: Request, res: Response) => {
    res.json({
      configured: Boolean(getOpenRouterApiKey()),
      provider: 'openrouter',
      model: OPENROUTER_PRIMARY_MODEL,
      audioConfigured: hasConfiguredGeminiKey(),
    });
  });

  app.post('/api/tutor', async (req: Request, res: Response) => {
    try {
      const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
      if (!prompt) {
        res.status(400).json({ error: 'Please enter a topic or question.' });
        return;
      }

      if (!getOpenRouterApiKey()) {
        res.status(503).json({
          error: 'API_NOT_CONFIGURED',
          message: 'No OPENROUTER_API_KEY configured on the server.',
        });
        return;
      }

      const history = Array.isArray(req.body?.history) ? req.body.history.slice(-6) : [];
      const historyContext = history
        .map((m: { role?: string; text?: string }) =>
          `${m.role === 'user' ? 'Student' : 'Zorbi'}: ${String(m.text || '').slice(0, 300)}`
        )
        .join('\n');

      const composedPrompt = historyContext
        ? `Recent lesson context:\n${historyContext}\n\nStudent's new request:\n${prompt}`
        : `Student's request:\n${prompt}`;

      const attachment = req.body?.attachment;
      const canvasSnapshot =
        typeof req.body?.canvasSnapshot === 'string' ? req.body.canvasSnapshot : null;
      const canvasSummary =
        typeof req.body?.canvasSummary === 'string' ? req.body.canvasSummary.trim().slice(0, 2500) : '';

      const imageUrls: string[] = [];

      if (canvasSnapshot) {
        const safeCanvas = sanitizeImageDataUrl(canvasSnapshot);
        if (safeCanvas) imageUrls.push(safeCanvas);
      }

      let attachedPdfNote = '';
      if (attachment && typeof attachment.dataUrl === 'string') {
        const safeImg = sanitizeImageDataUrl(attachment.dataUrl);
        if (safeImg) {
          imageUrls.push(safeImg);
        } else if (attachment.dataUrl.startsWith('data:application/pdf;base64,')) {
          attachedPdfNote = `\n\n(The student attached a PDF named "${String(attachment.name || 'study-material.pdf').slice(0, 120)}". Build a helpful visual lesson on this topic and reference their material.)`;
        }
      }

      let finalText = composedPrompt + attachedPdfNote;
      if (canvasSummary) {
        finalText += `\n\nText & notes currently on the student's canvas:\n${canvasSummary}`;
      }
      if (attachment && typeof attachment.name === 'string' && !attachedPdfNote) {
        finalText += `\n\n(Use the attached image "${String(attachment.name).slice(0, 120)}" to guide the canvas lesson.)`;
      }

      const userContent: string | OpenRouterContentPart[] =
        imageUrls.length > 0
          ? [
              { type: 'text', text: finalText },
              ...imageUrls.map((url) => ({
                type: 'image_url' as const,
                image_url: { url },
              })),
            ]
          : finalText;

      const { data, model } = await callOpenRouterJson({
        system: LESSON_SYSTEM_INSTRUCTION,
        userContent,
      });

      res.json({
        ...data,
        mode: 'live',
        model,
      });
    } catch (error: unknown) {
      const errObj = error as { code?: string; status?: number; message?: string };
      if (errObj?.code === 'API_NOT_CONFIGURED') {
        res.status(503).json({
          error: 'API_NOT_CONFIGURED',
          message: errObj.message,
        });
        return;
      }
      console.error('Zorbi /api/tutor error:', errObj?.message || error);
      const status =
        errObj?.status && errObj.status >= 400 && errObj.status < 600
          ? errObj.status
          : 500;
      const detail = typeof errObj?.message === 'string' && errObj.message.trim()
        ? errObj.message.trim().slice(0, 180)
        : '';
      res.status(status).json({
        error: 'UPSTREAM_ERROR',
        status,
        message: detail
          ? `AI request failed (${status}): ${detail}`
          : `Unable to generate a live lesson right now (error ${status}). Please try again in a moment.`,
      });
    }
  });

  app.post('/api/tutor/check', async (req: Request, res: Response) => {
    try {
      const question = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
      const userAnswer = typeof req.body?.userAnswer === 'string' ? req.body.userAnswer.trim() : '';
      const correctAnswer = typeof req.body?.correctAnswer === 'string' ? req.body.correctAnswer.trim() : '';
      const hint = typeof req.body?.hint === 'string' ? req.body.hint.trim() : '';

      if (!question || !userAnswer) {
        res.status(400).json({ error: 'Question and answer are required.' });
        return;
      }

      if (!getOpenRouterApiKey()) {
        res.status(503).json({
          error: 'API_NOT_CONFIGURED',
          message: 'No OPENROUTER_API_KEY configured on the server.',
        });
        return;
      }

      const { data } = await callOpenRouterJson({
        system: CHECK_SYSTEM_INSTRUCTION,
        userContent: `Question: ${question}\nExpected answer: ${correctAnswer}\nStudent answer: ${userAnswer}\nHelpful hint: ${hint}`,
      });

      res.json({
        ...data,
        mode: 'live',
      });
    } catch (error: unknown) {
      const errObj = error as { message?: string };
      console.error('Zorbi /api/tutor/check error:', errObj?.message || error);
      res.status(500).json({
        error: 'UPSTREAM_ERROR',
        message: 'Could not verify answer with live AI.',
      });
    }
  });

  app.post('/api/tutor/transcribe', async (req: Request, res: Response) => {
    try {
      const rawDataInput = typeof req.body?.data === 'string' ? req.body.data.trim() : '';
      const rawMime = typeof req.body?.mimeType === 'string' ? req.body.mimeType.trim() : 'audio/wav';

      // Strip accidental data URL prefix if client sends one
      const dataUrlMatch = rawDataInput.match(/^data:([^;]+);base64,(.+)$/s);
      const audioData = (dataUrlMatch ? dataUrlMatch[2] : rawDataInput).replace(/\s+/g, '');

      if (!audioData) {
        res.status(400).json({ error: 'AUDIO_REQUIRED', message: 'No audio recording was received.' });
        return;
      }

      const audioBuffer = Buffer.from(audioData, 'base64');
      if (audioBuffer.length < 200) {
        res.status(400).json({
          error: 'AUDIO_TOO_SHORT',
          message: 'That recording was too short or empty. Please hold the mic on briefly while speaking.',
        });
        return;
      }

      const audioClient = getAudioGeminiClient();
      if (!audioClient) {
        res.status(503).json({
          error: 'API_NOT_CONFIGURED',
          message: 'No GEMINI_API_KEY configured on the server.',
        });
        return;
      }

      // Strip codecs parameter (e.g., "audio/webm;codecs=opus" -> "audio/webm")
      const headerMime = (dataUrlMatch ? dataUrlMatch[1] : rawMime).split(';')[0].trim().toLowerCase() || 'audio/wav';
      const allowedAudio = [
        'audio/webm',
        'audio/mp4',
        'audio/ogg',
        'audio/wav',
        'audio/flac',
        'audio/mp3',
        'audio/mpeg',
        'audio/aac',
        'audio/x-m4a',
      ];
      const normalizedFallback = allowedAudio.includes(headerMime) ? headerMime : 'audio/wav';
      const safeMime = detectAudioMimeFromBytes(audioBuffer, normalizedFallback);

      const interaction = await audioClient.interactions.create({
        model: 'gemini-3.5-transcribe',
        input: [
          {
            type: 'audio',
            data: audioBuffer.toString('base64'),
            mime_type: safeMime,
          },
          {
            type: 'text',
            text: 'Transcribe this audio accurately. Return only the spoken words with normal punctuation.',
          },
        ],
        store: false,
      });

      const transcript = (interaction.output_text || '').trim();
      res.json({ transcript, mode: 'live' });
    } catch (error: unknown) {
      const errObj = error as { status?: number; message?: string };
      console.error('Zorbi /api/tutor/transcribe error:', errObj?.message || error);
      const status =
        errObj?.status && errObj.status >= 400 && errObj.status < 600
          ? errObj.status
          : 500;
      const isBadMedia =
        status === 400 &&
        /empty|corrupt|malformed|media|audio|invalid/i.test(String(errObj?.message || ''));
      res.status(status).json({
        error: isBadMedia ? 'INVALID_AUDIO' : 'TRANSCRIBE_ERROR',
        message: isBadMedia
          ? 'That recording came through empty or unclear. Please try speaking again.'
          : 'Could not transcribe audio right now. Please try again or type your question.',
      });
    }
  });

  app.post('/api/tutor/speak', async (req: Request, res: Response) => {
    try {
      const text = typeof req.body?.text === 'string' ? req.body.text.trim().slice(0, 650) : '';
      if (!text) {
        res.status(400).json({ error: 'TEXT_REQUIRED', message: 'Text is required for speech.' });
        return;
      }

      const audioClient = getAudioGeminiClient();
      if (!audioClient) {
        res.status(503).json({
          error: 'API_NOT_CONFIGURED',
          message: 'No GEMINI_API_KEY configured on the server.',
        });
        return;
      }

      const interaction = await audioClient.interactions.create({
        model: 'gemini-3.8-flash-lite-tts',
        input: [
          {
            type: 'text',
            text,
            annotations: [
              {
                type: 'speech_metadata',
                style: 'Warm, friendly, encouraging tutor speaking clearly at a calm pace',
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [
            {
              language: 'en-US',
              voice: 'Zephyr',
            },
          ],
        },
        store: false,
      });

      const audio = interaction.output_audio;
      if (!audio?.data) {
        res.status(502).json({ error: 'EMPTY_AUDIO', message: 'No audio was generated.' });
        return;
      }

      res.json({
        audioBase64: audio.data,
        mimeType: audio.mime_type || 'audio/wav',
        mode: 'live',
      });
    } catch (error: unknown) {
      const errObj = error as { status?: number; message?: string };
      console.error('Zorbi /api/tutor/speak error:', errObj?.message || error);
      res.status(errObj?.status && errObj.status >= 400 && errObj.status < 600 ? errObj.status : 500).json({
        error: 'TTS_ERROR',
        message: 'Could not generate voice narration right now.',
      });
    }
  });

  // Always return clean JSON for API body-parser or unexpected /api/* errors (prevents HTML 413/400 pages)
  app.use((err: { type?: string; status?: number; message?: string }, req: Request, res: Response, next: express.NextFunction) => {
    if (!req.path.startsWith('/api')) {
      next(err);
      return;
    }
    const status = err?.status && err.status >= 400 && err.status < 600 ? err.status : 500;
    const message =
      err?.type === 'entity.too.large' || status === 413
        ? 'That file or canvas image is too large to send. Try a smaller image.'
        : err?.message || `Server error (${status}).`;
    res.status(status).json({ error: 'API_ERROR', status, message });
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((req: Request, res: Response, next) => {
      if (req.path.startsWith('/api')) {
        next();
        return;
      }
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Zorbi server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Zorbi server:', err);
  process.exit(1);
});
