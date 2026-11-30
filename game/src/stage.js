// The stage: a harbour dock at dusk, drawn entirely in code. Three parallax
// layers — sky and sun, the far shore with ships, the sea — drift a little with
// the camera, and the wooden dock in front never moves, so the fighters read
// against it. `t` is the match clock, for the water shimmer and lantern glow.
import { FIELD, PALETTE } from './config.js';

const SUN = { x: 640, y: 300, radius: 74 };
const LANTERNS = [180, 520, 880, 1160];

/** The camera's midpoint between the fighters, clamped, in world pixels. */
export function cameraX(state) {
  const mid = (state.fighters[0].x + state.fighters[1].x) / 2;
  return Math.max(-30, Math.min(30, (mid - FIELD.width / 2) * 0.08));
}

function drawSky(context, t) {
  const sky = context.createLinearGradient(0, 0, 0, 430);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(0.55, PALETTE.skyMid);
  sky.addColorStop(1, PALETTE.skyLow);
  context.fillStyle = sky;
  context.fillRect(0, 0, FIELD.width, 440);

  // The low sun, with a breathing glow.
  const pulse = 1 + Math.sin(t * 0.8) * 0.04;
  const glow = context.createRadialGradient(SUN.x, SUN.y, 10, SUN.x, SUN.y, 190 * pulse);
  glow.addColorStop(0, PALETTE.sunGlow);
  glow.addColorStop(1, 'rgba(255, 154, 77, 0)');
  context.fillStyle = glow;
  context.fillRect(SUN.x - 200, SUN.y - 200, 400, 400);
  context.fillStyle = PALETTE.sun;
  context.beginPath();
  context.arc(SUN.x, SUN.y, SUN.radius, 0, Math.PI * 2);
  context.fill();

  // Thin clouds, drifting slowly.
  context.fillStyle = 'rgba(247, 234, 216, 0.16)';
  for (let index = 0; index < 5; index += 1) {
    const cx = ((index * 311 + t * 6) % 1500) - 120;
    const cy = 96 + index * 42;
    context.beginPath();
    context.ellipse(cx, cy, 110, 14, 0, 0, Math.PI * 2);
    context.fill();
  }
}

function drawFarShore(context, cam) {
  const ox = -cam * 0.5;
  // Rooftops and masts on the far shore.
  context.fillStyle = '#241a3d';
  context.fillRect(-40 + ox, 356, FIELD.width + 80, 84);
  for (let index = 0; index < 9; index += 1) {
    const bx = 30 + index * 140 + ox;
    const bh = 26 + ((index * 37) % 42);
    context.fillRect(bx, 356 - bh, 96, bh);
    context.beginPath();
    context.moveTo(bx, 356 - bh);
    context.lineTo(bx + 48, 356 - bh - 22);
    context.lineTo(bx + 96, 356 - bh);
    context.fill();
  }
  // Two ships at anchor, masts and hulls.
  for (const shipX of [300 + ox, 950 + ox]) {
    context.fillStyle = '#1b1330';
    context.fillRect(shipX - 2, 300, 4, 60);
    context.fillRect(shipX - 62, 356, 124, 16);
    context.beginPath();
    context.moveTo(shipX - 62, 372);
    context.lineTo(shipX + 62, 372);
    context.lineTo(shipX + 40, 392);
    context.lineTo(shipX - 40, 392);
    context.closePath();
    context.fill();
    context.fillStyle = 'rgba(255, 217, 160, 0.5)';
    context.fillRect(shipX - 2, 318, 26, 18);
  }
}

function drawSea(context, t, cam) {
  const ox = -cam * 0.25;
  context.fillStyle = PALETTE.sea;
  context.fillRect(0, 440, FIELD.width, 90);
  // Sunlight shimmering on the water.
  for (let index = 0; index < 26; index += 1) {
    const y = 448 + index * 1.6;
    const wobble = Math.sin(t * 1.7 + index * 0.9) * 26;
    const width = 120 - index * 3.4;
    context.fillStyle = index % 3 === 0 ? PALETTE.seaLight : 'rgba(255, 154, 77, 0.28)';
    context.fillRect(SUN.x - width / 2 + wobble + ox * 0.4, y, width, 2);
  }
}

function drawDock(context, t) {
  // Wooden planks the fighters stand on.
  context.fillStyle = PALETTE.dock;
  context.fillRect(0, 530, FIELD.width, FIELD.height - 530);
  context.fillStyle = PALETTE.dockDark;
  for (let x = 0; x < FIELD.width; x += 86) {
    context.fillRect(x, 530, 3, FIELD.height - 530);
  }
  context.fillStyle = 'rgba(0, 0, 0, 0.25)';
  for (let y = 560; y < FIELD.height; y += 34) {
    context.fillRect(0, y, FIELD.width, 2);
  }
  // The dock's front edge and its posts.
  context.fillStyle = PALETTE.dockEdge;
  context.fillRect(0, 530, FIELD.width, 10);
  context.fillStyle = PALETTE.dockDark;
  for (const px of [120, 640, 1160]) {
    context.fillRect(px - 14, 530, 28, 96);
    context.fillRect(px - 20, 522, 40, 12);
  }
  // Paper lanterns on poles, glowing warm.
  for (const lx of LANTERNS) {
    const flicker = 0.85 + Math.sin(t * 2.3 + lx) * 0.15;
    context.strokeStyle = '#2a1a12';
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(lx, 530);
    context.lineTo(lx, 452);
    context.stroke();
    const glow = context.createRadialGradient(lx, 470, 4, lx, 470, 54 * flicker);
    glow.addColorStop(0, 'rgba(255, 179, 71, 0.55)');
    glow.addColorStop(1, 'rgba(255, 179, 71, 0)');
    context.fillStyle = glow;
    context.fillRect(lx - 60, 410, 120, 120);
    context.fillStyle = PALETTE.lantern;
    context.beginPath();
    context.ellipse(lx, 470, 16, 22, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#8e2f1c';
    context.fillRect(lx - 16, 446, 32, 5);
    context.fillRect(lx - 16, 489, 32, 5);
  }
}

/** Paint the whole stage behind the fighters. */
export function drawStage(context, state) {
  const t = state.time;
  const cam = cameraX(state);
  drawSky(context, t);
  drawFarShore(context, cam);
  drawSea(context, t, cam);
  drawDock(context, t);
}
