export type NarratorVoice = 'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr';

export interface NarrationRequest {
  mode: 'briefing' | 'beat';
  text?: string;
  voice?: NarratorVoice;
  style?: string;
  context?: {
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
  };
}

export interface NarrationResult {
  script: string;
  audioUrl: string;
  voice: string;
}

const audioUrlCache = new Map<string, NarrationResult>();
const inFlightRequests = new Map<string, Promise<NarrationResult>>();

// 1-sample silent WAV used solely to unlock browser autoplay permission on click
const SILENT_WAV_DATA_URL =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

let sharedAudioEl: HTMLAudioElement | null = null;

function getSharedAudioElement(): HTMLAudioElement | null {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') {
    return null;
  }
  if (!sharedAudioEl) {
    sharedAudioEl = new Audio();
    sharedAudioEl.preload = 'auto';
  }
  return sharedAudioEl;
}

export function unlockAudioOnGesture(): void {
  const el = getSharedAudioElement();
  if (!el) return;
  try {
    if (el.paused && !el.src) {
      el.src = SILENT_WAV_DATA_URL;
      const p = el.play();
      if (p) {
        p.then(() => {
          if (el.src === SILENT_WAV_DATA_URL) {
            el.pause();
            el.currentTime = 0;
          }
        }).catch(() => {
          // Ignore if already unlocked or restricted
        });
      }
    }
  } catch {
    // Ignore autoplay unlock errors
  }
}

export function stopSharedNarrationAudio(): void {
  if (!sharedAudioEl) return;
  sharedAudioEl.onended = null;
  sharedAudioEl.onerror = null;
  sharedAudioEl.pause();
  try {
    sharedAudioEl.currentTime = 0;
  } catch {
    // Ignore when no media loaded
  }
}

export async function playNarrationAudio(
  audioUrl: string,
  callbacks?: {
    onEnded?: () => void;
    onError?: () => void;
  }
): Promise<void> {
  const el = getSharedAudioElement();
  if (!el) {
    throw new Error('Audio playback is unavailable in this environment.');
  }

  stopSharedNarrationAudio();
  el.src = audioUrl;
  el.currentTime = 0;
  el.onended = () => {
    callbacks?.onEnded?.();
  };
  el.onerror = () => {
    callbacks?.onError?.();
  };

  await el.play();
}

function buildCacheKey(req: NarrationRequest): string {
  if (req.mode === 'beat') {
    return `beat::${req.voice ?? 'Kore'}::${req.text ?? ''}`;
  }
  return `briefing::${req.voice ?? 'Kore'}::${JSON.stringify(req.context ?? {})}`;
}

export async function requestHumanizedNarration(
  req: NarrationRequest
): Promise<NarrationResult> {
  const cacheKey = buildCacheKey(req);

  const cached = audioUrlCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const existingPromise = inFlightRequests.get(cacheKey);
  if (existingPromise) {
    return existingPromise;
  }

  const requestPromise = (async () => {
    const response = await fetch('/api/narrate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req),
    });

    const payload = (await response.json()) as {
      script?: string;
      audioBase64?: string;
      mimeType?: string;
      voice?: string;
      error?: string;
    };

    if (!response.ok || !payload.audioBase64) {
      throw new Error(
        payload.error || 'Unable to generate humanized narration audio.'
      );
    }

    const binary = atob(payload.audioBase64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: payload.mimeType || 'audio/wav' });
    const audioUrl = URL.createObjectURL(blob);

    const result: NarrationResult = {
      script: payload.script || req.text || '',
      audioUrl,
      voice: payload.voice || req.voice || 'Kore',
    };

    audioUrlCache.set(cacheKey, result);
    return result;
  })();

  inFlightRequests.set(cacheKey, requestPromise);
  try {
    return await requestPromise;
  } finally {
    inFlightRequests.delete(cacheKey);
  }
}
