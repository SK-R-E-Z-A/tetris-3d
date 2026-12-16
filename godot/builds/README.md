# Native builds

- **Windows:** `Tetris.exe` (x86_64, PCK embedded)
- **Android:** `Tetris.apk` (arm64-v8a, debug-signed, package `com.tetris3d.game`)

## Run

Windows: double-click `Tetris.exe`.

Android (USB debugging authorized):

```powershell
adb install -r .\Tetris.apk
adb shell am start -n com.tetris3d.game/com.godot.game.GodotApp
```

Godot project root: `godot/`
