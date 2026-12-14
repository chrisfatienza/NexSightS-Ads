import React, { useMemo, useState } from 'react';
import { Globe2, LocateFixed, Map as MapIcon, Volume2 } from 'lucide-react';
import {
  SharedGeoAsset,
  STATE_COLORS,
  STATE_LABELS,
} from '../types/sharedView';

interface LiveGeoMapCanvasProps {
  assets: SharedGeoAsset[];
  links?: [string, string][];
  compact?: boolean;
  fitMode?: 'cluster' | 'world';
  onFitModeChange?: (mode: 'cluster' | 'world') => void;
  selectedAsset?: SharedGeoAsset | null;
  onSelectAsset?: (asset: SharedGeoAsset | null) => void;
  onNarrateFocus?: (asset: SharedGeoAsset | null, fit: 'cluster' | 'world') => void;
  isNarrating?: boolean;
}

export const LiveGeoMapCanvas: React.FC<LiveGeoMapCanvasProps> = React.memo(({
  assets,
  links = [],
  compact = false,
  fitMode: controlledFitMode,
  onFitModeChange,
  selectedAsset: controlledSelectedAsset,
  onSelectAsset,
  onNarrateFocus,
  isNarrating = false,
}) => {
  const [internalFitMode, setInternalFitMode] = useState<'cluster' | 'world'>(
    'cluster'
  );
  const [mapStyle, setMapStyle] = useState<'geomap' | 'street'>('geomap');
  const [internalSelectedAsset, setInternalSelectedAsset] =
    useState<SharedGeoAsset | null>(null);

  const fitMode = controlledFitMode ?? internalFitMode;
  const setFitMode = (m: 'cluster' | 'world') => {
    onFitModeChange?.(m);
    if (controlledFitMode === undefined) setInternalFitMode(m);
  };

  const selectedAsset =
    controlledSelectedAsset !== undefined
      ? controlledSelectedAsset
      : internalSelectedAsset;
  const setSelectedAsset = (a: SharedGeoAsset | null) => {
    onSelectAsset?.(a);
    if (controlledSelectedAsset === undefined) setInternalSelectedAsset(a);
  };

  const width = 880;
  const height = compact ? 230 : 340;
  const pad = 28;

  const bounds = useMemo(() => {
    if (fitMode === 'world' || assets.length === 0) {
      return { minLon: -180, maxLon: 180, minLat: -60, maxLat: 78 };
    }
    let minLon = Infinity;
    let maxLon = -Infinity;
    let minLat = Infinity;
    let maxLat = -Infinity;
    for (const a of assets) {
      if (a.lon < minLon) minLon = a.lon;
      if (a.lon > maxLon) maxLon = a.lon;
      if (a.lat < minLat) minLat = a.lat;
      if (a.lat > maxLat) maxLat = a.lat;
    }
    const lonSpan = Math.max(12, maxLon - minLon);
    const latSpan = Math.max(8, maxLat - minLat);
    return {
      minLon: Math.max(-180, minLon - lonSpan * 0.14),
      maxLon: Math.min(180, maxLon + lonSpan * 0.14),
      minLat: Math.max(-85, minLat - latSpan * 0.18),
      maxLat: Math.min(85, maxLat + latSpan * 0.18),
    };
  }, [assets, fitMode]);

  const project = (lon: number, lat: number) => {
    const x =
      pad +
      ((lon - bounds.minLon) / (bounds.maxLon - bounds.minLon || 1)) *
        (width - pad * 2);
    const y =
      pad +
      ((bounds.maxLat - lat) / (bounds.maxLat - bounds.minLat || 1)) *
        (height - pad * 2);
    return { x, y };
  };

  const assetById = useMemo(() => {
    const m = new Map<string, SharedGeoAsset>();
    for (const a of assets) m.set(a.id, a);
    return m;
  }, [assets]);

  const plottedPoints = useMemo(() => {
    const buckets = new Map<
      string,
      {
        x: number;
        y: number;
        count: number;
        worstState: 0 | 1 | 2 | 3;
        sample: SharedGeoAsset;
      }
    >();

    for (const a of assets) {
      const { x, y } = project(a.lon, a.lat);
      const key = `${a.lat.toFixed(1)},${a.lon.toFixed(1)}`;
      const existing = buckets.get(key);
      if (!existing) {
        buckets.set(key, {
          x,
          y,
          count: 1,
          worstState: a.state,
          sample: a,
        });
      } else {
        existing.count += 1;
        const rank = (s: number) => (s === 2 ? 3 : s === 1 ? 2 : s === 3 ? 1 : 0);
        if (rank(a.state) > rank(existing.worstState)) {
          existing.worstState = a.state;
          existing.sample = a;
        }
      }
    }
    return Array.from(buckets.values());
  }, [assets, bounds, height]);

  return (
    <div className="relative rounded-lg border border-[#244155] bg-[#06111c] overflow-hidden">
      {!compact && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#244155] bg-[#0a1926]/90 px-3.5 py-2 text-xs">
          <div className="flex items-center gap-3 text-[#bfd3e2]">
            <span className="font-medium text-white">
              {mapStyle === 'street' ? 'Street Map + Geo Topology' : 'Live GeoMap Topology'}
            </span>
            <span className="text-[#365061]" aria-hidden="true">
              ·
            </span>
            <span className="font-mono tabular-nums text-[#99b8ca]">
              {assets.length} CMDB assets · {links.length} links
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded border border-[#263f52] bg-[#071420] p-0.5">
              <button
                type="button"
                onClick={() => setMapStyle('geomap')}
                className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium cursor-pointer whitespace-nowrap ${
                  mapStyle === 'geomap'
                    ? 'bg-[#1E5BD8] text-white'
                    : 'text-[#9cb6ca] hover:text-white'
                }`}
              >
                <Globe2 className="h-3 w-3" />
                <span>Geo Map</span>
              </button>
              <button
                type="button"
                onClick={() => setMapStyle('street')}
                className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium cursor-pointer whitespace-nowrap ${
                  mapStyle === 'street'
                    ? 'bg-[#1E5BD8] text-white'
                    : 'text-[#9cb6ca] hover:text-white'
                }`}
              >
                <MapIcon className="h-3 w-3" />
                <span>Street Map</span>
              </button>
            </div>

            <div className="flex items-center gap-1 rounded border border-[#263f52] bg-[#071420] p-0.5">
              <button
                type="button"
                onClick={() => setFitMode('cluster')}
                className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium cursor-pointer whitespace-nowrap ${
                  fitMode === 'cluster'
                    ? 'bg-[#1E5BD8] text-white'
                    : 'text-[#9cb6ca] hover:text-white'
                }`}
              >
                <LocateFixed className="h-3 w-3" />
                <span>Region Fit</span>
              </button>
              <button
                type="button"
                onClick={() => setFitMode('world')}
                className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium cursor-pointer whitespace-nowrap ${
                  fitMode === 'world'
                    ? 'bg-[#1E5BD8] text-white'
                    : 'text-[#9cb6ca] hover:text-white'
                }`}
              >
                <Globe2 className="h-3 w-3" />
                <span>Global</span>
              </button>
            </div>

            {onNarrateFocus && (
              <button
                type="button"
                disabled={isNarrating}
                onClick={() => onNarrateFocus(selectedAsset, fitMode)}
                className="inline-flex items-center gap-1.5 rounded border border-[#263f52] bg-[#071420] px-2.5 py-1 text-[11px] font-medium text-[#73ccff] hover:border-[#45aeff] hover:text-white disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Volume2 className="h-3 w-3" />
                <span>{isNarrating ? 'Narrating...' : 'Narrate Map'}</span>
              </button>
            )}
          </div>
        </div>
      )}

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto block"
        role="img"
        aria-label="NexSightS live shared view GeoMap asset distribution"
      >
        {[0.2, 0.4, 0.6, 0.8].map((frac) => (
          <g key={frac}>
            <line
              x1={pad}
              x2={width - pad}
              y1={pad + frac * (height - pad * 2)}
              y2={pad + frac * (height - pad * 2)}
              stroke="#122738"
              strokeWidth="1"
            />
            <line
              x1={pad + frac * (width - pad * 2)}
              x2={pad + frac * (width - pad * 2)}
              y1={pad}
              y2={height - pad}
              stroke="#122738"
              strokeWidth="1"
            />
          </g>
        ))}

        {mapStyle === 'street' && (
          <g stroke="#1b3a52" fill="none">
            {[0.12, 0.28, 0.48, 0.68, 0.86].map((frac, idx) => (
              <line
                key={`st-h-${idx}`}
                x1={pad}
                x2={width - pad}
                y1={pad + frac * (height - pad * 2)}
                y2={pad + frac * (height - pad * 2)}
                strokeWidth={idx % 2 === 0 ? '2' : '1'}
                strokeDasharray={idx % 2 === 0 ? undefined : '4 4'}
              />
            ))}
            {[0.14, 0.31, 0.52, 0.72, 0.88].map((frac, idx) => (
              <line
                key={`st-v-${idx}`}
                x1={pad + frac * (width - pad * 2)}
                x2={pad + frac * (width - pad * 2)}
                y1={pad}
                y2={height - pad}
                strokeWidth={idx % 2 === 0 ? '2' : '1'}
                strokeDasharray={idx % 2 === 0 ? undefined : '4 4'}
              />
            ))}
            <path
              d={`M ${pad} ${height * 0.72} Q ${width * 0.38} ${height * 0.45}, ${width * 0.65} ${height * 0.55} T ${width - pad} ${height * 0.28}`}
              stroke="#24506f"
              strokeWidth="2.4"
            />
          </g>
        )}

        <g stroke="#296494" strokeWidth="1.2" strokeOpacity="0.65">
          {links.map(([idA, idB], idx) => {
            const a = assetById.get(idA);
            const b = assetById.get(idB);
            if (!a || !b) return null;
            const p1 = project(a.lon, a.lat);
            const p2 = project(b.lon, b.lat);
            return (
              <line
                key={`${idA}-${idB}-${idx}`}
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
              />
            );
          })}
        </g>

        <g>
          {plottedPoints.map((pt, idx) => {
            const color = STATE_COLORS[pt.worstState] ?? '#9baec1';
            const radius = Math.min(11, 3.5 + Math.sqrt(pt.count) * 0.9);
            const isSelected = selectedAsset?.id === pt.sample.id;
            return (
              <g
                key={`${pt.sample.id}-${idx}`}
                className={compact ? undefined : 'cursor-pointer'}
                onClick={() => {
                  if (!compact) setSelectedAsset(pt.sample);
                }}
              >
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={radius + (isSelected ? 5 : 3)}
                  fill={color}
                  fillOpacity={isSelected ? '0.32' : '0.14'}
                />
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={radius}
                  fill={color}
                  stroke={isSelected ? '#ffffff' : '#071420'}
                  strokeWidth={isSelected ? '1.8' : '1.2'}
                />
                {pt.count > 4 && !compact && (
                  <text
                    x={pt.x}
                    y={pt.y - radius - 4}
                    textAnchor="middle"
                    fill="#d7e7f5"
                    fontSize="10"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {pt.count}
                  </text>
                )}
              </g>
            );
          })}
        </g>
      </svg>

      {!compact && selectedAsset && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#244155] bg-[#0a1926] px-3.5 py-2 text-xs">
          <div className="flex flex-wrap items-center gap-2.5 text-[#e7f5ff]">
            <span className="font-mono font-semibold text-white">
              {selectedAsset.name}
            </span>
            <span className="text-[#365061]" aria-hidden="true">
              ·
            </span>
            <span className="capitalize text-[#9cb6ca]">
              {selectedAsset.type}
            </span>
            <span className="text-[#365061]" aria-hidden="true">
              ·
            </span>
            <span
              className="font-medium"
              style={{ color: STATE_COLORS[selectedAsset.state] }}
            >
              {STATE_LABELS[selectedAsset.state]}
            </span>
            <span className="text-[#365061]" aria-hidden="true">
              ·
            </span>
            <span className="font-mono text-[#99b8ca] tabular-nums">
              {selectedAsset.lat.toFixed(2)}, {selectedAsset.lon.toFixed(2)}
            </span>
          </div>
          <div className="flex items-center gap-3">
            {onNarrateFocus && (
              <button
                type="button"
                disabled={isNarrating}
                onClick={() => onNarrateFocus(selectedAsset, fitMode)}
                className="inline-flex items-center gap-1 font-medium text-[#73ccff] hover:text-white cursor-pointer"
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>{isNarrating ? 'Narrating...' : 'Narrate Asset'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setSelectedAsset(null)}
              className="text-[11px] font-medium text-[#9cb6ca] hover:text-white cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}
    </div>
  );
});
