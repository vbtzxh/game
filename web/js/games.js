/* Lucky Streak — the five games. Each returns a multiplier (0 = bet lost). */
(function () {
  'use strict';

  const EDGE = 0.99;               // ~1% house edge on the "fair" multiplier
  const rand = Math.random;

  // ---------- animation speed (set in Settings) ----------
  const SPEED_FACTOR = { normal: 1, fast: 0.35, turbo: 0.12, instant: 0.04 };
  const Prefs = {
    speed() {
      try {
        const s = localStorage.getItem('ls.speed');
        return SPEED_FACTOR[s] ? s : 'normal';
      } catch (e) { return 'normal'; }
    },
    setSpeed(s) {
      if (!SPEED_FACTOR[s]) return;
      try { localStorage.setItem('ls.speed', s); } catch (e) { /* ignore */ }
    },
    factor() { return SPEED_FACTOR[Prefs.speed()]; },
  };
  window.Prefs = Prefs;

  const F = () => Prefs.factor();
  const wait = (ms) => new Promise((r) => setTimeout(r, ms * F()));
  const fmtInt = (n) => Math.floor(n).toLocaleString('en-US');

  const animate = (ms, fn) => new Promise((resolve) => {
    const dur = ms * F();
    const t0 = performance.now();
    const step = (now) => {
      const p = dur <= 0 ? 1 : Math.min(1, (now - t0) / dur);
      fn(p);
      if (p < 1) requestAnimationFrame(step); else resolve();
    };
    requestAnimationFrame(step);
  });

  // Plinko payout tables, keyed by peg rows (buckets = rows + 1).
  const TABLES = {
    8: [5, 2, 1, 0.5, 0.2, 0.5, 1, 2, 5],
    12: [10, 5, 2, 1.5, 1, 0.5, 0.2, 0.5, 1, 1.5, 2, 5, 10],
  };

  // ---------- CHICKEN ROAD (crash, cash out in time) ----------
  async function chicken(bet, ui) {
    // Crash point weighted toward the low end, clamped to 1.1x–10x.
    const crash = Math.min(10, Math.max(1.1, EDGE / (1 - rand())));
    let mult = 1, cashed = null, finished = false;

    ui.setChickenState('run');
    ui.setMult(1);
    ui.moveChicken(0);
    ui.action.textContent = 'CASH OUT';
    ui.action.disabled = false;
    ui.action.onclick = () => { if (!finished && cashed === null) cashed = mult; };

    const t0 = performance.now();
    return new Promise((resolve) => {
      const finish = (value, state) => {
        finished = true;
        ui.action.onclick = null;
        ui.action.disabled = true;
        ui.setChickenState(state);
        resolve(value);
      };
      const tick = (now) => {
        if (finished) return;
        // Speed setting scales how fast the multiplier climbs in real time.
        const t = (now - t0) / 1000 / F();
        mult = 1 + 0.3 * t + 0.08 * t * t;
        if (cashed !== null) { ui.setMult(cashed); return finish(cashed, 'safe'); }
        if (mult >= crash) { ui.setMult(crash); ui.moveChicken(1 - 1 / crash); return finish(0, 'hit'); }
        ui.setMult(mult);
        ui.moveChicken(1 - 1 / mult);
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }

  // ---------- PLINKO (drops can overlap) ----------
  async function plinko(bet, ui) {
    const rows = ui.rows();
    const table = TABLES[rows];
    const ball = ui.dropBall(rows);

    const step = 100 / (rows + 1);
    const path = [];
    let rights = 0;
    for (let r = 0; r < rows; r++) {
      rights += rand() < 0.5 ? 1 : 0;
      path.push(rights);
    }
    for (let r = 0; r < rows; r++) {
      ui.moveBall(ball, r, 50 + (path[r] - (r + 1) / 2) * step, rows);
      await wait(120);
    }
    ui.moveBall(ball, rows, 50 + (rights - rows / 2) * step, rows);
    await wait(200);
    ui.highlight(rights, rows);
    ui.removeBall(ball, 300);
    return table[rights];
  }

  // ---------- MINES (5x5, cash out or hit a bomb) ----------
  function minesMult(k, m) {
    if (k === 0) return 1;
    let p = 1;
    for (let i = 0; i < k; i++) p *= (25 - i) / (25 - m - i);
    return Number((p * EDGE).toFixed(2));
  }

  async function mines(bet, ui) {
    const m = ui.mines();
    const safeTotal = 25 - m;
    ui.buildGrid();

    const bombs = new Set();
    while (bombs.size < m) bombs.add(Math.floor(rand() * 25));

    let k = 0, done = false;

    return new Promise((resolve) => {
      const refresh = () => {
        const mult = minesMult(k, m);
        ui.setMult(mult);
        ui.setLeft(m, safeTotal - k);
        ui.action.disabled = k === 0;
        ui.action.textContent = k === 0 ? 'PICK A TILE' : 'CASH OUT ' + fmtInt(bet * mult);
      };
      const end = (mult, showBombs) => {
        if (done) return;
        done = true;
        ui.lockGrid();
        if (showBombs) ui.revealMines(bombs);
        ui.action.onclick = null;
        ui.action.disabled = true;
        resolve(mult);
      };

      ui.action.onclick = () => { if (!done && k > 0) end(minesMult(k, m), false); };

      for (let i = 0; i < 25; i++) {
        ui.tile(i).onclick = () => {
          if (done || ui.tile(i).classList.contains('safe')) return;
          if (bombs.has(i)) { ui.markMine(i); end(0, true); return; }
          k++;
          ui.markSafe(i);
          if (k === safeTotal) { end(minesMult(k, m), false); return; }
          refresh();
        };
      }
      refresh();
    });
  }

  // ---------- DICE ----------
  async function dice(bet, ui) {
    const t = ui.target();
    const under = ui.isUnder();
    const p = (under ? t : 100 - t) / 100;
    const mult = Number((EDGE / p).toFixed(2));
    const roll = Math.floor(rand() * 10000) / 100;      // 0.00 – 99.99
    const win = under ? roll < t : roll > t;

    ui.action.disabled = true;
    for (let i = 0; i < 20; i++) {
      ui.showRoll(rand() * 100);
      await wait(40);
    }
    ui.showRoll(roll, win);
    await wait(350);
    return win ? mult : 0;
  }

  // ---------- LIMBO ----------
  async function limbo(bet, ui) {
    const target = ui.target();
    const crash = Math.min(1000, Math.max(1, EDGE / (1 - rand())));
    const ms = Math.min(3200, 900 + Math.log(crash) * 800);

    ui.action.disabled = true;
    await animate(ms, (p) => ui.setLimbo(Math.pow(crash, p)));

    const win = crash >= target;
    ui.setLimbo(crash, win);
    await wait(350);
    return win ? target : 0;
  }

  window.Games = {
    chicken: chicken,
    plinko: plinko,
    mines: mines,
    dice: dice,
    limbo: limbo,
    tables: TABLES,
  };
})();
