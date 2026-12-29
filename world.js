// Open world campaign: a generated map with towns, habitats, people and wild Pokemon; fights run through the game's own match (CHL mode 'world').
window.WORLD = (() => {
'use strict';
const $ = id => document.getElementById('w_' + id);
const TS = 56, WT = 280, HT = 210, WW = WT * TS, WH = HT * TS;
let SEED = (Math.random() * 1e6) | 0;
// ---------------------------------------------------------------- images
const IMG = {}, PATHS = {};
const addImgs = (dir, names) => names.forEach(n => PATHS[n] = 'assets/world/' + dir + n + '.png');
addImgs('town/', ['tile_grass', 'tile_grass2', 'tile_grass3', 'tile_flowersA', 'tile_flowersB', 'tile_sand', 'tile_cobble', 'tile_pave', 'tile_water', 'tile_water2', 'tile_water3', 'b_center', 'b_house', 'b_shop', 'tree1', 'tree2', 'pine', 'tree_pink', 'lamp', 'bench', 'board', 'rock', 'bush1', 'bush2', 'fence_white', 'barrel1', 'crate', 'flowerbox', 'mailbox', 'flower_w', 'flower_p', 'flower_y', 'flower_v', 'plant1']);
const DIRS = ['down', 'up', 'left', 'right'];
addImgs('npc/', ['hero_hurt', 'hero_die', ...['boy', 'girl'].flatMap(w => DIRS.flatMap(d => [0, 1, 2, 3].map(i => `${w}_${d}_${i}`))), ...[0, 1].flatMap(r => [0, 1, 2, 3, 4, 5].map(i => `town${r}_${i}`)), ...[0, 1, 2, 3, 4, 5].map(i => `item0_${i}`), ...[0, 1, 2, 3, 4, 5, 6].map(i => `item1_${i}`)]);
let loadP = null; const loadAll = () => loadP || (loadP = Promise.all(Object.entries(PATHS).map(([k, p]) => new Promise(res => { const i = new Image(); i.onload = i.onerror = res; i.src = p; IMG[k] = i; }))));
const PI = {}, pmdImg = (id, a) => { const k = id + a; if (!PI[k]) { const i = new Image(); i.src = `assets/pmd/${id}_${a}.png`; PI[k] = i; } return PI[k]; };
const P8 = {}, img8 = (id, a) => { const k = id + a; if (!P8[k]) { const i = new Image(); i.src = `assets/world/pmd8/${id}_${a}.png`; P8[k] = i; } return P8[k]; }, has8 = id => !!PMD8[id];
const BWI = {}, bwImg = (name, k) => { const key = name + k; if (!BWI[key]) { const i = new Image(); i.src = `assets/bwa/${name}_${k}.png`; BWI[key] = { i, bb: null }; } return BWI[key]; };
let STYLE = 'pmd';
// ---------------------------------------------------------------- random numbers and noise
function h2(x, y, s) { let n = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 2147483629)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }
const sm = t => t * t * (3 - 2 * t);
function vn(x, y, s) { const xi = Math.floor(x), yi = Math.floor(y), xf = sm(x - xi), yf = sm(y - yi), a = h2(xi, yi, s), b = h2(xi + 1, yi, s), c = h2(xi, yi + 1, s), d = h2(xi + 1, yi + 1, s); return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf; }
const fbm = (x, y, s) => vn(x, y, s) * .56 + vn(x * 2, y * 2, s + 1) * .28 + vn(x * 4, y * 4, s + 2) * .16;
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// the map is built from the seed alone, so a saved game rebuilds exactly the same roads, trees and flowers
let GR = Math.random; const grnd = (a, b) => a + GR() * (b - a), gpick = a => a[Math.floor(GR() * a.length)];
// ---------------------------------------------------------------- the world
const BN = ['water', 'beach', 'grassland', 'forest', 'desert', 'snow', 'swamp', 'mountain'], BC = ['#2f7de0', '#e8d9a0', '#6cc24a', '#2e8b3d', '#e0b860', '#f2f6ff', '#6b7a3a', '#8a8a92'];
let BIO, ROAD, SAFE, OBJ, OG, TOWNS, ROUTES, TV, DOORS, HAB = [], PONDM, LAMPS = [];
function biomeAt(tx, ty) {
  const nx = tx / WT, ny = ty / HT; let e = fbm(nx * 11, ny * 11, SEED), m = fbm(nx * 9.5 + 11, ny * 9.5 + 7, SEED + 50); const t = ny * .85 + (fbm(nx * 7 + 5, ny * 7 + 5, SEED + 90) - .5) * .5 + .08;
  const edge = Math.min(tx, ty, WT - 1 - tx, HT - 1 - ty); e -= Math.max(0, 7 - edge) * .055;
  if (e < .33) return 0; if (e < .37) return 1; if (t < .26) return 5; if (e > .70) return 7; if (m < .47 && t > .40) return 4; if (m > .6 && e < .54) return 6; if (m > .52) return 3; return 2;
}
const walk = (tx, ty) => tx >= 0 && ty >= 0 && tx < WT && ty < HT && (BIO[ty * WT + tx] !== 0 || ROAD[ty * WT + tx] === 2);
function genWorld() {
  BIO = new Uint8Array(WT * HT); ROAD = new Uint8Array(WT * HT); SAFE = new Uint8Array(WT * HT); PONDM = new Uint8Array(WT * HT); OBJ = []; OG = new Array(WT * HT); TOWNS = []; ROUTES = []; DOORS = []; HAB = []; LAMPS = []; GR = srand(SEED ^ 0x5bd1e995);
  for (let y = 0; y < HT; y++) for (let x = 0; x < WT; x++) BIO[y * WT + x] = biomeAt(x, y);
  // towns: clear spots on land near fourteen target places
  const targets = [[.5, .5], [.15, .25], [.85, .22], [.18, .8], [.84, .78], [.5, .1], [.5, .9], [.07, .52], [.93, .5], [.32, .36], [.68, .34], [.32, .68], [.68, .66], [.5, .3]], names = ['Hearthvale', 'Mossgate', 'Frostholm', 'Brineport', 'Dustwind', 'Pinecrest', 'Marshwick', 'Stonehaven', 'Willowbrook', 'Emberfall', 'Cloudrest', 'Saltmere', 'Ashgrove', 'Moonhollow'], used = [];
  targets.forEach(([fx, fy], i) => {
    let best = null; for (let r = 0; r < 40 && !best; r++) for (let a = 0; a < 24 && !best; a++) { const cx = Math.round(fx * WT + Math.cos(a / 24 * 6.283) * r * 2), cy = Math.round(fy * HT + Math.sin(a / 24 * 6.283) * r * 1.6); if (cx < 13 || cy < 9 || cx > WT - 14 || cy > HT - 10) continue; let land = 0; for (let y = cy - 7; y <= cy + 7; y++) for (let x = cx - 11; x <= cx + 11; x++) if (BIO[y * WT + x] !== 0) land++; if (land > 23 * 15 * .8 && used.every(u => Math.hypot(u[0] - cx, u[1] - cy) > 26)) best = [cx, cy]; }
    if (!best) return; used.push(best); const T = { cx: best[0], cy: best[1], n: names[i], i: TOWNS.length, X: (best[0] + .5) * TS, Y: (best[1] + .5) * TS, hv: 0 }; TOWNS.push(T);
    for (let y = T.cy - 7; y <= T.cy + 7; y++) for (let x = T.cx - 11; x <= T.cx + 11; x++) { BIO[y * WT + x] = 2; SAFE[y * WT + x] = 1; }
  });
  // roads join the towns (nearest first)
  const done = [TOWNS[0]], todo = TOWNS.slice(1);
  while (todo.length) { let bd = 1e9, bt = null, bf = null; for (const t of todo) for (const f of done) { const d = Math.hypot(t.cx - f.cx, t.cy - f.cy); if (d < bd) { bd = d; bt = t; bf = f; } } carve(bf, bt); done.push(bt); todo.splice(todo.indexOf(bt), 1); }
  for (const T of TOWNS) { for (let x = T.cx - 11; x <= T.cx + 11; x++) { ROAD[(T.cy + 2) * WT + x] = 1; ROAD[(T.cy + 3) * WT + x] = 1; } buildTown(T); }
  carvePonds(); scatter(); placeDens();
}
// seeded random so the same seed gives the same ponds and dens
const srand = s => () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
function carvePonds() {
  const R = srand(SEED + 777), want = Math.round(WT * HT / 480); let made = 0;
  for (let n = 0; n < want * 25 && made < want; n++) {
    const cx = 9 + Math.floor(R() * (WT - 18)), cy = 9 + Math.floor(R() * (HT - 18)), rx = 2.2 + R() * 2, ry = 1.6 + R() * 1.4; if (![2, 3, 6].includes(BIO[cy * WT + cx])) continue;
    let ok = true; for (let y = cy - 6; y <= cy + 6 && ok; y++) for (let x = cx - 8; x <= cx + 8; x++) { const k = y * WT + x; if (SAFE[k] || ROAD[k] || BIO[k] === 0 || BIO[k] === 7) { ok = false; break; } }
    if (!ok || HAB.some(h => h.k === 'pond' && Math.hypot(h.cx - cx, h.cy - cy) < 11)) continue;
    for (let y = cy - 5; y <= cy + 5; y++) for (let x = cx - 7; x <= cx + 7; x++) { const k = y * WT + x, d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2; if (d <= 1) { BIO[k] = 0; PONDM[k] = 1; } else if (d <= 1.9 && BIO[k] !== 0) BIO[k] = 1; }
    HAB.push({ k: 'pond', cx, cy, x: (cx + .5) * TS, y: (cy + .5) * TS, rx, ry, cap: 2, cool: R() * 6 }); made++;
  }
}
function placeDens() {
  const R = srand(SEED + 991), caves = [], bur = [];
  for (let n = 0; n < 40000 && (caves.length < 40 || bur.length < 180); n++) {
    const tx = 4 + Math.floor(R() * (WT - 8)), ty = 4 + Math.floor(R() * (HT - 8)), k = ty * WT + tx, b = BIO[k]; if (SAFE[k] || ROAD[k]) continue;
    if (b === 7 && caves.length < 40 && [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1]].every(([dx, dy]) => BIO[(ty + dy) * WT + tx + dx] === 7) && caves.every(c => Math.hypot(c[0] - tx, c[1] - ty) > 14)) { caves.push([tx, ty]); continue; }
    if ((b === 2 || b === 3 || b === 4) && bur.length < 180 && !(OG[k] && OG[k].length) && bur.every(c => Math.hypot(c[0] - tx, c[1] - ty) > 6)) bur.push([tx, ty, b]);
  }
  for (const [tx, ty] of caves) {
    const x = (tx + .5) * TS, y = (ty + 1) * TS, o = put({ img: null, kind: 'cave', x, y, s: 1, col: [120, 40] }); for (const [dx, dy] of [[-76, 4], [78, 6], [-58, 16], [60, 18]]) put({ img: 'rock', x: x + dx, y: y + dy, s: .45 + R() * .2, col: [30, 12] });
    HAB.push({ k: 'cave', obj: o, x, y: y + 10, cap: 3, cool: R() * 8 });
  }
  for (const [tx, ty, b] of bur) { const x = (tx + .5) * TS, y = (ty + .8) * TS, o = put({ img: null, kind: 'burrow', x, y, s: 1, sand: b === 4 }); HAB.push({ k: 'burrow', obj: o, x, y, cap: 1, cool: R() * 8, bt: b === 4 ? 'd' : b === 3 ? 'f' : 'g' }); }
}
function carve(a, b) {
  const pts = [], mx = Math.round(a.cx + (b.cx - a.cx) * grnd(.3, .7)); const seg = (x0, y0, x1, y1) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let i = 0; i <= n; i++) { const x = Math.round(x0 + (x1 - x0) * i / (n || 1)), y = Math.round(y0 + (y1 - y0) * i / (n || 1)); for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const k = (y + dy) * WT + x + dx; if (x + dx < WT && y + dy < HT) ROAD[k] = BIO[k] === 0 ? 2 : (ROAD[k] || 1); } if (i % 3 === 0) pts.push([(x + 1) * TS, (y + 1) * TS]); } };
  seg(a.cx, a.cy + 2, mx, a.cy + 2); seg(mx, a.cy + 2, mx, b.cy + 2); seg(mx, b.cy + 2, b.cx, b.cy + 2); ROUTES.push({ a: a.i, b: b.i, pts }); ROUTES.push({ a: b.i, b: a.i, pts: pts.slice().reverse() });
}
const put = (o) => { OBJ.push(o); const tx = clamp(Math.floor(o.x / TS), 0, WT - 1), ty = clamp(Math.floor(o.y / TS), 0, HT - 1); (OG[ty * WT + tx] = OG[ty * WT + tx] || []).push(o); return o; };
function buildTown(T) {
  const X = T.X, Y = T.Y, o = (img, dx, dy, s, col, extra) => put({ img, x: X + dx * TS, y: Y + dy * TS, s, col, ...extra });
  const house1 = o('b_house', -6.5, -2.2, 1, [150, 70]), center = o('b_center', 0, -2.2, 1, [160, 70]), shop = o('b_shop', 6.5, -2.2, 1, [155, 70]), house2 = o('b_house', -6.5, 5, 1, [150, 70]), house3 = o('b_house', 6.5, 5, 1, [150, 70]);
  T.doors = { center: { x: center.x, y: center.y + 4 }, shop: { x: shop.x, y: shop.y + 4 }, h1: { x: house1.x, y: house1.y + 4 }, h2: { x: house2.x, y: house2.y + 4 }, h3: { x: house3.x, y: house3.y + 4 } };
  for (const [dx, dy] of [[-2.6, .6], [2.6, .6], [-9.6, .6], [9.6, .6]]) LAMPS.push(o('lamp', dx, dy, .8, [14, 10], { lamp: true }));
  o('bench', -3.4, 2.6, .8, [64, 16]); o('bench', 3.4, 2.6, .8, [64, 16]); T.board = o('board', -3.6, -.2, .7, [36, 12]); o('flowerbox', 2.8, -.5, .7, [60, 14]); o('barrel1', 9, -1.4, .6, [24, 12]); o('crate', 9.9, -1.3, .6, [28, 14]); o('mailbox', -9.2, -1.4, .7, [20, 10]);
  for (let x = -10; x <= 10; x += 2) if (Math.abs(x) > 1.5) o('fence_white', x, 7.6, .75, [118, 14]);
  for (let i = 0; i < 6; i++) o(gpick(['tree1', 'tree2', 'pine']), [-10.4, 10.4, -10.4, 10.4, -9, 9][i], [-6, -6, 3, 3, 7, 7][i], .9, [26, 14]);
}
function scatter() {
  for (let ty = 1; ty < HT - 1; ty++) for (let tx = 1; tx < WT - 1; tx++) {
    const k = ty * WT + tx, b = BIO[k]; if (b === 0 || SAFE[k] || ROAD[k]) continue; const r = h2(tx, ty, 31), r2 = h2(tx, ty, 77), x = (tx + .3 + r2 * .4) * TS, y = (ty + .9) * TS; let img = null, s = .9, col = [26, 14], kind = '';
    if (b === 2) { if (r < .03) img = r < .015 ? 'tree1' : 'tree2'; else if (r < .042) { img = 'bush2'; kind = 'berry'; s = .6; col = [26, 12]; } else if (r2 < .07) put({ img: gpick(['flower_w', 'flower_p', 'flower_y', 'flower_v']), x, y, s: .6 }); }
    else if (b === 3) { if (r < .26) img = r < .1 ? 'pine' : r < .2 ? 'tree1' : r < .25 ? 'tree2' : 'tree_pink'; else if (r < .272) { img = 'bush2'; kind = 'berry'; s = .6; col = [26, 12]; } }
    else if (b === 5) { if (r < .09) img = 'pine'; else if (r < .1) { img = 'rock'; s = .55; col = [44, 18]; } }
    else if (b === 4) { if (r < .03) { img = 'rock'; s = .6; col = [44, 18]; } else if (r < .04) { img = 'bush1'; s = .6; col = [24, 10]; } }
    else if (b === 6) { if (r < .07) { img = 'bush1'; s = .7; col = [26, 10]; } else if (r < .1) img = 'tree2'; }
    else if (b === 7) { if (r < .13) { img = 'rock'; s = .55 + r2 * .5; col = [44 * s / .55 * .9, 18]; } }
    else if (b === 1) { if (r < .008) { img = 'rock'; s = .5; col = [40, 16]; } }
    if (img) { const o = put({ img, x, y, s, col, kind, fruit: true }); if ((b === 2 || b === 3) && /^(tree|pine)/.test(img) && h2(tx, ty, 123) < .1) HAB.push({ k: 'tree', obj: o, x, y, h: IMG[img].height * s * .7, cap: 1, cool: h2(tx, ty, 5) * 8 }); }
  }
}
// tile pictures: the cut tiles have a dark rim of a different width on each side, so it is measured and left out
function tileBox(im) {
  const c = document.createElement('canvas'), W = im.width, H = im.height; c.width = W; c.height = H; const g = c.getContext('2d'); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, W, H).data, L = i => d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11;
  const col = x => { let s = 0; for (let y = 0; y < H; y++) s += L((y * W + x) * 4); return s / H; }, row = y => { let s = 0; for (let x = 0; x < W; x++) s += L((y * W + x) * 4); return s / W; };
  let l = 0, r = 0, t = 0, b = 0; while (l < 10 && col(l) < 105) l++; while (r < 10 && col(W - 1 - r) < 105) r++; while (t < 10 && row(t) < 105) t++; while (b < 10 && row(H - 1 - b) < 105) b++;
  return [l + 1, t + 1, W - l - r - 2, H - t - b - 2];
}
function tileRaw(key) { const im = IMG[key], bx = tileBox(im), c = document.createElement('canvas'); c.width = c.height = TS; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(im, bx[0], bx[1], bx[2], bx[3], 0, 0, TS + 1, TS + 1); return c; }
function meanRGB(cs) { const m = [0, 0, 0]; let n = 0; for (const c of cs) { const d = c.getContext('2d').getImageData(0, 0, TS, TS).data; for (let i = 0; i < d.length; i += 4) { m[0] += d[i]; m[1] += d[i + 1]; m[2] += d[i + 2]; n++; } } return m.map(v => v / n); }
// the cut tiles are lit from the top and dark at the bottom, which shows as a grid: keep only the fine texture, on one shared flat colour that the texture fades into at the edges
function flatTile(c, mean, tint) {
  const g = c.getContext('2d'), im = g.getImageData(0, 0, TS, TS), d = im.data, R = 12, tmp = new Float32Array(TS * TS * 3), lp = new Float32Array(TS * TS * 3);
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) for (let k = 0; k < 3; k++) { let s = 0; for (let u = -R; u <= R; u++) s += d[(y * TS + clamp(x + u, 0, TS - 1)) * 4 + k]; tmp[(y * TS + x) * 3 + k] = s / (2 * R + 1); }
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) for (let k = 0; k < 3; k++) { let s = 0; for (let u = -R; u <= R; u++) s += tmp[(clamp(y + u, 0, TS - 1) * TS + x) * 3 + k]; lp[(y * TS + x) * 3 + k] = s / (2 * R + 1); }
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) { let f = clamp(Math.min(x, y, TS - 1 - x, TS - 1 - y) / 7, 0, 1); f = f * f * (3 - 2 * f); for (let k = 0; k < 3; k++) { const i = (y * TS + x) * 4 + k; d[i] = clamp(mean[k] + (d[i] - lp[(y * TS + x) * 3 + k]) * f, 0, 255); } d[(y * TS + x) * 4 + 3] = 255; }
  g.putImageData(im, 0, 0); if (tint) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = tint; g.fillRect(0, 0, TS, TS); } return c;
}
function makeTiles() {
  const gr = ['tile_grass', 'tile_grass2', 'tile_grass3'], wt = ['tile_water', 'tile_water3', 'tile_water', 'tile_water2'], gm = meanRGB(gr.map(tileRaw)), wm = meanRGB(wt.map(tileRaw)), own = {};
  const mk = (keys, tint, m) => keys.map(k => flatTile(tileRaw(k), m || own[k] || (own[k] = meanRGB([tileRaw(k)])), tint));
  TV = { 0: mk(wt, null, wm), 1: mk(['tile_sand']), 2: [...mk(gr, null, gm), ...mk(['tile_flowersA', 'tile_flowersB'], null, gm)], 3: mk(gr, 'rgba(0,40,0,.30)', gm), 4: mk(['tile_sand'], 'rgba(255,140,30,.20)'), 5: mk(gr, 'rgba(255,255,255,.74)', gm), 6: mk(gr, 'rgba(70,70,10,.45)', gm), 7: mk(['tile_cobble'], 'rgba(0,0,40,.30)'), road: mk(['tile_sand']), roadAlt: mk(['tile_cobble']), bridge: mk(['tile_pave']) };
}
// ---------------------------------------------------------------- the game state
const P = { x: 0, y: 0, dir: 'down', hp: 100, max: 100, coins: 60, balls: 5, great: 0, ultra: 0, potions: 2, berries: 3, repel: 0, map: 0, mv: false, hurtT: 0, dead: 0, deaths: 0, wins: 0, party: new Set(), t: 0, last: 0, run: false };
let T = 0, weather = { id: 'clear', t: 0 }, NPCS = [], WILD = [], ITEMS = [], QUESTS = [], EVENTS = { next: 30, merchant: null, flock: null, chest: null }, ENC = null, FOLLOW = null;
const hourNow = () => (7 + T / 12) % 24, isNight = () => { const h = hourNow(); return h >= 21 || h < 5.5; };
const darkness = () => { const h = hourNow(); return h < 5 ? .74 : h < 7.5 ? .74 * (7.5 - h) / 2.5 : h < 18 ? 0 : h < 21 ? .74 * (h - 18) / 3 : .74; };
// ---------------------------------------------------------------- Pokémon by habitat
const SP = ROSTER_RAW.filter(s => has8(s[0])).map(s => ({ id: s[0], n: s[1], h: s[2].split(' '), t: s[3], tp: s[4], pw: s[5], sp: s[6], w: s[7], d: s[8], key: s[1].toLowerCase() }));
const RARE = new Set([...SP.filter(s => s.w <= 2).map(s => s.id), 25, 133]), FLY = new Set([16, 17, 21, 12, 41, 42, 163, 198, 276, 165, 278]), BT = ['', 'b', 'g', 'f', 'd', 's', 'm', 'r'];
const weighted = pool => { let tot = pool.reduce((s, p) => s + p.w, 0), r = Math.random() * tot, sp = pool[0]; for (const p of pool) { r -= p.w; if (r <= 0) { sp = p; break; } } return sp; };
const weightedBy = (pool, f) => { let tot = pool.reduce((s, p) => s + f(p), 0), r = Math.random() * tot; for (const p of pool) { r -= f(p); if (r <= 0) return p; } return pool[pool.length - 1]; };
// Pokémon outside the habitat roster appear as rare wanderers: one on the whole map at a time, at a random moment, in a biome that fits their type
const LEG = new Set([144, 145, 146, 150, 151, 243, 244, 245, 249, 250, 251, 377, 378, 379, 380, 381, 382, 383, 384, 385, 386, 480, 481, 482, 483, 484, 485, 486, 487, 488, 489, 490, 491, 492, 493]), ROSTER_IDS = new Set(SP.map(s => s.id));
const BYTYPE = { normal: [2, 1], fire: [4, 7], water: 'water', electric: [2, 3], grass: [3, 2], ice: [5], fighting: [7], poison: [6, 3], ground: [4, 7], flying: [2, 7, 1], psychic: [2, 5], bug: [3], rock: [7, 4], ghost: [6, 7], dragon: [7, 5], dark: [6, 3], steel: [7] };
const WANDERERS = POKEDEX.filter(p => has8(p.id) && !ROSTER_IDS.has(p.id)).map(p => { const bst = dexBst(p); return { id: p.id, n: nm(p.name), key: p.name, h: [], t: 'any', tp: p.id % 2 ? 'neutral' : 'aggressive', pw: clamp(Math.round(bst / 28), 8, 30), sp: clamp(Math.round(90 + p.spe * .6), 90, 210), w: 1, d: bst < 360 ? 'Easy' : bst < 480 ? 'Normal' : 'Hard', wander: true, bst, ty: p.types[0], ww: LEG.has(p.id) ? 1 : bst < 420 ? 30 : bst < 520 ? 12 : 4 }; });
const ALLSP = SP.concat(WANDERERS);
// base catch chance of a plain Poké Ball, the chance that a failed throw makes it flee, and the Research points a repeat catch pays
function tierOf(sp) {
  if (sp.wander) return LEG.has(sp.id) ? { base: .004, flee: .35, pts: 400, nm: 'LEGENDARY' } : sp.bst >= 520 ? { base: .008, flee: .35, pts: 250, nm: 'VERY RARE' } : sp.bst >= 420 ? { base: .015, flee: .32, pts: 160, nm: 'RARE' } : { base: .025, flee: .28, pts: 90, nm: 'RARE' };
  return sp.w >= 7 ? { base: .12, flee: .15, pts: 20, nm: 'COMMON' } : sp.w >= 4 ? { base: .06, flee: .2, pts: 40, nm: 'UNCOMMON' } : { base: .025, flee: .28, pts: 90, nm: 'RARE' };
}
const BALLS = { ball: { n: 'POKE', m: 1 }, great: { n: 'GREAT', m: 1.5 }, ultra: { n: 'ULTRA', m: 2.2 } };
const frameIdx = (d, t) => { const tot = d.reduce((a, b) => a + b, 0); let x = t % tot, i = 0; while (i < d.length - 1 && x >= d[i]) { x -= d[i]; i++; } return i; };
const inTown = (x, y) => SAFE[clamp(Math.floor(y / TS), 0, HT - 1) * WT + clamp(Math.floor(x / TS), 0, WT - 1)] === 1;
// 8 directions: sheet rows run down, down-right, right, up-right, up, up-left, left, down-left
const ROWS8 = [2, 1, 0, 7, 6, 5, 4, 3], rowOf = (dx, dy) => ROWS8[(Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8];
const waterAt = (x, y) => { const tx = Math.floor(x / TS), ty = Math.floor(y / TS); return tx >= 0 && ty >= 0 && tx < WT && ty < HT && BIO[ty * WT + tx] === 0 && ROAD[ty * WT + tx] !== 2; };
function drawP8(g, id, anim, at, row, px, py, s) {
  const I = PMD8[id], a = I[anim] ? anim : 'Idle', inf = I[a], im = img8(id, a); if (!im.complete || !im.naturalWidth) return; const idx = frameIdx(inf.d, at), bb = inf.bb;
  g.drawImage(im, idx * inf.w, row * inf.h, inf.w, inf.h, px - (bb[0] + bb[2]) / 2 * s, py - bb[3] * s, inf.w * s, inf.h * s);
}
// PokemonDB animated sprites: a front view and a back view that loops in place, so side views mirror the front
function drawBw(g, id, name, at, row, px, py, k, mv) {
  const I = BWA[id]; if (!I) return drawP8(g, id, mv ? 'Walk' : 'Idle', at, row, px, py, k); const back = row >= 3 && row <= 5, kind = back ? 'back' : 'front', inf = I[kind], rec = bwImg(name, kind), im = rec.i; if (!inf || !im.complete || !im.naturalWidth) return;
  if (!rec.bb) { const c = document.createElement('canvas'); c.width = inf.w; c.height = inf.h; const x = c.getContext('2d'); x.drawImage(im, 0, 0, inf.w, inf.h, 0, 0, inf.w, inf.h); let b = null; try { b = x.getImageData(0, 0, inf.w, inf.h).data; } catch (e) { } let x0 = inf.w, x1 = 0, y0 = inf.h, y1 = 0; if (b) for (let y = 0; y < inf.h; y++) for (let xx = 0; xx < inf.w; xx++) if (b[(y * inf.w + xx) * 4 + 3] > 20) { x0 = Math.min(x0, xx); x1 = Math.max(x1, xx); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } rec.bb = x1 > x0 ? [x0, x1, y0, y1] : [0, inf.w, 0, inf.h]; }
  const P = PMD8[id].Idle, s = (P.bb[3] - P.bb[1]) * k / (rec.bb[3] - rec.bb[2] + 1), idx = frameIdx(inf.d, at * 1.6), flip = !back && row >= 1 && row <= 3, hop = mv ? Math.abs(Math.sin(at / 4)) * 6 : 0, cx = (rec.bb[0] + rec.bb[1] + 1) / 2 * s;
  g.save(); g.translate(px, py - hop); if (flip) g.scale(-1, 1); g.drawImage(im, idx * inf.w, 0, inf.w, inf.h, -cx, -(rec.bb[3] + 1) * s, inf.w * s, inf.h * s); g.restore();
}
function drawCreature(g, sp, st, at, row, px, py) {
  const mv = st === 'walk' || st === 'flee' || st === 'chase' || st === 'emerge' || st === 'home'; if (STYLE === 'pdb') drawBw(g, sp.id, sp.key, at, row, px, py, 1.7, mv); else drawP8(g, sp.id, mv ? 'Walk' : 'Idle', at * (st === 'chase' || st === 'flee' ? 1.6 : 1), row, px, py, 1.7);
}
// collisions
function blocked(x, y, w = 9, objOnly = false) {
  if (!objOnly) for (const [dx, dy] of [[-w, 0], [w, 0], [-w, -7], [w, -7]]) if (!walk(Math.floor((x + dx) / TS), Math.floor((y + dy) / TS))) return true;
  const tx = Math.floor(x / TS), ty = Math.floor(y / TS);
  for (let yy = ty - 1; yy <= ty + 2; yy++) for (let xx = tx - 2; xx <= tx + 2; xx++) { const L = OG[yy * WT + xx]; if (!L) continue; for (const o of L) if (o.col && !o.gone) { const rx = o.x - o.col[0] / 2, ry = o.y - o.col[1]; if (x + w > rx && x - w < rx + o.col[0] && y > ry && y - 7 < ry + o.col[1]) return true; } }
  return false;
}
// ---------------------------------------------------------------- people with a life
const FOLK = ['town0_0', 'town0_1', 'town0_2', 'town0_3', 'town0_4', 'town1_3', 'town1_4', 'town1_5'], WALKERS = [{ pre: 'girl' }, { pre: 'boy', f: 'brightness(.82) saturate(1.1)' }, { pre: 'girl', f: 'brightness(1.12)' }, { pre: 'boy', f: 'hue-rotate(-18deg) saturate(1.2)' }, { pre: 'girl', f: 'hue-rotate(14deg) saturate(.9)' }, { pre: 'boy', f: 'sepia(.35) brightness(.95)' }, { pre: 'girl', f: 'saturate(.65) brightness(1.05)' }, { pre: 'boy', f: 'hue-rotate(10deg) brightness(1.1)' }]; // small shifts only: a big hue turn paints the skin blue
const GOSSIP = ['I saw a Snorlax asleep on the forest road. Do not wake it!', 'Rattata bite when you ignore them. Keep a berry for them.', 'The merchant on the road sells cheap potions.', 'At night the Zubat come out of the mountains.', 'Rain brings the water Pokémon to the shore.', 'The shop closes at nine. Do not be late!', 'Trainers watch the roads. If you see a "!" get ready.', 'My Meowth steals coins at night. I swear.', 'Between 22:00 and 04:30 ghost Pokémon walk the roads. Stay in a town after dark!', 'Gastly and Haunter drift through walls. Only the towns keep them out.', 'It is a long way to the other towns. The Nurse can send you to any town you have visited.'];
function mkNpc(role, T, extra) { const wk = role === 'villager' || role === 'traveler' || role === 'trainer' ? pick(WALKERS) : null; return { k: 'npc', role, x: T.X, y: T.Y + 60, tw: T.i, spr: wk ? { t: 'anim', ...wk } : { t: 'bob', img: pick(FOLK) }, dir: 'down', at: Math.random() * 6, st: 'idle', t: rnd(0, 2), tx: T.X, ty: T.Y, inside: false, name: pick(['Ana', 'Ben', 'Cora', 'Dan', 'Eli', 'Faye', 'Gus', 'Hana', 'Ivo', 'Jo']), ...extra }; }
function genNpcs() {
  NPCS = []; for (const T of TOWNS) {
    const c = T.doors.center, s = T.doors.shop; NPCS.push(mkNpc('nurse', T, { x: c.x + 46, y: c.y + 6, spr: { t: 'bob', img: 'town0_4' }, fixed: true, name: 'Nurse Rose', por: 'red' }), mkNpc('shopkeeper', T, { x: s.x + 46, y: s.y + 6, spr: { t: 'bob', img: 'town0_3' }, fixed: true, name: 'Shopkeeper', por: 'girl', home: s }));
    for (let i = 0; i < 3; i++) { const hd = [T.doors.h1, T.doors.h2, T.doors.h3][i]; NPCS.push(mkNpc('villager', T, { x: hd.x, y: hd.y + 10, home: hd, inside: false })); }
  }
  for (let i = 0; i < 16; i++) { const r = pick(ROUTES), T = TOWNS[r.a]; NPCS.push(mkNpc('traveler', T, { route: r, ri: 0, x: r.pts[0][0], y: r.pts[0][1], name: 'Traveller' })); }
  for (let i = 0; i < 26; i++) { const r = ROUTES[(i * 2) % ROUTES.length], p = r.pts[Math.floor(r.pts.length * (.3 + .4 * ((i * 37) % 10) / 10))] || r.pts[0], n = NPCS.length; const tr = mkNpc('trainer', TOWNS[r.a], { x: p[0] + 90, y: p[1] + 40, hx: p[0] + 90, hy: p[1] + 40, name: pick(['Bug Catcher', 'Hiker', 'Lass', 'Youngster', 'Ranger']) + ' ' + pick(['Tom', 'Ria', 'Max', 'Lea']), team: pick(SP.filter(s => s.w > 3 && s.d !== 'Hard')), beaten: false, por: pick(['blond', 'warrior', 'witch']) }); if (!blocked(tr.x, tr.y)) NPCS.push(tr); }
}
function npcStep(n, dt) {
  n.at += dt; const night = hourNow() >= 21 || hourNow() < 6, T = TOWNS[n.tw];
  if (n.inside && !night) { n.inside = false; n.going = false; n.st = 'idle'; n.t = 1; n.x = n.home.x; n.y = n.home.y + 14; }
  if (n.inside || n.fixed || n.frozen) return;
  if (n.role === 'villager' && night && n.home && !n.going) { n.going = true; n.tx = n.home.x; n.ty = n.home.y + 4; n.st = 'walk'; }
  if (n.going && !night) n.going = false;
  if (n.role === 'trainer') { if (!n.beaten && !n.chasing && Math.hypot(P.x - n.x, P.y - n.y) < 170 && !inTown(P.x, P.y) && !dlgOpen()) { n.chasing = true; msg(n.name + ' spotted you!', '#ff9a8a'); } if (n.chasing) { const dx = P.x - n.x, dy = P.y - n.y, d = Math.hypot(dx, dy); if (d > 46) moveNpc(n, dx / d * 120 * dt, dy / d * 120 * dt); else { n.mv = false; if (!dlgOpen() && !n.beaten) { n.chasing = false; trainerDialog(n); } } return; } n.mv = false; return; }
  n.t -= dt;
  if (n.st === 'idle' && n.t <= 0) {
    if (n.going) { n.tx = n.home.x; n.ty = n.home.y + 4; n.st = 'walk'; }
    else if (n.role === 'traveler') { const r = n.route; if (n.ri >= r.pts.length) { n.route = pick(ROUTES.filter(x => x.a === r.b)) || r; n.ri = 0; } const p = n.route.pts[n.ri++]; n.tx = p[0]; n.ty = p[1] - 4; n.st = 'walk'; if (Math.random() < .12) n.t = rnd(2, 5); }
    else { n.st = 'walk'; n.tx = T.X + rnd(-9, 9) * TS; n.ty = T.Y + rnd(-1, 4) * TS; if (!inTown(n.tx, n.ty)) { n.tx = n.x; n.ty = n.y; } }
  }
  if (n.st === 'walk') { const dx = n.tx - n.x, dy = n.ty - n.y, d = Math.hypot(dx, dy), sp = (n.role === 'traveler' ? 70 : 55) * dt; if (d < 6) { n.st = 'idle'; n.t = rnd(1, 4); if (n.going && n.home && Math.hypot(n.home.x - n.x, n.home.y + 4 - n.y) < 14) { n.inside = true; } } else { n.mv = true; if (!moveNpc(n, dx / d * sp, dy / d * sp)) { n.st = 'idle'; n.t = .6; } } } else n.mv = false;
}
function moveNpc(n, dx, dy) { let ok = false; if (!blocked(n.x + dx, n.y, 8)) { n.x += dx; ok = true; } if (!blocked(n.x, n.y + dy, 8)) { n.y += dy; ok = true; } if (Math.abs(dx) > Math.abs(dy)) n.dir = dx > 0 ? 'right' : 'left'; else n.dir = dy > 0 ? 'down' : 'up'; n.mv = true; return ok; }
function drawNpc(g, n, ox, oy) {
  const x = n.x - ox, y = n.y - oy, ph = Math.floor(n.at * (n.mv ? 8 : 0)) % 4; g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.ellipse(x, y - 1, 14, 5, 0, 0, 7); g.fill();
  if (n.spr.t === 'anim') { const flip = n.dir === 'right', im = IMG[`${n.spr.pre}_${n.dir === 'left' || flip ? 'right' : n.dir}_${n.mv ? ph : 0}`]; if (!im || !im.width) return; if (n.spr.f) g.filter = n.spr.f; flipDraw(im, x, y, flip); g.filter = 'none'; } // the 'right' sheets show someone facing left
  else { const im = IMG[n.spr.img]; if (!im || !im.width) return; const s = .72, bob = n.mv ? Math.abs(Math.sin(n.at * 9)) * 5 : 0, lean = n.mv ? Math.sin(n.at * 9) * .06 : 0; g.save(); g.translate(x, y - bob); g.rotate(lean); if (n.dir === 'left') g.scale(-1, 1); g.drawImage(im, -im.width * s / 2, -im.height * s, im.width * s, im.height * s); g.restore(); }
  if (n.role === 'trainer' && !n.beaten) { g.fillStyle = '#ff5a4a'; g.font = 'bold 20px monospace'; g.fillText('!', x - 4, y - 90 + Math.sin(performance.now() / 200) * 3); }
}
// ---------------------------------------------------------------- wild Pokémon
function mkWild(sp, x, y) { return { k: 'wild', sp, x, y, hx: x, hy: y, st: 'idle', t: rnd(0, 2), tx: x, ty: y, face: 1, row: 0, at: Math.random() * 30, age: 0, calm: 0, cool: 0, z: 0 }; }
const isNightSp = (s, night) => s.t === 'any' || (night ? s.t === 'night' : s.t === 'day');
// ghost hour: from 22:00 to 04:30 ghost Pokémon drift over the whole map, through trees and rocks; towns keep them out
const ghostHour = () => { const h = hourNow(); return h >= 22 || h < 4.5; }, GN = { on: false };
function spawnGhost() {
  if (WILD.filter(w => !w.gone && w.ghost).length >= 4) return; const a = Math.random() * 6.283, d = rnd(420, 700), x = P.x + Math.cos(a) * d, y = P.y + Math.sin(a) * d * .75; if (x < 80 || y < 80 || x > WW - 80 || y > WH - 80 || inTown(x, y)) return;
  const w = mkWild(weighted(SP.filter(s => s.h.includes('G'))), x, y); w.ghost = true; w.hab = 'GHOST HOUR'; w.gal = 1; WILD.push(w);
}
function ghostTick() { const gh = ghostHour(); if (gh && !GN.on) { GN.on = true; msg('A cold wind blows... ghost Pokémon wander the night.', '#c9a8ff'); toast('GHOST HOUR'); snd('tele'); } else if (!gh && GN.on) { GN.on = false; msg('The ghosts fade with the first light.', '#c9a8ff'); } }
function spawnWild() {
  const live = WILD.filter(w => !w.gone && !w.den && !w.water && !w.ghost && !w.wander).length, max = weather.id === 'rain' ? 5 : 4; if (P.dead) return; if (ghostHour() && Math.random() < .6) { spawnGhost(); return; }
  const a = Math.random() * 6.283, d = rnd(520, 780), x = P.x + Math.cos(a) * d, y = P.y + Math.sin(a) * d * .75; if (x < 80 || y < 80 || x > WW - 80 || y > WH - 80 || inTown(x, y)) return;
  const b = BIO[Math.floor(y / TS) * WT + Math.floor(x / TS)], night = isNight();
  if (b === 0) { // open sea: fish and shellfish swim there
    if (PONDM[Math.floor(y / TS) * WT + Math.floor(x / TS)] || !waterAt(x, y) || WILD.filter(w => !w.gone && w.water && !w.den).length >= 3) return; const sp = weighted(SP.filter(s => s.h.includes('S') && isNightSp(s, night))), w = mkWild(sp, x, y); w.water = true; w.life = rnd(40, 90); WILD.push(w); return;
  }
  if (live >= max || blocked(x, y)) return; let pool = SP.filter(s => s.h.includes(BT[b]) && isNightSp(s, night)); if (weather.id === 'rain') pool = pool.concat(SP.filter(s => s.h.includes('P') && !s.h.includes('S'))); if (!pool.length) return;
  WILD.push(mkWild(weighted(pool), x, y));
}
// dens: caves, burrows, ponds and trees keep their own residents
let denT = 0;
function denTick(dt) {
  denT -= dt; if (denT > 0 || P.dead) return; const step = .4 - denT; denT = .4; const night = isNight();
  for (const d of HAB) {
    if (Math.hypot(d.x - P.x, (d.y - P.y) * 1.3) > (d.k === 'tree' ? 800 : 950)) continue; d.cool -= step; d.res = (d.res || []).filter(w => !w.gone); if (d.res.length >= d.cap || d.cool > 0) continue;
    let pool; if (d.k === 'cave') pool = SP.filter(s => s.h.includes('C')); else if (d.k === 'burrow') pool = SP.filter(s => s.h.includes('B') && s.h.includes(d.bt) && isNightSp(s, night)); else if (d.k === 'tree') pool = SP.filter(s => s.h.includes('T') && isNightSp(s, night)); else pool = SP.filter(s => s.h.includes('P')); if (!pool.length) continue;
    const sp = weighted(pool), w = mkWild(sp, d.x, d.y); w.den = d; d.res.push(w); d.cool = rnd(12, 30);
    if (d.k === 'cave' || d.k === 'burrow') { w.st = 'emerge'; w.tx = d.x + rnd(-120, 120); w.ty = d.y + rnd(50, 140); w.hx = w.tx; w.hy = w.ty; w.life = rnd(25, 60); }
    else if (d.k === 'tree') { w.st = 'perch'; w.z = d.h; w.y = d.y + 1; d.obj.occ = w; }
    else { w.water = true; for (let i = 0; i < 12; i++) { const x = d.x + (Math.random() * 2 - 1) * d.rx * TS * .8, y = d.y + (Math.random() * 2 - 1) * d.ry * TS * .8; if (waterAt(x, y)) { w.x = w.hx = w.tx = x; w.y = w.hy = w.ty = y; break; } } w.life = rnd(60, 140); }
    WILD.push(w);
  }
}
function shakeTree(w) { snd('leaf'); w.st = 'drop'; w.dropChase = w.sp.tp === 'aggressive' && !w.calm && P.repel <= 0; msg('The leaves rustle... a ' + w.sp.n + ' drops down!', '#bff0a0'); }
function wildStep(w, dt) {
  w.at += dt * 60; w.t -= dt; w.age += dt; w.calm = Math.max(0, w.calm - dt); w.cool = Math.max(0, w.cool - dt); if (w.hold) return; const dh = Math.hypot(w.x - P.x, (w.y - P.y) * 1.2), sp = w.sp;
  if ((dh > (w.perch || w.st === 'perch' ? 1100 : 1500) && !w.wander) || (!w.den && !w.water && !w.ghost && !w.wander && w.age > 140) || (w.wander && w.age > w.life && dh > 500)) { w.gone = true; return; }
  if (w.ghost && !ghostHour()) { w.gal = (w.gal == null ? 1 : w.gal) - dt * .5; if (w.gal <= 0) { w.gone = true; return; } }
  if (w.st === 'perch') { if (dh < 130 && !P.dead && !dlgOpen()) { if (sp.tp === 'aggressive' && !w.calm && !w.cool && P.repel <= 0) { w.st = 'drop'; w.dropChase = true; } else if (FLY.has(sp.id)) { w.st = 'fly'; w.fx = P.x < w.x ? 1 : -1; } else if (sp.tp === 'timid') w.st = 'drop'; } return; }
  if (w.st === 'drop') { w.z -= 420 * dt; if (w.z <= 0) { w.z = 0; if (w.den && w.den.obj) w.den.obj.occ = null; w.st = w.dropChase ? 'chase' : 'idle'; w.t = w.dropChase ? 4 : 1; w.hx = w.x; w.hy = w.y; w.den = null; } return; }
  if (w.st === 'fly') { w.z += 200 * dt; w.x += w.fx * 70 * dt; w.face = w.fx; w.row = w.fx > 0 ? 2 : 6; if (w.z > 380) { w.gone = true; if (w.den && w.den.obj) w.den.obj.occ = null; } return; }
  if (w.st === 'emerge') { const dx = w.tx - w.x, dy = w.ty - w.y, d = Math.hypot(dx, dy); if (d < 6) { w.st = 'idle'; w.t = rnd(1, 3); } else wildMove(w, dx / d * 70 * dt, dy / d * 70 * dt, true); return; }
  if (w.st === 'home') { const d = w.den ? Math.hypot(w.den.x - w.x, w.den.y - w.y) : 0; if (!w.den || d < 14) { w.gone = true; return; } wildMove(w, (w.den.x - w.x) / d * 80 * dt, (w.den.y - w.y) / d * 80 * dt, true); return; }
  if (w.water) { // fish never leave the water: aggressive ones lunge at anyone on the shore, timid ones dive away
    if (w.life && w.age > w.life && dh > 300) { w.gone = true; return; } if (sp.tp === 'timid' && dh < 95) { w.gone = true; return; }
    if (sp.tp === 'aggressive' && !w.calm && !w.cool && P.repel <= 0 && !P.dead && dh < 100 && !dlgOpen() && !inTown(P.x, P.y)) { encounter(w, true); return; }
  } else {
    const aggro = sp.tp === 'aggressive' && !w.calm && !w.cool && P.repel <= 0 && !P.dead && !inTown(P.x, P.y) && !inTown(w.x, w.y);
    if (aggro && dh < 180 && w.st !== 'chase' && w.st !== 'alert') { w.st = 'alert'; w.t = .9; w.row = rowOf(P.x - w.x, P.y - w.y); snd('ui'); } // it spots you first, and only some of them then give chase
    if (w.st === 'alert') { if (!aggro) { w.st = 'idle'; w.t = 1; return; } w.row = rowOf(P.x - w.x, P.y - w.y); if (w.t <= 0) { if (dh < 300 && Math.random() < .6) { w.st = 'chase'; w.t = rnd(3, 4.5); } else { w.st = 'idle'; w.t = 1; w.cool = rnd(12, 22); } } return; }
    if (sp.tp === 'timid' && dh < 130 && w.st !== 'flee') { w.st = 'flee'; w.t = 1.6; const a = Math.atan2(w.y - P.y, w.x - P.x); w.tx = w.x + Math.cos(a) * 200; w.ty = w.y + Math.sin(a) * 150; }
    if (sp.tp === 'neutral' && dh < 70 && P.run && w.st !== 'flee') { w.st = 'flee'; w.t = 1.2; const a = Math.atan2(w.y - P.y, w.x - P.x); w.tx = w.x + Math.cos(a) * 150; w.ty = w.y + Math.sin(a) * 110; }
    if (w.st === 'chase') { if (!aggro || w.t <= 0 || dh > 450) { w.st = 'idle'; w.t = 1; w.cool = rnd(18, 30); return; } const a = Math.atan2(P.y - w.y, P.x - w.x), s = sp.sp * dt * (w.ghost ? .65 : 1); wildMove(w, Math.cos(a) * s, Math.sin(a) * s); if (dh < 40 && !dlgOpen()) encounter(w, true); return; }
    if (w.den && w.life && w.age > w.life && w.st === 'idle' && dh > 260) { w.st = 'home'; return; }
  }
  if (w.st === 'idle' && w.t <= 0) { w.st = 'walk'; const a = Math.random() * 6.283, d = rnd(40, 150); w.tx = w.hx + Math.cos(a) * d; w.ty = w.hy + Math.sin(a) * d * .6; w.t = rnd(3, 6); }
  if (w.st === 'walk' || w.st === 'flee') { const dx = w.tx - w.x, dy = w.ty - w.y, d = Math.hypot(dx, dy), s = (w.st === 'flee' ? sp.sp * .9 : 46) * dt; if (d < 4 || w.t <= 0) { w.st = 'idle'; w.t = rnd(1, 3); } else if (!wildMove(w, dx / d * s, dy / d * s)) { w.st = 'idle'; w.t = .5; } }
}
function wildMove(w, dx, dy, free) { const nx = w.x + dx, ny = w.y + dy; if (w.ghost ? inTown(nx, ny) || nx < 60 || ny < 60 || nx > WW - 60 || ny > WH - 60 : w.water ? !waterAt(nx, ny) || blocked(nx, ny, 0, true) : (!free && (blocked(nx, ny, 8) || inTown(nx, ny)))) return false; w.x = nx; w.y = ny; if (Math.abs(dx) > .05) w.face = dx > 0 ? 1 : -1; if (Math.abs(dx) + Math.abs(dy) > .05) w.row = rowOf(dx, dy); return true; }
// ---------------------------------------------------------------- the encounter: fight, ball, berry or run
const hud = () => { $('hpi').style.width = (P.hp / P.max * 100) + '%'; $('hpt').textContent = `HP ${Math.ceil(P.hp)}/${P.max}`; const ic = (src, n, t) => `<span class="chip" title="${t}"><img src="${src}">${n}</span>`; $('inv').innerHTML = ic(IMG.item0_5.src, P.coins, 'coins') + ic(BALLIMG.red, P.balls, 'Poke Balls') + (P.great ? ic(BALLIMG.blue, P.great, 'Great Balls') : '') + (P.ultra ? ic(BALLIMG.ultra, P.ultra, 'Ultra Balls') : '') + ic(IMG.item0_0.src, P.potions, 'Potions (Q)') + ic(IMG.item1_4.src, P.berries, 'Oran Berries') + (P.repel > 0 ? ic(IMG.item0_2.src, Math.ceil(P.repel), 'Repel') : ''); };
const ballSprite = top => { const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d'); g.fillStyle = '#222'; g.beginPath(); g.arc(8, 8, 7.5, 0, 7); g.fill(); g.fillStyle = top; g.beginPath(); g.arc(8, 8, 6, Math.PI, 0); g.fill(); g.fillStyle = '#f4f4f4'; g.beginPath(); g.arc(8, 8, 6, 0, Math.PI); g.fill(); g.fillStyle = '#222'; g.fillRect(2, 7, 12, 2); g.beginPath(); g.arc(8, 8, 2.6, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(8, 8, 1.4, 0, 7); g.fill(); return c; };
const BALLC = { red: ballSprite('#e63b2e'), blue: ballSprite('#3b7fe6'), ultra: ballSprite('#3a3a44') }, BALLIMG = {};
function msg(t, c) { const d = document.createElement('div'); d.textContent = t; if (c) d.style.color = c; $('tick').append(d); while ($('tick').children.length > 4) $('tick').firstChild.remove(); setTimeout(() => d.remove(), 6000); }
function toast(t) { const e = $('toast'); e.textContent = t; e.style.display = 'block'; clearTimeout(toast.t); toast.t = setTimeout(() => e.style.display = 'none', 1700); }
let typing = null;
function portrait(id) { const I = PMD[id], inf = I && (I.Idle || I.Walk), im = pmdImg(id, I && I.Idle ? 'Idle' : 'Walk'); if (!inf || !im.complete || !im.naturalWidth) return 'assets/world/portrait_hero.png'; const c = document.createElement('canvas'); c.width = 98; c.height = 116; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.fillStyle = '#e8d7a8'; g.fillRect(0, 0, 98, 116); const s = Math.min(90 / inf.w, 100 / inf.h); g.drawImage(im, 0, inf.h, inf.w, inf.h, 49 - inf.w * s / 2, 108 - inf.h * s, inf.w * s, inf.h * s); return c.toDataURL(); }
function say(who, por, text, extra, acts) {
  $('dlg').style.display = 'block'; $('dpor').src = por.startsWith('data:') || por.startsWith('assets/') ? por : 'assets/world/portrait_' + por + '.png'; $('dnm').textContent = who.toUpperCase().slice(0, 12);
  typing = { s: text, c: 0, post: extra ? `<small>${extra}</small>` : '' }; const a = $('acts'); a.innerHTML = ''; a.style.display = acts && acts.length ? 'flex' : 'none';
  (acts || []).forEach(([l, cls, fn, dim]) => { const b = document.createElement('button'); b.className = 'b ' + (cls || '') + (dim ? ' dim' : ''); b.textContent = l; b.onclick = fn; a.append(b); });
}
function closeDlg() { $('dlg').style.display = 'none'; $('acts').style.display = 'none'; typing = null; if (ENC && !ENC.keep) ENC = null; }
let FIGHTING = false, ARENA = null;
const snd = n => { try { sfx(n); } catch (e) { } }; // the game's own sound effects
const PORC = {}, por = id => { if (PORC[id]) return PORC[id]; const u = portrait(id); if (u.startsWith('data:')) PORC[id] = u; return u; };
const fightOpen = () => FIGHTING, dlgOpen = () => $('dlg').style.display === 'block' || FIGHTING || $('shop').style.display === 'block' || $('bigmap').style.display === 'flex' || $('menu').style.display === 'flex' || $('dex').style.display === 'flex' || P.dead;
function hurt(d) { P.hp = Math.max(0, P.hp - d); P.hurtT = .5; hud(); snd('hit'); if (P.hp <= 0) die(); }
function encounter(w, hostile) {
  if (ENC || P.dead) return; w.hold = true; w.st = 'idle'; ENC = { w, hostile, t: 3.4, keep: true, weak: false }; const sp = w.sp; P.seen.add(sp.id); snd('ui'); encDialog();
}
function encDialog(line) {
  const w = ENC.w, sp = w.sp; const who = 'WILD ' + sp.n.toUpperCase(), por = portrait(sp.id), hasB = P.balls + P.great > 0, hab = w.water ? (PONDM[Math.floor(w.y / TS) * WT + Math.floor(w.x / TS)] ? 'POND' : 'SEA') : w.hab || (w.den ? ({ cave: 'CAVE', burrow: 'BURROW', tree: 'TREE' })[w.den.k] : BN[BIO[Math.floor(w.y / TS) * WT + Math.floor(w.x / TS)]].toUpperCase());
  say(who, por, line || (ENC.hostile ? `A wild ${sp.n} attacks!` : `A wild ${sp.n} is here.`), `${ENC.hostile ? 'It strikes again in a moment!  ' : ''}Difficulty ${sp.d}   Lives in: ${hab}` + '   ' + tierOf(sp).nm + (w.calm ? '   CALM' : ''), [['FIGHT', 'go', encFight], ...ballBtns(w), ['BERRY x' + P.berries, '', encBerry, P.berries <= 0], ['RUN', '', encRun]]);
}
// the odds shown on each ball button: the tier's base chance times the ball, doubled once the Pokémon is beaten, +50% after a berry
const ballCount = k => k === 'great' ? P.great : k === 'ultra' ? P.ultra : P.balls;
const catchP = (w, k) => clamp(tierOf(w.sp).base * BALLS[k].m * (w.weak ? 2 : 1) * (w.fed ? 1.5 : 1), .003, .6), pct = p => (p < .1 ? (p * 100).toFixed(1) : Math.round(p * 100)) + '%';
const ballBtns = w => ['ball', 'great', 'ultra'].filter(k => k === 'ball' || ballCount(k) > 0).map(k => [`${BALLS[k].n} x${ballCount(k)}  ${pct(catchP(w, k))}`, 'ok', () => encThrow(k), ballCount(k) <= 0]);
function encFight() { const w = ENC.w; $('dlg').style.display = 'none'; $('acts').style.display = 'none'; typing = null; const E = ENC; ARENA = arenaFor(w); realFight(String(w.sp.id), w.sp.d, win => { if (win) { P.wins++; const c = Math.round(20 + w.sp.pw * 1.5 + (RARE.has(w.sp.id) ? 40 : 0)); P.coins += c; hud(); questEvent('win'); toast(`YOU WON!  +${c} COINS`); E.weak = true; w.weak = true; ENC = E; E.hostile = false; encDialogAfter(); } else { hurt(25); P.coins = Math.floor(P.coins * .9); hud(); msg(`${w.sp.n} beat your Pokémon.  -25 HP`, '#ff9a8a'); w.hold = false; w.cool = 10; w.st = 'flee'; w.tx = w.x + (Math.random() < .5 ? -1 : 1) * 260; w.ty = w.y; w.t = 2; ENC = null; } }); }
function encDialogAfter() { const w = ENC.w; say('YOU', portrait(w.sp.id), `${w.sp.n} is worn out! Throw a ball?`, `${tierOf(w.sp).nm}: even now it can still break free and run`, [...ballBtns(w), ['LET GO', '', () => { w.hold = false; w.cool = 60; w.st = 'flee'; w.t = 2; w.tx = w.x + 260; w.ty = w.y; ENC = null; closeDlg(); }]]); }
function encBerry() { const w = ENC.w; if (P.berries <= 0) return; P.berries--; hud(); mev('berry'); w.calm = 40; w.fed = true; ENC.hostile = false; ENC.t = 99; msg(`${w.sp.n} calms down.`, '#9fe8ff'); encDialog(`${w.sp.n} ate the berry and calmed down.`); questEvent('berry'); }
function encRun() { const w = ENC.w, ok = Math.random() < (w.sp.tp === 'timid' ? .9 : P.run ? .75 : .55); if (ok) { mev('flee'); msg('You got away!', '#9fe8ff'); w.hold = false; w.cool = 12; w.st = 'flee'; w.t = 1; w.tx = w.x + 200; w.ty = w.y; ENC = null; closeDlg(); } else { const d = Math.round(w.sp.pw * rnd(.8, 1.2)); hurt(d); msg(`Could not escape!  -${d} HP`, '#ff9a8a'); if (ENC) { ENC.t = 3.4; encDialog(`You could not get away! It hit you for ${d}.`); } }
}
async function encThrow(kind = 'ball') {
  const w = ENC.w; if (ballCount(kind) <= 0) return; if (kind === 'great') P.great--; else if (kind === 'ultra') P.ultra--; else P.balls--; hud(); if (!mev('ball')) snd('shot'); const E = ENC; $('dlg').style.display = 'none'; $('acts').style.display = 'none'; typing = null; E.hostile = false;
  const chance = catchP(w, kind), el = document.createElement('div'); el.className = 'wball'; if (kind !== 'ball') el.style.background = `linear-gradient(${kind === 'great' ? '#3b7fe6' : '#3a3a44'} 0 42%,#222 42% 58%,#f4f4f4 58%)`; ROOT.append(el);
  const [x0, y0] = [P.x - cam.x, P.y - cam.y - 40], [x1, y1] = [w.x - cam.x, w.y - cam.y - 28];
  await el.animate([{ transform: `translate(${x0}px,${y0}px) rotate(0)` }, { transform: `translate(${(x0 + x1) / 2}px,${Math.min(y0, y1) - 80}px) rotate(360deg)` }, { transform: `translate(${x1}px,${y1}px) rotate(720deg)` }], { duration: 650, fill: 'forwards', easing: 'ease-out' }).finished;
  w.hide = true; for (let i = 0; i < 3; i++) await el.animate([{ transform: `translate(${x1}px,${y1}px) rotate(0)` }, { transform: `translate(${x1}px,${y1}px) rotate(30deg)` }, { transform: `translate(${x1}px,${y1}px) rotate(-30deg)` }, { transform: `translate(${x1}px,${y1}px) rotate(0)` }], { duration: 650, fill: 'forwards' }).finished;
  if (Math.random() < chance) { P.party.add(w.sp.id); P.seen.add(w.sp.id); snd('chime'); w.gone = true; ENC = null; toast('GOTCHA!  ' + w.sp.n.toUpperCase()); msg(`You caught ${w.sp.n}!`, '#9fe8a0'); partyUi(); questEvent('catch', w.sp.id); await el.animate([{ transform: `translate(${x1}px,${y1}px) scale(1)`, opacity: 1 }, { transform: `translate(${x1}px,${y1}px) scale(2.2)`, opacity: 0 }], { duration: 600, fill: 'forwards' }).finished; el.remove(); unlockCatch(w.sp); }
  else { el.remove(); w.hide = false; if (Math.random() < tierOf(w.sp).flee) { toast('IT FLED!'); msg(`${w.sp.n} slipped away.`, '#ff9a8a'); snd('hit'); w.gone = true; ENC = null; closeDlg(); return; } toast('IT BROKE FREE!'); if (w.weak) { w.hold = false; w.cool = 60; w.st = 'flee'; w.t = 2.5; w.tx = w.x + (w.x < P.x ? -1 : 1) * 320; w.ty = w.y; ENC = null; closeDlg(); msg(`${w.sp.n} is worn out and runs off.`, '#ff9a8a'); return; } ENC = E; if (w.sp.tp === 'aggressive' && !w.calm) { E.hostile = true; E.t = 2; } encDialog('It broke free!'); }
}
// a catch unlocks the fighter for the whole game; one you already own pays Research points instead
function unlockCatch(sp) {
  const t = tierOf(sp);
  if (PROG.grant(sp.id)) { snd('chime'); say('NEW FIGHTER', por(sp.id), `${sp.n} is unlocked! You can now fight with it in battles, tournaments and challenges.`, `${t.nm} catch`, [['OK', 'ok', closeDlg]]); }
  else { PROG.add(t.pts); msg(`${sp.n} was already unlocked: +${t.pts} Research points`, '#ffe27a'); }
}
// tap a Pokémon in the pause menu to have it walk behind you; it also becomes your fighter when you own it in the Research tree
const nameOf = id => { const d = dexById(id); return d ? nm(d.name) : String(id); };
function partyUi() {
  const ids = [selYou, ...[...P.party].filter(i => i !== selYou)], cur = FID || selYou;
  $('partyList').innerHTML = ids.map(id => `<img data-id="${id}" class="${id === cur ? 'cur' : ''}" title="${nameOf(id)}" src="${por(id)}">`).join('');
  $('partyList').querySelectorAll('img').forEach(im => im.onclick = () => pickFollower(+im.dataset.id));
}
function pickFollower(id) { FID = id; const mine = owns(id); if (mine) selYou = id; if (!has8(id)) return; FOLLOW = mkFollow(); partyUi(); toast(mine ? nameOf(id).toUpperCase() + ' IS NOW YOUR FIGHTER' : nameOf(id).toUpperCase() + ' FOLLOWS YOU'); saveNow(); }
// the real match: the game's own 1v1, run through its challenge system (CHL.startWorld) so there is no second page
let fightCb = null;
function realFight(foe, diff, cb) { FIGHTING = true; fightCb = cb; saveNow(); const th = ARENA; ARENA = null; CHL.startWorld(+foe, diff, th); }
// the arena follows the place and the hour: caves, ice, desert, the sea, towns, and the night
const ARENAS = { 0: ['water', 'sea'], 1: ['beach', 'palmcove'], 2: ['meadow', 'ranch', 'glade'], 3: ['forest', 'glade'], 4: ['desert', 'redcanyon', 'canyon'], 5: ['ice', 'frozenlake'], 6: ['forest', 'storm'], 7: ['cliffs', 'crystalcave'] };
function arenaFor(w) {
  const x = w ? w.x : P.x, y = w ? w.y : P.y; let pool;
  if (w && w.ghost) pool = ['night', 'ruins', 'shrine']; else if (w && w.den && w.den.k === 'cave') pool = ['cave', 'crystalcave']; else if (w && w.water) pool = ARENAS[0]; else if (inTown(P.x, P.y)) pool = ['plaza', 'city']; else pool = ARENAS[BIO[clamp(Math.floor(y / TS), 0, HT - 1) * WT + clamp(Math.floor(x / TS), 0, WT - 1)]] || ARENAS[2];
  if (isNight() && !pool.includes('night') && Math.random() < .5) pool = pool.concat('night'); return pick(pool);
}
function fightDone(win, left) { if (!FIGHTING) return; FIGHTING = false; const cb = fightCb; fightCb = null; showScreen('worldPane'); if (cb) cb(!!win && !left); }
// dying
function die() {
  if (P.dead) return; P.dead = 3.2; P.deaths++; closeDlg(); ENC && (ENC.w.hold = false, ENC.w.cool = 20, ENC = null); $('fade').style.opacity = 1; $('fade').innerHTML = 'YOU BLACKED OUT...<br><small style="font-size:14px">you lost some coins</small>'; msg('You blacked out!', '#ff8a8a');
}
function respawn() {
  const T = P.last >= 0 && TOWNS[P.last] ? TOWNS[P.last] : TOWNS[0]; P.coins = Math.floor(P.coins * .7); P.hp = P.max; P.x = T.doors.center.x; P.y = T.doors.center.y + 70; P.dead = 0; WILD = []; $('fade').style.opacity = 0; hud(); msg('You woke up at the healing house in ' + T.n + '.', '#ffe27a');
}
function usePotion() { if (P.potions <= 0 || P.hp >= P.max || P.dead) return; P.potions--; P.hp = Math.min(P.max, P.hp + 60); hud(); snd('ui'); msg('You used a Potion. +60 HP', '#9fe8a0'); }
// ---------------------------------------------------------------- shops, healing, quests
const SHOP = [{ id: 'ball', n: 'Poke Ball', p: 20, ic: () => BALLIMG.red, d: 'standard catch chance' }, { id: 'great', n: 'Great Ball', p: 60, ic: () => BALLIMG.blue, d: 'catch chance x1.5' }, { id: 'ultra', n: 'Ultra Ball', p: 150, ic: () => BALLIMG.ultra, d: 'catch chance x2.2 (big towns, merchant)' }, { id: 'potion', n: 'Potion', p: 30, ic: () => IMG.item0_0.src, d: 'heals 60 HP (press Q)' }, { id: 'berry', n: 'Oran Berry', p: 15, ic: () => IMG.item1_4.src, d: 'calms a wild Pokémon' }, { id: 'repel', n: 'Repel', p: 50, ic: () => IMG.item0_2.src, d: 'no attacks for 90 s' }, { id: 'map', n: 'Town Map', p: 120, ic: () => IMG.item0_3.src, d: 'reveals the whole map' }];
function openShop(disc) {
  const h = hourNow(); if (!disc && (h < 7 || h >= 21)) { say('Shopkeeper', 'girl', 'We are closed. Come back at 7 in the morning!', '', [['OK', '', closeDlg]]); return; }
  const near = TOWNS.reduce((b, t) => Math.hypot(t.X - P.x, t.Y - P.y) < Math.hypot(b.X - P.x, b.Y - P.y) ? t : b, TOWNS[0]), big = near.i % 3 === 0; // only every third town (the big ones) stocks Ultra Balls
  const el = $('shop'); el.style.display = 'block'; const draw = () => { el.innerHTML = `<h3>${disc ? 'TRAVELLING MERCHANT  -25%' : 'POKE MART'}  <span style="float:right">coins ${P.coins}</span></h3>` + SHOP.filter(s => s.id !== 'ultra' || disc || big).map(s => { const p = Math.round(s.p * (disc ? .75 : 1)); return `<div class="row"><img src="${s.ic()}"><span class="nm">${s.n}</span><span class="ds">${s.d}</span><span class="pr">${p}c</span><button class="b ${P.coins >= p ? 'ok' : 'dim'}" data-i="${s.id}">BUY</button></div>`; }).join('') + '<div style="margin-top:8px"><button class="b" id="w_shopx">CLOSE</button></div>'; $('shopx').onclick = () => { el.style.display = 'none'; }; el.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { const s = SHOP.find(x => x.id === b.dataset.i), p = Math.round(s.p * (disc ? .75 : 1)); if (P.coins < p) return; P.coins -= p; if (s.id === 'ball') P.balls++; else if (s.id === 'great') P.great++; else if (s.id === 'ultra') P.ultra++; else if (s.id === 'potion') P.potions++; else if (s.id === 'berry') P.berries++; else if (s.id === 'repel') P.repel = 90; else if (s.id === 'map') { P.map = 1; revealAll(); } hud(); snd('ui'); draw(); }); }; draw();
}
function heal(T) {
  P.hp = P.max; P.last = T.i; hud(); toast('FULLY HEALED'); const far = TOWNS.filter(t => t.hv && t !== T).length;
  say('Nurse Rose', 'red', 'All better! Your Pokémon and you are in top shape.', 'this is now your respawn point' + (far ? '   I can also send you to a town you have visited' : ''), [['THANKS', '', closeDlg], ...(far ? [['TRAVEL', 'go', () => { closeDlg(); openTravel(T); }]] : [])]);
}
// fast travel from a healing house to any town already visited; the fare grows with the distance
function openTravel(from) {
  const el = $('shop'), list = TOWNS.filter(t => t.hv && t !== from).sort((a, b) => Math.hypot(a.cx - from.cx, a.cy - from.cy) - Math.hypot(b.cx - from.cx, b.cy - from.cy)); el.style.display = 'block';
  const draw = () => { el.innerHTML = `<h3>FAST TRAVEL  <span style="float:right">coins ${P.coins}</span></h3>` + list.map(t => { const c = 10 + Math.round(Math.hypot(t.cx - from.cx, t.cy - from.cy) * 1.2); return `<div class="row"><span class="nm">${t.n}</span><span class="ds">${Math.round(Math.hypot(t.cx - from.cx, t.cy - from.cy))} tiles away</span><span class="pr">${c}c</span><button class="b ${P.coins >= c ? 'ok' : 'dim'}" data-t="${t.i}" data-c="${c}">GO</button></div>`; }).join('') + '<div style="margin-top:8px"><button class="b" id="w_shopx">CLOSE</button></div>'; $('shopx').onclick = () => { el.style.display = 'none'; }; el.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { const t = TOWNS[+b.dataset.t], c = +b.dataset.c; if (P.coins < c) return; P.coins -= c; el.style.display = 'none'; P.x = t.doors.center.x; P.y = t.doors.center.y + 90; P.last = t.i; WILD = []; FOLLOW = mkFollow(); reveal(t.cx, t.cy, 10); hud(); snd('tele'); toast('ARRIVED IN ' + t.n.toUpperCase()); saveNow(); }); }; draw();
}
const QT = [() => { const s = pick(SP.filter(s => s.w >= 5)); return { k: 'catch', id: s.id, need: 1, have: 0, txt: `Catch a ${s.n}`, rw: 70 }; }, () => ({ k: 'berry', need: 3, have: 0, txt: 'Feed 3 berries to wild Pokémon', rw: 50 }), () => ({ k: 'win', need: 2, have: 0, txt: 'Win 2 wild fights', rw: 90 }), () => { const t = pick(TOWNS.slice(1)); return { k: 'visit', tw: t.i, need: 1, have: 0, txt: `Reach ${t.n}`, rw: 60 }; },
  () => { const tys = [...new Set(SP.flatMap(s => (dexById(s.id) || { types: [] }).types))], ty = pick(tys); return { k: 'catchtype', ty, need: 1, have: 0, txt: `Catch a ${ty}-type Pokémon`, rw: 80 }; }, () => ({ k: 'winnight', need: 2, have: 0, txt: 'Win 2 fights at night', rw: 110 }), () => ({ k: 'fish', need: 2, have: 0, txt: 'Fish up 2 Pokémon', rw: 60 }), () => ({ k: 'discover', need: 3, have: 0, txt: 'Discover 3 new towns', rw: 100 })];
