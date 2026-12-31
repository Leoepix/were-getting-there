"""Builds game-native.exe, the C++ version for Windows, from the committed files.

  python3 desktop/windows/build.py OUTPUT_DIR

Needs Python 3.11+, git, curl and MinGW-w64 (Ubuntu: g++-mingw-w64-x86-64-posix). On Windows any MinGW-w64 with g++ and windres on the PATH will do.
"""
import gzip, hashlib, io, os, re, shutil, struct, subprocess, sys, tarfile, tempfile, zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
SDK = '1.0.4443.33'
SDK_SHA = 'a570cb0767db31c525040c4f889aa32cedbd71ff92d5fc2e0e98b85f9530d44b'
PARTS = ['audio', 'img', 'js', 'css', 'lib', 'index.html', 'models.html', 'manifest.webmanifest', 'SOURCES.md']


def run(*args, **kw):
    return subprocess.run([str(a) for a in args], check=True, **kw)


def tool(name):
    for t in ('x86_64-w64-mingw32-' + name + '-posix', 'x86_64-w64-mingw32-' + name, name):
        if shutil.which(t):
            return t
    sys.exit(name + ' from MinGW-w64 not found')


def sdk(tmp):
    """Microsoft's WebView2 header and loader library."""
    f = tmp / 'sdk.zip'
    name = 'microsoft.web.webview2'
    run('curl', '--retry', '3', '-fsSL', f'https://api.nuget.org/v3-flatcontainer/{name}/{SDK}/{name}.{SDK}.nupkg', '-o', f)
    if hashlib.sha256(f.read_bytes()).hexdigest() != SDK_SHA:
        sys.exit('Wrong checksum for the WebView2 SDK')
    with zipfile.ZipFile(f) as z:
        (tmp / 'WebView2.h').write_bytes(z.read('build/native/include/WebView2.h'))
        # MinGW-w64 lacks this one header
        (tmp / 'EventToken.h').write_text('#pragma once\ntypedef struct EventRegistrationToken { __int64 value; } EventRegistrationToken;\n')
        return z.read('build/native/x64/WebView2Loader.dll'), z.read('LICENSE.txt')


def icon(png):
    """An .ico may simply hold a PNG."""
    w, h = struct.unpack('>II', png[16:24])
    return struct.pack('<HHHBBBBHHII', 0, 1, 1, w % 256, h % 256, 0, 0, 1, 32, len(png), 22) + png


def files(rev):
    """Only committed files: no saves, settings or anything else that lies around."""
    tar = subprocess.run(['git', '-c', 'core.autocrlf=false', '-c', 'core.eol=lf', 'archive', rev, '--', *PARTS], cwd=ROOT, check=True, stdout=subprocess.PIPE).stdout
    with tarfile.open(fileobj=io.BytesIO(tar)) as t:
        for m in t:
            if m.isfile():
                yield m.name, t.extractfile(m).read()


def append(exe, entries):
    """See pack.h for the layout."""
    index = b''
    with exe.open('ab') as out:
        for name, data in entries:
            tag = hashlib.sha256(data).hexdigest()[:16]
            packed = re.search(r'\.(js|css|html)$', name) is not None
            if packed:
                data = gzip.compress(data, 9, mtime=0)
            path = name.encode()
            index += struct.pack('<HBQQ', len(path), packed, out.tell(), len(data)) + tag.encode() + path
            out.write(data)
        at = out.tell()
        out.write(index + b'WGTPACK1' + struct.pack('<QQ', at, len(index)))


def build(out):
    rev = subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=ROOT, text=True).strip()
    with tempfile.TemporaryDirectory() as t:
        tmp = Path(t)
        loader, licence = sdk(tmp)
        (tmp / 'game.ico').write_bytes(icon((ROOT / 'img/icon.png').read_bytes()))
        for f in ('game.rc', 'game.manifest'):
            shutil.copy(HERE / f, tmp)
        (tmp / 'rev.h').write_text(f'#define REV "{rev[:12]}"\n')
        run(tool('windres'), 'game.rc', '-O', 'coff', '-o', 'game.res', cwd=tmp)
        exe = tmp / 'game-native.exe'
        run(tool('g++'), '-std=c++20', '-O2', '-Wall', '-Wextra', '-Wno-missing-field-initializers', '-DUNICODE', '-D_UNICODE', '-D_WIN32_WINNT=0x0A00', '-isystem', tmp, HERE / 'main.cpp', HERE / 'server.cpp',
            tmp / 'game.res', '-o', exe, '-municode', '-mwindows', '-static', '-s', '-lws2_32', '-lole32', '-lshell32', '-lshlwapi', '-luuid')
        append(exe, [('@WebView2Loader.dll', loader), ('licenses/webview2.txt', licence), *files(rev)])
        out.mkdir(parents=True, exist_ok=True)
        shutil.move(exe, out / exe.name)
    print(out / exe.name, round((out / exe.name).stat().st_size / 1e6), 'MB', rev[:12])


if __name__ == '__main__':
    build(Path(sys.argv[1]).resolve())
