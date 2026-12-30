'use strict';
// PLAY.bat runs server/server.js, which only hands out the folders it knows. Every sound in audio/ and every piece of map/ has to be in one of them.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), http = require('http'), { spawn } = require('child_process');
const ROOT = path.resolve(__dirname, '../..'), PORT = 8300 + process.pid % 500;
const ask = u => new Promise((ok, no) => http.request({ port: PORT, host: 'localhost', path: u, method: 'HEAD' }, r => { r.resume(); ok(r.statusCode); }).on('error', no).end());
test('the game server serves every sound folder and the whole map', async t => {
  const s = spawn(process.execPath, [path.join(ROOT, 'server/server.js'), '--local'], { env: { ...process.env, PORT }, stdio: 'ignore' }); t.after(() => s.kill());
  for (let i = 0; ; i++) { try { await ask('/index.html'); break; } catch (e) { if (i > 50) throw e; await new Promise(r => setTimeout(r, 100)); } }
  for (const d of fs.readdirSync(path.join(ROOT, 'audio'))) for (const f of fs.readdirSync(path.join(ROOT, 'audio', d))) assert.equal(await ask(`/audio/${d}/${encodeURIComponent(f)}`), 200, `audio/${d}/${f}`);
  // The 1:1 city: every file of map/ and its folders.
  const walk = d => fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(d + '/' + e.name) : [d + '/' + e.name]);
  for (const f of walk('map')) assert.equal(await ask('/' + f), 200, f);
  assert.equal(await ask('/server/server.js'), 404);
  for (const f of ['/map/../server/server.js', '/map/%2e%2e/server/server.js', '/raw/gtfs8.json']) assert.equal(await ask(f), 404, f);
});
