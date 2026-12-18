import type { Club, SeasonState } from '../types/game';
import { canonicalizeTrophyName, extractYearFromDateOrName } from '../utils/trophyHelpers';

export interface HistoricalChampionEntry {
  year: number;
  champion: string;
  runnerUp?: string;
}

export interface HistoricalCompetitionArchive {
  id: string;
  name: string;
  foundedYear: number;
  scope: 'Brasil' | 'América do Sul' | 'Europa' | 'Mundo';
  entries: HistoricalChampionEntry[];
  // Totais oficiais consolidados desde a criação até 2025
  clubTitleCounts: { club: string; titles: number }[];
}

export interface BallonDorHistoryEntry {
  year: number;
  winner: string;
  nationality: string;
  club: string;
}

export interface AllTimeScorerEntry {
  rank: number;
  player: string;
  nationality: string;
  goals: number;
  matches: number;
  era: string;
  clubs: string;
  active?: boolean;
}

export const HISTORICAL_CHAMPIONS_ARCHIVE: HistoricalCompetitionArchive[] = [
  {
    id: 'brasileirao_a',
    name: 'Brasileirão Série A',
    foundedYear: 1937,
    scope: 'Brasil',
    clubTitleCounts: [
      { club: 'SE Palmeiras', titles: 12 },
      { club: 'Santos FC', titles: 8 },
      { club: 'CR Flamengo', titles: 8 },
      { club: 'SC Corinthians', titles: 7 },
      { club: 'São Paulo FC', titles: 6 },
      { club: 'Cruzeiro EC', titles: 4 },
      { club: 'CR Vasco da Gama', titles: 4 },
      { club: 'Fluminense FC', titles: 4 },
      { club: 'SC Internacional', titles: 3 },
      { club: 'Atlético Mineiro', titles: 3 },
      { club: 'Botafogo FR', titles: 3 },
      { club: 'Grêmio FBPA', titles: 2 },
      { club: 'EC Bahia', titles: 2 },
      { club: 'Guarani FC', titles: 1 },
      { club: 'Coritiba FBC', titles: 1 },
      { club: 'Sport Recife', titles: 1 },
      { club: 'Athletico Paranaense', titles: 1 },
    ],
    entries: [
      { year: 2025, champion: 'CR Flamengo', runnerUp: 'SE Palmeiras' },
      { year: 2024, champion: 'Botafogo FR', runnerUp: 'SE Palmeiras' },
      { year: 2023, champion: 'SE Palmeiras', runnerUp: 'Grêmio FBPA' },
      { year: 2022, champion: 'SE Palmeiras', runnerUp: 'SC Internacional' },
      { year: 2021, champion: 'Atlético Mineiro', runnerUp: 'CR Flamengo' },
      { year: 2020, champion: 'CR Flamengo', runnerUp: 'SC Internacional' },
      { year: 2019, champion: 'CR Flamengo', runnerUp: 'Santos FC' },
      { year: 2018, champion: 'SE Palmeiras', runnerUp: 'CR Flamengo' },
      { year: 2017, champion: 'SC Corinthians', runnerUp: 'SE Palmeiras' },
      { year: 2016, champion: 'SE Palmeiras', runnerUp: 'Santos FC' },
      { year: 2015, champion: 'SC Corinthians', runnerUp: 'Atlético Mineiro' },
      { year: 2014, champion: 'Cruzeiro EC', runnerUp: 'São Paulo FC' },
      { year: 2013, champion: 'Cruzeiro EC', runnerUp: 'Grêmio FBPA' },
      { year: 2012, champion: 'Fluminense FC', runnerUp: 'Atlético Mineiro' },
      { year: 2011, champion: 'SC Corinthians', runnerUp: 'CR Vasco da Gama' },
      { year: 2010, champion: 'Fluminense FC', runnerUp: 'Cruzeiro EC' },
      { year: 2009, champion: 'CR Flamengo', runnerUp: 'SC Internacional' },
      { year: 2008, champion: 'São Paulo FC', runnerUp: 'Grêmio FBPA' },
      { year: 2007, champion: 'São Paulo FC', runnerUp: 'Santos FC' },
      { year: 2006, champion: 'São Paulo FC', runnerUp: 'SC Internacional' },
      { year: 2005, champion: 'SC Corinthians', runnerUp: 'SC Internacional' },
      { year: 2004, champion: 'Santos FC', runnerUp: 'Athletico Paranaense' },
      { year: 2003, champion: 'Cruzeiro EC', runnerUp: 'Santos FC' },
      { year: 2002, champion: 'Santos FC', runnerUp: 'SC Corinthians' },
      { year: 2001, champion: 'Athletico Paranaense', runnerUp: 'São Caetano' },
      { year: 2000, champion: 'CR Vasco da Gama', runnerUp: 'São Caetano' },
      { year: 1999, champion: 'SC Corinthians', runnerUp: 'Atlético Mineiro' },
      { year: 1998, champion: 'SC Corinthians', runnerUp: 'Cruzeiro EC' },
      { year: 1997, champion: 'CR Vasco da Gama', runnerUp: 'SE Palmeiras' },
      { year: 1996, champion: 'Grêmio FBPA', runnerUp: 'Portuguesa' },
      { year: 1995, champion: 'Botafogo FR', runnerUp: 'Santos FC' },
      { year: 1994, champion: 'SE Palmeiras', runnerUp: 'SC Corinthians' },
      { year: 1993, champion: 'SE Palmeiras', runnerUp: 'EC Vitória' },
      { year: 1992, champion: 'CR Flamengo', runnerUp: 'Botafogo FR' },
      { year: 1991, champion: 'São Paulo FC', runnerUp: 'Red Bull Bragantino' },
      { year: 1990, champion: 'SC Corinthians', runnerUp: 'São Paulo FC' },
      { year: 1989, champion: 'CR Vasco da Gama', runnerUp: 'São Paulo FC' },
      { year: 1988, champion: 'EC Bahia', runnerUp: 'SC Internacional' },
      { year: 1987, champion: 'Sport Recife / CR Flamengo', runnerUp: 'Guarani FC' },
      { year: 1986, champion: 'São Paulo FC', runnerUp: 'Guarani FC' },
      { year: 1985, champion: 'Coritiba FBC', runnerUp: 'Bangu' },
      { year: 1984, champion: 'Fluminense FC', runnerUp: 'CR Vasco da Gama' },
      { year: 1983, champion: 'CR Flamengo', runnerUp: 'Santos FC' },
      { year: 1982, champion: 'CR Flamengo', runnerUp: 'Grêmio FBPA' },
      { year: 1981, champion: 'Grêmio FBPA', runnerUp: 'São Paulo FC' },
      { year: 1980, champion: 'CR Flamengo', runnerUp: 'Atlético Mineiro' },
      { year: 1979, champion: 'SC Internacional', runnerUp: 'CR Vasco da Gama' },
      { year: 1978, champion: 'Guarani FC', runnerUp: 'SE Palmeiras' },
      { year: 1977, champion: 'São Paulo FC', runnerUp: 'Atlético Mineiro' },
      { year: 1976, champion: 'SC Internacional', runnerUp: 'SC Corinthians' },
      { year: 1975, champion: 'SC Internacional', runnerUp: 'Cruzeiro EC' },
      { year: 1974, champion: 'CR Vasco da Gama', runnerUp: 'Cruzeiro EC' },
      { year: 1973, champion: 'SE Palmeiras', runnerUp: 'São Paulo FC' },
      { year: 1972, champion: 'SE Palmeiras', runnerUp: 'Botafogo FR' },
      { year: 1971, champion: 'Atlético Mineiro', runnerUp: 'São Paulo FC' },
      { year: 1970, champion: 'Fluminense FC', runnerUp: 'SE Palmeiras' },
      { year: 1969, champion: 'SE Palmeiras', runnerUp: 'Cruzeiro EC' },
      { year: 1968, champion: 'Botafogo FR / Santos FC', runnerUp: 'Fortaleza EC / SC Internacional' },
      { year: 1967, champion: 'SE Palmeiras (2x)', runnerUp: 'SC Internacional / Náutico' },
      { year: 1966, champion: 'Cruzeiro EC', runnerUp: 'Santos FC' },
      { year: 1965, champion: 'Santos FC', runnerUp: 'CR Vasco da Gama' },
      { year: 1964, champion: 'Santos FC', runnerUp: 'CR Flamengo' },
      { year: 1963, champion: 'Santos FC', runnerUp: 'EC Bahia' },
      { year: 1962, champion: 'Santos FC', runnerUp: 'Botafogo FR' },
      { year: 1961, champion: 'Santos FC', runnerUp: 'EC Bahia' },
      { year: 1960, champion: 'SE Palmeiras', runnerUp: 'Fortaleza EC' },
      { year: 1959, champion: 'EC Bahia', runnerUp: 'Santos FC' },
      { year: 1937, champion: 'Atlético Mineiro', runnerUp: 'Fluminense FC' },
    ],
  },
  {
    id: 'copa_brasil',
    name: 'Copa do Brasil',
    foundedYear: 1989,
    scope: 'Brasil',
    clubTitleCounts: [
      { club: 'Cruzeiro EC', titles: 6 },
      { club: 'CR Flamengo', titles: 5 },
      { club: 'Grêmio FBPA', titles: 5 },
      { club: 'SE Palmeiras', titles: 4 },
      { club: 'SC Corinthians', titles: 4 },
      { club: 'Atlético Mineiro', titles: 2 },
      { club: 'Fluminense FC', titles: 1 },
      { club: 'SC Internacional', titles: 1 },
      { club: 'Santos FC', titles: 1 },
      { club: 'São Paulo FC', titles: 1 },
      { club: 'CR Vasco da Gama', titles: 1 },
      { club: 'Athletico Paranaense', titles: 1 },
      { club: 'Sport Recife', titles: 1 },
      { club: 'Criciúma EC', titles: 1 },
      { club: 'EC Juventude', titles: 1 },
      { club: 'EC Santo André', titles: 1 },
      { club: 'Paulista FC', titles: 1 },
    ],
    entries: [
      { year: 2025, champion: 'SC Corinthians', runnerUp: 'CR Vasco da Gama' },
      { year: 2024, champion: 'CR Flamengo', runnerUp: 'Atlético Mineiro' },
      { year: 2023, champion: 'São Paulo FC', runnerUp: 'CR Flamengo' },
      { year: 2022, champion: 'CR Flamengo', runnerUp: 'SC Corinthians' },
      { year: 2021, champion: 'Atlético Mineiro', runnerUp: 'Athletico Paranaense' },
      { year: 2020, champion: 'SE Palmeiras', runnerUp: 'Grêmio FBPA' },
      { year: 2019, champion: 'Athletico Paranaense', runnerUp: 'SC Internacional' },
      { year: 2018, champion: 'Cruzeiro EC', runnerUp: 'SC Corinthians' },
      { year: 2017, champion: 'Cruzeiro EC', runnerUp: 'CR Flamengo' },
      { year: 2016, champion: 'Grêmio FBPA', runnerUp: 'Atlético Mineiro' },
      { year: 2015, champion: 'SE Palmeiras', runnerUp: 'Santos FC' },
      { year: 2014, champion: 'Atlético Mineiro', runnerUp: 'Cruzeiro EC' },
      { year: 2013, champion: 'CR Flamengo', runnerUp: 'Athletico Paranaense' },
      { year: 2012, champion: 'SE Palmeiras', runnerUp: 'Coritiba FBC' },
      { year: 2011, champion: 'CR Vasco da Gama', runnerUp: 'Coritiba FBC' },
      { year: 2010, champion: 'Santos FC', runnerUp: 'EC Vitória' },
      { year: 2009, champion: 'SC Corinthians', runnerUp: 'SC Internacional' },
      { year: 2008, champion: 'Sport Recife', runnerUp: 'SC Corinthians' },
      { year: 2007, champion: 'Fluminense FC', runnerUp: 'Figueirense FC' },
      { year: 2006, champion: 'CR Flamengo', runnerUp: 'CR Vasco da Gama' },
      { year: 2005, champion: 'Paulista FC', runnerUp: 'Fluminense FC' },
      { year: 2004, champion: 'EC Santo André', runnerUp: 'CR Flamengo' },
      { year: 2003, champion: 'Cruzeiro EC', runnerUp: 'CR Flamengo' },
      { year: 2002, champion: 'SC Corinthians', runnerUp: 'Brasiliense FC' },
      { year: 2001, champion: 'Grêmio FBPA', runnerUp: 'SC Corinthians' },
      { year: 2000, champion: 'Cruzeiro EC', runnerUp: 'São Paulo FC' },
      { year: 1999, champion: 'EC Juventude', runnerUp: 'Botafogo FR' },
      { year: 1998, champion: 'SE Palmeiras', runnerUp: 'Cruzeiro EC' },
      { year: 1997, champion: 'Grêmio FBPA', runnerUp: 'CR Flamengo' },
      { year: 1996, champion: 'Cruzeiro EC', runnerUp: 'SE Palmeiras' },
      { year: 1995, champion: 'SC Corinthians', runnerUp: 'Grêmio FBPA' },
      { year: 1994, champion: 'Grêmio FBPA', runnerUp: 'Ceará SC' },
      { year: 1993, champion: 'Cruzeiro EC', runnerUp: 'Grêmio FBPA' },
      { year: 1992, champion: 'SC Internacional', runnerUp: 'Fluminense FC' },
      { year: 1991, champion: 'Criciúma EC', runnerUp: 'Grêmio FBPA' },
      { year: 1990, champion: 'CR Flamengo', runnerUp: 'Goiás EC' },
      { year: 1989, champion: 'Grêmio FBPA', runnerUp: 'Sport Recife' },
    ],
  },
  {
    id: 'libertadores',
    name: 'Copa Libertadores da América',
    foundedYear: 1960,
    scope: 'América do Sul',
    clubTitleCounts: [
      { club: 'CA Independiente', titles: 7 },
      { club: 'Boca Juniors', titles: 6 },
      { club: 'CA Peñarol', titles: 5 },
      { club: 'River Plate', titles: 4 },
      { club: 'Estudiantes de La Plata', titles: 4 },
      { club: 'CR Flamengo', titles: 4 },
      { club: 'Club Olimpia', titles: 3 },
      { club: 'Club Nacional', titles: 3 },
      { club: 'São Paulo FC', titles: 3 },
      { club: 'SE Palmeiras', titles: 3 },
      { club: 'Santos FC', titles: 3 },
      { club: 'Grêmio FBPA', titles: 3 },
      { club: 'SC Internacional', titles: 2 },
      { club: 'Cruzeiro EC', titles: 2 },
      { club: 'Atlético Nacional', titles: 2 },
      { club: 'Fluminense FC', titles: 1 },
      { club: 'Botafogo FR', titles: 1 },
      { club: 'Atlético Mineiro', titles: 1 },
      { club: 'SC Corinthians', titles: 1 },
      { club: 'CR Vasco da Gama', titles: 1 },
      { club: 'Colo-Colo', titles: 1 },
      { club: 'Racing Club', titles: 1 },
      { club: 'San Lorenzo', titles: 1 },
      { club: 'Vélez Sarsfield', titles: 1 },
      { club: 'Argentinos Juniors', titles: 1 },
      { club: 'LDU Quito', titles: 1 },
      { club: 'Once Caldas', titles: 1 },
    ],
    entries: [
      { year: 2025, champion: 'CR Flamengo', runnerUp: 'SE Palmeiras' },
      { year: 2024, champion: 'Botafogo FR', runnerUp: 'Atlético Mineiro' },
      { year: 2023, champion: 'Fluminense FC', runnerUp: 'Boca Juniors' },
      { year: 2022, champion: 'CR Flamengo', runnerUp: 'Athletico Paranaense' },
      { year: 2021, champion: 'SE Palmeiras', runnerUp: 'CR Flamengo' },
      { year: 2020, champion: 'SE Palmeiras', runnerUp: 'Santos FC' },
      { year: 2019, champion: 'CR Flamengo', runnerUp: 'River Plate' },
      { year: 2018, champion: 'River Plate', runnerUp: 'Boca Juniors' },
      { year: 2017, champion: 'Grêmio FBPA', runnerUp: 'CA Lanús' },
      { year: 2016, champion: 'Atlético Nacional', runnerUp: 'Independiente del Valle' },
      { year: 2015, champion: 'River Plate', runnerUp: 'Tigres' },
      { year: 2014, champion: 'San Lorenzo', runnerUp: 'Club Nacional (PAR)' },
      { year: 2013, champion: 'Atlético Mineiro', runnerUp: 'Club Olimpia' },
      { year: 2012, champion: 'SC Corinthians', runnerUp: 'Boca Juniors' },
      { year: 2011, champion: 'Santos FC', runnerUp: 'CA Peñarol' },
      { year: 2010, champion: 'SC Internacional', runnerUp: 'Chivas Guadalajara' },
      { year: 2009, champion: 'Estudiantes de La Plata', runnerUp: 'Cruzeiro EC' },
      { year: 2008, champion: 'LDU Quito', runnerUp: 'Fluminense FC' },
      { year: 2007, champion: 'Boca Juniors', runnerUp: 'Grêmio FBPA' },
      { year: 2006, champion: 'SC Internacional', runnerUp: 'São Paulo FC' },
      { year: 2005, champion: 'São Paulo FC', runnerUp: 'Athletico Paranaense' },
      { year: 2004, champion: 'Once Caldas', runnerUp: 'Boca Juniors' },
      { year: 2003, champion: 'Boca Juniors', runnerUp: 'Santos FC' },
      { year: 2002, champion: 'Club Olimpia', runnerUp: 'São Caetano' },
      { year: 2001, champion: 'Boca Juniors', runnerUp: 'Cruz Azul' },
      { year: 2000, champion: 'Boca Juniors', runnerUp: 'SE Palmeiras' },
      { year: 1999, champion: 'SE Palmeiras', runnerUp: 'Deportivo Cali' },
      { year: 1998, champion: 'CR Vasco da Gama', runnerUp: 'Barcelona SC' },
      { year: 1997, champion: 'Cruzeiro EC', runnerUp: 'Sporting Cristal' },
      { year: 1996, champion: 'River Plate', runnerUp: 'América de Cali' },
      { year: 1995, champion: 'Grêmio FBPA', runnerUp: 'Atlético Nacional' },
      { year: 1994, champion: 'Vélez Sarsfield', runnerUp: 'São Paulo FC' },
      { year: 1993, champion: 'São Paulo FC', runnerUp: 'Universidad Católica' },
      { year: 1992, champion: 'São Paulo FC', runnerUp: "Newell's Old Boys" },
      { year: 1991, champion: 'Colo-Colo', runnerUp: 'Club Olimpia' },
      { year: 1990, champion: 'Club Olimpia', runnerUp: 'Barcelona SC' },
      { year: 1989, champion: 'Atlético Nacional', runnerUp: 'Club Olimpia' },
      { year: 1988, champion: 'Club Nacional', runnerUp: "Newell's Old Boys" },
      { year: 1987, champion: 'CA Peñarol', runnerUp: 'América de Cali' },
      { year: 1986, champion: 'River Plate', runnerUp: 'América de Cali' },
      { year: 1985, champion: 'Argentinos Juniors', runnerUp: 'América de Cali' },
      { year: 1984, champion: 'CA Independiente', runnerUp: 'Grêmio FBPA' },
      { year: 1983, champion: 'Grêmio FBPA', runnerUp: 'CA Peñarol' },
      { year: 1982, champion: 'CA Peñarol', runnerUp: 'Cobreloa' },
      { year: 1981, champion: 'CR Flamengo', runnerUp: 'Cobreloa' },
      { year: 1980, champion: 'Club Nacional', runnerUp: 'SC Internacional' },
      { year: 1979, champion: 'Club Olimpia', runnerUp: 'Boca Juniors' },
      { year: 1978, champion: 'Boca Juniors', runnerUp: 'Deportivo Cali' },
      { year: 1977, champion: 'Boca Juniors', runnerUp: 'Cruzeiro EC' },
      { year: 1976, champion: 'Cruzeiro EC', runnerUp: 'River Plate' },
      { year: 1975, champion: 'CA Independiente', runnerUp: 'Unión Española' },
      { year: 1974, champion: 'CA Independiente', runnerUp: 'São Paulo FC' },
      { year: 1973, champion: 'CA Independiente', runnerUp: 'Colo-Colo' },
      { year: 1972, champion: 'CA Independiente', runnerUp: 'Universitario' },
      { year: 1971, champion: 'Club Nacional', runnerUp: 'Estudiantes de La Plata' },
      { year: 1970, champion: 'Estudiantes de La Plata', runnerUp: 'CA Peñarol' },
      { year: 1969, champion: 'Estudiantes de La Plata', runnerUp: 'Club Nacional' },
      { year: 1968, champion: 'Estudiantes de La Plata', runnerUp: 'SE Palmeiras' },
      { year: 1967, champion: 'Racing Club', runnerUp: 'Club Nacional' },
      { year: 1966, champion: 'CA Peñarol', runnerUp: 'River Plate' },
      { year: 1965, champion: 'CA Independiente', runnerUp: 'CA Peñarol' },
      { year: 1964, champion: 'CA Independiente', runnerUp: 'Club Nacional' },
      { year: 1963, champion: 'Santos FC', runnerUp: 'Boca Juniors' },
      { year: 1962, champion: 'Santos FC', runnerUp: 'CA Peñarol' },
      { year: 1961, champion: 'CA Peñarol', runnerUp: 'SE Palmeiras' },
      { year: 1960, champion: 'CA Peñarol', runnerUp: 'Club Olimpia' },
    ],
  },
  {
    id: 'sul_americana',
    name: 'Copa Sul-Americana',
    foundedYear: 2002,
    scope: 'América do Sul',
    clubTitleCounts: [
      { club: 'Boca Juniors', titles: 2 },
      { club: 'CA Independiente', titles: 2 },
      { club: 'Athletico Paranaense', titles: 2 },
      { club: 'Independiente del Valle', titles: 2 },
      { club: 'LDU Quito', titles: 2 },
      { club: 'CA Lanús', titles: 2 },
      { club: 'San Lorenzo', titles: 1 },
      { club: 'Cienciano', titles: 1 },
      { club: 'Pachuca', titles: 1 },
      { club: 'Arsenal de Sarandí', titles: 1 },
      { club: 'SC Internacional', titles: 1 },
      { club: 'Universidad de Chile', titles: 1 },
      { club: 'São Paulo FC', titles: 1 },
      { club: 'River Plate', titles: 1 },
      { club: 'Independiente Santa Fe', titles: 1 },
      { club: 'Chapecoense', titles: 1 },
      { club: 'Defensa y Justicia', titles: 1 },
      { club: 'Racing Club', titles: 1 },
    ],
    entries: [
      { year: 2025, champion: 'CA Lanús', runnerUp: 'Atlético Mineiro' },
      { year: 2024, champion: 'Racing Club', runnerUp: 'Cruzeiro EC' },
      { year: 2023, champion: 'LDU Quito', runnerUp: 'Fortaleza EC' },
      { year: 2022, champion: 'Independiente del Valle', runnerUp: 'São Paulo FC' },
      { year: 2021, champion: 'Athletico Paranaense', runnerUp: 'Red Bull Bragantino' },
      { year: 2020, champion: 'Defensa y Justicia', runnerUp: 'CA Lanús' },
      { year: 2019, champion: 'Independiente del Valle', runnerUp: 'Colón' },
      { year: 2018, champion: 'Athletico Paranaense', runnerUp: 'Junior de Barranquilla' },
      { year: 2017, champion: 'CA Independiente', runnerUp: 'CR Flamengo' },
      { year: 2016, champion: 'Chapecoense', runnerUp: 'Atlético Nacional' },
      { year: 2015, champion: 'Independiente Santa Fe', runnerUp: 'CA Huracán' },
      { year: 2014, champion: 'River Plate', runnerUp: 'Atlético Nacional' },
      { year: 2013, champion: 'CA Lanús', runnerUp: 'AA Ponte Preta' },
      { year: 2012, champion: 'São Paulo FC', runnerUp: 'CA Tigre' },
      { year: 2011, champion: 'Universidad de Chile', runnerUp: 'LDU Quito' },
      { year: 2010, champion: 'CA Independiente', runnerUp: 'Goiás EC' },
      { year: 2009, champion: 'LDU Quito', runnerUp: 'Fluminense FC' },
      { year: 2008, champion: 'SC Internacional', runnerUp: 'Estudiantes de La Plata' },
      { year: 2007, champion: 'Arsenal de Sarandí', runnerUp: 'América (MEX)' },
      { year: 2006, champion: 'Pachuca', runnerUp: 'Colo-Colo' },
      { year: 2005, champion: 'Boca Juniors', runnerUp: 'Pumas UNAM' },
      { year: 2004, champion: 'Boca Juniors', runnerUp: 'Club Bolívar' },
      { year: 2003, champion: 'Cienciano', runnerUp: 'River Plate' },
      { year: 2002, champion: 'San Lorenzo', runnerUp: 'Atlético Nacional' },
    ],
  },
  {
    id: 'recopa_sulamericana',
    name: 'Recopa Sul-Americana',
    foundedYear: 1989,
    scope: 'América do Sul',
    clubTitleCounts: [
      { club: 'Boca Juniors', titles: 4 },
      { club: 'River Plate', titles: 3 },
      { club: 'São Paulo FC', titles: 2 },
      { club: 'SC Internacional', titles: 2 },
      { club: 'Grêmio FBPA', titles: 2 },
      { club: 'LDU Quito', titles: 2 },
      { club: 'Club Olimpia', titles: 2 },
      { club: 'CR Flamengo', titles: 1 },
      { club: 'SE Palmeiras', titles: 1 },
      { club: 'Fluminense FC', titles: 1 },
      { club: 'Racing Club', titles: 1 },
    ],
    entries: [
      { year: 2025, champion: 'Racing Club', runnerUp: 'Botafogo FR' },
      { year: 2024, champion: 'Fluminense FC', runnerUp: 'LDU Quito' },
      { year: 2023, champion: 'Independiente del Valle', runnerUp: 'CR Flamengo' },
      { year: 2022, champion: 'SE Palmeiras', runnerUp: 'Athletico Paranaense' },
      { year: 2021, champion: 'Defensa y Justicia', runnerUp: 'SE Palmeiras' },
      { year: 2020, champion: 'CR Flamengo', runnerUp: 'Independiente del Valle' },
      { year: 2019, champion: 'River Plate', runnerUp: 'Athletico Paranaense' },
      { year: 2018, champion: 'Grêmio FBPA', runnerUp: 'CA Independiente' },
      { year: 2017, champion: 'Atlético Nacional', runnerUp: 'Chapecoense' },
      { year: 2016, champion: 'River Plate', runnerUp: 'Independiente Santa Fe' },
      { year: 2015, champion: 'River Plate', runnerUp: 'San Lorenzo' },
      { year: 2014, champion: 'Atlético Mineiro', runnerUp: 'CA Lanús' },
      { year: 2013, champion: 'SC Corinthians', runnerUp: 'São Paulo FC' },
      { year: 2012, champion: 'Santos FC', runnerUp: 'Universidad de Chile' },
      { year: 2011, champion: 'SC Internacional', runnerUp: 'CA Independiente' },
      { year: 2010, champion: 'LDU Quito', runnerUp: 'Estudiantes de La Plata' },
      { year: 2009, champion: 'LDU Quito', runnerUp: 'SC Internacional' },
      { year: 2008, champion: 'Boca Juniors', runnerUp: 'Arsenal de Sarandí' },
      { year: 2007, champion: 'SC Internacional', runnerUp: 'Pachuca' },
      { year: 2006, champion: 'Boca Juniors', runnerUp: 'São Paulo FC' },
      { year: 2005, champion: 'Boca Juniors', runnerUp: 'Once Caldas' },
      { year: 2004, champion: 'Cienciano', runnerUp: 'Boca Juniors' },
      { year: 2003, champion: 'Club Olimpia', runnerUp: 'San Lorenzo' },
      { year: 1998, champion: 'Cruzeiro EC', runnerUp: 'River Plate' },
      { year: 1997, champion: 'Vélez Sarsfield', runnerUp: 'River Plate' },
      { year: 1996, champion: 'Grêmio FBPA', runnerUp: 'CA Independiente' },
      { year: 1995, champion: 'CA Independiente', runnerUp: 'Vélez Sarsfield' },
      { year: 1994, champion: 'São Paulo FC', runnerUp: 'Botafogo FR' },
      { year: 1993, champion: 'São Paulo FC', runnerUp: 'Cruzeiro EC' },
      { year: 1992, champion: 'Colo-Colo', runnerUp: 'Cruzeiro EC' },
      { year: 1991, champion: 'Club Olimpia', runnerUp: 'Sem final (campeão direto)' },
      { year: 1990, champion: 'Boca Juniors', runnerUp: 'Atlético Nacional' },
      { year: 1989, champion: 'Club Nacional', runnerUp: 'Racing Club' },
    ],
  },
  {
    id: 'champions_league',
    name: 'UEFA Champions League',
    foundedYear: 1956,
    scope: 'Europa',
    clubTitleCounts: [
      { club: 'Real Madrid CF', titles: 15 },
      { club: 'AC Milan', titles: 7 },
      { club: 'Bayern de Munique', titles: 6 },
      { club: 'Liverpool FC', titles: 6 },
      { club: 'FC Barcelona', titles: 5 },
      { club: 'AFC Ajax', titles: 4 },
      { club: 'Inter de Milão', titles: 3 },
      { club: 'Manchester United', titles: 3 },
      { club: 'Juventus FC', titles: 2 },
      { club: 'SL Benfica', titles: 2 },
      { club: 'FC Porto', titles: 2 },
      { club: 'Chelsea FC', titles: 2 },
      { club: 'Nottingham Forest', titles: 2 },
      { club: 'Paris Saint-Germain', titles: 1 },
      { club: 'Manchester City', titles: 1 },
      { club: 'Borussia Dortmund', titles: 1 },
      { club: 'Olympique de Marseille', titles: 1 },
      { club: 'Celtic FC', titles: 1 },
      { club: 'Feyenoord', titles: 1 },
      { club: 'Aston Villa', titles: 1 },
      { club: 'Hamburgo SV', titles: 1 },
      { club: 'PSV Eindhoven', titles: 1 },
      { club: 'Estrela Vermelha', titles: 1 },
    ],
    entries: [
      { year: 2025, champion: 'Paris Saint-Germain', runnerUp: 'Inter de Milão' },
      { year: 2024, champion: 'Real Madrid CF', runnerUp: 'Borussia Dortmund' },
      { year: 2023, champion: 'Manchester City', runnerUp: 'Inter de Milão' },
      { year: 2022, champion: 'Real Madrid CF', runnerUp: 'Liverpool FC' },
      { year: 2021, champion: 'Chelsea FC', runnerUp: 'Manchester City' },
      { year: 2020, champion: 'Bayern de Munique', runnerUp: 'Paris Saint-Germain' },
      { year: 2019, champion: 'Liverpool FC', runnerUp: 'Tottenham Hotspur' },
      { year: 2018, champion: 'Real Madrid CF', runnerUp: 'Liverpool FC' },
      { year: 2017, champion: 'Real Madrid CF', runnerUp: 'Juventus FC' },
      { year: 2016, champion: 'Real Madrid CF', runnerUp: 'Atlético de Madrid' },
      { year: 2015, champion: 'FC Barcelona', runnerUp: 'Juventus FC' },
      { year: 2014, champion: 'Real Madrid CF', runnerUp: 'Atlético de Madrid' },
      { year: 2013, champion: 'Bayern de Munique', runnerUp: 'Borussia Dortmund' },
      { year: 2012, champion: 'Chelsea FC', runnerUp: 'Bayern de Munique' },
      { year: 2011, champion: 'FC Barcelona', runnerUp: 'Manchester United' },
      { year: 2010, champion: 'Inter de Milão', runnerUp: 'Bayern de Munique' },
      { year: 2009, champion: 'FC Barcelona', runnerUp: 'Manchester United' },
      { year: 2008, champion: 'Manchester United', runnerUp: 'Chelsea FC' },
      { year: 2007, champion: 'AC Milan', runnerUp: 'Liverpool FC' },
      { year: 2006, champion: 'FC Barcelona', runnerUp: 'Arsenal FC' },
      { year: 2005, champion: 'Liverpool FC', runnerUp: 'AC Milan' },
      { year: 2004, champion: 'FC Porto', runnerUp: 'AS Monaco' },
      { year: 2003, champion: 'AC Milan', runnerUp: 'Juventus FC' },
      { year: 2002, champion: 'Real Madrid CF', runnerUp: 'Bayer Leverkusen' },
      { year: 2001, champion: 'Bayern de Munique', runnerUp: 'Valencia CF' },
      { year: 2000, champion: 'Real Madrid CF', runnerUp: 'Valencia CF' },
      { year: 1999, champion: 'Manchester United', runnerUp: 'Bayern de Munique' },
      { year: 1998, champion: 'Real Madrid CF', runnerUp: 'Juventus FC' },
      { year: 1997, champion: 'Borussia Dortmund', runnerUp: 'Juventus FC' },
      { year: 1996, champion: 'Juventus FC', runnerUp: 'AFC Ajax' },
      { year: 1995, champion: 'AFC Ajax', runnerUp: 'AC Milan' },
      { year: 1994, champion: 'AC Milan', runnerUp: 'FC Barcelona' },
      { year: 1993, champion: 'Olympique de Marseille', runnerUp: 'AC Milan' },
      { year: 1992, champion: 'FC Barcelona', runnerUp: 'Sampdoria' },
      { year: 1991, champion: 'Estrela Vermelha', runnerUp: 'Olympique de Marseille' },
      { year: 1990, champion: 'AC Milan', runnerUp: 'SL Benfica' },
      { year: 1989, champion: 'AC Milan', runnerUp: 'Steaua Bucareste' },
      { year: 1988, champion: 'PSV Eindhoven', runnerUp: 'SL Benfica' },
      { year: 1987, champion: 'FC Porto', runnerUp: 'Bayern de Munique' },
      { year: 1986, champion: 'Steaua Bucareste', runnerUp: 'FC Barcelona' },
      { year: 1985, champion: 'Juventus FC', runnerUp: 'Liverpool FC' },
      { year: 1984, champion: 'Liverpool FC', runnerUp: 'AS Roma' },
      { year: 1983, champion: 'Hamburgo SV', runnerUp: 'Juventus FC' },
      { year: 1982, champion: 'Aston Villa', runnerUp: 'Bayern de Munique' },
      { year: 1981, champion: 'Liverpool FC', runnerUp: 'Real Madrid CF' },
      { year: 1980, champion: 'Nottingham Forest', runnerUp: 'Hamburgo SV' },
      { year: 1979, champion: 'Nottingham Forest', runnerUp: 'Malmö FF' },
      { year: 1978, champion: 'Liverpool FC', runnerUp: 'Club Brugge' },
      { year: 1977, champion: 'Liverpool FC', runnerUp: 'B. Mönchengladbach' },
      { year: 1976, champion: 'Bayern de Munique', runnerUp: 'AS Saint-Étienne' },
      { year: 1975, champion: 'Bayern de Munique', runnerUp: 'Leeds United' },
      { year: 1974, champion: 'Bayern de Munique', runnerUp: 'Atlético de Madrid' },
      { year: 1973, champion: 'AFC Ajax', runnerUp: 'Juventus FC' },
      { year: 1972, champion: 'AFC Ajax', runnerUp: 'Inter de Milão' },
      { year: 1971, champion: 'AFC Ajax', runnerUp: 'Panathinaikos' },
      { year: 1970, champion: 'Feyenoord', runnerUp: 'Celtic FC' },
      { year: 1969, champion: 'AC Milan', runnerUp: 'AFC Ajax' },
      { year: 1968, champion: 'Manchester United', runnerUp: 'SL Benfica' },
      { year: 1967, champion: 'Celtic FC', runnerUp: 'Inter de Milão' },
      { year: 1966, champion: 'Real Madrid CF', runnerUp: 'Partizan' },
      { year: 1965, champion: 'Inter de Milão', runnerUp: 'SL Benfica' },
      { year: 1964, champion: 'Inter de Milão', runnerUp: 'Real Madrid CF' },
      { year: 1963, champion: 'AC Milan', runnerUp: 'SL Benfica' },
      { year: 1962, champion: 'SL Benfica', runnerUp: 'Real Madrid CF' },
      { year: 1961, champion: 'SL Benfica', runnerUp: 'FC Barcelona' },
      { year: 1960, champion: 'Real Madrid CF', runnerUp: 'Eintracht Frankfurt' },
      { year: 1959, champion: 'Real Madrid CF', runnerUp: 'Stade de Reims' },
      { year: 1958, champion: 'Real Madrid CF', runnerUp: 'AC Milan' },
      { year: 1957, champion: 'Real Madrid CF', runnerUp: 'ACF Fiorentina' },
      { year: 1956, champion: 'Real Madrid CF', runnerUp: 'Stade de Reims' },
    ],
  },
  {
    id: 'europa_league',
    name: 'UEFA Europa League',
    foundedYear: 1972,
    scope: 'Europa',
    clubTitleCounts: [
      { club: 'Sevilla FC', titles: 7 },
      { club: 'Inter de Milão', titles: 3 },
      { club: 'Juventus FC', titles: 3 },
      { club: 'Liverpool FC', titles: 3 },
      { club: 'Atlético de Madrid', titles: 3 },
      { club: 'Tottenham Hotspur', titles: 3 },
      { club: 'Chelsea FC', titles: 2 },
      { club: 'Real Madrid CF', titles: 2 },
      { club: 'FC Porto', titles: 2 },
      { club: 'Feyenoord', titles: 2 },
      { club: 'Eintracht Frankfurt', titles: 2 },
      { club: 'Atalanta BC', titles: 1 },
      { club: 'Villarreal CF', titles: 1 },
      { club: 'Manchester United', titles: 1 },
      { club: 'Bayern de Munique', titles: 1 },
      { club: 'SSC Napoli', titles: 1 },
      { club: 'Bayer Leverkusen', titles: 1 },
      { club: 'Galatasaray SK', titles: 1 },
      { club: 'Shakhtar Donetsk', titles: 1 },
    ],
    entries: [
      { year: 2025, champion: 'Tottenham Hotspur', runnerUp: 'Manchester United' },
      { year: 2024, champion: 'Atalanta BC', runnerUp: 'Bayer Leverkusen' },
      { year: 2023, champion: 'Sevilla FC', runnerUp: 'AS Roma' },
      { year: 2022, champion: 'Eintracht Frankfurt', runnerUp: 'Rangers FC' },
      { year: 2021, champion: 'Villarreal CF', runnerUp: 'Manchester United' },
      { year: 2020, champion: 'Sevilla FC', runnerUp: 'Inter de Milão' },
      { year: 2019, champion: 'Chelsea FC', runnerUp: 'Arsenal FC' },
      { year: 2018, champion: 'Atlético de Madrid', runnerUp: 'Olympique de Marseille' },
      { year: 2017, champion: 'Manchester United', runnerUp: 'AFC Ajax' },
      { year: 2016, champion: 'Sevilla FC', runnerUp: 'Liverpool FC' },
      { year: 2015, champion: 'Sevilla FC', runnerUp: 'Dnipro' },
      { year: 2014, champion: 'Sevilla FC', runnerUp: 'SL Benfica' },
      { year: 2013, champion: 'Chelsea FC', runnerUp: 'SL Benfica' },
      { year: 2012, champion: 'Atlético de Madrid', runnerUp: 'Athletic Club Bilbao' },
      { year: 2011, champion: 'FC Porto', runnerUp: 'SC Braga' },
      { year: 2010, champion: 'Atlético de Madrid', runnerUp: 'Fulham FC' },
      { year: 2009, champion: 'Shakhtar Donetsk', runnerUp: 'Werder Bremen' },
      { year: 2007, champion: 'Sevilla FC', runnerUp: 'RCD Espanyol' },
      { year: 2006, champion: 'Sevilla FC', runnerUp: 'Middlesbrough' },
      { year: 2004, champion: 'Valencia CF', runnerUp: 'Olympique de Marseille' },
      { year: 2003, champion: 'FC Porto', runnerUp: 'Celtic FC' },
      { year: 2002, champion: 'Feyenoord', runnerUp: 'Borussia Dortmund' },
      { year: 2001, champion: 'Liverpool FC', runnerUp: 'Deportivo Alavés' },
      { year: 2000, champion: 'Galatasaray SK', runnerUp: 'Arsenal FC' },
      { year: 1998, champion: 'Inter de Milão', runnerUp: 'SS Lazio' },
      { year: 1996, champion: 'Bayern de Munique', runnerUp: 'Bordeaux' },
      { year: 1993, champion: 'Juventus FC', runnerUp: 'Borussia Dortmund' },
      { year: 1992, champion: 'AFC Ajax', runnerUp: 'Torino FC' },
      { year: 1989, champion: 'SSC Napoli', runnerUp: 'VfB Stuttgart' },
      { year: 1988, champion: 'Bayer Leverkusen', runnerUp: 'RCD Espanyol' },
      { year: 1986, champion: 'Real Madrid CF', runnerUp: 'Köln' },
      { year: 1985, champion: 'Real Madrid CF', runnerUp: 'Videoton' },
      { year: 1984, champion: 'Tottenham Hotspur', runnerUp: 'RSC Anderlecht' },
      { year: 1978, champion: 'PSV Eindhoven', runnerUp: 'Bastia' },
      { year: 1976, champion: 'Liverpool FC', runnerUp: 'Club Brugge' },
      { year: 1974, champion: 'Feyenoord', runnerUp: 'Tottenham Hotspur' },
      { year: 1973, champion: 'Liverpool FC', runnerUp: 'B. Mönchengladbach' },
      { year: 1972, champion: 'Tottenham Hotspur', runnerUp: 'Wolverhampton' },
    ],
  },
  {
    id: 'conference_league',
    name: 'UEFA Conference League',
    foundedYear: 2022,
    scope: 'Europa',
    clubTitleCounts: [
      { club: 'AS Roma', titles: 1 },
      { club: 'West Ham United', titles: 1 },
      { club: 'Olympiacos FC', titles: 1 },
      { club: 'Chelsea FC', titles: 1 },
    ],
    entries: [
      { year: 2025, champion: 'Chelsea FC', runnerUp: 'Real Betis' },
      { year: 2024, champion: 'Olympiacos FC', runnerUp: 'ACF Fiorentina' },
      { year: 2023, champion: 'West Ham United', runnerUp: 'ACF Fiorentina' },
      { year: 2022, champion: 'AS Roma', runnerUp: 'Feyenoord' },
    ],
  },
  {
    id: 'paulistao',
    name: 'Campeonato Paulista (Desde 1902)',
    foundedYear: 1902,
    scope: 'Brasil',
    clubTitleCounts: [
      { club: 'SC Corinthians', titles: 31 },
      { club: 'SE Palmeiras', titles: 26 },
      { club: 'São Paulo FC', titles: 22 },
      { club: 'Santos FC', titles: 22 },
      { club: 'CA Paulistano', titles: 11 },
      { club: 'Portuguesa', titles: 3 },
      { club: 'AA Ponte Preta', titles: 0 },
      { club: 'Ituano FC', titles: 2 },
      { club: 'Inter de Limeira', titles: 1 },
      { club: 'Red Bull Bragantino', titles: 1 },
    ],
    entries: [
      { year: 2025, champion: 'SC Corinthians', runnerUp: 'SE Palmeiras' },
      { year: 2024, champion: 'SE Palmeiras', runnerUp: 'Santos FC' },
      { year: 2023, champion: 'SE Palmeiras', runnerUp: 'EC Água Santa' },
      { year: 2022, champion: 'SE Palmeiras', runnerUp: 'São Paulo FC' },
      { year: 2021, champion: 'São Paulo FC', runnerUp: 'SE Palmeiras' },
      { year: 2020, champion: 'SE Palmeiras', runnerUp: 'SC Corinthians' },
      { year: 2019, champion: 'SC Corinthians', runnerUp: 'São Paulo FC' },
      { year: 2018, champion: 'SC Corinthians', runnerUp: 'SE Palmeiras' },
      { year: 2017, champion: 'SC Corinthians', runnerUp: 'AA Ponte Preta' },
      { year: 2016, champion: 'Santos FC', runnerUp: 'Audax-SP' },
      { year: 2015, champion: 'Santos FC', runnerUp: 'SE Palmeiras' },
      { year: 2014, champion: 'Ituano FC', runnerUp: 'Santos FC' },
      { year: 2013, champion: 'SC Corinthians', runnerUp: 'Santos FC' },
      { year: 2012, champion: 'Santos FC', runnerUp: 'Guarani FC' },
      { year: 2011, champion: 'Santos FC', runnerUp: 'SC Corinthians' },
      { year: 2010, champion: 'Santos FC', runnerUp: 'EC Santo André' },
      { year: 2009, champion: 'SC Corinthians', runnerUp: 'Santos FC' },
      { year: 2008, champion: 'SE Palmeiras', runnerUp: 'AA Ponte Preta' },
      { year: 2007, champion: 'Santos FC', runnerUp: 'São Caetano' },
      { year: 2006, champion: 'Santos FC', runnerUp: 'São Paulo FC' },
      { year: 2005, champion: 'São Paulo FC', runnerUp: 'SC Corinthians' },
      { year: 2004, champion: 'São Caetano', runnerUp: 'Paulista FC' },
      { year: 2003, champion: 'SC Corinthians', runnerUp: 'São Paulo FC' },
      { year: 2002, champion: 'Ituano FC', runnerUp: 'União São João' },
      { year: 2001, champion: 'SC Corinthians', runnerUp: 'Botafogo-SP' },
      { year: 2000, champion: 'São Paulo FC', runnerUp: 'Santos FC' },
      { year: 1990, champion: 'Red Bull Bragantino', runnerUp: 'Grêmio Novorizontino' },
      { year: 1986, champion: 'Inter de Limeira', runnerUp: 'SE Palmeiras' },
      { year: 1973, champion: 'Santos FC / Portuguesa', runnerUp: 'Dividido' },
      { year: 1959, champion: 'SE Palmeiras', runnerUp: 'Santos FC' },
      { year: 1940, champion: 'SE Palmeiras', runnerUp: 'Portuguesa' },
      { year: 1930, champion: 'SC Corinthians', runnerUp: 'São Paulo FC' },
      { year: 1914, champion: 'SC Corinthians / AA São Bento', runnerUp: 'Dividido' },
      { year: 1902, champion: 'São Paulo Athletic', runnerUp: 'CA Paulistano' },
    ],
  },
  {
    id: 'premier_league',
    name: 'Campeonato Inglês (1889–2025)',
    foundedYear: 1889,
    scope: 'Europa',
    clubTitleCounts: [
      { club: 'Manchester United', titles: 20 },
      { club: 'Liverpool FC', titles: 20 },
      { club: 'Arsenal FC', titles: 13 },
      { club: 'Manchester City', titles: 10 },
      { club: 'Everton FC', titles: 9 },
      { club: 'Aston Villa', titles: 7 },
      { club: 'Chelsea FC', titles: 6 },
      { club: 'Sunderland AFC', titles: 6 },
      { club: 'Newcastle United', titles: 4 },
      { club: 'Leicester City', titles: 1 },
    ],
    entries: [
      { year: 2025, champion: 'Liverpool FC', runnerUp: 'Arsenal FC' },
      { year: 2024, champion: 'Manchester City', runnerUp: 'Arsenal FC' },
      { year: 2023, champion: 'Manchester City', runnerUp: 'Arsenal FC' },
      { year: 2022, champion: 'Manchester City', runnerUp: 'Liverpool FC' },
      { year: 2021, champion: 'Manchester City', runnerUp: 'Manchester United' },
      { year: 2020, champion: 'Liverpool FC', runnerUp: 'Manchester City' },
      { year: 2019, champion: 'Manchester City', runnerUp: 'Liverpool FC' },
      { year: 2018, champion: 'Manchester City', runnerUp: 'Manchester United' },
      { year: 2017, champion: 'Chelsea FC', runnerUp: 'Tottenham Hotspur' },
      { year: 2016, champion: 'Leicester City', runnerUp: 'Arsenal FC' },
      { year: 2015, champion: 'Chelsea FC', runnerUp: 'Manchester City' },
      { year: 2014, champion: 'Manchester City', runnerUp: 'Liverpool FC' },
      { year: 2013, champion: 'Manchester United', runnerUp: 'Manchester City' },
      { year: 2012, champion: 'Manchester City', runnerUp: 'Manchester United' },
      { year: 2004, champion: 'Arsenal FC', runnerUp: 'Chelsea FC' },
      { year: 1999, champion: 'Manchester United', runnerUp: 'Arsenal FC' },
      { year: 1990, champion: 'Liverpool FC', runnerUp: 'Aston Villa' },
      { year: 1889, champion: 'Preston North End', runnerUp: 'Aston Villa' },
    ],
  },
  {
    id: 'laliga',
    name: 'La Liga (1929–2025)',
    foundedYear: 1929,
    scope: 'Europa',
    clubTitleCounts: [
      { club: 'Real Madrid CF', titles: 36 },
      { club: 'FC Barcelona', titles: 28 },
      { club: 'Atlético de Madrid', titles: 11 },
      { club: 'Athletic Club Bilbao', titles: 8 },
      { club: 'Valencia CF', titles: 6 },
      { club: 'Real Sociedad', titles: 2 },
      { club: 'Deportivo La Coruña', titles: 1 },
      { club: 'Sevilla FC', titles: 1 },
      { club: 'Real Betis', titles: 1 },
    ],
    entries: [
      { year: 2025, champion: 'FC Barcelona', runnerUp: 'Real Madrid CF' },
      { year: 2024, champion: 'Real Madrid CF', runnerUp: 'FC Barcelona' },
      { year: 2023, champion: 'FC Barcelona', runnerUp: 'Real Madrid CF' },
      { year: 2022, champion: 'Real Madrid CF', runnerUp: 'FC Barcelona' },
      { year: 2021, champion: 'Atlético de Madrid', runnerUp: 'Real Madrid CF' },
      { year: 2020, champion: 'Real Madrid CF', runnerUp: 'FC Barcelona' },
      { year: 2019, champion: 'FC Barcelona', runnerUp: 'Atlético de Madrid' },
      { year: 2018, champion: 'FC Barcelona', runnerUp: 'Atlético de Madrid' },
      { year: 2017, champion: 'Real Madrid CF', runnerUp: 'FC Barcelona' },
      { year: 2016, champion: 'FC Barcelona', runnerUp: 'Real Madrid CF' },
      { year: 2015, champion: 'FC Barcelona', runnerUp: 'Real Madrid CF' },
      { year: 2014, champion: 'Atlético de Madrid', runnerUp: 'FC Barcelona' },
      { year: 2004, champion: 'Valencia CF', runnerUp: 'FC Barcelona' },
      { year: 2000, champion: 'Deportivo La Coruña', runnerUp: 'FC Barcelona' },
      { year: 1929, champion: 'FC Barcelona', runnerUp: 'Real Madrid CF' },
    ],
  },
  {
    id: 'mundial_clubes',
    name: 'Mundial de Clubes / Intercontinental (1960–2025)',
    foundedYear: 1960,
    scope: 'Mundo',
    clubTitleCounts: [
      { club: 'Real Madrid CF', titles: 9 },
      { club: 'AC Milan', titles: 4 },
      { club: 'Bayern de Munique', titles: 4 },
      { club: 'São Paulo FC', titles: 3 },
      { club: 'Boca Juniors', titles: 3 },
      { club: 'CA Peñarol', titles: 3 },
      { club: 'Club Nacional', titles: 3 },
      { club: 'Inter de Milão', titles: 3 },
      { club: 'Santos FC', titles: 2 },
      { club: 'SC Corinthians', titles: 2 },
      { club: 'Chelsea FC', titles: 2 },
      { club: 'CR Flamengo', titles: 1 },
      { club: 'Grêmio FBPA', titles: 1 },
      { club: 'SC Internacional', titles: 1 },
      { club: 'Paris Saint-Germain', titles: 1 },
    ],
    entries: [
      { year: 2025, champion: 'Chelsea FC / Paris Saint-Germain', runnerUp: 'PSG / Flamengo' },
      { year: 2024, champion: 'Real Madrid CF', runnerUp: 'Pachuca' },
      { year: 2023, champion: 'Manchester City', runnerUp: 'Fluminense FC' },
      { year: 2022, champion: 'Real Madrid CF', runnerUp: 'Al-Hilal' },
      { year: 2021, champion: 'Chelsea FC', runnerUp: 'SE Palmeiras' },
      { year: 2020, champion: 'Bayern de Munique', runnerUp: 'Tigres' },
      { year: 2019, champion: 'Liverpool FC', runnerUp: 'CR Flamengo' },
      { year: 2012, champion: 'SC Corinthians', runnerUp: 'Chelsea FC' },
      { year: 2006, champion: 'SC Internacional', runnerUp: 'FC Barcelona' },
      { year: 2005, champion: 'São Paulo FC', runnerUp: 'Liverpool FC' },
      { year: 2000, champion: 'SC Corinthians', runnerUp: 'CR Vasco da Gama' },
      { year: 1993, champion: 'São Paulo FC', runnerUp: 'AC Milan' },
      { year: 1992, champion: 'São Paulo FC', runnerUp: 'FC Barcelona' },
      { year: 1983, champion: 'Grêmio FBPA', runnerUp: 'Hamburgo SV' },
      { year: 1981, champion: 'CR Flamengo', runnerUp: 'Liverpool FC' },
      { year: 1963, champion: 'Santos FC', runnerUp: 'AC Milan' },
      { year: 1962, champion: 'Santos FC', runnerUp: 'SL Benfica' },
      { year: 1960, champion: 'Real Madrid CF', runnerUp: 'CA Peñarol' },
    ],
  },
];

