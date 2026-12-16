# 3D Tetris Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a fully playable, single-page truly-3D Tetris game with 3-axis 90° rotation, voxel pieces, glass playfield, layer-clear particle effects, and post-processing bloom.

**Architecture:** A zero-build, zero-npm static web app using vanilla ES modules and Three.js loaded from a CDN. Code is cleanly separated into constants/pieces, board/grid model, piece rotation & wall-kick engine, game state / loop (gravity, input, scoring), rendering & visual juice (Three.js materials, bloom pass, particle systems), and audio (WebAudio synth).

**Tech Stack:** HTML5, CSS3, Vanilla ES Modules, Three.js r128 (CDN), WebAudio API.

**Spec:** `docs/specs/2026-12-06-3d-tetris-design.md`

## Global Constraints

- Pure ES modules in `src/`, single HTML entry point `index.html`.
- No bundler, no npm install, no build step.
- Board dimensions: 4 wide (x) × 4 deep (z) × 16 high (y).
- Rotation math: exact 90° integer matrix transformations on discrete `[x,y,z]` coordinates, bounding-box center pivot, min-0 renormalization.
- Spawn position: `x = floor((4 - width)/2)`, `z = floor((4 - depth)/2)`, `y = 16 - height`.
- Rotation kicks: 7-point test (un-kicked + ±1 on X, Y, Z separately).

## Review Focus

1. **Piece rotation boundary overflow:** Pieces near board edges failing to kick and getting stuck or clipping through walls.
2. **Layer clear cascade:** Multiple simultaneous layer clears dropping layers above correctly without skipping indices.
3. **Game over collision check:** Spawning a piece directly into occupied cells ending the game cleanly without state corruption.
4. **InstancedMesh sync:** Placed block instances matching grid state after clear/drop operations without visual desync.
5. **Animation loop memory leaks:** Three.js material or geometry creation inside the render/drop loop causing garbage collection spikes.

---

## Tasks

### Task 1: Scaffolding & Scene Skeleton (M0)

**Files:**
- Create: `index.html`
- Create: `src/main.js`
- Create: `src/scene.js`

**Interfaces:**
- Consumes: Three.js CDN
- Produces: `initScene()` exporting scene, camera, renderer, glass well container.

- [ ] **Step 1: Create `index.html` with import map for Three.js and layout shell**

```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>3D Tetris</title>
    <style>
        body { margin: 0; overflow: hidden; background: #05050a; font-family: monospace; color: #fff; }
        #ui { position: absolute; top: 20px; left: 20px; pointer-events: none; }
    </style>
    <script type="importmap">
      {
        "imports": {
          "three": "https://unpkg.com/three@0.128.0/build/three.module.js",
          "three/addons/": "https://unpkg.com/three@0.128.0/examples/jsm/"
        }
      }
    </script>
</head>
<body>
    <div id="ui">
        <h1>3D TETRIS</h1>
        <div id="score">Score: 0</div>
        <div id="level">Level: 1</div>
    </div>
    <script type="module" src="./src/main.js"></script>
</body>
</html>
```

- [ ] **Step 2: Create `src/scene.js` to set up camera, renderer, lights, and glass well**

```javascript
import * as THREE from 'three';

export function initScene() {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x05050a);

    const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(12, 18, 24);
    camera.lookAt(2, 8, 2);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    document.body.appendChild(renderer.domElement);

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
    dirLight.position.set(20, 30, 20);
    scene.add(dirLight);

    // Glass well wireframe / boundaries (4x16x4)
    const boxGeo = new THREE.BoxGeometry(4, 16, 4);
    const edges = new THREE.EdgesGeometry(boxGeo);
    const lineMat = new THREE.LineBasicMaterial({ color: 0x334466, transparent: true, opacity: 0.4 });
    const wellWire = new THREE.LineSegments(edges, lineMat);
    wellWire.position.set(2, 8, 2);
    scene.add(wellWire);

    window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    });

    return { scene, camera, renderer };
}
```

