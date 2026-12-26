# Tripura Roads — Milestone 1

A browser-first driving prototype inspired by Belonia and the wider Tripura landscape. This milestone focuses on the driving foundation, not a complete open world.

## Implemented in this milestone

- Three.js 3D rendering with a lower shadow-map budget and capped device pixel ratio.
- Rapier 3D rigid-body chassis and raycast-wheel vehicle controller.
- Four spring-suspension wheels, front-wheel steering and rear-wheel drive.
- Acceleration, service braking, reverse, handbrake and a speedometer.
- Static colliders for the ground, roads, houses, bamboo trunks and trees.
- A compact fictionalised Belonia-inspired town slice with local-style homes/shops, a dirt connector, fields, a pond, bamboo clusters and distant green hills.
- Third-person chase, hood and cockpit camera modes.
- Camera obstruction checks against visible world blockers in chase mode.
- Shared normalized input from keyboard, touch and standard-mapped gamepads, including camera/pause/reset button actions.
- Touch pointer capture and safety reset on window blur / tab hide.
- Pause/resume, reset and basic startup error handling for missing WebGL 2.

## Added after Milestone 1

- Fixed: startup crash (undefined tree trunk material), reverse stalling at walking pace, inverted gamepad steering and front-wheel visuals, gamepad unable to resume from pause, over-strong brakes.
- Delivery trips with a target beacon, direction arrow, timer, score and saved best score.
- Synthesised engine sound (M mutes) and automatic pause when the tab is hidden.

## Sports-wrap hatchback

- Model: `assets/vehicles/sports_hatchback/sports_hatchback.glb`. Rebuild with `python tools/gen.py`, re-render previews with `python tools/render.py` (needs numpy and Pillow).
- `VehicleLoader.js` loads it, `VehicleAnimation.js` drives wheels, suspension, steering wheel and lights. `RaycastCar.js` remains the vehicle controller.
- Camera button / C cycles chase, hood, cockpit, garage orbit (drag to rotate). L toggles headlights.
- Assumptions: stylised low-poly shape judged by eye from the reference sheet; right-hand drive; no maker's badge; underbody and interior simplified.
- Not done: LODs, texture compression, curved (smooth-shaded) panels. Normal, roughness and metallic PNGs are flat placeholders that the GLB does not use.

## World generation: Milestone 1

Seeded terrain, hill ranges, a connected road network (national, state, hill, dirt), 160 m chunk loading, a minimap and left-hand lane data (`RoadNetwork.lane`). Town positions are approximate and compressed to 30 m per km; road shapes are fictionalised. No bridges, water, markings, signs, buildings or vegetation outside the Belonia slice yet.

## Matabari

Real geometry in `src/world/locations/matabari/`: temple, two gates, walls, market stalls, parking, houses, trees, lamps and Kalyan Sagar with ghats and railing. Press **T** to travel there.

