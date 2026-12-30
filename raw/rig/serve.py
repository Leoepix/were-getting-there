"""Serve the map on this computer only: python3 raw/rig/serve.py [port]
Python's own http.server drops connections when a start loads hundreds of files at once,
and lets a browser mix old saved map files with new code after an update."""
import functools,sys
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
class Handler(SimpleHTTPRequestHandler):
 def end_headers(self):
  self.send_header('Cache-Control','no-cache');super().end_headers()
class Server(ThreadingHTTPServer):request_queue_size=256
root=str(Path(__file__).resolve().parents[2])
Server(('127.0.0.1',int(sys.argv[1]) if len(sys.argv)>1 else 8172),functools.partial(Handler,directory=root)).serve_forever()
