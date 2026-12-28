# Riviera Drive — Italia

Riviera Drive is an original browser-based 3D free-roam driving project set in a fictional Mediterranean region inspired by the look and geography of the Italian coast. It is built with Three.js, native JavaScript modules and Vite.

## Play online

https://bigfailg-commits.github.io/RiverDrive/

## Project layout

- `src/platform/` — desktop/mobile detection and pointer-based touch controls.
- `src/core/` — game lifecycle, renderer, keyboard input and camera modes.
- `src/world/` — road network, environment, terrain, lighting and generated PBR material maps.
- `src/vehicle/` — detailed Riviera GT model, cockpit and vehicle dynamics.
- `src/ui/` — menu, settings, minimap and vehicle HUD.
- `src/styles/` — responsive desktop/mobile interface.

## Run locally

Requires Node.js 20 or newer.

1. `npm install`
2. `npm run dev`
3. Open the Vite URL printed in the terminal.

Run `npm run build` for a production build and `npm run preview` to inspect it.

## Controls

**Desktop:** W / Up accelerates, S / Down brakes and reverses, A / Left and D / Right steer, Space applies the handbrake, C cycles Chase/Cockpit/Far camera, R resets the car and Esc pauses.

**Mobile:** the browser detects coarse-pointer/touch devices and loads a separate touch-control layer with steering, throttle, brake/reverse, handbrake, camera and pause buttons. Lower rendering resolution and reduced scenery/terrain detail are selected for lower-powered phones.

## Current systems

- A multi-kilometre original coastal main road with village, port and hillside branch routes.
- Large rolling terrain, sea, beaches, rocky coastal cliffs, hillside villages, cypress and olive groves, roadside barriers, signs and bridge piers.
- A detailed original sports coupe with sculpted panels, glass, wheels, brake discs, exhausts, interior seats, dashboard, instrument panel and a steering wheel that follows steering input.
- Chase, wide and first-person cockpit camera modes.
- Velocity-based arcade vehicle dynamics with acceleration, braking, reverse, aerodynamic drag, lateral tyre grip, handbrake slip and off-road resistance.
- Procedurally generated material maps: albedo, tangent-space normal, roughness, ambient occlusion and bump detail.
- Real-time directional shadows, ACES tone mapping and desktop SSAO. Mobile devices use a lower-cost render profile.

## Simulation note

This is a more developed arcade driving foundation, not a full BeamNG-style soft-body simulation. It does not yet include deformable bodywork, individual suspension arms, tyre deformation, damage, traffic AI or a full collision/rigid-body solver. The map and car are original assets; this project does not use BeamNG's proprietary map or vehicle files.
