#!/usr/bin/env python3
"""Serve the game on this computer and save the issues reported in it (key R).

    python3 play.py [PORT] [--reports FOLDER]

Pictures and logs go to FOLDER, by default "issue-reports" next to this
folder, so that every copy of the game shares it and none ends up in Git.
log.md lists them all. Only this computer can reach the server.
"""
import argparse,base64,json,re,subprocess
from datetime import datetime
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from threading import Lock
root=Path(__file__).resolve().parent;lock=Lock();LIMIT=40_000_000
def version():
 git=lambda *a:subprocess.run(['git','-C',str(root),*a],capture_output=True,text=True,timeout=5).stdout.strip()
 try:return ' '.join(filter(None,[git('rev-parse','--abbrev-ref','HEAD'),git('rev-parse','--short','HEAD'),'(with local changes)' if git('status','--porcelain','-uno') else '']))
 except Exception:return ''
def line(v):return re.sub(r'\s+',' ',str(v or '')).strip()
def text(v):return re.sub(r'([\\`*_\[\]<>|#])',r'\\\1',line(v))
def save(folder,data):
 kind,_,image=data['image'].partition(',')
 if kind!='data:image/jpeg;base64':raise ValueError('not a picture')
 image=base64.b64decode(image,validate=True);log=dict(data['log']);log['version']=version();log['copy']=str(root)
 with lock:
  folder.mkdir(parents=True,exist_ok=True)
  n=1+max([int(m[1]) for f in folder.iterdir() if (m:=re.match(r'(\d+)\.(?:jpg|json)$',f.name))],default=0);name=f'{n:03}'
  log={'id':name,'saved':datetime.now().astimezone().isoformat(timespec='seconds'),**log}
  with open(folder/f'{name}.jpg','xb') as f:f.write(image)
  (folder/f'{name}.json').write_text(json.dumps(log,indent=1,ensure_ascii=False)+'\n',encoding='utf-8')
  book=folder/'log.md'
  if not book.exists():book.write_text('# Reported issues\n\nOne entry per press of R in the game. The .json beside each picture holds the full details.\n',encoding='utf-8')
  aim=log.get('target') or {};seen=log.get('camera') or {}
  with open(book,'a',encoding='utf-8') as f:
   f.write(f"\n## {name}: {text(log.get('note')) or 'no note'}\n\n![{name}]({name}.jpg)\n\n- {log['saved']}, {text(log.get('mode'))}, near {text(log.get('street')) or 'no named street'}\n")
   f.write(f"- Camera {text(seen.get('latlon'))}, {text(seen.get('height'))} m; game position {text(seen.get('position'))}\n")
   if aim:f.write(f"- Looking at {text(aim.get('object'))}, {text(aim.get('distance'))} m away, at {text(aim.get('position'))} ({text(aim.get('latlon'))})\n")
   f.write(f"- Same view: `{line(log.get('view')).replace('`','')}`\n- Version {text(log['version'])}\n")
 return name
def listing(folder):
 out=[]
 for f in folder.glob('*.json') if folder.is_dir() else []:
  if not f.stem.isdigit():continue
  try:r=json.loads(f.read_text(encoding='utf-8'));out.append({'id':f.stem,**{k:r.get(k) for k in ('note','street','saved','camera')}})
  except (OSError,ValueError,AttributeError):continue
 return sorted(out,key=lambda r:-int(r['id']))
class Handler(SimpleHTTPRequestHandler):
 folder=None
 def __init__(self,*a,**k):super().__init__(*a,directory=str(root),**k)
 def end_headers(self):self.send_header('Cache-Control','no-cache');super().end_headers()
 def log_request(self,*a):pass
 def say(self,code,data):
  b=json.dumps(data).encode();self.send_response(code);self.send_header('Content-Type','application/json');self.send_header('Content-Length',str(len(b)));self.end_headers();self.wfile.write(b)
 # Dev mode lists the saved reports. Only pages of this game may ask.
 def do_GET(self):
  path=self.path.split('?')[0]
  if path!='/reports' and not path.startswith('/reports/'):return super().do_GET()
  port=self.server.server_address[1]
  if self.headers.get('Host') not in {f'127.0.0.1:{port}',f'localhost:{port}'} or self.headers.get('Sec-Fetch-Site') not in {None,'same-origin','none'}:return self.say(403,{'error':'refused'})
  if path=='/reports':return self.say(200,listing(self.folder))
  m=re.fullmatch(r'/reports/(\d+)\.jpg',path);f=m and self.folder/f'{m[1]}.jpg'
  if not f or not f.is_file():return self.say(404,{'error':'no such report'})
  b=f.read_bytes();self.send_response(200);self.send_header('Content-Type','image/jpeg');self.send_header('Content-Length',str(len(b)));self.end_headers();self.wfile.write(b)
 def do_POST(self):
  port=self.server.server_address[1];hosts={f'127.0.0.1:{port}',f'localhost:{port}'}
  # Other web sites must not be able to write here.
  if self.path!='/report' or self.headers.get('Host') not in hosts or self.headers.get('X-Philly')!='report' or self.headers.get('Origin') not in {None,*('http://'+h for h in hosts)}:
   self.close_connection=True;return self.say(403,{'error':'refused'})
  try:
   size=int(self.headers.get('Content-Length',0))
   if not 0<size<LIMIT:raise ValueError('too large')
   name=save(self.folder,json.loads(self.rfile.read(size)))
  except (ValueError,KeyError,TypeError,AttributeError) as e:self.close_connection=True;return self.say(400,{'error':str(e)})
  except OSError as e:return self.say(500,{'error':str(e)})
  print('Saved report',name,flush=True);self.say(200,{'id':name,'folder':str(self.folder)})
# A start loads hundreds of files at once; the usual queue of 5 drops some.
class Server(ThreadingHTTPServer):request_queue_size=256
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('port',nargs='?',type=int,default=8172);p.add_argument('--reports',type=Path,default=root.parent/'issue-reports');a=p.parse_args()
 Handler.folder=a.reports.expanduser().resolve()
 print(f'Philadelphia: http://127.0.0.1:{a.port}/\nReports go to {Handler.folder}',flush=True)
 try:Server(('127.0.0.1',a.port),Handler).serve_forever()
 except KeyboardInterrupt:pass
