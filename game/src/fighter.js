// One fighter: its body, its state machine and nothing else. No drawing and no
// browser in here — the renderer reads the fields and paints them.
//
// States: idle, walk, jump, block, attack, dash, hit, blockstun, ko, win.
// `y` is the feet; `x` is the centre. `facing` is 1 (right) or -1 (left).
// `attack` holds the move in progress and its clock while the state is attack.
import { FIELD, FIGHTER, MAX_HP, MAX_METER, MOVES, SPECIALS } from './config.js';

export const STATE_IDLE = 'idle';
export const STATE_WALK = 'walk';
export const STATE_JUMP = 'jump';
export const STATE_BLOCK = 'block';
export const STATE_ATTACK = 'attack';
export const STATE_DASH = 'dash';
export const STATE_HIT = 'hit';
export const STATE_BLOCKSTUN = 'blockstun';
export const STATE_KO = 'ko';
export const STATE_WIN = 'win';

/** States in which the fighter may start a new action. */
const FREE_STATES = new Set([STATE_IDLE, STATE_WALK, STATE_BLOCK]);

export function createFighter(def, index) {
  return {
    def,
    index,
    x: 0,
    y: FIELD.groundY,
    vx: 0,
    vy: 0,
    facing: index === 0 ? 1 : -1,
    hp: MAX_HP,
    meter: 0,
    wins: 0,
    state: STATE_IDLE,
    stateTime: 0,
    attack: null,
    specialCooldown: 0,
    blocking: false,
    onGround: true,
    flash: 0,
    squash: 0,
    animTime: 0,
    /** Horizontal shove applied by the last hit, decays on the ground. */
    push: 0,
  };
}

export function placeFighter(fighter, x, facing) {
  fighter.x = x;
  fighter.y = FIELD.groundY;
  fighter.vx = 0;
  fighter.vy = 0;
  fighter.facing = facing;
  fighter.hp = MAX_HP;
  fighter.meter = 0;
  fighter.state = STATE_IDLE;
  fighter.stateTime = 0;
  fighter.attack = null;
  fighter.specialCooldown = 0;
  fighter.blocking = false;
  fighter.onGround = true;
  fighter.flash = 0;
  fighter.squash = 0;
  fighter.push = 0;
}

export function fighterIsBusy(fighter) {
  return !FREE_STATES.has(fighter.state);
}

/** The attack's clock: 'startup', 'active' or 'recover', or null when it is over. */
export function attackPhase(fighter) {
  const attack = fighter.attack;
  if (attack === null) return null;
  const move = attack.move;
  if (attack.time < move.startup) return 'startup';
  if (attack.time < move.startup + move.active) return 'active';
  if (attack.time < move.startup + move.active + move.recover) return 'recover';
  return null;
}

/** The attack's hitbox while it is active, in world coordinates, or null. */
export function attackHitbox(fighter) {
  if (fighter.state !== STATE_ATTACK || attackPhase(fighter) !== 'active') return null;
  const move = fighter.attack.move;
  const reach = move.reach || 0;
  const height = move.height || 60;
  const front = fighter.x + fighter.facing * (FIGHTER.width / 2);
  const x0 = fighter.facing === 1 ? front : front - reach;
  return {
    x: x0,
    y: fighter.y - height - 40,
    width: reach,
    height,
  };
}

/** The fighter's body box, for being hit. */
export function bodyBox(fighter) {
  return {
    x: fighter.x - FIGHTER.width / 2,
    y: fighter.y - FIGHTER.height,
    width: FIGHTER.width,
    height: FIGHTER.height,
  };
}

