export const WIDTH = 1280;
export const HEIGHT = 800;
export const ARENA = { left: 32, top: 126, right: 986, bottom: 727 };
export const STEP = 1 / 60;
export const LIVES = 3;
export const SPEED = 252;
export const BLOOM_RADIUS = 130;
export const CHAIN_TIME = 4.5;
export const INK = '#0a1016';
export const PAPER = '#efffdc';
export const MINT = '#80ffe0';
export const LIME = '#d5ff62';
export const DANGER = '#ff6689';
export const TAU = Math.PI * 2;

export const PESTS = {
  mite: { name: 'Razor mite', color: '#ff8066', radius: 17, hp: 2, speed: 104, points: 110 },
  orchid: { name: 'Spore orchid', color: '#ee9bff', radius: 23, hp: 4, speed: 84, points: 240 },
  hornet: { name: 'Glass hornet', color: '#ffcb69', radius: 20, hp: 3, speed: 125, points: 220 },
  husk: { name: 'Split husk', color: '#acb4ff', radius: 27, hp: 5, speed: 80, points: 260 },
  grub: { name: 'Husk grub', color: '#acb4ff', radius: 10, hp: 1, speed: 153, points: 60 },
  queen: { name: 'Crown orchid', color: '#ff86ca', radius: 53, hp: 95, speed: 57, points: 3500 },
};

export const UPGRADES = {
  fan: { name: 'Fan shot', color: MINT },
  rush: { name: 'Rapid fire', color: '#ffcf67' },
  shell: { name: 'Bark shield', color: '#aeb7ff' },
};

export const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const heading = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);

export function seededRandom(seed) {
  let value = seed >>> 0;
  return () => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return value / 4294967296;
  };
}
