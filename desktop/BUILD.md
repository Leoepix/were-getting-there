# Desktop game
The desktop-only launcher starts the bundled local server. The browser game never loads the launcher. The desktop preload still supplies a compiled C++ vehicle collision routine, but the game no longer calls it: it holds 128 bodies, and js/right-of-way.js now finds nearby cars with a grid on every platform. To rebuild it with clang++ and wasm-ld 19, run `python3 desktop/native/traffic.py` from the repository root.

Run `python3 desktop/build.py linux-x64 dist` from a clean checkout with Python 3.11+, curl, tar, unzip and squashfs-tools. For win32-x64 install NSIS and 7z on Linux. For darwin-arm64 and darwin-x64 use macOS with zip and codesign. WGT_CACHE can point to an existing directory of verified upstream Electron ZIPs and the AppImage runtime named runtime. Hashes are pinned in build.py. Builds include the game revision from HEAD.

On main, change desktop/release-tag to a new tag to build and publish. A manual run can resume a draft release. The workflow refuses to overwrite a published version. The Windows bootstrap caches files under the current user's local app data. A developer certificate and notarization are not included.

## Windows in C++
`python3 desktop/windows/build.py dist` makes `game-native.exe`: the same game, UI and all, without Electron or Node. main.cpp is a Win32 window with WebView2 (the browser engine that comes with Windows 11 and current Windows 10), server.cpp sends it the files on `philly.localhost:8124`, and pack.h reads those files from the end of the exe, so nothing is unpacked. The game logic is still the JavaScript in js/. It can join a room by IP but not host one, and it has no updater: both need server/server.js. Its saves are its own, in `%LOCALAPPDATA%\Were Getting There`. F11 is full screen.

The workflow "Windows C++ build" builds it on every change in desktop/windows, checks every file it serves (check.py) and plays on a real Windows machine: `--smoke DIR` takes pictures of the title and the first street into DIR. The exe is the artifact `game-native` of that run. It is not part of the releases.
