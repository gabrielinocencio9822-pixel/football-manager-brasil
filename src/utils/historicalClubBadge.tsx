import React from 'react';
import { Club, CrestDesign } from '../types/game';
import { ClubBadge } from '../components/ClubBadge';

function normalizeClubKey(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\b(fc|ec|sc|cr|se|ca|cd|ac|cf|afc|fbpa|fbc|fr|sp|rj|mg|rs|ba|pr|ce|pe|go)\b/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const HISTORICAL_ALIASES: Record<string, string[]> = {
  pal: ['se palmeiras', 'palmeiras'],
  fla: ['cr flamengo', 'flamengo'],
  san: ['santos fc', 'santos'],
  cor: ['sc corinthians', 'corinthians'],
  sao: ['sao paulo fc', 'sao paulo'],
  cru: ['cruzeiro ec', 'cruzeiro'],
  vas: ['cr vasco da gama', 'vasco da gama', 'vasco'],
  flu: ['fluminense fc', 'fluminense'],
  int: ['sc internacional', 'internacional'],
  cam: ['atletico mineiro', 'clube atletico mineiro'],
  bot: ['botafogo fr', 'botafogo'],
  gre: ['gremio fbpa', 'gremio'],
  bah: ['ec bahia', 'bahia'],
  gua: ['guarani fc', 'guarani'],
  cfc: ['coritiba fbc', 'coritiba'],
  spo: ['sport recife', 'sport'],
  cap: ['athletico paranaense', 'atletico paranaense'],
  cri: ['criciuma ec', 'criciuma'],
  juv: ['ec juventude', 'juventude'],
  cha: ['chapecoense', 'associacao chapecoense'],
  rbb: ['red bull bragantino', 'bragantino'],
  vit: ['ec vitoria', 'vitoria'],
  pon: ['ponte preta'],
  fig: ['figueirense'],
  rma: ['real madrid'],
  bar: ['fc barcelona', 'barcelona'],
  atm: ['atletico de madrid', 'atletico madrid'],
  mci: ['manchester city'],
  mun: ['manchester united'],
  liv: ['liverpool'],
  che: ['chelsea'],
  ars: ['arsenal'],
  tot: ['tottenham', 'tottenham hotspur'],
  bay: ['bayern de munique', 'bayern munchen', 'bayern munich'],
  bvb: ['borussia dortmund'],
  lev: ['bayer leverkusen'],
  int_ita: ['internazionale', 'inter de milao', 'inter milan'],
  mil: ['ac milan', 'milan'],
  juv_ita: ['juventus'],
  nap: ['napoli', 'ssc napoli'],
  rom: ['as roma', 'roma'],
  psg: ['paris saint-germain', 'psg'],
  om: ['olympique de marseille', 'marseille'],
  aja: ['ajax', 'afc ajax'],
  psv: ['psv eindhoven', 'psv'],
  ben: ['sl benfica', 'benfica'],
  fcp: ['fc porto', 'porto'],
  scp: ['sporting cp', 'sporting'],
  boc: ['boca juniors'],
  riv: ['river plate'],
  ind_arg: ['ca independiente', 'independiente'],
  rac_arg: ['racing club'],
  est_arg: ['estudiantes de la plata', 'estudiantes'],
  slo_arg: ['san lorenzo'],
  vel_arg: ['velez sarsfield'],
  lan_arg: ['ca lanus', 'lanus'],
  arg_jrs: ['argentinos juniors'],
  pen_uru: ['ca penarol', 'penarol'],
  nac_uru: ['club nacional', 'nacional'],
  oli_par: ['club olimpia', 'olimpia'],
  atn_col: ['atletico nacional'],
  onc_col: ['once caldas'],
  sfe_col: ['independiente santa fe', 'santa fe'],
  col_chi: ['colo-colo', 'colo colo'],
  uch_chi: ['universidad de chile'],
  ldu_ecu: ['ldu quito', 'ldu'],
  idv_ecu: ['independiente del valle'],
  alh: ['al-hilal', 'al hilal'],
  aln: ['al-nassr', 'al nassr'],
  ali_ksa: ['al-ittihad', 'al ittihad'],
  mia: ['inter miami'],
  nfo: ['nottingham forest'],
  avl: ['aston villa'],
  hsv_ger: ['hamburger sv', 'hamburgo sv'],
  cel_sco: ['celtic', 'celtic fc'],
  fey: ['feyenoord'],
  lei: ['leicester city'],
  eve: ['everton', 'everton fc'],
  new: ['newcastle united'],
  lee: ['leeds united'],
  bla_eng2: ['blackburn rovers'],
  sev_esp: ['sevilla fc'],
  val_esp: ['valencia cf'],
  ath_esp: ['athletic bilbao', 'athletic club bilbao'],
  cie_per: ['cienciano'],
  pach_mex: ['pachuca', 'cf pachuca'],
  ars_arg2: ['arsenal de sarandi'],
  dyj_arg: ['defensa y justicia'],
  crv_srb: ['red star belgrade', 'estrela vermelha'],
  d_portuguesa_sp: ['portuguesa'],
  sp_santo_andre: ['ec santo andre', 'santo andre'],
};

const HISTORIC_FALLBACK_CRESTS: Record<string, { short: string; crest: CrestDesign }> = {
  bangu: {
    short: 'BAN',
    crest: { shape: 'shield', pattern: 'vertical', primaryColor: '#DC2626', secondaryColor: '#FFFFFF', accentColor: '#FACC15' },
  },
  'sao caetano': {
    short: 'SCA',
    crest: { shape: 'shield', pattern: 'solid', primaryColor: '#1D4ED8', secondaryColor: '#FFFFFF', accentColor: '#FFFFFF' },
  },
  portuguesa: {
    short: 'LUS',
    crest: { shape: 'classic', pattern: 'horizontal', primaryColor: '#DC2626', secondaryColor: '#15803D', accentColor: '#FFFFFF' },
  },
  'ec santo andre': {
    short: 'SAD',
    crest: { shape: 'shield', pattern: 'vertical', primaryColor: '#1D4ED8', secondaryColor: '#FFFFFF', accentColor: '#FACC15' },
  },
  'paulista fc': {
    short: 'PAU',
    crest: { shape: 'shield', pattern: 'tricolor_horizontal', primaryColor: '#DC2626', secondaryColor: '#FFFFFF', accentColor: '#111827' },
  },
  'nottingham forest': {
    short: 'NFO',
    crest: { shape: 'classic', pattern: 'solid', primaryColor: '#DC2626', secondaryColor: '#FFFFFF', accentColor: '#FFFFFF' },
  },
  'aston villa': {
    short: 'AVL',
    crest: { shape: 'shield', pattern: 'halves', primaryColor: '#7C2D12', secondaryColor: '#38BDF8', accentColor: '#FACC15' },
  },
  'hamburger sv': {
    short: 'HSV',
    crest: { shape: 'diamond', pattern: 'solid', primaryColor: '#1D4ED8', secondaryColor: '#FFFFFF', accentColor: '#111827' },
  },
  'steaua bucuresti': {
    short: 'STE',
    crest: { shape: 'shield', pattern: 'vertical', primaryColor: '#1E3A8A', secondaryColor: '#DC2626', accentColor: '#FACC15' },
  },
  'red star belgrade': {
    short: 'CZV',
    crest: { shape: 'shield', pattern: 'vertical', primaryColor: '#DC2626', secondaryColor: '#FFFFFF', accentColor: '#FACC15' },
  },
  celtic: {
    short: 'CEL',
    crest: { shape: 'circle', pattern: 'horizontal', primaryColor: '#15803D', secondaryColor: '#FFFFFF', accentColor: '#FACC15' },
  },
  feyenoord: {
    short: 'FEY',
    crest: { shape: 'circle', pattern: 'halves', primaryColor: '#DC2626', secondaryColor: '#FFFFFF', accentColor: '#FACC15' },
  },
  'leicester city': {
    short: 'LEI',
    crest: { shape: 'circle', pattern: 'solid', primaryColor: '#1D4ED8', secondaryColor: '#FFFFFF', accentColor: '#FACC15' },
  },
  everton: {
    short: 'EVE',
    crest: { shape: 'shield', pattern: 'solid', primaryColor: '#1D4ED8', secondaryColor: '#FFFFFF', accentColor: '#FFFFFF' },
  },
  'newcastle united': {
    short: 'NEW',
    crest: { shape: 'shield', pattern: 'vertical', primaryColor: '#111827', secondaryColor: '#FFFFFF', accentColor: '#FACC15' },
  },
  'leeds united': {
    short: 'LEE',
    crest: { shape: 'shield', pattern: 'solid', primaryColor: '#F8FAFC', secondaryColor: '#1D4ED8', accentColor: '#FACC15' },
  },
  'blackburn rovers': {
    short: 'BBR',
    crest: { shape: 'circle', pattern: 'halves', primaryColor: '#1D4ED8', secondaryColor: '#FFFFFF', accentColor: '#DC2626' },
  },
  'sevilla fc': {
    short: 'SEV',
    crest: { shape: 'shield', pattern: 'vertical', primaryColor: '#FFFFFF', secondaryColor: '#DC2626', accentColor: '#FACC15' },
  },
  'valencia cf': {
    short: 'VAL',
    crest: { shape: 'shield', pattern: 'solid', primaryColor: '#FFFFFF', secondaryColor: '#111827', accentColor: '#F97316' },
  },
  'athletic bilbao': {
    short: 'ATH',
    crest: { shape: 'shield', pattern: 'vertical', primaryColor: '#DC2626', secondaryColor: '#FFFFFF', accentColor: '#111827' },
  },
  cienciano: {
    short: 'CIE',
    crest: { shape: 'shield', pattern: 'solid', primaryColor: '#DC2626', secondaryColor: '#FFFFFF', accentColor: '#FACC15' },
  },
  pachuca: {
    short: 'PAC',
    crest: { shape: 'shield', pattern: 'vertical', primaryColor: '#1D4ED8', secondaryColor: '#FFFFFF', accentColor: '#FACC15' },
  },
  'arsenal de sarandi': {
    short: 'ARS',
    crest: { shape: 'shield', pattern: 'diagonal', primaryColor: '#0284C7', secondaryColor: '#DC2626', accentColor: '#FFFFFF' },
  },
  'defensa y justicia': {
    short: 'DYJ',
    crest: { shape: 'shield', pattern: 'diagonal', primaryColor: '#15803D', secondaryColor: '#FACC15', accentColor: '#FFFFFF' },
  },
};

export function resolveHistoricalClubMatch(
  rawName: string,
  clubsById: Map<string, Club>,
  clubsList: Club[]
): { club?: Club; fallbackShort: string; fallbackCrest: CrestDesign } {
  const lower = rawName.toLowerCase().trim();
  const cleanNorm = normalizeClubKey(rawName);

  for (const [clubId, aliases] of Object.entries(HISTORICAL_ALIASES)) {
    if (aliases.some((a) => lower === a || lower.includes(a))) {
      const found = clubsById.get(clubId);
      if (found) {
        return { club: found, fallbackShort: found.shortName, fallbackCrest: found.crest };
      }
    }
  }

  const direct = clubsList.find(
    (c) =>
      c.name.toLowerCase() === lower ||
      normalizeClubKey(c.name) === cleanNorm ||
      (cleanNorm.length >= 5 && normalizeClubKey(c.name).includes(cleanNorm))
  );
  if (direct) {
    return { club: direct, fallbackShort: direct.shortName, fallbackCrest: direct.crest };
  }

  for (const [key, data] of Object.entries(HISTORIC_FALLBACK_CRESTS)) {
    if (lower.includes(key)) {
      return { fallbackShort: data.short, fallbackCrest: data.crest };
    }
  }

  let hash = 0;
  for (let i = 0; i < rawName.length; i++) {
    hash = (hash * 31 + rawName.charCodeAt(i)) >>> 0;
  }
  const palette = ['#1D4ED8', '#DC2626', '#15803D', '#7C3AED', '#B45309', '#0F766E', '#1E293B'];
  const primaryColor = palette[hash % palette.length];
  const words = rawName
    .replace(/[^a-zA-ZÀ-ÿ0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 2 || rawName.trim().split(/\s+/).length === 1);
  const short = (words[0] || rawName).slice(0, 3).toUpperCase();

  return {
    fallbackShort: short,
    fallbackCrest: {
      shape: 'shield',
      pattern: hash % 2 === 0 ? 'vertical' : 'solid',
      primaryColor,
      secondaryColor: '#FFFFFF',
      accentColor: '#FACC15',
    },
  };
}

interface HistoricalClubBadgeProps {
  clubName: string;
  clubsById: Map<string, Club>;
  clubsList: Club[];
  size?: number;
}

export const HistoricalClubBadge: React.FC<HistoricalClubBadgeProps> = ({
  clubName,
  clubsById,
  clubsList,
  size = 20,
}) => {
  const parts = clubName.split('/').map((s) => s.trim()).filter(Boolean);
  if (parts.length > 1) {
    return (
      <div className="inline-flex items-center -space-x-1 shrink-0">
        {parts.slice(0, 2).map((part) => {
          const resolved = resolveHistoricalClubMatch(part, clubsById, clubsList);
          return (
            <ClubBadge
              key={part}
              crest={resolved.fallbackCrest}
              shortName={resolved.fallbackShort}
              clubId={resolved.club?.id}
              size={size}
            />
          );
        })}
      </div>
    );
  }

  const resolved = resolveHistoricalClubMatch(clubName, clubsById, clubsList);
  return (
    <ClubBadge
      crest={resolved.fallbackCrest}
      shortName={resolved.fallbackShort}
      clubId={resolved.club?.id}
      size={size}
    />
  );
};
