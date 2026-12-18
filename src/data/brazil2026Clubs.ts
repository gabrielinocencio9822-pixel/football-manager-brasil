import { ClubTitleHistory, CrestDesign, KitDesign } from '../types/game';

export interface RawClubSeed {
  id: string;
  name: string;
  shortName: string;
  countryId: string;
  divisionId: string;
  groupName?: string;
  stateCode?: string;
  city: string;
  stadiumName: string;
  stadiumCapacity: number;
  fanbaseSize: number;
  fanCount: number;
  budget: number;
  reputation: number;
  colors: [string, string, string];
  crestShape?: CrestDesign['shape'];
  crestPattern?: CrestDesign['pattern'];
  kitPattern?: KitDesign['pattern'];
  awayKitPattern?: KitDesign['pattern'];
  awayKitColors?: [string, string, string];
  thirdKitPattern?: KitDesign['pattern'];
  thirdKitColors?: [string, string, string];
  realTitles?: ClubTitleHistory[];
  rivals?: string[];
  boardExpectation: string;
}

export const BRAZIL_SERIE_A_2026: RawClubSeed[] = [
  {
    id: 'fla', name: 'CR Flamengo', shortName: 'FLA', countryId: 'bra', divisionId: 'bra_a', stateCode: 'RJ',
    city: 'Rio de Janeiro', stadiumName: 'Maracanã', stadiumCapacity: 78838, fanbaseSize: 98, fanCount: 42000000,
    budget: 280000000, reputation: 88, colors: ['#C8102E', '#111111', '#FFFFFF'], crestPattern: 'horizontal',
    kitPattern: 'hoops', awayKitPattern: 'tricolor_horizontal', awayKitColors: ['#FFFFFF', '#C8102E', '#111111'], thirdKitPattern: 'solid', thirdKitColors: ['#111111', '#D4AF37', '#C8102E'],
    rivals: ['flu', 'vas', 'bot', 'pal'],
    realTitles: [
      { competition: 'Brasileirão Série A', count: 8, years: [1980, 1982, 1983, 1987, 1992, 2009, 2019, 2020], isSimulated: false },
      { competition: 'Copa Libertadores', count: 3, years: [1981, 2019, 2022], isSimulated: false },
      { competition: 'Copa do Brasil', count: 5, years: [1990, 2006, 2013, 2022, 2024], isSimulated: false },
    ],
    boardExpectation: 'Conquistar o Brasileirão Série A e disputar o título da Libertadores',
  },
  {
    id: 'pal', name: 'SE Palmeiras', shortName: 'PAL', countryId: 'bra', divisionId: 'bra_a', stateCode: 'SP',
    city: 'São Paulo', stadiumName: 'Allianz Parque', stadiumCapacity: 43713, fanbaseSize: 92, fanCount: 21000000,
    budget: 260000000, reputation: 88, colors: ['#006437', '#FFFFFF', '#D4AF37'], crestShape: 'classic', crestPattern: 'solid',
    kitPattern: 'solid', awayKitPattern: 'solid', awayKitColors: ['#FFFFFF', '#006437', '#D4AF37'], thirdKitPattern: 'chevron', thirdKitColors: ['#0F3D2E', '#D4AF37', '#FFFFFF'],
    rivals: ['cor', 'sao', 'san', 'fla'],
    realTitles: [
      { competition: 'Brasileirão Série A', count: 12, years: [1960, 1967, 1969, 1972, 1973, 1993, 1994, 2016, 2018, 2022, 2023], isSimulated: false },
      { competition: 'Copa Libertadores', count: 3, years: [1999, 2020, 2021], isSimulated: false },
    ],
    boardExpectation: 'Brigar pelo título da Série A, Copa do Brasil e Libertadores',
  },
  {
    id: 'bot', name: 'Botafogo FR', shortName: 'BOT', countryId: 'bra', divisionId: 'bra_a', stateCode: 'RJ',
    city: 'Rio de Janeiro', stadiumName: 'Estádio Nilton Santos', stadiumCapacity: 44661, fanbaseSize: 78, fanCount: 4500000,
    budget: 115000000, reputation: 82, colors: ['#111111', '#FFFFFF', '#94A3B8'], crestPattern: 'vertical',
    kitPattern: 'vertical', awayKitPattern: 'solid', awayKitColors: ['#FFFFFF', '#111111', '#94A3B8'], thirdKitPattern: 'solid', thirdKitColors: ['#1E293B', '#FFFFFF', '#D4AF37'],
    rivals: ['fla', 'flu', 'vas'],
    realTitles: [
      { competition: 'Brasileirão Série A', count: 3, years: [1968, 1995, 2024], isSimulated: false },
      { competition: 'Copa Libertadores', count: 1, years: [2024], isSimulated: false },
    ],
    boardExpectation: 'Vaga direta na Copa Libertadores',
  },
  {
    id: 'cam', name: 'Atlético Mineiro', shortName: 'CAM', countryId: 'bra', divisionId: 'bra_a', stateCode: 'MG',
    city: 'Belo Horizonte', stadiumName: 'Arena MRV', stadiumCapacity: 46000, fanbaseSize: 84, fanCount: 9500000,
    budget: 58000000, reputation: 82, colors: ['#111111', '#FFFFFF', '#D4AF37'], crestPattern: 'vertical',
    kitPattern: 'vertical', awayKitPattern: 'solid', awayKitColors: ['#FFFFFF', '#111111', '#D4AF37'], thirdKitPattern: 'sash', thirdKitColors: ['#111111', '#D4AF37', '#FFFFFF'],
    rivals: ['cru', 'fla', 'ame'],
    realTitles: [
      { competition: 'Brasileirão Série A', count: 3, years: [1937, 1971, 2021], isSimulated: false },
      { competition: 'Copa Libertadores', count: 1, years: [2013], isSimulated: false },
    ],
    boardExpectation: 'Terminar no G4 do Brasileirão Série A',
  },
  {
    id: 'sao', name: 'São Paulo FC', shortName: 'SAO', countryId: 'bra', divisionId: 'bra_a', stateCode: 'SP',
    city: 'São Paulo', stadiumName: 'MorumBIS', stadiumCapacity: 66795, fanbaseSize: 91, fanCount: 18500000,
    budget: 42000000, reputation: 82, colors: ['#FFFFFF', '#DC2626', '#111111'], crestShape: 'classic', crestPattern: 'tricolor_horizontal',
    kitPattern: 'tricolor_horizontal', awayKitPattern: 'tricolor_vertical', awayKitColors: ['#DC2626', '#111111', '#FFFFFF'], thirdKitPattern: 'solid', thirdKitColors: ['#111111', '#DC2626', '#FFFFFF'],
    rivals: ['pal', 'cor', 'san'],
    realTitles: [
      { competition: 'Brasileirão Série A', count: 6, years: [1977, 1986, 1991, 2006, 2007, 2008], isSimulated: false },
      { competition: 'Copa Libertadores', count: 3, years: [1992, 1993, 2005], isSimulated: false },
      { competition: 'Mundial de Clubes', count: 3, years: [1992, 1993, 2005], isSimulated: false },
    ],
    boardExpectation: 'Classificar para a Copa Libertadores',
  },
  {
    id: 'cor', name: 'SC Corinthians', shortName: 'COR', countryId: 'bra', divisionId: 'bra_a', stateCode: 'SP',
    city: 'São Paulo', stadiumName: 'Neo Química Arena', stadiumCapacity: 48905, fanbaseSize: 96, fanCount: 31000000,
    budget: 48000000, reputation: 82, colors: ['#FFFFFF', '#111111', '#D4AF37'], crestShape: 'circle', crestPattern: 'solid',
    kitPattern: 'solid', awayKitPattern: 'vertical', awayKitColors: ['#111111', '#FFFFFF', '#D4AF37'], thirdKitPattern: 'sleeves', thirdKitColors: ['#1E1B18', '#D4AF37', '#FFFFFF'],
    rivals: ['pal', 'sao', 'san'],
    realTitles: [
      { competition: 'Brasileirão Série A', count: 7, years: [1990, 1998, 1999, 2005, 2011, 2015, 2017], isSimulated: false },
      { competition: 'Mundial de Clubes', count: 2, years: [2000, 2012], isSimulated: false },
    ],
    boardExpectation: 'Alcançar o G6 e brigar pela Copa do Brasil',
  },
  {
    id: 'cru', name: 'Cruzeiro EC', shortName: 'CRU', countryId: 'bra', divisionId: 'bra_a', stateCode: 'MG',
    city: 'Belo Horizonte', stadiumName: 'Mineirão', stadiumCapacity: 61927, fanbaseSize: 87, fanCount: 10200000,
    budget: 145000000, reputation: 82, colors: ['#004691', '#FFFFFF', '#93C5FD'], crestShape: 'circle', crestPattern: 'solid',
    kitPattern: 'solid', awayKitPattern: 'solid', awayKitColors: ['#FFFFFF', '#004691', '#93C5FD'], thirdKitPattern: 'solid', thirdKitColors: ['#0A2351', '#D4AF37', '#FFFFFF'],
    rivals: ['cam', 'ame'],
    realTitles: [
      { competition: 'Brasileirão Série A', count: 4, years: [1966, 2003, 2013, 2014], isSimulated: false },
      { competition: 'Copa do Brasil', count: 6, years: [1993, 1996, 2000, 2003, 2017, 2018], isSimulated: false },
    ],
    boardExpectation: 'Brigar pelo topo da tabela e vaga na Libertadores',
  },
  {
    id: 'bah', name: 'EC Bahia', shortName: 'BAH', countryId: 'bra', divisionId: 'bra_a', stateCode: 'BA',
    city: 'Salvador', stadiumName: 'Arena Fonte Nova', stadiumCapacity: 47907, fanbaseSize: 80, fanCount: 5400000,
    budget: 138000000, reputation: 81, colors: ['#00529B', '#DC2626', '#FFFFFF'], crestPattern: 'tricolor_vertical',
    kitPattern: 'tricolor_vertical', awayKitPattern: 'solid', awayKitColors: ['#FFFFFF', '#00529B', '#DC2626'], thirdKitPattern: 'solid', thirdKitColors: ['#0A1931', '#D4AF37', '#00529B'],
    rivals: ['vit'],
    realTitles: [{ competition: 'Brasileirão Série A', count: 2, years: [1959, 1988], isSimulated: false }],
    boardExpectation: 'Vaga na Copa Libertadores',
  },
  {
    id: 'flu', name: 'Fluminense FC', shortName: 'FLU', countryId: 'bra', divisionId: 'bra_a', stateCode: 'RJ',
    city: 'Rio de Janeiro', stadiumName: 'Maracanã', stadiumCapacity: 78838, fanbaseSize: 79, fanCount: 4700000,
    budget: 46000000, reputation: 80, colors: ['#7A1C33', '#006633', '#FFFFFF'], crestPattern: 'tricolor_vertical',
    kitPattern: 'tricolor_vertical', awayKitPattern: 'solid', awayKitColors: ['#FFFFFF', '#7A1C33', '#006633'], thirdKitPattern: 'solid', thirdKitColors: ['#0F3D2E', '#D4AF37', '#7A1C33'],
    rivals: ['fla', 'vas', 'bot'],
    realTitles: [
      { competition: 'Brasileirão Série A', count: 4, years: [1970, 1984, 2010, 2012], isSimulated: false },
      { competition: 'Copa Libertadores', count: 1, years: [2023], isSimulated: false },
    ],
    boardExpectation: 'Metade superior e vaga em torneio continental',
  },
  {
    id: 'gre', name: 'Grêmio FBPA', shortName: 'GRE', countryId: 'bra', divisionId: 'bra_a', stateCode: 'RS',
    city: 'Porto Alegre', stadiumName: 'Arena do Grêmio', stadiumCapacity: 55662, fanbaseSize: 86, fanCount: 9100000,
    budget: 64000000, reputation: 81, colors: ['#0D80BF', '#111111', '#FFFFFF'], crestShape: 'circle', crestPattern: 'tricolor_vertical',
    kitPattern: 'tricolor_vertical', awayKitPattern: 'solid', awayKitColors: ['#FFFFFF', '#0D80BF', '#111111'], thirdKitPattern: 'solid', thirdKitColors: ['#111111', '#0D80BF', '#FFFFFF'],
    rivals: ['int'],
    realTitles: [
      { competition: 'Brasileirão Série A', count: 2, years: [1981, 1996], isSimulated: false },
      { competition: 'Copa Libertadores', count: 3, years: [1983, 1995, 2017], isSimulated: false },
    ],
    boardExpectation: 'Classificação para a Libertadores e campanha forte na Copa do Brasil',
  },
  {
    id: 'int', name: 'SC Internacional', shortName: 'INT', countryId: 'bra', divisionId: 'bra_a', stateCode: 'RS',
    city: 'Porto Alegre', stadiumName: 'Beira-Rio', stadiumCapacity: 50842, fanbaseSize: 85, fanCount: 8200000,
    budget: 54000000, reputation: 80, colors: ['#D91E2A', '#FFFFFF', '#D4AF37'], crestShape: 'circle', crestPattern: 'solid',
    kitPattern: 'solid', awayKitPattern: 'solid', awayKitColors: ['#FFFFFF', '#D91E2A', '#111111'], thirdKitPattern: 'sash', thirdKitColors: ['#111111', '#D91E2A', '#D4AF37'],
    rivals: ['gre'],
    realTitles: [
      { competition: 'Brasileirão Série A', count: 3, years: [1975, 1976, 1979], isSimulated: false },
      { competition: 'Copa Libertadores', count: 2, years: [2006, 2010], isSimulated: false },
    ],
    boardExpectation: 'Fazer campanha segura na Série A e vencer o Grenal',
  },
  {
    id: 'san', name: 'Santos FC', shortName: 'SAN', countryId: 'bra', divisionId: 'bra_a', stateCode: 'SP',
    city: 'Santos', stadiumName: 'Vila Belmiro', stadiumCapacity: 16068, fanbaseSize: 84, fanCount: 6800000,
    budget: 45000000, reputation: 80, colors: ['#FFFFFF', '#111111', '#D4AF37'], crestPattern: 'solid',
    kitPattern: 'solid', awayKitPattern: 'vertical', awayKitColors: ['#111111', '#FFFFFF', '#D4AF37'], thirdKitPattern: 'solid', thirdKitColors: ['#0C4A6E', '#D4AF37', '#FFFFFF'],
    rivals: ['pal', 'cor', 'sao'],
    realTitles: [
      { competition: 'Brasileirão Série A', count: 8, years: [1961, 1962, 1963, 1964, 1965, 1968, 2002, 2004], isSimulated: false },
      { competition: 'Copa Libertadores', count: 3, years: [1962, 1963, 2011], isSimulated: false },
    ],
    boardExpectation: 'Consolidar retorno à elite e brigar por vaga continental',
  },
  {
    id: 'vas', name: 'CR Vasco da Gama', shortName: 'VAS', countryId: 'bra', divisionId: 'bra_a', stateCode: 'RJ',
    city: 'Rio de Janeiro', stadiumName: 'São Januário', stadiumCapacity: 21880, fanbaseSize: 86, fanCount: 9800000,
    budget: 35000000, reputation: 79, colors: ['#111111', '#FFFFFF', '#DC2626'], crestPattern: 'diagonal',
    kitPattern: 'sash', awayKitPattern: 'sash', awayKitColors: ['#FFFFFF', '#111111', '#DC2626'], thirdKitPattern: 'solid', thirdKitColors: ['#7A1C33', '#D4AF37', '#FFFFFF'],
    rivals: ['fla', 'flu', 'bot'],
    realTitles: [
      { competition: 'Brasileirão Série A', count: 4, years: [1974, 1989, 1997, 2000], isSimulated: false },
      { competition: 'Copa Libertadores', count: 1, years: [1998], isSimulated: false },
    ],
    boardExpectation: 'Garantir vaga em competição sul-americana',
  },
  {
    id: 'cap', name: 'Athletico Paranaense', shortName: 'CAP', countryId: 'bra', divisionId: 'bra_a', stateCode: 'PR',
    city: 'Curitiba', stadiumName: 'Ligga Arena', stadiumCapacity: 42372, fanbaseSize: 75, fanCount: 3100000,
    budget: 74000000, reputation: 78, colors: ['#D91E2A', '#111111', '#FFFFFF'], crestPattern: 'diagonal',
    kitPattern: 'sash', awayKitPattern: 'solid', awayKitColors: ['#FFFFFF', '#D91E2A', '#111111'], thirdKitPattern: 'sash', thirdKitColors: ['#111111', '#D91E2A', '#D4AF37'],
    rivals: ['cfc'],
    realTitles: [{ competition: 'Brasileirão Série A', count: 1, years: [2001], isSimulated: false }],
    boardExpectation: 'Consolidar o retorno à Série A com vaga na Sul-Americana',
  },
  {
    id: 'cfc', name: 'Coritiba FBC', shortName: 'CFC', countryId: 'bra', divisionId: 'bra_a', stateCode: 'PR',
    city: 'Curitiba', stadiumName: 'Couto Pereira', stadiumCapacity: 40502, fanbaseSize: 72, fanCount: 2200000,
    budget: 40000000, reputation: 76, colors: ['#006437', '#FFFFFF', '#111111'], crestShape: 'circle', crestPattern: 'horizontal',
    kitPattern: 'hoops', awayKitPattern: 'vertical', awayKitColors: ['#FFFFFF', '#006437', '#111111'], thirdKitPattern: 'solid', thirdKitColors: ['#0F3D2E', '#D4AF37', '#FFFFFF'],
    rivals: ['cap'],
    realTitles: [{ competition: 'Brasileirão Série A', count: 1, years: [1985], isSimulated: false }],
    boardExpectation: 'Permanecer na Série A após o acesso',
  },
  {
    id: 'rbb', name: 'Red Bull Bragantino', shortName: 'RBB', countryId: 'bra', divisionId: 'bra_a', stateCode: 'SP',
    city: 'Bragança Paulista', stadiumName: 'Nabi Abi Chedid', stadiumCapacity: 15010, fanbaseSize: 58, fanCount: 650000,
    budget: 96000000, reputation: 77, colors: ['#FFFFFF', '#D91E2A', '#1E3A8A'], crestPattern: 'solid',
    kitPattern: 'chevron', awayKitPattern: 'solid', awayKitColors: ['#1E3A8A', '#D91E2A', '#FFFFFF'], thirdKitPattern: 'chevron', thirdKitColors: ['#111111', '#D91E2A', '#FACC15'],
    rivals: [],
    realTitles: [],
    boardExpectation: 'Brigar pela metade superior e revelar talentos',
  },
  {
    id: 'mir', name: 'Mirassol FC', shortName: 'MIR', countryId: 'bra', divisionId: 'bra_a', stateCode: 'SP',
    city: 'Mirassol', stadiumName: 'Maião (José Maria de Campos Maia)', stadiumCapacity: 15000, fanbaseSize: 52, fanCount: 380000,
    budget: 28000000, reputation: 75, colors: ['#FACC15', '#15803D', '#FFFFFF'], crestPattern: 'halves',
    kitPattern: 'chevron', awayKitPattern: 'solid', awayKitColors: ['#FFFFFF', '#15803D', '#FACC15'], thirdKitPattern: 'solid', thirdKitColors: ['#15803D', '#FACC15', '#FFFFFF'],
    rivals: ['nov'],
    realTitles: [],
    boardExpectation: 'Manter a competitividade na Série A',
  },
  {
    id: 'vit', name: 'EC Vitória', shortName: 'VIT', countryId: 'bra', divisionId: 'bra_a', stateCode: 'BA',
    city: 'Salvador', stadiumName: 'Barradão', stadiumCapacity: 30793, fanbaseSize: 72, fanCount: 2400000,
    budget: 26000000, reputation: 75, colors: ['#DC2626', '#111111', '#FFFFFF'], crestPattern: 'horizontal',
    kitPattern: 'hoops', awayKitPattern: 'solid', awayKitColors: ['#FFFFFF', '#DC2626', '#111111'], thirdKitPattern: 'solid', thirdKitColors: ['#111111', '#DC2626', '#D4AF37'],
    rivals: ['bah'],
    realTitles: [],
    boardExpectation: 'Garantir permanência na primeira divisão',
  },
  {
    id: 'cha', name: 'Chapecoense', shortName: 'CHA', countryId: 'bra', divisionId: 'bra_a', stateCode: 'SC',
    city: 'Chapecó', stadiumName: 'Arena Condá', stadiumCapacity: 20089, fanbaseSize: 64, fanCount: 920000,
    budget: 16000000, reputation: 74, colors: ['#047857', '#FFFFFF', '#D4AF37'], crestShape: 'circle', crestPattern: 'solid',
    kitPattern: 'solid', awayKitPattern: 'solid', awayKitColors: ['#FFFFFF', '#047857', '#D4AF37'], thirdKitPattern: 'solid', thirdKitColors: ['#064E3B', '#D4AF37', '#FFFFFF'],
    rivals: ['cri', 'ava'],
    realTitles: [{ competition: 'Copa Sul-Americana', count: 1, years: [2016], isSimulated: false }],
    boardExpectation: 'Lutar pela permanência na Série A',
  },
  {
    id: 'rem', name: 'Clube do Remo', shortName: 'REM', countryId: 'bra', divisionId: 'bra_a', stateCode: 'PA',
    city: 'Belém', stadiumName: 'Mangueirão / Baenão', stadiumCapacity: 53635, fanbaseSize: 74, fanCount: 2200000,
    budget: 18500000, reputation: 74, colors: ['#0F172A', '#FFFFFF', '#64748B'], crestPattern: 'solid',
    kitPattern: 'solid', awayKitPattern: 'solid', awayKitColors: ['#FFFFFF', '#0F172A', '#94A3B8'], thirdKitPattern: 'solid', thirdKitColors: ['#1E3A8A', '#D4AF37', '#FFFFFF'],
    rivals: ['pay'],
    realTitles: [],
    boardExpectation: 'Lutar para permanecer na elite após o acesso',
  },
];

