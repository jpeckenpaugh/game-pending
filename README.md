<p align="center">
  <a href="https://www.livive.net/">
    <img src="docs/assets/livive-banner.png" alt="Livive — interactive portfolio of games, AI/ML, vision, language, and dev tools" width="100%">
  </a>
</p>

# game-pending

A zero-build, dependency-free HTML5 Canvas side-scroller. Procedural multi-area
arenas, ladders, wrap portals, three weapons, six tiered power-ups, and a deep
Customize menu — all in vanilla JavaScript ES modules.

[![Pages](https://github.com/jpeckenpaugh/game-pending/actions/workflows/deploy.yml/badge.svg)](https://gp.livive.net/)

**▶ [Play in the browser](https://gp.livive.net/)** — jump, shoot, and spend
power-ups across procedurally generated arenas.

<p align="center">
  <a href="https://gp.livive.net/">
    <img src="docs/assets/gameplay.png" alt="Game Pending gameplay: a customized robot character with shield and drone power-ups in a colorful multi-area arena" width="100%">
  </a>
</p>
<p align="center"><sub><a href="https://gp.livive.net/demos/latest/demo.webm">30-second gameplay demo</a> · <a href="https://gp.livive.net/">Play live</a> · <a href="https://www.livive.net/p/game-pending/">Livive project page</a></sub></p>

## What it is

- **Zero build, zero dependencies.** Plain ES modules and Canvas drawing
  primitives; serve the `html/` directory and play.
- **Procedural arenas.** Expanding worlds with upper platforms, underground
  caves, ladders, and left/right wrap portals with zoomed teleport transitions.
- **Combat sandbox.** Gun, Club, and Wand weapons; five opponent behaviors;
  Boots, Shield, and Drone powers with ten tiers plus Specs and Radar.
- **Playable on touch.** A virtual gamepad (move, jump/glide, shoot, duck,
  dash, pause) appears on phones and tablets—no keyboard required.
- **Deep Customize.** Templates, five color themes, player and opponent parts,
  starting loadout, target FPS, and seeded or random world generation. Until
  you save a loadout, each new run rolls a random theme, weapon, drone, and
  starting bonus package.
- **Tested and published.** A pinned headless Playwright smoke test gates every
  Pages deploy; an optional showcase run records video and a screenshot gallery.

## Quick start

Serve the game from the repository root:

```sh
python3 -m http.server 8000 -d html
```

Then open <http://localhost:8000/>. ES modules require HTTP, not `file://`.

Run the headless browser smoke test (builds the pinned Playwright/Chromium
container):

```sh
./test-runner/run.sh
```

Run the mobile touch smoke test against a phone-sized emulated viewport:

```sh
cd test-runner && npm ci && npm run test:mobile
```

Record the 30-second demo and seven-image gallery instead:

```sh
./test-runner/run.sh --showcase
```

## Documentation

| Doc | Contents |
| --- | --- |
| [Living backlog](docs/backlog.md) | feature candidates, priorities, and product notes |
| [CEO backlog review](docs/backlog-ceo-review.md) | pivot memo and revised product direction |
| [Design brief 001](docs/design/design-brief-001.md) | themes, terrain, enemies, and power-up ideas |
| [Design brief 002](docs/design/design-brief-002.md) | fringe concepts and experimental mechanics |
| [Sprint-002 spec](docs/architecture/sprint-002-spec.md) | implementation spec for approved features |
| [Tech evaluation](docs/architecture/tech-eval-001.md) | dependency, rendering, and tooling decisions |
| [Designer instructions](docs/DESIGNER_INSTRUCTIONS.md) | design-agent brief and constraints |

## Project layout

```
html/           page shell, ES modules, and published demo gallery
html/src/       terrain, player, enemies, weapons, powers, HUD, and menus
test-runner/    pinned Playwright/Chromium smoke and showcase runner
docker/         nginx and dev-container configuration
docs/           design briefs, specs, and product backlog
prompts/        agent briefs used to build the game
todo/           pending design and implementation notes
```

## License

No license has been declared for this repository yet.

-----

[![Mapped by AI-Atlas](https://getaiatlas.com/api/badge/jpeckenpaugh/game-pending)](https://getaiatlas.com/projects/jpeckenpaugh/game-pending)