// Maiores artilheiros da história do futebol mundial (gols oficiais até 2026/27)
export const ALL_TIME_WORLD_SCORERS: AllTimeScorerEntry[] = [
  { rank: 1, player: 'Cristiano Ronaldo', nationality: 'Portugal', goals: 965, matches: 1315, era: '2002–2027', clubs: 'Sporting, Man. United, Real Madrid, Juventus, Al-Nassr', active: true },
  { rank: 2, player: 'Lionel Messi', nationality: 'Argentina', goals: 896, matches: 1140, era: '2004–2027', clubs: 'FC Barcelona, PSG, Inter Miami', active: true },
  { rank: 3, player: 'Josef Bican', nationality: 'Áustria / Tchecoslováquia', goals: 805, matches: 530, era: '1931–1955', clubs: 'Rapid Viena, Slavia Praga' },
  { rank: 4, player: 'Romário', nationality: 'Brasil', goals: 772, matches: 994, era: '1985–2007', clubs: 'Vasco, PSV, Barcelona, Flamengo, Fluminense' },
  { rank: 5, player: 'Pelé', nationality: 'Brasil', goals: 767, matches: 831, era: '1956–1977', clubs: 'Santos FC, New York Cosmos' },
  { rank: 6, player: 'Ferenc Puskás', nationality: 'Hungria', goals: 746, matches: 754, era: '1943–1966', clubs: 'Honvéd, Real Madrid' },
  { rank: 7, player: 'Gerd Müller', nationality: 'Alemanha', goals: 735, matches: 793, era: '1962–1981', clubs: 'Bayern de Munique, Fort Lauderdale Strikers' },
  { rank: 8, player: 'Robert Lewandowski', nationality: 'Polônia', goals: 718, matches: 1020, era: '2006–2027', clubs: 'Lech Poznań, Dortmund, Bayern, Barcelona', active: true },
  { rank: 9, player: 'Jimmy Jones', nationality: 'Irlanda do Norte', goals: 648, matches: 614, era: '1947–1964', clubs: 'Belfast Celtic, Glenavon' },
  { rank: 10, player: 'Abe Lenstra', nationality: 'Holanda', goals: 645, matches: 650, era: '1936–1963', clubs: 'Heerenveen, Enschede' },
  { rank: 11, player: 'Eusébio', nationality: 'Portugal', goals: 623, matches: 639, era: '1957–1979', clubs: 'SL Benfica, Monterrey' },
  { rank: 12, player: 'Luis Suárez', nationality: 'Uruguai', goals: 598, matches: 1005, era: '2005–2027', clubs: 'Ajax, Liverpool, Barcelona, Atlético, Grêmio, Inter Miami', active: true },
  { rank: 13, player: 'Zlatan Ibrahimović', nationality: 'Suécia', goals: 573, matches: 988, era: '1999–2023', clubs: 'Ajax, Juventus, Inter, Barcelona, PSG, Man. United, Milan' },
  { rank: 14, player: 'Karim Benzema', nationality: 'França', goals: 528, matches: 980, era: '2004–2027', clubs: 'Lyon, Real Madrid, Al-Ittihad', active: true },
  { rank: 15, player: 'Zico', nationality: 'Brasil', goals: 522, matches: 769, era: '1971–1994', clubs: 'Flamengo, Udinese, Kashima Antlers' },
  { rank: 16, player: 'Hugo Sánchez', nationality: 'México', goals: 516, matches: 881, era: '1976–1997', clubs: 'Pumas, Atlético de Madrid, Real Madrid' },
  { rank: 17, player: 'Roberto Dinamite', nationality: 'Brasil', goals: 513, matches: 869, era: '1971–1993', clubs: 'Vasco, Barcelona, Portuguesa' },
  { rank: 18, player: 'Alfredo Di Stéfano', nationality: 'Argentina / Espanha', goals: 512, matches: 706, era: '1945–1966', clubs: 'River Plate, Millonarios, Real Madrid' },
  { rank: 19, player: 'Harry Kane', nationality: 'Inglaterra', goals: 492, matches: 760, era: '2011–2027', clubs: 'Tottenham, Bayern de Munique', active: true },
  { rank: 20, player: 'Neymar Jr', nationality: 'Brasil', goals: 454, matches: 745, era: '2009–2027', clubs: 'Santos, Barcelona, PSG, Al-Hilal', active: true },
  { rank: 21, player: 'Kylian Mbappé', nationality: 'França', goals: 438, matches: 590, era: '2015–2027', clubs: 'Monaco, PSG, Real Madrid', active: true },
  { rank: 22, player: 'Edinson Cavani', nationality: 'Uruguai', goals: 462, matches: 865, era: '2005–2027', clubs: 'Palermo, Napoli, PSG, Man. United, Boca Juniors', active: true },
];

