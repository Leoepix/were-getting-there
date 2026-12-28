const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const src = fs.readFileSync(path.join(__dirname, '../../js/friend-journeys.js'), 'utf8');
function setup(q) {
  const followers = new Set(), marks = new Map(), dialogue = [];
  const Game = { save: { q, items: {} }, store() {}, reguide() {} };
  const Mates = { has: id => followers.has(id), add: id => followers.add(id), drop: id => followers.delete(id) };
  const INN = {};
  const context = vm.createContext({ Game, Mates, INN, INTER: [], spot: (x,z) => ({x,z}),
    catMesh: () => ({ position: {} }), friendMesh: () => ({}),
    Marks: { clear: id => marks.delete(id), add: (x,z,o) => marks.set(o.tag,o) },
    Pals: { stage: (id,s) => q[id] = s, finish: id => q[id] = 99 },
    UI: { toast() {} }, Snd: { play() {} }, Inn: { tell() {} },
    Talk: { run: (...args) => dialogue.push(args) }
  });
  const { DoxSearch, GabeJourney } = vm.runInContext(src + '\n({ DoxSearch, GabeJourney })', context);
  return { Game, followers, marks, dialogue, DoxSearch, GabeJourney, INN };
}
test('Dox clues advance, resume at checkpoint and restore the cat after loading', () => {
  const a = setup({ dox: 1 }); a.DoxSearch.resume();
  a.marks.get('dox').fn(); assert.equal(a.Game.save.dox, 1);
  a.DoxSearch.resume(); a.marks.get('dox').fn(); assert.equal(a.Game.save.dox, 2);
  a.marks.get('dox').fn(); assert.equal(a.Game.save.dox, 3);
  a.marks.get('dox').fn(); assert.equal(a.Game.save.q.dox, 2);
  assert.ok(a.followers.has('valerie'));
  const b = setup({ dox: 2 }); b.DoxSearch.resume(); assert.ok(b.followers.has('valerie'));
});
test('Gabe resumes escort, both choices award completion, and secret room is not a public landmark', () => {
  for (const choice of ['stay','leave']) {
    const a = setup({ gabe: 1 });
    a.GabeJourney.resume(); assert.ok(a.followers.has('gabe'));
    assert.ok(a.INN.gabeArchive); assert.deepEqual(Object.keys(a.INN), []);
    a.GabeJourney.finish(choice); a.dialogue.at(-1)[2]();
    assert.equal(a.Game.save.gabeChoice, choice);
    assert.equal(a.Game.save.q.gabe, 99);
    assert.equal(a.Game.save.items.doc, 1);
    assert.ok(!a.followers.has('gabe'));
  }
});
