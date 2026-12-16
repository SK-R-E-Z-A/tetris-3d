import * as THREE from 'three';
import { initScene, FIELD_W, FIELD_H, FIELD_D } from './scene.js';
import { Board } from './board.js';
import { PIECES, rotateCoords } from './pieces.js';
import { playSound, toggleSound } from './audio.js?v=6';
import { blockTexture } from './textures.js';

const { scene, camera, renderer, composer, controls, clouds } = initScene();
const board = new Board(FIELD_W, FIELD_H, FIELD_D);

// World offset for a cell: centre the FIELD_W x FIELD_D footprint on the origin
// (x/z) and lift rows onto the plinth (y). Single source of truth for every mesh.
const OX = (FIELD_W - 1) / 2, OZ = (FIELD_D - 1) / 2;

let currentPiece = null;
let currentCoords = [];
let currentColor = 0xffffff;
let currentKey = '';
let posX = 0, posY = 0, posZ = 0;

let nextKey = '';
let holdKey = null;
let canHold = true;

let dropInterval = 1000;
let dropTimer = 0;
let lastTime = 0;
let score = 0;
let highscore = localStorage.getItem('tetris3d_highscore') || 0;
let level = 1;
let gameOver = false;
let gameStarted = false;

// Screen shake variables
let shakeDuration = 0;
let shakeIntensity = 0;

document.getElementById('highscore').innerText = `High Score: ${highscore}`;

function restartGame() {
    board.clear();
    score = 0;
    level = 1;
    dropInterval = 1000;
    holdKey = null;
    document.getElementById('score').innerText = 'Score: 0';
    document.getElementById('level').innerText = 'Level: 1';
    document.getElementById('hold').innerText = 'Hold: None';
    document.getElementById('over').style.display = 'none';
    document.getElementById('menu').style.display = 'none';
    document.getElementById('touch-controls').classList.add('playing');
    gameOver = false;
    gameStarted = true;
    updateLockedMesh();
    spawnPiece();
}

document.getElementById('start-btn').addEventListener('click', () => {
    restartGame();
});

document.getElementById('restart-btn').addEventListener('click', () => {
    restartGame();
});

document.getElementById('exit-btn').addEventListener('click', () => {
    gameStarted = false;
    document.getElementById('over').style.display = 'none';
    document.getElementById('menu').style.display = 'flex';
    document.getElementById('touch-controls').classList.remove('playing');
});

document.getElementById('sound-btn').addEventListener('click', () => {
    const enabled = toggleSound();
    document.getElementById('sound-btn').textContent = `Sound: ${enabled ? 'ON' : 'OFF'}`;
});

const boxGeo = new THREE.BoxGeometry(0.92, 0.92, 0.92);
const ghostMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.15,
    wireframe: true
});

// Lift all board blocks so row y=0 rests on top of the rainbow plinth (top at 1.44)
const BOARD_LIFT = 1.90;
const pieceGroup = new THREE.Group();
pieceGroup.position.y = BOARD_LIFT;
scene.add(pieceGroup);

const ghostGroup = new THREE.Group();
ghostGroup.position.y = BOARD_LIFT;
scene.add(ghostGroup);

const lockedGroup = new THREE.Group();
lockedGroup.position.y = BOARD_LIFT;
scene.add(lockedGroup);

// Particle system
const particles = [];
const particleGeo = new THREE.BoxGeometry(0.22, 0.22, 0.22);

function spawnParticles(x, y, z, color) {
    const count = 15;
    for (let i = 0; i < count; i++) {
        const mat = new THREE.MeshBasicMaterial({ color: color });
        const mesh = new THREE.Mesh(particleGeo, mat);
        mesh.position.set(x - OX, y + 0.5 + BOARD_LIFT, z - OZ);
        scene.add(mesh);

        const velocity = new THREE.Vector3(
            (Math.random() - 0.5) * 0.3,
            (Math.random() - 0.5) * 0.3 + 0.1,
            (Math.random() - 0.5) * 0.3
        );
        particles.push({ mesh, velocity, life: 30 });
    }
}

function triggerShake(intensity = 0.3, duration = 200) {
    shakeIntensity = intensity;
    shakeDuration = duration;
}

function getNextRandomKey() {
    const keys = Object.keys(PIECES);
    return keys[Math.floor(Math.random() * keys.length)];
}

