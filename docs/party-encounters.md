# House parties and random warehouse raves

## Encounters
One ambient gathering at a time in outdoor solo free roam. The initial check is after 60 seconds of eligible play; after a gathering ends, another is scheduled after 175–290 seconds. If there is no suitable lot, retry after 32 seconds. Daytime favors house parties; after about 7 PM or before dawn a warehouse rave may be selected instead. Parties last three minutes, raves four minutes. Encounters choose already streamed residential rowhomes/houses or industrial-style warehouse lots near the player; they avoid active takeovers and require clear sidewalk/frontage space for the crowd. They do not change roads, lot ownership, collision, or building interiors.

House parties have 5–12 animated guests; raves 12–26, colored facade lights, a limited dynamic light and speaker props where there is clear space. Walk near the venue to discover it and reveal its map marker. Events clean up when they expire, the player travels away, the tile unloads, or the player leaves eligible free roam.

## Sound
The dedicated `js/party-catalog.js` contains relative file URLs in `audio/parties/`. Add user-provided audio files there and catalog them with a title, ID, URL and kind (`house`, `rave`, or `both`). Each encounter shuffles its appropriate playlist and advances on track end. The user-provided catalog includes 53 selections, compressed to 112 kbps stereo MP3 for game download size. Some tracks are shared by both venues. The 29-minute Liquicity yearmix is stored in six consecutive MP3 segments; it starts at a random segment for variety in short encounters and then advances in sequence. The catalog is independent of car radio stations.

Audio fades with distance (house radius 85, rave radius 145 world units); the sound is muffled at a distance and inside vehicles, pans relative to player orientation, and ducks the normal soundtrack when actually playing. It respects the game's music volume, pauses with menus/background tabs and yields to story/mission music. The browser may require interaction before starting audio. Unsupported or failed tracks are skipped.

## Development controls
F2 → T → World → House parties and raves. Start nearest house party/rave, end the encounter, or import local audio files for the respective type. Imports stay in the current browser session and do not upload anything to GitHub. The developer panel reports the current street, time left, track, and catalog counts.

## Tests
Run `node raw/rig/party-events-test.cjs` and `node raw/rig/takeover-test.cjs`. The new mock test covers nearest eligible lot, discovery, music falloff and stereo direction, volume and mute, local import, track advancement, streamed venue cleanup and solo gating. Actual WebGL visuals, real browser audio, and the clearance of every generated block should be playtested. This is an exterior/frontage encounter system, not enterable house interiors or synchronized multiplayer parties.
