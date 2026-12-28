#!/usr/bin/env python3
"""Cuts ElevenLabs takes into one file per line and writes js/voicelines.js.
Each take holds several lines, one per paragraph; the word times that come with it (or, for long takes, the pauses) say where to cut.
  python3 raw/voice/cut.py take.json [more.json]   (the saved answers of creative_get_flow_run_status)
A line keeps its file while its words stay the same, so run it again with only the new takes."""
import json, os, re, subprocess, sys, tempfile, urllib.request
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'); OUT = os.path.join(ROOT, 'audio/voice'); JS = os.path.join(ROOT, 'js/voicelines.js')
VO = {  # voice id: who it is in the game, and m or f for people on the street
  'InPfT8SCsBWmxrEUIkkQ': 'dolores', 'mdpRX5ndZ28fmYwb5P0J': 'dot', 'nPczCjzI2devNBz1zQrb': 'grid', 'TX3LPaxmHKxFdv7VOQHJ': 'isaac', 'iP95p4xoKVk53GoZ742B': 'jameo', 'CwhRBWXzGAHq8TQ4Fs17': 'james', 'N2lVS1w4EtoT3dr4eOWO': 'luca',
  'bIHbv24MWmeRgasZH58o': 'lyle', 'SOYHLrjzK2X1ezoPC6cr': 'dox', 'zc6OVIjixzOZm19Nn27u': 'leo', 'cjVigY5qzO86Huf0OWal': 'gabe', '7T1ouxSv8jV6JIMAekcd': 'trey', 'sm7m2Yarw0lu32ckWn9R': 'charlie',
  'pqHfZKP75CvOlQylNhV4': 'm', 'FGY2WhTYpPnrIDTdsKH5': 'f', 'hpp4J3VqNfWAUOO0d1Us': 'f' }
FX = {'grid': 'asetrate=37926,aresample=44100,atempo=1.08,aecho=0.8:0.5:70|140:0.28|0.16,bass=g=5,', 'dot': 'highpass=f=320,lowpass=f=3300,acompressor=threshold=0.1:ratio=4,'}
def key(t):  # the same sum as Voice.key in js/voice9.js
  h = 0x811c9dc5
  for c in re.sub(r'[^a-z0-9]', '', t.lower()): h = ((h ^ ord(c)) * 0x01000193) & 0xffffffff
  return '%08x' % h
def by_words(words, paras):
  W = [w for w in words if w['type'] == 'word']; paras = [p.split() for p in paras]; assert sum(map(len, paras)) == len(W); i = 0; L = []
  for p in paras:
    ws = W[i:i + len(p)]; i += len(p); real = []; d = 0
    for w in ws:
      if '[' in w['text']: d = 1
      if not d: real.append(w)
      if ']' in w['text']: d = 0
    if real: L.append((' '.join(w['text'] for w in real), real[0]['start'], real[-1]['end']))
  return L
def by_silence(mp3, paras, total, ends=None):
  """long takes come without word times: choose the pauses that best fit how long each line should be"""
  T = [t for t in (re.sub(r'\[[^\]]*\]', '', p).strip() for p in paras) if t]
  r = subprocess.run(['ffmpeg', '-hide_banner', '-i', mp3, '-af', 'silencedetect=n=-36dB:d=0.22', '-f', 'null', '-'], capture_output=True, text=True).stderr
  S = list(zip([float(x) for x in re.findall(r'silence_start: (-?[\d.]+)', r)], [float(x) for x in re.findall(r'silence_end: ([\d.]+)', r)]))
  a0 = S[0][1] if S and S[0][0] < .1 else 0; G = [g for g in S if g[0] > .1 and g[1] < total - .1]; b0 = S[-1][0] if S and S[-1][1] > total - .1 else total
  if ends:  # align.py heard where the lines end: take the pause nearest to each
    E = [(a0, a0)] + [min(G, key=lambda g: max(g[0] - x, x - g[1], 0)) for x in ends] + [(b0, b0)]
    return [(t, E[n][1], E[n + 1][0]) for n, t in enumerate(T)]
  need = [len(t) + 9 * len(re.findall(r'[.!?:,…]', t)) for t in T]; rate = (b0 - a0) / sum(need); N = len(T); best = {-1: (0, [])}
  for n in range(N - 1):  # after line n comes gap g
    nx = {}
    for p, (c, path) in best.items():
      st = G[p][1] if p >= 0 else a0
      for g in range(p + 1, len(G)):
        d = G[g][0] - st; e = need[n] * rate; v = c + ((d - e) / (.6 + .25 * e)) ** 2 - 2.2 * min(1.6, G[g][1] - G[g][0])
        if g not in nx or v < nx[g][0]: nx[g] = (v, path + [g])
    best = nx
  def last(q): d = b0 - G[q[0]][1]; e = need[-1] * rate; return q[1][0] + ((d - e) / (.6 + .25 * e)) ** 2
  path = min(best.items(), key=last)[1][1]; E = [(a0, a0)] + [G[g] for g in path] + [(b0, b0)]
  for g in path: print('   pause %.2f' % (G[g][1] - G[g][0]), end='')
  print('  | longest not used: %.2f' % max([G[g][1] - G[g][0] for g in range(len(G)) if g not in path] or [0]))
  return [(t, E[n][1], E[n + 1][0]) for n, t in enumerate(T)]
def main():
  os.makedirs(OUT, exist_ok=True); have = {}
  if os.path.exists(JS): have = json.loads(open(JS, encoding='utf8').read().split('=', 1)[1].rstrip().rstrip(';'))
  for f in sys.argv[1:]:
    D = json.load(open(f)); D = json.loads(D['content']) if isinstance(D, dict) and isinstance(D.get('content'), str) else D
    alt = {g['generation_id']: g.get('fallback_download_url') for g in D['generation_links']}
    for m in D['media']:
      vid = m['voice']['voice_id']; who = VO.get(vid, 'x'); adam = vid == 'pNInz6obpgDQGcFmaJgB'
      if adam: who = 'theo' if m['model_id'] == 'eleven_v4' else 'm'
      tmp = tempfile.mktemp('.mp3'); url = alt.get(m['generation_id']) or m['url']; urllib.request.urlretrieve(url, tmp)
      paras = m['prompt'].split('\n\n'); L = by_words(m['words'], paras) if m.get('words') else by_silence(tmp, paras, m['duration_secs'], m.get('ends'))
      for n, (t, a, b) in enumerate(L):
        s = max(0, a - .12, (L[n - 1][2] if n else 0) - .02); e = min(m['duration_secs'], b + .3, L[n + 1][1] - .03 if n + 1 < len(L) else 1e9); k = key(t); dst = os.path.join(OUT, k + '.mp3')
        af = FX.get(who, '') + 'silenceremove=start_periods=1:start_threshold=-46dB:start_silence=0.04,areverse,silenceremove=start_periods=1:start_threshold=-46dB:start_silence=0.1,areverse,loudnorm=I=-17:TP=-1.5:LRA=11,aresample=44100,afade=t=in:d=0.02'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(s), '-to', str(e), '-i', tmp, '-ac', '1', '-af', af, '-b:a', '64k', dst], check=True)
        dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', dst], capture_output=True, text=True).stdout); have[k] = [who, round(dur, 2)]
        print(f'{who:8} {dur:5.2f}s {len(t) / dur:5.1f} letters/s  {t[:70]}')
  open(JS, 'w', encoding='utf8').write("/* made by raw/voice/cut.py: which written lines have a recording in audio/voice, who says it, how long it lasts */\nconst VOICED=" + json.dumps(have, separators=(',', ':')) + ';\n')
main()
