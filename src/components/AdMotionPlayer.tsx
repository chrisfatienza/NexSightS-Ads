import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  AlertTriangle,
  Cloud,
  Cpu,
  Database,
  Globe2,
  Link2,
  Map as MapIcon,
  MessageSquare,
  Monitor,
  Pause,
  Play,
  RotateCcw,
  Share2,
  ShieldAlert,
  Smartphone,
  ThumbsUp,
  Unlink2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  AD_ASSETS,
  AD_BEATS,
  AdBeat,
  AdBeatId,
  DisciplineId,
  INITIAL_ENDPOINTS,
  INITIAL_THREATS,
  TOTAL_AD_DURATION_SEC,
} from '../data/adScriptData';
import { SharedViewPayload } from '../types/sharedView';
import {
  NarratorVoice,
  playNarrationAudio,
  requestHumanizedNarration,
  stopSharedNarrationAudio,
  unlockAudioOnGesture,
} from '../utils/narrationAudio';
import { NexSightsConsoleMockup } from './NexSightsConsoleMockup';
import { NexSightsLogo } from './NexSightsLogo';

interface AdMotionPlayerProps {
  currentTime: number;
  isPlaying: boolean;
  loopEnabled: boolean;
  sharedUrl: string;
  sharedData: SharedViewPayload | null;
  selectedVoice: NarratorVoice;
  activeDiscipline: DisciplineId;
  onToggleLoop: () => void;
  onTimeChange: (time: number) => void;
  onTogglePlay: () => void;
  onRestart: () => void;
  onJumpToBeat: (beat: AdBeat) => void;
  onLearnMore: () => void;
}

const NORMALIZED_EASE = [0.16, 1, 0.3, 1] as const;

