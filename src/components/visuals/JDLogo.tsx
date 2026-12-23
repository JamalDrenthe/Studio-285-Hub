import { useId } from 'react';

interface JDLogoProps {
  size?: number;
  className?: string;
}

export function JDLogo({ size = 34, className = '' }: JDLogoProps) {
  const uid = useId().replace(/:/g, '');
  const hexGradId = `jdHexGrad-${uid}`;
  const innerGradId = `jdInnerGrad-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={hexGradId} x1="18" y1="10" x2="104" y2="110" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2EE6F5" />
          <stop offset="48%" stopColor="#4F7DFF" />
          <stop offset="100%" stopColor="#B84DFF" />
        </linearGradient>
        <linearGradient id={innerGradId} x1="24" y1="16" x2="98" y2="104" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#67F0FF" />
          <stop offset="55%" stopColor="#6B8CFF" />
          <stop offset="100%" stopColor="#D178FF" />
        </linearGradient>
      </defs>

      {/* Lightweight vector neon halo (no expensive SVG feGaussianBlur) */}
      <path
        d="M36 27.5L54.5 17V98.5L17 77V57.5L29 64.5V71.5L43.5 80V34.5L36 39V27.5Z"
        stroke={`url(#${hexGradId})`}
        strokeOpacity="0.28"
        strokeWidth="9"
        strokeLinejoin="miter"
        fill="none"
      />
      <path
        d="M65.5 17L103 38.5V81.5L65.5 103V92L93 76V44L65.5 28V17Z"
        stroke={`url(#${hexGradId})`}
        strokeOpacity="0.26"
        strokeWidth="9"
        strokeLinejoin="miter"
        fill="none"
      />

      {/* Subtle upper left hex corner bracket */}
      <path
        d="M17 51V39L32 30.5"
        stroke="#47D7EC"
        strokeOpacity="0.48"
        strokeWidth="3.6"
        strokeLinejoin="miter"
        fill="none"
      />

      {/* Left J geometric hexagonal wing */}
      <path
        d="M36 27.5L54.5 17V98.5L17 77V57.5L29 64.5V71.5L43.5 80V34.5L36 39V27.5Z"
        stroke={`url(#${hexGradId})`}
        strokeWidth="4.2"
        strokeLinejoin="miter"
        fill={`url(#${innerGradId})`}
        fillOpacity="0.18"
      />

      {/* Right D geometric hexagonal outer wing */}
      <path
        d="M65.5 17L103 38.5V81.5L65.5 103V92L93 76V44L65.5 28V17Z"
        stroke={`url(#${hexGradId})`}
        strokeWidth="4.2"
        strokeLinejoin="miter"
        fill={`url(#${innerGradId})`}
        fillOpacity="0.16"
      />

      {/* Right D inner concentric hexagonal channel */}
      <path
        d="M65.5 34.5L88.5 47.5V72.5L65.5 85.5V34.5Z"
        stroke={`url(#${innerGradId})`}
        strokeWidth="3.6"
        strokeLinejoin="miter"
        fill="#060913"
        fillOpacity="0.58"
      />
    </svg>
  );
}
