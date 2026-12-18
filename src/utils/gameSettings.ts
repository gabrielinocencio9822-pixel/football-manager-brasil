import { CoachProfile, StaffMember } from '../types/game';

export type GraphicsQuality = 'alta' | 'media' | 'desempenho';
export type MatchCameraMode = 'broadcast' | 'wide' | 'dynamic' | 'end_to_end';
export type MatchDifficulty = 'facil' | 'normal' | 'dificil' | 'profissional' | 'lenda';
export type DefaultMatchMode = '3d_playable' | '2d_tactical';

export type PreferredInputMode = 'auto' | 'gamepad' | 'keyboard';

export type GamepadActionKey =
  | 'pass'
  | 'shoot'
  | 'through'
  | 'cross'
  | 'sprint'
  | 'switchPlayer'
  | 'slideTackle'
  | 'protect'
  | 'finesse'
  | 'gkRush'
  | 'dribble'
  | 'pause'
  | 'uiConfirm'
  | 'uiBack'
  | 'uiTabPrev'
  | 'uiTabNext'
  | 'uiFuncL2'
  | 'uiFuncR2';

export type KeyboardActionKey =
  | 'moveUp'
  | 'moveDown'
  | 'moveLeft'
  | 'moveRight'
  | 'pass'
  | 'shoot'
  | 'through'
  | 'cross'
  | 'sprint'
  | 'protect'
  | 'switchPlayer'
  | 'slideTackle'
  | 'dribble'
  | 'finesse'
  | 'gkRush'
  | 'pause';

export interface KeyboardBindings {
  moveUp: string;
  moveDown: string;
  moveLeft: string;
  moveRight: string;
  pass: string;
  shoot: string;
  through: string;
  cross: string;
  sprint: string;
  protect: string;
  switchPlayer: string;
  slideTackle: string;
  dribble: string;
  finesse: string;
  gkRush: string;
  pause: string;
}

export const DEFAULT_KEYBOARD_BINDINGS: KeyboardBindings = {
  moveUp: 'w',
  moveDown: 's',
  moveLeft: 'a',
  moveRight: 'd',
  pass: 'j',
  shoot: 'k',
  through: 'l',
  cross: 'i',
  sprint: 'shift',
  protect: 'e',
  switchPlayer: 'q',
  slideTackle: ' ',
  dribble: 'c',
  finesse: 'r',
  gkRush: 't',
  pause: 'p',
};

export interface GamepadBindings {
  pass: number;
  shoot: number;
  through: number;
  cross: number;
  sprint: number;
  switchPlayer: number;
  slideTackle: number;
  protect: number;
  finesse: number;
  gkRush: number;
  dribble: number;
  pause: number;
  uiConfirm: number;
  uiBack: number;
  uiTabPrev: number;
  uiTabNext: number;
  uiFuncL2: number;
  uiFuncR2: number;
  deadzone: number;
  invertLeftY: boolean;
  bindingsVersion?: number;
}

export const DEFAULT_GAMEPAD_BINDINGS: GamepadBindings = {
  pass: 0, // ✕ (Cruz) - Passe curto / Pressionar na defesa
  cross: 1, // ○ (Bolinha) - Cruzamento e Passe alto
  slideTackle: 1, // ○ (Bolinha) - Carrinho na defesa
  shoot: 2, // □ (Quadrado) - Chute / Desarme em pé na defesa
  through: 3, // △ (Triângulo) - Passe em profundidade
  gkRush: 3, // △ (Triângulo) - Saída do goleiro na defesa
  switchPlayer: 4, // L1 - Trocar jogador e Comandos de apoio (1-2 / Lanç. alto)
  finesse: 5, // R1 - Chute colocado / Controle próximo (NUNCA corrida)
  protect: 6, // L2 - Proteger a bola / Domínio fechado
  sprint: 7, // R2 - Correr e Acelerar progressivo
  dribble: 11, // R3 + Analógico Direito - Dribles e movimentos especiais
  pause: 9, // Options / Start
  uiConfirm: 0, // Cruz (✕)
  uiBack: 1, // Bola (○)
  uiTabPrev: 4, // L1
  uiTabNext: 5, // R1
  uiFuncL2: 6, // L2
  uiFuncR2: 7, // R2
  deadzone: 0.18,
  invertLeftY: false,
  bindingsVersion: 4,
};

