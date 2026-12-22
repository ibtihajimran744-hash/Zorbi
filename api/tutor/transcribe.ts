import { GoogleGenAI } from '@google/genai';

interface ApiRequest {
  method?: string;
  body?: unknown;
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (body: unknown) => void;
  end: () => void;
}

let cachedClient: GoogleGenAI | null = null;
let cachedKey: string | null = null;

function getAudioClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  if (cachedClient && cachedKey === apiKey) return cachedClient;
  cachedKey = apiKey;
  cachedClient = new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
  return cachedClient;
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

function detectAudioMimeFromBytes(buf: Buffer, fallbackMime: string): string {
  if (buf.length >= 12) {
    const a0 = buf.subarray(0, 4).toString('ascii');
    const a4 = buf.subarray(4, 8).toString('ascii');
    const a8 = buf.subarray(8, 12).toString('ascii');
    if (a0 === 'RIFF' && a8 === 'WAVE') return 'audio/wav';
    if (a0 === 'OggS') return 'audio/ogg';
    if (a0 === 'fLaC') return 'audio/flac';
    if (a4 === 'ftyp') return 'audio/mp4';
    if (buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3) {
      return 'audio/webm';
    }
    if (a0.startsWith('ID3') || (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0)) {
      return 'audio/mp3';
    }
  }
  return fallbackMime;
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
    const rawDataInput = typeof body.data === 'string' ? body.data.trim() : '';
    const rawMime = typeof body.mimeType === 'string' ? body.mimeType.trim() : 'audio/wav';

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

    const audioClient = getAudioClient();
    if (!audioClient) {
      res.status(503).json({
        error: 'API_NOT_CONFIGURED',
        message: 'No GEMINI_API_KEY configured for live voice transcription.',
      });
      return;
    }

    const headerMime =
      (dataUrlMatch ? dataUrlMatch[1] : rawMime).split(';')[0].trim().toLowerCase() || 'audio/wav';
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
    const fallbackMime = allowedAudio.includes(headerMime) ? headerMime : 'audio/wav';
    const safeMime = detectAudioMimeFromBytes(audioBuffer, fallbackMime);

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

    res.status(200).json({ transcript: (interaction.output_text || '').trim(), mode: 'live' });
  } catch (error: unknown) {
    const errObj = error as { status?: number; message?: string };
    const status = errObj?.status && errObj.status >= 400 && errObj.status < 600 ? errObj.status : 500;
    const isBadMedia =
      status === 400 && /empty|corrupt|malformed|media|audio|invalid/i.test(String(errObj?.message || ''));
    res.status(status).json({
      error: isBadMedia ? 'INVALID_AUDIO' : 'TRANSCRIBE_ERROR',
      message: isBadMedia
        ? 'That recording came through empty or unclear. Please try speaking again.'
        : 'Could not transcribe audio right now. Please try again or type your question.',
    });
  }
}
