// Duel Senja — every tuning number, colour and fighter definition in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 640 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Seconds on the round clock, and how many round wins take the match. */
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;

export const MAX_HP = 100;
export const MAX_METER = 100;
export const SPECIAL_COST = 50;

/** Where the fighters stand when a round opens. */
export const SPAWN = { left: 430, right: 850 };

export const FIGHTER = {
  width: 64,
  height: 150,
  walkSpeed: 270,
  dashSpeed: 780,
  dashTime: 0.16,
  jumpSpeed: 860,
  gravity: 2300,
  /** Closest the two bodies may stand to each other, centre to centre. */
  minGap: 58,
  /** How long a landed fighter stays squashed, in seconds. */
  landSquash: 0.14,
  /** Chip damage a blocked hit still deals. */
  chipDamage: 1,
};

/** Attacks, in seconds. `reach` is measured from the attacker's centre. */
export const MOVES = {
  jab: {
    label: 'Jab',
    startup: 0.07,
    active: 0.05,
    recover: 0.14,
    reach: 92,
    height: 60,
    damage: 5,
    knockback: 130,
    hitstun: 0.22,
    blockstun: 0.14,
    meter: 8,
    hitStop: 0.05,
    trauma: 0.22,
  },
  heavy: {
    label: 'Heavy',
    startup: 0.17,
    active: 0.07,
    recover: 0.3,
    reach: 112,
    height: 70,
    damage: 12,
    knockback: 330,
    hitstun: 0.4,
    blockstun: 0.24,
    meter: 12,
    hitStop: 0.09,
    trauma: 0.38,
  },
};

/** One special per fighter. KALA throws a fireball; BAYU lunges in a wind dash. */
export const SPECIALS = {
  ember: {
    label: 'Ember Bolt',
    kind: 'projectile',
    startup: 0.2,
    active: 0.05,
    recover: 0.26,
    cost: SPECIAL_COST,
    cooldown: 1.2,
    damage: 10,
    speed: 560,
    knockback: 260,
    hitstun: 0.34,
    blockstun: 0.2,
    hitStop: 0.07,
    trauma: 0.4,
  },
  gale: {
    label: 'Gale Dash',
    kind: 'dash',
    startup: 0.12,
    active: 0.2,
    recover: 0.22,
    cost: SPECIAL_COST,
    cooldown: 1.2,
    damage: 14,
    reach: 96,
    height: 70,
    knockback: 380,
    hitstun: 0.42,
    blockstun: 0.26,
    hitStop: 0.08,
    trauma: 0.45,
  },
};

export const FIGHTERS = [
  {
    id: 'kala',
    name: 'KALA',
    epithet: 'Ember of the Harbor',
    special: 'ember',
    colours: {
      gi: '#c8442a',
      giDark: '#8e2f1c',
      trim: '#ffb347',
      skin: '#eec39a',
      hair: '#2b1a12',
      crest: '#ff7a2f',
      pants: '#3a2a22',
      meter: '#ff8c2f',
    },
    /** Bulky silhouette: wide shoulders, flame crest. */
    build: { shoulders: 46, waist: 34, head: 17 },
  },
  {
    id: 'bayu',
    name: 'BAYU',
    epithet: 'Wind of the Strait',
    special: 'gale',
    colours: {
      gi: '#1f7f86',
      giDark: '#14565c',
      trim: '#7fe3d0',
      skin: '#e6bd8f',
      hair: '#10262b',
      crest: '#4fd8c2',
      pants: '#22333a',
      meter: '#37c8b4',
    },
    /** Lean silhouette: narrow shoulders, long scarf. */
    build: { shoulders: 38, waist: 28, head: 15 },
  },
];

export const PALETTE = {
  backdrop: '#17101f',
  skyTop: '#2b1d4e',
  skyMid: '#7a3a5e',
  skyLow: '#e0703c',
  sun: '#ffd9a0',
  sunGlow: '#ff9a4d',
  sea: '#2c2a55',
  seaLight: '#6b5a8e',
  dock: '#4a3226',
  dockDark: '#332216',
  dockEdge: '#6b4a33',
  lantern: '#ffb347',
  panel: '#1c1426',
  panelEdge: '#ffb347',
  text: '#f7ead8',
  muted: '#c9a98f',
  hpBack: '#3a1f24',
  hpGhost: '#f2ede4',
  timerBack: '#241a30',
  ko: '#ff5a3c',
  shadow: 'rgba(10, 6, 18, 0.45)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
