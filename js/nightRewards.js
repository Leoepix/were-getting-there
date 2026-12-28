/* Dead Air and Last Load share one prize. Keep the receipt even if the van is sold. */
'use strict';
const NightRewards = (() => {
  SAVE0_EXTRA.nightRewards = { rave: false, laundry: false };
  const paid = () => Game.save.nightRewards || (Game.save.nightRewards = { ...SAVE0_EXTRA.nightRewards });
  const both = () => paid().rave && paid().laundry;
  const rate = () => Game.perk('cash') ? 1.5 : 1;
  const cash = n => $n(Math.round(n * rate()));
  const replay = [0, 90, 140, 200];
  function preview(game) {
    let text;
    if (game === 'laundry') text = paid().laundry
      ? 'Earn ' + replay.slice(1).map(cash).join(' / ') + ' for one to three stars.'
      : cash(1000) + ' and +20 max Health on your first escape.';
    else text = paid().rave ? cash(250) + ' per encore.' : cash(2000) + ' and a permanent perk for clearing both sets.';
    if (!both()) text += ' Beat both Dead Air and Last Load for ' + cash(1000) + ', a van and a garage spot.';
    return text;
  }

  function award(game, stars, upgrade = false) {
    const ledger = paid(), first = !ledger[game], laundry = game === 'laundry';
    const name = laundry ? 'Last Load' : 'Dead Air';
    let pay = laundry ? (first ? 1000 : replay[stars]) : (first ? 2000 : 250);
    // Old saves already got the $500 or ordinary star payout. Top up the difference.
    if (upgrade) {
      const old = laundry ? 3 + stars * 3 : 500;
      // Game.earn rounded the old payment after applying the cash perk.
      pay -= Math.round(old * rate()) / rate();
    }
    ledger[game] = true;
    let receipt = name + ' +' + cash(pay) + '.';
    if (first && laundry) {
      Game.heal(Game.maxHp(), true);
      receipt += ' +20 max Health permanently. Health refilled.';
    }
    const van = first && both();
    if (van) {
      receipt += ' Both cleared! +' + cash(1000) + ', a mint Hoagie Hauler and a garage spot.';
      pay += 1000;
    }
    Game.earn(pay, name, true);
    // Motor.give saves immediately. Record all rewards before calling it.
    if (van) Motor.give('hauler', '#65ffdf');
    else Game.store();
    return receipt;
  }

  const health = Game.maxHp, slots = Motor.slots, resume = Game.resume;
  Game.maxHp = function () { return health.call(this) + (paid().laundry ? 20 : 0); };
  Motor.slots = function () { return slots.call(this) + (both() ? 1 : 0); };
  Game.resume = function () {
    resume.call(this);
    const messages = [];
    if (this.save.guest?.wins && !paid().rave) messages.push(award('rave', 0, true));
    const stars = vStars('lastload');
    if (stars && !paid().laundry) messages.push(award('laundry', stars, true));
    if (messages.length) UI.toast('Night shift back pay', messages.join(' '), 9);
  };
  return { preview, both, rave: () => award('rave'), laundry: stars => award('laundry', stars) };
})();
