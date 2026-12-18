import React, { useEffect, useId, useState } from 'react';
import { CrestDesign } from '../types/game';
import { OFFICIAL_CREST_PATHS } from '../data/officialCrests';

interface ClubBadgeProps {
  crest: CrestDesign;
  shortName: string;
  clubId?: string;
  size?: number;
  className?: string;
}

export const ClubBadge: React.FC<ClubBadgeProps> = React.memo(({
  crest,
  shortName,
  clubId,
  size = 44,
  className = '',
}) => {
  const clipId = useId().replace(/:/g, '');
  const [imgFailed, setImgFailed] = useState(false);
  const [officialImgFailed, setOfficialImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [crest.customImageUrl]);

  useEffect(() => {
    setOfficialImgFailed(false);
  }, [clubId]);

  if (crest.customImageUrl && !imgFailed) {
    return (
      <div
        className={`relative shrink-0 flex items-center justify-center ${className}`}
        style={{ width: size, height: size }}
      >
        <img
          src={crest.customImageUrl}
          alt={shortName}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-contain drop-shadow-sm"
        />
      </div>
    );
  }

  const officialCrestUrl = clubId ? OFFICIAL_CREST_PATHS[clubId] : undefined;
  if (officialCrestUrl && !officialImgFailed) {
    return (
      <div
        className={`relative shrink-0 flex items-center justify-center ${className}`}
        style={{ width: size, height: size }}
      >
        <img
          src={officialCrestUrl}
          alt={shortName}
          loading="lazy"
          decoding="async"
          onError={() => setOfficialImgFailed(true)}
          className="h-full w-full object-contain drop-shadow-sm"
        />
      </div>
    );
  }

  const { shape, pattern, primaryColor, secondaryColor, accentColor } = crest;

  const getShapePath = () => {
    switch (shape) {
      case 'circle':
        return <circle cx="32" cy="32" r="27" />;
      case 'diamond':
        return <polygon points="32,3 60,32 32,61 4,32" />;
      case 'classic':
        return <path d="M10,8 H54 V34 C54,49 32,60 32,60 C32,60 10,49 10,34 Z" />;
      case 'banner':
        return <path d="M10,6 L54,6 L54,42 L32,60 L10,42 Z" />;
      case 'shield':
      default:
        return <path d="M10,8 Q32,3 54,8 V33 C54,48 32,60 32,60 C32,60 10,48 10,33 Z" />;
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={`shrink-0 drop-shadow-sm ${className}`}
      aria-label={`Escudo ${shortName}`}
    >
      <defs>
        <clipPath id={`clip_${clipId}`}>{getShapePath()}</clipPath>
      </defs>

      <g clipPath={`url(#clip_${clipId})`}>
        <rect x="0" y="0" width="64" height="64" fill={primaryColor} />
        {pattern === 'vertical' && (
          <>
            <rect x="13" y="0" width="8" height="64" fill={secondaryColor} />
            <rect x="28" y="0" width="8" height="64" fill={secondaryColor} />
            <rect x="43" y="0" width="8" height="64" fill={secondaryColor} />
          </>
        )}
        {pattern === 'horizontal' && (
          <>
            <rect x="0" y="12" width="64" height="9" fill={secondaryColor} />
            <rect x="0" y="29" width="64" height="9" fill={secondaryColor} />
            <rect x="0" y="46" width="64" height="9" fill={secondaryColor} />
          </>
        )}
        {pattern === 'halves' && <rect x="32" y="0" width="32" height="64" fill={secondaryColor} />}
        {pattern === 'diagonal' && (
          <polygon points="-10,54 54,-10 68,4 4,68" fill={secondaryColor} />
        )}
        {pattern === 'cross' && (
          <>
            <rect x="26" y="0" width="12" height="64" fill={secondaryColor} />
            <rect x="0" y="25" width="64" height="12" fill={secondaryColor} />
          </>
        )}
        {pattern === 'tricolor_vertical' && (
          <>
            <rect x="0" y="0" width="21.5" height="64" fill={primaryColor} />
            <rect x="21.5" y="0" width="21" height="64" fill={secondaryColor} />
            <rect x="42.5" y="0" width="21.5" height="64" fill={accentColor} />
          </>
        )}
        {pattern === 'tricolor_horizontal' && (
          <>
            <rect x="0" y="0" width="64" height="22" fill={primaryColor} />
            <rect x="0" y="22" width="64" height="18" fill={secondaryColor} />
            <rect x="0" y="40" width="64" height="24" fill={accentColor} />
          </>
        )}
        {/* Top metallic sheen & double inner bevel */}
        <rect x="0" y="0" width="64" height="22" fill="white" opacity="0.1" />
      </g>

      <g fill="none" stroke={accentColor} strokeWidth="2.3">
        {getShapePath()}
      </g>

      <circle
        cx="32"
        cy="32"
        r="12.5"
        fill="#0B1117"
        fillOpacity="0.9"
        stroke={accentColor}
        strokeWidth="1.5"
      />
      <text
        x="32"
        y="35.5"
        textAnchor="middle"
        fill="#F8FAFC"
        fontSize="9.5"
        fontWeight="700"
        fontFamily="Barlow Condensed, sans-serif"
        letterSpacing="0.6"
      >
        {shortName.slice(0, 3).toUpperCase()}
      </text>
    </svg>
  );
});

