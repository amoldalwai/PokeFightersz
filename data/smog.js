// The Smog Cloud look for every cloud, smoke and fog: pixel puffs with a lighter spot, each picture made once and reused.
const SMOG = (() => {
  const cache = new Map();
  const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  function disc(g, x, y, r, c) { g.fillStyle = c; const R = Math.floor(r); for (let j = -R; j <= R; j++) { const w = Math.floor(Math.sqrt(r * r - j * j)); g.fillRect(x - w, y + j, w * 2 + 1, 1); } }
  function sprite(R, main, hi) {
    const key = R + main + hi; let c = cache.get(key); if (c) return c;
    c = document.createElement('canvas'); c.width = c.height = R * 2 + 3; const g = c.getContext('2d'), off = Math.max(1, Math.round(R / 5));
    disc(g, R + 1, R + 1, R, main); disc(g, R + 1 - off, R + 1 - off, R * .55, hi); cache.set(key, c); return c;
  }
  // px = size of one puff pixel in the units of g: 1 inside the 240x120 effect space, PX straight into the arena
  function puff(g, x, y, r, main, hi, a = .65, px = 1) {
    if (a <= 0 || r < .5) return; const R = Math.max(1, Math.round(r / px)), s = sprite(R, main, hi);
    g.save(); g.globalAlpha = Math.min(1, a); g.imageSmoothingEnabled = false; g.drawImage(s, Math.round(x - (R + 1) * px), Math.round(y - (R + 1) * px), s.width * px, s.height * px); g.restore();
  }
  function area(g, cx, cy, hw, hh, t, pal, a = .65, n = 24, r0 = 5, r1 = 14, px = 1) { // n puffs filling an ellipse of half width hw and half height hh
    for (let i = 0; i < n; i++) {
      const r = r0 + hash(i + 3) * (r1 - r0), d = Math.sqrt((i + .5) / n), an = i * 2.39996;
      puff(g, cx + Math.cos(an) * d * Math.max(0, hw - r * .8) + Math.sin(i * 2 + t * 3) * r * .3, cy + Math.sin(an) * d * Math.max(0, hh - r * .8) + Math.cos(i * 3 + t * 2) * r * .3, r, pal[i % 2], pal[2], a, px);
    }
  }
  const PAL = { poison: ['#6a4a84', '#8a64a8', '#a888c8'], sleep: ['#8a6ac0', '#b090e0', '#e2ccff'], para: ['#b8962a', '#e0c23a', '#fff6a0'], smoke: ['#2a2a34', '#45454f', '#6a6a78'] };
  return { puff, area, PAL, PX: 2.4 };
})();
