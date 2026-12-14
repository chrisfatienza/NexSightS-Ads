import React, { useMemo, useState } from 'react';
import {
  Activity,
  Check,
  Copy,
  ExternalLink,
  Eye,
  Lock,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Square,
  Volume2,
} from 'lucide-react';
import {
  DisciplineId,
  EndpointRecord,
  EnvironmentType,
  ThreatEvent,
} from '../data/adScriptData';
import {
  SharedGeoAsset,
  SharedViewPayload,
  STATE_COLORS,
  STATE_LABELS,
} from '../types/sharedView';
import {
  NarratorVoice,
  playNarrationAudio,
  requestHumanizedNarration,
  stopSharedNarrationAudio,
  unlockAudioOnGesture,
} from '../utils/narrationAudio';
import { LiveGeoMapCanvas } from './LiveGeoMapCanvas';
import { NexSightsLogo } from './NexSightsLogo';

interface NexSightsConsoleMockupProps {
  mode: 'ad' | 'explorer';
  sharedUrl: string;
  onChangeSharedUrl?: (nextUrl: string) => void;
  onResetDefaultUrl?: () => void;
  sharedData: SharedViewPayload | null;
  sharedLoading?: boolean;
  sharedError?: string | null;
  onRefreshShared?: () => void;
  autoRefresh?: boolean;
  onToggleAutoRefresh?: () => void;
  selectedVoice?: NarratorVoice;
  onVoiceChange?: (voice: NarratorVoice) => void;
  activeDiscipline?: DisciplineId;
  onSelectDiscipline?: (id: DisciplineId) => void;
  endpoints: EndpointRecord[];
  threats: ThreatEvent[];
  patchedPct: number;
  mitigatedCount: number;
  envFilter?: 'All' | EnvironmentType;
  onEnvFilterChange?: (env: 'All' | EnvironmentType) => void;
  searchQuery?: string;
  onSearchQueryChange?: (q: string) => void;
  highlightStats?: boolean;
  snapProgress?: number;
}

const DISCIPLINES: Array<{
  id: DisciplineId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'overview', label: 'Overview', icon: ShieldCheck },
  { id: 'nexvmdr', label: 'NexVMDR', icon: RefreshCw },
  { id: 'edr', label: 'EDR', icon: ShieldAlert },
  { id: 'nexprotec', label: 'NexProtec', icon: Lock },
  { id: 'monitoring', label: 'Unified Monitoring', icon: Activity },
];

