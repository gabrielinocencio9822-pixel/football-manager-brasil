import React from 'react';
import { PlayerStarTier } from '../types/game';
import { getStarTierLabel } from '../utils/playerEvolution';

interface PlayerStarBadgeProps {
  tier?: PlayerStarTier;
  size?: number;
  showLabel?: boolean;
  className?: string;
}

export const PlayerStarBadge: React.FC<PlayerStarBadgeProps> = ({
  tier = 'none',
  size = 13,
  showLabel = false,
  className = '',
}) => {
  if (!tier || tier === 'none') return null;

  const palette =
    tier === 'red'
      ? {
          fill: '#EF4444',
          highlight: '#FECACA',
          stroke: '#FFFFFF',
          ringClass: 'bg-red-950/85 ring-1 ring-red-400/70',
          textClass: 'text-red-300',
        }
      : tier === 'gold'
      ? {
          fill: '#FACC15',
          highlight: '#FEF9C3',
          stroke: '#78350F',
          ringClass: 'bg-slate-950/85 ring-1 ring-amber-400/70',
          textClass: 'text-amber-300',
        }
      : {
          fill: '#F1F5F9',
          highlight: '#FFFFFF',
          stroke: '#334155',
          ringClass: 'bg-slate-900/80 ring-1 ring-slate-300/60',
          textClass: 'text-slate-200',
        };

  const title = getStarTierLabel(tier);

  return (
    <span
      className={`inline-flex items-center gap-1 shrink-0 align-middle ${className}`}
      title={title}
      aria-label={title}
    >
      <span
        className={`inline-flex items-center justify-center rounded-full p-[2px] shadow-sm ${palette.ringClass}`}
      >
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="shrink-0"
        >
          <path
            d="M12 2.2L14.95 8.18L21.55 9.14L16.77 13.79L17.9 20.36L12 17.26L6.1 20.36L7.23 13.79L2.45 9.14L9.05 8.18L12 2.2Z"
            fill={palette.fill}
            stroke={palette.stroke}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path
            d="M12 3.8L13.9 8.2L12 12.2L10.1 8.2L12 3.8Z"
            fill={palette.highlight}
            opacity="0.65"
          />
        </svg>
      </span>
      {showLabel && (
        <span className={`text-[11px] font-semibold ${palette.textClass}`}>
          {title}
        </span>
      )}
    </span>
  );
};
