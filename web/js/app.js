/* Lucky Streak — UI wiring, bets, round flow, HUD, settings, navigation. */
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);

  const GAME_LIST = [
    { id: 'plinko', name: 'Plinko', tag: 'Drop balls', cat: 'originals' },
    { id: 'chicken', name: 'Chicken Road', tag: 'Cross and cash out', cat: 'originals' },
    { id: 'mines', name: 'Mines', tag: 'Find the gems', cat: 'originals' },
    { id: 'dice', name: 'Dice', tag: 'Over or under', cat: 'originals' },
    { id: 'limbo', name: 'Limbo', tag: 'Pick a target', cat: 'originals' },
    { id: 'slots', name: 'Slots', tag: 'Three reels', cat: 'casino' },
    { id: 'roulette', name: 'Roulette', tag: 'Single zero', cat: 'casino' },
    { id: 'coinflip', name: 'Coin Flip', tag: 'Heads or tails', cat: 'casino' },
    { id: 'hilo', name: 'Hi-Lo', tag: 'Higher or lower', cat: 'casino' },
    { id: 'blackjack', name: 'Blackjack', tag: 'Beat the dealer', cat: 'casino' },
    { id: 'keno', name: 'Keno', tag: 'Pick your numbers', cat: 'casino' },
    { id: 'fortune', name: 'Lucky Wheel', tag: 'Spin to win', cat: 'originals' },
  ];
  const DAILY_AMOUNT = 500;
  const DAY_MS = 24 * 3600 * 1000;
  const GAMES = GAME_LIST.map((g) => g.id);
  const NAME = {};
  GAME_LIST.forEach((g) => { NAME[g.id] = g.name; });
  const PAGES = ['home', 'games', 'withdraw', 'gift', 'vip', 'settings'].concat(GAMES);
  const CONCURRENT = { plinko: true };   // rapid-fire games: overlapping rounds allowed
  const DEFAULT_ACCENT = '#00e701';
  const IDLE_LABEL = { coinflip: 'Flip', roulette: 'Spin', slots: 'Spin', blackjack: 'Deal', keno: 'Draw', fortune: 'Spin' };

  const fmt = (n) => Math.round(n).toLocaleString('en-US');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const F = () => window.Prefs.factor();
  const rankLabel = (r) => ({ 1: 'A', 11: 'J', 12: 'Q', 13: 'K' }[r] || String(r));
  const isRedSuit = (s) => s === 'heart' || s === 'diamond';

  // ---------- storage (every access guarded) ----------
  const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* in-memory only */ } };

  // ---------- presentation helpers ----------
  function countTo(el, to) {
    const from = Number(el.dataset.v !== undefined ? el.dataset.v : to);
    el.dataset.v = String(to);
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / 400);
      el.textContent = fmt(from + (to - from) * p);
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function popup(text, kind) {
    const p = document.createElement('div');
    p.className = 'pop ' + kind;
    p.textContent = text;
    document.body.appendChild(p);
    setTimeout(() => p.remove(), 1200);
  }

  let toastTimer = null;
  function toast(msg) {
    if (Native.isNative) { Native.send('toast', { message: msg }); return; }
    let t = $('toast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'toast';
      t.className = 'toast';
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 2000);
  }

  function confetti() {
    const c = $('fx');
    const ctx = c.getContext('2d');
    c.width = innerWidth;
    c.height = innerHeight;
    const colors = [getComputedStyle(document.documentElement).getPropertyValue('--accent').trim(), '#ffc83d', '#ff4d5e', '#e8eff4'];
    const ps = Array.from({ length: 120 }, () => ({
      x: innerWidth / 2, y: innerHeight / 3,
      vx: (Math.random() - 0.5) * 12, vy: -Math.random() * 12 - 4,
      c: colors[(Math.random() * colors.length) | 0],
    }));
    let frames = 0;
    const step = () => {
      ctx.clearRect(0, 0, c.width, c.height);
      ps.forEach((p) => {
        p.vy += 0.35; p.x += p.vx; p.y += p.vy;
        ctx.fillStyle = p.c;
        ctx.fillRect(p.x, p.y, 6, 9);
      });
      frames++;
      if (frames < 150) requestAnimationFrame(step);
      else ctx.clearRect(0, 0, c.width, c.height);
    };
    requestAnimationFrame(step);
  }

  const hapticsOn = () => lsGet('ls.haptics', 'on') !== 'off';
  const haptic = (style) => { if (hapticsOn()) Native.send('haptic', { style: style }); };

  function setHudBet(v) {
    const n = Math.max(0, Number(v) || 0);
    $('hudBet').textContent = fmt(n);
    Native.send('hud', { bet: n });
  }

  function applyAccent(hex) {
    if (!/^#[0-9a-f]{6}$/i.test(hex)) return;
    document.documentElement.style.setProperty('--accent', hex);
  }

  // Single-choice segmented buttons: marks the clicked one with .on.
  function bindSeg(container, onChange) {
    container.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b || b.disabled || !container.contains(b)) return;
      container.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
      if (onChange) onChange(b);
    });
  }
  const chosen = (container, attr) => container.querySelector('button.on').dataset[attr];

  // ---------- HUD / VIP ----------
  function renderVip() {
    const p = Wallet.progress();
    const s = Wallet.get();
    $('vip-level').textContent = 'Level ' + p.level;
    $('vip-bar').style.width = (p.pct * 100).toFixed(1) + '%';
    $('vip-next').textContent = fmt(s.wagered) + ' wagered · next level at ' + fmt(p.next);
    $('vip-max').textContent = fmt(Wallet.maxBet());
    $('vip-boost').textContent = '+' + Math.round((Wallet.boost() - 1) * 100) + '%';
    $('vip-wagered').textContent = fmt(s.wagered);
    $('vip-wins').textContent = fmt(s.wins);
    $('vip-plays').textContent = fmt(s.plays);
  }

  function refreshHud() {
    countTo($('balance'), Wallet.balance());
    $('level').textContent = Wallet.level();
    $('levelBar').style.strokeDashoffset = (100.53 * (1 - Wallet.progress().pct)).toFixed(2);
    renderVip();
  }

  // ---------- game tiles + recent wins ----------
  function tileHtml(g) {
    return '<button class="tile-card" data-go="' + g.id + '" data-cat="' + g.cat + '">' +
      '<span class="art art-' + g.id + '" data-art="' + g.id + '"></span>' +
      '<span class="tc-label"><b>' + g.name + '</b><small>' + g.tag + '</small></span></button>';
  }

  function buildTiles() {
    $('gameGrid').innerHTML = GAME_LIST.map(tileHtml).join('');
    ['originals', 'casino'].forEach((c) => {
      $(c + 'Row').innerHTML = GAME_LIST.filter((g) => g.cat === c).map(tileHtml).join('');
    });
    Icons.inject(document);
  }

  function filterGames(cat) {
    document.querySelectorAll('#gameGrid .tile-card').forEach((t) => { t.hidden = cat !== 'all' && t.dataset.cat !== cat; });
  }

  // Wins for the Home page.
  function buildWins() {
    const names = ['Mara', 'Viktor', 'Lena', 'Jonas', 'Kai', 'Sofia', 'Dmitri', 'Nia', 'Theo', 'Yuki'];
    const rows = [];
    for (let i = 0; i < 5; i++) {
      const n = names[(Math.random() * names.length) | 0];
      const g = GAME_LIST[(Math.random() * GAME_LIST.length) | 0];
      const m = (1.5 + Math.random() * 30).toFixed(2);
      const w = fmt(10 * (1 + Math.random() * 600));
      rows.push('<div class="win-row"><span class="wa art-' + g.id + '" data-art="' + g.id + '"></span>' +
        '<div class="wt"><b>' + n + '</b><small>' + g.name + ' &middot; ' + m + 'x</small></div>' +
        '<span class="amt">+' + w + '</span></div>');
    }
    $('winsList').innerHTML = rows.join('');
    Icons.inject($('winsList'));
  }

  // ---------- promo carousel + daily reward ----------
  const PROMOS = [
    { cls: 'pr-daily', art: 'coinflip', tag: 'Daily reward', title: 'Free credits', daily: true },
    { cls: 'pr-plinko', art: 'plinko', tag: 'Featured', title: 'Plinko', text: 'Drop as many balls as you like. Edge slots pay up to 10x.', cta: 'Play now', go: 'plinko' },
    { cls: 'pr-roulette', art: 'roulette', tag: 'Table', title: 'Roulette', text: 'Single zero wheel with seven ways to bet.', cta: 'Take a seat', go: 'roulette' },
    { cls: 'pr-slots', art: 'slots', tag: 'Reels', title: 'Slots', text: 'Line up three sevens for 100x.', cta: 'Spin', go: 'slots' },
  ];

  function dailyLeft() {
    const last = Number(lsGet('ls.daily', '0')) || 0;
    return Math.max(0, last + DAY_MS - Date.now());
  }

  function dailyLabel() {
    const left = dailyLeft();
    if (left <= 0) return 'Claim ' + DAILY_AMOUNT;
    const t = Math.ceil(left / 60000), h = Math.floor(t / 60), m = t % 60;
    return 'Next in ' + (h > 0 ? h + 'h ' : '') + m + 'm';
  }

  function renderDaily() {
    const btn = document.querySelector('[data-act="daily"]');
    if (!btn) return;
    btn.textContent = dailyLabel();
    btn.classList.toggle('off', dailyLeft() > 0);
    const p = document.querySelector('.pr-daily .pt p');
    if (p) p.textContent = dailyLeft() > 0 ? 'Come back tomorrow for more.' : 'Your ' + DAILY_AMOUNT + ' credits are ready. Free, once a day.';
  }

  function claimDaily() {
    if (dailyLeft() > 0) { toast('Already claimed today'); return; }
    lsSet('ls.daily', String(Date.now()));
    Wallet.grant(DAILY_AMOUNT);
    popup('+' + DAILY_AMOUNT, 'gold');
    haptic('success');
    renderDaily();
  }

  function buildPromos() {
    $('promos').innerHTML = PROMOS.map((p) =>
      '<div class="promo ' + p.cls + '"' + (p.go ? ' data-go="' + p.go + '" role="button"' : '') + '>' +
      '<div class="pt"><span class="pk">' + p.tag + '</span><h2>' + p.title + '</h2><p>' + (p.text || '') + '</p>' +
      (p.daily ? '<button type="button" class="pbtn" data-act="daily"></button>' : '<span class="pbtn">' + p.cta + '</span>') +
      '</div><span class="pa" data-art="' + p.art + '"></span></div>').join('');
    $('promoDots').innerHTML = PROMOS.map(() => '<i></i>').join('');
    Icons.inject($('promos'));
    renderDaily();

    const box = $('promos');
    const dots = $('promoDots').children;
    let idx = 0, held = false;
    const mark = () => {
      idx = clamp(Math.round(box.scrollLeft / Math.max(1, box.clientWidth)), 0, PROMOS.length - 1);
      [...dots].forEach((d, i) => d.classList.toggle('on', i === idx));
    };
    box.addEventListener('scroll', mark, { passive: true });
    ['touchstart', 'pointerdown'].forEach((t) => box.addEventListener(t, () => { held = true; }, { passive: true }));
    ['touchend', 'pointerup', 'pointercancel'].forEach((t) => box.addEventListener(t, () => { held = false; }, { passive: true }));
    mark();
    setInterval(() => {
      if (held || currentPage() !== 'home' || document.hidden || !box.clientWidth) return;
      box.scrollTo({ left: ((idx + 1) % PROMOS.length) * box.clientWidth, behavior: 'smooth' });
    }, 5500);
    setInterval(renderDaily, 30000);
  }

  // ---------- coin market ----------
  function buildMarket() {
    const N = 60;
    // Range, volatility and a forced price can be changed from the admin panel in Settings.
    const cfg = () => {
      const min = Number(lsGet('ls.mkMin', '0.001')) || 0.001;
      const max = Math.max(min * 1.01, Number(lsGet('ls.mkMax', '1')) || 1);
      return { min: min, max: max, vol: Math.max(0.0001, Number(lsGet('ls.mkVol', '1')) || 1) };
    };
    let lastForce = (lsGet('ls.mkSet', '') || '|').split('|')[1];
    // Small ticks most seconds, with occasional shocks so the tape jumps like a real market.
    const step = (p) => {
      const c = cfg();
      const force = (lsGet('ls.mkSet', '') || '|').split('|');
      if (force[1] && force[1] !== lastForce) { lastForce = force[1]; return clamp(Number(force[0]) || p, c.min, c.max); }
      const noise = (Math.random() - 0.5) * p * 0.02 * c.vol;
      const drift = p * 0.0008;
      const shock = Math.random() < Math.min(1, 0.05 * c.vol)
        ? (Math.random() < 0.55 ? 1 : -1) * p * (0.10 + Math.random() * 0.40) * c.vol
        : 0;
      return clamp(p + noise + drift + shock, c.min, c.max);
    };
    const pts = [clamp(Number(lsGet('ls.px', '0')) || cfg().min, cfg().min, cfg().max)];
    while (pts.length < N) pts.push(step(pts[pts.length - 1]));
    const open = pts[0];
    const draw = () => {
      const hi = Math.max(...pts), lo = Math.min(...pts), span = Math.max(hi - lo, 0.00002);
      const dp = (v) => v.toFixed(v < 0.01 ? 5 : 3);
      const xy = pts.map((v, i) => (i / (N - 1) * 300).toFixed(1) + ' ' + (82 - (v - lo) / span * 74).toFixed(1));
      const line = 'M' + xy.join(' L');
      const last = pts[N - 1], up = last >= open;
      const paint = (prefix, box) => {
        const q = (id) => $(prefix + id);
        q('Line').setAttribute('d', line);
        q('Area').setAttribute('d', line + ' L300 90 L0 90Z');
        $(box).classList.toggle('down', !up);
        q('Price').textContent = '€' + dp(last);
        q('Chg').textContent = (up ? '+' : '') + ((last / open - 1) * 100).toFixed(2) + '%';
        q('Hi').textContent = 'High ' + dp(hi);
        q('Lo').textContent = 'Low ' + dp(lo);
      };
      paint('mk', 'market');
      paint('wdMk', 'wdMarket');
      lsSet('ls.px', String(last));
    };
    draw();
    setInterval(() => {
      if (document.hidden || (currentPage() !== 'home' && currentPage() !== 'withdraw')) return;
      pts.push(step(pts[pts.length - 1]));
      pts.shift();
      draw();
    }, 1000);
  }

  // ---------- withdraw (simulated: the button never pays) ----------
  const WEEK_MS = 7 * 24 * 3600 * 1000;

  function renderWithdraw() {
    const px = Number(lsGet('ls.px', '0.001')) || 0.001;
    const coins = Wallet.balance();
    $('wdCoins').textContent = fmt(coins);
    $('wdValue').textContent = '\u20AC' + (coins * px).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    $('wdSub').textContent = fmt(coins) + ' coins \u00D7 \u20AC' + px.toFixed(px < 0.01 ? 5 : 3) + ' crypto LUCKY COIN market price';
    let start = Number(lsGet('ls.wdStart', '0'));
    if (!start) { start = Date.now(); lsSet('ls.wdStart', String(start)); }
    const left = start + WEEK_MS - Date.now();
    const btn = $('wdBtn');
    btn.disabled = left > 0;
    btn.textContent = left > 0
      ? 'Available in ' + Math.floor(left / 86400000) + 'd ' + Math.floor(left % 86400000 / 3600000) + 'h'
      : 'Withdraw';
  }

  // ---------- fake gift cards (original designs, fictional brands, clearly marked fake) ----------
  // Card size matches a real plastic card (85.6 x 54 mm, ratio 1.586). All brands are invented.
  const GIFTS = [
    { id: 'shop', name: 'Rivermart', face: 10, price: 250, c1: '#ffb347', c2: '#c2410c', glyph: 'bag' },
    { id: 'console', name: 'Nexbox', face: 25, price: 600, c1: '#34d17a', c2: '#064e3b', glyph: 'pad' },
    { id: 'burger', name: 'Burger Nova', face: 15, price: 400, c1: '#ff5a5f', c2: '#9b1c2e', glyph: 'burger' },
    { id: 'stream', name: 'Streamly', face: 20, price: 500, c1: '#8b6bff', c2: '#2a1a8a', glyph: 'play' },
    { id: 'music', name: 'Tunebox', face: 50, price: 1200, c1: '#2bc4f0', c2: '#0b3d75', glyph: 'note' },
    { id: 'coffee', name: 'Sip & Co', face: 10, price: 250, c1: '#c08a5a', c2: '#3d2314', glyph: 'cup' },
    { id: 'apps', name: 'Pixelstore', face: 30, price: 800, c1: '#2a2f45', c2: '#0a0c18', glyph: 'gem' },
    { id: 'travel', name: 'Wanderly', face: 100, price: 3000, c1: '#f7c948', c2: '#8a4b08', glyph: 'plane' },
  ];
  const GLYPHS = {
    bag: '<path d="M-9-4h18l-2 15h-14z" fill="#fff"/><path d="M-4-4v-3a4 4 0 0 1 8 0v3" stroke="#fff" stroke-width="2.4" fill="none"/>',
    pad: '<path d="M-11 2a6 6 0 0 1 6-7h10a6 6 0 0 1 6 7l-2 6a3 3 0 0 1-5 0l-1-2h-6l-1 2a3 3 0 0 1-5 0z" fill="#fff"/><circle cx="-5" cy="0" r="1.8" fill="#0003"/><circle cx="6" cy="1" r="1.8" fill="#0003"/>',
    burger: '<path d="M-11-1a11 8 0 0 1 22 0z" fill="#fff"/><rect x="-11" y="1" width="22" height="3" rx="1.5" fill="#fff" opacity=".7"/><path d="M-11 6h22a0 0 0 0 1 0 0 5 4 0 0 1-5 4h-12a5 4 0 0 1-5-4z" fill="#fff"/>',
    play: '<rect x="-12" y="-8" width="24" height="16" rx="5" fill="#fff"/><path d="M-3-4l7 4-7 4z" fill="#0004"/>',
    note: '<path d="M-3-9l10-3v14" stroke="#fff" stroke-width="2.6" fill="none"/><circle cx="-5" cy="6" r="4" fill="#fff"/><circle cx="5" cy="3" r="4" fill="#fff"/>',
    cup: '<path d="M-9-4h16l-2 13h-12z" fill="#fff"/><path d="M7-1h3a3 3 0 0 1 0 7h-4" stroke="#fff" stroke-width="2" fill="none"/><path d="M-5-8q2-3 0-5M0-8q2-3 0-5" stroke="#fff" stroke-width="1.4" fill="none" stroke-linecap="round"/>',
    gem: '<path d="M-10-3l5-6h10l5 6-10 13z" fill="#fff"/><path d="M-10-3h20M-3-3l3 13 3-13" stroke="#0003" stroke-width="1" fill="none"/>',
    plane: '<path d="M-12 4l24-11-4 14-8-3-3 6-2-7z" fill="#fff"/>',
  };
  let gcUid = 0;
  function giftSvg(g) {
    const u = 'gc' + (++gcUid);
    // Deterministic pseudo barcode so each card keeps the same bars.
    let seed = g.price * 7 + g.face, bars = '';
    for (let x = 206, i = 0; x < 300; i++) {
      seed = (seed * 9301 + 49297) % 233280;
      const w = 1 + (seed % 3);
      if (i % 2 === 0) bars += '<rect x="' + x + '" y="124" width="' + w + '" height="38" fill="#111"/>';
      x += w + 1;
    }
    const F = 'font-family="-apple-system,Helvetica,Arial,sans-serif"';
    return '<svg viewBox="0 0 320 202" aria-hidden="true"><defs>' +
      '<linearGradient id="' + u + 'a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + g.c1 + '"/><stop offset="1" stop-color="' + g.c2 + '"/></linearGradient>' +
      '<linearGradient id="' + u + 'b" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
      '<clipPath id="' + u + 'c"><rect width="320" height="202" rx="16"/></clipPath></defs>' +
      '<g clip-path="url(#' + u + 'c)">' +
      '<rect width="320" height="202" fill="url(#' + u + 'a)"/>' +
      '<circle cx="290" cy="30" r="110" fill="#fff" opacity=".08"/><circle cx="250" cy="170" r="80" fill="#fff" opacity=".07"/>' +
      '<path d="M-20 140L120-20h40L20 140z" fill="#fff" opacity=".07"/>' +
      '<path d="M0 0h320v202H0z" fill="none" stroke="#fff" stroke-opacity=".18" stroke-width="2"/>' +
      '<g transform="translate(36 40) scale(1.35)">' + GLYPHS[g.glyph] + '</g>' +
      '<text x="66" y="48" ' + F + ' font-weight="800" font-size="22" fill="#fff" letter-spacing="-.3">' + g.name + '</text>' +
      '<text x="24" y="98" ' + F + ' font-weight="700" font-size="11" fill="#fff" opacity=".8" letter-spacing="2">GIFT CARD</text>' +
      '<text x="24" y="150" ' + F + ' font-weight="800" font-size="46" fill="#fff" letter-spacing="-1.5">' + g.face + '</text>' +
      '<text x="24" y="166" ' + F + ' font-weight="600" font-size="11" fill="#fff" opacity=".85">credits</text>' +
      '<rect x="200" y="118" width="106" height="50" rx="6" fill="#fff"/>' + bars +
      '<rect x="0" y="0" width="320" height="202" fill="url(#' + u + 'b)" transform="skewX(-20) translate(40 0)" opacity=".6"/></g></svg>';
  }

  function randomCode() {
    const abc = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
    const part = () => Array.from({ length: 4 }, () => abc[(Math.random() * abc.length) | 0]).join('');
    return 'FAKE-' + part() + '-' + part() + '-' + part();
  }

  function buildGifts() {
    $('giftGrid').innerHTML = GIFTS.map((g) =>
      '<button class="gc" data-gift="' + g.id + '">' + giftSvg(g) + '<span class="gc-price"><span class="bcoin" data-icon="coin"></span>' + fmt(g.price) + '</span></button>').join('');
    Icons.inject($('giftGrid'));
    $('giftGrid').addEventListener('click', (e) => {
      const b = e.target.closest('[data-gift]');
      if (!b) return;
      const g = GIFTS.find((x) => x.id === b.dataset.gift);
      if (!Wallet.spend(g.price)) { toast('Not enough coins'); return; }
      lsSet('ls.gift', JSON.stringify({ id: g.id, code: randomCode() }));
      haptic('success');
      navigate('gift');
    });
  }

  function renderGift() {
    let last = null;
    try { last = JSON.parse(lsGet('ls.gift', 'null')); } catch (_) { /* ignore */ }
    const g = last && GIFTS.find((x) => x.id === last.id);
    $('giftCard').innerHTML = g ? giftSvg(g) : '';
    $('giftCode').textContent = g ? last.code : 'No card yet';
  }

  // ---------- bets ----------
  const bets = {};

  function mountBet(g) {
    const slot = document.querySelector('[data-bet="' + g + '"]');
    slot.appendChild($('betTpl').content.cloneNode(true));
    const input = slot.querySelector('.bet-input');
    input.value = '10';
    input.addEventListener('input', () => setHudBet(input.value));
    slot.querySelectorAll('[data-q]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cap = Math.max(0, Math.min(Wallet.balance(), Wallet.maxBet()));
        const cur = Math.floor(Number(input.value) || 0);
        const q = btn.dataset.q;
        const v = q === 'min' ? Wallet.MIN_BET : q === 'half' ? Math.floor(cur / 2) : cap;
        input.value = String(Math.min(v, cap));
        setHudBet(input.value);
      });
    });
    bets[g] = { input: input, value: () => Math.floor(Number(input.value)) };
  }

  function lockControls(g, on) {
    const root = '[data-page="' + g + '"] ';
    document.querySelectorAll(root + 'input, ' + root + 'select, ' + root + 'button[data-q], ' + root + '.seg button, ' + root + '.rl-bets button')
      .forEach((el) => { el.disabled = on; });
  }

  // ---------- bet confirmation (native popup in the app, window.confirm in a browser) ----------
  const pendingBets = {};
  window.__resolveBet = (id, ok) => {
    const resolve = pendingBets[id];
    if (resolve) { delete pendingBets[id]; resolve(!!ok); }
  };

  function askBet(g, bet) {
    if (lsGet('ls.confirmBets', 'off') !== 'on') return Promise.resolve(true);
    if (Native.isNative) {
      return new Promise((resolve) => {
        const id = 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
        pendingBets[id] = resolve;
        Native.send('confirmBet', { id: id, game: NAME[g], amount: bet });
      });
    }
    return Promise.resolve(window.confirm('Bet ' + fmt(bet) + ' credits on ' + NAME[g] + '?'));
  }

  // ---------- per-game UI adapters ----------
  const UI = {
    chicken: {
      action: $('ch-btn'),
      setMult(m) { $('ch-mult').textContent = m.toFixed(2) + 'x'; },
      moveChicken(p) { $('ch-chicken').style.left = (clamp(p, 0, 0.92) * 86) + '%'; },
      setChickenState(s) { $('ch-road').dataset.state = s; },
    },

    plinko: {
      action: $('pl-btn'),
      rows() { return Number($('pl-rows').value); },
      buildPlinko(rows, table) {
        this._rows = rows;
        const board = $('pl-board');
        board.innerHTML = '';
        const step = 100 / (rows + 1);
        for (let r = 0; r < rows; r++) {
          for (let j = 0; j <= r + 1; j++) {
            const peg = document.createElement('i');
            peg.className = 'peg';
            peg.style.left = (50 + (j - (r + 1) / 2) * step) + '%';
            peg.style.top = ((r + 1) / (rows + 1) * 100) + '%';
            board.appendChild(peg);
          }
        }
        const wrap = $('pl-buckets');
        wrap.innerHTML = '';
        table.forEach((m) => {
          const b = document.createElement('div');
          b.className = 'bucket ' + (m >= 1 ? 'good' : 'bad');
          b.textContent = m + 'x';
          wrap.appendChild(b);
        });
      },
      dropBall() {
        const ball = document.createElement('div');
        ball.className = 'ball';
        ball.style.left = '50%';
        ball.style.top = '0%';
        $('pl-board').appendChild(ball);
        void ball.offsetWidth;
        return ball;
      },
      moveBall(ball, r, x, rows) {
        ball.style.left = x + '%';
        ball.style.top = ((r + 0.5) / (rows + 1) * 100) + '%';
      },
      removeBall(ball, delay) { setTimeout(() => ball.remove(), delay * F()); },
      highlight(k, rows) {
        if (rows !== this._rows) return;
        const b = $('pl-buckets').children[k];
        if (!b) return;
        b.classList.add('hit');
        setTimeout(() => b.classList.remove('hit'), 600 * F());
      },
    },

    mines: {
      action: $('mn-btn'),
      mines() { return Number($('mn-count').value); },
      buildGrid() {
        const g = $('mn-grid');
        g.innerHTML = '';
        for (let i = 0; i < 25; i++) {
          const t = document.createElement('button');
          t.type = 'button';
          t.className = 'tile';
          g.appendChild(t);
        }
      },
      tile(i) { return $('mn-grid').children[i]; },
      lockGrid() { [...$('mn-grid').children].forEach((t) => { t.onclick = null; }); },
      markSafe(i) { const t = this.tile(i); t.innerHTML = Icons.tile.gem; t.classList.add('safe'); },
      markMine(i) { const t = this.tile(i); t.innerHTML = Icons.tile.bomb; t.classList.add('mine'); },
      revealMines(set) {
        set.forEach((i) => {
          const t = this.tile(i);
          if (!t.classList.contains('safe') && !t.classList.contains('mine')) {
            t.innerHTML = Icons.tile.bomb;
            t.classList.add('mine');
          }
        });
      },
      setMult(m) { $('mn-mult').textContent = m.toFixed(2) + 'x'; },
      setLeft(mines, safe) { $('mn-left').textContent = mines + ' mines · ' + safe + ' safe tiles left'; },
    },

    dice: {
      action: $('dc-btn'),
      target() { return Number($('dc-target').value); },
      isUnder() { return chosen($('dc-mode'), 'mode') === 'under'; },
      showRoll(v, win) {
        const el = $('dc-roll');
        el.textContent = v.toFixed(2);
        el.className = 'roll' + (win === undefined ? '' : win ? ' win' : ' loss');
      },
    },

    limbo: {
      action: $('lb-btn'),
      target() { return clamp(Number($('lb-target').value) || 2, 1.1, 100); },
      setLimbo(v, win) {
        const el = $('lb-display');
        el.textContent = v.toFixed(2) + 'x';
        el.style.color = win === undefined ? '' : win ? 'var(--accent)' : 'var(--loss)';
        $('lb-rocket').style.bottom = clamp(4 + Math.log(v) * 22, 4, 62) + '%';
      },
    },

    coinflip: {
      action: $('cf-btn'),
      _deg: 0,
      pick() { return chosen($('cf-pick'), 'pick'); },
      flip(side) {
        const want = side === 'tails' ? 180 : 0;
        const delta = ((want - (this._deg % 360)) % 360 + 360) % 360;
        this._deg += 1080 + delta;
        const coin = $('cf-coin');
        coin.style.transitionDuration = (1.2 * F()) + 's';
        coin.style.transform = 'rotateY(' + this._deg + 'deg)';
      },
    },

    roulette: {
      action: $('rl-btn'),
      _deg: 0,
      pick() { return chosen($('rl-bets'), 'rl'); },
      spin(idx) {
        const step = 360 / Games.wheel.order.length;
        const want = (((-(idx + 0.5) * step) % 360) + 360) % 360;
        const delta = (((want - (this._deg % 360)) % 360) + 360) % 360;
        this._deg += 360 * 5 + delta;
        const w = $('rl-wheel');
        w.style.transitionDuration = (3.2 * F()) + 's';
        w.style.transform = 'rotate(' + this._deg + 'deg)';
      },
      setResult(n, color) {
        const el = $('rl-result');
        el.textContent = n === null ? '--' : n;
        el.className = 'rl-result' + (color ? ' ' + color : '');
      },
    },

    slots: {
      action: $('sl-btn'),
      reelShow(i, sym) { $('sl-r' + i).innerHTML = Icons.sym[sym]; },
      reelSpin(i, on) { $('sl-r' + i).classList.toggle('spin', on); },
      reelHit(i) { $('sl-r' + i).classList.add('hit'); },
      reelReset() { for (let i = 0; i < 3; i++) $('sl-r' + i).classList.remove('hit'); },
    },

    hilo: {
      action: $('hl-btn'),
      fn: null,
      setCard(rank, suit) {
        const el = $('hl-card');
        el.className = 'card-face' + (isRedSuit(suit) ? ' red' : '');
        el.innerHTML = '<span class="rk">' + rankLabel(rank) + '</span><span class="su">' + Icons.suit[suit] + '</span>';
      },
      clearHist() { $('hl-hist').innerHTML = ''; },
      pushHist(rank, suit) {
        const s = document.createElement('span');
        if (isRedSuit(suit)) s.className = 'red';
        s.innerHTML = rankLabel(rank) + Icons.suit[suit];
        const h = $('hl-hist');
        h.appendChild(s);
        while (h.children.length > 8) h.removeChild(h.firstChild);
      },
      setMult(m) { $('hl-mult').textContent = m.toFixed(2) + 'x'; },
      setOdds(hi, lo) {
        $('hl-hi-m').textContent = hi.toFixed(2) + 'x';
        $('hl-lo-m').textContent = lo.toFixed(2) + 'x';
      },
      onGuess(fn) { this.fn = fn; },
      enableGuess(on) {
        $('hl-hi').disabled = !on;
        $('hl-lo').disabled = !on;
        if (!on) this.fn = null;
      },
    },

    blackjack: {
      action: $('bj-btn'),
      fn: null,
      render(P, D, hide, pt, dt, msg) {
        const card = (c, back) => back ? '<span class="pc back"></span>' :
          '<span class="pc' + (isRedSuit(c.s) ? ' red' : '') + '"><b>' + rankLabel(c.r) + '</b>' + Icons.suit[c.s] + '</span>';
        $('bj-player').innerHTML = P.map((c) => card(c)).join('');
        $('bj-dealer').innerHTML = D.map((c, i) => card(c, hide && i === 1)).join('');
        $('bj-pt').textContent = pt;
        $('bj-dt').textContent = dt === null ? '' : dt;
        $('bj-msg').textContent = msg || '';
      },
      onAct(fn) { this.fn = fn; },
      enableAct(on) {
        $('bj-hit').disabled = !on;
        $('bj-stand').disabled = !on;
        if (!on) this.fn = null;
      },
    },

    keno: {
      action: $('kn-btn'),
      sel: new Set(),
      busy: false,
      precheck() { return this.sel.size ? '' : 'Pick at least one number'; },
      picks() { return [...this.sel].sort((a, b) => a - b); },
      setBusy(on) { this.busy = on; },
      reset() { [...$('kn-grid').children].forEach((b) => b.classList.remove('drawn', 'hit')); },
      reveal(n, hit, hits) {
        $('kn-grid').children[n - 1].classList.add(hit ? 'hit' : 'drawn');
        this.renderPay(hits);
      },
      renderPay(hits) {
        const k = this.sel.size;
        $('kn-info').textContent = k ? k + ' picked' + (hits === undefined ? '' : ' · ' + hits + ' hit') : 'Pick 1 to 10 numbers';
        const t = k ? Games.kenoPay(k) : [];
        $('kn-pay').innerHTML = t.map((m, h) => m > 0 ? '<span' + (h === hits ? ' class="on"' : '') + '>' + h + ' = ' + m + 'x</span>' : '').join('');
      },
    },

    fortune: {
      action: $('fw-btn'),
      _deg: 0,
      risk() { return chosen($('fw-risk'), 'risk'); },
      build() {
        const segs = Games.wheelSegs[this.risk()];
        const n = segs.length, step = (2 * Math.PI) / n, cx = 100, cy = 100, R = 96;
        const pt = (r, a) => (cx + r * Math.cos(a)).toFixed(2) + ' ' + (cy + r * Math.sin(a)).toFixed(2);
        const col = (m) => m === 0 ? '#27394a' : m < 1 ? '#7a5a2a' : m < 2 ? '#2e6fb5' : m < 4 ? '#1fa85a' : '#e0a21a';
        let svg = '<g>';
        segs.forEach((m, i) => {
          const a0 = i * step - Math.PI / 2, a1 = (i + 1) * step - Math.PI / 2;
          svg += '<path d="M100 100 L' + pt(R, a0) + ' A' + R + ' ' + R + ' 0 0 1 ' + pt(R, a1) + 'Z" fill="' + col(m) + '" stroke="#0b1720" stroke-width="1.2"/>' +
            '<text x="100" y="34" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="800" font-size="15" fill="#fff" transform="rotate(' + ((i + 0.5) * 360 / n).toFixed(1) + ' 100 100)">' + (m === 0 ? '0' : m + 'x') + '</text>';
        });
        svg += '<circle cx="100" cy="100" r="96" fill="none" stroke="#ffe27a" stroke-width="3"/><circle cx="100" cy="100" r="16" fill="#12222d" stroke="#ffe27a" stroke-width="3"/></g>';
        $('fw-wheel').innerHTML = svg;
      },
      spin(idx) {
        const n = Games.wheelSegs[this.risk()].length, seg = 360 / n;
        const want = 360 - (idx * seg + seg / 2);
        const delta = (((want - (this._deg % 360)) % 360) + 360) % 360;
        this._deg += 1440 + delta;
        const w = $('fw-wheel');
        w.style.transitionDuration = (4 * F()) + 's';
        w.style.transform = 'rotate(' + this._deg + 'deg)';
        $('fw-result').textContent = '\u00A0';
        setTimeout(() => { $("fw-result").textContent = Games.wheelSegs[this.risk()][idx] + "x"; }, 3900 * F());
      },
    },
  };

  // Label shown on each game's main button when no round is running.
  GAMES.forEach((g) => {
    UI[g].idle = function () {
      this.action.textContent = IDLE_LABEL[g] || 'Bet';
      this.action.disabled = false;
    };
  });

  // ---------- round flow ----------
  const running = new Set();

  function showResult(g, res, mult) {
    const quiet = !!CONCURRENT[g];
    if (res.win) {
      if (!quiet || mult >= 5) popup(mult >= 5 ? 'Cashed out' : 'Win', 'win');
      if (mult >= 5) confetti();
      haptic('success');
    } else if (res.payout > 0) {
      if (!quiet) popup('Partial', 'gold');
      haptic('light');
    } else {
      if (!quiet) popup('Busted', 'loss');
      haptic('error');
    }
  }

  async function play(g) {
    const concurrent = !!CONCURRENT[g];
    if (!concurrent && running.has(g)) { toast('Finish the current round first'); return; }
    const pre = UI[g].precheck && UI[g].precheck();
    if (pre) { toast(pre); return; }
    const bet = bets[g].value();
    const err = Wallet.check(bet);
    if (err) { toast(err); haptic('error'); return; }

    if (!(await askBet(g, bet))) return;
    if (!concurrent && running.has(g)) return;
    const err2 = Wallet.check(bet);
    if (err2) { toast(err2); return; }

    const ui = UI[g];
    const levelBefore = Wallet.level();
    running.add(g);
    Wallet.place(bet);
    if (!concurrent) lockControls(g, true);

    let res = null;
    try {
      const mult = await Games[g](bet, ui);
      res = Wallet.settle(bet, mult);
      showResult(g, res, mult);
    } catch (e) {
      console.error(e);
      Wallet.refund(bet);
      toast('Round cancelled, bet refunded');
    } finally {
      running.delete(g);
      if (!concurrent) {
        lockControls(g, false);
        ui.idle();
      }
      ui.action.onclick = () => play(g);
    }
    if (res && Wallet.level() > levelBefore) popup('Level up', 'gold');
  }

  // ---------- profile + admin panel (Settings) ----------
  // The code is only a gate for a play-money toy; it is visible in this file.
  const ADMIN_CODE = 'E3mn';

  function initAdmin() {
    const num = (id) => Number($(id).value);
    const showAdmin = () => {
      const on = lsGet('ls.admin', 'off') === 'on';
      $('adminLock').hidden = on;
      $('adminPanel').hidden = !on;
    };
    const renderProfile = () => {
      $('profName').textContent = lsGet('ls.name', 'User');
      $('profSub').textContent = 'VIP level ' + Wallet.level();
    };
    const fillFields = () => {
      $('adName').value = lsGet('ls.name', 'User');
      $('adCoins').value = Wallet.balance();
      $('adLevel').value = Wallet.level();
      $('adMkMin').value = lsGet('ls.mkMin', '0.001');
      $('adMkMax').value = lsGet('ls.mkMax', '1');
      $('adMkVol').value = lsGet('ls.mkVol', '1');
    };

    $('adminUnlock').onclick = () => {
      if ($('adminCode').value === ADMIN_CODE) {
        lsSet('ls.admin', 'on');
        $('adminCode').value = '';
        showAdmin();
        fillFields();
        haptic('success');
      } else {
        toast('Wrong code');
        haptic('error');
      }
    };
    $('adminClose').onclick = () => { lsSet('ls.admin', 'off'); showAdmin(); };

    $('adNameSave').onclick = () => {
      const n = $('adName').value.trim().slice(0, 20) || 'User';
      lsSet('ls.name', n);
      renderProfile();
      toast('Name saved');
    };
    $('adCoinsSet').onclick = () => { Wallet.adminSet({ balance: num('adCoins') }); toast('Balance set'); };
    document.querySelectorAll('[data-add]').forEach((b) => {
      b.onclick = () => { Wallet.adminSet({ balance: Wallet.balance() + Number(b.dataset.add) }); $('adCoins').value = Wallet.balance(); };
    });
    $('adNoLimit').checked = lsGet('ls.noBetLimit', 'off') === 'on';
    $('adNoLimit').onchange = () => { lsSet('ls.noBetLimit', $('adNoLimit').checked ? 'on' : 'off'); Wallet.adminSet({}); };
    $('adLevelSet').onclick = () => { Wallet.adminSet({ level: num('adLevel') }); toast('VIP level set'); };

    $('adMkSave').onclick = () => {
      const min = num('adMkMin'), max = num('adMkMax'), vol = num('adMkVol');
      if (!(min > 0) || !(max > min)) { toast('Max must be above min'); return; }
      lsSet('ls.mkMin', String(min));
      lsSet('ls.mkMax', String(max));
      lsSet('ls.mkVol', String(vol > 0 ? vol : 1));
      toast('Market range saved');
    };
    $('adMkNowSet').onclick = () => {
      const v = num('adMkNow');
      if (!(v > 0)) { toast('Enter a price'); return; }
      lsSet('ls.mkSet', v + '|' + Date.now());
      toast('Price will jump on the next tick');
    };
    $('adMkReset').onclick = () => {
      ['ls.mkMin', 'ls.mkMax', 'ls.mkVol'].forEach((k) => { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } });
      fillFields();
      toast('Market defaults restored');
    };

    $('adDaily').onclick = () => { lsSet('ls.daily', '0'); renderDaily(); toast('Daily reward ready'); };
    $('adWd').onclick = () => { lsSet('ls.wdStart', String(Date.now() - WEEK_MS - 1000)); renderWithdraw(); toast('Withdraw cooldown cleared'); };

    Wallet.on(() => { renderProfile(); if (!$('adminPanel').hidden && document.activeElement !== $('adCoins')) { $('adCoins').value = Wallet.balance(); $('adLevel').value = Wallet.level(); } });
    renderProfile();
    showAdmin();
    fillFields();
  }

  function resetWallet() {
    if (running.size > 0) { toast('Finish the rounds in progress first'); return; }
    if (Native.isNative) { Native.send('confirmReset'); return; }
    if (window.confirm('Reset wallet to 1,000 credits?')) Wallet.resetNow();
  }

  // ---------- roulette wheel drawing ----------
  function buildWheel() {
    const order = Games.wheel.order;
    const n = order.length;
    const step = (2 * Math.PI) / n;
    const cx = 100, cy = 100, ro = 98, ri = 60;
    const pt = (r, a) => (cx + r * Math.cos(a)).toFixed(2) + ' ' + (cy + r * Math.sin(a)).toFixed(2);
    const fills = { red: '#e5384b', black: '#161d24', green: '#00a63e' };
    let svg = '<svg viewBox="0 0 200 200" aria-hidden="true">';
    for (let i = 0; i < n; i++) {
      const a0 = i * step - Math.PI / 2;
      const a1 = (i + 1) * step - Math.PI / 2;
      const color = Games.wheel.color(order[i]);
      svg += '<path d="M' + pt(ro, a0) + ' A' + ro + ' ' + ro + ' 0 0 1 ' + pt(ro, a1) +
        ' L' + pt(ri, a1) + ' A' + ri + ' ' + ri + ' 0 0 0 ' + pt(ri, a0) + ' Z" fill="' + fills[color] + '" stroke="#0b1720" stroke-width=".6"/>';
      const deg = ((i + 0.5) * 360) / n;
      svg += '<text x="100" y="22" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="9" fill="#fff" transform="rotate(' + deg.toFixed(2) + ' 100 100)">' + order[i] + '</text>';
    }
    svg += '<circle cx="100" cy="100" r="98" fill="none" stroke="#c9a24a" stroke-width="3"/>' +
      '<circle cx="100" cy="100" r="56" fill="#1a2f3d" stroke="#c9a24a" stroke-width="2.5"/>' +
      '<circle cx="100" cy="100" r="14" fill="#ffc83d"/></svg>';
    $('rl-wheel').innerHTML = svg;
  }

  // ---------- navigation ----------
  function currentPage() {
    const h = location.hash.slice(1);
    return PAGES.indexOf(h) >= 0 ? h : 'home';
  }

  function tabOf(p) { return GAMES.indexOf(p) >= 0 ? 'games' : p === 'gift' ? 'withdraw' : p; }

  function showPage() {
    const p = currentPage();
    document.querySelectorAll('section[data-page]').forEach((s) => { s.hidden = s.dataset.page !== p; });
    document.querySelectorAll('.dock a').forEach((a) => a.classList.toggle('on', a.dataset.go === tabOf(p)));
    window.scrollTo(0, 0);
  }

  function navigate(p) {
    if (Native.isNative) Native.send('navigate', { page: p });
    else location.hash = p;
  }

  document.addEventListener('click', (e) => {
    const act = e.target.closest('[data-act="daily"]');
    if (act) { e.preventDefault(); e.stopPropagation(); claimDaily(); return; }
    const el = e.target.closest('[data-go]');
    if (el) { e.preventDefault(); navigate(el.dataset.go); }
  });

  // ---------- anti-zoom ----------
  ['gesturestart', 'gesturechange', 'gestureend'].forEach((t) => {
    document.addEventListener(t, (e) => e.preventDefault(), { passive: false });
  });
  document.addEventListener('touchmove', (e) => {
    if (e.touches.length > 1) e.preventDefault();
  }, { passive: false });
  document.addEventListener('wheel', (e) => { if (e.ctrlKey) e.preventDefault(); }, { passive: false });

  // ---------- init ----------
  function init() {
    document.documentElement.classList.toggle('native', Native.isNative);
    buildTiles();
    buildWins();
    buildPromos();
    buildMarket();
    buildGifts();
    renderGift();
    window.addEventListener('hashchange', renderGift);
    $('wdBtn').onclick = () => { $('wdMsg').textContent = 'An error occurred. Please try again later.'; };
    Wallet.on(renderWithdraw);
    setInterval(renderWithdraw, 1000);
    renderWithdraw();
    bindSeg($('catChips'), (b) => filterGames(b.dataset.cat));

    GAMES.forEach((g) => {
      mountBet(g);
      UI[g].action.onclick = () => play(g);
    });

    // Plinko board
    UI.plinko.buildPlinko(UI.plinko.rows(), Games.tables[UI.plinko.rows()]);
    $('pl-rows').addEventListener('change', () => {
      UI.plinko.buildPlinko(UI.plinko.rows(), Games.tables[UI.plinko.rows()]);
    });

    // Mines
    UI.mines.buildGrid();
    const mineLeft = () => UI.mines.setLeft(UI.mines.mines(), 25 - UI.mines.mines());
    $('mn-count').addEventListener('change', mineLeft);
    mineLeft();

    // Dice: mode toggle, target slider and the win-zone bar
    const EDGE_PREVIEW = 0.99;
    const renderDice = () => {
      const t = UI.dice.target();
      const under = UI.dice.isUnder();
      const p = (under ? t : 100 - t) / 100;
      const fill = $('dc-fill');
      fill.style.left = under ? '0%' : t + '%';
      fill.style.width = (under ? t : 100 - t) + '%';
      $('dc-target-val').textContent = t;
      $('dc-info').textContent = 'Win chance ' + (p * 100).toFixed(0) + '% · pays ' + (EDGE_PREVIEW / p).toFixed(2) + 'x';
    };
    bindSeg($('dc-mode'), renderDice);
    $('dc-target').addEventListener('input', renderDice);
    renderDice();

    // Coin flip / roulette pickers
    bindSeg($('cf-pick'));
    bindSeg($('rl-bets'));

    // Blackjack
    $('bj-hit').onclick = () => { if (UI.blackjack.fn) UI.blackjack.fn('hit'); };
    $('bj-stand').onclick = () => { if (UI.blackjack.fn) UI.blackjack.fn('stand'); };

    // Keno
    $('kn-grid').innerHTML = Array.from({ length: 40 }, (_, i) => '<button type="button">' + (i + 1) + '</button>').join('');
    const kn = UI.keno;
    const knPaint = () => [...$('kn-grid').children].forEach((b, i) => b.classList.toggle('sel', kn.sel.has(i + 1)));
    $('kn-grid').addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b || kn.busy) return;
      const n = Number(b.textContent);
      kn.reset();
      if (kn.sel.has(n)) kn.sel.delete(n);
      else if (kn.sel.size < 10) kn.sel.add(n);
      knPaint();
      kn.renderPay();
    });
    $('kn-auto').onclick = () => {
      if (kn.busy) return;
      kn.reset();
      kn.sel.clear();
      while (kn.sel.size < 5) kn.sel.add(1 + Math.floor(Math.random() * 40));
      knPaint();
      kn.renderPay();
    };
    $('kn-clear').onclick = () => { if (kn.busy) return; kn.reset(); kn.sel.clear(); knPaint(); kn.renderPay(); };
    kn.renderPay();

    // Lucky Wheel
    UI.fortune.build();
    bindSeg($('fw-risk'), () => UI.fortune.build());

    // Roulette wheel and slot reels
    buildWheel();
    ['cherry', 'lemon', 'bell'].forEach((s, i) => UI.slots.reelShow(i, s));

    // Hi-Lo placeholder card and guess buttons
    $('hl-card').innerHTML = '<span class="rk">?</span>';
    $('hl-hi').onclick = () => { if (UI.hilo.fn) UI.hilo.fn(true); };
    $('hl-lo').onclick = () => { if (UI.hilo.fn) UI.hilo.fn(false); };

    // Settings: speed
    const renderSpeed = () => {
      const cur = Prefs.speed();
      document.querySelectorAll('#speedSeg [data-speed]').forEach((b) => b.classList.toggle('on', b.dataset.speed === cur));
    };
    $('speedSeg').addEventListener('click', (e) => {
      const b = e.target.closest('[data-speed]');
      if (!b) return;
      Prefs.setSpeed(b.dataset.speed);
      renderSpeed();
    });
    renderSpeed();

    // Settings: accent color
    const accent = lsGet('ls.accent', DEFAULT_ACCENT);
    applyAccent(accent);
    $('accentPicker').value = accent;
    $('accentPicker').addEventListener('input', (e) => {
      applyAccent(e.target.value);
      lsSet('ls.accent', e.target.value);
      Native.send('setting', { key: 'accent', value: e.target.value });
    });

    // Settings: switches (native shell mirrors them)
    const bindSwitch = (id, key, storageKey, def) => {
      const el = $(id);
      el.checked = lsGet(storageKey, def) === 'on';
      el.addEventListener('change', () => {
        lsSet(storageKey, el.checked ? 'on' : 'off');
        if (key) Native.send('setting', { key: key, value: el.checked });
      });
      if (key && Native.isNative) Native.send('setting', { key: key, value: el.checked });
    };
    bindSwitch('statusToggle', 'hideStatusBar', 'ls.hideStatusBar', 'off');
    bindSwitch('confirmToggle', 'confirmBets', 'ls.confirmBets', 'off');
    bindSwitch('hapticToggle', null, 'ls.haptics', 'on');

    // Wallet
    Wallet.on(refreshHud);
    refreshHud();
    $('resetBtn').onclick = resetWallet;
    initAdmin();

    window.addEventListener('hashchange', showPage);
    showPage();
  }

  init();
})();
