import React from 'react';

interface TrophyArtProps {
  competitionName: string;
  size?: number;
  isSim?: boolean;
  className?: string;
}

type TrophyKind =
  | 'libertadores'
  | 'brasileirao'
  | 'copa_brasil'
  | 'champions'
  | 'europa'
  | 'conference'
  | 'sulamericana'
  | 'mundial'
  | 'recopa'
  | 'premier'
  | 'bundesliga'
  | 'laliga'
  | 'serie_a_ita'
  | 'estadual'
  | 'generic';

function resolveTrophyKind(name: string): TrophyKind {
  const n = name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  if (n.includes('libertadores')) return 'libertadores';
  if (
    n.includes('brasileirao') ||
    n.includes('serie a brasil') ||
    n.includes('campeonato brasileiro') ||
    n.includes('serie b') ||
    n.includes('serie c') ||
    n.includes('serie d')
  ) {
    if (n.includes('italia') || n.includes('serie bkt')) return 'serie_a_ita';
    return 'brasileirao';
  }
  if (n.includes('copa do brasil')) return 'copa_brasil';
  if (n.includes('champions')) return 'champions';
  if (n.includes('europa league') || n.includes('liga europa')) return 'europa';
  if (n.includes('conference')) return 'conference';
  if (n.includes('sul-americana') || n.includes('sulamericana') || n.includes('sudamericana')) return 'sulamericana';
  if (n.includes('mundial') || n.includes('intercontinental') || n.includes('club world')) return 'mundial';
  if (n.includes('recopa') || n.includes('supercopa') || n.includes('super cup')) return 'recopa';
  if (n.includes('premier') || n.includes('ingles') || n.includes('fa cup') || n.includes('championship')) return 'premier';
  if (n.includes('bundesliga') || n.includes('alemao')) return 'bundesliga';
  if (n.includes('la liga') || n.includes('espanhol') || n.includes('copa del rey')) return 'laliga';
  if (n.includes('serie a') && (n.includes('ital') || !n.includes('brasil'))) return 'serie_a_ita';
  if (
    n.includes('paulist') ||
    n.includes('carioca') ||
    n.includes('mineiro') ||
    n.includes('gaucho') ||
    n.includes('baiano') ||
    n.includes('paranaense') ||
    n.includes('cearense') ||
    n.includes('pernambucano') ||
    n.includes('estadual') ||
    n.includes('copa do nordeste') ||
    n.includes('copa verde') ||
    n.includes('sul-sudeste')
  ) {
    return 'estadual';
  }
  return 'generic';
}

