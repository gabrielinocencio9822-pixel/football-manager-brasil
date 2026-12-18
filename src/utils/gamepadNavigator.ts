import { soundEngine } from './soundEngine';

const FOCUSABLE_SELECTOR = [
  'button:not(:disabled)',
  'a[href]',
  'input:not([type="hidden"]):not(:disabled)',
  'select:not(:disabled)',
  'textarea:not(:disabled)',
  '[tabindex]:not([tabindex="-1"])',
  '[data-gp-item="true"]',
].join(', ');

export function isElementVisibleAndInteractive(el: HTMLElement): boolean {
  if (!el.isConnected) return false;
  if (el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true') return false;
  if (el.getAttribute('aria-hidden') === 'true') return false;
  if (el.dataset.gpSkip === 'true') return false;

  const style = window.getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden' || style.pointerEvents === 'none') {
    return false;
  }
  if (parseFloat(style.opacity || '1') < 0.05) return false;

  const rect = el.getBoundingClientRect();
  if (rect.width < 6 || rect.height < 6) return false;

  // Exclude completely off-screen fixed/clipped elements outside viewport unless inside scrollable container
  if (rect.bottom < -2000 || rect.top > window.innerHeight + 2000) return false;

  return true;
}

export function getActiveScopeRoot(): HTMLElement {
  // Priority 1: Dedicated global gamepad overlays (Virtual Keyboard / Select Picker)
  const gpOverlay = document.querySelector<HTMLElement>('[data-gp-overlay="true"]');
  if (gpOverlay && isElementVisibleAndInteractive(gpOverlay)) {
    return gpOverlay;
  }

  // Priority 2: Topmost modal dialog / fixed inset overlay
  const fixedOverlays = Array.from(
    document.querySelectorAll<HTMLElement>('.fixed.inset-0, [role="dialog"], [aria-modal="true"]')
  ).filter((el) => {
    if (!el.isConnected) return false;
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || style.pointerEvents === 'none') {
      return false;
    }
    const rect = el.getBoundingClientRect();
    return rect.width > 40 && rect.height > 40;
  });

  if (fixedOverlays.length > 0) {
    // Pick highest z-index (tie-breaker: deepest/last in DOM)
    let best = fixedOverlays[fixedOverlays.length - 1];
    let bestZ = -Infinity;
    for (let i = 0; i < fixedOverlays.length; i++) {
      const el = fixedOverlays[i];
      const zStr = window.getComputedStyle(el).zIndex;
      const z = zStr === 'auto' ? 0 : parseInt(zStr, 10) || 0;
      if (z >= bestZ) {
        bestZ = z;
        best = el;
      }
    }
    return best;
  }

  return document.body;
}

export function collectFocusables(scopeRoot: HTMLElement): HTMLElement[] {
  const raw = Array.from(scopeRoot.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
  return raw.filter((el) => isElementVisibleAndInteractive(el));
}

export function findSpatialCandidate(
  current: HTMLElement | null,
  dirX: number,
  dirY: number,
  candidates: HTMLElement[]
): HTMLElement | null {
  if (candidates.length === 0) return null;
  if (!current || !candidates.includes(current)) {
    const preferred = candidates.find((c) => c.dataset.gpDefault === 'true' || c.getAttribute('data-active') === 'true');
    return preferred || candidates[0];
  }

  const cRect = current.getBoundingClientRect();
  const cx = cRect.left + cRect.width / 2;
  const cy = cRect.top + cRect.height / 2;

  const len = Math.hypot(dirX, dirY) || 1;
  const nx = dirX / len;
  const ny = dirY / len;

  let best: HTMLElement | null = null;
  let bestScore = Infinity;

  // Two-pass: strict directional cone first, then wide half-plane fallback
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < candidates.length; i++) {
      const el = candidates[i];
      if (el === current) continue;
      const r = el.getBoundingClientRect();
      const ex = r.left + r.width / 2;
      const ey = r.top + r.height / 2;
      const dxCenter = ex - cx;
      const dyCenter = ey - cy;
      const along = dxCenter * nx + dyCenter * ny;
      if (along <= 4) continue;

      const horizMove = Math.abs(nx) >= Math.abs(ny);
      // Measure perpendicular offset to nearest point within candidate's span (prevents skipping full-width inputs)
      const clampedX = Math.max(r.left, Math.min(r.right, cx));
      const clampedY = Math.max(r.top, Math.min(r.bottom, cy));
      const dx = clampedX - cx;
      const dy = clampedY - cy;
      const perp = Math.abs(-dy * nx + dx * ny);
      const alongSpan = Math.max(4, Math.abs(horizMove ? clampedX - cx : clampedY - cy));
      const dist = Math.hypot(horizMove ? alongSpan : dx, horizMove ? dy : alongSpan);

      if (pass === 0) {
        const overlapsOrtho = horizMove
          ? Math.min(cRect.bottom, r.bottom) - Math.max(cRect.top, r.top) > -14
          : Math.min(cRect.right, r.right) - Math.max(cRect.left, r.left) > -14;
        if (!overlapsOrtho && perp > along * 1.45) continue;
      }

      const orthoPenalty = perp * (pass === 0 ? 2.6 : 3.4);
      const centerTieBreak = Math.hypot(dxCenter, dyCenter) * 0.04;
      const score = dist + orthoPenalty + centerTieBreak;
      if (score < bestScore) {
        bestScore = score;
        best = el;
      }
    }
    if (best) return best;
  }

  return null;
}

