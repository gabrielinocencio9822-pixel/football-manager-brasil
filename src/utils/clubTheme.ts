import { Club } from '../types/game';

export interface ClubTheme {
  primary: string;
  secondary: string;
  accent: string;
  canvasBg: string; // Soft tinted club canvas for legacy Brasfoot widgets
  panelBg: string; // Box interior tint matching club
  headerBarBg: string; // Strong club header bar (Próximo Jogo / Jogador)
  headerBarText: string;
  secondaryBarBg: string; // Secondary club header bar (e.g. player inspector)
  secondaryBarText: string;
  titleText: string; // Club name & main headings on canvasBg
  subtitleText: string; // Coach name / secondary accent on canvasBg
  borderColor: string;
  meterFill: string;
  primaryButtonBg: string;
  primaryButtonText: string;
  badgeBg: string;
  badgeText: string;
  // Dynamic Dark Console UI Tokens
  uiPrimary: string;
  uiSecondary: string;
  uiAccent: string; // Guaranteed >= 5.3:1 contrast on dark panels (#0A111D)
  uiAccentSecondary: string; // Guaranteed >= 4.6:1 contrast on dark panels
  uiSoftBg: string;
  uiSoftBorder: string;
  uiWorkspaceBg: string;
  uiCardBg: string;
  uiCardHeaderBg: string;
  uiBtnText: string;
  isMonochrome: boolean;
}

function parseHex(hex: string): [number, number, number] {
  const cleaned = hex.replace('#', '').trim();
  const full =
    cleaned.length === 3
      ? cleaned
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : cleaned.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [14, 116, 144];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function toHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((n) => n.toString(16).padStart(2, '0'))
      .join('')
  );
}

