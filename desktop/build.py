"""Run python3 desktop/build.py PLATFORM OUTPUT_DIR from a clean checkout."""
import hashlib, os, shutil, subprocess, sys, tempfile, zipfile
from pathlib import Path

VERSION='45.8.3'
CHECKSUMS={
    'darwin-arm64':'84f1ec67f762bcdefc201c230cbbf289259e9e095ff7327094f6a3c9776a9cb2',
    'darwin-x64':'f95e531c5e2c6ecc4f867b9b8f3e5d636115e4f4cd55b34acc74ff43e6119a5b',
    'linux-x64':'274b637d90afc70e027efac2423161769b4ccc953c3af248d0287af6e6fe5d4c',
    'win32-x64':'ecd177071a451c969516cc945187ea1c9dcd5c95804c852081e8d36a994c7600'
}
RUNTIME='617aa77314d57c8b8e4fae9c3f0b35af7b30d5529cb69e98f64f92510ed98a46'

def run(*args,cwd=None):
    subprocess.run(args,cwd=cwd,check=True)

def fetch(url,path,sha):
    cache=Path(os.environ.get('WGT_CACHE',path.parent))/path.name
    if not cache.exists():
        run('curl','--retry','3','-fsSL','-H','Accept: application/octet-stream',url,'-o',path)
        cache=path
    with cache.open('rb') as f:
        if hashlib.file_digest(f,'sha256').hexdigest()!=sha:
            raise ValueError('Invalid checksum for '+path.name)
    return cache

def stage(dest,rev):
    # Only tracked distribution files. No .git, credentials, local settings or saves.
    shutil.copytree('desktop/app',dest)
    (dest/'version.txt').write_text(rev+'\n')
    game=dest/'game'
    game.mkdir()
    for part,paths in [(game,['audio','img','js','css','lib','index.html','models.html','manifest.webmanifest','SOURCES.md']),(dest,['server'])]:
        with subprocess.Popen(['git','archive',rev,'--',*paths],stdout=subprocess.PIPE) as git:
            subprocess.run(['tar','-x','-C',part],stdin=git.stdout,check=True)
            if git.wait(): raise RuntimeError('git archive failed')
    for name in ['js/game.js','audio/sfx/hitmarker.wav','lib/three.min.js','index.html']:
        assert (game/name).is_file()

def build(platform,out,tmp):
    rev=subprocess.check_output(['git','rev-parse','HEAD'],text=True).strip()
    archive='electron-v'+VERSION+'-'+platform+'.zip'
    src=fetch('https://github.com/electron/electron/releases/download/v'+VERSION+'/'+archive,tmp/archive,CHECKSUMS[platform])
    mac=platform.startswith('darwin')
    win=platform.startswith('win32')
    tree=tmp/('winfiles' if win else 'files')
    run('unzip','-qo',src,'-d',tree)
    if mac:
        (tree/'Electron.app').rename(tree/'game.app')
        resources=tree/'game.app/Contents/Resources'
    else:
        ext='.exe' if win else ''
        (tree/('electron'+ext)).rename(tree/('game'+ext))
        resources=tree/'resources'
    (resources/'default_app.asar').unlink(missing_ok=True)
    stage(resources/'app',rev)
    shutil.copyfile('desktop/README.txt',tree/'README.txt')
    if win:
        shutil.copyfile('desktop/portable.nsi',tmp/'portable.nsi')
        run('makensis','-V2','-DREV='+rev[:12],'portable.nsi',cwd=tmp)
        result=tmp/'game.exe'
        run('7z','t',result)
    elif mac:
        if sys.platform=='darwin':
            run('codesign','--deep','--force','--sign','-',tree/'game.app')
            run('codesign','--deep','--verify',tree/'game.app')
        result=tmp/('game-mac-'+platform.split('-')[1]+'.zip')
        run('zip','-qyr','-1',result,'.',cwd=tree)
        with zipfile.ZipFile(result) as z:
            assert z.testzip() is None and 'game.app/Contents/Resources/app/game/index.html' in z.namelist()
    else:
        runtime=fetch('https://github.com/AppImage/type2-runtime/releases/download/continuous/runtime-x86_64',tmp/'runtime',RUNTIME)
        for name in ['AppRun','game.desktop']:
            shutil.copy('desktop/'+name,tree)
        shutil.copyfile('img/icon.png',tree/'game.png')
        result=tmp/'game.AppImage'
        run('mksquashfs',tree,result,'-offset',str(runtime.stat().st_size),'-noappend','-no-progress','-processors','2','-comp','gzip','-Xcompression-level','1')
        with result.open('r+b') as f:
            f.write(runtime.read_bytes())
        result.chmod(0o755)
        run(result,'--appimage-offset')
    out.mkdir(exist_ok=True,parents=True)
    shutil.move(result,out/result.name)

if __name__=='__main__':
    with tempfile.TemporaryDirectory() as tmp:
        build(sys.argv[1],Path(sys.argv[2]).resolve(),Path(tmp))
