/* Lucky Streak — hand-drawn SVG icon set. No emoji, no external assets.
   - Icons.art[name]   64x64 game tile illustrations (flat colour, drawn on a gradient tile)
   - Icons.ui[name]    24x24 stroke icons for navigation
   - Icons.tile[name]  24x24 filled icons used inside the Mines grid
   - Icons.suit[name]  24x24 card suits
   - Icons.sym[name]   40x40 slot machine symbols
   Elements with data-art / data-icon are filled in on load. */
(function () {
  'use strict';

  const A = (inner) => '<svg viewBox="0 0 64 64" aria-hidden="true">' + inner + '</svg>';
  const U = (inner) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + inner + '</svg>';
  const T = (inner) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + inner + '</svg>';
  const S = (inner) => '<svg viewBox="0 0 40 40" aria-hidden="true">' + inner + '</svg>';

  // Roulette-style wheel used as tile art (12 wedges).
  function wheelArt() {
    const cx = 32, cy = 32, r = 25, n = 12;
    let wedges = '';
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * 2 * Math.PI - Math.PI / 2;
      const a1 = ((i + 1) / n) * 2 * Math.PI - Math.PI / 2;
      const p = (a) => (cx + r * Math.cos(a)).toFixed(2) + ' ' + (cy + r * Math.sin(a)).toFixed(2);
      const color = i === 0 ? '#00b341' : i % 2 ? '#1a1f26' : '#e5384b';
      wedges += '<path d="M' + cx + ' ' + cy + ' L' + p(a0) + ' A' + r + ' ' + r + ' 0 0 1 ' + p(a1) + ' Z" fill="' + color + '"/>';
    }
    return A(
      wedges +
      '<circle cx="32" cy="32" r="25" fill="none" stroke="#c9a24a" stroke-width="3.5"/>' +
      '<circle cx="32" cy="32" r="11" fill="#2a343d" stroke="#c9a24a" stroke-width="2"/>' +
      '<circle cx="32" cy="32" r="4" fill="#ffc83d"/>' +
      '<circle cx="32" cy="9" r="3" fill="#fff"/>'
    );
  }

  const art = {
    chicken: A(
      '<path d="M12 34C6 30 6 24 8 20c5 2 8 7 9 13z" fill="#e3e6ee"/>' +
      '<ellipse cx="30" cy="38" rx="17" ry="14" fill="#fff"/>' +
      '<path d="M22 36c4-6 14-6 18 2-4 6-14 6-18-2z" fill="#dfe3ea"/>' +
      '<circle cx="45" cy="23" r="9" fill="#fff"/>' +
      '<circle cx="41" cy="13" r="3.2" fill="#ff4d5e"/><circle cx="46" cy="11" r="3.6" fill="#ff4d5e"/><circle cx="51" cy="14" r="3" fill="#ff4d5e"/>' +
      '<polygon points="53,22 61,25 53,28" fill="#ffb23d"/>' +
      '<ellipse cx="52" cy="31" rx="2.5" ry="3.5" fill="#ff4d5e"/>' +
      '<circle cx="47" cy="21" r="1.8" fill="#1a2c38"/>' +
      '<path d="M26 51v8M34 51v8M23 59h6M31 59h6" stroke="#ffb23d" stroke-width="3" stroke-linecap="round"/>'
    ),
    plinko: A(
      '<g fill="#fff"><circle cx="32" cy="10" r="2.3"/><circle cx="23" cy="19" r="2.3"/><circle cx="41" cy="19" r="2.3"/>' +
      '<circle cx="14" cy="28" r="2.3"/><circle cx="32" cy="28" r="2.3"/><circle cx="50" cy="28" r="2.3"/>' +
      '<circle cx="23" cy="37" r="2.3"/><circle cx="41" cy="37" r="2.3"/></g>' +
      '<circle cx="32" cy="20" r="5.5" fill="#ffc83d"/><circle cx="30.2" cy="18.2" r="1.7" fill="#fff" opacity=".7"/>' +
      '<rect x="3.5" y="48" width="9" height="9" rx="2.5" fill="#ff4d5e"/><rect x="15.5" y="48" width="9" height="9" rx="2.5" fill="#ffc83d"/>' +
      '<rect x="27.5" y="48" width="9" height="9" rx="2.5" fill="#00e701"/><rect x="39.5" y="48" width="9" height="9" rx="2.5" fill="#ffc83d"/>' +
      '<rect x="51.5" y="48" width="9" height="9" rx="2.5" fill="#ff4d5e"/>'
    ),
    mines: A(
      '<polygon points="20,14 44,14 58,28 32,56 6,28" fill="#4de1ff"/>' +
      '<polygon points="20,14 32,28 6,28" fill="#2db5d8"/><polygon points="44,14 58,28 32,28" fill="#8ef0ff"/>' +
      '<polygon points="6,28 32,28 32,56" fill="#1f9ec0"/><polygon points="58,28 32,28 32,56" fill="#35c6e6"/>' +
      '<polygon points="20,14 32,28 44,14" fill="#c4f8ff"/>'
    ),
    dice: A(
      '<g transform="rotate(-14 32 32)"><rect x="10" y="10" width="44" height="44" rx="10" fill="#fff"/>' +
      '<g fill="#1a2c38"><circle cx="22" cy="22" r="4"/><circle cx="42" cy="22" r="4"/><circle cx="32" cy="32" r="4"/><circle cx="22" cy="42" r="4"/><circle cx="42" cy="42" r="4"/></g></g>'
    ),
    limbo: A(
      '<path d="M26 42L32 58L38 42z" fill="#ffb23d"/><path d="M29 42L32 52L35 42z" fill="#ffe08a"/>' +
      '<path d="M22 34L12 48L22 46z" fill="#ff4d5e"/><path d="M42 34L52 48L42 46z" fill="#ff4d5e"/>' +
      '<path d="M32 5C42 13 44 28 42 42H22C20 28 22 13 32 5z" fill="#fff"/>' +
      '<path d="M32 5C36 8 39 12 40 17H24C25 12 28 8 32 5z" fill="#ff4d5e"/>' +
      '<circle cx="32" cy="27" r="5.5" fill="#4de1ff" stroke="#1a2c38" stroke-width="2"/>'
    ),
    coinflip: A(
      '<circle cx="32" cy="32" r="25" fill="#ffc83d"/><circle cx="32" cy="32" r="19.5" fill="none" stroke="#e09b0c" stroke-width="3"/>' +
      '<polygon points="32,17 36.4,26.8 47,28 39.2,35.2 41.4,45.8 32,40.4 22.6,45.8 24.8,35.2 17,28 27.6,26.8" fill="#e09b0c"/>' +
      '<path d="M16 22A19 19 0 0 1 28 13" stroke="#fff" stroke-width="2.5" stroke-linecap="round" fill="none" opacity=".6"/>'
    ),
    roulette: wheelArt(),
    slots: A(
      '<rect x="3" y="8" width="58" height="40" rx="8" fill="#1a2c38" stroke="#ffc83d" stroke-width="3"/>' +
      '<rect x="8" y="14" width="14" height="28" rx="3" fill="#fff"/><rect x="25" y="14" width="14" height="28" rx="3" fill="#fff"/><rect x="42" y="14" width="14" height="28" rx="3" fill="#fff"/>' +
      '<circle cx="13.5" cy="30" r="3.4" fill="#e5384b"/><circle cx="18" cy="31.5" r="3.4" fill="#e5384b"/><path d="M13.5 26.6C15 22 17 21 19 20" stroke="#2fa84f" stroke-width="1.6" fill="none"/>' +
      '<text x="32" y="36" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="800" font-size="20" fill="#e5384b">7</text>' +
      '<rect x="44" y="26" width="10" height="8" rx="2" fill="#ffc83d"/><rect x="45.5" y="27.5" width="7" height="2" rx="1" fill="#fff" opacity=".55"/>' +
      '<g fill="#00e701"><circle cx="14" cy="55" r="2.6"/><circle cx="26" cy="55" r="2.6" fill="#ffc83d"/><circle cx="38" cy="55" r="2.6"/><circle cx="50" cy="55" r="2.6" fill="#ffc83d"/></g>'
    ),
    hilo: A(
      '<g transform="rotate(14 32 32)"><rect x="18" y="8" width="30" height="42" rx="5" fill="#2f6bff"/><rect x="22" y="12" width="22" height="34" rx="3" fill="none" stroke="#9cb9ff" stroke-width="1.6"/></g>' +
      '<g transform="rotate(-9 30 34)"><rect x="14" y="12" width="32" height="44" rx="5" fill="#fff"/>' +
      '<text x="19" y="26" font-family="Arial, Helvetica, sans-serif" font-weight="800" font-size="13" fill="#1a2c38">A</text>' +
      '<path d="M30 49s-9-5.8-9-12.3a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 6.5-9 12.3-9 12.3z" fill="#e5384b"/></g>'
    ),
  };

  const ui = {
    home: U('<path d="M3.5 11 12 4l8.5 7"/><path d="M6 10v9.5h12V10"/><path d="M10 19.5v-5h4v5"/>'),
    grid: U('<rect x="4" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8"/>'),
    crown: U('<path d="M3.5 8.5 7.5 12 12 6l4.5 6 4-3.5-2 10h-13z"/><path d="M6.5 21h11"/>'),
    sliders: U('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'),
    back: U('<path d="M15 5l-7 7 7 7"/>'),
    wallet: U('<path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18v3"/><rect x="4" y="8" width="16" height="11" rx="2.5"/><circle cx="16" cy="13.5" r="1.2" fill="currentColor"/>'),
  };

  const tile = {
    gem: T(
      '<polygon points="7,4 17,4 22,9.5 12,21 2,9.5" fill="#4de1ff"/>' +
      '<polygon points="7,4 12,9.5 2,9.5" fill="#2db5d8"/><polygon points="17,4 22,9.5 12,9.5" fill="#8ef0ff"/>' +
      '<polygon points="2,9.5 12,9.5 12,21" fill="#1f9ec0"/><polygon points="22,9.5 12,9.5 12,21" fill="#35c6e6"/>'
    ),
    bomb: T(
      '<circle cx="11" cy="14" r="7" fill="#3a4c59"/><circle cx="8.5" cy="11.5" r="1.8" fill="#fff" opacity=".35"/>' +
      '<path d="M15 8.5 17.5 6" stroke="#ffb23d" stroke-width="1.8" stroke-linecap="round" fill="none"/><circle cx="19" cy="4.8" r="2" fill="#ffc83d"/>'
    ),
  };

  const suit = {
    heart: T('<path d="M12 21s-8-5.2-8-11a4.6 4.6 0 0 1 8-3 4.6 4.6 0 0 1 8 3c0 5.8-8 11-8 11z" fill="currentColor"/>'),
    diamond: T('<path d="M12 2l7 10-7 10-7-10z" fill="currentColor"/>'),
    spade: T('<path d="M12 2c4 5 8 7.5 8 11a4.2 4.2 0 0 1-7 3c.3 2 1 3.5 2.5 5h-7c1.5-1.5 2.2-3 2.5-5a4.2 4.2 0 0 1-7-3c0-3.5 4-6 8-11z" fill="currentColor"/>'),
    club: T('<path d="M12 3a4 4 0 0 0-3.5 6A4.2 4.2 0 1 0 11 15c-.2 2-1 3.6-2.5 5h7C14 18.6 13.2 17 13 15a4.2 4.2 0 1 0 2.5-6A4 4 0 0 0 12 3z" fill="currentColor"/>'),
  };

  const sym = {
    cherry: S(
      '<path d="M13 22C14 13 20 9 26 6M27 20C26 13 26 9 26 6" stroke="#2fa84f" stroke-width="2.6" fill="none" stroke-linecap="round"/>' +
      '<ellipse cx="28" cy="9" rx="6" ry="3" fill="#2fa84f" transform="rotate(-20 28 9)"/>' +
      '<circle cx="13" cy="28" r="7.5" fill="#e5384b"/><circle cx="27" cy="26" r="7.5" fill="#e5384b"/>' +
      '<circle cx="10.5" cy="25.5" r="2" fill="#fff" opacity=".45"/><circle cx="24.5" cy="23.5" r="2" fill="#fff" opacity=".45"/>'
    ),
    lemon: S(
      '<ellipse cx="20" cy="21" rx="15" ry="11" fill="#ffd93d"/>' +
      '<ellipse cx="15" cy="17" rx="5" ry="2.6" fill="#fff" opacity=".4"/><path d="M20 10c1-4 4-5 7-5-1 3-3 5-7 5z" fill="#2fa84f"/>'
    ),
    bell: S(
      '<path d="M20 5C13 5 11 12 11 18c0 7-3 9-4 12h26c-1-3-4-5-4-12 0-6-2-13-9-13z" fill="#ffc83d"/>' +
      '<path d="M15 12c-1 3-1 6-1 8" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".5" fill="none"/>' +
      '<circle cx="20" cy="34" r="3.2" fill="#e09b0c"/><circle cx="20" cy="4.5" r="2" fill="#e09b0c"/>'
    ),
    bar: S(
      '<rect x="3" y="11" width="34" height="18" rx="4" fill="#1a2c38" stroke="#ffc83d" stroke-width="2.4"/>' +
      '<text x="20" y="25" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="800" font-size="11" fill="#ffc83d">BAR</text>'
    ),
    seven: S(
      '<text x="20" y="33" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="800" font-size="36" fill="#e5384b" stroke="#fff" stroke-width="1.2" paint-order="stroke">7</text>'
    ),
  };

  window.Icons = { art: art, ui: ui, tile: tile, suit: suit, sym: sym };

  function inject() {
    document.querySelectorAll('[data-art]').forEach((el) => { el.innerHTML = art[el.dataset.art] || ''; });
    document.querySelectorAll('[data-icon]').forEach((el) => { el.innerHTML = ui[el.dataset.icon] || ''; });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', inject);
  else inject();
})();
