import React, { useState } from 'react';
import { Check, Copy, Play, Square, Volume2 } from 'lucide-react';
import {
  AD_BEATS,
  AdBeat,
  AdBeatId,
  PRODUCTION_NOTES,
} from '../data/adScriptData';
import {
  NarratorVoice,
  playNarrationAudio,
  requestHumanizedNarration,
  stopSharedNarrationAudio,
  unlockAudioOnGesture,
} from '../utils/narrationAudio';

interface StoryboardSectionProps {
  activeBeatId: AdBeatId;
  selectedVoice: NarratorVoice;
  onVoiceChange: (voice: NarratorVoice) => void;
  onSelectBeat: (beat: AdBeat) => void;
}

const VOICES: Array<{ id: NarratorVoice; label: string }> = [
  { id: 'Kore', label: 'Kore · Warm & Clear' },
  { id: 'Puck', label: 'Puck · Conversational' },
  { id: 'Charon', label: 'Charon · Calm Authority' },
  { id: 'Zephyr', label: 'Zephyr · Friendly Bright' },
];

export const StoryboardSection: React.FC<StoryboardSectionProps> = ({
  activeBeatId,
  selectedVoice,
  onVoiceChange,
  onSelectBeat,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [playingBeatId, setPlayingBeatId] = useState<AdBeatId | null>(null);
  const [loadingBeatId, setLoadingBeatId] = useState<AdBeatId | null>(null);
  const [narrationError, setNarrationError] = useState<string | null>(null);

  const stopAudio = () => {
    stopSharedNarrationAudio();
    setPlayingBeatId(null);
  };

  const handleHearBeat = async (beat: AdBeat) => {
    if (playingBeatId === beat.id) {
      stopAudio();
      return;
    }
    if (!beat.voiceover) return;

    unlockAudioOnGesture();
    stopAudio();
    setNarrationError(null);
    setLoadingBeatId(beat.id);

    try {
      const res = await requestHumanizedNarration({
        mode: 'beat',
        text: beat.voiceover,
        voice: selectedVoice,
        style:
          'Natural, human, conversational voiceover artist with relaxed pacing',
      });
      setPlayingBeatId(beat.id);
      await playNarrationAudio(res.audioUrl, {
        onEnded: () => setPlayingBeatId(null),
        onError: () => {
          setPlayingBeatId(null);
          setNarrationError('Unable to play synthesized narration audio.');
        },
      });
    } catch (err) {
      setPlayingBeatId(null);
      setNarrationError(
        err instanceof Error
          ? err.message
          : 'Unable to generate humanized narration.'
      );
    } finally {
      setLoadingBeatId(null);
    }
  };

  const handleCopyBeat = async (beat: AdBeat) => {
    const lines = [
      `${beat.label} (${beat.timeRange})`,
      `Visual: ${beat.visualDirection}`,
      beat.voiceover ? `Humanized Voiceover: "${beat.voiceover}"` : null,
      `Text Overlay: ${beat.textOverlay}`,
      beat.ctaButton ? `Button: ${beat.ctaButton}` : null,
    ]
      .filter(Boolean)
      .join('\n');

    try {
      await navigator.clipboard.writeText(lines);
      setCopiedId(beat.id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      setCopiedId(null);
    }
  };

  return (
    <section
      id="storyboard"
      className="border-t border-slate-200 bg-white py-14 sm:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-10">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-blue-700 mb-2">
              40-Second Facebook Ad Breakdown · Humanized Narration
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
              Script Beats, Humanized Voiceover &amp; Production Notes
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <label
              htmlFor="storyboard-voice-select"
              className="text-xs font-medium text-slate-600 whitespace-nowrap"
            >
              Narrator Voice:
            </label>
            <select
              id="storyboard-voice-select"
              value={selectedVoice}
              onChange={(e) => {
                stopAudio();
                onVoiceChange(e.target.value as NarratorVoice);
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-900 focus:border-blue-600 focus:outline-none"
            >
              {VOICES.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {narrationError && (
          <div
            role="alert"
            className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700"
          >
            {narrationError}
          </div>
        )}

        {/* 4 Scene Script Rows */}
        <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden bg-white">
          {AD_BEATS.map((beat) => {
            const isCurrent = beat.id === activeBeatId;
            const isBeatPlaying = playingBeatId === beat.id;
            const isBeatLoading = loadingBeatId === beat.id;

            return (
              <div
                key={beat.id}
                className={`p-5 sm:p-6 transition-colors ${
                  isCurrent ? 'bg-blue-50/40' : 'bg-white hover:bg-slate-50/70'
                }`}
              >
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                  {/* Timing & Jump */}
                  <div className="lg:col-span-3 flex flex-col gap-2">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-slate-900 text-sm">
                        {beat.label}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {beat.timeRange}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      {beat.pacingCuts}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectBeat(beat)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Play className="h-3 w-3 text-blue-600" />
                        <span>Jump to {beat.timeRange}</span>
                      </button>

                      {beat.voiceover && (
                        <button
                          type="button"
                          disabled={isBeatLoading}
                          onClick={() => handleHearBeat(beat)}
                          className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                            isBeatPlaying
                              ? 'border-blue-700 bg-blue-700 text-white'
                              : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
                          }`}
                        >
                          {isBeatPlaying ? (
                            <>
                              <Square className="h-3 w-3" />
                              <span>Stop</span>
                            </>
                          ) : (
                            <>
                              <Volume2 className="h-3 w-3 text-blue-700" />
                              <span>
                                {isBeatLoading ? 'Preparing...' : 'Hear Voiceover'}
                              </span>
                            </>
                          )}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleCopyBeat(beat)}
                        className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {copiedId === beat.id ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                            <span className="text-emerald-700">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            <span>Copy Cue</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Visual Direction */}
                  <div className="lg:col-span-4">
                    <div className="text-xs font-medium text-slate-500 mb-1">
                      Visual Direction
                    </div>
                    <p className="text-sm text-slate-700 leading-relaxed">
                      {beat.visualDirection}
                    </p>
                  </div>

                  {/* Humanized Voiceover + Text Overlay */}
                  <div className="lg:col-span-5 space-y-3">
                    {beat.voiceover && (
                      <div>
                        <div className="text-xs font-medium text-slate-500 mb-1">
                          Humanized Voiceover
                        </div>
                        <p className="text-sm text-slate-900 font-medium leading-relaxed">
                          &ldquo;{beat.voiceover}&rdquo;
                        </p>
                      </div>
                    )}

                    <div>
                      <div className="text-xs font-medium text-slate-500 mb-1">
                        On-Screen Text Overlay
                      </div>
                      <p className="font-display text-base font-semibold text-slate-900">
                        {beat.textOverlay}
                      </p>
                      {beat.ctaButton && (
                        <p className="mt-1 text-xs text-slate-600">
                          CTA Button:{' '}
                          <span className="font-semibold text-blue-700">
                            {beat.ctaButton}
                          </span>
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Production Notes Grid */}
        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {PRODUCTION_NOTES.map((note) => (
            <div
              key={note.id}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-5"
            >
              <h3 className="font-display text-base font-semibold text-slate-900">
                {note.title}
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                {note.detail}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
