class_name Pieces
extends RefCounted

const DATA := {
	"I": {"color": Color("00f0f0"), "coords": [[0,0,0],[1,0,0],[2,0,0],[3,0,0]]},
	"O": {"color": Color("f0f000"), "coords": [[0,0,0],[1,0,0],[0,1,0],[1,1,0]]},
	"T": {"color": Color("a000f0"), "coords": [[1,0,1],[0,0,1],[2,0,1],[1,0,0],[1,0,2],[1,1,1]]},
	"L": {"color": Color("f0a000"), "coords": [[0,0,0],[0,1,0],[0,2,0],[1,0,0]]},
	"J": {"color": Color("0000f0"), "coords": [[0,0,0],[0,1,0],[0,2,0],[-1,0,0]]},
	"S": {"color": Color("00f000"), "coords": [[0,0,0],[1,0,0],[1,1,0],[1,1,1]]},
	"Z": {"color": Color("f00000"), "coords": [[0,0,0],[-1,0,0],[-1,1,0],[-1,1,1]]},
}

static func keys() -> Array:
	return DATA.keys()

static func get_piece(key: String) -> Dictionary:
	return DATA[key]

static func copy_coords(coords: Array) -> Array:
	var out: Array = []
	for c in coords:
		out.append([int(c[0]), int(c[1]), int(c[2])])
	return out

static func rotate_coords(coords: Array, axis: String, dir: int) -> Array:
	var rot: Array = []
	for c in coords:
		var x: int = int(c[0])
		var y: int = int(c[1])
		var z: int = int(c[2])
		if axis == "x":
			rot.append([x, -z, y] if dir == 1 else [x, z, -y])
		elif axis == "y":
			rot.append([z, y, -x] if dir == 1 else [-z, y, x])
		else:
			rot.append([-y, x, z] if dir == 1 else [y, -x, z])
	var min_x := 999
	var min_y := 999
	var min_z := 999
	for c in rot:
		min_x = mini(min_x, int(c[0]))
		min_y = mini(min_y, int(c[1]))
		min_z = mini(min_z, int(c[2]))
	var out: Array = []
	for c in rot:
		out.append([int(c[0]) - min_x, int(c[1]) - min_y, int(c[2]) - min_z])
	return out
