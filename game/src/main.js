// Boot and the one loop: input is read every frame, the match advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer
// paints what is there. The game moves between three screens: title, play and
// paused; the round and match banners are drawn from the match phase itself.
//
// ?shot=1..4 (with &seed=N) stages that scene instead of running the loop,
// paints it twice and sets window.__shotReady for a screenshot.
import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createMatch, clockSeconds, EVENT_BLOCK, EVENT_HIT, EVENT_KO, EVENT_ROUND, EVENT_SPECIAL, PHASE_INTRO, PHASE_MATCH_END, resetMatch, resetRound, stepMatch } from './combat.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_REMATCH, blankIntent, createInput } from './input.js';
import { createAudio } from './audio.js';
import { spawnAmbientEmber, sparkForEvents, stepParticles } from './effects.js';
import { createRenderer, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 1;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const match = createMatch(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

/** Play the sounds for a step's events, and paint the sparks for its hits. */
function reactToEvents(events) {
  sparkForEvents(match, events);
  if (events & EVENT_HIT) audio.punch(false);
  else if (events & EVENT_BLOCK) audio.block();
  if (events & EVENT_SPECIAL) audio.special();
  if (events & EVENT_KO) audio.ko();
  if (events & EVENT_ROUND) audio.bell();
}

function runShot(name) {
  const scene = stageShot(name, match);
  let painted = 0;
  function paint() {
    renderer.draw(match, scene.screen, clockSeconds(match));
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();
  let ambientTimer = 0;

  // Screen readers (and anyone watching the page's text) hear the screen changes and each KO.
  function announce(message) {
    status.textContent = message;
  }

  function startMatch() {
    audio.ensure();
    audio.click();
    resetMatch(match);
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Duel Senja. KALA versus BAYU. Round 1.');
  }

  function backToTitle() {
    audio.ensure();
    resetMatch(match);
    screen = SCREEN_TITLE;
    announce('Duel Senja. Press Enter to start.');
  }

  function handleActions() {
    const actions = input.takeActions();
    if (screen === SCREEN_TITLE) {
      if (actions & ACTION_CONFIRM) startMatch();
    } else if (screen === SCREEN_PAUSED) {
      if (actions & (ACTION_PAUSE | ACTION_CONFIRM)) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    } else if (match.phase === PHASE_MATCH_END) {
      if (actions & ACTION_REMATCH) startMatch();
      else if (actions & ACTION_CONFIRM) backToTitle();
    } else if (actions & ACTION_PAUSE) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  }

  function step(intents) {
    const events = stepMatch(match, intents, STEP);
    reactToEvents(events);
    if (events & EVENT_KO) {
      const winner = match.fighters[match.roundWinner] || match.fighters[match.matchWinner];
      if (winner) announce(`${winner.def.name} takes the round.`);
    }
    stepParticles(match, STEP);
    ambientTimer += STEP;
    if (ambientTimer >= 0.5) {
      ambientTimer = 0;
      // A slow ember drifting up over the harbour, for the stage's living feel.
      spawnAmbientEmber(match, match.random);
    }
    // On the title screen the match is a backdrop: loop the intro, never fight.
    if (screen === SCREEN_TITLE && match.phase !== PHASE_INTRO) resetRound(match);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      // Edge presses belong to the first step of this frame only.
      let intents = null;
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        if (intents === null) {
          intents = screen === SCREEN_PLAY ? input.takeIntents() : [blankIntent(), blankIntent()];
        } else {
          intents = [blankIntent(), blankIntent()];
        }
        step(intents);
        accumulator -= STEP;
      }
      // No step ran this frame: the presses stay queued for the next one.
    } else {
      accumulator = 0;
      input.takeIntents();
    }
    renderer.draw(match, screen, clockSeconds(match));
  }

  // Leaving the tab pauses a running game rather than letting the clock run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Duel Senja. KALA versus BAYU. Press Enter to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
