extends Node3D

const FIELD_W := 8
const FIELD_H := 20
const FIELD_D := 8
const PLINTH_TOP := 1.44
const BOARD_LIFT := 1.90
const OX := (FIELD_W - 1) / 2.0
const OZ := (FIELD_D - 1) / 2.0

var board: Board
var sfx: Sfx
var camera: Camera3D
var piece_group: Node3D
var ghost_group: Node3D
var locked_group: Node3D
var clouds: Array = []

var current_key := ""
var next_key := ""
var hold_key = null
var can_hold := true
var current_coords: Array = []
var current_color := Color.WHITE
var pos_x := 0
var pos_y := 0
var pos_z := 0

var drop_interval := 1.0
var drop_timer := 0.0
var score := 0
var highscore := 0
var level := 1
var game_over := false
var game_started := false

var shake_duration := 0.0
var shake_intensity := 0.0
var cam_base := Vector3(15, 17, 24)
var orbit_yaw := 0.6
var orbit_pitch := 0.55
var orbit_dist := 30.0
var dragging := false

var hud_score: Label
var hud_high: Label
var hud_level: Label
var hud_hold: Label
var hud_next: Label
var menu_panel: PanelContainer
var over_panel: PanelContainer
var final_score: Label
var sound_btn: Button
var touch_root: Control
var box_mesh: BoxMesh

func _ready() -> void:
	board = Board.new(FIELD_W, FIELD_H, FIELD_D)
	sfx = Sfx.new()
	add_child(sfx)
	box_mesh = BoxMesh.new()
	box_mesh.size = Vector3(0.92, 0.92, 0.92)
	_load_highscore()
	_build_world()
	_build_ui()
	next_key = _random_key()
	set_process(true)

func _load_highscore() -> void:
	var cfg := ConfigFile.new()
	if cfg.load("user://tetris.cfg") == OK:
		highscore = int(cfg.get_value("score", "high", 0))

func _save_highscore() -> void:
	var cfg := ConfigFile.new()
	cfg.set_value("score", "high", highscore)
	cfg.save("user://tetris.cfg")

