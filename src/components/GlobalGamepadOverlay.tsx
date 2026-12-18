import React, { useEffect, useRef, useState } from 'react';
import { Check, Delete, Gamepad2, X } from 'lucide-react';
import {
  getConnectedGamepads,
  isGamepadButtonPressed,
  isGamepadCapturing,
  isGamepadStartPressed,
  isMatchGameplayActive,
  readGamepadAxes,
  readRightStickAxes,
} from '../utils/gamepadInput';
import { loadGameSettings } from '../utils/gameSettings';
import {
  collectFocusables,
  cycleTabGroup,
  findSpatialCandidate,
  getActiveScopeRoot,
  isElementVisibleAndInteractive,
  scrollNearestContainer,
  stepRangeInput,
  triggerReactInputValue,
  triggerReactSelectValue,
} from '../utils/gamepadNavigator';
import { soundEngine } from '../utils/soundEngine';

interface KeyboardModalState {
  target: HTMLInputElement | HTMLTextAreaElement;
  label: string;
  value: string;
  isNumeric: boolean;
}

interface SelectModalState {
  target: HTMLSelectElement;
  label: string;
  selectedValue: string;
  options: { value: string; label: string; disabled: boolean }[];
}

interface DateModalState {
  target: HTMLInputElement;
  label: string;
  year: number;
  month: number;
  day: number;
}

const KEY_ROWS_LOWER = [
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', 'ç'],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm', '-', '.', '/'],
];

const KEY_ROWS_UPPER = [
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'Ç'],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M', 'Ã', 'É', 'Ó'],
];

