# Godot Native Tetris Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rewrite the existing web-based 3D Tetris game as a native Godot 4 application for Windows and Android.

**Architecture:** Port core game logic (board, piece, game state) to GDScript, recreate the scene with native Godot nodes/materials, and implement the touch interface directly using Godot's Control nodes.

**Tech Stack:** Godot Engine 4.x, GDScript.

**Spec:** The existing web project at `C:\Claude projects\tetris` serves as the functional spec.

## Global Constraints
- Godot 4.x
- GDScript
- Export targets: Windows x86_64 (.exe), Android (.apk)
- Mobile interface: touch-based pads equivalent to web version, visible only during play

## Review Focus
- **Logic port:** Ensure board locking/clearing/randomizer match web-game logic.
- **Input handling:** Confirm WASD/Arrow/modifier keys match web-game control mappings.
- **Touch sensitivity:** Ensure touch-pad input maps 1:1 to game commands without conflict.
- **Centering/Offset:** Verify well/plinth/camera centering is consistent across platforms.
- **Build integrity:** Ensure export templates and signing keys are correctly configured for both targets.

---

### Task 1: Initialize Godot Project
**Files:**
- Create: `godot/` (project root)

- [ ] **Step 1: Install prerequisites**
Run: `winget install GodotEngine.GodotEngine` (confirm pathing after)
- [ ] **Step 2: Create project**
Run: `godot --path godot --create-project`
- [ ] **Step 3: Commit**
Run: `git add godot/`
Run: `git commit -m "feat: init godot project"`

### Task 2: Port Game Logic and UI
**Files:**
- Modify: `godot/board.gd`, `godot/pieces.gd`, `godot/main.gd`, `godot/hud.gd`

- [ ] **Step 1: Implement Board logic**
Translate `src/board.js` logic to `board.gd`.
- [ ] **Step 2: Implement Piece logic**
Translate `src/pieces.js` logic to `pieces.gd`.
- [ ] **Step 3: Build Main Game Scene**
Setup 3D nodes (MeshInstance, Camera, Lights) and UI (Control nodes, Touch pads).
- [ ] **Step 4: Implement Game Loop**
Translate `src/main.js` input/logic/render loop to `main.gd`.
- [ ] **Step 5: Commit**
Run: `git commit -m "feat: port game logic and UI"`

### Task 3: Export Configuration
**Files:**
- Modify: `godot/export_presets.cfg`

- [ ] **Step 1: Setup Windows preset**
Configure PC target in project settings.
- [ ] **Step 2: Setup Android preset**
Install templates/keys; configure package ID, permissions, and SDK paths.
- [ ] **Step 3: Commit**
Run: `git commit -m "feat: configure export presets"`

### Task 4: Export and Verify
**Files:**
- Output: `godot/builds/Tetris.exe`, `godot/builds/Tetris.apk`

- [ ] **Step 1: Run Exports**
Run Godot CLI export for both platforms.
- [ ] **Step 2: Verify PC build**
Smoke test `Tetris.exe` (spawning, movement, menu, sound).
- [ ] **Step 3: Verify APK**
Confirm package validity, check signing status.
- [ ] **Step 4: Commit**
Run: `git commit -m "feat: native builds complete"`
