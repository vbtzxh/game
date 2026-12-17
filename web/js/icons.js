/* Lucky Streak — hand-drawn SVG illustration set. No emoji, no external assets.
   - Icons.art[name]   64x64 game illustrations (shaded, with gradients)
   - Icons.ui[name]    24x24 navigation / UI icons
   - Icons.tile[name]  24x24 filled icons used inside the Mines grid
   - Icons.suit[name]  24x24 card suits
   - Icons.sym[name]   40x40 slot machine symbols
   Elements with data-art / data-icon are filled in by Icons.inject(). Gradient ids are
   made unique per instance so the same illustration can appear many times on a page. */
(function () {
  'use strict';

  const A = (inner) => '<svg viewBox="0 0 64 64" aria-hidden="true">' + inner + '</svg>';
  const U = (inner) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + inner + '</svg>';
  const T = (inner) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + inner + '</svg>';
  const S = (inner) => '<svg viewBox="0 0 40 40" aria-hidden="true">' + inner + '</svg>';

  // Gradient helpers. "{u}" is replaced with a per-instance suffix.
  const lg = (id, c1, c2, x1, y1, x2, y2) =>
    '<linearGradient id="' + id + '{u}" x1="' + (x1 || 0) + '" y1="' + (y1 || 0) + '" x2="' + (x2 === undefined ? 0 : x2) + '" y2="' + (y2 === undefined ? 1 : y2) + '">' +
    '<stop offset="0" stop-color="' + c1 + '"/><stop offset="1" stop-color="' + c2 + '"/></linearGradient>';
  const rg = (id, c1, c2, cx, cy, r) =>
    '<radialGradient id="' + id + '{u}" cx="' + (cx || 0.35) + '" cy="' + (cy || 0.3) + '" r="' + (r || 0.8) + '">' +
    '<stop offset="0" stop-color="' + c1 + '"/><stop offset="1" stop-color="' + c2 + '"/></radialGradient>';
  const f = (id) => 'url(#' + id + '{u})';
  const shadow = (cx, cy, rx, ry) => '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="#000" opacity=".28"/>';

  // Roulette wheel illustration (12 segments, wooden rim, gold ring, ball on the track).
  function wheelArt() {
    const cx = 32, cy = 31, R = 23, r = 15.5, n = 12;
    const pt = (rad, a) => (cx + rad * Math.cos(a)).toFixed(2) + ' ' + (cy + rad * Math.sin(a)).toFixed(2);
    let segs = '';
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * 2 * Math.PI - Math.PI / 2;
      const a1 = ((i + 1) / n) * 2 * Math.PI - Math.PI / 2;
      const color = i === 0 ? '#0fa84a' : i % 2 ? '#1a232c' : '#e5384b';
      segs += '<path d="M' + pt(r, a0) + ' L' + pt(R, a0) + ' A' + R + ' ' + R + ' 0 0 1 ' + pt(R, a1) + ' L' + pt(r, a1) + ' A' + r + ' ' + r + ' 0 0 0 ' + pt(r, a0) + 'Z" fill="' + color + '" stroke="#0b1720" stroke-width=".5"/>';
    }
    return A(
      '<defs>' + lg('wr', '#8a5a2b', '#4a2d12') + rg('wc', '#fff0b0', '#c98a10', 0.35, 0.3, 0.8) + '</defs>' +
      shadow(32, 60.5, 22, 2.6) +
      '<circle cx="32" cy="31" r="28" fill="' + f('wr') + '"/>' +
      '<circle cx="32" cy="31" r="25.2" fill="none" stroke="#e8c15a" stroke-width="1.6"/>' +
      segs +
      '<circle cx="32" cy="31" r="14.5" fill="#1b2a35"/>' +
      '<circle cx="32" cy="31" r="9.5" fill="' + f('wc') + '" stroke="#a8730d" stroke-width=".8"/>' +
      '<circle cx="32" cy="31" r="3.2" fill="#fff4c2"/>' +
      '<circle cx="32" cy="9.3" r="2.5" fill="#fff"/><circle cx="31.2" cy="8.5" r=".9" fill="#fff" opacity=".9"/>' +
      '<path d="M13 15a24 24 0 0 1 12-9" stroke="#fff" stroke-opacity=".25" stroke-width="2" stroke-linecap="round" fill="none"/>'
    );
  }

  const art = {
    chicken: A(
      '<defs>' + lg('cb', '#ffffff', '#dde3ec') + lg('cc', '#ff7480', '#d92b42') + '</defs>' +
      shadow(32, 60.5, 19, 2.6) +
      '<path d="M13 33c-6-3-8-10-6-15 6 1 11 6 12 13z" fill="#d3dae6"/><path d="M15 36c-7-1-11-7-10-12 6 0 11 4 13 9z" fill="#e4e9f1"/>' +
      '<path d="M27 50v9M35 50v9M23.5 59.5h7M31.5 59.5h7" stroke="#f2a02a" stroke-width="3" stroke-linecap="round"/>' +
      '<ellipse cx="30" cy="38" rx="18" ry="14.5" fill="' + f('cb') + '"/>' +
      '<path d="M20 36c5-7 17-7 21 2-4 7-16 7-21-2z" fill="#cdd5e2"/>' +
      '<path d="M23 37c4-4 11-4 14 1" stroke="#fff" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".85"/>' +
      '<circle cx="45" cy="22.5" r="9.5" fill="' + f('cb') + '"/>' +
      '<circle cx="40.5" cy="12.5" r="3.3" fill="' + f('cc') + '"/><circle cx="45.8" cy="10.6" r="3.7" fill="' + f('cc') + '"/><circle cx="51" cy="13.4" r="3.1" fill="' + f('cc') + '"/>' +
      '<path d="M53 20.4l9 3.8-9 3.6z" fill="#f5a623"/><path d="M53 24.3l8.2-.1-8.2 3.6z" fill="#d98512"/>' +
      '<ellipse cx="52" cy="31.5" rx="2.6" ry="3.6" fill="' + f('cc') + '"/>' +
      '<circle cx="43" cy="25.2" r="2.3" fill="#ffb3bb" opacity=".65"/>' +
      '<circle cx="47.5" cy="20.4" r="2" fill="#1a2c38"/><circle cx="48.1" cy="19.7" r=".7" fill="#fff"/>'
    ),

    plinko: A(
      '<defs>' + rg('pb', '#fff4b8', '#eda20c', 0.35, 0.3, 0.8) + '</defs>' +
      '<path d="M32 3C30 8 35 11 31.5 14" stroke="#fff" stroke-opacity=".4" stroke-width="2" stroke-dasharray="1.5 3.2" stroke-linecap="round" fill="none"/>' +
      '<g fill="#dfe8f0"><circle cx="32" cy="27" r="2.4"/><circle cx="21" cy="19" r="2.4"/><circle cx="43" cy="19" r="2.4"/>' +
      '<circle cx="10" cy="27" r="2.4"/><circle cx="54" cy="27" r="2.4"/><circle cx="21" cy="35" r="2.4"/><circle cx="43" cy="35" r="2.4"/><circle cx="32" cy="43" r="2.4"/></g>' +
      '<g fill="#fff" opacity=".9"><circle cx="31.4" cy="26.4" r=".8"/><circle cx="20.4" cy="18.4" r=".8"/><circle cx="42.4" cy="18.4" r=".8"/><circle cx="9.4" cy="26.4" r=".8"/><circle cx="53.4" cy="26.4" r=".8"/><circle cx="20.4" cy="34.4" r=".8"/><circle cx="42.4" cy="34.4" r=".8"/><circle cx="31.4" cy="42.4" r=".8"/></g>' +
      '<circle cx="32" cy="14.5" r="5.4" fill="' + f('pb') + '"/><circle cx="30.2" cy="12.7" r="1.6" fill="#fff" opacity=".85"/>' +
      '<g><rect x="2" y="50" width="11" height="9" rx="3" fill="#ff4d5e"/><rect x="14.5" y="50" width="11" height="9" rx="3" fill="#ffc83d"/>' +
      '<rect x="27" y="50" width="10" height="9" rx="3" fill="#19d24a"/><rect x="38.5" y="50" width="11" height="9" rx="3" fill="#ffc83d"/><rect x="51" y="50" width="11" height="9" rx="3" fill="#ff4d5e"/></g>' +
      '<g fill="#fff" opacity=".3"><rect x="3" y="51" width="9" height="2.2" rx="1"/><rect x="15.5" y="51" width="9" height="2.2" rx="1"/><rect x="28" y="51" width="8" height="2.2" rx="1"/><rect x="39.5" y="51" width="9" height="2.2" rx="1"/><rect x="52" y="51" width="9" height="2.2" rx="1"/></g>'
    ),

    mines: A(
      shadow(32, 61.5, 15, 2.2) +
      '<polygon points="6,28 24,28 32,58" fill="#1a9bc0"/><polygon points="24,28 40,28 32,58" fill="#4de1ff"/><polygon points="40,28 58,28 32,58" fill="#2bb3d6"/>' +
      '<polygon points="6,28 20,16 24,28" fill="#7ce8ff"/><polygon points="20,16 44,16 40,28 24,28" fill="#cdf8ff"/><polygon points="44,16 58,28 40,28" fill="#9aeeff"/>' +
      '<polygon points="6,28 20,16 44,16 58,28 32,58" fill="none" stroke="#0e5f78" stroke-width=".9" stroke-linejoin="round"/>' +
      '<path d="M20 16l4 12M44 16l-4 12M24 28l8 30M40 28l-8 30" stroke="#0e5f78" stroke-width=".5" opacity=".5" fill="none"/>' +
      '<path d="M50 4l1.4 4.2L55.6 9.6l-4.2 1.4L50 15.2l-1.4-4.2L44.4 9.6l4.2-1.4z" fill="#fff"/>' +
      '<path d="M12 8l.9 2.7L15.6 11.6l-2.7.9L12 15.2l-.9-2.7-2.7-.9 2.7-.9z" fill="#fff" opacity=".85"/>'
    ),

    dice: A(
      '<defs>' + lg('db', '#ffffff', '#d5dde8') + lg('df', '#ffffff', '#dbe3ed') + '</defs>' +
      shadow(32, 61, 20, 2.4) +
      '<g transform="rotate(14 44 22)"><rect x="30" y="6" width="26" height="26" rx="6.5" fill="' + f('db') + '"/>' +
      '<g fill="#1a2c38"><circle cx="37" cy="13" r="2.4"/><circle cx="43" cy="19" r="2.4"/><circle cx="49" cy="25" r="2.4"/></g></g>' +
      '<g transform="rotate(-11 24 42)"><rect x="8" y="26" width="32" height="32" rx="8" fill="' + f('df') + '"/>' +
      '<rect x="8.6" y="26.6" width="30.8" height="30.8" rx="7.4" fill="none" stroke="#fff" stroke-width="1.2" opacity=".9"/>' +
      '<g fill="#1a2c38"><circle cx="16.5" cy="34.5" r="3"/><circle cx="31.5" cy="34.5" r="3"/><circle cx="24" cy="42" r="3"/><circle cx="16.5" cy="49.5" r="3"/><circle cx="31.5" cy="49.5" r="3"/></g></g>'
    ),

    limbo: A(
      '<defs>' + lg('rb', '#ffffff', '#c9d3e0', 0, 0, 1, 0) + lg('rn', '#ff6b78', '#c9233a') + lg('lf', '#ffe38a', '#ff6a2b') + lg('rw', '#8cecff', '#2aa9cf', 0, 0, 1, 1) + '</defs>' +
      '<g fill="#fff"><circle cx="9" cy="12" r="1"/><circle cx="56" cy="9" r="1.2" opacity=".8"/><circle cx="7" cy="38" r=".9" opacity=".7"/><circle cx="57" cy="34" r="1" opacity=".8"/><circle cx="50" cy="52" r=".8" opacity=".6"/></g>' +
      '<path d="M25 44c1 8 3 13 7 17 4-4 6-9 7-17z" fill="' + f('lf') + '"/><path d="M28.5 44c.5 5 1.8 8 3.5 10.5 1.7-2.5 3-5.5 3.5-10.5z" fill="#fff6c4"/>' +
      '<path d="M22 33c-5 3-9 8-10 15l10-3z" fill="#d92b42"/><path d="M42 33c5 3 9 8 10 15l-10-3z" fill="#d92b42"/>' +
      '<path d="M32 3c9 7 12 19 10 41H22C20 22 23 10 32 3z" fill="' + f('rb') + '"/>' +
      '<path d="M32 3c3 2.2 5.6 5.4 7.2 9.6H24.8C26.4 8.4 29 5.2 32 3z" fill="' + f('rn') + '"/>' +
      '<rect x="22.4" y="38" width="19.2" height="3.2" fill="#d92b42"/>' +
      '<circle cx="32" cy="26" r="6.4" fill="#22334a"/><circle cx="32" cy="26" r="4.8" fill="' + f('rw') + '"/><path d="M29.4 24.2a3.6 3.6 0 0 1 3-1.6" stroke="#fff" stroke-width="1.2" stroke-linecap="round" fill="none" opacity=".85"/>'
    ),

    coinflip: A(
      '<defs>' + rg('co', '#fff0a8', '#dd9209', 0.35, 0.28, 0.85) + lg('cs', '#fff4c0', '#e3a014') + '</defs>' +
      shadow(32, 61, 21, 2.4) +
      '<circle cx="32" cy="31" r="26" fill="' + f('co') + '"/>' +
      '<circle cx="32" cy="31" r="26" fill="none" stroke="#b97806" stroke-width="1.6"/>' +
      '<circle cx="32" cy="31" r="23" fill="none" stroke="#b97806" stroke-width="2" stroke-dasharray="1.3 1.7" opacity=".45"/>' +
      '<circle cx="32" cy="31" r="19" fill="none" stroke="#fff3b8" stroke-width="1.4" opacity=".9"/>' +
      '<polygon points="32,16 36.4,25.8 47,27 39.2,34.2 41.4,44.8 32,39.4 22.6,44.8 24.8,34.2 17,27 27.6,25.8" fill="' + f('cs') + '" stroke="#b97806" stroke-width=".9" stroke-linejoin="round"/>' +
      '<path d="M14 21A20 20 0 0 1 26 11" stroke="#fff" stroke-opacity=".7" stroke-width="3" stroke-linecap="round" fill="none"/>'
    ),

    roulette: wheelArt(),

    slots: A(
      '<defs>' + lg('sb', '#ff5a6c', '#a8162d') + lg('sw', '#ffffff', '#e4eaf0') + '</defs>' +
      shadow(32, 61, 24, 2.4) +
      '<rect x="5" y="8" width="54" height="50" rx="10" fill="' + f('sb') + '" stroke="#ffc83d" stroke-width="2.4"/>' +
      '<g fill="#fff6c2"><circle cx="14" cy="14" r="1.9"/><circle cx="23" cy="14" r="1.9" fill="#ffc83d"/><circle cx="32" cy="14" r="1.9"/><circle cx="41" cy="14" r="1.9" fill="#ffc83d"/><circle cx="50" cy="14" r="1.9"/></g>' +
      '<rect x="10" y="20" width="38" height="26" rx="4" fill="' + f('sw') + '" stroke="#7a1424" stroke-width="2"/>' +
      '<path d="M23 20v26M35 20v26" stroke="#c8d2dc" stroke-width="1"/>' +
      '<circle cx="15.2" cy="35" r="3.1" fill="#e5384b"/><circle cx="19.2" cy="36" r="3.1" fill="#e5384b"/><path d="M15.2 31.9c1.4-4 3.2-5 5-5.6" stroke="#2fa84f" stroke-width="1.5" fill="none" stroke-linecap="round"/>' +
      '<text x="29" y="39.5" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="800" font-size="15" fill="#e5384b">7</text>' +
      '<rect x="37.5" y="30" width="9" height="7.5" rx="1.8" fill="#ffc83d"/><rect x="38.8" y="31.3" width="6.4" height="1.8" rx=".9" fill="#fff" opacity=".6"/>' +
      '<path d="M52 26h3.5v14" stroke="#d3dbe4" stroke-width="2.6" stroke-linecap="round" fill="none"/><circle cx="55.5" cy="24" r="3.6" fill="#ff4d5e"/><circle cx="54.4" cy="22.9" r="1.1" fill="#fff" opacity=".7"/>' +
      '<rect x="16" y="50" width="26" height="4.2" rx="2.1" fill="#6e1020"/>'
    ),

    hilo: A(
      '<defs>' + lg('hb', '#5584ff', '#2347b8') + '</defs>' +
      shadow(32, 61, 22, 2.4) +
      '<g transform="rotate(-16 22 50)"><rect x="9" y="9" width="29" height="42" rx="4.5" fill="' + f('hb') + '"/><rect x="12.5" y="12.5" width="22" height="35" rx="2.8" fill="none" stroke="#a8c0ff" stroke-width="1"/>' +
      '<path d="M23.5 30l5-5.5-5-5.5-5 5.5z" fill="#a8c0ff" opacity=".7"/></g>' +
      '<g transform="rotate(10 40 50)"><rect x="26" y="11" width="29" height="42" rx="4.5" fill="#fff"/>' +
      '<text x="30.5" y="23" font-family="Arial, Helvetica, sans-serif" font-weight="800" font-size="10.5" fill="#1a2c38">A</text>' +
      '<path d="M40.5 46.5s-7.8-5-7.8-10.6a4.4 4.4 0 0 1 7.8-2.7 4.4 4.4 0 0 1 7.8 2.7c0 5.6-7.8 10.6-7.8 10.6z" fill="#e5384b"/></g>' +
      '<path d="M5 51l5-6 5 6z" fill="#19d24a"/><path d="M5 55l5 6 5-6z" fill="#ff4d5e"/>'
    ),
  };


  // ---- v3 redraws: chicken, coin (heads/tails), plinko ----
  art.chicken = A(
    '<defs>' + lg('cb', '#ffffff', '#d9e0ea') + lg('cc', '#ff6b78', '#cf2540') + lg('cw', '#f3f6fa', '#c3cddb') + lg('cl', '#ffc24a', '#e8870f') + '</defs>' +
    shadow(31, 60.5, 19, 2.6) +
    '<path d="M12 30c-6-1-10-6-10-12 6-1 11 3 13 9z" fill="#c9d2e0"/><path d="M13 35c-7 1-12-3-13-8 6-2 11 1 14 5z" fill="#dde3ee"/><path d="M14 24c-4-3-6-8-4-12 5 1 9 5 9 10z" fill="#e9eef5"/>' +
    '<path d="M26 49v9.5M35 49v9.5" stroke="' + f('cl') + '" stroke-width="3.2" stroke-linecap="round"/>' +
    '<path d="M21.5 59.5h8M30.5 59.5h8" stroke="#e8870f" stroke-width="3" stroke-linecap="round"/>' +
    '<ellipse cx="30" cy="38" rx="19" ry="15" fill="' + f('cb') + '"/>' +
    '<ellipse cx="29" cy="45" rx="13" ry="6" fill="#cdd6e3" opacity=".55"/>' +
    '<path d="M18 36c5-8 19-8 24 3-5 8-19 8-24-3z" fill="' + f('cw') + '" stroke="#b6c1d2" stroke-width=".8"/>' +
    '<path d="M22 37c4-3.5 11-3.5 15 .5M23 40.5c3.5-2.4 9-2.4 12 .3" stroke="#fff" stroke-width="1.2" fill="none" stroke-linecap="round"/>' +
    '<circle cx="46" cy="22" r="10.5" fill="' + f('cb') + '"/>' +
    '<circle cx="39.5" cy="11.5" r="3.6" fill="' + f('cc') + '"/><circle cx="45.8" cy="9.2" r="4.1" fill="' + f('cc') + '"/><circle cx="52" cy="12.4" r="3.4" fill="' + f('cc') + '"/>' +
    '<path d="M55.5 19.5 63 22.8 55.5 26z" fill="#ffb43a"/><path d="M55.5 23.8 62 24l-6.5 3z" fill="#e0861a"/>' +
    '<path d="M54.4 27.6c2.4 1.2 2.8 5.4.4 7.4-2.6-1.4-3.2-5.2-.4-7.4z" fill="' + f('cc') + '"/>' +
    '<circle cx="42.8" cy="25.6" r="2.6" fill="#ffb0ba" opacity=".7"/>' +
    '<circle cx="49" cy="20" r="2.7" fill="#1a2c38"/><circle cx="49.8" cy="19.1" r="1" fill="#fff"/>' +
    '<path d="M44.6 15.5c2-1.3 4.6-1.2 6.4.2" stroke="#9aa6b8" stroke-width="1" fill="none" stroke-linecap="round"/>'
  );

  art.coinflip = A(
    '<defs>' + rg('co', '#fff2b0', '#d98c06', 0.33, 0.25, 0.9) + lg('cs', '#fff6c8', '#e2a117') + lg('cr', '#ffe27a', '#b97806', 0, 0, 1, 1) + '</defs>' +
    shadow(32, 61, 21, 2.4) +
    '<circle cx="32" cy="31" r="27" fill="' + f('cr') + '"/>' +
    '<circle cx="32" cy="31" r="24.4" fill="' + f('co') + '"/>' +
    '<circle cx="32" cy="31" r="21" fill="none" stroke="#b97806" stroke-width="1.2" stroke-dasharray="1.2 1.8" opacity=".6"/>' +
    '<circle cx="32" cy="31" r="17.6" fill="none" stroke="#fff3b8" stroke-width="1.2" opacity=".9"/>' +
    '<path d="M21 38 19.5 24l7 5.2L32 20l5.5 9.2 7-5.2L43 38z" fill="' + f('cs') + '" stroke="#b97806" stroke-width="1" stroke-linejoin="round"/>' +
    '<rect x="21" y="38.5" width="22" height="3.6" rx="1.4" fill="' + f('cs') + '" stroke="#b97806" stroke-width="1"/>' +
    '<circle cx="19.5" cy="23.5" r="1.7" fill="#fff6c8" stroke="#b97806" stroke-width=".7"/><circle cx="32" cy="19.2" r="1.9" fill="#fff6c8" stroke="#b97806" stroke-width=".7"/><circle cx="44.5" cy="23.5" r="1.7" fill="#fff6c8" stroke="#b97806" stroke-width=".7"/>' +
    '<path d="M12 20A22 22 0 0 1 24 9" stroke="#fff" stroke-opacity=".75" stroke-width="3" stroke-linecap="round" fill="none"/>'
  );

  art.coinflipTails = A(
    '<defs>' + rg('tc', '#f4f7fb', '#98a8ba', 0.33, 0.25, 0.9) + lg('tr', '#e9eff6', '#7a8ca0', 0, 0, 1, 1) + '</defs>' +
    '<circle cx="32" cy="32" r="30" fill="' + f('tr') + '"/>' +
    '<circle cx="32" cy="32" r="27.4" fill="' + f('tc') + '"/>' +
    '<circle cx="32" cy="32" r="24" fill="none" stroke="#6c7e92" stroke-width="1.2" stroke-dasharray="1.2 1.8" opacity=".7"/>' +
    '<circle cx="32" cy="32" r="20.6" fill="none" stroke="#fff" stroke-width="1.2" opacity=".9"/>' +
    '<g fill="#5f7388"><circle cx="32" cy="25" r="5.2"/><circle cx="25" cy="32" r="5.2"/><circle cx="39" cy="32" r="5.2"/><circle cx="32" cy="39" r="5.2"/></g>' +
    '<circle cx="32" cy="32" r="3.6" fill="#e4ebf3"/><path d="M32 39c0 5-1 8-4 11" stroke="#5f7388" stroke-width="2" fill="none" stroke-linecap="round"/>' +
    '<path d="M14 22A21 21 0 0 1 26 12" stroke="#fff" stroke-opacity=".8" stroke-width="3" stroke-linecap="round" fill="none"/>'
  );

  art.plinko = A(
    '<defs>' + rg('pb', '#fff7c4', '#e9970a', 0.35, 0.3, 0.8) + lg('pf', '#ffffff', '#cdd8e4') + lg('b1', '#ff6a79', '#c9233a') + lg('b2', '#ffd45c', '#e39a0e') + lg('b3', '#38e86a', '#0e9a3a') + '</defs>' +
    '<path d="M32 2c-2 5 3 7 .5 11" stroke="#fff" stroke-opacity=".45" stroke-width="2" stroke-dasharray="1.5 3" stroke-linecap="round" fill="none"/>' +
    '<g fill="' + f('pf') + '"><circle cx="32" cy="26" r="2.6"/><circle cx="22" cy="18" r="2.6"/><circle cx="42" cy="18" r="2.6"/>' +
    '<circle cx="12" cy="26" r="2.6"/><circle cx="52" cy="26" r="2.6"/><circle cx="22" cy="34" r="2.6"/><circle cx="42" cy="34" r="2.6"/><circle cx="32" cy="42" r="2.6"/><circle cx="12" cy="42" r="2.6"/><circle cx="52" cy="42" r="2.6"/></g>' +
    '<g fill="#000" opacity=".25"><circle cx="32.6" cy="27" r="2.6"/><circle cx="22.6" cy="19" r="2.6"/><circle cx="42.6" cy="19" r="2.6"/></g>' +
    '<circle cx="32" cy="12" r="6.2" fill="#000" opacity=".25" transform="translate(1.2 1.6)"/>' +
    '<circle cx="32" cy="12" r="6.2" fill="' + f('pb') + '"/><circle cx="29.8" cy="9.8" r="2" fill="#fff" opacity=".9"/>' +
    '<rect x="2" y="50" width="11" height="10" rx="3.4" fill="' + f('b1') + '"/><rect x="14.4" y="50" width="11" height="10" rx="3.4" fill="' + f('b2') + '"/>' +
    '<rect x="26.8" y="50" width="10.4" height="10" rx="3.4" fill="' + f('b3') + '"/><rect x="38.6" y="50" width="11" height="10" rx="3.4" fill="' + f('b2') + '"/><rect x="51" y="50" width="11" height="10" rx="3.4" fill="' + f('b1') + '"/>' +
    '<g fill="#fff" opacity=".35"><rect x="3.5" y="51.4" width="8" height="2.4" rx="1.2"/><rect x="15.9" y="51.4" width="8" height="2.4" rx="1.2"/><rect x="28.2" y="51.4" width="7.6" height="2.4" rx="1.2"/><rect x="40.1" y="51.4" width="8" height="2.4" rx="1.2"/><rect x="52.5" y="51.4" width="8" height="2.4" rx="1.2"/></g>'
  );

  art.car = A(
    '<defs>' + lg('k', '#ff6a79', '#b81e35', 0, 0, 1, 0) + '</defs>' +
    '<rect x="14" y="3" width="36" height="58" rx="13" fill="#000" opacity=".3" transform="translate(2 3)"/>' +
    '<rect x="14" y="3" width="36" height="58" rx="13" fill="' + f('k') + '"/>' +
    '<rect x="18" y="14" width="28" height="12" rx="4" fill="#1b2a36"/><rect x="18" y="38" width="28" height="10" rx="4" fill="#1b2a36"/>' +
    '<rect x="18" y="26" width="28" height="12" rx="3" fill="#e0344b"/><path d="M22 6.5h6M36 6.5h6" stroke="#fff6c2" stroke-width="3" stroke-linecap="round"/>' +
    '<path d="M22 57.5h6M36 57.5h6" stroke="#ffb3bb" stroke-width="2.4" stroke-linecap="round"/>'
  );

  art.blackjack = A(
    '<defs>' + lg('bw', '#ffffff', '#dbe3ed') + lg('bb', '#5584ff', '#2347b8') + rg('bc', '#fff4b8', '#e9970a', 0.35, 0.3, 0.8) + '</defs>' +
    shadow(32, 60.5, 22, 2.4) +
    '<g transform="rotate(-14 22 36)"><rect x="6" y="8" width="30" height="44" rx="5" fill="' + f('bb') + '"/><rect x="9.5" y="11.5" width="23" height="37" rx="3" fill="none" stroke="#a8c0ff" stroke-width="1"/><path d="M21 30l5-6-5-6-5 6z" fill="#a8c0ff" opacity=".7"/></g>' +
    '<g transform="rotate(9 42 34)"><rect x="26" y="6" width="30" height="44" rx="5" fill="' + f('bw') + '"/>' +
    '<text x="31" y="21" font-family="Arial, Helvetica, sans-serif" font-weight="800" font-size="13" fill="#1a2c38">A</text>' +
    '<path d="M41 44c-3-2-8-5-8-9a4.2 4.2 0 0 1 8-2 4.2 4.2 0 0 1 8 2c0 4-5 7-8 9z" fill="#1a2c38" transform="translate(0 -3)"/></g>' +
    '<circle cx="14" cy="55" r="6" fill="' + f('bc') + '" stroke="#b97806" stroke-width="1"/><circle cx="14" cy="55" r="3" fill="none" stroke="#fff3b8" stroke-width="1"/>'
  );

  art.keno = A(
    '<defs>' + rg('kg', '#fff4b8', '#e9970a', 0.35, 0.3, 0.85) + rg('kd', '#5c7080', '#2a3b49', 0.35, 0.3, 0.85) + '</defs>' +
    shadow(32, 60, 22, 2.2) +
    (function () {
      let out = '';
      const hit = { '1,0': 7, '0,1': 18, '2,1': 31, '1,2': 40 };
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
        const cx = 14 + c * 18, cy = 14 + r * 18, k = c + ',' + r, on = hit[k];
        out += '<circle cx="' + cx + '" cy="' + cy + '" r="8" fill="' + f(on ? 'kg' : 'kd') + '"/>' +
          '<text x="' + cx + '" y="' + (cy + 3.6) + '" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="800" font-size="10" fill="' + (on ? '#5a3600' : '#a9b8c4') + '">' + (on || [6, 0, 12, 0, 0, 0, 24, 0, 30][r * 3 + c]) + '</text>';
      }
      return out;
    })() +
    '<path d="M57 50l1.2 3.6 3.6 1.2-3.6 1.2L57 59.6l-1.2-3.6-3.6-1.2 3.6-1.2z" fill="#fff"/>'
  );

  art.fortune = (function () {
    const cx = 32, cy = 33, R = 25, n = 8;
    const cols = ['#ff5a6c', '#ffc83d', '#22b8d8', '#19d24a', '#ad46ff', '#ffc83d', '#ff5a6c', '#22b8d8'];
    const pt = (rad, a) => (cx + rad * Math.cos(a)).toFixed(2) + ' ' + (cy + rad * Math.sin(a)).toFixed(2);
    let segs = '';
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * 2 * Math.PI - Math.PI / 2, a1 = ((i + 1) / n) * 2 * Math.PI - Math.PI / 2;
      segs += '<path d="M' + cx + ' ' + cy + ' L' + pt(R, a0) + ' A' + R + ' ' + R + ' 0 0 1 ' + pt(R, a1) + 'Z" fill="' + cols[i] + '" stroke="#fff" stroke-width=".8"/>';
    }
    return A(
      '<defs>' + rg('fh', '#fff4b8', '#c98a10', 0.35, 0.3, 0.8) + '</defs>' +
      shadow(32, 61, 20, 2.4) +
      '<circle cx="32" cy="33" r="28" fill="#3a2a5c"/>' + segs +
      '<circle cx="32" cy="33" r="26.6" fill="none" stroke="#ffe27a" stroke-width="1.6"/>' +
      '<circle cx="32" cy="33" r="6.4" fill="' + f('fh') + '" stroke="#a8730d" stroke-width=".8"/>' +
      '<path d="M32 3.5l-4.4 8.2h8.8z" fill="#fff" stroke="#c9233a" stroke-width="1.4" stroke-linejoin="round"/>' +
      '<path d="M12 18a22 22 0 0 1 11-9" stroke="#fff" stroke-opacity=".5" stroke-width="2.4" stroke-linecap="round" fill="none"/>'
    );
  })();

  const ui = {
    home: U('<path d="M3.5 11 12 4l8.5 7"/><path d="M6 10v9.5h12V10"/><path d="M10 19.5v-5h4v5"/>'),
    grid: U('<rect x="4" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8"/>'),
    crown: U('<path d="M3.5 8.5 7.5 12 12 6l4.5 6 4-3.5-2 10h-13z"/><path d="M6.5 21h11"/>'),
    sliders: U('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'),
    back: U('<path d="M15 5l-7 7 7 7"/>'),
    chevron: U('<path d="M9 5l7 7-7 7"/>'),
    coin: T(
      '<circle cx="12" cy="12" r="10" fill="#ffc83d"/><circle cx="12" cy="12" r="10" fill="none" stroke="#c98a10" stroke-width="1.2"/>' +
      '<circle cx="12" cy="12" r="6.8" fill="none" stroke="#e09b0c" stroke-width="1.3"/>' +
      '<path d="M12 7.6l1.2 2.7 2.9.3-2.2 2 .7 2.9L12 14l-2.6 1.5.7-2.9-2.2-2 2.9-.3z" fill="#e09b0c"/>'
    ),
  };

  const tile = {
    gem: T(
      '<polygon points="2,9.5 9,9.5 12,21" fill="#1a9bc0"/><polygon points="9,9.5 15,9.5 12,21" fill="#4de1ff"/><polygon points="15,9.5 22,9.5 12,21" fill="#2bb3d6"/>' +
      '<polygon points="2,9.5 7,4 9,9.5" fill="#7ce8ff"/><polygon points="7,4 17,4 15,9.5 9,9.5" fill="#cdf8ff"/><polygon points="17,4 22,9.5 15,9.5" fill="#9aeeff"/>'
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

  let uid = 0;
  function artHtml(name) {
    const s = art[name];
    if (!s) return '';
    return s.split('{u}').join('-' + (++uid));
  }

  // Fills every data-art / data-icon element under root that hasn't been filled yet.
  function inject(root) {
    const scope = root || document;
    scope.querySelectorAll('[data-art]').forEach((el) => {
      if (el.dataset.done) return;
      el.innerHTML = artHtml(el.dataset.art);
      el.dataset.done = '1';
    });
    scope.querySelectorAll('[data-icon]').forEach((el) => {
      if (el.dataset.done) return;
      el.innerHTML = ui[el.dataset.icon] || '';
      el.dataset.done = '1';
    });
  }

  window.Icons = { art: art, ui: ui, tile: tile, suit: suit, sym: sym, artHtml: artHtml, inject: inject };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => inject());
  else inject();
})();
