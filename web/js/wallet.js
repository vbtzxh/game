/* Lucky Streak — credits wallet. */
(function () {
  'use strict';

  const KEY = 'luckyStreak.wallet.v1';
  const START = 1000;
  const BIG = Number.MAX_SAFE_INTEGER;   // largest number JS can hold exactly: the only remaining cap
  const MIN_BET = 10;
  const listeners = [];

  // Bridge to the SwiftUI shell (WKWebView message handler "native").
  // In a normal browser these calls are silent no-ops.
  const Native = {
    get isNative() {
      return !!(window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.native);
    },
    send(type, payload) {
      try {
        if (this.isNative) window.webkit.messageHandlers.native.postMessage({ type: type, payload: payload || {} });
      } catch (e) { /* ignore */ }
    },
  };
  window.Native = Native;

  const clamp = (v, min, max, def) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def;
  };

  function sanitize(o) {
    if (!o || typeof o !== 'object') return null;
    return {
      balance: clamp(o.balance, 0, BIG, START),
      wagered: clamp(o.wagered, 0, BIG, 0),
      wins: clamp(o.wins, 0, 1e9, 0),
      plays: clamp(o.plays, 0, 1e9, 0),
      updated: clamp(o.updated, 0, 1e15, 0),
    };
  }

  function fresh() {
    return { balance: START, wagered: 0, wins: 0, plays: 0, updated: Date.now() };
  }

  // localStorage can be disabled or throw; every access is guarded.
  function readLocal() {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? sanitize(JSON.parse(raw)) : null;
    } catch (e) { return null; }
  }
  function writeLocal(s) {
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* in-memory only */ }
  }

  // Native seed (UserDefaults, injected before load) vs localStorage: newest wins.
  let state = [sanitize(window.NATIVE_WALLET), readLocal()]
    .filter(Boolean)
    .sort((a, b) => b.updated - a.updated)[0] || fresh();

  function get() { return Object.assign({}, state); }

  function emit() {
    listeners.forEach((fn) => { try { fn(get()); } catch (e) { console.error(e); } });
  }

  function persist(pushNative) {
    state.updated = Date.now();
    writeLocal(state);
    if (pushNative !== false) Native.send('wallet', state);
    emit();
  }

  function level() { return 1 + Math.floor(Math.sqrt(state.wagered / 1000)); }

  function progress() {
    const L = level();
    const cur = Math.pow(L - 1, 2) * 1000;
    const next = Math.pow(L, 2) * 1000;
    return { level: L, next: next, pct: Math.min(1, Math.max(0, (state.wagered - cur) / (next - cur))) };
  }

  function maxBet() {
    try { if (localStorage.getItem('ls.noBetLimit') === 'on') return Infinity; } catch (e) { /* ignore */ }
    return 250 * level();
  }
  function boost() { return 1 + 0.05 * (level() - 1); }

  function check(bet) {
    if (!Number.isInteger(bet) || bet < MIN_BET) return 'Minimum bet is ' + MIN_BET;
    if (bet > state.balance) return 'Not enough credits';
    if (bet > maxBet()) return 'Max bet at VIP ' + level() + ' is ' + maxBet();
    return null;
  }

  // Stake leaves the balance when a round starts.
  function place(bet) {
    state.balance -= bet;
    state.wagered += bet;
    state.plays += 1;
    persist();
  }

  // Used only if a game throws mid-round.
  function refund(bet) {
    state.balance += bet;
    state.wagered = Math.max(0, state.wagered - bet);
    state.plays = Math.max(0, state.plays - 1);
    persist();
  }

  // mult = 0 means the bet is lost. Otherwise payout = bet x multiplier x VIP boost.
  function settle(bet, mult) {
    if (mult > 0) {
      const payout = Math.floor(bet * mult * boost());
      state.balance += payout;
      if (payout > bet) state.wins += 1;
      persist();
      return { payout: payout, net: payout - bet, win: payout > bet };
    }
    persist();
    return { payout: 0, net: -bet, win: false };
  }

  // Free credits (daily reward). Does not count as wagered, so it never affects VIP progress.
  function grant(amount) {
    const n = Math.floor(Number(amount));
    if (!(n > 0)) return;
    state.balance += n;
    persist();
  }

  // Spend coins on something that is not a bet (gift cards). Not counted as wagered.
  function spend(amount) {
    const n = Math.floor(Number(amount));
    if (!(n > 0) || n > state.balance) return false;
    state.balance -= n;
    persist();
    return true;
  }

  // Admin panel: set the balance and/or the VIP level directly.
  function adminSet(patch) {
    if (patch.balance !== undefined) state.balance = Math.floor(clamp(patch.balance, 0, BIG, state.balance));
    if (patch.level !== undefined) {
      const L = Math.floor(clamp(patch.level, 1, 9e6, level()));
      state.wagered = (L - 1) * (L - 1) * 1000;   // level = 1 + floor(sqrt(wagered / 1000))
    }
    persist();
  }

  function resetNow() {
    state = fresh();
    persist();
  }

  // Called by the native shell (or the other WebViews) with a newer wallet object.
  function externalUpdate(obj) {
    const s = sanitize(obj);
    if (s && s.updated > state.updated) {
      state = s;
      writeLocal(state);
      emit();
    }
  }

  window.Wallet = {
    MIN_BET: MIN_BET,
    get: get,
    balance: () => state.balance,
    level: level,
    progress: progress,
    maxBet: maxBet,
    boost: boost,
    check: check,
    place: place,
    refund: refund,
    settle: settle,
    grant: grant,
    spend: spend,
    adminSet: adminSet,
    resetNow: resetNow,
    resetFromNative: resetNow,
    externalUpdate: externalUpdate,
    on: (fn) => listeners.push(fn),
  };
})();