// Maiores artilheiros da história do Campeonato Brasileiro Série A
export const ALL_TIME_BRAZIL_SCORERS: AllTimeScorerEntry[] = [
  { rank: 1, player: 'Roberto Dinamite', nationality: 'Brasil', goals: 190, matches: 328, era: '1971–1992', clubs: 'CR Vasco da Gama, Portuguesa' },
  { rank: 2, player: 'Fred', nationality: 'Brasil', goals: 158, matches: 343, era: '2004–2022', clubs: 'Cruzeiro, Fluminense, Atlético-MG' },
  { rank: 3, player: 'Romário', nationality: 'Brasil', goals: 154, matches: 252, era: '1985–2007', clubs: 'Vasco, Flamengo, Fluminense' },
  { rank: 4, player: 'Edmundo', nationality: 'Brasil', goals: 153, matches: 316, era: '1992–2008', clubs: 'Vasco, Palmeiras, Flamengo, Cruzeiro, Santos, Figueirense' },
  { rank: 5, player: 'Zico', nationality: 'Brasil', goals: 135, matches: 249, era: '1971–1989', clubs: 'CR Flamengo' },
  { rank: 6, player: 'Diego Souza', nationality: 'Brasil', goals: 130, matches: 486, era: '2003–2022', clubs: 'Fluminense, Grêmio, Palmeiras, Atlético-MG, Vasco, Sport, São Paulo, Botafogo' },
  { rank: 7, player: 'Túlio Maravilha', nationality: 'Brasil', goals: 129, matches: 240, era: '1988–2005', clubs: 'Goiás, Botafogo, Corinthians, Vitória, Cruzeiro, São Caetano' },
  { rank: 8, player: 'Serginho Chulapa', nationality: 'Brasil', goals: 127, matches: 215, era: '1973–1990', clubs: 'São Paulo, Santos, Corinthians' },
  { rank: 9, player: 'Dadá Maravilha', nationality: 'Brasil', goals: 127, matches: 245, era: '1971–1985', clubs: 'Atlético-MG, Flamengo, Internacional, Bahia' },
  { rank: 10, player: 'Washington (Coração Valente)', nationality: 'Brasil', goals: 126, matches: 201, era: '1999–2010', clubs: 'Ponte Preta, Athletico-PR, Fluminense, São Paulo' },
  { rank: 11, player: 'Gabigol', nationality: 'Brasil', goals: 122, matches: 305, era: '2013–2027', clubs: 'Santos, Flamengo, Cruzeiro', active: true },
  { rank: 12, player: 'Luís Fabiano', nationality: 'Brasil', goals: 118, matches: 221, era: '1998–2017', clubs: 'Ponte Preta, São Paulo, Vasco' },
  { rank: 13, player: 'Pedro', nationality: 'Brasil', goals: 114, matches: 265, era: '2016–2027', clubs: 'Fluminense, Flamengo', active: true },
  { rank: 14, player: 'Paulo Baier', nationality: 'Brasil', goals: 106, matches: 429, era: '1997–2014', clubs: 'Criciúma, Goiás, Palmeiras, Athletico-PR' },
  { rank: 15, player: 'Alecsandro', nationality: 'Brasil', goals: 103, matches: 334, era: '2001–2017', clubs: 'Vitória, Cruzeiro, Internacional, Vasco, Atlético-MG, Palmeiras' },
];

