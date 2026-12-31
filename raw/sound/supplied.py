"""Cuts audio/sfx/gun-*.wav from the recordings Maddox supplied, one mp3 per gun
that plays through its sounds one after another. The mp3s are not in this repo.
  python3 raw/sound/supplied.py FOLDER_WITH_MP3S     needs ffmpeg and numpy
A source is found by a word in its file name. An output is a list of pieces:
(from, to, where it starts in the output, volume). Pieces leave out the long
pauses, so a reload fits the gun's reload time without being sped up much."""
import subprocess, sys, wave, pathlib
import numpy as np
R = 44100
OUT = pathlib.Path(__file__).parents[2] / 'audio/sfx'
# The guns' also hold silenced shots, which no gun in the game uses.
CUTS = {
    'L96': {
        'barrett-1': [(4.25, 5.75, 0, 1)], 'barrett-2': [(12.0, 13.5, 0, 1)],
        # Handle up, back and forward. Played after a shot.
        'bolt': [(7.95, 8.03, 0, 1), (8.21, 8.72, .1, 1)],
        'rack-barrett': [(1.88, 2.15, 0, 2), (7.95, 8.03, .3, 1), (8.21, 8.72, .4, 1)],
        'reload-barrett': [(41.15, 43.7, 0, 1)],
    },
    # The game's one revolver. The recording of the plain revolver isn't used.
    'Python': {
        'revolver-1': [(5.05, 6.45, 0, 1)], 'revolver-2': [(7.69, 9.09, 0, 1)],
        'rack-revolver': [(2.12, 2.83, 0, 1)],
        # Cylinder open, shells out, rounds in, cylinder shut.
        'reload-revolver': [(18.8, 18.97, 0, 1), (19.59, 19.85, .19, 1), (20.04, 20.34, .45, 1), (20.55, 20.88, .75, 1), (21.02, 21.2, 1.09, 1), (21.6, 21.79, 1.39, 1)],
    },
    'Eoka': {
        # The blast starts with the stone that sets it off.
        'eoka-1': [(5.24, 6.14, 0, 1)], 'eoka-2': [(14.5, 15.4, 0, 1)],
        'rack-eoka': [(2.45, 2.95, 0, 2), (4.27, 4.42, .42, 1)],
        'reload-eoka': [(11.64, 12.14, 0, 1), (17.64, 18.12, .62, 1), (18.36, 18.5, 1.36, 1)],
    },
    'Thompson': {
        'thompson-1': [(4.4, 5.3, 0, 1)], 'thompson-2': [(6.85, 7.75, 0, 1)],
        'rack-thompson': [(1.82, 2.72, 0, 1)],
        # Magazine out, magazine in, bolt.
        'reload-thompson': [(22.03, 22.44, 0, 1), (23.22, 23.4, .5, 1), (23.58, 23.83, .74, 1), (24.38, 24.92, 1.1, 1)],
    },
    'MP5': {
        'mp5-1': [(4.45, 5.45, 0, 1)], 'mp5-2': [(7.46, 8.46, 0, 1)],
        'rack-mp5': [(1.92, 2.32, 0, 1), (2.5, 2.58, .45, 1)],
        # Handle back, magazine out, magazine in, handle forward.
        'reload-mp5': [(26.34, 26.6, 0, 1), (27.02, 27.3, .36, 1), (28.54, 28.75, .9, 1), (29.2, 29.4, 1.3, 1)],
    },
    'Crossbow': {
        'bow-1': [(5.75, 6.45, 0, 1)], 'bow-2': [(13.8, 14.4, 0, 1)],
        'rack-bow': [(2.12, 2.6, 0, 2), (11.09, 11.22, .44, 1)],
        # The string is wound back, then the bolt clicks in.
        'reload-bow': [(8.34, 8.6, 0, 1), (9.4, 10.18, .24, 1), (10.96, 11.22, 1.03, 1)],
    },
    'LR_300': {
        'lr300-1': [(8.98, 9.98, 0, 1)], 'lr300-2': [(11.87, 12.87, 0, 1)],
        'rack-lr300': [(1.48, 1.92, 0, 1), (2.12, 2.23, .43, 1), (2.33, 2.52, .56, 1)],
        # Magazine out, magazine in, bolt.
        'reload-lr300': [(29.08, 29.22, 0, 1), (29.43, 29.66, .32, 1), (31.34, 31.47, .86, 1), (31.7, 31.91, 1.18, 1), (32.13, 32.36, 1.58, 1)],
    },
    'Semi_Automatic_Rifle': {
        'sar-1': [(5.5, 6.8, 0, 1)], 'sar-2': [(8.6, 9.9, 0, 1)],
        'rack-sar': [(2.18, 2.63, 0, 1), (2.98, 3.26, .46, 1)],
        # Magazine out, magazine in, bolt back and forward.
        'reload-sar': [(27.49, 27.77, 0, 1), (28.8, 29.45, .34, 1), (30.02, 30.3, 1.06, 1), (30.59, 30.84, 1.46, 1)],
    },
    'Semi_Automatic_Pistol': {
        'pistol-1': [(4.2, 5.2, 0, 1)], 'pistol-2': [(6.76, 7.76, 0, 1)],
        'rack-pistol': [(1.93, 2.22, 0, 2), (23.12, 23.39, .26, 1)],
        # Magazine out, magazine in, slide. The flare gun keeps reload-pistol.
        'reload-nine': [(21.54, 21.9, 0, 1), (22.49, 22.62, .4, 1), (22.9, 23.39, .56, 1)],
    },
    'Double_Barrel': {
        'twin-1': [(4.74, 6.5, 0, 1)], 'twin-2': [(8.36, 10.12, 0, 1)],
        # The flare gun keeps rack-twin.
        'rack-double': [(1.94, 2.23, 0, 2), (19.13, 19.3, .3, 1)],
        # Open, two shells out and in, shut.
        'reload-twin': [(14.86, 15.08, 0, 1), (15.74, 16.04, .28, 1), (16.6, 16.76, .64, 1), (17.33, 17.48, .88, 1), (17.86, 18.14, 1.12, 1), (18.77, 18.95, 1.52, 1), (19.13, 19.32, 1.88, 1)],
    },
    'Custom_SMG': {
        'custom-1': [(4.79, 5.69, 0, 1)], 'custom-2': [(15.01, 15.91, 0, 1)],
        'rack-custom': [(1.95, 2.74, 0, 1)],
        # Magazine out, magazine in, bolt.
        'reload-custom': [(22.9, 23.18, 0, 1), (24.42, 24.88, .4, 1), (25.58, 25.98, .97, 1)],
    },
    'Hunting_Bow': {
        'longbow-1': [(4.88, 5.35, 0, 1)], 'longbow-2': [(14.8, 15.27, 0, 1)],
        'rack-longbow': [(1.86, 2.16, 0, 1.5), (3.4, 3.58, .3, 1)],
        # Arrow on the string, string drawn.
        'reload-longbow': [(3.78, 3.93, 0, 1), (4.0, 4.5, .14, 1)],
    },
    # The game has no machine gun. The carbine fires at about the same pace.
    # reload-rifle and rack-rifle stay for the M4.
    'HMLMG': {
        'rifle-1': [(4.3, 5.5, 0, 1)], 'rifle-2': [(8.5, 9.7, 0, 1)],
        'rack-carbine': [(1.63, 2.28, 0, 1)],
        # Lid open, belt out, belt in, lid shut, bolt back and forward.
        'reload-carbine': [(25.95, 26.2, 0, 1), (26.58, 27.05, .27, 1), (28.4, 28.58, .76, 1), (29.12, 29.3, .97, 1), (30.5, 30.72, 1.18, .6), (30.82, 31.05, 1.43, .6)],
    },
    'Nailgun': {
        # Only bursts in this one: the last nail of two of them, which rings out.
        'nailer-1': [(9.284, 9.56, 0, 1)], 'nailer-2': [(12.174, 12.45, 0, 1)],
        'rack-nailer': [(.21, .78, 0, 1)],
        'reload-nailer': [(4.77, 5.2, 0, 1), (5.75, 5.97, .42, 1), (6.27, 6.6, .74, 1)],
    },
    'Pump': {
        # The pump is part of the shot.
        'shotgun-1': [(4.5, 5.95, 0, 1)], 'shotgun-2': [(7.65, 9.1, 0, 1)],
        'pump': [(1.96, 2.84, 0, 1)],
        # Open, five shells, close. The shells are very quiet in the recording.
        'reload-shotgun': [(20.38, 20.8, 0, 1)] + [(a, a + .22, .42 + i * .22, 2.5) for i, a in enumerate((21.45, 21.98, 22.54, 23.16, 23.72))] + [(24.24, 24.5, 1.54, 1)],
    },
}