export const BRAZIL_SERIE_B_2026: RawClubSeed[] = [
  {
    id: 'for', name: 'Fortaleza EC', shortName: 'FOR', countryId: 'bra', divisionId: 'bra_b', stateCode: 'CE',
    city: 'Fortaleza', stadiumName: 'Arena Castelão', stadiumCapacity: 63903, fanbaseSize: 78, fanCount: 3800000,
    budget: 42000000, reputation: 77, colors: ['#1D4ED8', '#DC2626', '#FFFFFF'], crestPattern: 'tricolor_horizontal',
    kitPattern: 'tricolor_horizontal', awayKitPattern: 'solid', awayKitColors: ['#FFFFFF', '#1D4ED8', '#DC2626'], thirdKitPattern: 'solid', thirdKitColors: ['#0F172A', '#D4AF37', '#1D4ED8'],
    rivals: ['cea'],
    realTitles: [],
    boardExpectation: 'Retornar imediatamente à Série A',
  },
  {
    id: 'cea', name: 'Ceará SC', shortName: 'CEA', countryId: 'bra', divisionId: 'bra_b', stateCode: 'CE',
    city: 'Fortaleza', stadiumName: 'Arena Castelão', stadiumCapacity: 63903, fanbaseSize: 74, fanCount: 2900000,
    budget: 24000000, reputation: 74, colors: ['#111111', '#FFFFFF', '#94A3B8'], crestPattern: 'vertical',
    kitPattern: 'vertical', awayKitPattern: 'solid', awayKitColors: ['#FFFFFF', '#111111', '#94A3B8'], thirdKitPattern: 'solid', thirdKitColors: ['#1E293B', '#D4AF37', '#FFFFFF'],
    rivals: ['for'],
    realTitles: [],
    boardExpectation: 'Brigar pelo G4 e acesso à Série A',
  },
  {
    id: 'spo', name: 'Sport Recife', shortName: 'SPT', countryId: 'bra', divisionId: 'bra_b', stateCode: 'PE',
    city: 'Recife', stadiumName: 'Ilha do Retiro', stadiumCapacity: 26418, fanbaseSize: 76, fanCount: 3300000,
    budget: 28000000, reputation: 74, colors: ['#DC2626', '#111111', '#FACC15'], crestPattern: 'horizontal',
    kitPattern: 'hoops', awayKitPattern: 'solid', awayKitColors: ['#FFFFFF', '#DC2626', '#111111'], thirdKitPattern: 'solid', thirdKitColors: ['#111111', '#FACC15', '#DC2626'],
    rivals: ['nau', 'sta'],
    realTitles: [
      { competition: 'Brasileirão Série A', count: 1, years: [1987], isSimulated: false },
      { competition: 'Copa do Brasil', count: 1, years: [2008], isSimulated: false },
    ],
    boardExpectation: 'Conquistar o acesso à Série A',
  },
  {
    id: 'juv', name: 'EC Juventude', shortName: 'JUV', countryId: 'bra', divisionId: 'bra_b', stateCode: 'RS',
    city: 'Caxias do Sul', stadiumName: 'Alfredo Jaconi', stadiumCapacity: 19924, fanbaseSize: 56, fanCount: 450000,
    budget: 20000000, reputation: 73, colors: ['#15803D', '#FFFFFF', '#111111'], crestShape: 'circle', crestPattern: 'vertical',
    kitPattern: 'vertical', awayKitPattern: 'solid', awayKitColors: ['#FFFFFF', '#15803D', '#111111'], thirdKitPattern: 'solid', thirdKitColors: ['#0F3D2E', '#FFFFFF', '#D4AF37'],
    rivals: ['cax'],
    realTitles: [{ competition: 'Copa do Brasil', count: 1, years: [1999], isSimulated: false }],
    boardExpectation: 'Voltar à primeira divisão',
  },
  {
    id: 'ame', name: 'América Mineiro', shortName: 'AME', countryId: 'bra', divisionId: 'bra_b', stateCode: 'MG',
    city: 'Belo Horizonte', stadiumName: 'Independência', stadiumCapacity: 23018, fanbaseSize: 55, fanCount: 600000,
    budget: 22000000, reputation: 73, colors: ['#047857', '#111111', '#FFFFFF'], crestPattern: 'vertical',
    kitPattern: 'vertical', awayKitPattern: 'solid', awayKitColors: ['#FFFFFF', '#047857', '#111111'], thirdKitPattern: 'solid', thirdKitColors: ['#111111', '#047857', '#FFFFFF'],
    rivals: ['cam', 'cru'],
    realTitles: [],
    boardExpectation: 'Lutar pelo G4 da Série B',
  },
  {
    id: 'cui', name: 'Cuiabá EC', shortName: 'CUI', countryId: 'bra', divisionId: 'bra_b', stateCode: 'MT',
    city: 'Cuiabá', stadiumName: 'Arena Pantanal', stadiumCapacity: 42788, fanbaseSize: 54, fanCount: 420000,
    budget: 25000000, reputation: 72, colors: ['#FACC15', '#15803D', '#FFFFFF'], crestPattern: 'halves',
    kitPattern: 'vertical', awayKitPattern: 'solid', awayKitColors: ['#FFFFFF', '#15803D', '#FACC15'], thirdKitPattern: 'solid', thirdKitColors: ['#15803D', '#FACC15', '#FFFFFF'],
    rivals: [],
    realTitles: [],
    boardExpectation: 'Brigar pelo retorno à Série A',
  },
  {
    id: 'goi', name: 'Goiás EC', shortName: 'GOI', countryId: 'bra', divisionId: 'bra_b', stateCode: 'GO',
    city: 'Goiânia', stadiumName: 'Serrinha', stadiumCapacity: 14450, fanbaseSize: 67, fanCount: 1600000,
    budget: 20000000, reputation: 72, colors: ['#047857', '#FFFFFF', '#D4AF37'], crestPattern: 'solid',
    kitPattern: 'solid', awayKitPattern: 'solid', awayKitColors: ['#FFFFFF', '#047857', '#111111'], thirdKitPattern: 'solid', thirdKitColors: ['#064E3B', '#D4AF37', '#FFFFFF'],
    rivals: ['acg', 'vil'],
    realTitles: [],
    boardExpectation: 'Disputar o acesso até a última rodada',
  },
  {
    id: 'acg', name: 'Atlético Goianiense', shortName: 'ACG', countryId: 'bra', divisionId: 'bra_b', stateCode: 'GO',
    city: 'Goiânia', stadiumName: 'Antônio Accioly', stadiumCapacity: 12500, fanbaseSize: 58, fanCount: 650000,
    budget: 15000000, reputation: 71, colors: ['#DC2626', '#111111', '#FFFFFF'], crestPattern: 'horizontal',
    kitPattern: 'hoops', awayKitPattern: 'solid', awayKitColors: ['#FFFFFF', '#DC2626', '#111111'], thirdKitPattern: 'solid', thirdKitColors: ['#111111', '#DC2626', '#D4AF37'],
    rivals: ['goi', 'vil'],
    realTitles: [],
    boardExpectation: 'Metade superior da Série B',
  },
  {
    id: 'cri', name: 'Criciúma EC', shortName: 'CRI', countryId: 'bra', divisionId: 'bra_b', stateCode: 'SC',
    city: 'Criciúma', stadiumName: 'Heriberto Hülse', stadiumCapacity: 19225, fanbaseSize: 59, fanCount: 750000,
    budget: 18000000, reputation: 71, colors: ['#FACC15', '#111111', '#FFFFFF'], crestPattern: 'horizontal',
    kitPattern: 'hoops', awayKitPattern: 'solid', awayKitColors: ['#FFFFFF', '#111111', '#FACC15'], thirdKitPattern: 'solid', thirdKitColors: ['#111111', '#FACC15', '#FFFFFF'],
    rivals: ['ava', 'cha'],
    realTitles: [{ competition: 'Copa do Brasil', count: 1, years: [1991], isSimulated: false }],
    boardExpectation: 'Competir pelo acesso à Série A',
  },
  {
    id: 'nov', name: 'Grêmio Novorizontino', shortName: 'NOV', countryId: 'bra', divisionId: 'bra_b', stateCode: 'SP',
    city: 'Novo Horizonte', stadiumName: 'Jorge Ismael de Biasi', stadiumCapacity: 12398, fanbaseSize: 48, fanCount: 220000,
    budget: 16000000, reputation: 71, colors: ['#FACC15', '#111111', '#FFFFFF'], crestPattern: 'horizontal',
    kitPattern: 'hoops', awayKitPattern: 'solid', awayKitColors: ['#111111', '#FACC15', '#FFFFFF'], thirdKitPattern: 'solid', thirdKitColors: ['#FFFFFF', '#111111', '#FACC15'],
    rivals: ['mir'],
    realTitles: [],
    boardExpectation: 'Brigar pelo G4',
  },
  {
    id: 'vil', name: 'Vila Nova FC', shortName: 'VIL', countryId: 'bra', divisionId: 'bra_b', stateCode: 'GO',
    city: 'Goiânia', stadiumName: 'OBA (Onésio Brasileiro Alvarenga)', stadiumCapacity: 11788, fanbaseSize: 64, fanCount: 1100000,
    budget: 11000000, reputation: 70, colors: ['#DC2626', '#FFFFFF', '#111111'], crestPattern: 'solid',
    kitPattern: 'solid', awayKitPattern: 'solid', awayKitColors: ['#FFFFFF', '#DC2626', '#111111'], thirdKitPattern: 'solid', thirdKitColors: ['#111111', '#DC2626', '#FFFFFF'],
    rivals: ['goi', 'acg'],
    realTitles: [],
    boardExpectation: 'Metade superior da tabela',
  },
  {
    id: 'crb', name: 'CRB', shortName: 'CRB', countryId: 'bra', divisionId: 'bra_b', stateCode: 'AL',
    city: 'Maceió', stadiumName: 'Rei Pelé', stadiumCapacity: 17126, fanbaseSize: 62, fanCount: 950000,
    budget: 12000000, reputation: 70, colors: ['#DC2626', '#FFFFFF', '#111111'], crestPattern: 'horizontal',
    kitPattern: 'sash', awayKitPattern: 'solid', awayKitColors: ['#FFFFFF', '#DC2626', '#111111'], thirdKitPattern: 'solid', thirdKitColors: ['#111111', '#DC2626', '#D4AF37'],
    rivals: ['csa'],
    realTitles: [],
    boardExpectation: 'Consolidar posição no top 10',
  },
  {
    id: 'ava', name: 'Avaí FC', shortName: 'AVA', countryId: 'bra', divisionId: 'bra_b', stateCode: 'SC',
    city: 'Florianópolis', stadiumName: 'Ressacada', stadiumCapacity: 17800, fanbaseSize: 60, fanCount: 720000,
    budget: 11500000, reputation: 70, colors: ['#0284C7', '#FFFFFF', '#0F172A'], crestPattern: 'vertical',
    kitPattern: 'vertical', awayKitPattern: 'solid', awayKitColors: ['#FFFFFF', '#0284C7', '#0F172A'], thirdKitPattern: 'solid', thirdKitColors: ['#0F172A', '#0284C7', '#FFFFFF'],
    rivals: ['fig', 'cri'],
    realTitles: [],
    boardExpectation: 'Brigar na metade superior da Série B',
  },
  {
    id: 'ope', name: 'Operário Ferroviário', shortName: 'OPE', countryId: 'bra', divisionId: 'bra_b', stateCode: 'PR',
    city: 'Ponta Grossa', stadiumName: 'Germano Krüger', stadiumCapacity: 10632, fanbaseSize: 52, fanCount: 310000,
    budget: 8500000, reputation: 69, colors: ['#111111', '#FFFFFF', '#94A3B8'], crestPattern: 'vertical',
    kitPattern: 'vertical', awayKitPattern: 'solid', awayKitColors: ['#FFFFFF', '#111111', '#94A3B8'], thirdKitPattern: 'solid', thirdKitColors: ['#334155', '#FFFFFF', '#111111'],
    rivals: [],
    realTitles: [],
    boardExpectation: 'Permanecer com tranquilidade na Série B',
  },
  {
    id: 'bsp', name: 'Botafogo-SP', shortName: 'BSP', countryId: 'bra', divisionId: 'bra_b', stateCode: 'SP',
    city: 'Ribeirão Preto', stadiumName: 'Santa Cruz (Arena Nicnet)', stadiumCapacity: 29292, fanbaseSize: 55, fanCount: 450000,
    budget: 8000000, reputation: 69, colors: ['#DC2626', '#111111', '#FFFFFF'], crestPattern: 'tricolor_horizontal',
    kitPattern: 'tricolor_horizontal', awayKitPattern: 'solid', awayKitColors: ['#FFFFFF', '#DC2626', '#111111'], thirdKitPattern: 'solid', thirdKitColors: ['#111111', '#DC2626', '#FFFFFF'],
    rivals: [],
    realTitles: [],
    boardExpectation: 'Manter a divisão',
  },
  {
    id: 'ath', name: 'Athletic Club', shortName: 'ATH', countryId: 'bra', divisionId: 'bra_b', stateCode: 'MG',
    city: 'São João del-Rei', stadiumName: 'Arena Sicredi', stadiumCapacity: 6000, fanbaseSize: 44, fanCount: 150000,
    budget: 7500000, reputation: 69, colors: ['#111111', '#FFFFFF', '#D4AF37'], crestPattern: 'vertical',
    kitPattern: 'vertical', awayKitPattern: 'solid', awayKitColors: ['#FFFFFF', '#111111', '#D4AF37'], thirdKitPattern: 'solid', thirdKitColors: ['#1E293B', '#D4AF37', '#FFFFFF'],
    rivals: [],
    realTitles: [],
    boardExpectation: 'Permanência na Série B',
  },
  {
    id: 'pon', name: 'AA Ponte Preta', shortName: 'PON', countryId: 'bra', divisionId: 'bra_b', stateCode: 'SP',
    city: 'Campinas', stadiumName: 'Moisés Lucarelli', stadiumCapacity: 17728, fanbaseSize: 64, fanCount: 950000,
    budget: 9500000, reputation: 70, colors: ['#FFFFFF', '#111111', '#94A3B8'], crestPattern: 'diagonal',
    kitPattern: 'sash', awayKitPattern: 'sash', awayKitColors: ['#111111', '#FFFFFF', '#94A3B8'], thirdKitPattern: 'solid', thirdKitColors: ['#1E293B', '#FFFFFF', '#D4AF37'],
    rivals: ['gua'],
    realTitles: [],
    boardExpectation: 'Consolidar retorno à Série B',
  },
  {
    id: 'nau', name: 'Clube Náutico', shortName: 'NAU', countryId: 'bra', divisionId: 'bra_b', stateCode: 'PE',
    city: 'Recife', stadiumName: 'Aflitos', stadiumCapacity: 19800, fanbaseSize: 68, fanCount: 1500000,
    budget: 9000000, reputation: 70, colors: ['#DC2626', '#FFFFFF', '#111111'], crestPattern: 'vertical',
    kitPattern: 'vertical', awayKitPattern: 'solid', awayKitColors: ['#FFFFFF', '#DC2626', '#111111'], thirdKitPattern: 'solid', thirdKitColors: ['#7F1D1D', '#FFFFFF', '#D4AF37'],
    rivals: ['spo', 'sta'],
    realTitles: [],
    boardExpectation: 'Permanecer na Série B após o acesso',
  },
  {
    id: 'lon', name: 'Londrina EC', shortName: 'LON', countryId: 'bra', divisionId: 'bra_b', stateCode: 'PR',
    city: 'Londrina', stadiumName: 'Estádio do Café', stadiumCapacity: 30000, fanbaseSize: 56, fanCount: 480000,
    budget: 7500000, reputation: 69, colors: ['#0EA5E9', '#FFFFFF', '#0369A1'], crestPattern: 'vertical',
    kitPattern: 'vertical', awayKitPattern: 'solid', awayKitColors: ['#FFFFFF', '#0EA5E9', '#0369A1'], thirdKitPattern: 'solid', thirdKitColors: ['#0F172A', '#0EA5E9', '#FFFFFF'],
    rivals: ['mar'],
    realTitles: [],
    boardExpectation: 'Permanência segura na Série B',
  },
  {
    id: 'sbe', name: 'São Bernardo FC', shortName: 'SBE', countryId: 'bra', divisionId: 'bra_b', stateCode: 'SP',
    city: 'São Bernardo do Campo', stadiumName: 'Primeiro de Maio', stadiumCapacity: 15159, fanbaseSize: 47, fanCount: 210000,
    budget: 9000000, reputation: 70, colors: ['#FACC15', '#111111', '#FFFFFF'], crestPattern: 'halves',
    kitPattern: 'halves', awayKitPattern: 'solid', awayKitColors: ['#FFFFFF', '#111111', '#FACC15'], thirdKitPattern: 'solid', thirdKitColors: ['#111111', '#FACC15', '#FFFFFF'],
    rivals: [],
    realTitles: [],
    boardExpectation: 'Manutenção na Série B',
  },
];

