interface ApiRequest {
  method?: string;
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (body: unknown) => void;
  setHeader: (name: string, value: string) => void;
  end: () => void;
}

const OPENROUTER_PRIMARY_MODEL =
  process.env.OPENROUTER_MODEL?.trim() || 'google/gemini-2.5-flash-lite';

function hasKey(name: string, placeholder: string): boolean {
  const val = process.env[name]?.trim();
  return Boolean(val && val !== placeholder);
}

export default function handler(req: ApiRequest, res: ApiResponse) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'METHOD_NOT_ALLOWED', message: 'Use GET.' });
    return;
  }

  res.status(200).json({
    configured: hasKey('OPENROUTER_API_KEY', 'MY_OPENROUTER_API_KEY'),
    provider: 'openrouter',
    model: OPENROUTER_PRIMARY_MODEL,
    audioConfigured: hasKey('GEMINI_API_KEY', 'MY_GEMINI_API_KEY'),
  });
}
