// The screenshot scenes behind ?shot=1..4. Each one plays the real rules
// forward from a fresh match for a fixed time, steered by a short script of
// intents (walk, press), so the frame is what a real game looks like and the
// same seed always gives the same frame.
//
//   1 — the title screen over two idle fighters on the dock
//   2 — mid-duel: the fighters close in and trade blows, sparks flying
//   3 — KALA's Ember Bolt in flight, BAYU's health already down
//   4 — the match end: KALA takes the final round by KO
import { STEP } from './config.js';
import { blankIntent } from './input.js';
import { PHASE_FIGHT, PHASE_MATCH_END, resetMatch, stepMatch } from './combat.js';
import { spawnAmbientEmber, spawnEmberTrail, sparkForEvents, stepParticles } from './effects.js';
import { SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/**
 * One scripted segment: how long it lasts, what each player holds, and the
 * one press fired on its first step. `press` is 'jab', 'heavy' or 'special'.
 */
function runScript(state, segments, seconds) {
  let segmentIndex = 0;
  let segmentTime = 0;
  let ambientTimer = 0;
  for (let step = 0; step < seconds / STEP; step += 1) {
    const segment = segments[Math.min(segmentIndex, segments.length - 1)];
    const intents = [blankIntent(), blankIntent()];
    for (let player = 0; player < 2; player += 1) {
      const hold = segment.holds[player];
      intents[player].move = hold.move || 0;
      intents[player].block = Boolean(hold.block);
      if (segmentTime === 0 && segment.press && segment.press.player === player) {
        intents[player][segment.press.key] = true;
      }
    }
    const events = stepMatch(state, intents, STEP);
    sparkForEvents(state, events);
    for (const shot of state.projectiles) spawnEmberTrail(state, shot.x, shot.y, '#ff7a2f');
    ambientTimer += STEP;
    if (ambientTimer >= 0.5) {
      ambientTimer = 0;
      spawnAmbientEmber(state, state.random);
    }
    stepParticles(state, STEP);
    segmentTime += STEP;
    if (segmentTime >= segment.until) {
      segmentIndex += 1;
      segmentTime = 0;
    }
    if (state.phase === PHASE_MATCH_END && state.phaseTime > 0.4) break;
  }
}

/** Set `match` to the named scene (1..4; anything else is 1) and return the screen to draw over it. */
export function stageShot(name, match) {
  resetMatch(match);
  const first = match.fighters[0];
  const second = match.fighters[1];

  if (name === '2') {
    // Skip the intro: the scripted duel starts the moment the round opens.
    // After each hit the attacker walks back in, so the next blow lands and
    // the final jab's sparks are still bright when the shot is taken.
    match.phase = PHASE_FIGHT;
    match.phaseTime = 0;
    runScript(match, [
      { until: 0.9, holds: [{ move: 1 }, { move: -1 }] },
      { until: 0.1, holds: [{ move: 0 }, { move: 0 }], press: { player: 0, key: 'jab' } },
      { until: 0.4, holds: [{ move: 0 }, { move: -1 }] },
      { until: 0.1, holds: [{ move: 0 }, { move: 0 }], press: { player: 1, key: 'jab' } },
      { until: 0.4, holds: [{ move: 1 }, { move: 0 }] },
      { until: 0.1, holds: [{ move: 0 }, { move: 0 }], press: { player: 0, key: 'heavy' } },
      { until: 0.5, holds: [{ move: 0 }, { move: -1 }] },
      { until: 0.1, holds: [{ move: 0 }, { move: 0 }], press: { player: 1, key: 'heavy' } },
      { until: 0.4, holds: [{ move: 1 }, { move: 0 }] },
      { until: 0.1, holds: [{ move: 0 }, { move: 0 }], press: { player: 0, key: 'jab' } },
      { until: 0.15, holds: [{ move: 0 }, { move: 0 }] },
    ], 3.35);
    return { screen: SCREEN_PLAY };
  }

  if (name === '3') {
    match.phase = PHASE_FIGHT;
    match.phaseTime = 0;
    first.meter = 100;
    second.hp = 62;
    runScript(match, [
      { until: 0.5, holds: [{ move: 0 }, { move: 0 }] },
      { until: 0.2, holds: [{ move: 0 }, { move: 0 }], press: { player: 0, key: 'special' } },
      { until: 0.45, holds: [{ move: 0 }, { move: 0 }] },
    ], 1.15);
    return { screen: SCREEN_PLAY };
  }

  if (name === '4') {
    match.phase = PHASE_FIGHT;
    match.phaseTime = 0;
    match.round = 2;
    first.wins = 1;
    second.hp = 10;
    runScript(match, [
      { until: 1.4, holds: [{ move: 1 }, { move: 0 }] },
      { until: 0.2, holds: [{ move: 0 }, { move: 0 }], press: { player: 0, key: 'heavy' } },
      { until: 2.0, holds: [{ move: 0 }, { move: 0 }] },
    ], 3.0);
    return { screen: SCREEN_PLAY };
  }

  // Shot 1: the title. Let the intro run and the embers drift.
  runScript(match, [{ until: 3.0, holds: [{ move: 0 }, { move: 0 }] }], 3.0);
  return { screen: SCREEN_TITLE };
}