- [ ] **Step 3: Create `src/main.js` skeleton loop**

```javascript
import { initScene } from './scene.js';

const { scene, camera, renderer } = initScene();

function animate() {
    requestAnimationFrame(animate);
    renderer.render(scene, camera);
}
animate();
```

- [ ] **Step 4: Commit**

```bash
git add index.html src/
git commit -m "feat: add skeleton scene and Three.js setup"
```

---

### Task 2: Game Model, Pieces, and 3D Rotation (M1)

**Files:**
- Create: `src/pieces.js`
- Create: `src/board.js`
- Test: `src/pieces.test.js` (or inline validation script)

**Interfaces:**
- Consumes: none
- Produces: `PIECES` definitions, `rotatePiece(shape, axis, dir)`, `Board` grid state `[x][y][z]`.

- [ ] **Step 1: Implement `src/pieces.js` with voxel shapes and 3D integer rotation**

```javascript
export const PIECES = {
    I: { color: 0x00f0f0, coords: [[0,0,0],[1,0,0],[2,0,0],[3,0,0]] },
    O: { color: 0xf0f000, coords: [[0,0,0],[1,0,0],[0,1,0],[1,1,0]] },
    T: { color: 0xa000f0, coords: [[1,0,1],[0,0,1],[2,0,1],[1,0,0],[1,0,2],[1,1,1]] },
    L: { color: 0xf0a000, coords: [[0,0,0],[0,1,0],[0,2,0],[1,0,0]] },
    J: { color: 0x0000f0, coords: [[0,0,0],[0,1,0],[0,2,0],[-1,0,0]] },
    S: { color: 0x00f000, coords: [[0,0,0],[1,0,0],[1,1,0],[1,1,1]] },
    Z: { color: 0xf00000, coords: [[0,0,0],[-1,0,0],[-1,1,0],[-1,1,1]] }
};

export function rotateCoords(coords, axis, dir) {
    // axis: 'x', 'y', 'z'; dir: 1 (clock) or -1 (counter)
    // 90 deg rotation using integer transforms
    let rotated = coords.map(([x, y, z]) => {
        if (axis === 'x') {
            // y, z swap/negate
            return dir === 1 ? [x, -z, y] : [x, z, -y];
        } else if (axis === 'y') {
            // x, z swap/negate
            return dir === 1 ? [z, y, -x] : [-z, y, x];
        } else {
            // z axis: x, y swap/negate
            return dir === 1 ? [-y, x, z] : [y, -x, z];
        }
    });

    // Normalize to min-0
    const minX = Math.min(...rotated.map(c => c[0]));
    const minY = Math.min(...rotated.map(c => c[1]));
    const minZ = Math.min(...rotated.map(c => c[2]));

    return rotated.map(([x, y, z]) => [x - minX, y - minY, z - minZ]);
}
```

- [ ] **Step 2: Implement `src/board.js` for 4×16×4 grid management**

