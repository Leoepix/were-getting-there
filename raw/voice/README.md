# Recorded voices

The game plays `audio/voice/<sum>.mp3` when a line with that sum of letters is shown (`js/voice9.js`). `js/voicelines.js` lists what exists. A line without a recording works as before.

1. `node raw/voice/lines.cjs` shows how many letters each group of written lines has, `json` writes them out. Anything between asterisks is a stage direction and is not spoken.
2. Make the takes with ElevenLabs. One take holds several lines of one person, one per paragraph, with the words exactly as they are in the game. A direction in square brackets at the start is allowed with Eleven v4.
3. `python3 raw/voice/cut.py take.json` cuts them (needs ffmpeg). `take.json` is the answer of the flow status call. If a take has no word times in it, run `raw/voice/align.py take.json` first: pauses alone can put a cut in the wrong place. Voice ids and the effects on Gridlock and Dot are at the top of cut.py.

Do not make voices that imitate real people. Meek Mill, Lil Uzi Vert and Kur stay silent for that reason.
`take.json` files hold signed links: do not commit them.
