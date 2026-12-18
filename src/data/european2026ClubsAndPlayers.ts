import { ClubTitleHistory } from '../types/game';
import { RawClubSeed } from './brazil2026Clubs';

export interface EuropeanPlayerSeed {
  id: string;
  name: string;
  age: number;
  birthDate: string;
  nationality: string;
  heightCm: number;
  preferredFoot: 'Direito' | 'Esquerdo' | 'Ambidestro';
  primaryPosition: 'GOL' | 'ZAG' | 'LD' | 'LE' | 'VOL' | 'MC' | 'MEI' | 'PD' | 'PE' | 'ATA';
  secondaryPositions: ('GOL' | 'ZAG' | 'LD' | 'LE' | 'VOL' | 'MC' | 'MEI' | 'PD' | 'PE' | 'ATA')[];
  overall: number;
  potential: number;
  clubId: string;
  marketValue: number;
  weeklySalary: number;
  contractEndYear: number;
  shirtNumber?: number;
}

type EuroClubTuple = [
  id: string,
  name: string,
  shortName: string,
  countryId: string,
  divisionId: string,
  city: string,
  stadiumName: string,
  stadiumCapacity: number,
  reputation: number,
  budget: number,
  colors: [string, string, string],
  kitPattern: 'solid' | 'vertical' | 'hoops' | 'halves' | 'sash' | 'sleeves' | 'tricolor_vertical' | 'tricolor_horizontal' | 'chevron',
  crestPattern?: 'solid' | 'vertical' | 'horizontal' | 'halves' | 'diagonal' | 'cross' | 'tricolor_vertical' | 'tricolor_horizontal',
  crestShape?: 'shield' | 'circle' | 'diamond' | 'classic' | 'banner'
];