function questEvent(k, id) {
  for (const q of QUESTS) {
    if (q.done) continue;
    const hit = q.k === 'catch' ? k === 'catch' && q.id === id : q.k === 'catchtype' ? k === 'catch' && ((dexById(id) || { types: [] }).types || []).includes(q.ty) : q.k === 'visit' ? k === 'visit' && q.tw === id : q.k === 'discover' ? k === 'visit' : q.k === 'winnight' ? k === 'win' && isNight() : q.k === k;
    if (hit) { q.have++; if (q.have >= q.need) { q.done = true; P.coins += q.rw; hud(); snd('chime'); toast(`QUEST DONE  +${q.rw} COINS`); msg('Quest complete: ' + q.txt, '#ffe27a'); } }
  }
}
function board() { if (QUESTS.filter(q => !q.done).length < 3) { const q = pick(QT)(); QUESTS.push(q); msg('New quest: ' + q.txt, '#ffe27a'); } const act = QUESTS.filter(q => !q.done); say('Quest board', 'warrior', act.length ? act.map(q => `${q.txt} (${q.have}/${q.need}, ${q.rw}c)`).join('   ') : 'No open quests.', 'finished quests pay out at once', [['CLOSE', '', closeDlg]]); }
function trainerDialog(n) { say(n.name, n.por, 'Hey you! Trainers meet on the road. One fight!', `Reward 60 coins   ${n.team.n}`, [['FIGHT', 'go', () => { closeDlg(); ARENA = arenaFor(null); realFight(String(n.team.id), n.team.d, win => { if (win) { n.beaten = true; P.coins += 60; P.wins++; hud(); toast('YOU WON!  +60 COINS'); questEvent('win'); } else { hurt(15); n.chasing = false; } }); }], ['NOT NOW', '', () => { n.beaten = true; closeDlg(); msg('The trainer lets you go.', '#ddd'); }]]); }
// ---------------------------------------------------------------- random events
function eventTick(dt) {
  EVENTS.next -= dt; if (weather.id === 'rain') { weather.t -= dt; if (weather.t <= 0) { weather.id = 'clear'; msg('The rain stops.', '#9fe8ff'); } }
  if (EVENTS.flock) { EVENTS.flock.x += 130 * dt; if (EVENTS.flock.x > P.x + 700) EVENTS.flock = null; }
  if (EVENTS.merchant && (EVENTS.merchant.t -= dt) <= 0) { EVENTS.merchant.gone = true; NPCS = NPCS.filter(n => !n.gone); EVENTS.merchant = null; msg('The merchant packed up and left.', '#ddd'); }
  if (EVENTS.chest && (EVENTS.chest.t -= dt) <= 0 && !EVENTS.chest.open) { EVENTS.chest.gone = true; EVENTS.chest = null; }
  if (EVENTS.next > 0 || P.dead || dlgOpen()) return; EVENTS.next = rnd(40, 80);
  const ev = pick(['merchant', 'chest', 'rare', 'rain', 'ambush', 'flock']);
  if (ev === 'merchant' && !EVENTS.merchant) { const a = rnd(0, 6.283); let x = P.x + Math.cos(a) * 340, y = P.y + Math.sin(a) * 260; if (blocked(x, y)) return; const n = mkNpc('merchant', TOWNS[0], { x, y, spr: { t: 'bob', img: 'town1_1' }, fixed: true, name: 'Merchant', por: 'warrior', tw: 0 }); NPCS.push(n); EVENTS.merchant = { n, t: 100 }; msg('A travelling merchant has set up nearby!', '#ffe27a'); }
  else if (ev === 'chest' && !EVENTS.chest) { for (let i = 0; i < 30; i++) { const a = rnd(0, 6.283), d = rnd(700, 1200), x = P.x + Math.cos(a) * d, y = P.y + Math.sin(a) * d * .8; if (x > 100 && y > 100 && x < WW - 100 && y < WH - 100 && !blocked(x, y) && !inTown(x, y)) { const c = { k: 'chest', x, y, open: false, t: 120 }; ITEMS.push(c); EVENTS.chest = c; msg('A treasure chest glints ' + compass(x - P.x, y - P.y) + '!', '#ffe27a'); break; } } }
  else if (ev === 'rare') { for (let i = 0; i < 30; i++) { const a = rnd(0, 6.283), d = rnd(700, 1100), x = P.x + Math.cos(a) * d, y = P.y + Math.sin(a) * d * .8; if (x < 100 || y < 100 || x > WW - 100 || y > WH - 100 || blocked(x, y) || inTown(x, y)) continue; const b = BIO[Math.floor(y / TS) * WT + Math.floor(x / TS)], pool = SP.filter(s => RARE.has(s.id) && s.h.includes(BT[b])); if (!pool.length) continue; const sp = pick(pool), rw = mkWild(sp, x, y); rw.rare = true; rw.t = 1; WILD.push(rw); msg(`Rare sighting: a ${sp.n} ${compass(x - P.x, y - P.y)}!`, '#ffd34d'); break; } }
  else if (ev === 'rain' && weather.id === 'clear') { weather = { id: 'rain', t: 70 }; msg('It starts to rain. Water Pokémon come to the shore.', '#9fe8ff'); }
  else if (ev === 'ambush') { const t = NPCS.find(n => n.role === 'trainer' && !n.beaten && Math.hypot(n.x - P.x, n.y - P.y) < 900 && !inTown(P.x, P.y)); if (t) { t.chasing = true; msg(t.name + ' spotted you!', '#ff9a8a'); } }
  else if (ev === 'flock') { EVENTS.flock = { x: P.x - 700, y: P.y - 140 }; msg('A flock of Pidgey flies overhead.', '#ddd'); }
}
const compass = (dx, dy) => (Math.abs(dy) > Math.abs(dx) * .5 ? (dy < 0 ? 'north' : 'south') : '') + (Math.abs(dx) > Math.abs(dy) * .5 ? (dx < 0 ? 'west' : 'east') : '');
// a rare wanderer: at most one on the map, 7-15 minutes apart, gone for good once it flees or is caught
function spawnWanderer() {
  const sp = weightedBy(WANDERERS, s => s.ww), bio = BYTYPE[sp.ty] || [2], wat = bio === 'water';
  for (let i = 0; i < 40; i++) {
    const a = rnd(0, 6.283), d = rnd(650, 1500), x = P.x + Math.cos(a) * d, y = P.y + Math.sin(a) * d * .8; if (x < 100 || y < 100 || x > WW - 100 || y > WH - 100 || inTown(x, y)) continue;
    if (wat ? !waterAt(x, y) : blocked(x, y) || !bio.includes(BIO[Math.floor(y / TS) * WT + Math.floor(x / TS)])) continue;
    const w = mkWild(sp, x, y); w.wander = true; w.rare = true; w.life = 420; w.hab = 'RARE WANDERER'; if (wat) w.water = true; WILD.push(w); WAN.w = w; WAN.near = false;
    msg('A rare Pokémon has appeared ' + (compass(x - P.x, y - P.y) ? 'to the ' + compass(x - P.x, y - P.y) : 'nearby') + '!', '#ffd34d'); snd('chime'); return true;
  }
  return false;
}
function wanderTick(dt) {
  const w = WAN.w; if (w && w.gone) { WAN.w = null; WAN.next = rnd(420, 900); return; }
  if (w) { if (!WAN.near && Math.hypot(w.x - P.x, w.y - P.y) < 700) { WAN.near = true; msg('You sense something rare nearby!', '#ffd34d'); } return; }
  WAN.next -= dt; if (WAN.next <= 0 && !P.dead && !inTown(P.x, P.y) && !dlgOpen()) { if (!spawnWanderer()) WAN.next = 5; }
}
// ---------------------------------------------------------------- map memory
let miniBase, fog, fogG;
function makeMini() {
  miniBase = document.createElement('canvas'); miniBase.width = WT; miniBase.height = HT; const g = miniBase.getContext('2d'); for (let y = 0; y < HT; y++) for (let x = 0; x < WT; x++) { g.fillStyle = ROAD[y * WT + x] ? (ROAD[y * WT + x] === 2 ? '#a07040' : '#c8a060') : BC[BIO[y * WT + x]]; g.fillRect(x, y, 1, 1); }
  fog = document.createElement('canvas'); fog.width = WT; fog.height = HT; fogG = fog.getContext('2d'); fogG.fillStyle = 'rgba(10,12,24,.94)'; fogG.fillRect(0, 0, WT, HT);
}
const reveal = (cx, cy, r) => { for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) if (x >= 0 && y >= 0 && x < WT && y < HT && (x - cx) ** 2 + (y - cy) ** 2 <= r * r) fogG.clearRect(x, y, 1, 1); }, revealAll = () => fogG.clearRect(0, 0, WT, HT);
function drawMini(c, w, h) {
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.clearRect(0, 0, w, h); g.drawImage(miniBase, 0, 0, w, h); g.drawImage(fog, 0, 0, w, h); const sx = w / WT, sy = h / HT;
  for (const T of TOWNS) if (P.map || T.hv) { g.fillStyle = '#fff'; g.fillRect(T.cx * sx - 2, T.cy * sy - 2, 5, 5); g.strokeStyle = '#c0361f'; g.strokeRect(T.cx * sx - 2.5, T.cy * sy - 2.5, 6, 6); }
  if (EVENTS.chest && !EVENTS.chest.open) { g.fillStyle = '#ffd34d'; g.fillRect(EVENTS.chest.x / TS * sx - 2, EVENTS.chest.y / TS * sy - 2, 4, 4); }
  if (WAN.w && !WAN.w.gone && Math.hypot(WAN.w.x - P.x, WAN.w.y - P.y) < 1100 && Math.floor(performance.now() / 300) % 2) { g.fillStyle = '#ffd34d'; g.fillRect(WAN.w.x / TS * sx - 2, WAN.w.y / TS * sy - 2, 5, 5); } // a rare wanderer blinks on the map once you are close
  if (WP >= 0 && TOWNS[WP]) { const t = TOWNS[WP]; g.strokeStyle = '#37e0ff'; g.lineWidth = 2; g.strokeRect(t.cx * sx - 5, t.cy * sy - 5, 11, 11); g.lineWidth = 1; }
  if (Math.floor(performance.now() / 400) % 2) { g.fillStyle = '#ff3b3b'; g.fillRect(P.x / TS * sx - 2, P.y / TS * sy - 2, 5, 5); }
}
// ---------------------------------------------------------------- input and the main loop
const held = {}, vk = {}; let cam = { x: 0, y: 0 }, goal = null; const stick = { id: null, x: 0, y: 0, dx: 0, dy: 0 };
let STARTED = false, ROOT = null, built = false, running = false;
let FID = null, WP = -1; const WAN = { w: null, next: 240, near: false }; const FXA = { snow: 0, sand: 0, fog: 0 }; // FID: follower picked by the player; WP: waypoint town; FXA: how strongly each biome effect is showing
const active = () => screenName === 'worldPane' && !FIGHTING && STARTED;
// keys run in the capture phase so the fight's own handlers never see them while the world is open
addEventListener('keydown', e => { if (!active()) return; const k = e.key.toLowerCase(); e.stopImmediatePropagation(); if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault(); if (e.repeat) return; if (k === 'escape') { toggleMenu(); return; } if (['e', 'enter', ' '].includes(k)) { act(); return; } if (k === 'q') usePotion(); if (k === 'm') toggleMap(); held[k] = true; goal = null; }, true);
addEventListener('keyup', e => { if (!active()) return; held[e.key.toLowerCase()] = false; e.stopImmediatePropagation(); }, true);
function toggleMap() { const m = $('bigmap'); if (m.style.display === 'flex') { m.style.display = 'none'; return; } if (dlgOpen()) return; m.style.display = 'flex'; $('bmleg').innerHTML = BN.map((n, i) => `<span style="color:${BC[i]}">&#9632;</span> ${n}`).join('  &nbsp; ') + ' &nbsp; <span style="color:#fff">&#9633;</span> town &nbsp; <span style="color:#ff3b3b">&#9632;</span> you'; drawMini($('bm'), 640, 440); }
function nearest() {
  for (const T of TOWNS) { const d = T.doors; for (const [id, lab] of [['center', 'HEALING HOUSE'], ['shop', 'SHOP']]) if (Math.abs(P.x - d[id].x) < 46 && P.y > d[id].y - 6 && P.y < d[id].y + 56) return { t: 'E: ' + lab, fn: () => id === 'center' ? heal(T) : openShop(false) }; for (const id of ['h1', 'h2', 'h3']) if (Math.abs(P.x - d[id].x) < 40 && P.y > d[id].y - 6 && P.y < d[id].y + 50) return { t: 'E: KNOCK', fn: () => say('Resident', 'girl', isNight() ? 'Shh! We are sleeping.' : pick(GOSSIP), '', [['OK', '', closeDlg]]) }; if (T.board && Math.hypot(P.x - T.board.x, P.y - T.board.y) < 60) return { t: 'E: QUEST BOARD', fn: board }; }
  for (const n of NPCS) if (!n.inside && Math.hypot(P.x - n.x, (P.y - n.y) * 1.2) < 52) { if (n.role === 'nurse') return { t: 'E: TALK', fn: () => heal(TOWNS[n.tw]) }; if (n.role === 'shopkeeper' || n.role === 'merchant') return { t: 'E: SHOP', fn: () => n.role === 'merchant' ? openShop(true) : openShop(false) }; if (n.role === 'trainer' && !n.beaten) return { t: 'E: CHALLENGE', fn: () => trainerDialog(n) }; return { t: 'E: TALK', fn: () => say(n.name, n.por || 'girl', n.role === 'traveler' ? pick(GOSSIP) : (isNight() ? 'It is late... you should rest.' : pick(GOSSIP)), '', [['OK', '', closeDlg]]) }; }
  for (const w of WILD) { if (w.gone || w.hold || w.hide || ['perch', 'drop', 'fly', 'emerge'].includes(w.st)) continue; if (w.sp.tp === 'aggressive' && !(w.calm > 0)) continue; if (Math.hypot(P.x - w.x, (P.y - w.y) * 1.2) < (w.water ? 120 : 60)) return { t: 'E: CHALLENGE', fn: () => encounter(w, false) }; }
  for (const w of WILD) if (w.st === 'perch' && !w.gone && !w.hold && Math.hypot(P.x - w.x, P.y - w.y) < 64) return { t: 'E: SHAKE TREE', fn: () => shakeTree(w) };
  for (const it of ITEMS) if (it.k === 'chest' && !it.open && Math.hypot(P.x - it.x, P.y - it.y) < 50) return { t: 'E: OPEN CHEST', fn: () => { it.open = true; const c = Math.round(rnd(40, 110)); P.coins += c; let extra = ''; if (Math.random() < .6) { P.balls += 2; extra += ' +2 balls'; } if (Math.random() < .4) { P.potions++; extra += ' +1 potion'; } hud(); snd('chime'); toast(`CHEST!  +${c} COINS${extra}`); } };
  const tx0 = Math.floor(P.x / TS), ty0 = Math.floor(P.y / TS); for (let yy = ty0 - 1; yy <= ty0 + 1; yy++) for (let xx = tx0 - 1; xx <= tx0 + 1; xx++) for (const o of OG[yy * WT + xx] || []) if (o.kind === 'berry' && o.fruit && !o.gone && Math.abs(P.x - o.x) < 50 && Math.abs(P.y - o.y) < 40) return { t: 'E: PICK BERRIES', fn: () => { o.fruit = false; const n = 1 + (Math.random() < .5 ? 1 : 0); P.berries += n; hud(); snd('leaf'); toast(`+${n} ORAN BERRY`); setTimeout(() => o.fruit = true, 60000); } };
  if (!FISH && !inTown(P.x, P.y)) { const sp = fishSpot(); if (sp) return { t: 'E: FISH', fn: () => fish(sp) }; }
  return null;
}
// fishing: stand on the shore, wait for a bite and a Pokémon from that water answers
let FISH = false;
function fishSpot() { const dirs = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] }, [fx, fy] = dirs[P.dir] || [0, 1]; for (const r of [60, 90, 120]) if (waterAt(P.x + fx * r, P.y + fy * r - 10)) return { x: P.x + fx * r, y: P.y + fy * r - 10 }; for (const [dx, dy] of Object.values(dirs)) if (waterAt(P.x + dx * 60, P.y + dy * 60 - 10)) return { x: P.x + dx * 60, y: P.y + dy * 60 - 10 }; return null; }
function fish(sp) {
  FISH = true; goal = null; msg('You cast your line...', '#9fe8ff'); toast('WAITING FOR A BITE...');
  setTimeout(() => {
    FISH = false; if (P.dead || dlgOpen() || ENC) return; if (Math.random() < .25) { msg('Nothing bit.', '#ddd'); return; }
    const pond = PONDM[Math.floor(sp.y / TS) * WT + Math.floor(sp.x / TS)], night = isNight(), pool = SP.filter(s => s.h.includes(pond ? 'P' : 'S') && isNightSp(s, night)); if (!pool.length) return;
    const w = mkWild(weighted(pool), sp.x, sp.y); w.water = true; w.hab = pond ? 'POND' : 'SEA'; WILD.push(w); toast('SOMETHING BIT!'); questEvent('fish'); encounter(w, false);
  }, rnd(1800, 4200));
}
function act() { if (dlgOpen()) return; const n = nearest(); n && n.fn(); }
function startWorld(sv) {
  if (sv) SEED = sv.seed; genWorld(); makeMini(); genNpcs(); WILD = []; ITEMS = []; QUESTS = []; EVENTS = { next: 25, merchant: null, flock: null, chest: null }; weather = { id: 'clear', t: 0 }; T = 0; ENC = null; Object.assign(P, { hp: 100, coins: 60, balls: 5, great: 0, ultra: 0, potions: 2, berries: 3, repel: 0, map: 0, dead: 0, deaths: 0, wins: 0, last: 0 }); P.party = new Set(); P.seen = new Set(); FID = null; WP = -1; WAN.w = null; WAN.next = 240;
  const T0 = TOWNS[0]; P.x = T0.doors.center.x; P.y = T0.doors.center.y + 90; T0.hv = 1; reveal(T0.cx, T0.cy, 12); hud(); partyUi();
  for (let i = 0; i < 200; i++) { const x = rnd(120, WW - 120), y = rnd(120, WH - 120); if (!blocked(x, y) && !inTown(x, y)) ITEMS.push({ k: 'item', type: pick(['coin', 'coin', 'coin', 'ball', 'ball', 'potion']), x, y }); }
  if (sv) applySave(sv); FOLLOW = mkFollow(); hud(); partyUi();
  msg(sv ? 'Welcome back! The world is just as you left it.' : 'Welcome to ' + T0.n + '! Explore, fight, catch.', '#ffe27a');
}
// the follower is the fighter chosen on the title screen, or any Pokémon picked in the pause menu
function mkFollow() { const want = FID || selYou, id = has8(want) ? want : 25, p = dexById(id); return { id, key: p ? p.name : 'pikachu', trail: [], at: 0, face: 1, row: 0, x: P.x - 30, y: P.y }; }
const SAVE = 'pf_world', hasSave = () => { try { return !!localStorage.getItem(SAVE); } catch (e) { return false; } };
function saveNow() {
  if (!STARTED || !fog) return; try { localStorage.setItem(SAVE, JSON.stringify({ v: 1, seed: SEED, T, style: STYLE, fid: FID, wp: WP, hv: TOWNS.map(t => t.hv), q: QUESTS, fog: fog.toDataURL(), P: { hp: P.hp, coins: P.coins, balls: P.balls, great: P.great, ultra: P.ultra, potions: P.potions, berries: P.berries, map: P.map, deaths: P.deaths, wins: P.wins, last: P.last, x: P.x, y: P.y, party: [...P.party], seen: [...P.seen] } })); } catch (e) { }
}
function applySave(sv) {
  T = sv.T || 0; Object.assign(P, sv.P, { dead: 0, repel: 0, ultra: sv.P.ultra || 0 }); P.party = new Set(sv.P.party || []); P.seen = new Set(sv.P.seen || sv.P.party || []); FID = sv.fid || null; WP = sv.wp == null ? -1 : sv.wp; QUESTS = sv.q || []; TOWNS.forEach((t, i) => t.hv = (sv.hv || [])[i] || 0); if (sv.style) STYLE = sv.style;
  if (sv.fog) { const im = new Image(); im.onload = () => { fogG.clearRect(0, 0, WT, HT); fogG.drawImage(im, 0, 0); }; im.src = sv.fog; }
}
let saveT = 15;
let g = null, last = 0;
function frame(t) {
  const dt = Math.min(.05, (t - last) / 1000); last = t; if (!TV || !BIO || !STARTED) return;
  ROOT.classList.toggle('busy', dlgOpen()); ghostTick(); saveT -= dt; if (saveT <= 0) { saveT = 15; saveNow(); }
  if (!fightOpen()) T += dt; const busy = dlgOpen();
  // the hero
  if (P.dead) { P.dead -= dt; if (P.dead <= 0) respawn(); }
  else if (!busy) {
    const kd = k => !FISH && (held[k] || vk[k]); let dx = (kd('d') || kd('arrowright') ? 1 : 0) - (kd('a') || kd('arrowleft') ? 1 : 0), dy = (kd('s') || kd('arrowdown') ? 1 : 0) - (kd('w') || kd('arrowup') ? 1 : 0), mag = 1;
    if (!dx && !dy && !FISH && stick.id !== null && Math.hypot(stick.dx, stick.dy) > .15) { dx = stick.dx; dy = stick.dy; mag = Math.min(1, Math.hypot(dx, dy)); }
    if (!dx && !dy && goal && !FISH) { const ex = goal.x - P.x, ey = goal.y - P.y, d = Math.hypot(ex, ey); if (d < 8) goal = null; else { dx = ex / d; dy = ey / d; } }
    const run = held.shift || P.run, sp = (run ? 255 : 175) * dt * mag, m = Math.hypot(dx, dy) || 1; P.mv = !!(dx || dy);
    if (P.mv) { const bx = P.x, by = P.y; if (!blocked(P.x + dx / m * sp, P.y)) P.x += dx / m * sp; if (!blocked(P.x, P.y + dy / m * sp)) P.y += dy / m * sp; if (goal && Math.abs(P.x - bx) + Math.abs(P.y - by) < .01) goal = null; P.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'); P.t += dt * (run ? 12 : 8); }
    if (inTown(P.x, P.y) && !P.mv) P.hp = Math.min(P.max, P.hp + 2 * dt);
    if (P.repel > 0) P.repel -= dt; P.hurtT = Math.max(0, P.hurtT - dt);
    for (const T of TOWNS) if (!T.hv && Math.hypot(P.x - T.X, P.y - T.Y) < 600) { T.hv = 1; msg('You found ' + T.n + '!', '#ffe27a'); questEvent('visit', T.i); }
    const tx = Math.floor(P.x / TS), ty = Math.floor(P.y / TS); if (P.mv) reveal(tx, ty, 7); P.hp = Math.min(P.max, P.hp);
  }
  if (!P.dead) { if (ENC && ENC.hostile && !fightOpen() && $('dlg').style.display === 'block') { ENC.t -= dt; if (ENC.t <= 0) { const d = Math.round(ENC.w.sp.pw * rnd(.75, 1.25)); hurt(d); ENC.t = 3.4; if (!P.dead && ENC) encDialog(`It hit you for ${d}!`); } } }
  // the world
  if (!busy) { for (const n of NPCS) npcStep(n, dt); for (const w of WILD) wildStep(w, dt); WILD = WILD.filter(w => !w.gone); denTick(dt); if (!ENC && Math.random() < dt * 1.2) spawnWild(); }
  eventTick(dt); wanderTick(dt); NPCS = NPCS.filter(n => !n.gone);
  { const hb = BIO[clamp(Math.floor(P.y / TS), 0, HT - 1) * WT + clamp(Math.floor(P.x / TS), 0, WT - 1)]; for (const [k, on] of [['snow', hb === 5], ['sand', hb === 4 && !isNight()], ['fog', hb === 6]]) FXA[k] = clamp(FXA[k] + (on ? dt : -dt) * .6, 0, 1); }
  for (const w of WILD) if (!w.gone && !w.hide && !P.seen.has(w.sp.id) && Math.abs(w.x - P.x) < 480 && Math.abs(w.y - P.y) < 260) { P.seen.add(w.sp.id); msg('Pokédex: ' + w.sp.n + ' spotted', '#bfe8ff'); }
  if (WP >= 0 && TOWNS[WP] && Math.hypot(TOWNS[WP].X - P.x, TOWNS[WP].Y - P.y) < 320) { msg('You reached ' + TOWNS[WP].n + '.', '#37e0ff'); snd('chime'); WP = -1; }
  if (!busy) for (const it of ITEMS.slice()) if (it.k === 'item' && Math.hypot(P.x - it.x, P.y - it.y) < 26) { ITEMS.splice(ITEMS.indexOf(it), 1); if (it.type === 'coin') { const c = Math.round(rnd(5, 15)); P.coins += c; toast('+' + c + ' COINS'); } else if (it.type === 'ball') { P.balls++; toast('+1 POKE BALL'); } else { P.potions++; toast('+1 POTION'); } hud(); }
  ITEMS = ITEMS.filter(i => !i.gone);
  // follower: your Pokémon walks a little behind
  if (FOLLOW) { FOLLOW.trail.push({ x: P.x, y: P.y, t: T }); while (FOLLOW.trail.length > 2 && FOLLOW.trail[1].t < T - .6) FOLLOW.trail.shift(); const p = FOLLOW.trail[0], d = Math.hypot(p.x - FOLLOW.x, p.y - FOLLOW.y); if (d > 3) { FOLLOW.face = p.x > FOLLOW.x ? 1 : -1; FOLLOW.row = rowOf(p.x - FOLLOW.x, p.y - FOLLOW.y); FOLLOW.x += (p.x - FOLLOW.x) * Math.min(1, dt * 6); FOLLOW.y += (p.y - FOLLOW.y) * Math.min(1, dt * 6); FOLLOW.mv = true; } else FOLLOW.mv = false; FOLLOW.at += dt * 60; }
  // camera and drawing
  cam.x = clamp(P.x - 480, 0, WW - 960); cam.y = clamp(P.y - (busy ? 330 : 280), 0, WH - 480); draw(); updateUi();
  if (typing) { typing.c += dt * 45; $('dtx').innerHTML = typing.s.slice(0, Math.floor(typing.c)) + (typing.c >= typing.s.length ? typing.post : ''); }
}
function draw() {
  g.imageSmoothingEnabled = false; g.clearRect(0, 0, 960, 480); const ox = cam.x, oy = cam.y, tx0 = Math.floor(ox / TS), ty0 = Math.floor(oy / TS);
  for (let ty = ty0; ty <= ty0 + 9; ty++) for (let tx = tx0; tx <= tx0 + 17; tx++) { if (tx < 0 || ty < 0 || tx >= WT || ty >= HT) continue; const k = ty * WT + tx, b = BIO[k], r = ROAD[k], set = r === 2 ? TV.bridge : r ? (b === 4 || b === 1 || b === 5 ? TV.roadAlt : TV.road) : TV[b], v = set[Math.floor(h2(tx, ty, 5) * set.length)]; g.drawImage(v, tx * TS - Math.round(ox), ty * TS - Math.round(oy)); }
  const list = [];
  for (let ty = ty0 - 1; ty <= ty0 + 13; ty++) for (let tx = tx0 - 3; tx <= tx0 + 19; tx++) { const L = OG[ty * WT + tx]; if (L) for (const o of L) list.push({ y: o.y, o }); }
  for (const n of NPCS) if (!n.inside) list.push({ y: n.y, n }); for (const w of WILD) if (!w.hide) list.push({ y: w.y, w }); for (const it of ITEMS) list.push({ y: it.y, it }); list.push({ y: P.y, hero: true }); if (FOLLOW && !P.dead) list.push({ y: FOLLOW.y, fol: true });
  list.sort((a, b) => a.y - b.y);
  for (const e of list) {
    if (e.hero) drawHero(); else if (e.n) drawNpc(g, e.n, ox, oy); else if (e.w) drawWild(e.w, ox, oy);
    else if (e.it) { const it = e.it, x = it.x - ox, y = it.y - oy; if (it.k === 'chest') { const im = IMG[it.open ? 'item1_2' : 'item1_1']; g.fillStyle = 'rgba(255,230,120,' + (.2 + .12 * Math.sin(performance.now() / 250)) + ')'; if (!it.open) { g.beginPath(); g.arc(x, y - 16, 26, 0, 7); g.fill(); } g.drawImage(im, x - im.width * .35, y - im.height * .7, im.width * .7, im.height * .7); } else { const bob = Math.sin(performance.now() / 260 + it.x) * 3; g.fillStyle = 'rgba(255,240,140,.2)'; g.beginPath(); g.arc(x, y - 10, 16, 0, 7); g.fill(); if (it.type === 'ball') g.drawImage(BALLC.red, x - 13, y - 26 + bob, 26, 26); else { const im = IMG[it.type === 'coin' ? 'item0_5' : 'item0_0'], s = it.type === 'coin' ? .6 : .5; g.drawImage(im, x - im.width * s / 2, y - im.height * s + bob, im.width * s, im.height * s); } } }
    else if (e.fol) drawFollower(); else { const o = e.o; if (o.kind === 'cave') { drawCave(o, ox, oy); continue; } if (o.kind === 'burrow') { drawBurrow(o, ox, oy); continue; } const im = IMG[o.img]; if (!im || !im.width || o.gone) continue; const w = im.width * o.s, h = im.height * o.s, sway = o.occ && !o.occ.gone ? Math.sin(performance.now() / 150 + o.x) * (o.occ.st === 'perch' ? 1.6 : 3.5) : 0; if (o.kind === 'berry' && !o.fruit) g.globalAlpha = .75; g.drawImage(im, o.x - ox - w / 2 + sway, o.y - oy - h, w, h); g.globalAlpha = 1; if (o.kind === 'berry' && o.fruit) { g.fillStyle = '#e04040'; g.fillRect(o.x - ox - 6, o.y - oy - h * .6, 4, 4); g.fillRect(o.x - ox + 4, o.y - oy - h * .45, 4, 4); } if (o.occ && !o.occ.gone && o.occ.st === 'perch') { g.fillStyle = '#7fd05a'; for (let i = 0; i < 3; i++) { const ph = (performance.now() / 900 + i / 3) % 1; g.fillRect(o.x - ox - 14 + i * 14 + Math.sin(ph * 6 + i) * 5, o.y - oy - h * .75 + ph * h * .5, 4, 3); } } }
  }
  if (EVENTS.flock) { for (let i = 0; i < 6; i++) { const fx = EVENTS.flock.x - i * 46 - ox, fy = EVENTS.flock.y + Math.sin(i * 1.7 + T) * 24 - oy; if (has8(16)) drawP8(g, 16, 'Walk', T * 60 + i * 7, 2, fx, fy, 1.2); } }
  // weather, night, light
  if (FXA.snow > .02) { g.fillStyle = `rgba(255,255,255,${.85 * FXA.snow})`; for (let i = 0; i < 70; i++) { const x = ((h2(i, 1, 3) * 1000 + Math.sin(T * .7 + i) * 28 - T * 16) % 1000 + 1000) % 1000, y = (h2(i, 2, 3) * 560 + T * (38 + (i % 5) * 12)) % 520; g.fillRect(x - 20, y - 20, 2 + i % 3, 2 + i % 3); } }
  if (FXA.sand > .02) { g.fillStyle = `rgba(214,160,70,${.1 * FXA.sand})`; g.fillRect(0, 0, 960, 480); g.strokeStyle = `rgba(236,196,120,${.5 * FXA.sand})`; g.lineWidth = 1; g.beginPath(); for (let i = 0; i < 40; i++) { const x = ((h2(i, 5, 3) * 1100 + T * 340) % 1100) - 80, y = h2(i, 6, 3) * 480; g.moveTo(x, y); g.lineTo(x + 28, y + 3); } g.stroke(); }
  if (FXA.fog > .02) { const t = performance.now() / 5000; g.fillStyle = `rgba(150,190,110,${.11 * FXA.fog})`; for (let i = 0; i < 6; i++) { const mx = ((h2(i, 8, 7) * 1300 + t * 40 * (1 + i % 3)) % 1300) - 180, my = 60 + h2(i, 9, 7) * 380; g.beginPath(); g.ellipse(mx, my, 220, 44 + 12 * Math.sin(t * 3 + i), 0, 0, 7); g.fill(); } }
  if (GN.on) { const t = performance.now() / 4000; g.fillStyle = 'rgba(150,120,200,.10)'; for (let i = 0; i < 6; i++) { const mx = ((h2(i, 3, 7) * 1400 + t * 60 * (1 + i % 3)) % 1400) - 220, my = 80 + h2(i, 4, 7) * 360; g.beginPath(); g.ellipse(mx, my, 240, 38 + 14 * Math.sin(t * 3 + i), 0, 0, 7); g.fill(); } }
  if (weather.id === 'rain') { g.fillStyle = 'rgba(20,40,90,.22)'; g.fillRect(0, 0, 960, 480); g.strokeStyle = 'rgba(170,200,255,.55)'; g.lineWidth = 1; g.beginPath(); for (let i = 0; i < 90; i++) { const x = (h2(i, 1, 9) * 1100 + T * 160) % 1100 - 100, y = (h2(i, 2, 9) * 600 + T * 520) % 560 - 40; g.moveTo(x, y); g.lineTo(x - 4, y + 12); } g.stroke(); }
  const dk = darkness(); if (dk > .02) { lc.clearRect(0, 0, 960, 480); lc.globalCompositeOperation = 'source-over'; lc.fillStyle = `rgba(8,14,52,${dk})`; lc.fillRect(0, 0, 960, 480); lc.globalCompositeOperation = 'destination-out'; const hole = (x, y, r, a) => { const gr = lc.createRadialGradient(x, y, 2, x, y, r); gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); lc.fillStyle = gr; lc.fillRect(x - r, y - r, r * 2, r * 2); }; hole(P.x - ox, P.y - oy - 30, 90, .55); for (const T of TOWNS) for (const o of LAMPS.filter(o => Math.abs(o.x - T.X) < 700 && Math.abs(o.x - P.x) < 700 && Math.abs(o.y - P.y) < 500)) hole(o.x - ox, o.y - oy - 60, 110, .9); lc.globalCompositeOperation = 'source-over'; g.drawImage(lcv, 0, 0); }
  // pointer to the chosen waypoint town
  if (WP >= 0 && TOWNS[WP]) { const dx = TOWNS[WP].X - P.x, dy = TOWNS[WP].Y - P.y, d = Math.hypot(dx, dy); if (d > 420) { const a = Math.atan2(dy, dx), ax = 480 + Math.cos(a) * 200, ay = 240 + Math.sin(a) * 125; g.save(); g.translate(ax, ay); g.rotate(a); g.fillStyle = '#37e0ff'; g.strokeStyle = '#000'; g.lineWidth = 2; g.beginPath(); g.moveTo(14, 0); g.lineTo(-8, -9); g.lineTo(-8, 9); g.closePath(); g.fill(); g.stroke(); g.restore(); g.font = 'bold 11px monospace'; g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 3; const lab = TOWNS[WP].n + ' ' + Math.round(d / TS); g.strokeText(lab, ax - 34, ay + 24); g.fillText(lab, ax - 34, ay + 24); } }
  // pointer to the treasure chest
  if (EVENTS.chest && !EVENTS.chest.open) { const dx = EVENTS.chest.x - P.x, dy = EVENTS.chest.y - P.y, d = Math.hypot(dx, dy); if (d > 300) { const a = Math.atan2(dy, dx); g.save(); g.translate(480 + Math.cos(a) * 190, 240 + Math.sin(a) * 120); g.rotate(a); g.fillStyle = '#ffd34d'; g.strokeStyle = '#000'; g.lineWidth = 2; g.beginPath(); g.moveTo(14, 0); g.lineTo(-8, -9); g.lineTo(-8, 9); g.closePath(); g.fill(); g.stroke(); g.restore(); } }
  if (P.hurtT > 0) { g.fillStyle = `rgba(255,40,40,${P.hurtT * .5})`; g.fillRect(0, 0, 960, 480); }
}
const lcv = document.createElement('canvas'); lcv.width = 960; lcv.height = 480; const lc = lcv.getContext('2d');
function drawWild(w, ox, oy) {
  const x = w.x - ox, y = w.y - oy, sp = w.sp, I = PMD8[sp.id].Idle, r = (I.bb[2] - I.bb[0]) * 1.7 * .42, now = performance.now(); let al = 1, wz = w.z;
  if (w.ghost) { wz = 16 + Math.sin(now / 350 + w.y) * 6; al = clamp(w.gal == null ? 1 : w.gal, 0, 1) * (.55 + .2 * Math.sin(now / 420 + w.x)); const gr = g.createRadialGradient(x, y - 40, 4, x, y - 40, 54); gr.addColorStop(0, `rgba(170,110,255,${.38 * al})`); gr.addColorStop(1, 'rgba(170,110,255,0)'); g.fillStyle = gr; g.fillRect(x - 54, y - 94, 108, 108); }
  if (w.den && (w.den.k === 'cave' || w.den.k === 'burrow')) al = clamp(Math.hypot(w.den.x - w.x, w.den.y - w.y) / 34, .05, 1);
  g.globalAlpha = al;
  if (w.water) { const t = performance.now() / 700; g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 2; for (let i = 0; i < 2; i++) { const k = (t + i / 2) % 1; g.globalAlpha = al * (1 - k); g.beginPath(); g.ellipse(x, y, r * (.8 + k * .9), 5 + k * 5, 0, 0, 7); g.stroke(); } g.globalAlpha = al; g.save(); g.beginPath(); g.rect(x - 90, y - 150, 180, 150); g.clip(); drawCreature(g, sp, w.st, w.at, w.row, x, y + 7); g.restore(); }
  else { g.fillStyle = `rgba(0,0,0,${wz > 2 ? .16 : .28})`; g.beginPath(); g.ellipse(x, y - 1, r, 4.5, 0, 0, 7); g.fill(); drawCreature(g, sp, w.st, w.at, w.row, x, y - wz); }
  g.globalAlpha = 1; const top = y - wz - (w.water ? 56 : 72);
  if (w.rare || RARE.has(sp.id)) { g.fillStyle = 'rgba(255,230,120,' + (.5 + .4 * Math.sin(performance.now() / 250)) + ')'; g.fillRect(x - 2, top + 6, 4, 4); }
  if (w.st === 'alert') { g.fillStyle = '#ffd34d'; g.font = 'bold 26px monospace'; g.fillText('!', x - 5, top - 4 - Math.abs(Math.sin(performance.now() / 90)) * 5); } else if (w.st === 'chase') { g.fillStyle = '#ff3b3b'; g.font = 'bold 22px monospace'; g.fillText('!', x - 4, top + Math.sin(performance.now() / 120) * 3); } else if (w.calm > 0) { g.fillStyle = '#9fe8ff'; g.font = 'bold 14px monospace'; g.fillText('~', x - 3, top); }
}
function drawCave(o, ox, oy) {
  const x = o.x - ox, y = o.y - oy, d = HAB.find(h => h.obj === o), awake = d && d.res && d.res.length && isNight();
  const mound = () => { g.beginPath(); g.moveTo(x - 74, y + 4); g.quadraticCurveTo(x - 76, y - 62, x - 26, y - 88); g.quadraticCurveTo(x + 6, y - 104, x + 44, y - 86); g.quadraticCurveTo(x + 80, y - 58, x + 74, y + 4); g.closePath(); };
  g.fillStyle = '#6a6b73'; mound(); g.fill(); g.fillStyle = '#868791'; g.beginPath(); g.moveTo(x - 52, y - 46); g.quadraticCurveTo(x - 22, y - 96, x + 20, y - 92); g.quadraticCurveTo(x + 46, y - 84, x + 58, y - 58); g.quadraticCurveTo(x + 8, y - 78, x - 52, y - 46); g.fill();
  g.strokeStyle = '#34343c'; g.lineWidth = 3; mound(); g.stroke(); g.fillStyle = '#0a0a10'; g.beginPath(); g.ellipse(x, y - 8, 30, 30, 0, Math.PI, 0); g.lineTo(x + 30, y + 2); g.lineTo(x - 30, y + 2); g.closePath(); g.fill();
  g.strokeStyle = '#4a4a54'; g.lineWidth = 4; g.beginPath(); g.ellipse(x, y - 8, 33, 33, 0, Math.PI, 0); g.stroke();
  if (awake && Math.floor(performance.now() / 1400) % 5) { g.fillStyle = '#ffe14a'; g.fillRect(x - 10, y - 18, 5, 4); g.fillRect(x + 6, y - 18, 5, 4); }
}
function drawBurrow(o, ox, oy) { const x = o.x - ox, y = o.y - oy; g.fillStyle = o.sand ? '#c9a064' : '#8a6a42'; g.beginPath(); g.ellipse(x, y - 2, 27, 11, 0, 0, 7); g.fill(); g.fillStyle = o.sand ? '#e0bb80' : '#a98458'; g.beginPath(); g.ellipse(x, y - 4, 24, 8, 0, 0, 7); g.fill(); g.fillStyle = '#1a1208'; g.beginPath(); g.ellipse(x, y - 2, 16, 6, 0, 0, 7); g.fill(); }
function flipDraw(im, x, y, flip) { const w = im.width * .85, h = im.height * .85; g.save(); g.translate(x, y); if (flip) g.scale(-1, 1); g.drawImage(im, -w / 2, -h, w, h); g.restore(); }
function drawHero() {
  const x = P.x - cam.x, y = P.y - cam.y; g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(x, y - 1, 16, 6, 0, 0, 7); g.fill();
  if (P.dead) { flipDraw(IMG.hero_die, x, y, false); return; }
  const flip = P.dir === 'right', im = P.hurtT > 0 ? IMG.hero_hurt : IMG[`boy_${P.dir === 'left' || flip ? 'right' : P.dir}_${P.mv ? Math.floor(P.t) % 4 : 0}`]; if (!im || !im.width) return; flipDraw(im, x, y, flip && P.hurtT <= 0); // the 'right' sheet shows the hero facing left
}
function drawFollower() { if (!FOLLOW || !has8(FOLLOW.id)) return; const x = FOLLOW.x - cam.x, y = FOLLOW.y - cam.y; g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.ellipse(x, y - 1, 20, 6, 0, 0, 7); g.fill(); if (STYLE === 'pdb') drawBw(g, FOLLOW.id, FOLLOW.key, FOLLOW.at, FOLLOW.row, x, y, 1.9, FOLLOW.mv); else drawP8(g, FOLLOW.id, FOLLOW.mv ? 'Walk' : 'Idle', FOLLOW.at, FOLLOW.row, x, y, 1.9); }
function updateUi() {
  const h = hourNow(), hh = Math.floor(h), mm = Math.floor((h - hh) * 60 / 10) * 10; $('clock').innerHTML = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')} ${isNight() ? 'NIGHT' : h < 8 ? 'DAWN' : h > 18 ? 'DUSK' : 'DAY'}<br>${weather.id === 'rain' ? 'RAIN' : 'CLEAR'}  ${BN[BIO[clamp(Math.floor(P.y / TS), 0, HT - 1) * WT + clamp(Math.floor(P.x / TS), 0, WT - 1)]].toUpperCase()}`;
  drawMini($('mini'), 140, 105); const n = !dlgOpen() && nearest(), pr = $('prompt'); if (n) { pr.style.display = 'block'; pr.textContent = n.t.replace(/^E: /, ''); pr.style.left = (P.x - cam.x) + 'px'; pr.style.top = (P.y - cam.y - 108) + 'px'; } else pr.style.display = 'none';
  if (P.repel > 0 && Math.floor(P.repel * 2) % 2 === 0) hud();
}
// ---------------------------------------------------------------- the screen: built once, opened from the title screen
const CSS = `
#worldPane{z-index:4;background:#000;align-items:stretch;justify-content:flex-start;text-align:left;font-family:'Courier New',monospace;touch-action:none;user-select:none;-webkit-user-select:none;overflow:hidden}
#worldPane *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
#worldPane #w_cv{position:absolute;left:0;top:0;width:960px;height:480px;image-rendering:pixelated}
#worldPane .whud{position:absolute;z-index:20;pointer-events:none}
#worldPane #w_stats{left:8px;top:6px;display:flex;flex-direction:column;gap:3px}
#worldPane .wbar{width:170px;height:16px;border:2px solid #111;border-radius:8px;background:#3a1c1c;overflow:hidden;position:relative}
#worldPane .wbar i{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(#ff6a5a,#c8372b)}
#worldPane .wbar b{position:absolute;left:0;right:0;top:-1px;text-align:center;font:700 11px 'Courier New',monospace;color:#fff;text-shadow:1px 1px 0 #000}
#worldPane #w_inv{display:flex;gap:4px;flex-wrap:wrap;width:262px}
#worldPane .chip{display:flex;align-items:center;gap:3px;padding:1px 6px 1px 3px;background:rgba(15,20,45,.82);border:1px solid #c8a24a;border-radius:10px;font:700 12px 'Courier New',monospace;color:#ffe27a}
#worldPane .chip img{height:18px;image-rendering:pixelated}
#worldPane #w_tick{left:50%;top:8px;transform:translateX(-50%);width:380px;text-align:center}
#worldPane #w_tick div{font:700 13px 'Courier New',monospace;color:#fff;text-shadow:1px 1px 0 #000,-1px 1px 0 #000,1px -1px 0 #000,-1px -1px 0 #000;margin-bottom:2px;animation:wfade 6s forwards}
@keyframes wfade{0%,80%{opacity:1}100%{opacity:0}}
#worldPane #w_mini{right:8px;top:8px;width:140px;height:105px;border:2px solid #c8a24a;border-radius:6px;background:#0b0d1a;image-rendering:pixelated;pointer-events:auto}
#worldPane #w_clock{right:8px;top:119px;background:rgba(15,20,45,.82);border:2px solid #c8a24a;border-radius:8px;padding:2px 8px;font:700 12px 'Courier New',monospace;color:#ffe27a;text-align:right}
#worldPane #w_prompt{position:absolute;z-index:21;display:none;padding:2px 8px;background:rgba(15,20,45,.92);border:2px solid #ffd34d;border-radius:6px;font:700 12px 'Courier New',monospace;color:#ffe27a;transform:translate(-50%,0);white-space:nowrap;pointer-events:none}
#worldPane #w_prompt::before{content:'A';color:#fff;background:#c0361f;border-radius:4px;padding:0 5px;margin-right:6px}
#worldPane #w_dlg{left:110px;right:110px;bottom:6px;height:130px;display:none;z-index:30}
#worldPane #w_dlg>img.bg{position:absolute;left:0;top:0;width:100%;height:100%;image-rendering:pixelated}
#worldPane #w_dpor{position:absolute;left:1.5%;top:7.5%;width:10.4%;height:85%;object-fit:cover;image-rendering:pixelated}
#worldPane #w_dnm{position:absolute;left:13.2%;top:2%;width:14%;text-align:center;font:700 11px 'Courier New',monospace;color:#fff;letter-spacing:1px}
#worldPane #w_dtx{position:absolute;left:13.5%;right:3.5%;top:24%;bottom:8%;font:700 13px/1.25 'Courier New',monospace;color:#3a2208;overflow:hidden}
#worldPane #w_dtx small{font-size:11px;color:#6a4a1a;display:block;margin-top:3px}
#worldPane #w_acts{right:110px;bottom:140px;display:none;gap:6px;flex-wrap:wrap;justify-content:flex-end;z-index:31;max-width:640px;pointer-events:auto}
#worldPane button.b{font:700 14px 'Courier New',monospace;color:#fff;background:#2c3f8f;border:2px solid #9fb4ff;border-radius:8px;padding:7px 14px;cursor:pointer}
#worldPane button.b.go{background:#c0361f;border-color:#ffb0a0}#worldPane button.b.ok{background:#1f8f4a;border-color:#a0ffc0}#worldPane button.b.dim{opacity:.45}
#worldPane .wctl{position:absolute;z-index:22}
#worldPane #w_stick{left:28px;bottom:28px;width:120px;height:120px;border-radius:50%;border:3px solid rgba(255,255,255,.35);background:rgba(15,20,45,.35);pointer-events:none;opacity:.5}
#worldPane #w_stick.on{opacity:1;background:rgba(15,20,45,.5)}
#worldPane #w_knob{position:absolute;left:50%;top:50%;width:52px;height:52px;margin:-26px 0 0 -26px;border-radius:50%;background:rgba(255,255,255,.55);border:2px solid #fff}
#worldPane .wrb{border-radius:50%;border:3px solid #ffd0a0;background:rgba(192,54,31,.85);color:#fff;font:700 15px 'Courier New',monospace;padding:0}
#worldPane #w_actb{right:22px;bottom:26px;width:78px;height:78px;font-size:28px}
#worldPane #w_runb{right:22px;bottom:116px;width:54px;height:54px;background:rgba(31,100,160,.85);border-color:#a0d0ff}
#worldPane #w_runb.sel{outline:3px solid #fff}
#worldPane #w_potb{right:110px;bottom:34px;width:54px;height:54px;background:rgba(31,143,74,.85);border-color:#a0ffc0;font-size:13px}
#worldPane #w_menub{right:8px;top:158px;width:76px;height:30px;border-radius:8px;border:2px solid #c8a24a;background:rgba(15,20,45,.85);color:#ffe27a;font:700 13px 'Courier New',monospace;padding:0}
#worldPane.busy .wctl{display:none}
#worldPane #w_shop{position:absolute;left:110px;top:22px;width:740px;height:424px;background:rgba(15,20,45,.96);border:3px solid #c8a24a;border-radius:12px;z-index:40;display:none;padding:10px 14px;overflow:auto;color:#e8ecf8}
#worldPane #w_shop h3{margin:0 0 6px;font:700 18px 'Courier New',monospace;color:#ffe27a}
#worldPane .row{display:flex;align-items:center;gap:10px;padding:4px 6px;border-bottom:1px solid #2c3354;font:700 13px 'Courier New',monospace;color:#e8ecf8}
#worldPane .row img{height:30px;width:34px;object-fit:contain;image-rendering:pixelated}
#worldPane .row .nm{flex:1}#worldPane .row .ds{flex:2;color:#9aa3c4;font-weight:400}#worldPane .row .pr{width:70px;color:#ffe27a;text-align:right}
#worldPane #w_bigmap{position:absolute;inset:0;background:rgba(8,10,24,.94);z-index:45;display:none;align-items:center;justify-content:center;flex-direction:column;color:#fff;font:700 12px 'Courier New',monospace}
#worldPane #w_fade{position:absolute;inset:0;background:#000;opacity:0;pointer-events:none;z-index:50;transition:opacity 1s;display:flex;align-items:center;justify-content:center;font:700 28px 'Courier New',monospace;color:#ff8a8a;text-align:center}
#worldPane #w_toast{position:absolute;left:50%;top:36%;transform:translate(-50%,-50%);z-index:55;background:rgba(15,20,45,.92);border:3px solid #ffd34d;border-radius:10px;padding:8px 16px;font:700 18px 'Courier New',monospace;color:#ffe27a;text-align:center;display:none;pointer-events:none}
#worldPane .wball{position:absolute;left:0;top:0;margin:-14px 0 0 -14px;width:28px;height:28px;border-radius:50%;border:3px solid #222;background:linear-gradient(#e63b2e 0 42%,#222 42% 58%,#f4f4f4 58%);z-index:50;pointer-events:none}
#worldPane .wpan{position:absolute;inset:0;z-index:48;display:none;align-items:center;justify-content:center;flex-direction:column;gap:9px;background:rgba(5,6,18,.9);color:#fff;text-align:center}
#worldPane .wpan h2{margin:0;font:900 30px 'Courier New',monospace;letter-spacing:5px;color:#ffe27a}
#worldPane .wpan p{margin:0;max-width:640px;font:700 12px/1.4 'Courier New',monospace;color:#b9c2e6}
#worldPane .wpan .mbtn{width:300px;height:44px;font:700 16px 'Courier New',monospace;color:#fff;background:#2c3f8f;border:2px solid #9fb4ff;border-radius:10px;cursor:pointer}
#worldPane .wpan .mbtn.gold{background:#a8741a;border-color:#ffd34d}#worldPane .wpan .mbtn.dark{background:#252a45;border-color:#566}
#worldPane #w_start{display:flex;z-index:49;background:radial-gradient(110% 90% at 50% -10%,#22337a 0,#0d1330 55%,#070a18 100%)}
#worldPane .wpick{display:flex;align-items:center;gap:12px;background:rgba(0,0,0,.35);border:2px solid #3a4680;border-radius:12px;padding:8px 14px}
#worldPane .wpick img{height:84px;image-rendering:pixelated}#worldPane .wpick b{display:block;font:700 18px 'Courier New',monospace;color:#fff}
#worldPane #w_partyList img{height:46px;image-rendering:pixelated;margin:0 3px;background:rgba(255,255,255,.08);border-radius:6px;cursor:pointer}
#worldPane #w_partyList img.cur{outline:2px solid #ffd34d}
#worldPane #w_partyList{max-width:700px;display:flex;flex-wrap:wrap;justify-content:center}
#worldPane .mrow{display:flex;gap:10px}#worldPane .mrow .mbtn{width:235px;height:40px}
#worldPane #w_dex{z-index:49}
#worldPane #w_dexInfo{font:700 12px 'Courier New',monospace;color:#9fb4ff}
#worldPane #w_dexGrid{display:grid;grid-template-columns:repeat(10,1fr);gap:4px;width:800px;max-height:262px;overflow:auto}
#worldPane .dx{background:rgba(255,255,255,.06);border-radius:6px;padding:3px 1px;cursor:pointer;font:700 9px 'Courier New',monospace;color:#6a7399;height:68px;overflow:hidden}
#worldPane .dx img{height:44px;display:block;margin:0 auto;image-rendering:pixelated}
#worldPane .dx.sn:not(.ct) img{opacity:.8}
#worldPane .dx.sn{color:#cfd6f4}#worldPane .dx.ct{color:#9fe8a0;background:rgba(80,200,120,.14)}
#worldPane .dx i{display:block;height:44px;font:700 24px/44px 'Courier New',monospace;font-style:normal;color:#39406a}
#worldPane #w_dexDet{min-height:38px;max-width:780px;font:700 12px/1.45 'Courier New',monospace;color:#e8ecf8}
`;
function build() {
  if (built) return; built = true; ROOT = document.getElementById('worldPane'); const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
  ROOT.innerHTML = `<canvas id="w_cv" width="960" height="480"></canvas>
<div class="whud" id="w_stats"><div class="wbar"><i id="w_hpi"></i><b id="w_hpt"></b></div><div id="w_inv"></div></div>
<div class="whud" id="w_tick"></div><canvas class="whud" id="w_mini" width="140" height="105"></canvas><div class="whud" id="w_clock"></div><div id="w_prompt"></div>
<div class="whud" id="w_dlg"><img class="bg" src="assets/world/ui_dialog.png"><img id="w_dpor" src="assets/world/portrait_hero.png"><div id="w_dnm"></div><div id="w_dtx"></div></div><div class="whud" id="w_acts"></div>
<div id="w_shop"></div><div id="w_bigmap"><canvas id="w_bm" width="640" height="440"></canvas><div id="w_bmleg"></div></div>
<div class="wctl" id="w_stick"><i id="w_knob"></i></div><button class="wctl wrb" id="w_actb">A</button><button class="wctl wrb" id="w_runb">RUN</button><button class="wctl wrb" id="w_potb">POT</button><button class="wctl" id="w_menub">MENU</button>
<div id="w_fade"></div><div id="w_toast"></div>
<div class="wpan" id="w_menu"><h2>PAUSED</h2><div class="mrow"><button class="mbtn gold" id="w_mResume">RESUME</button><button class="mbtn" id="w_mDex">POKEDEX</button></div><div class="mrow"><button class="mbtn" id="w_mStyle"></button><button class="mbtn" id="w_mWp"></button></div><div>YOUR POKEMON  (tap one to walk behind you)</div><div id="w_partyList"></div><button class="mbtn dark" id="w_mExit">SAVE AND EXIT</button></div>
<div class="wpan" id="w_dex"><h2>POKEDEX</h2><div id="w_dexInfo"></div><div id="w_dexGrid"></div><div id="w_dexDet"></div><button class="mbtn dark" id="w_dexClose">BACK</button></div>
<div class="wpan" id="w_start"><h2>OPEN WORLD</h2><p id="w_sInfo">A huge generated map: caves, burrows, ponds and trees each hold their own Pokémon, towns to trade and heal in, trainers on the roads, and ghosts after dark.</p><div class="wpick"><img id="w_sImg" alt=""><div><small>YOUR FIGHTER</small><b id="w_sNm"></b></div><button class="b" id="w_sPick">CHANGE</button></div><button class="mbtn gold" id="w_sCont">CONTINUE</button><button class="mbtn" id="w_sNew">NEW WORLD</button><button class="mbtn dark" id="w_sBack">BACK</button></div>`;
  g = $('cv').getContext('2d'); bindUi();
}
function bindUi() {
  const pos = e => { const r = ROOT.getBoundingClientRect(), k = r.width / 960; return [(e.clientX - r.left) / k, (e.clientY - r.top) / k]; };
  const ring = $('stick'), knob = $('knob'), rest = () => { ring.classList.remove('on'); ring.style.left = '28px'; ring.style.top = 'auto'; ring.style.bottom = '28px'; knob.style.transform = 'translate(0,0)'; };
  // a floating thumb stick: it appears where the left thumb lands and follows it, so the right side stays free for the buttons
  ROOT.addEventListener('pointerdown', e => {
    if (!active() || dlgOpen() || stick.id !== null || e.target.closest('button,#w_shop,#w_bigmap,#w_mini')) return; const [x, y] = pos(e); if (x > 560) return;
    stick.id = e.pointerId; stick.x = x; stick.y = y; stick.dx = stick.dy = 0; ring.classList.add('on'); ring.style.left = (x - 60) + 'px'; ring.style.top = (y - 60) + 'px'; ring.style.bottom = 'auto'; try { ROOT.setPointerCapture(e.pointerId); } catch (_) { }
  });
  ROOT.addEventListener('pointermove', e => {
    if (e.pointerId !== stick.id) return; const [x, y] = pos(e); let dx = x - stick.x, dy = y - stick.y; const d = Math.hypot(dx, dy), R = 46;
    if (d > R) { stick.x += dx / d * (d - R); stick.y += dy / d * (d - R); ring.style.left = (stick.x - 60) + 'px'; ring.style.top = (stick.y - 60) + 'px'; dx = dx / d * R; dy = dy / d * R; }
    stick.dx = dx / R; stick.dy = dy / R; knob.style.transform = `translate(${dx}px,${dy}px)`;
  });
  const up = e => { if (e.pointerId !== stick.id) return; stick.id = null; stick.dx = stick.dy = 0; rest(); };
  ROOT.addEventListener('pointerup', up); ROOT.addEventListener('pointercancel', up);
  const press = (id, fn) => $(id).addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); fn(); });
  press('actb', () => act()); press('potb', usePotion); press('runb', () => { P.run = !P.run; $('runb').classList.toggle('sel', P.run); }); press('menub', toggleMenu); press('mini', toggleMap); press('bigmap', toggleMap);
  $('mResume').onclick = toggleMenu; $('mStyle').onclick = () => { STYLE = STYLE === 'pmd' ? 'pdb' : 'pmd'; menuUi(); };
  $('mDex').onclick = openDex; $('dexClose').onclick = closeDex; $('mWp').onclick = cycleWp;
  $('mExit').onclick = () => { saveNow(); $('menu').style.display = 'none'; STARTED = false; showScreen('title'); };
  $('sPick').onclick = () => openPicker('you'); $('sBack').onclick = () => showScreen('title'); $('sCont').onclick = () => begin(true); $('sNew').onclick = () => begin(false);
}
// the phone's back button: close whatever is open, otherwise pause
function back() {
  if (!built || !STARTED) { showScreen('title'); return; }
  if ($('dex').style.display === 'flex') { closeDex(); return; } if ($('menu').style.display === 'flex') { toggleMenu(); return; } if ($('bigmap').style.display === 'flex') { toggleMap(); return; } if ($('shop').style.display === 'block') { $('shop').style.display = 'none'; return; }
  if ($('dlg').style.display === 'block') { if (ENC && ENC.hostile) return; if (ENC) { ENC.w.hold = false; ENC.w.cool = ENC.w.weak ? 60 : 10; ENC = null; } closeDlg(); return; }
  toggleMenu();
}
function toggleMenu() { const m = $('menu'); if (m.style.display === 'flex') { m.style.display = 'none'; return; } if (dlgOpen() || !STARTED) return; menuUi(); m.style.display = 'flex'; setTimeout(() => { if (m.style.display === 'flex') partyUi(); }, 700); }
function menuUi() { $('mStyle').textContent = 'SPRITES: ' + (STYLE === 'pmd' ? 'ACTION WALK' : 'POKEMONDB'); $('mWp').textContent = 'WAYPOINT: ' + (WP >= 0 && TOWNS[WP] ? TOWNS[WP].n.toUpperCase() : 'OFF'); partyUi(); }
// a pointer to a town you have visited: off, then each visited town in turn
function cycleWp() { const vis = TOWNS.filter(t => t.hv), at = vis.findIndex(t => t.i === WP), nx = at + 1; WP = nx < vis.length ? vis[nx].i : -1; menuUi(); saveNow(); }
// the Pokédex: every species of the world, silhouettes until you have seen it, with the habitat once you have
const HAB_N = { b: 'beaches', g: 'grassland', f: 'forests', d: 'deserts', s: 'snow', m: 'swamps', r: 'mountains', C: 'caves', B: 'burrows', T: 'trees', P: 'ponds', S: 'the sea', G: 'ghost hour' }, TEMP_N = { aggressive: 'attacks on sight', neutral: 'calm', timid: 'runs away' };
function openDex() { $('menu').style.display = 'none'; $('dex').style.display = 'flex'; dexUi(); setTimeout(() => { if ($('dex').style.display === 'flex') dexUi(); }, 700); }
function closeDex() { $('dex').style.display = 'none'; menuUi(); $('menu').style.display = 'flex'; }
function dexUi() {
  const seen = ALLSP.filter(s => P.seen.has(s.id)).length, caught = ALLSP.filter(s => P.party.has(s.id)).length; $('dexInfo').textContent = `SEEN ${seen}   CAUGHT ${caught}   OF ${ALLSP.length}`;
  $('dexGrid').innerHTML = ALLSP.slice().sort((a, b) => a.id - b.id).map(s => { const sn = P.seen.has(s.id), ct = P.party.has(s.id); return `<div class="dx ${sn ? 'sn' : ''} ${ct ? 'ct' : ''}" data-id="${s.id}">${sn ? `<img src="${por(s.id)}">` : '<i>?</i>'}<b>${sn ? s.n : '???'}</b></div>`; }).join('');
  $('dexGrid').querySelectorAll('.dx').forEach(c => c.onclick = () => dexDetail(+c.dataset.id));
}
function dexDetail(id) {
  const s = ALLSP.find(x => x.id === id); if (!s) return; if (!P.seen.has(id)) { $('dexDet').textContent = 'Not seen yet. Explore every habitat, and go out at night.'; return; }
  const tr = tierOf(s); $('dexDet').innerHTML = `#${String(id).padStart(3, '0')} ${s.n}  ${P.party.has(id) ? '(caught)' : '(seen)'}<br>${s.wander ? 'Rare wanderer: shows up at a random time, one at a time, somewhere that suits its type.' : `Lives in: ${s.h.map(t => HAB_N[t]).filter(Boolean).join(', ')}   Active: ${s.t === 'any' ? 'any time' : s.t === 'night' ? 'at night' : 'by day'}`}   ${TEMP_N[s.tp]}   Difficulty ${s.d}<br>${tr.nm}: ${pct(tr.base)} with a Poke Ball, ${Math.round(tr.flee * 100)}% to run when it breaks free`;
}
function startUi() {
  if (!owns(selYou)) selYou = PROG.firstOwned() || selYou; const p = dexById(selYou); $('sImg').src = spriteUrl(p); $('sNm').textContent = nm(p.name).toUpperCase(); $('sCont').style.display = hasSave() ? '' : 'none';
}
let inited = false;
async function begin(cont) {
  const info = $('sInfo'); info.textContent = 'BUILDING THE WORLD...'; await loadAll(); await new Promise(r => setTimeout(r, 40));
  if (!inited) { BALLIMG.red = BALLC.red.toDataURL(); BALLIMG.blue = BALLC.blue.toDataURL(); BALLIMG.ultra = BALLC.ultra.toDataURL(); makeTiles(); inited = true; }
  let sv = null; if (cont) { try { sv = JSON.parse(localStorage.getItem(SAVE)); } catch (e) { } } if (!sv) SEED = (Math.random() * 1e6) | 0;
  startWorld(sv); STARTED = true; $('start').style.display = 'none'; info.textContent = 'A huge generated map: caves, burrows, ponds and trees each hold their own Pokémon, towns to trade and heal in, trainers on the roads, and ghosts after dark.'; resume();
}
function resume() { if (running) return; running = true; last = performance.now(); requestAnimationFrame(loop); }
function loop(t) { if (screenName !== 'worldPane' || FIGHTING) { running = false; return; } requestAnimationFrame(loop); try { frame(t); } catch (e) { window.__wErr = e.stack; console.error(e); } }
function show() { build(); for (const k in held) held[k] = false; stick.id = null; $('menu').style.display = 'none'; if (STARTED) { $('start').style.display = 'none'; resume(); } else { $('start').style.display = 'flex'; startUi(); } }
document.addEventListener('visibilitychange', () => { if (document.hidden) saveNow(); });
const tw = document.getElementById('tWorld'); if (tw) tw.onclick = () => { audio(); showScreen('worldPane'); };
// the fights run as a challenge mode of the game itself (see CHL.startWorld in challenges.js)
if (typeof CHL !== 'undefined') {
  CHL.D.world = { name: 'Open World', c: '#7dffb0', goal: '', blurb: '', rules: [], time: () => 150, hud: () => null, result(c, me, win) { PROG.award({ win, you: selYou, foe: selRival, diff: selDiff, bo: 1, t: c.t, rounds: 1, taken: stats.taken }); showMsg(win ? 'VICTORY!' : 'DEFEATED', 1700); setTimeout(() => fightDone(win), 1800); } };
  const exit0 = CHL.exit; CHL.exit = () => { if (CHL.run && CHL.run.id === 'world') fightDone(false, true); else exit0(); };
}
return { show, back, refresh() { if (built && !STARTED) startUi(); }, fightDone, saveNow };
})();