function spawnPiece() {
    if (!nextKey) {
        nextKey = getNextRandomKey();
    }
    currentKey = nextKey;
    nextKey = getNextRandomKey();

    const piece = PIECES[currentKey];
    currentCoords = piece.coords.map(c => [...c]);
    currentColor = piece.color;
    canHold = true;

    const maxX = Math.max(...currentCoords.map(c => c[0]));
    const maxZ = Math.max(...currentCoords.map(c => c[2]));
    const maxW = maxX + 1;
    const maxD = maxZ + 1;

    posX = Math.floor((board.w - maxW) / 2);
    posZ = Math.floor((board.d - maxD) / 2);
    posY = board.h - 4;

    document.getElementById('next').innerText = `Next: ${currentKey}`;
    document.getElementById('hold').innerText = `Hold: ${holdKey || 'None'}`;

    if (!board.valid(currentCoords, posX, posY, posZ)) {
        gameOver = true;
        document.getElementById('final-score').innerText = `Final Score: ${score}  |  High Score: ${highscore}`;
        document.getElementById('over').style.display = 'flex';
        document.getElementById('touch-controls').classList.remove('playing');
        playSound('gameover');
    }
    updateActiveMesh();
    updateGhostMesh();
}

function holdCurrentPiece() {
    if (!canHold || gameOver) return;
    canHold = false;

    if (holdKey === null) {
        holdKey = currentKey;
        spawnPiece();
    } else {
        const temp = holdKey;
        holdKey = currentKey;
        currentKey = temp;
        const piece = PIECES[currentKey];
        currentCoords = piece.coords.map(c => [...c]);
        currentColor = piece.color;

        const maxX = Math.max(...currentCoords.map(c => c[0]));
        const maxZ = Math.max(...currentCoords.map(c => c[2]));
        posX = Math.floor((board.w - (maxX + 1)) / 2);
        posZ = Math.floor((board.d - (maxZ + 1)) / 2);
        posY = board.h - 4;

        updateActiveMesh();
        updateGhostMesh();
    }
    document.getElementById('hold').innerText = `Hold: ${holdKey}`;
    playSound('rotate');
}

function updateActiveMesh() {
    while(pieceGroup.children.length > 0) {
        pieceGroup.remove(pieceGroup.children[0]);
    }
    const tex = blockTexture(currentColor);
    const mat = new THREE.MeshStandardMaterial({
        map: tex,
        emissive: currentColor,
        emissiveMap: tex,
        emissiveIntensity: 0.25,
        roughness: 0.55,
        metalness: 0.05
    });
    currentCoords.forEach(([x, y, z]) => {
        const mesh = new THREE.Mesh(boxGeo, mat);
        mesh.position.set(
            (posX + x) - OX,
            (posY + y) + 0.5,
            (posZ + z) - OZ
        );
        pieceGroup.add(mesh);
    });
}

function updateGhostMesh() {
    while(ghostGroup.children.length > 0) {
        ghostGroup.remove(ghostGroup.children[0]);
    }
    if (gameOver) return;

    let ghostY = posY;
    while (board.valid(currentCoords, posX, ghostY - 1, posZ)) {
        ghostY--;
    }

    currentCoords.forEach(([x, y, z]) => {
        const mesh = new THREE.Mesh(boxGeo, ghostMat);
        mesh.position.set(
            (posX + x) - OX,
            (ghostY + y) + 0.5,
            (posZ + z) - OZ
        );
        ghostGroup.add(mesh);
    });
}

function updateLockedMesh() {
    while(lockedGroup.children.length > 0) {
        lockedGroup.remove(lockedGroup.children[0]);
    }
    const mats = {};
    for (let x = 0; x < board.w; x++) {
        for (let y = 0; y < board.h; y++) {
            for (let z = 0; z < board.d; z++) {
                const color = board.grid[x][y][z];
                if (color !== null) {
                    if (!mats[color]) {
                        const tex = blockTexture(color);
                        mats[color] = new THREE.MeshStandardMaterial({
                            map: tex,
                            emissive: color,
                            emissiveMap: tex,
                            emissiveIntensity: 0.18,
                            roughness: 0.55,
                            metalness: 0.05
                        });
                    }
                    const mesh = new THREE.Mesh(boxGeo, mats[color]);
                    mesh.position.set(x - OX, y + 0.5, z - OZ);
                    lockedGroup.add(mesh);
                }
            }
        }
    }
}

function tryMove(dx, dy, dz) {
    if (gameOver) return false;
    if (!board.valid(currentCoords, posX + dx, posY + dy, posZ + dz)) {
        return false;
    }
    posX += dx;
    posY += dy;
    posZ += dz;
    updateActiveMesh();
    updateGhostMesh();
    if (dx !== 0 || dz !== 0) playSound('move');
    return true;
}

function tryRotate(axis, dir) {
    if (gameOver) return false;
    const rotated = rotateCoords(currentCoords, axis, dir);
    const kicks = [[0,0,0], [1,0,0], [-1,0,0], [0,1,0], [0,-1,0], [0,0,1], [0,0,-1]];
    for (const [kx, ky, kz] of kicks) {
        if (board.valid(rotated, posX + kx, posY + ky, posZ + kz)) {
            currentCoords = rotated;
            posX += kx;
            posY += ky;
            posZ += kz;
            updateActiveMesh();
            updateGhostMesh();
            playSound('rotate');
            return true;
        }
    }
    return false;
}

