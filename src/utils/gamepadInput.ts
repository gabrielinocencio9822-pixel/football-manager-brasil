import { GamepadBindings } from './gameSettings';

export type GamepadBrand = 'playstation' | 'xbox' | 'nintendo' | 'generic';

let _gamepadCapturing = false;
let _matchGameplayActive = false;

export function setGamepadCapturing(active: boolean): void {
  _gamepadCapturing = active;
}

export function isGamepadCapturing(): boolean {
  return _gamepadCapturing;
}

export function setMatchGameplayActive(active: boolean): void {
  _matchGameplayActive = active;
}

export function isMatchGameplayActive(): boolean {
  return _matchGameplayActive;
}

export function detectGamepadBrand(id?: string): GamepadBrand {
  if (!id) return 'generic';
  const lower = id.toLowerCase();
  if (
    lower.includes('054c') ||
    lower.includes('dualshock') ||
    lower.includes('dualsense') ||
    lower.includes('wireless controller') ||
    lower.includes('playstation') ||
    lower.includes('ps4') ||
    lower.includes('ps5')
  ) {
    return 'playstation';
  }
  if (
    lower.includes('045e') ||
    lower.includes('xbox') ||
    lower.includes('xinput') ||
    lower.includes('360')
  ) {
    return 'xbox';
  }
  if (lower.includes('057e') || lower.includes('nintendo') || lower.includes('pro controller')) {
    return 'nintendo';
  }
  return 'generic';
}

export function getConnectedGamepads(): Gamepad[] {
  if (typeof navigator === 'undefined' || !navigator.getGamepads) return [];
  const raw = navigator.getGamepads();
  if (!raw) return [];
  const list: Gamepad[] = [];
  for (let i = 0; i < raw.length; i++) {
    const pad = raw[i];
    if (pad && pad.connected) list.push(pad);
  }
  return list;
}

export function isGamepadButtonPressed(pad: Gamepad, idx: number, threshold = 0.55): boolean {
  const btn = pad.buttons[idx];
  if (!btn) return false;
  return Boolean(btn.pressed || btn.value > threshold);
}

/**
 * Returns analog trigger / pressure value (0..1) for progressive PES controls like R2 acceleration.
 */
export function getGamepadButtonValue(pad: Gamepad, idx: number, deadzone = 0.06): number {
  const btn = pad.buttons[idx];
  if (!btn) return 0;
  const val = typeof btn.value === 'number' && btn.value > 0 ? btn.value : btn.pressed ? 1 : 0;
  if (val <= deadzone) return 0;
  return Math.max(0, Math.min(1, (val - deadzone) / Math.max(0.1, 1 - deadzone)));
}

/**
 * Checks if any Start / Options button is pressed on standard PS4, Xbox, or generic USB pads.
 */
export function isGamepadStartPressed(pad: Gamepad, bindings: GamepadBindings): boolean {
  if (isGamepadButtonPressed(pad, bindings.pause)) return true;
  if (isGamepadButtonPressed(pad, 9)) return true; // Standard Start / PS4 Options
  // Some non-standard generic USB pads expose Start on button 7 or 8
  if (pad.mapping !== 'standard' && (isGamepadButtonPressed(pad, 7) || isGamepadButtonPressed(pad, 8))) {
    return true;
  }
  return false;
}

/**
 * Reads directional input from Left Stick + D-Pad + generic USB POV hat (axes[9]).
 */
