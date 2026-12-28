/* Friend quest checkpoints are persisted in the existing quest state.
   Gabe's archive is a fictional story interior, not part of the real station. */
'use strict';
const DoxSearch = {
  spots: [[40.0262, -75.2262, 'Her little sweater. A trail of tiny prints leads toward the food shops.'],
    [40.0240, -75.2205, 'A torn takeout wrapper. Gray pawprints in the dust head toward shelter.'],
    [40.0238, -75.2232, 'A warm patch beneath a bench. You hear a faint meow closer to the river.'],
    [40.0232, -75.2248, null]],
  cat: () => catMesh('#85888f', 1),
  resume() {
    const S = Game.save;
    Marks.clear('dox');
    if (S.q.dox === 1) {
      const i = Math.max(0, Math.min(3, Math.floor(Number(S.dox) || 0))), q = this.spots[i], p = spot(q[0], q[1]);
      const cat = i === 3 ? this.cat() : null;
      Marks.add(p.x, p.z, { tag: 'dox', color: '#9daac7', mesh: cat, still: true, r: 2.4, fn: () => {
        if (cat) { Mates.add('valerie', this.cat(), { pet: 1 }); Pals.stage('dox', 2); UI.toast('You found Valerie!', 'She finally trusts you. Bring her home to Dox.', 5); }
        else { S.dox = i + 1; Game.store(); UI.toast('Valerie’s trail', q[2], 5); this.resume(); }
        Snd.play('good');
      } });
      if (cat) cat.position.y = .02;
    } else if (S.q.dox === 2 && !Mates.has('valerie')) Mates.add('valerie', this.cat(), { pet: 1 });
    Game.reguide();
  }
};
const GabeJourney = {
  lines: ['Look at that skyline! I swear it gets better every time.', 'When this is over, we’re getting breakfast. I know a place with pancakes as big as your head.', 'Listen to the wheels. Whole city sounds like it’s playing drums.', 'You know what I’d love? A little garden, a porch, and absolutely no alarm clock.'],
  i: 0, t: 18,
  resume() {
    if (Game.save.q.gabe !== 1) return;
    Marks.clear('gabe');
    if (!Mates.has('gabe')) Mates.add('gabe', friendMesh('gabe'), { off: 1.7 });
    Game.reguide();
  },
  talk(s) {
    if (Mates.has('gabe')) return Talk.run('gabe', this.lines[this.i++ % this.lines.length]);
    Talk.run('gabe', ['Hey! You taking the train? I got a strange notice from the old transit tribunal. They cancelled my hospital rounds.', 'I found patient transport records that prove Gridlock has been taking years from people, not just minutes.', 'The tribunal wants me to bring the records to a sealed room under the PATCO platform at 8th–Market. They call it the execution chamber. They say it executes a sentence against time itself. Nobody will tell me what happens to the witness.', 'I volunteered. I think it might help. Will you come with me?'], null, [['Let’s ride together', () => { Game.save.track = 'gabe'; Pals.stage('gabe', 1); this.resume(); }], ['Not yet', null]]);
  },
  tick(dt) {
    if (!Mates.has('gabe') || Game.mode !== 'train' || UI.open || Combat.on) return;
    this.t -= dt;
    if (this.t <= 0) { this.t = 22; UI.say('Gabe', this.lines[this.i++ % this.lines.length]); }
  },
  station() { return stn('P', '8th–Market'); },
  enter() {
    if (Game.save.q.gabe !== 1 || !Mates.has('gabe')) return;
    const st = this.station();
    INN.gabeArchive.pos = { x: st.ent.x, z: st.ent.z, ry: st.ent.ry };
    Inn.enter('gabeArchive');
  },
  leave() { Inn.leave(() => Game.toPlatform(this.station())); },
  decision() {
    if (Game.save.q.gabe >= 99) return;
    Talk.run('gabe', ['There’s my name on the ledger. The tribunal says one witness has to surrender their remaining time to prove the records are real.', 'I’m scared. I was happy on the train. I still want that porch.', 'If I go through, maybe they free the others. Maybe Gridlock wrote the rules himself. If we walk away, we keep our lives but we may never know.', 'Promise me you’ll remember the ride, not just the choice we make here.'], null, [
      ['Respect his decision to stay', () => this.finish('stay')],
      ['Refuse the tribunal; leave together', () => this.finish('leave')],
      ['I need more time', null]
    ]);
  },
  finish(choice) {
    Game.save.gabeChoice = choice; Game.save.items.doc = 1;
    const lines = choice === 'stay' ? ['Thank you for coming all this way. Go on. I’ll take the next part from here.', 'Keep my medical kit. Look after the people still out there.'] : ['Then we’ll find another way. No one should have to prove their worth by giving up their life.', 'You keep the medical kit. We’ll need it. Let’s get back to the city.'];
    Talk.run('gabe', lines, () => { Mates.drop('gabe'); Pals.finish('gabe', 'Gabe’s choice', '<b>Pocket medical kit</b> Once every few minutes, running out of Health heals you instead of ending your run.'); Inn.tell(); });
  }
};
// Non-enumerable: this fictional quest room is not a public landmark, does not
// get a street entrance or count towards the twelve-landmark achievement.
Object.defineProperty(INN, 'gabeArchive', { value: {
  n: 'The Execution Chamber', hood: 'Fictional transit archive', hi: 'A sealed tribunal room.', aim: 'speak to Gabe by the ledger.', extra: true, sky: .85, start: [0, -2.5, 0],
  build(B) {
    B.shell(-3.5, 3.5, -12, 3.4, '#555c62', { top: '#353b40' });
    B.I.th[B.I.th.length - 1].f = () => GabeJourney.leave();
    B.floor(-3.5, -12, 3.5, 0, 0, '#6b7074');
    B.light(0, 2.8, -3, 36, '#d9e4eb'); B.light(0, 2.8, -9, 28, '#e4bc90');
    B.sign('TRIBUNAL · SEALED ARCHIVE', 0, 2.8, -11.8, 0, 3.6, .4);
    B.g.bx(0, 0, -10, 2.4, .9, .8, '#3b4349'); B.hit(0, -10, 1.2, .4);
    B.g.box(0, 1, -10, .55, .1, .4, '#d1c7aa');
    const witness = friendMesh('gabe'); witness.position.set(-1.8, 0, -9.2); witness.rotation.y = .4; B.G.add(witness);
    B.I.tick.push(() => { witness.visible = Game.save.q.gabe < 99; });
    B.use(0, -8.5, 2.1, 'Speak to Gabe at the ledger', () => GabeJourney.decision(), { off: () => Game.save.q.gabe >= 99 });
  }
} });
const archiveMarkers = new WeakMap();
INTER.push((add, a, mode) => {
  if (mode !== 'platform' || Game.st !== GabeJourney.station()) return;
  const station = Game.S, active = Game.save.q.gabe === 1 && Mates.has('gabe');
  let marker = archiveMarkers.get(station);
  if (active && !marker) {
    const g = new GB();
    g.box(1.2, station.ph + .025, -4.8, .95, .04, 1.1, '#4b5459');
    g.box(1.2, station.ph + .052, -4.38, .65, .013, .06, '#b9d8db', { glow: .8 });
    marker = g.mesh(MAT.vc, false); station.grp.add(marker); archiveMarkers.set(station, marker);
  }
  if (marker) marker.visible = active;
  if (active) add(1.2, -4.8, 2.2, 'Open the sealed archive hatch', () => GabeJourney.enter(), -1);
});