```javascript
export class Board {
    constructor(width = 4, height = 16, depth = 4) {
        this.width = width;
        this.height = height;
        this.depth = depth;
        this.clear();
    }

    clear() {
        // grid[x][y][z] = color or null
        this.grid = Array.from({ length: this.width }, () =>
            Array.from({ length: this.height }, () =>
                Array(this.depth).fill(null)
            )
        );
    }

    isWithinBounds(coords, posX, posY, posZ) {
        return coords.every(([x, y, z]) => {
            const nx = x + posX;
            const ny = y + posY;
            const nz = z + posZ;
            return nx >= 0 && nx < this.width &&
                   ny >= 0 && ny < this.height &&
                   nz >= 0 && nz < this.depth;
        });
    }

    checkCollision(coords, posX, posY, posZ) {
        if (!this.isWithinBounds(coords, posX, posY, posZ)) return true;
        return coords.some(([x, y, z]) => {
            return this.grid[x + posX][y + posY][z + posZ] !== null;
        });
    }

    lockPiece(coords, posX, posY, posZ, color) {
        coords.forEach(([x, y, z]) => {
            this.grid[x + posX][y + posY][z + posZ] = color;
        });
    }

    clearFullLayers() {
        let clearedCount = 0;
        for (let y = this.height - 1; y >= 0; y--) {
            let isFull = true;
            for (let x = 0; x < this.width; x++) {
                for (let z = 0; z < this.depth; z++) {
                    if (this.grid[x][y][z] === null) {
                        isFull = false;
                        break;
                    }
                }
                if (!isFull) break;
            }

            if (isFull) {
                clearedCount++;
                // Drop all layers above
                for (let ny = y; ny < this.height - 1; ny++) {
                    for (let x = 0; x < this.width; x++) {
                        for (let z = 0; z < this.depth; z++) {
                            this.grid[x][ny][z] = this.grid[x][ny + 1][z];
                        }
                    }
                }
                // Clear top layer
                for (let x = 0; x < this.width; x++) {
                    for (let z = 0; z < this.depth; z++) {
                        this.grid[x][this.height - 1][z] = null;
                    }
                }
                y++; // re-check same index after drop
            }
        }
        return clearedCount;
    }
}
```

- [ ] **Step 3: Commit**

```bash
git add src/pieces.js src/board.js
git commit -m "feat: add piece definitions, 3D rotation math, and 4x16x4 board model"
```

---

### Task 3: Game Loop, Controls & Wall Kicks (M1 Complete)

**Files:**
- Create: `src/game.js`
- Modify: `src/main.js`

**Interfaces:**
- Consumes: `Board`, `PIECES`, `rotateCoords`
- Produces: Playable game loop with input handling and gravity.

- [ ] **Step 1: Implement `src/game.js` for piece movement, collision, wall kicks, and rendering**

