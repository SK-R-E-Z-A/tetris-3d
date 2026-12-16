# Godot Native 3D Tetris — Design

**Approved:** 2026-12-13 (user: "yes i approve...don't ask me sanything relse")

## Intent
Ship playable native builds of the existing web 3D Tetris: Windows `.exe` and Android `.apk`, working as closely as possible to the current browser game.

## Approaches considered
1. **Electron / Capacitor / Tauri wrapper** — wrap the web build. Faster, but not a true native shell for mobile touches.
2. **Godot rewrite + native shell for mobile touches** — **chosen**. Real Windows/Android exports, native Control-node touch UI.

## Goals
- Same gameplay: 8×20×8 well, I/O/T/L/J/S/Z, hold, laser, 1 point per cleared layer, menu / game-over / sound toggle.
- PC keyboard mapping matches web; Android shows MOVE + ACTIONS pads only while playing.
- Cartoon scene approximation (plinth, frame, grass, sky, trees, clouds) in Godot 3D.

## Non-goals
- Pixel-perfect Three.js bloom/postFX parity.
- Online multiplayer / accounts.

## Builder calls
- Godot 4.x + GDScript.
- High score via `ConfigFile` / user:// equivalent of `tetris3d_highscore`.
- Debug-signed APK if release keystore is unavailable; verify with package tools; install only if `adb` device is authorized.
