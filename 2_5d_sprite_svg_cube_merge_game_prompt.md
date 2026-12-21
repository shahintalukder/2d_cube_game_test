# Build a 2.5D Physics 2048 Cube Shooter Game in React (Sprites & SVG)

## Role & Objective
Act as a Senior Creative 2D/2.5D Web Game Developer. Build a polished, 60 FPS **2.5D Physics 2048 Cube Shooter** web game (inspired by *Chain Cube 3D*, reimagined with crisp **SVG artwork** and **2.5D layered sprites**) in **React**. The game must deliver snappy rigid-body collisions, convincing 2.5D depth and hop physics, vibrant casual mobile-game visuals, and full desktop + mobile touch support—without the heavy WebGL/Three.js bundle overhead.

---

## Tech Stack
- **Framework:** React (Vite)
- **2.5D Rendering:** HTML5 2D `<canvas>` (for 60 FPS sprite rendering & particles) + inline **SVG** (for crisp vector backdrop, wooden tray, aiming rail, and HUD icons)
- **2D Physics Engine:** `matter-js` (top-down rigid-body collisions, friction, restitution, and sensors)
- **State Management:** `zustand`
- **Styling:** Tailwind CSS (or clean modular CSS)

---

## What "Antigravity" Is Needed Here
Depending on whether you are configuring the **physics simulation** or running this prompt inside the **Antigravity agentic IDE**, both layers require specific setup:

### 1. In-Game Anti-Gravity (Zero-Gravity Plane + Fake-Z Hop Physics)
Because 2.5D uses a 2D physics engine (`matter-js`) instead of a 3D engine:
- **Zero-Gravity Tabletop (`gravity: { x: 0, y: 0 }`):** Disable default downward gravity in `matter-js` so cubes slide across the wooden board rather than falling to the bottom of the screen. Use `frictionAir` (`~0.035`) to naturally decelerate cubes.
- **Simulated Z-Axis (Fake-Z Elevation):** Attach custom `z` (height) and `vz` (vertical velocity) properties to each cube. When two cubes merge, apply an upward anti-gravity impulse (`vz = +9.5`) and pull it back down with virtual gravity (`zGravity = -0.45` per frame).
- **Visual 2.5D Lift:** As `z` increases, offset the cube sprite upward (`renderY = physicsY - z`), scale it slightly (`1 + z * 0.004`), and shrink/fade its ground shadow directly underneath at `physicsY`.

### 2. Antigravity IDE / Agent Workflow Requirements
If you are feeding this specification into **Antigravity** to autonomously scaffold and test the game, ensure the following are available:
- **Node.js & Vite Environment:** Terminal access to run `npm install matter-js zustand lucide-react` and start the Vite dev server.
- **Browser Preview & Input Testing:** Headless/live browser verification to confirm:
  - `requestAnimationFrame` loop stays at 60 FPS with no memory leaks.
  - Pointer drag-to-aim and release-to-shoot work cleanly with `touch-action: none`.
  - No console errors when rasterizing SVG strings into offscreen sprite canvases.
- **Deterministic SVG Asset Generation:** Generate all cube sprites, palm fronds, diamond particles, and board textures programmatically via SVG templates (no external image URLs or broken asset paths).

---

## Visual Style & 2.5D Scene Setup
1. **2.5D Oblique / Pseudo-Perspective Projection:**
   - Use a **top-down oblique view** (or subtle trapezoidal perspective) where the camera looks down the board at an angle.
   - **Painter's Algorithm (Y-Sorting):** Every frame, sort all active cube sprites by their `physicsY` (back-to-front) and then by `z` height so closer or airborne cubes naturally overlap cubes behind them.
2. **Tropical Beach Backdrop (SVG):**
   - Full-bleed SVG background with a vibrant sky/ocean-blue to warm sandy-yellow gradient.
   - Stylized SVG palm fronds, subtle ocean wave highlights, and beach accents framing the left and right edges.
3. **Wooden Game Tray (SVG + Canvas Overlay):**
   - A light-wood board (`#f6c478`) with subtle SVG wood-grain paths and raised dark-wood side and back borders (`#a16207`) featuring inner drop shadows for 2.5D depth.
   - Invisible `matter-js` static containment walls along the left, right, and back edges so cubes never escape the tray.
   - A **dashed yellow danger line** near the front launch zone.
4. **2.5D Rounded Numbered Cube Sprites (SVG-to-Sprite Cache):**
   - Design a parametric **SVG cube template** that draws:
     - A soft grounded drop shadow.
     - A darker **front extruded side face** (giving ~18–22% vertical thickness).
     - A bright, rounded **top face** with a subtle glossy inner bevel.
     - Crisp bold white numbers centered on the top face.
   - **Pre-render & Cache:** Convert each power-of-2 SVG (`2` through `2048+`) into an offscreen `HTMLCanvasElement` (or `ImageBitmap`) once at startup for blazing-fast 60 FPS `ctx.drawImage()` calls.
   - Use this vibrant color palette (auto-darken by ~20% for the 2.5D front face):
     - `2`: `#facc15` (Yellow)
     - `4`: `#38bdf8` (Sky Blue)
     - `8`: `#ef4444` (Red-Orange)
     - `16`: `#65a30d` (Lime Green)
     - `32`: `#374151` (Dark Charcoal)
     - `64`: `#c026d3` (Magenta)
     - `128`: `#4f46e5` (Royal Blue)
     - `256`: `#dc2626` (Crimson)
     - `512`: `#15803d` (Forest Green)
     - `1024`: `#b45309` (Bronze/Gold)
     - `2048`: `#7c3aed` (Violet)

