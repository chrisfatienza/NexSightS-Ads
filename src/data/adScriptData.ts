export type AdBeatId =
  | 'hook'
  | 'problem'
  | 'connect'
  | 'solution'
  | 'cta';

export interface AdBeat {
  id: AdBeatId;
  label: string;
  timeRange: string;
  startSec: number;
  endSec: number;
  pacingCuts: string;
  visualDirection: string;
  voiceover: string;
  textOverlay: string;
  ctaButton?: string;
}

export interface ProductionNote {
  id: string;
  title: string;
  detail: string;
}

export interface AudienceProfile {
  id: string;
  role: string;
  painPoint: string;
  consoleOutcome: string;
  metricHighlight: string;
}

export type DisciplineId =
  | 'overview'
  | 'nexvmdr'
  | 'edr'
  | 'nexprotec'
  | 'monitoring';

export type EnvironmentType = 'On-Prem' | 'Cloud' | 'Remote';

export interface EndpointRecord {
  id: string;
  hostname: string;
  environment: EnvironmentType;
  os: string;
  patchState: 'Patched' | 'Patch Pending';
  cvePending: number;
  edrState: 'Protected' | 'Mitigated';
  cpuPercent: number;
  lastSeen: string;
}

export interface ThreatEvent {
  id: string;
  timestamp: string;
  endpoint: string;
  vector: string;
  discipline: 'EDR' | 'NexVMDR' | 'NexProtec';
  disposition: 'Mitigated' | 'Active Finding';
}

export const SHARED_VIEW_ONLY_URL =
  'https://www.unified-monitoring.nexsights.co/shared.html#mhi54oWpFeDpmmVKsujmua3gefJNVdvZ1WMWgF-v3Ok';

export const AD_ASSETS = {
  serverRack: '/src/assets/images/ad_hook_server_rack_1797234581854.jpg',
  itAdmin: '/src/assets/images/ad_problem_it_admin_1797234583104.jpg',
  remoteLaptop: '/src/assets/images/ad_hook_remote_cloud_1797234582536.jpg',
} as const;

export const TOTAL_AD_DURATION_SEC = 40;

export const AD_BEATS: AdBeat[] = [
  {
    id: 'hook',
    label: '01. Monitoring Gap',
    timeRange: '0–6s',
    startSec: 0,
    endSec: 6,
    pacingCuts: '2.0s normalized cross-dissolves (Server metrics, Cloud drift, Remote alerts)',
    visualDirection:
      'Infrastructure monitoring metrics flash while asset inventory, security alerts, and team chat channels sit disconnected with broken links.',
    voiceover:
      'Your monitoring tool sees a spike—but when monitoring is disconnected from your other tools, you have no asset context, no security link, and blind spots everywhere.',
    textOverlay: 'Disconnected monitoring leaves blind spots.',
  },
  {
    id: 'problem',
    label: '02. Siloed Tools',
    timeRange: '6–14s',
    startSec: 6,
    endSec: 14,
    pacingCuts: 'Smooth split-screen highlighting unlinked monitoring, security, CMDB, and chat',
    visualDirection:
      'Split screen showing an IT admin jumping between isolated infra graphs, unlinked security alerts, stale CMDB spreadsheets, and manual chat threads.',
    voiceover:
      'Chasing alerts across separate monitoring, ITAM, ITOM, CMDB, and chat tools wastes critical minutes—and unmanaged assets quietly slip through the cracks.',
    textOverlay: 'No more chasing alerts across broken silos.',
  },
  {
    id: 'connect',
    label: '03. NexSightS Unified',
    timeRange: '14–22s',
    startSec: 14,
    endSec: 22,
    pacingCuts: 'Continuous AI-powered integration sweep across monitoring, security, and ops',
    visualDirection:
      'NexSightS Unified Monitoring snaps Infrastructure Monitoring together with built-in Security (NexVMDR, EDR, NexProtec), AI correlation, CMDB, ITAM, ITOM, team chats, and Street + Geo Maps.',
    voiceover:
      'NexSightS Unified Monitoring solves that—uniting infrastructure monitoring with built-in security, powered by AI, and natively connected to CMDB, ITAM, ITOM, chats, and Street plus Geo Maps.',
    textOverlay: 'Infra + Security + AI + CMDB, ITAM, ITOM & Chats.',
  },
  {
    id: 'solution',
    label: '04. Auto-Discover CMDB',
    timeRange: '22–32s',
    startSec: 22,
    endSec: 32,
    pacingCuts: 'Live Central CMDB auto-discovery + Geo Map & Street Map toggle preview',
    visualDirection:
      'Smooth transition into the live NexSightS shared view showing auto-discovered assets flowing directly into the built-in Central CMDB alongside Geo Map and Street Map topology.',
    voiceover:
      'No asset is ever missed. NexSightS automatically discovers every device and workload across your footprint and records it straight into your built-in Central CMDB.',
    textOverlay: 'Auto-discovered into Central CMDB. Zero missed assets.',
  },
  {
    id: 'cta',
    label: '05. Call to Action',
    timeRange: '32–40s',
    startSec: 32,
    endSec: 40,
    pacingCuts: '3.5s live posture proof into 4.5s NexSightS brand lockup & CTA',
    visualDirection:
      'The unified console highlights "96% fully patched", "3 threats mitigated", and live Central CMDB asset coverage before resolving into the NexSightS logo and free trial CTA.',
    voiceover:
      'From finding to fixed—automatically. Unify monitoring, security, AI, and your Central CMDB in one place today.',
    textOverlay: 'Try NexSightS Free • No Credit Card Required',
    ctaButton: 'Learn More',
  },
];

