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
    const rot = coords.map(([x, y, z]) => {
        if (axis === 'x') return dir === 1 ? [x, -z, y] : [x, z, -y];
        if (axis === 'y') return dir === 1 ? [z, y, -x] : [-z, y, x];
        return dir === 1 ? [-y, x, z] : [y, -x, z]; // z
    });
    const minX = Math.min(...rot.map(c => c[0]));
    const minY = Math.min(...rot.map(c => c[1]));
    const minZ = Math.min(...rot.map(c => c[2]));
    return rot.map(([x, y, z]) => [x - minX, y - minY, z - minZ]);
}
