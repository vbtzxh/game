/* Lucky Streak — the games. Each returns a multiplier (0 = bet lost). */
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
    ui.action.textContent = 'Cash out';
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
        ui.action.textContent = k === 0 ? 'Pick a tile' : 'Cash out ' + fmtInt(bet * mult);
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

  // ---------- COIN FLIP ----------
  async function coinflip(bet, ui) {
    const pick = ui.pick();
    const result = rand() < 0.5 ? 'heads' : 'tails';
    ui.action.disabled = true;
    ui.flip(result);
    await wait(1300);
    return result === pick ? Number((EDGE * 2).toFixed(2)) : 0;   // 1.98x
  }

  // ---------- ROULETTE (single zero) ----------
  const WHEEL_ORDER = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
  const REDS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
  const rlColor = (n) => (n === 0 ? 'green' : REDS.has(n) ? 'red' : 'black');
  const RL_PAY = { red: 2, black: 2, odd: 2, even: 2, low: 2, high: 2, green: 36 };

  function rlWins(pick, n) {
    switch (pick) {
      case 'green': return n === 0;
      case 'red': return rlColor(n) === 'red';
      case 'black': return rlColor(n) === 'black';
      case 'odd': return n > 0 && n % 2 === 1;
      case 'even': return n > 0 && n % 2 === 0;
      case 'low': return n >= 1 && n <= 18;
      case 'high': return n >= 19;
      default: return false;
    }
  }

  async function roulette(bet, ui) {
    const pick = ui.pick();
    const idx = Math.floor(rand() * WHEEL_ORDER.length);
    const n = WHEEL_ORDER[idx];
    ui.action.disabled = true;
    ui.setResult(null);
    ui.spin(idx);
    await wait(3400);
    ui.setResult(n, rlColor(n));
    await wait(350);
    return rlWins(pick, n) ? RL_PAY[pick] : 0;
  }

  // ---------- SLOTS ----------
  const SYMS = [['cherry', 30], ['lemon', 25], ['bell', 20], ['bar', 15], ['seven', 10]];
  const PAY3 = { seven: 100, bar: 40, bell: 20, lemon: 10, cherry: 6 };
  const pickSym = () => {
    let r = rand() * 100;
    for (const s of SYMS) { if (r < s[1]) return s[0]; r -= s[1]; }
    return 'cherry';
  };
  const anySym = () => SYMS[Math.floor(rand() * SYMS.length)][0];

  async function slots(bet, ui) {
    const out = [pickSym(), pickSym(), pickSym()];
    ui.action.disabled = true;
    ui.reelReset();
    for (let i = 0; i < 3; i++) ui.reelSpin(i, true);
    for (let i = 0; i < 3; i++) {
      const ticks = 7 + i * 5;
      for (let k = 0; k < ticks; k++) {
        for (let j = i; j < 3; j++) ui.reelShow(j, anySym());
        await wait(65);
      }
      ui.reelShow(i, out[i]);
      ui.reelSpin(i, false);
    }

    let mult = 0;
    let hits = [];
    if (out[0] === out[1] && out[1] === out[2]) {
      mult = PAY3[out[0]];
      hits = [0, 1, 2];
    } else {
      hits = out.map((s, i) => (s === 'cherry' ? i : -1)).filter((i) => i >= 0);
      if (hits.length === 2) mult = 1.2;
      else hits = [];
    }
    hits.forEach((i) => ui.reelHit(i));
    await wait(450);
    return mult;
  }

  // ---------- HI-LO (cash out any time after a correct guess) ----------
  const SUITS = ['heart', 'diamond', 'spade', 'club'];
  const randSuit = () => SUITS[Math.floor(rand() * 4)];
  // Higher/lower both count ties as wins. Certain wins pay 1x (no free money).
  const hiloStep = (p) => (p >= 1 ? 1 : Math.max(1, Number((EDGE / p).toFixed(2))));

  async function hilo(bet, ui) {
    let rank = 1 + Math.floor(rand() * 13);
    let suit = randSuit();
    let mult = 1, wins = 0, done = false;

    return new Promise((resolve) => {
      ui.clearHist();
      ui.setCard(rank, suit);

      const refresh = () => {
        ui.setOdds(hiloStep((14 - rank) / 13), hiloStep(rank / 13));
        ui.setMult(mult);
        ui.enableGuess(true);
        ui.action.disabled = wins === 0;
        ui.action.textContent = wins === 0 ? 'Pick higher or lower' : 'Cash out ' + fmtInt(bet * mult);
      };
      const end = (m) => {
        if (done) return;
        done = true;
        ui.enableGuess(false);
        ui.action.onclick = null;
        ui.action.disabled = true;
        resolve(m);
      };
      const guess = (higher) => {
        if (done) return;
        const step = hiloStep(higher ? (14 - rank) / 13 : rank / 13);
        const nr = 1 + Math.floor(rand() * 13);
        const ns = randSuit();
        const ok = higher ? nr >= rank : nr <= rank;
        ui.pushHist(rank, suit);
        rank = nr;
        suit = ns;
        ui.setCard(rank, suit);
        if (!ok) { end(0); return; }
        mult = Number((mult * step).toFixed(2));
        wins++;
        refresh();
      };

      ui.onGuess(guess);
      ui.action.onclick = () => { if (!done && wins > 0) end(mult); };
      refresh();
    });
  }

  // ---------- BLACKJACK (dealer stands on 17, blackjack pays 3:2, no splits) ----------
  const bjVal = (h) => {
    let t = 0, aces = 0;
    h.forEach((c) => { t += c.r === 1 ? 11 : Math.min(10, c.r); if (c.r === 1) aces++; });
    while (t > 21 && aces-- > 0) t -= 10;
    return t;
  };

  async function blackjack(bet, ui) {
    const deck = [];
    for (let r = 1; r <= 13; r++) SUITS.forEach((su) => deck.push({ r: r, s: su }));
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    const P = [deck.pop(), deck.pop()];
    const D = [deck.pop(), deck.pop()];
    const show = (hide, msg) => ui.render(P, D, hide, bjVal(P), hide ? null : bjVal(D), msg);

    show(true, '');
    await wait(500);
    const pBJ = bjVal(P) === 21, dBJ = bjVal(D) === 21;
    if (pBJ || dBJ) {
      show(false, pBJ && dBJ ? 'Push' : pBJ ? 'Blackjack' : 'Dealer blackjack');
      await wait(700);
      return pBJ && dBJ ? 1 : pBJ ? 2.5 : 0;
    }

    return new Promise((resolve) => {
      let locked = false;
      const finish = async (m, msg) => {
        show(false, msg);
        ui.enableAct(false);
        ui.action.onclick = null;
        ui.action.disabled = true;
        await wait(700);
        resolve(m);
      };
      const stand = async () => {
        if (locked) return;
        locked = true;
        ui.enableAct(false);
        show(false, 'Dealer plays');
        while (bjVal(D) < 17) {
          await wait(600);
          D.push(deck.pop());
          show(false, 'Dealer plays');
        }
        const p = bjVal(P), d = bjVal(D);
        if (d > 21 || p > d) finish(2, 'You win');
        else if (p === d) finish(1, 'Push');
        else finish(0, 'Dealer wins');
      };
      const hit = () => {
        if (locked) return;
        P.push(deck.pop());
        const p = bjVal(P);
        if (p > 21) { locked = true; finish(0, 'Bust'); }
        else if (p === 21) stand();
        else show(true, '');
      };
      ui.onAct((a) => (a === 'hit' ? hit() : stand()));
      ui.enableAct(true);
      ui.action.disabled = true;
      ui.action.textContent = 'Hit or stand';
      show(true, 'Your move');
    });
  }

  // ---------- KENO (pick 1-10 of 40, 10 numbers are drawn) ----------
  const KENO_N = 40, KENO_DRAW = 10;
  const binom = (n, k) => {
    if (k < 0 || k > n) return 0;
    let r = 1;
    for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
    return r;
  };
  const kenoCache = {};
  // Pay table per number of picks, built from the real hit odds so the return is ~95% (capped at 10000x).
  function kenoPay(k) {
    if (kenoCache[k]) return kenoCache[k];
    const total = binom(KENO_N, KENO_DRAW);
    const P = [];
    for (let h = 0; h <= k; h++) P[h] = (binom(k, h) * binom(KENO_N - k, KENO_DRAW - h)) / total;
    const lo = Math.max(1, Math.floor(k / 2));
    let sum = 0;
    for (let h = lo; h <= k; h++) sum += Math.pow(P[h], 0.2);
    const c = 0.95 / sum;
    const t = P.map((pr, h) => (h < lo ? 0 : Math.min(10000, Math.round(c * Math.pow(pr, -0.8) * 100) / 100)));
    kenoCache[k] = t;
    return t;
  }

  async function keno(bet, ui) {
    const picks = ui.picks();
    const pool = [];
    for (let n = 1; n <= KENO_N; n++) pool.push(n);
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const drawn = pool.slice(0, KENO_DRAW);
    let hits = 0;
    ui.reset();
    ui.setBusy(true);
    try {
      for (const n of drawn) {
        await wait(220);
        const hit = picks.indexOf(n) >= 0;
        if (hit) hits++;
        ui.reveal(n, hit, hits);
      }
      await wait(400);
    } finally {
      ui.setBusy(false);
    }
    return kenoPay(picks.length)[hits] || 0;
  }

  // ---------- LUCKY WHEEL (spin, the pointer decides) ----------
  // Every table returns 97% on average (sum of segments / 10).
  const WHEEL_SEGS = {
    low:    [0.5, 1.5, 1.2, 1.2, 0, 1.5, 1.2, 1.5, 0.6, 0.5],
    medium: [0, 0, 2, 0, 1.5, 0, 2, 0, 1.5, 2.7],
    high:   [0, 0, 0, 0, 0, 0, 0, 0, 3, 6.7],
  };

  async function fortune(bet, ui) {
    const segs = WHEEL_SEGS[ui.risk()] || WHEEL_SEGS.low;
    const idx = Math.floor(rand() * segs.length);
    ui.spin(idx);
    await wait(4200);
    return segs[idx];
  }

  window.Games = {
    chicken: chicken,
    plinko: plinko,
    mines: mines,
    dice: dice,
    limbo: limbo,
    coinflip: coinflip,
    roulette: roulette,
    slots: slots,
    hilo: hilo,
    blackjack: blackjack,
    keno: keno,
    fortune: fortune,
    kenoPay: kenoPay,
    wheelSegs: WHEEL_SEGS,
    tables: TABLES,
    wheel: { order: WHEEL_ORDER, color: rlColor },
  };
})();
