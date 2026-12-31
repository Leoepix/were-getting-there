# Car radio

The stereo works in road cars, including the F80 M3. It is separate from the on-foot story radio and the engine/effects mixer.

## Built-in music

The game ships with the supplied tracks in `audio/radio/`. No setup or music import is required: download the game, start the local HTTP server, enter an equipped car, and the first track plays if radio power is enabled. If the browser blocks autoplay, press J or Play.

The catalog is in `js/radio-catalog.js`, loaded before `js/car-radio.js`. Audio files are ordinary relative MP3 URLs, streamed individually by the browser. The entire playlist is not downloaded into browser storage on launch. Keep the audio folder with the game.

Philly FM plays every track; City Routes, Local Legends and After Hours are title-based groupings, not genre classification. The playlist still supports manual station assignment, persisted locally.

## On the rebuilt map

The car radio and headphones play here; js/phone-city.js gives them their time and keys (docs/phone.md). js/friend-songs.js loads, but nothing plays friend songs yet, because Rebuild.frame does not call Game.step. raw/rig/friend-songs.cjs tests the original map, so it only runs on main. FriendSongs.play(track, {kind}) followed by FriendSongs.tick(dt) and CarRadio.mix(true) each frame does play a song here.

## Optional personal music

Press K and choose Import folder or Add songs to add extra tracks. These additional files are stored locally in the browser, never uploaded. If browser storage is unavailable, custom imports last for that session; bundled tracks always work when the game folder is served. Previously imported copies of the exact bundled files are suppressed without removing personal files or existing settings.

## Controls

- K: radio panel (also available by aiming at the physical screen in first person and clicking).
- J: play/pause; left/right bracket: station down/up.
- Comma/period: previous/next track; minus/equal: volume down/up.
- The dashboard has a lit track display, volume indicator, play/pause, station advance, previous/next and volume buttons.
- The panel adds power, shuffle, seeking, track selection, and station assignment.
- When leaving the car, radio playback pauses; it resumes on the next entry if enabled. The game soundtrack is muted while the radio plays, and story speech temporarily lowers radio volume.
- Keyboard radio controls work in chase view too. Switch to first-person view to see the dashboard.

## Validation

Run `node raw/rig/radio-catalog-test.cjs` from the repository root. Checks the manifest, MP3 paths and sizes, startup selection, station/track controls, volume, saved station overrides, optional imports, and deduplicating old imported copies with the real bundled Three.js library and mocked browser audio/storage. Full live-browser gameplay still requires a playtest.