---

## Core Gameplay & 2.5D Physics Mechanics
1. **Drag-to-Aim & Shoot:**
   - Capture `onPointerDown`, `onPointerMove`, and `onPointerUp` on the game stage (`touch-action: none` to prevent mobile scrolling).
   - Clamp the ready-to-shoot preview cube's X position within the tray's inner width.
   - Render a semi-transparent glowing white SVG/Canvas aiming rail extending straight up the board from the preview cube.
   - On pointer release, spawn a `matter-js` rounded rectangle body with forward velocity (`vy: -24`) and a `450ms` reload cooldown before the next random cube (`2, 4, 8, 16, 32`) appears.
2. **Collision, Merge & Chain Reactions:**
   - Listen to `matter-js`'s `collisionStart` event.
   - **Deduplication (Critical):** Maintain a `mergingIds` Set so that when two identical cubes collide on the same tick, they only merge once.
   - On merge:
     - Remove both colliding bodies from the physics world.
     - Spawn a new cube with `value * 2` at their midpoint.
     - Trigger the **Fake-Z Hop** (`vz = 9.5`) and a playful slight sprite rotation/wobble while airborne.
     - **Magnetic Chain Nudge:** If another cube with the same new value already exists on the board, apply a gentle 2D velocity impulse toward it to encourage satisfying chain-reaction combos.
3. **Game Over Detection:**
   - Place a `matter-js` static `isSensor: true` rectangle across the danger zone behind the dashed yellow line.
   - Ignore newly launched cubes for the first `1.2` seconds. If any settled cube remains overlapping the danger sensor for more than `2` seconds, trigger a clean Game Over modal with a "Play Again" button.

---

## Juice, VFX & Audio
1. **Sprite & SVG Merge Effects:**
   - Spawn a burst of pre-rendered **SVG diamond/star sprites** scattering outward with fake-Z arcs and fade-out.
   - Display a floating `+10` SVG/Canvas text popup that rises and fades out.
   - Optional subtle 2px screen-shake on high-value merges (`128+`).
2. **Procedural Combo Audio (Web Audio API):**
   - Synthesize a soft wooden pop/marimba tone on merge with zero external audio files.
   - Escalate pitch (`1.0x`, `1.15x`, `1.3x`, `1.45x`) for rapid chain merges occurring within 1 second of each other.

---

## Casual Game HUD (SVG & React Overlay)
Render a crisp, non-blocking React overlay (`pointer-events: none` on containers, `pointer-events: auto` on buttons) above the 2.5D stage:
- **Top Left:** Rounded dark pill with an SVG **Diamond Counter** (`💎`) incrementing by `+10` per merge.
- **Top Center:** **Goal Progress Bar** showing the current highest cube milestone progressing toward the next goal (e.g., `512` → `1024`).
- **Left Side Controls (SVG Icons):**
  - **Audio Mute/Unmute** button.
  - **Magnet Power-up:** Automatically finds a matching pair of cubes on the board and merges them immediately with a magnetic pull effect.
  - **Bomb Power-up:** Toggles bomb mode (with a remaining-count badge); tapping any cube on the board destroys it with a radial SVG burst.

---

## Deliverables & Modular Architecture
Organize the project cleanly into modular files:
- `src/utils/svgSprites.js` — Parametric SVG templates and offscreen canvas sprite cache for all cube values & diamond particles.
- `src/utils/sound.js` — Web Audio API procedural marimba/pop synth with combo pitch scaling.
- `src/engine/physics25d.js` — `matter-js` world setup (zero-gravity plane, walls, danger sensor, fake-Z hop updater, and merge deduplication).
- `src/store/useGameStore.js` — Zustand store for score, diamonds, highest cube, power-ups, mute state, and Game Over state.
- `src/components/BeachBackdrop.jsx` — Layered SVG tropical beach, palm fronds, and wooden tray.
- `src/components/GameStage.jsx` — 60 FPS `<canvas>` renderer (Y-sorted 2.5D cube sprites, dynamic shadows, aiming rail, and particle bursts) + pointer input handling.
- `src/components/HUD.jsx` — Casual SVG UI overlay and Game Over modal.
- `src/App.jsx` — Main layout tying the backdrop, 2.5D stage, and HUD together.

Ensure there are no physics tunneling bugs (use sub-stepping or capped velocities), no duplicate merges, crisp Retina/HiDPI (`devicePixelRatio`) canvas scaling, and smooth 60 FPS performance on both desktop and mobile browsers.