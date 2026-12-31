"""Cuts the gun recordings in audio/sfx/gun-*.wav from the CC0 originals listed
in SOURCES.md ("Gun sounds from recordings").
  python3 raw/sound/guns.py FOLDER_WITH_ORIGINALS     needs ffmpeg and numpy
Each output is a list of parts: (file, take, seconds, pitch). A take is the nth
separate bang in that file. Levels are evened out, so guns differ by character
and by the volume given in js/gun-sounds.js, not by how they were recorded."""
import subprocess, sys, wave, pathlib
import numpy as np
R = 44100
SRC, OUT = pathlib.Path(sys.argv[1]), pathlib.Path(__file__).parents[2] / 'audio/sfx'
SHOTS = {
    'pistol': [('walther-ppq-near-shot%d.flac' % i, 0, 1, 1) for i in (1, 2)],
    'revolver': [('smith-wesson-642-near-shot1.flac', 0, 1.1, .88), ('smith-wesson-642-near-shot2.flac', 0, .5, .88)],
    'eoka': [('blackpowder.wav', i, .6, .95) for i in (0, 2)],
    'flare': [('ignition.flac', 0, 1.15, 1)],
    'shotgun': [('model-12-near-shot1.flac', 0, 1.3, 1), ('nova-near-shot1.flac', 0, 1.3, 1)],
    'twin': [('charles-daly-12ga-near-shot1.flac', 0, 1.3, .92), ('mossberg-near-shot1.flac', 0, 1.3, .92)],
    'smg': [('carl-gustav-m45-near-shot%d.flac' % i, 0, .7, 1) for i in (1, 2)],
    'mp5': [('bersa-near-shot%d.flac' % i, 0, .7, 1) for i in (1, 2)],
    'custom': [('ppsh-near-shot%d.flac' % i, 0, .7, 1) for i in (1, 2)],
    'thompson': [('1911-45-near-shot%d.flac' % i, 0, .8, 1) for i in (1, 2)],
    'nailer': [('marvel.wav', i, .3, 1.1) for i in (0, 2)],
    'rifle': [('savage-10-300blk-near-shot%d.flac' % i, 0, 1, 1) for i in (1, 2)],
    'm4': [('ar-15-near-shot%d.flac' % i, 0, .8, 1) for i in (1, 2)],
    'lr300': [('ar-15-mid-shot1.flac', 0, 1, 1), ('tikka-near-shot2.flac', 0, 1, 1)],
    'sar': [('sks-near-shot%d.flac' % i, 0, 1, 1) for i in (1, 2)],
    'barrett': [('springfield-1917-3006-near-shot%d.flac' % i, 0, 1.6, .7) for i in (1, 2)],
    'bow': [('Crossbow_Shoot.wav', i, .3, 1) for i in (0, 3)],
    'longbow': [('English_Longbow_Shoot.wav', i, .35, 1) for i in (0, 3)],
}
# (file, start, end). Played a little faster or slower to fill the reload time.
LOADS = {
    'reload-pistol': ('reload.wav', 0, 1.6), 'reload-rifle': ('assaultriflereload1_0.wav', 0, 1.55),
    'reload-smg': ('gunreload1.wav', 0, 1.55), 'reload-shells': ('4_Shell_Reload.mp3', 2.0, 4.0),
    'reload-twin': ('db-reload.wav', 0, 1.6), 'reload-bow': ('Crossbow_Place_Bolt.wav', .3, 1.6),
    'reload-longbow': ('English_Longbow_Nock_Arrow.wav', 0, .65), 'pump': ('shotguncock_0.wav', 0, .47),
    # Heard each time the gun is taken out.
    'rack-pistol': ('reload.wav', .88, 1.35), 'rack-rifle': ('assaultriflereload1_0.wav', .97, 1.55),
    'rack-smg': ('gunreload1.wav', 1.12, 1.57), 'rack-twin': ('db-reload.wav', 1.0, 1.6),
    'rack-revolver': ('singlebullet1.wav', 0, .3), 'rack-rocket': ('clipload1.wav', 0, .25),
    'rack-flamer': ('flame_0.ogg', 0, .45), 'rack-bow': ('Crossbow_Set_Nut_Against_Sear.wav', 0, .7),
    'rack-longbow': ('English_Longbow_Set_Arrow.wav', 0, .7),
}


def load(name, rate=1.0):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(SRC / name), '-ac', '1', '-ar', str(int(R / rate)), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()


def bangs(a):
    n = R // 50
    e = np.abs(a[:len(a) // n * n]).reshape(-1, n).max(1)
    out, last = [], -99
    for i in np.flatnonzero(e > .12 * e.max()):
        if i - last > 15: out.append(i * n)
        last = i
    return [max(0, b + int(np.argmax(np.abs(a[b:b + 2 * n]) > .1 * e.max())) - R // 400) for b in out]


def save(name, a, fade=.12, loud=.24):
    a = a - a.mean()
    # Lift the body of the sound against its first spike, then hold the peak.
    a = a / np.abs(a).max()
    for _ in range(12):
        body = np.sqrt((a[:R // 8] ** 2).mean())
        if body >= loud: break
        a = np.tanh(a * 1.25)
    a *= .92 / np.abs(a).max()
    k = min(int(fade * R), len(a) // 2)
    a[-k:] *= np.linspace(1, 0, k) ** 2
    a[:40] *= np.linspace(0, 1, 40)
    with wave.open(str(OUT / f'gun-{name}.wav'), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(R)
        w.writeframes((a * 32767).astype('<i2').tobytes())
    print(f'{name:18}{len(a)/R:.2f} s  body {np.sqrt((a[:R//8]**2).mean()):.2f}')


for gun, takes in SHOTS.items():
    for i, (f, take, sec, pitch) in enumerate(takes, 1):
        a = load(f, pitch); at = bangs(a)[take]
        save(f'{gun}-{i}', a[at:at + int(sec * R)], .25 if sec > .5 else .08)
for name, (f, a, b) in LOADS.items():
    a, b = int(a * R), int(b * R); s = load(f)
    s = s[a:b] if a or not name.startswith('rack') else s[bangs(s)[0]:][:b]
    s = s[max(0, int(np.argmax(np.abs(s) > .08 * np.abs(s).max())) - 200):]
    save(name, s, .04, .1)
# Two seconds of roaring fire whose end runs into its start.
a, n, k = load('fireseamless.wav'), 2 * R, R // 4
loop = a[k:k + n].copy(); u = np.linspace(0, 1, k)
loop[-k:] = loop[-k:] * np.sqrt(1 - u) + a[:k] * np.sqrt(u)
loop *= .8 / np.abs(loop).max()
with wave.open(str(OUT / 'gun-flamer-loop.wav'), 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(R); w.writeframes((loop * 32767).astype('<i2').tobytes())
save('flamer-start', load('flame-thrower.wav'), .3, .1)
