Download your platform's **game** file under Assets. The full game and local multiplayer launcher are included. No separate checkout, Node installation or folder selection is required.

- Windows x64. Open **game.exe**. On first launch it unpacks to your local app data folder. Keep about 700 MB free.
- Mac. Extract the ARM64 ZIP for Apple silicon or the x64 ZIP for Intel. Open **game.app**.
- Linux x64. Mark **game.AppImage** executable and open it. The system must support AppImage and Electron sandboxing.

These are unsigned test builds. Windows and macOS gameplay have not been verified on those systems. The desktop app uses Electron and a C++ collision routine compiled to WebAssembly.

Choose single player, host on your local network, or join by IP using the same room and port 8123. Desktop saves are separate from your browser.

This release adds more pedestrians and traffic on busy streets, bus and pedestrian collision checks, passengers at stops, and traffic lights with simulated phases. Driver fares use an estimate from FTA revenue and boarding data. Timing and payments are game mechanics.

The local updater checks main, offers a five-second prompt, and keeps the previous game snapshot after an update. Use Check for updates to restore it or browse Version history. The updater handles game files. Desktop runtime and local server replacements require another release download. Older versions may not read newer saves.
