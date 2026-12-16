class_name Sfx
extends Node

var enabled := true
var _players: Dictionary = {}

func toggle() -> bool:
	enabled = not enabled
	return enabled

func play(kind: String) -> void:
	if not enabled:
		return
	var freq := 220.0
	var dur := 0.08
	match kind:
		"move":
			freq = 150.0; dur = 0.05
		"rotate":
			freq = 400.0; dur = 0.08
		"drop":
			freq = 120.0; dur = 0.12
		"clear":
			freq = 660.0; dur = 0.22
		"laser":
			freq = 880.0; dur = 0.15
		"gameover":
			freq = 90.0; dur = 0.5
	_beep(freq, dur)

func _beep(freq: float, dur: float) -> void:
	var gen := AudioStreamGenerator.new()
	gen.mix_rate = 22050
	var player := AudioStreamPlayer.new()
	player.stream = gen
	add_child(player)
	player.play()
	var playback := player.get_stream_playback() as AudioStreamGeneratorPlayback
	if playback == null:
		player.queue_free()
		return
	var frames := int(22050 * dur)
	for i in frames:
		var t := float(i) / 22050.0
		var env := 1.0 - (t / dur)
		var sample := sin(TAU * freq * t) * 0.18 * env
		playback.push_frame(Vector2(sample, sample))
	get_tree().create_timer(dur + 0.05).timeout.connect(player.queue_free)
