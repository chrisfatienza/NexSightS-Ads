import React, { useId } from 'react';

interface NexSightsLogoProps {
  className?: string;
  showWordmark?: boolean;
  darkText?: boolean;
}

export const NexSightsLogo: React.FC<NexSightsLogoProps> = ({
  className = 'h-7 w-auto',
  showWordmark = true,
  darkText = false,
}) => {
  const uid = useId().replace(/:/g, '');
  const arcTopId = `nsArcTop-${uid}`;
  const arcBotId = `nsArcBot-${uid}`;
  const nBarId = `nsNBar-${uid}`;
  const nDiagId = `nsNDiag-${uid}`;
  const chevId = `nsChev-${uid}`;
  const orbId = `nsOrb-${uid}`;

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 440 272"
        className={className}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={arcTopId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#1E5BD8" />
            <stop offset="0.45" stopColor="#0B2A6B" />
            <stop offset="1" stopColor="#2F8BFF" />
          </linearGradient>
          <linearGradient id={arcBotId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#0B2A6B" />
            <stop offset="0.5" stopColor="#1C55D0" />
            <stop offset="1" stopColor="#0E3A8C" />
          </linearGradient>
          <linearGradient id={nBarId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#2358B8" />
            <stop offset="1" stopColor="#123A80" />
          </linearGradient>
          <linearGradient id={nDiagId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#1E6BFF" />
            <stop offset="0.6" stopColor="#3FB6FF" />
            <stop offset="1" stopColor="#1A4FC4" />
          </linearGradient>
          <linearGradient id={chevId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#5FD4FF" />
            <stop offset="1" stopColor="#1F5FE0" />
          </linearGradient>
          <radialGradient id={orbId} cx="0.45" cy="0.42" r="0.6">
            <stop offset="0" stopColor="#FFFFFF" />
            <stop offset="0.18" stopColor="#9BE7FF" />
            <stop offset="0.45" stopColor="#2E9BFF" />
            <stop offset="0.8" stopColor="#0F3FB0" />
            <stop offset="1" stopColor="#0A2A78" />
          </radialGradient>
        </defs>
        <path
          d="M30 136 C 110 -8, 330 -8, 410 136 C 330 22, 110 22, 30 136 Z"
          fill={`url(#${arcTopId})`}
        />
        <path
          d="M30 136 C 110 280, 330 280, 410 136 C 330 250, 110 250, 30 136 Z"
          fill={`url(#${arcBotId})`}
        />
        <g stroke="#3FB6FF" strokeWidth="3.2" strokeLinecap="round" fill="none">
          <path d="M30 136 L128 98 L215 22" />
          <path d="M30 136 L130 190 L215 250" />
          <path d="M215 22 L410 136" />
          <path d="M128 98 L130 190" />
        </g>
        <path
          d="M268 52 L392 136 L268 220 L292 136 Z"
          fill={`url(#${chevId})`}
        />
        <path
          d="M122 72 L156 60 L156 206 L122 196 Z"
          fill={`url(#${nBarId})`}
        />
        <path
          d="M130 68 L162 60 L270 196 L236 210 Z"
          fill={`url(#${nDiagId})`}
        />
        <circle cx="226" cy="132" r="40" fill={`url(#${orbId})`} />
        <g strokeWidth="5">
          <circle cx="30" cy="136" r="13" fill="#FFFFFF" stroke="#2A8CFF" />
          <circle cx="410" cy="136" r="13" fill="#FFFFFF" stroke="#2A8CFF" />
          <circle cx="215" cy="22" r="13" fill="#FFFFFF" stroke="#2A8CFF" />
          <circle cx="215" cy="250" r="13" fill="#FFFFFF" stroke="#2A8CFF" />
        </g>
      </svg>
      {showWordmark && (
        <span
          className={`font-display text-lg font-bold tracking-tight ${
            darkText ? 'text-slate-900' : 'text-white'
          }`}
        >
          NexSight<span className="text-[#45aeff]">S</span>
        </span>
      )}
    </span>
  );
};
