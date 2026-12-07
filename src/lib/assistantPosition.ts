export const SPRINTBOT_POSITION_STORAGE_KEY = 'studysprint_sprintbot_position_v1';
export const SPRINTBOT_BUTTON_SIZE = 56;
export const SPRINTBOT_DRAG_THRESHOLD_PX = 6;
export const MOBILE_NAV_BREAKPOINT_PX = 1024;
export const PANEL_SIDE_BREAKPOINT_PX = 640;

export interface Point {
  x: number;
  y: number;
}

export interface ViewportSize {
  width: number;
  height: number;
}

export interface SafeAreaInsets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface StoredAssistantPosition {
  x: number;
  y: number;
  isDefault?: boolean;
  updatedAt?: string;
}

export interface ChatPanelRect {
  left: number;
  top: number;
  width: number;
  height: number;
  hideLauncher: boolean;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const ZERO_INSETS: SafeAreaInsets = { top: 0, right: 0, bottom: 0, left: 0 };

export function clampNumber(value: number, min: number, max: number): number {
  if (max < min) return min;
  return Math.min(Math.max(value, min), max);
}

export function getButtonBounds(
  viewport: ViewportSize,
  insets: SafeAreaInsets = ZERO_INSETS,
  buttonSize: number = SPRINTBOT_BUTTON_SIZE
): { minX: number; maxX: number; minY: number; maxY: number } {
  const isCompactLayout = viewport.width < MOBILE_NAV_BREAKPOINT_PX;
  const sideMargin = 12;
  const topMargin = 12;
  // On mobile/tablet (<1024px), keep clear of the fixed 64px Mobile Bottom Navigation bar.
  const bottomMargin = isCompactLayout ? 78 : 16;

  const minX = sideMargin + Math.max(0, insets.left);
  const maxX = Math.max(minX, viewport.width - buttonSize - sideMargin - Math.max(0, insets.right));

  const minY = topMargin + Math.max(0, insets.top);
  const maxY = Math.max(
    minY,
    viewport.height - buttonSize - bottomMargin - Math.max(0, insets.bottom)
  );

  return { minX, maxX, minY, maxY };
}

export function getDefaultButtonPosition(
  viewport: ViewportSize,
  insets: SafeAreaInsets = ZERO_INSETS,
  buttonSize: number = SPRINTBOT_BUTTON_SIZE
): Point {
  const isDesktop = viewport.width >= MOBILE_NAV_BREAKPOINT_PX;
  const rightOffset = isDesktop ? 24 : 20;
  const bottomOffset = isDesktop ? 24 : 80;

  const rawX = viewport.width - buttonSize - rightOffset - Math.max(0, insets.right);
  const rawY = viewport.height - buttonSize - bottomOffset - Math.max(0, insets.bottom);

  return clampButtonPosition({ x: rawX, y: rawY }, viewport, insets, buttonSize);
}

export function clampButtonPosition(
  pos: Point,
  viewport: ViewportSize,
  insets: SafeAreaInsets = ZERO_INSETS,
  buttonSize: number = SPRINTBOT_BUTTON_SIZE
): Point {
  const bounds = getButtonBounds(viewport, insets, buttonSize);
  return {
    x: Math.round(clampNumber(pos.x, bounds.minX, bounds.maxX)),
    y: Math.round(clampNumber(pos.y, bounds.minY, bounds.maxY)),
  };
}

export function isValidStoredCoordinate(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 10000;
}

export function parseStoredAssistantPosition(raw: string | null): StoredAssistantPosition | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return null;
    }
    const obj = parsed as Record<string, unknown>;
    if (!isValidStoredCoordinate(obj.x) || !isValidStoredCoordinate(obj.y)) {
      return null;
    }
    return {
      x: Math.round(obj.x),
      y: Math.round(obj.y),
      isDefault: obj.isDefault === true,
      updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : undefined,
    };
  } catch {
    return null;
  }
}

export function loadAssistantPosition(
  viewport: ViewportSize,
  insets: SafeAreaInsets = ZERO_INSETS,
  storage?: StorageLike | null
): { point: Point; isDefault: boolean } {
  const targetStorage =
    storage !== undefined
      ? storage
      : typeof window !== 'undefined' && window.localStorage
        ? window.localStorage
        : null;

  const defaultPoint = getDefaultButtonPosition(viewport, insets);
  if (!targetStorage) {
    return { point: defaultPoint, isDefault: true };
  }

  try {
    const parsed = parseStoredAssistantPosition(
      targetStorage.getItem(SPRINTBOT_POSITION_STORAGE_KEY)
    );
    if (!parsed || parsed.isDefault) {
      return { point: defaultPoint, isDefault: true };
    }
    return {
      point: clampButtonPosition({ x: parsed.x, y: parsed.y }, viewport, insets),
      isDefault: false,
    };
  } catch {
    return { point: defaultPoint, isDefault: true };
  }
}

