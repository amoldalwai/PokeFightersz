// Event arenas for Survival Waves: two cut-out arenas in front of a live sky (colour, sun or moon, stars, three depths of clouds, light rays, crows, shooting stars)
// whose time of day changes with every wave. Drawn into the game's background canvas by drawBg().
(() => {
  'use strict';
  const PH = [
    { n: 'DAWN', tod: 'dusk', top: '#5d6fb8', bot: '#ffc6a0', sun: [300, 300], warm: 1, stars: .25, cl: ['#ffe4d4', '#dc9c9c'], f: 'sepia(.22) saturate(1.1) brightness(.97)', tint: 'rgba(255,150,90,.10)' },
    { n: 'MORNING', tod: 'day', top: '#4fb2ff', bot: '#d8f0ff', sun: [430, 130], stars: 0, day: 1, cl: ['#ffffff', '#c3d8f0'], f: '', tint: '' },
    { n: 'AFTERNOON', tod: 'day', top: '#5aa4ee', bot: '#ffe8b8', sun: [900, 150], stars: 0, day: 1, cl: ['#fffaf0', '#e6d2b0'], f: 'sepia(.12) saturate(1.05)', tint: 'rgba(255,200,120,.06)' },
    { n: 'DUSK', tod: 'dusk', top: '#46347e', bot: '#ff8c5c', sun: [1010, 290], warm: 1, stars: .3, cl: ['#ffc8a0', '#a85a7a'], f: 'sepia(.35) saturate(1.2) hue-rotate(-12deg) brightness(.92)', tint: 'rgba(255,110,40,.14)' },
    { n: 'NIGHT', tod: 'night', top: '#0a0d2a', bot: '#2c2f66', moon: [880, 110], stars: 1, cl: ['#8590c8', '#252c66'], f: 'brightness(.78) sepia(.35) hue-rotate(185deg)', tint: 'rgba(10,18,70,.22)' },
    { n: 'MIDNIGHT', tod: 'night', top: '#05071a', bot: '#1a2050', moon: [430, 90], stars: 1, cl: ['#5a64a0', '#181e50'], f: 'brightness(.66) sepia(.4) hue-rotate(190deg)', tint: 'rgba(6,10,50,.30)' }];
  // the arena image is drawn at w px wide with its top edge at "top" so the floor line lands on the fighters' feet
  const THEMES = [{ id: 'evruins', name: 'Ruins (Event)', file: 'ev_ruins.png', ev: 1, w: 1430, top: -57 }, { id: 'evstadium', name: 'Stadium (Event)', file: 'ev_stadium.png', ev: 1, w: 1800, top: 34 }];
  const R = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const lerp = (a, b, k) => a + (b - a) * k, cl01 = v => Math.min(1, Math.max(0, v));
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, k) => { const x = typeof a === 'string' ? rgb(a) : a, y = typeof b === 'string' ? rgb(b) : b; return x.map((v, i) => v + (y[i] - v) * k); };
  const css = c => `rgb(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])})`;
  const S = { wave: 1, ph: PH[0], key: '', cur: null, tgt: null, last: 0, spr: null, sprKey: '', sprAt: -9, sun: { x: 300, y: 300, a: 0 }, moon: { x: 880, y: 110, a: 0, r: 42 }, stars: 0, clouds: [], cloudKey: '', va: null, vb: null, vKey: '', vTheme: '', fadeAt: -9, dark: false };
  const over = () => typeof weather !== 'undefined' && weather && (weather.id === 'rain' || weather.id === 'thunder' || weather.id === 'hail');

  function retarget() {
    const P = S.ph, w = S.wave, ek = w < 16 ? 0 : w < 31 ? .5 * cl01((w - 16) / 14) : .6, et = w >= 31 ? '#4a1070' : '#7a1a10', ov = over(), sunny = typeof weather !== 'undefined' && weather && weather.id === 'sun';
    let top = mix(P.top, et, ek), bot = mix(P.bot, et, ek), ct = mix(P.cl[0], et, ek * .6), cb = mix(P.cl[1], et, ek * .6);
    if (ov) { top = mix(top, '#59657a', .45); bot = mix(bot, '#59657a', .36); ct = mix(ct, '#59657a', .4); cb = mix(cb, '#1a1e2a', .4); } else if (sunny) top = mix(top, '#ffb347', .08);
    S.tgt = { top, bot, ct, cb, sunA: P.sun && !ov ? 1 : 0, moonA: P.moon && !ov ? 1 : 0, stars: P.stars * (ov ? .3 : 1) };
    if (P.sun) { S.sun.tx = P.sun[0]; S.sun.ty = P.sun[1]; } if (P.moon) { S.moon.tx = P.moon[0]; S.moon.ty = P.moon[1]; S.moon.tr = w >= 21 ? 65 : 42; }
    if (!S.cur) { S.cur = { top: S.tgt.top.slice(), bot: S.tgt.bot.slice(), ct: S.tgt.ct.slice(), cb: S.tgt.cb.slice() }; S.stars = S.tgt.stars; S.sun.a = S.tgt.sunA; S.moon.a = S.tgt.moonA; if (P.sun) { S.sun.x = S.sun.tx; S.sun.y = S.sun.ty; } if (P.moon) { S.moon.x = S.moon.tx; S.moon.y = S.moon.ty; S.moon.r = S.moon.tr; } }
    S.dens = ov ? [6, 5, 4] : [4, 3, 2]; S.cspd = ov ? 1.35 : 1;
    if (!S.clouds.length) [[0, 20, 42, .5, .25, 9, .6, .1, 6], [1, 50, 48, .9, .3, 15, .85, .28, 5], [2, -14, 56, 1.5, .4, 25, .95, .45, 4]].forEach(([ly, y0, dy, s0, ds, v0, op, par, mx]) => { for (let i = 0; i < mx; i++) S.clouds.push({ ly, i, x0: R(i * 7 + ly * 31) * 2200, y: y0 + (i * dy) % 150 + R(i + 3 + ly) * 18, s: s0 + R(i + 11 + ly) * ds, v: v0 + R(i + ly) * 6, op, par, k: i % 3, vis: i < S.dens[ly] ? 1 : 0 }); });
  }
  function buildSprites() {
    const ct = css(S.cur.ct), cb = css(S.cur.cb), mid = css(mix(S.cur.ct, S.cur.cb, .3));
    if (!S.spr) S.spr = [0, 1, 2].map(() => document.createElement('canvas'));
    S.spr.forEach((c, k) => {
      c.width = 520; c.height = 200; const g = c.getContext('2d'); g.scale(2, 2); const n = 6 + k, B = 78, W0 = 260, ci = [];
      for (let i = 0; i < n; i++) { const t = i / (n - 1), r = 18 + 30 * Math.sin(Math.PI * t) * (.7 + R(k * 7 + i + 3) * .5) + R(i + k) * 6; ci.push([24 + t * (W0 - 48), B - r * .6, r]); }
      g.beginPath(); g.rect(0, 0, W0, B); g.clip(); g.beginPath(); for (const [x, y, r] of ci) { g.moveTo(x + r, y); g.arc(x, y, r, 0, 6.2832); } g.rect(14, B - 26, W0 - 28, 26); g.clip();
      const gr = g.createLinearGradient(0, 0, 0, 100); gr.addColorStop(0, ct); gr.addColorStop(.5, mid); gr.addColorStop(1, cb); g.fillStyle = gr; g.fillRect(0, 0, W0, 100);
      g.globalAlpha = .28; g.fillStyle = cb; g.beginPath(); for (const [x, y, r] of ci) { g.moveTo(x + r * .2 + r * .75, y + r * .45); g.arc(x + r * .2, y + r * .45, r * .75, 0, 6.2832); } g.fill();
    });
  }
  function makeVar(img, th, ph) {
    const w = th.w, h = Math.round(w * img.height / img.width), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
    if (ph.f) g.filter = ph.f; g.drawImage(img, 0, 0, w, h); return c;
  }
  function step() {
    const dt = Math.min(.1, Math.max(0, now - S.last)); S.last = now; const a = 1 - Math.exp(-dt * 1.8), T = S.tgt, C = S.cur;
    let mv = 0; for (const k of ['top', 'bot', 'ct', 'cb']) for (let i = 0; i < 3; i++) { const d = T[k][i] - C[k][i]; mv += Math.abs(d); C[k][i] += d * a; } 
    S.stars += (T.stars - S.stars) * a; S.sun.a += (T.sunA - S.sun.a) * a; S.moon.a += (T.moonA - S.moon.a) * a;
    if (S.sun.tx !== undefined) { S.sun.x += (S.sun.tx - S.sun.x) * a; S.sun.y += (S.sun.ty - S.sun.y) * a; } if (S.moon.tx !== undefined) { S.moon.x += (S.moon.tx - S.moon.x) * a; S.moon.y += (S.moon.ty - S.moon.y) * a; S.moon.r += (S.moon.tr - S.moon.r) * a; }
    const sk = css(C.ct) + css(C.cb); if (sk !== S.sprKey && now - S.sprAt > .25) { S.sprKey = sk; S.sprAt = now; buildSprites(); }
  }
  function paintSky(g, mx, mt, mb, lq, par) {
    const C = S.cur, P = S.ph;
    const sg = g.createLinearGradient(0, -60, 0, 560); sg.addColorStop(0, css(C.top)); sg.addColorStop(1, css(C.bot)); g.fillStyle = sg; g.fillRect(-mx, -mt, W + 2 * mx, H + mt + mb);
    if (S.stars > .02) { g.fillStyle = '#fff'; for (let i = 0; i < 70; i++) { const x = ((i * 137) % 1500) - 100 - par, y = (i * 53) % 330, s = i % 7 ? 2 : 3; g.globalAlpha = S.stars * (.3 + .7 * (.5 + .5 * Math.sin(now * (1.2 + R(i) * 2) + i))); g.fillRect(x, y, s, s); } g.globalAlpha = 1; if (!lq && S.stars > .9) { const t = now % 11; if (t < 1.1) { const u = t / 1.1, x = 980 - u * 460, y = 40 + u * 230, l = g.createLinearGradient(x, y, x + 90, y - 45); l.addColorStop(0, 'rgba(255,255,255,.9)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.strokeStyle = l; g.lineWidth = 2; g.globalAlpha = Math.sin(u * 3.14); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 90, y - 45); g.stroke(); g.globalAlpha = 1; } } }
    if (S.sun.a > .02) {
      const x = S.sun.x - par, y = S.sun.y, w = P.warm ? ['#fff0c0', '#ff9a4a'] : ['#fff6c0', '#ffd34d'];
      if (!lq && !over()) { g.globalAlpha = S.sun.a; const hz = g.createRadialGradient(x, y, 20, x, y, 280); hz.addColorStop(0, 'rgba(255,238,190,.38)'); hz.addColorStop(1, 'rgba(255,238,190,0)'); g.fillStyle = hz; g.fillRect(x - 280, y - 280, 560, 560); }
      g.globalAlpha = S.sun.a; let r = g.createRadialGradient(x, y, 0, x, y, 55); r.addColorStop(0, w[0]); r.addColorStop(.83, w[1]); r.addColorStop(1, 'rgba(255,160,60,0)'); g.fillStyle = r; g.fillRect(x - 60, y - 60, 120, 120); g.globalAlpha = 1;
    }
    if (S.moon.a > .02) {
      const x = S.moon.x - par, y = S.moon.y, r = S.moon.r, big = S.wave >= 21; g.globalAlpha = S.moon.a;
      const h = g.createRadialGradient(x, y, r * .8, x, y, r * 2.3); h.addColorStop(0, big ? 'rgba(255,58,42,.5)' : 'rgba(154,168,255,.4)'); h.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = h; g.fillRect(x - r * 2.4, y - r * 2.4, r * 4.8, r * 4.8);
      const m = g.createRadialGradient(x - r * .3, y - r * .3, 0, x, y, r); if (big) { m.addColorStop(0, '#ffb0a0'); m.addColorStop(.55, '#d8302a'); m.addColorStop(1, '#7a0a0a'); } else { m.addColorStop(0, '#ffffff'); m.addColorStop(.6, '#cfd6ff'); m.addColorStop(1, '#8a93d8'); } g.fillStyle = m; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill(); g.globalAlpha = 1;
    }
  }
  function draw(g, camX, mx, mt, mb, img, procBg) {
    const k0 = S.wave + '|' + (typeof weather !== 'undefined' && weather ? weather.id : '');
    if (k0 !== S.key) { S.key = k0; retarget(); }
    if (!S.spr) buildSprites();
    step(); const C = S.cur, P = S.ph, lq = typeof lowQ !== 'undefined' && lowQ, par = camX * .02;
    paintSky(g, mx, mt, mb, lq, par);
    const WW = W + 2 * mx + 700;
    for (const c of S.clouds) { c.vis += ((c.i < S.dens[c.ly] ? 1 : 0) - c.vis) * .02; if (c.vis < .02 || (lq && c.par < .2)) continue; c.px = (c.px || c.x0) + (c.v * S.cspd) * Math.max(0, Math.min(.2, now - (c.t || now))); c.t = now; const x = ((c.px - camX * c.par) % WW + WW) % WW - mx - 350; g.globalAlpha = c.op * c.vis; g.drawImage(S.spr[c.k], x, c.y, 260 * c.s, 100 * c.s); } g.globalAlpha = 1;
    if (!lq && P.day && !over()) { g.strokeStyle = '#1a1a22'; g.lineWidth = 2.6; g.lineCap = 'round'; for (let i = 0; i < 3; i++) { const x = ((now * (46 + i * 9) + i * 520) % (W + 500)) - 150 - par * 2, y = 70 + i * 38 + Math.sin(now * .8 + i) * 8, f = Math.sin(now * 13 + i * 2) * 6; g.beginPath(); g.moveTo(x - 11, y + f * .3); g.quadraticCurveTo(x - 5, y - 6 + f, x, y); g.quadraticCurveTo(x + 5, y - 6 + f, x + 11, y + f * .3); g.stroke(); } }
    if (img && img !== procBg && img.width) {
      const th = THEMES.find(t => t.id === curTheme.id) || THEMES[0], key = th.id + '|' + P.n;
      if (key !== S.vKey) { S.vb = S.vTheme === th.id ? S.va : null; S.va = makeVar(img, th, P); S.vKey = key; S.vTheme = th.id; S.fadeAt = now; }
      const fade = S.vb ? cl01((now - S.fadeAt) / 1.4) : 1; if (fade >= 1) S.vb = null;
      const tw = th.w, off = Math.floor(camX * .55);
      for (let i = Math.floor((off - mx) / tw); i * tw - off < W + mx; i++) {
        const x = i * tw - off, flip = ((i % 2) + 2) % 2; g.save(); if (flip) { g.translate(x + tw, 0); g.scale(-1, 1); } else g.translate(x, 0);
        for (const [v, al] of S.vb ? [[S.vb, 1], [S.va, fade]] : [[S.va, 1]]) { g.globalAlpha = al; g.drawImage(v, 0, th.top); const bt = th.top + v.height; if (bt < H + mb) g.drawImage(v, 0, v.height - 1, tw, 1, 0, bt - 1, tw, H + mb - bt + 2); }
        g.restore();
      }
      g.globalAlpha = 1;
    }
  }
  window.EVA = { THEMES, draw, wave: () => S.wave, setWave(w) { S.wave = w; S.ph = PH[(w - 1) % 6]; S.key = ''; }, tod: () => S.ph.tod, tint: () => S.ph.tint, name: () => S.ph.n, isEv: t => !!(t && t.ev) };
})();
