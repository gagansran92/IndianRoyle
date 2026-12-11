import type { GlooSkinSpec } from '../game/types';

interface GlooWallArtProps {
  skin: GlooSkinSpec;
  className?: string;
  compact?: boolean;
}

function getGlooPatternOverlay(skin: GlooSkinSpec, uid: string) {
  switch (skin.pattern) {
    case 'tricolor':
      return (
        <>
          <rect x="28" y="20" width="144" height="22" fill="#f97316" opacity="0.92" />
          <rect x="28" y="42" width="144" height="22" fill="#f8fafc" opacity="0.92" />
          <rect x="28" y="64" width="144" height="24" fill="#16a34a" opacity="0.92" />
          <circle cx="100" cy="53" r="8" fill="none" stroke="#1d4ed8" strokeWidth="2" />
          <circle cx="100" cy="53" r="2" fill="#1d4ed8" />
        </>
      );
    case 'tiger':
      return (
        <>
          <path d="M36 22 L54 44 L40 60 L58 84" stroke="#0f172a" strokeWidth="6" fill="none" strokeLinecap="round" />
          <path d="M84 20 L102 42 L86 64 L106 86" stroke="#0f172a" strokeWidth="6" fill="none" strokeLinecap="round" />
          <path d="M132 22 L150 45 L134 62 L152 84" stroke="#0f172a" strokeWidth="6" fill="none" strokeLinecap="round" />
        </>
      );
    case 'holi':
      return (
        <>
          <circle cx="62" cy="40" r="14" fill="#facc15" opacity="0.72" />
          <circle cx="128" cy="42" r="16" fill="#22d3ee" opacity="0.72" />
          <circle cx="98" cy="68" r="13" fill="#4ade80" opacity="0.72" />
          <circle cx="144" cy="70" r="10" fill="#fb923c" opacity="0.75" />
        </>
      );
    case 'sandstone':
      return (
        <>
          <path d="M34 36 H166 M34 54 H166 M34 72 H166" stroke="#fde68a" strokeWidth="1.5" opacity="0.55" />
          <path d="M72 22 V36 M128 22 V36 M100 36 V54 M72 54 V72 M128 54 V72" stroke="#fde68a" strokeWidth="1.5" opacity="0.55" />
          <path d="M84 62 Q100 36 116 62 Z" fill="#fde68a" opacity="0.55" />
        </>
      );
    case 'ice':
      return (
        <>
          <polygon points="100,24 114,50 100,82 86,50" fill="#ffffff" opacity="0.55" />
          <polygon points="62,36 74,56 62,76 50,56" fill="#e0f2fe" opacity="0.45" />
          <polygon points="138,36 150,56 138,76 126,56" fill="#e0f2fe" opacity="0.45" />
        </>
      );
    case 'lightning':
      return (
        <>
          <polyline points="86,22 72,48 92,50 76,84" fill="none" stroke="#7dd3fc" strokeWidth="4" strokeLinejoin="round" />
          <polyline points="122,24 108,52 126,54 112,82" fill="none" stroke="#c084fc" strokeWidth="3.5" strokeLinejoin="round" />
        </>
      );
    case 'peacock':
      return (
        <>
          <ellipse cx="100" cy="52" rx="18" ry="24" fill="#1e3a8a" opacity="0.85" />
          <ellipse cx="100" cy="50" rx="11" ry="15" fill="#fbbf24" opacity="0.9" />
          <circle cx="100" cy="49" r="5.5" fill="#0f172a" />
          <circle cx="101.5" cy="47.5" r="2" fill="#38bdf8" />
        </>
      );
    case 'obsidian':
      return (
        <>
          <polygon points="100,26 126,53 100,80 74,53" fill="none" stroke="#facc15" strokeWidth="3" />
          <path d="M40 30 L56 52 L40 76 M160 30 L144 52 L160 76" stroke="#facc15" strokeWidth="2.5" fill="none" />
        </>
      );
    case 'flame':
      return (
        <>
          <path d="M44 86 Q56 44 74 72 Q92 26 106 66 Q122 30 138 68 Q150 48 158 86 Z" fill={`url(#${uid}-accent)`} opacity="0.82" />
        </>
      );
    case 'cyber':
      return (
        <>
          <path d="M40 34 H76 L88 46 H112 L124 34 H160" stroke="#22d3ee" strokeWidth="2.5" fill="none" />
          <path d="M40 72 H72 L86 58 H114 L128 72 H160" stroke="#22d3ee" strokeWidth="2.5" fill="none" />
          <circle cx="100" cy="52" r="9" fill="#090d16" stroke="#22d3ee" strokeWidth="2.5" />
        </>
      );
    case 'cobra':
      return (
        <>
          <path d="M72 78 C66 48 78 24 100 22 C122 24 134 48 128 78 L114 68 L100 82 L86 68 Z" fill="#dc2626" opacity="0.88" stroke="#fbbf24" strokeWidth="2" />
          <polygon points="90,46 96,50 90,54" fill="#fef08a" />
          <polygon points="110,46 104,50 110,54" fill="#fef08a" />
          <path d="M95 62 L97 72 M105 62 L103 72" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" />
        </>
      );
    case 'hex':
    default:
      return (
        <>
          <polygon points="74,36 86,29 98,36 98,50 86,57 74,50" fill="none" stroke="#e0f2fe" strokeWidth="1.6" opacity="0.55" />
          <polygon points="102,36 114,29 126,36 126,50 114,57 102,50" fill="none" stroke="#e0f2fe" strokeWidth="1.6" opacity="0.55" />
          <polygon points="88,58 100,51 112,58 112,72 100,79 88,72" fill="none" stroke="#e0f2fe" strokeWidth="1.6" opacity="0.55" />
        </>
      );
  }
}

