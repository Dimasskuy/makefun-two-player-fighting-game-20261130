// The match: two fighters, projectiles, the round clock, rounds and the win.
// Pure rules and state — no drawing, no sound, no browser. step() advances one
// fixed step and returns what happened as bit flags, so the caller can react
// (sounds, announcements) without the match knowing about screens or speakers.
import {
  FIELD,
  FIGHTER,
  ROUNDS_TO_WIN,
  ROUND_TIME,
  SPAWN,
  SPECIALS,
} from './config.js';
import {
  STATE_ATTACK,
  STATE_KO,
  STATE_WIN,
  attackHits,
  bodyBox,
  createFighter,
  gainMeter,
  placeFighter,
  startAttack,
  startSpecial,
  stepFighter,
  takeHit,
} from './fighter.js';
import { FIGHTERS } from './config.js';
import { createParticles } from './effects.js';
import { blankIntent } from './input.js';

export const PHASE_INTRO = 'intro';
export const PHASE_FIGHT = 'fight';
export const PHASE_ROUND_END = 'roundEnd';
export const PHASE_MATCH_END = 'matchEnd';

export const EVENT_HIT = 1;
export const EVENT_BLOCK = 2;
export const EVENT_KO = 4;
export const EVENT_ROUND = 8;
export const EVENT_SPECIAL = 16;

/** A blocked hit still deals this much damage. */
export const CHIP_DAMAGE = FIGHTER.chipDamage;

/** Damage after a block: chip only. Pure, so tests can call it directly. */
export function damageAfterBlock(damage, blocked) {
  return blocked ? CHIP_DAMAGE : damage;
}

/**
 * Who wins a round from the two health bars and the clock. Returns 0 (left),
 * 1 (right), -1 for a draw, or -2 when the round is still running. Pure, so
 * tests can call it directly.
 */
export function roundWinner(hpLeft, hpRight, timeLeft) {
  if (timeLeft > 0) {
    if (hpLeft <= 0 && hpRight <= 0) return -1;
    if (hpLeft <= 0) return 1;
    if (hpRight <= 0) return 0;
    return -2;
  }
  if (hpLeft === hpRight) return -1;
  return hpLeft > hpRight ? 0 : 1;
}

export function createMatch(random) {
  const fighters = [createFighter(FIGHTERS[0], 0), createFighter(FIGHTERS[1], 1)];
  const state = {
    fighters,
    projectiles: [],
    particles: createParticles(),
    phase: PHASE_INTRO,
    phaseTime: 0,
    round: 1,
    timer: ROUND_TIME,
    roundWinner: -1,
    matchWinner: -1,
    /** Trauma 0..1: drives the screen shake. */
    trauma: 0,
    /** Seconds the simulation freezes for a hit. */
    hitStop: 0,
    /** Seconds the match has run; drives the stage's ambient motion. */
    time: 0,
    random,
  };
  resetRound(state);
  return state;
}

export function resetRound(state) {
  placeFighter(state.fighters[0], SPAWN.left, 1);
  placeFighter(state.fighters[1], SPAWN.right, -1);
  state.projectiles.length = 0;
  for (const particle of state.particles) particle.active = false;
  state.phase = PHASE_INTRO;
  state.phaseTime = 0;
  state.timer = ROUND_TIME;
  state.roundWinner = -1;
  state.trauma = 0;
  state.hitStop = 0;
}

export function resetMatch(state) {
  state.fighters[0].wins = 0;
  state.fighters[1].wins = 0;
  state.round = 1;
  state.matchWinner = -1;
  resetRound(state);
}

/** A projectile in flight: owner index, position, velocity, damage, id. */
let projectileId = 0;
function spawnProjectile(state, owner) {
  const fighter = state.fighters[owner];
  const move = SPECIALS[fighter.def.special];
  state.projectiles.push({
    id: projectileId,
    owner,
    x: fighter.x + fighter.facing * 50,
    y: fighter.y - 95,
    vx: fighter.facing * move.speed,
    damage: move.damage,
    knockback: move.knockback,
    hitstun: move.hitstun,
    blockstun: move.blockstun,
    life: 1.6,
  });
  projectileId += 1;
}

/** Resolve one hit landing on `defender`. Returns the EVENT_* flags for it. */
function landHit(state, attacker, defender, damage, knockback, hitstun, blockstun, move) {
  const blocked = defender.blocking && defender.onGround && defender.state !== STATE_KO;
  const dealt = damageAfterBlock(damage, blocked);
  const away = defender.x >= attacker.x ? 1 : -1;
  takeHit(defender, dealt, blocked ? knockback * 0.3 : knockback, blocked ? blockstun : hitstun, blocked, away);
  gainMeter(attacker, move.meter || 8);
  gainMeter(defender, blocked ? 3 : 6);
  state.hitStop = Math.max(state.hitStop, move.hitStop || 0.05);
  state.trauma = Math.min(1, state.trauma + (move.trauma || 0.25));
  return blocked ? EVENT_BLOCK : EVENT_HIT;
}

function stepProjectiles(state, dt) {
  let events = 0;
  const list = state.projectiles;
  for (let index = list.length - 1; index >= 0; index -= 1) {
    const shot = list[index];
    shot.x += shot.vx * dt;
    shot.life -= dt;
    if (shot.life <= 0 || shot.x < 0 || shot.x > FIELD.width) {
      list.splice(index, 1);
      continue;
    }
    const foe = state.fighters[1 - shot.owner];
    if (foe.state === STATE_KO) continue;
    const box = { x: shot.x - 14, y: shot.y - 14, width: 28, height: 28 };
    const body = bodyBox(foe);
    if (box.x < body.x + body.width && box.x + box.width > body.x && box.y < body.y + body.height && box.y + box.height > body.y) {
      const move = SPECIALS[state.fighters[shot.owner].def.special];
      events |= landHit(state, state.fighters[shot.owner], foe, shot.damage, shot.knockback, shot.hitstun, shot.blockstun, move);
      list.splice(index, 1);
    }
  }
  return events;
}