func _build_world() -> void:
	var env := WorldEnvironment.new()
	var e := Environment.new()
	e.background_mode = Environment.BG_COLOR
	e.background_color = Color("7ec8ff")
	e.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	e.ambient_light_color = Color(1, 1, 1)
	e.ambient_light_energy = 0.9
	e.fog_enabled = true
	e.fog_light_color = Color("ffd93d")
	e.fog_density = 0.008
	env.environment = e
	add_child(env)

	var sun := DirectionalLight3D.new()
	sun.light_color = Color("fff2cc")
	sun.light_energy = 0.9
	sun.rotation_degrees = Vector3(-50, 35, 0)
	add_child(sun)

	var fill := DirectionalLight3D.new()
	fill.light_color = Color("cfe8ff")
	fill.light_energy = 0.35
	fill.rotation_degrees = Vector3(-20, -140, 0)
	add_child(fill)

	var ground := MeshInstance3D.new()
	var plane := PlaneMesh.new()
	plane.size = Vector2(120, 120)
	ground.mesh = plane
	var gmat := StandardMaterial3D.new()
	gmat.albedo_color = Color("57c84b")
	ground.material_override = gmat
	ground.position.y = -0.02
	add_child(ground)

	var plinth_cols := [Color("ff5d5d"), Color("ffb03a"), Color("ffd93d"), Color("57c84b"), Color("3aa7ff"), Color("b388ff")]
	for i in plinth_cols.size():
		var slab := MeshInstance3D.new()
		var bm := BoxMesh.new()
		var size := 10.2 - i * 0.4
		bm.size = Vector3(size, 0.24, size)
		slab.mesh = bm
		var sm := StandardMaterial3D.new()
		sm.albedo_color = plinth_cols[i]
		slab.material_override = sm
		slab.position.y = 0.12 + i * 0.24
		add_child(slab)

	var frame_mat := StandardMaterial3D.new()
	frame_mat.albedo_color = Color("ff8c42")
	var half := FIELD_W / 2.0
	var post_inset := half + 0.35
	var post_h := FIELD_H + 1.6
	var beam_y := FIELD_H + 1.1
	var span := FIELD_W + 1.4
	for xz in [[-post_inset, -post_inset], [post_inset, -post_inset], [-post_inset, post_inset], [post_inset, post_inset]]:
		var post := MeshInstance3D.new()
		var pm := BoxMesh.new()
		pm.size = Vector3(0.65, post_h, 0.65)
		post.mesh = pm
		post.material_override = frame_mat
		post.position = Vector3(xz[0], post_h / 2.0, xz[1])
		add_child(post)
		var ball := MeshInstance3D.new()
		var smesh := SphereMesh.new()
		smesh.radius = 0.55
		smesh.height = 1.1
		ball.mesh = smesh
		var bmat := StandardMaterial3D.new()
		bmat.albedo_color = Color("ffd93d")
		ball.material_override = bmat
		ball.position = Vector3(xz[0], beam_y + 0.45, xz[1])
		add_child(ball)
	for z in [-post_inset, post_inset]:
		var beam := MeshInstance3D.new()
		var bm := BoxMesh.new()
		bm.size = Vector3(span, 0.65, 0.65)
		beam.mesh = bm
		beam.material_override = frame_mat
		beam.position = Vector3(0, beam_y, z)
		add_child(beam)
	for x in [-post_inset, post_inset]:
		var beam := MeshInstance3D.new()
		var bm := BoxMesh.new()
		bm.size = Vector3(0.65, 0.65, span)
		beam.mesh = bm
		beam.material_override = frame_mat
		beam.position = Vector3(x, beam_y, 0)
		add_child(beam)

	for t in [[-10.0, -6.0, 1.0], [11.0, -4.0, 1.3], [-11.0, 9.0, 0.9], [12.0, 11.0, 1.1], [1.0, -13.0, 1.5], [-13.0, 1.0, 1.2]]:
		_make_tree(t[0], t[1], t[2])

	for c in [[-18.0, 26.0, -18.0, 1.2], [20.0, 29.0, -22.0, 1.5], [5.0, 24.0, -28.0, 0.9], [-22.0, 22.0, 8.0, 0.8]]:
		var cloud := _make_cloud(c[0], c[1], c[2], c[3])
		cloud.set_meta("speed", 0.15 + randf() * 0.25)
		clouds.append(cloud)

	camera = Camera3D.new()
	camera.fov = 50
	add_child(camera)
	_update_orbit_camera()

	piece_group = Node3D.new()
	piece_group.position.y = BOARD_LIFT
	add_child(piece_group)
	ghost_group = Node3D.new()
	ghost_group.position.y = BOARD_LIFT
	add_child(ghost_group)
	locked_group = Node3D.new()
	locked_group.position.y = BOARD_LIFT
	add_child(locked_group)

func _make_tree(x: float, z: float, s: float) -> void:
	var g := Node3D.new()
	g.position = Vector3(x, 0, z)
	var trunk := MeshInstance3D.new()
	var cyl := CylinderMesh.new()
	cyl.top_radius = 0.35 * s
	cyl.bottom_radius = 0.5 * s
	cyl.height = 2.2 * s
	trunk.mesh = cyl
	var tm := StandardMaterial3D.new()
	tm.albedo_color = Color("9a5a2e")
	trunk.material_override = tm
	trunk.position.y = 1.1 * s
	g.add_child(trunk)
	var leaf := StandardMaterial3D.new()
	leaf.albedo_color = Color("3da33a")
	for p in [[0.0, 3.4, 0.0, 1.6], [-1.1, 2.7, 0.4, 1.1], [1.1, 2.8, -0.3, 1.15]]:
		var ball := MeshInstance3D.new()
		var sm := SphereMesh.new()
		sm.radius = p[3] * s
		sm.height = p[3] * s * 2.0
		ball.mesh = sm
		ball.material_override = leaf
		ball.position = Vector3(p[0] * s, p[1] * s, p[2] * s)
		g.add_child(ball)
	add_child(g)

