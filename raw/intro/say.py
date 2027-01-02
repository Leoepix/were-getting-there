"""The spoken line of the Dubb Studios clip, with Kokoro-82M (Apache 2.0), a free voice that runs offline.
  pip install kokoro-onnx soundfile
  python3 raw/intro/say.py model.onnx am_michael.bin voice.wav
Both files are from huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX (onnx/model.onnx and voices/). "Dub" is spelled for the ear."""
import os, sys, tempfile
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
model, voice, out = sys.argv[1:]
with tempfile.TemporaryDirectory() as t:
  z = os.path.join(t, 'v.npz'); np.savez(z, v=np.fromfile(voice, np.float32).reshape(-1, 1, 256))
  a, r = Kokoro(model, z).create('This is a Dub Studios production.', voice='v', speed=.88, lang='en-us')
sf.write(out, a, r)
