import type { GunSkinSpec, WeaponId } from '../game/types';

interface WeaponArtProps {
  weaponId: WeaponId;
  skin: GunSkinSpec;
  className?: string;
  compact?: boolean;
}

function getWeaponSilhouette(weaponId: WeaponId) {
  switch (weaponId) {
    case 'mp40':
      return (
        <>
          <path d="M20 46 L52 46 L52 38 L128 38 L138 42 L176 42 L176 47 L138 47 L134 54 L94 54 L92 86 L80 86 L82 54 L66 54 L58 76 L46 74 L52 54 L20 62 Z" />
          <rect x="64" y="34" width="26" height="4" rx="1" />
        </>
      );
    case 'ump':
      return (
        <>
          <path d="M18 42 L56 42 L62 35 L136 35 L142 41 L178 41 L178 48 L140 48 L132 56 L102 56 L96 86 L83 84 L88 56 L64 56 L58 78 L46 78 L50 56 L18 64 Z" />
          <rect x="78" y="29" width="32" height="5" rx="1.5" />
        </>
      );
    case 'p90':
      return (
        <>
          <path d="M24 44 L48 36 L142 36 L154 44 L174 44 L174 50 L152 50 L142 64 L112 64 L106 78 L92 78 L95 62 L58 62 L44 74 L22 72 Z" />
          <rect x="64" y="30" width="66" height="6" rx="2" />
        </>
      );
    case 'm1887':
      return (
        <>
          <path d="M16 58 L54 44 L176 38 L176 46 L112 50 L108 56 L66 58 L56 76 L20 76 Z" />
          <path d="M56 49 L174 44 L174 48 L56 53 Z" opacity="0.82" />
        </>
      );
    case 'm1014':
      return (
        <>
          <path d="M16 46 L52 44 L66 39 L176 39 L176 46 L142 46 L142 53 L74 53 L60 76 L46 76 L50 54 L16 66 Z" />
          <rect x="84" y="51" width="52" height="5" rx="1.5" />
        </>
      );
    case 'awm':
    case 'kar98k':
      return (
        <>
          <path d="M12 52 L54 46 L68 42 L128 42 L134 45 L186 45 L186 49 L134 49 L126 55 L92 55 L86 72 L75 72 L76 56 L54 62 L48 75 L12 72 Z" />
          <path d="M72 31 L118 31 L122 38 L68 38 Z" />
          <rect x="86" y="38" width="16" height="4" />
        </>
      );
    case 'deagle':
      return (
        <>
          <path d="M52 38 L142 38 L146 47 L138 52 L84 52 L74 84 L54 82 L64 52 L52 50 Z" />
          <rect x="76" y="34" width="44" height="3.5" rx="1" />
        </>
      );
    case 'pan':
      return (
        <>
          <circle cx="116" cy="54" r="28" />
          <rect x="34" y="49" width="56" height="10" rx="5" />
        </>
      );
    case 'groza':
      return (
        <>
          <path d="M22 44 L54 38 L138 38 L146 43 L178 43 L178 49 L146 49 L136 58 L98 58 L92 84 L79 84 L82 58 L54 58 L46 78 L24 74 Z" />
          <rect x="70" y="30" width="46" height="6" rx="2" />
        </>
      );
    case 'm249':
      return (
        <>
          <path d="M16 44 L54 44 L62 36 L142 36 L148 43 L182 43 L182 49 L148 49 L140 58 L108 58 L108 82 L76 82 L76 58 L54 58 L44 74 L18 72 Z" />
          <rect x="136" y="54" width="6" height="22" rx="2" />
        </>
      );
    case 'woodpecker':
      return (
        <>
          <path d="M14 48 L52 44 L64 38 L136 38 L142 42 L182 42 L182 47 L142 47 L134 54 L98 54 L94 78 L82 78 L84 54 L54 58 L46 76 L14 70 Z" />
          <rect x="82" y="30" width="30" height="7" rx="2" />
        </>
      );
    case 'scar':
    case 'm4a1':
      return (
        <>
          <path d="M16 44 L54 44 L64 37 L140 37 L146 43 L178 43 L178 48 L146 48 L138 55 L100 55 L96 82 L84 82 L86 55 L56 55 L46 76 L16 68 Z" />
          <rect x="78" y="31" width="36" height="5" rx="1.5" />
        </>
      );
    case 'ak47':
    default:
      return (
        <>
          <path d="M14 54 L52 44 L66 39 L136 39 L142 43 L180 43 L180 48 L142 48 L134 54 L104 54 L112 84 L96 86 L88 56 L62 56 L54 78 L42 76 L46 56 L14 70 Z" />
          <rect x="78" y="35" width="38" height="4" rx="1" />
        </>
      );
  }
}

