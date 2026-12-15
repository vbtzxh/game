/* Lucky Streak — UI wiring, bets, round flow, HUD, navigation. */
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const PAGES = ['home', 'games', 'chicken', 'plinko', 'mines', 'dice', 'limbo', 'vip', 'settings'];
  const GAMES = ['chicken', 'plinko', 'mines', 'dice', 'limbo'];
  // Games that allow overlapping rounds (spam-friendly).
  const CONCURRENT = { plinko: true };
  const GAME_LABEL = { chicken: 'CHICKEN ROAD', plinko: 'PLINKO', mines: 'MINES', dice: 'DICE', limbo: 'LIMBO' };
  const fmt = (n) => Math.round(n).toLocaleString('en-US');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const F = () => window.Prefs.factor();

  // ---------- presentation helpers ----------
  function countTo(el, to) {
    const from = Number(el.dataset.v !== undefined ? el.dataset.v : to);
    el.dataset.v = String(to);
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / 450);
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
    setTimeout(() => p.remove(), 1300);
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
    toastTimer = setTimeout(() => { t.hidden = true; }, 2200);
  }

  function confetti() {
    const c = $('fx');
    const ctx = c.getContext('2d');
    c.width = innerWidth;
    c.height = innerHeight;
    const colors = ['#00ff9c', '#ffd34d', '#ff3b5c', '#ffffff'];
    const ps = Array.from({ length: 140 }, () => ({
      x: innerWidth / 2, y: innerHeight / 3,
      vx: (Math.random() - 0.5) * 14, vy: -Math.random() * 14 - 4,
      c: colors[(Math.random() * colors.length) | 0],
    }));
    let frames = 0;
    const step = () => {
      ctx.clearRect(0, 0, c.width, c.height);
      ps.forEach((p) => {
        p.vy += 0.35; p.x += p.vx; p.y += p.vy;
        ctx.fillStyle = p.c;
        ctx.fillRect(p.x, p.y, 6, 10);
      });
      frames++;
      if (frames < 160) requestAnimationFrame(step);
      else ctx.clearRect(0, 0, c.width, c.height);
    };
    requestAnimationFrame(step);
  }

  const hapticsOn = () => {
    try { return localStorage.getItem('ls.haptics') !== 'off'; } catch (e) { return true; }
  };
  const haptic = (style) => { if (hapticsOn()) Native.send('haptic', { style: style }); };

  function setHudBet(v) { $('hudBet').textContent = fmt(Math.max(0, Number(v) || 0)); }

  // ---------- HUD / VIP ----------
  function renderVip() {
    const p = Wallet.progress();
    const s = Wallet.get();
    $('vip-level').textContent = 'LEVEL ' + p.level;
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

  // Disables inputs and quick buttons for a game while its round runs.
  function lockControls(g, on) {
    document.querySelectorAll('[data-page="' + g + '"] input, [data-page="' + g + '"] select, [data-page="' + g + '"] button[data-q]')
      .forEach((el) => { el.disabled = on; });
  }

  // ---------- per-game UI adapters ----------
  const UI = {
    chicken: {
      action: $('ch-btn'),
      idle() { this.action.textContent = 'START ROUND'; this.action.disabled = false; },
      setMult(m) { $('ch-mult').textContent = m.toFixed(2) + 'x'; },
      moveChicken(p) { $('ch-chicken').style.left = (clamp(p, 0, 0.92) * 88) + '%'; },
      setChickenState(s) { $('ch-road').dataset.state = s; },
    },

    plinko: {
      action: $('pl-btn'),
      _rows: 8,
      idle() { this.action.textContent = 'DROP BALL'; this.action.disabled = false; },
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
      // Each drop gets its own ball, so several can fall at once.
      dropBall(rows) {
        const board = $('pl-board');
        const ball = document.createElement('div');
        ball.className = 'ball';
        ball.style.left = '50%';
        ball.style.top = '0%';
        board.appendChild(ball);
        void ball.offsetWidth; // commit the start position before animating
        return ball;
      },
      moveBall(ball, r, x, rows) {
        ball.style.left = x + '%';
        ball.style.top = ((r + 0.5) / (rows + 1) * 100) + '%';
      },
      removeBall(ball, delay) {
        setTimeout(() => ball.remove(), delay * F());
      },
      highlight(k, rows) {
        if (rows !== this._rows) return; // board was rebuilt for another row count
        const b = $('pl-buckets').children[k];
        if (!b) return;
        b.classList.add('hit');
        setTimeout(() => b.classList.remove('hit'), 600 * F());
      },
    },

    mines: {
      action: $('mn-btn'),
      idle() { this.action.textContent = 'START MINES'; this.action.disabled = false; },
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
      markSafe(i) { this.tile(i).classList.add('safe'); },
      markMine(i) { this.tile(i).classList.add('mine'); },
      revealMines(set) { set.forEach((i) => this.tile(i).classList.add('mine')); },
      setMult(m) { $('mn-mult').textContent = m.toFixed(2) + 'x'; },
      setLeft(mines, safe) { $('mn-left').textContent = mines + ' MINES · ' + safe + ' SAFE TILES LEFT'; },
    },

    dice: {
      action: $('dc-btn'),
      idle() { this.action.textContent = 'ROLL'; this.action.disabled = false; },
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
      idle() { this.action.textContent = 'LAUNCH'; this.action.disabled = false; },
      target() { return clamp(Number($('lb-target').value) || 2, 1.1, 100); },
      setLimbo(v, win) {
        const el = $('lb-display');
        el.textContent = v.toFixed(2) + 'x';
        el.style.color = win === undefined ? '' : win ? 'var(--green)' : 'var(--red)';
        $('lb-rocket').style.bottom = clamp(4 + Math.log(v) * 22, 4, 85) + '%';
      },
    },
  };

  // ---------- round flow ----------
  const running = new Set();

  function showResult(g, res, mult) {
    const quiet = !!CONCURRENT[g]; // rapid-fire games skip the popup spam
    if (res.win) {
      if (!quiet || mult >= 5) popup(mult >= 5 ? 'CASHED OUT!' : 'WIN!', 'win');
      if (mult >= 5) confetti();
      haptic('success');
    } else if (res.payout > 0) {
      if (!quiet) popup('SOME BACK', 'gold');
      haptic('light');
    } else {
      if (!quiet) popup('BUSTED', 'loss');
      haptic('error');
    }
  }

  async function play(g) {
    const concurrent = !!CONCURRENT[g];
    if (!concurrent && running.has(g)) { toast('Finish the current round first'); return; }
    const bet = bets[g].value();
    const err = Wallet.check(bet);
    if (err) { toast(err); haptic('error'); return; }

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
    if (res && Wallet.level() > levelBefore) popup('LEVEL UP!', 'gold');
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
      items.push('★ ' + n + ' ' + m + 'x ' + GAME_LABEL[g] + ' +' + w + ' ★');
    }
    const txt = items.join('   ·   ');
    $('ticker').textContent = txt + '   ·   ' + txt;
  }

  // ---------- navigation ----------
  function currentPage() {
    const h = location.hash.slice(1);
    return PAGES.indexOf(h) >= 0 ? h : 'home';
  }

  // Which bottom tab a page belongs to (game pages live under GAMES).
  function tabOf(p) { return GAMES.indexOf(p) >= 0 ? 'games' : p; }

  function showPage() {
    const p = currentPage();
    document.querySelectorAll('section[data-page]').forEach((s) => { s.hidden = s.dataset.page !== p; });
    document.querySelectorAll('.dock a').forEach((a) => a.classList.toggle('on', a.dataset.go === tabOf(p)));
    window.scrollTo(0, 0);
  }

  function navigate(p) {
    // Native shell: each tab is its own WebView, so ask the shell to change tab/push.
    if (Native.isNative) Native.send('navigate', { page: p });
    else location.hash = p;
  }

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-go]');
    if (el) { e.preventDefault(); navigate(el.dataset.go); }
  });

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

    // Settings: animation speed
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

    // Wallet
    Wallet.on(refreshHud);
    refreshHud();
    $('resetBtn').onclick = resetWallet;
    $('hapticToggle').checked = hapticsOn();
    $('hapticToggle').addEventListener('change', (e) => {
      try { localStorage.setItem('ls.haptics', e.target.checked ? 'on' : 'off'); } catch (err) { /* ignore */ }
    });

    window.addEventListener('hashchange', showPage);
    showPage();
  }

  init();
})();