export const TrophyArt: React.FC<TrophyArtProps> = ({
  competitionName,
  size = 58,
  isSim = false,
  className = '',
}) => {
  const uid = React.useId().replace(/:/g, '');
  const kind = resolveTrophyKind(competitionName);

  const goldGrad = `gold_${uid}`;
  const goldDarkGrad = `gold_dark_${uid}`;
  const silverGrad = `silver_${uid}`;
  const woodGrad = `wood_${uid}`;
  const greenGrad = `green_${uid}`;
  const blueGrad = `blue_${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      className={`shrink-0 drop-shadow-sm ${className}`}
      aria-label={`Troféu ${competitionName}`}
    >
      <defs>
        <linearGradient id={goldGrad} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="38%" stopColor="#F59E0B" />
          <stop offset="75%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#92400E" />
        </linearGradient>
        <linearGradient id={goldDarkGrad} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="55%" stopColor="#B45309" />
          <stop offset="100%" stopColor="#78350F" />
        </linearGradient>
        <linearGradient id={silverGrad} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="35%" stopColor="#CBD5E1" />
          <stop offset="70%" stopColor="#94A3B8" />
          <stop offset="100%" stopColor="#475569" />
        </linearGradient>
        <linearGradient id={woodGrad} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#451A03" />
          <stop offset="50%" stopColor="#78350F" />
          <stop offset="100%" stopColor="#291206" />
        </linearGradient>
        <linearGradient id={greenGrad} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#34D399" />
          <stop offset="100%" stopColor="#065F46" />
        </linearGradient>
        <linearGradient id={blueGrad} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#60A5FA" />
          <stop offset="100%" stopColor="#1E3A8A" />
        </linearGradient>
      </defs>

      <ellipse cx="40" cy="74" rx="22" ry="3.5" fill="#0F172A" opacity="0.16" />

      {kind === 'libertadores' && (
        <g>
          <rect x="20" y="64" width="40" height="8" rx="1.5" fill={`url(#${woodGrad})`} stroke="#1E1B18" strokeWidth="0.8" />
          <rect x="23" y="54" width="34" height="10" rx="1" fill={`url(#${woodGrad})`} stroke="#1E1B18" strokeWidth="0.8" />
          <rect x="25" y="56" width="6" height="3" fill={`url(#${silverGrad})`} />
          <rect x="33" y="56" width="6" height="3" fill={`url(#${silverGrad})`} />
          <rect x="41" y="56" width="6" height="3" fill={`url(#${silverGrad})`} />
          <rect x="49" y="56" width="6" height="3" fill={`url(#${silverGrad})`} />
          <rect x="25" y="60.2" width="6" height="2.6" fill={`url(#${silverGrad})`} />
          <rect x="33" y="60.2" width="6" height="2.6" fill={`url(#${silverGrad})`} />
          <rect x="41" y="60.2" width="6" height="2.6" fill={`url(#${silverGrad})`} />
          <rect x="49" y="60.2" width="6" height="2.6" fill={`url(#${silverGrad})`} />
          <rect x="22" y="66" width="36" height="3.5" fill={`url(#${silverGrad})`} opacity="0.85" />
          <path d="M27,54 L31,34 H49 L53,54 Z" fill={`url(#${silverGrad})`} />
          <path d="M27,22 C17,22 17,37 28,39" fill="none" stroke={`url(#${silverGrad})`} strokeWidth="2.8" strokeLinecap="round" />
          <path d="M53,22 C63,22 63,37 52,39" fill="none" stroke={`url(#${silverGrad})`} strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="40" cy="26" r="13.5" fill={`url(#${silverGrad})`} stroke="#475569" strokeWidth="0.8" />
          <rect x="26.5" y="24" width="27" height="4" fill="#B45309" opacity="0.85" />
          <ellipse cx="36" cy="21" rx="4" ry="2.2" fill="#FFFFFF" opacity="0.45" />
          <circle cx="40" cy="8.5" r="2.2" fill={`url(#${goldGrad})`} />
          <path d="M37,13 L40,10.5 L43,13 L41.5,14.5 L40,12.5 L38.5,14.5 Z" fill={`url(#${silverGrad})`} />
        </g>
      )}

      {kind === 'brasileirao' && (
        <g>
          <path d="M22,64 H58 L61,72 H19 Z" fill="#1E293B" stroke="#0F172A" strokeWidth="1" />
          <rect x="26" y="57" width="28" height="7" fill="#0F172A" />
          <rect x="30" y="65.5" width="20" height="4" rx="0.8" fill={`url(#${goldGrad})`} />
          <path d="M31,57 C25,45 22,30 27,20" fill="none" stroke={`url(#${goldGrad})`} strokeWidth="4.2" strokeLinecap="round" />
          <path d="M49,57 C55,45 58,30 53,20" fill="none" stroke={`url(#${goldGrad})`} strokeWidth="4.2" strokeLinecap="round" />
          <path d="M37,57 C34,42 36,30 40,26" fill="none" stroke={`url(#${goldDarkGrad})`} strokeWidth="3" strokeLinecap="round" />
          <path d="M43,57 C46,42 44,30 40,26" fill="none" stroke={`url(#${goldDarkGrad})`} strokeWidth="3" strokeLinecap="round" />
          <circle cx="40" cy="22" r="12.5" fill={`url(#${goldGrad})`} stroke="#92400E" strokeWidth="0.9" />
          <path d="M28,22 Q40,27 52,22" fill="none" stroke={`url(#${greenGrad})`} strokeWidth="3.5" />
          <circle cx="40" cy="22" r="4.5" fill={`url(#${blueGrad})`} stroke="#FEF08A" strokeWidth="0.9" />
          <circle cx="35" cy="17" r="2.2" fill="#FFFFFF" opacity="0.45" />
        </g>
      )}

      {kind === 'copa_brasil' && (
        <g>
          <ellipse cx="40" cy="69" rx="18" ry="4" fill="#14532D" />
          <rect x="26" y="60" width="28" height="8" rx="2" fill={`url(#${goldDarkGrad})`} />
          <rect x="29" y="62.5" width="22" height="3" fill={`url(#${greenGrad})`} />
          <path d="M35,60 L37,43 H43 L45,60 Z" fill={`url(#${goldGrad})`} />
          <path d="M26,20 C16,22 18,40 31,42" fill="none" stroke={`url(#${goldGrad})`} strokeWidth="3" strokeLinecap="round" />
          <path d="M54,20 C64,22 62,40 49,42" fill="none" stroke={`url(#${goldGrad})`} strokeWidth="3" strokeLinecap="round" />
          <path d="M23,13 H57 L50,36 C48,43 44,45 40,45 C36,45 32,43 30,36 Z" fill={`url(#${goldGrad})`} stroke="#92400E" strokeWidth="0.9" />
          <ellipse cx="40" cy="13" rx="17" ry="3.2" fill="#FEF08A" stroke="#D97706" strokeWidth="0.8" />
          <rect x="28" y="25" width="24" height="3.2" fill={`url(#${greenGrad})`} opacity="0.9" />
          <circle cx="40" cy="26.5" r="3" fill={`url(#${blueGrad})`} stroke="#FEF08A" strokeWidth="0.7" />
        </g>
      )}

      {kind === 'champions' && (
        <g>
          <rect x="26" y="63" width="28" height="8" rx="1.5" fill="#1E293B" />
          <rect x="29" y="65.5" width="22" height="3" fill={`url(#${silverGrad})`} />
          <path d="M28,18 C11,11 10,36 27,45" fill="none" stroke={`url(#${silverGrad})`} strokeWidth="4.2" strokeLinecap="round" />
          <path d="M52,18 C69,11 70,36 53,45" fill="none" stroke={`url(#${silverGrad})`} strokeWidth="4.2" strokeLinecap="round" />
          <path d="M27,15 H53 L49,40 C48,48 44,53 45,63 H35 C36,53 32,48 31,40 Z" fill={`url(#${silverGrad})`} stroke="#475569" strokeWidth="0.9" />
          <ellipse cx="40" cy="15" rx="13" ry="2.6" fill="#F8FAFC" stroke="#64748B" strokeWidth="0.8" />
          <circle cx="40" cy="31" r="5" fill="none" stroke="#475569" strokeWidth="1" opacity="0.55" />
          <path d="M37,29 L40,27 L43,29 L42,33 L38,33 Z" fill="#FFFFFF" opacity="0.7" />
        </g>
      )}

      {kind === 'europa' && (
        <g>
          <polygon points="24,62 56,62 60,72 20,72" fill="#1E293B" stroke="#F97316" strokeWidth="1" />
          <rect x="29" y="55" width="22" height="7" fill="#334155" />
          <path d="M23,14 H57 L48,45 L45,55 H35 L32,45 Z" fill={`url(#${silverGrad})`} stroke="#475569" strokeWidth="0.9" />
          <path d="M28,22 H52 M30,30 H50 M32,38 H48" stroke="#64748B" strokeWidth="1.2" opacity="0.65" />
          <ellipse cx="40" cy="14" rx="17" ry="3" fill="#F8FAFC" stroke="#64748B" strokeWidth="0.8" />
          <rect x="32" y="65" width="16" height="3.5" fill="#F97316" rx="0.5" />
        </g>
      )}

      {kind === 'conference' && (
        <g>
          <rect x="25" y="62" width="30" height="9" rx="1.5" fill="#0F172A" stroke="#10B981" strokeWidth="0.9" />
          <path d="M26,18 Q24,38 35,52 L34,62 H46 L45,52 Q56,38 54,18 Z" fill={`url(#${silverGrad})`} stroke="#475569" strokeWidth="0.8" />
          <path d="M31,18 Q30,36 37,52 M40,18 V52 M49,18 Q50,36 43,52" stroke="#10B981" strokeWidth="1.2" opacity="0.7" fill="none" />
          <ellipse cx="40" cy="18" rx="14" ry="2.6" fill="#E2E8F0" />
        </g>
      )}

      {kind === 'sulamericana' && (
        <g>
          <rect x="21" y="63" width="38" height="8" rx="1.5" fill="#1E293B" />
          <rect x="25" y="54" width="30" height="9" rx="1" fill="#0F172A" />
          <rect x="27" y="57" width="26" height="3" fill={`url(#${silverGrad})`} opacity="0.85" />
          <path d="M34,54 L36,38 H44 L46,54 Z" fill={`url(#${silverGrad})`} />
          <path d="M24,16 H56 L49,36 C47,41 44,43 40,43 C36,43 33,41 31,36 Z" fill={`url(#${silverGrad})`} stroke="#475569" strokeWidth="0.9" />
          <rect x="27" y="20" width="26" height="3.2" fill={`url(#${goldGrad})`} />
          <ellipse cx="40" cy="16" rx="16" ry="2.8" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="0.8" />
        </g>
      )}

      {kind === 'mundial' && (
        <g>
          <path d="M24,61 H56 L59,72 H21 Z" fill="#0F172A" stroke={`url(#${goldGrad})`} strokeWidth="1" />
          <rect x="30" y="64" width="20" height="4" rx="1" fill={`url(#${goldGrad})`} />
          <path d="M32,61 C27,48 25,36 31,26" fill="none" stroke={`url(#${goldGrad})`} strokeWidth="4" strokeLinecap="round" />
          <path d="M48,61 C53,48 55,36 49,26" fill="none" stroke={`url(#${goldGrad})`} strokeWidth="4" strokeLinecap="round" />
          <path d="M38,61 C36,46 38,37 40,30" fill="none" stroke={`url(#${silverGrad})`} strokeWidth="3" strokeLinecap="round" />
          <circle cx="40" cy="21" r="12" fill={`url(#${goldGrad})`} stroke="#92400E" strokeWidth="0.9" />
          <ellipse cx="40" cy="21" rx="11.5" ry="4.5" fill="none" stroke="#FEF08A" strokeWidth="1" />
          <ellipse cx="40" cy="21" rx="4.5" ry="11.5" fill="none" stroke="#FEF08A" strokeWidth="1" />
        </g>
      )}

      {kind === 'bundesliga' && (
        <g>
          <circle cx="40" cy="40" r="28" fill={`url(#${silverGrad})`} stroke="#475569" strokeWidth="1.5" />
          <circle cx="40" cy="40" r="22" fill="none" stroke={`url(#${goldGrad})`} strokeWidth="2.5" />
          <circle cx="40" cy="40" r="15" fill="#F8FAFC" stroke="#64748B" strokeWidth="1" />
          <circle cx="40" cy="40" r="7" fill={`url(#${greenGrad})`} stroke={`url(#${goldGrad})`} strokeWidth="1.8" />
          {[0, 60, 120, 180, 240, 300].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            const cx = 40 + Math.cos(rad) * 22;
            const cy = 40 + Math.sin(rad) * 22;
            return <circle key={deg} cx={cx} cy={cy} r="2.2" fill={`url(#${greenGrad})`} />;
          })}
        </g>
      )}

      {kind === 'premier' && (
        <g>
          <rect x="24" y="62" width="32" height="9" rx="1.5" fill="#1E1B4B" stroke="#A855F7" strokeWidth="0.8" />
          <rect x="30" y="65" width="20" height="3.2" fill={`url(#${silverGrad})`} />
          <path d="M27,24 C17,24 17,40 29,43" fill="none" stroke={`url(#${silverGrad})`} strokeWidth="3.2" strokeLinecap="round" />
          <path d="M53,24 C63,24 63,40 51,43" fill="none" stroke={`url(#${silverGrad})`} strokeWidth="3.2" strokeLinecap="round" />
          <path d="M27,22 H53 L48,47 L45,62 H35 L32,47 Z" fill={`url(#${silverGrad})`} stroke="#475569" strokeWidth="0.8" />
          <path d="M28,22 L31,11 L36,16 L40,9 L44,16 L49,11 L52,22 Z" fill={`url(#${goldGrad})`} stroke="#92400E" strokeWidth="0.8" />
          <rect x="31" y="34" width="18" height="3" fill="#6D28D9" />
        </g>
      )}

      {kind === 'serie_a_ita' && (
        <g>
          <ellipse cx="40" cy="69" rx="16" ry="3.5" fill="#0F172A" />
          <rect x="28" y="61" width="24" height="7" rx="1.5" fill={`url(#${blueGrad})`} />
          <path d="M25,14 H55 L46,45 L44,61 H36 L34,45 Z" fill={`url(#${goldGrad})`} stroke="#92400E" strokeWidth="0.9" />
          <ellipse cx="40" cy="14" rx="15" ry="2.8" fill="#FEF08A" />
          <circle cx="40" cy="29" r="5" fill={`url(#${blueGrad})`} stroke="#FEF08A" strokeWidth="1" />
        </g>
      )}

      {(kind === 'recopa' || kind === 'laliga' || kind === 'estadual' || kind === 'generic') && (
        <g>
          <rect x="24" y="62" width="32" height="9" rx="1.8" fill={kind === 'estadual' ? '#1E3A8A' : '#1E293B'} />
          <rect x="29" y="65" width="22" height="3.2" rx="0.6" fill={`url(#${silverGrad})`} />
          <path
            d="M27,20 C16,20 16,38 29,42"
            fill="none"
            stroke={`url(#${kind === 'laliga' ? silverGrad : goldGrad})`}
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <path
            d="M53,20 C64,20 64,38 51,42"
            fill="none"
            stroke={`url(#${kind === 'laliga' ? silverGrad : goldGrad})`}
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <path
            d="M35,62 L37,44 H43 L45,62 Z"
            fill={`url(#${kind === 'laliga' ? silverGrad : goldGrad})`}
          />
          <path
            d="M26,15 H54 L49,38 C47,43 44,45 40,45 C36,45 33,43 31,38 Z"
            fill={`url(#${kind === 'laliga' ? silverGrad : goldGrad})`}
            stroke={kind === 'laliga' ? '#475569' : '#92400E'}
            strokeWidth="0.9"
          />
          <ellipse
            cx="40"
            cy="15"
            rx="14"
            ry="2.8"
            fill={kind === 'laliga' ? '#F8FAFC' : '#FEF08A'}
          />
          {kind === 'estadual' && (
            <circle cx="40" cy="27" r="4.5" fill={`url(#${blueGrad})`} stroke="#FEF08A" strokeWidth="1" />
          )}
          {kind === 'recopa' && (
            <polygon
              points="40,21 41.8,25.2 46.4,25.5 42.8,28.4 44,33 40,30.4 36,33 37.2,28.4 33.6,25.5 38.2,25.2"
              fill="#FFFFFF"
              opacity="0.9"
            />
          )}
          {isSim && kind === 'generic' && (
            <circle cx="40" cy="26" r="3.5" fill="#FEF08A" opacity="0.9" />
          )}
        </g>
      )}
    </svg>
  );
};
