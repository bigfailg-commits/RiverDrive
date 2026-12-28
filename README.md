# Riviera Drive — Italia

An original browser-based 3D driving game set on a procedurally generated Italian-coast-inspired route. Built with Three.js, Vite, and native JavaScript modules.

## Play online

https://bigfailg-commits.github.io/RiverDrive/

The source-branch GitHub Pages site serves the modular app directly with relative paths and an import map. The CI workflow separately verifies that the Vite production build succeeds.

## Project structure

- index.html — minimal entry point and import map
- package.json — dependencies and development scripts
- vite.config.js — Vite build configuration
- public/ — static files such as future map, sound, and image assets
- src/main.js — application bootstrap
- src/core/ — game lifecycle, renderer, post-processing, and keyboard input
- src/world/ — road spline, terrain, village, vegetation, lighting, and procedural PBR-style materials
- src/vehicle/ — vehicle model and driving controller
- src/ui/ — menus, settings, HUD, speedometer, and minimap
- src/styles/ — application styling

## Run locally

Requires Node.js 20 or newer.

1. Run `npm install`.
2. Run `npm run dev`.
3. Open the local URL printed by Vite.

Create a production build with `npm run build` and inspect it with `npm run preview`.

## Controls

| Key | Action |
| --- | --- |
| W / Up | Accelerate |
| S / Down | Brake / reverse |
| A / Left | Steer left |
| D / Right | Steer right |
| Space | Handbrake |
| C | Change camera distance |
| R | Reset vehicle at the starting point |
| Esc | Pause / resume |

## Current features

- Original coastal road spline, switchbacks, road markings, roadside barriers, and a minimap.
- Generated Italian-coast-inspired terrain, water, rock formations, cypress trees, and pastel village buildings.
- Custom modeled sports car with steering and rotating wheels.
- Arcade driving model with throttle, braking, reverse, drag, and off-road slowdown.
- Chase and wide camera modes, speed readout, gear indicator, and pause/settings menus.
- Procedural asphalt, plaster, roof, stone, grass, and water maps with bump and roughness detail.
- Real-time shadows and SSAO ambient occlusion.
- High/performance rendering setting.

## Project note

This is an original homage to the atmosphere of the Italian map in BeamNG.drive, not a direct reproduction. It contains no BeamNG map files, source code, or proprietary assets. The current vehicle controller is arcade-style, not a soft-body vehicle simulation.