export const AdMotionPlayer: React.FC<AdMotionPlayerProps> = ({
  currentTime,
  isPlaying,
  loopEnabled,
  sharedUrl,
  sharedData,
  selectedVoice,
  activeDiscipline,
  onToggleLoop,
  onTimeChange,
  onTogglePlay,
  onRestart,
  onJumpToBeat,
  onLearnMore,
}) => {
  const [aspectMode, setAspectMode] = useState<'16:9' | '1:1'>('16:9');
  const [viewMode, setViewMode] = useState<'stage' | 'facebook'>('stage');
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const lastSpokenBeatRef = useRef<AdBeatId | null>(null);
  const timelineRef = useRef<HTMLDivElement | null>(null);

  const activeBeat = useMemo(() => {
    return (
      AD_BEATS.find(
        (b) => currentTime >= b.startSec && currentTime < b.endSec
      ) ?? AD_BEATS[AD_BEATS.length - 1]
    );
  }, [currentTime]);

  // Play real humanized Gemini TTS audio synced to 40s beat cues (on-demand + cached)
  useEffect(() => {
    if (!voiceEnabled || !isPlaying) {
      stopSharedNarrationAudio();
      if (!isPlaying) {
        lastSpokenBeatRef.current = null;
      }
      return;
    }

    if (lastSpokenBeatRef.current !== activeBeat.id) {
      lastSpokenBeatRef.current = activeBeat.id;
      stopSharedNarrationAudio();
      const beatText = activeBeat.voiceover;
      if (!beatText) return;

      let cancelled = false;
      setVoiceError(null);
      requestHumanizedNarration({
        mode: 'beat',
        text: beatText,
        voice: selectedVoice,
        style:
          'Natural, human, conversational voiceover artist with smooth pacing',
      })
        .then((res) => {
          if (cancelled) return;
          return playNarrationAudio(res.audioUrl, {
            onError: () => {
              if (!cancelled) {
                setVoiceError('Unable to play synthesized narration audio.');
              }
            },
          });
        })
        .catch((err) => {
          if (!cancelled) {
            setVoiceError(
              err instanceof Error
                ? err.message
                : 'Unable to load humanized narration.'
            );
          }
        });

      return () => {
        cancelled = true;
      };
    }
  }, [activeBeat, isPlaying, voiceEnabled, selectedVoice]);

  useEffect(() => {
    return () => {
      stopSharedNarrationAudio();
    };
  }, []);

  const handleScrub = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!timelineRef.current) return;
    const rect = timelineRef.current.getBoundingClientRect();
    const ratio = Math.min(
      1,
      Math.max(0, (e.clientX - rect.left) / rect.width)
    );
    lastSpokenBeatRef.current = null;
    onTimeChange(Number((ratio * TOTAL_AD_DURATION_SEC).toFixed(2)));
  };

  // Normalized sub-scene timing across 40 seconds
  const hookSubCut =
    currentTime < 2 ? 'server' : currentTime < 4 ? 'cloud' : 'laptop';
  const connectProgress =
    currentTime >= 14 ? Math.min(1, (currentTime - 14) / 4.5) : 0;
  const showFinalLockup = currentTime >= 35.5;

  const liveAssetCount = sharedData?.map?.assets?.length ?? 578;
  const liveLinkCount = sharedData?.map?.links?.length ?? 43;

  const renderVideoCanvas = () => (
    <div
      className={`relative w-full overflow-hidden bg-[#071420] text-white select-none ${
        aspectMode === '16:9'
          ? 'min-h-[410px] sm:min-h-0 sm:aspect-video'
          : 'min-h-[420px] sm:min-h-0 aspect-square max-w-[560px] mx-auto'
      }`}
    >
      <AnimatePresence initial={false}>
        {/* SCENE 1: HOOK (0-6s) */}
        {activeBeat.id === 'hook' && (
          <motion.div
            key="beat-hook"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease: NORMALIZED_EASE }}
            className="absolute inset-0 h-full w-full"
          >
            {hookSubCut === 'server' && (
              <div className="relative h-full w-full">
                <img
                  src={AD_ASSETS.serverRack}
                  alt="Enterprise data center server rack aisle"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#071420]/95 via-[#071420]/35 to-[#071420]/45" />
              </div>
            )}

            {hookSubCut === 'cloud' && (
              <div className="relative flex h-full w-full flex-col items-center justify-center bg-[#071420] px-6">
                <div className="grid grid-cols-3 gap-4 sm:gap-6 max-w-lg w-full">
                  {[
                    { name: 'AWS VPC-01', latency: '18ms', alert: false },
                    { name: 'Cloud Edge', latency: '412ms', alert: false },
                    { name: 'K8s Ingress', latency: 'Alert', alert: true },
                  ].map((node) => (
                    <div
                      key={node.name}
                      className={`rounded-lg border p-4 text-center transition-colors ${
                        node.alert
                          ? 'border-red-500/80 bg-red-950/40'
                          : 'border-[#244155] bg-[#0d1f2d]'
                      }`}
                    >
                      <Cloud
                        className={`mx-auto h-8 w-8 ${
                          node.alert ? 'text-red-400' : 'text-[#45aeff]'
                        }`}
                      />
                      <div className="mt-2 font-mono text-xs text-slate-200">
                        {node.name}
                      </div>
                      <div
                        className={`mt-1 font-mono text-[11px] tabular-nums ${
                          node.alert
                            ? 'text-red-400 font-semibold'
                            : 'text-[#9cb6ca]'
                        }`}
                      >
                        {node.latency}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {hookSubCut === 'laptop' && (
              <div className="relative h-full w-full">
                <img
                  src={AD_ASSETS.remoteLaptop}
                  alt="Remote endpoint laptop on dark slate desk"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-red-950/40" />
                <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 mx-auto max-w-md px-4">
                  <div className="rounded-lg border border-red-500 bg-[#071420]/95 p-4 shadow-2xl">
                    <div className="flex items-center gap-2.5 text-red-400">
                      <AlertTriangle className="h-5 w-5 shrink-0" />
                      <span className="font-mono text-xs font-semibold tracking-wide">
                        MONITORING DISCONNECTED
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm font-medium text-slate-100">
                      Alert fired, but CMDB, Security, ITAM &amp; Team Chat have zero context.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Disconnected Monitoring Indicator Ribbon */}
            <div className="absolute top-3.5 left-4 flex items-center gap-2 rounded-md border border-red-500/40 bg-[#071420]/90 px-3 py-1.5 text-[11px] font-mono">
              <Unlink2 className="h-3.5 w-3.5 text-red-400" />
              <span className="text-red-300 font-semibold">
                Monitoring Isolated
              </span>
              <span className="text-slate-600" aria-hidden="true">
                ·
              </span>
              <span className="text-slate-300">
                {hookSubCut === 'server'
                  ? 'No CMDB Sync'
                  : hookSubCut === 'cloud'
                    ? 'No Security Link'
                    : 'Missed Assets'}
              </span>
            </div>

            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/75 to-transparent p-5 sm:p-7">
              <p className="font-display text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-white text-center text-balance">
                {activeBeat.textOverlay}
              </p>
            </div>
          </motion.div>
        )}

        {/* SCENE 2: PROBLEM (6-14s) */}
        {activeBeat.id === 'problem' && (
          <motion.div
            key="beat-problem"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease: NORMALIZED_EASE }}
            className="absolute inset-0 grid h-full w-full grid-cols-1 sm:grid-cols-2 bg-[#071420]"
          >
            <div className="relative h-48 sm:h-full overflow-hidden border-b sm:border-b-0 sm:border-r border-[#244155]">
              <img
                src={AD_ASSETS.itAdmin}
                alt="Frustrated IT administrator managing overlapping alerts"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#071420]/90 via-transparent to-[#071420]/30" />
              <div className="absolute top-3 left-3 rounded bg-[#071420]/90 px-2.5 py-1 font-mono text-[11px] text-[#bfd3e2] border border-[#244155]">
                Monitoring Isolated from Ops &amp; Security
              </div>
            </div>

            <div className="relative flex flex-col justify-center gap-2.5 p-4 sm:p-6 bg-[#0a1926]">
              <div className="rounded-lg border border-amber-500/60 bg-[#071420] p-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-amber-300 flex items-center gap-1.5">
                    <Activity className="h-3.5 w-3.5" />
                    Infra Monitor (Siloed)
                  </span>
                  <span className="font-mono text-amber-400 tabular-nums">
                    CPU 94% Spike
                  </span>
                </div>
                <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-slate-400">
                  <Unlink2 className="h-3 w-3 text-amber-400" />
                  <span>Disconnected from CMDB, ITAM, ITOM &amp; Chats</span>
                </div>
              </div>

              <div className="rounded-lg border border-red-500/70 bg-[#071420] p-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-red-300 flex items-center gap-1.5">
                    <ShieldAlert className="h-3.5 w-3.5" />
                    Unlinked Security &amp; Assets
                  </span>
                  <span className="font-mono text-red-400">Assets Missed</span>
                </div>
                <p className="mt-1 text-[11px] text-slate-400">
                  Manual spreadsheets miss new nodes and delay incident triage.
                </p>
              </div>

              <div className="rounded-lg border border-[#263f52] bg-[#071420] p-3">
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-semibold text-slate-200 flex items-center gap-1.5">
                    <MessageSquare className="h-3.5 w-3.5 text-[#45aeff]" />
                    Fragmented Chat Escalation
                  </span>
                  <span className="font-mono text-red-400 tabular-nums">
                    No AI Context
                  </span>
                </div>
                <svg viewBox="0 0 220 32" className="h-7 w-full">
                  <polyline
                    fill="none"
                    stroke="#ff6c79"
                    strokeWidth="2"
                    points="0,26 28,22 52,25 78,10 104,19 132,5 158,15 184,4 220,8"
                  />
                </svg>
              </div>
            </div>

            <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/75 to-transparent px-5 py-4 sm:py-5">
              <p className="text-center font-display text-lg sm:text-2xl font-bold text-white text-balance">
                {activeBeat.textOverlay}
              </p>
            </div>
          </motion.div>
        )}

        {/* SCENE 3: NEXSIGHTS UNIFIED MONITORING (14-22s) */}
        {activeBeat.id === 'connect' && (
          <motion.div
            key="beat-connect"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease: NORMALIZED_EASE }}
            className="absolute inset-0 flex h-full w-full flex-col items-center justify-center bg-[#071420] px-4 sm:px-8 py-5 pb-14"
          >
            <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-4 mb-3.5 text-[11px] sm:text-xs font-mono text-[#bfd3e2]">
              <span className="inline-flex items-center gap-1.5 text-[#50e4c3]">
                <Cpu className="h-3.5 w-3.5" />
                Powered by AI
              </span>
              <Link2 className="h-3.5 w-3.5 text-[#45aeff]" />
              <span className="inline-flex items-center gap-1.5 text-[#73ccff]">
                <Database className="h-3.5 w-3.5" />
                Central CMDB
              </span>
              <Link2 className="h-3.5 w-3.5 text-[#45aeff]" />
              <span className="inline-flex items-center gap-1.5 text-[#73ccff]">
                <MapIcon className="h-3.5 w-3.5" />
                Street + Geo Map
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 max-w-3xl w-full">
              {[
                {
                  name: 'Infra + AI Monitoring',
                  role: 'Unified Telemetry',
                  icon: Activity,
                },
                {
                  name: 'Built-In Security',
                  role: 'NexVMDR · EDR · NexProtec',
                  icon: ShieldAlert,
                },
                {
                  name: 'CMDB · ITAM · ITOM',
                  role: 'Auto-Discovered Assets',
                  icon: Database,
                },
                {
                  name: 'Chats & Street/Geo Map',
                  role: 'Ops + Spatial Context',
                  icon: Globe2,
                },
              ].map((item) => {
                const Icon = item.icon;
                const lockedIn = connectProgress > 0.35;
                return (
                  <div
                    key={item.name}
                    className={`rounded-lg border p-3 text-center transition-all duration-500 ${
                      lockedIn
                        ? 'border-[#45aeff] bg-[#0d1f2d] translate-y-0 opacity-100'
                        : 'border-[#244155] bg-[#0a1926] translate-y-2 opacity-80'
                    }`}
                  >
                    <Icon className="mx-auto h-5 w-5 text-[#45aeff]" />
                    <div className="mt-1.5 font-display text-xs sm:text-sm font-semibold text-white">
                      {item.name}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#9cb6ca]">
                      {item.role}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 flex items-center gap-3 rounded-lg border border-[#226160] bg-[#0d343a]/80 px-4 py-2 text-xs text-[#69e5d1] font-mono tabular-nums">
              <NexSightsLogo className="h-5 w-auto" showWordmark={false} />
              <span>
                Auto-Discovery Active · {liveAssetCount.toLocaleString()} CMDB assets ·{' '}
                {liveLinkCount} topology links
              </span>
            </div>

            <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/70 to-transparent px-5 py-4">
              <p className="text-center font-display text-lg sm:text-2xl font-bold text-white text-balance">
                {activeBeat.textOverlay}
              </p>
            </div>
          </motion.div>
        )}

        {/* SCENE 4: LIVE UNIFIED CONSOLE (22-32s) */}
        {activeBeat.id === 'solution' && (
          <motion.div
            key="beat-solution"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease: NORMALIZED_EASE }}
            className="absolute inset-0 flex h-full w-full flex-col justify-center bg-[#071420] p-2.5 pb-12 sm:p-4 sm:pb-14"
          >
            <div className="mx-auto w-full max-w-4xl">
              <NexSightsConsoleMockup
                mode="ad"
                sharedUrl={sharedUrl}
                sharedData={sharedData}
                activeDiscipline={activeDiscipline}
                endpoints={INITIAL_ENDPOINTS}
                threats={INITIAL_THREATS}
                patchedPct={96}
                mitigatedCount={3}
                snapProgress={1}
              />
            </div>
            <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/75 to-transparent px-4 py-4">
              <p className="text-center font-display text-lg sm:text-2xl font-bold text-white text-balance">
                {activeBeat.textOverlay}
              </p>
            </div>
          </motion.div>
        )}

        {/* SCENE 5: CALL TO ACTION (32-40s) */}
        {activeBeat.id === 'cta' && (
          <motion.div
            key="beat-cta"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease: NORMALIZED_EASE }}
            className="absolute inset-0 flex h-full w-full flex-col justify-center bg-[#071420] p-2.5 sm:p-4"
          >
            {!showFinalLockup ? (
              <div className="relative h-full w-full flex flex-col justify-center overflow-hidden pb-12 sm:pb-14">
                <div className="mx-auto w-full max-w-4xl">
                  <NexSightsConsoleMockup
                    mode="ad"
                    sharedUrl={sharedUrl}
                    sharedData={sharedData}
                    activeDiscipline={activeDiscipline}
                    endpoints={INITIAL_ENDPOINTS}
                    threats={INITIAL_THREATS}
                    patchedPct={96}
                    mitigatedCount={3}
                    highlightStats
                  />
                </div>
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/75 to-transparent px-4 py-4">
                  <p className="text-center font-display text-lg sm:text-2xl font-bold text-white text-balance">
                    &ldquo;{activeBeat.voiceover}&rdquo;
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex h-full flex-col items-center justify-center text-center px-4">
                <div className="mb-4">
                  <NexSightsLogo className="h-11 w-auto" />
                </div>
                <div className="flex flex-wrap items-center justify-center gap-4 text-xs sm:text-sm font-mono text-slate-300 mb-5">
                  <span className="text-[#50e4c3] font-semibold tabular-nums">
                    96% fully patched
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#73ccff] font-semibold tabular-nums">
                    3 threats mitigated
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#bfd3e2] tabular-nums">
                    {liveAssetCount.toLocaleString()} auto-discovered CMDB assets
                  </span>
                </div>
                <p className="font-display text-lg sm:text-2xl font-semibold text-white text-balance mb-5">
                  {activeBeat.textOverlay}
                </p>
                <button
                  type="button"
                  onClick={onLearnMore}
                  className="rounded-lg bg-[#1E5BD8] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#2F8BFF] transition-colors cursor-pointer whitespace-nowrap"
                >
                  {activeBeat.ctaButton ?? 'Learn More'}
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Timecode Indicator */}
      <div className="pointer-events-none absolute top-3 right-3 flex items-center gap-2 rounded bg-[#071420]/85 px-2.5 py-1 text-[11px] font-mono text-[#bfd3e2] border border-[#244155]">
        <span>{activeBeat.timeRange}</span>
        <span aria-hidden="true">·</span>
        <span className="tabular-nums">{currentTime.toFixed(1)}s / 40.0s</span>
      </div>
    </div>
  );

  return (
    <div className="w-full rounded-xl border border-slate-200 bg-white overflow-hidden">
      {/* Player Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:px-5 bg-slate-50/70">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              unlockAudioOnGesture();
              onTogglePlay();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {isPlaying ? (
              <>
                <Pause className="h-3.5 w-3.5" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" />
                <span>Play 40s Ad</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              unlockAudioOnGesture();
              lastSpokenBeatRef.current = null;
              onRestart();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Restart</span>
          </button>

          <button
            type="button"
            onClick={() => {
              unlockAudioOnGesture();
              setVoiceError(null);
              lastSpokenBeatRef.current = null;
              setVoiceEnabled((v) => !v);
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              voiceEnabled
                ? 'border-blue-600 bg-blue-50 text-blue-700'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            {voiceEnabled ? (
              <>
                <Volume2 className="h-3.5 w-3.5" />
                <span>Human Narration ({selectedVoice})</span>
              </>
            ) : (
              <>
                <VolumeX className="h-3.5 w-3.5" />
                <span>Muted (85% Feed)</span>
              </>
            )}
          </button>
          {voiceError && (
            <span className="text-xs text-red-600 font-medium" role="alert">
              {voiceError}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-0.5">
            <button
              type="button"
              onClick={() => setAspectMode('16:9')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                aspectMode === '16:9'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Monitor className="h-3.5 w-3.5" />
              <span>16:9</span>
            </button>
            <button
              type="button"
              onClick={() => setAspectMode('1:1')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                aspectMode === '1:1'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" />
              <span>1:1 Feed</span>
            </button>
          </div>

          <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('stage')}
              className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                viewMode === 'stage'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Stage
            </button>
            <button
              type="button"
              onClick={() => setViewMode('facebook')}
              className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                viewMode === 'facebook'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Facebook Card
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleLoop}
            aria-pressed={loopEnabled}
            className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              loopEnabled
                ? 'border-slate-300 bg-slate-100 text-slate-900'
                : 'border-slate-200 bg-white text-slate-500'
            }`}
          >
            Loop: {loopEnabled ? 'On' : 'Off'}
          </button>
        </div>
      </div>

      {/* Stage or Facebook Feed Frame */}
      <div className="bg-slate-900/95 p-3 sm:p-5">
        {viewMode === 'facebook' ? (
          <div className="mx-auto max-w-2xl rounded-xl border border-slate-200 bg-white text-slate-900 overflow-hidden shadow-lg">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <NexSightsLogo className="h-7 w-auto" showWordmark={false} />
                <div>
                  <div className="text-sm font-semibold text-slate-900">
                    NexSightS
                  </div>
                  <div className="text-xs text-slate-500">
                    Sponsored · IT &amp; Security Operations
                  </div>
                </div>
              </div>
              <span className="text-xs font-medium text-slate-500">
                40s Video Ad
              </span>
            </div>

            <div className="px-4 py-3 text-sm text-slate-700 leading-relaxed">
              Disconnected monitoring slows every team down. NexSightS Unified
              Monitoring unites Infrastructure Monitoring with built-in Security,
              powered by AI—integrating CMDB, ITAM, ITOM, team chats, and Street
              plus Geo Maps with automatic asset discovery so zero assets are missed.
            </div>

            {renderVideoCanvas()}

            <div className="flex items-center justify-between gap-4 bg-slate-50 px-4 py-3 border-t border-slate-200">
              <div className="min-w-0">
                <div className="text-xs text-slate-500">nexsights.io</div>
                <div className="text-sm font-semibold text-slate-900 truncate">
                  Try NexSightS Free • No Credit Card Required
                </div>
              </div>
              <button
                type="button"
                onClick={onLearnMore}
                className="rounded-md bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Learn More
              </button>
            </div>

            <div className="grid grid-cols-3 border-t border-slate-200 text-xs font-medium text-slate-600">
              <div className="flex items-center justify-center gap-1.5 py-2.5">
                <ThumbsUp className="h-3.5 w-3.5" />
                <span>Like</span>
              </div>
              <div className="flex items-center justify-center gap-1.5 py-2.5">
                <MessageSquare className="h-3.5 w-3.5" />
                <span>Comment</span>
              </div>
              <div className="flex items-center justify-center gap-1.5 py-2.5">
                <Share2 className="h-3.5 w-3.5" />
                <span>Share</span>
              </div>
            </div>
          </div>
        ) : (
          renderVideoCanvas()
        )}
      </div>

      {/* Scrubbable 40s Timeline & 5 Connected Beat Jump Buttons */}
      <div className="border-t border-slate-200 bg-white px-4 py-3.5 sm:px-5">
        <div
          ref={timelineRef}
          onClick={handleScrub}
          role="slider"
          aria-label="40 second ad playback timeline"
          aria-valuemin={0}
          aria-valuemax={TOTAL_AD_DURATION_SEC}
          aria-valuenow={Number(currentTime.toFixed(1))}
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') {
              onTimeChange(Math.min(TOTAL_AD_DURATION_SEC, currentTime + 1));
            } else if (e.key === 'ArrowLeft') {
              onTimeChange(Math.max(0, currentTime - 1));
            }
          }}
          className="relative h-3 w-full cursor-pointer rounded-full bg-slate-100 overflow-hidden"
        >
          <div
            className="h-full bg-blue-600 transition-[width] duration-75"
            style={{ width: `${(currentTime / TOTAL_AD_DURATION_SEC) * 100}%` }}
          />
          {[6, 14, 22, 32].map((sec) => (
            <div
              key={sec}
              className="absolute top-0 bottom-0 w-0.5 bg-white/90"
              style={{ left: `${(sec / TOTAL_AD_DURATION_SEC) * 100}%` }}
            />
          ))}
        </div>

        <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
          {AD_BEATS.map((beat) => {
            const isActive = activeBeat.id === beat.id;
            return (
              <button
                key={beat.id}
                type="button"
                onClick={() => {
                  lastSpokenBeatRef.current = null;
                  onJumpToBeat(beat);
                }}
                className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left transition-colors cursor-pointer ${
                  isActive
                    ? 'border-blue-600 bg-blue-50/70 text-slate-900'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <span className="text-xs font-semibold truncate">
                  {beat.label}
                </span>
                <span className="font-mono text-[11px] text-slate-500 tabular-nums whitespace-nowrap shrink-0">
                  {beat.timeRange}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
