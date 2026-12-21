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

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

// Audio transcription requires v1beta (SDK 3.0+ defaults to v1).
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

function hasConfiguredApiKey(): boolean {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  return Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY');
}

const LESSON_SYSTEM_INSTRUCTION = `You are Zorbi, a warm, brilliant, calm AI tutor inside an infinite digital learning canvas.
Students learn directly ON the canvas—NOT in long chat messages.
Your job is to return a concise JSON object that places a beautiful, well-paced visual lesson onto the canvas.

Guidelines:
- Keep "reply" short (1 to 2 friendly, encouraging sentences). Do NOT dump the full explanation inside "reply"; put the teaching inside "elements" on the canvas.
- Build 5 to 6 thoughtfully structured elements in logical teaching order:
  1. "lesson-header": Clear kicker (e.g., "Biology · Core Process"), short title, and 1-sentence subtitle.
  2. "definition": Step 1 clear core definition with 2-4 important short key phrases in "highlights".
  3. "diagram": Use one of the built-in rich presets ONLY when it matches directly:
     - "photosynthesis" (photosynthesis, plant food, chlorophyll, light reaction)
     - "pythagorean" (Pythagorean theorem, right triangle, hypotenuse, a^2+b^2=c^2)
     - "water-cycle" (water cycle, evaporation, condensation, precipitation)
     - "bohr-atom" (atom, Bohr model, electrons, protons, neutrons, nucleus, shells)
     - "newton-law" (Newton's laws, force, mass, acceleration, F=ma)
     Otherwise use preset "custom-flow" and ALWAYS populate "customFlow" with 3 to 5 clear, concise nodes and directed edges with short labels! Choose layout "horizontal", "vertical", or "cycle".
  4. "math": Include a genuine KaTeX equation whenever the topic has a formula, reaction, or rule (e.g., chemical equation, algebra, physics, probability, ratio, or structured summary rule using valid LaTeX). Never put surrounding $$ delimiters inside "latex".
  5. "highlight" or second "definition": Break down the key parts or give 3 crisp takeaway points.
  6. "practice": End with ONE engaging multiple-choice practice question (4 short options, exact match in "correctAnswer", helpful "hint", and concise "explanation").
- For EVERY element, include a warm, natural 1-sentence "narration" string spoken directly to the student as that step appears on the whiteboard (no markdown).
- When a student shares a canvas snapshot image or notes summary, carefully inspect their actual drawings, sticky notes, text, or equations—praise what is right, gently point out any gaps or mistakes, and draw helpful clarifying visuals on the canvas.
- Keep all copy crisp, accurate, student-friendly, and free of markdown asterisks or code blocks.`;

const LESSON_SCHEMA = {
  type: 'object',
  properties: {
    reply: { type: 'string' },
    mood: {
      type: 'string',
      enum: ['happy', 'thinking', 'talking', 'celebrating', 'encouraging'],
    },
    stepSummary: {
      type: 'array',
      items: { type: 'string' },
    },
    elements: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          kind: {
            type: 'string',
            enum: ['lesson-header', 'definition', 'math', 'diagram', 'highlight', 'practice'],
          },
          narration: { type: 'string' },
          kicker: { type: 'string' },
          title: { type: 'string' },
          subtitle: { type: 'string' },
          topic: { type: 'string' },
          stepNumber: { type: 'integer' },
          heading: { type: 'string' },
          body: { type: 'string' },
          highlights: { type: 'array', items: { type: 'string' } },
          accent: { type: 'string', enum: ['blue', 'emerald', 'amber', 'violet'] },
          label: { type: 'string' },
          latex: { type: 'string' },
          explanation: { type: 'string' },
          preset: {
            type: 'string',
            enum: [
              'photosynthesis',
              'pythagorean',
              'water-cycle',
              'bohr-atom',
              'newton-law',
              'custom-flow',
            ],
          },
          caption: { type: 'string' },
          customFlow: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              layout: { type: 'string', enum: ['horizontal', 'cycle', 'vertical'] },
              nodes: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    label: { type: 'string' },
                    sublabel: { type: 'string' },
                    color: {
                      type: 'string',
                      enum: ['blue', 'emerald', 'amber', 'violet', 'slate', 'rose'],
                    },
                  },
                  required: ['id', 'label'],
                },
              },
              edges: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    from: { type: 'string' },
                    to: { type: 'string' },
                    label: { type: 'string' },
                  },
                  required: ['from', 'to'],
                },
              },
            },
            required: ['title', 'nodes', 'edges'],
          },
          points: { type: 'array', items: { type: 'string' } },
          question: { type: 'string' },
          options: { type: 'array', items: { type: 'string' } },
          correctAnswer: { type: 'string' },
          hint: { type: 'string' },
        },
        required: ['kind'],
      },
    },
  },
  required: ['reply', 'mood', 'stepSummary', 'elements'],
};

const CHECK_SCHEMA = {
  type: 'object',
  properties: {
    correct: { type: 'boolean' },
    feedback: { type: 'string' },
    hint: { type: 'string' },
    mood: {
      type: 'string',
      enum: ['celebrating', 'encouraging', 'happy'],
    },
  },
  required: ['correct', 'feedback', 'mood'],
};