func _make_cloud(x: float, y: float, z: float, s: float) -> Node3D:
	var g := Node3D.new()
	g.position = Vector3(x, y, z)
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color(1, 1, 1, 0.95)
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	for p in [[0.0, 0.0, 0.0, 1.6], [-1.5, -0.2, 0.4, 1.1], [1.5, -0.2, -0.3, 1.2], [0.4, 0.7, 0.2, 1.05]]:
		var ball := MeshInstance3D.new()
		var sm := SphereMesh.new()
		sm.radius = p[3] * s
		sm.height = p[3] * s * 1.24
		ball.mesh = sm
		ball.material_override = mat
		ball.position = Vector3(p[0] * s, p[1] * s, p[2] * s)
		g.add_child(ball)
	add_child(g)
	return g

func _panel_style() -> StyleBoxFlat:
	var s := StyleBoxFlat.new()
	s.bg_color = Color(1, 1, 1, 0.94)
	s.set_border_width_all(5)
	s.border_color = Color("3a2a12")
	s.set_corner_radius_all(28)
	s.content_margin_left = 28
	s.content_margin_right = 28
	s.content_margin_top = 24
	s.content_margin_bottom = 24
	return s

func _btn_style(bg: Color) -> StyleBoxFlat:
	var s := StyleBoxFlat.new()
	s.bg_color = bg
	s.set_border_width_all(4)
	s.border_color = Color("3a2a12")
	s.set_corner_radius_all(16)
	s.content_margin_left = 16
	s.content_margin_right = 16
	s.content_margin_top = 10
	s.content_margin_bottom = 10
	return s