// Todos os vencedores da Bola de Ouro desde a criação (1956 até 2025)
export const BALLON_DOR_HISTORY: BallonDorHistoryEntry[] = [
  { year: 2025, winner: 'Ousmane Dembélé', nationality: 'França', club: 'Paris Saint-Germain' },
  { year: 2024, winner: 'Rodri', nationality: 'Espanha', club: 'Manchester City' },
  { year: 2023, winner: 'Lionel Messi', nationality: 'Argentina', club: 'Inter Miami / PSG' },
  { year: 2022, winner: 'Karim Benzema', nationality: 'França', club: 'Real Madrid CF' },
  { year: 2021, winner: 'Lionel Messi', nationality: 'Argentina', club: 'Paris Saint-Germain' },
  { year: 2019, winner: 'Lionel Messi', nationality: 'Argentina', club: 'FC Barcelona' },
  { year: 2018, winner: 'Luka Modrić', nationality: 'Croácia', club: 'Real Madrid CF' },
  { year: 2017, winner: 'Cristiano Ronaldo', nationality: 'Portugal', club: 'Real Madrid CF' },
  { year: 2016, winner: 'Cristiano Ronaldo', nationality: 'Portugal', club: 'Real Madrid CF' },
  { year: 2015, winner: 'Lionel Messi', nationality: 'Argentina', club: 'FC Barcelona' },
  { year: 2014, winner: 'Cristiano Ronaldo', nationality: 'Portugal', club: 'Real Madrid CF' },
  { year: 2013, winner: 'Cristiano Ronaldo', nationality: 'Portugal', club: 'Real Madrid CF' },
  { year: 2012, winner: 'Lionel Messi', nationality: 'Argentina', club: 'FC Barcelona' },
  { year: 2011, winner: 'Lionel Messi', nationality: 'Argentina', club: 'FC Barcelona' },
  { year: 2010, winner: 'Lionel Messi', nationality: 'Argentina', club: 'FC Barcelona' },
  { year: 2009, winner: 'Lionel Messi', nationality: 'Argentina', club: 'FC Barcelona' },
  { year: 2008, winner: 'Cristiano Ronaldo', nationality: 'Portugal', club: 'Manchester United' },
  { year: 2007, winner: 'Kaká', nationality: 'Brasil', club: 'AC Milan' },
  { year: 2006, winner: 'Fabio Cannavaro', nationality: 'Itália', club: 'Real Madrid / Juventus' },
  { year: 2005, winner: 'Ronaldinho Gaúcho', nationality: 'Brasil', club: 'FC Barcelona' },
  { year: 2004, winner: 'Andriy Shevchenko', nationality: 'Ucrânia', club: 'AC Milan' },
  { year: 2003, winner: 'Pavel Nedvěd', nationality: 'República Tcheca', club: 'Juventus FC' },
  { year: 2002, winner: 'Ronaldo Fenômeno', nationality: 'Brasil', club: 'Real Madrid / Inter' },
  { year: 2001, winner: 'Michael Owen', nationality: 'Inglaterra', club: 'Liverpool FC' },
  { year: 2000, winner: 'Luís Figo', nationality: 'Portugal', club: 'Real Madrid / Barcelona' },
  { year: 1999, winner: 'Rivaldo', nationality: 'Brasil', club: 'FC Barcelona' },
  { year: 1998, winner: 'Zinédine Zidane', nationality: 'França', club: 'Juventus FC' },
  { year: 1997, winner: 'Ronaldo Fenômeno', nationality: 'Brasil', club: 'Inter de Milão' },
  { year: 1996, winner: 'Matthias Sammer', nationality: 'Alemanha', club: 'Borussia Dortmund' },
  { year: 1995, winner: 'George Weah', nationality: 'Libéria', club: 'AC Milan / PSG' },
  { year: 1994, winner: 'Hristo Stoichkov', nationality: 'Bulgária', club: 'FC Barcelona' },
  { year: 1993, winner: 'Roberto Baggio', nationality: 'Itália', club: 'Juventus FC' },
  { year: 1992, winner: 'Marco van Basten', nationality: 'Holanda', club: 'AC Milan' },
  { year: 1991, winner: 'Jean-Pierre Papin', nationality: 'França', club: 'Olympique de Marseille' },
  { year: 1990, winner: 'Lothar Matthäus', nationality: 'Alemanha', club: 'Inter de Milão' },
  { year: 1989, winner: 'Marco van Basten', nationality: 'Holanda', club: 'AC Milan' },
  { year: 1988, winner: 'Marco van Basten', nationality: 'Holanda', club: 'AC Milan' },
  { year: 1987, winner: 'Ruud Gullit', nationality: 'Holanda', club: 'AC Milan' },
  { year: 1986, winner: 'Igor Belanov', nationality: 'URSS', club: 'Dínamo de Kiev' },
  { year: 1985, winner: 'Michel Platini', nationality: 'França', club: 'Juventus FC' },
  { year: 1984, winner: 'Michel Platini', nationality: 'França', club: 'Juventus FC' },
  { year: 1983, winner: 'Michel Platini', nationality: 'França', club: 'Juventus FC' },
  { year: 1982, winner: 'Paolo Rossi', nationality: 'Itália', club: 'Juventus FC' },
  { year: 1981, winner: 'Karl-Heinz Rummenigge', nationality: 'Alemanha', club: 'Bayern de Munique' },
  { year: 1980, winner: 'Karl-Heinz Rummenigge', nationality: 'Alemanha', club: 'Bayern de Munique' },
  { year: 1979, winner: 'Kevin Keegan', nationality: 'Inglaterra', club: 'Hamburgo SV' },
  { year: 1978, winner: 'Kevin Keegan', nationality: 'Inglaterra', club: 'Hamburgo SV' },
  { year: 1977, winner: 'Allan Simonsen', nationality: 'Dinamarca', club: 'B. Mönchengladbach' },
  { year: 1976, winner: 'Franz Beckenbauer', nationality: 'Alemanha', club: 'Bayern de Munique' },
  { year: 1975, winner: 'Oleg Blokhin', nationality: 'URSS', club: 'Dínamo de Kiev' },
  { year: 1974, winner: 'Johan Cruyff', nationality: 'Holanda', club: 'FC Barcelona' },
  { year: 1973, winner: 'Johan Cruyff', nationality: 'Holanda', club: 'AFC Ajax / Barcelona' },
  { year: 1972, winner: 'Franz Beckenbauer', nationality: 'Alemanha', club: 'Bayern de Munique' },
  { year: 1971, winner: 'Johan Cruyff', nationality: 'Holanda', club: 'AFC Ajax' },
  { year: 1970, winner: 'Gerd Müller', nationality: 'Alemanha', club: 'Bayern de Munique' },
  { year: 1969, winner: 'Gianni Rivera', nationality: 'Itália', club: 'AC Milan' },
  { year: 1968, winner: 'George Best', nationality: 'Irlanda do Norte', club: 'Manchester United' },
  { year: 1967, winner: 'Flórián Albert', nationality: 'Hungria', club: 'Ferencváros' },
  { year: 1966, winner: 'Bobby Charlton', nationality: 'Inglaterra', club: 'Manchester United' },
  { year: 1965, winner: 'Eusébio', nationality: 'Portugal', club: 'SL Benfica' },
  { year: 1964, winner: 'Denis Law', nationality: 'Escócia', club: 'Manchester United' },
  { year: 1963, winner: 'Lev Yashin', nationality: 'URSS', club: 'Dínamo de Moscou' },
  { year: 1962, winner: 'Josef Masopust', nationality: 'Tchecoslováquia', club: 'Dukla Praga' },
  { year: 1961, winner: 'Omar Sívori', nationality: 'Itália', club: 'Juventus FC' },
  { year: 1960, winner: 'Luis Suárez', nationality: 'Espanha', club: 'FC Barcelona' },
  { year: 1959, winner: 'Alfredo Di Stéfano', nationality: 'Espanha', club: 'Real Madrid CF' },
  { year: 1958, winner: 'Raymond Kopa', nationality: 'França', club: 'Real Madrid CF' },
  { year: 1957, winner: 'Alfredo Di Stéfano', nationality: 'Espanha', club: 'Real Madrid CF' },
  { year: 1956, winner: 'Stanley Matthews', nationality: 'Inglaterra', club: 'Blackpool' },
];

