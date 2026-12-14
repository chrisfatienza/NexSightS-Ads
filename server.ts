import 'dotenv/config';
import { GoogleGenAI } from '@google/genai';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const ALLOWED_HOST = 'www.unified-monitoring.nexsights.co';
const TOKEN_REGEX = /^[A-Za-z0-9_-]{43}$/;
const ALLOWED_VOICES = new Set(['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr']);

const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

function extractSharedToken(rawInput: string): string | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  if (TOKEN_REGEX.test(trimmed)) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (
      parsed.protocol !== 'https:' ||
      (parsed.hostname !== ALLOWED_HOST &&
        parsed.hostname !== 'unified-monitoring.nexsights.co')
    ) {
      return null;
    }
    const hashToken = parsed.hash.replace(/^#/, '').trim();
    return TOKEN_REGEX.test(hashToken) ? hashToken : null;
  } catch {
    return null;
  }
}

interface NarrationContext {
  scope?: string;
  title?: string;
  totalAssets?: number;
  healthy?: number;
  warning?: number;
  critical?: number;
  unknown?: number;
  patchedPct?: number;
  mitigatedCount?: number;
  fitMode?: string;
  selectedAsset?: {
    name?: string;
    type?: string;
    state?: string;
    lat?: number;
    lon?: number;
  } | null;
}

function buildHumanizedBriefingText(ctx: NarrationContext): string {
  const scopeLabel = ctx.scope || 'All sites';
  const mapView =
    ctx.fitMode === 'world' ? 'global footprint' : 'regional cluster';
  const total = Number(ctx.totalAssets ?? 0);
  const healthy = Number(ctx.healthy ?? 0);
  const warning = Number(ctx.warning ?? 0);
  const critical = Number(ctx.critical ?? 0);
  const patchedPct = Number(ctx.patchedPct ?? 96);
  const mitigatedCount = Number(ctx.mitigatedCount ?? 3);

  const fleetSentence =
    total > 0
      ? `Looking across your ${scopeLabel.toLowerCase()} ${mapView} in your Central CMDB, ${total.toLocaleString()} auto-discovered assets are checking in right now—${healthy.toLocaleString()} are healthy, ${warning.toLocaleString()} have warnings, and ${critical.toLocaleString()} need critical attention.`
      : `Your ${scopeLabel.toLowerCase()} Central CMDB view is connected and ready for live telemetry.`;

  const assetSentence = ctx.selectedAsset?.name
    ? ` Zooming in on ${ctx.selectedAsset.name}, that ${ctx.selectedAsset.type ?? 'asset'} is currently showing ${String(ctx.selectedAsset.state ?? 'unknown').toLowerCase()} status.`
    : '';

  const postureSentence = ` Meanwhile, NexSightS Unified Monitoring keeps your fleet ${patchedPct} percent patched with ${mitigatedCount} threats mitigated automatically.`;

  return `${fleetSentence}${assetSentence}${postureSentence}`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '32kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/shared-view', async (req, res) => {
    const body = req.body as { url?: unknown; token?: unknown } | undefined;
    const raw =
      typeof body?.url === 'string'
        ? body.url
        : typeof body?.token === 'string'
          ? body.token
          : '';

    const token = extractSharedToken(raw);
    if (!token) {
      res.status(400).json({
        error:
          'Enter a valid NexSightS shared view URL (https://www.unified-monitoring.nexsights.co/shared.html#<43-char-token>) or 43-character token.',
      });
      return;
    }

    try {
      const upstream = await fetch(
        'https://www.unified-monitoring.nexsights.co/api/v1/shared-view',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({ token }),
          signal: AbortSignal.timeout(10000),
        }
      );

      if (!upstream.ok) {
        const statusCode =
          upstream.status === 404 || upstream.status === 410 ? 404 : 502;
        res.status(statusCode).json({
          error:
            statusCode === 404
              ? 'This shared view link has expired or been revoked.'
              : `Upstream shared view returned HTTP ${upstream.status}.`,
        });
        return;
      }

      const data = await upstream.json();
      res.setHeader('Cache-Control', 'no-store');
      res.json(data);
    } catch (err) {
      const message =
        err instanceof Error && err.name === 'TimeoutError'
          ? 'Timed out waiting for NexSightS shared view.'
          : 'Unable to reach NexSightS shared view service.';
      res.status(502).json({ error: message });
    }
  });