func _build_ui() -> void:
	var layer := CanvasLayer.new()
	add_child(layer)

	var hud := PanelContainer.new()
	hud.set_anchors_preset(Control.PRESET_TOP_LEFT)
	hud.position = Vector2(16, 16)
	var hs := StyleBoxFlat.new()
	hs.bg_color = Color(1, 1, 1, 0.88)
	hs.set_border_width_all(4)
	hs.border_color = Color("3a2a12")
	hs.set_corner_radius_all(22)
	hs.content_margin_left = 16
	hs.content_margin_right = 16
	hs.content_margin_top = 12
	hs.content_margin_bottom = 12
	hud.add_theme_stylebox_override("panel", hs)
	var hv := VBoxContainer.new()
	hud.add_child(hv)
	var title := Label.new()
	title.text = "3D TETRIS"
	title.add_theme_font_size_override("font_size", 26)
	title.add_theme_color_override("font_color", Color("ff8c42"))
	hv.add_child(title)
	hud_score = Label.new(); hud_score.text = "Score: 0"; hv.add_child(hud_score)
	hud_high = Label.new(); hud_high.text = "High Score: %d" % highscore; hv.add_child(hud_high)
	hud_level = Label.new(); hud_level.text = "Level: 1"; hv.add_child(hud_level)
	hud_hold = Label.new(); hud_hold.text = "Hold: None"; hv.add_child(hud_hold)
	hud_next = Label.new(); hud_next.text = "Next: None"; hv.add_child(hud_next)
	layer.add_child(hud)

	var corners := HBoxContainer.new()
	corners.set_anchors_preset(Control.PRESET_TOP_RIGHT)
	corners.grow_horizontal = Control.GROW_DIRECTION_BEGIN
	corners.position = Vector2(-16, 16)
	corners.offset_left = -220
	corners.offset_right = -16
	corners.offset_top = 16
	corners.add_theme_constant_override("separation", 10)
	sound_btn = Button.new()
	sound_btn.text = "Sound: ON"
	sound_btn.add_theme_stylebox_override("normal", _btn_style(Color(1, 1, 1, 0.9)))
	sound_btn.pressed.connect(func():
		var on := sfx.toggle()
		sound_btn.text = "Sound: %s" % ("ON" if on else "OFF")
	)
	var exit_btn := Button.new()
	exit_btn.text = "Menu"
	exit_btn.add_theme_stylebox_override("normal", _btn_style(Color(1, 1, 1, 0.9)))
	exit_btn.pressed.connect(_to_menu)
	corners.add_child(sound_btn)
	corners.add_child(exit_btn)
	layer.add_child(corners)

	menu_panel = PanelContainer.new()
	menu_panel.set_anchors_preset(Control.PRESET_CENTER)
	menu_panel.grow_horizontal = Control.GROW_DIRECTION_BOTH
	menu_panel.grow_vertical = Control.GROW_DIRECTION_BOTH
	menu_panel.add_theme_stylebox_override("panel", _panel_style())
	var mv := VBoxContainer.new()
	mv.alignment = BoxContainer.ALIGNMENT_CENTER
	menu_panel.add_child(mv)
	var mh := Label.new(); mh.text = "3D TETRIS"; mh.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	mh.add_theme_font_size_override("font_size", 38); mh.add_theme_color_override("font_color", Color("ff8c42")); mv.add_child(mh)
	var mp := Label.new(); mp.text = "Stack blocks in full 3D, clear layers, and use the laser gun!"
	mp.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; mv.add_child(mp)
	var play := Button.new(); play.text = "PLAY GAME"
	play.add_theme_stylebox_override("normal", _btn_style(Color("57c84b")))
	play.add_theme_color_override("font_color", Color.WHITE)
	play.pressed.connect(restart_game); mv.add_child(play)
	layer.add_child(menu_panel)

	over_panel = PanelContainer.new()
	over_panel.visible = false
	over_panel.set_anchors_preset(Control.PRESET_CENTER)
	over_panel.grow_horizontal = Control.GROW_DIRECTION_BOTH
	over_panel.grow_vertical = Control.GROW_DIRECTION_BOTH
	over_panel.add_theme_stylebox_override("panel", _panel_style())
	var ov := VBoxContainer.new(); ov.alignment = BoxContainer.ALIGNMENT_CENTER; over_panel.add_child(ov)
	var oh := Label.new(); oh.text = "GAME OVER"; oh.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	oh.add_theme_font_size_override("font_size", 36)
	oh.add_theme_color_override("font_color", Color("ff5d5d"))
	ov.add_child(oh)
	final_score = Label.new(); final_score.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; ov.add_child(final_score)
	var again := Button.new(); again.text = "PLAY AGAIN"
	again.add_theme_stylebox_override("normal", _btn_style(Color("57c84b")))
	again.add_theme_color_override("font_color", Color.WHITE)
	again.pressed.connect(restart_game); ov.add_child(again)
	layer.add_child(over_panel)

	touch_root = Control.new()
	touch_root.set_anchors_preset(Control.PRESET_FULL_RECT)
	touch_root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	touch_root.visible = false
	layer.add_child(touch_root)
	var move_pad := _make_pad("MOVE")
	move_pad.set_anchors_preset(Control.PRESET_BOTTOM_LEFT)
	move_pad.position = Vector2(12, -180)
	move_pad.offset_top = -180
	move_pad.offset_bottom = -12
	move_pad.offset_left = 12
	var grid := GridContainer.new(); grid.columns = 3; move_pad.get_child(0).add_child(grid)
	# Rebuild move pad as VBox with cross
	var mvbox: VBoxContainer = move_pad.get_child(0)
	for c in mvbox.get_children():
		if c != mvbox.get_child(0):
			c.queue_free()
	var cross := GridContainer.new(); cross.columns = 3
	cross.add_theme_constant_override("h_separation", 8)
	cross.add_theme_constant_override("v_separation", 8)
	cross.add_child(Control.new())
	cross.add_child(_touch_btn("↑", func(): _try_move(0, 0, -1)))
	cross.add_child(Control.new())
	cross.add_child(_touch_btn("←", func(): _try_move(-1, 0, 0)))
	cross.add_child(_touch_btn("↓", func(): _try_move(0, 0, 1)))
	cross.add_child(_touch_btn("→", func(): _try_move(1, 0, 0)))
	mvbox.add_child(cross)
	touch_root.add_child(move_pad)

	var act_pad := _make_pad("ACTIONS")
	act_pad.set_anchors_preset(Control.PRESET_BOTTOM_RIGHT)
	act_pad.grow_horizontal = Control.GROW_DIRECTION_BEGIN
	act_pad.offset_right = -12
	act_pad.offset_bottom = -12
	act_pad.offset_left = -240
	act_pad.offset_top = -220
	var ag := GridContainer.new(); ag.columns = 3
	ag.add_theme_constant_override("h_separation", 8)
	ag.add_theme_constant_override("v_separation", 8)
	var av: VBoxContainer = act_pad.get_child(0)
	av.add_child(ag)
	ag.add_child(_touch_btn("SPIN", func(): _try_rotate("y", 1)))
	ag.add_child(_touch_btn("TILT", func(): _try_rotate("x", 1)))
	ag.add_child(_touch_btn("ROLL", func(): _try_rotate("z", 1)))
	ag.add_child(_touch_btn("STEP", func(): _try_move(0, -1, 0); drop_timer = 0.0))
	ag.add_child(_touch_btn("HOLD", hold_current_piece))
	ag.add_child(_touch_btn("LASER", fire_laser))
	var drop := _touch_btn("DROP", func():
		while _try_move(0, -1, 0):
			pass
		lock_and_clear()
		drop_timer = 0.0
	)
	drop.custom_minimum_size = Vector2(0, 56)
	av.add_child(drop)
	touch_root.add_child(act_pad)


