import { RawClubSeed } from './brazil2026Clubs';

type Tier2SeedTuple = [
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
  kitPattern?: RawClubSeed['kitPattern'],
  crestShape?: RawClubSeed['crestShape']
];

const mkTier2 = (rows: Tier2SeedTuple[]): RawClubSeed[] =>
  rows.map(
    ([
      id,
      name,
      shortName,
      countryId,
      divisionId,
      city,
      stadiumName,
      stadiumCapacity,
      reputation,
      budget,
      colors,
      kitPattern = 'solid',
      crestShape = 'shield',
    ]) => ({
      id,
      name,
      shortName,
      countryId,
      divisionId,
      city,
      stadiumName,
      stadiumCapacity,
      fanbaseSize: Math.max(38, Math.min(72, reputation - 4)),
      fanCount: Math.max(120000, Math.round(stadiumCapacity * 32)),
      budget,
      reputation,
      colors,
      crestShape,
      crestPattern: kitPattern === 'vertical' ? 'vertical' : kitPattern === 'hoops' ? 'horizontal' : 'solid',
      kitPattern,
      rivals: [],
      boardExpectation: 'Lutar pelo acesso à 1ª divisão',
    })
  );

export const LOWER_DIVISIONS_2027_CLUBS: RawClubSeed[] = mkTier2([
  // ============================================================================
  // ARGENTINA - PRIMERA NACIONAL (arg_2: 15 novos + Ferro Carril Oeste = 16)
  // ============================================================================
  ['col_arg2', 'CA Colón', 'COL', 'arg', 'arg_2', 'Santa Fe', 'Brigadier Estanislao López', 40000, 71, 6500000, ['#DC2626', '#111111', '#FFFFFF'], 'vertical'],
  ['atl_arg2', 'CA Atlanta', 'ATL', 'arg', 'arg_2', 'Buenos Aires', 'Don León Kolbowski', 18000, 68, 4200000, ['#2563EB', '#FACC15', '#FFFFFF'], 'vertical'],
  ['nch_arg2', 'Nueva Chicago', 'NCH', 'arg', 'arg_2', 'Buenos Aires', 'República de Mataderos', 29000, 68, 4400000, ['#16A34A', '#111111', '#FFFFFF'], 'vertical'],
  ['cha_arg2', 'Chacarita Juniors', 'CHA', 'arg', 'arg_2', 'San Martín', 'Chacarita Juniors', 26500, 69, 4800000, ['#DC2626', '#111111', '#FFFFFF'], 'vertical'],
  ['qui_arg2', 'Quilmes AC', 'QUI', 'arg', 'arg_2', 'Quilmes', 'Centenario Ciudad de Quilmes', 30200, 69, 4900000, ['#FFFFFF', '#1E3A8A', '#DC2626']],
  ['smt_arg2', 'San Martín de Tucumán', 'SMT', 'arg', 'arg_2', 'Tucumán', 'La Ciudadela', 30500, 71, 6200000, ['#DC2626', '#FFFFFF', '#111111'], 'vertical'],
  ['tem_arg2', 'CA Temperley', 'TEM', 'arg', 'arg_2', 'Temperley', 'Alfredo Beranger', 22000, 67, 3900000, ['#38BDF8', '#FFFFFF', '#0F172A']],
  ['alm_arg2', 'Almirante Brown', 'ALM', 'arg', 'arg_2', 'Isidro Casanova', 'Fragata Sarmiento', 25000, 67, 3800000, ['#FACC15', '#111111', '#FFFFFF'], 'vertical'],
  ['mor_arg2', 'Deportivo Morón', 'MOR', 'arg', 'arg_2', 'Morón', 'Nuevo Francisco Urbano', 32000, 68, 4100000, ['#FFFFFF', '#DC2626', '#111111'], 'sash'],
  ['pat_arg2', 'CA Patronato', 'PAT', 'arg', 'arg_2', 'Paraná', 'Presbítero Bartolomé Grella', 22000, 69, 4600000, ['#DC2626', '#111111', '#FFFFFF'], 'vertical'],
  ['gju_arg2', 'Gimnasia de Jujuy', 'GJU', 'arg', 'arg_2', 'San Salvador de Jujuy', '23 de Agosto', 24000, 68, 4100000, ['#38BDF8', '#FFFFFF', '#1E3A8A']],
  ['ars_arg2', 'Arsenal de Sarandí', 'ARS', 'arg', 'arg_2', 'Sarandí', 'Julio Humberto Grondona', 18500, 68, 4300000, ['#38BDF8', '#DC2626', '#FFFFFF'], 'sash'],
  ['est_ba_arg2', 'Estudiantes de Caseros', 'EST', 'arg', 'arg_2', 'Caseros', 'Ciudad de Caseros', 16740, 67, 3600000, ['#111111', '#FFFFFF', '#DC2626'], 'vertical'],
  ['mad_arg2', 'Deportivo Madryn', 'MAD', 'arg', 'arg_2', 'Puerto Madryn', 'Abel Sastre', 25000, 67, 3800000, ['#FACC15', '#111111', '#FFFFFF'], 'vertical'],
  ['san_sj_arg2', 'San Martín de San Juan', 'SMS', 'arg', 'arg_2', 'San Juan', 'Ingeniero Hilario Sánchez', 26500, 69, 4900000, ['#16A34A', '#111111', '#FFFFFF'], 'vertical'],

  // ============================================================================
  // INGLATERRA - EFL CHAMPIONSHIP (eng_2: 14 novos + Leeds, Sunderland = 16)
  // ============================================================================
  ['bur_eng2', 'Burnley FC', 'BUR', 'eng', 'eng_2', 'Burnley', 'Turf Moor', 21944, 77, 46000000, ['#6C1D45', '#99D6EA', '#FFFFFF'], 'sleeves'],
  ['shu_eng2', 'Sheffield United', 'SHU', 'eng', 'eng_2', 'Sheffield', 'Bramall Lane', 32050, 77, 45000000, ['#EE2737', '#FFFFFF', '#111111'], 'vertical'],
  ['lut_eng2', 'Luton Town', 'LUT', 'eng', 'eng_2', 'Luton', 'Kenilworth Road', 12000, 74, 34000000, ['#F78F1E', '#002D62', '#FFFFFF']],
  ['mid_eng2', 'Middlesbrough FC', 'MID', 'eng', 'eng_2', 'Middlesbrough', 'Riverside Stadium', 34742, 75, 36000000, ['#DC2626', '#FFFFFF', '#111111'], 'hoops'],
  ['wba_eng2', 'West Bromwich Albion', 'WBA', 'eng', 'eng_2', 'West Bromwich', 'The Hawthorns', 26688, 75, 35000000, ['#122F67', '#FFFFFF', '#111111'], 'vertical'],
  ['nor_eng2', 'Norwich City', 'NOR', 'eng', 'eng_2', 'Norwich', 'Carrow Road', 27359, 75, 35000000, ['#FFF200', '#00A650', '#FFFFFF']],
  ['cov_eng2', 'Coventry City', 'COV', 'eng', 'eng_2', 'Coventry', 'Coventry Building Society Arena', 32609, 74, 32000000, ['#38BDF8', '#1E3A8A', '#FFFFFF'], 'vertical'],
  ['wat_eng2', 'Watford FC', 'WAT', 'eng', 'eng_2', 'Watford', 'Vicarage Road', 22200, 74, 31000000, ['#FBEE23', '#111111', '#ED2127']],
  ['brs_eng2', 'Bristol City', 'BRC', 'eng', 'eng_2', 'Bristol', 'Ashton Gate', 27000, 73, 27000000, ['#E21A22', '#FFFFFF', '#111111'], 'sleeves'],
  ['bla_eng2', 'Blackburn Rovers', 'BLB', 'eng', 'eng_2', 'Blackburn', 'Ewood Park', 31367, 73, 28000000, ['#009EE0', '#FFFFFF', '#111111'], 'halves'],
  ['stk_eng2', 'Stoke City', 'STK', 'eng', 'eng_2', 'Stoke-on-Trent', 'bet365 Stadium', 30089, 73, 29000000, ['#E03A3E', '#FFFFFF', '#1B449C'], 'vertical'],
  ['hul_eng2', 'Hull City', 'HUL', 'eng', 'eng_2', 'Kingston upon Hull', 'MKM Stadium', 25586, 73, 28000000, ['#F59E0B', '#111111', '#FFFFFF'], 'vertical'],
  ['mil_eng2', 'Millwall FC', 'MLW', 'eng', 'eng_2', 'Londres', 'The Den', 20146, 72, 24000000, ['#00194C', '#FFFFFF', '#111111']],
  ['qpr_eng2', 'Queens Park Rangers', 'QPR', 'eng', 'eng_2', 'Londres', 'Loftus Road', 18439, 72, 24000000, ['#1D5BA4', '#FFFFFF', '#111111'], 'hoops'],

  // ============================================================================
  // ESPANHA - LA LIGA HYPERMOTION (esp_2: 14 novos + Deportivo, Zaragoza = 16)
  // ============================================================================
  ['gra_esp2', 'Granada CF', 'GRA', 'esp', 'esp_2', 'Granada', 'Nuevo Los Cármenes', 19336, 74, 22000000, ['#A61B2B', '#FFFFFF', '#111111'], 'hoops'],
  ['alm_esp2', 'UD Almería', 'ALM', 'esp', 'esp_2', 'Almería', 'UD Almería Stadium', 18331, 74, 25000000, ['#EE1C25', '#FFFFFF', '#111111'], 'vertical'],
  ['cad_esp2', 'Cádiz CF', 'CAD', 'esp', 'esp_2', 'Cádis', 'Nuevo Mirandilla', 20724, 74, 21000000, ['#FACC15', '#1D4ED8', '#FFFFFF']],
  ['elc_esp2', 'Elche CF', 'ELC', 'esp', 'esp_2', 'Elche', 'Martínez Valero', 31388, 74, 20000000, ['#FFFFFF', '#16A34A', '#111111'], 'hoops'],
  ['lev_esp2', 'Levante UD', 'LEV', 'esp', 'esp_2', 'Valência', 'Ciutat de València', 26354, 74, 21000000, ['#1D4ED8', '#B91C1C', '#FACC15'], 'vertical'],
  ['ovi_esp2', 'Real Oviedo', 'OVI', 'esp', 'esp_2', 'Oviedo', 'Carlos Tartiere', 30500, 74, 19000000, ['#1D4ED8', '#FFFFFF', '#FACC15']],
  ['spg_esp2', 'Sporting de Gijón', 'SPG', 'esp', 'esp_2', 'Gijón', 'El Molinón', 29371, 73, 18000000, ['#DC2626', '#FFFFFF', '#1E3A8A'], 'vertical'],
  ['rac_esp2', 'Racing de Santander', 'RAC', 'esp', 'esp_2', 'Santander', 'El Sardinero', 22222, 74, 18500000, ['#16A34A', '#FFFFFF', '#111111']],
  ['eib_esp2', 'SD Eibar', 'EIB', 'esp', 'esp_2', 'Eibar', 'Ipurua', 8164, 73, 17500000, ['#B91C1C', '#1D4ED8', '#FFFFFF'], 'vertical'],
  ['ten_esp2', 'CD Tenerife', 'TEN', 'esp', 'esp_2', 'Santa Cruz de Tenerife', 'Heliodoro Rodríguez López', 22824, 72, 16000000, ['#FFFFFF', '#1D4ED8', '#111111']],
  ['mal_esp2', 'Málaga CF', 'MAG', 'esp', 'esp_2', 'Málaga', 'La Rosaleda', 30044, 73, 17500000, ['#38BDF8', '#FFFFFF', '#1E3A8A'], 'vertical'],
  ['hue_esp2', 'SD Huesca', 'HUE', 'esp', 'esp_2', 'Huesca', 'El Alcoraz', 9100, 71, 14000000, ['#1E3A8A', '#B91C1C', '#FFFFFF'], 'vertical'],
  ['bur_esp2', 'Burgos CF', 'BUG', 'esp', 'esp_2', 'Burgos', 'El Plantío', 12194, 71, 13500000, ['#FFFFFF', '#111111', '#DC2626']],
  ['alb_esp2', 'Albacete Balompié', 'ALB', 'esp', 'esp_2', 'Albacete', 'Carlos Belmonte', 17524, 71, 13000000, ['#FFFFFF', '#111111', '#DC2626']],

  // ============================================================================
  // ITÁLIA - SERIE BKT (ita_2: 15 novos + Palermo = 16)
  // ============================================================================
  ['sas_ita2', 'US Sassuolo', 'SAS', 'ita', 'ita_2', 'Sassuolo', 'Mapei Stadium', 21525, 75, 28000000, ['#16A34A', '#111111', '#FFFFFF'], 'vertical'],
  ['sam_ita2', 'UC Sampdoria', 'SAM', 'ita', 'ita_2', 'Gênova', 'Luigi Ferraris', 36599, 74, 21000000, ['#1D4ED8', '#FFFFFF', '#DC2626'], 'hoops'],
  ['sal_ita2', 'US Salernitana', 'SAL', 'ita', 'ita_2', 'Salerno', 'Arechi', 37180, 73, 19000000, ['#7F1D1D', '#FFFFFF', '#111111']],
  ['fro_ita2', 'Frosinone Calcio', 'FRO', 'ita', 'ita_2', 'Frosinone', 'Benito Stirpe', 16227, 73, 18000000, ['#FACC15', '#1D4ED8', '#FFFFFF']],
  ['pis_ita2', 'Pisa SC', 'PIS', 'ita', 'ita_2', 'Pisa', 'Arena Garibaldi', 25000, 74, 19500000, ['#111111', '#1D4ED8', '#FFFFFF'], 'vertical'],
  ['spe_ita2', 'Spezia Calcio', 'SPE', 'ita', 'ita_2', 'La Spezia', 'Alberto Picco', 11968, 73, 17500000, ['#FFFFFF', '#111111', '#D4AF37']],
  ['cre_ita2', 'US Cremonese', 'CRE', 'ita', 'ita_2', 'Cremona', 'Giovanni Zini', 15191, 74, 20000000, ['#DC2626', '#64748B', '#FFFFFF'], 'vertical'],
  ['bar_ita2', 'SSC Bari', 'BAR', 'ita', 'ita_2', 'Bari', 'San Nicola', 58270, 73, 18000000, ['#FFFFFF', '#DC2626', '#111111']],
  ['bre_ita2', 'Brescia Calcio', 'BRE', 'ita', 'ita_2', 'Brescia', 'Mario Rigamonti', 19500, 72, 15000000, ['#1D4ED8', '#FFFFFF', '#FACC15'], 'sash'],
  ['cat_ita2', 'US Catanzaro', 'CTZ', 'ita', 'ita_2', 'Catanzaro', 'Nicola Ceravolo', 14650, 72, 14500000, ['#FACC15', '#DC2626', '#111111'], 'vertical'],
  ['mod_ita2', 'Modena FC', 'MOD', 'ita', 'ita_2', 'Modena', 'Alberto Braglia', 21151, 72, 15000000, ['#FACC15', '#1E3A8A', '#FFFFFF']],
  ['ces_ita2', 'Cesena FC', 'CES', 'ita', 'ita_2', 'Cesena', 'Dino Manuzzi', 20194, 72, 14000000, ['#FFFFFF', '#111111', '#FACC15']],
  ['reg_ita2', 'AC Reggiana', 'REG', 'ita', 'ita_2', 'Reggio Emilia', 'Mapei Stadium', 21525, 71, 13000000, ['#7F1D1D', '#FFFFFF', '#1E3A8A']],
  ['man_ita2', 'Mantova 1911', 'MNT', 'ita', 'ita_2', 'Mântua', 'Danilo Martelli', 14884, 71, 12500000, ['#FFFFFF', '#DC2626', '#111111'], 'sash'],
  ['cos_ita2', 'Cosenza Calcio', 'COS', 'ita', 'ita_2', 'Cosenza', 'San Vito-Gigi Marulla', 24209, 70, 11500000, ['#DC2626', '#1D4ED8', '#FFFFFF'], 'vertical'],

  // ============================================================================
  // ALEMANHA - 2. BUNDESLIGA (ger_2: 15 novos + Schalke 04 = 16)
  // ============================================================================
  ['her_ger2', 'Hertha BSC', 'HER', 'ger', 'ger_2', 'Berlim', 'Olympiastadion', 74475, 75, 26000000, ['#1D4ED8', '#FFFFFF', '#111111'], 'vertical'],
  ['han_ger2', 'Hannover 96', 'H96', 'ger', 'ger_2', 'Hanôver', 'Heinz von Heiden Arena', 49000, 74, 21000000, ['#B91C1C', '#111111', '#16A34A']],
  ['dus_ger2', 'Fortuna Düsseldorf', 'F95', 'ger', 'ger_2', 'Düsseldorf', 'Merkur Spiel-Arena', 54600, 75, 22000000, ['#DC2626', '#FFFFFF', '#111111']],
  ['kai_ger2', '1. FC Kaiserslautern', 'FCK', 'ger', 'ger_2', 'Kaiserslautern', 'Fritz-Walter-Stadion', 49850, 74, 20000000, ['#B91C1C', '#FFFFFF', '#111111']],
  ['kar_ger2', 'Karlsruher SC', 'KSC', 'ger', 'ger_2', 'Karlsruhe', 'BBBank Wildpark', 34302, 74, 19000000, ['#1D4ED8', '#FFFFFF', '#111111']],
  ['nur_ger2', '1. FC Nürnberg', 'FCN', 'ger', 'ger_2', 'Nuremberg', 'Max-Morlock-Stadion', 50000, 74, 19500000, ['#7F1D1D', '#FFFFFF', '#111111']],
  ['pad_ger2', 'SC Paderborn 07', 'SCP', 'ger', 'ger_2', 'Paderborn', 'Home Deluxe Arena', 15000, 74, 19000000, ['#1D4ED8', '#111111', '#FFFFFF'], 'vertical'],
  ['mag_ger2', '1. FC Magdeburg', 'FCM', 'ger', 'ger_2', 'Magdeburg', 'Avnet Arena', 30098, 73, 17000000, ['#1D4ED8', '#FFFFFF', '#111111']],
  ['elv_ger2', 'SV Elversberg', 'ELV', 'ger', 'ger_2', 'Spiesen-Elversberg', 'Waldstadion Kaiserlinde', 10000, 73, 16500000, ['#111111', '#FFFFFF', '#38BDF8']],
  ['fur_ger2', 'SpVgg Greuther Fürth', 'SGF', 'ger', 'ger_2', 'Fürth', 'Sportpark Ronhof', 16626, 72, 15500000, ['#16A34A', '#FFFFFF', '#111111'], 'hoops'],
  ['dar_ger2', 'SV Darmstadt 98', 'D98', 'ger', 'ger_2', 'Darmstadt', 'Merck-Stadion am Böllenfalltor', 17810, 73, 17500000, ['#1D4ED8', '#FFFFFF', '#111111']],
  ['boc_ger2', 'VfL Bochum', 'BOC', 'ger', 'ger_2', 'Bochum', 'Vonovia Ruhrstadion', 26000, 74, 21000000, ['#1E3A8A', '#FFFFFF', '#38BDF8']],
  ['kie_ger2', 'Holstein Kiel', 'KIE', 'ger', 'ger_2', 'Kiel', 'Holstein-Stadion', 15034, 74, 20000000, ['#1D4ED8', '#FFFFFF', '#DC2626']],
  ['bra_ger2', 'Eintracht Braunschweig', 'EBS', 'ger', 'ger_2', 'Braunschweig', 'Eintracht-Stadion', 23325, 71, 13000000, ['#FACC15', '#1D4ED8', '#FFFFFF']],
  ['mun_ger2', 'Preußen Münster', 'PRM', 'ger', 'ger_2', 'Münster', 'Preußenstadion', 14300, 71, 12500000, ['#16A34A', '#111111', '#FFFFFF']],

  // ============================================================================
  // FRANÇA - LIGUE 2 BKT (fra_2: 15 novos + Paris FC = 16)
  // ============================================================================
  ['lor_fra2', 'FC Lorient', 'LOR', 'fra', 'fra_2', 'Lorient', 'Stade du Moustoir', 18500, 75, 24000000, ['#F97316', '#111111', '#FFFFFF']],
  ['met_fra2', 'FC Metz', 'MET', 'fra', 'fra_2', 'Metz', 'Stade Saint-Symphorien', 28786, 74, 21000000, ['#7F1D1D', '#FFFFFF', '#111111']],
  ['cle_fra2', 'Clermont Foot', 'CLE', 'fra', 'fra_2', 'Clermont-Ferrand', 'Stade Gabriel-Montpied', 13000, 73, 16000000, ['#991B1B', '#1E3A8A', '#FFFFFF']],
  ['gui_fra2', 'EA Guingamp', 'GUI', 'fra', 'fra_2', 'Guingamp', 'Stade de Roudourou', 19060, 72, 14500000, ['#DC2626', '#111111', '#FFFFFF']],
  ['cae_fra2', 'SM Caen', 'CAE', 'fra', 'fra_2', 'Caen', 'Stade Michel d’Ornano', 20300, 72, 15000000, ['#1D4ED8', '#DC2626', '#FFFFFF'], 'vertical'],
  ['bas_fra2', 'SC Bastia', 'BAS', 'fra', 'fra_2', 'Bastia', 'Stade Armand-Cesari', 16048, 72, 13500000, ['#1D4ED8', '#FFFFFF', '#111111']],
  ['dun_fra2', 'USL Dunkerque', 'DUN', 'fra', 'fra_2', 'Dunquerque', 'Stade Marcel-Tribut', 4933, 72, 13000000, ['#FFFFFF', '#38BDF8', '#111111']],
  ['lav_fra2', 'Stade Lavallois', 'LAV', 'fra', 'fra_2', 'Laval', 'Stade Francis-Le-Basser', 18607, 71, 12000000, ['#F97316', '#111111', '#FFFFFF']],
  ['gre_fra2', 'Grenoble Foot 38', 'GF3', 'fra', 'fra_2', 'Grenoble', 'Stade des Alpes', 20068, 71, 12500000, ['#1D4ED8', '#FFFFFF', '#111111']],
  ['ann_fra2', 'FC Annecy', 'ANN', 'fra', 'fra_2', 'Annecy', 'Parc des Sports', 15660, 71, 12000000, ['#DC2626', '#FFFFFF', '#111111']],
  ['rod_fra2', 'Rodez AF', 'ROD', 'fra', 'fra_2', 'Rodez', 'Stade Paul-Lignon', 6800, 71, 11500000, ['#DC2626', '#FACC15', '#111111']],
  ['ami_fra2', 'Amiens SC', 'AMI', 'fra', 'fra_2', 'Amiens', 'Stade de la Licorne', 12097, 72, 13500000, ['#FFFFFF', '#111111', '#64748B']],
  ['pau_fra2', 'Pau FC', 'PAU', 'fra', 'fra_2', 'Pau', 'Nouste Camp', 4031, 70, 10500000, ['#FACC15', '#1E3A8A', '#FFFFFF']],
  ['aja_fra2', 'AC Ajaccio', 'ACA', 'fra', 'fra_2', 'Ajaccio', 'Stade Michel-Moretti', 10446, 71, 12500000, ['#FFFFFF', '#DC2626', '#111111'], 'vertical'],
  ['tro_fra2', 'ESTAC Troyes', 'TRO', 'fra', 'fra_2', 'Troyes', 'Stade de l’Aube', 20400, 72, 16000000, ['#1D4ED8', '#FFFFFF', '#FACC15']],

  // ============================================================================
  // PORTUGAL - LIGA PORTUGAL 2 (por_2: 15 novos + Marítimo = 16)
  // ============================================================================
  ['ton_por2', 'CD Tondela', 'TON', 'por', 'por_2', 'Tondela', 'Estádio João Cardoso', 5000, 72, 9000000, ['#FACC15', '#16A34A', '#111111'], 'vertical'],
  ['viz_por2', 'FC Vizela', 'VIZ', 'por', 'por_2', 'Vizela', 'Estádio do FC Vizela', 6000, 72, 8800000, ['#1D4ED8', '#FFFFFF', '#38BDF8']],
  ['cha_por2', 'GD Chaves', 'CHA', 'por', 'por_2', 'Chaves', 'Estádio Municipal Eng.º Manuel Branco Teixeira', 8400, 72, 8500000, ['#7F1D1D', '#1D4ED8', '#FFFFFF'], 'vertical'],
  ['pac_por2', 'FC Paços de Ferreira', 'PAC', 'por', 'por_2', 'Paços de Ferreira', 'Estádio Capital do Móvel', 9076, 72, 8200000, ['#FACC15', '#16A34A', '#FFFFFF']],
  ['aca_por2', 'Académico de Viseu', 'ACV', 'por', 'por_2', 'Viseu', 'Estádio do Fontelo', 6912, 71, 7800000, ['#111111', '#FFFFFF', '#FACC15']],
  ['pen_por2', 'FC Penafiel', 'PEN', 'por', 'por_2', 'Penafiel', 'Estádio Municipal 25 de Abril', 5230, 71, 7200000, ['#DC2626', '#111111', '#FFFFFF']],
  ['lei_por2', 'UD Leiria', 'UDL', 'por', 'por_2', 'Leiria', 'Estádio Dr. Magalhães Pessoa', 23888, 71, 7600000, ['#FFFFFF', '#DC2626', '#111111']],
  ['tor_por2', 'SCU Torreense', 'TOR', 'por', 'por_2', 'Torres Vedras', 'Estádio Manuel Marques', 12000, 71, 7400000, ['#1D4ED8', '#DC2626', '#FFFFFF']],
  ['fei_por2', 'CD Feirense', 'FEI', 'por', 'por_2', 'Santa Maria da Feira', 'Estádio Marcolino de Castro', 5401, 70, 6800000, ['#1D4ED8', '#FFFFFF', '#111111']],
  ['maf_por2', 'CD Mafra', 'MAF', 'por', 'por_2', 'Mafra', 'Estádio Municipal de Mafra', 1257, 70, 6600000, ['#FACC15', '#16A34A', '#111111']],
  ['alv_por2', 'FC Alverca', 'ALV', 'por', 'por_2', 'Alverca do Ribatejo', 'Complexo Desportivo FC Alverca', 7705, 71, 7500000, ['#1D4ED8', '#DC2626', '#FFFFFF']],
  ['leix_por2', 'Leixões SC', 'LEI', 'por', 'por_2', 'Matosinhos', 'Estádio do Mar', 9766, 70, 6500000, ['#DC2626', '#FFFFFF', '#111111']],
  ['oli_por2', 'UD Oliveirense', 'OLI', 'por', 'por_2', 'Oliveira de Azeméis', 'Estádio Carlos Osório', 1750, 69, 5800000, ['#DC2626', '#1E3A8A', '#FFFFFF']],
  ['fel_por2', 'FC Felgueiras', 'FEL', 'por', 'por_2', 'Felgueiras', 'Estádio Dr. Machado de Matos', 7540, 70, 6200000, ['#1D4ED8', '#DC2626', '#FFFFFF']],
  ['por_b2', 'FC Porto B', 'PTB', 'por', 'por_2', 'Vila Nova de Gaia', 'Estádio Luís Filipe Menezes', 3800, 71, 8000000, ['#003DA5', '#FFFFFF', '#111111'], 'vertical'],

  // ============================================================================
  // URUGUAI - SEGUNDA DIVISIÓN PROFESIONAL (uru_2: 12 clubes)
  // ============================================================================
  ['ram_uru2', 'Rampla Juniors', 'RAM', 'uru', 'uru_2', 'Montevidéu', 'Estadio Olímpico', 6000, 66, 2200000, ['#DC2626', '#16A34A', '#FFFFFF'], 'vertical'],
  ['fen_uru2', 'CA Fénix', 'FEN', 'uru', 'uru_2', 'Montevidéu', 'Parque Capurro', 5500, 66, 2300000, ['#7E22CE', '#FFFFFF', '#111111']],
  ['ren_uru2', 'CA Rentistas', 'REN', 'uru', 'uru_2', 'Montevidéu', 'Complejo Rentistas', 10600, 65, 2100000, ['#DC2626', '#FFFFFF', '#111111']],
  ['ate_uru2', 'CA Atenas', 'ATE', 'uru', 'uru_2', 'San Carlos', 'Estadio Atenas', 6500, 64, 1800000, ['#1D4ED8', '#FACC15', '#FFFFFF']],
  ['tac_uru2', 'Tacuarembó FC', 'TAC', 'uru', 'uru_2', 'Tacuarembó', 'Raúl Goyenola', 8000, 64, 1750000, ['#DC2626', '#FFFFFF', '#111111']],
  ['sud_uru2', 'IA Sud América', 'SUD', 'uru', 'uru_2', 'Montevidéu', 'Parque Fossa', 6000, 64, 1700000, ['#F97316', '#111111', '#FFFFFF']],
  ['ori_uru2', 'Oriental de La Paz', 'ORI', 'uru', 'uru_2', 'La Paz', 'Parque Oriental', 4000, 63, 1500000, ['#38BDF8', '#FFFFFF', '#111111']],
  ['col_uru2', 'Colón FC', 'CLN', 'uru', 'uru_2', 'Montevidéu', 'Parque Suero', 2500, 63, 1500000, ['#16A34A', '#FFFFFF', '#111111']],
  ['urs_uru2', 'Uruguay Montevideo', 'UMV', 'uru', 'uru_2', 'Montevidéu', 'Parque ANCAP', 4000, 65, 1950000, ['#38BDF8', '#111111', '#FFFFFF']],
  ['la_luz_uru2', 'La Luz FC', 'LLZ', 'uru', 'uru_2', 'Montevidéu', 'Parque Palermo', 6500, 64, 1800000, ['#FFFFFF', '#16A34A', '#111111']],
  ['art_uru2', 'Artigas SAD', 'ART', 'uru', 'uru_2', 'Artigas', 'Matías González', 7000, 63, 1450000, ['#1D4ED8', '#FFFFFF', '#DC2626']],
  ['cerr_uru2', 'Cerrito CS', 'CER', 'uru', 'uru_2', 'Montevidéu', 'Parque Maracaná', 8000, 64, 1700000, ['#16A34A', '#FACC15', '#111111']],

  // ============================================================================
  // COLÔMBIA - TORNEO BETPLAY (col_2: 14 clubes)
  // ============================================================================
  ['qui_col2', 'Deportes Quindío', 'QND', 'col', 'col_2', 'Armênia', 'Centenario de Armenia', 20716, 68, 3500000, ['#16A34A', '#FACC15', '#FFFFFF']],
  ['hui_col2', 'Atlético Huila', 'HUI', 'col', 'col_2', 'Neiva', 'Guillermo Plazas Alcid', 12000, 67, 3200000, ['#FACC15', '#16A34A', '#FFFFFF']],
  ['mag_col2', 'Unión Magdalena', 'UMG', 'col', 'col_2', 'Santa Marta', 'Sierra Nevada', 16000, 68, 3400000, ['#DC2626', '#1D4ED8', '#FFFFFF'], 'vertical'],
  ['car_col2', 'Real Cartagena', 'RCA', 'col', 'col_2', 'Cartagena', 'Jaime Morón León', 16068, 68, 3600000, ['#FACC15', '#16A34A', '#FFFFFF']],
  ['cor_col2', 'Cortuluá FC', 'CTU', 'col', 'col_2', 'Tuluá', 'Doce de Octubre', 16000, 66, 2800000, ['#DC2626', '#16A34A', '#FFFFFF']],
  ['pat_col2', 'Patriotas Boyacá', 'PAT', 'col', 'col_2', 'Tunja', 'La Independencia', 20630, 67, 3000000, ['#DC2626', '#16A34A', '#FFFFFF']],
  ['env_col2', 'Envigado FC', 'ENV', 'col', 'col_2', 'Envigado', 'Polideportivo Sur', 14000, 68, 3500000, ['#F97316', '#16A34A', '#FFFFFF']],
  ['leo_col2', 'Itagüí Leones', 'LEO', 'col', 'col_2', 'Itagüí', 'Metropolitano Ditaires', 12000, 65, 2500000, ['#FACC15', '#111111', '#FFFFFF']],
  ['tig_col2', 'Tigres FC', 'TIG', 'col', 'col_2', 'Bogotá', 'Metropolitano de Techo', 10000, 65, 2400000, ['#FACC15', '#1D4ED8', '#FFFFFF']],
  ['bog_col2', 'Bogotá FC', 'BOG', 'col', 'col_2', 'Bogotá', 'Metropolitano de Techo', 10000, 64, 2200000, ['#FACC15', '#DC2626', '#111111']],
  ['ors_col2', 'Orsomarso SC', 'ORS', 'col', 'col_2', 'Palmira', 'Francisco Rivera Escobar', 15300, 65, 2300000, ['#1D4ED8', '#FFFFFF', '#DC2626']],
  ['cun_col2', 'Real Cundinamarca', 'RCU', 'col', 'col_2', 'Bogotá', 'Parque Estadio Olaya Herrera', 2500, 65, 2300000, ['#1D4ED8', '#FACC15', '#FFFFFF']],
  ['bar_col2', 'Barranquilla FC', 'BQF', 'col', 'col_2', 'Barranquilla', 'Romelio Martínez', 8600, 65, 2500000, ['#DC2626', '#FFFFFF', '#1D4ED8'], 'vertical'],
  ['val_col2', 'Boca Juniors de Cali', 'BJC', 'col', 'col_2', 'Cáli', 'Pascual Guerrero', 38588, 65, 2400000, ['#1E3A8A', '#FACC15', '#FFFFFF'], 'hoops'],

  // ============================================================================
  // CHILE - PRIMERA B (chi_2: 14 clubes)
  // ============================================================================
  ['wan_chi2', 'Santiago Wanderers', 'SWA', 'chi', 'chi_2', 'Valparaíso', 'Elías Figueroa Brander', 20575, 68, 3400000, ['#16A34A', '#FFFFFF', '#111111']],
  ['ran_chi2', 'Rangers de Talca', 'RAN', 'chi', 'chi_2', 'Talca', 'Fiscal de Talca', 16070, 67, 2900000, ['#DC2626', '#111111', '#FFFFFF'], 'vertical'],
  ['cob_chi2', 'Cobreloa', 'CBL', 'chi', 'chi_2', 'Calama', 'Zorros del Desierto', 12102, 68, 3300000, ['#F97316', '#FFFFFF', '#111111']],
  ['cop_chi2', 'Deportes Copiapó', 'CPO', 'chi', 'chi_2', 'Copiapó', 'Luis Valenzuela Hermosilla', 8000, 67, 2900000, ['#DC2626', '#FFFFFF', '#111111']],
  ['tem_chi2', 'Deportes Temuco', 'TEM', 'chi', 'chi_2', 'Temuco', 'Germán Becker', 18413, 67, 3000000, ['#FFFFFF', '#16A34A', '#111111']],
  ['ant_chi2', 'Deportes Antofagasta', 'ANT', 'chi', 'chi_2', 'Antofagasta', 'Calvo y Bascuñán', 21178, 67, 3000000, ['#38BDF8', '#FFFFFF', '#111111']],
  ['mag_chi2', 'Magallanes', 'MAG', 'chi', 'chi_2', 'San Bernardo', 'Municipal Luis Navarro Avilés', 3500, 66, 2600000, ['#38BDF8', '#FFFFFF', '#111111'], 'vertical'],
  ['san_chi2', 'San Marcos de Arica', 'SMA', 'chi', 'chi_2', 'Arica', 'Carlos Dittborn', 10000, 66, 2500000, ['#38BDF8', '#FFFFFF', '#FACC15']],
  ['sfe_chi2', 'Unión San Felipe', 'USF', 'chi', 'chi_2', 'San Felipe', 'Municipal de San Felipe', 10000, 65, 2200000, ['#FFFFFF', '#DC2626', '#111111']],
  ['bar_chi2', 'AC Barnechea', 'BAR', 'chi', 'chi_2', 'Santiago', 'Municipal de Lo Barnechea', 2500, 65, 2100000, ['#FACC15', '#1D4ED8', '#FFFFFF']],
  ['slq_chi2', 'San Luis de Quillota', 'SLQ', 'chi', 'chi_2', 'Quillota', 'Lucio Fariña Fernández', 7703, 66, 2400000, ['#FACC15', '#111111', '#FFFFFF']],
  ['cur_chi2', 'Curicó Unido', 'CUR', 'chi', 'chi_2', 'Curicó', 'La Granja', 8278, 66, 2600000, ['#FFFFFF', '#DC2626', '#111111'], 'sash'],
  ['rec_chi2', 'Deportes Recoleta', 'REC', 'chi', 'chi_2', 'Santiago', 'Leonel Sánchez Lineros', 2000, 65, 2100000, ['#1D4ED8', '#FFFFFF', '#111111']],
  ['ssc_chi2', 'Deportes Santa Cruz', 'DSC', 'chi', 'chi_2', 'Santa Cruz', 'Joaquín Muñoz García', 4000, 65, 2100000, ['#FFFFFF', '#1D4ED8', '#111111']],

  // ============================================================================
  // EQUADOR - LIGAPRO SERIE B (ecu_2: 10 clubes)
  // ============================================================================
  ['nac_ecu2', 'El Nacional', 'NAC', 'ecu', 'ecu_2', 'Quito', 'Olímpico Atahualpa', 35258, 68, 3200000, ['#DC2626', '#1D4ED8', '#FFFFFF']],
  ['imb_ecu2', 'Imbabura SC', 'IMB', 'ecu', 'ecu_2', 'Ibarra', 'Olímpico de Ibarra', 17300, 65, 2100000, ['#1D4ED8', '#DC2626', '#FFFFFF']],
  ['cum_ecu2', 'Cumbayá FC', 'CUM', 'ecu', 'ecu_2', 'Quito', 'Olímpico Atahualpa', 35258, 65, 2100000, ['#1E3A8A', '#FACC15', '#FFFFFF']],
  ['gua_ecu2', 'Gualaceo SC', 'GUA', 'ecu', 'ecu_2', 'Azogues', 'Jorge Andrade Cantos', 14000, 65, 2000000, ['#FACC15', '#16A34A', '#FFFFFF']],
  ['9oc_ecu2', '9 de Octubre FC', '9OC', 'ecu', 'ecu_2', 'Guayaquil', 'Modelo Alberto Spencer', 42000, 65, 2200000, ['#38BDF8', '#FFFFFF', '#111111']],
  ['cha_ecu2', 'Chacaritas FC', 'CHC', 'ecu', 'ecu_2', 'Pelileo', 'Ciudad de Pelileo', 8000, 64, 1800000, ['#F97316', '#111111', '#FFFFFF']],
  ['var_ecu2', 'Vargas Torres', 'VTO', 'ecu', 'ecu_2', 'Esmeraldas', 'Folke Anderson', 14000, 64, 1750000, ['#16A34A', '#FFFFFF', '#111111']],
  ['idj_ecu2', 'Independiente Juniors', 'IDJ', 'ecu', 'ecu_2', 'Sangolquí', 'Banco Guayaquil', 12000, 66, 2500000, ['#1D4ED8', '#111111', '#FFFFFF']],
  ['san_ecu2', 'San Antonio FC', 'SAF', 'ecu', 'ecu_2', 'Ibarra', 'Olímpico de Ibarra', 17300, 64, 1800000, ['#7F1D1D', '#FFFFFF', '#111111']],
  ['ame_ecu2', 'América de Quito', 'AMQ', 'ecu', 'ecu_2', 'Quito', 'Olímpico Atahualpa', 35258, 64, 1900000, ['#16A34A', '#FFFFFF', '#111111']],

  // ============================================================================
  // PARAGUAI - DIVISIÓN INTERMEDIA (par_2: 12 clubes)
  // ============================================================================
  ['sol_par2', 'Sol de América', 'SOL', 'par', 'par_2', 'Villa Elisa', 'Luis Alfonso Giagni', 11000, 67, 2800000, ['#1D4ED8', '#FFFFFF', '#111111']],
  ['gfe_par2', 'General Caballero JLM', 'GCA', 'par', 'par_2', 'Mallorquín', 'Ka’arendy', 10120, 66, 2500000, ['#DC2626', '#FFFFFF', '#111111']],
  ['gua_par2', 'Guaireña FC', 'GUA', 'par', 'par_2', 'Villarrica', 'Parque del Guairá', 15000, 66, 2400000, ['#38BDF8', '#FFFFFF', '#111111']],
  ['res_par2', 'Resistencia SC', 'RES', 'par', 'par_2', 'Assunção', 'Tomás Beggan Correa', 6500, 65, 2000000, ['#38BDF8', '#FFFFFF', '#111111']],
  ['ind_par2', 'Independiente CG', 'ICG', 'par', 'par_2', 'Assunção', 'Ricardo Gregor', 4000, 65, 2000000, ['#1D4ED8', '#FFFFFF', '#111111']],
  ['fer_par2', 'Fernando de la Mora', 'FDM', 'par', 'par_2', 'Assunção', 'Emiliano Ghezzi', 6000, 65, 1950000, ['#DC2626', '#111111', '#FFFFFF']],
  ['col_par2', 'Atlético Colegiales', 'COL', 'par', 'par_2', 'Lambaré', 'Luciano Zacarías', 4500, 64, 1750000, ['#DC2626', '#FACC15', '#111111']],
  ['12o_par2', '12 de Octubre', '12O', 'par', 'par_2', 'Itauguá', 'Luis Alberto Salinas', 10000, 65, 2100000, ['#1D4ED8', '#FFFFFF', '#111111']],
  ['car_par2', 'Sportivo Carapeguá', 'CAR', 'par', 'par_2', 'Carapeguá', 'Municipal de Carapeguá', 10000, 65, 1950000, ['#DC2626', '#FFFFFF', '#111111']],
  ['pas_par2', 'Pastoreo FC', 'PAS', 'par', 'par_2', 'Juan Manuel Frutos', 'Complejo Pastoreo', 5000, 64, 1800000, ['#16A34A', '#FFFFFF', '#111111']],
  ['mar_par2', 'Martín Ledesma', 'MLE', 'par', 'par_2', 'Capiatá', 'Enrique Soler', 5000, 64, 1750000, ['#DC2626', '#FACC15', '#FFFFFF']],
  ['riv_par2', 'River Plate (PAR)', 'RIV', 'par', 'par_2', 'Assunção', 'Jardines del Kelito', 6500, 65, 2000000, ['#FFFFFF', '#DC2626', '#111111'], 'sash'],

  // ============================================================================
  // PERU - LIGA 2 (per_2: 12 clubes)
  // ============================================================================
  ['cva_per2', 'Universidad César Vallejo', 'UCV', 'per', 'per_2', 'Trujillo', 'Mansiche', 25036, 68, 3500000, ['#F97316', '#1E3A8A', '#FFFFFF']],
  ['man_per2', 'Carlos A. Mannucci', 'CAM', 'per', 'per_2', 'Trujillo', 'Mansiche', 25036, 67, 3000000, ['#1D4ED8', '#FFFFFF', '#DC2626']],
  ['mun_per2', 'Deportivo Municipal', 'MUN', 'per', 'per_2', 'Lima', 'Iván Elías Moreno', 13000, 67, 2900000, ['#FFFFFF', '#DC2626', '#111111'], 'sash'],
  ['usm_per2', 'Universidad San Martín', 'USM', 'per', 'per_2', 'Lima', 'Alberto Gallardo', 11600, 66, 2600000, ['#FFFFFF', '#1D4ED8', '#111111']],
  ['com_per2', 'Comerciantes FC', 'COM', 'per', 'per_2', 'Iquitos', 'Max Augustín', 24576, 65, 2300000, ['#16A34A', '#FFFFFF', '#111111']],
  ['lla_per2', 'Deportivo Llacuabamba', 'LLA', 'per', 'per_2', 'Huamachuco', 'Municipal de Huamachuco', 5000, 65, 2200000, ['#38BDF8', '#FFFFFF', '#111111']],
  ['san_per2', 'Santos FC Nazca', 'SAN', 'per', 'per_2', 'Nazca', 'Municipal de Nasca', 10000, 65, 2200000, ['#1D4ED8', '#FFFFFF', '#FACC15']],
  ['bin_per2', 'Deportivo Binacional', 'BIN', 'per', 'per_2', 'Juliaca', 'Guillermo Briceño Rosamedina', 20030, 66, 2500000, ['#38BDF8', '#FFFFFF', '#111111']],
  ['ada_per2', 'ADA Jaén', 'ADA', 'per', 'per_2', 'Jaén', 'Víctor Montoya Segura', 9000, 64, 2000000, ['#16A34A', '#FACC15', '#FFFFFF']],
  ['pir_per2', 'Pirata FC', 'PIR', 'per', 'per_2', 'Chiclayo', 'Municipal de la Juventud', 5000, 64, 1900000, ['#111111', '#FFFFFF', '#DC2626']],
  ['uca_per2', 'UCV Moquegua', 'UMO', 'per', 'per_2', 'Moquegua', '25 de Noviembre', 21000, 64, 1950000, ['#1D4ED8', '#FACC15', '#FFFFFF']],
  ['can_per2', 'Academia Cantolao', 'CAN', 'per', 'per_2', 'Callao', 'Miguel Grau', 17000, 65, 2300000, ['#FACC15', '#111111', '#FFFFFF']],

  // ============================================================================
  // BOLÍVIA - 2ª DIVISÃO / COPA SIMÓN BOLÍVAR (bol_2: 12 clubes)
  // ============================================================================
  ['wilst_bol2', 'Jorge Wilstermann', 'WIL', 'bol', 'bol_2', 'Cochabamba', 'Félix Capriles', 32303, 68, 3100000, ['#DC2626', '#1D4ED8', '#FFFFFF']],
  ['sj_bol2', 'San José Oruro', 'SJO', 'bol', 'bol_2', 'Oruro', 'Jesús Bermúdez', 33795, 66, 2300000, ['#FFFFFF', '#1D4ED8', '#111111'], 'sash'],
  ['pal_bol2', 'Palmaflor del Trópico', 'PAL', 'bol', 'bol_2', 'Villa Tunari', 'Bicentenario de Villa Tunari', 25000, 65, 2200000, ['#16A34A', '#FACC15', '#FFFFFF']],
  ['vac_bol2', 'Vaca Díez', 'VAC', 'bol', 'bol_2', 'Cobija', 'Roberto Jordán Cuéllar', 24000, 64, 1900000, ['#38BDF8', '#FFFFFF', '#111111']],
  ['lib_bol2', 'Libertad Gran Mamoré', 'LGM', 'bol', 'bol_2', 'Trinidad', 'Gran Mamoré', 15000, 64, 1900000, ['#16A34A', '#FFFFFF', '#111111']],
  ['tor_bol2', 'Torre Fuerte', 'TFE', 'bol', 'bol_2', 'Santa Cruz', 'Tahuichi Aguilera', 38000, 63, 1750000, ['#1D4ED8', '#FFFFFF', '#FACC15']],
  ['fas_bol2', 'CD Fatic', 'FAT', 'bol', 'bol_2', 'El Alto', 'Municipal de Villa Ingenio', 25000, 64, 1850000, ['#FACC15', '#111111', '#FFFFFF']],
  ['cic_bol2', 'Ciclón Tarija', 'CIC', 'bol', 'bol_2', 'Tarija', 'IV Centenario', 20000, 64, 1800000, ['#38BDF8', '#FFFFFF', '#111111']],
  ['des_bol2', 'Destroyers', 'DES', 'bol', 'bol_2', 'Santa Cruz', 'Tahuichi Aguilera', 38000, 64, 1850000, ['#FACC15', '#111111', '#FFFFFF']],
  ['nue_bol2', 'Nueva Santa Cruz', 'NSC', 'bol', 'bol_2', 'Warnes', 'Samuel Vaca Jiménez', 9000, 63, 1700000, ['#DC2626', '#16A34A', '#FFFFFF']],
  ['pas_bol2', 'Pasión Celeste', 'PCE', 'bol', 'bol_2', 'Cochabamba', 'Félix Capriles', 32303, 63, 1650000, ['#38BDF8', '#FFFFFF', '#111111']],
  ['uni_bol2', 'Universitario de Sucre', 'USU', 'bol', 'bol_2', 'Sucre', 'Olímpico Patria', 30700, 65, 2100000, ['#DC2626', '#1D4ED8', '#FFFFFF']],

  // ============================================================================
  // VENEZUELA - LIGA FUTVE 2 (ven_2: 10 clubes)
  // ============================================================================
  ['ara_ven2', 'Aragua FC', 'ARA', 'ven', 'ven_2', 'Maracay', 'Hermanos Ghersi Páez', 14000, 64, 1800000, ['#FACC15', '#DC2626', '#111111']],
  ['min_ven2', 'Mineros de Guayana', 'MIN', 'ven', 'ven_2', 'Puerto Ordaz', 'CTE Cachamay', 41600, 65, 2000000, ['#111111', '#1D4ED8', '#FFFFFF'], 'vertical'],
  ['lar_ven2', 'Deportivo Lara', 'LAR', 'ven', 'ven_2', 'Barquisimeto', 'Metropolitano de Lara', 47913, 65, 2000000, ['#DC2626', '#111111', '#FFFFFF'], 'vertical'],
  ['yar_ven2', 'Yaracuyanos FC', 'YAR', 'ven', 'ven_2', 'San Felipe', 'Florentino Oropeza', 10000, 63, 1600000, ['#1D4ED8', '#FACC15', '#FFFFFF']],
  ['mir_ven2', 'Deportivo Miranda', 'DMI', 'ven', 'ven_2', 'Caracas', 'Brígido Iriarte', 10000, 63, 1600000, ['#16A34A', '#FFFFFF', '#111111']],
  ['bol_ven2', 'Bolívar SC', 'BOL', 'ven', 'ven_2', 'Ciudad Bolívar', 'CTE Cachamay', 41600, 62, 1450000, ['#1D4ED8', '#FACC15', '#FFFFFF']],
  ['mar_ven2', 'Marítimo de La Guaira', 'MLG', 'ven', 'ven_2', 'La Guaira', 'Camurí Chico', 3500, 64, 1750000, ['#16A34A', '#DC2626', '#FFFFFF'], 'vertical'],
  ['her_ven2', 'Héroes de Falcón', 'HFA', 'ven', 'ven_2', 'Coro', 'Ludgero Correia', 1500, 62, 1400000, ['#1D4ED8', '#FFFFFF', '#FACC15']],
  ['ure_ven2', 'Ureña SC', 'URE', 'ven', 'ven_2', 'Ureña', 'Umberto Laurano', 5000, 63, 1550000, ['#FFFFFF', '#1D4ED8', '#111111']],
  ['fro_ven2', 'Real Frontera', 'RFR', 'ven', 'ven_2', 'San Cristóbal', 'Pueblo Nuevo', 38755, 63, 1550000, ['#1E3A8A', '#FFFFFF', '#FACC15']],

  // ============================================================================
  // OUTROS EUROPA - 2ª DIVISÃO CHALLENGER (eur_2: 14 clubes europeus)
  // ============================================================================
  ['twe_eur2', 'FC Twente', 'TWE', 'eur', 'eur_2', 'Enschede', 'De Grolsch Veste', 30205, 76, 26000000, ['#DC2626', '#FFFFFF', '#111111']],
  ['gnk_eur2', 'KRC Genk', 'GNK', 'eur', 'eur_2', 'Genk', 'Cegeka Arena', 23718, 76, 28000000, ['#1D4ED8', '#FFFFFF', '#111111']],
  ['usg_eur2', 'Union Saint-Gilloise', 'USG', 'eur', 'eur_2', 'Bruxelas', 'Joseph Marien', 9400, 77, 29000000, ['#FACC15', '#1E3A8A', '#FFFFFF']],
  ['aek_eur2', 'AEK Atenas', 'AEK', 'eur', 'eur_2', 'Atenas', 'OPAP Arena', 32500, 76, 25000000, ['#FACC15', '#111111', '#FFFFFF']],
  ['pan_eur2', 'Panathinaikos FC', 'PAO', 'eur', 'eur_2', 'Atenas', 'Estádio Olímpico de Atenas', 69618, 76, 25000000, ['#16A34A', '#FFFFFF', '#111111']],
  ['yb_eur2', 'BSC Young Boys', 'YBO', 'eur', 'eur_2', 'Berna', 'Wankdorf', 32000, 76, 24000000, ['#FACC15', '#111111', '#FFFFFF']],
  ['bas_eur2', 'FC Basel', 'BSL', 'eur', 'eur_2', 'Basileia', 'St. Jakob-Park', 38512, 75, 22000000, ['#DC2626', '#1D4ED8', '#FFFFFF'], 'halves'],
  ['mid_eur2', 'FC Midtjylland', 'FCM', 'eur', 'eur_2', 'Herning', 'MCH Arena', 12000, 75, 22000000, ['#111111', '#DC2626', '#FFFFFF']],
  ['bod_eur2', 'FK Bodø/Glimt', 'BOD', 'eur', 'eur_2', 'Bodø', 'Aspmyra Stadion', 8270, 76, 21000000, ['#FACC15', '#111111', '#FFFFFF']],
  ['mal_eur2', 'Malmö FF', 'MFF', 'eur', 'eur_2', 'Malmö', 'Eleda Stadion', 22500, 74, 18000000, ['#38BDF8', '#FFFFFF', '#111111']],
  ['sla_eur2', 'SK Slavia Praga', 'SLA', 'eur', 'eur_2', 'Praga', 'Fortuna Arena', 19370, 76, 23000000, ['#DC2626', '#FFFFFF', '#111111'], 'halves'],
  ['dyn_eur2', 'Dynamo Kyiv', 'DYK', 'eur', 'eur_2', 'Kiev', 'Olímpico de Kiev', 70050, 76, 22000000, ['#FFFFFF', '#1D4ED8', '#FACC15']],
  ['par_eur2', 'FK Partizan', 'PAR', 'eur', 'eur_2', 'Belgrado', 'Estádio Partizan', 29775, 74, 17000000, ['#111111', '#FFFFFF', '#64748B'], 'vertical'],
  ['fer_eur2', 'Ferencvárosi TC', 'FTC', 'eur', 'eur_2', 'Budapeste', 'Groupama Arena', 22000, 74, 19000000, ['#16A34A', '#FFFFFF', '#111111'], 'vertical'],

  // ============================================================================
  // ESTADOS UNIDOS - USL CHAMPIONSHIP (usa_2: 12 clubes)
  // ============================================================================
  ['lou_usa2', 'Louisville City FC', 'LOU', 'usa', 'usa_2', 'Louisville', 'Lynn Family Stadium', 15304, 71, 14000000, ['#7E22CE', '#FFFFFF', '#FACC15']],
  ['sac_usa2', 'Sacramento Republic', 'SAC', 'usa', 'usa_2', 'Sacramento', 'Heart Health Park', 11569, 70, 12500000, ['#7F1D1D', '#FFFFFF', '#111111']],
  ['phx_usa2', 'Phoenix Rising FC', 'PHX', 'usa', 'usa_2', 'Phoenix', 'Phoenix Rising Stadium', 10000, 70, 12000000, ['#DC2626', '#111111', '#FFFFFF']],
  ['sa_usa2', 'San Antonio FC', 'SA', 'usa', 'usa_2', 'San Antonio', 'Toyota Field', 8296, 70, 12000000, ['#111111', '#DC2626', '#FFFFFF']],
  ['tam_usa2', 'Tampa Bay Rowdies', 'TBR', 'usa', 'usa_2', 'St. Petersburg', 'Al Lang Stadium', 7500, 70, 11500000, ['#16A34A', '#FACC15', '#FFFFFF'], 'hoops'],
  ['ind_usa2', 'Indy Eleven', 'IND', 'usa', 'usa_2', 'Indianápolis', 'Carroll Stadium', 10524, 69, 10500000, ['#1E3A8A', '#DC2626', '#FFFFFF']],
  ['chs_usa2', 'Charleston Battery', 'CHS', 'usa', 'usa_2', 'Charleston', 'Patriots Point', 5000, 70, 11000000, ['#FACC15', '#111111', '#FFFFFF'], 'vertical'],
  ['nm_usa2', 'New Mexico United', 'NMU', 'usa', 'usa_2', 'Albuquerque', 'Isotopes Park', 13500, 69, 10500000, ['#FACC15', '#111111', '#FFFFFF']],
  ['oc_usa2', 'Orange County SC', 'OC', 'usa', 'usa_2', 'Irvine', 'Championship Soccer Stadium', 5500, 69, 10000000, ['#F97316', '#111111', '#FFFFFF']],
  ['el_usa2', 'El Paso Locomotive', 'ELP', 'usa', 'usa_2', 'El Paso', 'Southwest University Park', 9500, 68, 9500000, ['#1E3A8A', '#38BDF8', '#FFFFFF']],
  ['col_usa2', 'Colorado Springs Switchbacks', 'COS', 'usa', 'usa_2', 'Colorado Springs', 'Weidner Field', 8000, 69, 10000000, ['#111111', '#38BDF8', '#FFFFFF']],
  ['det_usa2', 'Detroit City FC', 'DET', 'usa', 'usa_2', 'Detroit', 'Keyworth Stadium', 7933, 69, 9800000, ['#7F1D1D', '#D4AF37', '#FFFFFF']],

  // ============================================================================
  // ARÁBIA SAUDITA - SAUDI FIRST DIVISION / YELO LEAGUE (ksa_2: 12 clubes)
  // ============================================================================
  ['haz_ksa2', 'Al-Hazem SC', 'HAZ', 'ksa', 'ksa_2', 'Ar Rass', 'Al-Hazem Club Stadium', 8000, 70, 18000000, ['#FACC15', '#DC2626', '#1D4ED8']],
  ['tai_ksa2', 'Al-Tai FC', 'TAI', 'ksa', 'ksa_2', 'Hail', 'Prince Abdulaziz bin Musa’ed', 12000, 70, 17500000, ['#64748B', '#FFFFFF', '#111111']],
  ['abh_ksa2', 'Abha Club', 'ABH', 'ksa', 'ksa_2', 'Abha', 'Prince Sultan bin Abdulaziz', 20000, 70, 17000000, ['#DC2626', '#1D4ED8', '#FFFFFF']],
  ['ada_ksa2', 'Al-Adalah FC', 'ADA', 'ksa', 'ksa_2', 'Al-Hasa', 'Prince Abdullah bin Jalawi', 26000, 69, 14500000, ['#DC2626', '#1D4ED8', '#FFFFFF']],
  ['fai_ksa2', 'Al-Faisaly FC', 'FAI', 'ksa', 'ksa_2', 'Harmah', 'Al Majma’ah Sports City', 7000, 70, 16500000, ['#7F1D1D', '#FFFFFF', '#111111']],
  ['bat_ksa2', 'Al-Batin FC', 'BAT', 'ksa', 'ksa_2', 'Hafar Al-Batin', 'Al-Batin Club Stadium', 6000, 68, 13000000, ['#38BDF8', '#111111', '#FFFFFF']],
  ['ara_ksa2', 'Al-Arabi SC (KSA)', 'ARB', 'ksa', 'ksa_2', 'Unaizah', 'Department of Education Stadium', 10000, 68, 13500000, ['#DC2626', '#FFFFFF', '#111111']],
  ['ain_ksa2', 'Al-Ain FC (KSA)', 'AIN', 'ksa', 'ksa_2', 'Al Bahah', 'King Saud Sport City', 10000, 67, 12000000, ['#FACC15', '#1E3A8A', '#FFFFFF']],
  ['jab_ksa2', 'Al-Jabalain FC', 'JAB', 'ksa', 'ksa_2', 'Hail', 'Prince Abdulaziz bin Musa’ed', 12000, 68, 13000000, ['#7F1D1D', '#FFFFFF', '#111111']],
  ['naj_ksa2', 'Al-Najma SC', 'NAJ', 'ksa', 'ksa_2', 'Unaizah', 'Al-Najma Club Stadium', 7000, 68, 12500000, ['#16A34A', '#FFFFFF', '#111111']],
  ['oha_ksa2', 'Ohod Club', 'OHO', 'ksa', 'ksa_2', 'Medina', 'Prince Mohammed bin Abdul Aziz', 24000, 67, 12000000, ['#FACC15', '#111111', '#FFFFFF']],
  ['jed_ksa2', 'Jeddah Club', 'JED', 'ksa', 'ksa_2', 'Jidá', 'King Abdullah Reserve', 10000, 67, 11500000, ['#DC2626', '#FFFFFF', '#111111']],

  // ============================================================================
  // OUTROS DO MUNDO - 2ª DIVISÃO MUNDIAL (wor_2: 14 clubes globais)
  // ============================================================================
  ['kaw_wor2', 'Kawasaki Frontale', 'KAW', 'wor', 'wor_2', 'Kawasaki', 'Uvance Todoroki Stadium', 26827, 74, 21000000, ['#38BDF8', '#111111', '#FFFFFF']],
  ['yok_wor2', 'Sanfrecce Hiroshima', 'SAN', 'wor', 'wor_2', 'Hiroshima', 'Edion Peace Wing Hiroshima', 28520, 74, 19500000, ['#7E22CE', '#FFFFFF', '#111111']],
  ['jeo_wor2', 'Jeonbuk Hyundai Motors', 'JEO', 'wor', 'wor_2', 'Jeonju', 'Jeonju World Cup Stadium', 42477, 74, 20000000, ['#16A34A', '#FFFFFF', '#111111']],
  ['poh_wor2', 'Pohang Steelers', 'POH', 'wor', 'wor_2', 'Pohang', 'Pohang Steel Yard', 17443, 73, 17500000, ['#DC2626', '#111111', '#FFFFFF'], 'hoops'],
  ['pum_wor2', 'Pumas UNAM', 'PUM', 'wor', 'wor_2', 'Cidade do México', 'Olímpico Universitario', 58445, 74, 22000000, ['#1E3A8A', '#D4AF37', '#FFFFFF']],
  ['nec_wor2', 'Club Necaxa', 'NEC', 'wor', 'wor_2', 'Aguascalientes', 'Estadio Victoria', 23851, 72, 16500000, ['#DC2626', '#FFFFFF', '#111111'], 'vertical'],
  ['raj_wor2', 'Raja Casablanca', 'RAJ', 'wor', 'wor_2', 'Casablanca', 'Stade Mohammed V', 45891, 74, 18000000, ['#16A34A', '#FFFFFF', '#111111']],
  ['pyr_wor2', 'Pyramids FC', 'PYR', 'wor', 'wor_2', 'Cairo', '30 June Stadium', 30000, 74, 22000000, ['#1D4ED8', '#FFFFFF', '#FACC15']],
  ['orl_wor2', 'Orlando Pirates', 'PIR', 'wor', 'wor_2', 'Joanesburgo', 'Orlando Stadium', 37139, 73, 16000000, ['#111111', '#FFFFFF', '#DC2626']],
  ['kai_wor2', 'Kaizer Chiefs', 'KCH', 'wor', 'wor_2', 'Joanesburgo', 'FNB Stadium', 94736, 72, 15500000, ['#FACC15', '#111111', '#FFFFFF']],
  ['duha_wor2', 'Al-Duhail SC', 'DUH', 'wor', 'wor_2', 'Doha', 'Abdullah bin Khalifa', 10000, 74, 30000000, ['#DC2626', '#64748B', '#FFFFFF']],
  ['shab_wor2', 'Shabab Al Ahli', 'SAA', 'wor', 'wor_2', 'Dubai', 'Rashid Stadium', 12000, 74, 28000000, ['#DC2626', '#16A34A', '#FFFFFF']],
  ['syd_wor2', 'Sydney FC', 'SYD', 'wor', 'wor_2', 'Sydney', 'Allianz Stadium', 42500, 72, 14500000, ['#38BDF8', '#1E3A8A', '#FFFFFF']],
  ['mel_wor2', 'Melbourne Victory', 'MVF', 'wor', 'wor_2', 'Melbourne', 'AAMI Park', 30050, 72, 14000000, ['#1E3A8A', '#FFFFFF', '#111111']],
]);
