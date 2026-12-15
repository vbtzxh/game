/* Lucky Streak — UI wiring, bets, round flow, HUD, settings, navigation. */
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const PAGES = ['home', 'games', 'chicken', 'plinko', 'mines', 'dice', 'limbo', 'vip', 'settings'];
  const GAMES = ['chicken', 'plinko', 'mines', 'dice', 'limbo'];
  const CONCURRENT = { plinko: true };   // rapid-fire games: overlapping rounds allowed
  const NAME = { chicken: 'Chicken Road', plinko: 'Plinko', mines: 'Mines', dice: 'Dice', limbo: 'Limbo' };
  const DEFAULT_ACCENT = '#34d399';
  const fmt = (n) => Math.round(n).toLocaleString('en-US');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const F = () => window.Prefs.factor();

  const SVG_OPEN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">';
  const ICON = {
    gem: SVG_OPEN + '<path d="M7 4h10l4 5-9 11L3 9z"/><path d="M3 9h18M9 4l-2 5 5 11 5-11-2-5"/></svg>',
    bomb: SVG_OPEN + '<circle cx="10" cy="14" r="6"/><path d="M13.5 10.5 16 8h3V5"/></svg>',
  };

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
    const colors = [getComputedStyle(document.documentElement).getPropertyValue('--accent').trim(), '#e8c26a', '#ff5468', '#ececf1'];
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

  function setHudBet(v) { $('hudBet').textContent = fmt(Math.max(0, Number(v) || 0)); }

  // ---------- accent color ----------
  function applyAccent(hex) {
    if (!/^#[0-9a-f]{6}$/i.test(hex)) return;
    document.documentElement.style.setProperty('--accent', hex);
  }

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
    $('levelBar').style.width = (Wallet.progress().pct * 100).toFixed(1) + '%';
    renderVip();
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
    document.querySelectorAll('[data-page="' + g + '"] input, [data-page="' + g + '"] select, [data-page="' + g + '"] button[data-q]')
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
    return Promise.resolve(window.confirm('Bet ' + fmt(bet) + ' virtual credits on ' + NAME[g] + '?'));
  }

  // ---------- per-game UI adapters ----------
  const UI = {
    chicken: {
      action: $('ch-btn'),
      idle() { this.action.textContent = 'Start round'; this.action.disabled = false; },
      setMult(m) { $('ch-mult').textContent = m.toFixed(2) + 'x'; },
      moveChicken(p) { $('ch-chicken').style.left = (clamp(p, 0, 0.92) * 88) + '%'; },
      setChickenState(s) { $('ch-road').dataset.state = s; },
    },

    plinko: {
      action: $('pl-btn'),
      idle() { this.action.textContent = 'Drop ball'; this.action.disabled = false; },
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
      idle() { this.action.textContent = 'Start'; this.action.disabled = false; },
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
      markSafe(i) { const t = this.tile(i); t.innerHTML = ICON.gem; t.classList.add('safe'); },
      markMine(i) { const t = this.tile(i); t.innerHTML = ICON.bomb; t.classList.add('mine'); },
      revealMines(set) {
        set.forEach((i) => {
          const t = this.tile(i);
          if (!t.classList.contains('safe') && !t.classList.contains('mine')) {
            t.innerHTML = ICON.bomb;
            t.classList.add('mine');
          }
        });
      },
      setMult(m) { $('mn-mult').textContent = m.toFixed(2) + 'x'; },
      setLeft(mines, safe) { $('mn-left').textContent = mines + ' mines · ' + safe + ' safe tiles left'; },
    },

    dice: {
      action: $('dc-btn'),
      idle() { this.action.textContent = 'Roll'; this.action.disabled = false; },
      target() { return Number($('dc-target').value); },
      isUnder() { return $('dc-mode').value === 'under'; },
      showRoll(v, win) {
        const el = $('dc-roll');
        el.textContent = v.toFixed(2);
        el.className = 'roll' + (win === undefined ? '' : win ? ' win' : ' loss');
      },
    },

    limbo: {
      action: $('lb-btn'),
      idle() { this.action.textContent = 'Launch'; this.action.disabled = false; },
      target() { return clamp(Number($('lb-target').value) || 2, 1.1, 100); },
      setLimbo(v, win) {
        const el = $('lb-display');
        el.textContent = v.toFixed(2) + 'x';
        el.style.color = win === undefined ? '' : win ? 'var(--accent)' : 'var(--loss)';
        $('lb-rocket').style.bottom = clamp(4 + Math.log(v) * 22, 4, 85) + '%';
      },
    },
  };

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

  function resetWallet() {
    if (running.size > 0) { toast('Finish the rounds in progress first'); return; }
    if (Native.isNative) { Native.send('confirmReset'); return; }
    if (window.confirm('Reset wallet to 1,000 virtual credits?')) Wallet.resetNow();
  }

  // ---------- ticker (fictional wins) ----------
  function buildTicker() {
    const names = ['Mara', 'Viktor', 'Lena', 'Jonas', 'Kai', 'Sofia', 'Dmitri', 'Nia', 'Theo', 'Yuki'];
    const items = [];
    for (let i = 0; i < 14; i++) {
      const n = names[(Math.random() * names.length) | 0];
      const g = GAMES[(Math.random() * GAMES.length) | 0];
      const m = (1.5 + Math.random() * 40).toFixed(2);
      const w = fmt(10 * (1 + Math.random() * 900));
      items.push(n + ' · ' + NAME[g] + ' · ' + m + 'x · +' + w);
    }
    const txt = items.join('      ');
    $('ticker').textContent = txt + '      ' + txt;
  }

  // ---------- navigation ----------
  function currentPage() {
    const h = location.hash.slice(1);
    return PAGES.indexOf(h) >= 0 ? h : 'home';
  }

  function tabOf(p) { return GAMES.indexOf(p) >= 0 ? 'games' : p; }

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
    buildTicker();

    GAMES.forEach((g) => {
      mountBet(g);
      UI[g].action.onclick = () => play(g);
    });

    // Plinko board
    UI.plinko.buildPlinko(UI.plinko.rows(), window.Games.tables[UI.plinko.rows()]);
    $('pl-rows').addEventListener('change', () => {
      UI.plinko.buildPlinko(UI.plinko.rows(), window.Games.tables[UI.plinko.rows()]);
    });

    // Mines
    UI.mines.buildGrid();
    const mineLeft = () => UI.mines.setLeft(UI.mines.mines(), 25 - UI.mines.mines());
    $('mn-count').addEventListener('change', mineLeft);
    mineLeft();

    // Dice preview
    const EDGE_PREVIEW = 0.99;
    const previewDice = () => {
      const t = UI.dice.target();
      const p = (UI.dice.isUnder() ? t : 100 - t) / 100;
      $('dc-target-val').textContent = t;
      $('dc-info').textContent = 'Win chance ' + (p * 100).toFixed(0) + '% · pays ' + (EDGE_PREVIEW / p).toFixed(2) + 'x';
    };
    $('dc-target').addEventListener('input', previewDice);
    $('dc-mode').addEventListener('change', previewDice);
    previewDice();

    // Settings: speed
    const renderSpeed = () => {
      const cur = window.Prefs.speed();
      document.querySelectorAll('#speedSeg [data-speed]').forEach((b) => b.classList.toggle('on', b.dataset.speed === cur));
    };
    $('speedSeg').addEventListener('click', (e) => {
      const b = e.target.closest('[data-speed]');
      if (!b) return;
      window.Prefs.setSpeed(b.dataset.speed);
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

    window.addEventListener('hashchange', showPage);
    showPage();
  }

  init();
})();