/** Check both fighters' active attacks against the other body. */
function stepMelee(state) {
  let events = 0;
  for (let index = 0; index < 2; index += 1) {
    const attacker = state.fighters[index];
    const defender = state.fighters[1 - index];
    if (attacker.state !== STATE_ATTACK || attacker.attack === null || attacker.attack.hasHit) continue;
    if (attacker.attack.key === 'special' && attacker.def.special === 'ember') continue;
    if (!attackHits(attacker, defender)) continue;
    attacker.attack.hasHit = true;
    const move = attacker.attack.move;
    events |= landHit(state, attacker, defender, move.damage, move.knockback, move.hitstun, move.blockstun, move);
  }
  return events;
}

/** Fire the special's effect once its startup ends. */
function stepSpecialTriggers(state) {
  let events = 0;
  for (let index = 0; index < 2; index += 1) {
    const fighter = state.fighters[index];
    if (fighter.state !== STATE_ATTACK || fighter.attack === null || fighter.attack.key !== 'special') continue;
    const move = fighter.attack.move;
    if (fighter.attack.fired || fighter.attack.time < move.startup) continue;
    fighter.attack.fired = true;
    if (move.kind === 'projectile') {
      spawnProjectile(state, index);
      events |= EVENT_SPECIAL;
    } else if (move.kind === 'dash') {
      events |= EVENT_SPECIAL;
    }
  }
  return events;
}

/** End the round: award it, or replay it on a draw. Returns EVENT_ROUND. */
function endRound(state, winner) {
  state.roundWinner = winner;
  if (winner >= 0) {
    state.fighters[winner].wins += 1;
    state.fighters[winner].state = STATE_WIN;
    state.fighters[winner].stateTime = 0;
    state.fighters[1 - winner].state = STATE_KO;
    state.fighters[1 - winner].stateTime = 0;
    if (state.fighters[winner].wins >= ROUNDS_TO_WIN) {
      state.matchWinner = winner;
      state.phase = PHASE_MATCH_END;
    } else {
      state.phase = PHASE_ROUND_END;
    }
  } else {
    // A draw replays the round: nobody's win count moves.
    state.phase = PHASE_ROUND_END;
  }
  state.phaseTime = 0;
  return EVENT_ROUND;
}

/**
 * One fixed step. `intents` is an array of two intents (see input.js).
 * Returns EVENT_* flags for what happened this step.
 */
export function stepMatch(state, intents, dt) {
  let events = 0;
  state.time += dt;
  state.phaseTime += dt;

  // Hit-stop freezes the fighters but not the clock that thaws it.
  if (state.hitStop > 0) {
    state.hitStop = Math.max(0, state.hitStop - dt);
    return 0;
  }

  if (state.trauma > 0) state.trauma = Math.max(0, state.trauma - dt * 1.6);

  switch (state.phase) {
    case PHASE_INTRO:
      stepFighter(state.fighters[0], state.fighters[1], blankIntent(), dt);
      stepFighter(state.fighters[1], state.fighters[0], blankIntent(), dt);
      if (state.phaseTime >= 1.4) {
        state.phase = PHASE_FIGHT;
        state.phaseTime = 0;
      }
      return 0;
    case PHASE_ROUND_END:
      stepFighter(state.fighters[0], state.fighters[1], blankIntent(), dt);
      stepFighter(state.fighters[1], state.fighters[0], blankIntent(), dt);
      if (state.phaseTime >= 2.2) {
        if (state.matchWinner >= 0) {
          state.phase = PHASE_MATCH_END;
          state.phaseTime = 0;
        } else {
          state.round += 1;
          resetRound(state);
        }
      }
      return 0;
    case PHASE_MATCH_END:
      stepFighter(state.fighters[0], state.fighters[1], blankIntent(), dt);
      stepFighter(state.fighters[1], state.fighters[0], blankIntent(), dt);
      return 0;
    default:
      break;
  }

  // PHASE_FIGHT
  state.timer = Math.max(0, state.timer - dt);

  const [first, second] = state.fighters;
  for (let index = 0; index < 2; index += 1) {
    const fighter = state.fighters[index];
    const intent = intents[index] || blankIntent();
    if (fighter.state === STATE_KO) continue;
    if (intent.jab) startAttack(fighter, 'jab');
    else if (intent.heavy) startAttack(fighter, 'heavy');
    else if (intent.special) {
      if (startSpecial(fighter)) events |= EVENT_SPECIAL;
    }
    stepFighter(fighter, state.fighters[1 - index], intent, dt);
  }

  events |= stepSpecialTriggers(state);
  events |= stepMelee(state);
  events |= stepProjectiles(state, dt);

  // A KO or a timed-out clock ends the round; a draw replays it.
  const ko = roundWinner(first.hp, second.hp, state.timer);
  if (ko !== -2) {
    if (ko >= 0) events |= EVENT_KO;
    events |= endRound(state, ko);
  }
  return events;
}

/** Read the clock as whole seconds for the HUD. */
export function clockSeconds(state) {
  return Math.ceil(state.timer);
}
