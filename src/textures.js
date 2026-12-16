import * as THREE from 'three';

// ponytail: procedural canvas textures — zero assets, swap for image files if needed

function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return [c, c.getContext('2d')];
}

export function skyTexture() {
    const [c, ctx] = makeCanvas(1024, 512);
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#3aa7ff');
    grad.addColorStop(0.45, '#7ec8ff');
    grad.addColorStop(0.75, '#ffd93d');
    grad.addColorStop(1, '#ff9a3d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 512);

    // smiling sun (top-left)
    ctx.save();
    ctx.translate(150, 105);
    ctx.fillStyle = '#fff3a6';
    for (let i = 0; i < 12; i++) {
        ctx.rotate(Math.PI / 6);
        ctx.beginPath();
        ctx.moveTo(0, -62); ctx.lineTo(14, -105); ctx.lineTo(-14, -105);
        ctx.closePath(); ctx.fill();
    }
    ctx.beginPath(); ctx.arc(0, 0, 52, 0, Math.PI * 2);
    ctx.fillStyle = '#ffe14d'; ctx.fill();
    ctx.lineWidth = 6; ctx.strokeStyle = '#ff9a3d'; ctx.stroke();
    ctx.fillStyle = '#5a3d00';
    ctx.beginPath(); ctx.arc(-16, -8, 5, 0, Math.PI * 2); ctx.arc(16, -8, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, 6, 18, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.lineWidth = 5; ctx.strokeStyle = '#5a3d00'; ctx.stroke();
    ctx.restore();

    // puffy clouds
    function cloud(x, y, s) {
        ctx.fillStyle = 'rgba(255,255,255,0.95)';
        const puffs = [[0, 0, 34], [-36, 8, 24], [36, 8, 26], [-14, -14, 26], [16, -12, 28]];
        for (const [dx, dy, r] of puffs) {
            ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillRect(x - 52 * s, y, 104 * s, 22 * s);
    }
    cloud(420, 80, 1); cloud(760, 55, 0.8); cloud(930, 130, 1.1); cloud(90, 210, 0.7); cloud(620, 150, 0.6);

    // rolling hills
    ctx.fillStyle = '#7ed957';
    ctx.beginPath();
    ctx.moveTo(0, 430);
    ctx.quadraticCurveTo(200, 340, 420, 415);
    ctx.quadraticCurveTo(640, 480, 860, 400);
    ctx.quadraticCurveTo(960, 365, 1024, 395);
    ctx.lineTo(1024, 512); ctx.lineTo(0, 512); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#4bc04b';
    ctx.beginPath();
    ctx.moveTo(0, 470);
    ctx.quadraticCurveTo(280, 410, 560, 465);
    ctx.quadraticCurveTo(820, 510, 1024, 460);
    ctx.lineTo(1024, 512); ctx.lineTo(0, 512); ctx.closePath(); ctx.fill();

    // tiny flowers
    const colors = ['#ff5d8f', '#ffffff', '#ffd93d', '#b388ff'];
    for (let i = 0; i < 60; i++) {
        const x = Math.random() * 1024, y = 440 + Math.random() * 65;
        ctx.fillStyle = colors[i % colors.length];
        for (let p = 0; p < 5; p++) {
            const a = p / 5 * Math.PI * 2;
            ctx.beginPath(); ctx.arc(x + Math.cos(a) * 4, y + Math.sin(a) * 4, 3, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = '#ff9a3d';
        ctx.beginPath(); ctx.arc(x, y, 2.5, 0, Math.PI * 2); ctx.fill();
    }
    return new THREE.CanvasTexture(c);
}

export function grassTexture() {
    const [c, ctx] = makeCanvas(256, 256);
    ctx.fillStyle = '#57c84b'; ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) {
        ctx.strokeStyle = Math.random() > 0.5 ? '#3da33a' : '#7ee06a';
        ctx.lineWidth = 2;
        const x = Math.random() * 256, y = Math.random() * 256;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (Math.random() - 0.5) * 6, y - 6 - Math.random() * 8); ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(10, 10);
    return tex;
}

const blockTexCache = new Map();
export function blockTexture(hexColor) {
    if (blockTexCache.has(hexColor)) return blockTexCache.get(hexColor);
    const [c, ctx] = makeCanvas(128, 128);
    const col = '#' + hexColor.toString(16).padStart(6, '0');

    ctx.fillStyle = col;
    ctx.fillRect(0, 0, 128, 128);

    // bevel: highlight top-left, shadow bottom-right
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillRect(0, 0, 128, 16); ctx.fillRect(0, 0, 16, 128);
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(16, 16, 96, 10); ctx.fillRect(16, 16, 10, 96);
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.fillRect(0, 112, 128, 16); ctx.fillRect(112, 0, 16, 128);
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    ctx.fillRect(16, 102, 96, 10); ctx.fillRect(102, 16, 10, 96);

    // glossy spot
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath(); ctx.ellipse(38, 34, 16, 9, -0.5, 0, Math.PI * 2); ctx.fill();

    // cute face
    ctx.fillStyle = '#3a2a12';
    ctx.beginPath(); ctx.arc(46, 58, 6, 0, Math.PI * 2); ctx.arc(84, 58, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#3a2a12'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(64, 68, 17, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    ctx.fillStyle = 'rgba(255,90,120,0.55)';
    ctx.beginPath(); ctx.ellipse(32, 76, 9, 6, 0, 0, Math.PI * 2); ctx.ellipse(98, 76, 9, 6, 0, 0, Math.PI * 2); ctx.fill();

    // chunky outline
    ctx.strokeStyle = 'rgba(40,20,0,0.75)';
    ctx.lineWidth = 7;
    ctx.strokeRect(3, 3, 122, 122);

    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    blockTexCache.set(hexColor, tex);
    return tex;
}

export function cloudSpriteTexture() {
    const [c, ctx] = makeCanvas(256, 128);
    ctx.clearRect(0, 0, 256, 128);
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    const puffs = [[128, 72, 44], [76, 82, 30], [180, 82, 34], [104, 54, 30], [152, 50, 32]];
    for (const [x, y, r] of puffs) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillRect(52, 72, 152, 30);
    return new THREE.CanvasTexture(c);
}
