# SpaceBitz Desktop 03 · v1.14.1

The Windows x64 release uses Godot 4.8 and WebView2. It includes the project, tests, and a standalone browser fallback. GitHub Pages deploys from main separately.

The nine numbered parts are a byte-for-byte backup of the Windows ZIP. Keep all parts in one directory. Run Join.cmd on Windows or run the following from the Windows directory on Linux or macOS.

```sh
cat SpaceBitz.zip.00[1-9] > SpaceBitz-Windows-Godot-4.8-v1.14.1.zip
```

The SHA-256 digest is `2f4b3e2391b6d34083a01872499ca5496452621e621e6e1b5eb31fcb8e1c11e4`.

Extract the ZIP before launching SpaceBitz.exe. Choose Start Game → Earth. Walk using WASD, sprint with Shift, jump with Space and move your mouse to look. R collects samples or launches beside the ship.

## Desktop 03 changes

- Animated title sky, planet horizons, full-window voyage setup and refreshed surface and flight panels.
- New explorer suit with stride and jump poses. Space is required to climb a block.
- F5 or V cycles chase, first person and front view. Mouse capture starts on entry where supported.
- Hold left click for three seconds on an outlined block. Right-click to place the selected stack. E opens the 3 × 10 inventory.
- Inventory and terrain changes are stored with the desktop voyage. Back up saves before updating. Mobile does not retain these new fields.