export function GlooWallArt({ skin, className = '', compact = false }: GlooWallArtProps) {
  const uid = `gloo-${skin.id}-${compact ? 'c' : 'f'}`;
  const isEvo = skin.rarity === 'EVO';
  const glow = skin.glowColor || skin.accentColor;

  return (
    <div
      className={`relative overflow-hidden ${className}`}
      style={{
        background: isEvo
          ? `radial-gradient(circle at 50% 45%, ${glow}55, #1e070b 72%, #090b11 100%)`
          : `radial-gradient(circle at 50% 45%, ${glow}35, #101726 72%, #090b11 100%)`,
      }}
    >
      {/* Subtle tactical grid */}
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.08) 1px, transparent 1px)',
          backgroundSize: compact ? '10px 10px' : '16px 16px',
        }}
      />

      <svg
        viewBox="0 0 200 105"
        className="relative h-full w-full drop-shadow-[0_4px_12px_rgba(0,0,0,0.85)]"
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          <linearGradient id={`${uid}-body`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={skin.primaryColor} />
            <stop offset="65%" stopColor={skin.primaryColor} />
            <stop offset="100%" stopColor={skin.accentColor} />
          </linearGradient>
          <linearGradient id={`${uid}-accent`} x1="0%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stopColor={skin.accentColor} />
            <stop offset="100%" stopColor={skin.glowColor} />
          </linearGradient>
          <clipPath id={`${uid}-shield`}>
            <path d="M26 24 L56 16 H144 L174 24 L164 88 H36 Z" />
          </clipPath>
        </defs>

        {/* Outer glow aura */}
        <path
          d="M26 24 L56 16 H144 L174 24 L164 88 H36 Z"
          fill="none"
          stroke={glow}
          strokeWidth="5"
          opacity="0.28"
        />

        {/* Angled side wings + center armored plate */}
        <g clipPath={`url(#${uid}-shield)`}>
          <path d="M26 24 L56 16 H144 L174 24 L164 88 H36 Z" fill={`url(#${uid}-body)`} />
          {getGlooPatternOverlay(skin, uid)}
          {/* Wing fold shading */}
          <polygon points="26,24 56,16 56,88 36,88" fill="#000000" opacity="0.22" />
          <polygon points="144,16 174,24 164,88 144,88" fill="#000000" opacity="0.22" />
          {/* Top specular edge */}
          <rect x="52" y="16" width="96" height="4" fill={skin.accentColor} opacity="0.85" />
        </g>

        {/* Armored Border Frame & Ribs */}
        <path
          d="M26 24 L56 16 H144 L174 24 L164 88 H36 Z"
          fill="none"
          stroke={skin.accentColor}
          strokeWidth="2.4"
        />
        <line x1="56" y1="16" x2="56" y2="88" stroke={skin.accentColor} strokeWidth="1.6" opacity="0.7" />
        <line x1="144" y1="16" x2="144" y2="88" stroke={skin.accentColor} strokeWidth="1.6" opacity="0.7" />
        <rect x="64" y="84" width="72" height="4" rx="1" fill={skin.accentColor} opacity="0.9" />
      </svg>

      {!compact && (
        <div
          className="absolute top-1.5 right-2 rounded px-1.5 py-0.5 text-[9px] font-black tracking-wider uppercase"
          style={{
            backgroundColor: `${glow}28`,
            color: glow,
            border: `1px solid ${glow}66`,
          }}
        >
          {skin.rarity}
        </div>
      )}
    </div>
  );
}
