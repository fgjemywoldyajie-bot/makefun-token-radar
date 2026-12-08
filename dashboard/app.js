// Launch Radar page: board, detail view and live set, all from window.RADAR (data.js).
// No network, no framework. The farm plan is generated here from the same rules the model
// in lib/model.ts uses: category, chains, TVL and age, never a hand-written list of names.
// Views are hash-routed so each of the three screenshots is one URL: #detail=<slug> for a
// protocol, #filter=watchlist (or cat:<name>, chain:<name>) for a filtered board.

(function () {
  'use strict';
  var D = window.RADAR;
  if (!D || !D.rows) {
    document.getElementById('rows').innerHTML = '<tr><td colspan="9">No radar data loaded.</td></tr>';
    return;
  }
  var watchlist = {};
  var rows = D.rows;
  var live = D.live || [];

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function money(n) {
    if (n == null) return '—';
    if (n >= 1e9) return '$' + (n / 1e9).toFixed(n >= 1e10 ? 1 : 2) + 'B';
    if (n >= 1e6) return '$' + (n / 1e6).toFixed(n >= 1e8 ? 1 : 2) + 'M';
    if (n >= 1e3) return '$' + (n / 1e3).toFixed(1) + 'K';
    return '$' + Math.round(n);
  }
  function moneyFull(n) {
    if (n == null) return '—';
    return '$' + Math.round(n).toLocaleString('en-US');
  }
  function pct(n) {
    if (n == null) return '—';
    var s = (n > 0 ? '+' : '') + n.toFixed(1) + '%';
    return '<span class="' + (n > 0 ? 'up' : n < 0 ? 'down' : '') + '">' + s + '</span>';
  }
  function ageText(days) {
    if (days == null) return '—';
    if (days >= 365) return (days / 365).toFixed(1) + 'y';
    return days + 'd';
  }
  function isWatch(r) {
    return !!r.on_watchlist;
  }
  // The chains a row shows: the first two, plus how many more, so the board fits one screen.
  function chainList(r) {
    var chains = r.chains || [];
    if (chains.length === 0) return '—';
    if (chains.length <= 2) return chains.join(', ');
    return chains.slice(0, 2).join(', ') + ' +' + (chains.length - 2);
  }

  // ---- farm plan (same rules as lib/model.ts, written for the page) ----
  function capitalFor(tvl) {
    if (tvl >= 5e9) return 250;
    if (tvl >= 1e9) return 150;
    if (tvl >= 1e8) return 100;
    return 50;
  }
  function holdFor(age) {
    if (age == null) return 30;
    if (age < 180) return 60;
    if (age < 365) return 45;
    return 30;
  }
  function actionFor(r, capital, chain) {
    var c = (r.category || '').toLowerCase();
    var name = r.name;
    if (c.indexOf('lend') >= 0 || c.indexOf('cdp') >= 0 || c.indexOf('collateral') >= 0)
      return 'Supply $' + capital + ' of USDC to ' + name + ' on ' + chain + ', then borrow $10 against it so both sides of the position are active.';
    if (c.indexOf('dex') >= 0 || c.indexOf('yield') >= 0 || c.indexOf('aggregator') >= 0)
      return 'Add $' + capital + ' of liquidity to ' + name + '\u2019s deepest pool on ' + chain + ' and leave the position in range.';
    if (c.indexOf('bridge') >= 0)
      return 'Bridge $' + capital + ' of USDC into ' + chain + ' through ' + name + ', then use the bridged funds inside its app instead of bridging straight back.';
    if (c.indexOf('staking') >= 0 || c.indexOf('restak') >= 0)
      return 'Stake $' + capital + ' of the chain\u2019s staking asset through ' + name + ' and keep the receipt token in the same wallet.';
    if (c.indexOf('perpetual') >= 0 || c.indexOf('derivative') >= 0 || c.indexOf('options') >= 0)
      return 'Deposit $' + capital + ' of USDC as margin on ' + name + ' and open one small hedged position, then close it the same week.';
    if (c.indexOf('prediction') >= 0)
      return 'Fund your ' + name + ' account with $' + capital + ' and settle one market position, win or lose.';
    if (c.indexOf('curator') >= 0 || c.indexOf('allocator') >= 0 || c.indexOf('manager') >= 0)
      return 'Deposit $' + capital + ' into a ' + name + ' vault on ' + chain + ' and hold the vault shares instead of trading them.';
    if (c.indexOf('stable') >= 0)
      return 'Mint or deposit $' + capital + ' of the stable asset through ' + name + ' on ' + chain + ' and hold it for the full window.';
    if (c.indexOf('rwa') >= 0)
      return 'Mint $' + capital + ' of ' + name + '\u2019s yield-bearing asset on ' + chain + ' and hold it in the farming wallet.';
    if (c.indexOf('insurance') >= 0)
      return 'Buy $' + capital + ' of cover from ' + name + ' on ' + chain + ' and keep the policy live for the whole window.';
    if (c.indexOf('payment') >= 0 || c.indexOf('card') >= 0)
      return 'Move $' + capital + ' through ' + name + '\u2019s payments flow on ' + chain + ' and spend or hold it inside the app.';
    return 'Deposit $' + capital + ' of USDC into ' + name + ' on ' + chain + ' and keep the position open for the whole window.';
  }
  function secondFor(r) {
    var c = (r.category || '').toLowerCase();
    if (c.indexOf('lend') >= 0 || c.indexOf('cdp') >= 0) return 'Repay half the borrow, then borrow again, so the position shows more than one round trip.';
    if (c.indexOf('dex') >= 0 || c.indexOf('yield') >= 0) return 'Swap $10 through the same pool once, so the wallet shows both providing and trading.';
    if (c.indexOf('bridge') >= 0) return 'Bridge $10 back through a different route the app offers, and keep the receipt.';
    if (c.indexOf('staking') >= 0 || c.indexOf('restak') >= 0) return 'Claim or restake any rewards the position earns, even a small amount.';
    if (c.indexOf('perpetual') >= 0 || c.indexOf('derivative') >= 0) return 'Place one limit order as well as the market position, then cancel it before it fills.';
    if (c.indexOf('prediction') >= 0) return 'Settle a second market in the opposite direction with $5, so both sides are on record.';
    return 'Vote on one governance proposal, or join one community quest the protocol runs, from the same wallet.';
  }
  function farmSteps(r) {
    var chain = r.chains && r.chains.length ? r.chains[0] : 'its main chain';
    var capital = capitalFor(r.tvl_usd);
    var hold = holdFor(r.age_days);
    var gas = capital >= 150 ? 8 : 4;
    return [
      'Open a fresh wallet that holds only the funds you plan to farm, and store its seed phrase offline on paper. Cost: under $3 of gas for the first transaction. Time: 5 minutes.',
      actionFor(r, capital, chain) + ' Cost: $' + capital + ' of capital and about $' + gas + ' of gas. Time: 15 minutes to set up.',
      secondFor(r) + ' Cost: about $2 of gas. Time: 10 minutes.',
      'Do one qualifying action each week, such as a deposit, a borrow, a swap or a vote, and never let a week pass empty. Cost: about $2 of gas a week. Time: 10 minutes a week.',
      'Hold the position for at least ' + hold + ' days so the activity is counted in more than one snapshot. Cost: the $' + capital + ' stays in the position. Time: ' + hold + ' days.',
      'Before you withdraw, open the protocol\u2019s own points or rewards page and claim only from the link it publishes. Cost: no fee to check, and never pay to claim. Time: 10 minutes.',
      'Write the wallet, the dates and every transaction in a farm log, then plan the exit: unwind in two steps and keep the receipts. Cost: nothing but the log. Time: 5 minutes.'
    ];
  }

  // ---- header stats ----
  var top = rows[0];
  document.getElementById('stats').innerHTML =
    '<div class="stat"><b>' + rows.length + '</b><span>protocols ranked</span></div>' +
    '<div class="stat"><b>' + D.watchlist_size + '</b><span>on the watchlist</span></div>' +
    '<div class="stat"><b>' + D.early_size + '</b><span>early finds below the floor</span></div>' +
    '<div class="stat"><b>' + (D.market_multiple != null ? D.market_multiple.toFixed(3) : '—') + '</b><span>market multiple (median mcap/TVL)</span></div>' +
    '<div class="stat"><b>' + (top ? money(top.implied_value_usd) : '—') + '</b><span>top implied value' + (top ? ' — ' + esc(top.name) : '') + '</span></div>';
  document.getElementById('asof').textContent = D.as_of || '';
  document.getElementById('mult').textContent = D.market_multiple != null ? D.market_multiple.toFixed(3) : '—';

  // ---- filters ----
  var cats = [], chains = [];
  rows.forEach(function (r) {
    if (r.category && cats.indexOf(r.category) < 0) cats.push(r.category);
    (r.chains || []).forEach(function (ch) { if (chains.indexOf(ch) < 0) chains.push(ch); });
  });
  cats.sort(); chains.sort();
  var catSel = document.getElementById('cat');
  cats.forEach(function (c) { var o = document.createElement('option'); o.value = c; o.textContent = c; catSel.appendChild(o); });
  var chainSel = document.getElementById('chain');
  chains.forEach(function (c) { var o = document.createElement('option'); o.value = c; o.textContent = c; chainSel.appendChild(o); });

  var q = document.getElementById('q');
  var watch = document.getElementById('watch');
  var sortSel = document.getElementById('sort');
  var state = { q: '', cat: '', chain: '', watch: false, sort: 'value' };

  function filtered() {
    var list = rows.filter(function (r) {
      if (state.watch && !isWatch(r)) return false;
      if (state.cat && r.category !== state.cat) return false;
      if (state.chain && (!r.chains || r.chains.indexOf(state.chain) < 0)) return false;
      if (state.q) {
        var needle = state.q.toLowerCase();
        if (r.name.toLowerCase().indexOf(needle) < 0 && r.slug.toLowerCase().indexOf(needle) < 0) return false;
      }
      return true;
    });
    var by = {
      value: function (a, b) { return b.implied_value_usd - a.implied_value_usd; },
      tvl: function (a, b) { return b.tvl_usd - a.tvl_usd; },
      growth: function (a, b) { return (b.change_7d == null ? -1e9 : b.change_7d) - (a.change_7d == null ? -1e9 : a.change_7d); },
      age: function (a, b) { return (b.age_days == null ? -1 : b.age_days) - (a.age_days == null ? -1 : a.age_days); },
      name: function (a, b) { return a.name < b.name ? -1 : a.name > b.name ? 1 : 0; },
      rank: function (a, b) { return a.rank - b.rank; }
    }[state.sort] || function (a, b) { return a.rank - b.rank; };
    return list.slice().sort(by);
  }

  function renderBoard() {
    var list = filtered();
    var tb = document.getElementById('rows');
    tb.innerHTML = list.map(function (r) {
      return '<tr data-slug="' + esc(r.slug) + '"><td>' + r.rank + '</td>' +
        '<td><strong>' + esc(r.name) + '</strong><br><span style="color:var(--muted);font-size:12px">' + esc(r.slug) + '</span></td>' +
        '<td>' + esc(r.category || '—') + '</td>' +
        '<td>' + esc(chainList(r)) + '</td>' +
        '<td class="tvl">' + money(r.tvl_usd) + '</td>' +
        '<td>' + pct(r.change_7d) + '</td>' +
        '<td>' + ageText(r.age_days) + '</td>' +
        '<td class="value">' + money(r.implied_value_usd) + '</td>' +
        '<td><span class="badge ' + (isWatch(r) ? 'watch' : 'early') + '">' + (isWatch(r) ? 'Watchlist' : 'Early') + '</span></td></tr>';
    }).join('');
    document.getElementById('count').textContent = list.length + ' of ' + rows.length + ' rows shown';
    tb.querySelectorAll('tr').forEach(function (tr) {
      tr.addEventListener('click', function () { location.hash = 'detail=' + tr.getAttribute('data-slug'); });
    });
  }

  function renderLive() {
    document.getElementById('live-rows').innerHTML = live.map(function (r) {
      return '<tr><td><strong>' + esc(r.name) + '</strong></td><td>' + esc(r.category || '—') + '</td>' +
        '<td class="tvl">' + money(r.tvl_usd) + '</td><td class="tvl">' + money(r.mcap_usd) + '</td>' +
        '<td>' + pct(r.change_7d) + '</td></tr>';
    }).join('');
  }

  function renderDetail(slug) {
    var panel = document.getElementById('detail-panel');
    var boardPanel = document.getElementById('board-panel');
    var r = null;
    rows.forEach(function (x) { if (x.slug === slug) r = x; });
    if (!r) { panel.hidden = true; boardPanel.hidden = false; return; }
    var chain = r.chains && r.chains.length ? r.chains[0] : 'its main chain';
    var steps = farmSteps(r);
    panel.hidden = false;
    boardPanel.hidden = true;
    document.getElementById('live-panel').hidden = true;
    document.getElementById('method').hidden = true;
    panel.innerHTML =
      '<a class="back" href="#">&larr; Back to the board</a>' +
      '<div class="detail-head"><h2>' + esc(r.name) + '</h2>' +
      '<span class="badge ' + (isWatch(r) ? 'watch' : 'early') + '">' + (isWatch(r) ? 'Watchlist' : 'Early find') + ' &middot; rank #' + r.rank + '</span>' +
      '<span class="value">' + moneyFull(r.implied_value_usd) + ' implied</span></div>' +
      '<p>' + esc(r.name) + ' records no token. It runs on ' + esc((r.chains || []).join(', ') || 'its main chain') +
      ' and holds ' + moneyFull(r.tvl_usd) + ' of TVL' +
      (r.change_7d == null ? '' : ', ' + (r.change_7d >= 0 ? 'up ' : 'down ') + Math.abs(r.change_7d).toFixed(1) + '% over seven days') +
      '. The value below is the model\u2019s claim from those figures alone.</p>' +
      '<div class="detail-grid">' +
      '<div class="fact"><b>' + money(r.tvl_usd) + '</b><span>TVL</span></div>' +
      '<div class="fact"><b>' + (r.change_7d == null ? '—' : (r.change_7d > 0 ? '+' : '') + r.change_7d.toFixed(1) + '%') + '</b><span>7-day TVL change</span></div>' +
      '<div class="fact"><b>' + ageText(r.age_days) + '</b><span>tracked since ' + esc(r.listed_at || 'unknown') + '</span></div>' +
      '<div class="fact"><b>' + esc(r.category || '—') + '</b><span>category &middot; ' + esc(chain) + '</span></div>' +
      '</div>' +
      '<h3>How the value is built</h3>' +
      '<table class="factors"><thead><tr><th>Factor</th><th class="num">Value</th><th>What it means</th></tr></thead><tbody>' +
      '<tr><td>Market multiple</td><td class="num">' + (r.market_multiple != null ? r.market_multiple.toFixed(3) : '—') + '</td><td>Median mcap/TVL of the snapshot\u2019s live-token protocols</td></tr>' +
      '<tr><td>Base (TVL &times; multiple)</td><td class="num">' + money(r.tvl_usd * (r.market_multiple || 0)) + '</td><td>The launch priced at the market\u2019s going rate</td></tr>' +
      '<tr><td>Growth factor</td><td class="num">' + (r.growth_factor != null ? r.growth_factor.toFixed(2) : '—') + '</td><td>Seven-day TVL change, weighted 0.6</td></tr>' +
      '<tr><td>Maturity factor</td><td class="num">' + (r.maturity_factor != null ? r.maturity_factor.toFixed(2) : '—') + '</td><td>Longer with no token, more pent-up value</td></tr>' +
      '<tr><td>Breadth factor</td><td class="num">' + (r.breadth_factor != null ? r.breadth_factor.toFixed(2) : '—') + '</td><td>More chains, more holders</td></tr>' +
      '<tr><td><strong>Implied value</strong></td><td class="num"><strong>' + moneyFull(r.implied_value_usd) + '</strong></td><td>Base &times; growth &times; maturity &times; breadth</td></tr>' +
      '</tbody></table>' +
      '<h3>How to farm it</h3><ol class="steps">' +
      steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>' +
      '<p class="hint">Costs are estimates for one position: gas moves with the chain, and no step here pays to claim. ' +
      'If a token is announced, check the protocol\u2019s own page before you act.</p>';
    panel.querySelector('.back').addEventListener('click', function (e) { e.preventDefault(); location.hash = ''; });
    window.scrollTo(0, 0);
  }

  function applyHash() {
    var h = location.hash.replace(/^#/, '');
    var m = h.match(/^detail=(.+)$/);
    if (m) { renderDetail(decodeURIComponent(m[1])); return; }
    document.getElementById('detail-panel').hidden = true;
    document.getElementById('board-panel').hidden = false;
    document.getElementById('live-panel').hidden = false;
    document.getElementById('method').hidden = false;
    var f = h.match(/^filter=(.+)$/);
    if (f) {
      var v = decodeURIComponent(f[1]);
      if (v === 'watchlist') { state.watch = true; watch.checked = true; }
      else if (v.indexOf('cat:') === 0) { state.cat = v.slice(4); catSel.value = state.cat; }
      else if (v.indexOf('chain:') === 0) { state.chain = v.slice(6); chainSel.value = state.chain; }
    }
    renderBoard();
  }

  q.addEventListener('input', function () { state.q = q.value; renderBoard(); });
  catSel.addEventListener('change', function () { state.cat = catSel.value; renderBoard(); });
  chainSel.addEventListener('change', function () { state.chain = chainSel.value; renderBoard(); });
  watch.addEventListener('change', function () { state.watch = watch.checked; renderBoard(); });
  sortSel.addEventListener('change', function () { state.sort = sortSel.value; renderBoard(); });
  document.querySelectorAll('#board thead th[data-sort]').forEach(function (th) {
    th.addEventListener('click', function () {
      var k = th.getAttribute('data-sort');
      state.sort = k === 'rank' || k === 'value' ? 'value' : k === 'tvl' ? 'tvl' : k === 'growth' ? 'growth' : k === 'age' ? 'age' : k === 'name' ? 'name' : 'value';
      sortSel.value = state.sort;
      renderBoard();
    });
  });
  window.addEventListener('hashchange', applyHash);
  renderLive();
  applyHash();
})();
