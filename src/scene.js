import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { skyTexture, grassTexture, cloudSpriteTexture } from './textures.js';

// Field dimensions — must match `new Board(W, H, D)` in main.js
export const FIELD_W = 8;
export const FIELD_H = 20;
export const FIELD_D = 8;
// Height of the rainbow plinth top; the board sits on it (see BOARD_LIFT in main.js).
export const PLINTH_TOP = 1.44;
// Orbit target: centre of the playfield, so the field stays the focus.
export const FIELD_CENTER = new THREE.Vector3(0, PLINTH_TOP + FIELD_H / 2, 0);

export function initScene() {
    const scene = new THREE.Scene();
    scene.background = skyTexture();
    scene.fog = new THREE.Fog(0xffd93d, 55, 130);

    const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 1000);
    camera.position.set(15, 17, 24);
    camera.lookAt(FIELD_CENTER);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(innerWidth, innerHeight);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    document.body.appendChild(renderer.domElement);

    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.3, 0.5, 0.75));

    // Mouse orbit: drag to rotate, wheel to zoom — always locked onto the field centre.
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(FIELD_CENTER);
    controls.enablePan = false;
    controls.minDistance = 8;
    controls.maxDistance = 60;
    controls.maxPolarAngle = Math.PI * 0.55;
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.update();

    scene.add(new THREE.AmbientLight(0xffffff, 0.9));
    const dir = new THREE.DirectionalLight(0xfff2cc, 0.9);
    dir.position.set(22, 32, 22);
    scene.add(dir);
    const fill = new THREE.DirectionalLight(0xcfe8ff, 0.35);
    fill.position.set(-18, 12, -14);
    scene.add(fill);

    // grassy ground the well sits on
    const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(120, 120),
        new THREE.MeshStandardMaterial({ map: grassTexture(), roughness: 1 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, -0.02, 0);
    scene.add(ground);

    // rainbow-striped plinth under the well
    const plinth = new THREE.Group();
    const plinthCols = [0xff5d5d, 0xffb03a, 0xffd93d, 0x57c84b, 0x3aa7ff, 0xb388ff];
    plinthCols.forEach((col, i) => {
        const size = 10.2 - i * 0.4;
        const slab = new THREE.Mesh(
            new THREE.BoxGeometry(size, 0.24, size),
            new THREE.MeshStandardMaterial({ color: col, roughness: 0.6 })
        );
        slab.position.y = 0.12 + i * 0.24;
        plinth.add(slab);
    });
    plinth.position.set(0, 0, 0);
    scene.add(plinth);

    // chunky cartoon well frame (posts + beams, no wires)
    const frameMat = new THREE.MeshStandardMaterial({ color: 0xff8c42, roughness: 0.55 });
    const frame = new THREE.Group();
    const half = FIELD_W / 2; // 3
    const postInset = half + 0.35;
    const postH = FIELD_H + 1.6;
    const postGeo = new THREE.BoxGeometry(0.65, postH, 0.65);
    [[-postInset, -postInset], [postInset, -postInset], [-postInset, postInset], [postInset, postInset]].forEach(([x, z]) => {
        const post = new THREE.Mesh(postGeo, frameMat);
        post.position.set(x, postH / 2, z);
        frame.add(post);
    });
    const beamY = FIELD_H + 1.1;
    const span = FIELD_W + 1.4;
    const beamH = new THREE.Mesh(new THREE.BoxGeometry(span, 0.65, 0.65), frameMat);
    beamH.position.set(0, beamY, -postInset); frame.add(beamH);
    const beamH2 = beamH.clone(); beamH2.position.z = postInset; frame.add(beamH2);
    const beamD = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.65, span), frameMat);
    beamD.position.set(-postInset, beamY, 0); frame.add(beamD);
    const beamD2 = beamD.clone(); beamD2.position.x = postInset; frame.add(beamD2);
    const ballGeo = new THREE.SphereGeometry(0.55, 16, 12);
    const ballMat = new THREE.MeshStandardMaterial({ color: 0xffd93d, roughness: 0.4 });
    [[-postInset, -postInset], [postInset, -postInset], [-postInset, postInset], [postInset, postInset]].forEach(([x, z]) => {
        const ball = new THREE.Mesh(ballGeo, ballMat);
        ball.position.set(x, beamY + 0.45, z);
        frame.add(ball);
    });
    scene.add(frame);

    // cartoon trees around the well
    function tree(x, z, s) {
        const g = new THREE.Group();
        const trunk = new THREE.Mesh(
            new THREE.CylinderGeometry(0.35 * s, 0.5 * s, 2.2 * s, 10),
            new THREE.MeshStandardMaterial({ color: 0x9a5a2e, roughness: 0.9 })
        );
        trunk.position.y = 1.1 * s;
        g.add(trunk);
        const leafMat = new THREE.MeshStandardMaterial({ color: 0x3da33a, roughness: 0.8 });
        [[0, 3.4, 0, 1.6], [-1.1, 2.7, 0.4, 1.1], [1.1, 2.8, -0.3, 1.15]].forEach(([lx, ly, lz, r]) => {
            const ball = new THREE.Mesh(new THREE.SphereGeometry(r * s, 18, 14), leafMat);
            ball.position.set(lx * s, ly * s, lz * s);
            g.add(ball);
        });
        const appleMat = new THREE.MeshStandardMaterial({ color: 0xff4040, roughness: 0.4 });
        for (let i = 0; i < 5; i++) {
            const apple = new THREE.Mesh(new THREE.SphereGeometry(0.16 * s, 10, 8), appleMat);
            const a = Math.random() * Math.PI * 2, rr = 1.3 * s;
            apple.position.set(Math.cos(a) * rr, (2.6 + Math.random() * 1.4) * s, Math.sin(a) * rr);
            g.add(apple);
        }
        g.position.set(x, 0, z);
        scene.add(g);
    }
    tree(-10, -6, 1); tree(11, -4, 1.3); tree(-11, 9, 0.9); tree(12, 11, 1.1); tree(1, -13, 1.5); tree(-13, 1, 1.2);

    // drifting 3D puffy clouds (returned so main.js can animate them)
    const clouds = [];
    function puffyCloud(x, y, z, s) {
        const g = new THREE.Group();
        const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.95 });
        [[0, 0, 0, 1.6], [-1.5, -0.2, 0.4, 1.1], [1.5, -0.2, -0.3, 1.2], [0.4, 0.7, 0.2, 1.05]].forEach(([bx, by, bz, r]) => {
            const ball = new THREE.Mesh(new THREE.SphereGeometry(r * s, 18, 14), mat);
            ball.position.set(bx * s, by * s, bz * s);
            ball.scale.y = 0.62;
            g.add(ball);
        });
        g.position.set(x, y, z);
        g.userData.speed = 0.15 + Math.random() * 0.25;
        scene.add(g);
        clouds.push(g);
    }
    puffyCloud(-18, 26, -18, 1.2);
    puffyCloud(20, 29, -22, 1.5);
    puffyCloud(5, 24, -28, 0.9);
    puffyCloud(-22, 22, 8, 0.8);

    const spriteMat = new THREE.SpriteMaterial({ map: cloudSpriteTexture(), transparent: true, depthWrite: false });
    [[-20, 28, -16], [22, 31, -20], [3, 27, -30]].forEach(([x, y, z]) => {
        const sp = new THREE.Sprite(spriteMat);
        sp.position.set(x, y, z);
        sp.scale.set(16, 8, 1);
        scene.add(sp);
    });

    addEventListener('resize', () => {
        camera.aspect = innerWidth / innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(innerWidth, innerHeight);
        composer.setSize(innerWidth, innerHeight);
    });

    return { scene, camera, renderer, composer, controls, clouds };
}
