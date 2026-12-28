/* regrade.js — both halves of the ground and track bake, in order, across the reloads they need.
   In the game page: await REGRADE()  (first call sends you to /?bake=1; call again there; then once more in the normal game) */
window.REGRADE = async function () { const L = f => fetch('/raw/gen/' + f).then(r => r.text()).then(t => (0, eval)(t)); Game.hold = true; Game.noSave = 1; await L('gradeA.js'); if (BAKE) { const r = await BAKEA(); setTimeout(() => location.href = '/', 80); return r; } await L('gradeB.js'); const r = await BAKEB(); setTimeout(() => location.reload(), 80); return r; };
