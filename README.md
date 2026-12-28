# Riviera Drive — Italia

An original, browser-based 3D coastal driving game. It takes inspiration from the scenery and atmosphere of the Italian Riviera, with a procedurally-built landscape and original in-game geometry.

## Play online

1. Open this repository's **Settings → Pages**.
2. Under **Build and deployment**, set **Source** to **GitHub Actions**.
3. The included workflow will validate the game and deploy it whenever a commit is pushed to `main`.

Once the first deployment succeeds, play at:

**https://bigfailg-commits.github.io/bigfail/**

## Controls

| Key | Action |
| --- | --- |
| W / ↑ | Accelerate |
| S / ↓ | Brake / reverse |
| A / ← | Steer left |
| D / → | Steer right |
| Space | Handbrake |
| C | Change camera distance |
| R | Reset car at the starting point |
| Esc | Pause / resume |

## Features

- 3D free-roam road through an original Italian-coast-inspired environment.
- Procedural landscape, shoreline, hills, village buildings, trees, rocks, roadside rails, and street lamps.
- Custom modeled sports car with rotating wheels and working steering.
- Arcade driving model with acceleration, braking, reverse, drag, and off-road slowdown.
- Follow camera, speedometer, gear indicator, tachometer, and minimap.
- Procedural asphalt, plaster, roof, stone, grass, and water textures, with roughness and bump detail.
- Real-time shadows and SSAO ambient occlusion, with a setting to disable AO.
- No build step or external asset downloads required; Three.js and its post-processing modules are loaded from jsDelivr.

## Run locally

Open `index.html` through a local static web server (ES modules are not reliably loaded from `file://` URLs). For example:

```bash
python -m http.server 8000
```

Then visit http://localhost:8000.

## Notes

This is an original homage, not a port or exact reproduction of BeamNG.drive's Italy map. It does not include BeamNG source code, map files, vehicle assets, or other proprietary content. The driving model is arcade-style rather than a full soft-body vehicle simulation.