const EURO_TUPLES: EuroClubTuple[] = [
  // ================== INGLATERRA - PREMIER LEAGUE (15 restantes + 5 existentes = 20) ==================
  ['avl', 'Aston Villa', 'AVL', 'eng', 'eng_1', 'Birmingham', 'Villa Park', 42657, 84, 98000000, ['#7A1C33', '#67B8E3', '#FFFFFF'], 'sleeves', 'solid', 'shield'],
  ['new', 'Newcastle United', 'NEW', 'eng', 'eng_1', 'Newcastle', "St. James' Park", 52305, 84, 130000000, ['#111111', '#FFFFFF', '#94A3B8'], 'vertical', 'vertical', 'classic'],
  ['tot', 'Tottenham Hotspur', 'TOT', 'eng', 'eng_1', 'Londres', 'Tottenham Hotspur Stadium', 62850, 85, 135000000, ['#FFFFFF', '#132257', '#94A3B8'], 'solid', 'solid', 'classic'],
  ['bha', 'Brighton & Hove Albion', 'BHA', 'eng', 'eng_1', 'Brighton', 'Amex Stadium', 31876, 80, 75000000, ['#0057B8', '#FFFFFF', '#FACC15'], 'vertical', 'vertical', 'circle'],
  ['whu', 'West Ham United', 'WHU', 'eng', 'eng_1', 'Londres', 'London Stadium', 62500, 79, 68000000, ['#7A263A', '#1BB1E7', '#FFFFFF'], 'sleeves', 'halves', 'shield'],
  ['nfo', 'Nottingham Forest', 'NFO', 'eng', 'eng_1', 'Nottingham', 'City Ground', 30445, 79, 64000000, ['#DD0000', '#FFFFFF', '#111111'], 'solid', 'solid', 'shield'],
  ['bre', 'Brentford FC', 'BRE', 'eng', 'eng_1', 'Londres', 'Gtech Community Stadium', 17250, 78, 52000000, ['#E30613', '#FFFFFF', '#111111'], 'vertical', 'vertical', 'circle'],
  ['ful', 'Fulham FC', 'FUL', 'eng', 'eng_1', 'Londres', 'Craven Cottage', 24500, 78, 56000000, ['#FFFFFF', '#111111', '#DC2626'], 'solid', 'halves', 'shield'],
  ['bou', 'AFC Bournemouth', 'BOU', 'eng', 'eng_1', 'Bournemouth', 'Vitality Stadium', 11307, 78, 54000000, ['#DA291C', '#111111', '#D4AF37'], 'vertical', 'vertical', 'shield'],
  ['cry', 'Crystal Palace', 'CRY', 'eng', 'eng_1', 'Londres', 'Selhurst Park', 25486, 78, 58000000, ['#1B458F', '#C4122E', '#FFFFFF'], 'vertical', 'vertical', 'shield'],
  ['eve', 'Everton FC', 'EVE', 'eng', 'eng_1', 'Liverpool', 'Bramley-Moore Dock', 52888, 78, 55000000, ['#003399', '#FFFFFF', '#FACC15'], 'solid', 'solid', 'shield'],
  ['wol', 'Wolverhampton', 'WOL', 'eng', 'eng_1', 'Wolverhampton', 'Molineux Stadium', 31750, 76, 46000000, ['#FDB913', '#111111', '#FFFFFF'], 'solid', 'solid', 'diamond'],
  ['lei', 'Leicester City', 'LEI', 'eng', 'eng_1', 'Leicester', 'King Power Stadium', 32262, 76, 48000000, ['#003090', '#FFFFFF', '#FDBE11'], 'solid', 'solid', 'circle'],
  ['ips', 'Ipswich Town', 'IPS', 'eng', 'eng_1', 'Ipswich', 'Portman Road', 29673, 74, 38000000, ['#1D4ED8', '#FFFFFF', '#DC2626'], 'solid', 'solid', 'shield'],
  ['sou', 'Southampton FC', 'SOU', 'eng', 'eng_1', 'Southampton', "St Mary's Stadium", 32384, 74, 40000000, ['#D71920', '#FFFFFF', '#111111'], 'vertical', 'vertical', 'shield'],

  // ================== ESPANHA - LA LIGA (17 restantes + 3 existentes = 20) ==================
  ['ath_esp', 'Athletic Club Bilbao', 'ATH', 'esp', 'esp_1', 'Bilbao', 'San Mamés', 53331, 83, 62000000, ['#EE2523', '#FFFFFF', '#111111'], 'vertical', 'vertical', 'shield'],
  ['vil_esp', 'Villarreal CF', 'VIL', 'esp', 'esp_1', 'Villarreal', 'Estadio de la Cerámica', 23008, 82, 58000000, ['#FBE100', '#005187', '#FFFFFF'], 'solid', 'solid', 'shield'],
  ['bet_esp', 'Real Betis', 'BET', 'esp', 'esp_1', 'Sevilha', 'Benito Villamarín', 60721, 81, 48000000, ['#0BB363', '#FFFFFF', '#111111'], 'vertical', 'vertical', 'shield'],
  ['rso_esp', 'Real Sociedad', 'RSO', 'esp', 'esp_1', 'San Sebastián', 'Reale Arena', 39313, 81, 56000000, ['#0067B1', '#FFFFFF', '#D4AF37'], 'vertical', 'vertical', 'shield'],
  ['gir_esp', 'Girona FC', 'GIR', 'esp', 'esp_1', 'Girona', 'Montilivi', 14624, 79, 44000000, ['#CD122D', '#FFFFFF', '#111111'], 'vertical', 'vertical', 'circle'],
  ['sev_esp', 'Sevilla FC', 'SEV', 'esp', 'esp_1', 'Sevilha', 'Ramón Sánchez-Pizjuán', 43883, 80, 42000000, ['#FFFFFF', '#D40026', '#111111'], 'solid', 'halves', 'shield'],
  ['cel_esp', 'RC Celta de Vigo', 'CEL', 'esp', 'esp_1', 'Vigo', 'Balaídos', 24870, 77, 32000000, ['#8AC3EE', '#FFFFFF', '#DC2626'], 'solid', 'solid', 'shield'],
  ['osa_esp', 'CA Osasuna', 'OSA', 'esp', 'esp_1', 'Pamplona', 'El Sadar', 23576, 77, 29000000, ['#D91A21', '#0A1E40', '#D4AF37'], 'solid', 'solid', 'shield'],
  ['mal_esp', 'RCD Mallorca', 'MAL', 'esp', 'esp_1', 'Palma', 'Son Moix', 23142, 76, 28000000, ['#E20613', '#111111', '#D4AF37'], 'solid', 'solid', 'shield'],
  ['val_esp', 'Valencia CF', 'VAL', 'esp', 'esp_1', 'Valência', 'Mestalla', 49430, 78, 34000000, ['#FFFFFF', '#111111', '#F97316'], 'solid', 'solid', 'shield'],
  ['ray_esp', 'Rayo Vallecano', 'RAY', 'esp', 'esp_1', 'Madri', 'Vallecas', 14708, 76, 24000000, ['#FFFFFF', '#E51B24', '#111111'], 'sash', 'diagonal', 'shield'],
  ['get_esp', 'Getafe CF', 'GET', 'esp', 'esp_1', 'Getafe', 'Coliseum', 16500, 75, 25000000, ['#005999', '#FFFFFF', '#D4AF37'], 'solid', 'solid', 'circle'],
  ['esp_esp', 'RCD Espanyol', 'ESP', 'esp', 'esp_1', 'Barcelona', 'RCDE Stadium', 40000, 75, 26000000, ['#007FC8', '#FFFFFF', '#D4AF37'], 'vertical', 'vertical', 'circle'],
  ['ala_esp', 'Deportivo Alavés', 'ALA', 'esp', 'esp_1', 'Vitoria-Gasteiz', 'Mendizorrotza', 19840, 74, 21000000, ['#004A99', '#FFFFFF', '#111111'], 'vertical', 'vertical', 'shield'],
  ['lpa_esp', 'UD Las Palmas', 'LPA', 'esp', 'esp_1', 'Las Palmas', 'Gran Canaria', 32400, 74, 20000000, ['#FACC15', '#1D4ED8', '#FFFFFF'], 'solid', 'solid', 'shield'],
  ['leg_esp', 'CD Leganés', 'LEG', 'esp', 'esp_1', 'Leganés', 'Butarque', 12454, 73, 18000000, ['#FFFFFF', '#1D4ED8', '#15803D'], 'vertical', 'vertical', 'circle'],
  ['vll_esp', 'Real Valladolid', 'VLL', 'esp', 'esp_1', 'Valladolid', 'José Zorrilla', 27618, 73, 19000000, ['#6D28D9', '#FFFFFF', '#D4AF37'], 'vertical', 'vertical', 'shield'],

  // ================== ITÁLIA - SERIE A (17 restantes + 3 existentes = 20) ==================
  ['nap', 'SSC Napoli', 'NAP', 'ita', 'ita_1', 'Nápoles', 'Diego Armando Maradona', 54726, 87, 118000000, ['#12A0D7', '#FFFFFF', '#0F172A'], 'solid', 'solid', 'circle'],
  ['ata', 'Atalanta BC', 'ATA', 'ita', 'ita_1', 'Bérgamo', 'Gewiss Stadium', 24950, 85, 88000000, ['#1E71B8', '#111111', '#FFFFFF'], 'vertical', 'vertical', 'circle'],
  ['rom', 'AS Roma', 'ROM', 'ita', 'ita_1', 'Roma', 'Stadio Olimpico', 70634, 84, 78000000, ['#8E1F2F', '#F0BC42', '#FFFFFF'], 'solid', 'halves', 'shield'],
  ['laz', 'SS Lazio', 'LAZ', 'ita', 'ita_1', 'Roma', 'Stadio Olimpico', 70634, 83, 66000000, ['#87D8F7', '#FFFFFF', '#0F172A'], 'solid', 'solid', 'shield'],
  ['fio', 'ACF Fiorentina', 'FIO', 'ita', 'ita_1', 'Florença', 'Artemio Franchi', 43147, 81, 56000000, ['#482E92', '#FFFFFF', '#D4AF37'], 'solid', 'solid', 'diamond'],
  ['bol_ita', 'Bologna FC', 'BOL', 'ita', 'ita_1', 'Bolonha', "Renato Dall'Ara", 36462, 80, 52000000, ['#9F1F34', '#1A2F48', '#FFFFFF'], 'vertical', 'vertical', 'shield'],
  ['tor_ita', 'Torino FC', 'TOR', 'ita', 'ita_1', 'Turim', 'Olimpico Grande Torino', 28177, 78, 36000000, ['#8A1E03', '#FFFFFF', '#D4AF37'], 'solid', 'solid', 'shield'],
  ['udi_ita', 'Udinese Calcio', 'UDI', 'ita', 'ita_1', 'Udine', 'Bluenergy Stadium', 25144, 77, 32000000, ['#111111', '#FFFFFF', '#D4AF37'], 'vertical', 'vertical', 'circle'],
  ['gen_ita', 'Genoa CFC', 'GEN', 'ita', 'ita_1', 'Gênova', 'Luigi Ferraris', 33205, 76, 28000000, ['#AD1925', '#002E5D', '#FFFFFF'], 'halves', 'halves', 'shield'],
  ['com_ita', 'Como 1907', 'COM', 'ita', 'ita_1', 'Como', 'Giuseppe Sinigaglia', 13602, 77, 65000000, ['#0055A5', '#FFFFFF', '#0F172A'], 'solid', 'solid', 'shield'],
  ['cag_ita', 'Cagliari Calcio', 'CAG', 'ita', 'ita_1', 'Cagliari', 'Unipol Domus', 16416, 75, 22000000, ['#A21826', '#002350', '#FFFFFF'], 'halves', 'halves', 'shield'],
  ['par_ita', 'Parma Calcio', 'PAR', 'ita', 'ita_1', 'Parma', 'Ennio Tardini', 22352, 75, 26000000, ['#FFFFFF', '#111111', '#FACC15'], 'chevron', 'cross', 'shield'],
  ['lec_ita', 'US Lecce', 'LEC', 'ita', 'ita_1', 'Lecce', 'Via del Mare', 31533, 74, 19000000, ['#DC2626', '#FACC15', '#1D4ED8'], 'vertical', 'vertical', 'shield'],
  ['ver_ita', 'Hellas Verona', 'VER', 'ita', 'ita_1', 'Verona', "Marcantonio Bentegodi", 31045, 74, 20000000, ['#1E3A8A', '#FACC15', '#FFFFFF'], 'solid', 'solid', 'shield'],
  ['mon_ita', 'AC Monza', 'MON', 'ita', 'ita_1', 'Monza', 'U-Power Stadium', 17102, 74, 24000000, ['#E30613', '#FFFFFF', '#111111'], 'solid', 'solid', 'shield'],
  ['emp_ita', 'Empoli FC', 'EMP', 'ita', 'ita_1', 'Empoli', 'Carlo Castellani', 16284, 74, 21000000, ['#0057A6', '#FFFFFF', '#0F172A'], 'solid', 'solid', 'shield'],
  ['ven_ita', 'Venezia FC', 'VEN', 'ita', 'ita_1', 'Veneza', 'Pier Luigi Penzo', 11150, 73, 18000000, ['#111111', '#F97316', '#15803D'], 'tricolor_horizontal', 'solid', 'shield'],

  // ================== ALEMANHA - BUNDESLIGA (15 restantes + 3 existentes = 18) ==================
  ['rbl', 'RB Leipzig', 'RBL', 'ger', 'ger_1', 'Leipzig', 'Red Bull Arena', 47069, 85, 115000000, ['#FFFFFF', '#DD0741', '#001F47'], 'solid', 'solid', 'shield'],
  ['stu', 'VfB Stuttgart', 'VFB', 'ger', 'ger_1', 'Stuttgart', 'MHPArena', 60058, 83, 74000000, ['#FFFFFF', '#E32219', '#111111'], 'hoops', 'solid', 'shield'],
  ['ein', 'Eintracht Frankfurt', 'SGE', 'ger', 'ger_1', 'Frankfurt', 'Deutsche Bank Park', 58000, 83, 72000000, ['#111111', '#E1000F', '#FFFFFF'], 'vertical', 'solid', 'circle'],
  ['fre', 'SC Freiburg', 'SCF', 'ger', 'ger_1', 'Freiburg', 'Europa-Park Stadion', 34700, 80, 44000000, ['#111111', '#DC2626', '#FFFFFF'], 'vertical', 'vertical', 'shield'],
  ['mai', 'Mainz 05', 'M05', 'ger', 'ger_1', 'Mainz', 'Mewa Arena', 33305, 79, 36000000, ['#C3141E', '#FFFFFF', '#111111'], 'solid', 'solid', 'circle'],
  ['wol_ger', 'VfL Wolfsburg', 'WOB', 'ger', 'ger_1', 'Wolfsburg', 'Volkswagen Arena', 30000, 79, 62000000, ['#65B32E', '#FFFFFF', '#0F172A'], 'solid', 'solid', 'circle'],
  ['bmg', 'B. Mönchengladbach', 'BMG', 'ger', 'ger_1', 'Mönchengladbach', 'Borussia-Park', 54042, 79, 46000000, ['#FFFFFF', '#111111', '#15803D'], 'solid', 'solid', 'diamond'],
  ['uni_ger', 'Union Berlin', 'FCU', 'ger', 'ger_1', 'Berlim', 'Alte Försterei', 22012, 77, 34000000, ['#EB1923', '#FFFFFF', '#FACC15'], 'solid', 'solid', 'banner'],
  ['wer_ger', 'Werder Bremen', 'SVW', 'ger', 'ger_1', 'Bremen', 'Weserstadion', 42100, 78, 36000000, ['#1D9053', '#FFFFFF', '#0F172A'], 'solid', 'solid', 'diamond'],
  ['aug_ger', 'Augsburg', 'FCA', 'ger', 'ger_1', 'Augsburg', 'WWK Arena', 30660, 76, 28000000, ['#BA3733', '#FFFFFF', '#15803D'], 'tricolor_vertical', 'solid', 'shield'],
  ['hof_ger', 'Hoffenheim', 'TSG', 'ger', 'ger_1', 'Sinsheim', 'PreZero Arena', 30150, 77, 42000000, ['#1C63B7', '#FFFFFF', '#0F172A'], 'solid', 'solid', 'shield'],
  ['hei_ger', 'Heidenheim', 'FCH', 'ger', 'ger_1', 'Heidenheim', 'Voith-Arena', 15000, 75, 22000000, ['#E30613', '#1E3A8A', '#FFFFFF'], 'solid', 'solid', 'shield'],
  ['stp_ger', 'St. Pauli', 'STP', 'ger', 'ger_1', 'Hamburgo', 'Millerntor-Stadion', 29546, 74, 21000000, ['#644123', '#FFFFFF', '#DC2626'], 'solid', 'solid', 'shield'],
  ['kol_ger', 'Köln', 'KOE', 'ger', 'ger_1', 'Colônia', 'RheinEnergieStadion', 50000, 76, 30000000, ['#FFFFFF', '#ED1C24', '#111111'], 'solid', 'solid', 'circle'],
  ['hsv_ger', 'Hamburgo SV', 'HSV', 'ger', 'ger_1', 'Hamburgo', 'Volksparkstadion', 57000, 77, 36000000, ['#FFFFFF', '#005B9A', '#111111'], 'solid', 'diagonal', 'diamond'],

  // ================== FRANÇA - LIGUE 1 (16 restantes + 2 existentes = 18) ==================
  ['mon', 'AS Monaco', 'ASM', 'fra', 'fra_1', 'Mônaco', 'Stade Louis II', 18523, 84, 88000000, ['#E51B22', '#FFFFFF', '#D4AF37'], 'sash', 'diagonal', 'shield'],
  ['lil', 'LOSC Lille', 'LIL', 'fra', 'fra_1', 'Lille', 'Decathlon Arena', 50186, 83, 66000000, ['#E01E13', '#1D2951', '#FFFFFF'], 'solid', 'solid', 'shield'],
  ['lyo', 'Olympique Lyonnais', 'OL', 'fra', 'fra_1', 'Lyon', 'Groupama Stadium', 59186, 82, 54000000, ['#FFFFFF', '#14387F', '#DA291C'], 'vertical', 'solid', 'shield'],
  ['nic', 'OGC Nice', 'OGC', 'fra', 'fra_1', 'Nice', 'Allianz Riviera', 36178, 80, 52000000, ['#D41B22', '#111111', '#FFFFFF'], 'vertical', 'vertical', 'shield'],
  ['len', 'RC Lens', 'RCL', 'fra', 'fra_1', 'Lens', 'Bollaert-Delelis', 38223, 80, 44000000, ['#FACC15', '#DC2626', '#111111'], 'vertical', 'vertical', 'shield'],
  ['str', 'RC Strasbourg', 'STR', 'fra', 'fra_1', 'Estrasburgo', 'Stade de la Meinau', 26109, 78, 48000000, ['#009FE3', '#FFFFFF', '#0F172A'], 'solid', 'solid', 'circle'],
  ['ren', 'Stade Rennais', 'REN', 'fra', 'fra_1', 'Rennes', 'Roazhon Park', 29778, 79, 52000000, ['#DC2626', '#111111', '#FFFFFF'], 'solid', 'solid', 'shield'],
  ['bre_fra', 'Stade Brestois', 'SB29', 'fra', 'fra_1', 'Brest', 'Francis-Le Blé', 15220, 78, 28000000, ['#E30613', '#FFFFFF', '#111111'], 'solid', 'solid', 'shield'],
  ['tou', 'Toulouse FC', 'TFC', 'fra', 'fra_1', 'Toulouse', 'Stadium de Toulouse', 33150, 77, 29000000, ['#6D28D9', '#FFFFFF', '#111111'], 'vertical', 'vertical', 'circle'],
  ['aux', 'AJ Auxerre', 'AJA', 'fra', 'fra_1', 'Auxerre', "Abbé-Deschamps", 18541, 75, 21000000, ['#FFFFFF', '#0055A4', '#D4AF37'], 'solid', 'solid', 'shield'],
  ['rei', 'Stade de Reims', 'SDR', 'fra', 'fra_1', 'Reims', 'Auguste-Delaune', 21029, 76, 26000000, ['#DC2626', '#FFFFFF', '#111111'], 'sleeves', 'solid', 'shield'],
  ['nan', 'FC Nantes', 'FCN', 'fra', 'fra_1', 'Nantes', 'La Beaujoire', 35322, 75, 24000000, ['#FACC15', '#15803D', '#FFFFFF'], 'solid', 'solid', 'shield'],
  ['ang', 'Angers SCO', 'SCO', 'fra', 'fra_1', 'Angers', 'Raymond Kopa', 19800, 73, 16000000, ['#111111', '#FFFFFF', '#D4AF37'], 'vertical', 'vertical', 'shield'],
  ['leh', 'Le Havre AC', 'HAC', 'fra', 'fra_1', 'Le Havre', 'Stade Océane', 25178, 73, 17000000, ['#38BDF8', '#1E3A8A', '#FFFFFF'], 'halves', 'halves', 'shield'],
  ['ase', 'AS Saint-Étienne', 'ASSE', 'fra', 'fra_1', 'Saint-Étienne', 'Geoffroy-Guichard', 41965, 75, 23000000, ['#009246', '#FFFFFF', '#111111'], 'solid', 'solid', 'shield'],
  ['mtp', 'Montpellier HSC', 'MHSC', 'fra', 'fra_1', 'Montpellier', 'La Mosson', 22000, 74, 20000000, ['#1E3A8A', '#F97316', '#FFFFFF'], 'solid', 'solid', 'circle'],

  // ================== PORTUGAL - LIGA PORTUGAL (15 restantes + 3 existentes = 18) ==================
  ['bra_por', 'SC Braga', 'SCB', 'por', 'por_1', 'Braga', 'Estádio Municipal de Braga', 30286, 81, 34000000, ['#E30613', '#FFFFFF', '#D4AF37'], 'sleeves', 'solid', 'shield'],
  ['vit_por', 'Vitória SC', 'VSC', 'por', 'por_1', 'Guimarães', 'D. Afonso Henriques', 30029, 77, 16000000, ['#FFFFFF', '#111111', '#D4AF37'], 'solid', 'solid', 'shield'],
  ['fam_por', 'FC Famalicão', 'FCF', 'por', 'por_1', 'Vila Nova de Famalicão', 'Municipal 22 de Junho', 5186, 75, 14000000, ['#1D4ED8', '#FFFFFF', '#0F172A'], 'solid', 'solid', 'shield'],
  ['mor_por', 'Moreirense FC', 'MFC', 'por', 'por_1', 'Moreira de Cónegos', 'Joaquim de Almeida Freitas', 6150, 74, 10000000, ['#15803D', '#FFFFFF', '#111111'], 'hoops', 'halves', 'shield'],
  ['stc_por', 'CD Santa Clara', 'CDS', 'por', 'por_1', 'Ponta Delgada', 'São Miguel', 12500, 74, 9500000, ['#DC2626', '#FFFFFF', '#111111'], 'solid', 'solid', 'shield'],
  ['est_por', 'Estoril Praia', 'EST', 'por', 'por_1', 'Estoril', 'António Coimbra da Mota', 5094, 73, 10500000, ['#FACC15', '#1D4ED8', '#FFFFFF'], 'solid', 'solid', 'shield'],
  ['cas_por', 'Casa Pia AC', 'CPAC', 'por', 'por_1', 'Lisboa', 'Rio Maior', 7000, 73, 9500000, ['#111111', '#FFFFFF', '#D4AF37'], 'solid', 'solid', 'shield'],
  ['rio_por', 'Rio Ave FC', 'RAFC', 'por', 'por_1', 'Vila do Conde', 'Estádio dos Arcos', 5300, 73, 11000000, ['#15803D', '#FFFFFF', '#111111'], 'vertical', 'vertical', 'shield'],
  ['gil_por', 'Gil Vicente FC', 'GVFC', 'por', 'por_1', 'Barcelos', 'Cidade de Barcelos', 12046, 73, 9500000, ['#DC2626', '#1D4ED8', '#FFFFFF'], 'solid', 'solid', 'shield'],
  ['aro_por', 'FC Arouca', 'FCA', 'por', 'por_1', 'Arouca', 'Municipal de Arouca', 5600, 72, 9000000, ['#FACC15', '#1D4ED8', '#FFFFFF'], 'solid', 'solid', 'shield'],
  ['ama_por', 'Estrela da Amadora', 'CFEC', 'por', 'por_1', 'Amadora', 'José Gomes', 9288, 72, 8500000, ['#FFFFFF', '#DC2626', '#15803D'], 'tricolor_horizontal', 'tricolor_horizontal', 'shield'],
  ['nac_por', 'CD Nacional', 'CDN', 'por', 'por_1', 'Funchal', 'Estádio da Madeira', 5200, 71, 7500000, ['#FFFFFF', '#111111', '#D4AF37'], 'vertical', 'vertical', 'shield'],
  ['avs_por', 'AVS Futebol SAD', 'AVS', 'por', 'por_1', 'Vila das Aves', 'CD das Aves', 6230, 71, 8000000, ['#DC2626', '#FFFFFF', '#111111'], 'solid', 'solid', 'shield'],
  ['boa_por', 'Boavista FC', 'BFC', 'por', 'por_1', 'Porto', 'Estádio do Bessa', 28263, 72, 8000000, ['#111111', '#FFFFFF', '#D4AF37'], 'halves', 'halves', 'shield'],
  ['far_por', 'SC Farense', 'SCF', 'por', 'por_1', 'Faro', 'São Luís', 7000, 71, 7500000, ['#111111', '#FFFFFF', '#D4AF37'], 'halves', 'halves', 'shield'],

  // ================== OUTROS EUROPA (eur_1 - 20 clubes principais para Champions/UEL/UECL) ==================
  ['aja', 'AFC Ajax', 'AJA', 'eur', 'eur_1', 'Amsterdã', 'Johan Cruyff Arena', 55865, 84, 78000000, ['#FFFFFF', '#D2122E', '#111111'], 'vertical', 'solid', 'circle'],
  ['psv', 'PSV Eindhoven', 'PSV', 'eur', 'eur_1', 'Eindhoven', 'Philips Stadion', 35119, 84, 72000000, ['#DC2626', '#FFFFFF', '#111111'], 'vertical', 'vertical', 'shield'],
  ['fey', 'Feyenoord', 'FEY', 'eur', 'eur_1', 'Roterdã', 'De Kuip', 47500, 82, 56000000, ['#E30613', '#FFFFFF', '#111111'], 'halves', 'halves', 'circle'],
  ['az', 'AZ Alkmaar', 'AZ', 'eur', 'eur_1', 'Alkmaar', 'AFAS Stadion', 19500, 78, 34000000, ['#DB0029', '#FFFFFF', '#111111'], 'solid', 'solid', 'shield'],
  ['cbru', 'Club Brugge', 'BRU', 'eur', 'eur_1', 'Bruges', 'Jan Breydel', 29062, 81, 46000000, ['#0055A4', '#111111', '#FFFFFF'], 'vertical', 'vertical', 'shield'],
  ['and', 'RSC Anderlecht', 'AND', 'eur', 'eur_1', 'Bruxelas', 'Lotto Park', 21500, 78, 34000000, ['#5B21B6', '#FFFFFF', '#D4AF37'], 'solid', 'solid', 'shield'],
  ['cel_sco', 'Celtic FC', 'CEL', 'eur', 'eur_1', 'Glasgow', 'Celtic Park', 60411, 81, 48000000, ['#018749', '#FFFFFF', '#111111'], 'hoops', 'solid', 'circle'],
  ['ran_sco', 'Rangers FC', 'RAN', 'eur', 'eur_1', 'Glasgow', 'Ibrox Stadium', 50987, 79, 38000000, ['#1B458F', '#FFFFFF', '#DC2626'], 'solid', 'solid', 'circle'],
  ['gal_tur', 'Galatasaray SK', 'GAL', 'eur', 'eur_1', 'Istambul', 'RAMS Park', 52650, 83, 74000000, ['#A90432', '#FDB912', '#111111'], 'halves', 'halves', 'shield'],
  ['fen_tur', 'Fenerbahçe SK', 'FEN', 'eur', 'eur_1', 'Istambul', 'Şükrü Saracoğlu', 47834, 82, 68000000, ['#FFED00', '#002D72', '#FFFFFF'], 'vertical', 'vertical', 'shield'],
  ['bes_tur', 'Beşiktaş JK', 'BES', 'eur', 'eur_1', 'Istambul', 'Tüpraş Stadyumu', 42590, 79, 40000000, ['#111111', '#FFFFFF', '#DC2626'], 'vertical', 'vertical', 'shield'],
  ['oly_gre', 'Olympiacos FC', 'OLY', 'eur', 'eur_1', 'Pireu', 'Karaiskakis', 33334, 80, 38000000, ['#DF1621', '#FFFFFF', '#D4AF37'], 'vertical', 'vertical', 'circle'],
  ['pao_gre', 'PAOK FC', 'PAOK', 'eur', 'eur_1', 'Salônica', 'Toumba Stadium', 29000, 78, 28000000, ['#111111', '#FFFFFF', '#94A3B8'], 'vertical', 'vertical', 'shield'],
  ['rbs_aut', 'RB Salzburg', 'RBS', 'eur', 'eur_1', 'Salzburgo', 'Red Bull Arena', 30188, 79, 46000000, ['#FFFFFF', '#DB0029', '#1E3A8A'], 'solid', 'solid', 'shield'],
  ['stu_aut', 'Sturm Graz', 'STU', 'eur', 'eur_1', 'Graz', 'Merkur Arena', 16364, 76, 22000000, ['#111111', '#FFFFFF', '#94A3B8'], 'solid', 'solid', 'shield'],
  ['sha_ukr', 'Shakhtar Donetsk', 'SHA', 'eur', 'eur_1', 'Donetsk', 'Donbass Arena', 52518, 80, 44000000, ['#F97316', '#111111', '#FFFFFF'], 'vertical', 'vertical', 'shield'],
  ['din_cro', 'Dinamo Zagreb', 'DZG', 'eur', 'eur_1', 'Zagreb', 'Maksimir', 25000, 78, 30000000, ['#0055A4', '#FFFFFF', '#111111'], 'solid', 'solid', 'shield'],
  ['spa_cze', 'Sparta Praga', 'SPA', 'eur', 'eur_1', 'Praga', 'epet ARENA', 18349, 77, 26000000, ['#9B1B30', '#FFFFFF', '#FACC15'], 'solid', 'solid', 'shield'],
  ['crv_srb', 'Estrela Vermelha', 'CZV', 'eur', 'eur_1', 'Belgrado', 'Rajko Mitić', 51755, 78, 28000000, ['#DC2626', '#FFFFFF', '#1D4ED8'], 'vertical', 'vertical', 'shield'],
  ['cop_den', 'FC Copenhagen', 'FCK', 'eur', 'eur_1', 'Copenhague', 'Parken', 38065, 78, 32000000, ['#FFFFFF', '#0055A4', '#111111'], 'solid', 'solid', 'circle'],
];

