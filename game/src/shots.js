import { ARENA, BLOOM_RADIUS, LIME, SPEED, STEP, TAU, clamp, distance } from './config.js';
import { multiplier, stepRun } from './world.js';

const directions = Array.from({ length: 12 }, (_, index) => ({
  x: Math.cos(index * TAU / 12), y: Math.sin(index * TAU / 12),
}));
directions.push({ x: 0, y: 0 });

function chooseDirection(world) {
  const player = world.player;
  const pickup = world.drops.find(drop => distance(drop, player) < 205);
  const orbit = {
    x: 505 + Math.cos(world.time * 0.48) * 270,
    y: 422 + Math.sin(world.time * 0.48) * 175,
  };
  let best = -Infinity;
  let choice = directions[0];
  for (const direction of directions) {
    let merit = 0;
    for (const time of [0.14, 0.31, 0.53]) {
      const future = {
        x: clamp(player.x + direction.x * SPEED * time, ARENA.left + 22, ARENA.right - 22),
        y: clamp(player.y + direction.y * SPEED * time, ARENA.top + 22, ARENA.bottom - 22),
      };
      merit -= distance(future, pickup || orbit) * 0.04;
      for (const pest of world.enemies) {
        const speed = pest.lunge > 0 ? 400 : 115;
        const estimate = {
          x: pest.x + Math.cos(pest.angle) * speed * time,
          y: pest.y + Math.sin(pest.angle) * speed * time,
        };
        const room = distance(future, estimate) - pest.radius;
        if (room < 106) merit -= (106 - room) * (room < 38 ? 4 : 0.48);
      }
      for (const thorn of world.thorns) {
        const room = distance(future, { x: thorn.x + thorn.vx * time, y: thorn.y + thorn.vy * time });
        if (room < 53) merit -= (53 - room) * 2;
      }
    }
    if (merit > best) {
      best = merit;
      choice = direction;
    }
  }
  return choice;
}

export function pilot(world) {
  const player = world.player;
  let priority = -Infinity;
  let aim = { x: player.x + 100, y: player.y };
  for (const pest of world.enemies) {
    if (pest.warmup > 0.15) continue;
    const range = distance(pest, player);
    const merit = 180 - range * 0.46 + (pest.kind === 'queen' ? 45 : 0);
    if (merit <= priority) continue;
    priority = merit;
    const lead = pest.kind === 'orchid' || pest.kind === 'queen' ? pest.angle + 1.35 : pest.angle;
    aim = {
      x: pest.x + Math.cos(lead) * range * 0.105,
      y: pest.y + Math.sin(lead) * range * 0.105,
    };
  }
  for (const seed of world.seeds) {
    if (seed.fuse !== null || seed.age < 0.28) continue;
    const nearby = world.enemies.filter(pest => distance(pest, seed) < BLOOM_RADIUS - 7).length;
    if (!nearby) continue;
    const merit = 125 + nearby * 39 - distance(seed, player) * 0.37;
    if (merit <= priority) continue;
    priority = merit;
    aim = seed;
  }
  return { ...chooseDirection(world), aim, fire: priority > -Infinity };
}

function coverMerit(world) {
  const queen = world.enemies.find(pest => pest.kind === 'queen');
  const rings = world.rings.filter(ring => ring.life > 0.18 && ring.color === LIME);
  const centralBlooms = rings.reduce((sum, ring) => sum + Math.min(125, ring.x - ARENA.left,
    ARENA.right - ring.x, ring.y - ARENA.top, ARENA.bottom - ring.y) / 125, 0);
  return world.wave * 16 + Number(Boolean(queen)) * 55 + world.lives * 15
    + multiplier(world) * 3 + centralBlooms * 28 + world.enemies.length
    + Math.min(30, world.thorns.length) * 0.6 + world.bolts.length * 2
    + Math.min(110, world.particles.length) / 9 - world.damage * 50
    - Math.abs(480 - world.player.x) / 90;
}

function freezeFrame(world, aim) {
  const { random, scatter, ...drawable } = world;
  return { world: structuredClone(drawable), screen: 'play', aim: { x: aim.x, y: aim.y } };
}

export function stageScene(world, name) {
  if (name === 'start') return { world, screen: 'title', time: 1.6 };
  const cover = name === 'play';
  let strongest = -Infinity;
  let frame;
  let input = pilot(world);
  for (let tick = 0; tick < 60 * 90 && world.lives; tick++) {
    if (tick % 3 === 0) {
      input = !cover && world.time > 25
        ? { x: 0, y: 0, aim: { x: 509, y: 300 }, fire: false }
        : pilot(world);
    }
    stepRun(world, input, STEP);
    if (!cover) continue;
    if (world.wave > 5) break;
    if (!world.lives) continue;
    const merit = coverMerit(world);
    if (merit > strongest) {
      strongest = merit;
      frame = freezeFrame(world, input.aim);
    }
  }
  return frame ?? { world, screen: world.lives > 0 ? 'play' : 'over', aim: input.aim };
}
