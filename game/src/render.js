// Drawing only: the match state and the current screen in, pixels out. The
// 1280x720 playfield is scaled to fit the window and centred, the margin filled
// with the backdrop colour. Fighters are drawn in code — pose, squash and
// stretch, white flash on a hit — over the harbour stage, then the HUD, then
// the panel for the screen the game is on.
import { FIELD, FONT, PALETTE } from './config.js';
import { PHASE_INTRO, PHASE_MATCH_END, PHASE_ROUND_END } from './combat.js';
import { STATE_ATTACK, STATE_BLOCK, STATE_BLOCKSTUN, STATE_DASH, STATE_HIT, STATE_JUMP, STATE_KO, STATE_WALK, STATE_WIN, attackPhase } from './fighter.js';
import { drawStage } from './stage.js';
import { drawHud } from './hud.js';
import { shakeOffset } from './effects.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';

/** Seconds a round banner stays big before it shrinks away. */
const BANNER_TIME = 1.1;

function limb(context, x0, y0, x1, y1, width, colour) {
  context.strokeStyle = colour;
  context.lineWidth = width;
  context.lineCap = 'round';
  context.beginPath();
  context.moveTo(x0, y0);
  context.lineTo(x1, y1);
  context.stroke();
}

/**
 * Draw one fighter at (x, y = feet). The pose comes from its state and its
 * animation clock: idle bob, walk cycle, jump tuck, block guard, punch reach,
 * hit recoil, KO on the floor, winner's raised arm. Squash and stretch bend
 * the whole body on jumps and landings; a white flash covers a fresh hit.
 */
