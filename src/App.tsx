import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ExternalLink, Eye } from 'lucide-react';
import { AdMotionPlayer } from './components/AdMotionPlayer';
import { NexSightsConsoleMockup } from './components/NexSightsConsoleMockup';
import { NexSightsLogo } from './components/NexSightsLogo';
import { StoryboardSection } from './components/StoryboardSection';
import { TrialSection } from './components/TrialSection';
import {
  AD_BEATS,
  AdBeat,
  DisciplineId,
  EnvironmentType,
  INITIAL_ENDPOINTS,
  INITIAL_THREATS,
  SHARED_VIEW_ONLY_URL,
  TOTAL_AD_DURATION_SEC,
} from './data/adScriptData';
import { SharedViewPayload } from './types/sharedView';
import { NarratorVoice } from './utils/narrationAudio';

function getInitialSharedUrl(): string {
  if (typeof window === 'undefined') return SHARED_VIEW_ONLY_URL;
  const params = new URLSearchParams(window.location.search);
  const fromQuery = params.get('sharedUrl')?.trim();
  return fromQuery && fromQuery.length > 0 ? fromQuery : SHARED_VIEW_ONLY_URL;
}

export default function App() {
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [loopEnabled, setLoopEnabled] = useState(true);

  const [sharedUrl, setSharedUrl] = useState<string>(getInitialSharedUrl);
  const [sharedData, setSharedData] = useState<SharedViewPayload | null>(null);
  const [sharedLoading, setSharedLoading] = useState<boolean>(true);
  const [sharedError, setSharedError] = useState<string | null>(null);
  const [autoRefresh, setAutoRefresh] = useState<boolean>(true);
  const [selectedVoice, setSelectedVoice] = useState<NarratorVoice>('Kore');

  const [activeDiscipline, setActiveDiscipline] =
    useState<DisciplineId>('overview');
  const [envFilter, setEnvFilter] = useState<'All' | EnvironmentType>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const lastFrameRef = useRef<number | null>(null);
  const playerAnchorRef = useRef<HTMLElement | null>(null);
  const consoleAnchorRef = useRef<HTMLElement | null>(null);

  const fetchSharedView = useCallback(async (targetUrl: string) => {
    setSharedLoading(true);
    setSharedError(null);
    try {
      const response = await fetch('/api/shared-view', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: targetUrl }),
      });

      const payload = (await response.json()) as SharedViewPayload & {
        error?: string;
      };

      if (!response.ok) {
        setSharedError(
          payload.error || 'Unable to load the shared NexSightS URL.'
        );
        return;
      }

      setSharedData(payload);
    } catch {
      setSharedError('Network error while fetching live shared view.');
    } finally {
      setSharedLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSharedView(sharedUrl);

    if (!autoRefresh) return;
    const timer = window.setInterval(() => {
      fetchSharedView(sharedUrl);
    }, 30000);
    return () => window.clearInterval(timer);
  }, [sharedUrl, autoRefresh, fetchSharedView]);

  const handleUpdateSharedUrl = (nextUrl: string) => {
    setSharedUrl(nextUrl);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (nextUrl === SHARED_VIEW_ONLY_URL) {
        url.searchParams.delete('sharedUrl');
      } else {
        url.searchParams.set('sharedUrl', nextUrl);
      }
      window.history.replaceState({}, '', url.toString());
    }
  };

  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setIsPlaying(false);
    }
  }, []);

  useEffect(() => {
    if (!isPlaying) {
      lastFrameRef.current = null;
      return;
    }

    let rafId = 0;
    let lastEmit = performance.now();

    const tick = (now: number) => {
      if (lastFrameRef.current === null) {
        lastFrameRef.current = now;
      }

      if (now - lastEmit >= 80) {
        const dt = (now - lastFrameRef.current) / 1000;
        lastFrameRef.current = now;
        lastEmit = now;

        setCurrentTime((prev) => {
          const next = prev + dt;
          if (next >= TOTAL_AD_DURATION_SEC) {
            if (loopEnabled) {
              return next % TOTAL_AD_DURATION_SEC;
            }
            setIsPlaying(false);
            return TOTAL_AD_DURATION_SEC;
          }
          return next;
        });
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, loopEnabled]);

  const activeBeat = useMemo(() => {
    return (
      AD_BEATS.find(
        (b) => currentTime >= b.startSec && currentTime < b.endSec
      ) ?? AD_BEATS[AD_BEATS.length - 1]
    );
  }, [currentTime]);

  const handleTogglePlay = () => {
    if (!isPlaying && currentTime >= TOTAL_AD_DURATION_SEC) {
      setCurrentTime(0);
    }
    setIsPlaying((prev) => !prev);
  };

  const handleRestart = () => {
    setCurrentTime(0);
    setIsPlaying(true);
  };

  const handleJumpToBeat = (beat: AdBeat) => {
    setCurrentTime(beat.startSec);
    setIsPlaying(true);
    playerAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleLearnMore = () => {
    consoleAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6 lg:px-8">
          <a
            href="#player"
            className="whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700"
          >
            <NexSightsLogo className="h-6 w-auto" darkText />
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a
              href="#player"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Ad Player
            </a>
            <a
              href="#console"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Console
            </a>
            <a
              href="#storyboard"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Storyboard
            </a>
            <a
              href="#targeting"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Targeting
            </a>
          </nav>

          <div className="shrink-0">
            <a
              href="#trial"
              className="inline-flex items-center rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
            >
              Try Free
            </a>
          </div>
        </div>
      </header>

      <main>
        <section
          id="player"
          ref={playerAnchorRef}
          className="mx-auto max-w-6xl px-4 pt-10 pb-14 sm:px-6 sm:pt-14 sm:pb-16 lg:px-8"
        >
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between mb-8">
            <div className="max-w-3xl">
              <p className="text-xs font-medium text-blue-700 mb-2">
                Solving Disconnected Monitoring · Powered by AI · Built-In Central CMDB
              </p>
              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 text-balance">
                Stop monitoring in silos. Unify infrastructure, security, and every asset automatically.
              </h1>
              <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
                When monitoring is disconnected from your other tools, blind spots multiply. NexSightS Unified Monitoring integrates infrastructure monitoring with built-in security, powered by AI—connecting CMDB, ITAM, ITOM, team chats, and Street plus Geo Maps while auto-discovering every asset directly into your Central CMDB so nothing is missed.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <a
                href={sharedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 transition-colors whitespace-nowrap"
              >
                <Eye className="h-3.5 w-3.5 text-blue-700" />
                <span>Open View-Only Console</span>
                <ExternalLink className="h-3.5 w-3.5 text-slate-500" />
              </a>
            </div>
          </div>

          <AdMotionPlayer
            currentTime={currentTime}
            isPlaying={isPlaying}
            loopEnabled={loopEnabled}
            sharedUrl={sharedUrl}
            sharedData={sharedData}
            selectedVoice={selectedVoice}
            activeDiscipline={activeDiscipline}
            onToggleLoop={() => setLoopEnabled((l) => !l)}
            onTimeChange={(t) => {
              setCurrentTime(t);
            }}
            onTogglePlay={handleTogglePlay}
            onRestart={handleRestart}
            onJumpToBeat={(beat) => {
              setCurrentTime(beat.startSec);
              setIsPlaying(true);
            }}
            onLearnMore={handleLearnMore}
          />
        </section>

        <section
          id="console"
          ref={consoleAnchorRef}
          className="border-t border-slate-200 bg-white py-14 sm:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between mb-8">
              <div className="max-w-2xl">
                <p className="text-xs font-medium text-blue-700 mb-2">
                  Live NexSightS Shared View · Built-In Central CMDB
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
                  Live Unified Monitoring, Security &amp; Central CMDB
                </h2>
              </div>
              <p className="text-sm text-slate-600 max-w-md">
                Switch between Geo Map and Street Map, inspect auto-discovered CMDB assets, or hear an AI-humanized briefing of your fleet.
              </p>
            </div>

            <NexSightsConsoleMockup
              mode="explorer"
              sharedUrl={sharedUrl}
              onChangeSharedUrl={handleUpdateSharedUrl}
              onResetDefaultUrl={() => handleUpdateSharedUrl(SHARED_VIEW_ONLY_URL)}
              sharedData={sharedData}
              sharedLoading={sharedLoading}
              sharedError={sharedError}
              onRefreshShared={() => fetchSharedView(sharedUrl)}
              autoRefresh={autoRefresh}
              onToggleAutoRefresh={() => setAutoRefresh((a) => !a)}
              selectedVoice={selectedVoice}
              onVoiceChange={setSelectedVoice}
              activeDiscipline={activeDiscipline}
              onSelectDiscipline={setActiveDiscipline}
              endpoints={INITIAL_ENDPOINTS}
              threats={INITIAL_THREATS}
              patchedPct={96}
              mitigatedCount={3}
              envFilter={envFilter}
              onEnvFilterChange={setEnvFilter}
              searchQuery={searchQuery}
              onSearchQueryChange={setSearchQuery}
            />
          </div>
        </section>

        <StoryboardSection
          activeBeatId={activeBeat.id}
          selectedVoice={selectedVoice}
          onVoiceChange={setSelectedVoice}
          onSelectBeat={handleJumpToBeat}
        />

        <TrialSection sharedUrl={sharedUrl} />
      </main>

      <footer className="border-t border-slate-200 bg-white py-8">
        <div className="mx-auto flex max-w-6xl flex-col sm:flex-row items-start sm:items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 text-xs text-slate-500">
          <div className="flex items-center gap-3">
            <NexSightsLogo className="h-5 w-auto" darkText />
            <span aria-hidden="true">·</span>
            <span>From finding to fixed—automatically.</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <a
              href={sharedUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-slate-900 hover:underline underline-offset-4"
            >
              Shared View (View Only)
            </a>
            <a href="#storyboard" className="hover:text-slate-900 hover:underline underline-offset-4">
              Ad Script
            </a>
            <a href="#trial" className="hover:text-slate-900 hover:underline underline-offset-4">
              Free Trial
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
