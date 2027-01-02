// More looks for the basic ranged shot: small elements, one drawn design per type, and two ground shots. Added to SHOTFX.VARIANTS.
(function () {
if (typeof SHOTFX === 'undefined') return;
const COL = { normal: ['#ffffff', '#ffe66a'], fire: ['#fff2b0', '#ff7a1a'], water: ['#e8fbff', '#3a9bff'], electric: ['#ffffff', '#ffe01a'], grass: ['#b8ff8a', '#2e9e3a'], ice: ['#ffffff', '#7fdcff'], fighting: ['#ffe0b0', '#d0501a'], poison: ['#f0c8ff', '#a030d0'], ground: ['#f5e0a0', '#b07a30'], flying: ['#ffffff', '#9fb8ff'], psychic: ['#ffffff', '#ff6adf'], bug: ['#e8ffa0', '#8ab820'], rock: ['#e8dcc0', '#a89878'], ghost: ['#e2b8ff', '#7a4ac8'], dragon: ['#c8d0ff', '#6a48ff'], dark: ['#d9c6b0', '#9a5a80'], steel: ['#ffffff', '#a8b8d0'], fairy: ['#fff0fa', '#ff9ad8'] };
const TAU = Math.PI * 2, L = (a, b, u) => a + (b - a) * u;
const rnd = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const side = i => i % 2 ? 1 : -1, arc = u => 4 * u * (1 - u), bump = u => Math.max(0, Math.sin(u * Math.PI));

// FX is the game's sprite table; tints are made by blending, so no pixels have to be read
const made = {};
function tint(name, key, mode, col) {
  if (made[key]) return made[key];
  const im = FX[name]; if (!im || !im.naturalWidth) return null;
  const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext('2d');
  g.drawImage(im, 0, 0); g.globalCompositeOperation = mode; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'destination-in'; g.drawImage(im, 0, 0);
  return made[key] = c;
}
const dirt = k => tint('rock' + k, 'dirt' + k, 'multiply', '#e8b070');
const steelStar = () => tint('greenmetal1', 'steel', 'saturation', '#808080');
function spr(g, n, x, y, w, rot = 0, a = 1) {
  const im = typeof n === 'string' ? FX[n] : n, iw = im && (im.naturalWidth || im.width); if (!iw || a <= 0 || w <= 0) return;
  const h = w * (im.naturalHeight || im.height) / iw; g.save(); g.globalAlpha *= a; g.translate(x, y); if (rot) g.rotate(rot); g.drawImage(im, -w / 2, -h / 2, w, h); g.restore();
}
const dot = (g, x, y, r, col, a = 1) => { g.save(); g.globalAlpha *= Math.max(0, a); g.fillStyle = col; g.beginPath(); g.arc(x, y, Math.max(.1, r), 0, TAU); g.fill(); g.restore(); };
const glow = (g, x, y, r, col, a = 1, core = '#ffffff') => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, core); gr.addColorStop(.35, col); gr.addColorStop(1, col + '00'); g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha *= a; g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.restore(); };
const poly = (g, pts, fill, stroke, w = 2) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = w; g.lineJoin = 'round'; g.stroke(); } };
const heart = (g, x, y, s, col) => { g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = col; g.beginPath(); g.moveTo(0, .55); g.bezierCurveTo(-1.3, -.3, -.6, -1.1, 0, -.45); g.bezierCurveTo(.6, -1.1, 1.3, -.3, 0, .55); g.fill(); g.restore(); };
const starPts = (x, y, R, r, rot, n) => Array.from({ length: n * 2 }, (_, i) => { const a = rot + i * Math.PI / n, d = i % 2 ? r : R; return [x + Math.cos(a) * d, y + Math.sin(a) * d]; });
// a jagged line of static from one point to another
function zap(g, x0, y0, x1, y1, seed, amp, w) {
  g.save(); g.globalCompositeOperation = 'lighter'; g.lineJoin = 'miter';
  for (const [col, lw] of [['#ffd400', w * 2.4], ['#ffffff', w]]) {
    g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(x0, y0);
    for (let k = 1; k < 4; k++) g.lineTo(L(x0, x1, k / 4) + (rnd(seed + k) - .5) * amp, L(y0, y1, k / 4) + (rnd(seed + k + 31) - .5) * amp);
    g.lineTo(x1, y1); g.stroke();
  }
  g.restore();
}

