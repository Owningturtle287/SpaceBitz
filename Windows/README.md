# SpaceBitz Desktop 04 · v1.15.0

The Windows x64 release uses Godot 4.8 and WebView2. It includes the project, tests, and a standalone browser fallback. GitHub Pages deploys from main separately.

The nine numbered parts are a byte-for-byte backup of the Windows ZIP. Keep all parts in one directory. Run Join.cmd on Windows or run the following from the Windows directory on Linux or macOS.

```sh
cat SpaceBitz.zip.00[1-9] > SpaceBitz-Windows-Godot-4.8-v1.15.0.zip
```

The SHA-256 digest is `6092dc08842015094b2f93e005c563ff2d3bc61c8ef07f7067b4bc8b839040a7`.

Extract the ZIP into a new folder and run SpaceBitz.exe. Choose Start Game → Earth on a new voyage. Pre-existing voyages retain the previous terrain and mining system.

## Desktop 04 • v1.15.0 • Contours and field surveys

- Sloping terrain, local excavation and persistent material placement on new voyages.
- Use B near Earth's lander to move between Glasswater Wetlands, Midnight Coast, Copper Badlands and Aurora Highlands. Cratered and fractured-ice profiles cover the Moon and Europa.
- Q scans the target. Hold left to mine. E selects a stack, right click places material and L opens expandable field records. R launches. Use WASD, Space, Shift and F5 as before.
- Source, guide, sample catalog, comparison frames, traversal clip and measurements are in Developer. See Review/Field-Guide.md for known limitations including streaming stalls and incomplete hardware verification.

Back up voyages before playing. Older versions and the mobile edition do not retain terrain surveys.
