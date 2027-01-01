/* Broad Street Credit Union. Cash stays in Game.save.cash. Bank operations use
   whole game dollars and never call Game.earn, which can grant a cash perk. */
'use strict';
const Bank = (() => {
  const stocks = [
    { id: 'RLL', n: 'Roll Works', base: 12 },
    { id: 'ICE', n: 'Roxborough Ice', base: 29 },
    { id: 'ELV', n: 'Elevated Steel', base: 65 }
  ];
  const fresh = () => ({
    balance: 0, debit: false, log: [], rate: 0, contributions: 0, match: 0,
    growth: 0, checks: 0, elapsed: 0, shares: stocks.map(() => 0)
  });
  SAVE0_EXTRA.bank = fresh();
  Game.save.bank = fresh();
  const state = () => Game.save.bank || (Game.save.bank = fresh());
  const money = n => '$' + Math.floor(n).toLocaleString('en-US');
  const plan = b => b.contributions + b.match + b.growth;
  const debit = () => state().debit;
  const available = () => debit() ? state().balance : Game.save.cash;
  const paymentLabel = () => (debit() ? 'Debit' : 'Cash') + ' · ' + money(available());
  const sites = [];
  const valid = n => Number.isSafeInteger(n) && n > 0;
  const rates = [0, 5, 10, 20];
  function record(label, amount, retirement = false) {
    const b = state();
    b.log.unshift({ label, amount, retirement, balance: retirement ? plan(b) : b.balance, minute: Math.floor(Game.save.stats.time / 60) });
    if (b.log.length > 40) b.log.length = 40;
  }
  function commit() { UI.hud(); Game.store(); }
  // The purchasing code finishes granting the item before saving. No split
  // payments, overdrafts or silent changes of payment method.
  function pay(n, item) {
    if (!Number.isSafeInteger(n) || n < 0 || !(available() >= n)) return false;
    if (debit()) {
      state().balance -= n;
      if (n) record('Debit · ' + item, -n);
    } else Game.save.cash -= n;
    return true;
  }
  function nearby(site) {
    if (globalThis.PHL_REBUILD) return BankCity.near(site);
    const G = Game, P = G.P;
    return site && G.mode === 'street' && !G.veh && !Under() && !Home.in && !Inn.deck && !Combat.on &&
      Math.hypot(P.x - site.x, P.z - site.z) < 2.2 && Math.abs(P.y - site.y) < 2;
  }
  function transfer(site, n, deposit) {
    const b = state(), S = Game.save;
    if (Dev.on || !valid(n) || site?.k !== 'atm' || !nearby(site)) return false;
    const delta = deposit ? n : -n;
    if (!(S.cash - delta >= 0) || b.balance + delta < 0 || !Number.isSafeInteger(b.balance + delta)) return false;
    S.cash -= delta;
    b.balance += delta;
    record(deposit ? 'Cash deposit' : 'Cash withdrawal', delta);
    commit();
    return true;
  }

  // Only the first wage award inside a completed delivery, job or driving
  // shift qualifies. Side bonuses, refunds, sales and cheats do not.
  function payroll(wage) {
    const b = state();
    if (Dev.on || !b.rate || !valid(wage)) return '';
    const own = Math.floor(wage * b.rate / 100);
    if (!own || Game.save.cash < own) return '';
    const match = Math.min(own, Math.floor(wage * .05));
    Game.save.cash -= own;
    b.contributions += own;
    b.match += match;
    b.checks++;
    record('Paycheck · ' + money(own) + ' + ' + money(match) + ' match', own + match, true);
    if (b.checks % 3 === 0) {
      const gain = Math.min(100, Math.max(1, Math.floor(plan(b) * .02)));
      b.growth += gain;
      record('Plan growth', gain, true);
    }
    UI.hud();
    // On the 1:1 map the job's own message has room for it (city-jobs.js).
    if (globalThis.PHL_REBUILD) return ` ${money(own)} went to your 401(k), plus ${money(match)} match.`;
    UI.toast('401(k) · ' + money(plan(b)), money(own) + ' from pay + ' + money(match) + ' match', 3);
    // All three callers save when they finish the paycheck.
  }
  let wage = false;
  for (const [obj, method] of [[Work, 'pay'], [Shift, 'end'], [Jobs, 'drop']]) {
    const fn = obj[method];
    obj[method] = function (...args) {
      const previous = wage;
      wage = true;
      try { return fn.apply(this, args); } finally { wage = previous; }
    };
  }
  const earn = Game.earn;
  Game.earn = function (...args) {
    const eligible = wage, old = this.save.cash;
    wage = false;
    earn.apply(this, args);
    // Apply the career bonus to actual take-home pay (including cash perks).
    // Keep it separate from the base amount on the job or minigame receipt.
    const prize = this.mode === 'mini' && Mini.D?.title && args[1] === Mini.D.title;
    if (!Dev.on && (eligible || prize) && typeof Career !== 'undefined') {
      const pct = Career.rate(), extra = Math.round((this.save.cash - old) * pct / 100);
      if (extra > 0) {
        this.save.cash += extra;
        UI.hud();
        UI.toast('+' + money(extra) + ' career bonus', pct + '% on ' + (eligible ? 'this paycheck' : 'this prize'), 3);
      }
    }
    if (eligible) payroll(Math.round(this.save.cash - old));
  };
  function redeem() {
    const b = state(), amount = plan(b);
    if (Dev.on || b.checks < 6 || !valid(amount)) return false;
    b.contributions = b.match = b.growth = b.checks = 0;
    b.balance += amount;
    record('401(k) payout', amount);
    commit();
    return true;
  }

  // These fictional listings change on the play clock. Persist the same
  // quote through save/load and keep it fixed while a trade is being read.
  const period = 45;
  const round = () => Math.floor(state().elapsed / period);
  function price(i, tick = round()) {
    const drift = Math.sin(tick * (.78 + i * .17) + i) * .17 + Math.cos(tick * 1.83 - i) * .11;
    return Math.round(stocks[i].base * (1 + drift));
  }
  function trade(site, i, n, buy) {
    const b = state();
    if (Dev.on || site?.k !== 'exchange' || !nearby(site) || !valid(n) || !Number.isInteger(i) || !stocks[i]) return false;
    if (buy ? b.shares[i] + n > 99 : b.shares[i] < n) return false;
    const delta = price(i) * n * (buy ? -1 : 1);
    if (b.balance + delta < 0) return false;
    b.balance += delta;
    b.shares[i] += buy ? n : -n;
    record((buy ? 'Bought ' : 'Sold ') + n + ' ' + stocks[i].id, delta);
    commit();
    return true;
  }
  let board, lastQuote = -1;
  function drawBoard() {
    if (!board || round() === lastQuote) return;
    lastQuote = round();
    const c = board.image.getContext('2d');
    c.fillStyle = '#091c2b'; c.fillRect(0, 0, 1024, 256);
    c.textAlign = 'center';
    stocks.forEach((s, i) => {
      const x = 171 + i * 341, q = price(i), delta = q - price(i, round() - 1);
      c.fillStyle = '#ffdb7c'; c.font = 'bold 38px monospace'; c.fillText(s.id, x, 58);
      c.fillStyle = '#f4faf6'; c.font = 'bold 78px monospace'; c.fillText(money(q), x, 152);
      c.fillStyle = delta < 0 ? '#ff877b' : '#7aefc8'; c.font = 'bold 36px monospace';
      c.fillText((delta > 0 ? '+' : '') + delta, x, 220);
    });
    board.needsUpdate = true;
  }
  const step = Game.step;
  Game.step = function (dt) {
    if (this.playing() && !UI.fading && !Dev.on && !document.hidden) {
      state().elapsed += dt;
      drawBoard();
    }
    step.call(this, dt);
  };

  function history(b) {
    return b.log.length ? '<ol class="bk-list">' + b.log.map(e => `<li>
      <div>${esc(e.label)}<small>${e.minute} min · ${e.retirement ? '401(k)' : 'Checking'} ${money(e.balance)}</small></div>
      <strong class="${e.amount < 0 ? 'out' : ''}">${e.amount < 0 ? '−' : '+'}${money(Math.abs(e.amount))}</strong>
    </li>`).join('') + '</ol>' : '<p>No transactions yet. Find an ATM to make your first deposit.</p>';
  }
  function account(b, atm) {
    return `<div class="bk-bal">
      <div>Checking<strong>${money(b.balance)}</strong></div>
      <div>Cash<strong>${money(Game.save.cash)}</strong></div>
      <div>401(k)<strong>${money(plan(b))}</strong></div>
    </div>` + (atm ? `<h3>Move cash</h3>
      <div class="bk-actions"><label>$ <input id="bk-amount" type="number" min="1" step="1" inputmode="numeric" placeholder="Amount" aria-label="Amount in whole dollars"></label>
        <button id="bk-deposit">Deposit</button><button id="bk-withdraw">Withdraw</button></div>` :
      '<button data-tab="find">Find an ATM to deposit or withdraw</button>') +
      `<h3>Pay at stores and food counters</h3>
      <div class="bk-actions"><button id="bk-cash" aria-pressed="${!b.debit}">Cash</button><button id="bk-debit" aria-pressed="${b.debit}">Debit card</button></div>
      <p>${b.debit ? 'Your debit card uses checking.' : 'Purchases use cash on hand.'} No automatic fallback. Cars, homes and other expenses still use cash.</p>`;
  }
  function retirement(b) {
    return `<div class="bk-bal">
      <div>Your pay<strong>${money(b.contributions)}</strong></div>
      <div>Match<strong>${money(b.match)}</strong></div>
      <div>Growth<strong>${money(b.growth)}</strong></div>
    </div><h3>Contribution per paycheck</h3>
    <div class="bk-actions">${rates.map(r => `<button data-rate="${r}" aria-pressed="${r === b.rate}">${r ? r + '%' : 'Off'}</button>`).join('')}</div>
    <p>Jobs, deliveries and driving shifts match up to 5% of pay. Contributions and matches round down to whole dollars.</p>
    <p>Every third contribution adds 2% growth ($1–$100). Cash out after six contributions or leave the money invested.</p>
    <button id="bk-claim" ${b.checks < 6 ? 'disabled' : ''}>${b.checks < 6 ? 'Payout in ' + (6 - b.checks) + ' more' : 'Move ' + money(plan(b)) + ' to checking'}</button>`;
  }
  function market(b, floor) {
    const value = b.shares.reduce((v, n, i) => v + n * price(i), 0);
    return `<div class="bk-bal"><div>Checking<strong>${money(b.balance)}</strong></div><div>Holdings<strong>${money(value)}</strong></div></div>
      <p>Prices update every 45 seconds of play. Quotes hold while you browse.</p>
      ${stocks.map((s, i) => {
        const q = price(i), d = q - price(i, round() - 1);
        const line = Array.from({ length: 9 }, (_, j) => j * 10 + ',' + (18 - (price(i, round() + j - 8) / s.base - 1) * 50)).join(' ');
        return `<div class="bk-stock"><div><b>${s.id} · ${money(q)}</b><small>${s.n} · ${b.shares[i]} owned</small></div>
        <span class="${d < 0 ? 'out' : ''}"><svg viewBox="0 0 80 36" aria-hidden="true"><polyline fill="none" stroke="currentColor" stroke-width="2" points="${line}"/></svg>${d > 0 ? '+' : ''}${d}</span>
        ${floor ? `<div><button data-buy="${i}" ${b.balance < q || b.shares[i] >= 99 ? 'disabled' : ''}>Buy 1</button>
         <button data-sell="${i}" ${!b.shares[i] ? 'disabled' : ''}>Sell 1</button></div>` : ''}</div>`;
      }).join('')}
      ${floor ? '<p>Trades use checking. Limit 99 shares per company.</p>' : '<button data-tab="find">Visit the exchange to trade</button>'}`;
  }
  function locations() {
    const p = Game.mapPos() || Game.P;
    const list = sites.map((s, i) => ({ s, i, d: Math.hypot(p.x - s.x, p.z - s.z) / (globalThis.PHL_REBUILD ? 1 : .3) }));
    return '<p>Choose a location to set your destination.</p>' + list.sort((a, b) => a.d - b.d).map(({ s, i, d }) =>
      `<button class="bk-pin" data-pin="${i}">${esc(s.name)} <small>${d < 1000 ? Math.round(d) + ' m' : (d / 1000).toFixed(1) + ' km'}</small></button>`).join('');
  }
  function open(site = null, tab = site?.k === 'exchange' ? 'stocks' : 'account', message = '') {
    const b = state();
    const tabs = { account: 'Account', log: 'Activity', plan: '401(k)', stocks: 'Market', find: 'Locations' };
    const content = { account: () => account(b, site?.k === 'atm'), log: () => history(b),
      plan: () => retirement(b), stocks: () => market(b, site?.k === 'exchange'), find: locations };
    UI.card(`<section id="bk">
      <header><div><small>BROAD STREET CREDIT UNION</small><h2>${esc(site?.name || 'Banking')}</h2></div><button id="bk-exit">Close</button></header>
      <nav>${Object.entries(tabs).map(([k, label]) => `<button data-tab="${k}" aria-pressed="${tab === k}">${label}</button>`).join('')}</nav>
      <div role="status" id="bk-status">${esc(message || (Dev.on ? 'Transfers, trading and retirement are paused in dev mode.' : ''))}</div>
      ${content[tab]()}</section>`);
    const root = $('bk');
    const refresh = msg => open(site, tab, msg);
    $('bk-exit').onclick = () => UI.card(null);
    for (const el of root.querySelectorAll('[data-tab]')) el.onclick = () => open(site, el.dataset.tab);
    for (const el of root.querySelectorAll('[data-pin]')) el.onclick = () => {
      if (Miss.on || Jobs.j) { $('bk-status').textContent = 'Finish the current job before changing your route.'; return; }
      const p = sites[+el.dataset.pin], S = Game.save;
      if (globalThis.PHL_REBUILD) { UI.card(null); PhoneCity.guide({ n: p.name, x: p.x, z: p.z }); return; }
      S.track = S.target = null; S.wp = { x: p.x, z: p.z, n: p.name };
      UI.card(null); Game.reguide(); Game.store(); UI.toast('Destination set', p.name, 2);
    };
    if (tab === 'account') {
      for (const mode of ['cash', 'debit']) $('bk-' + mode).onclick = () => {
        b.debit = mode === 'debit'; commit(); refresh('Selected ' + paymentLabel());
      };
      if (site?.k === 'atm') for (const mode of ['deposit', 'withdraw']) $('bk-' + mode).onclick = () => {
        const n = Number($('bk-amount').value), deposit = mode === 'deposit';
        if (Dev.on) return;
        if (!transfer(site, n, deposit)) {
          $('bk-status').textContent = 'Enter a whole dollar amount within your ' + (deposit ? 'cash' : 'checking') + ' balance.';
          return;
        }
        Snd.play('coin'); refresh((deposit ? 'Deposited ' : 'Withdrew ') + money(n));
      };
    }
    if (tab === 'plan') {
      for (const el of root.querySelectorAll('[data-rate]')) el.onclick = () => {
        b.rate = +el.dataset.rate; commit(); refresh(b.rate ? b.rate + '% of future wages selected.' : 'New contributions paused.');
      };
      $('bk-claim').onclick = () => { if (redeem()) refresh('Payout moved to checking.'); };
    }
    if (tab === 'stocks') for (const el of root.querySelectorAll('[data-buy],[data-sell]')) el.onclick = () => {
      const buy = 'buy' in el.dataset, i = +(el.dataset.buy ?? el.dataset.sell);
      if (trade(site, i, 1, buy)) refresh((buy ? 'Bought ' : 'Sold ') + '1 ' + stocks[i].id + ' for ' + money(price(i)));
    };
  }

  const dark = '#123046', mint = '#5ff0c1', brass = '#c1a26e';
  function kiosk() {
    const g = new GB(), K = new T3.Group();
    g.bx(0, -.18, 0, 1.16, 2.4, .68, dark);
    g.box(0, 1.82, .345, 1.2, .05, .11, mint, { glow: 1.1 });
    g.box(0, 1.42, .36, .94, .65, .08, '#071b26');
    g.box(-.09, 1.42, .41, .56, .41, .04, '#5bcfb1', { glow: .8 });
    for (const y of [1.28, 1.42, 1.56]) g.box(.34, y, .41, .12, .065, .04, brass);
    g.box(0, 1, .47, 1.02, .12, .36, '#728f98');
    g.box(0, .65, .365, .63, .1, .07, '#071b26');
    g.box(0, .73, .4, .6, .025, .04, mint, { glow: 1 });
    neon(K, 'ATM', 0, 2.035, .353, 1.05, .32, mint, { bg: dark, ink: mint, glow: 1 });
    K.add(g.mesh()); return K;
  }
  function addATM(P, x, z, area) {
    const K = kiosk();
    K.position.set(x, 0, z); Gfx.adopt(K); P.G.add(K);
    const center = L2W(P, x, z + .09), p = L2W(P, x, z + 1.65);
    addCol(center.x, center.z, .58, .47, P.ry, 'place');
    sites.push({ k: 'atm', name: 'ATM · ' + area, x: p.x, y: P.y, z: p.z, ry: P.ry,
      b: '$', bg: mint, fg: dark, d: 'Deposit or withdraw cash at the green kiosk.' });
  }

  // The open front keeps the floor, counters and entrance on the street map.
  // No extra landmark is required for the existing twelve-building reward.
  function exchange() {
    const w = 14, d = 10;
    const q = siteOnRoad(39.9496, -75.1576, w, d, /Walnut|Chestnut|Market/) ||
      siteOnRoad(39.9496, -75.1576, w, d);
    if (!q) return;
    const G = new T3.Group(), g = new GB(), stone = '#e0d6bb';
    const cols = [[0, -9.8, 7, .2]];
    g.bx(0, 0, -9.8, 14, 6, .4, dark);
    g.box(0, .04, -5, 13.98, .06, 9.98, '#858881');
    g.box(0, .08, -5, 4, .018, 9.7, '#185057');
    for (const s of [-1, 1]) {
      g.bx(6.8 * s, 0, -5, .4, 6, 10, stone);
      g.bx(5.4 * s, 0, -.6, .7, 5.9, .7, stone);
      g.box(2 * s, .1, -5, .08, .02, 9.7, brass);
      g.box(4 * s, 5.8, -5, .28, .13, 8, '#fffcdb', { glow: 1.7 });
      cols.push([6.8 * s, -5, .2, 5], [5.4 * s, -.6, .35, .35]);
      for (const z of [-3.5, -6.6]) {
        const x = 3.8 * s;
        g.bx(x, .05, z, 2.6, 1.05, .9, dark);
        g.box(x, 1.16, z, 2.8, .14, 1.04, brass);
        cols.push([x, z, 1.4, .53]);
        for (const off of [-.55, .55]) {
          g.bx(x + off, 1.23, z, .09, .42, .09, '#161e22');
          g.box(x + off, 1.64, z, .93, .55, .1, '#162c37');
          for (let j = 0; j < 7; j++) g.bx(x + off + .11 * (j - 3), 1.43, z + .06,
            .075, .1 + ((j * 3 + (off > 0 ? 3 : 1)) % 5) * .06, .02, off > 0 ? mint : '#fa9584', { glow: .75 });
        }
      }
      const teller = kitPerson({ seed: s + 89, plain: 1, shirt: dark });
      teller.position.set(3.8 * s, .08, -7.65); G.add(teller);
      cols.push([3.8 * s, -7.65, .26, .25]);
    }
    g.box(0, 6.05, -5, 14.3, .22, 10.3, stone);
    g.box(0, 5.36, -.25, 14, 1.3, .65, dark);
    g.box(0, 4.67, -.2, 14, .085, .7, brass);
    neon(G, 'BROAD STREET EXCHANGE', 0, 5.36, .09, 11.1, .96, mint, { bg: dark, ink: mint, glow: 1 });
    board = canvasTex(1024, 256, () => {});
    drawBoard();
    const ticker = panel(board, 11, 2.75, .86);
    ticker.position.set(0, 3.6, -9.55); G.add(ticker);
    G.add(g.mesh()); Gfx.adopt(G);
    const P = addPlace({ ...q, w, d, G, cols, B: { staff: [], mark: [0, .5] }, shop: 1, npcs: [] });
    const p = L2W(P, 0, -3.5);
    sites.push({ k: 'exchange', name: 'Broad Street Exchange', x: p.x, y: P.y, z: p.z, ry: P.ry,
      b: 'X', bg: '#ffd074', fg: dark, d: 'Walk between the desks to trade shares with your checking account.' });
    addATM(P, -3.75, -.15, 'Exchange');
  }

  PLACEHOOK.push(() => {
    for (const branch of Object.values(BANKS)) if (branch.P) addATM(branch.P, 4.6, -.02, branch.hood);
    const tower = HUBS.find(h => h.id === 'tower');
    if (tower?.P) addATM(tower.P, -6, -.6, '69th Street');
    exchange();
  });
  INTER.push((add, a, mode, p) => {
    if (mode !== 'street') return;
    for (const site of sites) if (Math.abs(site.x - p.x) < 2.2 && nearby(site))
      add(site.x, site.z, 2.2, site.k === 'atm' ? 'Use ' + site.name : 'Trade at Broad Street Exchange', () => open(site), -.7);
  });
  const pins = cityPins, cat = MapV.cat, places = DevUI.places;
  cityPins = all => pins(all).concat(sites);
  MapV.cat = (t, o) => o && (o.k === 'atm' || o.k === 'exchange') ? 'shop' : cat(t, o);
  DevUI.places = function () {
    const list = places.call(this);
    if (!list.some(p => p.c === 'Banking')) for (const q of sites)
      list.push({ c: 'Banking', n: q.name, s: q.d, x: q.x, z: q.z, a: q.ry, f: (q.name + ' ' + q.d).toLowerCase() });
    return list;
  };
  /* For the 1:1 map (bank-city.js): the play clock, the ticker and a saved account that may be damaged. */
  function tick(dt) { state().elapsed += dt; if (board) drawBoard(); }
  const ticker = () => { board ||= canvasTex(1024, 256, () => {}); lastQuote = -1; drawBoard(); return board; };
  function check(v) {
    const b = fresh(), n = (x, m = 1e9) => Number.isFinite(x) ? Math.round(clamp(x, 0, m)) : 0; if (!v || typeof v !== 'object') return b;
    for (const k of ['balance', 'contributions', 'match', 'growth', 'checks']) b[k] = n(v[k]);
    b.elapsed = Number.isFinite(v.elapsed) ? Math.max(0, v.elapsed) : 0; b.debit = !!v.debit; b.rate = rates.includes(v.rate) ? v.rate : 0;
    b.shares = stocks.map((_, i) => n(v.shares?.[i], 99));
    b.log = (Array.isArray(v.log) ? v.log : []).filter(e => e && typeof e.label === 'string' && Number.isFinite(e.amount) && Number.isFinite(e.balance)).slice(0, 40)
      .map(e => ({ label: e.label.slice(0, 80), amount: e.amount, retirement: !!e.retirement, balance: e.balance, minute: n(e.minute) }));
    return b;
  }
  return { open, debit, available, paymentLabel, pay, transfer, trade, price, redeem, sites, payroll, tick, ticker, kiosk, check };
})();
