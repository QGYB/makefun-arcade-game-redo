import { ARENA, PESTS, TAU, clamp, distance, heading } from './config.js';

export function spawnPest(world, kind, origin) {
  const spec = PESTS[kind];
  const side = Math.floor(world.random() * 4);
  const fraction = 0.06 + world.random() * 0.88;
  const vertical = side < 2;
  const edge = side % 2;
  const x = vertical ? (edge ? ARENA.right - 47 : ARENA.left + 47)
    : ARENA.left + (ARENA.right - ARENA.left) * fraction;
  const y = vertical ? ARENA.top + (ARENA.bottom - ARENA.top) * fraction
    : (edge ? ARENA.bottom - 47 : ARENA.top + 47);
  const hp = spec.hp + (kind === 'queen' ? Math.floor(world.wave / 5 - 1) * 35 : 0);
  world.enemies.push({
    kind, x: origin?.x ?? x, y: origin?.y ?? y, hp, maxHp: hp, radius: spec.radius,
    angle: 0, cooldown: 0.9 + world.random() * 1.4, warmup: origin ? 0.24 : 0.68,
    lunge: 0, winding: false, flash: 0, phase: world.random() * TAU,
  });
}

export function advanceWave(world, dt) {
  if (world.pending === 0 && world.enemies.length === 0) {
    world.breakTime += dt;
    if (world.breakTime < 1.65) return;
    world.score += world.wave * 250;
    world.wave++;
    world.breakTime = 0;
    world.pending = 9 + Math.min(33, world.wave * 4);
    world.spawnClock = 0;
    world.events.push('wave');
  }
  if (!world.pending) return;
  world.spawnClock -= dt;
  if (world.spawnClock > 0) return;
  const wave = world.wave;
  if (wave % 5 === 0 && world.pending === 9 + Math.min(33, wave * 4)) {
    spawnPest(world, 'queen', { x: 505, y: 218 });
    world.enemies.at(-1).warmup = 1.15;
  }
  const number = wave === 1 ? 2 : wave < 4 ? 3 : 4;
  for (let i = 0; i < number && world.pending > 0; i++, world.pending--) {
    const roll = world.random();
    const kind = wave >= 3 && roll < 0.17 ? 'husk'
      : wave >= 2 && roll < 0.39 ? 'hornet'
      : roll < (wave === 1 ? 0.25 : 0.65) ? 'orchid' : 'mite';
    spawnPest(world, kind);
  }
  world.spawnClock = Math.max(0.55, 1.65 - wave * 0.115);
}

function volley(world, pest, count, interval, speed) {
  for (let i = 0; i < count; i++) {
    const angle = pest.angle + (i - (count - 1) / 2) * interval;
    world.thorns.push({
      x: pest.x + Math.cos(angle) * pest.radius,
      y: pest.y + Math.sin(angle) * pest.radius,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      angle, life: 5, cause: PESTS[pest.kind].name + ' volley', grazed: false,
    });
  }
  world.events.push(pest.kind === 'queen' ? 'surge' : 'thorn');
}

export function movePests(world, dt) {
  for (const pest of world.enemies) {
    pest.flash = Math.max(0, pest.flash - dt);
    pest.warmup -= dt;
    if (pest.warmup > 0) continue;
    const spec = PESTS[pest.kind];
    const range = distance(pest, world.player);
    const aim = heading(pest, world.player);
    const acceleration = 1 + Math.min(0.5, (world.wave - 1) * 0.042);
    let speed = spec.speed * acceleration;
    let direction = aim;
    pest.cooldown -= dt;

    if (pest.kind === 'orchid' || pest.kind === 'queen') {
      pest.angle = aim;
      const queen = pest.kind === 'queen';
      const comfort = queen ? 265 : 205;
      if (range < comfort + 90) {
        direction += range < comfort - 45 ? 2.4 : 1.35;
        speed *= 0.72;
      }
      if (pest.cooldown <= 0 && (queen || range < 475)) {
        volley(world, pest, queen ? 15 : 3, queen ? TAU / 15 : 0.23, queen ? 170 : 195);
        if (queen) volley(world, pest, 5, 0.21, 272);
        pest.cooldown = queen ? 1.72 : 1.85 + world.random() * 0.75;
      }
    } else if (pest.kind === 'hornet') {
      pest.winding = false;
      if (pest.lunge > 0) {
        pest.lunge -= dt;
        direction = pest.angle;
        speed = 410;
      } else if (pest.cooldown < 0.52 && range < 440) {
        speed = 0;
        pest.winding = true;
        if (pest.cooldown <= 0) {
          pest.lunge = 0.46;
          pest.cooldown = 2.6;
          pest.winding = false;
        }
      } else {
        pest.angle = aim;
      }
    } else {
      pest.angle = aim;
      direction += Math.sin(world.time * 5 + pest.phase) * 0.19;
    }

    const margin = pest.radius + 4;
    pest.x = clamp(pest.x + Math.cos(direction) * speed * dt, ARENA.left + margin, ARENA.right - margin);
    pest.y = clamp(pest.y + Math.sin(direction) * speed * dt, ARENA.top + margin, ARENA.bottom - margin);
  }
  for (let i = 0; i < world.enemies.length; i++) {
    const a = world.enemies[i];
    for (let j = i + 1; j < world.enemies.length; j++) {
      const b = world.enemies[j];
      const gap = distance(a, b);
      const overlap = (a.radius + b.radius) * 0.83 - gap;
      if (gap < 0.01 || overlap <= 0) continue;
      const dx = (a.x - b.x) / gap * overlap * 0.19;
      const dy = (a.y - b.y) / gap * overlap * 0.19;
      a.x += dx;
      a.y += dy;
      b.x -= dx;
      b.y -= dy;
    }
  }
}
