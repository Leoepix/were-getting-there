/* friend-songs.js — songs at the moments they are about. RADIO_CATALOG says which song belongs where:
   friend: whose song it is (plays when their story ends, and when asked for afterwards)
   moment: 'finale' (the last one listed wins)      ride: a line's id      place: the start of a station's name
   Everything plays through one audio element and gives way to the car radio, headphones and fights. */
'use strict';
const FriendSongs = (() => {
  const audio = new Audio(); audio.preload = 'none';
  const heard = new Set(), last = {};
  let now = null, level = 0, look = 0;
  const has = (key, value) => RADIO_CATALOG.filter(t => t[key] === value);
  const playing = () => !!now && !audio.paused && !audio.ended;
  function stop(kind) {
    if (!now || kind && now.kind !== kind) return;
    now = null; level = 0; audio.pause(); audio.removeAttribute('src'); audio.load();
    CarRadio.mix(true);
  }
  /* o: kind, secs (then it fades out), loop, gain() 0 to 1, at {x, z} where it comes from */
  function play(t, o) {
    if (!t || !Snd.musicVol || busy()) return false;
    stop();
    const me = now = { t, ...o }; audio.src = t.url; audio.loop = !!o.loop; audio.volume = 0;
    audio.play()?.catch(() => { if (now === me) stop(); });
    return true;
  }
  const busy = () => !!(CarRadio.playing || Portable.playing || Snd.score || Snd.beatSession || Snd.combat || Combat.on ||
    document.hidden || Game.down || PartyEvents.audibility > .3);
  /* the next of somebody's songs, so two of them take turns */
  function next(id) { const l = has('friend', id); if (!l.length) return null; last[id] = ((last[id] ?? -1) + 1) % l.length; return l[last[id]]; }
  const name = t => { const F = FRIENDS[t.friend] || CAST[t.friend]; return F ? F.name + '’s song' : 'On the radio too'; };
  const tell = t => UI.toast('♪ ' + t.title, name(t), 4);
  function finish(id) { const t = next(id); if (play(t, { kind: 'friend', secs: 80 })) setTimeout(() => tell(t), 1200); }
  /* extra buttons under a friend's small talk, once their story is done */
  function choices(id) {
    if (!has('friend', id).length) return undefined;
    if (now?.kind === 'ask' && now.t.friend === id) return [['Turn it off', () => stop('ask')], ['See you', null]];
    return [['See you', null], ['Play your song', () => {
      const t = next(id), F = FRIENDS[id];
      if (play(t, { kind: 'ask', at: F })) tell(t); else UI.toast('Not right now', 'Something else is playing, or Music is turned off.', 3);
    }]];
  }
  function party(id, gain) { play(next(id), { kind: 'party', loop: true, gain }); }
  function once(t, keep) {
    if (!t || heard.has(t.id) || !play(t, { kind: 'ride', secs: 95, keep })) return;
    heard.add(t.id); tell(t);
  }
  /* a song about a line or a station, once each time the game is opened */
  function around() {
    if (now || UI.open || Game.save.exploreMusic === 'off') return;
    const L = Game.line, st = Game.st;
    if (Game.mode === 'train' && L) once(has('ride', L.id)[0], () => Game.mode === 'train' && Game.line === L);
    else if (Game.mode === 'platform' && st) once(RADIO_CATALOG.find(t => t.place && st.name.startsWith(t.place)), () => ['platform', 'train'].includes(Game.mode));
  }
  function goal() {
    if (busy() || now.keep && !now.keep() || now.secs && audio.currentTime > now.secs) return 0;
    if (now.gain) return now.gain();
    if (now.at) { const P = Game.P; return Game.mode === 'street' ? Math.max(0, 1 - Math.hypot(now.at.x - P.x, now.at.z - P.z) / 45) ** 1.5 : 0; }
    return 1;
  }
  function tick(dt) {
    if ((look -= dt) <= 0) { look = 2; around(); }
    if (!now) return;
    const to = goal(), rate = busy() ? .25 : to < level ? 1.6 : .7;
    level += (to - level) * Math.min(1, dt / rate);
    if (audio.ended || !to && level < .03 && now.kind !== 'party') stop();
  }
  /* called by CarRadio.mix, which turns the game's own soundtrack down while this is heard */
  function mix(speech) {
    if (!now) return false;
    if (!Snd.musicVol) { stop(); return false; }
    audio.volume = Math.min(1, Math.max(0, level * Snd.musicVol * (speech ? .25 : 1)));
    return playing() && level > .15;
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  const done = Pals.finish; Pals.finish = function (id, ...a) { done.call(this, id, ...a); finish(id); };
  const end = Game.finale; Game.finale = function () {
    end.call(this); setTimeout(() => { if (Game.save.done && Game.mode === 'end') play(has('moment', 'finale').at(-1), { kind: 'finale', keep: () => Game.mode === 'end' }); }, 4000);
  };
  const step = Game.step; Game.step = function (dt) { step.call(this, dt); tick(dt); };
  return { choices, party, finish, stop, tick, mix, play, next, get playing() { return playing(); }, get current() { return now?.t || null; }, get kind() { return now?.kind || null; }, get level() { return level; } };
})();
