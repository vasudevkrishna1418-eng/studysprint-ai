import test from 'node:test';
import assert from 'node:assert/strict';

import {
  clampButtonPosition,
  computeChatPanelPosition,
  getDefaultButtonPosition,
  hasExceededDragThreshold,
  loadAssistantPosition,
  parseStoredAssistantPosition,
  saveAssistantPosition,
  SPRINTBOT_BUTTON_SIZE,
  SPRINTBOT_POSITION_STORAGE_KEY,
  type StorageLike,
} from './assistantPosition';

function makeMemoryStorage(): StorageLike {
  const store = new Map<string, string>();
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
  };
}

test('Default button position anchors bottom-right on desktop and above bottom nav on mobile', () => {
  const desktop = getDefaultButtonPosition({ width: 1440, height: 900 });
  assert.equal(desktop.x, 1440 - SPRINTBOT_BUTTON_SIZE - 24);
  assert.equal(desktop.y, 900 - SPRINTBOT_BUTTON_SIZE - 24);

  const mobile = getDefaultButtonPosition({ width: 390, height: 844 });
  assert.equal(mobile.x, 390 - SPRINTBOT_BUTTON_SIZE - 20);
  assert.equal(mobile.y, 844 - SPRINTBOT_BUTTON_SIZE - 80);
});

test('Clamping prevents robot from escaping viewport or overlapping mobile bottom nav / safe areas', () => {
  const desktopClamped = clampButtonPosition({ x: -50, y: 2000 }, { width: 1440, height: 900 });
  assert.equal(desktopClamped.x, 12);
  assert.equal(desktopClamped.y, 900 - SPRINTBOT_BUTTON_SIZE - 16);

  const mobileClamped = clampButtonPosition(
    { x: 500, y: 830 },
    { width: 390, height: 844 },
    { top: 24, right: 0, bottom: 16, left: 0 }
  );
  assert.equal(mobileClamped.x, 390 - SPRINTBOT_BUTTON_SIZE - 12);
  // Stays above 64px mobile bottom nav + bottom safe area
  assert.equal(mobileClamped.y, 844 - SPRINTBOT_BUTTON_SIZE - 78 - 16);
});

test('Drag threshold distinguishes normal tap/click from intentional drag', () => {
  assert.equal(hasExceededDragThreshold({ x: 100, y: 100 }, { x: 103, y: 104 }), false);
  assert.equal(hasExceededDragThreshold({ x: 100, y: 100 }, { x: 106, y: 100 }), true);
  assert.equal(hasExceededDragThreshold({ x: 100, y: 100 }, { x: 105, y: 105 }), true);
});

test('Position persistence saves, restores, clamps on resize, and recovers from invalid JSON', () => {
  const storage = makeMemoryStorage();

  // Invalid / missing defaults cleanly
  assert.equal(parseStoredAssistantPosition(null), null);
  assert.equal(parseStoredAssistantPosition('{invalid'), null);
  assert.equal(parseStoredAssistantPosition(JSON.stringify({ x: -10, y: 50 })), null);
  assert.equal(parseStoredAssistantPosition(JSON.stringify({ x: 'bad', y: 50 })), null);

  storage.setItem(SPRINTBOT_POSITION_STORAGE_KEY, '{"x":null,"y":999999}');
  const recovered = loadAssistantPosition({ width: 1440, height: 900 }, undefined, storage);
  assert.equal(recovered.isDefault, true);
  assert.deepEqual(recovered.point, getDefaultButtonPosition({ width: 1440, height: 900 }));

  // Save custom desktop top-right corner
  assert.equal(saveAssistantPosition({ x: 1300, y: 40 }, { isDefault: false }, storage), true);
  const restoredDesktop = loadAssistantPosition({ width: 1440, height: 900 }, undefined, storage);
  assert.equal(restoredDesktop.isDefault, false);
  assert.deepEqual(restoredDesktop.point, { x: 1300, y: 40 });

  // Resize from 1440x900 down to 390x844 clamps x safely into mobile viewport
  const restoredMobile = loadAssistantPosition({ width: 390, height: 844 }, undefined, storage);
  assert.equal(restoredMobile.isDefault, false);
  assert.ok(restoredMobile.point.x <= 390 - SPRINTBOT_BUTTON_SIZE - 12);
  assert.equal(restoredMobile.point.y, 40);

  // Reset to default updates storage and returns default coordinates across viewports
  const desktopDefault = getDefaultButtonPosition({ width: 1440, height: 900 });
  saveAssistantPosition(desktopDefault, { isDefault: true }, storage);
  const afterResetMobile = loadAssistantPosition({ width: 390, height: 844 }, undefined, storage);
  assert.equal(afterResetMobile.isDefault, true);
  assert.deepEqual(afterResetMobile.point, getDefaultButtonPosition({ width: 390, height: 844 }));
});

