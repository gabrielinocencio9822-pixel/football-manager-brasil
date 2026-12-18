import { ClubKits, KitDesign, KitPattern } from '../types/game';

interface KitPresetInput {
  pattern: KitPattern;
  p: string; // primaryColor
  s: string; // secondaryColor
  a: string; // accentColor
  sh: string; // shortsColor
  sht?: string; // shortsTrimColor
  so: string; // socksColor
  sot?: string; // socksTrimColor
  col?: string; // collarColor
  cs?: 'v' | 'crew' | 'polo'; // collarStyle
  slv?: string; // sleeveColor
  cuf?: string; // cuffColor
  sp?: string; // sponsorText
  spc?: string; // sponsorColor
}

function mk(clubId: string, k: KitPresetInput): KitDesign {
  return {
    clubId,
    pattern: k.pattern,
    primaryColor: k.p,
    secondaryColor: k.s,
    accentColor: k.a,
    shortsColor: k.sh,
    shortsTrimColor: k.sht || k.a,
    socksColor: k.so,
    socksTrimColor: k.sot || k.a,
    collarColor: k.col || k.a,
    collarStyle: k.cs || 'crew',
    sleeveColor: k.slv,
    cuffColor: k.cuf || k.col || k.a,
    sponsorText: k.sp,
    sponsorColor: k.spc,
  };
}

function clubSet(
  clubId: string,
  home: KitPresetInput,
  away: KitPresetInput,
  third: KitPresetInput
): ClubKits {
  return {
    home: mk(clubId, home),
    away: mk(clubId, away),
    third: mk(clubId, third),
  };
}