function fireLaser() {
    if (gameOver) return;
    // Shoot laser down the column at posX, posZ, destroying bottom blocks
    playSound('laser');
    triggerShake(0.4, 250);

    let destroyed = false;
    for (let y = 0; y < board.h; y++) {
        if (board.grid[posX][y][posZ] !== null) {
            spawnParticles(posX, y, posZ, board.grid[posX][y][posZ]);
            board.grid[posX][y][posZ] = null;
            destroyed = true;
        }
    }
    if (destroyed) {
        updateLockedMesh();
        updateGhostMesh();
    }
}

function lockAndClear() {
    playSound('drop');
    board.lock(currentCoords, posX, posY, posZ, currentColor);

    // Spawn particles for locked pieces
    currentCoords.forEach(([x, y, z]) => {
        spawnParticles(posX + x, posY + y, posZ + z, currentColor);
    });

    const cleared = board.clearLayers();
    if (cleared > 0) {
        playSound('clear');
        triggerShake(0.3 * cleared, 300);
        score += cleared;
        document.getElementById('score').innerText = `Score: ${score}`;

        if (score > highscore) {
            highscore = score;
            localStorage.setItem('tetris3d_highscore', highscore);
            document.getElementById('highscore').innerText = `High Score: ${highscore}`;
        }
    }
    updateLockedMesh();
    spawnPiece();
}

window.addEventListener('keydown', (e) => {
    if (!gameStarted || gameOver) {
        if (gameOver && (e.key === 'r' || e.key === 'R')) restartGame();
        return;
    }

    switch(e.key.toLowerCase()) {
        case 'w': tryMove(0, 0, -1); break;
        case 's': tryMove(0, 0, 1); break;
        case 'a': tryMove(-1, 0, 0); break;
        case 'd': tryMove(1, 0, 0); break;
        case 'arrowleft': tryRotate('y', 1); break;
        case 'arrowright': tryRotate('y', -1); break;
        case 'arrowup': tryRotate('x', 1); break;
        case 'arrowdown': tryRotate('x', -1); break;
        case 'q': tryRotate('z', 1); break;
        case 'e': tryRotate('z', -1); break;
        case 'c': holdCurrentPiece(); break;
        case 'f': fireLaser(); break;
        case 'shift':
            while(tryMove(0, -1, 0)) {}
            lockAndClear();
            dropTimer = 0;
            break;
        case ' ':
            tryMove(0, -1, 0);
            dropTimer = 0;
            break;
        case 'r':
            board.clear();
            holdKey = null;
            updateLockedMesh();
            spawnPiece();
            break;
    }
});

function pressKey(key) {
    window.dispatchEvent(new KeyboardEvent('keydown', { key }));
}

[
    ['btn-left', 'a'],
    ['btn-right', 'd'],
    ['btn-forward', 'w'],
    ['btn-back', 's'],
    ['btn-rotate', 'ArrowLeft'],
    ['btn-tilt', 'ArrowUp'],
    ['btn-roll', 'q'],
    ['btn-drop', 'Shift'],
    ['btn-hold', 'c'],
    ['btn-laser', 'f'],
    ['btn-soft', ' '],
].forEach(([id, key]) => {
    document.getElementById(id).addEventListener('click', () => pressKey(key));
});

nextKey = getNextRandomKey();

function animate(time = 0) {
    requestAnimationFrame(animate);
    const delta = time - lastTime;
    lastTime = time;

    if (gameStarted && !gameOver) {
        dropTimer += delta;
        if (dropTimer > dropInterval) {
            dropTimer = 0;
            if (!tryMove(0, -1, 0)) {
                lockAndClear();
            }
        }
    }

    // Drift clouds across the sky, wrap around
    const dt = Math.min(delta, 50) / 1000;
    for (const cl of clouds) {
        cl.position.x += cl.userData.speed * dt * 3;
        if (cl.position.x > 34) cl.position.x = -34;
    }

    // Handle particles
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.mesh.position.add(p.velocity);
        p.velocity.y -= 0.01; // gravity
        p.life--;
        p.mesh.scale.multiplyScalar(0.95);
        if (p.life <= 0) {
            scene.remove(p.mesh);
            particles.splice(i, 1);
        }
    }

    // OrbitControls owns the camera (target locked to FIELD_CENTER, pan disabled).
    // Apply shake as a temporary offset after controls.update() so it never
    // feeds back into the orbit spherical and causes drift.
    controls.update();
    let shakeOffset = null;
    if (shakeDuration > 0) {
        shakeDuration -= delta;
        shakeOffset = new THREE.Vector3(
            (Math.random() - 0.5) * shakeIntensity,
            (Math.random() - 0.5) * shakeIntensity,
            (Math.random() - 0.5) * shakeIntensity
        );
        camera.position.add(shakeOffset);
    }

    renderer.render(scene, camera);
    if (shakeOffset) camera.position.sub(shakeOffset);
}
animate();
