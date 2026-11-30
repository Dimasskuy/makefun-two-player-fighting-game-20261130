// Keyboard input for two players sharing one keyboard. Held keys steer and block;
// presses (jump, attacks, confirm, pause, rematch) are queued as one-shot intents
// and taken once by the loop, so a press between two frames is never lost and never
// counted twice. Tapping a direction twice quickly dashes that way.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_REMATCH = 4;

const DASH_WINDOW = 0.28;

const P1_KEYS = {
  left: 'KeyA',
  right: 'KeyD',
  jump: 'KeyW',
  block: 'KeyS',
  jab: 'KeyF',
  heavy: 'KeyG',
  special: 'KeyH',
};

const P2_KEYS = {
  left: 'ArrowLeft',
  right: 'ArrowRight',
  jump: 'ArrowUp',
  block: 'ArrowDown',
  jab: 'Comma',
  heavy: 'Period',
  special: 'Slash',
};

const CONFIRM_KEYS = new Set(['Enter', 'Space']);
const PAUSE_KEYS = new Set(['KeyP', 'Escape']);
const REMATCH_KEYS = new Set(['KeyR']);

/** A blank intent: nothing held, nothing pressed. */
export function blankIntent() {
  return {
    move: 0,
    jump: false,
    block: false,
    jab: false,
    heavy: false,
    special: false,
    dash: 0,
  };
}

function bindPlayer(keys, held, pressed, lastTap) {
  return {
    down(code, now) {
      if (code === keys.left) {
        if (!held.left) {
          if (now - (lastTap.left || -99) < DASH_WINDOW) pressed.dash = -1;
          lastTap.left = now;
        }
        held.left = true;
      } else if (code === keys.right) {
        if (!held.right) {
          if (now - (lastTap.right || -99) < DASH_WINDOW) pressed.dash = 1;
          lastTap.right = now;
        }
        held.right = true;
      } else if (code === keys.jump) pressed.jump = true;
      else if (code === keys.block) held.block = true;
      else if (code === keys.jab) pressed.jab = true;
      else if (code === keys.heavy) pressed.heavy = true;
      else if (code === keys.special) pressed.special = true;
    },
    up(code) {
      if (code === keys.left) held.left = false;
      else if (code === keys.right) held.right = false;
      else if (code === keys.block) held.block = false;
    },
    intent() {
      const intent = blankIntent();
      intent.move = (held.right ? 1 : 0) - (held.left ? 1 : 0);
      intent.block = held.block;
      intent.jump = pressed.jump;
      intent.jab = pressed.jab;
      intent.heavy = pressed.heavy;
      intent.special = pressed.special;
      intent.dash = pressed.dash;
      pressed.jump = false;
      pressed.jab = false;
      pressed.heavy = false;
      pressed.special = false;
      pressed.dash = 0;
      return intent;
    },
    releaseAll() {
      held.left = false;
      held.right = false;
      held.block = false;
      pressed.jump = false;
      pressed.jab = false;
      pressed.heavy = false;
      pressed.special = false;
      pressed.dash = 0;
    },
  };
}

export function createInput(target) {
  const held1 = { left: false, right: false, block: false };
  const held2 = { left: false, right: false, block: false };
  const pressed1 = { jump: false, jab: false, heavy: false, special: false, dash: 0 };
  const pressed2 = { jump: false, jab: false, heavy: false, special: false, dash: 0 };
  const lastTap1 = { left: 0, right: 0 };
  const lastTap2 = { left: 0, right: 0 };
  const player1 = bindPlayer(P1_KEYS, held1, pressed1, lastTap1);
  const player2 = bindPlayer(P2_KEYS, held2, pressed2, lastTap2);
  let actions = 0;

  // The keys the game owns: arrows and space must not scroll the page.
  const GAME_CODES = new Set([
    ...Object.values(P1_KEYS),
    ...Object.values(P2_KEYS),
    ...CONFIRM_KEYS,
    ...PAUSE_KEYS,
    ...REMATCH_KEYS,
  ]);

  window.addEventListener('keydown', (event) => {
    if (!GAME_CODES.has(event.code)) return;
    event.preventDefault();
    if (event.repeat) return;
    const now = performance.now() / 1000;
    if (CONFIRM_KEYS.has(event.code)) actions |= ACTION_CONFIRM;
    else if (PAUSE_KEYS.has(event.code)) actions |= ACTION_PAUSE;
    else if (REMATCH_KEYS.has(event.code)) actions |= ACTION_REMATCH;
    else {
      player1.down(event.code, now);
      player2.down(event.code, now);
    }
  });
  window.addEventListener('keyup', (event) => {
    player1.up(event.code);
    player2.up(event.code);
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    player1.releaseAll();
    player2.releaseAll();
  });
  target.addEventListener('pointerdown', () => {
    actions |= ACTION_CONFIRM;
  });

  return {
    /** This frame's intents for both players; edge presses are consumed by the call. */
    takeIntents() {
      return [player1.intent(), player2.intent()];
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