function toRgba(hex: string, alpha: number): string {
  const [r, g, b] = parseHex(hex);
  const a = Math.max(0, Math.min(1, alpha));
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

function mixColors(hexA: string, hexB: string, weightB: number): string {
  const [r1, g1, b1] = parseHex(hexA);
  const [r2, g2, b2] = parseHex(hexB);
  const w = Math.max(0, Math.min(1, weightB));
  return toHex(r1 * (1 - w) + r2 * w, g1 * (1 - w) + g2 * w, b1 * (1 - w) + b2 * w);
}

function getRelativeLuminance(hex: string): number {
  const [r, g, b] = parseHex(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function getContrastRatio(hexA: string, hexB: string): number {
  const l1 = getRelativeLuminance(hexA);
  const l2 = getRelativeLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function isNeutralGray(hex: string): boolean {
  const [r, g, b] = parseHex(hex);
  const spread = Math.max(r, g, b) - Math.min(r, g, b);
  return spread < 26;
}

function ensureDarkTextOnLight(candidate: string, bg: string, fallback = '#0F172A'): string {
  if (getContrastRatio(candidate, bg) >= 4.5) return candidate;
  for (let w = 0.25; w <= 0.9; w += 0.15) {
    const darkened = mixColors(candidate, '#05080D', w);
    if (getContrastRatio(darkened, bg) >= 4.8) return darkened;
  }
  return fallback;
}

function ensureDarkBar(color: string): string {
  const lum = getRelativeLuminance(color);
  if (lum < 0.24) return color;
  return mixColors(color, '#090D14', 0.62);
}

function ensureReadableOnDark(
  color: string,
  darkBg = '#0A111D',
  minContrast = 5.4,
  fallback = '#F8FAFC'
): string {
  if (getContrastRatio(color, darkBg) >= minContrast) return color;
  for (let w = 0.15; w <= 0.95; w += 0.1) {
    const lightened = mixColors(color, '#FFFFFF', w);
    if (getContrastRatio(lightened, darkBg) >= minContrast) return lightened;
  }
  return fallback;
}

function ensureRibbonFill(color: string): string {
  // Ensure white text inside ribbons/active menu buttons has strong contrast (>= 4.5:1)
  if (getContrastRatio('#FFFFFF', color) >= 4.6) {
    const lum = getRelativeLuminance(color);
    return lum < 0.02 ? mixColors(color, '#1E293B', 0.55) : color;
  }
  for (let w = 0.15; w <= 0.85; w += 0.1) {
    const darkened = mixColors(color, '#090E1A', w);
    if (getContrastRatio('#FFFFFF', darkened) >= 4.8) return darkened;
  }
  return '#1E293B';
}

function pickButtonText(buttonBg: string): string {
  return getContrastRatio('#090D16', buttonBg) >= getContrastRatio('#FFFFFF', buttonBg)
    ? '#090D16'
    : '#FFFFFF';
}

export function getClubTheme(club: Club | null | undefined): ClubTheme {
  if (!club) {
    return {
      primary: '#10B981',
      secondary: '#38BDF8',
      accent: '#F59E0B',
      canvasBg: '#64B5E6',
      panelBg: '#83CCF2',
      headerBarBg: '#6B0F12',
      headerBarText: '#FFFFFF',
      secondaryBarBg: '#0A3080',
      secondaryBarText: '#FFFFFF',
      titleText: '#0A3080',
      subtitleText: '#6B0F12',
      borderColor: '#1E293B',
      meterFill: '#B9DDF5',
      primaryButtonBg: '#10B981',
      primaryButtonText: '#FFFFFF',
      badgeBg: '#0B1117',
      badgeText: '#FFFFFF',
      uiPrimary: '#10B981',
      uiSecondary: '#38BDF8',
      uiAccent: '#34D399',
      uiAccentSecondary: '#FBBF24',
      uiSoftBg: 'rgba(16, 185, 129, 0.14)',
      uiSoftBorder: 'rgba(16, 185, 129, 0.45)',
      uiWorkspaceBg: '#080E18',
      uiCardBg: '#101826',
      uiCardHeaderBg: '#0B111C',
      uiBtnText: '#FFFFFF',
      isMonochrome: false,
    };
  }

  const rawPrimary = club.crest?.primaryColor || club.kits?.home?.primaryColor || '#0A3080';
  const rawSecondary = club.crest?.secondaryColor || club.kits?.home?.secondaryColor || '#1E293B';
  const rawAccent = club.crest?.accentColor || club.kits?.home?.accentColor || '#F59E0B';

  const primaryLum = getRelativeLuminance(rawPrimary);
  const secondaryLum = getRelativeLuminance(rawSecondary);
  const accentLum = getRelativeLuminance(rawAccent);

  const primaryNeutral = isNeutralGray(rawPrimary);
  const secondaryNeutral = isNeutralGray(rawSecondary);
  const accentNeutral = isNeutralGray(rawAccent);

  // Detect monochrome clubs (Corinthians, Santos, Botafogo, Atlético-MG, Vasco, Ponte Preta, etc.)
  const isMonochrome = primaryNeutral && secondaryNeutral;

  // Choose the club's main expressive chromatic color for buttons/headers/ribbons
  let chromaticBase = rawPrimary;
  if (primaryNeutral) {
    if (!secondaryNeutral) {
      chromaticBase = rawSecondary;
    } else if (!accentNeutral && accentLum < 0.72) {
      chromaticBase = rawAccent;
    } else if (primaryLum > 0.7 && secondaryLum < 0.2) {
      chromaticBase = '#1E293B';
    } else {
      chromaticBase = '#27272A';
    }
  } else if (primaryLum > 0.72 && secondaryLum < 0.7) {
    chromaticBase = rawSecondary;
  }

  const altBase =
    !secondaryNeutral && rawSecondary !== chromaticBase
      ? rawSecondary
      : !accentNeutral && rawAccent !== chromaticBase
        ? rawAccent
        : rawSecondary;

  // Legacy light-canvas tokens preserved for modal compatibility
  const canvasBg = mixColors(chromaticBase, '#E8F1F8', 0.62);
  const panelBg = mixColors(chromaticBase, '#FFFFFF', 0.74);
  const meterFill = mixColors(chromaticBase, '#FFFFFF', 0.56);

  const headerBarBg = ensureDarkBar(chromaticBase);
  const secondaryBarCandidate =
    getContrastRatio(altBase, headerBarBg) > 1.25 && getRelativeLuminance(altBase) < 0.65
      ? ensureDarkBar(altBase)
      : mixColors(headerBarBg, '#111827', 0.35);

  const titleText = ensureDarkTextOnLight(chromaticBase, canvasBg, '#0F172A');
  const subtitleText = ensureDarkTextOnLight(
    secondaryLum < 0.65 ? rawSecondary : rawAccent,
    canvasBg,
    '#334155'
  );

  const borderColor = ensureDarkTextOnLight(chromaticBase, canvasBg, '#1E293B');

  // Dynamic Dark Console Palette
  // uiPrimary: core club color used on dark buttons/bars (e.g., Flamengo crimson, Palmeiras green, Cruzeiro blue, SPFC red, Real Madrid gold, Corinthians slate/white)
  let uiPrimary = chromaticBase;
  if (isMonochrome) {
    // Sleek black-and-white silver-white action identity for Corinthians / Santos / Botafogo / Galo
    uiPrimary = primaryLum > 0.72 ? '#E2E8F0' : '#CBD5E1';
  } else if (primaryLum > 0.72 && !secondaryNeutral) {
    // White-primary + chromatic secondary (São Paulo Red, Real Madrid Gold, Leeds Yellow/Blue)
    uiPrimary = rawSecondary;
  }

  // uiSecondary: partner color (e.g. Black for Flamengo, Garnet for Barcelona, White for Palmeiras/Cruzeiro/SPFC/Real Madrid)
  let uiSecondary = rawSecondary;
  if (uiSecondary.toLowerCase() === uiPrimary.toLowerCase()) {
    uiSecondary = primaryLum > 0.72 ? rawPrimary : !accentNeutral ? rawAccent : rawPrimary;
  }

  // High-contrast bright accent for text, icons, badges & borders on dark UI cards
  let uiAccent: string;
  if (isMonochrome) {
    uiAccent = '#F8FAFC';
  } else if (primaryLum > 0.72 && secondaryLum > 0.48 && !secondaryNeutral) {
    // Real Madrid (#FFFFFF + #FEBE10 gold): vibrant gold accent
    uiAccent = ensureReadableOnDark(rawSecondary, '#0A0B0F', 5.8, '#FBBF24');
  } else {
    uiAccent = ensureReadableOnDark(uiPrimary, '#0A0B0F', 5.6, '#F8FAFC');
  }

  let uiAccentSecondary: string;
  if (isMonochrome) {
    uiAccentSecondary = '#CBD5E1';
  } else if (!isNeutralGray(uiSecondary)) {
    uiAccentSecondary = ensureReadableOnDark(uiSecondary, '#0A0B0F', 4.8, '#F8FAFC');
  } else if (getRelativeLuminance(uiSecondary) > 0.7) {
    uiAccentSecondary = '#F8FAFC';
  } else if (!accentNeutral) {
    uiAccentSecondary = ensureReadableOnDark(rawAccent, '#0A0B0F', 4.8, '#F8FAFC');
  } else {
    uiAccentSecondary = '#F8FAFC';
  }

  // Action button background + automatic contrast-checked text
  let actionBtnBg = uiPrimary;
  if (!isMonochrome && getRelativeLuminance(actionBtnBg) < 0.03) {
    actionBtnBg = mixColors(actionBtnBg, '#FFFFFF', 0.14);
  }
  const uiBtnText = pickButtonText(actionBtnBg);

  const softSource = isMonochrome ? '#F1F5F9' : uiAccent;
  const uiSoftBg = toRgba(softSource, isMonochrome ? 0.14 : 0.17);
  const uiSoftBorder = toRgba(softSource, isMonochrome ? 0.48 : 0.52);

  const isWhiteAndGold = primaryLum > 0.72 && secondaryLum > 0.45 && !secondaryNeutral;
  const ambientTintSource = isMonochrome
    ? '#27272A'
    : isWhiteAndGold
      ? '#C8A23B'
      : getRelativeLuminance(uiPrimary) < 0.05
        ? uiAccent
        : uiPrimary;

  // Use neutral obsidian/charcoal bases instead of navy-blue so red, green, gold, and black-white clubs stay true
  const workspaceWeight = isMonochrome ? 0.96 : isWhiteAndGold ? 0.91 : 0.87;
  const cardWeight = isMonochrome ? 0.94 : isWhiteAndGold ? 0.89 : 0.84;
  const headerWeight = isMonochrome ? 0.92 : isWhiteAndGold ? 0.86 : 0.80;

  const uiWorkspaceBg = mixColors(ambientTintSource, '#07080B', workspaceWeight);
  const uiCardBg = mixColors(ambientTintSource, '#101216', cardWeight);
  const uiCardHeaderBg = mixColors(ambientTintSource, '#0A0B0E', headerWeight);

  return {
    primary: rawPrimary,
    secondary: rawSecondary,
    accent: rawAccent,
    canvasBg,
    panelBg,
    headerBarBg,
    headerBarText: '#FFFFFF',
    secondaryBarBg: secondaryBarCandidate,
    secondaryBarText: '#FFFFFF',
    titleText,
    subtitleText,
    borderColor,
    meterFill,
    primaryButtonBg: actionBtnBg,
    primaryButtonText: uiBtnText,
    badgeBg: ensureDarkBar(chromaticBase),
    badgeText: '#FFFFFF',
    uiPrimary,
    uiSecondary,
    uiAccent,
    uiAccentSecondary,
    uiSoftBg,
    uiSoftBorder,
    uiWorkspaceBg,
    uiCardBg,
    uiCardHeaderBg,
    uiBtnText,
    isMonochrome,
  };
}

export function getClubCssVars(club: Club | null | undefined): Record<string, string> {
  const theme = getClubTheme(club);

  const menuStart = theme.isMonochrome
    ? '#27272C'
    : ensureRibbonFill(
        getRelativeLuminance(theme.uiPrimary) > 0.55 && !isNeutralGray(theme.accent) && getRelativeLuminance(theme.uiSecondary) < 0.7
          ? theme.accent
          : theme.uiPrimary
      );
  const menuMid = theme.isMonochrome
    ? '#16171B'
    : !isNeutralGray(theme.uiSecondary)
      ? mixColors(menuStart, ensureRibbonFill(theme.uiSecondary), 0.36)
      : mixColors(menuStart, '#0B0C10', 0.35);
  const menuEnd = mixColors(menuMid, '#090A0D', 0.68);

  const btnTop = theme.isMonochrome
    ? '#F8FAFC'
    : mixColors(theme.primaryButtonBg, '#FFFFFF', 0.08);
  const btnBottom = theme.isMonochrome
    ? '#D4D4D8'
    : mixColors(theme.primaryButtonBg, '#07080B', 0.22);

  const primaryLum = getRelativeLuminance(theme.primary);
  const secondaryLum = getRelativeLuminance(theme.secondary);
  const isWhiteAndGold = primaryLum > 0.72 && secondaryLum > 0.45 && !isNeutralGray(theme.secondary);

  const glowColor = theme.isMonochrome ? '#E4E4E7' : isWhiteAndGold ? '#EAB308' : theme.uiPrimary;
  const sideGlowColor =
    theme.isMonochrome
      ? '#A1A1AA'
      : isWhiteAndGold
        ? '#F8FAFC'
        : isNeutralGray(theme.uiSecondary)
          ? theme.uiAccent
          : theme.uiSecondary;

  const ribbonMid = theme.isMonochrome
    ? '#232328'
    : ensureRibbonFill(theme.uiPrimary);
  const ribbonStart = mixColors(ribbonMid, '#07080B', 0.56);
  const ribbonEnd = theme.isMonochrome
    ? '#121316'
    : !isNeutralGray(theme.uiSecondary)
      ? mixColors(ensureRibbonFill(theme.uiSecondary), '#07080B', 0.42)
      : mixColors(ribbonMid, '#07080B', 0.72);

  const panelMixBase = theme.isMonochrome ? '#131418' : '#121318';
  const panelBottomMixBase = theme.isMonochrome ? '#08090B' : '#090A0D';
  const panelSecondarySource = !theme.isMonochrome && !isNeutralGray(theme.uiSecondary) ? theme.uiSecondary : glowColor;

  return {
    '--club-primary': theme.uiPrimary,
    '--club-secondary': theme.uiSecondary,
    '--club-accent': theme.uiAccent,
    '--club-accent-secondary': theme.uiAccentSecondary,
    '--club-accent-soft': theme.uiSoftBg,
    '--club-accent-soft-hover': toRgba(theme.isMonochrome ? '#F1F5F9' : theme.uiAccent, 0.26),
    '--club-accent-border': theme.uiSoftBorder,
    '--club-bg-top': toRgba(glowColor, theme.isMonochrome ? 0.12 : 0.22),
    '--club-bg-side': toRgba(sideGlowColor, theme.isMonochrome ? 0.08 : 0.16),
    '--club-workspace-bg': theme.uiWorkspaceBg,
    '--club-card-bg': theme.uiCardBg,
    '--club-card-header-bg': theme.uiCardHeaderBg,
    '--club-panel-top': toRgba(mixColors(glowColor, panelMixBase, theme.isMonochrome ? 0.92 : 0.78), 0.96),
    '--club-panel-bottom': toRgba(mixColors(panelSecondarySource, panelBottomMixBase, theme.isMonochrome ? 0.95 : 0.87), 0.98),
    '--club-panel-border': toRgba(theme.isMonochrome ? '#F4F4F5' : theme.uiAccent, theme.isMonochrome ? 0.24 : 0.30),
    '--club-plate-start': toRgba(glowColor, theme.isMonochrome ? 0.16 : 0.30),
    '--club-header-top': mixColors(glowColor, '#131419', theme.isMonochrome ? 0.90 : 0.73),
    '--club-header-bottom': mixColors(panelSecondarySource, '#08090C', theme.isMonochrome ? 0.95 : 0.83),
    '--club-header-border': toRgba(theme.isMonochrome ? '#F8FAFC' : theme.uiAccent, 0.62),
    '--club-btn-top': btnTop,
    '--club-btn-bottom': btnBottom,
    '--club-btn-border': toRgba(theme.isMonochrome ? '#FFFFFF' : theme.uiAccent, 0.58),
    '--club-btn-text': theme.uiBtnText,
    '--club-btn-glow': toRgba(glowColor, theme.isMonochrome ? 0.18 : 0.32),
    '--club-menu-active-start': menuStart,
    '--club-menu-active-mid': menuMid,
    '--club-menu-active-end': menuEnd,
    '--club-menu-active-border': theme.isMonochrome ? '#F8FAFC' : theme.uiAccent,
    '--club-ribbon-start': ribbonStart,
    '--club-ribbon-mid': ribbonMid,
    '--club-ribbon-end': ribbonEnd,
    '--club-ribbon-top-border': toRgba(theme.uiAccentSecondary, 0.82),
    '--club-ribbon-bottom-border': toRgba(theme.uiAccent, 0.62),
    '--club-scroll-thumb': mixColors(glowColor, '#27272A', 0.55),
    '--club-scroll-thumb-hover': mixColors(glowColor, '#52525B', 0.38),
  };
}

export function applyClubThemeToRoot(club: Club | null | undefined): ClubTheme {
  const theme = getClubTheme(club);
  if (typeof document !== 'undefined') {
    const vars = getClubCssVars(club);
    const rootStyle = document.documentElement.style;
    for (const [key, val] of Object.entries(vars)) {
      rootStyle.setProperty(key, val);
    }
  }
  return theme;
}