| Source in `assets/Matabari_Game_Assets/` | Used for |
|---|---|
| 01–07 temple views | Temple massing, porches, roof and finial |
| 08–09 gates | Gateway form (exit sign reads প্রস্থান; the reference's প্রবেশ means entrance) |
| 10–14 scenes | Lake railing, courtyard, stalls, road and parking layout |
| 15–16 sheets | Reference only |
| `texture_*.webp` | Cropped and mirror-tiled by `tools/matabari_textures.py` into `assets/generated/matabari/` |

Swatches are very small, so detail is soft. Bump maps reuse the colour image; roughness is per material. Not to survey scale. No footpath/soil/grass surfaces, road signs, power lines, planar water reflections or merged-mesh LOD yet (the site is only hidden at distance).

## Road signs

`src/signage/`: overhead green boards (arrow, Bengali, English, km) before junctions, brown tourist boards and green welcome boards. Destinations, arrows and distances come from the road network; km use the map scale of 30 m per km. No warning or speed signs yet.

## Ujjayanta Palace and Neermahal

`src/world/locations/palaces/`: real geometry at Agartala (press **U**) and Melaghar (press **N**). References: the front, side and roof views, garden layout, gate, statue, jetty and lake images. Ujjayanta Part 2 largely repeats Part 1. These sites reuse the Matabari material set; their own swatches are not used yet. The orientation is chosen to suit the road, and Neermahal is viewed from the shore and jetty (no causeway or boat ride).

## Deliberate limitations

- The test area is a fictionalised, compressed environment; it is not a geographically accurate Belonia map.
- Vehicle physics is an initial game controller setup, not a validated real-world vehicle simulation. Tune suspension, tyre grip, steering and brake forces through playtesting on target hardware.
- Wheel visuals are approximate; the controller's raycast wheels are not independent physical rigid bodies.
- Surface grip is approximated by the friction values of road/ground colliders, not a complete wet/dry tyre model.
- Camera collision is a Three.js raycast against the selected visual blockers; it is not a separate physical camera body.
- No AI traffic, pedestrians, missions, navigation, vehicle choice, damage, recorded audio, day/night, weather or save system yet.
- No native Android/iOS/desktop package is included. This is a browser project.
- External engine libraries load from jsDelivr, so internet access is required.

## Run on desktop/laptop

1. Extract the ZIP.
2. Open a terminal in this folder.
3. Start a local server:

   ```bash
   python -m http.server 8000
   ```

4. Open `http://localhost:8000` in a current browser with WebGL 2 enabled.
5. Press **START DRIVING**.

Do not open `index.html` directly with `file://`; ES modules and physics initialization should be served over HTTP.

## Run on a phone or tablet

1. Start the server on a computer connected to the same Wi-Fi network as the phone.
2. Find the computer's local IP address.
3. On the phone, open `http://COMPUTER-IP:8000` in a modern browser.
4. Rotate to landscape for the intended control layout and press **START DRIVING**.

Mobile hardware performance and touch behaviour still need testing on the actual target devices.

## Controls

| Action | Desktop | Touch | Gamepad (standard mapping) |
|---|---|---|---|
| Steer | A/D or Left/Right | ◀ / ▶ | Left stick X |
| Accelerate | W / Up | ACCELERATE | Right trigger |
| Brake / reverse | S / Down | BRAKE / REV | Left trigger |
| Handbrake | Space | HANDBRAKE | A / Cross button |
| Change camera | C | CAMERA button | Y / Triangle |
| Pause / resume | Esc | PAUSE button | Start / Options |
| Reset vehicle | R | Not shown | B / Circle |

## Project structure

```text
tripura-roads-milestone-1/
├── index.html
├── README.md
└── src/
    ├── main.js
    ├── styles.css
    ├── camera/VehicleCamera.js
    ├── input/InputManager.js
    ├── physics/PhysicsWorld.js
    ├── ui/HUD.js
    ├── vehicle/RaycastCar.js
    └── world/BeloniaSlice.js
```

## Technical choices

- **Three.js 0.188.0** remains the renderer so the existing project does not need an engine migration.
- **Rapier 3D compatibility build 0.21.0** supplies rigid-body collisions and a raycast-wheel vehicle controller. Its documented controller uses one dynamic chassis body, wheel suspension raycasts and per-wheel engine/brake/steering forces.
- Physics runs at a fixed 60 Hz while rendering uses the browser animation frame.
- Modules are separated by responsibility. This avoids continuing to grow the previous single-file HTML.

## Testing status

- Source syntax and project structure: checked locally.
- Browser runtime: not verified in a live browser session in this delivery environment.
- Windows/macOS/Linux desktop, Android, iOS/tablets and physical gamepads: not yet device-tested.

## Next milestone

Profile the controller on desktop and a representative Android device; tune steering, grip, suspension and braking; add camera mode controls for gamepads; improve road-surface materials and collision primitives; then build a small researched Belonia road network from attributable geographic data.
