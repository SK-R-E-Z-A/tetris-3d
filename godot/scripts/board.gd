class_name Board
extends RefCounted

var w: int
var h: int
var d: int
var grid: Array = []

func _init(width: int = 8, height: int = 20, depth: int = 8) -> void:
	w = width
	h = height
	d = depth
	clear()

func clear() -> void:
	grid = []
	for x in w:
		var yz: Array = []
		for y in h:
			var zrow: Array = []
			zrow.resize(d)
			zrow.fill(null)
			yz.append(zrow)
		grid.append(yz)

func valid(coords: Array, px: int, py: int, pz: int) -> bool:
	for c in coords:
		var nx: int = int(c[0]) + px
		var ny: int = int(c[1]) + py
		var nz: int = int(c[2]) + pz
		if nx < 0 or nx >= w or ny < 0 or ny >= h or nz < 0 or nz >= d:
			return false
		if grid[nx][ny][nz] != null:
			return false
	return true

func lock(coords: Array, px: int, py: int, pz: int, color: Color) -> void:
	for c in coords:
		grid[int(c[0]) + px][int(c[1]) + py][int(c[2]) + pz] = color

func clear_layers() -> int:
	var cleared := 0
	var y := h - 1
	while y >= 0:
		var full := true
		for x in w:
			for z in d:
				if grid[x][y][z] == null:
					full = false
					break
			if not full:
				break
		if full:
			cleared += 1
			for ny in range(y, h - 1):
				for x in w:
					for z in d:
						grid[x][ny][z] = grid[x][ny + 1][z]
			for x in w:
				for z in d:
					grid[x][h - 1][z] = null
		else:
			y -= 1
	return cleared
