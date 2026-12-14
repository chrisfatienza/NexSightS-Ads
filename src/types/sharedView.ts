export interface SharedGeoAsset {
  id: string;
  name: string;
  type: string;
  kind?: string;
  state: 0 | 1 | 2 | 3;
  lat: number;
  lon: number;
  source?: string;
}

export interface SharedGeoMapData {
  assets: SharedGeoAsset[];
  links?: [string, string][];
  stamp?: number;
  tileMode?: string;
  precision?: number;
  layers?: string[];
  connections?: boolean;
}

export interface SharedSummaryGroup {
  label: string;
  counts: [number, number, number, number];
}

export interface SharedViewPayload {
  page: string;
  title: string;
  stamp: number;
  expires?: number;
  remaining?: number;
  scope: string;
  map?: SharedGeoMapData;
  groups?: SharedSummaryGroup[];
  performance?: Record<string, number>;
  connections?: Array<{ a: string; b: string; count: number }>;
  sites?: Array<{
    name?: string;
    label?: string;
    state?: number;
    hosts?: number;
    lat?: number;
    lon?: number;
  }>;
}

export const STATE_LABELS = ['Healthy', 'Warning', 'Critical', 'Unknown'] as const;
export const STATE_COLORS = ['#46f3da', '#ffbb5b', '#ff6c79', '#9baec1'] as const;