export const GlobalGamepadOverlay: React.FC = () => {
  const [padLabel, setPadLabel] = useState<string | null>(null);
  const [kbModal, setKbModal] = useState<KeyboardModalState | null>(null);
  const [kbCaps, setKbCaps] = useState(true);
  const [selectModal, setSelectModal] = useState<SelectModalState | null>(null);
  const [dateModal, setDateModal] = useState<DateModalState | null>(null);

  const focusedElRef = useRef<HTMLElement | null>(null);
  const kbModalRef = useRef<KeyboardModalState | null>(null);
  const selectModalRef = useRef<SelectModalState | null>(null);
  const dateModalRef = useRef<DateModalState | null>(null);
  kbModalRef.current = kbModal;
  selectModalRef.current = selectModal;
  dateModalRef.current = dateModal;

  const setFocusedElement = (next: HTMLElement | null) => {
    if (focusedElRef.current && focusedElRef.current !== next) {
      focusedElRef.current.removeAttribute('data-gp-focus');
    }
    focusedElRef.current = next;
    if (next && next.isConnected) {
      next.setAttribute('data-gp-focus', 'true');
      next.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      // Sync hover preview on MainMenu / CoinToss cards cleanly
      next.dispatchEvent(new CustomEvent('gpfocus', { bubbles: true }));
    }
  };

  useEffect(() => {
    let rafId = 0;
    let idleTimer = 0;
    let disposed = false;
    let lastNavAt = 0;
    let dirHoldStartAt = 0;
    let isRepeating = false;
    let prevBtns: boolean[] = [];
    let prevStart = false;
    let prevAxisX = 0;
    let prevAxisY = 0;
    let connectedFlag = false;

    const clearFocus = () => {
      if (focusedElRef.current) {
        focusedElRef.current.removeAttribute('data-gp-focus');
        focusedElRef.current = null;
      }
    };

    const stopRaf = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const scheduleIdleCheck = () => {
      window.clearTimeout(idleTimer);
      if (disposed) return;
      idleTimer = window.setTimeout(() => {
        if (disposed) return;
        if (!document.hidden && getConnectedGamepads().length > 0) {
          startActiveLoop();
        } else {
          scheduleIdleCheck();
        }
      }, 900);
    };

    const startActiveLoop = () => {
      window.clearTimeout(idleTimer);
      if (disposed || rafId) return;
      rafId = requestAnimationFrame(tick);
    };

    const tick = () => {
      rafId = 0;
      if (disposed) return;
      if (document.hidden) {
        scheduleIdleCheck();
        return;
      }

      const pads = getConnectedGamepads();
      const pad = pads[0] || null;

      if (!pad) {
        if (connectedFlag) {
          connectedFlag = false;
          document.body.classList.remove('gamepad-active');
          clearFocus();
          setPadLabel(null);
        }
        prevBtns = [];
        prevStart = false;
        scheduleIdleCheck();
        return;
      }

      if (!connectedFlag) {
        connectedFlag = true;
        document.body.classList.add('gamepad-active');
        setPadLabel(pad.id);
      }

      // Yield completely if user is currently remapping a button or playing live 3D match
      if (isGamepadCapturing() || isMatchGameplayActive()) {
        clearFocus();
        prevBtns = pad.buttons.map((_, i) => isGamepadButtonPressed(pad, i));
        const settings = loadGameSettings();
        prevStart = isGamepadStartPressed(pad, settings.gamepadBindings);
        rafId = requestAnimationFrame(tick);
        return;
      }

      const settings = loadGameSettings();
      const b = settings.gamepadBindings;
      const scopeRoot = getActiveScopeRoot();

      // Yield to custom local handlers (e.g. CoinToss / PrePresentation) unless our own global modal is open
      const customOwner = scopeRoot.closest('[data-gp-custom]') || scopeRoot.querySelector('[data-gp-custom="active"]');
      if (customOwner && !kbModalRef.current && !selectModalRef.current && !dateModalRef.current) {
        prevBtns = pad.buttons.map((_, i) => isGamepadButtonPressed(pad, i));
        prevStart = isGamepadStartPressed(pad, b);
        rafId = requestAnimationFrame(tick);
        return;
      }

      const isDown = (idx: number) => isGamepadButtonPressed(pad, idx);
      const edge = (idx: number) => isDown(idx) && !prevBtns[idx];
      const startDown = isGamepadStartPressed(pad, b);
      const startEdge = startDown && !prevStart;

      const axes = readGamepadAxes(pad, b.deadzone || 0.22, b.invertLeftY);
      const rStick = readRightStickAxes(pad, b.deadzone || 0.22);
      const now = performance.now();

      // Right analog stick smooth scroll
      if (Math.abs(rStick.y) > 0.15) {
        scrollNearestContainer(focusedElRef.current, scopeRoot, rStick.y * 14);
      }

      const dirX = Math.abs(axes.x) > 0.52 ? Math.sign(axes.x) : 0;
      const dirY = Math.abs(axes.y) > 0.52 ? Math.sign(axes.y) : 0;
      const dirChanged = dirX !== prevAxisX || dirY !== prevAxisY;

      if (dirX === 0 && dirY === 0) {
        dirHoldStartAt = 0;
        isRepeating = false;
      } else if (dirChanged) {
        dirHoldStartAt = now;
        isRepeating = false;
      }

      // Auto-focus default or first element immediately when entering a new screen/modal with controller connected
      if (
        !focusedElRef.current ||
        !scopeRoot.contains(focusedElRef.current) ||
        !isElementVisibleAndInteractive(focusedElRef.current)
      ) {
        const initCandidates = collectFocusables(scopeRoot);
        if (initCandidates.length > 0) {
          const defEl =
            initCandidates.find((c) => c.dataset.gpDefault === 'true') || initCandidates[0];
          setFocusedElement(defEl);
        }
      }

      // Directional Navigation (immediate on press, 380ms initial hold delay, 145ms repeat cadence)
      const repeatThreshold = isRepeating ? 145 : 380;
      const canRepeat = !dirChanged && dirHoldStartAt > 0 && now - lastNavAt > repeatThreshold;
      if ((dirX !== 0 || dirY !== 0) && (dirChanged || canRepeat)) {
        if (!dirChanged) isRepeating = true;
        lastNavAt = now;
        const candidates = collectFocusables(scopeRoot);
        const current =
          focusedElRef.current &&
          scopeRoot.contains(focusedElRef.current) &&
          isElementVisibleAndInteractive(focusedElRef.current)
            ? focusedElRef.current
            : null;

        // If focused on a range input and pressing Left/Right, adjust slider directly!
        if (
          current instanceof HTMLInputElement &&
          current.type === 'range' &&
          dirX !== 0 &&
          dirY === 0
        ) {
          stepRangeInput(current, dirX);
        } else {
          const next = findSpatialCandidate(current, dirX, dirY, candidates);
          if (next && next !== current) {
            soundEngine.playMenuHover();
            setFocusedElement(next);
          } else if (!current && candidates.length > 0) {
            setFocusedElement(candidates[0]);
          }
        }
      }
      prevAxisX = dirX;
      prevAxisY = dirY;

      // Ensure an initial highlight exists if user presses any action button
      const ensureFocused = (): HTMLElement | null => {
        if (
          focusedElRef.current &&
          scopeRoot.contains(focusedElRef.current) &&
          isElementVisibleAndInteractive(focusedElRef.current)
        ) {
          return focusedElRef.current;
        }
        const candidates = collectFocusables(scopeRoot);
        if (candidates.length > 0) {
          setFocusedElement(candidates[0]);
          return candidates[0];
        }
        return null;
      };

      // ✕ (Confirm / Click / Open Virtual Keyboard / Open Select Picker)
      if (edge(b.uiConfirm)) {
        const target = ensureFocused();
        if (target) {
          if (target instanceof HTMLSelectElement) {
            soundEngine.playTabSwitch();
            const labelEl = target.id
              ? document.querySelector<HTMLLabelElement>(`label[for="${target.id}"]`)
              : null;
            setSelectModal({
              target,
              label: target.getAttribute('aria-label') || labelEl?.textContent?.trim() || 'Selecionar Opção',
              selectedValue: target.value,
              options: Array.from(target.options).map((o) => ({
                value: o.value,
                label: o.textContent || o.value,
                disabled: o.disabled,
              })),
            });
          } else if (
            target instanceof HTMLTextAreaElement ||
            (target instanceof HTMLInputElement &&
              ['text', 'search', 'email', 'url', 'tel', 'number'].includes(target.type || 'text'))
          ) {
            soundEngine.playTabSwitch();
            const labelEl = target.id
              ? document.querySelector<HTMLLabelElement>(`label[for="${target.id}"]`)
              : null;
            setKbCaps(target.value.length === 0);
            setKbModal({
              target,
              label:
                target.getAttribute('aria-label') ||
                labelEl?.textContent?.trim() ||
                target.placeholder ||
                'Digitar Texto',
              value: target.value,
              isNumeric: target instanceof HTMLInputElement && target.type === 'number',
            });
          } else if (target instanceof HTMLInputElement && target.type === 'date') {
            soundEngine.playTabSwitch();
            const labelEl = target.id
              ? document.querySelector<HTMLLabelElement>(`label[for="${target.id}"]`)
              : null;
            const parts = (target.value || '1990-01-01').split('-').map((n) => parseInt(n, 10));
            setDateModal({
              target,
              label: target.getAttribute('aria-label') || labelEl?.textContent?.trim() || 'Selecionar Data',
              year: Number.isFinite(parts[0]) ? parts[0] : 1990,
              month: Number.isFinite(parts[1]) ? Math.max(1, Math.min(12, parts[1])) : 1,
              day: Number.isFinite(parts[2]) ? Math.max(1, Math.min(31, parts[2])) : 1,
            });
          } else {
            soundEngine.playMenuConfirm();
            target.focus();
            target.click();
          }
        }
      }

      // ○ (Back / Cancel / Close Modal)
      if (edge(b.uiBack)) {
        if (kbModalRef.current) {
          const prevTarget = kbModalRef.current.target;
          soundEngine.playMenuBack();
          setKbModal(null);
          requestAnimationFrame(() => setFocusedElement(prevTarget));
        } else if (selectModalRef.current) {
          const prevTarget = selectModalRef.current.target;
          soundEngine.playMenuBack();
          setSelectModal(null);
          requestAnimationFrame(() => setFocusedElement(prevTarget));
        } else if (dateModalRef.current) {
          const prevTarget = dateModalRef.current.target;
          soundEngine.playMenuBack();
          setDateModal(null);
          requestAnimationFrame(() => setFocusedElement(prevTarget));
        } else {
          const backBtn = scopeRoot.querySelector<HTMLElement>(
            '[data-gp-back="true"], button[aria-label="Fechar"]'
          );
          if (backBtn && isElementVisibleAndInteractive(backBtn)) {
            soundEngine.playMenuBack();
            backBtn.click();
          } else {
            // Heuristic: find button labeled Fechar / Voltar / Cancelar / aria-label fechar in scope
            const fallbackBack = collectFocusables(scopeRoot).find((el) => {
              const txt = (el.textContent || '').trim().toLowerCase();
              const aria = (el.getAttribute('aria-label') || '').trim().toLowerCase();
              return (
                txt === 'fechar' ||
                txt === 'voltar' ||
                txt === 'cancelar' ||
                txt === 'sair' ||
                txt === '×' ||
                aria.includes('fechar') ||
                aria.includes('voltar') ||
                aria.includes('cancelar')
              );
            });
            if (fallbackBack) {
              soundEngine.playMenuBack();
              fallbackBack.click();
            } else {
              window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
            }
          }
        }
      }

      // L1 / R1 (Switch Tabs / Previous-Next Section)
      if (!kbModalRef.current && !selectModalRef.current && !dateModalRef.current) {
        if (edge(b.uiTabPrev)) {
          if (!cycleTabGroup(scopeRoot, focusedElRef.current, -1)) {
            const l1El = scopeRoot.querySelector<HTMLElement>('[data-gp-l1="true"]');
            if (l1El && isElementVisibleAndInteractive(l1El)) {
              soundEngine.playTabSwitch();
              l1El.click();
            }
          }
        }
        if (edge(b.uiTabNext)) {
          if (!cycleTabGroup(scopeRoot, focusedElRef.current, 1)) {
            const r1El = scopeRoot.querySelector<HTMLElement>('[data-gp-r1="true"]');
            if (r1El && isElementVisibleAndInteractive(r1El)) {
              soundEngine.playTabSwitch();
              r1El.click();
            }
          }
        }
      }

      // L2 / R2 (Additional Contextual Functions)
      if (edge(b.uiFuncL2)) {
        if (kbModalRef.current) {
          setKbCaps((c) => !c);
          soundEngine.playTabSwitch();
        } else if (!selectModalRef.current && !dateModalRef.current) {
          const l2El = scopeRoot.querySelector<HTMLElement>('[data-gp-l2="true"]');
          if (l2El && isElementVisibleAndInteractive(l2El)) {
            soundEngine.playTabSwitch();
            l2El.click();
          }
        }
      }
      if (edge(b.uiFuncR2)) {
        if (kbModalRef.current) {
          setKbModal((prev) => (prev ? { ...prev, value: prev.value + ' ' } : prev));
          soundEngine.playMenuHover();
        } else if (!selectModalRef.current && !dateModalRef.current) {
          const r2El = scopeRoot.querySelector<HTMLElement>('[data-gp-r2="true"]');
          if (r2El && isElementVisibleAndInteractive(r2El)) {
            soundEngine.playTabSwitch();
            r2El.click();
          }
        }
      }

      // Start / Options (Confirm Virtual Keyboard or Date Picker or trigger Primary Screen Action [data-gp-start])
      if (startEdge) {
        if (kbModalRef.current) {
          const km = kbModalRef.current;
          triggerReactInputValue(km.target, km.value);
          soundEngine.playMenuConfirm();
          setKbModal(null);
          requestAnimationFrame(() => setFocusedElement(km.target));
        } else if (dateModalRef.current) {
          const dm = dateModalRef.current;
          const formatted = `${String(dm.year).padStart(4, '0')}-${String(dm.month).padStart(2, '0')}-${String(dm.day).padStart(2, '0')}`;
          triggerReactInputValue(dm.target, formatted);
          soundEngine.playMenuConfirm();
          setDateModal(null);
          requestAnimationFrame(() => setFocusedElement(dm.target));
        } else if (!selectModalRef.current) {
          const startEl = scopeRoot.querySelector<HTMLElement>('[data-gp-start="true"]');
          if (startEl && isElementVisibleAndInteractive(startEl)) {
            soundEngine.playMenuConfirm();
            startEl.click();
          }
        }
      }

      // □ / △ convenience shortcuts inside Virtual Keyboard
      if (kbModalRef.current) {
        if (edge(2)) {
          // Square = Backspace
          soundEngine.playMenuBack();
          setKbModal((prev) => (prev ? { ...prev, value: prev.value.slice(0, -1) } : prev));
        } else if (edge(3)) {
          // Triangle = Space
          soundEngine.playMenuHover();
          setKbModal((prev) => (prev ? { ...prev, value: prev.value + ' ' } : prev));
        }
      }

      prevBtns = pad.buttons.map((_, i) => isDown(i));
      prevStart = startDown;
      rafId = requestAnimationFrame(tick);
    };

    const onPadConnected = () => {
      startActiveLoop();
    };
    const onVisibility = () => {
      if (!document.hidden && getConnectedGamepads().length > 0) {
        startActiveLoop();
      }
    };
    window.addEventListener('gamepadconnected', onPadConnected);
    document.addEventListener('visibilitychange', onVisibility);

    if (getConnectedGamepads().length > 0) {
      startActiveLoop();
    } else {
      scheduleIdleCheck();
    }

    return () => {
      disposed = true;
      stopRaf();
      window.clearTimeout(idleTimer);
      window.removeEventListener('gamepadconnected', onPadConnected);
      document.removeEventListener('visibilitychange', onVisibility);
      document.body.classList.remove('gamepad-active');
      clearFocus();
    };
  }, []);

  if (!kbModal && !selectModal && !dateModal) {
    return padLabel ? (
      <div className="pointer-events-none fixed bottom-2.5 left-3 z-[85] hidden sm:flex items-center gap-1.5 rounded-sm border border-white/15 bg-black/85 px-2.5 py-1 text-[10px] font-semibold text-slate-200 shadow-lg">
        <Gamepad2 className="h-3 w-3 club-text-accent" />
        <span>✕ Confirmar</span>
        <span className="text-slate-500">·</span>
        <span>○ Voltar</span>
        <span className="text-slate-500">·</span>
        <span>L1/R1 Abas</span>
        <span className="text-slate-500">·</span>
        <span>Start Avançar</span>
      </div>
    ) : null;
  }

  return (
    <>
      {/* On-Screen Console Virtual Keyboard for Text/Number Inputs */}
      {kbModal && (
        <div
          data-gp-overlay="true"
          className="fixed inset-0 z-[95] flex items-center justify-center bg-black/85 p-4"
        >
          <div className="ps2-panel ps2-screen-enter w-full max-w-xl rounded-xl overflow-hidden">
            <div className="ps2-plate flex items-center justify-between px-5 py-3">
              <div className="flex items-center gap-2">
                <Gamepad2 className="h-4 w-4 club-text-accent" />
                <span className="font-display text-lg font-bold uppercase text-white">
                  Teclado Virtual · {kbModal.label}
                </span>
              </div>
              <button
                type="button"
                data-gp-back="true"
                onClick={() => setKbModal(null)}
                className="rounded border border-slate-600 bg-slate-900 px-2.5 py-1 text-xs font-semibold text-slate-200 hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-3.5 w-3.5 inline mr-1" />
                Cancelar (○)
              </button>
            </div>

            <div className="p-4 space-y-3">
              <div className="rounded-lg border club-border-accent club-workspace-bg px-3.5 py-2.5 font-mono text-base font-bold text-white min-h-[42px] flex items-center justify-between">
                <span className="truncate">{kbModal.value || <span className="text-slate-500">Vazio...</span>}</span>
                <span className="text-[10px] text-slate-400 ml-2 shrink-0">□ Apagar · △ Espaço · Start Concluir</span>
              </div>

              <div className="space-y-1.5">
                {(kbCaps ? KEY_ROWS_UPPER : KEY_ROWS_LOWER).map((row, rIdx) => (
                  <div key={rIdx} className="grid grid-cols-10 gap-1.5">
                    {row.map((ch) => (
                      <button
                        key={ch}
                        type="button"
                        data-gp-default={rIdx === 1 && ch.toUpperCase() === 'Q' ? 'true' : undefined}
                        onClick={() => {
                          if (kbModal.isNumeric && !/[0-9.-]/.test(ch)) return;
                          soundEngine.playMenuHover();
                          setKbModal((prev) => (prev ? { ...prev, value: prev.value + ch } : prev));
                        }}
                        className="rounded-md border border-slate-700 club-card py-2 text-sm font-bold text-white hover:brightness-125 cursor-pointer"
                      >
                        {ch}
                      </button>
                    ))}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-4 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playTabSwitch();
                    setKbCaps((c) => !c);
                  }}
                  className="rounded-lg border border-slate-700 club-card-header py-2 text-xs font-bold text-slate-200 cursor-pointer"
                >
                  {kbCaps ? 'Minúsculas (L2)' : 'Maiúsculas (L2)'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playMenuHover();
                    setKbModal((prev) => (prev ? { ...prev, value: prev.value + ' ' } : prev));
                  }}
                  className="rounded-lg border border-slate-700 club-card-header py-2 text-xs font-bold text-slate-200 cursor-pointer"
                >
                  Espaço (△)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playMenuBack();
                    setKbModal((prev) => (prev ? { ...prev, value: prev.value.slice(0, -1) } : prev));
                  }}
                  className="inline-flex items-center justify-center gap-1 rounded-lg border border-rose-500/40 bg-rose-950/40 py-2 text-xs font-bold text-rose-200 cursor-pointer"
                >
                  <Delete className="h-3.5 w-3.5" />
                  Apagar (□)
                </button>
                <button
                  type="button"
                  data-gp-start="true"
                  onClick={() => {
                    const prevTarget = kbModal.target;
                    triggerReactInputValue(prevTarget, kbModal.value);
                    soundEngine.playMenuConfirm();
                    setKbModal(null);
                    requestAnimationFrame(() => setFocusedElement(prevTarget));
                  }}
                  className="ps2-action-primary inline-flex items-center justify-center gap-1 rounded-lg py-2 text-xs font-bold text-white cursor-pointer"
                >
                  <Check className="h-3.5 w-3.5" />
                  Concluir (Start)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* On-Screen Console Selector Modal for Native <select> Dropdowns */}
      {selectModal && (
        <div
          data-gp-overlay="true"
          className="fixed inset-0 z-[95] flex items-center justify-center bg-black/85 p-4"
        >
          <div className="ps2-panel ps2-screen-enter w-full max-w-md rounded-xl overflow-hidden flex flex-col max-h-[82vh]">
            <div className="ps2-plate flex items-center justify-between px-5 py-3">
              <div className="flex items-center gap-2 min-w-0">
                <Gamepad2 className="h-4 w-4 club-text-accent shrink-0" />
                <span className="font-display text-lg font-bold uppercase text-white truncate">
                  {selectModal.label}
                </span>
              </div>
              <button
                type="button"
                data-gp-back="true"
                onClick={() => setSelectModal(null)}
                className="rounded border border-slate-600 bg-slate-900 px-2.5 py-1 text-xs font-semibold text-slate-200 hover:bg-slate-800 cursor-pointer"
              >
                Fechar (○)
              </button>
            </div>

            <div className="p-3 overflow-y-auto space-y-1.5 flex-1">
              {selectModal.options.map((opt) => {
                const isSelected = opt.value === selectModal.selectedValue;
                return (
                  <button
                    key={`${opt.value}_${opt.label}`}
                    type="button"
                    disabled={opt.disabled}
                    data-gp-default={isSelected ? 'true' : undefined}
                    onClick={() => {
                      const prevTarget = selectModal.target;
                      triggerReactSelectValue(prevTarget, opt.value);
                      soundEngine.playMenuConfirm();
                      setSelectModal(null);
                      requestAnimationFrame(() => setFocusedElement(prevTarget));
                    }}
                    className={`w-full flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-left text-xs font-semibold cursor-pointer disabled:opacity-40 ${
                      isSelected
                        ? 'club-pill-active font-bold'
                        : 'border-white/10 club-card text-slate-200 hover:brightness-110'
                    }`}
                  >
                    <span className="truncate">{opt.label}</span>
                    {isSelected && <Check className="h-3.5 w-3.5 shrink-0 ml-2" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* On-Screen Console Date Picker Modal for <input type="date"> */}
      {dateModal && (
        <div
          data-gp-overlay="true"
          className="fixed inset-0 z-[95] flex items-center justify-center bg-black/85 p-4"
        >
          <div className="ps2-panel ps2-screen-enter w-full max-w-md rounded-xl overflow-hidden">
            <div className="ps2-plate flex items-center justify-between px-5 py-3">
              <div className="flex items-center gap-2 min-w-0">
                <Gamepad2 className="h-4 w-4 club-text-accent shrink-0" />
                <span className="font-display text-lg font-bold uppercase text-white truncate">
                  Data · {dateModal.label}
                </span>
              </div>
              <button
                type="button"
                data-gp-back="true"
                onClick={() => setDateModal(null)}
                className="rounded border border-slate-600 bg-slate-900 px-2.5 py-1 text-xs font-semibold text-slate-200 hover:bg-slate-800 cursor-pointer"
              >
                Fechar (○)
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="grid grid-cols-3 gap-3 text-center">
                {[
                  {
                    key: 'day',
                    title: 'Dia',
                    value: String(dateModal.day).padStart(2, '0'),
                    inc: () =>
                      setDateModal((d) =>
                        d ? { ...d, day: d.day >= 28 && d.month === 2 ? 1 : d.day >= 31 ? 1 : d.day + 1 } : d
                      ),
                    dec: () =>
                      setDateModal((d) =>
                        d ? { ...d, day: d.day <= 1 ? (d.month === 2 ? 28 : 31) : d.day - 1 } : d
                      ),
                  },
                  {
                    key: 'month',
                    title: 'Mês',
                    value: String(dateModal.month).padStart(2, '0'),
                    inc: () =>
                      setDateModal((d) => (d ? { ...d, month: d.month >= 12 ? 1 : d.month + 1 } : d)),
                    dec: () =>
                      setDateModal((d) => (d ? { ...d, month: d.month <= 1 ? 12 : d.month - 1 } : d)),
                  },
                  {
                    key: 'year',
                    title: 'Ano',
                    value: String(dateModal.year),
                    inc: () =>
                      setDateModal((d) => (d ? { ...d, year: Math.min(2010, d.year + 1) } : d)),
                    dec: () =>
                      setDateModal((d) => (d ? { ...d, year: Math.max(1940, d.year - 1) } : d)),
                  },
                ].map((col) => (
                  <div key={col.key} className="ps2-panel-dark rounded-lg p-3 space-y-2">
                    <p className="text-[11px] font-bold uppercase text-slate-400">{col.title}</p>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playMenuHover();
                        col.inc();
                      }}
                      className="w-full rounded border border-slate-700 club-card py-1.5 text-sm font-bold text-white cursor-pointer"
                    >
                      +
                    </button>
                    <p className="font-mono text-2xl font-extrabold club-text-accent tabular-nums">
                      {col.value}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playMenuHover();
                        col.dec();
                      }}
                      className="w-full rounded border border-slate-700 club-card py-1.5 text-sm font-bold text-white cursor-pointer"
                    >
                      -
                    </button>
                  </div>
                ))}
              </div>

              <button
                type="button"
                data-gp-default="true"
                data-gp-start="true"
                onClick={() => {
                  const formatted = `${String(dateModal.year).padStart(4, '0')}-${String(dateModal.month).padStart(2, '0')}-${String(dateModal.day).padStart(2, '0')}`;
                  triggerReactInputValue(dateModal.target, formatted);
                  soundEngine.playMenuConfirm();
                  setDateModal(null);
                }}
                className="ps2-action-primary w-full inline-flex items-center justify-center gap-2 rounded-lg py-2.5 text-xs font-bold uppercase tracking-wider text-white cursor-pointer"
              >
                <Check className="h-4 w-4" />
                Confirmar Data (Start)
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
