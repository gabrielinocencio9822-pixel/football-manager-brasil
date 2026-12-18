import React from 'react';
import { OFFICIAL_CREST_PATHS } from '../data/officialCrests';
import { KitDesign } from '../types/game';

interface KitPreviewProps {
  kit: KitDesign;
  clubId?: string;
  label?: string;
  size?: number;
  hideLabel?: boolean;
  isGoalkeeper?: boolean;
  shirtNumber?: number;
  showShortsSocks?: boolean;
  className?: string;
}

function isLightHex(hex: string): boolean {
  const clean = (hex || '').replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.68;
}

function resolveGoalkeeperKit(baseKit: KitDesign): KitDesign {
  const hex = baseKit.primaryColor.toLowerCase();
  const isPurplePrimary =
    hex.includes('6d28') ||
    hex.includes('7c3a') ||
    hex.includes('5b21') ||
    hex.includes('482e') ||
    hex.includes('6334');
  const primary = isPurplePrimary ? '#059669' : '#6D28D9';
  const secondary = isPurplePrimary ? '#065F46' : '#4C1D95';
  return {
    clubId: baseKit.clubId,
    primaryColor: primary,
    secondaryColor: secondary,
    accentColor: '#E2E8F0',
    pattern: 'sleeves',
    shortsColor: '#111827',
    shortsTrimColor: '#E2E8F0',
    socksColor: '#111827',
    socksTrimColor: primary,
    collarColor: '#E2E8F0',
    collarStyle: 'crew',
    sleeveColor: secondary,
    cuffColor: '#E2E8F0',
  };
}

