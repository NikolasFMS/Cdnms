import React from 'react';

export const RedSpyPortrait: React.FC<{ className?: string }> = ({ className = 'w-full h-24' }) => (
  <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
    <defs>
      <radialGradient id="redSpyGlow" cx="62%" cy="42%" r="60%">
        <stop offset="0%" stopColor="#F87171" stopOpacity="0.65" />
        <stop offset="55%" stopColor="#991B1B" stopOpacity="0.35" />
        <stop offset="100%" stopColor="#450A0A" stopOpacity="0" />
      </radialGradient>
    </defs>
    <rect width="120" height="120" rx="14" fill="url(#redSpyGlow)" />
    {/* Coat shoulders */}
    <path d="M16 120 C20 92, 36 82, 60 82 C84 82, 100 92, 104 120 Z" fill="#180707" />
    {/* Collar highlight */}
    <path d="M44 84 L60 104 L76 84 L68 80 L60 93 L52 80 Z" fill="#DC2626" opacity="0.55" />
    {/* Face & jawline silhouette */}
    <path d="M42 50 C42 36, 78 36, 78 52 C78 66, 72 78, 60 80 C48 78, 42 66, 42 50 Z" fill="#140505" />
    {/* Rim light on right cheek */}
    <path d="M62 50 C71 50, 76 55, 75 63 C74 71, 68 77, 61 78 C66 72, 68 62, 62 50 Z" fill="#EF4444" opacity="0.52" />
    {/* Sunglasses */}
    <rect x="46" y="51" width="13" height="7" rx="3" fill="#090303" />
    <rect x="63" y="51" width="13" height="7" rx="3" fill="#090303" />
    <path d="M59 54 L63 54" stroke="#090303" strokeWidth="2" />
    {/* Fedora brim */}
    <ellipse cx="60" cy="44" rx="44" ry="9" transform="rotate(-7 60 44)" fill="#160505" />
    <path d="M22 46 Q60 36 98 40" stroke="#F87171" strokeWidth="1.6" fill="none" opacity="0.55" />
    {/* Fedora crown */}
    <path d="M36 42 L43 18 C50 14, 70 15, 76 20 L83 40 Z" fill="#120404" />
    <path d="M43 19 C54 16, 68 18, 75 21 L79 34 C72 31, 56 30, 41 34 Z" fill="#DC2626" opacity="0.22" />
  </svg>
);

export const BlueSpyPortrait: React.FC<{ className?: string }> = ({ className = 'w-full h-24' }) => (
  <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
    <defs>
      <radialGradient id="blueSpyGlow" cx="38%" cy="40%" r="60%">
        <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.65" />
        <stop offset="55%" stopColor="#0369A1" stopOpacity="0.35" />
        <stop offset="100%" stopColor="#082F49" stopOpacity="0" />
      </radialGradient>
    </defs>
    <rect width="120" height="120" rx="14" fill="url(#blueSpyGlow)" />
    {/* Jacket shoulders */}
    <path d="M22 120 C26 95, 42 86, 60 86 C78 86, 94 95, 98 120 Z" fill="#061523" />
    <path d="M48 88 L60 108 L72 88" fill="none" stroke="#38BDF8" strokeWidth="2" opacity="0.55" />
    {/* Flowing bob hair silhouette */}
    <path d="M30 68 C26 42, 38 18, 60 18 C82 18, 94 40, 90 68 C87 77, 80 82, 74 80 C76 66, 75 50, 72 42 C60 36, 48 42, 46 54 C44 66, 46 76, 46 80 C38 80, 32 76, 30 68 Z" fill="#051320" />
    {/* Face */}
    <path d="M43 44 C43 32, 77 32, 77 45 C77 61, 70 76, 60 78 C50 76, 43 61, 43 44 Z" fill="#0B2A44" />
    {/* Rim light on left cheek */}
    <path d="M45 45 C45 60, 51 73, 59 76 C53 71, 50 58, 52 44 Z" fill="#38BDF8" opacity="0.5" />
    {/* Stylish sunglasses */}
    <path d="M44 48 C44 45, 58 45, 58 50 C58 56, 45 57, 44 51 Z" fill="#040D16" />
    <path d="M62 50 C62 45, 76 45, 76 48 C75 56, 62 56, 62 50 Z" fill="#040D16" />
    <path d="M58 49 L62 49" stroke="#040D16" strokeWidth="2" />
    <path d="M46 48 L51 48" stroke="#7DD3FC" strokeWidth="1.2" opacity="0.7" />
    <path d="M65 48 L70 48" stroke="#7DD3FC" strokeWidth="1.2" opacity="0.7" />
  </svg>
);

export const DuetAgentPortrait: React.FC<{ className?: string }> = ({ className = 'w-full h-24' }) => (
  <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
    <defs>
      <radialGradient id="duetGlow" cx="50%" cy="42%" r="60%">
        <stop offset="0%" stopColor="#4ADE80" stopOpacity="0.55" />
        <stop offset="60%" stopColor="#166534" stopOpacity="0.3" />
        <stop offset="100%" stopColor="#052E16" stopOpacity="0" />
      </radialGradient>
    </defs>
    <rect width="120" height="120" rx="14" fill="url(#duetGlow)" />
    {/* Left operative */}
    <circle cx="42" cy="46" r="14" fill="#052110" />
    <path d="M18 110 C20 84, 30 74, 44 74 C56 74, 62 82, 64 110 Z" fill="#052110" />
    {/* Right operative */}
    <circle cx="76" cy="42" r="15" fill="#072B16" />
    <path d="M52 110 C54 82, 64 70, 78 70 C92 70, 102 82, 104 110 Z" fill="#072B16" />
    {/* Subtle emerald rim accents */}
    <path d="M29 46 A13 13 0 0 1 42 33" fill="none" stroke="#4ADE80" strokeWidth="2" opacity="0.6" />
    <path d="M76 28 A14 14 0 0 1 89 41" fill="none" stroke="#4ADE80" strokeWidth="2" opacity="0.6" />
  </svg>
);

export const AssassinMark: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <path d="M5 5L19 19M19 5L5 19" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
  </svg>
);
