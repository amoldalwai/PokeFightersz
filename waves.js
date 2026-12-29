// Survival Waves: endless waves of stronger enemies, up to 3 at once. Plugs into the challenge hooks of challenges.js.
(() => {
  'use strict';
  const W = 100, BOSS_W = 150, CAP = 3, BREATH = 4, HEAL = .15, KEY = 'pf_waves', EL = ['B', 'C', 'D'], COL = '#ff4a8a';
  const bst = p => p.hp + p.atk + p.def + p.spa + p.spd + p.spe, svg = n => CHL.svg(n);
  const LEG = new Set(CHL.LEGENDS), LEGS = CHL.LEGENDS.map(n => POKEDEX.find(p => p.name === n)).filter(Boolean).sort((a, b) => bst(a) - bst(b));
  // [last wave, strength (BST) of the enemy class, HP x, damage x, speed x]
  const TIERS = [[2, 195, .55, .55, .85], [4, 253, .65, .65, .9], [6, 300, .75, .75, .92], [9, 350, .85, .85, .95], [12, 400, .95, .9, 1], [16, 500, 1.05, 1, 1], [20, 555, 1.15, 1.05, 1.02], [25, 600, 1.25, 1.1, 1.02], [30, 680, 1.35, 1.2, 1.05]];
  const LVM = [{ hp: .85, dm: .85 }, { hp: 1, dm: 1 }, { hp: 1.15, dm: 1.12 }];
  const MUT = { FAST: '#ff8a3a', ARMORED: '#9aa8c0', VAMPIRE: '#e0407a', EXPLOSIVE: '#ff4a2a', REGEN: '#4adf8a' };
  const RAR = [['COMMON', '#cdd6f4', 60], ['RARE', '#4aa0ff', 30], ['EPIC', '#b070ff', 10]];
  const PERKS = [
    { id: 'power', n: 'POWER STRIKE', d: '+10% damage. Stacks.', r: 0, ic: '+10%' }, { id: 'speed', n: 'QUICK FEET', d: '+8% speed. Stacks.', r: 0, ic: '+8%' }, { id: 'cool', n: 'FAST RECHARGE', d: 'Moves recharge 15% faster.', r: 0, ic: '-15%' },
    { id: 'vamp', n: 'VAMPIRE', d: 'Heal 4% of the damage you deal.', r: 1, ic: '4%' }, { id: 'skin', n: 'THICK SKIN', d: 'Take 10% less damage.', r: 1, ic: '-10%' }, { id: 'ki', n: 'KI SURGE', d: 'Every hit gives +2 extra ki.', r: 1, ic: '+2' }, { id: 'regen', n: 'RECOVERY', d: 'Heal 1% max HP every 3 s.', r: 1, ic: '1%' },
    { id: 'wind', n: 'SECOND WIND', d: 'Berries heal +5% more and 1 extra berry drops each wave.', r: 2, ic: '+1' }, { id: 'heart', n: 'BIG HEART', d: '+20% max HP, healed right now.', r: 2, ic: '+20%' }];
  const MS = { 10: [50, 'SURVIVOR'], 20: [100, 'VETERAN'], 30: [200, 'WARLORD'], 50: [400, 'UNDYING'] };
  const tier = w => { for (const [m, b, hp, dm, sp] of TIERS) if (w <= m) return { b, hp, dm, sp }; const k = w - 30; return { b: 700, hp: 1.35 * (1 + .04 * k), dm: 1.2 * (1 + .03 * k), sp: 1.05, leg: 1 }; };
  let sv = { best: 0, runs: 0, kills: 0, ms: {} }; try { sv = Object.assign(sv, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { } if (!sv.ms) sv.ms = {};
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(sv)); } catch (e) { } };
  const MAPK = 'pf_wvmap', evOn = () => { try { return localStorage.getItem(MAPK) === 'ev' && !!window.EVA; } catch (e) { return false; } };

  const slots = () => [E, CHL.E2, CHL.E3];
  const alive = () => slots().filter(f => f && !f.dead);
  const freeSlot = () => slots().findIndex(f => !f || (f.dead && f.fade <= .02));
  const has = (f, m) => !!(f && f.wmut && f.wmut.includes(m));
  const pick = (w, you, recent) => {
    const t = tier(w); let c;
    if (w % 10 === 0) c = LEGS.slice(0, w <= 10 ? 8 : w <= 20 ? 12 : 15); // bosses: the gentler legendaries first
    else if (t.leg) c = LEGS; else { const tol = Math.max(30, t.b * .09); c = POKEDEX.filter(p => Math.abs(bst(p) - t.b) <= tol && (w > 25 || !LEG.has(p.name))); }
    let a = c.filter(p => p.id !== you && !recent.includes(p.id)); if (!a.length) a = c.filter(p => p.id !== you);
    if (!a.length) a = POKEDEX.slice().sort((x, y) => Math.abs(bst(x) - t.b) - Math.abs(bst(y) - t.b)).slice(0, 12);
    return a[Math.floor(Math.random() * a.length)];
  };
  const queue = c => { const w = c.w + 1, p = pick(w, selYou, c.recent); c.nx = { w, p, set: loadSet(p) }; };
  const rollMut = (w, boss) => {
    let n = w < 8 ? 0 : w < 20 ? (Math.random() < .34 ? 1 : 0) : (Math.random() < .6 ? 1 : 0) + (Math.random() < .34 ? 1 : 0); if (boss) n = Math.max(1, n);
    const pool = Object.keys(MUT), out = []; while (n-- > 0 && pool.length) out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]); return out;
  };
  function scale(f, c, w) { const t = tier(w), L = LVM[c.lv]; f.wave = w; f.wdm = t.dm * L.dm; f.kit.speed *= t.sp; f.boss = w % 10 === 0; f.wmut = rollMut(w, f.boss); if (has(f, 'FAST')) f.kit.speed *= 1.25; if (has(f, 'ARMORED')) f.kit.speed *= .9; return t.hp * L.hp * (f.boss ? 1.6 : 1); }

  function arena() {
    if (CHL.run && evOn()) { // event arenas: a random one and a new time of day every wave
      const l = EVA.THEMES; setTheme(l[Math.floor(Math.random() * l.length)]); EVA.setWave(CHL.run.w); pickWeather(); pickTod(); updateTint(); flashCol = '255,255,255'; flashT = .2; return;
    }
    let i = CHL.arena(); // an arena chosen on the Challenges screen stays for the whole run
    if (i < 0) do { i = Math.floor(Math.random() * THEMES.length); } while (i === themeIdx && THEMES.length > 1);
    themeIdx = i; setTheme(THEMES[i]); pickWeather(); pickTod(); updateTint(); flashCol = '255,255,255'; flashT = .2;
  }
  function next(c, skipPerk) {
    if (!skipPerk && c.w % 5 === 0) { openPerk(c); return; }
    c.w++; c.tw = 0; c.hold = false; c.cleared = false; c.cur = null; c.bf = {}; c.pending = true; c.ready = null; c.wl = c.w % 10 === 0 ? BOSS_W : W;
    if (evOn()) arena();
    const n = c.nx; c.recent.push(n.p.id); if (c.recent.length > 4) c.recent.shift();
    n.set.then(set => { if (CHL.run === c) c.ready = { p: n.p, set, w: n.w }; }).catch(() => { if (CHL.run === c) c.ready = { p: n.p, set: null, w: n.w }; });
    queue(c);
    const m = MS[c.w]; if (m && !sv.ms[c.w]) { sv.ms[c.w] = 1; c.pts += m[0]; c.got.push(m[1]); save(); c.msT = `MILESTONE: ${m[1]}  +${m[0]} POINTS`; sfx('chime'); }
  }
  function place(c, r, i) {
    if (!r.set) { c.pending = false; return; }
    const f = makeFighter(r.p, 1, true, DIFF[selDiff].hp, r.set), m = scale(f, c, r.w); f.maxhp *= m; f.hp = f.hpTrail = f.maxhp;
    const old = slots()[i]; if (old && old.wc && old.wc.remove) old.wc.remove();
    if (i > 0) f.el = $((f.pmd || f.anim ? 'cv' : 'img') + EL[i]);
    const near = alive().sort((a, b) => Math.abs(a.x - P.x) - Math.abs(b.x - P.x))[0], dir = near ? (near.x >= P.x ? -1 : 1) : (P.x > WORLD_W / 2 ? -1 : 1);
    f.x = clamp(P.x + dir * 640, WALL_L + 120, WALL_R - 120); if (Math.abs(f.x - P.x) < 420) f.x = clamp(P.x - dir * 640, WALL_L + 120, WALL_R - 120); f.face = f.x > P.x ? -1 : 1;
    if (i === 0) E = f; else if (i === 1) CHL.E2 = f; else CHL.E3 = f;
    prepFighters([[f, EL[i]]]); applyOutline(); f.el.style.display = ''; if (SPV) SPV.warm([f.kit.ranged.type, f.kit.beam.type, ...f.specs.map(s => s && s.type)]);
    c.cur = f; c.pending = false; c.ready = null; c.newT = 3;
    boom(f.x, GROUND - f.h * .5, 150, f.boss ? '#ffd34d' : '#ffffff', f.boss ? 30 : 18); puff(f.x, GROUND, 12, 'rgba(255,255,255,.6)', 110); sfx(f.boss ? 'boom' : 'chime');
    showMsg(f.boss ? 'BOSS WAVE' : 'WAVE ' + r.w, 1600); floatText(f.x, GROUND - f.h - 70, nm(r.p.name).toUpperCase(), '#ffe27a', 26);
    const bt2 = f.boss ? `BOSS: ${nm(r.p.name).toUpperCase()}  |  150 s  |  PERK + 25 POINTS` : f.wmut.length ? f.wmut.join(' + ') + ' ENEMY' : ''; c.toast = [c.msT, bt2].filter(Boolean).join('   |   '); c.msT = '';
  }
  function killed(c, def) {
    c.kills++; const gain = 5 + (def.wave || c.w) + (def.boss ? 25 : 0); c.pts += gain; c.coins += gain;
    if (has(def, 'EXPLOSIVE')) { c.blasts.push({ x: def.x, t: .7 }); floatText(def.x, GROUND - def.h - 30, 'BOOM SOON', '#ff6a3a', 22); }
    if (def === c.cur && !c.cleared) { c.cleared = true; c.br = BREATH; const g = Math.min(P.maxhp - P.hp, P.maxhp * HEAL); P.hp += g; floatText(P.x, GROUND - P.h - 34, '+' + Math.round(HEAL * 100) + '% HP', '#7dff9a', 26); sfx('heal'); }
  }
  function berry() { pickups.push({ kind: 'berry', x: clamp(P.x + rnd(-320, 320), WALL_L + 80, WALL_R - 80), y: -40, t: 0, life: 14 }); }
  function endRun(c) {
    if (c.paid) return; c.paid = true; c.newBest = c.w > sv.best; sv.best = Math.max(sv.best, c.w); sv.runs++; sv.kills += c.kills; save(); if (c.pts > 0) PROG.add(c.pts); CHL.titleSub();
  }

  // ---------------------------------------------------------------- perk pick
  const css = document.createElement('style');
  css.textContent = '#wvPerk{display:none;position:absolute;inset:0;z-index:9;background:rgba(5,6,18,.84);flex-direction:column;align-items:center;justify-content:center;gap:8px;font-family:system-ui,sans-serif;color:#fff;text-align:center}#wvPerk.on{display:flex}' +
    '#wvPerk h2{margin:0;font:900 26px system-ui;letter-spacing:5px}#wvPerk .sb{font:800 11px system-ui;letter-spacing:3px;color:#c9a8ff}#wvPerk .row{display:flex;gap:14px;margin:6px 0}' +
    '.wvp{width:190px;padding:12px;border-radius:16px;background:linear-gradient(#18204a,#0a0f24);border:3px solid var(--c);cursor:pointer;opacity:.9;transition:transform .15s,box-shadow .15s}.wvp:hover{transform:translateY(-8px) scale(1.04);box-shadow:0 0 30px var(--c);opacity:1}' +
    '.wvp small{font:800 10px system-ui;letter-spacing:3px;color:var(--c)}.wvp .ic{width:56px;height:56px;margin:6px auto 0;border-radius:50%;background:var(--c);display:grid;place-items:center;font:900 17px system-ui;color:#111}' +
    '.wvp h4{margin:7px 0 4px;font:900 17px system-ui;letter-spacing:1.5px}.wvp p{margin:0;font:600 12px/1.3 system-ui;color:#cdd6f4}.wvp i{display:block;margin-top:6px;font:800 10px system-ui;color:#8fa0d0;font-style:normal}' +
    '#wvPerk .mine{font:800 10px system-ui;letter-spacing:2px;color:#9fb0d8}#wvPerk .mine span{display:inline-block;margin:2px 3px;padding:2px 9px;border-radius:99px;background:#0008;border:1px solid #fff3;color:#fff}';
  document.head.appendChild(css);
  const css2 = document.createElement('style');
  css2.textContent = '#wvShop{display:none;position:absolute;inset:0;z-index:9;background:rgba(5,6,18,.86);flex-direction:column;align-items:center;justify-content:center;gap:8px;font-family:system-ui,sans-serif;color:#fff;text-align:center}#wvShop.on{display:flex}' +
    '#wvShop h2{margin:0;font:900 26px system-ui;letter-spacing:5px}#wvShop .sb{display:flex;align-items:center;gap:6px;font:800 12px system-ui;letter-spacing:3px;color:#ffd34d}#wvShop .sb svg{width:20px;height:20px;fill:#ffd34d}#wvShop .sb b{font-size:18px;color:#fff}#wvShop .row{display:flex;gap:10px;margin:6px 0}' +
    '#wvShop .wvi{width:150px;padding:10px 8px;user-select:none}.wvi.no{opacity:.45;filter:grayscale(.6);cursor:not-allowed}.wvi.no:hover{transform:none;box-shadow:none;opacity:.45}.wvi .ic svg{width:32px;height:32px;fill:#111}.wvi i{display:flex;align-items:center;justify-content:center;gap:4px;font-size:13px;color:#ffd34d}.wvi i svg{width:15px;height:15px;fill:#ffd34d}.wvi i s{text-decoration:none;margin-left:6px;font:800 9px system-ui;color:#8fa0d0}' +
    '.wvClose{margin-top:4px;padding:7px 22px;border-radius:99px;border:2px solid #fff4;background:#141a3c;color:#fff;font:800 12px system-ui;letter-spacing:2px;cursor:pointer}.wvClose:hover{background:#1f2858}' +
    '#wvShopBtn{display:none;position:absolute;right:16px;top:12px;z-index:5;width:56px;height:56px;border-radius:50%;border:3px solid #ffd34d;background:radial-gradient(circle at 35% 30%,#3a3f78,#141a3c);align-items:center;justify-content:center;cursor:pointer;box-shadow:0 0 12px rgba(255,211,77,.4)}#wvShopBtn.on{display:flex}#wvShopBtn svg{width:30px;height:30px;fill:#fff;pointer-events:none}' +
    '#wvShopBtn b{position:absolute;bottom:-10px;left:50%;transform:translateX(-50%);padding:1px 9px;border-radius:99px;background:#0b1028;border:2px solid #ffd34d;font:900 12px system-ui;color:#ffd34d;white-space:nowrap}#wvShopBtn em{position:absolute;right:64px;top:16px;padding:2px 9px;border-radius:99px;background:rgba(10,14,34,.86);border:1px solid #ff8a3a;font:800 10px system-ui;font-style:normal;color:#ffb066;white-space:nowrap}#wvShopBtn em:empty{display:none}#wvShopBtn.can{animation:wvPulse 1.2s infinite}@keyframes wvPulse{50%{box-shadow:0 0 24px rgba(255,211,77,.95)}}' +
    '.wvMap{display:flex;align-items:center;gap:6px;margin:8px 0 2px}.wvMap span{font:800 10px system-ui;letter-spacing:2px;color:#9fb0d8;margin-right:4px}.wvMap button{padding:5px 12px;border-radius:99px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:#e8edff;font:800 10px system-ui;letter-spacing:1px;cursor:pointer}.wvMap button.on{background:linear-gradient(135deg,#ffe27a,#ffb73a);color:#2b1c00;border-color:transparent}';
  document.head.appendChild(css2);
  const draw = () => { const pool = PERKS.slice(), out = []; while (out.length < 3 && pool.length) { const tot = pool.reduce((s, p) => s + RAR[p.r][2], 0); let x = Math.random() * tot, i = 0; for (; i < pool.length; i++) { x -= RAR[pool[i].r][2]; if (x <= 0) break; } out.push(pool.splice(Math.min(i, pool.length - 1), 1)[0]); } return out; };
  function openPerk(c) {
    let el = document.getElementById('wvPerk'); if (!el) { el = document.createElement('div'); el.id = 'wvPerk'; document.getElementById('stage').appendChild(el); }
    c.perk = draw(); const mine = Object.entries(c.perks).map(([id, n]) => `<span>${PERKS.find(p => p.id === id).n}${n > 1 ? ' x' + n : ''}</span>`).join('');
    el.innerHTML = `<h2>${c.perkShop ? 'BONUS PERK' : 'WAVE ' + c.w + ' CLEARED'}</h2><div class="sb">CHOOSE A PERK  |  THE FIGHT IS PAUSED</div><div class="row">${c.perk.map((p, i) => `<div class="wvp" data-i="${i}" style="--c:${RAR[p.r][1]}"><small>${RAR[p.r][0]}</small><div class="ic">${p.ic}</div><h4>${p.n}</h4><p>${p.d}</p><i>PRESS ${i + 1}</i></div>`).join('')}</div><div class="mine">${mine ? 'YOUR PERKS ' + mine : 'NO PERKS YET'}</div>`;
    el.classList.add('on'); el.onclick = e => { const d = e.target.closest('.wvp'); if (d) choose(c, +d.dataset.i); };
    c.keyFn = e => { const i = '123'.indexOf(e.key); if (i >= 0 && c.perk && c.perk[i]) { e.preventDefault(); choose(c, i); } }; addEventListener('keydown', c.keyFn, true);
    resumeState = 'fight'; state = 'pause'; sfx('chime');
  }
  function closePerk(c) { const el = document.getElementById('wvPerk'); if (el) el.classList.remove('on'); if (c.keyFn) { removeEventListener('keydown', c.keyFn, true); c.keyFn = null; } c.perk = null; }
  function choose(c, i) {
    const p = c.perk[i]; if (!p) return; c.perks[p.id] = (c.perks[p.id] || 0) + 1;
    if (p.id === 'power') c.pm *= 1.1; else if (p.id === 'speed') P.kit.speed *= 1.08; else if (p.id === 'cool') c.cd++; else if (p.id === 'vamp') c.vp++; else if (p.id === 'skin') c.tk *= .9; else if (p.id === 'ki') c.kg++; else if (p.id === 'regen') c.rg++;
    else if (p.id === 'wind') { c.xb++; c.bb += .05; } else if (p.id === 'heart') { const a = P.maxhp * .2; P.maxhp += a; P.hp += a; P.hpTrail = P.hp; }
    closePerk(c); state = 'fight'; if (c.perkShop) { c.perkShop = false; return; } if (!evOn()) arena(); next(c, true);
  }

  // ---------------------------------------------------------------- shop: spend coins (earned like points) on a button in the corner, the fight pauses while it is open
  const gi = (...n) => { for (const k of n) { const s = ico(k); if (s) return s; } return ''; };
  const ITEMS = [
    { id: 'heal', n: 'HEAL 30%', d: 'Restore 30% of your max HP.', p: 60, ic: ['g:heart-wings', 'heart-plus'], c: '#41e07a' },
    { id: 'ki', n: 'REFILL', d: 'Ki and stamina back to full.', p: 40, ic: ['g:lightning-dome', 'g:crystal-shine'], c: '#c070ff' },
    { id: 'perk', n: 'BONUS PERK', d: 'Pick one extra perk now.', p: 150, ic: ['g:sparkles'], c: '#ffd34d' },
    { id: 'dmg', n: 'RAGE', d: '+30% damage for 30 s.', p: 90, ic: ['g:biceps'], c: '#ff8a3a' },
    { id: 'nuke', n: 'SHOCKWAVE', d: 'Every enemy loses 25% HP.', p: 120, ic: ['g:bright-explosion', 'g:fire-bomb'], c: '#ff4a5a' }];
  const price = (c, it) => Math.round(it.p * (1 + .25 * (c.bought[it.id] || 0)) / 5) * 5, cheapest = c => Math.min(...ITEMS.map(it => price(c, it)));
  let shopOn = false, shopKey = null;
  function shopBtn(c) {
    let b = document.getElementById('wvShopBtn'); if (!b) { b = document.createElement('div'); b.id = 'wvShopBtn'; b.title = 'Shop'; document.getElementById('stage').appendChild(b); b.onclick = () => openShop(CHL.run); }
    b.innerHTML = gi('g:swap-bag') + '<b>0</b><em></em>'; b.classList.add('on'); b._c = -1;
  }
  function shopHide() { const b = document.getElementById('wvShopBtn'); if (b) b.classList.remove('on'); }
  function shopUi(c) {
    const b = document.getElementById('wvShopBtn'); if (!b) return; const k = c.coins + '|' + Math.ceil(c.boostT);
    if (b._c !== k) { b._c = k; b.querySelector('b').textContent = c.coins; b.querySelector('em').textContent = c.boostT > 0 ? 'RAGE ' + Math.ceil(c.boostT) + ' s' : ''; b.classList.toggle('can', c.coins >= cheapest(c)); }
  }
  function renderShop(c) {
    const el = document.getElementById('wvShop'); if (!el) return;
    el.innerHTML = `<h2>SHOP</h2><div class="sb">${gi('g:two-coins')}<b>${c.coins}</b>COINS  |  THE FIGHT IS PAUSED</div><div class="row">${ITEMS.map((it, i) => { const pr = price(c, it); return `<div class="wvp wvi${c.coins >= pr ? '' : ' no'}" data-i="${i}" style="--c:${it.c}"><small>PRESS ${i + 1}</small><div class="ic">${gi(...it.ic)}</div><h4>${it.n}</h4><p>${it.d}</p><i>${gi('g:two-coins')}${pr}${c.bought[it.id] ? '<s>BOUGHT ' + c.bought[it.id] + '</s>' : ''}</i></div>`; }).join('')}</div><button class="wvClose">CLOSE  (ESC)</button>`;
  }
  function openShop(c) {
    if (!c || c.id !== 'waves' || shopOn || c.perk || state !== 'fight') return;
    let el = document.getElementById('wvShop'); if (!el) { el = document.createElement('div'); el.id = 'wvShop'; document.getElementById('stage').appendChild(el); }
    renderShop(c); el.classList.add('on'); shopOn = true; resumeState = 'fight'; state = 'pause'; sfx('chime');
    el.onclick = e => { if (e.target.closest('.wvClose') || e.target === el) { closeShop(c); return; } const d = e.target.closest('.wvi'); if (d) buy(c, +d.dataset.i); };
    shopKey = e => { if (e.key === 'Escape' || e.key === 'b' || e.key === 'B') { e.preventDefault(); e.stopImmediatePropagation(); closeShop(c); return; } const i = '12345'.indexOf(e.key); if (i >= 0) { e.preventDefault(); e.stopImmediatePropagation(); buy(c, i); } };
    addEventListener('keydown', shopKey, true);
  }
  function closeShop(c, resume = true) {
    const el = document.getElementById('wvShop'); if (el) el.classList.remove('on'); if (shopKey) { removeEventListener('keydown', shopKey, true); shopKey = null; }
    if (shopOn && resume && state === 'pause') state = 'fight'; shopOn = false;
  }
  function buy(c, i) {
    const it = ITEMS[i]; if (!it) return; const pr = price(c, it); if (c.coins < pr) { sfx('block'); return; }
    c.coins -= pr; c.bought[it.id] = (c.bought[it.id] || 0) + 1; sfx('chime');
    if (it.id === 'heal') { P.hp = Math.min(P.maxhp, P.hp + P.maxhp * .3); floatText(P.x, GROUND - P.h - 34, '+30% HP', '#7dff9a', 26); sfx('heal'); }
    else if (it.id === 'ki') { P.ki = 100; P.sta = 100; floatText(P.x, GROUND - P.h - 34, 'REFILLED', '#d9a8ff', 26); }
    else if (it.id === 'dmg') { c.boostT = 30; floatText(P.x, GROUND - P.h - 34, 'RAGE +30% DAMAGE', '#ffb066', 24); }
    else if (it.id === 'perk') { closeShop(c, false); c.perkShop = true; openPerk(c); shopUi(c); return; }
    else if (it.id === 'nuke') { closeShop(c); for (const f of alive()) { boom(f.x, GROUND - 60, 190, '#ff6a2a', 24); damage(HAZ, f, f.maxhp * .25 / (c.tk || 1), Math.sign(f.x - P.x || 1) * 260, center(f), true, 'normal'); } shake = Math.max(shake, 14); sfx('boom'); shopUi(c); return; }
    shopUi(c); renderShop(c);
  }

  // ---------------------------------------------------------------- drawing
  const rr = (g, x, y, w, h, r) => { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  function aura(g, f) {
    const col = MUT[f.wmut[0]], rx = f.w * .8 + 20, y = GROUND + laneY(f) + 4, k = .45 + .2 * Math.sin(now * 5);
    g.save(); g.translate(f.x, y); g.scale(1, .28); const gr = g.createRadialGradient(0, 0, 6, 0, 0, rx); gr.addColorStop(0, col + 'cc'); gr.addColorStop(1, col + '00'); g.globalAlpha = k + .25; g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx, 0, 6.283); g.fill(); g.restore();
  }
  function ebar(g, f, c) {
    const boss = f.boss, pct = clamp(f.hp / f.maxhp, 0, 1), w = boss ? 200 : 128, h = boss ? 14 : 10, x = f.x - w / 2, y = GROUND + laneY(f) - f.z - f.lift - f.h - (f.wmut.length ? 44 : 30), tag = (boss ? 'BOSS ' : '') + nm(f.p.name).toUpperCase() + '  W' + f.wave;
    g.save(); g.font = (boss ? '900 14px' : '800 12px') + ' system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const tw = g.measureText(tag).width + 18;
    g.fillStyle = 'rgba(8,10,26,.86)'; rr(g, f.x - tw / 2, y - 22, tw, 18, 9); g.fill(); if (boss) { g.strokeStyle = '#ffd34d'; g.lineWidth = 2; g.stroke(); } g.fillStyle = boss ? '#ffd34d' : f === c.cur && c.newT > 0 ? '#ffe27a' : '#fff'; g.fillText(tag, f.x, y - 12.5);
    g.fillStyle = 'rgba(0,0,0,.7)'; rr(g, x - 2, y - 2, w + 4, h + 4, 7); g.fill(); if (boss) { g.strokeStyle = '#ffd34d'; g.lineWidth = 2; g.stroke(); } g.fillStyle = 'rgba(255,255,255,.12)'; rr(g, x, y, w, h, 5); g.fill();
    if (pct > 0) { g.fillStyle = pct > .55 ? '#41e07a' : pct > .25 ? '#ffc93a' : '#ff3a3a'; rr(g, x, y, Math.max(6, w * pct), h, 5); g.fill(); }
    if (f.wmut.length) { g.font = '800 9px system-ui,sans-serif'; const ws = f.wmut.map(m => g.measureText(m).width + 12), tot = ws.reduce((a, b) => a + b, 0) + (ws.length - 1) * 3; let px = f.x - tot / 2; f.wmut.forEach((m, i) => { g.fillStyle = MUT[m]; rr(g, px, y + h + 4, ws[i], 13, 4); g.fill(); g.fillStyle = '#111'; g.fillText(m, px + ws[i] / 2, y + h + 10.5); px += ws[i] + 3; }); }
    g.restore();
  }

  CHL.D.waves = { name: 'Survival Waves', ic: 'skull-crossed-bones', c: COL, goal: 'REACH THE HIGHEST WAVE', blurb: 'Endless waves of stronger enemies. Every wave lasts 100 s.', time: () => 99999,
    setup(c) {
      Object.assign(c, { w: 1, tw: 0, kills: 0, pts: 0, br: 0, cleared: false, cur: E, recent: [E.id], bf: {}, pending: false, ready: null, hold: false, newT: 3, wl: W, perks: {}, perk: null, pm: 1, tk: 1, cd: 0, vp: 0, kg: 0, rg: 0, xb: 0, bb: 0, blasts: [], got: [], toast: '', msT: '', rgT: 0, coins: 0, bought: {}, boostT: 0, perkShop: false });
      const m = scale(E, c, 1); E.maxhp *= m; E.hp = E.hpTrail = E.maxhp; pkDone = true; matchTime = W; document.body.classList.add('wvOn'); queue(c); shopBtn(c); if (evOn()) arena();
    },
    tick(c, dt) {
      c.newT = Math.max(0, c.newT - dt); if (c.boostT > 0) c.boostT = Math.max(0, c.boostT - dt); shopUi(c);
      for (const f of slots()) if (f && f.dead && f.deadT > 1.1) f.fade = Math.max(0, f.fade - dt * 1.6);
      for (const f of alive()) if (has(f, 'REGEN')) f.hp = Math.min(f.maxhp, f.hp + f.maxhp * .01 * dt);
      if (!P.dead) {
        if (c.cd) { const k = dt * .15 * c.cd; for (const n in P.cool) P.cool[n] = Math.max(0, P.cool[n] - k); P.dashCool = Math.max(0, P.dashCool - k); }
        if (c.rg) { c.rgT += dt; if (c.rgT >= 3) { c.rgT = 0; P.hp = Math.min(P.maxhp, P.hp + P.maxhp * .01 * c.rg); } }
      }
      for (const b of c.blasts) { b.t -= dt; if (b.t <= 0 && !b.done) { b.done = true; boom(b.x, GROUND - 60, 230, '#ff6a2a', 30); shake = Math.max(shake, 12); sfx('boom'); if (!P.dead && Math.abs(P.x - b.x) < 260 && P.z + P.lift < 90) damage(HAZ, P, P.maxhp * .1, Math.sign(P.x - b.x || 1) * 380, center(P), true, 'normal'); } }
      c.blasts = c.blasts.filter(b => !b.done);
      if (c.ready) { const i = freeSlot(); if (i >= 0) place(c, c.ready, i); }
      if (c.br > 0) { c.br -= dt; matchTime = c.wl; if (c.br <= 0) next(c); return; }
      if (c.pending) { matchTime = c.wl; return; }
      if (!c.hold) c.tw = Math.min(c.wl, c.tw + dt);
      const bt = [25, 65]; for (let i = 0; i < c.xb; i++) bt.push(45 + i * 3); bt.forEach((t, i) => { if (!c.bf[i] && c.tw >= t) { c.bf[i] = 1; berry(); } });
      if (c.cur && c.cur.boss && !c.cur.dead && !c.bf.boss && c.cur.hp < c.cur.maxhp * .5) { c.bf.boss = 1; berry(); }
      if (c.tw >= c.wl) { if (alive().length < CAP) next(c); else c.hold = true; }
      matchTime = Math.max(.01, c.wl - c.tw);
    },
    timeUp() { },
    dmg(c, att, def) { if (att === P) return c.pm * (c.boostT > 0 ? 1.3 : 1) * (has(def, 'ARMORED') ? .75 : 1); return ((att && att.wdm) || 1) * c.tk; },
    hit(c, att, def, d, bl) {
      if (bl || !(d > 0)) return;
      if (att === P) { if (c.vp) P.hp = Math.min(P.maxhp, P.hp + d * .04 * c.vp); if (c.kg) P.ki = Math.min(100, P.ki + 2 * c.kg); } else if (def === P && has(att, 'VAMPIRE')) att.hp = Math.min(att.maxhp, att.hp + d * .5);
    },
    ai(c, f, inp) { if (alive().some(o => o !== f && o.act && (o.act.name === 'beam' || o.act.name === 'sp'))) inp.beam = inp.special = inp.special2 = inp.special3 = false; },
    partKo(c, def) { if (def === P) return false; killed(c, def); return true; },
    tgt() { const a = alive(); if (!a.length) return E; return a.reduce((m, f) => Math.abs(f.x - P.x) < Math.abs(m.x - P.x) ? f : m, a[0]); },
    back(c, g) { for (const f of alive()) if (f.wmut && f.wmut.length) aura(g, f); },
    front(c, g) {
      for (const f of alive()) ebar(g, f, c);
      for (const b of c.blasts) { const k = 1 - b.t / .7; g.save(); g.strokeStyle = `rgba(255,90,40,${.4 + .5 * Math.sin(now * 25)})`; g.lineWidth = 5; g.setLineDash([16, 10]); g.beginPath(); g.ellipse(b.x, GROUND + 4, 260 * (.4 + .6 * k), 52 * (.4 + .6 * k), 0, 0, 6.283); g.stroke(); g.restore(); }
    },
    hud(c) {
      const n = alive().length, left = Math.ceil(c.wl - c.tw);
      return { t: 'WAVE ' + c.w + (c.w % 10 === 0 ? ' BOSS' : ''), line: `${c.kills} DEFEATED  +${c.pts} PTS`, sub: c.toast, bars: [CHL.bar(c.hold ? 1 : c.br > 0 ? 1 - c.br / BREATH : 1 - c.tw / c.wl, c.hold ? '#ff4a5a' : '#ffb73a', c.hold ? 'WAITING: DEFEAT ONE' : c.br > 0 ? 'NEXT WAVE ' + Math.ceil(c.br) + ' s' : 'NEXT ENEMY ' + left + ' s'), CHL.bar(n / CAP, COL, `ENEMIES ${n} / ${CAP}`, 'R')] };
    },
    end(c) { closePerk(c); closeShop(c, false); shopHide(); endRun(c); document.body.classList.remove('wvOn'); if (curTheme.ev) { setTheme(THEMES[themeIdx]); pickTod(); updateTint(); } },
    result(c, me, win) {
      shopHide(); endRun(c); const t = c.t, tile = (v, l, k) => `<div class="os ${k}"><b>${v}</b><small>${l}</small></div>`, foe = winner && winner !== P ? winner : other(me);
      $('over').classList.add('lose'); $('winImg').src = spriteUrl(foe.p); $('winStars').innerHTML = '';
      $('overT').textContent = 'RUN OVER'; $('overT').style.color = '#ff8a8a'; $('overS').textContent = `Survival Waves on ${CHL.LV[c.lv]}: you reached wave ${c.w}.`;
      $('ovGrade').innerHTML = `<div class="gr gA">${c.w}</div><div class="gt"><b>WAVE REACHED</b><small>${c.newBest ? 'NEW BEST WAVE!' : 'BEST ' + sv.best}</small></div>` + (c.pts ? `<div class="gp"><b>+${c.pts}</b><small>POINTS</small></div>` : '');
      $('ostats').innerHTML = tile(c.kills, 'ENEMIES DEFEATED', 'g') + tile(Math.round(stats.dealt), 'DAMAGE DEALT', 'g') + tile(Math.round(stats.taken), 'DAMAGE TAKEN', 'r') + tile(fmtT(t), 'SURVIVED', '');
      const pk = Object.entries(c.perks).map(([id, n]) => PERKS.find(p => p.id === id).n + (n > 1 ? ' x' + n : '')).join(', ');
      $('oinfo').innerHTML = `<div class="oc wide"><b>${pk ? 'PERKS THIS RUN' : 'SURVIVAL WAVES'}</b><small>${pk || 'Waves of stronger enemies, up to ' + CAP + ' at once. Perks every 5 waves, a boss every 10.'}</small></div>` + (c.got.length ? `<div class="oc gold"><b>MILESTONE</b><small>${c.got.join(', ')}</small></div>` : `<div class="oc gold"><b>BEST WAVE</b><small>${sv.best}</small></div>`);
      $('againBtn').textContent = 'NEW RUN'; $('againBtn').disabled = false; $('menuBtn').textContent = 'CHALLENGES'; $('menuBtn').style.display = ''; CHL.hudHide(); $('over').classList.add('on');
    } };

  CHL.waves = { first: you => pick(1, you, []).id };
  CHL.wvMap = (m, e) => { if (e) e.stopPropagation(); try { localStorage.setItem(MAPK, m); } catch (x) { } CHL.refresh(); };
  CHL.wavesCard = () => `<div class="chGrid wvG"><div class="chCard wv" data-id="waves" style="--c:${COL}"><span class="rib">NEW</span><div class="wmw"><div class="wm">${svg('skull-crossed-bones')}</div></div><div class="top"><div class="bdg">${svg('skull-crossed-bones')}</div><div><h3>SURVIVAL WAVES</h3><span class="goal">${svg('crossed-swords')}HOW FAR CAN YOU GET</span></div></div><p>Endless waves of stronger enemies. A wave lasts 100 s: if it is still alive, the next one joins, up to 3 at once. Defeat the newest for +15% HP, pick a perk every 5 waves and face a boss every 10.</p><div class="wvMap" onclick="event.stopPropagation()"><span>ARENAS</span><button class="${evOn() ? '' : 'on'}" onclick="CHL.wvMap('n',event)">NORMAL MAPS</button><button class="${evOn() ? 'on' : ''}" onclick="CHL.wvMap('ev',event)">EVENT MAPS</button></div><div class="chips"><div class="ci">${svg('crossed-swords')}<span>UP TO 3 ENEMIES</span></div><div class="ci">${svg('sparkles')}<span>PERKS EVERY 5 WAVES</span></div><div class="ci">${svg('dragon-head')}<span>BOSS EVERY 10</span></div></div><div class="foot"><span>${sv.best ? 'BEST WAVE ' + sv.best : 'NOT PLAYED YET'}  |  ${sv.runs} RUNS</span><div class="chMed">${Object.keys(MS).map((w, i) => `<b class="${sv.ms[w] ? 'm' + Math.min(3, i + 1) : ''}" title="${MS[w][1]}: wave ${w}">${svg('medal')}</b>`).join('')}</div></div></div></div>`;
})();
