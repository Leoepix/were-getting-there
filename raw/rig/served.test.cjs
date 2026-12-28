'use strict';
// PLAY.bat runs server/server.js, which only hands out the folders it knows. Every sound in audio/ has to be in one of them.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), http = require('http'), { spawn } = require('child_process');
const ROOT = path.resolve(__dirname, '../..'), PORT = 8300 + process.pid % 500;
const ask = u => new Promise((ok, no) => http.request({ port: PORT, host: 'localhost', path: u, method: 'HEAD' }, r => { r.resume(); ok(r.statusCode); }).on('error', no).end());
test('the game server serves every sound folder', async t => {
  const s = spawn(process.execPath, [path.join(ROOT, 'server/server.js'), '--local'], { env: { ...process.env, PORT }, stdio: 'ignore' }); t.after(() => s.kill());
  for (let i = 0; ; i++) { try { await ask('/index.html'); break; } catch (e) { if (i > 50) throw e; await new Promise(r => setTimeout(r, 100)); } }
  for (const d of fs.readdirSync(path.join(ROOT, 'audio'))) for (const f of fs.readdirSync(path.join(ROOT, 'audio', d))) assert.equal(await ask(`/audio/${d}/${encodeURIComponent(f)}`), 200, `audio/${d}/${f}`);
  assert.equal(await ask('/server/server.js'), 404);
});