test('Chat panel stays strictly within viewport near every edge and adapts to landscape orientation', () => {
  const desktopViewport = { width: 1440, height: 900 };

  // 1. Default bottom-right -> opens above-left of button
  const bottomRightRect = computeChatPanelPosition(
    getDefaultButtonPosition(desktopViewport),
    desktopViewport
  );
  assert.ok(bottomRightRect.left >= 16);
  assert.ok(bottomRightRect.top >= 12);
  assert.ok(bottomRightRect.left + bottomRightRect.width <= desktopViewport.width - 16);
  assert.ok(bottomRightRect.top + bottomRightRect.height <= 820);
  assert.equal(bottomRightRect.hideLauncher, false);

  // 2. Top-left corner -> opens below button, clamped inside viewport
  const topLeftRect = computeChatPanelPosition({ x: 12, y: 12 }, desktopViewport);
  assert.equal(topLeftRect.left, 16);
  assert.equal(topLeftRect.top, 12 + SPRINTBOT_BUTTON_SIZE + 12);
  assert.ok(topLeftRect.top + topLeftRect.height <= desktopViewport.height - 16);
  assert.equal(topLeftRect.hideLauncher, false);

  // 3. Top-right corner -> opens below button, right edge stays inside viewport
  const topRightRect = computeChatPanelPosition(
    { x: 1440 - SPRINTBOT_BUTTON_SIZE - 12, y: 12 },
    desktopViewport
  );
  assert.ok(topRightRect.left + topRightRect.width <= desktopViewport.width - 16);
  assert.equal(topRightRect.top, 12 + SPRINTBOT_BUTTON_SIZE + 12);

  // 4. Landscape mobile (844x390) -> places panel beside button so input never clips vertically
  const landscapeViewport = { width: 844, height: 390 };
  const landscapeBtn = getDefaultButtonPosition(landscapeViewport);
  const landscapeRect = computeChatPanelPosition(landscapeBtn, landscapeViewport);
  assert.ok(landscapeRect.top >= 12);
  assert.ok(landscapeRect.top + landscapeRect.height <= landscapeViewport.height - 12);
  assert.ok(landscapeRect.left + landscapeRect.width <= landscapeBtn.x - 12);
  assert.equal(landscapeRect.hideLauncher, false);

  // 5. Portrait mobile (390x844) default -> opens above button cleanly inside 390px
  const portraitViewport = { width: 390, height: 844 };
  const portraitBtn = getDefaultButtonPosition(portraitViewport);
  const portraitRect = computeChatPanelPosition(portraitBtn, portraitViewport);
  assert.equal(portraitRect.left, 12);
  assert.equal(portraitRect.width, 390 - 24);
  assert.ok(portraitRect.top + portraitRect.height <= portraitBtn.y - 12);
  assert.equal(portraitRect.hideLauncher, false);

  // 6. Portrait mobile with soft keyboard shrunk viewport (390x440) -> full safe-area sheet
  const keyboardViewport = { width: 390, height: 440 };
  const keyboardBtn = clampButtonPosition(portraitBtn, keyboardViewport);
  const keyboardRect = computeChatPanelPosition(keyboardBtn, keyboardViewport);
  assert.equal(keyboardRect.left, 12);
  assert.equal(keyboardRect.top, 12);
  assert.ok(keyboardRect.top + keyboardRect.height <= keyboardViewport.height - 12);
  assert.equal(keyboardRect.hideLauncher, true);
});