// ---- small elements, usually several; path(u, i, G) returns a height, or [progress, height] to change speed
const SIZE = 1.15;
function element(name, ty, n, draw, path = () => 0, o = {}) {
  return { name, spawn(c) { for (let i = 0; i < n; i++) c.sh({ d: i * (o.gap ?? .11), T: o.T || .9, tr: 7, pos: u => { const r = path(u, i, c.G), [x, y] = Array.isArray(r) ? r : [u, r]; return [L(c.X0, c.X1, x), c.Y + y]; }, draw(g, s) { s.hist.forEach(([x, y], k) => dot(g, x, y, (o.tail || 8) * k / 7, COL[ty][1], .35 * k / 7)); g.save(); g.translate(s.x, s.y); g.scale(SIZE, SIZE); g.translate(-s.x, -s.y); draw(g, s, i); g.restore(); } }); } };
}
const ELEMENT = {
  normal: element('Twin Stars', 'normal', 2, (g, s) => { poly(g, starPts(s.x, s.y, 19, 8.5, s.t * 9, 5), '#ffe66a'); poly(g, starPts(s.x, s.y, 9, 4, s.t * 9, 5), '#fff'); }, (u, i) => side(i) * 52 * Math.sin(u * TAU), { gap: 0 }),
  fire: element('Mini Fire Blast', 'fire', 1, (g, s) => { // five flame arms in the classic Fire Blast shape
    const grow = Math.min(1, s.u * 3 + .45);
    for (const [col, fat] of [['#d8261a', 1], ['#ff8a1a', .66], ['#ffe27a', .32]]) for (const [a, len] of [[-90, 38], [180, 38], [0, 38], [122, 48], [58, 48]]) for (let k = 0; k <= 7; k++) { const u = k / 7, r = (a + Math.sin(s.t * 18 + k * 1.3 + a) * 9 * u) * Math.PI / 180; dot(g, s.x + Math.cos(r) * len * u * grow, s.y + Math.sin(r) * len * u * grow, (15 - 10 * u) * fat * grow, col); }
  }, () => 0, { tail: 16, T: 1 }),
  water: element('Water Stream', 'water', 3, (g, s, i) => spr(g, 'waterwisp', s.x, s.y, 46 - i * 6, s.t * 3), (u, i) => Math.sin(u * 11 - i * .9) * 26 * bump(u), { gap: .08 }),
  electric: element('Static Sparks', 'electric', 2, (g, s, i) => {
    const k = Math.floor(s.t * 20) + i * 97;
    for (let j = 1; j < s.hist.length; j += 2) zap(g, s.hist[j - 1][0], s.hist[j - 1][1] + (rnd(k + j) - .5) * 20, s.hist[j][0], s.hist[j][1] + (rnd(k + j + 5) - .5) * 20, k + j * 7, 14, 1);
    glow(g, s.x, s.y, 30, '#ffd400', .7); spr(g, 'electroball', s.x, s.y, 36, s.t * 8);
    for (let j = 0; j < 5; j++) { const a = rnd(k + j * 13) * TAU, r = 24 + rnd(k + j * 17) * 16; zap(g, s.x + Math.cos(a) * 10, s.y + Math.sin(a) * 10, s.x + Math.cos(a) * r, s.y + Math.sin(a) * r, k + j * 41, 13, 1.2); }
  }, (u, i) => side(i) * (Math.floor(u * 9) % 2 ? 40 : -6) * bump(u), { gap: .04, T: .75, tail: 4 }),
  grass: element('Leaf Flutter', 'grass', 4, (g, s, i) => spr(g, i % 2 ? 'leaf1' : 'leaf2', s.x, s.y, 36, s.t * 11 + i), (u, i) => [u + Math.sin(u * 10 + i) * .025 * bump(u), (i - 1.5) * 34 * bump(u) + Math.sin(u * 14 + i * 2) * 14 * (1 - u * u)], { tail: 5, gap: .09 }),
  ice: element('Ice Shards', 'ice', 3, (g, s) => spr(g, 'icicle', s.x, s.y, 58, s.rot), (u, i) => (i - 1) * 66 * bump(u), { gap: 0, tail: 6, T: .75 }),
  fighting: element('One-Two Punch', 'fighting', 2, (g, s) => { g.save(); g.translate(s.x, s.y); g.scale(-1, 1); spr(g, 'fist', 0, 0, 46); g.restore(); }, (u, i) => [u * u, -side(i) * 28 * (1 - u * .7)], { gap: .2, T: .6 }),
  poison: element('Toxic Lobs', 'poison', 2, (g, s) => { dot(g, s.x, s.y, 15, '#8a28b8'); dot(g, s.x + 4, s.y - 5, 5, '#f0c8ff'); spr(g, 'poisonwisp', s.x, s.y, 56, s.t * 4); }, (u, i) => -arc(u) * (i ? 40 : 110), { gap: .14, T: 1.05 }),
  ground: element('Bouncing Rocks', 'ground', 3, (g, s, i) => spr(g, dirt(i + 1), s.x, s.y, 40 - i * 4, s.t * 9 + i), (u, i, G) => { const low = G - 16; if (u < .15) return L(0, low, u / .15); const hop = Math.abs(Math.sin((u - .15) / .85 * Math.PI * 3)) * (62 - i * 12); return L(low, 0, Math.max(0, (u - .8) / .2)) - hop; }, { gap: .13, T: 1.05, tail: 5 }),
  flying: element('Swooping Feathers', 'flying', 2, (g, s) => spr(g, 'feather', s.x, s.y, 48, s.rot + Math.sin(s.t * 14) * .4), (u, i) => arc(u) * (i ? 30 : 70) - bump(u * 2 % 1) * 12, { gap: .16, tail: 6 }),
  psychic: element('Hover Orbs', 'psychic', 3, (g, s) => spr(g, 'mistball', s.x, s.y, 40, s.t * 5), (u, i) => { const h = .4, k = Math.max(0, (u - h) / (1 - h)); return [u < h ? .07 * u / h : .07 + .93 * k * k, (i - 1) * 56 * Math.min(1, u / .2) * (1 - k)]; }, { gap: .12, T: 1.2, tail: 6 }),
  bug: element('Pin Burst', 'bug', 5, (g, s) => { g.save(); g.translate(s.x, s.y); g.rotate(s.rot); g.fillStyle = '#e8ffa0'; g.beginPath(); g.moveTo(16, 0); g.lineTo(-10, -5); g.lineTo(-10, 5); g.fill(); g.fillStyle = '#6a9a10'; g.fillRect(-20, -2, 12, 4); g.restore(); }, (u, i) => (i - 2) * 38 * Math.pow(bump(u), .6), { gap: .05, T: .7, tail: 3 }),
  rock: element('Boulder Drop', 'rock', 2, (g, s, i) => spr(g, 'rock' + (i + 1), s.x, s.y, 56 - i * 8, s.t * 7 + i), (u, i) => -arc(u) * (130 - i * 45), { gap: .2, T: 1.1, tail: 5 }),
  ghost: element('Fading Orbs', 'ghost', 2, (g, s, i) => { g.save(); g.globalAlpha *= .65 + .35 * Math.sin(s.t * 7 + i * 3); spr(g, 'shadowball', s.x, s.y, 46, s.t * 6); g.restore(); }, (u, i) => side(i) * 40 * Math.sin(u * Math.PI * 3), { gap: .07, T: 1.15 }),
  dragon: element('Serpent Flame', 'dragon', 1, (g, s) => { s.hist.forEach(([x, y], k) => spr(g, 'bluefireball', x, y, 14 + k * 5, -Math.PI / 2, .35 + k * .09)); spr(g, 'bluefireball', s.x, s.y, 62, s.rot - Math.PI / 2); }, u => Math.sin(u * Math.PI * 3) * 46 * bump(u), { T: 1 }),
  dark: element('Jaw Wisps', 'dark', 2, (g, s) => { spr(g, 'blackwisp', s.x, s.y, 52, s.t * 5); dot(g, s.x, s.y, 10, '#1a0a1e'); }, (u, i) => side(i) * 74 * (u < .7 ? Math.sin(u / .7 * Math.PI / 2) : 1 - ((u - .7) / .3) ** 2), { gap: 0, tail: 12 }),
  steel: element('Metal Rapid Fire', 'steel', 4, (g, s) => spr(g, steelStar(), s.x, s.y, 34, s.t * 16), (u, i) => side(i) * 10, { gap: .08, tail: 5, T: .55 }),
  fairy: element('Floating Hearts', 'fairy', 3, (g, s, i) => { const k = 1 + Math.sin(s.t * 14 + i) * .12; heart(g, s.x, s.y, 20 * k, '#ff6ac0'); heart(g, s.x - 4, s.y - 4, 7, '#ffe0f2'); }, (u, i) => Math.sin(u * TAU + i * 2) * 34 * bump(u) - arc(u) * 24, { gap: .18, T: 1.2 }),
};

