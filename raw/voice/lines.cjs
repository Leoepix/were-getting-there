/* Collects the written lines that get a recorded voice, straight from the game's own files, so that what is heard is what is written.
   node raw/voice/lines.cjs          prints how many letters each part costs
   node raw/voice/lines.cjs json     writes raw/voice/lines.json: who says it, the words */
'use strict';
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '../..'), rd = f => fs.readFileSync(path.join(root, 'js', f), 'utf8');
/* the array literal that starts at i */
const lit = (s, i) => { let d = 0, q = 0; for (let j = i; j < s.length; j++) { const c = s[j]; if (q) { if (c === '\\') j++; else if (c === q) q = 0; } else if (c === "'" || c === '`' || c === '"') q = c; else if (c === '[' || c === '{') d++; else if (c === ']' || c === '}') { if (!--d) return s.slice(i, j + 1); } } };
const val = (f, head) => { const s = rd(f), i = s.indexOf(head); if (i < 0) throw Error(f + ': ' + head); const j = i + head.length; return Function('return (' + lit(s, j) + ')')(); };
/* what a person says out loud: no stage directions */
const spoken = t => t.replace(/\*[^*]*\*/g, ' ').replace(/\s+/g, ' ').trim();
const out = [], add = (who, set, a) => a.forEach(t => { const s = spoken(t); if (/[a-z0-9]/i.test(s) && !out.some(o => o.t === t)) out.push({ who, set, t, s }); });
module.exports = { lit, val, rd, spoken };
if (require.main === module) {
  const o9 = rd('opening9.js'); for (const m of o9.matchAll(/\[('(?:dolores|grid|theo|jameo|isaac)'), ('(?:[^'\\]|\\.)*')\]/g)) add(eval(m[1]), 'opening', [eval(m[2])]);
  add('street', 'street', val('train.js', 'const SAY = ')); add('street', 'street', val('play.js', 'const STREETSAY = ')); add('street', 'street', val('life.js', 'const YO = '));
  const F = rd('friends.js') + rd('crew.js'); for (const m of F.matchAll(/s === 0\) Talk\.run\('(\w+)', (?=\[)/g)) add(m[1], 'hello', Function('return ' + lit(F, m.index + m[0].length))());
  const S = rd('story8.js'); for (const m of S.matchAll(/\['(dot|grid)', ('(?:[^'\\]|\\.)*')\]/g)) add(m[1], 'radio', [eval(m[2])]);
  if (process.argv[2] === 'json') fs.writeFileSync(path.join(__dirname, 'lines.json'), JSON.stringify(out, null, 1));
  const n = {}; for (const o of out) { const k = o.set + ' ' + o.who; n[k] = (n[k] || 0) + o.s.length; } console.log(n);
}
