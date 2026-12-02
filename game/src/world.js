import { ARENA, BLOOM_RADIUS, CHAIN_TIME, DANGER, LIME, LIVES, MINT, PESTS, SPEED, TAU,
  UPGRADES, clamp, distance, heading, seededRandom } from './config.js';
import { advanceWave, movePests, spawnPest } from './enemies.js';

export function newRun(seed) {
  return {
    random: seededRandom(seed), scatter: seededRandom(seed ^ 0x7ce42b),
    player: { x: 504, y: 458, angle: -Math.PI / 2, guard: 0, weapon: null, boost: 0, shield: false },
    enemies: [], bolts: [], thorns: [], seeds: [], drops: [], particles: [], rings: [], labels: [], events: [],
    time: 0, wave: 1, score: 0, lives: LIVES, pending: 13, spawnClock: 0.35, breakTime: 0,
    streak: 0, chainTime: 0, bestChain: 1, kills: 0, blooms: 0, grazes: 0, fireClock: 0,
    shake: 0, damage: 0, cause: '', shotCount: 0,
  };
}

export const multiplier = world => Math.min(8, 1 + Math.floor(world.streak / 2));
const inside = (object, extra = 0) => object.x > ARENA.left - extra && object.x < ARENA.right + extra
  && object.y > ARENA.top - extra && object.y < ARENA.bottom + extra;

function sparks(world, x, y, color, count, force) {
  for (let i = 0; i < count; i++) {
    const angle = world.scatter() * TAU;
    const speed = force * (0.22 + world.scatter() * 0.85);
    world.particles.push({
      x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      color, life: 0.2 + world.scatter() * 0.44, size: 1 + world.scatter() * 4,
    });
  }
}

function label(world, object, text, color) {
  world.labels.push({ x: object.x, y: object.y - 16, text, color, life: 1.1 });
}

function score(world, value, object, caption, color = LIME) {
  const points = value * multiplier(world);
  world.score += points;
  label(world, object, (caption ? caption + '  ' : '') + '+' + points, color);
}

function removePest(world, pest, bloom) {
  world.kills++;
  world.streak++;
  world.chainTime = CHAIN_TIME;
  world.bestChain = Math.max(world.bestChain, multiplier(world));
  score(world, PESTS[pest.kind].points + (bloom ? 65 : 0), pest, pest.kind === 'queen' ? 'CROWN DOWN' : '');
  sparks(world, pest.x, pest.y, PESTS[pest.kind].color, pest.kind === 'queen' ? 70 : 20, 185);
  world.shake = Math.max(world.shake, pest.kind === 'queen' ? 18 : 3);
  world.events.push('kill');
  if (pest.kind === 'husk') {
    spawnPest(world, 'grub', { x: pest.x - 17, y: pest.y + 8 });
    spawnPest(world, 'grub', { x: pest.x + 17, y: pest.y - 8 });
  }
  if (pest.kind !== 'grub') {
    world.seeds.push({ x: pest.x, y: pest.y, life: 10, age: 0, fuse: null });
  }
  if (world.kills % 8 === 0 || pest.kind === 'queen') {
    const kind = ['fan', 'rush', 'shell'][(Math.ceil(world.kills / 8) - 1) % 3];
    world.drops.push({ x: pest.x, y: pest.y, kind, life: 9 });
  }
}

function damagePest(world, pest, amount, bloom = false) {
  if (pest.hp <= 0 || pest.warmup > 0.15) return;
  pest.hp -= amount;
  pest.flash = 0.08;
  if (pest.hp <= 0) removePest(world, pest, bloom);
  else if (!bloom) sparks(world, pest.x, pest.y, MINT, 4, 85);
}

export function burstSeeds(world, dt) {
  for (const seed of world.seeds) {
    seed.age += dt;
    seed.life -= dt;
    if (seed.fuse === null || seed.life <= 0) continue;
    seed.fuse -= dt;
    if (seed.fuse > 0) continue;
    seed.life = 0;
    world.blooms++;
    world.rings.push({ x: seed.x, y: seed.y, life: 0.55, max: BLOOM_RADIUS, color: LIME });
    sparks(world, seed.x, seed.y, LIME, 43, 315);
    world.events.push('bloom');
    world.shake = Math.max(world.shake, 7);
    for (const pest of world.enemies) {
      if (distance(pest, seed) < BLOOM_RADIUS + pest.radius * 0.35) damagePest(world, pest, 8, true);
    }
    for (const other of world.seeds) {
      if (other.life > 0 && other.age > 0.11 && other.fuse === null && distance(seed, other) < BLOOM_RADIUS) {
        other.fuse = 0.13;
      }
    }
    world.thorns = world.thorns.filter(thorn => distance(seed, thorn) > BLOOM_RADIUS);
  }
  world.seeds = world.seeds.filter(seed => seed.life > 0);
}