export const PRODUCTION_NOTES: ProductionNote[] = [
  {
    id: 'pacing',
    title: '01. Disconnected-to-Unified Arc',
    detail:
      'Opens directly on why isolated monitoring breaks incident triage, then transitions smoothly into NexSightS Unified Monitoring with built-in AI and security.',
  },
  {
    id: 'captions',
    title: '02. Clear Sound-Off Captions',
    detail:
      'High-contrast overlays highlight CMDB, ITAM, ITOM, chats, Street + Geo Maps, and auto-discovery for the 85% of feed viewers watching without sound.',
  },
  {
    id: 'visuals',
    title: '03. Built-In Central CMDB & Maps',
    detail:
      'Showcases live shared-view asset telemetry, Geo Map and Street Map visualization, and automatic asset discovery into NexSightS’s built-in Central CMDB.',
  },
  {
    id: 'targeting',
    title: '04. IT, SecOps & MSP Targeting',
    detail:
      'Built for IT Managers, Security Analysts, and MSPs replacing fragmented monitoring, ticketing, asset tracking, and endpoint security stacks.',
  },
];

export const TARGET_AUDIENCES: AudienceProfile[] = [
  {
    id: 'it-managers',
    role: 'IT Managers',
    painPoint:
      'Monitoring tools disconnected from CMDB, ITAM, ITOM, and team chats force manual correlation during outages.',
    consoleOutcome:
      'Auto-discovers every on-prem, cloud, and remote asset into the built-in Central CMDB with AI root-cause context and chat routing.',
    metricHighlight: '100% auto-discovered into Central CMDB',
  },
  {
    id: 'security-analysts',
    role: 'Security Analysts',
    painPoint:
      'Infrastructure alerts lack built-in vulnerability, EDR, and hardening telemetry when tools operate in silos.',
    consoleOutcome:
      'Unites infrastructure monitoring with NexVMDR, EDR, and NexProtec—powered by AI—so threats are contained in one workflow.',
    metricHighlight: '96% patched · 3 threats mitigated',
  },
  {
    id: 'msps',
    role: 'Managed Service Providers (MSPs)',
    painPoint:
      'Client assets go missing between monitoring agents, asset registers, and regional site maps.',
    consoleOutcome:
      'Tracks every client node across Street Map and Geo Map views with integrated ITOM, ITAM, and automated Central CMDB updates.',
    metricHighlight: 'Street Map + Geo Map + ITOM & ITAM',
  },
];

export const INITIAL_ENDPOINTS: EndpointRecord[] = [
  {
    id: 'ep-01',
    hostname: 'prod-core-db01',
    environment: 'On-Prem',
    os: 'Ubuntu 24.04 LTS',
    patchState: 'Patched',
    cvePending: 0,
    edrState: 'Mitigated',
    cpuPercent: 34,
    lastSeen: '12s ago',
  },
  {
    id: 'ep-02',
    hostname: 'aws-eks-node-14',
    environment: 'Cloud',
    os: 'Amazon Linux 2023',
    patchState: 'Patched',
    cvePending: 0,
    edrState: 'Protected',
    cpuPercent: 48,
    lastSeen: '8s ago',
  },
  {
    id: 'ep-03',
    hostname: 'eng-macbook-089',
    environment: 'Remote',
    os: 'macOS 15.2',
    patchState: 'Patched',
    cvePending: 0,
    edrState: 'Mitigated',
    cpuPercent: 21,
    lastSeen: '19s ago',
  },
  {
    id: 'ep-04',
    hostname: 'fin-win-wkst-22',
    environment: 'Remote',
    os: 'Windows 11 Enterprise',
    patchState: 'Patch Pending',
    cvePending: 2,
    edrState: 'Protected',
    cpuPercent: 56,
    lastSeen: '5s ago',
  },
  {
    id: 'ep-05',
    hostname: 'dc-hyperv-host04',
    environment: 'On-Prem',
    os: 'Windows Server 2022',
    patchState: 'Patched',
    cvePending: 0,
    edrState: 'Mitigated',
    cpuPercent: 41,
    lastSeen: '14s ago',
  },
  {
    id: 'ep-06',
    hostname: 'gcp-api-gateway-02',
    environment: 'Cloud',
    os: 'Debian 12',
    patchState: 'Patched',
    cvePending: 0,
    edrState: 'Protected',
    cpuPercent: 29,
    lastSeen: '9s ago',
  },
];

export const INITIAL_THREATS: ThreatEvent[] = [
  {
    id: 'thr-101',
    timestamp: '14:22:08',
    endpoint: 'prod-core-db01',
    vector: 'Suspicious lateral PowerShell relay blocked',
    discipline: 'EDR',
    disposition: 'Mitigated',
  },
  {
    id: 'thr-102',
    timestamp: '14:18:41',
    endpoint: 'eng-macbook-089',
    vector: 'Unsigned credential dump binary quarantined',
    discipline: 'NexProtec',
    disposition: 'Mitigated',
  },
  {
    id: 'thr-103',
    timestamp: '14:11:19',
    endpoint: 'dc-hyperv-host04',
    vector: 'CVE-2026-1142 hot-patch applied & process terminated',
    discipline: 'NexVMDR',
    disposition: 'Mitigated',
  },
];