export function triggerReactInputValue(
  input: HTMLInputElement | HTMLTextAreaElement,
  nextValue: string
): void {
  const proto =
    input instanceof HTMLTextAreaElement
      ? HTMLTextAreaElement.prototype
      : HTMLInputElement.prototype;
  const descriptor = Object.getOwnPropertyDescriptor(proto, 'value');
  if (descriptor && descriptor.set) {
    descriptor.set.call(input, nextValue);
  } else {
    input.value = nextValue;
  }
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

export function triggerReactSelectValue(select: HTMLSelectElement, nextValue: string): void {
  const descriptor = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
  if (descriptor && descriptor.set) {
    descriptor.set.call(select, nextValue);
  } else {
    select.value = nextValue;
  }
  select.dispatchEvent(new Event('change', { bubbles: true }));
}

export function stepRangeInput(input: HTMLInputElement, deltaSteps: number): boolean {
  const min = parseFloat(input.min || '0');
  const max = parseFloat(input.max || '100');
  const step = parseFloat(input.step || '1') || 1;
  const cur = parseFloat(input.value || String(min));
  const jump = Math.max(step, (max - min) >= 40 ? step * 4 : step);
  const next = Math.max(min, Math.min(max, cur + deltaSteps * jump));
  if (next === cur) return false;
  triggerReactInputValue(input, String(next));
  soundEngine.playMenuHover();
  return true;
}

export function cycleTabGroup(scopeRoot: HTMLElement, focused: HTMLElement | null, dir: -1 | 1): boolean {
  const groups = Array.from(scopeRoot.querySelectorAll<HTMLElement>('[data-gp-tab-group]')).filter(
    (g) => isElementVisibleAndInteractive(g)
  );
  if (groups.length === 0) return false;

  const targetGroup =
    (focused && groups.find((g) => g.contains(focused))) || groups[0];
  const buttons = Array.from(targetGroup.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')).filter(
    (b) => isElementVisibleAndInteractive(b)
  );
  if (buttons.length <= 1) return false;

  let activeIdx = buttons.findIndex(
    (b) =>
      b.dataset.gpTabActive === 'true' ||
      b.getAttribute('aria-selected') === 'true' ||
      b.className.includes('club-pill-active') ||
      b.className.includes('club-btn-primary') ||
      b.className.includes('bg-amber-400')
  );
  if (activeIdx < 0) activeIdx = 0;

  const nextIdx = (activeIdx + dir + buttons.length) % buttons.length;
  buttons[nextIdx].click();
  soundEngine.playTabSwitch();
  return true;
}

export function scrollNearestContainer(el: HTMLElement | null, scopeRoot: HTMLElement, dy: number): void {
  let node: HTMLElement | null = el;
  while (node && node !== document.body) {
    const style = window.getComputedStyle(node);
    const canScroll =
      (style.overflowY === 'auto' || style.overflowY === 'scroll') &&
      node.scrollHeight > node.clientHeight + 8;
    if (canScroll) {
      node.scrollTop += dy;
      return;
    }
    if (node === scopeRoot) break;
    node = node.parentElement;
  }
  const fallbackScroll = scopeRoot.querySelector<HTMLElement>('.overflow-y-auto');
  if (fallbackScroll && fallbackScroll.scrollHeight > fallbackScroll.clientHeight + 8) {
    fallbackScroll.scrollTop += dy;
    return;
  }
  window.scrollBy(0, dy);
}