function boxesOverlap(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function attackHits(fighter, foe) {
  const hitbox = attackHitbox(fighter);
  return hitbox !== null && boxesOverlap(hitbox, bodyBox(foe));
}

/** Start a normal attack. Returns false when the fighter cannot act right now. */
export function startAttack(fighter, moveKey) {
  if (!FREE_STATES.has(fighter.state)) return false;
  const move = MOVES[moveKey];
  fighter.state = STATE_ATTACK;
  fighter.stateTime = 0;
  fighter.attack = { key: moveKey, move, time: 0, hasHit: false };
  fighter.blocking = false;
  fighter.vx = 0;
  return true;
}

/** Start the fighter's special. Returns false when it cannot act, or cannot afford it. */
export function startSpecial(fighter) {
  if (!FREE_STATES.has(fighter.state)) return false;
  if (fighter.meter < SPECIALS[fighter.def.special].cost) return false;
  if (fighter.specialCooldown > 0) return false;
  const move = SPECIALS[fighter.def.special];
  fighter.meter -= move.cost;
  fighter.specialCooldown = move.cooldown;
  fighter.state = STATE_ATTACK;
  fighter.stateTime = 0;
  fighter.attack = { key: 'special', move, time: 0, hasHit: false, fired: false };
  fighter.blocking = false;
  fighter.vx = 0;
  return true;
}

/** Deal a hit to this fighter: damage, knockback, stun, white flash. `dir` is +1
 * or -1, away from the attacker, so the shove always pushes the defender back. */
export function takeHit(fighter, damage, knockback, stun, blocked, dir = 1) {
  fighter.hp = Math.max(0, fighter.hp - damage);
  fighter.flash = 0.12;
  fighter.attack = null;
  fighter.blocking = false;
  if (blocked) {
    fighter.state = STATE_BLOCKSTUN;
    fighter.stateTime = 0;
    fighter.vx = knockback * 0.3 * dir;
  } else {
    fighter.state = STATE_HIT;
    fighter.stateTime = 0;
    fighter.vx = knockback * dir;
    if (fighter.onGround) fighter.vy = -knockback * 0.55;
  }
  fighter.stunTime = stun;
}

/** Gain meter, capped at the maximum. */
export function gainMeter(fighter, amount) {
  fighter.meter = Math.min(MAX_METER, fighter.meter + amount);
}

/**
 * One fixed step of the fighter's own motion and state clock. `intent` is this
 * frame's input for this fighter; `foe` is the other fighter, for facing and
 * separation. Combat (hits, rounds) lives in combat.js and calls back in.
 */
export function stepFighter(fighter, foe, intent, dt) {
  fighter.animTime += dt;
  fighter.stateTime += dt;
  if (fighter.flash > 0) fighter.flash = Math.max(0, fighter.flash - dt);
  if (fighter.squash > 0) fighter.squash = Math.max(0, fighter.squash - dt);
  if (fighter.specialCooldown > 0) fighter.specialCooldown = Math.max(0, fighter.specialCooldown - dt);

  const wasAirborne = !fighter.onGround;

  switch (fighter.state) {
    case STATE_KO:
    case STATE_WIN:
      fighter.vx = 0;
      break;
    case STATE_HIT:
    case STATE_BLOCKSTUN:
      if (fighter.stateTime >= (fighter.stunTime || 0.2)) {
        fighter.state = STATE_IDLE;
        fighter.stateTime = 0;
        fighter.vx = 0;
      }
      break;
    case STATE_ATTACK: {
      fighter.attack.time += dt;
      const move = fighter.attack.move;
      if (move.kind === 'dash' && attackPhase(fighter) === 'active') {
        fighter.vx = fighter.facing * 900;
      } else if (attackPhase(fighter) === null) {
        fighter.state = STATE_IDLE;
        fighter.stateTime = 0;
        fighter.attack = null;
        fighter.vx = 0;
      } else {
        fighter.vx = 0;
      }
      break;
    }
    case STATE_DASH:
      // dashDir is always set when the state is entered; fall back to facing
      // so a missing direction can never turn the velocity (and x) into NaN.
      fighter.vx = (fighter.dashDir || fighter.facing) * FIGHTER.dashSpeed;
      if (fighter.stateTime >= FIGHTER.dashTime) {
        fighter.state = STATE_IDLE;
        fighter.stateTime = 0;
        fighter.vx = 0;
      }
      break;
    default: {
      // Idle, walk, jump, block: free to move and act.
      if (fighter.onGround) {
        // `dash` may be missing on a partial intent: treat it as no dash.
        const dash = intent.dash || 0;
        if (dash !== 0 && fighter.state !== STATE_BLOCK) {
          fighter.state = STATE_DASH;
          fighter.stateTime = 0;
          fighter.dashDir = dash;
          fighter.vx = dash * FIGHTER.dashSpeed;
          break;
        }
        if (intent.jump) {
          fighter.vy = -FIGHTER.jumpSpeed;
          fighter.onGround = false;
          fighter.state = STATE_JUMP;
          fighter.stateTime = 0;
          fighter.squash = -0.12;
          break;
        }
        if (intent.block) {
          fighter.state = STATE_BLOCK;
          fighter.blocking = true;
          fighter.vx = 0;
          break;
        }
        fighter.blocking = false;
        if (intent.move !== 0) {
          fighter.state = STATE_WALK;
          fighter.vx = intent.move * FIGHTER.walkSpeed;
        } else {
          fighter.state = STATE_IDLE;
          fighter.vx = 0;
        }
      } else {
        fighter.state = STATE_JUMP;
        fighter.blocking = false;
        if (intent.move !== 0) fighter.vx = intent.move * FIGHTER.walkSpeed * 0.85;
      }
      break;
    }
  }

  // Face the foe while free to act.
  if (FREE_STATES.has(fighter.state) || fighter.state === STATE_JUMP) {
    fighter.facing = foe.x >= fighter.x ? 1 : -1;
  }

  // Physics: gravity, ground, arena walls, knockback shove.
  fighter.vy += FIGHTER.gravity * dt;
  fighter.x += fighter.vx * dt;
  fighter.y += fighter.vy * dt;
  if (fighter.y >= FIELD.groundY) {
    if (wasAirborne && fighter.vy > 500) fighter.squash = FIGHTER.landSquash;
    fighter.y = FIELD.groundY;
    fighter.vy = 0;
    fighter.onGround = true;
    if (fighter.state === STATE_JUMP) {
      fighter.state = STATE_IDLE;
      fighter.stateTime = 0;
    }
  } else {
    fighter.onGround = false;
  }
  const half = FIGHTER.width / 2;
  fighter.x = Math.min(FIELD.width - 40 - half, Math.max(40 + half, fighter.x));

  // Bodies never overlap: push apart.
  const gap = fighter.x - foe.x;
  const minGap = FIGHTER.minGap;
  if (Math.abs(gap) < minGap && fighter.state !== STATE_KO && foe.state !== STATE_KO) {
    const push = (minGap - Math.abs(gap)) / 2;
    const dir = gap >= 0 ? 1 : -1;
    fighter.x += dir * push;
    foe.x -= dir * push;
  }
}