export interface CompetitionHistoryMeta {
  titleMatchNames: string[];
  lastChampionName: string;
  lastChampionClubId?: string;
  lastChampionYear: number;
  mostTitlesName: string;
  mostTitlesClubId?: string;
  mostTitlesBaseCount: number;
}

const COMPETITION_HISTORY_META: Record<string, CompetitionHistoryMeta> = {
  // Brasil - Ligas & Copas Nacionais
  bra_a: {
    titleMatchNames: ['Brasileirão Série A', 'Campeonato Brasileiro'],
    lastChampionName: 'CR Flamengo',
    lastChampionClubId: 'fla',
    lastChampionYear: 2025,
    mostTitlesName: 'SE Palmeiras',
    mostTitlesClubId: 'pal',
    mostTitlesBaseCount: 12,
  },
  bra_b: {
    titleMatchNames: ['Brasileirão Série B'],
    lastChampionName: 'Coritiba FBC',
    lastChampionClubId: 'cfc',
    lastChampionYear: 2025,
    mostTitlesName: 'Coritiba FBC',
    mostTitlesClubId: 'cfc',
    mostTitlesBaseCount: 3,
  },
  bra_c: {
    titleMatchNames: ['Brasileirão Série C'],
    lastChampionName: 'AA Ponte Preta',
    lastChampionClubId: 'pon',
    lastChampionYear: 2025,
    mostTitlesName: 'Vila Nova FC',
    mostTitlesClubId: 'vil',
    mostTitlesBaseCount: 3,
  },
  bra_d: {
    titleMatchNames: ['Brasileirão Série D'],
    lastChampionName: 'Barra FC',
    lastChampionClubId: 'bar_sc',
    lastChampionYear: 2025,
    mostTitlesName: 'Ferroviário AC',
    mostTitlesClubId: 'fer_ce',
    mostTitlesBaseCount: 2,
  },
  copa_brasil: {
    titleMatchNames: ['Copa do Brasil'],
    lastChampionName: 'SC Corinthians',
    lastChampionClubId: 'cor',
    lastChampionYear: 2025,
    mostTitlesName: 'Cruzeiro EC',
    mostTitlesClubId: 'cru',
    mostTitlesBaseCount: 6,
  },
  supercopa_brasil: {
    titleMatchNames: ['Supercopa Rei', 'Supercopa do Brasil'],
    lastChampionName: 'CR Flamengo',
    lastChampionClubId: 'fla',
    lastChampionYear: 2025,
    mostTitlesName: 'CR Flamengo',
    mostTitlesClubId: 'fla',
    mostTitlesBaseCount: 3,
  },

  // Regionais do Brasil
  copa_nordeste: {
    titleMatchNames: ['Copa do Nordeste'],
    lastChampionName: 'EC Bahia',
    lastChampionClubId: 'bah',
    lastChampionYear: 2025,
    mostTitlesName: 'EC Bahia',
    mostTitlesClubId: 'bah',
    mostTitlesBaseCount: 5,
  },
  copa_verde: {
    titleMatchNames: ['Copa Verde'],
    lastChampionName: 'Paysandu SC',
    lastChampionClubId: 'pay',
    lastChampionYear: 2025,
    mostTitlesName: 'Paysandu SC',
    mostTitlesClubId: 'pay',
    mostTitlesBaseCount: 5,
  },
  copa_sul_sudeste: {
    titleMatchNames: ['Copa Sul-Sudeste'],
    lastChampionName: 'Cruzeiro EC',
    lastChampionClubId: 'cru',
    lastChampionYear: 2002,
    mostTitlesName: 'Cruzeiro EC',
    mostTitlesClubId: 'cru',
    mostTitlesBaseCount: 2,
  },

  // Estaduais
  est_sp_a1: {
    titleMatchNames: ['Campeonato Paulista', 'Paulistão Série A1'],
    lastChampionName: 'SC Corinthians',
    lastChampionClubId: 'cor',
    lastChampionYear: 2025,
    mostTitlesName: 'SC Corinthians',
    mostTitlesClubId: 'cor',
    mostTitlesBaseCount: 31,
  },
  est_sp_a2: {
    titleMatchNames: ['Paulistão Série A2', 'Campeonato Paulista Série A2'],
    lastChampionName: 'Capivariano FC',
    lastChampionClubId: 'sp_capivariano',
    lastChampionYear: 2025,
    mostTitlesName: 'AA Ponte Preta',
    mostTitlesClubId: 'pon',
    mostTitlesBaseCount: 4,
  },
  est_rj: {
    titleMatchNames: ['Campeonato Carioca'],
    lastChampionName: 'CR Flamengo',
    lastChampionClubId: 'fla',
    lastChampionYear: 2025,
    mostTitlesName: 'CR Flamengo',
    mostTitlesClubId: 'fla',
    mostTitlesBaseCount: 39,
  },
  est_mg: {
    titleMatchNames: ['Campeonato Mineiro'],
    lastChampionName: 'Atlético Mineiro',
    lastChampionClubId: 'cam',
    lastChampionYear: 2025,
    mostTitlesName: 'Atlético Mineiro',
    mostTitlesClubId: 'cam',
    mostTitlesBaseCount: 50,
  },
  est_rs: {
    titleMatchNames: ['Campeonato Gaúcho'],
    lastChampionName: 'SC Internacional',
    lastChampionClubId: 'int',
    lastChampionYear: 2025,
    mostTitlesName: 'SC Internacional',
    mostTitlesClubId: 'int',
    mostTitlesBaseCount: 46,
  },
  est_pr: {
    titleMatchNames: ['Campeonato Paranaense'],
    lastChampionName: 'Operário Ferroviário',
    lastChampionClubId: 'ope',
    lastChampionYear: 2025,
    mostTitlesName: 'Coritiba FBC',
    mostTitlesClubId: 'cfc',
    mostTitlesBaseCount: 39,
  },
  est_ba: {
    titleMatchNames: ['Campeonato Baiano'],
    lastChampionName: 'EC Bahia',
    lastChampionClubId: 'bah',
    lastChampionYear: 2025,
    mostTitlesName: 'EC Bahia',
    mostTitlesClubId: 'bah',
    mostTitlesBaseCount: 51,
  },
  est_ce: {
    titleMatchNames: ['Campeonato Cearense'],
    lastChampionName: 'Ceará SC',
    lastChampionClubId: 'cea',
    lastChampionYear: 2025,
    mostTitlesName: 'Ceará SC',
    mostTitlesClubId: 'cea',
    mostTitlesBaseCount: 47,
  },
  est_pe: {
    titleMatchNames: ['Campeonato Pernambucano'],
    lastChampionName: 'Sport Recife',
    lastChampionClubId: 'spo',
    lastChampionYear: 2025,
    mostTitlesName: 'Sport Recife',
    mostTitlesClubId: 'spo',
    mostTitlesBaseCount: 45,
  },
  est_sc: {
    titleMatchNames: ['Campeonato Catarinense'],
    lastChampionName: 'Avaí FC',
    lastChampionClubId: 'ava',
    lastChampionYear: 2025,
    mostTitlesName: 'Avaí FC',
    mostTitlesClubId: 'ava',
    mostTitlesBaseCount: 19,
  },
  est_go: {
    titleMatchNames: ['Campeonato Goiano'],
    lastChampionName: 'Vila Nova FC',
    lastChampionClubId: 'vil',
    lastChampionYear: 2025,
    mostTitlesName: 'Goiás EC',
    mostTitlesClubId: 'goi',
    mostTitlesBaseCount: 28,
  },
  est_pa: {
    titleMatchNames: ['Campeonato Paraense'],
    lastChampionName: 'Clube do Remo',
    lastChampionClubId: 'rem',
    lastChampionYear: 2025,
    mostTitlesName: 'Paysandu SC',
    mostTitlesClubId: 'pay',
    mostTitlesBaseCount: 50,
  },
  est_al: {
    titleMatchNames: ['Campeonato Alagoano'],
    lastChampionName: 'CRB',
    lastChampionClubId: 'crb',
    lastChampionYear: 2025,
    mostTitlesName: 'CSA',
    mostTitlesBaseCount: 40,
  },
  est_mt: {
    titleMatchNames: ['Campeonato Matogrossense'],
    lastChampionName: 'Primavera AC',
    lastChampionYear: 2025,
    mostTitlesName: 'Mixto EC',
    mostTitlesBaseCount: 24,
  },
  est_pb: {
    titleMatchNames: ['Campeonato Paraibano'],
    lastChampionName: 'Sousa EC',
    lastChampionYear: 2025,
    mostTitlesName: 'Botafogo-PB',
    mostTitlesClubId: 'bpb',
    mostTitlesBaseCount: 30,
  },
  est_rn: {
    titleMatchNames: ['Campeonato Potiguar'],
    lastChampionName: 'América-RN',
    lastChampionYear: 2025,
    mostTitlesName: 'ABC FC',
    mostTitlesBaseCount: 57,
  },
  est_se: {
    titleMatchNames: ['Campeonato Sergipano'],
    lastChampionName: 'AD Confiança',
    lastChampionClubId: 'con',
    lastChampionYear: 2025,
    mostTitlesName: 'CS Sergipe',
    mostTitlesBaseCount: 37,
  },
  est_am: {
    titleMatchNames: ['Campeonato Amazonense'],
    lastChampionName: 'Amazonas FC',
    lastChampionClubId: 'ama',
    lastChampionYear: 2025,
    mostTitlesName: 'Nacional-AM',
    mostTitlesBaseCount: 43,
  },
  est_ma: {
    titleMatchNames: ['Campeonato Maranhense'],
    lastChampionName: 'Maranhão AC',
    lastChampionClubId: 'mac_ma',
    lastChampionYear: 2025,
    mostTitlesName: 'Sampaio Corrêa',
    mostTitlesBaseCount: 37,
  },
  est_df: {
    titleMatchNames: ['Campeonato Brasiliense'],
    lastChampionName: 'SE Gama',
    lastChampionYear: 2025,
    mostTitlesName: 'SE Gama',
    mostTitlesBaseCount: 14,
  },
  est_es: {
    titleMatchNames: ['Campeonato Capixaba'],
    lastChampionName: 'Rio Branco-ES',
    lastChampionYear: 2025,
    mostTitlesName: 'Rio Branco-ES',
    mostTitlesBaseCount: 39,
  },
  est_ac: {
    titleMatchNames: ['Campeonato Acreano'],
    lastChampionName: 'Independência FC',
    lastChampionYear: 2025,
    mostTitlesName: 'Rio Branco-AC',
    mostTitlesBaseCount: 49,
  },
  est_ap: {
    titleMatchNames: ['Campeonato Amapaense'],
    lastChampionName: 'Trem DC',
    lastChampionYear: 2025,
    mostTitlesName: 'EC Macapá',
    mostTitlesBaseCount: 17,
  },
  est_ms: {
    titleMatchNames: ['Campeonato Sul-Matogrossense'],
    lastChampionName: 'Operário-MS',
    lastChampionYear: 2025,
    mostTitlesName: 'Operário-MS',
    mostTitlesBaseCount: 14,
  },
  est_pi: {
    titleMatchNames: ['Campeonato Piauiense'],
    lastChampionName: 'Piauí EC',
    lastChampionYear: 2025,
    mostTitlesName: 'Ríver-PI',
    mostTitlesBaseCount: 32,
  },
  est_ro: {
    titleMatchNames: ['Campeonato Rondoniense'],
    lastChampionName: 'Porto Velho EC',
    lastChampionYear: 2025,
    mostTitlesName: 'Ji-Paraná FC',
    mostTitlesBaseCount: 9,
  },
  est_rr: {
    titleMatchNames: ['Campeonato Roraimense'],
    lastChampionName: 'GAS',
    lastChampionYear: 2025,
    mostTitlesName: 'Baré EC',
    mostTitlesBaseCount: 28,
  },
  est_to: {
    titleMatchNames: ['Campeonato Tocantinense'],
    lastChampionName: 'Araguaína FR',
    lastChampionYear: 2025,
    mostTitlesName: 'Palmas FR',
    mostTitlesBaseCount: 8,
  },

  // Continentais & Mundiais
  libertadores: {
    titleMatchNames: ['Copa Libertadores'],
    lastChampionName: 'CR Flamengo',
    lastChampionClubId: 'fla',
    lastChampionYear: 2025,
    mostTitlesName: 'CA Independiente',
    mostTitlesClubId: 'ind_arg',
    mostTitlesBaseCount: 7,
  },
  pre_libertadores: {
    titleMatchNames: ['Copa Libertadores', 'Pré-Libertadores'],
    lastChampionName: 'CR Flamengo',
    lastChampionClubId: 'fla',
    lastChampionYear: 2025,
    mostTitlesName: 'CA Independiente',
    mostTitlesClubId: 'ind_arg',
    mostTitlesBaseCount: 7,
  },
  sul_americana: {
    titleMatchNames: ['Copa Sul-Americana'],
    lastChampionName: 'CA Lanús',
    lastChampionClubId: 'lan_arg',
    lastChampionYear: 2025,
    mostTitlesName: 'Boca Juniors',
    mostTitlesClubId: 'boc',
    mostTitlesBaseCount: 2,
  },
  recopa_sulamericana: {
    titleMatchNames: ['Recopa Sul-Americana'],
    lastChampionName: 'Racing Club',
    lastChampionClubId: 'rac_arg',
    lastChampionYear: 2025,
    mostTitlesName: 'Boca Juniors',
    mostTitlesClubId: 'boc',
    mostTitlesBaseCount: 4,
  },
  champions: {
    titleMatchNames: ['UEFA Champions League'],
    lastChampionName: 'Paris Saint-Germain',
    lastChampionClubId: 'psg',
    lastChampionYear: 2025,
    mostTitlesName: 'Real Madrid CF',
    mostTitlesClubId: 'rma',
    mostTitlesBaseCount: 15,
  },
  europa_league: {
    titleMatchNames: ['UEFA Europa League'],
    lastChampionName: 'Tottenham Hotspur',
    lastChampionClubId: 'tot',
    lastChampionYear: 2025,
    mostTitlesName: 'Sevilla FC',
    mostTitlesClubId: 'sev_esp',
    mostTitlesBaseCount: 7,
  },
  conference_league: {
    titleMatchNames: ['UEFA Conference League'],
    lastChampionName: 'Chelsea FC',
    lastChampionClubId: 'che',
    lastChampionYear: 2025,
    mostTitlesName: 'Chelsea FC',
    mostTitlesClubId: 'che',
    mostTitlesBaseCount: 1,
  },
  uefa_supercup: {
    titleMatchNames: ['UEFA Super Cup', 'Supercopa da UEFA'],
    lastChampionName: 'Paris Saint-Germain',
    lastChampionClubId: 'psg',
    lastChampionYear: 2025,
    mostTitlesName: 'Real Madrid CF',
    mostTitlesClubId: 'rma',
    mostTitlesBaseCount: 6,
  },
  intercontinental: {
    titleMatchNames: ['Copa Intercontinental FIFA', 'Copa Intercontinental'],
    lastChampionName: 'Paris Saint-Germain',
    lastChampionClubId: 'psg',
    lastChampionYear: 2025,
    mostTitlesName: 'Real Madrid CF',
    mostTitlesClubId: 'rma',
    mostTitlesBaseCount: 4,
  },
  mundial: {
    titleMatchNames: ['Mundial de Clubes', 'Mundial de Clubes FIFA'],
    lastChampionName: 'Chelsea FC',
    lastChampionClubId: 'che',
    lastChampionYear: 2025,
    mostTitlesName: 'Real Madrid CF',
    mostTitlesClubId: 'rma',
    mostTitlesBaseCount: 9,
  },

  // Ligas & Copas Nacionais Internacionais
  eng_1: {
    titleMatchNames: ['Premier League'],
    lastChampionName: 'Liverpool FC',
    lastChampionClubId: 'liv',
    lastChampionYear: 2025,
    mostTitlesName: 'Manchester United',
    mostTitlesClubId: 'mun',
    mostTitlesBaseCount: 20,
  },
  eng_2: {
    titleMatchNames: ['EFL Championship'],
    lastChampionName: 'Leeds United',
    lastChampionClubId: 'lee',
    lastChampionYear: 2025,
    mostTitlesName: 'Leicester City',
    mostTitlesClubId: 'lei',
    mostTitlesBaseCount: 8,
  },
  cup_eng: {
    titleMatchNames: ['FA Cup'],
    lastChampionName: 'Crystal Palace',
    lastChampionClubId: 'cry',
    lastChampionYear: 2025,
    mostTitlesName: 'Arsenal FC',
    mostTitlesClubId: 'ars',
    mostTitlesBaseCount: 14,
  },
  esp_1: {
    titleMatchNames: ['La Liga'],
    lastChampionName: 'FC Barcelona',
    lastChampionClubId: 'bar',
    lastChampionYear: 2025,
    mostTitlesName: 'Real Madrid CF',
    mostTitlesClubId: 'rma',
    mostTitlesBaseCount: 36,
  },
  esp_2: {
    titleMatchNames: ['La Liga Hypermotion'],
    lastChampionName: 'Levante UD',
    lastChampionYear: 2025,
    mostTitlesName: 'Real Murcia',
    mostTitlesBaseCount: 8,
  },
  cup_esp: {
    titleMatchNames: ['Copa del Rey'],
    lastChampionName: 'FC Barcelona',
    lastChampionClubId: 'bar',
    lastChampionYear: 2025,
    mostTitlesName: 'FC Barcelona',
    mostTitlesClubId: 'bar',
    mostTitlesBaseCount: 32,
  },
  ita_1: {
    titleMatchNames: ['Serie A'],
    lastChampionName: 'SSC Napoli',
    lastChampionClubId: 'nap',
    lastChampionYear: 2025,
    mostTitlesName: 'Juventus FC',
    mostTitlesClubId: 'juv_ita',
    mostTitlesBaseCount: 36,
  },
  ita_2: {
    titleMatchNames: ['Serie BKT'],
    lastChampionName: 'US Sassuolo',
    lastChampionYear: 2025,
    mostTitlesName: 'Genoa CFC',
    mostTitlesClubId: 'gen',
    mostTitlesBaseCount: 6,
  },
  cup_ita: {
    titleMatchNames: ['Coppa Italia'],
    lastChampionName: 'Bologna FC',
    lastChampionClubId: 'bol_ita',
    lastChampionYear: 2025,
    mostTitlesName: 'Juventus FC',
    mostTitlesClubId: 'juv_ita',
    mostTitlesBaseCount: 15,
  },
  ger_1: {
    titleMatchNames: ['Bundesliga'],
    lastChampionName: 'Bayern de Munique',
    lastChampionClubId: 'bay',
    lastChampionYear: 2025,
    mostTitlesName: 'Bayern de Munique',
    mostTitlesClubId: 'bay',
    mostTitlesBaseCount: 34,
  },
  ger_2: {
    titleMatchNames: ['2. Bundesliga'],
    lastChampionName: '1. FC Köln',
    lastChampionYear: 2025,
    mostTitlesName: '1. FC Nürnberg',
    mostTitlesBaseCount: 4,
  },
  cup_ger: {
    titleMatchNames: ['DFB-Pokal'],
    lastChampionName: 'VfB Stuttgart',
    lastChampionClubId: 'stu',
    lastChampionYear: 2025,
    mostTitlesName: 'Bayern de Munique',
    mostTitlesClubId: 'bay',
    mostTitlesBaseCount: 20,
  },
  fra_1: {
    titleMatchNames: ['Ligue 1'],
    lastChampionName: 'Paris Saint-Germain',
    lastChampionClubId: 'psg',
    lastChampionYear: 2025,
    mostTitlesName: 'Paris Saint-Germain',
    mostTitlesClubId: 'psg',
    mostTitlesBaseCount: 13,
  },
  fra_2: {
    titleMatchNames: ['Ligue 2 BKT'],
    lastChampionName: 'FC Lorient',
    lastChampionYear: 2025,
    mostTitlesName: 'Le Havre AC',
    mostTitlesClubId: 'hav',
    mostTitlesBaseCount: 6,
  },
  cup_fra: {
    titleMatchNames: ['Coupe de France'],
    lastChampionName: 'Paris Saint-Germain',
    lastChampionClubId: 'psg',
    lastChampionYear: 2025,
    mostTitlesName: 'Paris Saint-Germain',
    mostTitlesClubId: 'psg',
    mostTitlesBaseCount: 16,
  },
  por_1: {
    titleMatchNames: ['Liga Portugal'],
    lastChampionName: 'Sporting CP',
    lastChampionClubId: 'scp',
    lastChampionYear: 2025,
    mostTitlesName: 'SL Benfica',
    mostTitlesClubId: 'ben',
    mostTitlesBaseCount: 38,
  },
  por_2: {
    titleMatchNames: ['Liga Portugal 2'],
    lastChampionName: 'CD Tondela',
    lastChampionYear: 2025,
    mostTitlesName: 'FC Paços de Ferreira',
    mostTitlesBaseCount: 4,
  },
  cup_por: {
    titleMatchNames: ['Taça de Portugal'],
    lastChampionName: 'Sporting CP',
    lastChampionClubId: 'scp',
    lastChampionYear: 2025,
    mostTitlesName: 'SL Benfica',
    mostTitlesClubId: 'ben',
    mostTitlesBaseCount: 26,
  },
  eur_1: {
    titleMatchNames: ['Eredivisie', 'Süper Lig', 'Scottish Premiership', 'SuperLiga Sérvia'],
    lastChampionName: 'PSV Eindhoven',
    lastChampionClubId: 'psv',
    lastChampionYear: 2025,
    mostTitlesName: 'AFC Ajax',
    mostTitlesClubId: 'ajx',
    mostTitlesBaseCount: 36,
  },
  cup_eur: {
    titleMatchNames: ['Copa Europa'],
    lastChampionName: 'PSV Eindhoven',
    lastChampionClubId: 'psv',
    lastChampionYear: 2025,
    mostTitlesName: 'AFC Ajax',
    mostTitlesClubId: 'ajx',
    mostTitlesBaseCount: 20,
  },
  arg_1: {
    titleMatchNames: ['Liga Profesional', 'Liga Profesional Argentina'],
    lastChampionName: 'Vélez Sarsfield',
    lastChampionClubId: 'vel_arg',
    lastChampionYear: 2025,
    mostTitlesName: 'River Plate',
    mostTitlesClubId: 'riv',
    mostTitlesBaseCount: 38,
  },
  arg_2: {
    titleMatchNames: ['Primera Nacional'],
    lastChampionName: 'CA Aldosivi',
    lastChampionClubId: 'ald_arg',
    lastChampionYear: 2025,
    mostTitlesName: 'CA Banfield',
    mostTitlesClubId: 'ban_arg',
    mostTitlesBaseCount: 3,
  },
  cup_arg: {
    titleMatchNames: ['Copa Argentina'],
    lastChampionName: 'Independiente Rivadavia',
    lastChampionClubId: 'irv_arg',
    lastChampionYear: 2025,
    mostTitlesName: 'Boca Juniors',
    mostTitlesClubId: 'boc',
    mostTitlesBaseCount: 4,
  },
  uru_1: {
    titleMatchNames: ['Liga AUF Uruguaya'],
    lastChampionName: 'Club Nacional',
    lastChampionClubId: 'nac',
    lastChampionYear: 2025,
    mostTitlesName: 'CA Peñarol',
    mostTitlesClubId: 'pen',
    mostTitlesBaseCount: 52,
  },
  cup_uru: {
    titleMatchNames: ['Copa AUF Uruguai'],
    lastChampionName: 'Defensor Sporting',
    lastChampionClubId: 'def_uru',
    lastChampionYear: 2025,
    mostTitlesName: 'Defensor Sporting',
    mostTitlesClubId: 'def_uru',
    mostTitlesBaseCount: 3,
  },
  col_1: {
    titleMatchNames: ['Liga BetPlay Dimayor'],
    lastChampionName: 'Independiente Santa Fe',
    lastChampionClubId: 'sfe_col',
    lastChampionYear: 2025,
    mostTitlesName: 'Atlético Nacional',
    mostTitlesClubId: 'atn_col',
    mostTitlesBaseCount: 18,
  },
  cup_col: {
    titleMatchNames: ['Copa Colômbia'],
    lastChampionName: 'Atlético Nacional',
    lastChampionClubId: 'atn_col',
    lastChampionYear: 2025,
    mostTitlesName: 'Atlético Nacional',
    mostTitlesClubId: 'atn_col',
    mostTitlesBaseCount: 7,
  },
  chi_1: {
    titleMatchNames: ['Liga de Primera (Chile)'],
    lastChampionName: 'Colo-Colo',
    lastChampionClubId: 'col_chi',
    lastChampionYear: 2025,
    mostTitlesName: 'Colo-Colo',
    mostTitlesClubId: 'col_chi',
    mostTitlesBaseCount: 34,
  },
  cup_chi: {
    titleMatchNames: ['Copa Chile'],
    lastChampionName: 'Universidad de Chile',
    lastChampionClubId: 'uch_chi',
    lastChampionYear: 2025,
    mostTitlesName: 'Colo-Colo',
    mostTitlesClubId: 'col_chi',
    mostTitlesBaseCount: 14,
  },
  ecu_1: {
    titleMatchNames: ['LigaPro Serie A (Equador)'],
    lastChampionName: 'Independiente del Valle',
    lastChampionClubId: 'idv_ecu',
    lastChampionYear: 2025,
    mostTitlesName: 'Barcelona SC',
    mostTitlesClubId: 'bsc_ecu',
    mostTitlesBaseCount: 16,
  },
  cup_ecu: {
    titleMatchNames: ['Copa Equador'],
    lastChampionName: 'El Nacional',
    lastChampionClubId: 'nac_ecu',
    lastChampionYear: 2025,
    mostTitlesName: 'LDU Quito',
    mostTitlesClubId: 'ldu',
    mostTitlesBaseCount: 2,
  },
  par_1: {
    titleMatchNames: ['Primera División (Paraguai)'],
    lastChampionName: 'Club Libertad',
    lastChampionClubId: 'lib_par',
    lastChampionYear: 2025,
    mostTitlesName: 'Club Olimpia',
    mostTitlesClubId: 'oli_par',
    mostTitlesBaseCount: 47,
  },
  cup_par: {
    titleMatchNames: ['Copa Paraguai'],
    lastChampionName: 'Club Libertad',
    lastChampionClubId: 'lib_par',
    lastChampionYear: 2025,
    mostTitlesName: 'Club Libertad',
    mostTitlesClubId: 'lib_par',
    mostTitlesBaseCount: 3,
  },
  per_1: {
    titleMatchNames: ['Liga 1 (Peru)'],
    lastChampionName: 'Universitario',
    lastChampionClubId: 'uni_per',
    lastChampionYear: 2025,
    mostTitlesName: 'Universitario',
    mostTitlesClubId: 'uni_per',
    mostTitlesBaseCount: 28,
  },
  cup_per: {
    titleMatchNames: ['Copa Peru'],
    lastChampionName: 'Sporting Cristal',
    lastChampionClubId: 'scr_per',
    lastChampionYear: 2025,
    mostTitlesName: 'Universitario',
    mostTitlesClubId: 'uni_per',
    mostTitlesBaseCount: 28,
  },
  bol_1: {
    titleMatchNames: ['División Profesional (Bolívia)'],
    lastChampionName: 'Club Bolívar',
    lastChampionClubId: 'bol_bol',
    lastChampionYear: 2025,
    mostTitlesName: 'Club Bolívar',
    mostTitlesClubId: 'bol_bol',
    mostTitlesBaseCount: 31,
  },
  cup_bol: {
    titleMatchNames: ['Copa Bolívia'],
    lastChampionName: 'Club Bolívar',
    lastChampionClubId: 'bol_bol',
    lastChampionYear: 2025,
    mostTitlesName: 'Club Bolívar',
    mostTitlesClubId: 'bol_bol',
    mostTitlesBaseCount: 31,
  },
  ven_1: {
    titleMatchNames: ['Liga FUTVE (Venezuela)'],
    lastChampionName: 'Deportivo Táchira',
    lastChampionClubId: 'tac_ven',
    lastChampionYear: 2025,
    mostTitlesName: 'Caracas FC',
    mostTitlesClubId: 'car_ven',
    mostTitlesBaseCount: 12,
  },
  cup_ven: {
    titleMatchNames: ['Copa Venezuela'],
    lastChampionName: 'Deportivo La Guaira',
    lastChampionClubId: 'lgu_ven',
    lastChampionYear: 2025,
    mostTitlesName: 'Caracas FC',
    mostTitlesClubId: 'car_ven',
    mostTitlesBaseCount: 6,
  },
  usa_1: {
    titleMatchNames: ['MLS Cup', 'Major League Soccer'],
    lastChampionName: 'Inter Miami CF',
    lastChampionClubId: 'mia',
    lastChampionYear: 2025,
    mostTitlesName: 'LA Galaxy',
    mostTitlesClubId: 'lag',
    mostTitlesBaseCount: 6,
  },
  cup_usa: {
    titleMatchNames: ['US Open Cup'],
    lastChampionName: 'Los Angeles FC',
    lastChampionClubId: 'lafc',
    lastChampionYear: 2025,
    mostTitlesName: 'Sporting Kansas City',
    mostTitlesClubId: 'skc',
    mostTitlesBaseCount: 4,
  },
  ksa_1: {
    titleMatchNames: ['Saudi Pro League'],
    lastChampionName: 'Al-Ittihad Club',
    lastChampionClubId: 'ali_ksa',
    lastChampionYear: 2025,
    mostTitlesName: 'Al-Hilal SFC',
    mostTitlesClubId: 'alh',
    mostTitlesBaseCount: 19,
  },
  cup_ksa: {
    titleMatchNames: ['King Cup'],
    lastChampionName: 'Al-Ittihad Club',
    lastChampionClubId: 'ali_ksa',
    lastChampionYear: 2025,
    mostTitlesName: 'Al-Ahli Saudi FC',
    mostTitlesClubId: 'ala_ksa',
    mostTitlesBaseCount: 13,
  },
  wor_1: {
    titleMatchNames: ['CAF Champions League', 'AFC Champions League', 'Liga MX', 'OFC Champions League'],
    lastChampionName: 'Al-Ahly SC',
    lastChampionClubId: 'ahl_egy',
    lastChampionYear: 2025,
    mostTitlesName: 'Club América',
    mostTitlesClubId: 'ame_mex',
    mostTitlesBaseCount: 16,
  },
  cup_wor: {
    titleMatchNames: ['Copa Intercontinental de Clubes'],
    lastChampionName: 'Al-Ahly SC',
    lastChampionClubId: 'ahl_egy',
    lastChampionYear: 2025,
    mostTitlesName: 'Al-Ahly SC',
    mostTitlesClubId: 'ahl_egy',
    mostTitlesBaseCount: 12,
  },
  uru_2: {
    titleMatchNames: ['Segunda División Profesional'],
    lastChampionName: 'Plaza Colonia',
    lastChampionYear: 2024,
    mostTitlesName: 'CA Fénix',
    mostTitlesClubId: 'fen_uru2',
    mostTitlesBaseCount: 7,
  },
  col_2: {
    titleMatchNames: ['Torneo BetPlay'],
    lastChampionName: 'Unión Magdalena',
    lastChampionClubId: 'mag_col2',
    lastChampionYear: 2024,
    mostTitlesName: 'Cúcuta Deportivo',
    mostTitlesClubId: 'cuc_col',
    mostTitlesBaseCount: 3,
  },
  chi_2: {
    titleMatchNames: ['Primera B (Chile)'],
    lastChampionName: 'Deportes La Serena',
    lastChampionClubId: 'ser_chi',
    lastChampionYear: 2024,
    mostTitlesName: 'San Luis de Quillota',
    mostTitlesClubId: 'slq_chi2',
    mostTitlesBaseCount: 4,
  },
  ecu_2: {
    titleMatchNames: ['LigaPro Serie B'],
    lastChampionName: 'Cuniburo FC',
    lastChampionYear: 2024,
    mostTitlesName: 'Técnico Universitario',
    mostTitlesClubId: 'tec_ecu',
    mostTitlesBaseCount: 6,
  },
  par_2: {
    titleMatchNames: ['División Intermedia'],
    lastChampionName: 'Deportivo Recoleta',
    lastChampionClubId: 'rec_par',
    lastChampionYear: 2024,
    mostTitlesName: 'Sportivo Luqueño',
    mostTitlesBaseCount: 4,
  },
  per_2: {
    titleMatchNames: ['Liga 2 (Peru)'],
    lastChampionName: 'Alianza Universidad',
    lastChampionYear: 2024,
    mostTitlesName: 'Carlos A. Mannucci',
    mostTitlesClubId: 'man_per2',
    mostTitlesBaseCount: 2,
  },
  bol_2: {
    titleMatchNames: ['Copa Simón Bolívar'],
    lastChampionName: 'ABB',
    lastChampionClubId: 'abb_bol',
    lastChampionYear: 2024,
    mostTitlesName: 'Jorge Wilstermann',
    mostTitlesClubId: 'wilst_bol2',
    mostTitlesBaseCount: 3,
  },
  ven_2: {
    titleMatchNames: ['Liga FUTVE 2'],
    lastChampionName: 'Yaracuyanos FC',
    lastChampionClubId: 'yar_ven2',
    lastChampionYear: 2024,
    mostTitlesName: 'Mineros de Guayana',
    mostTitlesClubId: 'min_ven2',
    mostTitlesBaseCount: 2,
  },
  eur_2: {
    titleMatchNames: ['Liga Europa Challenger'],
    lastChampionName: 'Union Saint-Gilloise',
    lastChampionClubId: 'usg_eur2',
    lastChampionYear: 2025,
    mostTitlesName: 'FC Basel',
    mostTitlesClubId: 'bas_eur2',
    mostTitlesBaseCount: 2,
  },
  usa_2: {
    titleMatchNames: ['USL Championship'],
    lastChampionName: 'Colorado Springs Switchbacks',
    lastChampionClubId: 'col_usa2',
    lastChampionYear: 2024,
    mostTitlesName: 'Louisville City FC',
    mostTitlesClubId: 'lou_usa2',
    mostTitlesBaseCount: 2,
  },
  ksa_2: {
    titleMatchNames: ['Saudi First Division', 'Yelo League'],
    lastChampionName: 'Al-Qadsiah FC',
    lastChampionClubId: 'alq_ksa',
    lastChampionYear: 2024,
    mostTitlesName: 'Al-Hazem SC',
    mostTitlesClubId: 'haz_ksa2',
    mostTitlesBaseCount: 3,
  },
  wor_2: {
    titleMatchNames: ['Liga Mundial B'],
    lastChampionName: 'Kawasaki Frontale',
    lastChampionClubId: 'kaw_wor2',
    lastChampionYear: 2025,
    mostTitlesName: 'Jeonbuk Hyundai Motors',
    mostTitlesClubId: 'jeo_wor2',
    mostTitlesBaseCount: 2,
  },
};