function fire(world, dt, input) {
  world.fireClock = Math.max(0, world.fireClock - dt);
  if (!input.fire || world.fireClock > 0) return;
  const player = world.player;
  const offsets = player.weapon === 'fan' ? [-0.19, 0, 0.19] : [0];
  world.fireClock = player.weapon === 'rush' ? 0.068 : 0.122;
  for (const offset of offsets) {
    const angle = player.angle + offset;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    world.bolts.push({ x: player.x + dx * 25, y: player.y + dy * 25, vx: dx * 790, vy: dy * 790, angle });
  }
  world.shotCount++;
  world.events.push('fire');
}

function moveBolts(world, dt) {
  world.bolts = world.bolts.filter(bolt => {
    bolt.x += bolt.vx * dt;
    bolt.y += bolt.vy * dt;
    if (!inside(bolt)) return false;
    const pest = world.enemies.find(target => target.hp > 0 && target.warmup <= 0.15 && distance(bolt, target) < target.radius + 3);
    if (pest) {
      damagePest(world, pest, 1);
      return false;
    }
    const seed = world.seeds.find(target => target.life > 0 && target.age > 0.25 && distance(bolt, target) < 14);
    if (!seed) return true;
    seed.fuse ??= 0.075;
    return false;
  });
}

function takeHit(world, cause) {
  const player = world.player;
  if (player.guard > 0 || !world.lives) return;
  if (player.shield) {
    player.shield = false;
    player.guard = 0.5;
    label(world, player, 'SHIELD BROKEN', MINT);
    world.events.push('pickup');
    return;
  }
  world.lives--;
  world.cause = cause;
  world.streak = 0;
  world.chainTime = 0;
  player.guard = 1.9;
  world.shake = 15;
  world.damage = 1;
  world.events.push('hit');
  sparks(world, player.x, player.y, DANGER, 36, 270);
  world.rings.push({ x: player.x, y: player.y, life: 0.54, max: 110, color: DANGER });
}

function moveThorns(world, dt) {
  world.thorns = world.thorns.filter(thorn => {
    thorn.x += thorn.vx * dt;
    thorn.y += thorn.vy * dt;
    thorn.life -= dt;
    if (!inside(thorn, 8) || thorn.life <= 0) return false;
    const gap = distance(thorn, world.player);
    if (gap < 17) {
      takeHit(world, thorn.cause);
      return false;
    }
    if (gap < 35 && !thorn.grazed && world.player.guard <= 0 && world.lives) {
      thorn.grazed = true;
      world.grazes++;
      world.chainTime = Math.max(world.chainTime, 0.7);
      score(world, 35, world.player, 'GRAZE', MINT);
    }
    return true;
  });
}

function collectUpgrades(world, dt) {
  const player = world.player;
  world.drops = world.drops.filter(drop => {
    drop.life -= dt;
    if (drop.life <= 0) return false;
    if (distance(drop, player) > 27 || !world.lives) return true;
    if (drop.kind === 'shell') player.shield = true;
    else {
      player.weapon = drop.kind;
      player.boost = 9;
    }
    score(world, 150, drop, UPGRADES[drop.kind].name.toUpperCase(), UPGRADES[drop.kind].color);
    world.events.push('pickup');
    return false;
  });
}

function animateEffects(world, dt) {
  for (const particle of world.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vx *= 0.965;
    particle.vy *= 0.965;
  }
  for (const tag of world.labels) tag.y -= dt * 25;
  for (const layer of ['particles', 'rings', 'labels']) {
    world[layer] = world[layer].filter(item => (item.life -= dt) > 0);
  }
}

export function stepRun(world, input, dt) {
  world.events.length = 0;
  if (!world.lives) return;
  world.time += dt;
  world.damage = Math.max(0, world.damage - dt * 0.55);
  world.shake = Math.max(0, world.shake - dt * 48);
  world.chainTime = Math.max(0, world.chainTime - dt);
  if (!world.chainTime) world.streak = 0;
  const player = world.player;
  player.guard = Math.max(0, player.guard - dt);
  player.boost = Math.max(0, player.boost - dt);
  if (!player.boost) player.weapon = null;
  const scale = SPEED * dt / Math.max(1, Math.hypot(input.x, input.y));
  player.x = clamp(player.x + input.x * scale, ARENA.left + 19, ARENA.right - 19);
  player.y = clamp(player.y + input.y * scale, ARENA.top + 19, ARENA.bottom - 19);
  player.angle = heading(player, input.aim);
  animateEffects(world, dt);
  advanceWave(world, dt);
  fire(world, dt, input);
  movePests(world, dt);
  moveBolts(world, dt);
  burstSeeds(world, dt);
  world.enemies = world.enemies.filter(pest => pest.hp > 0);
  moveThorns(world, dt);
  for (const pest of world.enemies) {
    if (pest.warmup <= 0 && distance(player, pest) < pest.radius + 10) {
      takeHit(world, PESTS[pest.kind].name + (pest.lunge > 0 ? ' lunge' : ' contact'));
    }
  }
  collectUpgrades(world, dt);
}
