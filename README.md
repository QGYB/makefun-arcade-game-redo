# Arcbloom

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/QGYB/makefun-arcade-game-redo/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/QGYB/makefun-arcade-game-redo/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

Arcbloom is a one-screen greenhouse defense game. Shoot pests, then shoot the seeds they leave behind to burst nearby pests and erase hostile thorns. A bloom can ignite nearby seeds. Clear the wave and keep your three lives going as long as you can.

## Play

| Control | Action |
| --- | --- |
| WASD or arrow keys | Move |
| Mouse | Aim |
| Hold left mouse button | Fire |
| Space or click | Start |
| R | Start a fresh run immediately |
| P or Esc | Pause or resume |
| M | Toggle sound |

Keep kills close together to raise the multiplier up to 8×. Bloom kills earn a bonus, grazing a thorn earns points, and pickups grant fan shot, rapid fire, or a one-hit shield. Every fifth wave brings a Crown orchid with radial volleys and a boss bounty.

## Run locally

Serve the static files and open `127.0.0.1:8080` in desktop Chrome. The game runs from the local server without internet access, installation, or a build step.

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory game
```

Use `?shot=start&seed=24`, `?shot=play&seed=24`, or `?shot=end&seed=24` to replay the staged browser captures. Use Node 22.18 or later to package the entry.

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Why this game works

- The cabinet shows score, wave, and lives above a single arena. Game over keeps that context and adds final score, best combo, and the last hit.
- Shoot pests and burst their seeds. Saving a seed for a cluster can multiply the next few kills, and bursting one under pressure can clear a path through thorns. The combo meter shows how much time remains to keep a chain.
- Winged hornets draw a dashed lane before lunging, petaled orchids fire volleys, and cracked husks split into grubs. A hit colors the edge of the arena and names its source. The same cabinet supports one-key restarts.
- Arcbloom expands on the sparse single-mechanic dodging of Fault Courier through active aim, different enemy behaviors, chain reactions that change the arena, and upgrades tied to the player's movement decisions.
- Simulation, wave behavior, sprites, cabinet rendering, sound, controls, and capture replays live in separate source files.
