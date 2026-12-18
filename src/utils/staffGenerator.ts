import { StaffMember, StaffRole } from '../types/game';

const FIRST_NAMES = [
  'Rafael', 'Eduardo', 'Marcelo', 'Gustavo', 'Rodrigo', 'Thiago', 'Henrique', 'Leonardo',
  'Fábio', 'Renato', 'Leandro', 'Bruno', 'Vinícius', 'Daniel', 'Paulo', 'Cláudio',
  'André', 'Felipe', 'Ricardo', 'Maurício', 'Sérgio', 'Caio', 'Alexandre', 'Matheus',
];

const LAST_NAMES = [
  'Almeida', 'Ferreira', 'Costa', 'Carvalho', 'Ribeiro', 'Martins', 'Oliveira', 'Nogueira',
  'Mendes', 'Barbosa', 'Teixeira', 'Silveira', 'Machado', 'Monteiro', 'Cardoso', 'Duarte',
  'Castro', 'Pereira', 'Rocha', 'Pinto', 'Gomes', 'Santana', 'Borges', 'Vieira',
];

const ROLE_SPECIALTIES: Record<StaffRole, string[]> = {
  'Auxiliar Técnico': ['Ajuste Tático em Tempo Real', 'Leitura de Adversário', 'Gestão de Elenco'],
  'Diretor de Futebol': ['Negociação de Contratos', 'Blindagem de Multas', 'Planejamento de Elenco'],
  'Preparador Físico': ['Prevenção de Fadiga', 'Explosão e Velocidade', 'Recuperação Pós-Jogo'],
  'Preparador de Goleiros': ['Reflexo e Saída do Gol', 'Defesa de Pênaltis', 'Jogo com os Pés'],
  'Médico': ['Ortopedia Esportiva', 'Traumatologia Muscular', 'Diagnóstico Rápido'],
  'Fisioterapeuta': ['Reabilitação Acelerada', 'Fisiologia Preventiva', 'Terapia Manual'],
  'Analista de Desempenho': ['Mapeamento de Zonas', 'Bola Parada Ofensiva', 'Métricas de Pressão'],
  'Olheiro': ['Mercado Sul-Americano', 'Jovens Promessas', 'Mercado Europeu'],
  'Coordenador da Base': ['Captação Sub-15/Sub-17', 'Transição ao Profissional', 'Formação Técnica'],
};

const ROLES_ORDER: StaffRole[] = [
  'Auxiliar Técnico',
  'Diretor de Futebol',
  'Preparador Físico',
  'Preparador de Goleiros',
  'Médico',
  'Fisioterapeuta',
  'Analista de Desempenho',
  'Olheiro',
  'Coordenador da Base',
];

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function createSingleStaffMember(
  role: StaffRole,
  coachNationality: string,
  baseRatingOffset: number,
  index: number,
  usedNames: Set<string>
): StaffMember {
  let fullName = '';
  let tries = 0;
  do {
    fullName = `${pickRandom(FIRST_NAMES)} ${pickRandom(LAST_NAMES)}`;
    tries++;
  } while (usedNames.has(fullName) && tries < 40);
  usedNames.add(fullName);

  const rating = Math.max(8, Math.min(19, 12 + baseRatingOffset + Math.floor(Math.random() * 5) - 1));
  const age = 31 + Math.floor(Math.random() * 24);
  const specialties = ROLE_SPECIALTIES[role] || ['Gestão Profissional'];

  return {
    id: `staff_${index + 1}_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    role,
    name: fullName,
    age,
    nationality: Math.random() < 0.78 ? coachNationality : pickRandom(['Brasil', 'Portugal', 'Argentina', 'Espanha', 'Itália']),
    specialty: pickRandom(specialties),
    rating,
  };
}

export function generateCoachStaff(coachNationality: string, baseRatingOffset = 0): StaffMember[] {
  const usedNames = new Set<string>();
  return ROLES_ORDER.map((role, index) =>
    createSingleStaffMember(role, coachNationality, baseRatingOffset, index, usedNames)
  );
}

export function ensureCompleteStaff(existingStaff: StaffMember[], coachNationality: string): StaffMember[] {
  const existingRoles = new Set(existingStaff.map((s) => s.role));
  const usedNames = new Set(existingStaff.map((s) => s.name));
  const result = [...existingStaff];
  ROLES_ORDER.forEach((role, idx) => {
    if (!existingRoles.has(role)) {
      result.push(createSingleStaffMember(role, coachNationality, 0, idx + 20, usedNames));
    }
  });
  return result;
}