export const EUROPEAN_2026_CLUBS: RawClubSeed[] = EURO_TUPLES.map((t) => ({
  id: t[0],
  name: t[1],
  shortName: t[2],
  countryId: t[3],
  divisionId: t[4],
  city: t[5],
  stadiumName: t[6],
  stadiumCapacity: t[7],
  fanbaseSize: Math.min(95, Math.max(54, t[8] - 2)),
  fanCount: Math.round(t[7] * 95),
  budget: t[9],
  reputation: t[8],
  colors: t[10],
  awayKitColors: [t[10][1], t[10][0], t[10][2]],
  thirdKitColors: ['#111827', t[10][0], t[10][2]],
  thirdKitPattern: 'solid',
  crestShape: t[13] || 'shield',
  crestPattern: t[12] || 'solid',
  kitPattern: t[11],
  rivals: [],
  boardExpectation:
    t[8] >= 84
      ? 'Disputar o título nacional e avançar nas competições europeias'
      : t[8] >= 78
      ? 'Conquistar vaga em torneios europeus'
      : 'Consolidar permanência na primeira divisão',
}));

// Clubes paulistas tradicionais para completar o Paulistão Série A1 (16 clubes) e Série A2 (16 clubes)
// Mantidos em reserve_pool para não alterar as Séries A/B/C/D do Brasileirão
export const SP_EXTRA_CLUBS_2026: RawClubSeed[] = [
  { id: 'sp_capivariano', name: 'Capivariano FC', shortName: 'CAP', countryId: 'bra', divisionId: 'reserve_pool', stateCode: 'SP', city: 'Capivari (SP)', stadiumName: 'Arena Capivari', stadiumCapacity: 14651, fanbaseSize: 42, fanCount: 90000, budget: 2400000, reputation: 62, colors: ['#DC2626', '#FFFFFF', '#111111'], crestPattern: 'solid', kitPattern: 'solid', boardExpectation: 'Manter-se na elite paulista' },
  { id: 'sp_primavera', name: 'EC Primavera', shortName: 'PRI', countryId: 'bra', divisionId: 'reserve_pool', stateCode: 'SP', city: 'Indaiatuba (SP)', stadiumName: 'Ítalo Mário Limongi', stadiumCapacity: 7820, fanbaseSize: 41, fanCount: 85000, budget: 2300000, reputation: 62, colors: ['#DC2626', '#111111', '#FFFFFF'], crestPattern: 'tricolor_horizontal', kitPattern: 'tricolor_horizontal', boardExpectation: 'Fazer campanha segura no Paulistão' },
  { id: 'sp_santo_andre', name: 'EC Santo André', shortName: 'STA', countryId: 'bra', divisionId: 'reserve_pool', stateCode: 'SP', city: 'Santo André (SP)', stadiumName: 'Bruno José Daniel', stadiumCapacity: 14185, fanbaseSize: 50, fanCount: 240000, budget: 2200000, reputation: 63, colors: ['#1D4ED8', '#FFFFFF', '#0F172A'], crestPattern: 'solid', kitPattern: 'solid', realTitles: [{ competition: 'Copa do Brasil', count: 1, years: [2004], isSimulated: false }], boardExpectation: 'Buscar o acesso à Série A1 do Paulista' },
  { id: 'sp_sao_bento', name: 'EC São Bento', shortName: 'SBE', countryId: 'bra', divisionId: 'reserve_pool', stateCode: 'SP', city: 'Sorocaba (SP)', stadiumName: 'Walter Ribeiro (CIC)', stadiumCapacity: 13772, fanbaseSize: 49, fanCount: 210000, budget: 1900000, reputation: 62, colors: ['#1D4ED8', '#FFFFFF', '#0F172A'], crestPattern: 'solid', kitPattern: 'solid', boardExpectation: 'Chegar ao mata-mata da Série A2' },
  { id: 'sp_taubate', name: 'EC Taubaté', shortName: 'TAU', countryId: 'bra', divisionId: 'reserve_pool', stateCode: 'SP', city: 'Taubaté (SP)', stadiumName: 'Joaquinzão', stadiumCapacity: 9600, fanbaseSize: 47, fanCount: 160000, budget: 1700000, reputation: 61, colors: ['#0284C7', '#FFFFFF', '#0F172A'], crestPattern: 'solid', kitPattern: 'solid', boardExpectation: 'Brigar pelo G8 da Paulista A2' },
  { id: 'sp_juventus', name: 'CA Juventus', shortName: 'JUV', countryId: 'bra', divisionId: 'reserve_pool', stateCode: 'SP', city: 'São Paulo (SP)', stadiumName: 'Rua Javari', stadiumCapacity: 4000, fanbaseSize: 52, fanCount: 260000, budget: 2000000, reputation: 62, colors: ['#7A1C33', '#FFFFFF', '#D4AF37'], crestPattern: 'solid', kitPattern: 'solid', boardExpectation: 'Avançar às fases finais da Série A2' },
  { id: 'sp_linense', name: 'CA Linense', shortName: 'LIN', countryId: 'bra', divisionId: 'reserve_pool', stateCode: 'SP', city: 'Lins (SP)', stadiumName: 'Gilbertão', stadiumCapacity: 15770, fanbaseSize: 44, fanCount: 110000, budget: 1600000, reputation: 61, colors: ['#DC2626', '#FFFFFF', '#111111'], crestPattern: 'solid', kitPattern: 'solid', boardExpectation: 'Permanecer e buscar o G8 da A2' },
  { id: 'sp_sao_jose', name: 'São José EC', shortName: 'SJC', countryId: 'bra', divisionId: 'reserve_pool', stateCode: 'SP', city: 'São José dos Campos (SP)', stadiumName: 'Martins Pereira', stadiumCapacity: 16500, fanbaseSize: 51, fanCount: 250000, budget: 2200000, reputation: 63, colors: ['#1D4ED8', '#FACC15', '#FFFFFF'], crestPattern: 'solid', kitPattern: 'solid', boardExpectation: 'Subir para a Série A1 do Paulistão' },
  { id: 'sp_oeste', name: 'Oeste FC', shortName: 'OES', countryId: 'bra', divisionId: 'reserve_pool', stateCode: 'SP', city: 'Barueri (SP)', stadiumName: 'Arena Barueri', stadiumCapacity: 31452, fanbaseSize: 44, fanCount: 120000, budget: 1800000, reputation: 62, colors: ['#DC2626', '#111111', '#FFFFFF'], crestPattern: 'horizontal', kitPattern: 'hoops', boardExpectation: 'Lutar pelo retorno à Série A1' },
  { id: 'sp_votuporanguense', name: 'CA Votuporanguense', shortName: 'CAV', countryId: 'bra', divisionId: 'reserve_pool', stateCode: 'SP', city: 'Votuporanga (SP)', stadiumName: 'Plínio Marin', stadiumCapacity: 8145, fanbaseSize: 42, fanCount: 85000, budget: 1600000, reputation: 61, colors: ['#111111', '#FFFFFF', '#94A3B8'], crestPattern: 'vertical', kitPattern: 'vertical', boardExpectation: 'Consolidar-se na Série A2' },
  { id: 'sp_rio_claro', name: 'Rio Claro FC', shortName: 'RCL', countryId: 'bra', divisionId: 'reserve_pool', stateCode: 'SP', city: 'Rio Claro (SP)', stadiumName: 'Schmidtão', stadiumCapacity: 6284, fanbaseSize: 43, fanCount: 95000, budget: 1500000, reputation: 60, colors: ['#0284C7', '#FFFFFF', '#111111'], crestPattern: 'solid', kitPattern: 'solid', boardExpectation: 'Manter a divisão na Série A2' },
  { id: 'sp_monte_azul', name: 'Atlético Monte Azul', shortName: 'AMA', countryId: 'bra', divisionId: 'reserve_pool', stateCode: 'SP', city: 'Monte Azul Paulista (SP)', stadiumName: 'Otacília Patrício Arroyo', stadiumCapacity: 13100, fanbaseSize: 40, fanCount: 65000, budget: 1500000, reputation: 60, colors: ['#1D4ED8', '#FFFFFF', '#FACC15'], crestPattern: 'solid', kitPattern: 'solid', boardExpectation: 'Fazer boa campanha na Série A2' },
  { id: 'sp_sertaozinho', name: 'Sertãozinho FC', shortName: 'SER', countryId: 'bra', divisionId: 'reserve_pool', stateCode: 'SP', city: 'Sertãozinho (SP)', stadiumName: 'Frederico Dalmaso', stadiumCapacity: 7860, fanbaseSize: 43, fanCount: 95000, budget: 1500000, reputation: 60, colors: ['#7A1C33', '#FFFFFF', '#D4AF37'], crestPattern: 'solid', kitPattern: 'solid', boardExpectation: 'Brigar pela vaga no G8 da A2' },
];