# The roar goes round as long as the trigger is held: (from, to) is what repeats,
# the quarter second before it is mixed into its end. No reload in this one.
FLAMES = {'flamer-start': (.28, 1.1), 'flamer-loop': (1.2, 5.2), 'flamer-stop': (5.5, 6.3)}


def cut(a, pieces):
    out = np.zeros(int(max(at + e - s for s, e, at, _ in pieces) * R) + 1)
    for s, e, at, v in pieces:
        p = a[int(s * R):int(e * R)] * v
        k = min(int(.02 * R), len(p) // 4)
        p[:88] *= np.linspace(0, 1, 88); p[-k:] *= np.linspace(1, 0, k)
        i = int(at * R); out[i:i + len(p)] += p
    return out


def trim(a):
    """Nothing before the bang, or the shot would lag behind the trigger."""
    return a[max(0, int(np.argmax(np.abs(a) > .12 * np.abs(a).max())) - R // 400):]


def load(word):
    src = [f for f in pathlib.Path(sys.argv[1]).iterdir() if word in f.name]
    if not src: return print('no recording for', word)
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(src[0]), '-map', '0:a', '-ac', '1', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(float)


def save(name, x):
    with wave.open(str(OUT / f'gun-{name}.wav'), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(R)
        w.writeframes((x * 32767).astype('<i2').tobytes())
    print(f'{name:18}{len(x)/R:.2f} s  body {np.sqrt((x[:R//8]**2).mean()):.2f}')


if __name__ == '__main__':
    for word, cuts in CUTS.items():
        a = load(word)
        if a is None: continue
        for name, pieces in cuts.items():
            x = cut(a, pieces); shot = name[-2] == '-'
            if shot: x = trim(x)
            x /= np.abs(x).max()
            # Handling is all short clicks: round off the peaks until the rest is as loud as the other guns'.
            while not shot and np.sqrt((x ** 2).mean()) < .085: x = np.tanh(x * 1.2); x /= np.abs(x).max()
            x *= .92
            k = int((min(.3, len(x) / R / 3) if shot else .03) * R); x[-k:] *= np.linspace(1, 0, k) ** 2
            save(name, x)
    a = load('Flame_Thrower')
    if a is not None:
        # One volume for all three, so that they join up.
        s, e = FLAMES['flamer-loop']; v = .18 / np.sqrt((a[int(s * R):int(e * R)] ** 2).mean())
        for name, (s, e) in FLAMES.items():
            s, e, k = int(s * R), int(e * R), R // 4
            x = a[s:e] * v; u = np.linspace(0, 1, k)
            if name == 'flamer-loop': x[-k:] = x[-k:] * np.sqrt(1 - u) + a[s - k:s] * v * np.sqrt(u)
            else: x[:88] *= np.linspace(0, 1, 88); x[-k:] *= (1 - u) ** 2
            save(name, np.tanh(x) if np.abs(x).max() > .95 else x)
