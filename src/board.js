export class Board {
    constructor(w = 4, h = 16, d = 4) {
        this.w = w; this.h = h; this.d = d;
        this.clear();
    }
    clear() {
        this.grid = Array.from({length: this.w}, () =>
            Array.from({length: this.h}, () => Array(this.d).fill(null))
        );
    }
    valid(coords, px, py, pz) {
        return coords.every(([x, y, z]) => {
            const nx = x + px, ny = y + py, nz = z + pz;
            return nx >= 0 && nx < this.w && ny >= 0 && ny < this.h && nz >= 0 && nz < this.d &&
                   this.grid[nx][ny][nz] === null;
        });
    }
    lock(coords, px, py, pz, color) {
        coords.forEach(([x, y, z]) => {
            this.grid[x + px][y + py][z + pz] = color;
        });
    }
    clearLayers() {
        let cleared = 0;
        for (let y = this.h - 1; y >= 0; y--) {
            let full = true;
            for (let x = 0; x < this.w; x++) {
                for (let z = 0; z < this.d; z++) {
                    if (this.grid[x][y][z] === null) { full = false; break; }
                }
                if (!full) break;
            }
            if (full) {
                cleared++;
                for (let ny = y; ny < this.h - 1; ny++) {
                    for (let x = 0; x < this.w; x++) {
                        for (let z = 0; z < this.d; z++) {
                            this.grid[x][ny][z] = this.grid[x][ny + 1][z];
                        }
                    }
                }
                for (let x = 0; x < this.w; x++) {
                    for (let z = 0; z < this.d; z++) this.grid[x][this.h - 1][z] = null;
                }
                y++;
            }
        }
        return cleared;
    }
}