// Títulos históricos completos para TODOS os clubes principais (ligas, copas, supercopas, continentais, estaduais e mundiais)
export const EXTRA_REAL_TITLES_BY_CLUB: Record<string, ClubTitleHistory[]> = {
  // BRASIL
  fla: [
    { competition: 'Brasileirão Série A', count: 8, years: [1980, 1982, 1983, 1987, 1992, 2009, 2019, 2020], isSimulated: false },
    { competition: 'Copa Libertadores', count: 4, years: [1981, 2019, 2022, 2025], isSimulated: false },
    { competition: 'Copa do Brasil', count: 5, years: [1990, 2006, 2013, 2022, 2024], isSimulated: false },
    { competition: 'Supercopa Rei', count: 3, years: [2020, 2021, 2025], isSimulated: false },
    { competition: 'Recopa Sul-Americana', count: 1, years: [2020], isSimulated: false },
    { competition: 'Mundial de Clubes', count: 1, years: [1981], isSimulated: false },
    { competition: 'Campeonato Carioca', count: 39, years: [2019, 2020, 2021, 2024, 2025], isSimulated: false },
  ],
  pal: [
    { competition: 'Brasileirão Série A', count: 12, years: [1960, 1967, 1969, 1972, 1973, 1993, 1994, 2016, 2018, 2022, 2023], isSimulated: false },
    { competition: 'Copa do Brasil', count: 4, years: [1998, 2012, 2015, 2020], isSimulated: false },
    { competition: 'Copa Libertadores', count: 3, years: [1999, 2020, 2021], isSimulated: false },
    { competition: 'Supercopa Rei', count: 1, years: [2023], isSimulated: false },
    { competition: 'Recopa Sul-Americana', count: 1, years: [2022], isSimulated: false },
    { competition: 'Campeonato Paulista', count: 26, years: [2020, 2022, 2023, 2024], isSimulated: false },
  ],
  sao: [
    { competition: 'Brasileirão Série A', count: 6, years: [1977, 1986, 1991, 2006, 2007, 2008], isSimulated: false },
    { competition: 'Copa do Brasil', count: 1, years: [2023], isSimulated: false },
    { competition: 'Supercopa Rei', count: 1, years: [2024], isSimulated: false },
    { competition: 'Copa Libertadores', count: 3, years: [1992, 1993, 2005], isSimulated: false },
    { competition: 'Copa Sul-Americana', count: 1, years: [2012], isSimulated: false },
    { competition: 'Recopa Sul-Americana', count: 2, years: [1993, 1994], isSimulated: false },
    { competition: 'Mundial de Clubes', count: 3, years: [1992, 1993, 2005], isSimulated: false },
    { competition: 'Campeonato Paulista', count: 22, years: [2005, 2021], isSimulated: false },
  ],
  cor: [
    { competition: 'Brasileirão Série A', count: 7, years: [1990, 1998, 1999, 2005, 2011, 2015, 2017], isSimulated: false },
    { competition: 'Copa do Brasil', count: 3, years: [1995, 2002, 2009], isSimulated: false },
    { competition: 'Supercopa Rei', count: 1, years: [1991], isSimulated: false },
    { competition: 'Copa Libertadores', count: 1, years: [2012], isSimulated: false },
    { competition: 'Recopa Sul-Americana', count: 1, years: [2013], isSimulated: false },
    { competition: 'Mundial de Clubes', count: 2, years: [2000, 2012], isSimulated: false },
    { competition: 'Campeonato Paulista', count: 31, years: [2017, 2018, 2019, 2025], isSimulated: false },
  ],
  san: [
    { competition: 'Brasileirão Série A', count: 8, years: [1961, 1962, 1963, 1964, 1965, 1968, 2002, 2004], isSimulated: false },
    { competition: 'Copa do Brasil', count: 1, years: [2010], isSimulated: false },
    { competition: 'Copa Libertadores', count: 3, years: [1962, 1963, 2011], isSimulated: false },
    { competition: 'Recopa Sul-Americana', count: 1, years: [2012], isSimulated: false },
    { competition: 'Mundial de Clubes', count: 2, years: [1962, 1963], isSimulated: false },
    { competition: 'Campeonato Paulista', count: 22, years: [2015, 2016], isSimulated: false },
  ],
  bot: [
    { competition: 'Brasileirão Série A', count: 3, years: [1968, 1995, 2024], isSimulated: false },
    { competition: 'Copa Libertadores', count: 1, years: [2024], isSimulated: false },
    { competition: 'Campeonato Carioca', count: 21, years: [2010, 2013, 2018], isSimulated: false },
  ],
  flu: [
    { competition: 'Brasileirão Série A', count: 4, years: [1970, 1984, 2010, 2012], isSimulated: false },
    { competition: 'Copa do Brasil', count: 1, years: [2007], isSimulated: false },
    { competition: 'Copa Libertadores', count: 1, years: [2023], isSimulated: false },
    { competition: 'Recopa Sul-Americana', count: 1, years: [2024], isSimulated: false },
    { competition: 'Campeonato Carioca', count: 33, years: [2022, 2023], isSimulated: false },
  ],
  vas: [
    { competition: 'Brasileirão Série A', count: 4, years: [1974, 1989, 1997, 2000], isSimulated: false },
    { competition: 'Copa do Brasil', count: 1, years: [2011], isSimulated: false },
    { competition: 'Copa Libertadores', count: 1, years: [1998], isSimulated: false },
    { competition: 'Campeonato Carioca', count: 24, years: [2015, 2016], isSimulated: false },
  ],
  cam: [
    { competition: 'Brasileirão Série A', count: 3, years: [1937, 1971, 2021], isSimulated: false },
    { competition: 'Copa do Brasil', count: 2, years: [2014, 2021], isSimulated: false },
    { competition: 'Supercopa Rei', count: 1, years: [2022], isSimulated: false },
    { competition: 'Copa Libertadores', count: 1, years: [2013], isSimulated: false },
    { competition: 'Recopa Sul-Americana', count: 1, years: [2014], isSimulated: false },
    { competition: 'Campeonato Mineiro', count: 50, years: [2023, 2024, 2025], isSimulated: false },
  ],
  cru: [
    { competition: 'Brasileirão Série A', count: 4, years: [1966, 2003, 2013, 2014], isSimulated: false },
    { competition: 'Copa do Brasil', count: 6, years: [1993, 1996, 2000, 2003, 2017, 2018], isSimulated: false },
    { competition: 'Copa Libertadores', count: 2, years: [1976, 1997], isSimulated: false },
    { competition: 'Recopa Sul-Americana', count: 1, years: [1998], isSimulated: false },
    { competition: 'Campeonato Mineiro', count: 38, years: [2018, 2019], isSimulated: false },
  ],
  gre: [
    { competition: 'Brasileirão Série A', count: 2, years: [1981, 1996], isSimulated: false },
    { competition: 'Copa do Brasil', count: 5, years: [1989, 1994, 1997, 2001, 2016], isSimulated: false },
    { competition: 'Supercopa Rei', count: 1, years: [1990], isSimulated: false },
    { competition: 'Copa Libertadores', count: 3, years: [1983, 1995, 2017], isSimulated: false },
    { competition: 'Recopa Sul-Americana', count: 2, years: [1996, 2018], isSimulated: false },
    { competition: 'Mundial de Clubes', count: 1, years: [1983], isSimulated: false },
    { competition: 'Campeonato Gaúcho', count: 43, years: [2022, 2023, 2024], isSimulated: false },
  ],
  int: [
    { competition: 'Brasileirão Série A', count: 3, years: [1975, 1976, 1979], isSimulated: false },
    { competition: 'Copa do Brasil', count: 1, years: [1992], isSimulated: false },
    { competition: 'Copa Libertadores', count: 2, years: [2006, 2010], isSimulated: false },
    { competition: 'Copa Sul-Americana', count: 1, years: [2008], isSimulated: false },
    { competition: 'Recopa Sul-Americana', count: 2, years: [2007, 2011], isSimulated: false },
    { competition: 'Mundial de Clubes', count: 1, years: [2006], isSimulated: false },
    { competition: 'Campeonato Gaúcho', count: 46, years: [2016, 2025], isSimulated: false },
  ],
  cap: [
    { competition: 'Brasileirão Série A', count: 1, years: [2001], isSimulated: false },
    { competition: 'Copa do Brasil', count: 1, years: [2019], isSimulated: false },
    { competition: 'Copa Sul-Americana', count: 2, years: [2018, 2021], isSimulated: false },
    { competition: 'Campeonato Paranaense', count: 28, years: [2023, 2024], isSimulated: false },
  ],
  bah: [
    { competition: 'Brasileirão Série A', count: 2, years: [1959, 1988], isSimulated: false },
    { competition: 'Copa do Nordeste', count: 4, years: [2001, 2002, 2017, 2021], isSimulated: false },
    { competition: 'Campeonato Baiano', count: 51, years: [2023, 2025], isSimulated: false },
  ],
  for: [
    { competition: 'Copa do Nordeste', count: 3, years: [2019, 2022, 2024], isSimulated: false },
    { competition: 'Brasileirão Série B', count: 1, years: [2018], isSimulated: false },
    { competition: 'Campeonato Cearense', count: 46, years: [2021, 2022, 2023], isSimulated: false },
  ],
  cea: [
    { competition: 'Copa do Nordeste', count: 3, years: [2015, 2020, 2023], isSimulated: false },
    { competition: 'Campeonato Cearense', count: 47, years: [2024, 2025], isSimulated: false },
  ],
  spo: [
    { competition: 'Brasileirão Série A', count: 1, years: [1987], isSimulated: false },
    { competition: 'Copa do Brasil', count: 1, years: [2008], isSimulated: false },
    { competition: 'Copa do Nordeste', count: 3, years: [1994, 2000, 2014], isSimulated: false },
    { competition: 'Campeonato Pernambucano', count: 45, years: [2023, 2024, 2025], isSimulated: false },
  ],
  // ARGENTINA & CONMEBOL
  riv: [
    { competition: 'Liga Profesional Argentina', count: 38, years: [2021, 2023], isSimulated: false },
    { competition: 'Copa Argentina', count: 3, years: [2016, 2017, 2019], isSimulated: false },
    { competition: 'Copa Libertadores', count: 4, years: [1986, 1996, 2015, 2018], isSimulated: false },
    { competition: 'Copa Sul-Americana', count: 1, years: [2014], isSimulated: false },
    { competition: 'Recopa Sul-Americana', count: 3, years: [2015, 2016, 2019], isSimulated: false },
    { competition: 'Mundial de Clubes', count: 1, years: [1986], isSimulated: false },
  ],
  boc: [
    { competition: 'Liga Profesional Argentina', count: 35, years: [2020, 2022], isSimulated: false },
    { competition: 'Copa Argentina', count: 4, years: [1969, 2012, 2015, 2020], isSimulated: false },
    { competition: 'Copa Libertadores', count: 6, years: [1977, 1978, 2000, 2001, 2003, 2007], isSimulated: false },
    { competition: 'Copa Sul-Americana', count: 2, years: [2004, 2005], isSimulated: false },
    { competition: 'Recopa Sul-Americana', count: 4, years: [1990, 2005, 2006, 2008], isSimulated: false },
    { competition: 'Mundial de Clubes', count: 3, years: [1977, 2000, 2003], isSimulated: false },
  ],
  rac_arg: [
    { competition: 'Liga Profesional Argentina', count: 18, years: [2014, 2019], isSimulated: false },
    { competition: 'Copa Libertadores', count: 1, years: [1967], isSimulated: false },
    { competition: 'Copa Sul-Americana', count: 1, years: [2024], isSimulated: false },
    { competition: 'Recopa Sul-Americana', count: 1, years: [2025], isSimulated: false },
    { competition: 'Mundial de Clubes', count: 1, years: [1967], isSimulated: false },
  ],
  ind_arg: [
    { competition: 'Liga Profesional Argentina', count: 16, years: [1994, 2002], isSimulated: false },
    { competition: 'Copa Libertadores', count: 7, years: [1964, 1965, 1972, 1973, 1974, 1975, 1984], isSimulated: false },
    { competition: 'Copa Sul-Americana', count: 2, years: [2010, 2017], isSimulated: false },
    { competition: 'Recopa Sul-Americana', count: 1, years: [1995], isSimulated: false },
    { competition: 'Mundial de Clubes', count: 2, years: [1973, 1984], isSimulated: false },
  ],
  pen_uru: [
    { competition: 'Liga AUF Uruguaya', count: 52, years: [2021, 2024], isSimulated: false },
    { competition: 'Copa Libertadores', count: 5, years: [1960, 1961, 1966, 1982, 1987], isSimulated: false },
    { competition: 'Mundial de Clubes', count: 3, years: [1961, 1966, 1982], isSimulated: false },
  ],
  nac_uru: [
    { competition: 'Liga AUF Uruguaya', count: 49, years: [2020, 2022], isSimulated: false },
    { competition: 'Copa Libertadores', count: 3, years: [1971, 1980, 1988], isSimulated: false },
    { competition: 'Recopa Sul-Americana', count: 1, years: [1989], isSimulated: false },
    { competition: 'Mundial de Clubes', count: 3, years: [1971, 1980, 1988], isSimulated: false },
  ],
  idv_ecu: [
    { competition: 'LigaPro Serie A (Equador)', count: 2, years: [2021, 2025], isSimulated: false },
    { competition: 'Copa Sul-Americana', count: 2, years: [2019, 2022], isSimulated: false },
    { competition: 'Recopa Sul-Americana', count: 1, years: [2023], isSimulated: false },
  ],
  ldu_ecu: [
    { competition: 'LigaPro Serie A (Equador)', count: 13, years: [2023, 2024], isSimulated: false },
    { competition: 'Copa Libertadores', count: 1, years: [2008], isSimulated: false },
    { competition: 'Copa Sul-Americana', count: 2, years: [2009, 2023], isSimulated: false },
    { competition: 'Recopa Sul-Americana', count: 2, years: [2009, 2010], isSimulated: false },
  ],
  atn_col: [
    { competition: 'Liga BetPlay Dimayor', count: 18, years: [2022, 2024], isSimulated: false },
    { competition: 'Copa Libertadores', count: 2, years: [1989, 2016], isSimulated: false },
    { competition: 'Recopa Sul-Americana', count: 1, years: [2017], isSimulated: false },
  ],
  oli_par: [
    { competition: 'Primera División (Paraguai)', count: 47, years: [2022, 2024], isSimulated: false },
    { competition: 'Copa Libertadores', count: 3, years: [1979, 1990, 2002], isSimulated: false },
    { competition: 'Recopa Sul-Americana', count: 2, years: [1991, 2003], isSimulated: false },
    { competition: 'Mundial de Clubes', count: 1, years: [1979], isSimulated: false },
  ],
  // EUROPA
  rma: [
    { competition: 'La Liga', count: 36, years: [2020, 2022, 2024], isSimulated: false },
    { competition: 'Copa del Rey', count: 20, years: [2011, 2014, 2023], isSimulated: false },
    { competition: 'UEFA Champions League', count: 15, years: [2014, 2016, 2017, 2018, 2022, 2024], isSimulated: false },
    { competition: 'UEFA Europa League', count: 2, years: [1985, 1986], isSimulated: false },
    { competition: 'UEFA Super Cup', count: 6, years: [2002, 2014, 2016, 2017, 2022, 2024], isSimulated: false },
    { competition: 'Mundial de Clubes', count: 9, years: [2014, 2016, 2017, 2018, 2022, 2024], isSimulated: false },
  ],
  bar: [
    { competition: 'La Liga', count: 28, years: [2019, 2023, 2025], isSimulated: false },
    { competition: 'Copa del Rey', count: 32, years: [2021, 2025], isSimulated: false },
    { competition: 'UEFA Champions League', count: 5, years: [1992, 2006, 2009, 2011, 2015], isSimulated: false },
    { competition: 'UEFA Super Cup', count: 5, years: [1992, 1997, 2009, 2011, 2015], isSimulated: false },
    { competition: 'Mundial de Clubes', count: 3, years: [2009, 2011, 2015], isSimulated: false },
  ],
  atm: [
    { competition: 'La Liga', count: 11, years: [2014, 2021], isSimulated: false },
    { competition: 'Copa del Rey', count: 10, years: [1996, 2013], isSimulated: false },
    { competition: 'UEFA Europa League', count: 3, years: [2010, 2012, 2018], isSimulated: false },
    { competition: 'UEFA Super Cup', count: 3, years: [2010, 2012, 2018], isSimulated: false },
  ],
  sev_esp: [
    { competition: 'La Liga', count: 1, years: [1946], isSimulated: false },
    { competition: 'Copa del Rey', count: 5, years: [2007, 2010], isSimulated: false },
    { competition: 'UEFA Europa League', count: 7, years: [2006, 2007, 2014, 2015, 2016, 2020, 2023], isSimulated: false },
    { competition: 'UEFA Super Cup', count: 1, years: [2006], isSimulated: false },
  ],
  liv: [
    { competition: 'Premier League', count: 20, years: [1990, 2020, 2025], isSimulated: false },
    { competition: 'FA Cup', count: 8, years: [2006, 2022], isSimulated: false },
    { competition: 'UEFA Champions League', count: 6, years: [1977, 1978, 1981, 1984, 2005, 2019], isSimulated: false },
    { competition: 'UEFA Europa League', count: 3, years: [1973, 1976, 2001], isSimulated: false },
    { competition: 'UEFA Super Cup', count: 4, years: [1977, 2001, 2005, 2019], isSimulated: false },
    { competition: 'Mundial de Clubes', count: 1, years: [2019], isSimulated: false },
  ],
  mci: [
    { competition: 'Premier League', count: 10, years: [2012, 2014, 2018, 2019, 2021, 2022, 2023, 2024], isSimulated: false },
    { competition: 'FA Cup', count: 7, years: [2011, 2019, 2023], isSimulated: false },
    { competition: 'UEFA Champions League', count: 1, years: [2023], isSimulated: false },
    { competition: 'UEFA Super Cup', count: 1, years: [2023], isSimulated: false },
    { competition: 'Mundial de Clubes', count: 1, years: [2023], isSimulated: false },
  ],
  mun: [
    { competition: 'Premier League', count: 20, years: [2008, 2009, 2011, 2013], isSimulated: false },
    { competition: 'FA Cup', count: 13, years: [2016, 2024], isSimulated: false },
    { competition: 'UEFA Champions League', count: 3, years: [1968, 1999, 2008], isSimulated: false },
    { competition: 'UEFA Europa League', count: 1, years: [2017], isSimulated: false },
    { competition: 'UEFA Super Cup', count: 1, years: [1991], isSimulated: false },
    { competition: 'Mundial de Clubes', count: 2, years: [1999, 2008], isSimulated: false },
  ],
  ars: [
    { competition: 'Premier League', count: 13, years: [1998, 2002, 2004], isSimulated: false },
    { competition: 'FA Cup', count: 14, years: [2014, 2015, 2017, 2020], isSimulated: false },
  ],
  che: [
    { competition: 'Premier League', count: 6, years: [2005, 2006, 2010, 2015, 2017], isSimulated: false },
    { competition: 'FA Cup', count: 8, years: [2010, 2012, 2018], isSimulated: false },
    { competition: 'UEFA Champions League', count: 2, years: [2012, 2021], isSimulated: false },
    { competition: 'UEFA Europa League', count: 2, years: [2013, 2019], isSimulated: false },
    { competition: 'UEFA Conference League', count: 1, years: [2025], isSimulated: false },
    { competition: 'UEFA Super Cup', count: 2, years: [1998, 2021], isSimulated: false },
    { competition: 'Mundial de Clubes', count: 2, years: [2021, 2025], isSimulated: false },
  ],
  tot: [
    { competition: 'Premier League', count: 2, years: [1951, 1961], isSimulated: false },
    { competition: 'FA Cup', count: 8, years: [1981, 1982, 1991], isSimulated: false },
    { competition: 'UEFA Europa League', count: 3, years: [1972, 1984, 2025], isSimulated: false },
  ],
  juv_ita: [
    { competition: 'Serie A', count: 36, years: [2018, 2019, 2020], isSimulated: false },
    { competition: 'Coppa Italia', count: 15, years: [2021, 2024], isSimulated: false },
    { competition: 'UEFA Champions League', count: 2, years: [1985, 1996], isSimulated: false },
    { competition: 'UEFA Europa League', count: 3, years: [1977, 1990, 1993], isSimulated: false },
    { competition: 'UEFA Super Cup', count: 2, years: [1984, 1996], isSimulated: false },
    { competition: 'Mundial de Clubes', count: 2, years: [1985, 1996], isSimulated: false },
  ],
  int_ita: [
    { competition: 'Serie A', count: 20, years: [2010, 2021, 2024], isSimulated: false },
    { competition: 'Coppa Italia', count: 9, years: [2022, 2023], isSimulated: false },
    { competition: 'UEFA Champions League', count: 3, years: [1964, 1965, 2010], isSimulated: false },
    { competition: 'UEFA Europa League', count: 3, years: [1991, 1994, 1998], isSimulated: false },
    { competition: 'Mundial de Clubes', count: 3, years: [1964, 1965, 2010], isSimulated: false },
  ],
  mil: [
    { competition: 'Serie A', count: 19, years: [2004, 2011, 2022], isSimulated: false },
    { competition: 'Coppa Italia', count: 5, years: [2003], isSimulated: false },
    { competition: 'UEFA Champions League', count: 7, years: [1963, 1969, 1989, 1990, 1994, 2003, 2007], isSimulated: false },
    { competition: 'UEFA Super Cup', count: 5, years: [1989, 1990, 1994, 2003, 2007], isSimulated: false },
    { competition: 'Mundial de Clubes', count: 4, years: [1969, 1989, 1990, 2007], isSimulated: false },
  ],
  nap: [
    { competition: 'Serie A', count: 4, years: [1987, 1990, 2023, 2025], isSimulated: false },
    { competition: 'Coppa Italia', count: 6, years: [2012, 2014, 2020], isSimulated: false },
    { competition: 'UEFA Europa League', count: 1, years: [1989], isSimulated: false },
  ],
  bay: [
    { competition: 'Bundesliga', count: 34, years: [2022, 2023, 2025], isSimulated: false },
    { competition: 'DFB-Pokal', count: 20, years: [2019, 2020], isSimulated: false },
    { competition: 'UEFA Champions League', count: 6, years: [1974, 1975, 1976, 2001, 2013, 2020], isSimulated: false },
    { competition: 'UEFA Europa League', count: 1, years: [1996], isSimulated: false },
    { competition: 'UEFA Super Cup', count: 2, years: [2013, 2020], isSimulated: false },
    { competition: 'Mundial de Clubes', count: 4, years: [1976, 2001, 2013, 2020], isSimulated: false },
  ],
  bvb: [
    { competition: 'Bundesliga', count: 8, years: [2002, 2011, 2012], isSimulated: false },
    { competition: 'DFB-Pokal', count: 5, years: [2017, 2021], isSimulated: false },
    { competition: 'UEFA Champions League', count: 1, years: [1997], isSimulated: false },
    { competition: 'Mundial de Clubes', count: 1, years: [1997], isSimulated: false },
  ],
  lev: [
    { competition: 'Bundesliga', count: 1, years: [2024], isSimulated: false },
    { competition: 'DFB-Pokal', count: 2, years: [1993, 2024], isSimulated: false },
    { competition: 'UEFA Europa League', count: 1, years: [1988], isSimulated: false },
  ],
  psg: [
    { competition: 'Ligue 1', count: 13, years: [2022, 2023, 2024, 2025], isSimulated: false },
    { competition: 'Coupe de France', count: 16, years: [2021, 2024, 2025], isSimulated: false },
    { competition: 'UEFA Champions League', count: 1, years: [2025], isSimulated: false },
    { competition: 'UEFA Super Cup', count: 1, years: [2025], isSimulated: false },
  ],
  om: [
    { competition: 'Ligue 1', count: 9, years: [1991, 1992, 2010], isSimulated: false },
    { competition: 'Coupe de France', count: 10, years: [1989], isSimulated: false },
    { competition: 'UEFA Champions League', count: 1, years: [1993], isSimulated: false },
  ],
  ben: [
    { competition: 'Liga Portugal', count: 38, years: [2019, 2023], isSimulated: false },
    { competition: 'Taça de Portugal', count: 26, years: [2014, 2017], isSimulated: false },
    { competition: 'UEFA Champions League', count: 2, years: [1961, 1962], isSimulated: false },
  ],
  fcp: [
    { competition: 'Liga Portugal', count: 30, years: [2020, 2022], isSimulated: false },
    { competition: 'Taça de Portugal', count: 20, years: [2022, 2023, 2024], isSimulated: false },
    { competition: 'UEFA Champions League', count: 2, years: [1987, 2004], isSimulated: false },
    { competition: 'UEFA Europa League', count: 2, years: [2003, 2011], isSimulated: false },
    { competition: 'UEFA Super Cup', count: 1, years: [1987], isSimulated: false },
    { competition: 'Mundial de Clubes', count: 2, years: [1987, 2004], isSimulated: false },
  ],
  scp: [
    { competition: 'Liga Portugal', count: 21, years: [2021, 2024, 2025], isSimulated: false },
    { competition: 'Taça de Portugal', count: 18, years: [2019, 2025], isSimulated: false },
  ],
  aja: [
    { competition: 'Eredivisie', count: 36, years: [2021, 2022], isSimulated: false },
    { competition: 'UEFA Champions League', count: 4, years: [1971, 1972, 1973, 1995], isSimulated: false },
    { competition: 'UEFA Europa League', count: 1, years: [1992], isSimulated: false },
    { competition: 'UEFA Super Cup', count: 2, years: [1973, 1995], isSimulated: false },
    { competition: 'Mundial de Clubes', count: 2, years: [1972, 1995], isSimulated: false },
  ],
  psv: [
    { competition: 'Eredivisie', count: 26, years: [2024, 2025], isSimulated: false },
    { competition: 'UEFA Champions League', count: 1, years: [1988], isSimulated: false },
    { competition: 'UEFA Europa League', count: 1, years: [1978], isSimulated: false },
  ],
  fey: [
    { competition: 'Eredivisie', count: 16, years: [2017, 2023], isSimulated: false },
    { competition: 'UEFA Champions League', count: 1, years: [1970], isSimulated: false },
    { competition: 'UEFA Europa League', count: 2, years: [1974, 2002], isSimulated: false },
    { competition: 'Mundial de Clubes', count: 1, years: [1970], isSimulated: false },
  ],
  cel_sco: [
    { competition: 'Scottish Premiership', count: 55, years: [2023, 2024, 2025], isSimulated: false },
    { competition: 'UEFA Champions League', count: 1, years: [1967], isSimulated: false },
  ],
  gal_tur: [
    { competition: 'Süper Lig', count: 25, years: [2023, 2024, 2025], isSimulated: false },
    { competition: 'UEFA Europa League', count: 1, years: [2000], isSimulated: false },
    { competition: 'UEFA Super Cup', count: 1, years: [2000], isSimulated: false },
  ],
  crv_srb: [
    { competition: 'SuperLiga Sérvia', count: 11, years: [2023, 2024, 2025], isSimulated: false },
    { competition: 'UEFA Champions League', count: 1, years: [1991], isSimulated: false },
    { competition: 'Mundial de Clubes', count: 1, years: [1991], isSimulated: false },
  ],
};

