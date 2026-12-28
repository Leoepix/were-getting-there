// Run only in a disposable rig profile. This imports two silent WAVs into the local radio library.
// For a headless test, allow autoplay on the test profile and mute the test browser's output.
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const check = (ok, label) => { if (!ok) throw Error(label + ' / ' + ($('pm-message')?.textContent || '')); };
const until = async (fn, label) => { for (let i = 0; i < 100 && !fn(); i++) await wait(20); check(fn(), label); };
const button = id => $('pm-' + id).click();
const prefs = () => JSON.parse(localStorage.getItem('wgt-portable-v1'));
function silence(name) {
  const b = new ArrayBuffer(44 + 160000), v = new DataView(b);
  for (const [i, s] of [[0,'RIFF'], [8,'WAVEfmt '], [36,'data']]) {
    for (let k = 0; k < s.length; k++) v.setUint8(i + k, s.charCodeAt(k));
  }
  for (const [i, n] of [[4,b.byteLength - 8], [16,16], [24,8000], [28,16000], [40,b.byteLength - 44]]) v.setUint32(i,n,true);
  for (const [i, n] of [[20,1], [22,1], [32,2], [34,16]]) v.setUint16(i,n,true);
  return new File([b], name + '.wav', { type:'audio/wav', lastModified:1234 });
}
Game.hold = true;
if (Game.mode === 'title') Game.begin(false);
await until(() => Game.space && !UI.fading, 'Street startup');
UI.card(null); if (Talk.on) Talk.end(1);
if (Game.mode !== 'street') { Dev.leave(); Game.toStreet(0, 60, 0, { full:true }); }
Game.save.chase = true; Game.step(.05); Me.update(.05);
await CarRadio.ready;
Game.onKey('k'); check($('pm-player'), 'Open shortcut');
button('ipod'); button('new'); $('pm-name').value = 'Evening <walk>'; $('pm-form').requestSubmit();
check($('pm-lists').value === 'Evening <walk>', 'New playlist');
const files = new DataTransfer();
for (const title of ['000 silence A', '000 silence B']) files.items.add(silence(title));
$('pm-files').files = files.files;
$('pm-files').dispatchEvent(new Event('change'));
await until(() => prefs().lists[0]?.ids.length === 2, 'Imported into active list');
button('edit');
check($('pm-rows').children.length === 2, 'Playlist contents');
button('play');
await until(() => Portable.playing, 'Playback');
check(Portable.equipped && Me.m.getObjectByName('Headphones'), 'Visible headphones');
check(!CarRadio.playing, 'No car radio on foot');
button('shuffle');
const first = $('pm-title').textContent;
button('next'); check($('pm-title').textContent !== first, 'Shuffle advances');
button('prev'); check($('pm-title').textContent === first, 'Previous');
$('pm-volume').value = '38'; $('pm-volume').dispatchEvent(new Event('input'));
check(prefs().ipod.volume === .38 && prefs().ipod.shuffle, 'Saved controls');
button('play'); check(!Portable.playing, 'Pause');
button('mp3'); check($('pm-lists').value === '' && prefs().type === 'mp3', 'Independent device queue');
$('pm-lists').value = 'Evening <walk>'; $('pm-lists').dispatchEvent(new Event('change'));
button('play'); await until(() => Portable.playing, 'MP3 playback');
button('headphones'); check(!Portable.equipped && !Portable.playing && !Me.m.getObjectByName('Headphones'), 'Remove headphones');
button('ipod'); check($('pm-volume').value === '38' && $('pm-lists').value === 'Evening <walk>', 'Restore iPod');
button('play'); button('close');
await until(() => Portable.playing, 'Playback after closing menu');
const P = Game.P;
Drive.on('car', P.x, P.z, P.yaw, { mot:'commuter', col:'#225588', hush:1 });
check(CarRadio.active && !Portable.playing, 'Vehicle takes priority');
Drive.off(1); Game.step(.01);
await until(() => Portable.playing && !CarRadio.playing, 'Resume outside');
Game.onKey('j'); check(!Portable.playing, 'J pauses');
return 'Both devices, local imports, playlist, controls, headphones and car handoff passed';
