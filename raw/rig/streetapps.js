// Run in a disposable browser page with audio enabled (mute the output for automation).
const G = Game, wait = ms => new Promise(r => setTimeout(r,ms));
const check = (ok,what) => { if (!ok) throw Error(what); };
G.hold = true;
if (G.mode === 'title') G.begin(false);
for (let i = 0; i < 80 && (!G.space || UI.fading); i++) await wait(100);
UI.card(null); if (Talk.on) Talk.end(1);
const T = Soundstage.site, apps = k => { Handset.open(); document.querySelector('[data-app="' + k + '"]').click(); };
check(T && cityPins(1).some(p => p.name === T.name) && DevUI.places().some(p => p.n === T.name), 'Studio pin');
apps('studio'); $('sa-route').click(); check(G.save.wp?.n === T.name, 'Studio route');
G.toStreet(T.x, T.z, T.ry, { full:true }); G.step(.04);
check(!solidAt(T.x,T.z,.33) && Soundstage.atDesk(), 'Clear studio floor');
apps('studio'); check($('beat-room'), 'Desk');
const pads = document.querySelectorAll('#beat-grid button');
check(pads.length === 96, 'Six instrument rows');
pads[0].click(); pads[22].click(); pads[74].click();
$('beat-name').value = 'Late train'; $('beat-tempo').value = 120; $('beat-tempo').dispatchEvent(new Event('input'));
$('beat-save').click(); check(G.save.beats[0]?.steps[1] === 64, 'Saved beat');
$('beat-new').click();
$('beat-list').value = '0'; $('beat-list').dispatchEvent(new Event('change'));
check($('beat-name').value === 'Late train' && +$('beat-tempo').value === 120 && document.querySelectorAll('#beat-grid button[aria-pressed=true]').length === 3,'Reload pattern');
let hits = 0;
const tone = Snd.tone;
Snd.tone = function (...args) { hits++; return tone.apply(this,args); };
$('beat-play').click(); check(Snd.beatSession && hits > 0, 'Studio scheduler');
$('beat-exit').click(); check(!Snd.beatSession, 'Studio stop');
apps('studio');
$('beat-list').value = '0'; $('beat-list').dispatchEvent(new Event('change'));
$('beat-remove').click(); check(G.save.beats.length===1, 'Confirm first');
$('beat-remove').click(); check(!G.save.beats.length, 'Delete saved pattern');
$('beat-exit').click();
const prior = hits;
Snd.combat = 'boss'; Snd.seq(); check(hits > prior, 'Dedicated boss scheduler');
Snd.combat = false; Snd.seq(); Snd.tone = tone;
const look = Game.save.look || 0;
apps('alias'); $('alias-name').value = 'Rail rider'; $('alias-form').requestSubmit();
check(StreetApps.rider() === 'Rail rider' && G.save.look !== look && G.save.aliases.cards[0].id.startsWith('WGT-'), 'Alias');
$('sa-close').click();
UI.pause(); $('p-look').click();
check(G.save.aliases.cards[0].look === G.save.look,'Outfit saved to card');
$('p-go').click();
let sent;
const send = Net.send, mem = Net.mem;
Net.id = 1; Net.modern = Net.world = true; Net.name = 'Usual'; Net.want = Net.mem = { name: Net.name };
Net.send = m => { sent = m; return true; };
StreetApps.identities(); $('alias-share').click();
check(sent?.name === 'Rail rider', 'Share alias');
Net.members([[1, sent.name]]);
check(Net.name === 'Rail rider' && Net.mem.name === 'Usual' && Net.want.name === 'Usual', 'Room name stays temporary');
$('alias-usual').click(); Net.members([[1, sent.name]]);
check(Net.name === 'Usual', 'Restore room name');
$('alias-choices').firstChild.click(); check(G.save.look === look && !G.save.aliases.active, 'Restore identity');
$('alias-choices').lastChild.click();
$('alias-remove').click(); $('alias-remove').click();
check(!G.save.aliases.cards.length && G.save.look===look,'Delete and restore');
$('sa-close').click();
apps('pulse'); $('pulse-sites').firstChild.click();
const cells = [...$('pulse-grid').children]; check(cells.length === 3, 'Street hack');
let solution;
for (let i = 0; i < 27; i++) {
  const moves = [i % 3, Math.floor(i/3) % 3, Math.floor(i/9)];
  if (cells.every((b,j) => (+b.dataset.light + moves[j] + moves[(j+2)%3]) % 3 === 2)) solution = moves;
}
check(solution, 'Solvable pulse puzzle');
solution.forEach((n,i) => { for (let j = 0; j < n; j++) cells[i].click(); });
check(!UI.open && G.buff.speed >= 12 && StreetApps.boxes.get('studio').flash.visible, 'Pulse effect');
check(sent?.t === 'pulse' && sent.id === 'studio', 'Pulse relay');
// Exercise the nearby stereo without playing a music file in this test.
const AudioObject = window.Audio;
let sample;
window.Audio = class {
  constructor() { sample = this; this.paused = true; this.currentTime = 0; this.duration = 200; this.readyState = 1; }
  play() { this.paused = false; return Promise.resolve(); }
  pause() { this.paused = true; }
  removeAttribute() { this.src = ''; }
  load() {}
};
try {
  const peer = { open: true, x: G.P.x + 1, y: G.P.y, z: G.P.z, radio: [0, 150, 65], radioAt: performance.now() };
  Net.a.set(2, peer); CarRadio.mix(true);
  check(sample && !sample.paused && sample.src === RADIO_CATALOG[0].url && sample.currentTime >= 15, 'Nearby stereo');
  const level = sample.volume;
  peer.x += 10; CarRadio.mix();
  check(sample.volume < level, 'Distance falloff');
  peer.x += 20; CarRadio.mix();
  check(sample.paused, 'Stereo out of range');
  RoomPlay.driver = 2; CarRadio.mix();
  check(!sample.paused && sample.volume > level, 'Passenger hears driver');
  peer.radio[0] = 9999; CarRadio.mix();
  check(sample.paused, 'Unknown catalog identifier stopped');
} finally {
  RoomPlay.driver = 0; Net.a.delete(2); Net.send = send; Net.leave(); Net.remember(mem);
  CarRadio.mix(true); window.Audio = AudioObject;
}
return 'Studio, beat editing and playback, boss scheduling, aliases, passenger audio, street audio and pulse puzzle passed at ' + StreetApps.boxes.size + ' boxes.';