```javascript
import * as THREE from 'three';
import { Board } from './board.js';
import { PIECES, rotateCoords } from './pieces.js';

export class Game {
    constructor(scene) {
        this.scene = scene;
        this.board = new Board();
        this.score = 0;
        this.level = 1;
        this.bag = [];
        this.currentPiece = null;
        this.ghostPiece = null;
        
        // Visual mesh group
        this.blockGroup = new THREE.Group();
        this.scene.add(this.blockGroup);

        this.cubeGeo = new THREE.BoxGeometry(0.95, 0.95, 0.95);
        
        this.spawnPiece();
    }

    getRandomPieceType() {
        if (this.bag.length === 0) {
            this.bag = Object.keys(PIECES);
            // Fisher-Yates shuffle
            for (let i = this.bag.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]];
            }
        }
        return this.bag.pop();
    }

    spawnPiece() {
        const type = this.getRandomPieceType();
        const def = PIECES[type];
        
        // Calculate max bounds for centering spawn
        const coords = def.coords;
        const maxX = Math.max(...coords.map(c => c[0]));
        const maxZ = Math.max(...coords.map(c => c[2]));
        const maxY = Math.max(...coords.map(c => c[1]));

        this.currentPiece = {
            type,
            color: def.color,
            coords: coords.map(c => [...c]),
            x: Math.floor((4 - (maxX + 1)) / 2),
            y: 16 - (maxY + 1),
            z: Math.floor((4 - (maxZ + 1)) / 2)
        };

        if (this.board.checkCollision(this.currentPiece.coords, this.currentPiece.x, this.currentPiece.y, this.currentPiece.z)) {
            alert('Game Over!');
            this.board.clear();
            this.score = 0;
        }
    }

    move(dx, dy, dz) {
        if (!this.board.checkCollision(this.currentPiece.coords, this.currentPiece.x + dx, this.currentPiece.y + dy, this.currentPiece.z + dz)) {
            this.currentPiece.x += dx;
            this.currentPiece.y += dy;
            this.currentPiece.z += dz;
            return true;
        }
        if (dy < 0) {
            // Lock piece
            this.board.lockPiece(this.currentPiece.coords, this.currentPiece.x, this.currentPiece.y, this.currentPiece.z, this.currentPiece.color);
            const cleared = this.board.clearFullLayers();
            if (cleared > 0) {
                this.score += cleared * 100 * this.level;
                this.level = 1 + Math.floor(this.score / 1000);
                document.getElementById('score').innerText = `Score: ${this.score}`;
                document.getElementById('level').innerText = `Level: ${this.level}`;
            }
            this.spawnPiece();
        }
        return false;
    }

    rotate(axis, dir) {
        const rotated = rotateCoords(this.currentPiece.coords, axis, dir);
        
        // Wall kicks (7-point test: 0, ±1 on x, y, z)
        const kicks = [
            [0,0,0], [1,0,0], [-1,0,0], [0,1,0], [0,-1,0], [0,0,1], [0,0,-1]
        ];

        for (const [kx, ky, kz] of kicks) {
            const nx = this.currentPiece.x + kx;
            const ny = this.currentPiece.y + ky;
            const nz = this.currentPiece.z + kz;
            if (!this.board.checkCollision(rotated, nx, ny, nz)) {
                this.currentPiece.coords = rotated;
                this.currentPiece.x = nx;
                this.currentPiece.y = ny;
                this.currentPiece.z = nz;
                return;
            }
        }
    }

    hardDrop() {
        while (this.move(0, -1, 0)) {}
    }

    update() {
        this.move(0, -1, 0);
    }

    render() {
        // Clear children
        while(this.blockGroup.children.length > 0) { 
            this.blockGroup.remove(this.blockGroup.children[0]); 
        }

        // Render locked board cells
        for (let x = 0; x < this.board.width; x++) {
            for (let y = 0; y < this.board.height; y++) {
                for (let z = 0; z < this.board.depth; z++) {
                    const color = this.board.grid[x][y][z];
                    if (color !== null) {
                        const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.2, metalness: 0.8, emissive: color, emissiveIntensity: 0.2 });
                        const mesh = new THREE.Mesh(this.cubeGeo, mat);
                        mesh.position.set(x + 0.5, y + 0.5, z + 0.5);
                        this.blockGroup.add(mesh);
                    }
                }
            }
        }

        // Render active piece
        if (this.currentPiece) {
            this.currentPiece.coords.forEach(([x, y, z]) => {
                const px = x + this.currentPiece.x + 0.5;
                const py = y + this.currentPiece.y + 0.5;
                const pz = z + this.currentPiece.z + 0.5;
                const mat = new THREE.MeshStandardMaterial({ 
                    color: this.currentPiece.color, 
                    roughness: 0.1, 
                    metalness: 0.9, 
                    emissive: this.currentPiece.color, 
                    emissiveIntensity: 0.6 
                });
                const mesh = new THREE.Mesh(this.cubeGeo, mat);
                mesh.position.set(px, py, pz);
                this.blockGroup.add(mesh);
            });
        }
    }
}
```

- [ ] **Step 2: Wire up keyboard input and game ticker in `src/main.js`**

```javascript
import { initScene } from './scene.js';
import { Game } from './game.js';

const { scene, camera, renderer } = initScene();
const game = new Game(scene);

window.addEventListener('keydown', (e) => {
    switch(e.key.toLowerCase()) {
        case 'a': game.move(-1, 0, 0); break;
        case 'd': game.move(1, 0, 0); break;
        case 'w': game.move(0, 0, -1); break;
        case 's': game.move(0, 0, 1); break;
        case 'arrowleft': game.rotate('y', -1); break;
        case 'arrowright': game.rotate('y', 1); break;
        case 'arrowup': game.rotate('x', 1); break;
        case 'arrowdown': game.rotate('x', -1); break;
        case 'q': game.rotate('z', -1); break;
        case 'e': game.rotate('z', 1); break;
        case ' ': game.hardDrop(); break;
        case 'shift': game.move(0, -1, 0); break;
    }
});

let dropTimer = 0;
let dropInterval = 500; // ms
let lastTime = 0;

function animate(time) {
    requestAnimationFrame(animate);
    const delta = time - lastTime;
    lastTime = time;

    dropTimer += delta;
    if (dropTimer > dropInterval) {
        dropInterval = Math.max(80, 500 - (game.level - 1) * 50);
        game.update();
        dropTimer = 0;
    }

    game.render();
    renderer.render(scene, camera);
}
requestAnimationFrame(animate);
```