function sanitizeBase64DataUrl(dataUrl: string): { mimeType: string; data: string } | null {
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) return null;
  const mimeType = match[1];
  const allowed = ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'application/pdf'];
  if (!allowed.includes(mimeType)) return null;
  return { mimeType, data: match[2] };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/tutor/status', (_req: Request, res: Response) => {
    const configured = Boolean(getGeminiClient());
    res.json({ configured });
  });

  app.post('/api/tutor', async (req: Request, res: Response) => {
    try {
      const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
      if (!prompt) {
        res.status(400).json({ error: 'Please enter a topic or question.' });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'API_NOT_CONFIGURED',
          message: 'No GEMINI_API_KEY configured on the server.',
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

      const contentBlocks: Array<Record<string, unknown>> = [];

      if (canvasSnapshot) {
        const parsedCanvas = sanitizeBase64DataUrl(canvasSnapshot);
        if (parsedCanvas) {
          contentBlocks.push({
            type: 'image',
            mime_type: parsedCanvas.mimeType,
            data: parsedCanvas.data,
          });
        }
      }

      if (attachment && typeof attachment.dataUrl === 'string') {
        const parsed = sanitizeBase64DataUrl(attachment.dataUrl);
        if (parsed) {
          contentBlocks.push({
            type: parsed.mimeType === 'application/pdf' ? 'document' : 'image',
            mime_type: parsed.mimeType,
            data: parsed.data,
          });
        }
      }

      let finalText = composedPrompt;
      if (canvasSummary) {
        finalText += `\n\nText & notes currently on the student's canvas:\n${canvasSummary}`;
      }
      if (attachment && typeof attachment.name === 'string') {
        finalText += `\n\n(Use the attached study material "${String(attachment.name).slice(0, 120)}" to guide the canvas lesson.)`;
      }

      const input: unknown =
        contentBlocks.length > 0
          ? [...contentBlocks, { type: 'text', text: finalText }]
          : finalText;

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: LESSON_SYSTEM_INSTRUCTION,
        input: input as string,
        store: false,
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: LESSON_SCHEMA,
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({
          error: 'EMPTY_RESPONSE',
          message: 'The tutor returned an empty lesson. Please try again.',
        });
        return;
      }

      const parsedLesson = JSON.parse(rawText);
      res.json({
        ...parsedLesson,
        mode: 'live',
      });
    } catch (error: unknown) {
      const errObj = error as { status?: number; message?: string };
      console.error('Zorbi /api/tutor error:', errObj?.message || error);
      res.status(errObj?.status && errObj.status >= 400 && errObj.status < 600 ? errObj.status : 500).json({
        error: 'UPSTREAM_ERROR',
        message: 'Unable to generate a live lesson right now. Check your Gemini API key configuration or switch to Demo Mode.',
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

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'API_NOT_CONFIGURED',
          message: 'No GEMINI_API_KEY configured on the server.',
        });
        return;
      }

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          'You are Zorbi, a warm and encouraging AI tutor checking a student answer. Give concise, helpful feedback in 1-2 sentences. If incorrect, nudge the student with a clear hint without spoiling too harshly.',
        input: `Question: ${question}\nExpected answer: ${correctAnswer}\nStudent answer: ${userAnswer}\nHelpful hint: ${hint}`,
        store: false,
        generation_config: { thinking_level: 'minimal' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: CHECK_SCHEMA,
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'EMPTY_RESPONSE', message: 'Empty check response.' });
        return;
      }

      res.json({
        ...JSON.parse(rawText),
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
      const audioData = typeof req.body?.data === 'string' ? req.body.data.trim() : '';
      const rawMime = typeof req.body?.mimeType === 'string' ? req.body.mimeType.trim() : 'audio/webm';

      if (!audioData) {
        res.status(400).json({ error: 'AUDIO_REQUIRED', message: 'No audio recording was received.' });
        return;
      }

      if (!hasConfiguredApiKey()) {
        res.status(503).json({
          error: 'API_NOT_CONFIGURED',
          message: 'No GEMINI_API_KEY configured on the server.',
        });
        return;
      }

      // Strip codecs parameter (e.g., "audio/webm;codecs=opus" -> "audio/webm")
      const mimeType = rawMime.split(';')[0].trim() || 'audio/webm';
      const allowedAudio = [
        'audio/webm',
        'audio/mp4',
        'audio/ogg',
        'audio/wav',
        'audio/mp3',
        'audio/mpeg',
        'audio/aac',
        'audio/x-m4a',
      ];
      const safeMime = allowedAudio.includes(mimeType) ? mimeType : 'audio/webm';

      const interaction = await audioAi.interactions.create({
        model: 'gemini-3.5-transcribe',
        input: [
          {
            type: 'audio',
            data: audioData,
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
      res.status(errObj?.status && errObj.status >= 400 && errObj.status < 600 ? errObj.status : 500).json({
        error: 'TRANSCRIBE_ERROR',
        message: 'Could not transcribe audio right now. Please try again or type your question.',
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

      if (!hasConfiguredApiKey()) {
        res.status(503).json({
          error: 'API_NOT_CONFIGURED',
          message: 'No GEMINI_API_KEY configured on the server.',
        });
        return;
      }

      const interaction = await audioAi.interactions.create({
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