export const EUROPEAN_REAL_STARS_2026: EuropeanPlayerSeed[] = [
  // Inglaterra extras (clubes fora dos 12 elencos completos de 32 atletas)
  { id: 'p_watkins', name: 'Ollie Watkins', age: 30, birthDate: '1995-12-30', nationality: 'Inglaterra', heightCm: 180, preferredFoot: 'Direito', primaryPosition: 'ATA', secondaryPositions: [], overall: 85, potential: 85, clubId: 'avl', marketValue: 62000000, weeklySalary: 190000, contractEndYear: 2028, shirtNumber: 11 },
  { id: 'p_bowen', name: 'Jarrod Bowen', age: 30, birthDate: '1996-12-20', nationality: 'Inglaterra', heightCm: 175, preferredFoot: 'Esquerdo', primaryPosition: 'PD', secondaryPositions: ['ATA'], overall: 84, potential: 84, clubId: 'whu', marketValue: 46000000, weeklySalary: 175000, contractEndYear: 2030, shirtNumber: 20 },
  { id: 'p_murillo', name: 'Murillo', age: 24, birthDate: '2002-07-04', nationality: 'Brasil', heightCm: 184, preferredFoot: 'Esquerdo', primaryPosition: 'ZAG', secondaryPositions: [], overall: 82, potential: 87, clubId: 'nfo', marketValue: 55000000, weeklySalary: 115000, contractEndYear: 2029, shirtNumber: 5 },
  { id: 'p_muniz', name: 'Rodrigo Muniz', age: 25, birthDate: '2001-05-04', nationality: 'Brasil', heightCm: 186, preferredFoot: 'Direito', primaryPosition: 'ATA', secondaryPositions: [], overall: 79, potential: 84, clubId: 'ful', marketValue: 32000000, weeklySalary: 95000, contractEndYear: 2028, shirtNumber: 9 },
  { id: 'p_evanilson', name: 'Evanilson', age: 27, birthDate: '1999-10-06', nationality: 'Brasil', heightCm: 183, preferredFoot: 'Direito', primaryPosition: 'ATA', secondaryPositions: [], overall: 81, potential: 83, clubId: 'bou', marketValue: 42000000, weeklySalary: 110000, contractEndYear: 2029, shirtNumber: 9 },

  // Espanha extras
  { id: 'p_nicow', name: 'Nico Williams', age: 24, birthDate: '2002-07-12', nationality: 'Espanha', heightCm: 181, preferredFoot: 'Direito', primaryPosition: 'PE', secondaryPositions: ['PD'], overall: 86, potential: 90, clubId: 'ath_esp', marketValue: 85000000, weeklySalary: 190000, contractEndYear: 2028, shirtNumber: 10 },
  { id: 'p_isco', name: 'Isco', age: 34, birthDate: '1992-04-21', nationality: 'Espanha', heightCm: 176, preferredFoot: 'Direito', primaryPosition: 'MEI', secondaryPositions: ['MC'], overall: 83, potential: 83, clubId: 'bet_esp', marketValue: 12000000, weeklySalary: 130000, contractEndYear: 2027, shirtNumber: 22 },
  { id: 'p_kubo', name: 'Takefusa Kubo', age: 25, birthDate: '2001-06-04', nationality: 'Japão', heightCm: 173, preferredFoot: 'Esquerdo', primaryPosition: 'PD', secondaryPositions: ['MEI'], overall: 83, potential: 86, clubId: 'rso_esp', marketValue: 52000000, weeklySalary: 115000, contractEndYear: 2029, shirtNumber: 14 },

  // Itália extras
  { id: 'p_kvara_nap', name: 'Scott McTominay', age: 29, birthDate: '1996-12-08', nationality: 'Escócia', heightCm: 193, preferredFoot: 'Direito', primaryPosition: 'MC', secondaryPositions: ['VOL', 'MEI'], overall: 84, potential: 85, clubId: 'nap', marketValue: 52000000, weeklySalary: 165000, contractEndYear: 2028, shirtNumber: 8 },
  { id: 'p_lukaku', name: 'Romelu Lukaku', age: 33, birthDate: '1993-05-13', nationality: 'Bélgica', heightCm: 191, preferredFoot: 'Esquerdo', primaryPosition: 'ATA', secondaryPositions: [], overall: 84, potential: 84, clubId: 'nap', marketValue: 28000000, weeklySalary: 200000, contractEndYear: 2027, shirtNumber: 11 },
  { id: 'p_ederson_ata', name: 'Éderson', age: 27, birthDate: '1999-07-07', nationality: 'Brasil', heightCm: 183, preferredFoot: 'Direito', primaryPosition: 'VOL', secondaryPositions: ['MC'], overall: 84, potential: 86, clubId: 'ata', marketValue: 58000000, weeklySalary: 120000, contractEndYear: 2028, shirtNumber: 13 },
  { id: 'p_dybala', name: 'Paulo Dybala', age: 32, birthDate: '1993-11-15', nationality: 'Argentina', heightCm: 177, preferredFoot: 'Esquerdo', primaryPosition: 'MEI', secondaryPositions: ['PD', 'ATA'], overall: 85, potential: 85, clubId: 'rom', marketValue: 26000000, weeklySalary: 195000, contractEndYear: 2027, shirtNumber: 21 },

  // Alemanha, França, Portugal, Outros Europa
  { id: 'p_diogocosta', name: 'Diogo Costa', age: 27, birthDate: '1999-09-19', nationality: 'Portugal', heightCm: 186, preferredFoot: 'Direito', primaryPosition: 'GOL', secondaryPositions: [], overall: 85, potential: 88, clubId: 'fcp', marketValue: 45000000, weeklySalary: 95000, contractEndYear: 2028, shirtNumber: 99 },
  { id: 'p_trubin', name: 'Anatoliy Trubin', age: 25, birthDate: '2001-08-01', nationality: 'Ucrânia', heightCm: 199, preferredFoot: 'Direito', primaryPosition: 'GOL', secondaryPositions: [], overall: 82, potential: 86, clubId: 'ben', marketValue: 32000000, weeklySalary: 75000, contractEndYear: 2028, shirtNumber: 1 },
  { id: 'p_osimhen', name: 'Victor Osimhen', age: 27, birthDate: '1998-12-29', nationality: 'Nigéria', heightCm: 186, preferredFoot: 'Direito', primaryPosition: 'ATA', secondaryPositions: [], overall: 87, potential: 88, clubId: 'gal_tur', marketValue: 78000000, weeklySalary: 240000, contractEndYear: 2029, shirtNumber: 45 },
  { id: 'p_icardi', name: 'Mauro Icardi', age: 33, birthDate: '1993-02-19', nationality: 'Argentina', heightCm: 181, preferredFoot: 'Direito', primaryPosition: 'ATA', secondaryPositions: [], overall: 82, potential: 82, clubId: 'gal_tur', marketValue: 18000000, weeklySalary: 180000, contractEndYear: 2027, shirtNumber: 9 },
  { id: 'p_talisca', name: 'Anderson Talisca', age: 32, birthDate: '1994-02-01', nationality: 'Brasil', heightCm: 190, preferredFoot: 'Esquerdo', primaryPosition: 'MEI', secondaryPositions: ['ATA'], overall: 81, potential: 81, clubId: 'fen_tur', marketValue: 16000000, weeklySalary: 165000, contractEndYear: 2027, shirtNumber: 94 },
  { id: 'p_greenwood', name: 'Mason Greenwood', age: 25, birthDate: '2001-10-01', nationality: 'Inglaterra', heightCm: 181, preferredFoot: 'Ambidestro', primaryPosition: 'PD', secondaryPositions: ['ATA'], overall: 83, potential: 86, clubId: 'om', marketValue: 50000000, weeklySalary: 165000, contractEndYear: 2029, shirtNumber: 10 },
  { id: 'p_schick', name: 'Patrik Schick', age: 30, birthDate: '1996-01-24', nationality: 'Rep. Tcheca', heightCm: 191, preferredFoot: 'Esquerdo', primaryPosition: 'ATA', secondaryPositions: [], overall: 84, potential: 84, clubId: 'lev', marketValue: 38000000, weeklySalary: 165000, contractEndYear: 2028, shirtNumber: 14 },

  // Inter, Milan, Juventus
  { id: 'p_bastoni', name: 'Alessandro Bastoni', age: 27, birthDate: '1999-04-13', nationality: 'Itália', heightCm: 190, preferredFoot: 'Esquerdo', primaryPosition: 'ZAG', secondaryPositions: [], overall: 88, potential: 90, clubId: 'int_ita', marketValue: 82000000, weeklySalary: 230000, contractEndYear: 2029, shirtNumber: 95 },
  { id: 'p_thuram_int', name: 'Marcus Thuram', age: 29, birthDate: '1997-08-06', nationality: 'França', heightCm: 192, preferredFoot: 'Direito', primaryPosition: 'ATA', secondaryPositions: ['PE'], overall: 86, potential: 86, clubId: 'int_ita', marketValue: 74000000, weeklySalary: 220000, contractEndYear: 2028, shirtNumber: 9 },
  { id: 'p_dimarco', name: 'Federico Dimarco', age: 29, birthDate: '1997-11-10', nationality: 'Itália', heightCm: 175, preferredFoot: 'Esquerdo', primaryPosition: 'LE', secondaryPositions: [], overall: 86, potential: 86, clubId: 'int_ita', marketValue: 62000000, weeklySalary: 195000, contractEndYear: 2029, shirtNumber: 32 },
  { id: 'p_pulisic', name: 'Christian Pulisic', age: 28, birthDate: '1998-09-18', nationality: 'Estados Unidos', heightCm: 177, preferredFoot: 'Direito', primaryPosition: 'PD', secondaryPositions: ['MEI', 'PE'], overall: 85, potential: 86, clubId: 'mil', marketValue: 56000000, weeklySalary: 185000, contractEndYear: 2028, shirtNumber: 11 },
  { id: 'p_modric_mil', name: 'Luka Modrić', age: 41, birthDate: '1985-09-09', nationality: 'Croácia', heightCm: 172, preferredFoot: 'Direito', primaryPosition: 'MC', secondaryPositions: ['MEI'], overall: 82, potential: 82, clubId: 'mil', marketValue: 6000000, weeklySalary: 150000, contractEndYear: 2027, shirtNumber: 14 },
  { id: 'p_vlahovic', name: 'Dušan Vlahović', age: 26, birthDate: '2000-01-28', nationality: 'Sérvia', heightCm: 190, preferredFoot: 'Esquerdo', primaryPosition: 'ATA', secondaryPositions: [], overall: 84, potential: 86, clubId: 'juv_ita', marketValue: 55000000, weeklySalary: 230000, contractEndYear: 2028, shirtNumber: 9 },
  { id: 'p_cambiaso', name: 'Andrea Cambiaso', age: 26, birthDate: '2000-02-20', nationality: 'Itália', heightCm: 181, preferredFoot: 'Ambidestro', primaryPosition: 'LE', secondaryPositions: ['LD'], overall: 83, potential: 86, clubId: 'juv_ita', marketValue: 48000000, weeklySalary: 145000, contractEndYear: 2029, shirtNumber: 27 },

  // CONMEBOL (Argentina, Uruguai, Colômbia, Equador, Paraguai, Chile)
  { id: 'p_armani', name: 'Franco Armani', age: 40, birthDate: '1986-10-16', nationality: 'Argentina', heightCm: 189, preferredFoot: 'Direito', primaryPosition: 'GOL', secondaryPositions: [], overall: 78, potential: 78, clubId: 'riv', marketValue: 1800000, weeklySalary: 85000, contractEndYear: 2027, shirtNumber: 1 },
  { id: 'p_driussi', name: 'Sebastián Driussi', age: 30, birthDate: '1996-02-09', nationality: 'Argentina', heightCm: 179, preferredFoot: 'Direito', primaryPosition: 'ATA', secondaryPositions: ['MEI'], overall: 79, potential: 80, clubId: 'riv', marketValue: 11000000, weeklySalary: 95000, contractEndYear: 2029, shirtNumber: 15 },
  { id: 'p_quintero_riv', name: 'Juan Fernando Quintero', age: 33, birthDate: '1993-01-18', nationality: 'Colômbia', heightCm: 169, preferredFoot: 'Esquerdo', primaryPosition: 'MEI', secondaryPositions: [], overall: 78, potential: 78, clubId: 'riv', marketValue: 4500000, weeklySalary: 85000, contractEndYear: 2028, shirtNumber: 10 },
  { id: 'p_marchesin_boc', name: 'Agustín Marchesín', age: 38, birthDate: '1988-03-16', nationality: 'Argentina', heightCm: 188, preferredFoot: 'Direito', primaryPosition: 'GOL', secondaryPositions: [], overall: 77, potential: 77, clubId: 'boc', marketValue: 1500000, weeklySalary: 80000, contractEndYear: 2027, shirtNumber: 1 },
  { id: 'p_zenon_boc', name: 'Kevin Zenón', age: 25, birthDate: '2001-07-30', nationality: 'Argentina', heightCm: 177, preferredFoot: 'Esquerdo', primaryPosition: 'PE', secondaryPositions: ['MEI'], overall: 78, potential: 83, clubId: 'boc', marketValue: 12000000, weeklySalary: 75000, contractEndYear: 2028, shirtNumber: 22 },
  { id: 'p_maravilla_rac', name: 'Adrián Martínez', age: 34, birthDate: '1992-07-07', nationality: 'Argentina', heightCm: 180, preferredFoot: 'Direito', primaryPosition: 'ATA', secondaryPositions: [], overall: 79, potential: 79, clubId: 'rac_arg', marketValue: 6500000, weeklySalary: 75000, contractEndYear: 2028, shirtNumber: 9 },
  { id: 'p_salas_rac', name: 'Maximiliano Salas', age: 29, birthDate: '1997-12-01', nationality: 'Argentina', heightCm: 173, preferredFoot: 'Esquerdo', primaryPosition: 'PE', secondaryPositions: ['ATA'], overall: 77, potential: 78, clubId: 'rac_arg', marketValue: 5500000, weeklySalary: 68000, contractEndYear: 2028, shirtNumber: 7 },
  { id: 'p_lomonaco_ind', name: 'Kevin Lomónaco', age: 24, birthDate: '2002-01-08', nationality: 'Argentina', heightCm: 192, preferredFoot: 'Direito', primaryPosition: 'ZAG', secondaryPositions: [], overall: 78, potential: 84, clubId: 'ind_arg', marketValue: 11000000, weeklySalary: 65000, contractEndYear: 2029, shirtNumber: 26 },
  { id: 'p_ascacibar_est', name: 'Santiago Ascacíbar', age: 29, birthDate: '1997-02-25', nationality: 'Argentina', heightCm: 168, preferredFoot: 'Direito', primaryPosition: 'VOL', secondaryPositions: ['MC'], overall: 78, potential: 79, clubId: 'est_arg', marketValue: 8000000, weeklySalary: 75000, contractEndYear: 2028, shirtNumber: 5 },
  { id: 'p_carrillo_est', name: 'Guido Carrillo', age: 35, birthDate: '1991-05-25', nationality: 'Argentina', heightCm: 189, preferredFoot: 'Direito', primaryPosition: 'ATA', secondaryPositions: [], overall: 76, potential: 76, clubId: 'est_arg', marketValue: 2500000, weeklySalary: 72000, contractEndYear: 2027, shirtNumber: 9 },
  { id: 'p_leofernandez', name: 'Leonardo Fernández', age: 28, birthDate: '1998-11-08', nationality: 'Uruguai', heightCm: 166, preferredFoot: 'Esquerdo', primaryPosition: 'MEI', secondaryPositions: ['PD'], overall: 79, potential: 80, clubId: 'pen_uru', marketValue: 9500000, weeklySalary: 82000, contractEndYear: 2028, shirtNumber: 10 },
  { id: 'p_diente_nac', name: 'Nicolás López', age: 33, birthDate: '1993-10-01', nationality: 'Uruguai', heightCm: 179, preferredFoot: 'Esquerdo', primaryPosition: 'ATA', secondaryPositions: ['PD'], overall: 77, potential: 77, clubId: 'nac_uru', marketValue: 3500000, weeklySalary: 68000, contractEndYear: 2028, shirtNumber: 7 },
  { id: 'p_cardona_atn', name: 'Edwin Cardona', age: 34, birthDate: '1992-12-08', nationality: 'Colômbia', heightCm: 185, preferredFoot: 'Direito', primaryPosition: 'MEI', secondaryPositions: [], overall: 76, potential: 76, clubId: 'atn_col', marketValue: 2500000, weeklySalary: 65000, contractEndYear: 2027, shirtNumber: 10 },
  { id: 'p_morelos_atn', name: 'Alfredo Morelos', age: 30, birthDate: '1996-06-21', nationality: 'Colômbia', heightCm: 177, preferredFoot: 'Direito', primaryPosition: 'ATA', secondaryPositions: [], overall: 76, potential: 76, clubId: 'atn_col', marketValue: 4000000, weeklySalary: 70000, contractEndYear: 2028, shirtNumber: 9 },
  { id: 'p_falcao_mil', name: 'Radamel Falcao', age: 40, birthDate: '1986-02-10', nationality: 'Colômbia', heightCm: 177, preferredFoot: 'Direito', primaryPosition: 'ATA', secondaryPositions: [], overall: 74, potential: 74, clubId: 'mil_col', marketValue: 900000, weeklySalary: 75000, contractEndYear: 2027, shirtNumber: 9 },
  { id: 'p_vidal_col', name: 'Arturo Vidal', age: 39, birthDate: '1987-05-22', nationality: 'Chile', heightCm: 180, preferredFoot: 'Direito', primaryPosition: 'MC', secondaryPositions: ['VOL'], overall: 77, potential: 77, clubId: 'col_chi', marketValue: 1500000, weeklySalary: 90000, contractEndYear: 2027, shirtNumber: 23 },
];

