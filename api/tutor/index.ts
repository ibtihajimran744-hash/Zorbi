interface ApiRequest {
  method?: string;
  body?: unknown;
  headers?: Record<string, string | string[] | undefined>;
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (body: unknown) => void;
  end: () => void;
}

const OPENROUTER_ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions';
const OPENROUTER_PRIMARY_MODEL =
  process.env.OPENROUTER_MODEL?.trim() || 'google/gemini-2.5-flash-lite';
const OPENROUTER_FALLBACK_MODEL = 'openai/gpt-4o-mini';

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
    { "kind": "lesson-header", "narration": "...", "kicker": "Subject · Topic", "title": "Short Title", "subtitle": "1 crisp sentence", "topic": "Concept" },
    { "kind": "definition", "narration": "...", "stepNumber": 1, "heading": "Core Idea", "body": "Clear explanation", "highlights": ["key term 1", "key term 2"], "accent": "blue" | "emerald" | "amber" | "violet" },
    { "kind": "diagram", "narration": "...", "preset": "custom-flow", "title": "Diagram Title", "caption": "Short caption", "customFlow": { "title": "Flow Title", "layout": "horizontal" | "cycle" | "vertical", "nodes": [{ "id": "n1", "label": "Short Label", "sublabel": "Brief detail", "color": "blue" | "emerald" | "amber" | "violet" | "slate" | "rose" }], "edges": [{ "from": "n1", "to": "n2", "label": "short" }] } },
    { "kind": "math", "narration": "...", "label": "Key Formula", "latex": "F = m \\cdot a", "explanation": "Brief explanation" },
    { "kind": "highlight", "narration": "...", "label": "Key Takeaways", "points": ["Point 1", "Point 2", "Point 3"] },
    { "kind": "practice", "narration": "...", "question": "Question text?", "options": ["A", "B", "C", "D"], "correctAnswer": "A", "hint": "Helpful nudge", "explanation": "Concise why" }
  ]
}

Guidelines:
- Use diagram presets "photosynthesis", "pythagorean", "water-cycle", "bohr-atom", or "newton-law" ONLY when matching directly; otherwise use "custom-flow" with 3-5 nodes and directed edges.
- When a student shares a canvas snapshot image or notes summary, carefully inspect their actual drawings, sticky notes, text, or equations—praise what is right, gently point out any gaps or mistakes, and draw helpful clarifying visuals on the canvas.
- Keep all copy crisp, accurate, student-friendly, and free of markdown asterisks or code blocks.`;

function getOpenRouterApiKey(): string | null {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_OPENROUTER_API_KEY') return null;
  return apiKey;
}

function parseBody(raw: unknown): Record<string, unknown> {
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw) as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  return raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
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

function sanitizeImageDataUrl(dataUrl: string): string | null {
  const match = dataUrl.match(/^data:(image\/(?:png|jpeg|webp|gif));base64,[A-Za-z0-9+/=]+$/);
  return match ? dataUrl : null;
}

type ContentPart =
  | { type: 'text'; text: string }
  | { type: 'image_url'; image_url: { url: string } };

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'METHOD_NOT_ALLOWED', message: 'Use POST.' });
    return;
  }

  try {
    const body = parseBody(req.body);
    const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
    if (!prompt) {
      res.status(400).json({ error: 'PROMPT_REQUIRED', message: 'Please enter a topic or question.' });
      return;
    }

    const apiKey = getOpenRouterApiKey();
    if (!apiKey) {
      res.status(503).json({
        error: 'API_NOT_CONFIGURED',
        message: 'No OPENROUTER_API_KEY configured in Vercel Environment Variables.',
      });
      return;
    }

    const history = Array.isArray(body.history) ? body.history.slice(-6) : [];
    const historyContext = history
      .map((m: { role?: string; text?: string }) =>
        `${m?.role === 'user' ? 'Student' : 'Zorbi'}: ${String(m?.text || '').slice(0, 300)}`
      )
      .join('\n');

    const composedPrompt = historyContext
      ? `Recent lesson context:\n${historyContext}\n\nStudent's new request:\n${prompt}`
      : `Student's request:\n${prompt}`;

    const attachment = body.attachment as { dataUrl?: string; name?: string } | null | undefined;
    const canvasSnapshot = typeof body.canvasSnapshot === 'string' ? body.canvasSnapshot : null;
    const canvasSummary =
      typeof body.canvasSummary === 'string' ? body.canvasSummary.trim().slice(0, 2500) : '';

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

    const userContent: string | ContentPart[] =
      imageUrls.length > 0
        ? [
            { type: 'text', text: finalText },
            ...imageUrls.map((url) => ({ type: 'image_url' as const, image_url: { url } })),
          ]
        : finalText;

    const hostHeader = req.headers?.host;
    const host = Array.isArray(hostHeader) ? hostHeader[0] : hostHeader;
    const referer = process.env.APP_URL?.trim() || (host ? `https://${host}` : 'https://vercel.app');

    const modelsToTry =
      OPENROUTER_PRIMARY_MODEL === OPENROUTER_FALLBACK_MODEL
        ? [OPENROUTER_PRIMARY_MODEL]
        : [OPENROUTER_PRIMARY_MODEL, OPENROUTER_FALLBACK_MODEL];

    let lastStatus = 500;
    let lastMessage = 'OpenRouter request failed.';

    for (let i = 0; i < modelsToTry.length; i++) {
      const model = modelsToTry[i];
      const response = await fetch(OPENROUTER_ENDPOINT, {
        method: 'POST',
        signal: AbortSignal.timeout(27000),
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
            { role: 'system', content: LESSON_SYSTEM_INSTRUCTION },
            { role: 'user', content: userContent },
          ],
        }),
      });

      if (response.ok) {
        const payload = (await response.json()) as {
          choices?: Array<{ message?: { content?: string | Array<{ text?: string }> } }>;
        };
        const rawContent = payload?.choices?.[0]?.message?.content;
        const text =
          typeof rawContent === 'string'
            ? rawContent
            : Array.isArray(rawContent)
            ? rawContent.map((p) => p?.text || '').join('')
            : '';

        if (!text.trim()) {
          lastStatus = 502;
          lastMessage = 'The tutor returned an empty lesson.';
          continue;
        }
        try {
          const data = extractJsonObject(text);
          res.status(200).json({ ...data, mode: 'live', model });
          return;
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
      const shouldFallback =
        i === 0 &&
        modelsToTry.length > 1 &&
        (response.status === 404 || response.status === 400 || response.status >= 500 || response.status === 429);
      if (!shouldFallback) break;
    }

    res.status(lastStatus).json({
      error: 'UPSTREAM_ERROR',
      status: lastStatus,
      message: `AI request failed (${lastStatus}): ${lastMessage.slice(0, 180)}`,
    });
  } catch (error: unknown) {
    const errObj = error as { message?: string };
    const detail = errObj?.message ? String(errObj.message).slice(0, 180) : '';
    res.status(500).json({
      error: 'UPSTREAM_ERROR',
      message: detail
        ? `Unable to generate a live lesson: ${detail}`
        : 'Unable to generate a live lesson right now.',
    });
  }
}