const TTS_MODELS = ['gemini-3.8-flash-lite-tts', 'gemini-3.8-flash-tts'] as const;
const narrationCache = new Map<
  string,
  { script: string; audioBase64: string; mimeType: string; voice: string }
>();

function setCachedNarration(
  key: string,
  value: { script: string; audioBase64: string; mimeType: string; voice: string }
) {
  if (narrationCache.size >= 60) {
    const oldestKey = narrationCache.keys().next().value;
    if (oldestKey) narrationCache.delete(oldestKey);
  }
  narrationCache.set(key, value);
}

function parseGeminiErrorMessage(err: unknown): {
  status: number;
  message: string;
} {
  const rawMsg =
    err instanceof Error ? err.message : 'Unable to synthesize narration.';
  const isQuota =
    rawMsg.includes('RESOURCE_EXHAUSTED') ||
    rawMsg.includes('quota') ||
    rawMsg.includes('429');
  const isUnavailable =
    rawMsg.includes('UNAVAILABLE') ||
    rawMsg.includes('503') ||
    rawMsg.includes('DEADLINE_EXCEEDED');

  let friendlyMsg = rawMsg;
  try {
    const parsed = JSON.parse(rawMsg) as { error?: { message?: string } };
    if (parsed?.error?.message) {
      friendlyMsg = parsed.error.message;
    }
  } catch {
    // Keep rawMsg if not JSON
  }

  if (isQuota) {
    return {
      status: 429,
      message:
        'Voice synthesis daily quota reached on the free tier. Add a billing-enabled key in Settings > Secrets or retry later.',
    };
  }

  return {
    status: isUnavailable ? 503 : 502,
    message: friendlyMsg,
  };
}

  app.post('/api/narrate', async (req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error:
          'Gemini API key is not configured. Check GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const body = req.body as {
      mode?: unknown;
      text?: unknown;
      voice?: unknown;
      style?: unknown;
      context?: NarrationContext;
    };

    const mode = body?.mode === 'beat' ? 'beat' : 'briefing';
    const requestedVoice =
      typeof body?.voice === 'string' && ALLOWED_VOICES.has(body.voice)
        ? body.voice
        : 'Kore';
    const speechStyle =
      typeof body?.style === 'string' && body.style.trim().length > 0
        ? body.style.trim().slice(0, 140)
        : 'Warm, calm, conversational product narrator speaking naturally to an IT operations peer';

    const narrationText =
      mode === 'briefing'
        ? buildHumanizedBriefingText(body?.context ?? {})
        : typeof body?.text === 'string'
          ? body.text.trim().slice(0, 800)
          : '';

    if (!narrationText) {
      res.status(400).json({ error: 'Narration text is required.' });
      return;
    }

    const cacheKey = `${requestedVoice}::${speechStyle}::${narrationText}`;
    const cached = narrationCache.get(cacheKey);
    if (cached) {
      res.setHeader('Cache-Control', 'no-store');
      res.json(cached);
      return;
    }

    let lastErr: unknown = null;

    for (const modelName of TTS_MODELS) {
      try {
        const ttsResponse = await ttsAi.models.generateContent({
          model: modelName,
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: narrationText,
                  speechMetadata: {
                    style: speechStyle,
                  },
                },
              ],
            },
          ],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: requestedVoice },
              },
            },
          },
        });

        const inlinePart =
          ttsResponse.candidates?.[0]?.content?.parts?.[0]?.inlineData;
        const base64Audio = inlinePart?.data;

        if (!base64Audio) {
          lastErr = new Error('Voice synthesis returned no audio payload.');
          continue;
        }

        const payload = {
          script: narrationText,
          audioBase64: base64Audio,
          mimeType: inlinePart?.mimeType || 'audio/wav',
          voice: requestedVoice,
        };
        setCachedNarration(cacheKey, payload);

        res.setHeader('Cache-Control', 'no-store');
        res.json(payload);
        return;
      } catch (err) {
        lastErr = err;
        const msg = err instanceof Error ? err.message : '';
        const shouldTryFallback =
          msg.includes('429') ||
          msg.includes('RESOURCE_EXHAUSTED') ||
          msg.includes('503') ||
          msg.includes('UNAVAILABLE');
        if (!shouldTryFallback) {
          break;
        }
      }
    }

    const mapped = parseGeminiErrorMessage(lastErr);
    res.status(mapped.status).json({ error: mapped.message });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.use((_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Not built');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NexSightS server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
