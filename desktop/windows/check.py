"""Starts game-native.exe --serve on Windows and checks what its file server sends: python desktop/windows/check.py game-native.exe"""
import gzip, hashlib, http.client, random, subprocess, sys, time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent


def ask(path, method='GET', **headers):
    c = http.client.HTTPConnection('127.0.0.1', 8124, timeout=20)
    c.request(method, path, headers={k.replace('_', '-'): v for k, v in headers.items()})
    r = c.getresponse()
    return r.status, dict((k.lower(), v) for k, v in r.getheaders()), r.read()


def main(exe):
    game = subprocess.Popen([exe, '--serve'])
    try:
        for _ in range(60):
            try:
                ask('/')
                break
            except OSError:
                time.sleep(.5)
        names = subprocess.check_output(['git', 'ls-files', 'js', 'css', 'img', 'lib', 'audio', 'index.html'], cwd=ROOT, text=True).split('\n')[:-1]
        for n in names:
            status, head, body = ask('/' + n)
            if head.get('content-encoding') == 'gzip':
                body = gzip.decompress(body)
            real = (ROOT / n).read_bytes()
            assert status == 200 and hashlib.sha256(body).digest() == hashlib.sha256(real).digest(), n
        wav = (ROOT / 'audio/sfx/hitmarker.wav').read_bytes()
        s, h, b = ask('/audio/sfx/hitmarker.wav', Range='bytes=100-199')
        assert (s, b, h['content-range']) == (206, wav[100:200], f'bytes 100-199/{len(wav)}')
        s, h, b = ask('/audio/sfx/hitmarker.wav', Range='bytes=-50')
        assert (s, b) == (206, wav[-50:])
        assert ask('/audio/sfx/hitmarker.wav', Range='bytes=99999999-')[0] == 416
        s, h, b = ask('/css/game.css')
        assert ask('/css/game.css', If_None_Match=h['etag'])[0] == 304
        s, h, b = ask('/', 'HEAD')
        assert s == 200 and not b and int(h['content-length']) > 0
        for p in ('/@WebView2Loader.dll', '/../main.cpp', '/server/server.js', '/%2e%2e/main.cpp', '/lan', '/updates'):
            assert ask(p)[0] == 404, p
        assert ask('/', Host='evil.example')[0] == 403
        assert ask('/', 'POST')[0] == 405
        print(len(names), 'files and 13 requests checked')
    finally:
        game.kill()


main(sys.argv[1])