const normalizeTitleStr = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

export function getCompetitionHistoricalStats(
  competitionId: string,
  clubs: Club[],
  championRecords: { competitionId: string; competitionName: string; clubId: string; date?: string; year?: number }[]
): {
  lastChampionLabel: string;
  mostTitlesName: string;
  mostTitlesCount: number;
  mostTitlesClub: Club | null;
} {
  const clubsMap = new Map(clubs.map((c) => [c.id, c]));
  const clubsByNormName = new Map(clubs.map((c) => [normalizeTitleStr(c.name), c]));
  const meta = COMPETITION_HISTORY_META[competitionId];

  // 1. Resolve Last Champion (Live save championRecord first, else authoritative historical champion)
  const recordLookupId = competitionId === 'pre_libertadores' ? 'libertadores' : competitionId;
  const saveRecord = [...(championRecords || [])]
    .reverse()
    .find((r) => r.competitionId === recordLookupId);

  let lastChampionLabel = '(ainda não definido)';
  if (saveRecord) {
    const c = clubsMap.get(saveRecord.clubId);
    const recYear = saveRecord.year ?? (saveRecord.date ? saveRecord.date.slice(0, 4) : '');
    lastChampionLabel = c ? `${c.name}${recYear ? ` (${recYear})` : ''}` : recYear ? `(${recYear})` : '(definido)';
  } else if (meta) {
    const c =
      (meta.lastChampionClubId ? clubsMap.get(meta.lastChampionClubId) : undefined) ||
      clubsByNormName.get(normalizeTitleStr(meta.lastChampionName));
    lastChampionLabel = `${c?.name || meta.lastChampionName} (${meta.lastChampionYear})`;
  }

  // 2. Resolve Most Titles specifically for THIS competition
  const matchNamesNorm = (meta?.titleMatchNames || []).map(normalizeTitleStr);

  const findMostClubObj = (name?: string, id?: string): Club | null => {
    if (id && clubsMap.has(id)) return clubsMap.get(id)!;
    if (name) {
      const exact = clubsByNormName.get(normalizeTitleStr(name));
      if (exact) return exact;
    }
    return null;
  };

  let bestName = meta?.mostTitlesName || '(ainda não definido)';
  let bestCount = meta?.mostTitlesBaseCount || 0;
  let bestClub = findMostClubObj(meta?.mostTitlesName, meta?.mostTitlesClubId);

  // Also restrict generic domestic title names like "Serie A" to the right country
  const expectedCountryId =
    competitionId === 'ita_1' || competitionId === 'ita_2' || competitionId === 'cup_ita'
      ? 'ita'
      : competitionId === 'bra_a' ||
        competitionId === 'bra_b' ||
        competitionId === 'bra_c' ||
        competitionId === 'bra_d' ||
        competitionId === 'copa_brasil' ||
        competitionId === 'supercopa_brasil' ||
        competitionId.startsWith('est_') ||
        competitionId.startsWith('copa_')
      ? 'bra'
      : competitionId === 'eng_1' || competitionId === 'eng_2' || competitionId === 'cup_eng'
      ? 'eng'
      : competitionId === 'esp_1' || competitionId === 'esp_2' || competitionId === 'cup_esp'
      ? 'esp'
      : competitionId === 'ger_1' || competitionId === 'ger_2' || competitionId === 'cup_ger'
      ? 'ger'
      : competitionId === 'fra_1' || competitionId === 'fra_2' || competitionId === 'cup_fra'
      ? 'fra'
      : competitionId === 'por_1' || competitionId === 'por_2' || competitionId === 'cup_por'
      ? 'por'
      : competitionId === 'arg_1' || competitionId === 'arg_2' || competitionId === 'cup_arg'
      ? 'arg'
      : null;

  if (matchNamesNorm.length > 0) {
    for (const c of clubs) {
      if (expectedCountryId && c.countryId !== expectedCountryId) continue;

      const realCount = c.realTitles
        .filter((t) => {
          const tn = normalizeTitleStr(t.competition);
          return matchNamesNorm.some((m) => tn === m);
        })
        .reduce((acc, t) => acc + t.count, 0);

      const simCount = c.simulatedTitles
        .filter((t) => {
          const tn = normalizeTitleStr(t.competition);
          const cn = normalizeTitleStr(canonicalizeTrophyName(t.competition, competitionId));
          return matchNamesNorm.some((m) => tn === m || cn === m);
        })
        .reduce((acc, t) => acc + t.count, 0);

      const isBaseLeader =
        meta?.mostTitlesClubId === c.id ||
        normalizeTitleStr(c.name) === normalizeTitleStr(meta?.mostTitlesName || '');

      const baseLeaderCount = meta?.mostTitlesBaseCount || 0;
      const effectiveTotal = isBaseLeader
        ? Math.max(baseLeaderCount, realCount) + simCount
        : realCount + simCount;

      if (effectiveTotal > bestCount || (effectiveTotal === bestCount && isBaseLeader)) {
        bestCount = effectiveTotal;
        bestName = c.name;
        bestClub = c;
      }
    }
  }

  return {
    lastChampionLabel,
    mostTitlesName: bestName,
    mostTitlesCount: bestCount,
    mostTitlesClub: bestClub,
  };
}

