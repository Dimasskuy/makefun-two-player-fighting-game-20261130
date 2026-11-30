// Hit sparks, embers and the trauma-based screen shake. Particles live in the
// match state so the renderer can paint them; nothing here touches the screen.

/** How many sparks a burst may hold; the pool is allocated once, at boot. */
export const PARTICLE_POOL = 240;

export function createParticles() {
  const pool = [];
  for (let index = 0; index < PARTICLE_POOL; index += 1) {
    pool.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 3, colour: '#ffffff', gravity: 0 });
  }
  return pool;
}

function freeParticle(pool) {
  for (let index = 0; index < pool.length; index += 1) {
    if (!pool[index].active) return pool[index];
  }
  return null;
}

function spawn(pool, x, y, vx, vy, life, size, colour, gravity) {
  const particle = freeParticle(pool);
  if (particle === null) return;
  particle.active = true;
  particle.x = x;
  particle.y = y;
  particle.vx = vx;
  particle.vy = vy;
  particle.life = life;
  particle.maxLife = life;
  particle.size = size;
  particle.colour = colour;
  particle.gravity = gravity;
}

/** A starburst of sparks where a blow lands. */
export function spawnHitSparks(state, x, y, colour, count) {
  const random = state.random;
  for (let index = 0; index < count; index += 1) {
    const angle = random() * Math.PI * 2;
    const speed = 120 + random() * 380;
    spawn(
      state.particles,
      x,
      y,
      Math.cos(angle) * speed,
      Math.sin(angle) * speed - 60,
      0.18 + random() * 0.22,
      2 + random() * 4,
      index % 3 === 0 ? '#ffffff' : colour,
      900,
    );
  }
}

/** A short trail behind a fireball. */
export function spawnEmberTrail(state, x, y, colour) {
  const random = state.random;
  for (let index = 0; index < 2; index += 1) {
    spawn(
      state.particles,
      x + (random() - 0.5) * 10,
      y + (random() - 0.5) * 10,
      (random() - 0.5) * 60,
      -40 - random() * 60,
      0.25 + random() * 0.2,
      2 + random() * 3,
      colour,
      -120,
    );
  }
}

/** Wind streaks behind a dashing fighter. */
export function spawnWindStreaks(state, x, y, colour) {
  const random = state.random;
  for (let index = 0; index < 3; index += 1) {
    spawn(
      state.particles,
      x + (random() - 0.5) * 40,
      y - 40 - random() * 90,
      -160 - random() * 160,
      (random() - 0.5) * 40,
      0.2 + random() * 0.15,
      2 + random() * 2,
      colour,
      0,
    );
  }
}

/** Slow embers drifting up over the harbour, for the stage's living feel. */
export function spawnAmbientEmber(state, random) {
  spawn(
    state.particles,
    60 + random() * 1160,
    640 + random() * 40,
    (random() - 0.5) * 12,
    -14 - random() * 26,
    2.5 + random() * 2,
    1.5 + random() * 2,
    random() < 0.5 ? '#ffb347' : '#ff7a2f',
    -8,
  );
}

/** Advance every live particle one step; dead ones return to the pool. */
export function stepParticles(state, dt) {
  const pool = state.particles;
  for (let index = 0; index < pool.length; index += 1) {
    const particle = pool[index];
    if (!particle.active) continue;
    particle.life -= dt;
    if (particle.life <= 0) {
      particle.active = false;
      continue;
    }
    particle.vy += particle.gravity * dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
  }
}

/** The shake offset for this frame, from trauma: strong at first, dying fast. */
export function shakeOffset(state, random) {
  const trauma = state.trauma;
  if (trauma <= 0) return { x: 0, y: 0 };
  const strength = trauma * trauma * 16;
  return {
    x: (random() * 2 - 1) * strength,
    y: (random() * 2 - 1) * strength,
  };
}

/**
 * The visual reply to a step's EVENT_* flags: sparks where the blow landed
 * (the midpoint between the fighters, chest height). The caller plays sounds.
 */
export function sparkForEvents(state, events) {
  if (!(events & 1) && !(events & 2)) return;
  const first = state.fighters[0];
  const second = state.fighters[1];
  const x = (first.x + second.x) / 2;
  const y = first.y - 105;
  if (events & 1) {
    spawnHitSparks(state, x, y, '#ffb347', 16);
  } else {
    spawnHitSparks(state, x, y, '#7fe3d0', 7);
  }
}
