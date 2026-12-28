# Car radio

The stereo works in road cars, including the F80 M3. It is deliberately separate from the on-foot story radio and from the engine and effects mixer.

## Set up music (one time per browser/origin)

1. Extract your own music archive on your computer. This repository does not include the audio.
2. Launch the game as usual from a local HTTP server. Keep using the same hostname and port.
3. Enter a car and press K. Choose Import folder, or Add songs and select the audio files.
4. The library, volume, station, shuffle, power and playback position are saved locally in your browser. No files or track names are sent to a server. If storage is unavailable, session playback still works; re-import next time.
5. Select any song in the playlist. The station dropdown beside a song lets you organize it into City Routes, Local Legends or After Hours. Philly FM plays every track. Automatic assignment is based on titles only, not genre.

## Controls

- K: radio panel (also available by aiming at the physical screen in first person and clicking).
- J: play/pause; left/right bracket: station down/up.
- Comma/period: previous/next track; minus/equal: volume down/up.
- The dashboard has a lit track display, volume indicator, play/pause, station advance, previous/next and volume buttons.
- The panel adds power, shuffle, seeking, track selection, and station assignment.
- When leaving the car, radio playback pauses; it resumes on the next entry if enabled. The game soundtrack is muted while the radio plays, and story speech temporarily lowers radio volume.
- Keyboard radio controls work in chase view too. Switch to first-person view to see the dashboard.
- If your browser blocks autoplay, press J or Play.

## Validation

Syntax checked; mocked browser/audio/storage integration tested against the actual bundled Three.js library, including track routing, settings, entry/exit, audio mixing and dashboard click raycasting. Real browser decoding, persistence, and in-game visual review still require a live playtest.