export const BRAZIL_SERIE_C_2026: RawClubSeed[] = [
  { id: 'pay', name: 'Paysandu SC', shortName: 'PAY', countryId: 'bra', divisionId: 'bra_c', stateCode: 'PA', city: 'Belém', stadiumName: 'Curuzu', stadiumCapacity: 16200, fanbaseSize: 73, fanCount: 2300000, budget: 7500000, reputation: 69, colors: ['#0EA5E9', '#FFFFFF', '#0369A1'], crestPattern: 'vertical', kitPattern: 'vertical', rivals: ['rem'], boardExpectation: 'Retornar à Série B' },
  { id: 'gua', name: 'Guarani FC', shortName: 'GUA', countryId: 'bra', divisionId: 'bra_c', stateCode: 'SP', city: 'Campinas', stadiumName: 'Brinco de Ouro', stadiumCapacity: 29130, fanbaseSize: 65, fanCount: 1000000, budget: 6000000, reputation: 69, colors: ['#15803D', '#FFFFFF', '#D4AF37'], crestPattern: 'solid', kitPattern: 'solid', rivals: ['pon'], realTitles: [{ competition: 'Brasileirão Série A', count: 1, years: [1978], isSimulated: false }], boardExpectation: 'Subir para a Série B' },
  { id: 'sta', name: 'Santa Cruz FC', shortName: 'STA', countryId: 'bra', divisionId: 'bra_c', stateCode: 'PE', city: 'Recife', stadiumName: 'Arruda', stadiumCapacity: 60044, fanbaseSize: 76, fanCount: 3400000, budget: 6500000, reputation: 69, colors: ['#DC2626', '#111111', '#FFFFFF'], crestPattern: 'tricolor_horizontal', kitPattern: 'tricolor_horizontal', rivals: ['spo', 'nau'], boardExpectation: 'Conquistar o acesso à Série B' },
  { id: 'mar', name: 'Maringá FC', shortName: 'MAR', countryId: 'bra', divisionId: 'bra_c', stateCode: 'PR', city: 'Maringá', stadiumName: 'Willie Davids', stadiumCapacity: 16226, fanbaseSize: 52, fanCount: 320000, budget: 4800000, reputation: 69, colors: ['#15803D', '#111111', '#FFFFFF'], crestPattern: 'tricolor_vertical', kitPattern: 'tricolor_vertical', rivals: ['lon'], boardExpectation: 'Chegar ao quadrangular final' },
  { id: 'fer', name: 'Ferroviária', shortName: 'FER', countryId: 'bra', divisionId: 'bra_c', stateCode: 'SP', city: 'Araraquara', stadiumName: 'Fonte Luminosa', stadiumCapacity: 20950, fanbaseSize: 53, fanCount: 340000, budget: 5200000, reputation: 68, colors: ['#7A1C33', '#FFFFFF', '#D4AF37'], crestPattern: 'solid', kitPattern: 'solid', boardExpectation: 'Brigar pelo acesso à Série B' },
  { id: 'ama', name: 'Amazonas FC', shortName: 'AMA', countryId: 'bra', divisionId: 'bra_c', stateCode: 'AM', city: 'Manaus', stadiumName: 'Arena da Amazônia', stadiumCapacity: 44000, fanbaseSize: 55, fanCount: 410000, budget: 5500000, reputation: 68, colors: ['#FACC15', '#111111', '#FFFFFF'], crestPattern: 'horizontal', kitPattern: 'hoops', boardExpectation: 'Retornar à Série B' },
  { id: 'vol', name: 'Volta Redonda FC', shortName: 'VRE', countryId: 'bra', divisionId: 'bra_c', stateCode: 'RJ', city: 'Volta Redonda', stadiumName: 'Raulino de Oliveira', stadiumCapacity: 20255, fanbaseSize: 48, fanCount: 220000, budget: 4200000, reputation: 68, colors: ['#FACC15', '#111111', '#FFFFFF'], crestPattern: 'horizontal', kitPattern: 'hoops', boardExpectation: 'Avançar para a 2ª fase' },
  { id: 'fig', name: 'Figueirense FC', shortName: 'FIG', countryId: 'bra', divisionId: 'bra_c', stateCode: 'SC', city: 'Florianópolis', stadiumName: 'Orlando Scarpelli', stadiumCapacity: 19584, fanbaseSize: 61, fanCount: 780000, budget: 4000000, reputation: 68, colors: ['#111111', '#FFFFFF', '#94A3B8'], crestPattern: 'vertical', kitPattern: 'vertical', rivals: ['ava'], boardExpectation: 'Chegar ao quadrangular do acesso' },
  { id: 'itu', name: 'Ituano FC', shortName: 'ITU', countryId: 'bra', divisionId: 'bra_c', stateCode: 'SP', city: 'Itu', stadiumName: 'Novelli Júnior', stadiumCapacity: 18560, fanbaseSize: 47, fanCount: 200000, budget: 3800000, reputation: 67, colors: ['#DC2626', '#111111', '#FFFFFF'], crestPattern: 'horizontal', kitPattern: 'hoops', boardExpectation: 'Classificar entre os 8 melhores' },
  { id: 'cax', name: 'SER Caxias', shortName: 'CAX', countryId: 'bra', divisionId: 'bra_c', stateCode: 'RS', city: 'Caxias do Sul', stadiumName: 'Centenário', stadiumCapacity: 22132, fanbaseSize: 52, fanCount: 310000, budget: 3500000, reputation: 67, colors: ['#7A1C33', '#FFFFFF', '#D4AF37'], crestPattern: 'solid', kitPattern: 'solid', rivals: ['juv'], boardExpectation: 'Vaga no quadrangular' },
  { id: 'bru', name: 'Brusque FC', shortName: 'BRU', countryId: 'bra', divisionId: 'bra_c', stateCode: 'SC', city: 'Brusque', stadiumName: 'Augusto Bauer', stadiumCapacity: 5000, fanbaseSize: 46, fanCount: 180000, budget: 3600000, reputation: 67, colors: ['#FACC15', '#15803D', '#DC2626'], crestPattern: 'tricolor_horizontal', kitPattern: 'chevron', boardExpectation: 'Permanecer com folga e brigar pelo G8' },
  { id: 'bpb', name: 'Botafogo-PB', shortName: 'BPB', countryId: 'bra', divisionId: 'bra_c', stateCode: 'PB', city: 'João Pessoa', stadiumName: 'Almeidão', stadiumCapacity: 25770, fanbaseSize: 57, fanCount: 550000, budget: 3400000, reputation: 67, colors: ['#111111', '#FFFFFF', '#DC2626'], crestPattern: 'vertical', kitPattern: 'vertical', boardExpectation: 'Classificar ao quadrangular' },
  { id: 'ypi', name: 'Ypiranga FC', shortName: 'YPI', countryId: 'bra', divisionId: 'bra_c', stateCode: 'RS', city: 'Erechim', stadiumName: 'Colosso da Lagoa', stadiumCapacity: 22000, fanbaseSize: 46, fanCount: 190000, budget: 3000000, reputation: 66, colors: ['#FACC15', '#15803D', '#FFFFFF'], crestPattern: 'halves', kitPattern: 'solid', boardExpectation: 'Metade superior da tabela' },
  { id: 'con', name: 'AD Confiança', shortName: 'CON', countryId: 'bra', divisionId: 'bra_c', stateCode: 'SE', city: 'Aracaju', stadiumName: 'Batistão', stadiumCapacity: 15575, fanbaseSize: 53, fanCount: 380000, budget: 2800000, reputation: 66, colors: ['#1D4ED8', '#FFFFFF', '#0F172A'], crestPattern: 'solid', kitPattern: 'solid', boardExpectation: 'Permanecer na Série C' },
  { id: 'flo', name: 'Floresta EC', shortName: 'FLO', countryId: 'bra', divisionId: 'bra_c', stateCode: 'CE', city: 'Fortaleza', stadiumName: 'Presidente Vargas', stadiumCapacity: 20268, fanbaseSize: 42, fanCount: 110000, budget: 2400000, reputation: 65, colors: ['#15803D', '#FFFFFF', '#111111'], crestPattern: 'solid', kitPattern: 'solid', boardExpectation: 'Evitar o rebaixamento' },
  { id: 'ana', name: 'Anápolis FC', shortName: 'ANA', countryId: 'bra', divisionId: 'bra_c', stateCode: 'GO', city: 'Anápolis', stadiumName: 'Jonas Duarte', stadiumCapacity: 14400, fanbaseSize: 45, fanCount: 160000, budget: 2400000, reputation: 65, colors: ['#DC2626', '#FFFFFF', '#111111'], crestPattern: 'horizontal', kitPattern: 'hoops', boardExpectation: 'Manter-se na Série C' },
  { id: 'ita_se', name: 'AO Itabaiana', shortName: 'ITA', countryId: 'bra', divisionId: 'bra_c', stateCode: 'SE', city: 'Itabaiana', stadiumName: 'Etelvino Mendonça', stadiumCapacity: 10000, fanbaseSize: 44, fanCount: 140000, budget: 2100000, reputation: 65, colors: ['#1D4ED8', '#DC2626', '#FFFFFF'], crestPattern: 'halves', kitPattern: 'tricolor_vertical', boardExpectation: 'Evitar a queda para a Série D' },
  { id: 'int_lim', name: 'Inter de Limeira', shortName: 'INL', countryId: 'bra', divisionId: 'bra_c', stateCode: 'SP', city: 'Limeira', stadiumName: 'Limeirão', stadiumCapacity: 18000, fanbaseSize: 49, fanCount: 240000, budget: 3200000, reputation: 66, colors: ['#111111', '#FFFFFF', '#D4AF37'], crestPattern: 'vertical', kitPattern: 'vertical', boardExpectation: 'Surpreender após o acesso' },
  { id: 'bar_sc', name: 'Barra FC', shortName: 'BAR', countryId: 'bra', divisionId: 'bra_c', stateCode: 'SC', city: 'Balneário Camboriú', stadiumName: 'Arena Barra', stadiumCapacity: 5500, fanbaseSize: 40, fanCount: 95000, budget: 2900000, reputation: 65, colors: ['#0284C7', '#FFFFFF', '#0F172A'], crestPattern: 'solid', kitPattern: 'solid', boardExpectation: 'Permanência na Série C' },
  { id: 'mac_ma', name: 'Maranhão AC', shortName: 'MAC', countryId: 'bra', divisionId: 'bra_c', stateCode: 'MA', city: 'São Luís', stadiumName: 'Castelão (MA)', stadiumCapacity: 40149, fanbaseSize: 50, fanCount: 280000, budget: 2200000, reputation: 65, colors: ['#DC2626', '#1D4ED8', '#FFFFFF'], crestPattern: 'tricolor_horizontal', kitPattern: 'tricolor_horizontal', boardExpectation: 'Manter a divisão' },
];

