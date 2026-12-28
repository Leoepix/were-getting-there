#!/usr/bin/env python3
"""Finds where each line of a long take ends by listening for its words, for takes that come without word times.
Needs `pip install pocketsphinx` (it brings its own English model) and ffmpeg.
  python3 raw/voice/align.py take.json     adds "ends" to the takes that need it, then run cut.py"""
import json, re, subprocess, sys, tempfile, urllib.request
from pocketsphinx import Decoder
SAY = {'1994': 'nineteen ninety four', '4:44': 'four forty four', '’': "'", '-': ' '}
NEW = {'manayunk': 'M AE N AH Y AH NG K'}  # words the model lacks; the others get a grunt
f = sys.argv[1]; D = json.load(open(f)); alt = {g['generation_id']: g.get('fallback_download_url') for g in D['generation_links']}
for m in D['media']:
  if m.get('words'): continue
  tmp = tempfile.mktemp('.mp3'); urllib.request.urlretrieve(alt.get(m['generation_id']) or m['url'], tmp)
  raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', tmp, '-ar', '16000', '-ac', '1', '-f', 's16le', '-'], capture_output=True, check=True).stdout
  d = Decoder(samprate=16000, loglevel='FATAL', beam=1e-80, pbeam=1e-80, wbeam=1e-60); W = []; paras = m['prompt'].split('\n\n')
  for n, p in enumerate(paras):
    p = re.sub(r'\[[^\]]*\]', '', p).lower()
    for a, b in SAY.items(): p = p.replace(a, b)
    for w in re.findall(r"[a-z']+", p):
      if d.lookup_word(w) is None: d.add_word(w, NEW.get(w, 'AH'), True)
      W.append((n, w))
  d.set_align_text(' '.join(w for _, w in W)); d.start_utt(); d.process_raw(raw, full_utt=True); d.end_utt()
  S = [s for s in d.seg() if re.match(r"[a-z']", s.word)] if d.hyp() else []
  if len(S) < len(W) - 1: print(m['generation_id'], 'could not be aligned'); continue
  E = {}
  for (n, _), s in zip(W, S): E.setdefault(n, [s.start_frame / 100, 0])[1] = s.end_frame / 100
  L = [E[n] for n in sorted(E)]; m['ends'] = [(L[i][1] + L[i + 1][0]) / 2 for i in range(len(L) - 1)]; print(m['generation_id'], m['ends'])
json.dump(D, open(f, 'w'))