export function WeaponArt({ weaponId, skin, className = '', compact = false }: WeaponArtProps) {
  const uid = `wg-${weaponId}-${skin.id}-${compact ? 'c' : 'f'}`;
  const isSpecial = skin.rarity !== 'Standard';
  const glow = skin.glowColor ?? skin.accentColor;

  return (
    <div
      className={`relative overflow-hidden ${className}`}
      style={{
        background: skin.isEvo
          ? `radial-gradient(circle at 50% 45%, ${glow}60, #1a0609 70%, #090b11 100%)`
          : isSpecial
            ? `radial-gradient(circle at 50% 45%, ${glow}45, #0e1420 74%)`
            : 'linear-gradient(135deg, #161f2e 0%, #090d14 100%)',
      }}
    >
      {/* Tactical grid backdrop */}
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.08) 1px, transparent 1px)',
          backgroundSize: compact ? '12px 12px' : '18px 18px',
        }}
      />

      {/* Colored skin aura border glow on bottom edge */}
      {isSpecial && (
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-1"
          style={{
            background: `linear-gradient(90deg, transparent, ${glow}, ${skin.accentColor}, transparent)`,
          }}
        />
      )}

      <svg
        viewBox="0 0 200 105"
        className="relative h-full w-full"
        style={{
          filter: isSpecial
            ? `drop-shadow(0 0 8px ${glow}99) drop-shadow(0 5px 10px rgba(0,0,0,0.9))`
            : 'drop-shadow(0 5px 10px rgba(0,0,0,0.85))',
        }}
      >
        <defs>
          <linearGradient id={uid} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={skin.primaryColor} />
            <stop offset="45%" stopColor={skin.accentColor} />
            <stop offset="72%" stopColor={glow} />
            <stop offset="100%" stopColor={skin.primaryColor} />
          </linearGradient>

          <linearGradient id={`${uid}-sheen`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.45" />
            <stop offset="35%" stopColor="#ffffff" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.35" />
          </linearGradient>

          <clipPath id={`${uid}-clip`}>{getWeaponSilhouette(weaponId)}</clipPath>
        </defs>

        {/* Evo Cobra Halo & Fang Aura */}
        {skin.isEvo && (
          <>
            <ellipse cx="105" cy="54" rx="74" ry="29" fill={glow} opacity="0.28" />
            <path
              d="M28 66 Q70 20 116 32 T178 44"
              fill="none"
              stroke={skin.accentColor}
              strokeWidth="2.5"
              strokeDasharray="6 3"
              opacity="0.9"
            />
            <path
              d="M36 42 Q85 72 130 56 T174 52"
              fill="none"
              stroke="#ef4444"
              strokeWidth="1.8"
              opacity="0.85"
            />
          </>
        )}

        {/* Base skinned gun body */}
        <g
          fill={`url(#${uid})`}
          stroke={isSpecial ? skin.accentColor : '#94a3b8'}
          strokeWidth={skin.isEvo ? '2.1' : isSpecial ? '1.5' : '1.1'}
        >
          {getWeaponSilhouette(weaponId)}
        </g>

        {/* Pattern layers clipped directly onto gun body so skins stand out unmistakably */}
        <g clipPath={`url(#${uid}-clip)`}>
          {skin.pattern === 'flame' && (
            <g opacity="0.85">
              <path
                d="M20 62 Q46 38 68 56 T116 42 T164 50 L185 68 L18 68 Z"
                fill={glow}
              />
              <path
                d="M42 64 Q72 40 96 52 T148 44 L178 58 L42 66 Z"
                fill="#fef08a"
                opacity="0.5"
              />
            </g>
          )}

          {skin.pattern === 'cobra' && (
            <g>
              <path
                d="M20 42 L180 42 L180 49 L20 49 Z"
                fill="#fbbf24"
                opacity="0.85"
              />
              <polygon points="74,40 84,48 74,56 79,48" fill="#fef08a" />
              <polygon points="98,40 108,48 98,56 103,48" fill="#fef08a" />
              <polygon points="122,40 132,48 122,56 127,48" fill="#ef4444" />
              <polygon points="146,40 156,48 146,56 151,48" fill="#fef08a" />
            </g>
          )}

          {skin.pattern === 'lightning' && (
            <g fill="none" stroke="#fef08a" strokeWidth="2.4" opacity="0.9">
              <polyline points="35,54 56,42 68,52 94,38 112,51 142,40 165,48" />
              <polyline points="50,62 78,48 96,58 128,43" stroke={glow} strokeWidth="1.8" />
            </g>
          )}

          {skin.pattern === 'stripes' && (
            <g stroke={skin.accentColor} strokeWidth="4.5" opacity="0.82">
              <line x1="48" y1="36" x2="62" y2="66" />
              <line x1="72" y1="36" x2="86" y2="66" />
              <line x1="96" y1="36" x2="110" y2="66" />
              <line x1="120" y1="36" x2="134" y2="66" />
              <line x1="144" y1="36" x2="158" y2="66" />
            </g>
          )}

          {skin.pattern === 'royal' && (
            <g>
              <rect x="30" y="42" width="142" height="5.5" fill="#fde047" opacity="0.72" />
              <circle cx="88" cy="49" r="6" fill="none" stroke="#fef08a" strokeWidth="2" />
              <circle cx="118" cy="47" r="4.5" fill="#fde047" opacity="0.85" />
            </g>
          )}

          {skin.pattern === 'camo' && (
            <g fill={skin.accentColor} opacity="0.62">
              <ellipse cx="52" cy="52" rx="14" ry="7" />
              <ellipse cx="88" cy="46" rx="16" ry="6" />
              <ellipse cx="126" cy="50" rx="14" ry="7" />
              <ellipse cx="92" cy="70" rx="8" ry="12" />
            </g>
          )}

          {/* Metallic sheen over receiver */}
          <rect x="0" y="26" width="200" height="68" fill={`url(#${uid}-sheen)`} />
        </g>

        {/* Optical Sight Glare & Barrel Trim */}
        {weaponId !== 'pan' && (
          <>
            <line
              x1="64"
              y1="40"
              x2="136"
              y2="40"
              stroke={isSpecial ? glow : '#cbd5e1'}
              strokeWidth="1.2"
              opacity="0.9"
            />
            {(weaponId === 'awm' || weaponId === 'kar98k' || weaponId === 'woodpecker' || weaponId === 'groza') && (
              <circle cx="114" cy="34.5" r="2.1" fill={isSpecial ? glow : '#38bdf8'} />
            )}
          </>
        )}
      </svg>

      {!compact && (
        <span
          className="absolute top-2 right-2 rounded px-1.5 py-0.5 text-[9px] font-black tracking-wider uppercase"
          style={{
            backgroundColor: skin.isEvo
              ? '#dc2626'
              : isSpecial
                ? `${skin.accentColor}40`
                : 'rgba(255,255,255,0.08)',
            border: `1px solid ${skin.isEvo ? '#fbbf24' : isSpecial ? skin.accentColor : 'rgba(255,255,255,0.18)'}`,
            color: skin.isEvo ? '#fef08a' : isSpecial ? '#ffffff' : '#cbd5e1',
          }}
        >
          {skin.rarity}
        </span>
      )}
    </div>
  );
}