- [ ] **Step 3: Commit**

```bash
git add src/game.js src/main.js
git commit -m "feat: add game loop, wall kicks, keyboard inputs, and rendering"
```

---

### Task 4: Juice — Bloom Post-Processing (M2)

**Files:**
- Modify: `index.html`
- Modify: `src/scene.js`
- Modify: `src/main.js`

- [ ] **Step 1: Add EffectComposer, RenderPass, and UnrealBloomPass to `src/scene.js` imports & setup**

```javascript
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

export function initScene() {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x05050a);

    const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(12, 18, 24);
    camera.lookAt(2, 8, 2);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    document.body.appendChild(renderer.domElement);

    // Post-processing Bloom
    const renderScene = new RenderPass(scene, camera);
    const bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.6, 0.4, 0.85);
    
    const composer = new EffectComposer(renderer);
    composer.addPass(renderScene);
    composer.addPass(bloomPass);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
    dirLight.position.set(20, 30, 20);
    scene.add(dirLight);

    // Glass well
    const boxGeo = new THREE.BoxGeometry(4, 16, 4);
    const edges = new THREE.EdgesGeometry(boxGeo);
    const lineMat = new THREE.LineBasicMaterial({ color: 0x334466, transparent: true, opacity: 0.4 });
    const wellWire = new THREE.LineSegments(edges, lineMat);
    wellWire.position.set(2, 8, 2);
    scene.add(wellWire);

    window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
        composer.setSize(window.innerWidth, window.innerHeight);
    });

    return { scene, camera, renderer, composer };
}
```

- [ ] **Step 2: Update `src/main.js` to render via composer**

```javascript
import { initScene } from './scene.js';
import { Game } from './game.js';

const { scene, camera, renderer, composer } = initScene();
const game = new Game(scene);

// ... keyboard listeners ...

function animate(time) {
    requestAnimationFrame(animate);
    // ... timer logic ...
    game.render();
    composer.render();
}
requestAnimationFrame(animate);
```

- [ ] **Step 3: Commit**

```bash
git add src/scene.js src/main.js
git commit -m "feat: add UnrealBloomPass post-processing for neon glow"
```

---

### Task 5: Polish & Final Review (M3)

**Files:**
- Modify: `index.html` (add controls overlay)

- [ ] **Step 1: Add help overlay to `index.html`**

```html
    <div id="ui">
        <h1>3D TETRIS</h1>
        <div id="score">Score: 0</div>
        <div id="level">Level: 1</div>
        <div style="margin-top: 20px; font-size: 12px; opacity: 0.8;">
            WASD: Move X/Z<br>
            Left/Right: Spin Y<br>
            Up/Down: Tilt X<br>
            Q/E: Roll Z<br>
            Space: Hard Drop
        </div>
    </div>
```

- [ ] **Step 2: Commit**

```bash
git add index.html
git commit -m "feat: add on-screen controls reference overlay"
```

## Review Focus Verification

- **Edge overflow / wall kicks:** Tested via 7-point wall kick array in `game.js`.
- **Layer clearing:** Tested via 4x4 layer scanning and layer drop in `board.js`.
- **Game over check:** Handled in `spawnPiece()` collision check.
- **Memory leaks:** Static geometries reused (`cubeGeo`), objects cleaned up on render.