export const OFFICIAL_KITS_2026: Record<string, ClubKits> = {
  // ============================================================================
  // BRASILEIRÃO SÉRIE A 2026 (20 CLUBES)
  // ============================================================================
  fla: clubSet(
    'fla',
    { pattern: 'hoops', p: '#C8102E', s: '#111111', a: '#FFFFFF', sh: '#FFFFFF', sht: '#C8102E', so: '#111111', sot: '#C8102E', col: '#111111', cs: 'polo', slv: '#111111', cuf: '#C8102E', sp: 'BETANO', spc: '#FFFFFF' },
    { pattern: 'chest_band', p: '#FFFFFF', s: '#C8102E', a: '#111111', sh: '#111111', sht: '#C8102E', so: '#FFFFFF', sot: '#C8102E', col: '#111111', cs: 'v', slv: '#FFFFFF', cuf: '#C8102E', sp: 'BETANO', spc: '#111111' },
    { pattern: 'pinstripes', p: '#111111', s: '#C8102E', a: '#D4AF37', sh: '#111111', sht: '#D4AF37', so: '#111111', sot: '#D4AF37', col: '#D4AF37', cs: 'crew', slv: '#111111', cuf: '#D4AF37', sp: 'BETANO', spc: '#D4AF37' }
  ),
  pal: clubSet(
    'pal',
    { pattern: 'solid', p: '#006437', s: '#FFFFFF', a: '#D4AF37', sh: '#FFFFFF', sht: '#006437', so: '#006437', sot: '#FFFFFF', col: '#FFFFFF', cs: 'polo', slv: '#006437', cuf: '#FFFFFF', sp: 'SPORTINGBET', spc: '#FFFFFF' },
    { pattern: 'pinstripes', p: '#FFFFFF', s: '#006437', a: '#B91C1C', sh: '#006437', sht: '#FFFFFF', so: '#FFFFFF', sot: '#006437', col: '#006437', cs: 'v', slv: '#FFFFFF', cuf: '#006437', sp: 'SPORTINGBET', spc: '#006437' },
    { pattern: 'solid', p: '#0B3B2B', s: '#D4AF37', a: '#FFFFFF', sh: '#0B3B2B', sht: '#D4AF37', so: '#0B3B2B', sot: '#D4AF37', col: '#D4AF37', cs: 'crew', slv: '#0B3B2B', cuf: '#D4AF37', sp: 'SPORTINGBET', spc: '#D4AF37' }
  ),
  bot: clubSet(
    'bot',
    { pattern: 'vertical', p: '#111111', s: '#FFFFFF', a: '#D4AF37', sh: '#111111', sht: '#FFFFFF', so: '#1F2937', sot: '#FFFFFF', col: '#111111', cs: 'polo', slv: '#111111', cuf: '#FFFFFF', sp: 'VBET', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#FFFFFF', s: '#111111', a: '#111111', sh: '#FFFFFF', sht: '#111111', so: '#FFFFFF', sot: '#111111', col: '#111111', cs: 'v', slv: '#FFFFFF', cuf: '#111111', sp: 'VBET', spc: '#111111' },
    { pattern: 'solid', p: '#1E293B', s: '#FFFFFF', a: '#D4AF37', sh: '#1E293B', sht: '#FFFFFF', so: '#1E293B', sot: '#D4AF37', col: '#FFFFFF', cs: 'crew', slv: '#1E293B', cuf: '#D4AF37', sp: 'VBET', spc: '#FFFFFF' }
  ),
  cam: clubSet(
    'cam',
    { pattern: 'vertical', p: '#111111', s: '#FFFFFF', a: '#D4AF37', sh: '#111111', sht: '#FFFFFF', so: '#FFFFFF', sot: '#111111', col: '#111111', cs: 'v', slv: '#111111', cuf: '#FFFFFF', sp: 'H2BET', spc: '#FACC15' },
    { pattern: 'chest_band', p: '#FFFFFF', s: '#111111', a: '#D4AF37', sh: '#FFFFFF', sht: '#111111', so: '#111111', sot: '#FFFFFF', col: '#111111', cs: 'crew', slv: '#FFFFFF', cuf: '#111111', sp: 'H2BET', spc: '#111111' },
    { pattern: 'sash', p: '#111111', s: '#D4AF37', a: '#FFFFFF', sh: '#111111', sht: '#D4AF37', so: '#111111', sot: '#D4AF37', col: '#D4AF37', cs: 'v', slv: '#111111', cuf: '#D4AF37', sp: 'H2BET', spc: '#FFFFFF' }
  ),
  sao: clubSet(
    'sao',
    { pattern: 'tricolor_horizontal', p: '#FFFFFF', s: '#DC2626', a: '#111111', sh: '#FFFFFF', sht: '#DC2626', so: '#FFFFFF', sot: '#111111', col: '#FFFFFF', cs: 'crew', slv: '#FFFFFF', cuf: '#111111', sp: 'SUPERBET', spc: '#111111' },
    { pattern: 'tricolor_vertical', p: '#DC2626', s: '#111111', a: '#FFFFFF', sh: '#111111', sht: '#DC2626', so: '#111111', sot: '#DC2626', col: '#111111', cs: 'v', slv: '#111111', cuf: '#DC2626', sp: 'SUPERBET', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#111111', s: '#DC2626', a: '#FFFFFF', sh: '#111111', sht: '#DC2626', so: '#111111', sot: '#DC2626', col: '#DC2626', cs: 'crew', slv: '#111111', cuf: '#DC2626', sp: 'SUPERBET', spc: '#FFFFFF' }
  ),
  cor: clubSet(
    'cor',
    { pattern: 'solid', p: '#FFFFFF', s: '#111111', a: '#111111', sh: '#111111', sht: '#FFFFFF', so: '#FFFFFF', sot: '#111111', col: '#111111', cs: 'crew', slv: '#FFFFFF', cuf: '#111111', sp: 'ESPORTES', spc: '#111111' },
    { pattern: 'vertical', p: '#111111', s: '#FFFFFF', a: '#D4AF37', sh: '#FFFFFF', sht: '#111111', so: '#111111', sot: '#FFFFFF', col: '#FFFFFF', cs: 'v', slv: '#111111', cuf: '#FFFFFF', sp: 'ESPORTES', spc: '#FFFFFF' },
    { pattern: 'sleeves', p: '#1C1917', s: '#D4AF37', a: '#FFFFFF', sh: '#111111', sht: '#D4AF37', so: '#111111', sot: '#D4AF37', col: '#D4AF37', cs: 'crew', slv: '#1C1917', cuf: '#D4AF37', sp: 'ESPORTES', spc: '#D4AF37' }
  ),
  cru: clubSet(
    'cru',
    { pattern: 'solid', p: '#004691', s: '#FFFFFF', a: '#FFFFFF', sh: '#FFFFFF', sht: '#004691', so: '#004691', sot: '#FFFFFF', col: '#FFFFFF', cs: 'v', slv: '#004691', cuf: '#FFFFFF', sp: 'BETFAIR', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#FFFFFF', s: '#004691', a: '#60A5FA', sh: '#004691', sht: '#FFFFFF', so: '#FFFFFF', sot: '#004691', col: '#004691', cs: 'crew', slv: '#FFFFFF', cuf: '#004691', sp: 'BETFAIR', spc: '#004691' },
    { pattern: 'solid', p: '#0A2351', s: '#D4AF37', a: '#FFFFFF', sh: '#0A2351', sht: '#D4AF37', so: '#0A2351', sot: '#D4AF37', col: '#D4AF37', cs: 'polo', slv: '#0A2351', cuf: '#D4AF37', sp: 'BETFAIR', spc: '#D4AF37' }
  ),
  bah: clubSet(
    'bah',
    { pattern: 'tricolor_vertical', p: '#00529B', s: '#DC2626', a: '#FFFFFF', sh: '#00529B', sht: '#FFFFFF', so: '#DC2626', sot: '#FFFFFF', col: '#FFFFFF', cs: 'v', slv: '#00529B', cuf: '#DC2626', sp: 'VIVA SORTE', spc: '#FFFFFF' },
    { pattern: 'chest_band', p: '#FFFFFF', s: '#00529B', a: '#DC2626', sh: '#00529B', sht: '#FFFFFF', so: '#FFFFFF', sot: '#00529B', col: '#00529B', cs: 'crew', slv: '#FFFFFF', cuf: '#DC2626', sp: 'VIVA SORTE', spc: '#00529B' },
    { pattern: 'solid', p: '#0A1931', s: '#38BDF8', a: '#DC2626', sh: '#0A1931', sht: '#38BDF8', so: '#0A1931', sot: '#38BDF8', col: '#38BDF8', cs: 'crew', slv: '#0A1931', cuf: '#38BDF8', sp: 'VIVA SORTE', spc: '#FFFFFF' }
  ),
  flu: clubSet(
    'flu',
    { pattern: 'tricolor_vertical', p: '#7A1C33', s: '#006633', a: '#FFFFFF', sh: '#FFFFFF', sht: '#7A1C33', so: '#7A1C33', sot: '#FFFFFF', col: '#FFFFFF', cs: 'polo', slv: '#7A1C33', cuf: '#006633', sp: 'SUPERBET', spc: '#FFFFFF' },
    { pattern: 'chest_band', p: '#FFFFFF', s: '#7A1C33', a: '#006633', sh: '#7A1C33', sht: '#FFFFFF', so: '#FFFFFF', sot: '#7A1C33', col: '#006633', cs: 'v', slv: '#FFFFFF', cuf: '#7A1C33', sp: 'SUPERBET', spc: '#7A1C33' },
    { pattern: 'solid', p: '#0F3D2E', s: '#D4AF37', a: '#7A1C33', sh: '#0F3D2E', sht: '#D4AF37', so: '#0F3D2E', sot: '#D4AF37', col: '#D4AF37', cs: 'crew', slv: '#0F3D2E', cuf: '#D4AF37', sp: 'SUPERBET', spc: '#D4AF37' }
  ),
  gre: clubSet(
    'gre',
    { pattern: 'tricolor_vertical', p: '#0D80BF', s: '#111111', a: '#FFFFFF', sh: '#111111', sht: '#0D80BF', so: '#FFFFFF', sot: '#111111', col: '#FFFFFF', cs: 'crew', slv: '#0D80BF', cuf: '#FFFFFF', sp: 'ALFA', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#FFFFFF', s: '#0D80BF', a: '#111111', sh: '#0D80BF', sht: '#FFFFFF', so: '#FFFFFF', sot: '#0D80BF', col: '#0D80BF', cs: 'v', slv: '#FFFFFF', cuf: '#0D80BF', sp: 'ALFA', spc: '#0D80BF' },
    { pattern: 'solid', p: '#111111', s: '#0D80BF', a: '#FFFFFF', sh: '#111111', sht: '#0D80BF', so: '#111111', sot: '#0D80BF', col: '#0D80BF', cs: 'crew', slv: '#111111', cuf: '#0D80BF', sp: 'ALFA', spc: '#0D80BF' }
  ),
  int: clubSet(
    'int',
    { pattern: 'solid', p: '#D91E2A', s: '#FFFFFF', a: '#FFFFFF', sh: '#FFFFFF', sht: '#D91E2A', so: '#D91E2A', sot: '#FFFFFF', col: '#FFFFFF', cs: 'v', slv: '#D91E2A', cuf: '#FFFFFF', sp: 'ALFA', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#FFFFFF', s: '#D91E2A', a: '#111111', sh: '#D91E2A', sht: '#FFFFFF', so: '#FFFFFF', sot: '#D91E2A', col: '#D91E2A', cs: 'crew', slv: '#FFFFFF', cuf: '#D91E2A', sp: 'ALFA', spc: '#D91E2A' },
    { pattern: 'sash', p: '#111111', s: '#D91E2A', a: '#D4AF37', sh: '#111111', sht: '#D91E2A', so: '#111111', sot: '#D91E2A', col: '#D91E2A', cs: 'crew', slv: '#111111', cuf: '#D91E2A', sp: 'ALFA', spc: '#FFFFFF' }
  ),
  san: clubSet(
    'san',
    { pattern: 'solid', p: '#FFFFFF', s: '#111111', a: '#D4AF37', sh: '#FFFFFF', sht: '#111111', so: '#FFFFFF', sot: '#111111', col: '#FFFFFF', cs: 'polo', slv: '#FFFFFF', cuf: '#111111', sp: '7K', spc: '#111111' },
    { pattern: 'vertical', p: '#111111', s: '#FFFFFF', a: '#D4AF37', sh: '#111111', sht: '#FFFFFF', so: '#111111', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#111111', cuf: '#FFFFFF', sp: '7K', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#0C4A6E', s: '#D4AF37', a: '#FFFFFF', sh: '#0C4A6E', sht: '#D4AF37', so: '#0C4A6E', sot: '#D4AF37', col: '#D4AF37', cs: 'v', slv: '#0C4A6E', cuf: '#D4AF37', sp: '7K', spc: '#FFFFFF' }
  ),
  vas: clubSet(
    'vas',
    { pattern: 'sash', p: '#111111', s: '#FFFFFF', a: '#DC2626', sh: '#111111', sht: '#FFFFFF', so: '#111111', sot: '#FFFFFF', col: '#FFFFFF', cs: 'v', slv: '#111111', cuf: '#FFFFFF', sp: 'BETFAIR', spc: '#FFFFFF' },
    { pattern: 'sash', p: '#FFFFFF', s: '#111111', a: '#DC2626', sh: '#FFFFFF', sht: '#111111', so: '#FFFFFF', sot: '#111111', col: '#111111', cs: 'v', slv: '#FFFFFF', cuf: '#111111', sp: 'BETFAIR', spc: '#111111' },
    { pattern: 'solid', p: '#7A1C33', s: '#D4AF37', a: '#FFFFFF', sh: '#7A1C33', sht: '#D4AF37', so: '#7A1C33', sot: '#D4AF37', col: '#D4AF37', cs: 'polo', slv: '#7A1C33', cuf: '#D4AF37', sp: 'BETFAIR', spc: '#D4AF37' }
  ),
  cap: clubSet(
    'cap',
    { pattern: 'sash', p: '#D91E2A', s: '#111111', a: '#FFFFFF', sh: '#111111', sht: '#D91E2A', so: '#111111', sot: '#D91E2A', col: '#111111', cs: 'crew', slv: '#111111', cuf: '#D91E2A', sp: 'VIVA SORTE', spc: '#FFFFFF' },
    { pattern: 'sash', p: '#FFFFFF', s: '#D91E2A', a: '#111111', sh: '#FFFFFF', sht: '#D91E2A', so: '#FFFFFF', sot: '#D91E2A', col: '#D91E2A', cs: 'v', slv: '#FFFFFF', cuf: '#111111', sp: 'VIVA SORTE', spc: '#111111' },
    { pattern: 'sash', p: '#111111', s: '#D91E2A', a: '#D4AF37', sh: '#111111', sht: '#D91E2A', so: '#111111', sot: '#D4AF37', col: '#D4AF37', cs: 'crew', slv: '#111111', cuf: '#D91E2A', sp: 'VIVA SORTE', spc: '#FFFFFF' }
  ),
  cfc: clubSet(
    'cfc',
    { pattern: 'tricolor_horizontal', p: '#FFFFFF', s: '#006437', a: '#006437', sh: '#111111', sht: '#006437', so: '#FFFFFF', sot: '#006437', col: '#006437', cs: 'crew', slv: '#FFFFFF', cuf: '#006437', sp: 'REALS', spc: '#111111' },
    { pattern: 'vertical', p: '#006437', s: '#FFFFFF', a: '#111111', sh: '#FFFFFF', sht: '#006437', so: '#006437', sot: '#FFFFFF', col: '#FFFFFF', cs: 'v', slv: '#006437', cuf: '#FFFFFF', sp: 'REALS', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#0F3D2E', s: '#D4AF37', a: '#FFFFFF', sh: '#0F3D2E', sht: '#D4AF37', so: '#0F3D2E', sot: '#D4AF37', col: '#D4AF37', cs: 'crew', slv: '#0F3D2E', cuf: '#D4AF37', sp: 'REALS', spc: '#D4AF37' }
  ),
  rbb: clubSet(
    'rbb',
    { pattern: 'chevron', p: '#FFFFFF', s: '#D91E2A', a: '#1E3A8A', sh: '#1E3A8A', sht: '#D91E2A', so: '#FFFFFF', sot: '#D91E2A', col: '#1E3A8A', cs: 'crew', slv: '#FFFFFF', cuf: '#D91E2A', sp: 'RED BULL', spc: '#D91E2A' },
    { pattern: 'solid', p: '#1E3A8A', s: '#D91E2A', a: '#FFFFFF', sh: '#1E3A8A', sht: '#FFFFFF', so: '#1E3A8A', sot: '#D91E2A', col: '#D91E2A', cs: 'v', slv: '#1E3A8A', cuf: '#FFFFFF', sp: 'RED BULL', spc: '#FFFFFF' },
    { pattern: 'chevron', p: '#111111', s: '#D91E2A', a: '#FACC15', sh: '#111111', sht: '#D91E2A', so: '#111111', sot: '#FACC15', col: '#D91E2A', cs: 'crew', slv: '#111111', cuf: '#D91E2A', sp: 'RED BULL', spc: '#FFFFFF' }
  ),
  mir: clubSet(
    'mir',
    { pattern: 'solid', p: '#FACC15', s: '#15803D', a: '#FFFFFF', sh: '#15803D', sht: '#FACC15', so: '#FACC15', sot: '#15803D', col: '#15803D', cs: 'v', slv: '#FACC15', cuf: '#15803D', sp: 'GUARANÁ', spc: '#15803D' },
    { pattern: 'chest_band', p: '#FFFFFF', s: '#15803D', a: '#FACC15', sh: '#FFFFFF', sht: '#15803D', so: '#FFFFFF', sot: '#15803D', col: '#15803D', cs: 'crew', slv: '#FFFFFF', cuf: '#15803D', sp: 'GUARANÁ', spc: '#15803D' },
    { pattern: 'solid', p: '#15803D', s: '#FACC15', a: '#FFFFFF', sh: '#15803D', sht: '#FACC15', so: '#15803D', sot: '#FACC15', col: '#FACC15', cs: 'crew', slv: '#15803D', cuf: '#FACC15', sp: 'GUARANÁ', spc: '#FFFFFF' }
  ),
  vit: clubSet(
    'vit',
    { pattern: 'hoops', p: '#DC2626', s: '#111111', a: '#FFFFFF', sh: '#111111', sht: '#DC2626', so: '#111111', sot: '#DC2626', col: '#111111', cs: 'v', slv: '#111111', cuf: '#DC2626', sp: '7K', spc: '#FFFFFF' },
    { pattern: 'chest_band', p: '#FFFFFF', s: '#DC2626', a: '#111111', sh: '#FFFFFF', sht: '#DC2626', so: '#FFFFFF', sot: '#111111', col: '#DC2626', cs: 'crew', slv: '#FFFFFF', cuf: '#111111', sp: '7K', spc: '#111111' },
    { pattern: 'solid', p: '#111111', s: '#DC2626', a: '#D4AF37', sh: '#111111', sht: '#D4AF37', so: '#111111', sot: '#DC2626', col: '#DC2626', cs: 'crew', slv: '#111111', cuf: '#D4AF37', sp: '7K', spc: '#FFFFFF' }
  ),
  cha: clubSet(
    'cha',
    { pattern: 'solid', p: '#047857', s: '#FFFFFF', a: '#D4AF37', sh: '#FFFFFF', sht: '#047857', so: '#047857', sot: '#FFFFFF', col: '#FFFFFF', cs: 'v', slv: '#047857', cuf: '#FFFFFF', sp: 'AURORA', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#FFFFFF', s: '#047857', a: '#D4AF37', sh: '#047857', sht: '#FFFFFF', so: '#FFFFFF', sot: '#047857', col: '#047857', cs: 'crew', slv: '#FFFFFF', cuf: '#047857', sp: 'AURORA', spc: '#047857' },
    { pattern: 'solid', p: '#064E3B', s: '#D4AF37', a: '#FFFFFF', sh: '#064E3B', sht: '#D4AF37', so: '#064E3B', sot: '#D4AF37', col: '#D4AF37', cs: 'crew', slv: '#064E3B', cuf: '#D4AF37', sp: 'AURORA', spc: '#D4AF37' }
  ),
  rem: clubSet(
    'rem',
    { pattern: 'solid', p: '#0C1E3E', s: '#FFFFFF', a: '#94A3B8', sh: '#0C1E3E', sht: '#FFFFFF', so: '#0C1E3E', sot: '#FFFFFF', col: '#FFFFFF', cs: 'polo', slv: '#0C1E3E', cuf: '#FFFFFF', sp: 'BANPARÁ', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#FFFFFF', s: '#0C1E3E', a: '#64748B', sh: '#0C1E3E', sht: '#FFFFFF', so: '#FFFFFF', sot: '#0C1E3E', col: '#0C1E3E', cs: 'v', slv: '#FFFFFF', cuf: '#0C1E3E', sp: 'BANPARÁ', spc: '#0C1E3E' },
    { pattern: 'pinstripes', p: '#1E3A8A', s: '#D4AF37', a: '#FFFFFF', sh: '#1E3A8A', sht: '#D4AF37', so: '#1E3A8A', sot: '#D4AF37', col: '#D4AF37', cs: 'crew', slv: '#1E3A8A', cuf: '#D4AF37', sp: 'BANPARÁ', spc: '#FFFFFF' }
  ),

  // ============================================================================
  // BRASILEIRÃO SÉRIE B 2026 (20 CLUBES)
  // ============================================================================
  for: clubSet(
    'for',
    { pattern: 'tricolor_horizontal', p: '#1D4ED8', s: '#DC2626', a: '#FFFFFF', sh: '#1D4ED8', sht: '#FFFFFF', so: '#DC2626', sot: '#FFFFFF', col: '#FFFFFF', cs: 'v', slv: '#1D4ED8', cuf: '#DC2626', sp: 'CASSINO', spc: '#FFFFFF' },
    { pattern: 'chest_band', p: '#FFFFFF', s: '#1D4ED8', a: '#DC2626', sh: '#FFFFFF', sht: '#1D4ED8', so: '#FFFFFF', sot: '#DC2626', col: '#1D4ED8', cs: 'crew', slv: '#FFFFFF', cuf: '#DC2626', sp: 'CASSINO', spc: '#1D4ED8' },
    { pattern: 'solid', p: '#0F172A', s: '#D4AF37', a: '#1D4ED8', sh: '#0F172A', sht: '#D4AF37', so: '#0F172A', sot: '#D4AF37', col: '#D4AF37', cs: 'crew', slv: '#0F172A', cuf: '#D4AF37', sp: 'CASSINO', spc: '#D4AF37' }
  ),
  cea: clubSet(
    'cea',
    { pattern: 'vertical', p: '#111111', s: '#FFFFFF', a: '#94A3B8', sh: '#111111', sht: '#FFFFFF', so: '#111111', sot: '#FFFFFF', col: '#FFFFFF', cs: 'v', slv: '#111111', cuf: '#FFFFFF', sp: 'ESPORTES', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#FFFFFF', s: '#111111', a: '#94A3B8', sh: '#FFFFFF', sht: '#111111', so: '#FFFFFF', sot: '#111111', col: '#111111', cs: 'crew', slv: '#FFFFFF', cuf: '#111111', sp: 'ESPORTES', spc: '#111111' },
    { pattern: 'solid', p: '#1E293B', s: '#D4AF37', a: '#FFFFFF', sh: '#1E293B', sht: '#D4AF37', so: '#1E293B', sot: '#D4AF37', col: '#D4AF37', cs: 'crew', slv: '#1E293B', cuf: '#D4AF37', sp: 'ESPORTES', spc: '#D4AF37' }
  ),
  spo: clubSet(
    'spo',
    { pattern: 'hoops', p: '#DC2626', s: '#111111', a: '#FACC15', sh: '#111111', sht: '#DC2626', so: '#111111', sot: '#DC2626', col: '#111111', cs: 'polo', slv: '#111111', cuf: '#DC2626', sp: 'BETNACIONAL', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#FFFFFF', s: '#DC2626', a: '#111111', sh: '#FFFFFF', sht: '#DC2626', so: '#FFFFFF', sot: '#DC2626', col: '#DC2626', cs: 'v', slv: '#FFFFFF', cuf: '#111111', sp: 'BETNACIONAL', spc: '#111111' },
    { pattern: 'solid', p: '#111111', s: '#FACC15', a: '#DC2626', sh: '#111111', sht: '#FACC15', so: '#111111', sot: '#FACC15', col: '#FACC15', cs: 'crew', slv: '#111111', cuf: '#FACC15', sp: 'BETNACIONAL', spc: '#FACC15' }
  ),
  juv: clubSet(
    'juv',
    { pattern: 'vertical', p: '#15803D', s: '#FFFFFF', a: '#111111', sh: '#FFFFFF', sht: '#15803D', so: '#15803D', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#15803D', cuf: '#FFFFFF', sp: 'STAKE', spc: '#111111' },
    { pattern: 'solid', p: '#FFFFFF', s: '#15803D', a: '#111111', sh: '#15803D', sht: '#FFFFFF', so: '#FFFFFF', sot: '#15803D', col: '#15803D', cs: 'v', slv: '#FFFFFF', cuf: '#15803D', sp: 'STAKE', spc: '#15803D' },
    { pattern: 'solid', p: '#0F3D2E', s: '#D4AF37', a: '#FFFFFF', sh: '#0F3D2E', sht: '#D4AF37', so: '#0F3D2E', sot: '#D4AF37', col: '#D4AF37', cs: 'crew', slv: '#0F3D2E', cuf: '#D4AF37', sp: 'STAKE', spc: '#FFFFFF' }
  ),
  ame: clubSet(
    'ame',
    { pattern: 'vertical', p: '#047857', s: '#111111', a: '#FFFFFF', sh: '#111111', sht: '#047857', so: '#111111', sot: '#047857', col: '#111111', cs: 'crew', slv: '#111111', cuf: '#047857', sp: 'ESTRELA', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#FFFFFF', s: '#047857', a: '#111111', sh: '#FFFFFF', sht: '#047857', so: '#FFFFFF', sot: '#047857', col: '#047857', cs: 'v', slv: '#FFFFFF', cuf: '#047857', sp: 'ESTRELA', spc: '#047857' },
    { pattern: 'solid', p: '#111111', s: '#047857', a: '#FFFFFF', sh: '#111111', sht: '#047857', so: '#111111', sot: '#047857', col: '#047857', cs: 'crew', slv: '#111111', cuf: '#047857', sp: 'ESTRELA', spc: '#FFFFFF' }
  ),
  cui: clubSet(
    'cui',
    { pattern: 'vertical', p: '#FACC15', s: '#15803D', a: '#FFFFFF', sh: '#15803D', sht: '#FACC15', so: '#FACC15', sot: '#15803D', col: '#15803D', cs: 'v', slv: '#FACC15', cuf: '#15803D', sp: 'SICREDI', spc: '#111111' },
    { pattern: 'solid', p: '#FFFFFF', s: '#15803D', a: '#FACC15', sh: '#FFFFFF', sht: '#15803D', so: '#FFFFFF', sot: '#15803D', col: '#15803D', cs: 'crew', slv: '#FFFFFF', cuf: '#15803D', sp: 'SICREDI', spc: '#15803D' },
    { pattern: 'solid', p: '#15803D', s: '#FACC15', a: '#FFFFFF', sh: '#15803D', sht: '#FACC15', so: '#15803D', sot: '#FACC15', col: '#FACC15', cs: 'crew', slv: '#15803D', cuf: '#FACC15', sp: 'SICREDI', spc: '#FFFFFF' }
  ),
  goi: clubSet(
    'goi',
    { pattern: 'solid', p: '#047857', s: '#FFFFFF', a: '#D4AF37', sh: '#FFFFFF', sht: '#047857', so: '#047857', sot: '#FFFFFF', col: '#FFFFFF', cs: 'polo', slv: '#047857', cuf: '#FFFFFF', sp: 'VIVA SORTE', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#FFFFFF', s: '#047857', a: '#111111', sh: '#047857', sht: '#FFFFFF', so: '#FFFFFF', sot: '#047857', col: '#047857', cs: 'crew', slv: '#FFFFFF', cuf: '#047857', sp: 'VIVA SORTE', spc: '#047857' },
    { pattern: 'solid', p: '#064E3B', s: '#D4AF37', a: '#FFFFFF', sh: '#064E3B', sht: '#D4AF37', so: '#064E3B', sot: '#D4AF37', col: '#D4AF37', cs: 'v', slv: '#064E3B', cuf: '#D4AF37', sp: 'VIVA SORTE', spc: '#D4AF37' }
  ),
  acg: clubSet(
    'acg',
    { pattern: 'hoops', p: '#DC2626', s: '#111111', a: '#FFFFFF', sh: '#111111', sht: '#DC2626', so: '#111111', sot: '#DC2626', col: '#111111', cs: 'v', slv: '#111111', cuf: '#DC2626', sp: 'BLAZE', spc: '#FFFFFF' },
    { pattern: 'chest_band', p: '#FFFFFF', s: '#DC2626', a: '#111111', sh: '#FFFFFF', sht: '#DC2626', so: '#FFFFFF', sot: '#111111', col: '#DC2626', cs: 'crew', slv: '#FFFFFF', cuf: '#111111', sp: 'BLAZE', spc: '#111111' },
    { pattern: 'solid', p: '#111111', s: '#DC2626', a: '#D4AF37', sh: '#111111', sht: '#DC2626', so: '#111111', sot: '#DC2626', col: '#DC2626', cs: 'crew', slv: '#111111', cuf: '#DC2626', sp: 'BLAZE', spc: '#FFFFFF' }
  ),
  cri: clubSet(
    'cri',
    { pattern: 'tricolor_horizontal', p: '#FACC15', s: '#111111', a: '#FFFFFF', sh: '#111111', sht: '#FACC15', so: '#111111', sot: '#FACC15', col: '#111111', cs: 'crew', slv: '#111111', cuf: '#FACC15', sp: 'ESTRELA', spc: '#FFFFFF' },
    { pattern: 'chest_band', p: '#FFFFFF', s: '#111111', a: '#FACC15', sh: '#FFFFFF', sht: '#111111', so: '#FFFFFF', sot: '#111111', col: '#111111', cs: 'v', slv: '#FFFFFF', cuf: '#FACC15', sp: 'ESTRELA', spc: '#111111' },
    { pattern: 'solid', p: '#111111', s: '#FACC15', a: '#FFFFFF', sh: '#111111', sht: '#FACC15', so: '#111111', sot: '#FACC15', col: '#FACC15', cs: 'crew', slv: '#111111', cuf: '#FACC15', sp: 'ESTRELA', spc: '#FACC15' }
  ),
  nov: clubSet(
    'nov',
    { pattern: 'hoops', p: '#FACC15', s: '#111111', a: '#FFFFFF', sh: '#111111', sht: '#FACC15', so: '#111111', sot: '#FACC15', col: '#111111', cs: 'crew', slv: '#111111', cuf: '#FACC15', sp: 'USINA', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#FFFFFF', s: '#111111', a: '#FACC15', sh: '#FFFFFF', sht: '#111111', so: '#FFFFFF', sot: '#111111', col: '#111111', cs: 'v', slv: '#FFFFFF', cuf: '#FACC15', sp: 'USINA', spc: '#111111' },
    { pattern: 'solid', p: '#111111', s: '#FACC15', a: '#FFFFFF', sh: '#111111', sht: '#FACC15', so: '#111111', sot: '#FACC15', col: '#FACC15', cs: 'crew', slv: '#111111', cuf: '#FACC15', sp: 'USINA', spc: '#FACC15' }
  ),
  vil: clubSet(
    'vil',
    { pattern: 'solid', p: '#DC2626', s: '#FFFFFF', a: '#111111', sh: '#FFFFFF', sht: '#DC2626', so: '#DC2626', sot: '#FFFFFF', col: '#FFFFFF', cs: 'v', slv: '#DC2626', cuf: '#FFFFFF', sp: 'GIRO', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#FFFFFF', s: '#DC2626', a: '#111111', sh: '#DC2626', sht: '#FFFFFF', so: '#FFFFFF', sot: '#DC2626', col: '#DC2626', cs: 'crew', slv: '#FFFFFF', cuf: '#DC2626', sp: 'GIRO', spc: '#DC2626' },
    { pattern: 'solid', p: '#111111', s: '#DC2626', a: '#FFFFFF', sh: '#111111', sht: '#DC2626', so: '#111111', sot: '#DC2626', col: '#DC2626', cs: 'crew', slv: '#111111', cuf: '#DC2626', sp: 'GIRO', spc: '#FFFFFF' }
  ),
  crb: clubSet(
    'crb',
    { pattern: 'chest_band', p: '#FFFFFF', s: '#DC2626', a: '#111111', sh: '#DC2626', sht: '#FFFFFF', so: '#FFFFFF', sot: '#DC2626', col: '#DC2626', cs: 'v', slv: '#FFFFFF', cuf: '#DC2626', sp: 'ESTRELA', spc: '#111111' },
    { pattern: 'solid', p: '#DC2626', s: '#FFFFFF', a: '#111111', sh: '#FFFFFF', sht: '#DC2626', so: '#DC2626', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#DC2626', cuf: '#FFFFFF', sp: 'ESTRELA', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#111111', s: '#DC2626', a: '#D4AF37', sh: '#111111', sht: '#DC2626', so: '#111111', sot: '#D4AF37', col: '#D4AF37', cs: 'crew', slv: '#111111', cuf: '#DC2626', sp: 'ESTRELA', spc: '#FFFFFF' }
  ),
  ava: clubSet(
    'ava',
    { pattern: 'vertical', p: '#0284C7', s: '#FFFFFF', a: '#0F172A', sh: '#0284C7', sht: '#FFFFFF', so: '#0284C7', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#0284C7', cuf: '#FFFFFF', sp: 'PIXBET', spc: '#111111' },
    { pattern: 'solid', p: '#FFFFFF', s: '#0284C7', a: '#0F172A', sh: '#FFFFFF', sht: '#0284C7', so: '#FFFFFF', sot: '#0284C7', col: '#0284C7', cs: 'v', slv: '#FFFFFF', cuf: '#0284C7', sp: 'PIXBET', spc: '#0284C7' },
    { pattern: 'solid', p: '#0F172A', s: '#0284C7', a: '#FFFFFF', sh: '#0F172A', sht: '#0284C7', so: '#0F172A', sot: '#0284C7', col: '#0284C7', cs: 'crew', slv: '#0F172A', cuf: '#0284C7', sp: 'PIXBET', spc: '#FFFFFF' }
  ),
  ope: clubSet(
    'ope',
    { pattern: 'vertical', p: '#111111', s: '#FFFFFF', a: '#94A3B8', sh: '#111111', sht: '#FFFFFF', so: '#111111', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#111111', cuf: '#FFFFFF', sp: 'SICREDI', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#FFFFFF', s: '#111111', a: '#94A3B8', sh: '#FFFFFF', sht: '#111111', so: '#FFFFFF', sot: '#111111', col: '#111111', cs: 'v', slv: '#FFFFFF', cuf: '#111111', sp: 'SICREDI', spc: '#111111' },
    { pattern: 'solid', p: '#334155', s: '#FFFFFF', a: '#111111', sh: '#334155', sht: '#FFFFFF', so: '#334155', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#334155', cuf: '#FFFFFF', sp: 'SICREDI', spc: '#FFFFFF' }
  ),
  bsp: clubSet(
    'bsp',
    { pattern: 'tricolor_horizontal', p: '#FFFFFF', s: '#DC2626', a: '#111111', sh: '#111111', sht: '#DC2626', so: '#FFFFFF', sot: '#111111', col: '#111111', cs: 'crew', slv: '#FFFFFF', cuf: '#DC2626', sp: 'ESTRELA', spc: '#111111' },
    { pattern: 'tricolor_vertical', p: '#DC2626', s: '#111111', a: '#FFFFFF', sh: '#111111', sht: '#DC2626', so: '#111111', sot: '#DC2626', col: '#111111', cs: 'v', slv: '#111111', cuf: '#DC2626', sp: 'ESTRELA', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#111111', s: '#DC2626', a: '#FFFFFF', sh: '#111111', sht: '#DC2626', so: '#111111', sot: '#DC2626', col: '#DC2626', cs: 'crew', slv: '#111111', cuf: '#DC2626', sp: 'ESTRELA', spc: '#FFFFFF' }
  ),
  ath: clubSet(
    'ath',
    { pattern: 'vertical', p: '#111111', s: '#FFFFFF', a: '#D4AF37', sh: '#111111', sht: '#FFFFFF', so: '#111111', sot: '#FFFFFF', col: '#111111', cs: 'crew', slv: '#111111', cuf: '#FFFFFF', sp: 'SICREDI', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#FFFFFF', s: '#111111', a: '#D4AF37', sh: '#FFFFFF', sht: '#111111', so: '#FFFFFF', sot: '#111111', col: '#111111', cs: 'v', slv: '#FFFFFF', cuf: '#111111', sp: 'SICREDI', spc: '#111111' },
    { pattern: 'solid', p: '#1E293B', s: '#D4AF37', a: '#FFFFFF', sh: '#1E293B', sht: '#D4AF37', so: '#1E293B', sot: '#D4AF37', col: '#D4AF37', cs: 'crew', slv: '#1E293B', cuf: '#D4AF37', sp: 'SICREDI', spc: '#D4AF37' }
  ),
  pon: clubSet(
    'pon',
    { pattern: 'sash', p: '#FFFFFF', s: '#111111', a: '#94A3B8', sh: '#FFFFFF', sht: '#111111', so: '#FFFFFF', sot: '#111111', col: '#111111', cs: 'v', slv: '#FFFFFF', cuf: '#111111', sp: 'ESTRELA', spc: '#111111' },
    { pattern: 'sash', p: '#111111', s: '#FFFFFF', a: '#94A3B8', sh: '#111111', sht: '#FFFFFF', so: '#111111', sot: '#FFFFFF', col: '#FFFFFF', cs: 'v', slv: '#111111', cuf: '#FFFFFF', sp: 'ESTRELA', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#1E293B', s: '#FFFFFF', a: '#D4AF37', sh: '#1E293B', sht: '#FFFFFF', so: '#1E293B', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#1E293B', cuf: '#FFFFFF', sp: 'ESTRELA', spc: '#FFFFFF' }
  ),
  nau: clubSet(
    'nau',
    { pattern: 'vertical', p: '#DC2626', s: '#FFFFFF', a: '#111111', sh: '#FFFFFF', sht: '#DC2626', so: '#FFFFFF', sot: '#DC2626', col: '#FFFFFF', cs: 'polo', slv: '#DC2626', cuf: '#FFFFFF', sp: 'BETNACIONAL', spc: '#111111' },
    { pattern: 'solid', p: '#FFFFFF', s: '#DC2626', a: '#111111', sh: '#DC2626', sht: '#FFFFFF', so: '#DC2626', sot: '#FFFFFF', col: '#DC2626', cs: 'crew', slv: '#FFFFFF', cuf: '#DC2626', sp: 'BETNACIONAL', spc: '#DC2626' },
    { pattern: 'solid', p: '#7F1D1D', s: '#FFFFFF', a: '#D4AF37', sh: '#7F1D1D', sht: '#D4AF37', so: '#7F1D1D', sot: '#D4AF37', col: '#D4AF37', cs: 'v', slv: '#7F1D1D', cuf: '#D4AF37', sp: 'BETNACIONAL', spc: '#FFFFFF' }
  ),
  lon: clubSet(
    'lon',
    { pattern: 'vertical', p: '#0EA5E9', s: '#FFFFFF', a: '#0369A1', sh: '#0EA5E9', sht: '#FFFFFF', so: '#FFFFFF', sot: '#0EA5E9', col: '#FFFFFF', cs: 'crew', slv: '#0EA5E9', cuf: '#FFFFFF', sp: 'UNIMED', spc: '#0F172A' },
    { pattern: 'solid', p: '#FFFFFF', s: '#0EA5E9', a: '#0369A1', sh: '#FFFFFF', sht: '#0EA5E9', so: '#FFFFFF', sot: '#0EA5E9', col: '#0EA5E9', cs: 'v', slv: '#FFFFFF', cuf: '#0EA5E9', sp: 'UNIMED', spc: '#0369A1' },
    { pattern: 'solid', p: '#0F172A', s: '#0EA5E9', a: '#FFFFFF', sh: '#0F172A', sht: '#0EA5E9', so: '#0F172A', sot: '#0EA5E9', col: '#0EA5E9', cs: 'crew', slv: '#0F172A', cuf: '#0EA5E9', sp: 'UNIMED', spc: '#FFFFFF' }
  ),
  sbe: clubSet(
    'sbe',
    { pattern: 'hoops', p: '#FACC15', s: '#111111', a: '#FFFFFF', sh: '#111111', sht: '#FACC15', so: '#111111', sot: '#FACC15', col: '#111111', cs: 'crew', slv: '#111111', cuf: '#FACC15', sp: 'MAGNUM', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#FFFFFF', s: '#111111', a: '#FACC15', sh: '#FFFFFF', sht: '#111111', so: '#FFFFFF', sot: '#111111', col: '#111111', cs: 'v', slv: '#FFFFFF', cuf: '#FACC15', sp: 'MAGNUM', spc: '#111111' },
    { pattern: 'solid', p: '#111111', s: '#FACC15', a: '#FFFFFF', sh: '#111111', sht: '#FACC15', so: '#111111', sot: '#FACC15', col: '#FACC15', cs: 'crew', slv: '#111111', cuf: '#FACC15', sp: 'MAGNUM', spc: '#FACC15' }
  ),

  // ============================================================================
  // SÉRIE C / D CLUBES TRADICIONAIS DO BRASIL
  // ============================================================================
  pay: clubSet(
    'pay',
    { pattern: 'vertical', p: '#0EA5E9', s: '#FFFFFF', a: '#0369A1', sh: '#0EA5E9', sht: '#FFFFFF', so: '#FFFFFF', sot: '#0EA5E9', col: '#FFFFFF', cs: 'polo', slv: '#0EA5E9', cuf: '#FFFFFF', sp: 'BANPARÁ', spc: '#0F172A' },
    { pattern: 'solid', p: '#FFFFFF', s: '#0EA5E9', a: '#0369A1', sh: '#FFFFFF', sht: '#0EA5E9', so: '#FFFFFF', sot: '#0EA5E9', col: '#0EA5E9', cs: 'v', slv: '#FFFFFF', cuf: '#0EA5E9', sp: 'BANPARÁ', spc: '#0369A1' },
    { pattern: 'solid', p: '#0369A1', s: '#FFFFFF', a: '#D4AF37', sh: '#0369A1', sht: '#FFFFFF', so: '#0369A1', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#0369A1', cuf: '#FFFFFF', sp: 'BANPARÁ', spc: '#FFFFFF' }
  ),
  gua: clubSet(
    'gua',
    { pattern: 'solid', p: '#15803D', s: '#FFFFFF', a: '#D4AF37', sh: '#FFFFFF', sht: '#15803D', so: '#15803D', sot: '#FFFFFF', col: '#FFFFFF', cs: 'v', slv: '#15803D', cuf: '#FFFFFF', sp: 'UNIMED', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#FFFFFF', s: '#15803D', a: '#111111', sh: '#15803D', sht: '#FFFFFF', so: '#FFFFFF', sot: '#15803D', col: '#15803D', cs: 'crew', slv: '#FFFFFF', cuf: '#15803D', sp: 'UNIMED', spc: '#15803D' },
    { pattern: 'solid', p: '#0F3D2E', s: '#D4AF37', a: '#FFFFFF', sh: '#0F3D2E', sht: '#D4AF37', so: '#0F3D2E', sot: '#D4AF37', col: '#D4AF37', cs: 'crew', slv: '#0F3D2E', cuf: '#D4AF37', sp: 'UNIMED', spc: '#FFFFFF' }
  ),
  sta: clubSet(
    'sta',
    { pattern: 'tricolor_horizontal', p: '#FFFFFF', s: '#DC2626', a: '#111111', sh: '#111111', sht: '#DC2626', so: '#111111', sot: '#DC2626', col: '#111111', cs: 'crew', slv: '#FFFFFF', cuf: '#DC2626', sp: 'ESPORTES', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#FFFFFF', s: '#DC2626', a: '#111111', sh: '#FFFFFF', sht: '#111111', so: '#FFFFFF', sot: '#DC2626', col: '#DC2626', cs: 'v', slv: '#FFFFFF', cuf: '#111111', sp: 'ESPORTES', spc: '#111111' },
    { pattern: 'solid', p: '#111111', s: '#DC2626', a: '#FFFFFF', sh: '#111111', sht: '#DC2626', so: '#111111', sot: '#DC2626', col: '#DC2626', cs: 'crew', slv: '#111111', cuf: '#DC2626', sp: 'ESPORTES', spc: '#FFFFFF' }
  ),
  fig: clubSet(
    'fig',
    { pattern: 'vertical', p: '#111111', s: '#FFFFFF', a: '#94A3B8', sh: '#111111', sht: '#FFFFFF', so: '#111111', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#111111', cuf: '#FFFFFF' },
    { pattern: 'solid', p: '#FFFFFF', s: '#111111', a: '#94A3B8', sh: '#FFFFFF', sht: '#111111', so: '#FFFFFF', sot: '#111111', col: '#111111', cs: 'v', slv: '#FFFFFF', cuf: '#111111' },
    { pattern: 'solid', p: '#1E293B', s: '#FFFFFF', a: '#D4AF37', sh: '#1E293B', sht: '#FFFFFF', so: '#1E293B', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#1E293B', cuf: '#FFFFFF' }
  ),
  d_portuguesa_sp: clubSet(
    'd_portuguesa_sp',
    { pattern: 'hoops', p: '#DC2626', s: '#15803D', a: '#FFFFFF', sh: '#FFFFFF', sht: '#DC2626', so: '#DC2626', sot: '#15803D', col: '#FFFFFF', cs: 'polo', slv: '#DC2626', cuf: '#15803D' },
    { pattern: 'chest_band', p: '#FFFFFF', s: '#DC2626', a: '#15803D', sh: '#15803D', sht: '#FFFFFF', so: '#FFFFFF', sot: '#DC2626', col: '#15803D', cs: 'crew', slv: '#FFFFFF', cuf: '#DC2626' },
    { pattern: 'solid', p: '#15803D', s: '#DC2626', a: '#D4AF37', sh: '#15803D', sht: '#D4AF37', so: '#15803D', sot: '#DC2626', col: '#D4AF37', cs: 'v', slv: '#15803D', cuf: '#DC2626' }
  ),

  // ============================================================================
  // INGLATERRA - PREMIER LEAGUE 2026/27 (20 CLUBES) + CHAMPIONSHIP DESTAQUES
  // ============================================================================
  mci: clubSet(
    'mci',
    { pattern: 'solid', p: '#6CABDD', s: '#FFFFFF', a: '#1C2C5B', sh: '#FFFFFF', sht: '#6CABDD', so: '#6CABDD', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#6CABDD', cuf: '#FFFFFF', sp: 'ETIHAD', spc: '#1C2C5B' },
    { pattern: 'solid', p: '#111827', s: '#FACC15', a: '#FFFFFF', sh: '#111827', sht: '#FACC15', so: '#111827', sot: '#FACC15', col: '#FACC15', cs: 'v', slv: '#111827', cuf: '#FACC15', sp: 'ETIHAD', spc: '#FACC15' },
    { pattern: 'solid', p: '#7A1C33', s: '#6CABDD', a: '#FFFFFF', sh: '#7A1C33', sht: '#6CABDD', so: '#7A1C33', sot: '#6CABDD', col: '#6CABDD', cs: 'crew', slv: '#7A1C33', cuf: '#6CABDD', sp: 'ETIHAD', spc: '#FFFFFF' }
  ),
  ars: clubSet(
    'ars',
    { pattern: 'sleeves', p: '#EF0107', s: '#FFFFFF', a: '#063672', sh: '#FFFFFF', sht: '#EF0107', so: '#EF0107', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#FFFFFF', cuf: '#EF0107', sp: 'EMIRATES', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#0F172A', s: '#FACC15', a: '#EF0107', sh: '#0F172A', sht: '#FACC15', so: '#0F172A', sot: '#FACC15', col: '#FACC15', cs: 'v', slv: '#0F172A', cuf: '#EF0107', sp: 'EMIRATES', spc: '#FACC15' },
    { pattern: 'solid', p: '#FFFFFF', s: '#063672', a: '#EF0107', sh: '#063672', sht: '#FFFFFF', so: '#FFFFFF', sot: '#063672', col: '#063672', cs: 'polo', slv: '#FFFFFF', cuf: '#063672', sp: 'EMIRATES', spc: '#063672' }
  ),
  liv: clubSet(
    'liv',
    { pattern: 'solid', p: '#C8102E', s: '#FFFFFF', a: '#00B2A9', sh: '#C8102E', sht: '#FFFFFF', so: '#C8102E', sot: '#FFFFFF', col: '#FFFFFF', cs: 'polo', slv: '#C8102E', cuf: '#FFFFFF', sp: 'STD CHART', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#F8FAFC', s: '#C8102E', a: '#111827', sh: '#111827', sht: '#C8102E', so: '#F8FAFC', sot: '#C8102E', col: '#C8102E', cs: 'crew', slv: '#F8FAFC', cuf: '#C8102E', sp: 'STD CHART', spc: '#111827' },
    { pattern: 'solid', p: '#064E3B', s: '#FFFFFF', a: '#D4AF37', sh: '#064E3B', sht: '#FFFFFF', so: '#064E3B', sot: '#FFFFFF', col: '#FFFFFF', cs: 'v', slv: '#064E3B', cuf: '#D4AF37', sp: 'STD CHART', spc: '#FFFFFF' }
  ),
  che: clubSet(
    'che',
    { pattern: 'solid', p: '#034694', s: '#FFFFFF', a: '#DBA111', sh: '#034694', sht: '#FFFFFF', so: '#FFFFFF', sot: '#034694', col: '#FFFFFF', cs: 'v', slv: '#034694', cuf: '#DBA111', sp: 'USDC', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#111827', s: '#DBA111', a: '#FFFFFF', sh: '#111827', sht: '#DBA111', so: '#DBA111', sot: '#111827', col: '#DBA111', cs: 'crew', slv: '#111827', cuf: '#DBA111', sp: 'USDC', spc: '#DBA111' },
    { pattern: 'solid', p: '#F8FAFC', s: '#034694', a: '#DBA111', sh: '#F8FAFC', sht: '#034694', so: '#F8FAFC', sot: '#034694', col: '#034694', cs: 'crew', slv: '#F8FAFC', cuf: '#034694', sp: 'USDC', spc: '#034694' }
  ),
  mun: clubSet(
    'mun',
    { pattern: 'solid', p: '#DA291C', s: '#FFFFFF', a: '#111111', sh: '#111111', sht: '#DA291C', so: '#111111', sot: '#DA291C', col: '#111111', cs: 'v', slv: '#DA291C', cuf: '#FFFFFF', sp: 'SNAPDRAGON', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#1E3A8A', s: '#FFFFFF', a: '#DA291C', sh: '#1E3A8A', sht: '#FFFFFF', so: '#1E3A8A', sot: '#DA291C', col: '#FFFFFF', cs: 'crew', slv: '#1E3A8A', cuf: '#DA291C', sp: 'SNAPDRAGON', spc: '#FFFFFF' },
    { pattern: 'tricolor_horizontal', p: '#F8FAFC', s: '#111111', a: '#DA291C', sh: '#111111', sht: '#FFFFFF', so: '#F8FAFC', sot: '#111111', col: '#111111', cs: 'polo', slv: '#F8FAFC', cuf: '#DA291C', sp: 'SNAPDRAGON', spc: '#111111' }
  ),
  avl: clubSet(
    'avl',
    { pattern: 'sleeves', p: '#7A1C33', s: '#67B8E3', a: '#FFFFFF', sh: '#FFFFFF', sht: '#7A1C33', so: '#67B8E3', sot: '#7A1C33', col: '#67B8E3', cs: 'crew', slv: '#67B8E3', cuf: '#7A1C33', sp: 'BETANO', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#FFFFFF', s: '#7A1C33', a: '#67B8E3', sh: '#7A1C33', sht: '#FFFFFF', so: '#FFFFFF', sot: '#7A1C33', col: '#7A1C33', cs: 'v', slv: '#FFFFFF', cuf: '#67B8E3', sp: 'BETANO', spc: '#7A1C33' },
    { pattern: 'solid', p: '#0F172A', s: '#67B8E3', a: '#7A1C33', sh: '#0F172A', sht: '#67B8E3', so: '#0F172A', sot: '#67B8E3', col: '#67B8E3', cs: 'crew', slv: '#0F172A', cuf: '#67B8E3', sp: 'BETANO', spc: '#FFFFFF' }
  ),
  new: clubSet(
    'new',
    { pattern: 'vertical', p: '#111111', s: '#FFFFFF', a: '#94A3B8', sh: '#111111', sht: '#FFFFFF', so: '#111111', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#111111', cuf: '#FFFFFF', sp: 'SELA', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#065F46', s: '#FFFFFF', a: '#111111', sh: '#065F46', sht: '#FFFFFF', so: '#065F46', sot: '#FFFFFF', col: '#FFFFFF', cs: 'v', slv: '#065F46', cuf: '#FFFFFF', sp: 'SELA', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#FFFFFF', s: '#1E3A8A', a: '#15803D', sh: '#1E3A8A', sht: '#FFFFFF', so: '#FFFFFF', sot: '#1E3A8A', col: '#1E3A8A', cs: 'crew', slv: '#FFFFFF', cuf: '#15803D', sp: 'SELA', spc: '#1E3A8A' }
  ),
  tot: clubSet(
    'tot',
    { pattern: 'solid', p: '#FFFFFF', s: '#132257', a: '#94A3B8', sh: '#132257', sht: '#FFFFFF', so: '#FFFFFF', sot: '#132257', col: '#132257', cs: 'crew', slv: '#FFFFFF', cuf: '#132257', sp: 'AIA', spc: '#DC2626' },
    { pattern: 'solid', p: '#0F172A', s: '#EC4899', a: '#F97316', sh: '#0F172A', sht: '#EC4899', so: '#0F172A', sot: '#EC4899', col: '#EC4899', cs: 'v', slv: '#0F172A', cuf: '#EC4899', sp: 'AIA', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#FACC15', s: '#132257', a: '#FFFFFF', sh: '#132257', sht: '#FACC15', so: '#FACC15', sot: '#132257', col: '#132257', cs: 'crew', slv: '#FACC15', cuf: '#132257', sp: 'AIA', spc: '#132257' }
  ),
  bha: clubSet(
    'bha',
    { pattern: 'vertical', p: '#0057B8', s: '#FFFFFF', a: '#FACC15', sh: '#0057B8', sht: '#FFFFFF', so: '#0057B8', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#0057B8', cuf: '#FFFFFF', sp: 'AMEX', spc: '#111111' },
    { pattern: 'solid', p: '#FACC15', s: '#0057B8', a: '#111111', sh: '#0057B8', sht: '#FACC15', so: '#FACC15', sot: '#0057B8', col: '#0057B8', cs: 'v', slv: '#FACC15', cuf: '#0057B8', sp: 'AMEX', spc: '#0057B8' },
    { pattern: 'solid', p: '#111827', s: '#38BDF8', a: '#FFFFFF', sh: '#111827', sht: '#38BDF8', so: '#111827', sot: '#38BDF8', col: '#38BDF8', cs: 'crew', slv: '#111827', cuf: '#38BDF8', sp: 'AMEX', spc: '#FFFFFF' }
  ),
  whu: clubSet(
    'whu',
    { pattern: 'sleeves', p: '#7A263A', s: '#1BB1E7', a: '#FFFFFF', sh: '#FFFFFF', sht: '#7A263A', so: '#7A263A', sot: '#1BB1E7', col: '#1BB1E7', cs: 'crew', slv: '#1BB1E7', cuf: '#7A263A', sp: 'BOYLESPORTS', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#FFFFFF', s: '#7A263A', a: '#1BB1E7', sh: '#7A263A', sht: '#FFFFFF', so: '#FFFFFF', sot: '#7A263A', col: '#7A263A', cs: 'v', slv: '#FFFFFF', cuf: '#1BB1E7', sp: 'BOYLESPORTS', spc: '#7A263A' },
    { pattern: 'solid', p: '#111827', s: '#1BB1E7', a: '#7A263A', sh: '#111827', sht: '#1BB1E7', so: '#111827', sot: '#1BB1E7', col: '#1BB1E7', cs: 'crew', slv: '#111827', cuf: '#1BB1E7', sp: 'BOYLESPORTS', spc: '#FFFFFF' }
  ),
  nfo: clubSet(
    'nfo',
    { pattern: 'solid', p: '#DD0000', s: '#FFFFFF', a: '#111111', sh: '#FFFFFF', sht: '#DD0000', so: '#DD0000', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#DD0000', cuf: '#FFFFFF' },
    { pattern: 'solid', p: '#FFFFFF', s: '#DD0000', a: '#111111', sh: '#DD0000', sht: '#FFFFFF', so: '#FFFFFF', sot: '#DD0000', col: '#DD0000', cs: 'v', slv: '#FFFFFF', cuf: '#DD0000' },
    { pattern: 'solid', p: '#0F172A', s: '#38BDF8', a: '#FFFFFF', sh: '#0F172A', sht: '#38BDF8', so: '#0F172A', sot: '#38BDF8', col: '#38BDF8', cs: 'crew', slv: '#0F172A', cuf: '#38BDF8' }
  ),
  bre: clubSet(
    'bre',
    { pattern: 'vertical', p: '#E30613', s: '#FFFFFF', a: '#111111', sh: '#111111', sht: '#E30613', so: '#111111', sot: '#FFFFFF', col: '#111111', cs: 'crew', slv: '#E30613', cuf: '#111111' },
    { pattern: 'solid', p: '#38BDF8', s: '#111111', a: '#FFFFFF', sh: '#111111', sht: '#38BDF8', so: '#38BDF8', sot: '#111111', col: '#111111', cs: 'v', slv: '#38BDF8', cuf: '#111111' },
    { pattern: 'solid', p: '#111827', s: '#FACC15', a: '#FFFFFF', sh: '#111827', sht: '#FACC15', so: '#111827', sot: '#FACC15', col: '#FACC15', cs: 'crew', slv: '#111827', cuf: '#FACC15' }
  ),
  ful: clubSet(
    'ful',
    { pattern: 'solid', p: '#FFFFFF', s: '#111111', a: '#DC2626', sh: '#111111', sht: '#FFFFFF', so: '#FFFFFF', sot: '#111111', col: '#111111', cs: 'crew', slv: '#FFFFFF', cuf: '#111111' },
    { pattern: 'solid', p: '#111111', s: '#DC2626', a: '#FFFFFF', sh: '#111111', sht: '#DC2626', so: '#111111', sot: '#DC2626', col: '#DC2626', cs: 'v', slv: '#111111', cuf: '#DC2626' },
    { pattern: 'solid', p: '#DC2626', s: '#FFFFFF', a: '#111111', sh: '#DC2626', sht: '#FFFFFF', so: '#DC2626', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#DC2626', cuf: '#FFFFFF' }
  ),
  bou: clubSet(
    'bou',
    { pattern: 'vertical', p: '#DA291C', s: '#111111', a: '#D4AF37', sh: '#111111', sht: '#DA291C', so: '#111111', sot: '#DA291C', col: '#111111', cs: 'crew', slv: '#111111', cuf: '#DA291C' },
    { pattern: 'solid', p: '#FFFFFF', s: '#DA291C', a: '#111111', sh: '#FFFFFF', sht: '#DA291C', so: '#FFFFFF', sot: '#DA291C', col: '#DA291C', cs: 'v', slv: '#FFFFFF', cuf: '#DA291C' },
    { pattern: 'solid', p: '#0F172A', s: '#D4AF37', a: '#DA291C', sh: '#0F172A', sht: '#D4AF37', so: '#0F172A', sot: '#D4AF37', col: '#D4AF37', cs: 'crew', slv: '#0F172A', cuf: '#D4AF37' }
  ),
  cry: clubSet(
    'cry',
    { pattern: 'vertical', p: '#1B458F', s: '#C4122E', a: '#FFFFFF', sh: '#1B458F', sht: '#C4122E', so: '#1B458F', sot: '#C4122E', col: '#FFFFFF', cs: 'crew', slv: '#1B458F', cuf: '#C4122E' },
    { pattern: 'sash', p: '#FFFFFF', s: '#1B458F', a: '#C4122E', sh: '#FFFFFF', sht: '#1B458F', so: '#FFFFFF', sot: '#C4122E', col: '#1B458F', cs: 'v', slv: '#FFFFFF', cuf: '#C4122E' },
    { pattern: 'solid', p: '#111111', s: '#C4122E', a: '#1B458F', sh: '#111111', sht: '#C4122E', so: '#111111', sot: '#C4122E', col: '#C4122E', cs: 'crew', slv: '#111111', cuf: '#C4122E' }
  ),
  eve: clubSet(
    'eve',
    { pattern: 'solid', p: '#003399', s: '#FFFFFF', a: '#FACC15', sh: '#FFFFFF', sht: '#003399', so: '#FFFFFF', sot: '#003399', col: '#FFFFFF', cs: 'crew', slv: '#003399', cuf: '#FFFFFF' },
    { pattern: 'solid', p: '#111827', s: '#FACC15', a: '#FFFFFF', sh: '#111827', sht: '#FACC15', so: '#111827', sot: '#FACC15', col: '#FACC15', cs: 'v', slv: '#111827', cuf: '#FACC15' },
    { pattern: 'solid', p: '#F8FAFC', s: '#003399', a: '#111111', sh: '#003399', sht: '#FFFFFF', so: '#F8FAFC', sot: '#003399', col: '#003399', cs: 'crew', slv: '#F8FAFC', cuf: '#003399' }
  ),
  wol: clubSet(
    'wol',
    { pattern: 'solid', p: '#FDB913', s: '#111111', a: '#FFFFFF', sh: '#111111', sht: '#FDB913', so: '#FDB913', sot: '#111111', col: '#111111', cs: 'v', slv: '#FDB913', cuf: '#111111' },
    { pattern: 'solid', p: '#111111', s: '#FDB913', a: '#FFFFFF', sh: '#111111', sht: '#FDB913', so: '#111111', sot: '#FDB913', col: '#FDB913', cs: 'crew', slv: '#111111', cuf: '#FDB913' },
    { pattern: 'solid', p: '#0EA5E9', s: '#111111', a: '#FFFFFF', sh: '#111111', sht: '#0EA5E9', so: '#0EA5E9', sot: '#111111', col: '#111111', cs: 'crew', slv: '#0EA5E9', cuf: '#111111' }
  ),
  lei: clubSet(
    'lei',
    { pattern: 'solid', p: '#003090', s: '#FFFFFF', a: '#FDBE11', sh: '#FFFFFF', sht: '#003090', so: '#003090', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#003090', cuf: '#FDBE11' },
    { pattern: 'solid', p: '#111827', s: '#FDBE11', a: '#FFFFFF', sh: '#111827', sht: '#FDBE11', so: '#111827', sot: '#FDBE11', col: '#FDBE11', cs: 'v', slv: '#111827', cuf: '#FDBE11' },
    { pattern: 'solid', p: '#FFFFFF', s: '#003090', a: '#FDBE11', sh: '#003090', sht: '#FFFFFF', so: '#FFFFFF', sot: '#003090', col: '#003090', cs: 'crew', slv: '#FFFFFF', cuf: '#003090' }
  ),
  ips: clubSet(
    'ips',
    { pattern: 'solid', p: '#1D4ED8', s: '#FFFFFF', a: '#DC2626', sh: '#FFFFFF', sht: '#1D4ED8', so: '#1D4ED8', sot: '#FFFFFF', col: '#FFFFFF', cs: 'polo', slv: '#1D4ED8', cuf: '#FFFFFF' },
    { pattern: 'solid', p: '#FFFFFF', s: '#1D4ED8', a: '#DC2626', sh: '#1D4ED8', sht: '#FFFFFF', so: '#FFFFFF', sot: '#1D4ED8', col: '#1D4ED8', cs: 'crew', slv: '#FFFFFF', cuf: '#1D4ED8' },
    { pattern: 'solid', p: '#111827', s: '#F97316', a: '#FFFFFF', sh: '#111827', sht: '#F97316', so: '#111827', sot: '#F97316', col: '#F97316', cs: 'crew', slv: '#111827', cuf: '#F97316' }
  ),
  sou: clubSet(
    'sou',
    { pattern: 'vertical', p: '#D71920', s: '#FFFFFF', a: '#111111', sh: '#111111', sht: '#FFFFFF', so: '#D71920', sot: '#FFFFFF', col: '#111111', cs: 'crew', slv: '#D71920', cuf: '#FFFFFF' },
    { pattern: 'solid', p: '#FACC15', s: '#1E3A8A', a: '#FFFFFF', sh: '#1E3A8A', sht: '#FACC15', so: '#FACC15', sot: '#1E3A8A', col: '#1E3A8A', cs: 'v', slv: '#FACC15', cuf: '#1E3A8A' },
    { pattern: 'solid', p: '#111827', s: '#D71920', a: '#FFFFFF', sh: '#111827', sht: '#D71920', so: '#111827', sot: '#D71920', col: '#D71920', cs: 'crew', slv: '#111827', cuf: '#D71920' }
  ),
  lee: clubSet(
    'lee',
    { pattern: 'solid', p: '#FFFFFF', s: '#1D428A', a: '#FFCD00', sh: '#FFFFFF', sht: '#1D428A', so: '#FFFFFF', sot: '#1D428A', col: '#1D428A', cs: 'crew', slv: '#FFFFFF', cuf: '#FFCD00', sp: 'RED BULL', spc: '#DC2626' },
    { pattern: 'solid', p: '#1D428A', s: '#FFCD00', a: '#FFFFFF', sh: '#1D428A', sht: '#FFCD00', so: '#1D428A', sot: '#FFCD00', col: '#FFCD00', cs: 'v', slv: '#1D428A', cuf: '#FFCD00', sp: 'RED BULL', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#FFCD00', s: '#1D428A', a: '#FFFFFF', sh: '#1D428A', sht: '#FFCD00', so: '#FFCD00', sot: '#1D428A', col: '#1D428A', cs: 'crew', slv: '#FFCD00', cuf: '#1D428A', sp: 'RED BULL', spc: '#DC2626' }
  ),
  sun: clubSet(
    'sun',
    { pattern: 'vertical', p: '#EB172B', s: '#FFFFFF', a: '#111111', sh: '#111111', sht: '#FFFFFF', so: '#111111', sot: '#EB172B', col: '#111111', cs: 'crew', slv: '#EB172B', cuf: '#FFFFFF' },
    { pattern: 'solid', p: '#1E3A8A', s: '#FFFFFF', a: '#FACC15', sh: '#1E3A8A', sht: '#FFFFFF', so: '#1E3A8A', sot: '#FFFFFF', col: '#FFFFFF', cs: 'v', slv: '#1E3A8A', cuf: '#FACC15' },
    { pattern: 'solid', p: '#111827', s: '#EB172B', a: '#FFFFFF', sh: '#111827', sht: '#EB172B', so: '#111827', sot: '#EB172B', col: '#EB172B', cs: 'crew', slv: '#111827', cuf: '#EB172B' }
  ),

  // ============================================================================
  // ESPANHA - LA LIGA 2026/27 (20 CLUBES)
  // ============================================================================
  rma: clubSet(
    'rma',
    { pattern: 'solid', p: '#FFFFFF', s: '#0F5132', a: '#EC4899', sh: '#FFFFFF', sht: '#0F5132', so: '#FFFFFF', sot: '#0F5132', col: '#0F5132', cs: 'crew', slv: '#FFFFFF', cuf: '#0F5132', sp: 'EMIRATES', spc: '#111827' },
    { pattern: 'solid', p: '#0F5132', s: '#FFFFFF', a: '#D4AF37', sh: '#0F5132', sht: '#FFFFFF', so: '#0F5132', sot: '#FFFFFF', col: '#FFFFFF', cs: 'v', slv: '#0F5132', cuf: '#FFFFFF', sp: 'EMIRATES', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#EC4899', s: '#0F172A', a: '#FFFFFF', sh: '#EC4899', sht: '#0F172A', so: '#EC4899', sot: '#0F172A', col: '#0F172A', cs: 'crew', slv: '#EC4899', cuf: '#0F172A', sp: 'EMIRATES', spc: '#FFFFFF' }
  ),
  bar: clubSet(
    'bar',
    { pattern: 'vertical', p: '#004D98', s: '#A50044', a: '#EDBB00', sh: '#A50044', sht: '#EDBB00', so: '#004D98', sot: '#A50044', col: '#004D98', cs: 'crew', slv: '#004D98', cuf: '#A50044', sp: 'SPOTIFY', spc: '#EDBB00' },
    { pattern: 'solid', p: '#4C1D95', s: '#EC4899', a: '#EDBB00', sh: '#4C1D95', sht: '#EC4899', so: '#4C1D95', sot: '#EC4899', col: '#EC4899', cs: 'v', slv: '#4C1D95', cuf: '#EC4899', sp: 'SPOTIFY', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#0F766E', s: '#FFFFFF', a: '#EDBB00', sh: '#0F766E', sht: '#FFFFFF', so: '#0F766E', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#0F766E', cuf: '#FFFFFF', sp: 'SPOTIFY', spc: '#FFFFFF' }
  ),
  atm: clubSet(
    'atm',
    { pattern: 'vertical', p: '#CB3524', s: '#FFFFFF', a: '#1E2952', sh: '#1E2952', sht: '#FFFFFF', so: '#1E2952', sot: '#CB3524', col: '#1E2952', cs: 'v', slv: '#CB3524', cuf: '#1E2952', sp: 'RIYADH AIR', spc: '#1E2952' },
    { pattern: 'solid', p: '#111827', s: '#84CC16', a: '#FFFFFF', sh: '#111827', sht: '#84CC16', so: '#111827', sot: '#84CC16', col: '#84CC16', cs: 'crew', slv: '#111827', cuf: '#84CC16', sp: 'RIYADH AIR', spc: '#84CC16' },
    { pattern: 'solid', p: '#FFFFFF', s: '#1E2952', a: '#CB3524', sh: '#1E2952', sht: '#FFFFFF', so: '#FFFFFF', sot: '#1E2952', col: '#1E2952', cs: 'crew', slv: '#FFFFFF', cuf: '#CB3524', sp: 'RIYADH AIR', spc: '#1E2952' }
  ),
  ath_esp: clubSet(
    'ath_esp',
    { pattern: 'vertical', p: '#EE2523', s: '#FFFFFF', a: '#111111', sh: '#111111', sht: '#EE2523', so: '#111111', sot: '#EE2523', col: '#111111', cs: 'polo', slv: '#EE2523', cuf: '#111111', sp: 'KUTXABANK', spc: '#111111' },
    { pattern: 'solid', p: '#065F46', s: '#FFFFFF', a: '#EE2523', sh: '#065F46', sht: '#FFFFFF', so: '#065F46', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#065F46', cuf: '#EE2523', sp: 'KUTXABANK', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#111827', s: '#EE2523', a: '#FFFFFF', sh: '#111827', sht: '#EE2523', so: '#111827', sot: '#EE2523', col: '#EE2523', cs: 'crew', slv: '#111827', cuf: '#EE2523', sp: 'KUTXABANK', spc: '#FFFFFF' }
  ),
  vil_esp: clubSet(
    'vil_esp',
    { pattern: 'solid', p: '#FBE100', s: '#005187', a: '#FFFFFF', sh: '#FBE100', sht: '#005187', so: '#FBE100', sot: '#005187', col: '#005187', cs: 'v', slv: '#FBE100', cuf: '#005187', sp: 'PAMESA', spc: '#005187' },
    { pattern: 'solid', p: '#005187', s: '#FBE100', a: '#FFFFFF', sh: '#005187', sht: '#FBE100', so: '#005187', sot: '#FBE100', col: '#FBE100', cs: 'crew', slv: '#005187', cuf: '#FBE100', sp: 'PAMESA', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#7A1C33', s: '#FBE100', a: '#FFFFFF', sh: '#7A1C33', sht: '#FBE100', so: '#7A1C33', sot: '#FBE100', col: '#FBE100', cs: 'crew', slv: '#7A1C33', cuf: '#FBE100', sp: 'PAMESA', spc: '#FFFFFF' }
  ),
  bet_esp: clubSet(
    'bet_esp',
    { pattern: 'vertical', p: '#0BB363', s: '#FFFFFF', a: '#111111', sh: '#FFFFFF', sht: '#0BB363', so: '#0BB363', sot: '#FFFFFF', col: '#FFFFFF', cs: 'polo', slv: '#0BB363', cuf: '#FFFFFF', sp: 'GREENVOLT', spc: '#111111' },
    { pattern: 'solid', p: '#064E3B', s: '#FACC15', a: '#FFFFFF', sh: '#064E3B', sht: '#FACC15', so: '#064E3B', sot: '#FACC15', col: '#FACC15', cs: 'crew', slv: '#064E3B', cuf: '#FACC15', sp: 'GREENVOLT', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#111827', s: '#0BB363', a: '#FFFFFF', sh: '#111827', sht: '#0BB363', so: '#111827', sot: '#0BB363', col: '#0BB363', cs: 'crew', slv: '#111827', cuf: '#0BB363', sp: 'GREENVOLT', spc: '#FFFFFF' }
  ),
  rso_esp: clubSet(
    'rso_esp',
    { pattern: 'vertical', p: '#0067B1', s: '#FFFFFF', a: '#D4AF37', sh: '#FFFFFF', sht: '#0067B1', so: '#0067B1', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#0067B1', cuf: '#FFFFFF', sp: 'YASUDA', spc: '#0F172A' },
    { pattern: 'solid', p: '#0F172A', s: '#38BDF8', a: '#FFFFFF', sh: '#0F172A', sht: '#38BDF8', so: '#0F172A', sot: '#38BDF8', col: '#38BDF8', cs: 'v', slv: '#0F172A', cuf: '#38BDF8', sp: 'YASUDA', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#FACC15', s: '#0067B1', a: '#FFFFFF', sh: '#0067B1', sht: '#FACC15', so: '#FACC15', sot: '#0067B1', col: '#0067B1', cs: 'crew', slv: '#FACC15', cuf: '#0067B1', sp: 'YASUDA', spc: '#0067B1' }
  ),
  gir_esp: clubSet(
    'gir_esp',
    { pattern: 'vertical', p: '#CD122D', s: '#FFFFFF', a: '#111111', sh: '#CD122D', sht: '#FFFFFF', so: '#CD122D', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#CD122D', cuf: '#FFFFFF', sp: 'ETIHAD', spc: '#111111' },
    { pattern: 'solid', p: '#1E3A8A', s: '#FACC15', a: '#FFFFFF', sh: '#1E3A8A', sht: '#FACC15', so: '#1E3A8A', sot: '#FACC15', col: '#FACC15', cs: 'v', slv: '#1E3A8A', cuf: '#FACC15', sp: 'ETIHAD', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#111827', s: '#EC4899', a: '#FFFFFF', sh: '#111827', sht: '#EC4899', so: '#111827', sot: '#EC4899', col: '#EC4899', cs: 'crew', slv: '#111827', cuf: '#EC4899', sp: 'ETIHAD', spc: '#FFFFFF' }
  ),
  sev_esp: clubSet(
    'sev_esp',
    { pattern: 'solid', p: '#FFFFFF', s: '#D40026', a: '#111111', sh: '#FFFFFF', sht: '#D40026', so: '#111111', sot: '#D40026', col: '#D40026', cs: 'v', slv: '#FFFFFF', cuf: '#D40026', sp: 'MIDNIGHT', spc: '#D40026' },
    { pattern: 'solid', p: '#D40026', s: '#FFFFFF', a: '#111111', sh: '#D40026', sht: '#FFFFFF', so: '#D40026', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#D40026', cuf: '#FFFFFF', sp: 'MIDNIGHT', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#111827', s: '#D40026', a: '#D4AF37', sh: '#111827', sht: '#D40026', so: '#111827', sot: '#D40026', col: '#D4AF37', cs: 'crew', slv: '#111827', cuf: '#D40026', sp: 'MIDNIGHT', spc: '#FFFFFF' }
  ),
  val_esp: clubSet(
    'val_esp',
    { pattern: 'solid', p: '#FFFFFF', s: '#111111', a: '#F97316', sh: '#111111', sht: '#FFFFFF', so: '#FFFFFF', sot: '#111111', col: '#111111', cs: 'crew', slv: '#FFFFFF', cuf: '#111111', sp: 'TM', spc: '#111111' },
    { pattern: 'solid', p: '#111111', s: '#F97316', a: '#FFFFFF', sh: '#111111', sht: '#F97316', so: '#111111', sot: '#F97316', col: '#F97316', cs: 'v', slv: '#111111', cuf: '#F97316', sp: 'TM', spc: '#F97316' },
    { pattern: 'sash', p: '#F97316', s: '#111111', a: '#FFFFFF', sh: '#111111', sht: '#F97316', so: '#F97316', sot: '#111111', col: '#111111', cs: 'crew', slv: '#F97316', cuf: '#111111', sp: 'TM', spc: '#FFFFFF' }
  ),
  cel_esp: clubSet(
    'cel_esp',
    { pattern: 'solid', p: '#8AC3EE', s: '#FFFFFF', a: '#DC2626', sh: '#FFFFFF', sht: '#8AC3EE', so: '#8AC3EE', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#8AC3EE', cuf: '#FFFFFF' },
    { pattern: 'solid', p: '#0F172A', s: '#8AC3EE', a: '#FFFFFF', sh: '#0F172A', sht: '#8AC3EE', so: '#0F172A', sot: '#8AC3EE', col: '#8AC3EE', cs: 'v', slv: '#0F172A', cuf: '#8AC3EE' },
    { pattern: 'solid', p: '#7A1C33', s: '#8AC3EE', a: '#FFFFFF', sh: '#7A1C33', sht: '#8AC3EE', so: '#7A1C33', sot: '#8AC3EE', col: '#8AC3EE', cs: 'crew', slv: '#7A1C33', cuf: '#8AC3EE' }
  ),
  ray_esp: clubSet(
    'ray_esp',
    { pattern: 'sash', p: '#FFFFFF', s: '#E51B24', a: '#111111', sh: '#FFFFFF', sht: '#E51B24', so: '#FFFFFF', sot: '#E51B24', col: '#E51B24', cs: 'v', slv: '#FFFFFF', cuf: '#E51B24' },
    { pattern: 'sash', p: '#111111', s: '#E51B24', a: '#FFFFFF', sh: '#111111', sht: '#E51B24', so: '#111111', sot: '#E51B24', col: '#E51B24', cs: 'crew', slv: '#111111', cuf: '#E51B24' },
    { pattern: 'sash', p: '#E51B24', s: '#FFFFFF', a: '#111111', sh: '#E51B24', sht: '#FFFFFF', so: '#E51B24', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#E51B24', cuf: '#FFFFFF' }
  ),
  osa_esp: clubSet(
    'osa_esp',
    { pattern: 'solid', p: '#D91A21', s: '#0A1E40', a: '#D4AF37', sh: '#0A1E40', sht: '#D91A21', so: '#0A1E40', sot: '#D91A21', col: '#0A1E40', cs: 'crew', slv: '#D91A21', cuf: '#0A1E40' },
    { pattern: 'solid', p: '#FFFFFF', s: '#D91A21', a: '#0A1E40', sh: '#FFFFFF', sht: '#D91A21', so: '#FFFFFF', sot: '#D91A21', col: '#D91A21', cs: 'v', slv: '#FFFFFF', cuf: '#D91A21' },
    { pattern: 'solid', p: '#0A1E40', s: '#D4AF37', a: '#D91A21', sh: '#0A1E40', sht: '#D4AF37', so: '#0A1E40', sot: '#D4AF37', col: '#D4AF37', cs: 'crew', slv: '#0A1E40', cuf: '#D4AF37' }
  ),
  esp_esp: clubSet(
    'esp_esp',
    { pattern: 'vertical', p: '#007FC8', s: '#FFFFFF', a: '#D4AF37', sh: '#007FC8', sht: '#FFFFFF', so: '#FFFFFF', sot: '#007FC8', col: '#007FC8', cs: 'crew', slv: '#007FC8', cuf: '#FFFFFF' },
    { pattern: 'solid', p: '#DC2626', s: '#FFFFFF', a: '#007FC8', sh: '#DC2626', sht: '#FFFFFF', so: '#DC2626', sot: '#FFFFFF', col: '#FFFFFF', cs: 'v', slv: '#DC2626', cuf: '#FFFFFF' },
    { pattern: 'solid', p: '#111827', s: '#007FC8', a: '#FFFFFF', sh: '#111827', sht: '#007FC8', so: '#111827', sot: '#007FC8', col: '#007FC8', cs: 'crew', slv: '#111827', cuf: '#007FC8' }
  ),

  // ============================================================================
  // ITÁLIA - SERIE A 2026/27 (PRINCIPAIS + TODOS DA LIGA)
  // ============================================================================
  int_ita: clubSet(
    'int_ita',
    { pattern: 'vertical', p: '#010E80', s: '#111111', a: '#D4AF37', sh: '#111111', sht: '#010E80', so: '#111111', sot: '#010E80', col: '#111111', cs: 'crew', slv: '#111111', cuf: '#010E80', sp: 'BETSSON', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#F8FAFC', s: '#010E80', a: '#38BDF8', sh: '#F8FAFC', sht: '#010E80', so: '#010E80', sot: '#F8FAFC', col: '#010E80', cs: 'v', slv: '#F8FAFC', cuf: '#010E80', sp: 'BETSSON', spc: '#010E80' },
    { pattern: 'solid', p: '#FACC15', s: '#111111', a: '#010E80', sh: '#111111', sht: '#FACC15', so: '#FACC15', sot: '#111111', col: '#111111', cs: 'crew', slv: '#FACC15', cuf: '#111111', sp: 'BETSSON', spc: '#111111' }
  ),
  mil: clubSet(
    'mil',
    { pattern: 'vertical', p: '#FB090B', s: '#111111', a: '#FFFFFF', sh: '#FFFFFF', sht: '#FB090B', so: '#111111', sot: '#FB090B', col: '#111111', cs: 'polo', slv: '#111111', cuf: '#FB090B', sp: 'EMIRATES', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#FFFFFF', s: '#FB090B', a: '#111111', sh: '#FFFFFF', sht: '#FB090B', so: '#FFFFFF', sot: '#FB090B', col: '#FB090B', cs: 'crew', slv: '#FFFFFF', cuf: '#FB090B', sp: 'EMIRATES', spc: '#111111' },
    { pattern: 'solid', p: '#1E293B', s: '#FB090B', a: '#D4AF37', sh: '#1E293B', sht: '#FB090B', so: '#1E293B', sot: '#FB090B', col: '#D4AF37', cs: 'v', slv: '#1E293B', cuf: '#FB090B', sp: 'EMIRATES', spc: '#FFFFFF' }
  ),
  juv_ita: clubSet(
    'juv_ita',
    { pattern: 'vertical', p: '#111111', s: '#FFFFFF', a: '#D4AF37', sh: '#FFFFFF', sht: '#111111', so: '#FFFFFF', sot: '#111111', col: '#111111', cs: 'crew', slv: '#111111', cuf: '#D4AF37', sp: 'JEEP', spc: '#D4AF37' },
    { pattern: 'solid', p: '#111827', s: '#EC4899', a: '#FFFFFF', sh: '#111827', sht: '#EC4899', so: '#111827', sot: '#EC4899', col: '#EC4899', cs: 'v', slv: '#111827', cuf: '#EC4899', sp: 'JEEP', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#0F172A', s: '#D4AF37', a: '#FFFFFF', sh: '#0F172A', sht: '#D4AF37', so: '#0F172A', sot: '#D4AF37', col: '#D4AF37', cs: 'polo', slv: '#0F172A', cuf: '#D4AF37', sp: 'JEEP', spc: '#D4AF37' }
  ),
  nap: clubSet(
    'nap',
    { pattern: 'solid', p: '#12A0D7', s: '#FFFFFF', a: '#0F172A', sh: '#FFFFFF', sht: '#12A0D7', so: '#12A0D7', sot: '#FFFFFF', col: '#FFFFFF', cs: 'polo', slv: '#12A0D7', cuf: '#FFFFFF', sp: 'MSC', spc: '#FFFFFF' },
    { pattern: 'pinstripes', p: '#FFFFFF', s: '#12A0D7', a: '#0F172A', sh: '#12A0D7', sht: '#FFFFFF', so: '#FFFFFF', sot: '#12A0D7', col: '#12A0D7', cs: 'v', slv: '#FFFFFF', cuf: '#12A0D7', sp: 'MSC', spc: '#0F172A' },
    { pattern: 'solid', p: '#111827', s: '#12A0D7', a: '#FFFFFF', sh: '#111827', sht: '#12A0D7', so: '#111827', sot: '#12A0D7', col: '#12A0D7', cs: 'crew', slv: '#111827', cuf: '#12A0D7', sp: 'MSC', spc: '#FFFFFF' }
  ),
  ata: clubSet(
    'ata',
    { pattern: 'vertical', p: '#1E71B8', s: '#111111', a: '#FFFFFF', sh: '#111111', sht: '#1E71B8', so: '#111111', sot: '#1E71B8', col: '#111111', cs: 'crew', slv: '#111111', cuf: '#1E71B8', sp: 'LETE', spc: '#FFFFFF' },
    { pattern: 'chest_band', p: '#FFFFFF', s: '#1E71B8', a: '#111111', sh: '#FFFFFF', sht: '#1E71B8', so: '#FFFFFF', sot: '#1E71B8', col: '#1E71B8', cs: 'v', slv: '#FFFFFF', cuf: '#111111', sp: 'LETE', spc: '#1E71B8' },
    { pattern: 'solid', p: '#0F172A', s: '#38BDF8', a: '#FFFFFF', sh: '#0F172A', sht: '#38BDF8', so: '#0F172A', sot: '#38BDF8', col: '#38BDF8', cs: 'crew', slv: '#0F172A', cuf: '#38BDF8', sp: 'LETE', spc: '#FFFFFF' }
  ),
  rom: clubSet(
    'rom',
    { pattern: 'solid', p: '#8E1F2F', s: '#F0BC42', a: '#FFFFFF', sh: '#8E1F2F', sht: '#F0BC42', so: '#8E1F2F', sot: '#F0BC42', col: '#F0BC42', cs: 'crew', slv: '#8E1F2F', cuf: '#F0BC42', sp: 'RIYADH', spc: '#F0BC42' },
    { pattern: 'solid', p: '#FFFFFF', s: '#8E1F2F', a: '#F0BC42', sh: '#FFFFFF', sht: '#8E1F2F', so: '#FFFFFF', sot: '#8E1F2F', col: '#8E1F2F', cs: 'v', slv: '#FFFFFF', cuf: '#F0BC42', sp: 'RIYADH', spc: '#8E1F2F' },
    { pattern: 'solid', p: '#111827', s: '#F0BC42', a: '#8E1F2F', sh: '#111827', sht: '#F0BC42', so: '#111827', sot: '#F0BC42', col: '#F0BC42', cs: 'crew', slv: '#111827', cuf: '#F0BC42', sp: 'RIYADH', spc: '#FFFFFF' }
  ),
  laz: clubSet(
    'laz',
    { pattern: 'solid', p: '#87D8F7', s: '#FFFFFF', a: '#0F172A', sh: '#FFFFFF', sht: '#87D8F7', so: '#87D8F7', sot: '#FFFFFF', col: '#FFFFFF', cs: 'polo', slv: '#87D8F7', cuf: '#FFFFFF' },
    { pattern: 'solid', p: '#0F172A', s: '#87D8F7', a: '#FFFFFF', sh: '#0F172A', sht: '#87D8F7', so: '#0F172A', sot: '#87D8F7', col: '#87D8F7', cs: 'v', slv: '#0F172A', cuf: '#87D8F7' },
    { pattern: 'solid', p: '#FFFFFF', s: '#87D8F7', a: '#0F172A', sh: '#87D8F7', sht: '#FFFFFF', so: '#FFFFFF', sot: '#87D8F7', col: '#87D8F7', cs: 'crew', slv: '#FFFFFF', cuf: '#87D8F7' }
  ),
  fio: clubSet(
    'fio',
    { pattern: 'solid', p: '#482E92', s: '#FFFFFF', a: '#D4AF37', sh: '#482E92', sht: '#FFFFFF', so: '#482E92', sot: '#FFFFFF', col: '#FFFFFF', cs: 'polo', slv: '#482E92', cuf: '#FFFFFF', sp: 'MEDIACOM', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#FFFFFF', s: '#482E92', a: '#D4AF37', sh: '#FFFFFF', sht: '#482E92', so: '#FFFFFF', sot: '#482E92', col: '#482E92', cs: 'v', slv: '#FFFFFF', cuf: '#482E92', sp: 'MEDIACOM', spc: '#482E92' },
    { pattern: 'solid', p: '#111827', s: '#A855F7', a: '#FFFFFF', sh: '#111827', sht: '#A855F7', so: '#111827', sot: '#A855F7', col: '#A855F7', cs: 'crew', slv: '#111827', cuf: '#A855F7', sp: 'MEDIACOM', spc: '#FFFFFF' }
  ),
  bol_ita: clubSet(
    'bol_ita',
    { pattern: 'vertical', p: '#9F1F34', s: '#1A2F48', a: '#FFFFFF', sh: '#FFFFFF', sht: '#9F1F34', so: '#1A2F48', sot: '#9F1F34', col: '#1A2F48', cs: 'crew', slv: '#9F1F34', cuf: '#1A2F48' },
    { pattern: 'sash', p: '#FFFFFF', s: '#9F1F34', a: '#1A2F48', sh: '#1A2F48', sht: '#FFFFFF', so: '#FFFFFF', sot: '#9F1F34', col: '#9F1F34', cs: 'v', slv: '#FFFFFF', cuf: '#1A2F48' },
    { pattern: 'solid', p: '#111827', s: '#9F1F34', a: '#1A2F48', sh: '#111827', sht: '#9F1F34', so: '#111827', sot: '#9F1F34', col: '#9F1F34', cs: 'crew', slv: '#111827', cuf: '#9F1F34' }
  ),
  sam_ita2: clubSet(
    'sam_ita2',
    { pattern: 'chest_band', p: '#1D4ED8', s: '#FFFFFF', a: '#DC2626', sh: '#FFFFFF', sht: '#1D4ED8', so: '#1D4ED8', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#1D4ED8', cuf: '#FFFFFF' },
    { pattern: 'chest_band', p: '#FFFFFF', s: '#1D4ED8', a: '#DC2626', sh: '#1D4ED8', sht: '#FFFFFF', so: '#FFFFFF', sot: '#1D4ED8', col: '#1D4ED8', cs: 'v', slv: '#FFFFFF', cuf: '#1D4ED8' },
    { pattern: 'chest_band', p: '#111111', s: '#1D4ED8', a: '#FFFFFF', sh: '#111111', sht: '#1D4ED8', so: '#111111', sot: '#1D4ED8', col: '#1D4ED8', cs: 'crew', slv: '#111111', cuf: '#1D4ED8' }
  ),

  // ============================================================================
  // ALEMANHA - BUNDESLIGA 2026/27 (PRINCIPAIS + CLUBES DA LIGA)
  // ============================================================================
  bay: clubSet(
    'bay',
    { pattern: 'solid', p: '#DC052D', s: '#FFFFFF', a: '#0066B2', sh: '#DC052D', sht: '#FFFFFF', so: '#DC052D', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#DC052D', cuf: '#FFFFFF', sp: 'TELEKOM', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#0F172A', s: '#FFFFFF', a: '#DC052D', sh: '#0F172A', sht: '#FFFFFF', so: '#0F172A', sot: '#DC052D', col: '#FFFFFF', cs: 'v', slv: '#0F172A', cuf: '#DC052D', sp: 'TELEKOM', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#F8FAFC', s: '#DC052D', a: '#0F172A', sh: '#DC052D', sht: '#FFFFFF', so: '#F8FAFC', sot: '#DC052D', col: '#DC052D', cs: 'polo', slv: '#F8FAFC', cuf: '#DC052D', sp: 'TELEKOM', spc: '#DC052D' }
  ),
  bvb: clubSet(
    'bvb',
    { pattern: 'solid', p: '#FDE100', s: '#111111', a: '#FFFFFF', sh: '#111111', sht: '#FDE100', so: '#FDE100', sot: '#111111', col: '#111111', cs: 'crew', slv: '#FDE100', cuf: '#111111', sp: 'VODAFONE', spc: '#111111' },
    { pattern: 'solid', p: '#1E293B', s: '#FDE100', a: '#FFFFFF', sh: '#111111', sht: '#FDE100', so: '#1E293B', sot: '#FDE100', col: '#FDE100', cs: 'v', slv: '#1E293B', cuf: '#FDE100', sp: 'VODAFONE', spc: '#FDE100' },
    { pattern: 'solid', p: '#FFFFFF', s: '#111111', a: '#FDE100', sh: '#FFFFFF', sht: '#111111', so: '#FFFFFF', sot: '#111111', col: '#111111', cs: 'crew', slv: '#FFFFFF', cuf: '#FDE100', sp: 'VODAFONE', spc: '#111111' }
  ),
  lev: clubSet(
    'lev',
    { pattern: 'solid', p: '#111111', s: '#E32221', a: '#FFFFFF', sh: '#111111', sht: '#E32221', so: '#111111', sot: '#E32221', col: '#E32221', cs: 'crew', slv: '#111111', cuf: '#E32221', sp: 'BARMENIA', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#FFFFFF', s: '#E32221', a: '#111111', sh: '#FFFFFF', sht: '#E32221', so: '#FFFFFF', sot: '#E32221', col: '#E32221', cs: 'v', slv: '#FFFFFF', cuf: '#E32221', sp: 'BARMENIA', spc: '#E32221' },
    { pattern: 'sash', p: '#E32221', s: '#111111', a: '#FFFFFF', sh: '#111111', sht: '#E32221', so: '#E32221', sot: '#111111', col: '#111111', cs: 'crew', slv: '#E32221', cuf: '#111111', sp: 'BARMENIA', spc: '#FFFFFF' }
  ),
  rbl: clubSet(
    'rbl',
    { pattern: 'solid', p: '#FFFFFF', s: '#DD0741', a: '#001F47', sh: '#DD0741', sht: '#FFFFFF', so: '#FFFFFF', sot: '#DD0741', col: '#001F47', cs: 'crew', slv: '#FFFFFF', cuf: '#DD0741', sp: 'RED BULL', spc: '#DD0741' },
    { pattern: 'solid', p: '#001F47', s: '#DD0741', a: '#FFFFFF', sh: '#001F47', sht: '#DD0741', so: '#001F47', sot: '#DD0741', col: '#DD0741', cs: 'v', slv: '#001F47', cuf: '#DD0741', sp: 'RED BULL', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#DD0741', s: '#FFFFFF', a: '#001F47', sh: '#DD0741', sht: '#FFFFFF', so: '#DD0741', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#DD0741', cuf: '#FFFFFF', sp: 'RED BULL', spc: '#FFFFFF' }
  ),
  stu: clubSet(
    'stu',
    { pattern: 'chest_band', p: '#FFFFFF', s: '#E32219', a: '#111111', sh: '#FFFFFF', sht: '#E32219', so: '#FFFFFF', sot: '#E32219', col: '#E32219', cs: 'crew', slv: '#FFFFFF', cuf: '#E32219', sp: 'WINAMAX', spc: '#FFFFFF' },
    { pattern: 'chest_band', p: '#E32219', s: '#991B1B', a: '#FFFFFF', sh: '#E32219', sht: '#FFFFFF', so: '#E32219', sot: '#FFFFFF', col: '#FFFFFF', cs: 'v', slv: '#E32219', cuf: '#FFFFFF', sp: 'WINAMAX', spc: '#FFFFFF' },
    { pattern: 'chest_band', p: '#111827', s: '#E32219', a: '#FFFFFF', sh: '#111827', sht: '#E32219', so: '#111827', sot: '#E32219', col: '#E32219', cs: 'crew', slv: '#111827', cuf: '#E32219', sp: 'WINAMAX', spc: '#FFFFFF' }
  ),
  ein: clubSet(
    'ein',
    { pattern: 'vertical', p: '#111111', s: '#E1000F', a: '#FFFFFF', sh: '#111111', sht: '#E1000F', so: '#111111', sot: '#E1000F', col: '#FFFFFF', cs: 'crew', slv: '#111111', cuf: '#E1000F', sp: 'INDEED', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#FFFFFF', s: '#111111', a: '#E1000F', sh: '#111111', sht: '#FFFFFF', so: '#FFFFFF', sot: '#111111', col: '#111111', cs: 'v', slv: '#FFFFFF', cuf: '#E1000F', sp: 'INDEED', spc: '#111111' },
    { pattern: 'solid', p: '#E1000F', s: '#FFFFFF', a: '#111111', sh: '#111111', sht: '#E1000F', so: '#E1000F', sot: '#111111', col: '#111111', cs: 'crew', slv: '#E1000F', cuf: '#111111', sp: 'INDEED', spc: '#FFFFFF' }
  ),
  bmg: clubSet(
    'bmg',
    { pattern: 'solid', p: '#FFFFFF', s: '#111111', a: '#15803D', sh: '#FFFFFF', sht: '#111111', so: '#FFFFFF', sot: '#15803D', col: '#15803D', cs: 'crew', slv: '#FFFFFF', cuf: '#15803D' },
    { pattern: 'solid', p: '#15803D', s: '#FFFFFF', a: '#111111', sh: '#15803D', sht: '#FFFFFF', so: '#15803D', sot: '#FFFFFF', col: '#FFFFFF', cs: 'v', slv: '#15803D', cuf: '#FFFFFF' },
    { pattern: 'solid', p: '#111111', s: '#15803D', a: '#FFFFFF', sh: '#111111', sht: '#15803D', so: '#111111', sot: '#15803D', col: '#15803D', cs: 'crew', slv: '#111111', cuf: '#15803D' }
  ),
  wer_ger: clubSet(
    'wer_ger',
    { pattern: 'solid', p: '#1D9053', s: '#FFFFFF', a: '#0F172A', sh: '#FFFFFF', sht: '#1D9053', so: '#1D9053', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#1D9053', cuf: '#FFFFFF' },
    { pattern: 'solid', p: '#FFFFFF', s: '#1D9053', a: '#0F172A', sh: '#1D9053', sht: '#FFFFFF', so: '#FFFFFF', sot: '#1D9053', col: '#1D9053', cs: 'v', slv: '#FFFFFF', cuf: '#1D9053' },
    { pattern: 'solid', p: '#0F172A', s: '#1D9053', a: '#FFFFFF', sh: '#0F172A', sht: '#1D9053', so: '#0F172A', sot: '#1D9053', col: '#1D9053', cs: 'crew', slv: '#0F172A', cuf: '#1D9053' }
  ),
  s04: clubSet(
    's04',
    { pattern: 'solid', p: '#004D9D', s: '#FFFFFF', a: '#111111', sh: '#FFFFFF', sht: '#004D9D', so: '#004D9D', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#004D9D', cuf: '#FFFFFF' },
    { pattern: 'solid', p: '#FFFFFF', s: '#004D9D', a: '#111111', sh: '#004D9D', sht: '#FFFFFF', so: '#FFFFFF', sot: '#004D9D', col: '#004D9D', cs: 'v', slv: '#FFFFFF', cuf: '#004D9D' },
    { pattern: 'solid', p: '#111827', s: '#38BDF8', a: '#FFFFFF', sh: '#111827', sht: '#38BDF8', so: '#111827', sot: '#38BDF8', col: '#38BDF8', cs: 'crew', slv: '#111827', cuf: '#38BDF8' }
  ),

  // ============================================================================
  // FRANÇA - LIGUE 1 2026/27 (PRINCIPAIS CLUBES)
  // ============================================================================
  psg: clubSet(
    'psg',
    { pattern: 'center_stripe', p: '#004170', s: '#DA291C', a: '#FFFFFF', sh: '#004170', sht: '#FFFFFF', so: '#004170', sot: '#DA291C', col: '#004170', cs: 'v', slv: '#004170', cuf: '#FFFFFF', sp: 'QATAR', spc: '#FFFFFF' },
    { pattern: 'center_stripe', p: '#FFFFFF', s: '#DA291C', a: '#004170', sh: '#FFFFFF', sht: '#004170', so: '#FFFFFF', sot: '#004170', col: '#004170', cs: 'crew', slv: '#FFFFFF', cuf: '#004170', sp: 'QATAR', spc: '#004170' },
    { pattern: 'solid', p: '#111827', s: '#DA291C', a: '#FFFFFF', sh: '#111827', sht: '#DA291C', so: '#111827', sot: '#DA291C', col: '#DA291C', cs: 'crew', slv: '#111827', cuf: '#DA291C', sp: 'QATAR', spc: '#FFFFFF' }
  ),
  om: clubSet(
    'om',
    { pattern: 'solid', p: '#FFFFFF', s: '#009FE3', a: '#D4AF37', sh: '#FFFFFF', sht: '#009FE3', so: '#FFFFFF', sot: '#009FE3', col: '#009FE3', cs: 'polo', slv: '#FFFFFF', cuf: '#009FE3', sp: 'CMA CGM', spc: '#0F172A' },
    { pattern: 'solid', p: '#009FE3', s: '#FFFFFF', a: '#0F172A', sh: '#009FE3', sht: '#FFFFFF', so: '#009FE3', sot: '#FFFFFF', col: '#FFFFFF', cs: 'v', slv: '#009FE3', cuf: '#FFFFFF', sp: 'CMA CGM', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#0F172A', s: '#009FE3', a: '#D4AF37', sh: '#0F172A', sht: '#009FE3', so: '#0F172A', sot: '#009FE3', col: '#009FE3', cs: 'crew', slv: '#0F172A', cuf: '#009FE3', sp: 'CMA CGM', spc: '#FFFFFF' }
  ),
  mon: clubSet(
    'mon',
    { pattern: 'sash', p: '#E51B22', s: '#FFFFFF', a: '#D4AF37', sh: '#FFFFFF', sht: '#E51B22', so: '#FFFFFF', sot: '#E51B22', col: '#FFFFFF', cs: 'v', slv: '#FFFFFF', cuf: '#E51B22', sp: 'BANCOMAT', spc: '#111111' },
    { pattern: 'solid', p: '#111827', s: '#D4AF37', a: '#E51B22', sh: '#111827', sht: '#D4AF37', so: '#111827', sot: '#D4AF37', col: '#D4AF37', cs: 'crew', slv: '#111827', cuf: '#D4AF37', sp: 'BANCOMAT', spc: '#D4AF37' },
    { pattern: 'solid', p: '#F8FAFC', s: '#E51B22', a: '#D4AF37', sh: '#E51B22', sht: '#FFFFFF', so: '#F8FAFC', sot: '#E51B22', col: '#E51B22', cs: 'crew', slv: '#F8FAFC', cuf: '#E51B22', sp: 'BANCOMAT', spc: '#E51B22' }
  ),
  lil: clubSet(
    'lil',
    { pattern: 'solid', p: '#E01E13', s: '#1D2951', a: '#FFFFFF', sh: '#1D2951', sht: '#E01E13', so: '#1D2951', sot: '#E01E13', col: '#1D2951', cs: 'crew', slv: '#E01E13', cuf: '#1D2951', sp: 'BOULANGER', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#FFFFFF', s: '#E01E13', a: '#1D2951', sh: '#FFFFFF', sht: '#E01E13', so: '#FFFFFF', sot: '#E01E13', col: '#1D2951', cs: 'v', slv: '#FFFFFF', cuf: '#E01E13', sp: 'BOULANGER', spc: '#1D2951' },
    { pattern: 'solid', p: '#1D2951', s: '#E01E13', a: '#FFFFFF', sh: '#1D2951', sht: '#E01E13', so: '#1D2951', sot: '#E01E13', col: '#E01E13', cs: 'crew', slv: '#1D2951', cuf: '#E01E13', sp: 'BOULANGER', spc: '#FFFFFF' }
  ),
  lyo: clubSet(
    'lyo',
    { pattern: 'center_stripe', p: '#FFFFFF', s: '#14387F', a: '#DA291C', sh: '#FFFFFF', sht: '#14387F', so: '#FFFFFF', sot: '#14387F', col: '#14387F', cs: 'crew', slv: '#FFFFFF', cuf: '#DA291C', sp: 'EMIRATES', spc: '#DA291C' },
    { pattern: 'solid', p: '#14387F', s: '#DA291C', a: '#FFFFFF', sh: '#14387F', sht: '#FFFFFF', so: '#14387F', sot: '#DA291C', col: '#FFFFFF', cs: 'v', slv: '#14387F', cuf: '#DA291C', sp: 'EMIRATES', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#111827', s: '#D4AF37', a: '#FFFFFF', sh: '#111827', sht: '#D4AF37', so: '#111827', sot: '#D4AF37', col: '#D4AF37', cs: 'crew', slv: '#111827', cuf: '#D4AF37', sp: 'EMIRATES', spc: '#FFFFFF' }
  ),
  nic: clubSet(
    'nic',
    { pattern: 'vertical', p: '#D41B22', s: '#111111', a: '#FFFFFF', sh: '#111111', sht: '#D41B22', so: '#111111', sot: '#D41B22', col: '#111111', cs: 'crew', slv: '#111111', cuf: '#D41B22' },
    { pattern: 'solid', p: '#FFFFFF', s: '#D41B22', a: '#111111', sh: '#FFFFFF', sht: '#D41B22', so: '#FFFFFF', sot: '#D41B22', col: '#D41B22', cs: 'v', slv: '#FFFFFF', cuf: '#111111' },
    { pattern: 'solid', p: '#111111', s: '#D41B22', a: '#D4AF37', sh: '#111111', sht: '#D41B22', so: '#111111', sot: '#D41B22', col: '#D4AF37', cs: 'crew', slv: '#111111', cuf: '#D41B22' }
  ),
  len: clubSet(
    'len',
    { pattern: 'vertical', p: '#FACC15', s: '#DC2626', a: '#111111', sh: '#111111', sht: '#FACC15', so: '#DC2626', sot: '#FACC15', col: '#111111', cs: 'crew', slv: '#DC2626', cuf: '#FACC15' },
    { pattern: 'solid', p: '#111111', s: '#FACC15', a: '#DC2626', sh: '#111111', sht: '#FACC15', so: '#111111', sot: '#FACC15', col: '#FACC15', cs: 'v', slv: '#111111', cuf: '#FACC15' },
    { pattern: 'solid', p: '#FFFFFF', s: '#DC2626', a: '#FACC15', sh: '#FFFFFF', sht: '#DC2626', so: '#FFFFFF', sot: '#DC2626', col: '#DC2626', cs: 'crew', slv: '#FFFFFF', cuf: '#FACC15' }
  ),

  // ============================================================================
  // PORTUGAL & RESTO DA EUROPA (CHAMPIONS LEAGUE 2026/27)
  // ============================================================================
  ben: clubSet(
    'ben',
    { pattern: 'solid', p: '#E30613', s: '#FFFFFF', a: '#111111', sh: '#FFFFFF', sht: '#E30613', so: '#E30613', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#E30613', cuf: '#FFFFFF', sp: 'EMIRATES', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#111827', s: '#D4AF37', a: '#E30613', sh: '#111827', sht: '#D4AF37', so: '#111827', sot: '#D4AF37', col: '#D4AF37', cs: 'v', slv: '#111827', cuf: '#D4AF37', sp: 'EMIRATES', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#F8FAFC', s: '#E30613', a: '#D4AF37', sh: '#F8FAFC', sht: '#E30613', so: '#F8FAFC', sot: '#E30613', col: '#E30613', cs: 'crew', slv: '#F8FAFC', cuf: '#E30613', sp: 'EMIRATES', spc: '#E30613' }
  ),
  scp: clubSet(
    'scp',
    { pattern: 'hoops', p: '#008057', s: '#FFFFFF', a: '#111111', sh: '#111111', sht: '#008057', so: '#008057', sot: '#FFFFFF', col: '#FFFFFF', cs: 'polo', slv: '#008057', cuf: '#FFFFFF', sp: 'BETANO', spc: '#111111' },
    { pattern: 'solid', p: '#111827', s: '#008057', a: '#D4AF37', sh: '#111827', sht: '#008057', so: '#111827', sot: '#008057', col: '#008057', cs: 'v', slv: '#111827', cuf: '#008057', sp: 'BETANO', spc: '#FFFFFF' },
    { pattern: 'halves', p: '#008057', s: '#111111', a: '#D4AF37', sh: '#111111', sht: '#008057', so: '#111111', sot: '#008057', col: '#D4AF37', cs: 'crew', slv: '#111111', cuf: '#D4AF37', sp: 'BETANO', spc: '#FFFFFF' }
  ),
  fcp: clubSet(
    'fcp',
    { pattern: 'vertical', p: '#003893', s: '#FFFFFF', a: '#D4AF37', sh: '#003893', sht: '#FFFFFF', so: '#003893', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#003893', cuf: '#FFFFFF', sp: 'BETANO', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#F97316', s: '#003893', a: '#FFFFFF', sh: '#003893', sht: '#F97316', so: '#F97316', sot: '#003893', col: '#003893', cs: 'v', slv: '#F97316', cuf: '#003893', sp: 'BETANO', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#0F172A', s: '#38BDF8', a: '#FFFFFF', sh: '#0F172A', sht: '#38BDF8', so: '#0F172A', sot: '#38BDF8', col: '#38BDF8', cs: 'crew', slv: '#0F172A', cuf: '#38BDF8', sp: 'BETANO', spc: '#FFFFFF' }
  ),
  bra_por: clubSet(
    'bra_por',
    { pattern: 'sleeves', p: '#E30613', s: '#FFFFFF', a: '#D4AF37', sh: '#FFFFFF', sht: '#E30613', so: '#E30613', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#FFFFFF', cuf: '#E30613' },
    { pattern: 'solid', p: '#FFFFFF', s: '#E30613', a: '#111111', sh: '#E30613', sht: '#FFFFFF', so: '#FFFFFF', sot: '#E30613', col: '#E30613', cs: 'v', slv: '#FFFFFF', cuf: '#E30613' },
    { pattern: 'solid', p: '#111827', s: '#D4AF37', a: '#E30613', sh: '#111827', sht: '#D4AF37', so: '#111827', sot: '#D4AF37', col: '#D4AF37', cs: 'crew', slv: '#111827', cuf: '#D4AF37' }
  ),
  aja: clubSet(
    'aja',
    { pattern: 'center_stripe', p: '#FFFFFF', s: '#D2122E', a: '#111111', sh: '#FFFFFF', sht: '#D2122E', so: '#FFFFFF', sot: '#D2122E', col: '#FFFFFF', cs: 'crew', slv: '#FFFFFF', cuf: '#D2122E', sp: 'ZIGGO', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#0F172A', s: '#D2122E', a: '#FFFFFF', sh: '#0F172A', sht: '#D2122E', so: '#0F172A', sot: '#D2122E', col: '#D2122E', cs: 'v', slv: '#0F172A', cuf: '#D2122E', sp: 'ZIGGO', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#111111', s: '#FACC15', a: '#D2122E', sh: '#111111', sht: '#FACC15', so: '#111111', sot: '#FACC15', col: '#FACC15', cs: 'crew', slv: '#111111', cuf: '#FACC15', sp: 'ZIGGO', spc: '#FACC15' }
  ),
  psv: clubSet(
    'psv',
    { pattern: 'vertical', p: '#DC2626', s: '#FFFFFF', a: '#111111', sh: '#111111', sht: '#DC2626', so: '#FFFFFF', sot: '#DC2626', col: '#111111', cs: 'crew', slv: '#DC2626', cuf: '#111111', sp: 'BRAINPORT', spc: '#111111' },
    { pattern: 'solid', p: '#0F172A', s: '#38BDF8', a: '#FFFFFF', sh: '#0F172A', sht: '#38BDF8', so: '#0F172A', sot: '#38BDF8', col: '#38BDF8', cs: 'v', slv: '#0F172A', cuf: '#38BDF8', sp: 'BRAINPORT', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#FFFFFF', s: '#DC2626', a: '#111111', sh: '#FFFFFF', sht: '#DC2626', so: '#FFFFFF', sot: '#DC2626', col: '#DC2626', cs: 'crew', slv: '#FFFFFF', cuf: '#DC2626', sp: 'BRAINPORT', spc: '#DC2626' }
  ),
  fey: clubSet(
    'fey',
    { pattern: 'halves', p: '#E30613', s: '#FFFFFF', a: '#111111', sh: '#111111', sht: '#FFFFFF', so: '#111111', sot: '#E30613', col: '#111111', cs: 'crew', slv: '#FFFFFF', cuf: '#E30613', sp: 'MEDIAMARKT', spc: '#111111' },
    { pattern: 'solid', p: '#0F172A', s: '#0BB363', a: '#FFFFFF', sh: '#0F172A', sht: '#0BB363', so: '#0F172A', sot: '#0BB363', col: '#0BB363', cs: 'v', slv: '#0F172A', cuf: '#0BB363', sp: 'MEDIAMARKT', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#FFFFFF', s: '#0BB363', a: '#111111', sh: '#FFFFFF', sht: '#0BB363', so: '#FFFFFF', sot: '#0BB363', col: '#0BB363', cs: 'crew', slv: '#FFFFFF', cuf: '#0BB363', sp: 'MEDIAMARKT', spc: '#111111' }
  ),
  cbru: clubSet(
    'cbru',
    { pattern: 'vertical', p: '#0055A4', s: '#111111', a: '#FFFFFF', sh: '#111111', sht: '#0055A4', so: '#111111', sot: '#0055A4', col: '#111111', cs: 'crew', slv: '#111111', cuf: '#0055A4' },
    { pattern: 'solid', p: '#FFFFFF', s: '#0055A4', a: '#111111', sh: '#FFFFFF', sht: '#0055A4', so: '#FFFFFF', sot: '#0055A4', col: '#0055A4', cs: 'v', slv: '#FFFFFF', cuf: '#0055A4' },
    { pattern: 'solid', p: '#FACC15', s: '#111111', a: '#0055A4', sh: '#111111', sht: '#FACC15', so: '#FACC15', sot: '#111111', col: '#111111', cs: 'crew', slv: '#FACC15', cuf: '#111111' }
  ),
  cel_sco: clubSet(
    'cel_sco',
    { pattern: 'hoops', p: '#018749', s: '#FFFFFF', a: '#111111', sh: '#FFFFFF', sht: '#018749', so: '#FFFFFF', sot: '#018749', col: '#018749', cs: 'polo', slv: '#018749', cuf: '#FFFFFF', sp: 'DAFABET', spc: '#111111' },
    { pattern: 'solid', p: '#111111', s: '#018749', a: '#FFFFFF', sh: '#111111', sht: '#018749', so: '#111111', sot: '#018749', col: '#018749', cs: 'crew', slv: '#111111', cuf: '#018749', sp: 'DAFABET', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#FACC15', s: '#018749', a: '#111111', sh: '#018749', sht: '#FACC15', so: '#FACC15', sot: '#018749', col: '#018749', cs: 'v', slv: '#FACC15', cuf: '#018749', sp: 'DAFABET', spc: '#018749' }
  ),
  ran_sco: clubSet(
    'ran_sco',
    { pattern: 'solid', p: '#1B458F', s: '#FFFFFF', a: '#DC2626', sh: '#FFFFFF', sht: '#1B458F', so: '#111111', sot: '#DC2626', col: '#FFFFFF', cs: 'v', slv: '#1B458F', cuf: '#DC2626' },
    { pattern: 'solid', p: '#FFFFFF', s: '#1B458F', a: '#DC2626', sh: '#1B458F', sht: '#FFFFFF', so: '#FFFFFF', sot: '#1B458F', col: '#1B458F', cs: 'crew', slv: '#FFFFFF', cuf: '#DC2626' },
    { pattern: 'solid', p: '#111827', s: '#F97316', a: '#FFFFFF', sh: '#111827', sht: '#F97316', so: '#111827', sot: '#F97316', col: '#F97316', cs: 'crew', slv: '#111827', cuf: '#F97316' }
  ),
  gal_tur: clubSet(
    'gal_tur',
    { pattern: 'halves', p: '#A90432', s: '#FDB912', a: '#111111', sh: '#FFFFFF', sht: '#A90432', so: '#111111', sot: '#FDB912', col: '#A90432', cs: 'crew', slv: '#A90432', cuf: '#FDB912', sp: 'SIXT', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#FFFFFF', s: '#A90432', a: '#FDB912', sh: '#FFFFFF', sht: '#A90432', so: '#FFFFFF', sot: '#A90432', col: '#A90432', cs: 'v', slv: '#FFFFFF', cuf: '#FDB912', sp: 'SIXT', spc: '#A90432' },
    { pattern: 'solid', p: '#111111', s: '#FDB912', a: '#A90432', sh: '#111111', sht: '#FDB912', so: '#111111', sot: '#FDB912', col: '#FDB912', cs: 'crew', slv: '#111111', cuf: '#FDB912', sp: 'SIXT', spc: '#FDB912' }
  ),
  fen_tur: clubSet(
    'fen_tur',
    { pattern: 'vertical', p: '#FFED00', s: '#002D72', a: '#FFFFFF', sh: '#002D72', sht: '#FFED00', so: '#002D72', sot: '#FFED00', col: '#002D72', cs: 'crew', slv: '#002D72', cuf: '#FFED00', sp: 'OTOKOC', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#FFFFFF', s: '#002D72', a: '#FFED00', sh: '#FFFFFF', sht: '#002D72', so: '#FFFFFF', sot: '#002D72', col: '#002D72', cs: 'v', slv: '#FFFFFF', cuf: '#002D72', sp: 'OTOKOC', spc: '#002D72' },
    { pattern: 'solid', p: '#002D72', s: '#FFED00', a: '#FFFFFF', sh: '#002D72', sht: '#FFED00', so: '#002D72', sot: '#FFED00', col: '#FFED00', cs: 'crew', slv: '#002D72', cuf: '#FFED00', sp: 'OTOKOC', spc: '#FFED00' }
  ),
  bes_tur: clubSet(
    'bes_tur',
    { pattern: 'solid', p: '#FFFFFF', s: '#111111', a: '#DC2626', sh: '#111111', sht: '#FFFFFF', so: '#FFFFFF', sot: '#111111', col: '#111111', cs: 'v', slv: '#FFFFFF', cuf: '#111111', sp: 'BEKO', spc: '#111111' },
    { pattern: 'vertical', p: '#111111', s: '#FFFFFF', a: '#DC2626', sh: '#111111', sht: '#FFFFFF', so: '#111111', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#111111', cuf: '#FFFFFF', sp: 'BEKO', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#DC2626', s: '#111111', a: '#FFFFFF', sh: '#111111', sht: '#DC2626', so: '#DC2626', sot: '#111111', col: '#111111', cs: 'crew', slv: '#DC2626', cuf: '#111111', sp: 'BEKO', spc: '#FFFFFF' }
  ),
  oly_gre: clubSet(
    'oly_gre',
    { pattern: 'vertical', p: '#DF1621', s: '#FFFFFF', a: '#D4AF37', sh: '#DF1621', sht: '#FFFFFF', so: '#DF1621', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#DF1621', cuf: '#FFFFFF' },
    { pattern: 'solid', p: '#FFFFFF', s: '#DF1621', a: '#111111', sh: '#FFFFFF', sht: '#DF1621', so: '#FFFFFF', sot: '#DF1621', col: '#DF1621', cs: 'v', slv: '#FFFFFF', cuf: '#DF1621' },
    { pattern: 'solid', p: '#0F172A', s: '#DF1621', a: '#D4AF37', sh: '#0F172A', sht: '#DF1621', so: '#0F172A', sot: '#DF1621', col: '#D4AF37', cs: 'crew', slv: '#0F172A', cuf: '#DF1621' }
  ),

  // ============================================================================
  // CONMEBOL / LIBERTADORES 2026 (PRINCIPAIS GIGANTES SUL-AMERICANOS)
  // ============================================================================
  boc: clubSet(
    'boc',
    { pattern: 'chest_band', p: '#003DA5', s: '#F3B229', a: '#FFFFFF', sh: '#003DA5', sht: '#F3B229', so: '#003DA5', sot: '#F3B229', col: '#F3B229', cs: 'v', slv: '#003DA5', cuf: '#F3B229', sp: 'BETSSON', spc: '#003DA5' },
    { pattern: 'chest_band', p: '#FFFFFF', s: '#003DA5', a: '#F3B229', sh: '#FFFFFF', sht: '#003DA5', so: '#FFFFFF', sot: '#003DA5', col: '#003DA5', cs: 'crew', slv: '#FFFFFF', cuf: '#003DA5', sp: 'BETSSON', spc: '#F3B229' },
    { pattern: 'solid', p: '#0A1931', s: '#F3B229', a: '#FFFFFF', sh: '#0A1931', sht: '#F3B229', so: '#0A1931', sot: '#F3B229', col: '#F3B229', cs: 'crew', slv: '#0A1931', cuf: '#F3B229', sp: 'BETSSON', spc: '#F3B229' }
  ),
  riv: clubSet(
    'riv',
    { pattern: 'sash', p: '#FFFFFF', s: '#D91E2A', a: '#111111', sh: '#111111', sht: '#D91E2A', so: '#FFFFFF', sot: '#D91E2A', col: '#111111', cs: 'polo', slv: '#FFFFFF', cuf: '#D91E2A', sp: 'BETANO', spc: '#111111' },
    { pattern: 'vertical', p: '#D91E2A', s: '#FFFFFF', a: '#111111', sh: '#FFFFFF', sht: '#D91E2A', so: '#D91E2A', sot: '#FFFFFF', col: '#111111', cs: 'crew', slv: '#D91E2A', cuf: '#111111', sp: 'BETANO', spc: '#111111' },
    { pattern: 'sash', p: '#111111', s: '#D91E2A', a: '#FFFFFF', sh: '#111111', sht: '#D91E2A', so: '#111111', sot: '#D91E2A', col: '#D91E2A', cs: 'v', slv: '#111111', cuf: '#D91E2A', sp: 'BETANO', spc: '#FFFFFF' }
  ),
  rac_arg: clubSet(
    'rac_arg',
    { pattern: 'vertical', p: '#60A5FA', s: '#FFFFFF', a: '#0F172A', sh: '#FFFFFF', sht: '#60A5FA', so: '#FFFFFF', sot: '#60A5FA', col: '#0F172A', cs: 'crew', slv: '#60A5FA', cuf: '#0F172A', sp: 'BETSSON', spc: '#0F172A' },
    { pattern: 'solid', p: '#0F172A', s: '#60A5FA', a: '#FFFFFF', sh: '#0F172A', sht: '#60A5FA', so: '#0F172A', sot: '#60A5FA', col: '#60A5FA', cs: 'v', slv: '#0F172A', cuf: '#60A5FA', sp: 'BETSSON', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#FFFFFF', s: '#60A5FA', a: '#0F172A', sh: '#0F172A', sht: '#60A5FA', so: '#FFFFFF', sot: '#60A5FA', col: '#60A5FA', cs: 'crew', slv: '#FFFFFF', cuf: '#60A5FA', sp: 'BETSSON', spc: '#0F172A' }
  ),
  ind_arg: clubSet(
    'ind_arg',
    { pattern: 'solid', p: '#DC2626', s: '#FFFFFF', a: '#0F172A', sh: '#0F172A', sht: '#FFFFFF', so: '#DC2626', sot: '#FFFFFF', col: '#FFFFFF', cs: 'polo', slv: '#DC2626', cuf: '#FFFFFF', sp: 'SPORTSBET', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#FFFFFF', s: '#DC2626', a: '#0F172A', sh: '#FFFFFF', sht: '#DC2626', so: '#FFFFFF', sot: '#DC2626', col: '#DC2626', cs: 'v', slv: '#FFFFFF', cuf: '#DC2626', sp: 'SPORTSBET', spc: '#DC2626' },
    { pattern: 'solid', p: '#0F172A', s: '#DC2626', a: '#FFFFFF', sh: '#0F172A', sht: '#DC2626', so: '#0F172A', sot: '#DC2626', col: '#DC2626', cs: 'crew', slv: '#0F172A', cuf: '#DC2626', sp: 'SPORTSBET', spc: '#FFFFFF' }
  ),
  slo_arg: clubSet(
    'slo_arg',
    { pattern: 'vertical', p: '#1D4ED8', s: '#DC2626', a: '#FFFFFF', sh: '#1E3A8A', sht: '#DC2626', so: '#1E3A8A', sot: '#DC2626', col: '#FFFFFF', cs: 'crew', slv: '#1D4ED8', cuf: '#DC2626' },
    { pattern: 'solid', p: '#FFFFFF', s: '#1D4ED8', a: '#DC2626', sh: '#FFFFFF', sht: '#1D4ED8', so: '#FFFFFF', sot: '#DC2626', col: '#1D4ED8', cs: 'v', slv: '#FFFFFF', cuf: '#DC2626' },
    { pattern: 'solid', p: '#111827', s: '#DC2626', a: '#1D4ED8', sh: '#111827', sht: '#DC2626', so: '#111827', sot: '#DC2626', col: '#DC2626', cs: 'crew', slv: '#111827', cuf: '#DC2626' }
  ),
  est_arg: clubSet(
    'est_arg',
    { pattern: 'vertical', p: '#DC2626', s: '#FFFFFF', a: '#111111', sh: '#111111', sht: '#DC2626', so: '#111111', sot: '#FFFFFF', col: '#111111', cs: 'crew', slv: '#DC2626', cuf: '#FFFFFF' },
    { pattern: 'solid', p: '#FFFFFF', s: '#DC2626', a: '#111111', sh: '#FFFFFF', sht: '#DC2626', so: '#FFFFFF', sot: '#DC2626', col: '#DC2626', cs: 'v', slv: '#FFFFFF', cuf: '#DC2626' },
    { pattern: 'solid', p: '#111111', s: '#DC2626', a: '#D4AF37', sh: '#111111', sht: '#DC2626', so: '#111111', sot: '#DC2626', col: '#D4AF37', cs: 'crew', slv: '#111111', cuf: '#DC2626' }
  ),
  vel_arg: clubSet(
    'vel_arg',
    { pattern: 'chevron', p: '#FFFFFF', s: '#1D4ED8', a: '#0F172A', sh: '#FFFFFF', sht: '#1D4ED8', so: '#FFFFFF', sot: '#1D4ED8', col: '#1D4ED8', cs: 'v', slv: '#FFFFFF', cuf: '#1D4ED8', sp: 'SAPHIRUS', spc: '#1D4ED8' },
    { pattern: 'chevron', p: '#0F172A', s: '#FFFFFF', a: '#1D4ED8', sh: '#0F172A', sht: '#FFFFFF', so: '#0F172A', sot: '#FFFFFF', col: '#FFFFFF', cs: 'v', slv: '#0F172A', cuf: '#FFFFFF', sp: 'SAPHIRUS', spc: '#FFFFFF' },
    { pattern: 'tricolor_vertical', p: '#FFFFFF', s: '#15803D', a: '#DC2626', sh: '#15803D', sht: '#FFFFFF', so: '#FFFFFF', sot: '#DC2626', col: '#15803D', cs: 'crew', slv: '#FFFFFF', cuf: '#DC2626', sp: 'SAPHIRUS', spc: '#111111' }
  ),
  tal_arg: clubSet(
    'tal_arg',
    { pattern: 'vertical', p: '#1E3A8A', s: '#FFFFFF', a: '#0F172A', sh: '#1E3A8A', sht: '#FFFFFF', so: '#1E3A8A', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#1E3A8A', cuf: '#FFFFFF' },
    { pattern: 'solid', p: '#0F172A', s: '#38BDF8', a: '#FFFFFF', sh: '#0F172A', sht: '#38BDF8', so: '#0F172A', sot: '#38BDF8', col: '#38BDF8', cs: 'v', slv: '#0F172A', cuf: '#38BDF8' },
    { pattern: 'solid', p: '#FFFFFF', s: '#1E3A8A', a: '#FACC15', sh: '#1E3A8A', sht: '#FFFFFF', so: '#FFFFFF', sot: '#1E3A8A', col: '#1E3A8A', cs: 'crew', slv: '#FFFFFF', cuf: '#1E3A8A' }
  ),
  ros_arg: clubSet(
    'ros_arg',
    { pattern: 'vertical', p: '#FACC15', s: '#1D4ED8', a: '#FFFFFF', sh: '#1D4ED8', sht: '#FACC15', so: '#1D4ED8', sot: '#FACC15', col: '#1D4ED8', cs: 'crew', slv: '#1D4ED8', cuf: '#FACC15' },
    { pattern: 'solid', p: '#FFFFFF', s: '#1D4ED8', a: '#FACC15', sh: '#FFFFFF', sht: '#1D4ED8', so: '#FFFFFF', sot: '#1D4ED8', col: '#1D4ED8', cs: 'v', slv: '#FFFFFF', cuf: '#FACC15' },
    { pattern: 'solid', p: '#0F172A', s: '#FACC15', a: '#1D4ED8', sh: '#0F172A', sht: '#FACC15', so: '#0F172A', sot: '#FACC15', col: '#FACC15', cs: 'crew', slv: '#0F172A', cuf: '#FACC15' }
  ),
  nob_arg: clubSet(
    'nob_arg',
    { pattern: 'halves', p: '#DC2626', s: '#111111', a: '#FFFFFF', sh: '#111111', sht: '#DC2626', so: '#111111', sot: '#DC2626', col: '#111111', cs: 'crew', slv: '#111111', cuf: '#DC2626' },
    { pattern: 'solid', p: '#FFFFFF', s: '#DC2626', a: '#111111', sh: '#FFFFFF', sht: '#DC2626', so: '#FFFFFF', sot: '#111111', col: '#DC2626', cs: 'v', slv: '#FFFFFF', cuf: '#111111' },
    { pattern: 'solid', p: '#111111', s: '#DC2626', a: '#FFFFFF', sh: '#111111', sht: '#DC2626', so: '#111111', sot: '#DC2626', col: '#DC2626', cs: 'crew', slv: '#111111', cuf: '#DC2626' }
  ),
  arg_jrs: clubSet(
    'arg_jrs',
    { pattern: 'sash', p: '#DC2626', s: '#FFFFFF', a: '#111111', sh: '#DC2626', sht: '#FFFFFF', so: '#DC2626', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#DC2626', cuf: '#FFFFFF' },
    { pattern: 'sash', p: '#FFFFFF', s: '#DC2626', a: '#111111', sh: '#FFFFFF', sht: '#DC2626', so: '#FFFFFF', sot: '#DC2626', col: '#DC2626', cs: 'v', slv: '#FFFFFF', cuf: '#DC2626' },
    { pattern: 'solid', p: '#111827', s: '#DC2626', a: '#FFFFFF', sh: '#111827', sht: '#DC2626', so: '#111827', sot: '#DC2626', col: '#DC2626', cs: 'crew', slv: '#111827', cuf: '#DC2626' }
  ),
  pen_uru: clubSet(
    'pen_uru',
    { pattern: 'vertical', p: '#FACC15', s: '#111111', a: '#FFFFFF', sh: '#111111', sht: '#FACC15', so: '#111111', sot: '#FACC15', col: '#111111', cs: 'crew', slv: '#111111', cuf: '#FACC15', sp: 'ANTEL', spc: '#FFFFFF' },
    { pattern: 'pinstripes', p: '#FACC15', s: '#111111', a: '#FFFFFF', sh: '#FACC15', sht: '#111111', so: '#FACC15', sot: '#111111', col: '#111111', cs: 'v', slv: '#FACC15', cuf: '#111111', sp: 'ANTEL', spc: '#111111' },
    { pattern: 'solid', p: '#111111', s: '#FACC15', a: '#FFFFFF', sh: '#111111', sht: '#FACC15', so: '#111111', sot: '#FACC15', col: '#FACC15', cs: 'crew', slv: '#111111', cuf: '#FACC15', sp: 'ANTEL', spc: '#FACC15' }
  ),
  nac_uru: clubSet(
    'nac_uru',
    { pattern: 'solid', p: '#FFFFFF', s: '#1D4ED8', a: '#DC2626', sh: '#1D4ED8', sht: '#FFFFFF', so: '#1D4ED8', sot: '#DC2626', col: '#1D4ED8', cs: 'polo', slv: '#FFFFFF', cuf: '#DC2626', sp: 'ANTEL', spc: '#1D4ED8' },
    { pattern: 'solid', p: '#1D4ED8', s: '#FFFFFF', a: '#DC2626', sh: '#FFFFFF', sht: '#1D4ED8', so: '#1D4ED8', sot: '#FFFFFF', col: '#FFFFFF', cs: 'v', slv: '#1D4ED8', cuf: '#DC2626', sp: 'ANTEL', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#DC2626', s: '#FFFFFF', a: '#1D4ED8', sh: '#1D4ED8', sht: '#FFFFFF', so: '#DC2626', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#DC2626', cuf: '#1D4ED8', sp: 'ANTEL', spc: '#FFFFFF' }
  ),
  atn_col: clubSet(
    'atn_col',
    { pattern: 'vertical', p: '#15803D', s: '#FFFFFF', a: '#111111', sh: '#15803D', sht: '#FFFFFF', so: '#15803D', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#15803D', cuf: '#FFFFFF', sp: 'BETSSON', spc: '#111111' },
    { pattern: 'solid', p: '#111827', s: '#15803D', a: '#FFFFFF', sh: '#111827', sht: '#15803D', so: '#111827', sot: '#15803D', col: '#15803D', cs: 'v', slv: '#111827', cuf: '#15803D', sp: 'BETSSON', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#FFFFFF', s: '#15803D', a: '#111111', sh: '#FFFFFF', sht: '#15803D', so: '#FFFFFF', sot: '#15803D', col: '#15803D', cs: 'crew', slv: '#FFFFFF', cuf: '#15803D', sp: 'BETSSON', spc: '#15803D' }
  ),
  mil_col: clubSet(
    'mil_col',
    { pattern: 'solid', p: '#1D4ED8', s: '#FFFFFF', a: '#D4AF37', sh: '#FFFFFF', sht: '#1D4ED8', so: '#1D4ED8', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#1D4ED8', cuf: '#FFFFFF', sp: 'ANDINA', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#FFFFFF', s: '#1D4ED8', a: '#D4AF37', sh: '#1D4ED8', sht: '#FFFFFF', so: '#FFFFFF', sot: '#1D4ED8', col: '#1D4ED8', cs: 'v', slv: '#FFFFFF', cuf: '#1D4ED8', sp: 'ANDINA', spc: '#1D4ED8' },
    { pattern: 'solid', p: '#0F172A', s: '#D4AF37', a: '#1D4ED8', sh: '#0F172A', sht: '#D4AF37', so: '#0F172A', sot: '#D4AF37', col: '#D4AF37', cs: 'crew', slv: '#0F172A', cuf: '#D4AF37', sp: 'ANDINA', spc: '#D4AF37' }
  ),
  ame_col: clubSet(
    'ame_col',
    { pattern: 'solid', p: '#DC2626', s: '#FFFFFF', a: '#111111', sh: '#DC2626', sht: '#FFFFFF', so: '#DC2626', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#DC2626', cuf: '#FFFFFF' },
    { pattern: 'solid', p: '#FFFFFF', s: '#DC2626', a: '#111111', sh: '#FFFFFF', sht: '#DC2626', so: '#FFFFFF', sot: '#DC2626', col: '#DC2626', cs: 'v', slv: '#FFFFFF', cuf: '#DC2626' },
    { pattern: 'solid', p: '#111111', s: '#DC2626', a: '#D4AF37', sh: '#111111', sht: '#DC2626', so: '#111111', sot: '#DC2626', col: '#DC2626', cs: 'crew', slv: '#111111', cuf: '#DC2626' }
  ),
  jun_col: clubSet(
    'jun_col',
    { pattern: 'vertical', p: '#DC2626', s: '#FFFFFF', a: '#1D4ED8', sh: '#1D4ED8', sht: '#FFFFFF', so: '#FFFFFF', sot: '#DC2626', col: '#1D4ED8', cs: 'crew', slv: '#DC2626', cuf: '#1D4ED8' },
    { pattern: 'solid', p: '#1D4ED8', s: '#FFFFFF', a: '#DC2626', sh: '#1D4ED8', sht: '#FFFFFF', so: '#1D4ED8', sot: '#FFFFFF', col: '#FFFFFF', cs: 'v', slv: '#1D4ED8', cuf: '#DC2626' },
    { pattern: 'solid', p: '#FFFFFF', s: '#DC2626', a: '#1D4ED8', sh: '#FFFFFF', sht: '#1D4ED8', so: '#FFFFFF', sot: '#DC2626', col: '#DC2626', cs: 'crew', slv: '#FFFFFF', cuf: '#1D4ED8' }
  ),
  col_chi: clubSet(
    'col_chi',
    { pattern: 'solid', p: '#FFFFFF', s: '#111111', a: '#D4AF37', sh: '#111111', sht: '#FFFFFF', so: '#FFFFFF', sot: '#111111', col: '#111111', cs: 'polo', slv: '#FFFFFF', cuf: '#111111', sp: 'JUGABET', spc: '#111111' },
    { pattern: 'solid', p: '#111111', s: '#FFFFFF', a: '#DC2626', sh: '#111111', sht: '#FFFFFF', so: '#111111', sot: '#FFFFFF', col: '#FFFFFF', cs: 'v', slv: '#111111', cuf: '#DC2626', sp: 'JUGABET', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#DC2626', s: '#FFFFFF', a: '#111111', sh: '#111111', sht: '#DC2626', so: '#DC2626', sot: '#111111', col: '#111111', cs: 'crew', slv: '#DC2626', cuf: '#111111', sp: 'JUGABET', spc: '#FFFFFF' }
  ),
  uch_chi: clubSet(
    'uch_chi',
    { pattern: 'solid', p: '#1D4ED8', s: '#FFFFFF', a: '#DC2626', sh: '#1D4ED8', sht: '#FFFFFF', so: '#1D4ED8', sot: '#DC2626', col: '#FFFFFF', cs: 'crew', slv: '#1D4ED8', cuf: '#DC2626', sp: 'JUGABET', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#FFFFFF', s: '#1D4ED8', a: '#DC2626', sh: '#FFFFFF', sht: '#1D4ED8', so: '#FFFFFF', sot: '#1D4ED8', col: '#1D4ED8', cs: 'v', slv: '#FFFFFF', cuf: '#DC2626', sp: 'JUGABET', spc: '#1D4ED8' },
    { pattern: 'solid', p: '#DC2626', s: '#FFFFFF', a: '#1D4ED8', sh: '#1D4ED8', sht: '#FFFFFF', so: '#DC2626', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#DC2626', cuf: '#1D4ED8', sp: 'JUGABET', spc: '#FFFFFF' }
  ),
  uca_chi: clubSet(
    'uca_chi',
    { pattern: 'chest_band', p: '#FFFFFF', s: '#1D4ED8', a: '#D4AF37', sh: '#1D4ED8', sht: '#FFFFFF', so: '#FFFFFF', sot: '#1D4ED8', col: '#1D4ED8', cs: 'crew', slv: '#FFFFFF', cuf: '#1D4ED8', sp: 'BICE', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#1D4ED8', s: '#FFFFFF', a: '#D4AF37', sh: '#1D4ED8', sht: '#FFFFFF', so: '#1D4ED8', sot: '#FFFFFF', col: '#FFFFFF', cs: 'v', slv: '#1D4ED8', cuf: '#FFFFFF', sp: 'BICE', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#111827', s: '#38BDF8', a: '#FFFFFF', sh: '#111827', sht: '#38BDF8', so: '#111827', sot: '#38BDF8', col: '#38BDF8', cs: 'crew', slv: '#111827', cuf: '#38BDF8', sp: 'BICE', spc: '#FFFFFF' }
  ),
  idv_ecu: clubSet(
    'idv_ecu',
    { pattern: 'vertical', p: '#1E3A8A', s: '#111111', a: '#EC4899', sh: '#111111', sht: '#EC4899', so: '#111111', sot: '#EC4899', col: '#EC4899', cs: 'crew', slv: '#111111', cuf: '#EC4899', sp: 'BANCO', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#EC4899', s: '#111111', a: '#FFFFFF', sh: '#111111', sht: '#EC4899', so: '#EC4899', sot: '#111111', col: '#111111', cs: 'v', slv: '#EC4899', cuf: '#111111', sp: 'BANCO', spc: '#111111' },
    { pattern: 'solid', p: '#FFFFFF', s: '#1E3A8A', a: '#EC4899', sh: '#FFFFFF', sht: '#1E3A8A', so: '#FFFFFF', sot: '#EC4899', col: '#1E3A8A', cs: 'crew', slv: '#FFFFFF', cuf: '#EC4899', sp: 'BANCO', spc: '#1E3A8A' }
  ),
  ldu_ecu: clubSet(
    'ldu_ecu',
    { pattern: 'solid', p: '#FFFFFF', s: '#1D4ED8', a: '#DC2626', sh: '#FFFFFF', sht: '#1D4ED8', so: '#FFFFFF', sot: '#DC2626', col: '#1D4ED8', cs: 'polo', slv: '#FFFFFF', cuf: '#DC2626', sp: 'PICHINCHA', spc: '#1D4ED8' },
    { pattern: 'pinstripes', p: '#0F172A', s: '#38BDF8', a: '#FFFFFF', sh: '#0F172A', sht: '#38BDF8', so: '#0F172A', sot: '#38BDF8', col: '#38BDF8', cs: 'v', slv: '#0F172A', cuf: '#38BDF8', sp: 'PICHINCHA', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#DC2626', s: '#FFFFFF', a: '#0F172A', sh: '#DC2626', sht: '#FFFFFF', so: '#DC2626', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#DC2626', cuf: '#FFFFFF', sp: 'PICHINCHA', spc: '#FFFFFF' }
  ),
  bsc_ecu: clubSet(
    'bsc_ecu',
    { pattern: 'solid', p: '#FACC15', s: '#111111', a: '#DC2626', sh: '#111111', sht: '#FACC15', so: '#111111', sot: '#FACC15', col: '#111111', cs: 'crew', slv: '#FACC15', cuf: '#DC2626', sp: 'PILSENER', spc: '#111111' },
    { pattern: 'solid', p: '#111111', s: '#FACC15', a: '#DC2626', sh: '#111111', sht: '#FACC15', so: '#111111', sot: '#FACC15', col: '#FACC15', cs: 'v', slv: '#111111', cuf: '#FACC15', sp: 'PILSENER', spc: '#FACC15' },
    { pattern: 'solid', p: '#FFFFFF', s: '#FACC15', a: '#111111', sh: '#FFFFFF', sht: '#111111', so: '#FFFFFF', sot: '#FACC15', col: '#111111', cs: 'crew', slv: '#FFFFFF', cuf: '#FACC15', sp: 'PILSENER', spc: '#111111' }
  ),
  oli_par: clubSet(
    'oli_par',
    { pattern: 'chest_band', p: '#FFFFFF', s: '#111111', a: '#D4AF37', sh: '#FFFFFF', sht: '#111111', so: '#FFFFFF', sot: '#111111', col: '#111111', cs: 'polo', slv: '#FFFFFF', cuf: '#111111', sp: 'TIGO', spc: '#FFFFFF' },
    { pattern: 'chest_band', p: '#111111', s: '#FFFFFF', a: '#D4AF37', sh: '#111111', sht: '#FFFFFF', so: '#111111', sot: '#FFFFFF', col: '#FFFFFF', cs: 'v', slv: '#111111', cuf: '#FFFFFF', sp: 'TIGO', spc: '#111111' },
    { pattern: 'solid', p: '#7A1C33', s: '#D4AF37', a: '#FFFFFF', sh: '#7A1C33', sht: '#D4AF37', so: '#7A1C33', sot: '#D4AF37', col: '#D4AF37', cs: 'crew', slv: '#7A1C33', cuf: '#D4AF37', sp: 'TIGO', spc: '#FFFFFF' }
  ),
  cer_par: clubSet(
    'cer_par',
    { pattern: 'vertical', p: '#DC2626', s: '#1D4ED8', a: '#FFFFFF', sh: '#1D4ED8', sht: '#FFFFFF', so: '#1D4ED8', sot: '#DC2626', col: '#FFFFFF', cs: 'crew', slv: '#1D4ED8', cuf: '#DC2626', sp: 'UENO', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#FFFFFF', s: '#1D4ED8', a: '#DC2626', sh: '#FFFFFF', sht: '#1D4ED8', so: '#FFFFFF', sot: '#DC2626', col: '#1D4ED8', cs: 'v', slv: '#FFFFFF', cuf: '#DC2626', sp: 'UENO', spc: '#1D4ED8' },
    { pattern: 'solid', p: '#0F172A', s: '#DC2626', a: '#1D4ED8', sh: '#0F172A', sht: '#DC2626', so: '#0F172A', sot: '#DC2626', col: '#DC2626', cs: 'crew', slv: '#0F172A', cuf: '#DC2626', sp: 'UENO', spc: '#FFFFFF' }
  ),
  lib_par: clubSet(
    'lib_par',
    { pattern: 'vertical', p: '#111111', s: '#FFFFFF', a: '#D4AF37', sh: '#111111', sht: '#FFFFFF', so: '#111111', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#111111', cuf: '#FFFFFF' },
    { pattern: 'solid', p: '#FFFFFF', s: '#111111', a: '#D4AF37', sh: '#FFFFFF', sht: '#111111', so: '#FFFFFF', sot: '#111111', col: '#111111', cs: 'v', slv: '#FFFFFF', cuf: '#111111' },
    { pattern: 'solid', p: '#1E293B', s: '#D4AF37', a: '#FFFFFF', sh: '#1E293B', sht: '#D4AF37', so: '#1E293B', sot: '#D4AF37', col: '#D4AF37', cs: 'crew', slv: '#1E293B', cuf: '#D4AF37' }
  ),
  uni_per: clubSet(
    'uni_per',
    { pattern: 'solid', p: '#FEF3C7', s: '#7F1D1D', a: '#111111', sh: '#FEF3C7', sht: '#7F1D1D', so: '#111111', sot: '#7F1D1D', col: '#7F1D1D', cs: 'polo', slv: '#FEF3C7', cuf: '#7F1D1D' },
    { pattern: 'solid', p: '#7F1D1D', s: '#FEF3C7', a: '#111111', sh: '#7F1D1D', sht: '#FEF3C7', so: '#7F1D1D', sot: '#FEF3C7', col: '#FEF3C7', cs: 'v', slv: '#7F1D1D', cuf: '#FEF3C7' },
    { pattern: 'solid', p: '#111111', s: '#FEF3C7', a: '#7F1D1D', sh: '#111111', sht: '#FEF3C7', so: '#111111', sot: '#FEF3C7', col: '#FEF3C7', cs: 'crew', slv: '#111111', cuf: '#7F1D1D' }
  ),
  cri_per: clubSet(
    'cri_per',
    { pattern: 'solid', p: '#38BDF8', s: '#FFFFFF', a: '#0F172A', sh: '#FFFFFF', sht: '#38BDF8', so: '#38BDF8', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#38BDF8', cuf: '#FFFFFF' },
    { pattern: 'solid', p: '#0F172A', s: '#38BDF8', a: '#FFFFFF', sh: '#0F172A', sht: '#38BDF8', so: '#0F172A', sot: '#38BDF8', col: '#38BDF8', cs: 'v', slv: '#0F172A', cuf: '#38BDF8' },
    { pattern: 'solid', p: '#FFFFFF', s: '#38BDF8', a: '#0F172A', sh: '#38BDF8', sht: '#FFFFFF', so: '#FFFFFF', sot: '#38BDF8', col: '#38BDF8', cs: 'crew', slv: '#FFFFFF', cuf: '#38BDF8' }
  ),
  ali_per: clubSet(
    'ali_per',
    { pattern: 'vertical', p: '#1E3A8A', s: '#FFFFFF', a: '#D4AF37', sh: '#1E3A8A', sht: '#FFFFFF', so: '#1E3A8A', sot: '#FFFFFF', col: '#FFFFFF', cs: 'polo', slv: '#1E3A8A', cuf: '#FFFFFF' },
    { pattern: 'solid', p: '#0F172A', s: '#D4AF37', a: '#FFFFFF', sh: '#0F172A', sht: '#D4AF37', so: '#0F172A', sot: '#D4AF37', col: '#D4AF37', cs: 'v', slv: '#0F172A', cuf: '#D4AF37' },
    { pattern: 'solid', p: '#7C3AED', s: '#FFFFFF', a: '#D4AF37', sh: '#7C3AED', sht: '#FFFFFF', so: '#7C3AED', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#7C3AED', cuf: '#FFFFFF' }
  ),
  bol_bol: clubSet(
    'bol_bol',
    { pattern: 'solid', p: '#38BDF8', s: '#FFFFFF', a: '#0F172A', sh: '#FFFFFF', sht: '#38BDF8', so: '#38BDF8', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#38BDF8', cuf: '#FFFFFF' },
    { pattern: 'solid', p: '#0F172A', s: '#38BDF8', a: '#FFFFFF', sh: '#0F172A', sht: '#38BDF8', so: '#0F172A', sot: '#38BDF8', col: '#38BDF8', cs: 'v', slv: '#0F172A', cuf: '#38BDF8' },
    { pattern: 'solid', p: '#FFFFFF', s: '#38BDF8', a: '#0F172A', sh: '#38BDF8', sht: '#FFFFFF', so: '#FFFFFF', sot: '#38BDF8', col: '#38BDF8', cs: 'crew', slv: '#FFFFFF', cuf: '#38BDF8' }
  ),
  str_bol: clubSet(
    'str_bol',
    { pattern: 'vertical', p: '#FACC15', s: '#111111', a: '#FFFFFF', sh: '#111111', sht: '#FACC15', so: '#111111', sot: '#FACC15', col: '#111111', cs: 'crew', slv: '#111111', cuf: '#FACC15' },
    { pattern: 'solid', p: '#FFFFFF', s: '#FACC15', a: '#111111', sh: '#111111', sht: '#FACC15', so: '#FFFFFF', sot: '#111111', col: '#111111', cs: 'v', slv: '#FFFFFF', cuf: '#FACC15' },
    { pattern: 'solid', p: '#111111', s: '#FACC15', a: '#FFFFFF', sh: '#111111', sht: '#FACC15', so: '#111111', sot: '#FACC15', col: '#FACC15', cs: 'crew', slv: '#111111', cuf: '#FACC15' }
  ),
  alw_bol: clubSet(
    'alw_bol',
    { pattern: 'sash', p: '#FFFFFF', s: '#DC2626', a: '#111111', sh: '#FFFFFF', sht: '#DC2626', so: '#FFFFFF', sot: '#DC2626', col: '#DC2626', cs: 'v', slv: '#FFFFFF', cuf: '#DC2626' },
    { pattern: 'sash', p: '#DC2626', s: '#FFFFFF', a: '#111111', sh: '#DC2626', sht: '#FFFFFF', so: '#DC2626', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#DC2626', cuf: '#FFFFFF' },
    { pattern: 'sash', p: '#111111', s: '#DC2626', a: '#FFFFFF', sh: '#111111', sht: '#DC2626', so: '#111111', sot: '#DC2626', col: '#DC2626', cs: 'crew', slv: '#111111', cuf: '#DC2626' }
  ),
  tac_ven: clubSet(
    'tac_ven',
    { pattern: 'vertical', p: '#FACC15', s: '#111111', a: '#FFFFFF', sh: '#111111', sht: '#FACC15', so: '#111111', sot: '#FACC15', col: '#111111', cs: 'crew', slv: '#111111', cuf: '#FACC15' },
    { pattern: 'solid', p: '#FFFFFF', s: '#111111', a: '#FACC15', sh: '#FFFFFF', sht: '#111111', so: '#FFFFFF', sot: '#111111', col: '#111111', cs: 'v', slv: '#FFFFFF', cuf: '#FACC15' },
    { pattern: 'solid', p: '#111111', s: '#FACC15', a: '#FFFFFF', sh: '#111111', sht: '#FACC15', so: '#111111', sot: '#FACC15', col: '#FACC15', cs: 'crew', slv: '#111111', cuf: '#FACC15' }
  ),

  // ============================================================================
  // MUNDIAL DE CLUBES / MUNDO (SAUDI, MLS, MÉXICO, ÁFRICA, ÁSIA)
  // ============================================================================
  alh: clubSet(
    'alh',
    { pattern: 'solid', p: '#0046AD', s: '#FFFFFF', a: '#60A5FA', sh: '#0046AD', sht: '#FFFFFF', so: '#0046AD', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#0046AD', cuf: '#FFFFFF', sp: 'SAVVY', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#FFFFFF', s: '#0046AD', a: '#60A5FA', sh: '#FFFFFF', sht: '#0046AD', so: '#FFFFFF', sot: '#0046AD', col: '#0046AD', cs: 'v', slv: '#FFFFFF', cuf: '#0046AD', sp: 'SAVVY', spc: '#0046AD' },
    { pattern: 'solid', p: '#0F172A', s: '#38BDF8', a: '#FFFFFF', sh: '#0F172A', sht: '#38BDF8', so: '#0F172A', sot: '#38BDF8', col: '#38BDF8', cs: 'crew', slv: '#0F172A', cuf: '#38BDF8', sp: 'SAVVY', spc: '#FFFFFF' }
  ),
  aln: clubSet(
    'aln',
    { pattern: 'solid', p: '#FACC15', s: '#1D4ED8', a: '#FFFFFF', sh: '#1D4ED8', sht: '#FACC15', so: '#FACC15', sot: '#1D4ED8', col: '#1D4ED8', cs: 'crew', slv: '#FACC15', cuf: '#1D4ED8', sp: 'KAFD', spc: '#1D4ED8' },
    { pattern: 'solid', p: '#1E3A8A', s: '#FACC15', a: '#FFFFFF', sh: '#1E3A8A', sht: '#FACC15', so: '#1E3A8A', sot: '#FACC15', col: '#FACC15', cs: 'v', slv: '#1E3A8A', cuf: '#FACC15', sp: 'KAFD', spc: '#FACC15' },
    { pattern: 'solid', p: '#FFFFFF', s: '#1D4ED8', a: '#FACC15', sh: '#FFFFFF', sht: '#1D4ED8', so: '#FFFFFF', sot: '#1D4ED8', col: '#1D4ED8', cs: 'crew', slv: '#FFFFFF', cuf: '#FACC15', sp: 'KAFD', spc: '#1D4ED8' }
  ),
  ali_ksa: clubSet(
    'ali_ksa',
    { pattern: 'vertical', p: '#FACC15', s: '#111111', a: '#FFFFFF', sh: '#111111', sht: '#FACC15', so: '#111111', sot: '#FACC15', col: '#111111', cs: 'crew', slv: '#111111', cuf: '#FACC15', sp: 'ROSHN', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#FFFFFF', s: '#111111', a: '#FACC15', sh: '#111111', sht: '#FFFFFF', so: '#FFFFFF', sot: '#111111', col: '#111111', cs: 'v', slv: '#FFFFFF', cuf: '#FACC15', sp: 'ROSHN', spc: '#111111' },
    { pattern: 'solid', p: '#111111', s: '#FACC15', a: '#FFFFFF', sh: '#111111', sht: '#FACC15', so: '#111111', sot: '#FACC15', col: '#FACC15', cs: 'crew', slv: '#111111', cuf: '#FACC15', sp: 'ROSHN', spc: '#FACC15' }
  ),
  alah_ksa: clubSet(
    'alah_ksa',
    { pattern: 'solid', p: '#15803D', s: '#FFFFFF', a: '#D4AF37', sh: '#FFFFFF', sht: '#15803D', so: '#15803D', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#15803D', cuf: '#FFFFFF', sp: 'RED SEA', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#FFFFFF', s: '#15803D', a: '#D4AF37', sh: '#15803D', sht: '#FFFFFF', so: '#FFFFFF', sot: '#15803D', col: '#15803D', cs: 'v', slv: '#FFFFFF', cuf: '#15803D', sp: 'RED SEA', spc: '#15803D' },
    { pattern: 'solid', p: '#0F172A', s: '#15803D', a: '#D4AF37', sh: '#0F172A', sht: '#15803D', so: '#0F172A', sot: '#15803D', col: '#D4AF37', cs: 'crew', slv: '#0F172A', cuf: '#D4AF37', sp: 'RED SEA', spc: '#FFFFFF' }
  ),
  mia: clubSet(
    'mia',
    { pattern: 'solid', p: '#F472B6', s: '#111111', a: '#FFFFFF', sh: '#F472B6', sht: '#111111', so: '#F472B6', sot: '#111111', col: '#111111', cs: 'crew', slv: '#F472B6', cuf: '#111111', sp: 'ROYAL CARIB', spc: '#111111' },
    { pattern: 'solid', p: '#111111', s: '#F472B6', a: '#FFFFFF', sh: '#111111', sht: '#F472B6', so: '#111111', sot: '#F472B6', col: '#F472B6', cs: 'v', slv: '#111111', cuf: '#F472B6', sp: 'ROYAL CARIB', spc: '#F472B6' },
    { pattern: 'solid', p: '#38BDF8', s: '#FFFFFF', a: '#F472B6', sh: '#38BDF8', sht: '#FFFFFF', so: '#38BDF8', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#38BDF8', cuf: '#FFFFFF', sp: 'ROYAL CARIB', spc: '#FFFFFF' }
  ),
  lafc: clubSet(
    'lafc',
    { pattern: 'solid', p: '#111111', s: '#C39E5E', a: '#FFFFFF', sh: '#111111', sht: '#C39E5E', so: '#111111', sot: '#C39E5E', col: '#C39E5E', cs: 'crew', slv: '#111111', cuf: '#C39E5E', sp: 'BMO', spc: '#C39E5E' },
    { pattern: 'solid', p: '#F8FAFC', s: '#C39E5E', a: '#111111', sh: '#F8FAFC', sht: '#C39E5E', so: '#F8FAFC', sot: '#C39E5E', col: '#111111', cs: 'v', slv: '#F8FAFC', cuf: '#C39E5E', sp: 'BMO', spc: '#111111' },
    { pattern: 'solid', p: '#064E3B', s: '#C39E5E', a: '#FFFFFF', sh: '#064E3B', sht: '#C39E5E', so: '#064E3B', sot: '#C39E5E', col: '#C39E5E', cs: 'crew', slv: '#064E3B', cuf: '#C39E5E', sp: 'BMO', spc: '#FFFFFF' }
  ),
  lag: clubSet(
    'lag',
    { pattern: 'sash', p: '#FFFFFF', s: '#00245D', a: '#FFD200', sh: '#FFFFFF', sht: '#00245D', so: '#FFFFFF', sot: '#00245D', col: '#00245D', cs: 'v', slv: '#FFFFFF', cuf: '#FFD200', sp: 'HERBALIFE', spc: '#00245D' },
    { pattern: 'solid', p: '#00245D', s: '#FFD200', a: '#FFFFFF', sh: '#00245D', sht: '#FFD200', so: '#00245D', sot: '#FFD200', col: '#FFD200', cs: 'crew', slv: '#00245D', cuf: '#FFD200', sp: 'HERBALIFE', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#111827', s: '#FFD200', a: '#00245D', sh: '#111827', sht: '#FFD200', so: '#111827', sot: '#FFD200', col: '#FFD200', cs: 'crew', slv: '#111827', cuf: '#FFD200', sp: 'HERBALIFE', spc: '#FFD200' }
  ),
  ame_mex: clubSet(
    'ame_mex',
    { pattern: 'solid', p: '#FDE047', s: '#1E3A8A', a: '#DC2626', sh: '#1E3A8A', sht: '#FDE047', so: '#FDE047', sot: '#1E3A8A', col: '#1E3A8A', cs: 'v', slv: '#FDE047', cuf: '#DC2626', sp: 'CALIENTE', spc: '#DC2626' },
    { pattern: 'solid', p: '#1E3A8A', s: '#FDE047', a: '#DC2626', sh: '#1E3A8A', sht: '#FDE047', so: '#1E3A8A', sot: '#FDE047', col: '#FDE047', cs: 'crew', slv: '#1E3A8A', cuf: '#FDE047', sp: 'CALIENTE', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#FFFFFF', s: '#1E3A8A', a: '#FDE047', sh: '#FFFFFF', sht: '#1E3A8A', so: '#FFFFFF', sot: '#1E3A8A', col: '#1E3A8A', cs: 'crew', slv: '#FFFFFF', cuf: '#FDE047', sp: 'CALIENTE', spc: '#1E3A8A' }
  ),
  mty_mex: clubSet(
    'mty_mex',
    { pattern: 'vertical', p: '#0B2344', s: '#FFFFFF', a: '#60A5FA', sh: '#0B2344', sht: '#FFFFFF', so: '#0B2344', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#0B2344', cuf: '#FFFFFF', sp: 'BBVA', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#FFFFFF', s: '#0B2344', a: '#60A5FA', sh: '#FFFFFF', sht: '#0B2344', so: '#FFFFFF', sot: '#0B2344', col: '#0B2344', cs: 'v', slv: '#FFFFFF', cuf: '#0B2344', sp: 'BBVA', spc: '#0B2344' },
    { pattern: 'solid', p: '#111827', s: '#60A5FA', a: '#FFFFFF', sh: '#111827', sht: '#60A5FA', so: '#111827', sot: '#60A5FA', col: '#60A5FA', cs: 'crew', slv: '#111827', cuf: '#60A5FA', sp: 'BBVA', spc: '#FFFFFF' }
  ),
  alah_egy: clubSet(
    'alah_egy',
    { pattern: 'solid', p: '#DC2626', s: '#FFFFFF', a: '#D4AF37', sh: '#FFFFFF', sht: '#DC2626', so: '#DC2626', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#DC2626', cuf: '#D4AF37', sp: 'ETISALAT', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#111827', s: '#D4AF37', a: '#DC2626', sh: '#111827', sht: '#D4AF37', so: '#111827', sot: '#D4AF37', col: '#D4AF37', cs: 'v', slv: '#111827', cuf: '#D4AF37', sp: 'ETISALAT', spc: '#D4AF37' },
    { pattern: 'solid', p: '#FFFFFF', s: '#DC2626', a: '#111111', sh: '#DC2626', sht: '#FFFFFF', so: '#FFFFFF', sot: '#DC2626', col: '#DC2626', cs: 'crew', slv: '#FFFFFF', cuf: '#DC2626', sp: 'ETISALAT', spc: '#DC2626' }
  ),
  rbs_aut: clubSet(
    'rbs_aut',
    { pattern: 'solid', p: '#FFFFFF', s: '#DB0029', a: '#1E3A8A', sh: '#DB0029', sht: '#FFFFFF', so: '#FFFFFF', sot: '#DB0029', col: '#DB0029', cs: 'crew', slv: '#FFFFFF', cuf: '#DB0029', sp: 'RED BULL', spc: '#DB0029' },
    { pattern: 'solid', p: '#1E3A8A', s: '#DB0029', a: '#FFFFFF', sh: '#1E3A8A', sht: '#DB0029', so: '#1E3A8A', sot: '#DB0029', col: '#DB0029', cs: 'v', slv: '#1E3A8A', cuf: '#DB0029', sp: 'RED BULL', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#111827', s: '#FACC15', a: '#DB0029', sh: '#111827', sht: '#FACC15', so: '#111827', sot: '#FACC15', col: '#FACC15', cs: 'crew', slv: '#111827', cuf: '#FACC15', sp: 'RED BULL', spc: '#FFFFFF' }
  ),
  sha_ukr: clubSet(
    'sha_ukr',
    { pattern: 'vertical', p: '#F97316', s: '#111111', a: '#FFFFFF', sh: '#111111', sht: '#F97316', so: '#F97316', sot: '#111111', col: '#111111', cs: 'crew', slv: '#111111', cuf: '#F97316' },
    { pattern: 'solid', p: '#FFFFFF', s: '#F97316', a: '#111111', sh: '#111111', sht: '#F97316', so: '#FFFFFF', sot: '#F97316', col: '#F97316', cs: 'v', slv: '#FFFFFF', cuf: '#F97316' },
    { pattern: 'solid', p: '#111111', s: '#F97316', a: '#FFFFFF', sh: '#111111', sht: '#F97316', so: '#111111', sot: '#F97316', col: '#F97316', cs: 'crew', slv: '#111111', cuf: '#F97316' }
  ),
  din_cro: clubSet(
    'din_cro',
    { pattern: 'solid', p: '#0055A4', s: '#FFFFFF', a: '#111111', sh: '#0055A4', sht: '#FFFFFF', so: '#0055A4', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#0055A4', cuf: '#FFFFFF' },
    { pattern: 'solid', p: '#FACC15', s: '#0055A4', a: '#111111', sh: '#0055A4', sht: '#FACC15', so: '#FACC15', sot: '#0055A4', col: '#0055A4', cs: 'v', slv: '#FACC15', cuf: '#0055A4' },
    { pattern: 'solid', p: '#111827', s: '#0055A4', a: '#FFFFFF', sh: '#111827', sht: '#0055A4', so: '#111827', sot: '#0055A4', col: '#0055A4', cs: 'crew', slv: '#111827', cuf: '#0055A4' }
  ),
  crv_srb: clubSet(
    'crv_srb',
    { pattern: 'vertical', p: '#DC2626', s: '#FFFFFF', a: '#1D4ED8', sh: '#DC2626', sht: '#FFFFFF', so: '#FFFFFF', sot: '#DC2626', col: '#FFFFFF', cs: 'crew', slv: '#DC2626', cuf: '#FFFFFF' },
    { pattern: 'solid', p: '#1D4ED8', s: '#FFFFFF', a: '#DC2626', sh: '#1D4ED8', sht: '#FFFFFF', so: '#1D4ED8', sot: '#FFFFFF', col: '#FFFFFF', cs: 'v', slv: '#1D4ED8', cuf: '#DC2626' },
    { pattern: 'solid', p: '#FFFFFF', s: '#DC2626', a: '#1D4ED8', sh: '#FFFFFF', sht: '#DC2626', so: '#FFFFFF', sot: '#DC2626', col: '#DC2626', cs: 'crew', slv: '#FFFFFF', cuf: '#DC2626' }
  ),
  cop_den: clubSet(
    'cop_den',
    { pattern: 'solid', p: '#FFFFFF', s: '#0055A4', a: '#111111', sh: '#FFFFFF', sht: '#0055A4', so: '#FFFFFF', sot: '#0055A4', col: '#0055A4', cs: 'crew', slv: '#FFFFFF', cuf: '#0055A4' },
    { pattern: 'solid', p: '#0055A4', s: '#FFFFFF', a: '#111111', sh: '#0055A4', sht: '#FFFFFF', so: '#0055A4', sot: '#FFFFFF', col: '#FFFFFF', cs: 'v', slv: '#0055A4', cuf: '#FFFFFF' },
    { pattern: 'solid', p: '#111827', s: '#0055A4', a: '#FFFFFF', sh: '#111827', sht: '#0055A4', so: '#111827', sot: '#0055A4', col: '#0055A4', cs: 'crew', slv: '#111827', cuf: '#0055A4' }
  ),
  and: clubSet(
    'and',
    { pattern: 'solid', p: '#5B21B6', s: '#FFFFFF', a: '#D4AF37', sh: '#5B21B6', sht: '#FFFFFF', so: '#5B21B6', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#5B21B6', cuf: '#FFFFFF' },
    { pattern: 'solid', p: '#FFFFFF', s: '#5B21B6', a: '#D4AF37', sh: '#FFFFFF', sht: '#5B21B6', so: '#FFFFFF', sot: '#5B21B6', col: '#5B21B6', cs: 'v', slv: '#FFFFFF', cuf: '#5B21B6' },
    { pattern: 'solid', p: '#111827', s: '#5B21B6', a: '#D4AF37', sh: '#111827', sht: '#5B21B6', so: '#111827', sot: '#5B21B6', col: '#D4AF37', cs: 'crew', slv: '#111827', cuf: '#D4AF37' }
  ),
  hur_arg: clubSet(
    'hur_arg',
    { pattern: 'solid', p: '#FFFFFF', s: '#DC2626', a: '#111111', sh: '#FFFFFF', sht: '#DC2626', so: '#FFFFFF', sot: '#DC2626', col: '#DC2626', cs: 'crew', slv: '#FFFFFF', cuf: '#DC2626' },
    { pattern: 'solid', p: '#DC2626', s: '#FFFFFF', a: '#111111', sh: '#DC2626', sht: '#FFFFFF', so: '#DC2626', sot: '#FFFFFF', col: '#FFFFFF', cs: 'v', slv: '#DC2626', cuf: '#FFFFFF' },
    { pattern: 'solid', p: '#111827', s: '#DC2626', a: '#FFFFFF', sh: '#111827', sht: '#DC2626', so: '#111827', sot: '#DC2626', col: '#DC2626', cs: 'crew', slv: '#111827', cuf: '#DC2626' }
  ),
  lan_arg: clubSet(
    'lan_arg',
    { pattern: 'solid', p: '#7F1D1D', s: '#FFFFFF', a: '#D4AF37', sh: '#FFFFFF', sht: '#7F1D1D', so: '#7F1D1D', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#7F1D1D', cuf: '#FFFFFF' },
    { pattern: 'solid', p: '#FFFFFF', s: '#7F1D1D', a: '#111111', sh: '#7F1D1D', sht: '#FFFFFF', so: '#FFFFFF', sot: '#7F1D1D', col: '#7F1D1D', cs: 'v', slv: '#FFFFFF', cuf: '#7F1D1D' },
    { pattern: 'solid', p: '#111827', s: '#7F1D1D', a: '#D4AF37', sh: '#111827', sht: '#7F1D1D', so: '#111827', sot: '#7F1D1D', col: '#D4AF37', cs: 'crew', slv: '#111827', cuf: '#D4AF37' }
  ),
  dyj_arg: clubSet(
    'dyj_arg',
    { pattern: 'solid', p: '#15803D', s: '#FACC15', a: '#FFFFFF', sh: '#15803D', sht: '#FACC15', so: '#15803D', sot: '#FACC15', col: '#FACC15', cs: 'crew', slv: '#15803D', cuf: '#FACC15' },
    { pattern: 'solid', p: '#FACC15', s: '#15803D', a: '#FFFFFF', sh: '#15803D', sht: '#FACC15', so: '#FACC15', sot: '#15803D', col: '#15803D', cs: 'v', slv: '#FACC15', cuf: '#15803D' },
    { pattern: 'solid', p: '#FFFFFF', s: '#15803D', a: '#FACC15', sh: '#15803D', sht: '#FFFFFF', so: '#FFFFFF', sot: '#15803D', col: '#15803D', cs: 'crew', slv: '#FFFFFF', cuf: '#FACC15' }
  ),
  sfe_col: clubSet(
    'sfe_col',
    { pattern: 'sleeves', p: '#DC2626', s: '#FFFFFF', a: '#D4AF37', sh: '#FFFFFF', sht: '#DC2626', so: '#DC2626', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#FFFFFF', cuf: '#DC2626' },
    { pattern: 'solid', p: '#FFFFFF', s: '#DC2626', a: '#111111', sh: '#DC2626', sht: '#FFFFFF', so: '#FFFFFF', sot: '#DC2626', col: '#DC2626', cs: 'v', slv: '#FFFFFF', cuf: '#DC2626' },
    { pattern: 'solid', p: '#111827', s: '#DC2626', a: '#D4AF37', sh: '#111827', sht: '#DC2626', so: '#111827', sot: '#DC2626', col: '#D4AF37', cs: 'crew', slv: '#111827', cuf: '#D4AF37' }
  ),
  dim_col: clubSet(
    'dim_col',
    { pattern: 'halves', p: '#DC2626', s: '#1E3A8A', a: '#FFFFFF', sh: '#1E3A8A', sht: '#DC2626', so: '#1E3A8A', sot: '#DC2626', col: '#FFFFFF', cs: 'crew', slv: '#1E3A8A', cuf: '#DC2626' },
    { pattern: 'solid', p: '#FFFFFF', s: '#1E3A8A', a: '#DC2626', sh: '#1E3A8A', sht: '#FFFFFF', so: '#FFFFFF', sot: '#1E3A8A', col: '#1E3A8A', cs: 'v', slv: '#FFFFFF', cuf: '#DC2626' },
    { pattern: 'solid', p: '#1E3A8A', s: '#DC2626', a: '#FFFFFF', sh: '#1E3A8A', sht: '#DC2626', so: '#1E3A8A', sot: '#DC2626', col: '#DC2626', cs: 'crew', slv: '#1E3A8A', cuf: '#DC2626' }
  ),
  tol_col: clubSet(
    'tol_col',
    { pattern: 'solid', p: '#7F1D1D', s: '#FACC15', a: '#FFFFFF', sh: '#7F1D1D', sht: '#FACC15', so: '#7F1D1D', sot: '#FACC15', col: '#FACC15', cs: 'crew', slv: '#7F1D1D', cuf: '#FACC15' },
    { pattern: 'solid', p: '#FFFFFF', s: '#7F1D1D', a: '#FACC15', sh: '#7F1D1D', sht: '#FFFFFF', so: '#FFFFFF', sot: '#7F1D1D', col: '#7F1D1D', cs: 'v', slv: '#FFFFFF', cuf: '#FACC15' },
    { pattern: 'solid', p: '#111827', s: '#FACC15', a: '#7F1D1D', sh: '#111827', sht: '#FACC15', so: '#111827', sot: '#FACC15', col: '#FACC15', cs: 'crew', slv: '#111827', cuf: '#FACC15' }
  ),
  eme_ecu: clubSet(
    'eme_ecu',
    { pattern: 'sash', p: '#1D4ED8', s: '#CBD5E1', a: '#FFFFFF', sh: '#1D4ED8', sht: '#CBD5E1', so: '#1D4ED8', sot: '#FFFFFF', col: '#CBD5E1', cs: 'v', slv: '#1D4ED8', cuf: '#CBD5E1' },
    { pattern: 'sash', p: '#CBD5E1', s: '#1D4ED8', a: '#FFFFFF', sh: '#1D4ED8', sht: '#CBD5E1', so: '#CBD5E1', sot: '#1D4ED8', col: '#1D4ED8', cs: 'crew', slv: '#CBD5E1', cuf: '#1D4ED8' },
    { pattern: 'solid', p: '#0F172A', s: '#38BDF8', a: '#FFFFFF', sh: '#0F172A', sht: '#38BDF8', so: '#0F172A', sot: '#38BDF8', col: '#38BDF8', cs: 'crew', slv: '#0F172A', cuf: '#38BDF8' }
  ),
  gua_par: clubSet(
    'gua_par',
    { pattern: 'vertical', p: '#FACC15', s: '#111111', a: '#FFFFFF', sh: '#111111', sht: '#FACC15', so: '#111111', sot: '#FACC15', col: '#111111', cs: 'crew', slv: '#111111', cuf: '#FACC15' },
    { pattern: 'solid', p: '#FFFFFF', s: '#111111', a: '#FACC15', sh: '#111111', sht: '#FACC15', so: '#FFFFFF', sot: '#111111', col: '#111111', cs: 'v', slv: '#FFFFFF', cuf: '#FACC15' },
    { pattern: 'solid', p: '#111111', s: '#FACC15', a: '#FFFFFF', sh: '#111111', sht: '#FACC15', so: '#111111', sot: '#FACC15', col: '#FACC15', cs: 'crew', slv: '#111111', cuf: '#FACC15' }
  ),
  mel_per: clubSet(
    'mel_per',
    { pattern: 'halves', p: '#DC2626', s: '#111111', a: '#FFFFFF', sh: '#111111', sht: '#DC2626', so: '#111111', sot: '#DC2626', col: '#111111', cs: 'crew', slv: '#111111', cuf: '#DC2626' },
    { pattern: 'solid', p: '#FFFFFF', s: '#DC2626', a: '#111111', sh: '#111111', sht: '#DC2626', so: '#FFFFFF', sot: '#DC2626', col: '#DC2626', cs: 'v', slv: '#FFFFFF', cuf: '#DC2626' },
    { pattern: 'solid', p: '#111111', s: '#DC2626', a: '#D4AF37', sh: '#111111', sht: '#DC2626', so: '#111111', sot: '#DC2626', col: '#D4AF37', cs: 'crew', slv: '#111111', cuf: '#D4AF37' }
  ),
  ccs_ven: clubSet(
    'ccs_ven',
    { pattern: 'solid', p: '#DC2626', s: '#111111', a: '#FFFFFF', sh: '#111111', sht: '#DC2626', so: '#111111', sot: '#DC2626', col: '#111111', cs: 'crew', slv: '#DC2626', cuf: '#111111' },
    { pattern: 'solid', p: '#FFFFFF', s: '#DC2626', a: '#111111', sh: '#FFFFFF', sht: '#DC2626', so: '#FFFFFF', sot: '#DC2626', col: '#DC2626', cs: 'v', slv: '#FFFFFF', cuf: '#DC2626' },
    { pattern: 'solid', p: '#111111', s: '#DC2626', a: '#FFFFFF', sh: '#111111', sht: '#DC2626', so: '#111111', sot: '#DC2626', col: '#DC2626', cs: 'crew', slv: '#111111', cuf: '#DC2626' }
  ),
  tig_mex: clubSet(
    'tig_mex',
    { pattern: 'chest_band', p: '#FACC15', s: '#1D4ED8', a: '#FFFFFF', sh: '#1D4ED8', sht: '#FACC15', so: '#FACC15', sot: '#1D4ED8', col: '#1D4ED8', cs: 'crew', slv: '#FACC15', cuf: '#1D4ED8', sp: 'CEMEX', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#1D4ED8', s: '#FACC15', a: '#FFFFFF', sh: '#1D4ED8', sht: '#FACC15', so: '#1D4ED8', sot: '#FACC15', col: '#FACC15', cs: 'v', slv: '#1D4ED8', cuf: '#FACC15', sp: 'CEMEX', spc: '#FACC15' },
    { pattern: 'solid', p: '#FFFFFF', s: '#1D4ED8', a: '#FACC15', sh: '#1D4ED8', sht: '#FFFFFF', so: '#FFFFFF', sot: '#1D4ED8', col: '#1D4ED8', cs: 'crew', slv: '#FFFFFF', cuf: '#FACC15', sp: 'CEMEX', spc: '#1D4ED8' }
  ),
  cruz_mex: clubSet(
    'cruz_mex',
    { pattern: 'solid', p: '#1D4ED8', s: '#FFFFFF', a: '#DC2626', sh: '#FFFFFF', sht: '#1D4ED8', so: '#1D4ED8', sot: '#FFFFFF', col: '#FFFFFF', cs: 'crew', slv: '#1D4ED8', cuf: '#DC2626', sp: 'CEMENTO', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#FFFFFF', s: '#1D4ED8', a: '#DC2626', sh: '#1D4ED8', sht: '#FFFFFF', so: '#FFFFFF', sot: '#1D4ED8', col: '#1D4ED8', cs: 'v', slv: '#FFFFFF', cuf: '#DC2626', sp: 'CEMENTO', spc: '#1D4ED8' },
    { pattern: 'solid', p: '#0F172A', s: '#38BDF8', a: '#DC2626', sh: '#0F172A', sht: '#38BDF8', so: '#0F172A', sot: '#38BDF8', col: '#38BDF8', cs: 'crew', slv: '#0F172A', cuf: '#38BDF8', sp: 'CEMENTO', spc: '#FFFFFF' }
  ),
  sea: clubSet(
    'sea',
    { pattern: 'solid', p: '#5D9741', s: '#005595', a: '#FFFFFF', sh: '#005595', sht: '#5D9741', so: '#5D9741', sot: '#005595', col: '#005595', cs: 'crew', slv: '#5D9741', cuf: '#005595', sp: 'PROVIDENCE', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#005595', s: '#5D9741', a: '#FFFFFF', sh: '#005595', sht: '#5D9741', so: '#005595', sot: '#5D9741', col: '#5D9741', cs: 'v', slv: '#005595', cuf: '#5D9741', sp: 'PROVIDENCE', spc: '#FFFFFF' },
    { pattern: 'solid', p: '#111827', s: '#5D9741', a: '#FFFFFF', sh: '#111827', sht: '#5D9741', so: '#111827', sot: '#5D9741', col: '#5D9741', cs: 'crew', slv: '#111827', cuf: '#5D9741', sp: 'PROVIDENCE', spc: '#FFFFFF' }
  ),
};

function hexLuminance(hex: string): number {
  const clean = (hex || '#111827').replace('#', '').trim();
  if (clean.length !== 6) return 0.2;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

function enrichFallbackKit(clubId: string, kit: KitDesign): KitDesign {
  const primaryLum = hexLuminance(kit.primaryColor);
  const secondaryLum = hexLuminance(kit.secondaryColor);
  const defaultShorts =
    kit.shortsColor ||
    (primaryLum > 0.72
      ? secondaryLum < 0.65
        ? kit.secondaryColor
        : '#0F172A'
      : kit.pattern === 'vertical' || kit.pattern === 'hoops'
        ? secondaryLum < 0.28
          ? kit.secondaryColor
          : '#FFFFFF'
        : '#FFFFFF');
  const defaultSocks =
    kit.socksColor ||
    (primaryLum > 0.72 ? kit.primaryColor : kit.primaryColor);
  return {
    ...kit,
    clubId: kit.clubId || clubId,
    shortsColor: defaultShorts,
    shortsTrimColor: kit.shortsTrimColor || kit.accentColor || kit.secondaryColor,
    socksColor: defaultSocks,
    socksTrimColor: kit.socksTrimColor || kit.secondaryColor || kit.accentColor,
    collarColor: kit.collarColor || kit.secondaryColor || kit.accentColor,
    collarStyle: kit.collarStyle || 'crew',
    sleeveColor: kit.sleeveColor || (kit.pattern === 'sleeves' ? kit.secondaryColor : kit.primaryColor),
    cuffColor: kit.cuffColor || kit.secondaryColor || kit.accentColor,
  };
}

export function resolveRealisticClubKits(
  clubId: string,
  fallbackKits: ClubKits
): ClubKits {
  const official = OFFICIAL_KITS_2026[clubId];
  if (official) {
    return {
      home: {
        ...official.home,
        customImageUrl: fallbackKits.home.customImageUrl,
      },
      away: {
        ...official.away,
        customImageUrl: fallbackKits.away.customImageUrl,
      },
      third: {
        ...official.third,
        customImageUrl: fallbackKits.third.customImageUrl,
      },
    };
  }
  return {
    home: enrichFallbackKit(clubId, fallbackKits.home),
    away: enrichFallbackKit(clubId, fallbackKits.away),
    third: enrichFallbackKit(clubId, fallbackKits.third),
  };
}
