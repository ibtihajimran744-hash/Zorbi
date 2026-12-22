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

const CHECK_SYSTEM_INSTRUCTION = `You are Zorbi, a warm and encouraging AI tutor checking a student answer.
Return ONLY a valid JSON object (no markdown fences) matching:
{
  "correct": true | false,
  "feedback": "Concise, helpful feedback in 1-2 sentences.",
  "hint": "Optional gentle nudge if incorrect.",
  "mood": "celebrating" | "encouraging" | "happy"
}`;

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
    const question = typeof body.question === 'string' ? body.question.trim() : '';
    const userAnswer = typeof body.userAnswer === 'string' ? body.userAnswer.trim() : '';
    const correctAnswer = typeof body.correctAnswer === 'string' ? body.correctAnswer.trim() : '';
    const hint = typeof body.hint === 'string' ? body.hint.trim() : '';

    if (!question || !userAnswer) {
      res.status(400).json({ error: 'INVALID_INPUT', message: 'Question and answer are required.' });
      return;
    }

    const apiKey = process.env.OPENROUTER_API_KEY?.trim();
    if (!apiKey || apiKey === 'MY_OPENROUTER_API_KEY') {
      res.status(503).json({
        error: 'API_NOT_CONFIGURED',
        message: 'No OPENROUTER_API_KEY configured in Vercel Environment Variables.',
      });
      return;
    }

    const hostHeader = req.headers?.host;
    const host = Array.isArray(hostHeader) ? hostHeader[0] : hostHeader;
    const referer = process.env.APP_URL?.trim() || (host ? `https://${host}` : 'https://vercel.app');

    const modelsToTry =
      OPENROUTER_PRIMARY_MODEL === OPENROUTER_FALLBACK_MODEL
        ? [OPENROUTER_PRIMARY_MODEL]
        : [OPENROUTER_PRIMARY_MODEL, OPENROUTER_FALLBACK_MODEL];

    for (let i = 0; i < modelsToTry.length; i++) {
      const model = modelsToTry[i];
      const response = await fetch(OPENROUTER_ENDPOINT, {
        method: 'POST',
        signal: AbortSignal.timeout(20000),
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': referer,
          'X-Title': 'Zorbi Learning Canvas',
        },
        body: JSON.stringify({
          model,
          temperature: 0.3,
          max_tokens: 500,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: CHECK_SYSTEM_INSTRUCTION },
            {
              role: 'user',
              content: `Question: ${question}\nExpected answer: ${correctAnswer}\nStudent answer: ${userAnswer}\nHelpful hint: ${hint}`,
            },
          ],
        }),
      });

      if (response.ok) {
        const payload = (await response.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const text = payload?.choices?.[0]?.message?.content || '';
        if (text.trim()) {
          res.status(200).json({ ...extractJsonObject(text), mode: 'live' });
          return;
        }
      }
    }

    res.status(502).json({ error: 'UPSTREAM_ERROR', message: 'Could not verify answer with live AI.' });
  } catch {
    res.status(500).json({ error: 'UPSTREAM_ERROR', message: 'Could not verify answer with live AI.' });
  }
}