func _make_pad(title: String) -> PanelContainer:
	var p := PanelContainer.new()
	var s := StyleBoxFlat.new()
	s.bg_color = Color(1, 1, 1, 0.6)
	s.set_border_width_all(3)
	s.border_color = Color("3a2a12")
	s.set_corner_radius_all(18)
	s.content_margin_left = 8
	s.content_margin_right = 8
	s.content_margin_top = 8
	s.content_margin_bottom = 8
	p.add_theme_stylebox_override("panel", s)
	var v := VBoxContainer.new()
	p.add_child(v)
	var l := Label.new(); l.text = title; l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	l.add_theme_font_size_override("font_size", 10); v.add_child(l)
	return p

func _touch_btn(text: String, cb: Callable) -> Button:
	var b := Button.new()
	b.text = text
	b.custom_minimum_size = Vector2(56, 52)
	b.add_theme_stylebox_override("normal", _btn_style(Color(1, 1, 1, 0.94)))
	b.pressed.connect(cb)
	return b

func _to_menu() -> void:
	game_started = false
	over_panel.visible = false
	menu_panel.visible = true
	touch_root.visible = false

func restart_game() -> void:
	board.clear()
	score = 0
	level = 1
	drop_interval = 1.0
	hold_key = null
	hud_score.text = "Score: 0"
	hud_level.text = "Level: 1"
	hud_hold.text = "Hold: None"
	over_panel.visible = false
	menu_panel.visible = false
	touch_root.visible = true
	game_over = false
	game_started = true
	_update_locked_mesh()
	spawn_piece()

func _random_key() -> String:
	var ks: Array = Pieces.keys()
	return ks[randi() % ks.size()]

func spawn_piece() -> void:
	if next_key == "":
		next_key = _random_key()
	current_key = next_key
	next_key = _random_key()
	var piece: Dictionary = Pieces.get_piece(current_key)
	current_coords = Pieces.copy_coords(piece["coords"])
	current_color = piece["color"]
	can_hold = true
	var max_x := 0
	var max_z := 0
	for c in current_coords:
		max_x = maxi(max_x, int(c[0]))
		max_z = maxi(max_z, int(c[2]))
	pos_x = int((board.w - (max_x + 1)) / 2.0)
	pos_z = int((board.d - (max_z + 1)) / 2.0)
	pos_y = board.h - 4
	hud_next.text = "Next: %s" % current_key
	hud_hold.text = "Hold: %s" % (hold_key if hold_key != null else "None")
	if not board.valid(current_coords, pos_x, pos_y, pos_z):
		game_over = true
		final_score.text = "Final Score: %d  |  High Score: %d" % [score, highscore]
		over_panel.visible = true
		touch_root.visible = false
		sfx.play("gameover")
	_update_active_mesh()
	_update_ghost_mesh()