const ARCHIVE_TO_COMP_IDS: Record<string, string[]> = {
  brasileirao_a: ['bra_a'],
  copa_brasil: ['copa_brasil'],
  libertadores: ['libertadores'],
  sul_americana: ['sul_americana'],
  recopa_sulamericana: ['recopa_sulamericana'],
  champions_league: ['champions'],
  europa_league: ['europa_league'],
  conference_league: ['conference_league'],
  paulistao: ['est_sp_a1'],
  premier_league: ['eng_1'],
  laliga: ['esp_1'],
  mundial_clubes: ['mundial', 'intercontinental'],
};

const ARCHIVE_CLUB_ALIASES: Record<string, string> = {
  palmeiras: 'SE Palmeiras',
  'se palmeiras': 'SE Palmeiras',
  flamengo: 'CR Flamengo',
  'cr flamengo': 'CR Flamengo',
  corinthians: 'SC Corinthians',
  'sc corinthians': 'SC Corinthians',
  'sao paulo': 'São Paulo FC',
  'sao paulo fc': 'São Paulo FC',
  santos: 'Santos FC',
  'santos fc': 'Santos FC',
  cruzeiro: 'Cruzeiro EC',
  'cruzeiro ec': 'Cruzeiro EC',
  vasco: 'CR Vasco da Gama',
  'vasco da gama': 'CR Vasco da Gama',
  'cr vasco da gama': 'CR Vasco da Gama',
  fluminense: 'Fluminense FC',
  'fluminense fc': 'Fluminense FC',
  internacional: 'SC Internacional',
  'sc internacional': 'SC Internacional',
  'atletico mineiro': 'Atlético Mineiro',
  'atletico-mg': 'Atlético Mineiro',
  botafogo: 'Botafogo FR',
  'botafogo fr': 'Botafogo FR',
  gremio: 'Grêmio FBPA',
  'gremio fbpa': 'Grêmio FBPA',
  bahia: 'EC Bahia',
  'ec bahia': 'EC Bahia',
  athletico: 'Athletico Paranaense',
  'athletico paranaense': 'Athletico Paranaense',
  'athletico-pr': 'Athletico Paranaense',
  coritiba: 'Coritiba FBC',
  'coritiba fbc': 'Coritiba FBC',
  guarani: 'Guarani FC',
  'guarani fc': 'Guarani FC',
  sport: 'Sport Recife',
  'sport recife': 'Sport Recife',
};