// 96 Clubs of Série D 2026 — Official Groups A1 to A16 (6 teams each)
interface SerieDSeed {
  id: string;
  name: string;
  shortName: string;
  groupName: string;
  stateCode: string;
  city: string;
  colors: [string, string, string];
  rep?: number;
}

const SERIE_D_2026_LIST: SerieDSeed[] = [
  // Grupo A1
  { id: 'd_manauara', name: 'Manauara EC', shortName: 'MNR', groupName: 'Grupo A1', stateCode: 'AM', city: 'Manaus', colors: ['#FACC15', '#15803D', '#111111'], rep: 63 },
  { id: 'd_nacional_am', name: 'Nacional-AM', shortName: 'NAC', groupName: 'Grupo A1', stateCode: 'AM', city: 'Manaus', colors: ['#1D4ED8', '#FFFFFF', '#D4AF37'], rep: 64 },
  { id: 'd_sraimundo_rr', name: 'São Raimundo-RR', shortName: 'SRR', groupName: 'Grupo A1', stateCode: 'RR', city: 'Boa Vista', colors: ['#1D4ED8', '#FFFFFF', '#111111'], rep: 61 },
  { id: 'd_mroraima', name: 'Monte Roraima', shortName: 'MRO', groupName: 'Grupo A1', stateCode: 'RR', city: 'Boa Vista', colors: ['#047857', '#FACC15', '#FFFFFF'], rep: 59 },
  { id: 'd_manaus', name: 'Manaus FC', shortName: 'MAN', groupName: 'Grupo A1', stateCode: 'AM', city: 'Manaus', colors: ['#15803D', '#FFFFFF', '#111111'], rep: 64 },
  { id: 'd_gas', name: 'GAS-RR', shortName: 'GAS', groupName: 'Grupo A1', stateCode: 'RR', city: 'Boa Vista', colors: ['#DC2626', '#111111', '#FFFFFF'], rep: 59 },

  // Grupo A2
  { id: 'd_guapore', name: 'Guaporé FC', shortName: 'GUA', groupName: 'Grupo A2', stateCode: 'RO', city: 'Rolim de Moura', colors: ['#15803D', '#FFFFFF', '#FACC15'], rep: 59 },
  { id: 'd_pvelho', name: 'Porto Velho EC', shortName: 'PVE', groupName: 'Grupo A2', stateCode: 'RO', city: 'Porto Velho', colors: ['#0284C7', '#FACC15', '#FFFFFF'], rep: 61 },
  { id: 'd_araguaina', name: 'Araguaína FR', shortName: 'ARA', groupName: 'Grupo A2', stateCode: 'TO', city: 'Araguaína', colors: ['#0284C7', '#FFFFFF', '#111111'], rep: 60 },
  { id: 'd_independencia', name: 'Independência FC', shortName: 'IND', groupName: 'Grupo A2', stateCode: 'AC', city: 'Rio Branco', colors: ['#0284C7', '#FFFFFF', '#111111'], rep: 60 },
  { id: 'd_galvez', name: 'Galvez EC', shortName: 'GAL', groupName: 'Grupo A2', stateCode: 'AC', city: 'Rio Branco', colors: ['#DC2626', '#FFFFFF', '#111111'], rep: 60 },
  { id: 'd_humaita', name: 'Humaitá SC', shortName: 'HUM', groupName: 'Grupo A2', stateCode: 'AC', city: 'Porto Acre', colors: ['#15803D', '#FFFFFF', '#FACC15'], rep: 60 },

  // Grupo A3
  { id: 'd_gama', name: 'SE Gama', shortName: 'GAM', groupName: 'Grupo A3', stateCode: 'DF', city: 'Gama', colors: ['#15803D', '#FFFFFF', '#111111'], rep: 65 },
  { id: 'd_luverdense', name: 'Luverdense EC', shortName: 'LUV', groupName: 'Grupo A3', stateCode: 'MT', city: 'Lucas do Rio Verde', colors: ['#15803D', '#FFFFFF', '#111111'], rep: 64 },
  { id: 'd_brasiliense', name: 'Brasiliense FC', shortName: 'BRS', groupName: 'Grupo A3', stateCode: 'DF', city: 'Taguatinga', colors: ['#FACC15', '#111111', '#FFFFFF'], rep: 64 },
  { id: 'd_aparecidense', name: 'AA Aparecidense', shortName: 'APA', groupName: 'Grupo A3', stateCode: 'GO', city: 'Aparecida de Goiânia', colors: ['#1D4ED8', '#FFFFFF', '#111111'], rep: 64 },
  { id: 'd_primavera_mt', name: 'Primavera AC', shortName: 'PRI', groupName: 'Grupo A3', stateCode: 'MT', city: 'Primavera do Leste', colors: ['#7A1C33', '#FFFFFF', '#111111'], rep: 60 },
  { id: 'd_inhumas', name: 'Inhumas EC', shortName: 'INH', groupName: 'Grupo A3', stateCode: 'GO', city: 'Inhumas', colors: ['#DC2626', '#111111', '#FFFFFF'], rep: 60 },

  // Grupo A4
  { id: 'd_capital_to', name: 'Capital FC', shortName: 'CAP', groupName: 'Grupo A4', stateCode: 'TO', city: 'Palmas', colors: ['#111111', '#FACC15', '#FFFFFF'], rep: 61 },
  { id: 'd_goiatuba', name: 'Goiatuba EC', shortName: 'GTB', groupName: 'Grupo A4', stateCode: 'GO', city: 'Goiatuba', colors: ['#1D4ED8', '#FFFFFF', '#111111'], rep: 63 },
  { id: 'd_ceilandia', name: 'Ceilândia EC', shortName: 'CEI', groupName: 'Grupo A4', stateCode: 'DF', city: 'Ceilândia', colors: ['#111111', '#FFFFFF', '#94A3B8'], rep: 62 },
  { id: 'd_mixto', name: 'Mixto EC', shortName: 'MIX', groupName: 'Grupo A4', stateCode: 'MT', city: 'Cuiabá', colors: ['#111111', '#FFFFFF', '#D4AF37'], rep: 62 },
  { id: 'd_uniao_mt', name: 'União Rondonópolis', shortName: 'UNI', groupName: 'Grupo A4', stateCode: 'MT', city: 'Rondonópolis', colors: ['#DC2626', '#FFFFFF', '#111111'], rep: 62 },
  { id: 'd_operario_vg', name: 'Operário VG', shortName: 'OPV', groupName: 'Grupo A4', stateCode: 'MT', city: 'Várzea Grande', colors: ['#15803D', '#DC2626', '#FFFFFF'], rep: 61 },

  // Grupo A5
  { id: 'd_aguia_pa', name: 'Águia de Marabá', shortName: 'AGM', groupName: 'Grupo A5', stateCode: 'PA', city: 'Marabá', colors: ['#1D4ED8', '#FFFFFF', '#DC2626'], rep: 62 },
  { id: 'd_imperatriz', name: 'Imperatriz', shortName: 'IMP', groupName: 'Grupo A5', stateCode: 'MA', city: 'Imperatriz', colors: ['#DC2626', '#FFFFFF', '#111111'], rep: 62 },
  { id: 'd_oratorio', name: 'Oratório RC', shortName: 'ORA', groupName: 'Grupo A5', stateCode: 'AP', city: 'Macapá', colors: ['#15803D', '#FFFFFF', '#FACC15'], rep: 59 },
  { id: 'd_tocantinopolis', name: 'Tocantinópolis EC', shortName: 'TEC', groupName: 'Grupo A5', stateCode: 'TO', city: 'Tocantinópolis', colors: ['#15803D', '#FFFFFF', '#111111'], rep: 62 },
  { id: 'd_trem', name: 'Trem DC', shortName: 'TRE', groupName: 'Grupo A5', stateCode: 'AP', city: 'Macapá', colors: ['#DC2626', '#111111', '#FFFFFF'], rep: 60 },
  { id: 'd_tunaluso', name: 'Tuna Luso', shortName: 'TUN', groupName: 'Grupo A5', stateCode: 'PA', city: 'Belém', colors: ['#15803D', '#FFFFFF', '#DC2626'], rep: 62 },

  // Grupo A6
  { id: 'd_iape', name: 'IAPE', shortName: 'IAP', groupName: 'Grupo A6', stateCode: 'MA', city: 'São Luís', colors: ['#1D4ED8', '#FACC15', '#FFFFFF'], rep: 59 },
  { id: 'd_iguatu', name: 'AD Iguatu', shortName: 'IGU', groupName: 'Grupo A6', stateCode: 'CE', city: 'Iguatu', colors: ['#1D4ED8', '#FFFFFF', '#111111'], rep: 62 },
  { id: 'd_maracana_ce', name: 'Maracanã-CE', shortName: 'MRC', groupName: 'Grupo A6', stateCode: 'CE', city: 'Maracanaú', colors: ['#1D4ED8', '#FFFFFF', '#FACC15'], rep: 61 },
  { id: 'd_motoclub', name: 'Moto Club', shortName: 'MOT', groupName: 'Grupo A6', stateCode: 'MA', city: 'São Luís', colors: ['#DC2626', '#111111', '#FFFFFF'], rep: 63 },
  { id: 'd_parnahyba', name: 'Parnahyba SC', shortName: 'PAR', groupName: 'Grupo A6', stateCode: 'PI', city: 'Parnaíba', colors: ['#0284C7', '#FFFFFF', '#111111'], rep: 61 },
  { id: 'd_sampaiocorrea', name: 'Sampaio Corrêa', shortName: 'SAM', groupName: 'Grupo A6', stateCode: 'MA', city: 'São Luís', colors: ['#15803D', '#FACC15', '#DC2626'], rep: 65 },

  // Grupo A7
  { id: 'd_altos', name: 'AA Altos', shortName: 'ALT', groupName: 'Grupo A7', stateCode: 'PI', city: 'Altos', colors: ['#15803D', '#FFFFFF', '#111111'], rep: 63 },
  { id: 'd_atl_cearense', name: 'Atlético Cearense', shortName: 'ATC', groupName: 'Grupo A7', stateCode: 'CE', city: 'Fortaleza', colors: ['#0284C7', '#FFFFFF', '#111111'], rep: 62 },
  { id: 'd_ferroviario', name: 'Ferroviário AC', shortName: 'FAC', groupName: 'Grupo A7', stateCode: 'CE', city: 'Fortaleza', colors: ['#DC2626', '#111111', '#FFFFFF'], rep: 64 },
  { id: 'd_fluminense_pi', name: 'Fluminense-PI', shortName: 'FPI', groupName: 'Grupo A7', stateCode: 'PI', city: 'Teresina', colors: ['#7A1C33', '#15803D', '#FFFFFF'], rep: 61 },
  { id: 'd_piaui', name: 'Piauí EC', shortName: 'PIA', groupName: 'Grupo A7', stateCode: 'PI', city: 'Teresina', colors: ['#DC2626', '#111111', '#FFFFFF'], rep: 60 },
  { id: 'd_tirol', name: 'CEFAT Tirol', shortName: 'TIR', groupName: 'Grupo A7', stateCode: 'CE', city: 'Fortaleza', colors: ['#1D4ED8', '#FFFFFF', '#FACC15'], rep: 59 },

  // Grupo A8
  { id: 'd_abc', name: 'ABC FC', shortName: 'ABC', groupName: 'Grupo A8', stateCode: 'RN', city: 'Natal', colors: ['#111111', '#FFFFFF', '#D4AF37'], rep: 65 },
  { id: 'd_america_rn', name: 'América de Natal', shortName: 'ARN', groupName: 'Grupo A8', stateCode: 'RN', city: 'Natal', colors: ['#DC2626', '#FFFFFF', '#111111'], rep: 65 },
  { id: 'd_central', name: 'Central SC', shortName: 'CEN', groupName: 'Grupo A8', stateCode: 'PE', city: 'Caruaru', colors: ['#111111', '#FFFFFF', '#94A3B8'], rep: 62 },
  { id: 'd_laguna', name: 'Laguna SAF', shortName: 'LAG', groupName: 'Grupo A8', stateCode: 'RN', city: 'Tibau do Sul', colors: ['#0284C7', '#15803D', '#FFFFFF'], rep: 59 },
  { id: 'd_maguary', name: 'AA Maguary', shortName: 'MAG', groupName: 'Grupo A8', stateCode: 'PE', city: 'Bonito', colors: ['#0284C7', '#FFFFFF', '#111111'], rep: 60 },
  { id: 'd_sousa', name: 'Sousa EC', shortName: 'SOU', groupName: 'Grupo A8', stateCode: 'PB', city: 'Sousa', colors: ['#15803D', '#FFFFFF', '#111111'], rep: 63 },

  // Grupo A9
  { id: 'd_decisao', name: 'Decisão Sertânia', shortName: 'DEC', groupName: 'Grupo A9', stateCode: 'PE', city: 'Sertânia', colors: ['#1D4ED8', '#FFFFFF', '#DC2626'], rep: 59 },
  { id: 'd_lagarto', name: 'Lagarto FC', shortName: 'LGT', groupName: 'Grupo A9', stateCode: 'SE', city: 'Lagarto', colors: ['#15803D', '#FFFFFF', '#111111'], rep: 61 },
  { id: 'd_retro', name: 'Retrô FC', shortName: 'RET', groupName: 'Grupo A9', stateCode: 'PE', city: 'Camaragibe', colors: ['#1D4ED8', '#FACC15', '#FFFFFF'], rep: 65 },
  { id: 'd_sergipe', name: 'CS Sergipe', shortName: 'SER', groupName: 'Grupo A9', stateCode: 'SE', city: 'Aracaju', colors: ['#DC2626', '#FFFFFF', '#111111'], rep: 63 },
  { id: 'd_serra_branca', name: 'Serra Branca EC', shortName: 'SBR', groupName: 'Grupo A9', stateCode: 'PB', city: 'Campina Grande', colors: ['#0284C7', '#FACC15', '#FFFFFF'], rep: 60 },
  { id: 'd_treze', name: 'Treze FC', shortName: 'TRZ', groupName: 'Grupo A9', stateCode: 'PB', city: 'Campina Grande', colors: ['#111111', '#FFFFFF', '#94A3B8'], rep: 63 },

  // Grupo A10
  { id: 'd_asa', name: 'ASA de Arapiraca', shortName: 'ASA', groupName: 'Grupo A10', stateCode: 'AL', city: 'Arapiraca', colors: ['#111111', '#FFFFFF', '#94A3B8'], rep: 64 },
  { id: 'd_atl_alagoinhas', name: 'Atlético de Alagoinhas', shortName: 'ATA', groupName: 'Grupo A10', stateCode: 'BA', city: 'Alagoinhas', colors: ['#DC2626', '#111111', '#FFFFFF'], rep: 62 },
  { id: 'd_csa', name: 'CSA', shortName: 'CSA', groupName: 'Grupo A10', stateCode: 'AL', city: 'Maceió', colors: ['#1D4ED8', '#FFFFFF', '#0F172A'], rep: 65 },
  { id: 'd_cse', name: 'CSE', shortName: 'CSE', groupName: 'Grupo A10', stateCode: 'AL', city: 'Palmeira dos Índios', colors: ['#DC2626', '#15803D', '#FFFFFF'], rep: 60 },
  { id: 'd_jacuipense', name: 'EC Jacuipense', shortName: 'JAC', groupName: 'Grupo A10', stateCode: 'BA', city: 'Riachão do Jacuípe', colors: ['#7A1C33', '#FFFFFF', '#111111'], rep: 62 },
  { id: 'd_juazeirense', name: 'SD Juazeirense', shortName: 'JUA', groupName: 'Grupo A10', stateCode: 'BA', city: 'Juazeiro', colors: ['#FACC15', '#15803D', '#FFFFFF'], rep: 62 },

  // Grupo A11
  { id: 'd_abecat', name: 'ABECAT Ouvidorense', shortName: 'ABE', groupName: 'Grupo A11', stateCode: 'GO', city: 'Ouvidor', colors: ['#EA580C', '#111111', '#FFFFFF'], rep: 59 },
  { id: 'd_betim', name: 'Betim Futebol', shortName: 'BET', groupName: 'Grupo A11', stateCode: 'MG', city: 'Betim', colors: ['#1D4ED8', '#FFFFFF', '#FACC15'], rep: 62 },
  { id: 'd_crac', name: 'CRAC', shortName: 'CRC', groupName: 'Grupo A11', stateCode: 'GO', city: 'Catalão', colors: ['#0284C7', '#FFFFFF', '#111111'], rep: 62 },
  { id: 'd_ivinhema', name: 'Ivinhema FC', shortName: 'IVI', groupName: 'Grupo A11', stateCode: 'MS', city: 'Ivinhema', colors: ['#0284C7', '#FFFFFF', '#111111'], rep: 59 },
  { id: 'd_operario_ms', name: 'Operário-MS', shortName: 'OMS', groupName: 'Grupo A11', stateCode: 'MS', city: 'Campo Grande', colors: ['#111111', '#FFFFFF', '#94A3B8'], rep: 61 },
  { id: 'd_uberlandia', name: 'Uberlândia EC', shortName: 'UEC', groupName: 'Grupo A11', stateCode: 'MG', city: 'Uberlândia', colors: ['#15803D', '#FFFFFF', '#111111'], rep: 65 },

  // Grupo A12
  { id: 'd_democrata_gv', name: 'Democrata GV', shortName: 'DGV', groupName: 'Grupo A12', stateCode: 'MG', city: 'Governador Valadares', colors: ['#111111', '#FFFFFF', '#94A3B8'], rep: 62 },
  { id: 'd_porto_ba', name: 'Porto Sport Club', shortName: 'PSC', groupName: 'Grupo A12', stateCode: 'BA', city: 'Porto Seguro', colors: ['#0284C7', '#FFFFFF', '#FACC15'], rep: 59 },
  { id: 'd_real_noroeste', name: 'Real Noroeste', shortName: 'RNO', groupName: 'Grupo A12', stateCode: 'ES', city: 'Águia Branca', colors: ['#DC2626', '#FFFFFF', '#111111'], rep: 61 },
  { id: 'd_rio_branco_es', name: 'Rio Branco-ES', shortName: 'RBE', groupName: 'Grupo A12', stateCode: 'ES', city: 'Vitória', colors: ['#111111', '#FFFFFF', '#94A3B8'], rep: 62 },
  { id: 'd_tombense', name: 'Tombense FC', shortName: 'TOM', groupName: 'Grupo A12', stateCode: 'MG', city: 'Tombos', colors: ['#DC2626', '#FFFFFF', '#111111'], rep: 65 },
  { id: 'd_vitoria_es', name: 'Vitória-ES', shortName: 'VES', groupName: 'Grupo A12', stateCode: 'ES', city: 'Vitória', colors: ['#0284C7', '#FFFFFF', '#111111'], rep: 61 },

  // Grupo A13
  { id: 'd_agua_santa', name: 'EC Água Santa', shortName: 'AGS', groupName: 'Grupo A13', stateCode: 'SP', city: 'Diadema', colors: ['#0284C7', '#FFFFFF', '#111111'], rep: 64 },
  { id: 'd_america_rj', name: 'America-RJ', shortName: 'AMR', groupName: 'Grupo A13', stateCode: 'RJ', city: 'Rio de Janeiro', colors: ['#DC2626', '#FFFFFF', '#D4AF37'], rep: 62 },
  { id: 'd_madureira', name: 'Madureira EC', shortName: 'MAD', groupName: 'Grupo A13', stateCode: 'RJ', city: 'Rio de Janeiro', colors: ['#7A1C33', '#0284C7', '#FACC15'], rep: 62 },
  { id: 'd_portuguesa_rj', name: 'Portuguesa-RJ', shortName: 'PRJ', groupName: 'Grupo A13', stateCode: 'RJ', city: 'Rio de Janeiro', colors: ['#DC2626', '#15803D', '#FFFFFF'], rep: 64 },
  { id: 'd_portuguesa_sp', name: 'Portuguesa', shortName: 'LUS', groupName: 'Grupo A13', stateCode: 'SP', city: 'São Paulo', colors: ['#DC2626', '#15803D', '#FFFFFF'], rep: 65 },
  { id: 'd_pouso_alegre', name: 'Pouso Alegre FC', shortName: 'PAF', groupName: 'Grupo A13', stateCode: 'MG', city: 'Pouso Alegre', colors: ['#DC2626', '#111111', '#FFFFFF'], rep: 63 },

  // Grupo A14
  { id: 'd_marica', name: 'Maricá FC', shortName: 'MAR', groupName: 'Grupo A14', stateCode: 'RJ', city: 'Maricá', colors: ['#1D4ED8', '#FFFFFF', '#DC2626'], rep: 61 },
  { id: 'd_noroeste', name: 'EC Noroeste', shortName: 'NOR', groupName: 'Grupo A14', stateCode: 'SP', city: 'Bauru', colors: ['#DC2626', '#FFFFFF', '#111111'], rep: 63 },
  { id: 'd_nova_iguacu', name: 'Nova Iguaçu FC', shortName: 'NIG', groupName: 'Grupo A14', stateCode: 'RJ', city: 'Nova Iguaçu', colors: ['#EA580C', '#FFFFFF', '#111111'], rep: 64 },
  { id: 'd_sampaio_rj', name: 'Sampaio Corrêa-RJ', shortName: 'SCR', groupName: 'Grupo A14', stateCode: 'RJ', city: 'Saquarema', colors: ['#0284C7', '#FACC15', '#FFFFFF'], rep: 61 },
  { id: 'd_velo_clube', name: 'AE Velo Clube', shortName: 'VEL', groupName: 'Grupo A14', stateCode: 'SP', city: 'Rio Claro', colors: ['#DC2626', '#15803D', '#FFFFFF'], rep: 63 },
  { id: 'd_xv_piracicaba', name: 'XV de Piracicaba', shortName: 'XVP', groupName: 'Grupo A14', stateCode: 'SP', city: 'Piracicaba', colors: ['#111111', '#FFFFFF', '#94A3B8'], rep: 63 },

  // Grupo A15
  { id: 'd_cascavel', name: 'FC Cascavel', shortName: 'CAS', groupName: 'Grupo A15', stateCode: 'PR', city: 'Cascavel', colors: ['#FACC15', '#111111', '#FFFFFF'], rep: 63 },
  { id: 'd_cianorte', name: 'Cianorte FC', shortName: 'CIA', groupName: 'Grupo A15', stateCode: 'PR', city: 'Cianorte', colors: ['#1D4ED8', '#FFFFFF', '#111111'], rep: 63 },
  { id: 'd_guarany_bage', name: 'Guarany de Bagé', shortName: 'GBA', groupName: 'Grupo A15', stateCode: 'RS', city: 'Bagé', colors: ['#DC2626', '#FFFFFF', '#111111'], rep: 61 },
  { id: 'd_joinville', name: 'Joinville EC', shortName: 'JEC', groupName: 'Grupo A15', stateCode: 'SC', city: 'Joinville', colors: ['#DC2626', '#111111', '#FFFFFF'], rep: 64 },
  { id: 'd_santa_catarina', name: 'Santa Catarina Clube', shortName: 'SCC', groupName: 'Grupo A15', stateCode: 'SC', city: 'Rio do Sul', colors: ['#1D4ED8', '#FFFFFF', '#DC2626'], rep: 60 },
  { id: 'd_sao_luiz', name: 'EC São Luiz', shortName: 'SLZ', groupName: 'Grupo A15', stateCode: 'RS', city: 'Ijuí', colors: ['#DC2626', '#FFFFFF', '#111111'], rep: 62 },

  // Grupo A16
  { id: 'd_azuriz', name: 'Azuriz FC', shortName: 'AZU', groupName: 'Grupo A16', stateCode: 'PR', city: 'Pato Branco', colors: ['#0284C7', '#FFFFFF', '#111111'], rep: 62 },
  { id: 'd_blumenau', name: 'Blumenau EC', shortName: 'BLU', groupName: 'Grupo A16', stateCode: 'SC', city: 'Blumenau', colors: ['#15803D', '#FFFFFF', '#7A1C33'], rep: 60 },
  { id: 'd_brasil_pelotas', name: 'Brasil de Pelotas', shortName: 'GEB', groupName: 'Grupo A16', stateCode: 'RS', city: 'Pelotas', colors: ['#DC2626', '#111111', '#FFFFFF'], rep: 64 },
  { id: 'd_marcilio_dias', name: 'Marcílio Dias', shortName: 'MDI', groupName: 'Grupo A16', stateCode: 'SC', city: 'Itajaí', colors: ['#DC2626', '#1D4ED8', '#FFFFFF'], rep: 63 },
  { id: 'd_sao_jose_rs', name: 'EC São José', shortName: 'SJO', groupName: 'Grupo A16', stateCode: 'RS', city: 'Porto Alegre', colors: ['#1D4ED8', '#FFFFFF', '#111111'], rep: 64 },
  { id: 'd_sao_joseense', name: 'Independente São Joseense', shortName: 'ISJ', groupName: 'Grupo A16', stateCode: 'PR', city: 'São José dos Pinhais', colors: ['#0284C7', '#111111', '#FFFFFF'], rep: 61 },
];

export const BRAZIL_SERIE_D_2026: RawClubSeed[] = SERIE_D_2026_LIST.map((item) => {
  const rep = item.rep || 61;
  const realisticBudget = Math.round((650000 + Math.max(0, rep - 59) * 240000) / 50000) * 50000;
  return {
    id: item.id,
    name: item.name,
    shortName: item.shortName,
    countryId: 'bra',
    divisionId: 'bra_d',
    groupName: item.groupName,
    stateCode: item.stateCode,
    city: `${item.city} (${item.stateCode})`,
    stadiumName: `Estádio Municipal de ${item.city}`,
    stadiumCapacity: 12000,
    fanbaseSize: 45,
    fanCount: 160000,
    budget: realisticBudget,
    reputation: rep,
    colors: item.colors,
    crestPattern: 'vertical',
    kitPattern: 'solid',
    boardExpectation: 'Classificar entre os 4 do grupo na Série D e buscar vaga na Série C',
  };
});