export const KitPreview: React.FC<KitPreviewProps> = ({
  kit,
  clubId,
  label = 'Uniforme',
  size = 76,
  hideLabel = false,
  isGoalkeeper = false,
  shirtNumber,
  showShortsSocks = false,
  className = '',
}) => {
  const clipId = React.useId().replace(/:/g, '');
  const [imgFailed, setImgFailed] = React.useState(false);

  const effectiveKit = isGoalkeeper ? resolveGoalkeeperKit(kit) : kit;
  const effectiveClubId = clubId || effectiveKit.clubId;
  const crestUrl = effectiveClubId ? OFFICIAL_CREST_PATHS[effectiveClubId] : undefined;

  React.useEffect(() => {
    setImgFailed(false);
  }, [effectiveKit.customImageUrl]);

  if (effectiveKit.customImageUrl && !imgFailed) {
    return (
      <div className={`flex flex-col items-center gap-1 ${className}`}>
        <div
          className="relative overflow-hidden rounded-lg border border-slate-700/80 bg-slate-900 flex items-center justify-center"
          style={{ width: size, height: size }}
        >
          <img
            src={effectiveKit.customImageUrl}
            alt={label}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-contain p-0.5"
          />
          {shirtNumber !== undefined && (
            <span className="absolute bottom-0.5 right-0.5 rounded bg-slate-950/85 px-1 font-mono text-[9px] font-bold text-white">
              {shirtNumber}
            </span>
          )}
        </div>
        {!hideLabel && <span className="text-xs text-slate-400">{label}</span>}
      </div>
    );
  }

  const shirtPath =
    'M22,12 L30,10 C32,14 40,14 42,10 L50,12 L64,22 L57,35 L50,31 L50,62 L22,62 L22,31 L15,35 L8,22 Z';

  const isLightBody = isLightHex(effectiveKit.primaryColor);
  const collarColor =
    effectiveKit.collarColor || effectiveKit.accentColor || effectiveKit.secondaryColor;
  const cuffColor =
    effectiveKit.cuffColor || effectiveKit.accentColor || effectiveKit.secondaryColor;
  const collarStyle = effectiveKit.collarStyle || 'crew';
  const showCustomSleeves =
    effectiveKit.pattern !== 'sleeves' &&
    effectiveKit.sleeveColor &&
    effectiveKit.sleeveColor.toLowerCase() !== effectiveKit.primaryColor.toLowerCase();

  const shortsColor = effectiveKit.shortsColor || (isLightBody ? effectiveKit.secondaryColor : '#F8FAFC');
  const shortsTrim = effectiveKit.shortsTrimColor || effectiveKit.primaryColor;
  const socksColor = effectiveKit.socksColor || effectiveKit.primaryColor;
  const socksTrim = effectiveKit.socksTrimColor || effectiveKit.secondaryColor;

  const sponsorText = !isGoalkeeper ? effectiveKit.sponsorText : undefined;
  const sponsorFill = effectiveKit.sponsorColor || (isLightBody ? '#0F172A' : '#FFFFFF');
  const sponsorStroke = isLightHex(sponsorFill) ? '#0F172A' : '#FFFFFF';

  return (
    <div className={`flex flex-col items-center gap-1 ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 72 72"
        aria-label={label}
        className="drop-shadow-[0_2px_3px_rgba(0,0,0,0.45)]"
      >
        <defs>
          <clipPath id={`kit_${clipId}`}>
            <path d={shirtPath} />
          </clipPath>
        </defs>
        <g clipPath={`url(#kit_${clipId})`}>
          <rect x="0" y="0" width="72" height="72" fill={effectiveKit.primaryColor} />

          {effectiveKit.pattern === 'vertical' && (
            <>
              <rect x="23" y="0" width="5" height="72" fill={effectiveKit.secondaryColor} />
              <rect x="33.5" y="0" width="5" height="72" fill={effectiveKit.secondaryColor} />
              <rect x="44" y="0" width="5" height="72" fill={effectiveKit.secondaryColor} />
            </>
          )}

          {effectiveKit.pattern === 'pinstripes' && (
            <>
              <rect x="24" y="0" width="1.2" height="72" fill={effectiveKit.secondaryColor} />
              <rect x="28.8" y="0" width="1.2" height="72" fill={effectiveKit.secondaryColor} />
              <rect x="33.6" y="0" width="1.2" height="72" fill={effectiveKit.secondaryColor} />
              <rect x="38.4" y="0" width="1.2" height="72" fill={effectiveKit.secondaryColor} />
              <rect x="43.2" y="0" width="1.2" height="72" fill={effectiveKit.secondaryColor} />
              <rect x="48" y="0" width="1.2" height="72" fill={effectiveKit.secondaryColor} />
            </>
          )}

          {effectiveKit.pattern === 'hoops' && (
            <>
              <rect x="0" y="15" width="72" height="7.5" fill={effectiveKit.secondaryColor} />
              <rect x="0" y="29" width="72" height="7.5" fill={effectiveKit.secondaryColor} />
              <rect x="0" y="43" width="72" height="7.5" fill={effectiveKit.secondaryColor} />
              <rect x="0" y="56" width="72" height="6" fill={effectiveKit.secondaryColor} />
            </>
          )}

          {effectiveKit.pattern === 'hoops_thin' && (
            <>
              <rect x="0" y="16" width="72" height="3.5" fill={effectiveKit.secondaryColor} />
              <rect x="0" y="24" width="72" height="3.5" fill={effectiveKit.secondaryColor} />
              <rect x="0" y="32" width="72" height="3.5" fill={effectiveKit.secondaryColor} />
              <rect x="0" y="40" width="72" height="3.5" fill={effectiveKit.secondaryColor} />
              <rect x="0" y="48" width="72" height="3.5" fill={effectiveKit.secondaryColor} />
              <rect x="0" y="56" width="72" height="3.5" fill={effectiveKit.secondaryColor} />
            </>
          )}

          {effectiveKit.pattern === 'chest_band' && (
            <>
              <rect x="0" y="25" width="72" height="10.5" fill={effectiveKit.secondaryColor} />
              {effectiveKit.accentColor &&
                effectiveKit.accentColor.toLowerCase() !== effectiveKit.primaryColor.toLowerCase() &&
                effectiveKit.accentColor.toLowerCase() !== effectiveKit.secondaryColor.toLowerCase() && (
                  <>
                    <rect x="0" y="24" width="72" height="1.2" fill={effectiveKit.accentColor} />
                    <rect x="0" y="35.3" width="72" height="1.2" fill={effectiveKit.accentColor} />
                  </>
                )}
            </>
          )}

          {effectiveKit.pattern === 'center_stripe' && (
            <>
              <rect x="29.5" y="0" width="13" height="72" fill={effectiveKit.secondaryColor} />
              {effectiveKit.accentColor &&
                effectiveKit.accentColor.toLowerCase() !== effectiveKit.primaryColor.toLowerCase() &&
                effectiveKit.accentColor.toLowerCase() !== effectiveKit.secondaryColor.toLowerCase() && (
                  <>
                    <rect x="28" y="0" width="1.5" height="72" fill={effectiveKit.accentColor} />
                    <rect x="42.5" y="0" width="1.5" height="72" fill={effectiveKit.accentColor} />
                  </>
                )}
            </>
          )}

          {effectiveKit.pattern === 'halves' && (
            <rect x="36" y="0" width="36" height="72" fill={effectiveKit.secondaryColor} />
          )}

          {effectiveKit.pattern === 'quartered' && (
            <>
              <rect x="36" y="0" width="36" height="36" fill={effectiveKit.secondaryColor} />
              <rect x="0" y="36" width="36" height="36" fill={effectiveKit.secondaryColor} />
            </>
          )}

          {effectiveKit.pattern === 'sash' && (
            <polygon points="14,10 26,10 56,64 44,64" fill={effectiveKit.secondaryColor} />
          )}

          {effectiveKit.pattern === 'sleeves' && (
            <>
              <rect x="0" y="0" width="22" height="40" fill={effectiveKit.secondaryColor} />
              <rect x="50" y="0" width="22" height="40" fill={effectiveKit.secondaryColor} />
            </>
          )}

          {showCustomSleeves && (
            <>
              <rect x="0" y="0" width="22" height="40" fill={effectiveKit.sleeveColor} />
              <rect x="50" y="0" width="22" height="40" fill={effectiveKit.sleeveColor} />
            </>
          )}

          {effectiveKit.pattern === 'tricolor_vertical' && (
            <>
              <rect x="22" y="0" width="6" height="72" fill={effectiveKit.secondaryColor} />
              <rect x="28" y="0" width="2.5" height="72" fill={effectiveKit.accentColor} />
              <rect x="30.5" y="0" width="11" height="72" fill={effectiveKit.primaryColor} />
              <rect x="41.5" y="0" width="2.5" height="72" fill={effectiveKit.accentColor} />
              <rect x="44" y="0" width="6" height="72" fill={effectiveKit.secondaryColor} />
            </>
          )}

          {effectiveKit.pattern === 'tricolor_horizontal' &&
            (isLightBody ? (
              <>
                <rect x="0" y="23" width="72" height="5.5" fill={effectiveKit.secondaryColor} />
                <rect x="0" y="28.5" width="72" height="2.5" fill={effectiveKit.primaryColor} />
                <rect x="0" y="31" width="72" height="5.5" fill={effectiveKit.accentColor} />
              </>
            ) : (
              <>
                <rect x="0" y="16" width="72" height="6" fill={effectiveKit.secondaryColor} />
                <rect x="0" y="22" width="72" height="2.5" fill={effectiveKit.accentColor} />
                <rect x="0" y="32" width="72" height="6" fill={effectiveKit.secondaryColor} />
                <rect x="0" y="38" width="72" height="2.5" fill={effectiveKit.accentColor} />
                <rect x="0" y="48" width="72" height="6" fill={effectiveKit.secondaryColor} />
              </>
            ))}

          {effectiveKit.pattern === 'chevron' && (
            <polygon
              points="8,16 36,34 64,16 64,25 36,43 8,25"
              fill={effectiveKit.secondaryColor}
            />
          )}

          {/* Sleeve cuffs */}
          <line x1="8" y1="22" x2="15" y2="35" stroke={cuffColor} strokeWidth="2.8" />
          <line x1="64" y1="22" x2="57" y2="35" stroke={cuffColor} strokeWidth="2.8" />

          {/* Subtle chest shading for depth */}
          <rect x="0" y="10" width="72" height="4" fill="#000000" opacity="0.1" />
        </g>

        {/* Shirt silhouette outline */}
        <path d={shirtPath} fill="none" stroke={collarColor} strokeWidth="1.5" opacity="0.9" />

        {/* Collar style */}
        {collarStyle === 'v' && (
          <path d="M29,10.5 L36,19 L43,10.5" fill="none" stroke={collarColor} strokeWidth="2.4" strokeLinejoin="round" />
        )}
        {collarStyle === 'crew' && (
          <path d="M29.5,10 C32,16.5 40,16.5 42.5,10" fill="none" stroke={collarColor} strokeWidth="2.6" />
        )}
        {collarStyle === 'polo' && (
          <>
            <polygon points="29,10 36,15.5 27,15" fill={collarColor} />
            <polygon points="43,10 36,15.5 45,15" fill={collarColor} />
            <line x1="36" y1="15.5" x2="36" y2="20" stroke={collarColor} strokeWidth="1.6" />
          </>
        )}

        {/* Official Club Crest on chest (viewer right chest = player left chest) */}
        {crestUrl ? (
          <image
            href={crestUrl}
            x="40"
            y="18.5"
            width="7.5"
            height="7.5"
            preserveAspectRatio="xMidYMid meet"
          />
        ) : (
          <circle
            cx="43.5"
            cy="22"
            r="3"
            fill={effectiveKit.accentColor}
            stroke={isLightBody ? '#0F172A' : '#FFFFFF'}
            strokeWidth="0.9"
          />
        )}

        {/* Chest sponsor text when space allows and no shirt number overrides chest */}
        {sponsorText && shirtNumber === undefined && size >= 44 && (
          <text
            x="36"
            y="36.5"
            textAnchor="middle"
            fill={sponsorFill}
            stroke={sponsorStroke}
            strokeWidth="1.4"
            paintOrder="stroke"
            fontSize="4.6"
            fontWeight="800"
            letterSpacing="0.3"
            fontFamily="sans-serif"
          >
            {sponsorText.slice(0, 11)}
          </text>
        )}

        {shirtNumber !== undefined && (
          <text
            x="36"
            y="44"
            textAnchor="middle"
            fill={isLightBody ? '#0F172A' : '#FFFFFF'}
            stroke={isLightBody ? '#FFFFFF' : '#0F172A'}
            strokeWidth="2.2"
            paintOrder="stroke"
            fontSize="14"
            fontWeight="800"
            fontFamily="monospace"
          >
            {shirtNumber}
          </text>
        )}
      </svg>

      {showShortsSocks && (
        <svg
          width={Math.round(size * 0.78)}
          height={Math.round(size * 0.42)}
          viewBox="0 0 72 36"
          aria-hidden="true"
          className="drop-shadow-[0_1px_2px_rgba(0,0,0,0.4)]"
        >
          {/* Shorts */}
          <path
            d="M21,2 L51,2 L55,20 L40,20 L36,11 L32,20 L17,20 Z"
            fill={shortsColor}
            stroke={shortsTrim}
            strokeWidth="1.4"
          />
          <line x1="21" y1="2" x2="18" y2="19" stroke={shortsTrim} strokeWidth="1.8" />
          <line x1="51" y1="2" x2="54" y2="19" stroke={shortsTrim} strokeWidth="1.8" />
          {/* Socks */}
          <rect x="22" y="23" width="9" height="11" rx="1.5" fill={socksColor} stroke="#0F172A" strokeWidth="0.8" />
          <rect x="22" y="24" width="9" height="2.4" fill={socksTrim} />
          <rect x="41" y="23" width="9" height="11" rx="1.5" fill={socksColor} stroke="#0F172A" strokeWidth="0.8" />
          <rect x="41" y="24" width="9" height="2.4" fill={socksTrim} />
        </svg>
      )}

      {!hideLabel && <span className="text-xs font-medium text-slate-300">{label}</span>}
    </div>
  );
};