export function saveAssistantPosition(
  pos: Point,
  options: { isDefault?: boolean } = {},
  storage?: StorageLike | null
): boolean {
  const targetStorage =
    storage !== undefined
      ? storage
      : typeof window !== 'undefined' && window.localStorage
        ? window.localStorage
        : null;
  if (!targetStorage) return false;

  try {
    const payload: StoredAssistantPosition = {
      x: Math.round(pos.x),
      y: Math.round(pos.y),
      isDefault: options.isDefault === true,
      updatedAt: new Date().toISOString(),
    };
    targetStorage.setItem(SPRINTBOT_POSITION_STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function hasExceededDragThreshold(
  start: Point,
  current: Point,
  threshold: number = SPRINTBOT_DRAG_THRESHOLD_PX
): boolean {
  return Math.hypot(current.x - start.x, current.y - start.y) >= threshold;
}

export function computeChatPanelPosition(
  buttonPos: Point,
  viewport: ViewportSize,
  insets: SafeAreaInsets = ZERO_INSETS,
  buttonSize: number = SPRINTBOT_BUTTON_SIZE
): ChatPanelRect {
  const safeTop = Math.max(0, insets.top);
  const safeRight = Math.max(0, insets.right);
  const safeBottom = Math.max(0, insets.bottom);
  const safeLeft = Math.max(0, insets.left);

  const isDesktop = viewport.width >= MOBILE_NAV_BREAKPOINT_PX;
  const isNarrowMobile = viewport.width < PANEL_SIDE_BREAKPOINT_PX;
  const margin = isNarrowMobile ? 12 : 16;
  const gap = 12;

  const minLeft = margin + safeLeft;
  const maxRight = viewport.width - margin - safeRight;
  const minTop = 12 + safeTop;
  const maxBottom = viewport.height - (isDesktop ? 16 : 12) - safeBottom;

  const availWidth = Math.max(240, maxRight - minLeft);
  const availHeight = Math.max(220, maxBottom - minTop);

  const btnLeft = buttonPos.x;
  const btnTop = buttonPos.y;
  const btnRight = btnLeft + buttonSize;
  const btnBottom = btnTop + buttonSize;
  const btnCenterX = btnLeft + buttonSize / 2;

  // Narrow mobile (<640px): anchor above/below robot when generous vertical space exists;
  // if space is tight (e.g. soft keyboard open or robot vertically centered), switch cleanly to full safe-area sheet.
  if (isNarrowMobile) {
    const panelWidth = availWidth;
    const spaceAbove = btnTop - gap - minTop;
    const mobileBottomLimit = viewport.height - 80 - safeBottom;
    const spaceBelow = mobileBottomLimit - (btnBottom + gap);

    if (spaceAbove >= 380 && spaceAbove >= spaceBelow) {
      const panelHeight = Math.min(480, spaceAbove);
      return {
        left: Math.round(minLeft),
        top: Math.round(btnTop - gap - panelHeight),
        width: Math.round(panelWidth),
        height: Math.round(panelHeight),
        hideLauncher: false,
      };
    }

    if (spaceBelow >= 380) {
      const panelHeight = Math.min(480, spaceBelow);
      return {
        left: Math.round(minLeft),
        top: Math.round(btnBottom + gap),
        width: Math.round(panelWidth),
        height: Math.round(panelHeight),
        hideLauncher: false,
      };
    }

    return {
      left: Math.round(minLeft),
      top: Math.round(minTop),
      width: Math.round(panelWidth),
      height: Math.round(availHeight),
      hideLauncher: true,
    };
  }

  // Tablet, Mobile Landscape, & Desktop (>= 640px)
  const panelWidth = Math.min(390, availWidth);
  const desiredHeight = Math.min(isDesktop ? 580 : 540, availHeight);

  const spaceAbove = btnTop - gap - minTop;
  const spaceBelow = maxBottom - (btnBottom + gap);
  const minVerticalPanelHeight = 320;

  // Prefer horizontal alignment toward screen interior so panel stays near the robot
  const preferredLeft =
    btnCenterX >= viewport.width / 2 ? btnRight - panelWidth : btnLeft;
  const clampedLeft = clampNumber(preferredLeft, minLeft, maxRight - panelWidth);

  if (spaceAbove >= minVerticalPanelHeight && spaceAbove >= spaceBelow) {
    const height = Math.min(desiredHeight, spaceAbove);
    const top = clampNumber(btnTop - gap - height, minTop, maxBottom - height);
    return {
      left: Math.round(clampedLeft),
      top: Math.round(top),
      width: Math.round(panelWidth),
      height: Math.round(height),
      hideLauncher: false,
    };
  }

  if (spaceBelow >= minVerticalPanelHeight) {
    const height = Math.min(desiredHeight, spaceBelow);
    const top = clampNumber(btnBottom + gap, minTop, maxBottom - height);
    return {
      left: Math.round(clampedLeft),
      top: Math.round(top),
      width: Math.round(panelWidth),
      height: Math.round(height),
      hideLauncher: false,
    };
  }

  // Short screens (e.g. mobile landscape 844x390) or vertically-centered robot:
  // place panel to the left or right of the robot so it never clips or obscures it.
  const spaceLeft = btnLeft - gap - minLeft;
  const spaceRight = maxRight - (btnRight + gap);

  if (spaceLeft >= 300 || spaceRight >= 300) {
    const placeOnLeft = spaceLeft >= spaceRight;
    const sideWidth = Math.min(
      panelWidth,
      placeOnLeft ? spaceLeft : spaceRight
    );
    const sideLeft = placeOnLeft
      ? clampNumber(btnLeft - gap - sideWidth, minLeft, maxRight - sideWidth)
      : clampNumber(btnRight + gap, minLeft, maxRight - sideWidth);
    const sideHeight = desiredHeight;
    const preferredTop =
      btnTop + buttonSize / 2 >= viewport.height / 2
        ? btnBottom - sideHeight
        : btnTop;
    const sideTop = clampNumber(preferredTop, minTop, maxBottom - sideHeight);

    return {
      left: Math.round(sideLeft),
      top: Math.round(sideTop),
      width: Math.round(sideWidth),
      height: Math.round(sideHeight),
      hideLauncher: false,
    };
  }

  // Ultimate fallback for tiny viewports
  const fallbackHeight = Math.min(desiredHeight, availHeight);
  return {
    left: Math.round(clampedLeft),
    top: Math.round(clampNumber(minTop, minTop, maxBottom - fallbackHeight)),
    width: Math.round(panelWidth),
    height: Math.round(fallbackHeight),
    hideLauncher: true,
  };
}