// ---- one drawn design per type: head at (0, 0) flying right, tail = how much path is behind it
const DESIGN = {
  normal: ['Star Shot', (g, t, c, tail) => { for (let i = 3; i > 0; i--) { g.strokeStyle = c[0]; g.globalAlpha = .55 - i * .12; g.lineWidth = 4 - i * .6; g.beginPath(); g.ellipse(-Math.min(tail, i * 22), 0, 5, 8 + i * 5, 0, 0, TAU); g.stroke(); } g.globalAlpha = 1; glow(g, 0, 0, 30, c[1], .6); poly(g, starPts(0, 0, 19, 8, t * 12, 5), '#fff', '#a89a40', 3); dot(g, 0, 0, 4, '#ffe9a0'); }],
  fire: ['Flame Comet', (g, t, c, tail) => { const len = Math.min(tail, 82); for (const [col, h, l] of [['#d8321a', 17, 1], ['#ff8a2a', 12, .82], ['#ffe27a', 7, .58]]) { g.fillStyle = col; g.beginPath(); g.moveTo(-len * l, Math.sin(t * 24) * 6); for (let i = 1; i <= 6; i++) { const u = i / 6; g.lineTo(-len * l * (1 - u), -h * Math.sin(u * 1.9) - Math.sin(t * 30 + i * 2) * 4 * (1 - u)); } g.quadraticCurveTo(h + 6, 0, 0, h); for (let i = 5; i >= 1; i--) { const u = i / 6; g.lineTo(-len * l * (1 - u), h * Math.sin(u * 1.9) + Math.sin(t * 27 + i) * 4 * (1 - u)); } g.fill(); } glow(g, 0, 0, 28, '#ff7a1a', .8); spr(g, 'fireball', 2, 0, 30, Math.PI / 2); for (let i = 0; i < 7; i++) { const p = (t * 2 + i / 7) % 1; dot(g, -p * len * 1.2, Math.sin(i * 5) * 20 * p - p * 10, 3 * (1 - p), '#ffd34d'); } }],
  water: ['Tidal Orb', (g, t, c, tail) => { const len = Math.min(tail, 76); g.lineCap = 'round'; for (const [col, w] of [['#2a6fd8', 13], ['#6cc4ff', 6]]) { g.strokeStyle = col; for (let i = 0; i < 10; i++) { const u = i / 10; g.lineWidth = w * (1 - u) + 1; g.beginPath(); g.moveTo(-len * u, Math.sin(u * 8 - t * 22) * 8 * u); g.lineTo(-len * (u + .1), Math.sin((u + .1) * 8 - t * 22) * 8 * (u + .1)); g.stroke(); } } glow(g, 0, 0, 28, c[1], .55); const gr = g.createRadialGradient(-5, -6, 2, 0, 0, 18); gr.addColorStop(0, '#e8fbff'); gr.addColorStop(.45, '#3a9bff'); gr.addColorStop(1, '#14458f'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 17, 0, TAU); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2.5; for (let i = 0; i < 2; i++) { g.beginPath(); g.arc(0, 0, 12 - i * 5, t * 14 + i * 3, t * 14 + i * 3 + 2.2); g.stroke(); } for (let i = 0; i < 5; i++) { const p = (t * 1.8 + i / 5) % 1; dot(g, -p * len, 8 + p * p * 22, 3.2 * (1 - p), '#8fd0ff'); } }],
  electric: ['Ball Lightning', (g, t, c, tail) => { const len = Math.min(tail, 70), k = Math.floor(t * 18); zap(g, -len, 0, -12, 0, k, 18, 1.6); glow(g, 0, 0, 32, c[1], .8); spr(g, 'electroball', 0, 0, 40, t * 6); for (let i = 0; i < 4; i++) { const a = rnd(k + i * 7) * TAU; zap(g, Math.cos(a) * 10, Math.sin(a) * 10, Math.cos(a) * 31, Math.sin(a) * 27, k * 3 + i * 11, 14, 1); } }],
  grass: ['Leaf Vortex', (g, t, c, tail) => { for (let i = 5; i > 0; i--) spr(g, i % 2 ? 'leaf1' : 'leaf2', -Math.min(tail, i * 16), Math.sin(t * 9 + i * 2) * 10, 24 - i * 2, t * 8 + i, .8 - i * .12); const ring = front => { for (let i = 0; i < 6; i++) { const a = t * 11 + i * TAU / 6, s = Math.sin(a); if ((s > 0) === front) spr(g, i % 2 ? 'leaf1' : 'leaf2', Math.cos(a) * 14, s * 22, 26 + s * 6, a + 1.6); } }; ring(false); glow(g, 0, 0, 26, '#5ed85a', .85, '#eaffd0'); spr(g, 'energyball', 0, 0, 24); ring(true); }],
  ice: ['Crystal Lance', (g, t, c, tail) => { const len = Math.min(tail, 80); for (let i = 0; i < 8; i++) { const p = i / 8; dot(g, -20 - p * len, Math.sin(i * 3 + t * 6) * 6, 10 * (1 - p) + 3, '#bfeaff', .22 * (1 - p)); } glow(g, 0, 0, 30, c[1], .5); poly(g, [[30, 0], [4, -12], [-26, -5], [-18, 0], [-26, 5], [4, 12]], '#8fdcff', '#1f5f8f', 2.5); poly(g, [[30, 0], [4, -12], [-18, 0]], '#e8fbff'); poly(g, [[30, 0], [-18, 0], [4, 12]], '#5fb8ee'); for (let i = 0; i < 3; i++) { const p = (t * 1.5 + i / 3) % 1; g.save(); g.translate(-p * len, (i - 1) * 16); g.rotate(t * 5 + i); g.strokeStyle = '#fff'; g.globalAlpha = 1 - p; g.lineWidth = 1.5; for (let k = 0; k < 3; k++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(-6, 0); g.lineTo(6, 0); g.stroke(); } g.restore(); } }],
  fighting: ['Force Fist', (g, t, c, tail) => { const len = Math.min(tail, 72); g.strokeStyle = '#ffb46a'; g.lineWidth = 3; g.lineCap = 'round'; for (let i = 0; i < 5; i++) { const yy = (i - 2) * 9, p = (t * 3 + i * .37) % 1; g.globalAlpha = 1 - p; g.beginPath(); g.moveTo(-14 - p * len, yy); g.lineTo(-40 - p * len, yy); g.stroke(); } for (let i = 1; i <= 3; i++) { g.globalAlpha = .7 - i * .18; g.lineWidth = 6 - i; g.beginPath(); g.arc(-i * 14, 0, 20 + i * 4, -1.1, 1.1); g.stroke(); } g.globalAlpha = 1; glow(g, 0, 0, 34, '#ff7a1a', .75); g.save(); g.scale(-1, 1); spr(g, 'fist', 0, 0, 38); g.restore(); g.strokeStyle = '#ffe0b0'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 25 + Math.sin(t * 30) * 2, -.9, .9); g.stroke(); }],
  poison: ['Toxic Glob', (g, t, c, tail) => { const len = Math.min(tail, 66); for (let i = 0; i < 6; i++) { const p = (t * 1.6 + i / 6) % 1; dot(g, -12 - p * len, Math.sin(i * 4) * 12 + p * p * 16, 6 * (1 - p) + 1, '#a030d0', 1 - p); } const blob = (r, col, ph) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i <= 24; i++) { const a = i / 24 * TAU, rr = r * (1 + .16 * Math.sin(a * 5 + t * 14 + ph)); g.lineTo(Math.cos(a) * rr * 1.15, Math.sin(a) * rr); } g.fill(); }; glow(g, 0, 0, 30, c[1], .45); blob(19, '#4a1068', 0); blob(15, '#a030d0', 1); blob(8, '#d070f0', 2); for (let i = 0; i < 3; i++) { const p = (t * 2.2 + i / 3) % 1; g.strokeStyle = '#f0c8ff'; g.lineWidth = 1.8; g.beginPath(); g.arc(-6 + i * 7, 8 - p * 18, 2 + p * 3, 0, TAU); g.stroke(); } }],
  ground: ['Sand Burst', (g, t, c, tail) => { const len = Math.min(tail, 78); for (let i = 0; i < 12; i++) { const p = i / 12; dot(g, -8 - p * len, Math.sin(i * 7 + t * 16) * (4 + p * 14), 9 * (1 - p) + 2, i % 2 ? '#d8b878' : '#a8804a', .55 * (1 - p)); } const swirl = front => { g.strokeStyle = '#f5e0a0'; g.lineWidth = 3.5; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(0, 0, 22 + i * 3, 8 + i * 2, (i - 1) * .35, front ? t * 12 % 1 + .2 : Math.PI + .2, front ? 2.6 : TAU - .2); g.stroke(); } }; swirl(false); spr(g, dirt(2), -7, 5, 24, t * 7); spr(g, dirt(3), 9, -6, 20, -t * 9); spr(g, dirt(1), 2, 0, 34, t * 5); swirl(true); }],
  flying: ['Wind Blades', (g, t, c, tail) => { const len = Math.min(tail, 80); g.strokeStyle = '#cfe0ff'; g.lineWidth = 2; for (let i = 0; i < 6; i++) { const p = (t * 2.5 + i / 6) % 1; g.globalAlpha = .8 * (1 - p); g.beginPath(); g.moveTo(-p * len, (i - 2.5) * 8); g.lineTo(-p * len - 30, (i - 2.5) * 8); g.stroke(); } g.globalAlpha = 1; glow(g, 0, 0, 30, c[1], .45); const blade = (bx, by, r, a) => { g.save(); g.translate(bx, by); g.rotate(a); g.fillStyle = '#e8f2ff'; g.strokeStyle = '#7f9ff0'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, r, -1.35, 1.35); g.arc(-r * .55, 0, r * .92, 1.05, -1.05, true); g.closePath(); g.fill(); g.stroke(); g.restore(); }; blade(-20, -11, 13, -.25); blade(-20, 11, 13, .25); blade(2, 0, 23, 0); spr(g, 'feather', -Math.min(tail, 44), Math.sin(t * 8) * 12, 24, t * 5); }],
  psychic: ['Mind Rings', (g, t, c, tail) => { const len = Math.min(tail, 66); for (let i = 3; i > 0; i--) dot(g, -len * i / 3, 0, 11 - i * 2, c[1], .3 - i * .07); glow(g, 0, 0, 34, c[1], .7); const gr = g.createRadialGradient(-3, -4, 1, 0, 0, 13); gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#ff4fc8'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 12, 0, TAU); g.fill(); g.lineWidth = 2.5; for (let i = 0; i < 3; i++) { g.strokeStyle = i === 1 ? '#fff' : '#ff9ae8'; g.beginPath(); g.ellipse(0, 0, 24, 7, t * 6 + i * 1.05, 0, TAU); g.stroke(); } for (let i = 0; i < 4; i++) { const a = -t * 8 + i * 1.57; poly(g, starPts(Math.cos(a) * 30, Math.sin(a) * 18, 5, 1.5, 0, 4), '#fff'); } }],
  bug: ['Swarm Cloud', (g, t, c, tail) => { for (let i = 0; i < 13; i++) { const lag = (i % 5) * 9, a = t * (9 + i % 4 * 2) + i * 2.4, r = 5 + (i * 7) % 17, bx = -Math.min(tail, lag) + Math.cos(a) * r, by = Math.sin(a * 1.3) * r * .85, flap = Math.abs(Math.sin(t * 40 + i)); g.fillStyle = 'rgba(230,250,255,.75)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(bx - 2, by + s * (3 + flap * 2), 4, 2 + flap * 1.6, s * .6, 0, TAU); g.fill(); } glow(g, bx, by, 9, '#a8d820', .8, '#f0ffb0'); dot(g, bx, by, 3.2, '#3a5008'); dot(g, bx + 2.4, by, 1.8, '#e8ff60'); } }],
  rock: ['Meteor Shot', (g, t, c, tail) => { const len = Math.min(tail, 70); for (let i = 0; i < 9; i++) { const p = i / 9; dot(g, -18 - p * len, Math.sin(i * 5) * 9, 10 * (1 - p) + 2, '#b8a888', .45 * (1 - p)); } glow(g, 10, 0, 27, '#ff9a3a', .65); spr(g, 'rock1', 0, 0, 50, t * 8); g.strokeStyle = '#ffc06a'; g.lineWidth = 3.5; g.lineCap = 'round'; g.beginPath(); g.arc(2, 0, 27, -.85, .85); g.stroke(); for (let i = 0; i < 5; i++) { const p = (t * 2 + i / 5) % 1; spr(g, i % 2 ? 'rock2' : 'rock3', -16 - p * len, (i - 2) * 9 * (.4 + p), 12 * (1 - p * .5), t * 10 + i, 1 - p); } }],
  ghost: ['Haunt Wisp', (g, t, c, tail) => { const len = Math.min(tail, 82); const flame = (h, l, col, a) => { g.globalAlpha = a; g.fillStyle = col; g.beginPath(); g.moveTo(h, 0); g.bezierCurveTo(h, -h * 1.25, -h, -h, -len * l * .45, -h * .45 + Math.sin(t * 13) * 5); g.lineTo(-len * l, -h * .2 + Math.sin(t * 11) * 9); g.lineTo(-len * l * .55, Math.sin(t * 15 + 1) * 5); g.lineTo(-len * l * .82, h * .55 + Math.sin(t * 9 + 2) * 7); g.bezierCurveTo(-h, h, h, h * 1.25, h, 0); g.fill(); g.globalAlpha = 1; }; glow(g, 0, 0, 34, '#8a3ae0', .6); flame(21, 1, '#2a0a58', .9); flame(15, .68, '#7a32d0', .9); dot(g, 3, 0, 9, '#c890ff', .6); for (const s of [-1, 1]) { g.save(); g.translate(8, s * 6); g.rotate(s * .5); g.fillStyle = '#fff6a0'; g.beginPath(); g.ellipse(0, 0, 5, 2.6, 0, 0, TAU); g.fill(); g.restore(); } }],
  dragon: ['Dragon Orb', (g, t, c, tail) => { const len = Math.min(tail, 80); for (let i = 7; i > 0; i--) { const p = i / 7; glow(g, -8 - p * len, Math.sin(p * 7 - t * 14) * 8 * p, 18 * (1 - p) + 6, '#5a2fff', .55 * (1 - p * .6), '#b8c0ff'); } glow(g, 0, 0, 34, '#5a2fff', .7); spr(g, 'bluefireball', 0, 0, 44, -Math.PI / 2); }],
  dark: ['Void Orb', (g, t, c, tail) => { const len = Math.min(tail, 70); for (let i = 5; i > 0; i--) dot(g, -len * i / 5, Math.sin(i * 2 + t * 12) * 4, 15 - i * 2.2, '#1a0a22', .55 - i * .08); glow(g, 0, 0, 36, '#8a3aa8', .8, '#c070e0'); dot(g, 0, 0, 15, '#08040c'); g.strokeStyle = '#d890ff'; g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, 17, t * 9, t * 9 + 4.2); g.stroke(); g.strokeStyle = '#ff4a6a'; g.beginPath(); g.arc(0, 0, 22, -t * 7, -t * 7 + 2.4); g.stroke(); for (let i = 0; i < 9; i++) { const p = (t * 1.7 + rnd(i)) % 1, a = i * .7 + p * 3, r = 36 * (1 - p) + 12; dot(g, Math.cos(a) * r, Math.sin(a) * r * .8, 2.4 * p + .6, i % 3 ? '#b060d8' : '#d9c6b0'); } }],
  steel: ['Saw Disc', (g, t, c, tail) => { const len = Math.min(tail, 60); for (let i = 3; i > 0; i--) dot(g, -len * i / 3, 0, 19 - i * 3, '#a8b8d0', .25 - i * .055); glow(g, 0, 0, 30, c[1], .4); const teeth = Array.from({ length: 24 }, (_, i) => { const a = t * 20 + i * TAU / 24, r = i % 3 === 0 ? 24 : i % 3 === 1 ? 17 : 18; return [Math.cos(a) * r, Math.sin(a) * r]; }); const gr = g.createLinearGradient(-18, -18, 18, 18); gr.addColorStop(0, '#f4f8ff'); gr.addColorStop(.5, '#8f9ab4'); gr.addColorStop(1, '#4a5268'); poly(g, teeth, gr, '#262c3c', 2); dot(g, 0, 0, 7, '#30364a'); dot(g, 0, 0, 3, '#e8eeff'); poly(g, starPts(-7 + Math.sin(t * 9) * 4, -8, 9 * Math.abs(Math.sin(t * 7)) + 1, 1.5, 0, 4), '#fff'); g.strokeStyle = '#fff'; g.lineWidth = 2; g.globalAlpha = .7; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(-22, s * 14); g.lineTo(-22 - len * .6, s * 14); g.stroke(); } g.globalAlpha = 1; }],
  fairy: ['Heart Comet', (g, t, c, tail) => { const len = Math.min(tail, 82); for (let i = 1; i <= 5; i++) heart(g, -Math.min(tail, i * 15), Math.sin(t * 10 - i * 1.4) * 9, 9 - i * 1.1, i % 2 ? '#ffc4e8' : '#ff7acc'); glow(g, 0, 0, 36, c[1], .75); const beat = 1 + Math.sin(t * 16) * .08; heart(g, 0, 2, 25 * beat, '#c0307a'); heart(g, 0, 2, 20 * beat, '#ff7acc'); heart(g, -6, -4, 7, '#fff0fa'); for (let i = 0; i < 5; i++) { const p = (t * 1.6 + i / 5) % 1; poly(g, starPts(-p * len, Math.sin(i * 4) * 22, 7 * (1 - p), 1.6, t * 3, 4), '#fff'); } }],
};
const DSIZE = 1.25;
const design = ty => { const [name, draw] = DESIGN[ty]; return { name, spawn(c) { c.sh({ T: .95, tr: 0, big: 1.3, pos: u => [L(c.X0, c.X1, u), c.Y], draw(g, s) { g.save(); g.translate(s.x, s.y); g.rotate(s.rot); g.scale(DSIZE, DSIZE); draw(g, s.t, COL[ty], Math.max(0, s.x) / DSIZE); g.restore(); } }); } }; };

// ---- ground shots: they travel on the floor, and their craters are floor marks (behind the fighters)
const dust = (g, x, y, t, r) => { for (let k = 0; k < 5; k++) { const p = (t * 2.4 + k / 5) % 1; dot(g, x - p * 90, y - 6 - p * 24, r * (.5 + p * .7), '#d8c090', .45 * (1 - p)); } };
const FISSURE = { name: 'Fissure', spawn(c) { c.sh({ T: .8, tr: 0, big: 1.6, ground: 1,
  pos: u => [L(c.X0, c.X1, u), c.G - 24],
  step(q, wx, ly, dir) { if (q.sv.x - (q.mark || 0) < 95) return; q.mark = q.sv.x; IMPACT.add('crack', wx, { ly, k: .5 }); IMPACT.debris(wx, { ly, dir, n: 4, big: 1 }); },
  land(wx, ly) { IMPACT.add('hole', wx, { ly, k: .85 }); IMPACT.debris(wx, { ly, n: 10, big: 3 }); },
  draw(g, s) {
    const y = c.G - 3;
    g.save(); g.translate(s.x, y); g.scale(1, .24); glow(g, 0, 0, 70, '#ff9a2a', .9); g.restore();
    dust(g, s.x, y, s.t, 14);
    for (let k = 0; k < 5; k++) { const p = (s.t * 3 + k * .23) % 1; spr(g, dirt(k % 3 + 1), s.x - k * 17, y - Math.sin(p * Math.PI) * (44 - k * 5), 24 - k * 2, p * 7 + k); }
  } }); } };
const BOULDER = { name: 'Rolling Boulder', spawn(c) { c.sh({ T: .95, tr: 0, big: 1.8, ground: 1,
  pos: u => [L(c.X0, c.X1, u), c.G - 34],
  step(q, wx, ly, dir, dt) { IMPACT.roll(q, wx, dir, ly, dt); if (q.sv.x - (q.mark || 0) < 130) return; q.mark = q.sv.x; IMPACT.add('crack', wx, { ly, k: .4 }); },
  land(wx, ly) { IMPACT.add('hole', wx, { ly, k: .85 }); IMPACT.debris(wx, { ly, n: 12, big: 4 }); },
  draw(g, s) {
    const drop = Math.min(1, s.u * 6), y = L(0, c.G - 34, drop * drop), hop = drop < 1 ? 0 : Math.abs(Math.sin(s.u * Math.PI * 5)) * 14;
    dust(g, s.x, c.G, s.t, 15);
    spr(g, dirt(1), s.x, y - hop, 70, s.x / 34);
  } }); } };

const V = SHOTFX.VARIANTS;
V.ground = V.ground.filter(v => v.name !== 'Earth Spikes');
V.ground.push(FISSURE, BOULDER);
for (const ty in V) if (ELEMENT[ty]) V[ty].push(ELEMENT[ty], design(ty));
})();
