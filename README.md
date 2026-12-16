# 3D Tetris

A feature-rich 3D Tetris game built in full 3D with cartoon procedural aesthetics, interactive orbit camera, sound effects, mobile touch controls, and a Laser Gun mechanic.

[![Play in Browser](https://img.shields.io/badge/Play-In_Browser-brightgreen?style=for-the-badge&logo=google-chrome)](https://sk-r-e-z-a.github.io/tetris-3d/) [![Download](https://img.shields.io/badge/Download-v1.0.0-blue?style=for-the-badge&logo=github)](https://github.com/SK-R-E-Z-A/tetris-3d/releases/tag/v1.0.0)

Available in **two editions**:
1. **WebGL / Browser Edition** — Powered by Three.js (ES modules, zero external static assets, fully procedural textures).
2. **Godot 4 Native Edition** — High-performance native build with pre-compiled PC (`.exe`) and Android (`.apk`) binaries.

---

## 🌟 Features

- **Full 3D Grid**: 8 × 20 × 8 playfield with 7 classic pieces (I, O, T, L, J, S, Z) supporting 3D rotation across X, Y, and Z axes.
- **Cartoon Procedural Aesthetics**: Sky with sun/hills, drifting 3D clouds, grassy ground, rainbow plinth, chunky orange well frame with yellow caps, and cartoon trees.
- **OrbitControls Camera**: Locked to the playfield center; drag to rotate, wheel to zoom.
- **Laser Gun (F)**: Shoot a laser down any column to clear obstacles.
- **Scoring & Progression**: Earn 1 point per cleared layer. High score persists in local storage.
- **Retro Audio**: Procedural Web Audio API sound synthesizer (move, rotate, drop, clear, laser, game over).
- **Mobile Support**: Responsive layout with on-screen touch pads (MOVE cross with centered forward/back/left/right, and labelled ACTIONS pad with spin, tilt, roll, step, hold, laser, and drop).
- **Menu & Game Over Screens**: Cartoon styled overlay menus with Sound ON/OFF and Menu toggle buttons.

---

## 🕹️ Controls

### Keyboard & Mouse
- **A / D**: Move left / right
- **W / S**: Move away / toward
- **Arrow Left / Right**: Spin (Y-axis rotation)
- **Arrow Up / Down**: Tilt (X-axis rotation)
- **Q / E**: Roll (Z-axis rotation)
- **C**: Hold current piece
- **Space**: Soft drop / step down
- **Shift**: Hard drop
- **F**: Fire Laser Gun
- **R**: Restart game
- **Mouse Drag**: Orbit camera around the playfield

### Mobile Touch
- Use the on-screen **MOVE** and **ACTIONS** pads at the bottom of the screen.

---

## 🚀 Running the Web Edition

1. Ensure Python 3 is installed.
2. Start a local HTTP server from the project root:
   ```powershell
   python -m http.server 8080 --bind 127.0.0.1
   ```
3. Open http://127.0.0.1:8080/ in your browser.

---

## 🖥️ Native Builds (Godot 4)

Pre-built native binaries are located in `godot/builds/`:
- **PC Windows**: [godot/builds/Tetris.exe](godot/builds/Tetris.exe) (x86_64 standalone executable)
- **Android Mobile**: [godot/builds/Tetris.apk](godot/builds/Tetris.apk) (Debug-signed package for Android devices)

To build from source using Godot 4:
1. Open the `godot/` folder in Godot Engine 4.x.
2. Run the project or export via **Project > Export**.

---

## 📂 Project Structure

- `index.html` — Web entry point, HUD overlays, menus, and touch controls markup & CSS.
- `src/` — JavaScript modules for WebGL (`main.js`, `scene.js`, `board.js`, `pieces.js`, `audio.js`, `textures.js`).
- `godot/` — Godot 4 project sources (`project.godot`, `main.tscn`, `scripts/`, `builds/`).
- `docs/` — Design documents and implementation plans.