export interface GameSettings {
  musicEnabled: boolean;
  musicVolume: number; // 0..1
  sfxEnabled: boolean;
  sfxVolume: number; // 0..1
  crowdVolume: number; // 0..1
  narrationVolume: number; // 0..1
  graphicsQuality: GraphicsQuality;
  matchCamera: MatchCameraMode;
  matchDifficulty: MatchDifficulty;
  defaultMatchMode: DefaultMatchMode;
  matchDurationMinutes: 3 | 5 | 8;
  showControlHints: boolean;
  preferredInput: PreferredInputMode;
  gamepadBindings: GamepadBindings;
  keyboardBindings: KeyboardBindings;
}

export interface SavedCoachPreset {
  id: string;
  coach: CoachProfile;
  staff: StaffMember[];
  savedAt: string;
}

const SETTINGS_KEY = 'fmb_game_settings_v1';
const SAVED_COACHES_KEY = 'fmb_saved_coaches_v1';

export const DEFAULT_GAME_SETTINGS: GameSettings = {
  musicEnabled: true,
  musicVolume: 0.45,
  sfxEnabled: true,
  sfxVolume: 0.7,
  crowdVolume: 0.75,
  narrationVolume: 0.85,
  graphicsQuality: 'alta',
  matchCamera: 'broadcast',
  matchDifficulty: 'normal',
  defaultMatchMode: '3d_playable',
  matchDurationMinutes: 3,
  showControlHints: true,
  preferredInput: 'auto',
  gamepadBindings: { ...DEFAULT_GAMEPAD_BINDINGS },
  keyboardBindings: { ...DEFAULT_KEYBOARD_BINDINGS },
};

export function normalizeMatchDifficulty(raw?: string): MatchDifficulty {
  if (raw === 'facil' || raw === 'normal' || raw === 'dificil' || raw === 'profissional' || raw === 'lenda') {
    return raw;
  }
  if (raw === 'amador') return 'facil';
  if (raw === 'craque') return 'dificil';
  return DEFAULT_GAME_SETTINGS.matchDifficulty;
}

export function formatKeyboardKeyLabel(key: string): string {
  const k = key.toLowerCase();
  if (k === ' ') return 'ESPAÇO';
  if (k === 'shift') return 'SHIFT';
  if (k === 'control') return 'CTRL';
  if (k === 'alt') return 'ALT';
  if (k === 'tab') return 'TAB';
  if (k === 'enter') return 'ENTER';
  if (k === 'arrowup') return 'SETA CIMA';
  if (k === 'arrowdown') return 'SETA BAIXO';
  if (k === 'arrowleft') return 'SETA ESQ.';
  if (k === 'arrowright') return 'SETA DIR.';
  return key.toUpperCase();
}

let cachedGameSettings: GameSettings | null = null;

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (ev) => {
    if (ev.key === SETTINGS_KEY) {
      cachedGameSettings = null;
    }
  });
}

