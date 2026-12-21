// Hand-written move visuals that replace generated ones: spinning fountains for every geyser move, and a Bubble Prison whose bubble wraps the foe wherever it really is. Not generated: game.js asks this module before
// the generated fx files (typefx.js / morefx.js / sigfx.js / specfx.js), so their old column geysers and fixed-height bubble are never drawn. Same 240x120 "mockup space" as specfx.js;
// MOVEFIX.world draws one fountain in arena pixels for the Water Spout pillars and the volcano hazard.
const MOVEFIX = (() => {
  const A_X = 46; let GY = 108; const TG = { x: 198, y: 78 };
  const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ph = (t, a, b) => cl((t - a) / (b - a)), lerp = (a, b, k) => a + (b - a) * k;
  const easeO = k => 1 - (1 - k) * (1 - k), easeI = k => k * k, hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  // [dark, mid, light, accent]
  const PAL = {
    water: ['#1d5fb0', '#4fa3f5', '#cdeeff', '#8fd0ff'], fire: ['#a02010', '#ff6a1a', '#ffd34d', '#fff2a0'], poison: ['#5a1a6a', '#a040a0', '#d890e0', '#f0c8ff'], electric: ['#b88a10', '#ffe84d', '#fff6c8', '#ffffff'],
    grass: ['#2a6a1a', '#5ac83a', '#c8ffa0', '#eaffd0'], ice: ['#3a8aa8', '#8fe0ff', '#e6faff', '#ffffff'], ground: ['#6a4a20', '#c0904a', '#f0d8a0', '#fff0cc'], rock: ['#5a5040', '#a09070', '#d8ccb0', '#f4ecd8'],
    psychic: ['#9a2a7a', '#f86aa8', '#ffd0ec', '#ffffff'], normal: ['#7a7a60', '#c0c0a0', '#f0f0e0', '#ffffff'], fighting: ['#8a2018', '#d84a3a', '#ffb0a0', '#ffe0d8'], flying: ['#5a6ab8', '#9ab0f0', '#dde6ff', '#ffffff'],
    bug: ['#5a6a10', '#a8c820', '#e0f080', '#f8ffc0'], ghost: ['#3a2a68', '#7a5ab8', '#c0a8ec', '#ece0ff'], dragon: ['#3a2aa0', '#6a58f0', '#b8b0ff', '#e8e4ff'], dark: ['#2a2030', '#5a4868', '#968aa8', '#d0c8e0'],
    steel: ['#5a6a78', '#9ab0c0', '#dce8f0', '#ffffff'], fairy: ['#c04a8a', '#f898c8', '#ffd8ec', '#ffffff'],
  };
  const pal = ty => PAL[ty] || PAL.water;
  // One fountain: a double helix of water climbing a column, a crown of drops on top and a ring on the floor. H and sc are in art pixels, u is how many screen pixels one art pixel covers, e runs 0..1 over its life.
  function ringU(g, x, gy, e, c1, c2, r, u) {
    if (e <= 0 || e >= 1) return; g.globalAlpha = 1 - e;
    for (const [col, k, th] of [[c1, 1, 2], [c2, .65, 1]]) { const rx = (6 + r * e) * k, ry = (2 + r * .3 * e) * k, n = Math.max(12, Math.floor(rx * 5 * u)); g.fillStyle = col; for (let i = 0; i < n; i++) { const a = i / n * 6.283; g.fillRect(Math.round(x + Math.cos(a) * rx * u), Math.round(gy + Math.sin(a) * ry * u), Math.max(1, th * u), Math.max(1, th * u)); } }
    g.globalAlpha = 1;
  }
  function fountain(g, x, gy, H, t, c, e, u = 1, sc = 1) {
    if (e <= 0 || e >= 1) return; const k = e < .3 ? easeO(e / .3) : e < .7 ? 1 : 1 - easeI((e - .7) / .3), h = H * k; if (h < 2) return;
    const q = (ux, top, w, hh, col) => { g.fillStyle = col; g.fillRect(Math.round(x + ux * u), Math.round(gy - top * u), Math.max(1, Math.round(w * u)), Math.max(1, Math.round(hh * u))); };
    for (let j = 0; j < h; j++) {
      const w = (5 + 3 * Math.sin(j * .09) - 2 * (j / H) + (j > h - 10 ? (j - h + 10) * .25 : 0)) * sc, a = j * .2 - t * 18;
      for (let s = 0; s < 2; s++) { const z = Math.cos(a + s * 3.14), xx = Math.sin(a + s * 3.14) * w, r = (1.5 + (z > 0 ? 1 : 0)) * Math.max(.75, sc); g.globalAlpha = .55 + .45 * z; q(xx - r, j + r, r * 2, r * 2, s ? c[1] : c[2]); if (z > .4) q(xx - 1, j + .5, 1, 1, c[3]); }
      if (j % 5 === 0) { g.globalAlpha = .5; q(-w, j, w * 2, 1, c[1]); }
    }
    g.globalAlpha = 1;
    if (h > 14) for (let i = 0; i < 10; i++) { const a = -3.14 + (i + .5) / 10 * 3.14, r = (10 + 14 * e) * sc; q(Math.cos(a) * r, h - Math.sin(a) * r * .5 - 14 * e * e, 2, 2, i % 2 ? c[3] : c[2]); }
    ringU(g, x, gy, ph(e, 0, .45), c[2], c[3], 20 * sc, u);
  }
  const warn = (g, x, t, a, c) => { const w = ph(t, a - .4, a); if (w > 0 && w < 1) { g.globalAlpha = .6 * w; g.fillStyle = c[3]; const rx = 10 + 6 * Math.sin(t * 14); for (let i = 0; i < 28; i++) { const an = i / 28 * 6.283; g.fillRect(Math.round(x + Math.cos(an) * rx), Math.round(GY + 1 + Math.sin(an) * 2.5), 1, 1); } g.globalAlpha = 1; } };
  const drops = (g, x, e, c, r, n = 14) => { if (e <= 0 || e >= 1) return; for (let i = 0; i < n; i++) { const a = -3.14 + (i + .5) / n * 3.14, d = r * easeO(e) * (.5 + hash(i) * .5); g.fillStyle = i % 2 ? c[3] : c[2]; g.fillRect(Math.round(x + Math.cos(a) * d), Math.round(GY - 4 + Math.sin(a) * d * .7 + 26 * e * e), 3 - e * 2, 3 - e * 2); } };
  const run = (g, t, c, list) => { for (const f of list) { warn(g, f.x, t, f.a, c); fountain(g, f.x, GY, f.H, t, c, ph(t, f.a, f.a + f.d), 1, f.sc); } };
  const wash = (g, t, c, a, b) => { const k = ph(t, .2, .6) * (1 - ph(t, a, b)); if (k > 0) { g.globalAlpha = .1 * k; g.fillStyle = c[1]; g.fillRect(-5000, -5000, 10000, 10000); g.globalAlpha = 1; } };
  // Bubble Prison: the bubble is sized from the foe's sprite and follows its real position (the rules lift it and hold it, see the hold/hover options in game.js)
  const disc = (g, x, y, r, c) => { g.fillStyle = c; r = Math.max(.6, r); const R = Math.floor(r); for (let j = -R; j <= R; j++) { const w = Math.floor(Math.sqrt(r * r - j * j)); g.fillRect(Math.round(x) - w, Math.round(y) + j, w * 2 + 1, 1); } };
  const ellp = (g, x, y, rx, ry, c, th = 1, a0 = 0, a1 = 6.283) => { g.fillStyle = c; const n = Math.max(10, Math.floor(Math.max(rx, ry) * 6)); for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n; g.fillRect(Math.round(x + Math.cos(a) * rx), Math.round(y + Math.sin(a) * ry), th, th); } };
  const ease = k => k * k * (3 - 2 * k);
  const bubR = (t, S) => (Math.max(S.w, S.h) * .64 + 4) * ease(ph(t, .5, .85));
  const bubble = {
    ty: 'water',
    b: (g, t, c, S) => { if (t < .5 || t > 1.85) return; const r = bubR(t, S); g.globalAlpha = .22; disc(g, S.x, S.cy, r, '#8fd0ff'); g.globalAlpha = .14; disc(g, S.x, S.cy + 4, r * .8, '#cdeeff'); g.globalAlpha = 1; },
    f: (g, t, c, S) => {
      for (let i = 0; i < 4; i++) { const a = .15 + i * .1, u = ph(t, a, a + .45); if (u > 0 && u < 1) { const x = lerp(80, S.x, u), y = lerp(74, S.cy, u) - 4 * (14 + i * 4) * u * (1 - u); disc(g, x, y, 4, '#8fd0ff'); disc(g, x - 1, y - 1, 1, '#fff'); } }
      if (t > .5 && t < 1.85) { const r = bubR(t, S), w = 1 + .04 * Math.sin(t * 9), x = S.x, y = S.cy; ellp(g, x, y, r * w, r / w, '#e8fbff', 2); ellp(g, x, y, r * w - 3, r / w - 3, '#8fd0ff', 1, 3.4, 5.2); ellp(g, x - r * .15, y - r * .15, r * .72, r * .72, '#ffffff', 2, 3.6, 4.5); g.fillStyle = '#fff'; g.fillRect(Math.round(x - r * .55), Math.round(y - r * .5), 4, 4); }
      const p = ph(t, 1.85, 2.4); if (p > 0 && p < 1) { const r = Math.max(S.w, S.h) * .64 + 4; for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; g.fillStyle = i % 2 ? '#cdeeff' : '#4fa3f5'; g.fillRect(Math.round(S.x + Math.cos(a) * (r + 6) * easeO(p)), Math.round(S.cy + Math.sin(a) * (r + 6) * easeO(p) + 14 * p * p), 3, 3); } ringU(g, S.x, GY, p, '#cdeeff', '#4fa3f5', 54, 1); }
    },
  };
  // art-pixel timings follow the rules in game.js (hit times) and the old column versions
  const EFF = {
    bubbleprison: bubble,
    'geyserline': { ty: 'water', b: (g, t, c) => wash(g, t, c, 2.1, 2.6), f: (g, t, c) => {
      const xs = [88, 116, 144, 170], er = [.85, .97, 1.09, 1.21], H = [31, 41, 51, 65];
      run(g, t, c, xs.map((x, i) => ({ x, a: er[i], H: H[i], sc: .7, d: .8 })).concat([{ x: TG.x, a: 1.33, H: 78, sc: 1, d: 1 }]));
      const l = ph(t, 2.15, 2.7); drops(g, TG.x, l, c, 56); ringU(g, TG.x, GY, l, c[2], c[3], 70, 1);
    } },
    'torrentgeyser': { ty: 'water', b: (g, t, c) => wash(g, t, c, 2, 2.5), f: (g, t, c) => {
      run(g, t, c, [0, 1, 2].map(i => ({ x: lerp(112, TG.x - 4, i / 2), a: .6 + i * .42, H: [40, 64, 88][i], sc: [.75, .9, 1.1][i], d: .95 })));
    } },
    'lavaplume': { ty: 'fire', b: (g, t, c) => wash(g, t, c, 2, 2.5), f: (g, t, c) => {
      run(g, t, c, [0, 1, 2, 3, 4, 5].map(i => ({ x: lerp(90, TG.x, i / 5), a: .4 + i * .18, H: i === 5 ? 78 : 22 + i * 7, sc: i === 5 ? 1.1 : .7 + i * .04, d: i === 5 ? 1 : .8 })));
    } },
    'toxicgeyser': { ty: 'poison', b: (g, t, c) => wash(g, t, c, 2.2, 2.7), f: (g, t, c) => {
      run(g, t, c, [0, 1, 2, 3].map(i => ({ x: i === 3 ? TG.x - 6 : 100 + i * 32, a: .4 + i * .22, H: [33, 51, 69, 88][i], sc: [.7, .8, .9, 1.1][i], d: 1 })));
    } },
  };
  // ---- Grab, lift and smash: a hand of the type's element (vines for Grass) rises under the foe, closes round it and holds it while the rules in game.js lift it (hold / hover / slam) and drive it down.
  // This only draws: the hand follows the foe's real position and height, so it grips whatever the foe is doing. A few moves have a swing version (left, right, centre) with its own key + 'swing'.
  let IM = {};
  const clamp = cl;
  const px = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
  const fillEll = (g, cx, cy, rx, ry, c) => { g.fillStyle = c; const R = Math.floor(ry); for (let j = -R; j <= R; j++) { const w = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (j * j) / (ry * ry)))); g.fillRect(Math.round(cx) - w, Math.round(cy) + j, w * 2 + 1, 1); } };
  const spr = (g, n, x, y, w, rot = 0, a = 1) => { const im = IM[n]; if (!im || !im.naturalWidth) return; const h = w * im.naturalHeight / im.naturalWidth; g.save(); g.globalAlpha = a; g.translate(Math.round(x), Math.round(y)); if (rot) g.rotate(rot); g.drawImage(im, -w / 2, -h / 2, w, h); g.restore(); };
  const mix = (a, b, k) => { const p = s => [1, 3, 5].map(i => parseInt(s.substr(i, 2), 16)); const x = p(a), y = p(b); return '#' + x.map((v, i) => Math.round(lerp(v, y[i], k)).toString(16).padStart(2, '0')).join(''); };
  const ringM = (g, x, y, e, c1, c2, r) => { if (e <= 0 || e >= 1) return; g.save(); g.globalAlpha = 1 - e; ellp(g, x, y, 6 + r * e, 2 + r * .3 * e, c1, 2); ellp(g, x, y, 3 + r * .65 * e, 1 + r * .2 * e, c2, 1); g.restore(); };
  const haloM = (g, x, y, r, c, a = 1) => { g.save(); g.globalAlpha = .18 * a; disc(g, x, y, r, c); g.globalAlpha = .28 * a; disc(g, x, y, r * .68, c); g.globalAlpha = .5 * a; disc(g, x, y, r * .38, c); g.restore(); };
  const flashM = (g, t, a, b, c, al) => { if (t > a && t < b) { g.save(); g.globalAlpha = al * (1 - (t - a) / (b - a)); g.fillStyle = c; g.fillRect(-5000, -5000, 10000, 10000); g.restore(); } };
  const dustM = (g, x, e, c) => { if (e <= 0 || e >= 1) return; for (let i = 0; i < 10; i++) { const s = i % 2 ? 1 : -1, d = (10 + hash(i) * 30) * easeO(e) * s; g.save(); g.globalAlpha = .7 * (1 - e); disc(g, x + d, GY - 2 - 8 * e * hash(i + 4), 2 + 2.5 * e, c); g.restore(); } };
  const crackM = (g, x, e, c) => { if (e <= 0) return; g.save(); g.globalAlpha = Math.min(1, e * 3) * (1 - ph(e, .7, 1)); for (let s = -1; s <= 1; s += 2) for (let i = 0; i < 3; i++) { let cx = x, cy = GY + 1; for (let k = 0; k < 8; k++) { cx += s * (3 + hash(i * 9 + k) * 4) * Math.min(1, e * 2); cy += (hash(i + k * 3) - .35) * 1.6; px(g, cx, cy, 2, 1, c); } } g.restore(); };
  const lineP = (a, b, n = 12) => { const o = []; for (let i = 0; i <= n; i++) o.push({ x: lerp(a.x, b.x, i / n), y: lerp(a.y, b.y, i / n) }); return o; };
  function matCol(m, dx, y, t, c, w) {
    switch (m) {
      case 'lava': { const s = Math.sin(y * .45 - t * 9 + 1.4 * Math.sin(y * .12)); return s > .3 ? c[3] : s > -.4 ? c[2] : c[1]; }
      case 'water': { const s = Math.sin(y * .55 - t * 7 + dx * .3); return s > .55 ? c[3] : s > 0 ? c[2] : c[1]; }
      case 'ice': return (((y >> 2) + (dx > 0 ? 1 : 0)) & 1) ? (dx < -w * .5 ? c[4] : c[2]) : c[1];
      case 'rock': return ((((dx + 10) >> 2) + (y >> 2) + ((y >> 3) & 1)) % 3 === 0) ? c[1] : ((dx + y) & 7) === 0 ? c[3] : c[2];
      case 'metal': return y % 9 === 0 ? c[0] : dx < -w * .4 ? c[3] : dx < w * .3 ? c[2] : c[1];
      case 'elec': return Math.abs(dx - Math.sin(y * .7 + Math.floor(t * 14) * 3) * w * .5) < 1.2 ? c[4] : dx < 0 ? c[2] : c[1];
      case 'smoke': { const s = Math.sin(y * .35 - t * 5 + dx * .4); return s > .2 ? c[3] : s > -.3 ? c[2] : c[1]; }
      case 'slime': { const s = Math.sin(y * .3 - t * 3 + dx * .2); return s > .6 ? c[3] : s > -.1 ? c[2] : c[1]; }
      case 'bug': return y % 6 < 2 ? c[1] : dx < 0 ? c[3] : c[2];
      case 'scale': return ((dx + ((y >> 1) << 1)) & 7) < 4 ? c[2] : c[1];
      case 'wind': { const s = Math.sin(y * .6 - t * 8 + dx * .8); return s > .5 ? c[4] : s > 0 ? c[3] : c[2]; }
      case 'star': return hash(Math.floor(y / 3) * 7 + dx + Math.floor(t * 4)) > .93 ? c[4] : dx < 0 ? c[3] : c[2];
      default: return y % 11 < 2 ? c[1] : dx < 0 ? c[3] : c[2];
    }
  }
  const finger = (g, pts, th, c) => { for (let pass = 0; pass < 2; pass++) for (let i = 0; i < pts.length; i++) { const r = th / 2 * (1 - .25 * i / pts.length); disc(g, pts[i].x, pts[i].y, pass ? r : r + 1, pass ? c[2] : c[0]); if (pass && i % 3 === 0) disc(g, pts[i].x - r * .25, pts[i].y - r * .3, r * .45, c[3]); } };
  function drawHand(g, x, palmY, curl, t, T) {
    const c = T.pal; g.save(); g.globalAlpha = T.alpha || 1; g.beginPath(); g.rect(-400, -400, 1000, GY + 404); g.clip();
    for (let y = Math.round(palmY); y < GY + 40; y++) { const w = 9.5 + 1.2 * Math.sin(y * .3 + t * 4) + Math.max(0, (palmY + 14 - y) * .12), iw = Math.floor(w); let run = null, x0 = 0; for (let dx = -iw - 1; dx <= iw + 1; dx++) { const col = Math.abs(dx) >= w - .5 ? c[0] : matCol(T.mat, dx, y, t, c, w); if (col !== run) { if (run) px(g, x + x0, y, dx - x0, 1, run); run = col; x0 = dx; } } if (run) px(g, x + x0, y, iw + 2 - x0, 1, run); }
    fillEll(g, x, palmY, 19, 7, c[0]); fillEll(g, x, palmY - 1, 18, 6, c[1]); fillEll(g, x - 3, palmY - 2, 12, 3.5, c[2]);
    const thb = { x: x - 17, y: palmY - 1 }, tt = { x: x - 12 + 4 * curl, y: palmY - 30 + 6 * curl }; finger(g, lineP(thb, { x: x - 19, y: palmY - 16 }, 6).concat(lineP({ x: x - 19, y: palmY - 16 }, tt, 8)), 6, c);
    const xs = [-15, -5, 5, 15];
    for (let i = 0; i < 4; i++) { const bx = x + xs[i], by = palmY - 2, L1 = 31, L2 = 27, k1 = { x: bx + xs[i] * .1 * curl, y: by - L1 }, tip = { x: x + xs[i] * (1 - .85 * curl), y: k1.y - L2 * (1 - .8 * curl) + 10 * curl }; finger(g, lineP({ x: bx, y: by }, k1, 10).concat(lineP(k1, tip, 10)), 8.5, c); disc(g, k1.x, k1.y, 3.4, c[4]); }
    g.restore();
  }
  const bugPx = (g, x, y, c, w) => { px(g, x, y, 4, 4, c); px(g, x - 2, y - 1 + (w ? 1 : 0), 2, 2, '#e8f0ff'); px(g, x + 4, y - 1 + (w ? 0 : 1), 2, 2, '#e8f0ff'); px(g, x + 1, y + 1, 1, 1, '#101008'); };
  const bubblePx = (g, x, y, r, c1, c2) => { ellp(g, x, y, r, r, c1, 1); px(g, x - r * .4, y - r * .5, 1, 1, c2); if (r > 3) px(g, x - r * .2, y - r * .6, 2, 1, c2); };
  function deco(g, t, T, x, y, h) {
    const c = T.pal, k = T.deco; for (let i = 0; i < 8; i++) {
      const p = (t * 1.4 + hash(i + T.seed)) % 1, ox = (hash(i * 3 + 1) - .5) * 38;
      switch (k) {
        case 'embers': px(g, x + ox, y - p * h, 2, 2, p > .6 ? c[4] : c[3]); break;
        case 'drops': px(g, x + ox, y - h * .6 + p * p * h * .6, 2, 3, p > .5 ? c[4] : c[3]); break;
        case 'snow': px(g, x + ox + Math.sin(p * 9 + i) * 3, y - h + p * h, 1 + (i % 2), 1 + (i % 2), '#fff'); break;
        case 'sparks': if (Math.floor(t * 18 + i) % 2) { px(g, x + ox, y - p * h, 1, 4, c[3]); px(g, x + ox + 1, y - p * h + 2, 2, 1, c[4]); } break;
        case 'stones': px(g, x + ox, y - h * .5 + p * p * h * .5, 2, 2, i % 2 ? c[2] : c[1]); break;
        case 'spores': disc(g, x + ox + Math.sin(p * 6 + i) * 2, y - p * h, 1.3, i % 2 ? c[3] : c[2]); break;
        case 'wind': g.save(); g.globalAlpha = 1 - p; ellp(g, x, y - h * .45, 12 + p * 24, 3 + p * 5, c[3], 1, i * .8, i * .8 + 1.1); g.restore(); break;
        case 'stars': if (p < .8) { const s = 1 + (i % 2); px(g, x + ox - s, y - p * h, s * 2 + 1, 1, c[4]); px(g, x + ox, y - p * h - s, 1, s * 2 + 1, c[4]); } break;
        case 'bugs': px(g, x + Math.cos(t * 6 + i * 1.7) * (18 + i * 2), y - h * .5 + Math.sin(t * 7 + i * 2.3) * h * .4, 2, 2, i % 2 ? c[3] : c[4]); break;
        case 'wisps': g.save(); g.globalAlpha = (1 - p) * .8; disc(g, x + ox + Math.sin(p * 5 + i) * 4, y - p * h, 2 + p * 2, c[3]); g.restore(); break;
        case 'smoke': g.save(); g.globalAlpha = (1 - p) * .6; disc(g, x + ox, y - p * h, 2 + p * 3, c[2]); g.restore(); break;
        case 'glint': if ((Math.floor(t * 6) + i) % 5 === 0) { px(g, x + ox * .5 - 2, y - h * .5 + (hash(i) - .5) * h * .5, 5, 1, '#fff'); px(g, x + ox * .5, y - h * .5 + (hash(i) - .5) * h * .5 - 2, 1, 5, '#fff'); } break;
        default: g.save(); g.globalAlpha = (1 - p) * .5; disc(g, x + ox, GY - 2 - p * 8, 2 + p * 2, c[3]); g.restore();
      }
    }
  }
  function impactFx(g, t, im, T, x) {
    const e = ph(t, im.t, im.t + .8); if (e <= 0 || e >= 1) return; const c = T.pal, s = im.s;
    if (T.crater) { g.save(); g.globalAlpha = 1 - ph(e, .5, 1); fillEll(g, x, GY + 2, (22 + 10 * e) * s, 4.5, c[0]); fillEll(g, x, GY + 2, (18 + 8 * e) * s, 3, T.mat === 'lava' ? '#ff7a1a' : c[2]); g.restore(); }
    for (let i = 0; i < 14; i++) { const a = -3.14 + (i + .5) / 14 * 3.14, v = (40 + hash(i) * 34) * s, u = ph(e, 0, .8); g.save(); g.globalAlpha = 1 - ph(e, .5, 1); px(g, x + Math.cos(a) * v * u * .9, GY - 4 + Math.sin(a) * v * u + 56 * u * u * (.6 + hash(i + 7) * .4), 2 + hash(i + 2) * 2, 2 + hash(i + 2) * 2, i % 3 ? c[2] : c[4]); g.restore(); }
    ringM(g, x, GY, ph(t, im.t, im.t + .55), c[3], c[2], 68 * s); ringM(g, x, GY, ph(t, im.t + .06, im.t + .6), c[4], c[1], 46 * s);
    if (T.dustFx) dustM(g, x, e, c[3]); if (T.crackFx) crackM(g, x, ph(t, im.t, im.t + .5), c[3]); flashM(g, t, im.t, im.t + .09, c[4], .3 * Math.min(1, s));
  }
  // theme effects around the hand: the game's own fx sprites erupting when the hand appears, orbiting while it holds the foe and scattering on every smash
  function themeFx(g, t, T, hx, feet, h, end, imps, ixOf) {
    const th = T.th; if (!th) return; const c = T.pal, s = th.s || [], n = th.n || 12, W = th.w || 12, held = t > 1.25 && t < end;
    if (th.kind === 'spikes') { const k = easeO(ph(t, .85, 1.15)) * (1 - ph(t, end, end + .12)); if (k > 0) for (let i = 0; i < 7; i++) { const dx = (i - 3) * 12 + (hash(i) - .5) * 4, hh = (14 + hash(i + 3) * 14) * k; for (let y = 0; y < hh; y += 2) px(g, hx + dx - (hh - y) * .12, GY - y - 2, Math.max(1, (hh - y) * .22), 2, y > hh * .6 ? c[4] : y > hh * .3 ? c[3] : c[2]); } }
    else if (s.length) for (let i = 0; i < n; i++) { const t0 = .9 + hash(i + T.seed) * .2, u = ph(t, t0, t0 + 1.0); if (u <= 0 || u >= 1) continue; const dir = (hash(i * 3 + 1) - .5) * 2, v = 30 + hash(i * 5 + 2) * (th.big ? 70 : 46), x = hx + dir * (8 + hash(i) * 34) * (.4 + u), y = GY - 4 - v * 4 * u * (1 - u); spr(g, s[i % s.length], x, y, W * (.7 + hash(i + 9) * .6), t * 6 * dir + i, u > .75 ? (1 - u) * 4 : 1); }
    if (th.orbit && held && s.length) for (let i = 0; i < 6; i++) { const a = t * 3.2 + i * 1.047, x = hx + Math.cos(a) * 28, y = feet - h * .45 + Math.sin(a) * 10 - Math.sin(a * .5) * 6; spr(g, s[i % s.length], x, y, W * .8, t * 4 + i, .45 + .55 * (Math.sin(a) > 0 ? 1 : .6)); }
    if (th.kind === 'bubbles' && t > .9 && t < end + .4) for (let i = 0; i < 16; i++) { const p = (t * .8 + hash(i + T.seed)) % 1, x = hx + (hash(i * 3 + 1) - .5) * 52 + Math.sin(p * 9 + i) * 3, y = GY - 4 - p * (h + 24), r = 2 + hash(i + 5) * 3.5; if (p > .93) { px(g, x - 3, y, 1, 1, c[4]); px(g, x + 3, y, 1, 1, c[4]); px(g, x, y - 3, 1, 1, c[4]); } else bubblePx(g, x, y, r, c[3], c[4]); }
    if (th.kind === 'swarm' && t > .9 && t < end + .5) for (let i = 0; i < 44; i++) { const a0 = hash(i) * 6.283, sp1 = 2 + hash(i + 3) * 2.5, em = ph(t, .9, 1.35), out = ph(t, end, end + .5), rad = (12 + hash(i + 6) * 30) * (1 + out * 2.2), a = a0 + t * sp1, x = hx + Math.cos(a) * rad * Math.min(1, em * 1.4), y = em < 1 ? GY - 2 - em * (h * .5 + hash(i + 8) * 30) + Math.sin(a * 2) * 4 : feet - h * .5 + Math.sin(a * 1.3) * (h * .45 + out * 20); g.save(); g.globalAlpha = 1 - out * .9; bugPx(g, x, y, i % 3 === 0 ? '#1a1a10' : i % 3 === 1 ? c[3] : c[4], (Math.floor(t * 14) + i) % 2); g.restore(); }
    if (s.length) for (const im of imps) { const u = ph(t, im.t, im.t + .85); if (u <= 0 || u >= 1) continue; for (let i = 0; i < 11; i++) { const a = -3.14 + (i + .5) / 11 * 3.14 + (hash(i + 4) - .5) * .4, v = (36 + hash(i) * 36) * im.s, x = ixOf(im) + Math.cos(a) * v * u, y = GY - 4 + Math.sin(a) * v * u * 1.1 + 58 * u * u; spr(g, s[i % s.length], x, y, W * .9 * (.6 + hash(i + 2) * .6), t * 7 + i, u > .6 ? (1 - u) * 2.5 : 1); } }
  }
  // the looks, one per move key (see the T() rows in game.js); pal = [outline, shade, body, light, core]
  const HT = {
    titanpalm: { type: 'normal', mat: 'plain', deco: 'dust', pal: ['#6a5a3a', '#a89a78', '#d8ccaa', '#f4ecd4', '#ffffff'], dustFx: 1, th: { s: ['impact'], w: 13, n: 6 } },
    magmahand: { type: 'fire', mat: 'lava', deco: 'embers', pal: ['#4a0c04', '#c8300e', '#ff7a1a', '#ffd04a', '#fff6b0'], crater: 1, crackFx: 1, glow: 1, swing: 1, th: { s: ['fireball', 'flareball'], w: 13, orbit: 1 } },
    tidalhand: { type: 'water', mat: 'water', alpha: .9, deco: 'drops', pal: ['#0e2f6a', '#2a78d8', '#58b8ff', '#bfeaff', '#ffffff'], th: { s: ['waterwisp'], w: 13, orbit: 1, kind: 'bubbles', n: 8 } },
    thundergrip: { type: 'electric', mat: 'elec', deco: 'sparks', pal: ['#5a4208', '#c8a010', '#ffe84d', '#fff6c8', '#ffffff'], glow: 1, th: { s: ['electroball', 'lightning'], w: 13, orbit: 1 } },
    glacierhand: { type: 'ice', mat: 'ice', deco: 'snow', pal: ['#1a4a6a', '#5aa8d8', '#a8e4ff', '#e6faff', '#ffffff'], crackFx: 1, th: { s: ['icicle'], w: 11, kind: 'spikes', n: 8 } },
    seismicfist: { type: 'fighting', mat: 'plain', deco: 'dust', pal: ['#4a1008', '#a02a1a', '#d8503a', '#ffa890', '#ffe0d8'], dustFx: 1, crackFx: 1, swing: 1, th: { s: ['fist', 'rock2'], w: 11, n: 8 } },
    toxichand: { type: 'poison', mat: 'slime', deco: 'spores', pal: ['#2a0a3a', '#6a2a8a', '#a040c0', '#d890f0', '#f4d8ff'], th: { s: ['poisonwisp'], w: 12, kind: 'bubbles', n: 7 } },
    quakehand: { type: 'ground', mat: 'rock', deco: 'stones', pal: ['#3a2410', '#8a5a2a', '#c0904a', '#e8c888', '#fff0cc'], crater: 1, dustFx: 1, crackFx: 1, swing: 1, th: { s: ['mudwisp', 'rock1', 'rock3'], w: 15, orbit: 1, big: 1 } },
    galehand: { type: 'flying', mat: 'wind', alpha: .85, deco: 'wind', pal: ['#3a4a98', '#7a90d8', '#b8c8ff', '#e8eeff', '#ffffff'], th: { s: ['feather'], w: 13, orbit: 1, n: 10 } },
    mindgrip: { type: 'psychic', mat: 'smoke', alpha: .88, deco: 'stars', pal: ['#6a1a5a', '#c04a9a', '#f08ad0', '#ffd0f0', '#ffffff'], glow: 1, th: { s: ['shine', 'mistball'], w: 13, orbit: 1 } },
    swarmfist: { type: 'bug', mat: 'bug', deco: 'bugs', pal: ['#2a3a08', '#6a8a18', '#a8c820', '#e0f080', '#f8ffc0'], th: { kind: 'swarm' } },
    boulderfist: { type: 'rock', mat: 'rock', deco: 'stones', pal: ['#3a3226', '#7a6e58', '#a89c80', '#d8ccb0', '#f4ecd8'], crater: 1, dustFx: 1, crackFx: 1, swing: 1, th: { s: ['rock1', 'rock2', 'rock3', 'rocks'], w: 19, orbit: 1, big: 1, n: 14 } },
    phantomhand: { type: 'ghost', mat: 'smoke', alpha: .8, deco: 'wisps', pal: ['#1a1038', '#4a3a88', '#7a5ab8', '#c0a8ec', '#f0e8ff'], glow: 1, th: { s: ['wisp', 'shadowball'], w: 13, orbit: 1 } },
    drakegrip: { type: 'dragon', mat: 'scale', deco: 'embers', pal: ['#14186a', '#3a3ad8', '#6a6af8', '#b8b8ff', '#e8e8ff'], crackFx: 1, glow: 1, swing: 1, th: { s: ['bluefireball'], w: 13, orbit: 1 } },
    shadowhand: { type: 'dark', mat: 'smoke', alpha: .92, deco: 'smoke', pal: ['#0a0810', '#2a2038', '#5a4a70', '#968aa8', '#d0c8e0'], th: { s: ['blackwisp', 'shadowball'], w: 13, orbit: 1 } },
    cranefist: { type: 'steel', mat: 'metal', deco: 'glint', pal: ['#2a3440', '#6a7c8c', '#a8bccc', '#dce8f0', '#ffffff'], crater: 1, crackFx: 1, swing: 1, th: { s: ['greenmetal1'], w: 15, orbit: 1 } },
    starlighthand: { type: 'fairy', mat: 'star', deco: 'stars', pal: ['#6a1a4a', '#d8509a', '#f898c8', '#ffd8ec', '#ffffff'], glow: 1, th: { s: ['petal', 'shine'], w: 12, orbit: 1, n: 14 } },
  };
  const SK = [[1.25, 0, 0], [1.7, 62, 0], [2.0, 66, -36], [2.12, 0, -36], [2.2, 0, -36], [2.45, 52, 34], [2.62, 0, 34], [2.7, 0, 34], [2.95, 70, 0], [3.17, 0, 0]], SIMP = [{ t: 2.12, x: -1, s: .7 }, { t: 2.62, x: 1, s: .7 }, { t: 3.17, x: 0, s: 1.2 }], NIMP = [{ t: 1.97, x: 0, s: 1 }];
  // The grab point is fixed at TL (the moment the game commits it, 0.4 mockup s before the grab) - into the move (the game commits the grab point then); a hand that grabbed follows the foe, one that missed closes on the spot where the foe was.
  const MEMO = {}, memoOf = (S, t) => { let q = MEMO[S.key]; if (!q || t < q.last - .2) q = MEMO[S.key] = { lock: null, imp: [] }; q.last = t; return q; }, TL = .8;
  const handEff = (T, swing) => {
    const imps = swing ? SIMP : NIMP, last = imps[imps.length - 1].t, c = T.pal;
    return { ty: T.type, f: (g, t, _p, S) => {
      const mm = memoOf(S, t), miss = !!S.miss, empty = miss || S.grab === false, hs = clamp(S.h / 57, .7, 1.8), P0 = TG.x, Hx = x => P0 + (x - P0) / hs;
      if (t < TL || mm.lock === null) mm.lock = S.x;
      const hx = miss ? TG.x : empty ? mm.lock : S.x, fx = Hx(hx), feet = empty ? GY : GY + (S.feet - GY) / hs, h = S.h / hs, end = empty ? 2.0 : last, rise = ease(ph(t, .9, 1.25)), sink = ease(ph(t, end + .18, end + .75)), curl = ease(ph(t, 1.15, 1.4)) * (1 - ease(ph(t, end + .03, end + .25)) * .5);
      const list = empty ? [{ t: end, x: 0, s: .5 }] : imps; list.forEach((im, i) => { if (t >= im.t && mm.imp[i] === undefined) mm.imp[i] = hx; });
      const ixOf = im => Hx(mm.imp[list.indexOf(im)] !== undefined ? mm.imp[list.indexOf(im)] : hx);
      g.save(); g.translate(P0, GY); g.scale(hs, hs); g.translate(-P0, -GY);
      if (t > .35 && t < end + .8) { const e = ph(t, .35, .95) * (1 - ph(t, end + .2, end + .8)); if (e > 0) { if (T.mat === 'water') { for (let r = 0; r < 2; r++) ringM(g, fx, GY, ((e + r * .5) % 1) * e, c[3], c[4], 26); } else crackM(g, fx, Math.min(.69, e * .8), c[3]); g.save(); g.globalAlpha = .45 * e; fillEll(g, fx, GY + 1, 24, 4, c[2]); g.restore(); } }
      const palmY = feet + 5 + (1 - rise) * 30 + sink * 30;
      if (t >= .9 && sink < 1) { drawHand(g, fx, palmY, curl, t, T); if (t > 1.2 && t < end) { deco(g, t, T, fx, feet, h + 10); if (T.glow) haloM(g, fx, feet - h * .5, 30, c[2], .45); } }
      for (const im of list) impactFx(g, t, im, T, ixOf(im));
      themeFx(g, t, T, fx, feet, h, end, list, ixOf);
      g.restore();
    } };
  };
  // Grass keeps vines: three coil round the foe, haul it up and whip it down in a burst of leaves
  const GC = ['#1a4510', '#3f9a2a', '#8be04a', '#e0ffb0'];
  const vine = (g, pts, th, cols, leaves) => { const n = pts.length; for (let pass = 0; pass < 3; pass++) for (let i = 0; i < n; i++) { const r = th / 2 * (1 - .4 * i / n); if (pass === 0) disc(g, pts[i].x, pts[i].y, r + 1, cols[0]); else if (pass === 1) disc(g, pts[i].x, pts[i].y, r, cols[1]); else if (i % 3 === 0) disc(g, pts[i].x - r * .3, pts[i].y - r * .3, Math.max(.7, r * .4), cols[2]); } if (leaves) for (let i = 8; i < n - 3; i += 11) { const p = pts[i], s = i % 22 < 11 ? 1 : -1; spr(g, 'leaf' + (1 + (i / 11 | 0) % 2), p.x + s * 5, p.y, 11, s * .9 + .4 * Math.sin(i), .95); } };
  const bez = (a, c, b, n) => { const o = []; for (let i = 0; i <= n; i++) { const u = i / n, v = 1 - u; o.push({ x: v * v * a.x + 2 * u * v * c.x + u * u * b.x, y: v * v * a.y + 2 * u * v * c.y + u * u * b.y }); } return o; };
  const vineHoist = {
    ty: 'grass',
    b: (g, t, _p, S) => { if (S.miss || S.grab === false || t < 1.0 || t > 2.6) return; const hs = clamp(S.h / 57, .7, 1.8); g.save(); g.translate(TG.x, GY); g.scale(hs, hs); g.translate(-TG.x, -GY); const fx = TG.x + (S.x - TG.x) / hs, feet = GY + (S.feet - GY) / hs, h = S.h / hs; g.globalAlpha = 1 - ph(t, 2.3, 2.6); for (const w of [.3, .55, .8]) ellp(g, fx, feet - h * w, S.w / hs / 2 + 3, 3.5, GC[0], 2, 3.14, 6.283); g.restore(); },
    f: (g, t, _p, S) => {
      const mm = memoOf(S, t), hs = clamp(S.h / 57, .7, 1.8), P0 = TG.x; if (t < TL || mm.lock === null) mm.lock = S.x; const miss = !!S.miss || S.grab === false, sx = S.miss ? P0 : S.grab === false ? mm.lock : S.x; g.save(); g.translate(P0, GY); g.scale(hs, hs); g.translate(-P0, -GY);
      const fx = P0 + (sx - P0) / hs, feet = miss ? GY : GY + (S.feet - GY) / hs, h = S.h / hs, fw = S.w / hs, ret = ph(t, 2.3, 2.9), grow = ph(t, .5, 1.0);
      if (t > .35 && t < .6) for (let i = 0; i < 8; i++) px(g, P0 - 24 + i * 7 + (hash(i) - .5) * 3, GY - 3 * ph(t, .35, .6) - hash(i + 2) * 2, 2, 2, GC[2]);
      if (t > .45) crackM(g, fx, ph(t, .45, .9), '#1a1208');
      const roots = [-26, 3, 27], wy = [.3, .55, .8], wx = [-9, 10, -3], whip = Math.sin(ph(t, 1.75, 1.95) * Math.PI), wither = miss ? easeI(ph(t, 1.15, 1.8)) : 0, cols = GC.map((cc, i) => mix(cc, ['#3a2a14', '#6b5226', '#9a8040', '#c8b070'][i], wither));
      for (let i = 0; i < 3; i++) {
        const root = { x: fx + roots[i] * (miss ? .85 : 1), y: GY + 1 }; let tgt; if (!miss) tgt = { x: fx + wx[i], y: feet - h * wy[i] }; else tgt = { x: P0 + wx[i] * 1.6 + Math.sin(t * 5 + i) * 4 * (1 - wither), y: lerp(GY - 56 - i * 5, GY - 3, wither) };
        const u = easeO(grow) * (1 - easeI(ret)), tip = { x: lerp(root.x, tgt.x, u), y: lerp(root.y, tgt.y, u) }; if (u < .03) continue;
        const side = i === 1 ? 1 : -1, ctrl = { x: (root.x + tip.x) / 2 + side * (10 * (1 - u) + 4 + 6 * whip) + Math.sin(t * 9 + i) * 2 * (1 - u), y: (root.y + tip.y) / 2 + 4 };
        vine(g, bez(root, ctrl, tip, Math.max(8, Math.round(Math.hypot(tip.x - root.x, tip.y - root.y) / 1.7))).map((p, k) => ({ x: p.x + Math.sin(k * .38 - t * 7 + i * 2) * 3.2 * Math.min(1, k / 10) * (1 - .5 * u), y: p.y })), 9 - i * .8, cols, true);
      }
      if (!miss && t >= 1.0 && t < 2.6) { const k = 1 - ph(t, 2.3, 2.6); g.save(); g.globalAlpha = k;[.3, .55, .8].forEach((w, j) => { const y = feet - h * w, sl = (j - 1) * 5, rx = fw / 2 + 3; for (let a = 0; a < 3.14; a += .09) disc(g, fx + Math.cos(a) * rx, y + Math.sin(a) * 4 + Math.cos(a) * sl, 2.4, GC[0]); for (let a = 0; a < 3.14; a += .09) { const x = fx + Math.cos(a) * rx, yy = y + Math.sin(a) * 4 + Math.cos(a) * sl; disc(g, x, yy, 1.7, GC[1]); if (a % .27 < .09) disc(g, x - .5, yy - .8, .8, GC[2]); } spr(g, 'leaf1', fx + rx - 1, y - sl - 2, 10, 1.1, k); }); g.restore(); }
      { const e = ph(t, 1.95, 2.7); if (!miss || t > 1.2) { if (t >= 1.95 && mm.imp0 === undefined) mm.imp0 = fx; const ix = mm.imp0 !== undefined ? mm.imp0 : fx; dustM(g, ix, e, '#cdbf9a'); ringM(g, ix, GY, ph(t, 1.95, 2.5), GC[2], GC[3], miss ? 30 : 64); if (!miss) for (let i = 0; i < 12; i++) { const a = -3.14 + (i + .5) / 12 * 3.14, d = 46 * easeO(e); spr(g, 'leaf' + (1 + i % 2), ix + Math.cos(a) * d, GY - 10 + Math.sin(a) * d * .7 + 26 * e * e, 11, a + e * 6, 1 - e); } if (!miss) flashM(g, t, 1.95, 2.05, '#e8ffd0', .3); } }
      g.restore();
    },
  };
  EFF.vinehoist = vineHoist; for (const key in HT) { EFF[key] = handEff(HT[key], false); HT[key].seed = key.length * 5; if (HT[key].swing) EFF[key + 'swing'] = handEff(HT[key], true); }
  return {
    init(imgs) { IM = imgs || {}; },
    has: id => !!EFF[id],
    // c as in SPECFX.move: the caster stands at mockup x 46 and the scale follows the real distance to the foe
    move(layer, id, g, mt, c) {
      const e = EFF[id]; if (!e) return; const fn = layer === 'b' ? e.b : e.f; if (!fn) return;
      const dist = Math.abs(c.tx - c.x), Se = Math.min(c.S * 1.8, Math.max(c.S * .7, dist / 152));
      TG.x = A_X + dist / Se; TG.y = 108 - ((c.gy - c.lift) - c.ty) / Se; GY = 108 + c.lift / Se;
      const k = c.S / Se, fh = (c.fimgH || 67) * k, S = { x: TG.x + (c.fdx || 0) * k, w: (c.fimgW || 54) * k, h: fh, cy: GY + (c.fdy || 0) * k - fh / 2, feet: GY + (c.fdy || 0) * k, miss: !!c.miss, grab: c.grab, key: id + '|' + c.dir + '|' + Math.round(c.x), sw: 75 / Se }; // the foe where it really is right now
      g.save(); g.imageSmoothingEnabled = false; g.translate(c.x, c.gy - c.lift); g.scale(c.dir * Se, Se); g.translate(-A_X, -108);
      try { fn(g, mt, pal(e.ty), S); } finally { g.restore(); }
    },
    // one fountain in arena pixels: hPx tall, e 0..1 over its life, t seconds for the spin
    world(g, x, gy, hPx, t, ty, e, sc = 1.5) { const u = 5; g.save(); g.imageSmoothingEnabled = false; fountain(g, x, gy, hPx / u, t, pal(ty), e, u, sc); g.restore(); },
  };
})();