export const NexSightsConsoleMockup: React.FC<NexSightsConsoleMockupProps> = React.memo(({
  mode,
  sharedUrl,
  onChangeSharedUrl,
  onResetDefaultUrl,
  sharedData,
  sharedLoading = false,
  sharedError = null,
  onRefreshShared,
  autoRefresh = true,
  onToggleAutoRefresh,
  selectedVoice = 'Kore',
  onVoiceChange,
  activeDiscipline = 'overview',
  onSelectDiscipline,
  endpoints,
  threats,
  patchedPct,
  mitigatedCount,
  searchQuery = '',
  onSearchQueryChange,
  highlightStats = false,
  snapProgress = 1,
}) => {
  const isAd = mode === 'ad';
  const [urlDraft, setUrlDraft] = useState(sharedUrl);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [layerFilter, setLayerFilter] = useState<string>('all');
  const [stateFilter, setStateFilter] = useState<'all' | 0 | 1 | 2 | 3>('all');
  const [fitMode, setFitMode] = useState<'cluster' | 'world'>('cluster');
  const [selectedAsset, setSelectedAsset] = useState<SharedGeoAsset | null>(
    null
  );

  // Humanized Live Briefing audio & script state
  const [briefingScript, setBriefingScript] = useState<string | null>(null);
  const [briefingLoading, setBriefingLoading] = useState(false);
  const [briefingPlaying, setBriefingPlaying] = useState(false);
  const [briefingError, setBriefingError] = useState<string | null>(null);

  React.useEffect(() => {
    setUrlDraft(sharedUrl);
  }, [sharedUrl]);

  React.useEffect(() => {
    return () => {
      stopSharedNarrationAudio();
    };
  }, []);

  const geoAssets: SharedGeoAsset[] = sharedData?.map?.assets ?? [];
  const geoLinks = sharedData?.map?.links ?? [];

  const liveCounts = useMemo(() => {
    if (sharedData?.map?.assets) {
      const counts: [number, number, number, number] = [0, 0, 0, 0];
      for (const a of sharedData.map.assets) {
        counts[a.state] = (counts[a.state] ?? 0) + 1;
      }
      return {
        total: sharedData.map.assets.length,
        counts,
      };
    }
    if (sharedData?.groups) {
      const counts: [number, number, number, number] = [0, 0, 0, 0];
      for (const g of sharedData.groups) {
        for (let i = 0; i < 4; i++) counts[i] += g.counts[i] ?? 0;
      }
      return {
        total: counts.reduce((a, b) => a + b, 0),
        counts,
      };
    }
    return null;
  }, [sharedData]);

  const availableTypes = useMemo(() => {
    const set = new Set<string>();
    for (const a of geoAssets) {
      if (a.type) set.add(a.type);
    }
    return Array.from(set).sort();
  }, [geoAssets]);

  const filteredGeoAssets = useMemo(() => {
    return geoAssets.filter((a) => {
      const matchLayer = layerFilter === 'all' || a.type === layerFilter;
      const matchState = stateFilter === 'all' || a.state === stateFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchQuery =
        q === '' ||
        a.name.toLowerCase().includes(q) ||
        a.id.toLowerCase().includes(q) ||
        a.type.toLowerCase().includes(q);
      return matchLayer && matchState && matchQuery;
    });
  }, [geoAssets, layerFilter, stateFilter, searchQuery]);

  const updatedLabel = sharedData?.stamp
    ? `Updated ${new Date(sharedData.stamp * 1000).toLocaleTimeString()}`
    : null;

  const stopBriefingAudio = () => {
    stopSharedNarrationAudio();
    setBriefingPlaying(false);
  };

  const handleNarrateBriefing = async (
    focusAsset: SharedGeoAsset | null = selectedAsset,
    focusFit: 'cluster' | 'world' = fitMode
  ) => {
    if (briefingPlaying && focusAsset === selectedAsset && focusFit === fitMode) {
      stopBriefingAudio();
      return;
    }

    unlockAudioOnGesture();
    stopBriefingAudio();
    setBriefingLoading(true);
    setBriefingError(null);

    try {
      const result = await requestHumanizedNarration({
        mode: 'briefing',
        voice: selectedVoice,
        style:
          'Warm, natural, reassuring operations briefing spoken in plain English',
        context: {
          title: sharedData?.title ?? 'GeoMap',
          scope: sharedData?.scope ?? 'All sites',
          totalAssets: liveCounts?.total ?? endpoints.length,
          healthy: liveCounts?.counts[0] ?? 5,
          warning: liveCounts?.counts[1] ?? 1,
          critical: liveCounts?.counts[2] ?? 0,
          unknown: liveCounts?.counts[3] ?? 0,
          patchedPct,
          mitigatedCount,
          fitMode: focusFit,
          selectedAsset: focusAsset
            ? {
                name: focusAsset.name,
                type: focusAsset.type,
                state: STATE_LABELS[focusAsset.state],
                lat: focusAsset.lat,
                lon: focusAsset.lon,
              }
            : null,
        },
      });

      setBriefingScript(result.script);
      setBriefingPlaying(true);
      await playNarrationAudio(result.audioUrl, {
        onEnded: () => setBriefingPlaying(false),
        onError: () => {
          setBriefingPlaying(false);
          setBriefingError('Unable to play synthesized briefing audio.');
        },
      });
    } catch (err) {
      setBriefingPlaying(false);
      setBriefingError(
        err instanceof Error
          ? err.message
          : 'Unable to synthesize live briefing.'
      );
    } finally {
      setBriefingLoading(false);
    }
  };

  const handleCopySharedUrl = async () => {
    try {
      await navigator.clipboard.writeText(sharedUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 1800);
    } catch {
      setCopiedUrl(false);
    }
  };

  const handleApplyUrl = (e: React.FormEvent) => {
    e.preventDefault();
    if (urlDraft.trim()) {
      onChangeSharedUrl?.(urlDraft.trim());
    }
  };

  return (
    <div
      className={`w-full overflow-hidden rounded-xl border border-[#244155] bg-[#071420] text-[#e7f5ff] ${
        isAd ? 'shadow-2xl' : ''
      }`}
    >
      {/* Top Console Header matching NexSightS Shared View */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#244155] bg-[#0a1926] px-4 py-3 sm:px-5">
        <div className="flex items-center gap-3 min-w-0">
          <NexSightsLogo className="h-6 w-auto" />
          <span className="h-5 w-px bg-[#365061]" aria-hidden="true" />
          <span className="text-xs sm:text-sm text-[#bfd3e2] truncate">
            {sharedData
              ? `${sharedData.title} · ${sharedData.scope}`
              : 'Shared view'}
          </span>
          {updatedLabel && !isAd && (
            <span className="hidden md:inline font-mono text-xs text-[#9cb6ca] tabular-nums">
              {updatedLabel}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#69e5d1] whitespace-nowrap">
            <Eye className="h-3.5 w-3.5" />
            <span>View only</span>
          </span>
        </div>

        {/* Four disciplines snapping together */}
        <div
          className="flex flex-wrap items-center gap-1 rounded-lg bg-[#071420] p-1 border border-[#263f52]"
          style={{
            transform: isAd ? `scale(${0.96 + 0.04 * snapProgress})` : undefined,
            opacity: isAd ? Math.min(1, 0.35 + snapProgress * 0.65) : 1,
          }}
        >
          {DISCIPLINES.map((d) => {
            const Icon = d.icon;
            const active = activeDiscipline === d.id;
            return (
              <button
                key={d.id}
                type="button"
                disabled={isAd}
                onClick={() => onSelectDiscipline?.(d.id)}
                className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#1E5BD8] text-white'
                    : 'text-[#9cb6ca] hover:text-white hover:bg-[#0d1f2d]'
                } ${isAd ? 'cursor-default' : 'cursor-pointer'}`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{d.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Dynamic Shared View URL Bar (Explorer Mode) */}
      {!isAd && (
        <div className="border-b border-[#244155] bg-[#0d1f2d]/85 px-4 py-3 sm:px-5 space-y-2.5">
          <form
            onSubmit={handleApplyUrl}
            className="flex flex-col lg:flex-row lg:items-center gap-2.5"
          >
            <label
              htmlFor="dynamic-shared-url"
              className="text-xs font-medium text-[#bfd3e2] shrink-0"
            >
              Dynamic Shared URL:
            </label>
            <input
              id="dynamic-shared-url"
              type="url"
              value={urlDraft}
              onChange={(e) => setUrlDraft(e.target.value)}
              placeholder="https://www.unified-monitoring.nexsights.co/shared.html#<token>"
              className="flex-1 min-w-0 rounded-md border border-[#263f52] bg-[#071420] px-3 py-1.5 font-mono text-xs text-[#73ccff] placeholder:text-[#6e8ba0] focus:border-[#45aeff] focus:outline-none"
            />
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="submit"
                disabled={sharedLoading}
                className="rounded-md bg-[#1E5BD8] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#2F8BFF] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
              >
                {sharedLoading ? 'Loading...' : 'Load View'}
              </button>
              <button
                type="button"
                onClick={onRefreshShared}
                disabled={sharedLoading}
                className="inline-flex items-center gap-1 rounded-md border border-[#263f52] bg-[#071420] px-2.5 py-1.5 text-xs font-medium text-[#bfd3e2] hover:text-white hover:border-[#45aeff] transition-colors cursor-pointer whitespace-nowrap"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${sharedLoading ? 'animate-spin' : ''}`}
                />
                <span>Refresh</span>
              </button>
              <button
                type="button"
                onClick={onToggleAutoRefresh}
                className={`rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  autoRefresh
                    ? 'border-[#226160] bg-[#0d343a] text-[#69e5d1]'
                    : 'border-[#263f52] bg-[#071420] text-[#9cb6ca]'
                }`}
              >
                Auto 30s: {autoRefresh ? 'On' : 'Off'}
              </button>
              <button
                type="button"
                onClick={onResetDefaultUrl}
                title="Reset to default shared URL"
                className="inline-flex items-center gap-1 rounded-md border border-[#263f52] bg-[#071420] px-2.5 py-1.5 text-xs font-medium text-[#9cb6ca] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset</span>
              </button>
              <button
                type="button"
                onClick={handleCopySharedUrl}
                className="inline-flex items-center gap-1 rounded-md border border-[#263f52] bg-[#071420] px-2.5 py-1.5 text-xs font-medium text-[#bfd3e2] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                {copiedUrl ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#50e4c3]" />
                    <span className="text-[#50e4c3]">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
              <a
                href={sharedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-md border border-[#263f52] bg-[#071420] px-2.5 py-1.5 text-xs font-semibold text-white hover:border-[#45aeff] transition-colors whitespace-nowrap"
              >
                <span>Open Direct</span>
                <ExternalLink className="h-3.5 w-3.5 text-[#73ccff]" />
              </a>
            </div>
          </form>

          {/* Humanized Live Briefing Strip */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-lg border border-[#244155] bg-[#071420]/90 px-3.5 py-2.5 text-xs">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-[#9cb6ca]">
                <span className="font-semibold text-[#e7f5ff]">
                  Humanized Briefing
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {briefingScript
                    ? 'Live natural narration ready'
                    : 'Turn live shared telemetry into plain-English spoken narration'}
                </span>
              </div>
              {briefingScript && (
                <p className="mt-1 text-sm text-[#e7f5ff] leading-relaxed">
                  &ldquo;{briefingScript}&rdquo;
                </p>
              )}
              {briefingError && (
                <p className="mt-1 text-xs text-[#ffb4bc]" role="alert">
                  {briefingError}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {onVoiceChange && (
                <select
                  aria-label="Briefing narrator voice"
                  value={selectedVoice}
                  onChange={(e) => {
                    stopBriefingAudio();
                    onVoiceChange(e.target.value as NarratorVoice);
                  }}
                  className="h-8 rounded-md border border-[#263f52] bg-[#0a1926] px-2.5 text-xs text-[#e7f5ff] focus:border-[#45aeff] focus:outline-none"
                >
                  <option value="Kore">Kore</option>
                  <option value="Puck">Puck</option>
                  <option value="Charon">Charon</option>
                  <option value="Zephyr">Zephyr</option>
                </select>
              )}
              <button
                type="button"
                disabled={briefingLoading}
                onClick={() =>
                  briefingPlaying
                    ? stopBriefingAudio()
                    : handleNarrateBriefing(selectedAsset, fitMode)
                }
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  briefingPlaying
                    ? 'bg-[#0d343a] text-[#69e5d1] border border-[#226160]'
                    : 'bg-[#1E5BD8] text-white hover:bg-[#2F8BFF] disabled:opacity-60'
                }`}
              >
                {briefingPlaying ? (
                  <>
                    <Square className="h-3.5 w-3.5" />
                    <span>Stop Briefing</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>
                      {briefingLoading
                        ? 'Narrating...'
                        : 'Narrate Live View'}
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>

          {sharedError && (
            <div
              role="alert"
              className="rounded-md border border-[#ff6c79]/40 bg-[#ff6c79]/10 px-3 py-2 text-xs text-[#ffb4bc]"
            >
              {sharedError}
            </div>
          )}
        </div>
      )}

      {/* Primary KPI Strip */}
      <div
        className={`grid border-b border-[#263f52] divide-y lg:divide-y-0 lg:divide-x divide-[#263f52] ${
          isAd ? 'grid-cols-4 divide-x divide-y-0' : 'grid-cols-2 lg:grid-cols-5'
        }`}
      >
        <div
          className={`${isAd ? 'px-3 py-2' : 'px-4 py-3.5 sm:px-5'} transition-all duration-300 ${
            highlightStats
              ? 'bg-[#0d343a]/70 ring-1 ring-inset ring-[#50e4c3]/60'
              : 'bg-[#0d1f2d]/60'
          }`}
        >
          <div className="text-[11px] sm:text-xs text-[#abc3d4] truncate">
            Patch Compliance
          </div>
          <div className="mt-0.5 flex items-baseline gap-1.5 flex-wrap">
            <span
              className={`font-mono font-semibold text-[#50e4c3] tabular-nums ${
                isAd ? 'text-base sm:text-lg' : 'text-2xl'
              }`}
            >
              {patchedPct}%
            </span>
            <span className="text-[11px] sm:text-xs font-medium text-[#69e5d1]">
              fully patched
            </span>
          </div>
        </div>

        <div
          className={`${isAd ? 'px-3 py-2' : 'px-4 py-3.5 sm:px-5'} transition-all duration-300 ${
            highlightStats
              ? 'bg-[#0b2a6b]/70 ring-1 ring-inset ring-[#45aeff]/70'
              : 'bg-[#0d1f2d]/60'
          }`}
        >
          <div className="text-[11px] sm:text-xs text-[#abc3d4] truncate">
            Active Defense
          </div>
          <div className="mt-0.5 flex items-baseline gap-1.5 flex-wrap">
            <span
              className={`font-mono font-semibold text-[#73ccff] tabular-nums ${
                isAd ? 'text-base sm:text-lg' : 'text-2xl'
              }`}
            >
              {mitigatedCount}
            </span>
            <span className="text-[11px] sm:text-xs font-medium text-[#bfd3e2]">
              threats mitigated
            </span>
          </div>
        </div>

        <div className={`${isAd ? 'px-3 py-2' : 'px-4 py-3.5 sm:px-5'} bg-[#0d1f2d]/60`}>
          <div className="text-[11px] sm:text-xs text-[#abc3d4] truncate">
            {liveCounts ? 'Central CMDB (Auto-Discovered)' : 'Central CMDB Assets'}
          </div>
          <div className="mt-0.5 flex items-baseline gap-1.5 flex-wrap">
            <span
              className={`font-mono font-semibold text-white tabular-nums ${
                isAd ? 'text-base sm:text-lg' : 'text-2xl'
              }`}
            >
              {liveCounts ? liveCounts.total.toLocaleString() : endpoints.length}
            </span>
            <span className="text-[11px] sm:text-xs text-[#9cb6ca] truncate">
              {sharedData?.scope ?? 'Zero missed'}
            </span>
          </div>
        </div>

        <div className={`${isAd ? 'px-3 py-2' : 'px-4 py-3.5 sm:px-5'} bg-[#0d1f2d]/60`}>
          <div className="text-[11px] sm:text-xs text-[#abc3d4] truncate">
            Healthy Nodes
          </div>
          <div className="mt-0.5 flex items-baseline gap-1.5 flex-wrap">
            <span
              className={`font-mono font-semibold text-[#46f3da] tabular-nums ${
                isAd ? 'text-base sm:text-lg' : 'text-2xl'
              }`}
            >
              {liveCounts ? liveCounts.counts[0].toLocaleString() : '5'}
            </span>
            <span className="text-[11px] sm:text-xs text-[#9cb6ca]">
              nominal
            </span>
          </div>
        </div>

        {!isAd && (
          <div className="col-span-2 lg:col-span-1 px-4 py-3.5 sm:px-5 bg-[#0d1f2d]/60">
            <div className="text-xs text-[#abc3d4]">Warning / Critical</div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-mono text-2xl font-semibold text-[#ffbb5b] tabular-nums">
                {liveCounts ? liveCounts.counts[1].toLocaleString() : '1'}
              </span>
              <span className="text-[#365061]" aria-hidden="true">
                /
              </span>
              <span className="font-mono text-2xl font-semibold text-[#ff6c79] tabular-nums">
                {liveCounts ? liveCounts.counts[2].toLocaleString() : '0'}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Built-In Platform Integrations Strip (Explorer Mode) */}
      {!isAd && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#244155] bg-[#081724] px-4 py-2 sm:px-5 text-[11px] font-mono text-[#9cb6ca]">
          <span className="text-[#69e5d1]">
            AI-Powered Correlation · Auto-Discovery → Built-In Central CMDB
          </span>
          <span className="text-[#bfd3e2]">
            Connected: Infra Monitoring · Security · CMDB · ITAM · ITOM · Chats · Street &amp; Geo Map
          </span>
        </div>
      )}

      {/* Console Body: Live Shared Data OR Fallback */}
      {sharedLoading && !sharedData ? (
        <div className="p-6 sm:p-8 space-y-4">
          <div className="h-56 w-full animate-pulse rounded-lg bg-[#0d1f2d]" />
          <div className="grid grid-cols-3 gap-4">
            <div className="h-12 animate-pulse rounded-lg bg-[#0d1f2d]" />
            <div className="h-12 animate-pulse rounded-lg bg-[#0d1f2d]" />
            <div className="h-12 animate-pulse rounded-lg bg-[#0d1f2d]" />
          </div>
        </div>
      ) : sharedData?.page === 'geomap' && sharedData.map ? (
        <div className={isAd ? 'p-2.5 sm:p-3' : 'p-4 sm:p-5 space-y-4'}>
          <LiveGeoMapCanvas
            assets={isAd ? geoAssets : filteredGeoAssets}
            links={geoLinks}
            compact={isAd}
            fitMode={fitMode}
            onFitModeChange={setFitMode}
            selectedAsset={selectedAsset}
            onSelectAsset={setSelectedAsset}
            onNarrateFocus={
              isAd
                ? undefined
                : (asset, fit) => handleNarrateBriefing(asset, fit)
            }
            isNarrating={briefingLoading}
          />

          {!isAd && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Live Asset Table */}
              <div className="lg:col-span-8 rounded-lg border border-[#244155] bg-[#0a1926]/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2.5 mb-3">
                  <div>
                    <h4 className="text-sm font-semibold text-white">
                      Central CMDB Auto-Discovered Stream
                    </h4>
                    <p className="text-xs text-[#99b8ca] tabular-nums">
                      Showing {Math.min(12, filteredGeoAssets.length)} of{' '}
                      {filteredGeoAssets.length.toLocaleString()} matching assets
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#93afc4]" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => onSearchQueryChange?.(e.target.value)}
                        placeholder="Search asset or ID..."
                        aria-label="Filter live shared assets"
                        className="h-8 w-40 rounded-md border border-[#263f52] bg-[#071420] pl-8 pr-2.5 text-xs text-white placeholder:text-[#93afc4] focus:border-[#45aeff] focus:outline-none"
                      />
                    </div>

                    <select
                      aria-label="Filter by asset layer"
                      value={layerFilter}
                      onChange={(e) => setLayerFilter(e.target.value)}
                      className="h-8 rounded-md border border-[#263f52] bg-[#071420] px-2.5 text-xs text-[#e7f5ff] focus:border-[#45aeff] focus:outline-none"
                    >
                      <option value="all">All types</option>
                      {availableTypes.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>

                    <select
                      aria-label="Filter by health state"
                      value={String(stateFilter)}
                      onChange={(e) => {
                        const v = e.target.value;
                        setStateFilter(
                          v === 'all' ? 'all' : (Number(v) as 0 | 1 | 2 | 3)
                        );
                      }}
                      className="h-8 rounded-md border border-[#263f52] bg-[#071420] px-2.5 text-xs text-[#e7f5ff] focus:border-[#45aeff] focus:outline-none"
                    >
                      <option value="all">All states</option>
                      <option value="0">Healthy</option>
                      <option value="1">Warning</option>
                      <option value="2">Critical</option>
                      <option value="3">Unknown</option>
                    </select>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#263f52] text-[#99b8ca]">
                        <th className="py-2 pr-3 font-medium">Asset</th>
                        <th className="py-2 px-3 font-medium">Type</th>
                        <th className="py-2 px-3 font-medium">State</th>
                        <th className="py-2 px-3 font-medium">Coordinates</th>
                        <th className="py-2 pl-3 text-right font-medium">
                          Location Source
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#244155]/60">
                      {filteredGeoAssets.slice(0, 12).map((asset) => (
                        <tr
                          key={asset.id}
                          onClick={() => setSelectedAsset(asset)}
                          className="h-9 cursor-pointer hover:bg-[#0d1f2d] transition-colors"
                        >
                          <td className="py-1.5 pr-3">
                            <span className="font-mono font-medium text-[#ecf6ff]">
                              {asset.name}
                            </span>
                          </td>
                          <td className="py-1.5 px-3 capitalize text-[#bfd3e2]">
                            {asset.type}
                          </td>
                          <td className="py-1.5 px-3">
                            <span
                              className="font-medium whitespace-nowrap"
                              style={{ color: STATE_COLORS[asset.state] }}
                            >
                              {STATE_LABELS[asset.state]}
                            </span>
                          </td>
                          <td className="py-1.5 px-3 font-mono text-[#99b8ca] tabular-nums">
                            {asset.lat.toFixed(1)}, {asset.lon.toFixed(1)}
                          </td>
                          <td className="py-1.5 pl-3 text-right text-[#9cb6ca]">
                            {asset.source ?? 'Approximate'}
                          </td>
                        </tr>
                      ))}
                      {filteredGeoAssets.length === 0 && (
                        <tr>
                          <td
                            colSpan={5}
                            className="py-6 text-center text-[#99b8ca]"
                          >
                            No live assets match your current filters.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Right: Automated Mitigation Ledger */}
              <div className="lg:col-span-4 rounded-lg border border-[#244155] bg-[#0a1926]/70 p-4">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-sm font-semibold text-white">
                    Automated Mitigations
                  </h4>
                  <span className="font-mono text-xs text-[#99b8ca] tabular-nums">
                    {threats.length} logged
                  </span>
                </div>
                <div className="space-y-2.5">
                  {threats.map((thr) => (
                    <div
                      key={thr.id}
                      className="rounded-lg border border-[#263f52] bg-[#0d1f2d] p-3"
                    >
                      <div className="flex items-center justify-between text-[11px] text-[#99b8ca] mb-1">
                        <span className="font-mono text-[#73ccff]">
                          {thr.endpoint}
                        </span>
                        <span className="font-mono tabular-nums">
                          {thr.timestamp}
                        </span>
                      </div>
                      <p className="text-xs text-[#e7f5ff] leading-snug">
                        {thr.vector}
                      </p>
                      <div className="mt-1.5 flex items-center gap-2 text-[11px] text-[#99b8ca]">
                        <span>{thr.discipline}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#50e4c3] font-medium">
                          {thr.disposition}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      ) : sharedData?.groups ? (
        <div className="p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {sharedData.groups.map((grp) => {
              const total = grp.counts.reduce((a, b) => a + b, 0) || 1;
              return (
                <div
                  key={grp.label}
                  className="rounded-lg border border-[#263f52] bg-[#0d1f2d] p-4"
                >
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-white">{grp.label}</span>
                    <span className="font-mono text-xs text-[#99b8ca] tabular-nums">
                      {total.toLocaleString()} total
                    </span>
                  </div>
                  <div className="mt-3 flex h-2 w-full overflow-hidden rounded bg-[#071420]">
                    {grp.counts.map((c, idx) => (
                      <div
                        key={idx}
                        style={{
                          width: `${(c / total) * 100}%`,
                          backgroundColor: STATE_COLORS[idx],
                        }}
                      />
                    ))}
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-3 text-xs text-[#bfd3e2] tabular-nums">
                    {grp.counts.map((c, idx) => (
                      <span key={idx}>
                        <span style={{ color: STATE_COLORS[idx] }}>
                          {STATE_LABELS[idx]}
                        </span>{' '}
                        {c.toLocaleString()}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="p-4 sm:p-5 text-xs text-[#99b8ca]">
          Enter a valid NexSightS shared view URL above to load live telemetry.
        </div>
      )}
    </div>
  );
});