export function loadGameSettings(forceReload = false): GameSettings {
  if (cachedGameSettings && !forceReload) {
    return cachedGameSettings;
  }
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) {
      cachedGameSettings = {
        ...DEFAULT_GAME_SETTINGS,
        gamepadBindings: { ...DEFAULT_GAMEPAD_BINDINGS },
        keyboardBindings: { ...DEFAULT_KEYBOARD_BINDINGS },
      };
      return cachedGameSettings;
    }
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    const parsedBindings = parsed.gamepadBindings;
    const needsPesMigration = !parsedBindings || (parsedBindings.bindingsVersion ?? 1) < 4;
    const migratedBindings: GamepadBindings = needsPesMigration
      ? {
          ...DEFAULT_GAMEPAD_BINDINGS,
          deadzone:
            typeof parsedBindings?.deadzone === 'number'
              ? Math.max(0.08, Math.min(0.45, parsedBindings.deadzone))
              : DEFAULT_GAMEPAD_BINDINGS.deadzone,
          invertLeftY: Boolean(parsedBindings?.invertLeftY),
          bindingsVersion: 4,
        }
      : {
          ...DEFAULT_GAMEPAD_BINDINGS,
          ...parsedBindings,
          deadzone:
            typeof parsedBindings?.deadzone === 'number'
              ? Math.max(0.08, Math.min(0.45, parsedBindings.deadzone))
              : DEFAULT_GAMEPAD_BINDINGS.deadzone,
          bindingsVersion: 4,
        };
    const migratedKeyboard: KeyboardBindings = {
      ...DEFAULT_KEYBOARD_BINDINGS,
      ...(parsed.keyboardBindings || {}),
    };
    const preferredInput: PreferredInputMode =
      parsed.preferredInput === 'gamepad' || parsed.preferredInput === 'keyboard'
        ? parsed.preferredInput
        : 'auto';
    cachedGameSettings = {
      ...DEFAULT_GAME_SETTINGS,
      ...parsed,
      preferredInput,
      matchDifficulty: normalizeMatchDifficulty(parsed.matchDifficulty),
      musicVolume:
        typeof parsed.musicVolume === 'number'
          ? Math.max(0, Math.min(1, parsed.musicVolume))
          : DEFAULT_GAME_SETTINGS.musicVolume,
      sfxVolume:
        typeof parsed.sfxVolume === 'number'
          ? Math.max(0, Math.min(1, parsed.sfxVolume))
          : DEFAULT_GAME_SETTINGS.sfxVolume,
      crowdVolume:
        typeof parsed.crowdVolume === 'number'
          ? Math.max(0, Math.min(1, parsed.crowdVolume))
          : DEFAULT_GAME_SETTINGS.crowdVolume,
      narrationVolume:
        typeof parsed.narrationVolume === 'number'
          ? Math.max(0, Math.min(1, parsed.narrationVolume))
          : DEFAULT_GAME_SETTINGS.narrationVolume,
      gamepadBindings: migratedBindings,
      keyboardBindings: migratedKeyboard,
    };
    return cachedGameSettings;
  } catch {
    cachedGameSettings = {
      ...DEFAULT_GAME_SETTINGS,
      gamepadBindings: { ...DEFAULT_GAMEPAD_BINDINGS },
      keyboardBindings: { ...DEFAULT_KEYBOARD_BINDINGS },
    };
    return cachedGameSettings;
  }
}

export function saveGameSettings(next: GameSettings): void {
  cachedGameSettings = {
    ...next,
    gamepadBindings: { ...next.gamepadBindings },
    keyboardBindings: { ...next.keyboardBindings },
  };
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(cachedGameSettings));
  } catch {
    // Ignore storage quota errors
  }
}

export function formatGamepadButtonLabel(index: number): string {
  const map: Record<number, string> = {
    0: 'Botão 0 (A / ✕)',
    1: 'Botão 1 (B / ○)',
    2: 'Botão 2 (X / □)',
    3: 'Botão 3 (Y / △)',
    4: 'Botão 4 (LB / L1)',
    5: 'Botão 5 (RB / R1)',
    6: 'Botão 6 (LT / L2)',
    7: 'Botão 7 (RT / R2)',
    8: 'Botão 8 (Back / Share)',
    9: 'Botão 9 (Start / Options)',
    10: 'Botão 10 (L3)',
    11: 'Botão 11 (R3)',
    12: 'D-Pad Cima',
    13: 'D-Pad Baixo',
    14: 'D-Pad Esquerda',
    15: 'D-Pad Direita',
    16: 'Botão Home / Guide',
  };
  return map[index] || `Botão ${index}`;
}

export function listSavedCoachPresets(): SavedCoachPreset[] {
  try {
    const raw = localStorage.getItem(SAVED_COACHES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SavedCoachPreset[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function upsertSavedCoachPreset(coach: CoachProfile, staff: StaffMember[]): SavedCoachPreset[] {
  const existing = listSavedCoachPresets();
  const entry: SavedCoachPreset = {
    id: coach.id,
    coach,
    staff,
    savedAt: new Date().toISOString(),
  };
  const next = [entry, ...existing.filter((item) => item.id !== coach.id)].slice(0, 20);
  try {
    localStorage.setItem(SAVED_COACHES_KEY, JSON.stringify(next));
  } catch {
    // Ignore
  }
  return next;
}

export function deleteSavedCoachPreset(id: string): SavedCoachPreset[] {
  const next = listSavedCoachPresets().filter((item) => item.id !== id);
  try {
    localStorage.setItem(SAVED_COACHES_KEY, JSON.stringify(next));
  } catch {
    // Ignore
  }
  return next;
}