function drawFighter(context, fighter, time) {
  const c = fighter.def.colours;
  const build = fighter.def.build;
  const facing = fighter.facing;
  const state = fighter.state;
  const anim = fighter.animTime;

  // Squash (+) and stretch (−): 1 is the body's rest shape.
  const squash = fighter.squash;
  const scaleY = 1 - squash;
  const scaleX = 1 + squash * 0.7;

  context.save();
  context.translate(fighter.x, fighter.y);
  context.scale(facing * scaleX, scaleY);

  // Shadow on the dock.
  context.fillStyle = PALETTE.shadow;
  context.beginPath();
  context.ellipse(0, 2, 42, 8, 0, 0, Math.PI * 2);
  context.fill();

  const bob = state === STATE_WALK ? Math.abs(Math.sin(anim * 10)) * 3 : Math.sin(anim * 2.2) * 2;
  const hipY = -78 + bob;
  const shoulderY = hipY - 42;
  const headY = shoulderY - 22;

  // Legs: stance, walk cycle, jump tuck, KO flat.
  const legSwing = state === STATE_WALK ? Math.sin(anim * 10) * 16 : 0;
  if (state === STATE_KO) {
    // Lying flat, facing up.
    context.fillStyle = c.pants;
    context.fillRect(-58, -16, 116, 18);
    context.fillStyle = c.gi;
    context.fillRect(-52, -34, 88, 20);
    context.fillStyle = c.skin;
    context.beginPath();
    context.arc(48, -26, build.head, 0, Math.PI * 2);
    context.fill();
  } else {
    const frontFoot = state === STATE_JUMP ? 14 : 26 + legSwing;
    const backFoot = state === STATE_JUMP ? -6 : -24 - legSwing;
    const kneeY = hipY + 22;
    limb(context, 0, hipY, frontFoot * 0.6, kneeY, 11, c.pants);
    limb(context, frontFoot * 0.6, kneeY, frontFoot, -2, 10, c.pants);
    limb(context, 0, hipY, backFoot * 0.6, kneeY, 11, c.pants);
    limb(context, backFoot * 0.6, kneeY, backFoot, -2, 10, c.pants);
    // Feet.
    context.fillStyle = '#241a12';
    context.fillRect(frontFoot - 8, -8, 20, 8);
    context.fillRect(backFoot - 8, -8, 20, 8);
  }

  if (state !== STATE_KO) {
    // Torso: a tapered gi, belt, trim.
    context.fillStyle = c.gi;
    context.beginPath();
    context.moveTo(-build.waist / 2, hipY);
    context.lineTo(-build.shoulders / 2, shoulderY);
    context.lineTo(build.shoulders / 2, shoulderY);
    context.lineTo(build.waist / 2, hipY);
    context.closePath();
    context.fill();
    context.fillStyle = c.giDark;
    context.fillRect(-build.waist / 2 - 2, hipY - 8, build.waist + 4, 9);
    context.fillStyle = c.trim;
    context.fillRect(-build.waist / 2 - 2, hipY - 8, build.waist + 4, 3);

    // Arms: guard, punch reach, block wall, winner's raise.
    const reach = attackReach(fighter);
    if (state === STATE_WIN) {
      limb(context, build.shoulders / 2, shoulderY + 4, 34, shoulderY - 44, 10, c.gi);
      limb(context, 34, shoulderY - 44, 40, shoulderY - 62, 9, c.skin);
      limb(context, -build.shoulders / 2, shoulderY + 4, -30, shoulderY + 18, 10, c.gi);
    } else if (state === STATE_BLOCK || state === STATE_BLOCKSTUN) {
      limb(context, build.shoulders / 2, shoulderY + 4, 30, shoulderY + 2, 10, c.gi);
      limb(context, 30, shoulderY + 2, 26, shoulderY - 26, 9, c.skin);
      limb(context, -build.shoulders / 2, shoulderY + 4, 24, shoulderY + 8, 10, c.gi);
      limb(context, 24, shoulderY + 8, 20, shoulderY - 18, 9, c.skin);
    } else if (reach > 0) {
      // The striking arm, stretched toward the foe.
      limb(context, build.shoulders / 2, shoulderY + 4, build.shoulders / 2 + reach * 0.55, shoulderY + 2, 10, c.gi);
      limb(context, build.shoulders / 2 + reach * 0.55, shoulderY + 2, build.shoulders / 2 + reach, shoulderY, 9, c.skin);
      limb(context, -build.shoulders / 2, shoulderY + 4, -26, shoulderY + 20, 10, c.gi);
    } else {
      const guard = state === STATE_HIT ? -14 : 0;
      const swing = state === STATE_WALK ? Math.sin(anim * 10) * 8 : 0;
      limb(context, build.shoulders / 2, shoulderY + 4, 26 + swing, shoulderY + 16 + guard, 10, c.gi);
      limb(context, 26 + swing, shoulderY + 16 + guard, 34 + swing, shoulderY - 2 + guard, 9, c.skin);
      limb(context, -build.shoulders / 2, shoulderY + 4, -22 - swing, shoulderY + 18, 10, c.gi);
      limb(context, -22 - swing, shoulderY + 18, -28 - swing, shoulderY + 2, 9, c.skin);
    }

    // Head, headband, and each fighter's mark: KALA's flame crest, BAYU's scarf.
    const lean = state === STATE_HIT ? -10 : state === STATE_ATTACK ? 6 : 0;
    context.fillStyle = c.skin;
    context.beginPath();
    context.arc(lean, headY, build.head, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = c.hair;
    context.beginPath();
    context.arc(lean - 2, headY - 4, build.head - 2, Math.PI * 0.95, Math.PI * 2.05);
    context.fill();
    context.fillStyle = c.trim;
    context.fillRect(lean - build.head, headY - 8, build.head * 2, 5);
    if (fighter.def.id === 'kala') {
      context.fillStyle = c.crest;
      context.beginPath();
      context.moveTo(lean - 8, headY - 14);
      context.lineTo(lean, headY - 34 - Math.sin(anim * 6) * 3);
      context.lineTo(lean + 9, headY - 14);
      context.closePath();
      context.fill();
    } else {
      // Scarf tails streaming behind.
      const wave = Math.sin(anim * 5) * 6;
      context.fillStyle = c.crest;
      context.beginPath();
      context.moveTo(lean - build.head + 2, headY - 2);
      context.lineTo(lean - build.head - 26, headY + 6 + wave);
      context.lineTo(lean - build.head - 22, headY + 14 + wave);
      context.lineTo(lean - build.head + 2, headY + 8);
      context.closePath();
      context.fill();
    }

    // White flash over the body for a fresh hit.
    if (fighter.flash > 0) {
      context.globalAlpha = Math.min(1, fighter.flash / 0.12) * 0.85;
      context.fillStyle = '#ffffff';
      context.beginPath();
      context.arc(lean, headY, build.head, 0, Math.PI * 2);
      context.fill();
      context.fillRect(-build.shoulders / 2, shoulderY, build.shoulders, hipY - shoulderY);
      context.globalAlpha = 1;
    }
  }
  context.restore();
}

/** How far the striking arm reaches right now, in pixels from the shoulder. */
function attackReach(fighter) {
  if (fighter.state !== STATE_ATTACK || fighter.attack === null) return 0;
  const phase = attackPhase(fighter);
  if (phase === null) return 0;
  const move = fighter.attack.move;
  if (phase === 'startup') return 12;
  if (phase === 'active') return fighter.attack.key === 'heavy' ? 62 : move.kind === 'dash' ? 40 : 46;
  return 24;
}

function drawProjectile(context, shot, time) {
  const flicker = 0.9 + Math.sin(time * 28 + shot.x * 0.05) * 0.1;
  const glow = context.createRadialGradient(shot.x, shot.y, 2, shot.x, shot.y, 34);
  glow.addColorStop(0, 'rgba(255, 220, 140, 0.95)');
  glow.addColorStop(0.4, 'rgba(255, 122, 47, 0.7)');
  glow.addColorStop(1, 'rgba(255, 122, 47, 0)');
  context.fillStyle = glow;
  context.beginPath();
  context.arc(shot.x, shot.y, 34 * flicker, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = '#ffe9b0';
  context.beginPath();
  context.arc(shot.x, shot.y, 11, 0, Math.PI * 2);
  context.fill();
}

function drawParticles(context, state) {
  const pool = state.particles;
  for (let index = 0; index < pool.length; index += 1) {
    const particle = pool[index];
    if (!particle.active) continue;
    context.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    context.fillStyle = particle.colour;
    context.fillRect(particle.x - particle.size / 2, particle.y - particle.size / 2, particle.size, particle.size);
  }
  context.globalAlpha = 1;
}

function drawBanner(context, text, sub, big) {
  context.save();
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.font = `900 ${big ? 84 : 64}px ${FONT}`;
  context.shadowColor = 'rgba(0, 0, 0, 0.6)';
  context.shadowBlur = 18;
  context.fillStyle = PALETTE.text;
  context.fillText(text, FIELD.width / 2, 300);
  context.shadowBlur = 0;
  if (sub) {
    context.font = `700 26px ${FONT}`;
    context.fillStyle = PALETTE.trim || PALETTE.muted;
    context.fillText(sub, FIELD.width / 2, 356);
  }
  context.restore();
}

function drawPanel(context, title, lines, prompt) {
  const width = 760;
  const lineHeight = 32;
  const height = 150 + lines.length * lineHeight + 80;
  const x = (FIELD.width - width) / 2;
  const y = (FIELD.height - height) / 2;
  context.fillStyle = 'rgba(12, 8, 20, 0.72)';
  context.fillRect(0, 0, FIELD.width, FIELD.height);
  context.fillStyle = PALETTE.panel;
  context.fillRect(x, y, width, height);
  context.strokeStyle = PALETTE.panelEdge;
  context.lineWidth = 3;
  context.strokeRect(x, y, width, height);
  context.textAlign = 'center';
  context.textBaseline = 'alphabetic';
  context.font = `900 52px ${FONT}`;
  context.fillStyle = PALETTE.text;
  context.fillText(title, FIELD.width / 2, y + 84);
  context.font = `400 21px ${FONT}`;
  context.fillStyle = PALETTE.muted;
  for (let index = 0; index < lines.length; index += 1) {
    context.fillText(lines[index], FIELD.width / 2, y + 140 + index * lineHeight);
  }
  context.font = `700 24px ${FONT}`;
  context.fillStyle = PALETTE.lantern;
  context.fillText(prompt, FIELD.width / 2, y + height - 36);
}

const TITLE_CONTROLS = [
  'P1 — KALA:  A / D gerak · W lompat · S block · F jab · G heavy · H special',
  'P2 — BAYU:  ← / → gerak · ↑ lompat · ↓ block · , jab · . heavy · / special',
  'Ketuk arah dua kali untuk dash.  P pause · R rematch · Enter mulai',
  '',
  'Jab cepat, heavy jauh dan keras, special isi meter dari pukulan.',
  'Block menahan damage jadi serpihan. Best-of-3 ronde, 60 detik per ronde.',
];

const PAUSED_CONTROLS = [
  'P1 — KALA:  A / D gerak · W lompat · S block · F jab · G heavy · H special',
  'P2 — BAYU:  ← / → gerak · ↑ lompat · ↓ block · , jab · . heavy · / special',
  '',
  'Ketuk arah dua kali untuk dash.  P / Esc lanjut.',
];

/** Paint one frame: the stage, the fighters, the HUD, then the screen's panel. */
export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function draw(state, screen, seconds) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    const shake = shakeOffset(state, state.random);
    context.setTransform(view.scale, 0, 0, view.scale, view.x + shake.x * view.scale, view.y + shake.y * view.scale);

    drawStage(context, state);
    for (const fighter of state.fighters) drawFighter(context, fighter, state.time);
    for (const shot of state.projectiles) drawProjectile(context, shot, state.time);
    drawParticles(context, state);
    drawHud(context, state, seconds);

    if (screen === SCREEN_TITLE) {
      drawPanel(context, 'DUEL SENJA', TITLE_CONTROLS, 'Tekan ENTER untuk mulai');
      return;
    }
    if (screen === SCREEN_PAUSED) {
      drawPanel(context, 'Jeda', PAUSED_CONTROLS, 'Tekan P untuk lanjut');
      return;
    }
    if (state.phase === PHASE_INTRO) {
      const label = state.phaseTime < BANNER_TIME ? `ROUND ${state.round}` : 'FIGHT!';
      drawBanner(context, label, null, state.phaseTime < BANNER_TIME);
    } else if (state.phase === PHASE_ROUND_END) {
      const winner = state.fighters[state.roundWinner];
      const text = state.roundWinner >= 0 ? `${winner.def.name} TAKES THE ROUND` : 'DRAW — ROUND REPLAYED';
      drawBanner(context, text, state.roundWinner >= 0 ? winner.def.epithet : null, false);
    } else if (state.phase === PHASE_MATCH_END) {
      const winner = state.fighters[state.matchWinner];
      drawPanel(
        context,
        `${winner.def.name} WINS THE MATCH`,
        [`${winner.def.epithet} takes it ${winner.wins} — ${state.fighters[1 - state.matchWinner].wins}.`, '', 'Duel Senja — KALA vs BAYU, harbour at dusk.'],
        'Tekan R untuk rematch · Enter untuk judul',
      );
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