func hold_current_piece() -> void:
	if not can_hold or game_over or not game_started:
		return
	can_hold = false
	if hold_key == null:
		hold_key = current_key
		spawn_piece()
	else:
		var temp = hold_key
		hold_key = current_key
		current_key = temp
		var piece: Dictionary = Pieces.get_piece(current_key)
		current_coords = Pieces.copy_coords(piece["coords"])
		current_color = piece["color"]
		var max_x := 0
		var max_z := 0
		for c in current_coords:
			max_x = maxi(max_x, int(c[0]))
			max_z = maxi(max_z, int(c[2]))
		pos_x = int((board.w - (max_x + 1)) / 2.0)
		pos_z = int((board.d - (max_z + 1)) / 2.0)
		pos_y = board.h - 4
		_update_active_mesh()
		_update_ghost_mesh()
	hud_hold.text = "Hold: %s" % hold_key
	sfx.play("rotate")

func _clear_group(g: Node3D) -> void:
	for c in g.get_children():
		c.queue_free()

func _make_block(color: Color, ghost := false) -> MeshInstance3D:
	var m := MeshInstance3D.new()
	m.mesh = box_mesh
	var mat := StandardMaterial3D.new()
	if ghost:
		mat.albedo_color = Color(1, 1, 1, 0.15)
		mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		mat.wireframe = true
	else:
		mat.albedo_color = color
		mat.emission_enabled = true
		mat.emission = color
		mat.emission_energy_multiplier = 0.25
	m.material_override = mat
	return m

func _update_active_mesh() -> void:
	_clear_group(piece_group)
	for c in current_coords:
		var m := _make_block(current_color)
		m.position = Vector3((pos_x + int(c[0])) - OX, (pos_y + int(c[1])) + 0.5, (pos_z + int(c[2])) - OZ)
		piece_group.add_child(m)

func _update_ghost_mesh() -> void:
	_clear_group(ghost_group)
	if game_over:
		return
	var ghost_y := pos_y
	while board.valid(current_coords, pos_x, ghost_y - 1, pos_z):
		ghost_y -= 1
	for c in current_coords:
		var m := _make_block(Color.WHITE, true)
		m.position = Vector3((pos_x + int(c[0])) - OX, (ghost_y + int(c[1])) + 0.5, (pos_z + int(c[2])) - OZ)
		ghost_group.add_child(m)

func _update_locked_mesh() -> void:
	_clear_group(locked_group)
	for x in board.w:
		for y in board.h:
			for z in board.d:
				var color = board.grid[x][y][z]
				if color != null:
					var m := _make_block(color)
					m.position = Vector3(x - OX, y + 0.5, z - OZ)
					locked_group.add_child(m)

func _try_move(dx: int, dy: int, dz: int) -> bool:
	if game_over or not game_started:
		return false
	if not board.valid(current_coords, pos_x + dx, pos_y + dy, pos_z + dz):
		return false
	pos_x += dx; pos_y += dy; pos_z += dz
	_update_active_mesh()
	_update_ghost_mesh()
	if dx != 0 or dz != 0:
		sfx.play("move")
	return true

