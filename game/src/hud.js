// The heads-up display: names, health bars, the round clock, round pips and
// the special meters. Health bars show a pale ghost that chases the real bar,
// so a hit reads even at a glance.
import { FIELD, FONT, MAX_HP, MAX_METER, PALETTE, ROUNDS_TO_WIN } from './config.js';

const BAR = { width: 480, height: 26, top: 26 };
const METER_BAR = { width: 300, height: 12 };

/** Health shown on screen, eased toward the real value each frame. */
const shownHp = [MAX_HP, MAX_HP];

function barColour(fighter) {
  return fighter.def.colours.meter;
}

function drawHealthBar(context, fighter, index, x, alignRight) {
  const shown = shownHp[index];
  const real = fighter.hp;
  const frac = Math.max(0, real / MAX_HP);
  const ghostFrac = Math.max(0, shown / MAX_HP);
  const y = BAR.top;

  context.fillStyle = PALETTE.hpBack;
  context.fillRect(x, y, BAR.width, BAR.height);
  context.fillStyle = PALETTE.hpGhost;
  if (alignRight) {
    context.fillRect(x + BAR.width * (1 - ghostFrac), y, BAR.width * ghostFrac, BAR.height);
    context.fillStyle = barColour(fighter);
    context.fillRect(x + BAR.width * (1 - frac), y, BAR.width * frac, BAR.height);
  } else {
    context.fillRect(x, y, BAR.width * ghostFrac, BAR.height);
    context.fillStyle = barColour(fighter);
    context.fillRect(x, y, BAR.width * frac, BAR.height);
  }
  context.strokeStyle = 'rgba(247, 234, 216, 0.6)';
  context.lineWidth = 2;
  context.strokeRect(x, y, BAR.width, BAR.height);

  // Name above the bar, and the round pips below it.
  context.font = `700 24px ${FONT}`;
  context.fillStyle = PALETTE.text;
  context.textAlign = alignRight ? 'right' : 'left';
  context.textBaseline = 'alphabetic';
  context.fillText(fighter.def.name, alignRight ? x + BAR.width : x, y - 8);
  context.font = `400 15px ${FONT}`;
  context.fillStyle = PALETTE.muted;
  context.fillText(fighter.def.epithet, alignRight ? x + BAR.width : x, y + BAR.height + 20);

  for (let pip = 0; pip < ROUNDS_TO_WIN; pip += 1) {
    const px = alignRight ? x + BAR.width - 14 - pip * 26 : x + 14 + pip * 26;
    const py = y + BAR.height + 40;
    context.beginPath();
    context.arc(px, py, 8, 0, Math.PI * 2);
    context.fillStyle = pip < fighter.wins ? barColour(fighter) : 'rgba(247, 234, 216, 0.18)';
    context.fill();
    context.strokeStyle = 'rgba(247, 234, 216, 0.5)';
    context.lineWidth = 1.5;
    context.stroke();
  }
}

function drawMeter(context, fighter, index, x, alignRight) {
  const y = FIELD.height - 34;
  const frac = fighter.meter / MAX_METER;
  context.fillStyle = 'rgba(20, 12, 28, 0.8)';
  context.fillRect(x, y, METER_BAR.width, METER_BAR.height);
  context.fillStyle = barColour(fighter);
  if (alignRight) {
    context.fillRect(x + METER_BAR.width * (1 - frac), y, METER_BAR.width * frac, METER_BAR.height);
  } else {
    context.fillRect(x, y, METER_BAR.width * frac, METER_BAR.height);
  }
  context.strokeStyle = 'rgba(247, 234, 216, 0.5)';
  context.lineWidth = 1.5;
  context.strokeRect(x, y, METER_BAR.width, METER_BAR.height);
  const ready = fighter.meter >= 50;
  context.font = `700 15px ${FONT}`;
  context.fillStyle = ready ? PALETTE.text : PALETTE.muted;
  context.textAlign = alignRight ? 'right' : 'left';
  context.textBaseline = 'alphabetic';
  const label = ready ? 'SPECIAL READY — H / /' : 'SPECIAL';
  context.fillText(label, alignRight ? x + METER_BAR.width : x, y - 8);
}

function drawTimer(context, seconds) {
  const cx = FIELD.width / 2;
  const cy = 52;
  context.fillStyle = PALETTE.timerBack;
  context.beginPath();
  context.arc(cx, cy, 34, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = PALETTE.panelEdge;
  context.lineWidth = 3;
  context.stroke();
  context.font = `700 34px ${FONT}`;
  context.fillStyle = seconds <= 10 ? PALETTE.ko : PALETTE.text;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(String(seconds), cx, cy + 1);
}

/** Paint the HUD over the stage. Call once per frame, after the fighters. */
export function drawHud(context, state, seconds) {
  // Ease the ghost bars toward the real health.
  for (let index = 0; index < 2; index += 1) {
    const real = state.fighters[index].hp;
    if (shownHp[index] > real) shownHp[index] = Math.max(real, shownHp[index] - 0.6);
    else shownHp[index] = real;
  }
  drawHealthBar(context, state.fighters[0], 0, 40, false);
  drawHealthBar(context, state.fighters[1], 1, FIELD.width - 40 - BAR.width, true);
  drawTimer(context, seconds);
  context.font = `700 15px ${FONT}`;
  context.fillStyle = PALETTE.muted;
  context.textAlign = 'center';
  context.textBaseline = 'alphabetic';
  context.fillText(`ROUND ${state.round}`, FIELD.width / 2, 122);
  drawMeter(context, state.fighters[0], 0, 40, false);
  drawMeter(context, state.fighters[1], 1, FIELD.width - 40 - METER_BAR.width, true);
}