export function buildLiveHistoricalArchive(
  archive: HistoricalCompetitionArchive,
  clubs: Club[],
  seasonState?: SeasonState
): HistoricalCompetitionArchive {
  const compIds = ARCHIVE_TO_COMP_IDS[archive.id] || [];
  if (compIds.length === 0) return archive;

  const clubsMap = new Map(clubs.map((c) => [c.id, c]));
  const compIdSet = new Set(compIds);

  // Collect all live champion records (both career history across seasons + current season)
  const mergedLiveMap = new Map<
    string,
    { year: number; clubId: string; runnerUpClubId?: string; competitionId: string }
  >();

  (seasonState?.careerChampionHistory || []).forEach((h) => {
    if (!compIdSet.has(h.competitionId)) return;
    mergedLiveMap.set(`${h.competitionId}::${h.year}`, {
      year: h.year,
      clubId: h.clubId,
      runnerUpClubId: h.runnerUpClubId,
      competitionId: h.competitionId,
    });
  });

  (seasonState?.championRecords || []).forEach((r) => {
    if (!compIdSet.has(r.competitionId)) return;
    const yr = extractYearFromDateOrName(r.date, r.competitionName, seasonState?.seasonYear || 2027);
    const key = `${r.competitionId}::${yr}`;
    if (!mergedLiveMap.has(key)) {
      mergedLiveMap.set(key, {
        year: yr,
        clubId: r.clubId,
        runnerUpClubId: r.runnerUpClubId,
        competitionId: r.competitionId,
      });
    }
  });

  // Always backfill from simulatedTitles in case an older save won titles before careerChampionHistory existed
  const targetCanonicalSet = new Set(
    compIds.map((cid) => normalizeTitleStr(canonicalizeTrophyName('', cid)))
  );
  clubs.forEach((c) => {
    (c.simulatedTitles || []).forEach((t) => {
      const cn = normalizeTitleStr(canonicalizeTrophyName(t.competition));
      if (!targetCanonicalSet.has(cn)) return;
      const yrs = t.years && t.years.length > 0 ? t.years : [seasonState?.seasonYear || 2027];
      yrs.forEach((y) => {
        const alreadyInComp = compIds.some((cid) => mergedLiveMap.has(`${cid}::${y}`));
        if (!alreadyInComp) {
          mergedLiveMap.set(`${compIds[0]}::${y}`, {
            year: y,
            clubId: c.id,
            competitionId: compIds[0],
          });
        }
      });
    });
  });

  if (mergedLiveMap.size === 0) return archive;

  const existingCountKeys = new Map<string, { club: string; titles: number }>();
  archive.clubTitleCounts.forEach((ct) => {
    existingCountKeys.set(normalizeTitleStr(ct.club), { ...ct });
  });

  const existingEntryKeys = new Set(archive.entries.map((e) => `${e.year}::${normalizeTitleStr(e.champion)}`));
  const addedEntries: HistoricalChampionEntry[] = [];

  Array.from(mergedLiveMap.values())
    .sort((a, b) => b.year - a.year)
    .forEach((rec) => {
      const champClub = clubsMap.get(rec.clubId);
      if (!champClub) return;
      const runnerClub = rec.runnerUpClubId ? clubsMap.get(rec.runnerUpClubId) : undefined;
      const normName = normalizeTitleStr(champClub.name);
      const aliasedDisplay = ARCHIVE_CLUB_ALIASES[normName] || champClub.name;
      const countKey = normalizeTitleStr(aliasedDisplay);

      const entryKey = `${rec.year}::${countKey}`;
      if (!existingEntryKeys.has(entryKey)) {
        existingEntryKeys.add(entryKey);
        addedEntries.push({
          year: rec.year,
          champion: aliasedDisplay,
          runnerUp: runnerClub ? runnerClub.name : '-',
        });
      }

      const prevCount = existingCountKeys.get(countKey);
      if (prevCount) {
        prevCount.titles += 1;
      } else {
        existingCountKeys.set(countKey, { club: aliasedDisplay, titles: 1 });
      }
    });

  if (addedEntries.length === 0) return archive;

  const mergedEntries = [...addedEntries, ...archive.entries].sort((a, b) => b.year - a.year);
  const mergedCounts = Array.from(existingCountKeys.values()).sort((a, b) => b.titles - a.titles);

  return {
    ...archive,
    entries: mergedEntries,
    clubTitleCounts: mergedCounts,
  };
}