export function readGamepadAxes(
  pad: Gamepad,
  deadzone = 0.22,
  invertY = false
): { x: number; y: number } {
  let x = 0;
  let y = 0;

  const ax0 = pad.axes[0] ?? 0;
  const ax1 = pad.axes[1] ?? 0;
  if (Math.abs(ax0) > deadzone) x = ax0;
  if (Math.abs(ax1) > deadzone) y = invertY ? -ax1 : ax1;

  // Standard D-Pad buttons (12..15)
  if (isGamepadButtonPressed(pad, 12)) y = -1;
  if (isGamepadButtonPressed(pad, 13)) y = 1;
  if (isGamepadButtonPressed(pad, 14)) x = -1;
  if (isGamepadButtonPressed(pad, 15)) x = 1;

  // Generic USB controller POV Hat Switch fallback on axes[9]
  if (pad.mapping !== 'standard' && pad.axes.length >= 10 && x === 0 && y === 0) {
    const hat = pad.axes[9];
    if (hat !== undefined && hat >= -1.05 && hat <= 1.05) {
      // Standard USB HID hat encoding: -1=Up, -0.43=Right, 0.14=Down, 0.71=Left, >1.0=Neutral
      if (Math.abs(hat - -1) < 0.18) y = -1;
      else if (Math.abs(hat - -0.71) < 0.16) {
        x = 0.7;
        y = -0.7;
      } else if (Math.abs(hat - -0.43) < 0.16) x = 1;
      else if (Math.abs(hat - -0.14) < 0.16) {
        x = 0.7;
        y = 0.7;
      } else if (Math.abs(hat - 0.14) < 0.16) y = 1;
      else if (Math.abs(hat - 0.43) < 0.16) {
        x = -0.7;
        y = 0.7;
      } else if (Math.abs(hat - 0.71) < 0.16) x = -1;
      else if (Math.abs(hat - 1.0) < 0.15) {
        x = -0.7;
        y = -0.7;
      }
    }
  }

  return {
    x: Math.max(-1, Math.min(1, x)),
    y: Math.max(-1, Math.min(1, y)),
  };
}

/**
 * Reads smooth radially rescaled left-stick + D-Pad movement for PES 360-degree pitch control.
 */
export function readGamepadAnalogMove(
  pad: Gamepad,
  deadzone = 0.18,
  invertY = false
): { x: number; y: number } {
  const raw = readGamepadAxes(pad, 0.04, invertY);
  const mag = Math.hypot(raw.x, raw.y);
  if (mag <= deadzone) return { x: 0, y: 0 };
  const scaledMag = Math.min(1, (mag - deadzone) / Math.max(0.1, 1 - deadzone));
  return {
    x: (raw.x / mag) * scaledMag,
    y: (raw.y / mag) * scaledMag,
  };
}

/**
 * Reads right analog stick axes (axes[2], axes[3]) for PES skill moves & dribbles.
 */
export function readRightStickAxes(
  pad: Gamepad,
  deadzone = 0.22
): { x: number; y: number } {
  const ax2 = pad.axes[2] ?? 0;
  const ax3 = pad.axes[3] ?? 0;
  const x = Math.abs(ax2) > deadzone ? ax2 : 0;
  const y = Math.abs(ax3) > deadzone ? ax3 : 0;
  return {
    x: Math.max(-1, Math.min(1, x)),
    y: Math.max(-1, Math.min(1, y)),
  };
}

export function formatBrandButtonLabel(index: number, brand: GamepadBrand): string {
  if (brand === 'playstation') {
    const psMap: Record<number, string> = {
      0: '✕ (Cruz)',
      1: '○ (Bola)',
      2: '□ (Quadrado)',
      3: '△ (Triângulo)',
      4: 'L1',
      5: 'R1',
      6: 'L2',
      7: 'R2',
      8: 'SHARE',
      9: 'OPTIONS (Start)',
      10: 'L3',
      11: 'R3',
      12: 'D-Pad Cima',
      13: 'D-Pad Baixo',
      14: 'D-Pad Esquerda',
      15: 'D-Pad Direita',
      16: 'Botão PS',
    };
    return psMap[index] || `Botão ${index}`;
  }
  const stdMap: Record<number, string> = {
    0: 'A / ✕',
    1: 'B / ○',
    2: 'X / □',
    3: 'Y / △',
    4: 'LB / L1',
    5: 'RB / R1',
    6: 'LT / L2',
    7: 'RT / R2',
    8: 'Back / Share',
    9: 'START / Options',
    10: 'L3',
    11: 'R3',
    12: 'D-Pad Cima',
    13: 'D-Pad Baixo',
    14: 'D-Pad Esquerda',
    15: 'D-Pad Direita',
  };
  return stdMap[index] || `Botão ${index}`;
}
