// Ground craters, broken ground, cracks and flying pebbles from one image sheet (assets/fx), tinted to the colour picked in Settings.
// Visual only: it keeps its own random numbers, so it never touches the simulation. Entries live in the game's `cracks` list.
const IMPACT = (() => {
  const RECTS = [[2, 2, 391, 174], [438, 2, 364, 184], [874, 2, 374, 161], [1310, 2, 360, 150], [2, 190, 358, 124], [438, 190, 358, 157], [874, 190, 381, 140], [1310, 190, 359, 151], [2, 378, 387, 175], [438, 378, 338, 170], [874, 378, 398, 179], [1310, 378, 334, 138], [2, 566, 385, 151], [438, 566, 346, 138], [874, 566, 376, 136], [1310, 566, 319, 151], [2, 754, 385, 166], [438, 754, 432, 138], [874, 754, 340, 122], [1310, 754, 337, 163]];
  const KINDS = { hole: [0, 2, 5, 8, 11, 13, 19], pit: [0, 2, 5, 8, 11, 13, 19], slab: [3, 4, 6, 7, 10, 12, 14, 15, 16, 17, 18], crack: [1, 9], wall: [1, 9] };
  const SIZES = { small: 260, huge: 480, massive: 720 }, SCALE = { hole: 1, pit: .55, slab: .9, crack: .75, wall: .65 }, RANK = { crack: 0, pit: 1, slab: 2, hole: 3 };
  const RUBBLE = { hole: [16, 4], pit: [9, 1], slab: [12, 2], crack: [7, 1], wall: [6, 1] }; // [pieces, of them large]
  const CAP = { wall: [3, 8], pit: [8, 30], floor: [3, 24] }, group = c => c.wall ? 'wall' : c.kind === 'pit' ? 'pit' : 'floor'; // most marks at once: [fade out, stay]
  const TONES = { earth: [[38, 22, 10], [182, 132, 84]], soil: [[24, 13, 7], [134, 94, 62]] }, LIFE_DEF = 7, LIFE_MAX = 40;
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, put = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } };
  let size = SIZES[get('pf_impsize')] ? get('pf_impsize') : 'small', tone = ['earth', 'auto', 'soil'].includes(get('pf_imptone')) ? get('pf_imptone') : 'earth';
  let on = get('pf_impon') !== '0';
  let stay = get('pf_impstay') === '1';
  let life = +get('pf_imptime') >= 3 && +get('pf_imptime') <= LIFE_MAX ? +get('pf_imptime') : LIFE_DEF;
  // marks that last longer are allowed to pile up higher, up to what Stay allows
  const most = g => CAP[g][0] + Math.round((CAP[g][1] - CAP[g][0]) * (stay ? 1 : Math.max(0, life - LIFE_DEF) / (LIFE_MAX - LIFE_DEF)));
  let seed = 7, last = -1, sheet = null, pebble = null, made = null, madeFor = '', autoKey = '', autoTone = null;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;

  // files are read through a blob so their pixels can be changed and sampled, also inside the phone app
  function loadImg(url, done) {
    const x = new XMLHttpRequest(); x.open('GET', url); x.responseType = 'blob';
    x.onload = () => { if (!x.response) return; const im = new Image(); im.onload = () => done(im); im.src = URL.createObjectURL(x.response); };
    x.send();
  }
  const loadArt = () => { if (sheet) return; loadImg('assets/fx/impacts.png', im => sheet = im); loadImg('assets/fx/pebble.png', im => pebble = im); };
  if (on) loadArt(); // not even decoded while impacts are off

  function recolour(img, [lo, hi]) {
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height), p = d.data;
    for (let i = 0; i < p.length; i += 4) {
      if (!p[i + 3]) continue;
      const t = Math.min(1, Math.max(0, (p[i] - 30) / 140));
      for (let k = 0; k < 3; k++) p[i + k] = lo[k] + (hi[k] - lo[k]) * t;
    }
    g.putImageData(d, 0, 0); return c;
  }
  // "Auto": darker than the arena floor for the dug parts and near the floor colour for the slabs, lifted on dark floors
  function toneFrom(f) {
    const dark = (f[0] * 3 + f[1] * 6 + f[2]) / 10 < 70;
    return [f.map(v => v * (dark ? .45 : .34)), f.map(v => Math.min(255, dark ? v * 1.6 + 34 : v * .92))];
  }
  function sample(img) { // for a player's own map
    try {
      const c = document.createElement('canvas'); c.width = 24; c.height = 4;
      const g = c.getContext('2d'); g.drawImage(img, 0, img.height * .82, img.width, img.height * .18, 0, 0, 24, 4);
      const d = g.getImageData(0, 0, 24, 4).data;
      return toneFrom([0, 1, 2].map(k => { let s = 0; for (let i = k; i < d.length; i += 4) s += d[i]; return s / 96; }));
    } catch (e) { return TONES.earth; }
  }
  function followArena() {
    const t = typeof curTheme !== 'undefined' ? curTheme : null; if (!t) return;
    const key = t.id + (t.custom && t.img ? ':ready' : ''); if (key === autoKey) return; autoKey = key;
    const known = !t.custom && GROUND_COL[t.id];
    autoTone = known ? toneFrom(hexRgb(known)) : sample(curBg);
  }
  function tinted() {
    if (!sheet || !pebble) return null;
    if (tone === 'auto') followArena();
    const pair = tone === 'auto' ? autoTone || TONES.earth : TONES[tone], key = tone + pair;
    if (madeFor !== key) { madeFor = key; made = { sheet: recolour(sheet, pair), pebble: recolour(pebble, pair) }; }
    return made;
  }

  function pick(list) { let n; do n = list[Math.floor(rand() * list.length)]; while (list.length > 1 && n === last); return last = n; }
  // three clearly different sizes, so the rubble reads on a phone screen
  function pebbles(x, y0, n, big, spread, wall, dir) {
    return Array.from({ length: n }, (_, i) => {
      const w = i < big ? 38 + rand() * 20 : i < n * .5 ? 22 + rand() * 12 : 10 + rand() * 7, heft = w > 36 ? .75 : 1;
      const vx = (wall ? -wall * (60 + rand() * 300) : dir ? -dir * (30 + rand() * 260) : (rand() - .5) * 520) * heft, vy = -(220 + rand() * 460) * heft, floor = wall ? GROUND + 10 : y0 + rand() * 40 - 2;
      return { x: x + (rand() - .5) * spread, y: y0, vx, vy, floor, land: (-vy + Math.sqrt(Math.max(0, vy * vy + 3000 * (floor - y0)))) / 1500, w, a: rand() * 6.28, spin: (rand() - .5) * 14 };
    });
  }
  const share = () => typeof lowQ !== 'undefined' && lowQ ? .5 : 1;
  // loose stones without a mark in the floor
  function debris(x, { ly = 0, dir = 0, n = 3, big = 0 } = {}) {
    if (!on || !cracks || !isFinite(x)) return;
    cracks.push({ kind: 'debris', x, t: 0, dur: 1.4, w: 200, wall: 0, peb: pebbles(x, GROUND - 6 + ly, Math.ceil(n * share()), Math.round(big * share()), 30, 0, dir) });
  }
  // something rolling along the floor (o keeps the pace): a few stones fly up behind it
  function roll(o, x, dir, ly, dt) {
    o.rubT = (o.rubT || 0) - dt; if (o.rubT > 0) return; o.rubT = .06;
    debris(x - dir * 30, { ly, dir, n: 3, big: rand() < .4 ? 1 : 0 });
  }

  // kind: hole | pit | slab | crack | wall. opts: delay (s), k (size), ly (lane offset), out (which side of the arena a wall is), y (wall hit height)
  function add(kind, x, opts = {}) {
    if (!on || !cracks || !isFinite(x)) return;
    const marks = cracks.filter(o => !o.wall && o.kind !== 'debris');
    if (kind === 'pit' && marks.some(o => Math.abs(o.x - x) < 40 && o.t > .35 && o.t < 2)) return debris(x, { ly: opts.ly, n: 9, big: 2 });
    const c = { kind, x, t: -(opts.delay || 0), dur: stay ? Infinity : life, ly: opts.ly || 0, wall: kind === 'wall' ? opts.out || 1 : 0, y: opts.y, n: pick(KINDS[kind]), flip: rand() < .5 };
    c.w = SIZES[size] * SCALE[kind] * (.92 + rand() * .16) * (opts.k || 1);
    if (c.wall) c.w = Math.min(c.w, 240); // any longer and a pole crack reads as a dead tree
    if (!c.wall) {
      const near = marks.find(o => Math.abs(o.x - x) < Math.min(130, (o.w + c.w) * .22) && Math.abs(o.t - c.t) < .35);
      if (near) { if (RANK[near.kind] >= RANK[kind]) return; cracks.splice(cracks.indexOf(near), 1); }
    }
    const same = cracks.filter(o => o.kind !== 'debris' && group(o) === group(c) && o.t < o.dur - 1.2);
    if (same.length >= most(group(c))) same[0].dur = Math.max(0, same[0].t) + .3;
    const [n, big] = RUBBLE[kind];
    c.peb = pebbles(x, c.wall ? c.y : GROUND - 6 + c.ly, Math.ceil(n * share()), Math.round(big * share()), c.wall ? 0 : c.w * .5, c.wall, 0);
    cracks.push(c);
  }

  const offScreen = c => c.t < 0 || c.x < camX - c.w - 300 || c.x > camX + W + c.w + 300;
  function stone(g, art, p, t, alpha) {
    const ph = p.w * art.pebble.height / art.pebble.width;
    g.save(); g.globalAlpha = alpha; g.translate(p.x + p.vx * t, p.y + p.vy * t + 750 * t * t); g.rotate(p.a + p.spin * t); g.drawImage(art.pebble, -p.w / 2, -ph / 2, p.w, ph); g.restore();
  }
  // floor pass (or wall pass): the marks and the stones that have come to rest
  function draw(g, walls) {
    const art = cracks.length ? tinted() : null; if (!art) return;
    for (const c of cracks) {
      if (!c.wall === walls || offScreen(c)) continue;
      if (c.kind !== 'debris') {
        const [sx, sy, sw, sh] = RECTS[c.n], pop = 1 - .25 * Math.max(0, 1 - c.t / .09), w = c.w * pop;
        g.save(); g.globalAlpha = Math.min(1, c.t / .05) * Math.min(1, Math.max(0, (c.dur - c.t) / 1.2));
        if (c.wall) { g.translate(c.x + c.wall * 14, c.y); g.rotate(Math.PI / 2); g.scale(c.flip ? -1 : 1, 1); g.drawImage(art.sheet, sx, sy, sw, sh, -w / 2, -w * sh / sw / 2, w, w * sh / sw); }
        else { const h = Math.min(200, w * sh / sw * .7); g.translate(c.x, GROUND + 6 + c.ly); g.scale(c.flip ? -1 : 1, 1); g.drawImage(art.sheet, sx, sy, sw, sh, -w / 2, -h / 2, w, h); }
        g.restore();
      }
      const left = Math.min(1, (c.dur - c.t) * 2);
      if (left > 0) for (const p of c.peb) if (c.t >= p.land) stone(g, art, p, p.land, left);
    }
  }
  // stones still in the air pass in front of the fighters
  function front(g) {
    const art = cracks.length ? tinted() : null; if (!art) return;
    for (const c of cracks) if (!offScreen(c)) for (const p of c.peb) if (c.t < p.land) stone(g, art, p, c.t, 1);
  }

  // script moves (game.js T()) that break the ground when a hit comes down: key -> [kind, hit numbers]
  const MOVES = {
    drillrun: ['hole', [0]], sinkhole: ['hole', [0]], shadowpit: ['hole', [0]], sandfall: ['hole', [0, 1]], fissureburst: ['hole', [0]], meteormash: ['hole', [0]], anvildrop: ['hole', [0]],
    eruption: ['hole', [0]], quakehand: ['hole', [0]], dunevortex: ['hole', [1]],
    earthquake: ['slab', [0, 1, 2]], bulldoze: ['slab', [0]], rockslide: ['slab', [0, 2]], rocktomb: ['slab', [0]], bodyslam: ['slab', [0]], coffindrop: ['slab', [0]], faultline: ['slab', [0]],
    lavaplume: ['pit', [0, 1, 2, 3, 4, 5]], geyserline: ['pit', [0, 1, 2, 3, 4]], torrentgeyser: ['pit', [0, 1, 2]], mudgeysershots: ['pit', [0, 1, 2]], pillarmarch: ['pit', [0, 1, 2, 3]],
    frenzyplant: ['pit', [0, 1]], thorncage: ['pit', [0, 1]], toxicspikefield: ['pit', [0, 1]], crystalspires: ['pit', [0, 1]], overgrowth: ['pit', [0, 1]], quicksandmaw: ['pit', [0, 1]],
    sandtomb: ['pit', [0]], waterfall: ['pit', [0]], frostnova: ['pit', [0]], bamboospears: ['pit', [0]], giantbloom: ['pit', [0]], vinewallslam: ['pit', [0]], golemuppercut: ['pit', [0]], tidaltentacles: ['pit', [0]], hexmark: ['pit', [1]],
  };
  // moves whose user charges along the floor, things that roll from the caster to the foe [from, to] (move time), and moves that first rip a rock out of the floor
  const RAM = new Set(['gyroball', 'flamewheel', 'drillcharge', 'gigaimpact', 'headsmash', 'stoneskinslam', 'bodyslam']);
  const ROLLERS = { rollingboulder: [.6, 1.4], snowballroll: [.5, 1.2], earthsaw: [.4, .98], geargrinder: [.5, 1.15] };
  const RIP = new Set(['rollingboulder', 'stonejavelin', 'boulderpunt']);
  const hitSeen = new WeakMap();
  function move(a, c, hi, x, foe) {
    const m = MOVES[c.key], ly = a.gy - GROUND; // the lane the move's effect is drawn on
    const done = hitSeen.get(a) || new Set(); if (done.has(hi)) return; done.add(hi); hitSeen.set(a, done);
    if (RAM.has(c.key) || ROLLERS[c.key]) debris(x, { ly, n: 10, big: 3 });
    if (m && m[1].includes(hi)) add(m[0], x + (c.key === 'earthquake' ? (hi - 1) * 110 : 0), { ly });
  }
  // per frame for a fighter: rubble from rolling and ramming attacks
  function trail(f, dt) {
    const a = f.act; if (!a || f.dead) return;
    const t = a.c ? a.t * a.c.ts : 0, r = a.c && ROLLERS[a.key];
    if (a.c && RIP.has(a.key) && !a.ripped && t >= .3) { a.ripped = true; add('pit', f.x + f.face * (f.w * .5 + 30), { ly: laneY(f) }); }
    if (r) { if (t >= r[0] && t <= r[1]) roll(f, a.x0 + (a.tx - a.x0) * (t - r[0]) / (r[1] - r[0]), Math.sign(a.tx - a.x0) || f.face, laneY(f), dt); return; }
    if (f.z > 8 || f.lift > 8 || f.under || Math.abs(f.vx) < 500 || !(a.spinOn || RAM.has(a.key))) return;
    roll(f, f.x, Math.sign(f.vx), laneY(f), dt);
    if (a.spinOn && a.hit && !a.burst) { a.burst = true; debris(f.x + Math.sign(f.vx) * f.w * .5, { ly: laneY(f), n: 12, big: 4 }); }
  }

  // a knockdown marks the floor where the body first lands: a crack, or a hole for a heavy one
  function fall(f, ko) {
    const peak = f.peakZ || 0; f.peakZ = 0;
    if (!ko && f.hitT <= 0) { f.knockMk = false; return; }
    if (ko ? f.koMk : f.knockMk || !(f.hitBig || peak > 45)) return;
    if (ko) f.koMk = true; else f.knockMk = true;
    const w = f.p.w, heavy = w >= 100;
    add(heavy ? 'hole' : 'crack', f.x, { ly: laneY(f), k: heavy ? (w >= 300 ? 1.2 : 1) : w < 30 ? .75 : .9 });
  }

  function sync() {
    document.querySelectorAll('.impon').forEach(b => b.classList.toggle('sel', b.dataset.v === (on ? '1' : '0')));
    document.querySelectorAll('.impsize').forEach(b => b.classList.toggle('sel', b.dataset.v === size));
    document.querySelectorAll('.imptone').forEach(b => b.classList.toggle('sel', b.dataset.v === tone));
    document.querySelectorAll('.impstay').forEach(b => b.classList.toggle('sel', b.dataset.v === (stay ? '1' : '0')));
    const s = document.getElementById('vImpT'); if (!s) return;
    s.value = life; document.getElementById('oImpT').textContent = life + ' s'; document.getElementById('rImpT').classList.toggle('dim', stay);
  }
  document.querySelectorAll('.impsize').forEach(b => b.onclick = () => { size = b.dataset.v; put('pf_impsize', size); sync(); });
  document.querySelectorAll('.imptone').forEach(b => b.onclick = () => { tone = b.dataset.v; put('pf_imptone', tone); autoKey = ''; sync(); });
  document.querySelectorAll('.impon').forEach(b => b.onclick = () => { on = b.dataset.v === '1'; put('pf_impon', b.dataset.v); if (on) loadArt(); else if (cracks) cracks.length = 0; sync(); });
  document.querySelectorAll('.impstay').forEach(b => b.onclick = () => { stay = b.dataset.v === '1'; put('pf_impstay', b.dataset.v); sync(); });
  { const s = document.getElementById('vImpT'); if (s) s.oninput = () => { life = +s.value; put('pf_imptime', s.value); sync(); }; }
  sync();
  return { add, debris, roll, trail, draw, front, move, fall, get stay() { return stay; }, reset() { on = true; put('pf_impon', '1'); loadArt(); size = 'small'; tone = 'earth'; stay = false; life = LIFE_DEF; put('pf_impsize', size); put('pf_imptone', tone); put('pf_impstay', '0'); put('pf_imptime', life); sync(); } };
})();