func _try_rotate(axis: String, dir: int) -> bool:
	if game_over or not game_started:
		return false
	var rotated := Pieces.rotate_coords(current_coords, axis, dir)
	var kicks := [[0,0,0],[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]
	for k in kicks:
		if board.valid(rotated, pos_x + k[0], pos_y + k[1], pos_z + k[2]):
			current_coords = rotated
			pos_x += k[0]; pos_y += k[1]; pos_z += k[2]
			_update_active_mesh()
			_update_ghost_mesh()
			sfx.play("rotate")
			return true
	return false

func fire_laser() -> void:
	if game_over or not game_started:
		return
	sfx.play("laser")
	shake_intensity = 0.4
	shake_duration = 0.25
	var destroyed := false
	for y in board.h:
		if board.grid[pos_x][y][pos_z] != null:
			board.grid[pos_x][y][pos_z] = null
			destroyed = true
	if destroyed:
		_update_locked_mesh()
		_update_ghost_mesh()

func lock_and_clear() -> void:
	sfx.play("drop")
	board.lock(current_coords, pos_x, pos_y, pos_z, current_color)
	var cleared := board.clear_layers()
	if cleared > 0:
		sfx.play("clear")
		shake_intensity = 0.3 * cleared
		shake_duration = 0.3
		score += cleared
		hud_score.text = "Score: %d" % score
		if score > highscore:
			highscore = score
			_save_highscore()
			hud_high.text = "High Score: %d" % highscore
	_update_locked_mesh()
	spawn_piece()

func _update_orbit_camera() -> void:
	var target := Vector3(0, PLINTH_TOP + FIELD_H / 2.0, 0)
	var x := orbit_dist * sin(orbit_yaw) * cos(orbit_pitch)
	var y := orbit_dist * sin(orbit_pitch)
	var z := orbit_dist * cos(orbit_yaw) * cos(orbit_pitch)
	camera.position = target + Vector3(x, y, z)
	camera.look_at(target)

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventMouseButton:
		var mb := event as InputEventMouseButton
		if mb.button_index == MOUSE_BUTTON_LEFT:
			dragging = mb.pressed
		elif mb.button_index == MOUSE_BUTTON_WHEEL_UP:
			orbit_dist = clampf(orbit_dist - 1.5, 8.0, 60.0)
			_update_orbit_camera()
		elif mb.button_index == MOUSE_BUTTON_WHEEL_DOWN:
			orbit_dist = clampf(orbit_dist + 1.5, 8.0, 60.0)
			_update_orbit_camera()
	elif event is InputEventMouseMotion and dragging:
		var mm := event as InputEventMouseMotion
		orbit_yaw -= mm.relative.x * 0.01
		orbit_pitch = clampf(orbit_pitch + mm.relative.y * 0.01, 0.15, 1.4)
		_update_orbit_camera()
	elif event is InputEventKey and event.pressed and not event.echo:
		var key := event as InputEventKey
		if not game_started or game_over:
			if game_over and key.keycode == KEY_R:
				restart_game()
			return
		match key.keycode:
			KEY_W: _try_move(0, 0, -1)
			KEY_S: _try_move(0, 0, 1)
			KEY_A: _try_move(-1, 0, 0)
			KEY_D: _try_move(1, 0, 0)
			KEY_LEFT: _try_rotate("y", 1)
			KEY_RIGHT: _try_rotate("y", -1)
			KEY_UP: _try_rotate("x", 1)
			KEY_DOWN: _try_rotate("x", -1)
			KEY_Q: _try_rotate("z", 1)
			KEY_E: _try_rotate("z", -1)
			KEY_C: hold_current_piece()
			KEY_F: fire_laser()
			KEY_SHIFT:
				while _try_move(0, -1, 0):
					pass
				lock_and_clear()
				drop_timer = 0.0
			KEY_SPACE:
				_try_move(0, -1, 0)
				drop_timer = 0.0
			KEY_R:
				board.clear()
				hold_key = null
				_update_locked_mesh()
				spawn_piece()

func _process(delta: float) -> void:
	if game_started and not game_over:
		drop_timer += delta
		if drop_timer > drop_interval:
			drop_timer = 0.0
			if not _try_move(0, -1, 0):
				lock_and_clear()
	for cl in clouds:
		cl.position.x += float(cl.get_meta("speed")) * delta * 3.0
		if cl.position.x > 34.0:
			cl.position.x = -34.0
	if shake_duration > 0.0:
		shake_duration -= delta
		camera.position += Vector3(randf_range(-1, 1), randf_range(-1, 1), randf_range(-1, 1)) * shake_intensity
	else:
		_update_orbit_camera()
