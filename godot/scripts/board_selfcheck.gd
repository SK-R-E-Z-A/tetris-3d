extends SceneTree

func _init() -> void:
	var b := Board.new(4, 4, 4)
	assert(b.valid([[0,0,0]], 0, 0, 0))
	assert(not b.valid([[0,0,0]], -1, 0, 0))
	b.lock([[0,0,0],[1,0,0],[2,0,0],[3,0,0]], 0, 0, 0, Color.RED)
	b.lock([[0,0,0],[1,0,0],[2,0,0],[3,0,0]], 0, 0, 1, Color.RED)
	b.lock([[0,0,0],[1,0,0],[2,0,0],[3,0,0]], 0, 0, 2, Color.RED)
	b.lock([[0,0,0],[1,0,0],[2,0,0],[3,0,0]], 0, 0, 3, Color.RED)
	var cleared := b.clear_layers()
	assert(cleared == 1)
	print("board_selfcheck OK cleared=", cleared)
	quit()
