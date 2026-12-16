# 3D Tetris — Design

## Intent

A single-page 3D Tetris that looks "super cool": neon emissive pieces in a
glass well, bloom glow, particle layer-clears. Plain JavaScript + Three.js
from CDN. Zero install, zero build step, zero npm. Open one HTML file, play.

## Goals

- Truly 3D: voxel pieces with real vertical structure, 90° rotation on all
  three axes, full 3D board, layer-based clearing
- 60 fps in a normal browser on a laptop
- Self-contained folder: HTML + a few JS files + CDN-loaded Three.js

## Non-goals

- 4D rotation (Tetravex-style) — pieces rotate in 3D, not through a 4th dimension
- Multiplayer, mobile/touch, leaderboards beyond local high score, audio asset files
- Frameworks, bundlers, engines, game pads (keyboard only; pad is a stretch idea, not planned)

## Anti-goals (would make this a failure even if it "works")

- Rotation that feels arbitrary/broken — the 3-axis scheme must stay learnable
  (fixed axis assignments, consistent pivots)
- A flat-looking "3D tetris" — pieces must visibly have height

## Constraints

- No build tool; ES modules directly from a Three.js CDN (import map)
- Not a git repo (no commit step; docs live in `docs/`)

## Approaches (considered)

- **A — classic 2D pieces, 3D-rendered board:** rejected, not "truly 3D"
- **C — 3D pieces, simplified rotation (Y-axis + one flip):** rejected for same reason
- **B — true 3D voxel pieces, 3-axis 90° rotation (chosen by founder):** the
  visual payoff (pieces with real height, tilting in space) at the cost of
  a bigger control surface — mitigated by fixed axis-to-key mapping below

## Core rules & Technical Specs (Builder Review Additions)

- **Board:** 4 wide (x) × 4 deep (z) × 16 high (y).
- **Rotation Math:** Exact 90° integer matrix transformations on discrete `[x,y,z]` integer arrays around bounding-box center, followed by rounding and normalization to min-0. No floating-point matrix multiplication on coordinate vectors.
- **Spawn Position:** Spawn at `x = floor((4 - width)/2)`, `z = floor((4 - depth)/2)`, `y = 16 - height` (the piece's top face lands on the well's top row, index 15).
- **Rotation Kicks:** try the un-kicked position first, then ±1 on each of x, y, z separately — 7 attempts total, no simultaneous diagonal shifts. `ponytail: add xz-plane diagonal kicks (±1,±1) if players get stuck in corners.`

- **Board:** 4 wide (x) × 4 deep (z) × 16 high (y). A *layer* = the 4×4
  cells at one height.
- **Clearing:** when all 16 cells of a layer are filled, the layer clears
  and every layer above drops by one. Multiple layers can clear at once.
- **Game over:** spawn position collides with the stack.
- **Gravity:** one cell per 500 ms at level 1; level = 1 + floor(clearedLayers / 4);
  interval shrinks ~10% per level, floor 80 ms.
- **Scoring:** 100 × level per layer, 300 × level for a simultaneous double,
  +50 × level combo bonus per extra layer in the same drop; +2/cell hard drop,
  +1/cell soft drop.
- **Hold:** once per piece (standard Tetris rule). **Queue:** show next 3.
- **Rotation kicks:** try unrotated first, then ±1 cell offsets on each axis
  independently (9 tries). Naive kick table — `ponytail: add SRS-style 3D kicks
  if players complain about corner cases.`

## Pieces (7, voxel sets in cell coords x,y,z)

| Piece | Cells | Blocks |
|---|---|---|
| I "Beam" | (0,0,0) (1,0,0) (2,0,0) (3,0,0) | 4, flat bar |
| O "Slab" | (0,0,0) (1,0,0) (0,1,0) (1,1,0) | 4, 2×2×1 |
| T "Cross" | (1,0,1) (0,0,1) (2,0,1) (1,0,0) (1,0,2) (1,1,1) | 6, plus-sign with a block on top of the center |
| L "Tower" | (0,0,0) (0,1,0) (0,2,0) (1,0,0) | 4, L standing 3 high |
| J "Tower-R" | mirror of L across the x=0.5 plane | 4 |
| S "Twist" | (0,0,0) (1,0,0) (1,1,0) (1,1,1) | 4, zig-zag through z |
| Z "Twist-R" | mirror of S across the x=0.5 plane | 4 |

At least three pieces have vertical structure, so X/Z rotations visibly
flip the piece — that's the "truly 3D" feel. Rotation pivots on the piece's
bounding-box center, then the cell set is renormalized to min-0.

## Controls (keyboard)

| Key | Action |
|---|---|
| A / D | move −x / +x |
| W / S | move −z / +z |
| ← / → | rotate ∓ / ± around Y (turn in place) |
| ↑ / ↓ | rotate around X (tilt away / toward you) |
| Q / E | rotate around Z (roll left / right) |
| Space | hard drop |
| Shift | soft drop (continuous while held) |
| C | hold piece |
| P | pause |

Fixed axis-to-key mapping; never rebindable mid-game. Arrow keys = the
"tilting" axes because they point in space; WASD = translation because the
board is a floor plane.

## Visual direction ("super cool")

- Dark background, camera slightly high and angled, slow idle drift when not
  playing
- Playfield: transparent glass walls (cheap fresnel-ish: MeshPhysicalMaterial
  with transmission), faint inner grid lines, soft rim light
- Each piece type: one distinct emissive hue; placed blocks keep the hue,
  dimmer emission than the active piece (active piece reads brightest)
- Ghost piece: translucent outline at landing height, updates on move/rotate
- Layer clear: flash the layer white, then shatter into a THREE.Points
  burst; layers above fall with ease-out; tiny camera shake; combo text pops
  up at center
- Post-processing: EffectComposer + UnrealBloomPass (threshold ~0.6,
  strength ~0.5) — the "fake glow for cheap" trick
- Sound: synthesized with WebAudio oscillators (move tick, rotate tick,
  lock thud, clear chime, game-over sweep); zero audio files

## Performance

- Placed blocks render as one InstancedMesh (max 4×4×16 = 256 instances),
  updated on lock/clear only
- Particles: a single pooled Points system, no allocation per burst
- 60 fps is a milestone gate, not a nicety

## Milestones

- **M0 skeleton:** scene, glass well, lighting, input loop — a neon cube
  bounces on the grid
- **M1 core game:** grid state, piece spawn/drop/rotate on 3 axes, gravity
  levels, layer clear + settle, scoring, hold, queue, ghost, game over +
  restart — a full round of playable truly-3D Tetris
- **M2 juice:** bloom, emissive palette, clear particles + shake, combo
  pops, synthesized SFX, camera drift
- **M3 polish:** pause overlay, high score in localStorage, on-screen
  control reference, difficulty ramp feel pass
- **M4 stretch (only if asked):** gamepad, mobile touch, shareable score

## Left to the builder

- Exact hue palette and bloom tuning (judge on screen, keep contrast between
  adjacent piece colors)
- Kicks/edge-case tuning once M1 is playable
- Particle burst character (count/size/velocity) — cheap experiments
