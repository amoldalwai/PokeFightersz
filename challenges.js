// Challenges: single-fight modes with their own rules, picked from the CHALLENGES button on the title screen.
// game.js keeps a few small hooks (CHL.*); everything else lives here. Offline only.
Object.assign(CHL, (() => {
  'use strict';
  const LV = ['Easy', 'Normal', 'Hard'], MN = ['', 'BRONZE', 'SILVER', 'GOLD'], BAND = [[-.27, -.03], [-.12, .12], [-.02, .22]];
  const bst = p => p.hp + p.atk + p.def + p.spa + p.spd + p.spe, $h = id => document.getElementById(id), lerpv = (a, b, k) => a + (b - a) * k, sgn = v => (v > 0) - (v < 0);
  const svg = n => typeof CH_ICONS !== 'undefined' && CH_ICONS[n] ? `<svg viewBox="0 0 512 512"><path d="${CH_ICONS[n]}"/></svg>` : '';
  const KEY = 'pf_chal'; let rec = {}; try { rec = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { }
  const saveRec = () => { try { localStorage.setItem(KEY, JSON.stringify(rec)); } catch (e) { } };
  let lvl = 1, oppId = 0, saved = null, hudTxt = '', hudAt = 0;
  let arenaId = ''; try { arenaId = localStorage.getItem('pf_charena') || ''; } catch (e) { }
  const arenaIx = () => arenaId ? THEMES.findIndex(t => t.id === arenaId) : -1; // -1 = random, also when a chosen custom map was deleted
  function pickArena() {
    arPick = { id: arenaIx() < 0 ? '' : arenaId, done(id) { arenaId = id; try { localStorage.setItem('pf_charena', id); } catch (e) { } refresh(); } };
    arTab = arenaIx() >= BUILTIN ? 'my' : 'all'; arPg = -1; drawArenas(); $h('arenaPane').classList.add('on');
  }
  const inZone = (f, x, r) => !f.dead && Math.abs(f.x - x) < r && f.z + f.lift < 70;
  const bar = (f, c, txt, s) => ({ f, c, txt, s: s || 'L' });
  const away = (f, x) => ({ l: f.x <= x, r: f.x > x });
  const holdName = () => document.body.classList.contains('mob') ? 'THE BUTTON' : '[F]';

  // ---------------------------------------------------------------- opponents matched to your Pokemon's strength
  const cands = (you, lv, w) => { const b = bst(dexById(you)), [lo, hi] = BAND[lv]; return POKEDEX.filter(p => p.id !== you && bst(p) >= b * (1 + lo - w) && bst(p) <= b * (1 + hi + w)); };
  const rivalPool = (you, lv) => { let w = 0, c = cands(you, lv, 0); while (c.length < 8 && w < .5) { w += .04; c = cands(you, lv, w); } return c; };
  const newOpp = () => { const c = rivalPool(selYou, lvl); oppId = c[Math.floor(Math.random() * c.length)].id; };
  const pickForms = (you, lv, first, n) => { const y = dexById(you), all = rivalPool(you, lv).filter(p => p.id !== first), ok = all.filter(p => tourEdge(p, y) < 2), pool = (ok.length >= n ? ok : all).slice(), out = [first]; while (out.length < n && pool.length) out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0].id); return out; };

  // ---------------------------------------------------------------- the challenges
  const D = {};
  D.laststand = { name: 'Last Stand', ic: 'skull-crossed-bones', c: '#ff4a5a', goal: 'WIN BY KO', blurb: 'Both fighters start at 10% HP. One clean hit decides it.', rules: ['Both HP start at 10%', 'No healing: berries and heal moves do nothing', 'A 1.5 s grace at the start'], time: () => 180,
    setup(c) { for (const f of [P, E]) { f.hp = f.hpTrail = f.maxhp * .1; } c.capP = P.hp; c.capE = E.hp; c.grace = 1.5; pkDone = true; },
    tick(c, dt) { if (c.grace > 0) { c.grace -= dt; P.inv = Math.max(P.inv, .12); E.inv = Math.max(E.inv, .12); } P.hp = Math.min(P.hp, c.capP); E.hp = Math.min(E.hp, c.capE); c.capP = P.hp; c.capE = E.hp; },
    hud: c => ({ t: 'LAST STAND', line: c.grace > 0 ? 'GET READY' : 'ONE HIT CAN END IT' }) };
  D.hunter = { name: 'The Hunter', ic: 'wolf-head', c: '#ff7a1a', goal: 'SURVIVE 90 s', blurb: 'The opponent never stops chasing you. Stay alive for 90 seconds.', rules: ['It always runs at you and dashes in', 'Never faster than you; it slows after you hit it', 'A breather every 15 s of chase'], time: () => 90,
    setup(c) { PERSONA_W.hunter = { approach: 6, retreat: .05, rest: .15, guard: .35, jump: .6, dash: 2, melee: 1.6, grab: 1.4, special: 1.3, special2: 1.3, special3: 1.3, ranged: .7 }; E.ai.persona = 'hunter'; E.kit.speed = P.kit.speed * [.95, 1, 1.05][c.lv] / DIFF[selDiff].speed; c.br = 15; c.dashT = 0; },
    tick(c, dt) { c.br -= dt; if (c.br <= 0) { c.br = 15; E.slowT = 1.6; floatText(E.x, GROUND - E.h - 20, 'BREATHER', '#9fe8ff', 24); } },
    ai(c, f, inp) { if (f !== E || f.dead || f.act || f.hitT > 0) return; const dx = P.x - f.x; inp.l = dx < 0; inp.r = dx > 0; if (Math.abs(dx) > 380 && c.t - c.dashT > 3 && f.sta >= 24 && f.dashCool <= 0) { inp.dash = true; c.dashT = c.t; } },
    dmg: (c, att) => att === E ? .8 : 1, hit(c, att, def, d, bl) { if (att === P && def === E && !bl && d > 0) E.slowT = Math.max(E.slowT, 1); },
    timeUp(c) { c.out = 'SURVIVED'; CHL.finish(true, 'SURVIVED!'); },
    hud: c => ({ t: 'HUNTER', line: 'SURVIVE', bars: [bar(1 - clamp(Math.abs(E.x - P.x) / 700, 0, 1), '#ff3a2a', 'DANGER', 'R')] }) };
  D.unbreakable = { name: 'Unbreakable', ic: 'lightning-helix', c: '#ffd34d', goal: 'SURVIVE 60 s OR KO', blurb: 'The opponent never runs out of stamina. You regenerate normally.', rules: ['It can chain moves forever (cooldowns still apply)', 'Your stamina refills a little faster', 'Survive 60 s or knock it out'], time: () => 60,
    tick(c, dt) { E.sta = 100; E.staDelay = 0; if (P.staDelay <= 0) P.sta = Math.min(100, P.sta + 4 * dt); },
    dmg: (c, att) => att === E ? .85 : 1, timeUp(c) { c.out = 'SURVIVED'; CHL.finish(true, 'SURVIVED!'); },
    hud: c => ({ t: 'UNBREAKABLE', line: 'SURVIVE OR KO', sub: 'IT NEVER TIRES: MIND YOUR STAMINA' }) };
  D.evolve = { name: 'Evolve', ic: 'tree-growth', c: '#4adf8a', goal: 'EMPTY THE SHARED POOL', blurb: 'Every 15 s the opponent turns into a different Pokemon. They share one HP pool.', rules: ['The HP bar is one pool that carries over', 'New forms match your strength, never a double counter', '0.8 s invulnerable at each swap'], time: () => 150,
    setup(c) { c.forms = pickForms(selYou, c.lv, selRival, 9); c.idx = 0; c.nextT = 15; c.pre = {}; c.swapping = false; E.maxhp *= [2.4, 2.2, 2.0][c.lv]; E.hp = E.hpTrail = E.maxhp; },
    tick(c, dt) { if (c.swapping) return; c.nextT -= dt; const nid = c.forms[c.idx + 1]; if (c.nextT < 3 && nid && !c.pre[nid]) c.pre[nid] = loadSet(dexById(nid)); if (c.nextT <= 0 && nid && !E.dead) CHL.swap(c); },
    dmg: (c, att) => att === E ? .85 : 1, timeUp(c) { c.out = 'THE POOL SURVIVED'; CHL.finish(false, 'TIME UP'); },
    hud(c) { const nid = c.forms[c.idx + 1], a = c.nextT < 4; return { t: 'EVOLVE', line: `FORM ${c.idx + 1}  NEXT ${Math.max(0, Math.ceil(c.nextT))} s`, bars: [bar(E.hp / E.maxhp, '#4adf8a', 'SHARED POOL ' + Math.round(E.hp / E.maxhp * 100) + '%', 'R')], sub: a && nid ? `NEXT: <img src="assets/pose/hg/${dexById(nid).name}.png" style="filter:brightness(0) opacity(.75)"> ???` : '' }; } };
  D.rescue = { name: 'Pokemon Rescue', ic: 'crystal-bars', c: '#b86aff', goal: 'HOLD THE ZONE 5 s', blurb: 'A Pokemon is locked in a cage at the centre. Stand next to it for 5 s to free it.', rules: ['Stand in the zone and HOLD the action button (F) to open the cage', 'You cannot move or attack while holding; guarding still works', 'A hit on you resets it; blocking does not'], time: c => [100, 90, 80][c], zone: c => ({ x: c.cx, r: c.r }), hold: 'padlock',
    setup(c) { c.cx = WORLD_W / 2; c.r = 150; c.prog = 0; c.open = 0; const p = POKEDEX[Math.floor(Math.random() * POKEDEX.length)]; c.cap = new Image(); c.cap.src = 'assets/pose/hg/' + p.name + '.png'; PERSONA_W.hunter = PERSONA_W.hunter || { approach: 6, retreat: .05, rest: .15, guard: .35, dash: 2, melee: 1.6 }; },
    tick(c, dt) { if (c.freed) return; const inz = inZone(P, c.cx, c.r); c.prog = c.chan ? c.prog + dt : Math.max(0, c.prog - dt * (inz ? .6 : 1.5)); if (c.prog >= 5) { c.freed = true; c.out = 'FREED'; CHL.finish(true, 'FREED!'); sfx('chime'); } },
    ai(c, f, inp) { if (f !== E || f.dead || f.act || f.hitT > 0 || c.freed) return; if (inZone(P, c.cx, c.r + 40)) { const dx = P.x - f.x; inp.l = dx < 0; inp.r = dx > 0; } },
    dmg(c, att, def) { return att === E ? .8 * (def === P && inZone(P, c.cx, c.r) ? .8 : 1) : 1; },
    hit(c, att, def, d, bl) { if (def === P && att === E && !bl && d > 0 && c.prog > .3) { c.prog = 0; floatText(P.x, GROUND - P.h - 30, 'INTERRUPTED', '#ff6a7a', 26); } },
    timeUp(c) { c.out = 'THE CAGE STAYS SHUT'; CHL.finish(false, 'TIME UP'); },
    hud: c => ({ t: 'RESCUE', line: !inZone(P, c.cx, c.r) ? 'GET TO THE CAGE' : c.chan ? 'FREEING...' : 'HOLD ' + holdName(), bars: [bar(c.prog / 5, '#b86aff', c.prog.toFixed(1) + ' / 5 s')] }),
    back(c, g) { drawCage(g, c, false); }, front(c, g) { drawCage(g, c, true); } };
  D.portal = { name: 'Portal Escape', ic: 'magic-portal', c: '#3ad0ff', goal: 'ESCAPE FIRST', blurb: 'A portal opens far from both of you every 20 s. Reach it and stay 3 s to escape.', rules: ['It opens far from both of you, then closes', 'Stand in it and HOLD the action button (F) for 3 s', 'The rival races too; a hit resets the holder'], time: c => [140, 120, 110][c], zone: c => c.portal ? { x: c.portal.x, r: 95 } : null, hold: 'magic-portal',
    setup(c) { c.portal = null; c.next = 3; c.hold = { P: 0, E: 0 }; c.delay = [5, 3, 1.5][c.lv]; c.spd = [.9, .95, 1][c.lv]; E.kit.speed *= c.spd; },
    tick(c, dt) {
      c.next -= dt; if (!c.portal && c.next <= 0) { c.next = 20; let best = 0, bs = -1; for (let i = 0; i < 16; i++) { const x = WALL_L + 220 + Math.random() * (WALL_R - WALL_L - 440), s = Math.min(Math.abs(x - P.x), Math.abs(x - E.x)); if (s > bs) { bs = s; best = x; } } c.portal = { x: best, born: c.t, life: 12 }; floatText(best, GROUND - 150, 'PORTAL OPEN', '#7ae8ff', 30); sfx('chime'); }
      const p = c.portal; if (p) { p.life -= dt; if (p.life <= 0) { c.portal = null; c.hold.P = c.hold.E = 0; floatText(P.x, GROUND - P.h - 40, 'PORTAL CLOSED', '#9fb4c8', 22); } }
      for (const [k, f] of [['P', P], ['E', E]]) { const inp = c.portal && inZone(f, c.portal.x, 95); if (inp && (k === 'E' || c.chan)) c.hold[k] += dt; else if (k === 'P' && inp) c.hold[k] = Math.max(0, c.hold[k] - dt * 2); else c.hold[k] = 0; if (c.hold[k] >= 3) { c.out = k === 'P' ? 'ESCAPED' : 'THE RIVAL ESCAPED'; CHL.finish(k === 'P', k === 'P' ? 'ESCAPED!' : 'RIVAL ESCAPED'); break; } }
    },
    ai(c, f, inp) { if (f !== E || !c.portal || f.dead || f.act || f.hitT > 0 || c.t - c.portal.born < c.delay || Math.abs(P.x - f.x) < 280) return; const dx = c.portal.x - f.x; inp.l = dx < -40; inp.r = dx > 40; if (Math.abs(dx) <= 40) { inp.melee = inp.ranged = inp.special = inp.special2 = inp.special3 = inp.beam = inp.grab = false; } },
    hit(c, att, def, d, bl) { if (!bl && d > 0) { if (def === P) c.hold.P = 0; else if (def === E) c.hold.E = 0; } },
    timeUp(c) { c.out = 'NOBODY ESCAPED'; CHL.finish(false, 'TIME UP'); },
    hud(c) { const p = c.portal; return { t: 'PORTAL', line: p ? `OPEN ${Math.ceil(p.life)} s` : `NEXT IN ${Math.max(0, Math.ceil(c.next))} s`, bars: [bar(c.hold.P / 3, '#3ad0ff', 'YOU ' + c.hold.P.toFixed(1) + ' / 3 s'), bar(c.hold.E / 3, '#ff6a6a', 'RIVAL ' + c.hold.E.toFixed(1) + ' / 3 s', 'R')], sub: p && inZone(P, p.x, 95) && !c.chan ? 'HOLD ' + holdName() + ' TO ENTER THE PORTAL' : '' }; },
    back(c, g) { if (c.portal) drawPortal(g, c, false); }, front(c, g) { if (c.portal) drawPortal(g, c, true); },
    screen(c, g) { const p = c.portal; if (!p) return; const sx = p.x - camX; if (sx > 70 && sx < W - 70) return; const left = sx <= 70, x = left ? 46 : W - 46, y = GROUND - 190; g.save(); g.translate(x, y); g.scale(left ? -1 : 1, 1); g.globalAlpha = .75 + .25 * Math.sin(now * 8); g.fillStyle = '#3ad0ff'; g.strokeStyle = '#06182a'; g.lineWidth = 4; g.beginPath(); g.moveTo(-18, -22); g.lineTo(14, 0); g.lineTo(-18, 22); g.closePath(); g.stroke(); g.fill(); g.restore(); g.save(); g.fillStyle = '#fff'; g.strokeStyle = '#06182a'; g.lineWidth = 4; g.font = '800 16px system-ui'; g.textAlign = 'center'; const t = Math.round(Math.abs(p.x - P.x) / 10) + ' m'; g.strokeText(t, x, y + 40); g.fillText(t, x, y + 40); g.restore(); } };
  D.dual = { name: 'Dual Hunt', ic: 'double-dragon', c: '#ff4a8a', goal: 'SURVIVE 60 s OR WIN', blurb: 'Two AI Pokemon attack you at once. Survive or take them both down.', rules: ['Enemy 2 uses fewer moves and hits softer', 'Each enemy has less HP; you get +25%', 'Only one of them uses a big move at a time'], time: () => 60,
    setup(c) {
      const p2 = dexById(c.id2), E2 = makeFighter(p2, 1, true, DIFF[selDiff].hp * [.6, .7, .8][c.lv], c.set2); E2.el = $((E2.pmd || E2.anim ? 'cv' : 'img') + 'C'); E2.specs = E2.specs.slice(0, 1); E2.ai.persona = 'aggressive';
      P.maxhp *= 1.25; P.hp = P.hpTrail = P.maxhp; E.maxhp *= [.6, .7, .8][c.lv] / 1; E.hp = E.hpTrail = E.maxhp; const mid = WORLD_W / 2; P.x = mid; E.x = mid - 480; E.face = 1; E2.x = mid + 480; E2.face = -1; CHL.E2 = E2; prepFighters([[E2, 'C']]); applyOutline(); E2.el.style.display = '';
    },
    dmg: (c, att) => att === CHL.E2 ? .7 : 1,
    ai(c, f, inp) { if (f !== CHL.E2) return; const big = E.act && (E.act.name === 'beam' || E.act.name === 'sp'); if (big) { inp.beam = inp.special = inp.special2 = inp.special3 = false; } inp.beam = false; },
    timeUp(c) { c.out = 'SURVIVED'; CHL.finish(true, 'SURVIVED!'); },
    hud: c => ({ t: 'DUAL HUNT', line: `DEFEATED ${(E.dead ? 1 : 0) + (CHL.E2 && CHL.E2.dead ? 1 : 0)} / 2`, bars: [bar(E.hp / E.maxhp, '#ff4a8a', nm(E.p.name).toUpperCase(), 'R'), bar(CHL.E2 ? CHL.E2.hp / CHL.E2.maxhp : 0, '#ff7ab0', CHL.E2 ? nm(CHL.E2.p.name).toUpperCase() : '', 'R')] }) };
  // three-way battle: you and two full-strength AI fighters, everyone fights everyone. All the fighting rules are in game.js (other/foesOf); this only sets it up and picks who targets whom
  const triAll = () => [P, E, CHL.E2].filter(f => f && !f.dead);
  function triPick(f) {
    const o = triAll().filter(v => v !== f); if (!o.length) return null; const L = triLead(); const cur = f.ffaFoe && !f.ffaFoe.dead ? f.ffaFoe : null; let best = null, bs = 1e9;
    if (f !== P && f.huntT > 0 && f.huntV && !f.huntV.dead && f.huntV !== f) return f.huntV; // a hunt in progress: keep chasing the one picked, however far away
    for (const v of o) { let s = Math.abs(v.x - f.x); if (f !== P) { if (v === L) s -= 220;  s += (v.hp / v.maxhp) * 160; if (v === f.ffaBy && now - f.ffaByAt < 2.5) s -= 260; } if (v === cur) s -= f === P ? 90 : 110; if (s < bs) { bs = s; best = v; } }
    return best;
  }
  function triLead() { // the fighter 20 or more HP points ahead of both others: the AIs add a bonus to target it
    const a = triAll().sort((x, y) => y.hp / y.maxhp - x.hp / x.maxhp); return a.length >= 3 && (a[0].hp / a[0].maxhp - a[1].hp / a[1].maxhp) >= .2 ? a[0] : null;
  }
  const TRI_WARN = 88, TRI_START = 90, TRI_END = 180, TRI_HALF = 1500, TRI_MIN = 600;
  function triTag(g, f, y, name, col) {
    g.save(); g.font = '800 12px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const tw = g.measureText(name).width + 18;
    g.fillStyle = 'rgba(8,10,26,.86)'; g.beginPath(); rrect(g, f.x - tw / 2, y - 22, tw, 18, 9); g.fill(); g.strokeStyle = col; g.lineWidth = 2; g.stroke(); g.fillStyle = '#fff'; g.fillText(name, f.x, y - 12.5);
    const w = 128, h = 10, x = f.x - w / 2, pct = clamp(f.hp / f.maxhp, 0, 1);
    g.fillStyle = 'rgba(0,0,0,.7)'; g.beginPath(); rrect(g, x - 2, y - 2, w + 4, h + 4, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); rrect(g, x, y, w, h, 5); g.fill();
    if (pct > 0) { g.fillStyle = pct > .55 ? '#41e07a' : pct > .25 ? '#ffc93a' : '#ff3a3a'; g.beginPath(); rrect(g, x, y, Math.max(6, w * pct), h, 5); g.fill(); }
    g.restore();
  }
  D.tri = { name: 'Three-Way Battle', ic: 'sword-clash', c: '#ff7a3a', goal: 'LAST ONE STANDING', blurb: 'You and two full-strength opponents in one arena. Everyone fights everyone, and the last one standing wins.', rules: ['The AIs fight each other as well as you', 'Beams and shots hit whoever is in the way', 'If you fall, watch the two finish: it counts as failed', 'Higher levels: tougher AIs, and a legendary on Hard'], time: () => 240,
    setup(c) {
      const hm = [.85, 1, 1.15][c.lv], p2 = dexById(c.id2), E2 = makeFighter(p2, 1, true, DIFF[selDiff].hp * hm, c.set2); E2.el = $((E2.pmd || E2.anim ? 'cv' : 'img') + 'C');
      E.maxhp *= hm; E.hp = E.hpTrail = E.maxhp; c.ffa = true; c.pt = 0; CHL.E2 = E2; pkDone = true;
      const mid = WORLD_W / 2, xs = [-560, 0, 560]; for (let i = 2; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [xs[i], xs[j]] = [xs[j], xs[i]]; }
      [P, E, E2].forEach((f, i) => { f.x = mid + xs[i]; f.face = xs[i] > 0 ? -1 : xs[i] < 0 ? 1 : Math.random() < .5 ? 1 : -1; });
      prepFighters([[E2, 'C']]); applyOutline(); E2.el.style.display = ''; document.body.classList.add('triOn');
      for (const f of [P, E, E2]) f.ffaFoe = triPick(f);
    },
    tick(c, dt) {
      if (c.t >= TRI_WARN && !c.warned) { c.warned = true; showMsg('WALLS CLOSING IN', 1800); shake = Math.max(shake, 10); sfx('boom'); }
      if (c.t >= TRI_START) { const hw = TRI_HALF - (TRI_HALF - TRI_MIN) * clamp((c.t - TRI_START) / (TRI_END - TRI_START), 0, 1); WALL_L = WORLD_W / 2 - hw; WALL_R = WORLD_W / 2 + hw; }
      for (const f of [E, CHL.E2]) { // every few seconds each AI rolls whether to go after you or fight whoever is nearest, so hiding at the edge never lets them ignore you
        if (!f || f.dead) continue; f.huntT = (f.huntT || 0) - dt; if (f.huntT > 0) continue;
        const chase = !P.dead && Math.random() < [.4, .5, .6][c.lv]; f.huntV = chase ? P : null; f.huntT = chase ? 3 + Math.random() * 3 : 2 + Math.random() * 3; if (chase) f.ffaFoe = P;
      }
      c.pt -= dt; if (c.pt <= 0) { c.pt = .2; for (const f of [P, E, CHL.E2]) if (f && !f.dead) f.ffaFoe = triPick(f); }
    },
    dmg: (c, att) => att === P ? 1 : [.85, 1, 1.12][c.lv],
    hit(c, att, def, d, bl) { if (!bl && d > 0 && att && att !== def) { def.ffaBy = att; def.ffaByAt = now; } },
    tgt(c) { const f = P.ffaFoe; return f && !f.dead ? f : !E.dead ? E : CHL.E2 || E; },
    partKo(c, def) {
      const a = triAll(); if (a.length >= 2) { if (def === P) { c.out = 'YOU FELL FIRST'; showMsg('YOU ARE OUT', 1800); } return true; }
      c.out = a[0] === P ? 'LAST ONE STANDING' : 'YOU FELL FIRST'; CHL.finish(a[0] === P, ''); return true;
    },
    timeUp(c) { const a = triAll().sort((x, y) => y.hp / y.maxhp - x.hp / x.maxhp)[0]; c.out = a === P ? 'MOST HP LEFT' : 'NOT THE LAST ONE'; CHL.finish(a === P, 'TIME UP'); },
    end() { document.body.classList.remove('triOn'); WALL_L = WORLD_W / 2 - 1500; WALL_R = WORLD_W / 2 + 1500; for (const f of [P, E, CHL.E2]) if (f) { f.ffaFoe = null; f.ffaBy = null; f.huntV = null; f.huntT = 0; } },
    hud: c => ({ t: 'THREE-WAY', line: 'ALIVE ' + triAll().length + ' / 3', sub: P.dead ? 'YOU ARE OUT: WATCH THE FINISH' : c.t >= TRI_WARN && c.t < TRI_WARN + 4 ? 'THE WALLS ARE CLOSING IN' : c.t < 4 ? 'LAST ONE STANDING WINS' : '' }),
    back(c, g) { // the closing walls: striped panels from the edge of the arena outwards
      if (c.t < TRI_WARN) return; const lit = c.t < TRI_START && Math.floor(now * 4) % 2 === 0, a = lit ? .8 : .5;
      for (const [x, d] of [[WALL_L, -1], [WALL_R, 1]]) { g.save(); g.globalAlpha = a; const gr = g.createLinearGradient(x, 0, x + d * 260, 0); gr.addColorStop(0, '#ff6a3a'); gr.addColorStop(1, 'rgba(255,106,58,0)'); g.fillStyle = gr; g.fillRect(Math.min(x, x + d * 260), 0, 260, GROUND + 60); g.fillStyle = '#ff6a3a'; g.fillRect(x - 4, 0, 8, GROUND + 60); g.restore(); }
    },
    front(c, g) { for (const f of [P, E, CHL.E2]) { if (!f || f.dead) continue; triTag(g, f, GROUND + laneY(f) - f.z - f.lift - f.h - 30, f === P ? 'YOU' : nm(f.p.name).toUpperCase(), f === P ? '#3ad0ff' : '#ff7a3a'); } } };
  D.blood = { name: 'Bloodrush', ic: 'dripping-blade', c: '#e0203a', goal: 'WIN BY KO', blurb: 'You bleed HP every second. Landing hits heals you, so hiding loses.', rules: ['HP drains 1 to 2% per second', 'Every hit heals 25% of the damage (max 15% HP)', 'The drain pauses 1 s after a hit; no berries'], time: () => 180,
    setup(c) { c.drain = [.01, .015, .02][c.lv]; c.pause = 0; c.eLast = E.hp; c.dripT = 0; pkDone = true; },
    tick(c, dt) { if (c.pause > 0) c.pause -= dt; else { P.hp -= P.maxhp * c.drain * dt; c.dripT -= dt; if (c.dripT <= 0) { c.dripT = .3; spark(P.x + rnd(-20, 20), GROUND - P.h * .5, '#d01030', 2, 60); } if (P.hp <= 0) { P.hp = 0; ko(P, E); } } E.hp = Math.min(E.hp, c.eLast); c.eLast = E.hp; },
    hit(c, att, def, d, bl) { if (att === P && def !== P && !bl && d > 0) { const h = Math.min(d * .25, P.maxhp * .15); P.hp = Math.min(P.maxhp, P.hp + h); c.pause = 1; floatText(P.x, GROUND - P.h - 20, '+' + Math.round(h), '#7dff9a', 24); } },
    hud: c => ({ t: 'BLOODRUSH', line: `BLEEDING -${Math.round(c.drain * 1000) / 10}%/s`, sub: 'HIT TO HEAL' }) };
  D.rage = { name: 'Rising Rage', ic: 'angry-eyes', c: '#ff5a1a', goal: 'WIN BY KO', blurb: 'The opponent gets angrier every 15 seconds. Finish it before it gets unstoppable.', rules: ['Rage +1 every 15 s, up to level 5', 'Each level: more damage and a little more speed', 'Its HP is 10% lower to make up for the clock'], time: () => 120,
    setup(c) { c.rl = 0; c.rt = 15; c.base = [.8, .85, .9][c.lv]; c.step = [.07, .1, .13][c.lv]; c.spd0 = E.kit.speed; E.maxhp *= .9; E.hp = E.hpTrail = E.maxhp; },
    tick(c, dt) { c.rt -= dt; if (c.rt <= 0 && c.rl < 5) { c.rl++; c.rt = 15; E.kit.speed = c.spd0 * (1 + .05 * c.rl); floatText(E.x, GROUND - E.h - 30, 'RAGE ' + c.rl + '!', '#ff5a1a', 34); flashCol = '255,90,30'; flashT = .15; shake = Math.max(shake, 12); sfx('boom'); } },
    dmg: (c, att) => att === E ? c.base + c.step * c.rl : 1, hud: c => ({ t: 'RISING RAGE', line: `RAGE ${c.rl}  +${Math.round((c.base + c.step * c.rl - 1) * 100)}% DMG`, bars: [bar(c.rl >= 5 ? 1 : 1 - c.rt / 15, '#ff5a1a', c.rl >= 5 ? 'MAX RAGE' : 'NEXT RAGE IN ' + Math.ceil(c.rt) + ' s', 'R')] }),
    back(c, g) { if (c.rl && !E.dead) { const x = E.x, y = GROUND - E.h * .5, r = 90 + c.rl * 22, gr = g.createRadialGradient(x, y, 10, x, y, r); gr.addColorStop(0, `rgba(255,120,30,${.18 + c.rl * .06})`); gr.addColorStop(1, 'rgba(255,60,10,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); } } };
  D.walls = { name: 'Closing Walls', ic: 'brick-wall', c: '#ffcc00', goal: 'WIN BY KO', blurb: 'The arena shrinks every 15 s. Less and less room to run.', rules: ['The walls move in until the arena is about half size', 'A red flash warns 2 s before each move', 'A hit near a wall deals +10% damage'], time: () => 150,
    setup(c) { c.half = 1500; c.target = 1500; c.wt = 0; c.int = [16, 14, 12][c.lv]; c.min = [900, 750, 650][c.lv]; },
    tick(c, dt) { c.wt += dt; if (c.wt >= c.int && c.target > c.min) { c.wt = 0; c.target = Math.max(c.min, c.target - 200); floatText(P.x, GROUND - P.h - 40, 'WALLS CLOSING', '#ffcc00', 26); sfx('boom'); } c.half += (c.target - c.half) * Math.min(1, dt * 1.6); WALL_L = WORLD_W / 2 - c.half; WALL_R = WORLD_W / 2 + c.half; c.warn = c.target > c.min && c.int - c.wt < 2; },
    dmg: (c, att, def) => Math.min(def.x - WALL_L, WALL_R - def.x) < 170 ? 1.1 : 1, end() { WALL_L = WORLD_W / 2 - 1500; WALL_R = WORLD_W / 2 + 1500; },
    hud: c => ({ t: 'CLOSING WALLS', line: `ARENA ${Math.round(c.half / 15)}%`, sub: c.warn ? 'SQUEEZE INCOMING' : '' }),
    back(c, g) { const a = c.warn ? .25 + .2 * Math.sin(now * 14) : .08; for (const [x, s] of [[WALL_L, 1], [WALL_R, -1]]) { const gr = g.createLinearGradient(x, 0, x + s * 120, 0); gr.addColorStop(0, `rgba(255,60,30,${a * 2})`); gr.addColorStop(1, 'rgba(255,60,30,0)'); g.fillStyle = gr; g.fillRect(s > 0 ? x : x - 120, 0, 120, H); } } };
  D.blackout = { name: 'Blackout', ic: 'eclipse', c: '#8a7aff', goal: 'WIN BY KO', blurb: 'Lights out. You only see a circle around you; the opponent shows as glowing eyes.', rules: ['You see a circle around your Pokemon', 'Its eyes always glow', 'Each time it attacks, a flash reveals it'], time: () => 180,
    setup(c) { c.R = [380, 300, 230][c.lv]; c.cv = document.createElement('canvas'); c.cv.width = W; c.cv.height = H; },
    hud: c => ({ t: 'BLACKOUT', line: `SIGHT ${c.R}` }),
    screen(c, g) {
      const x = c.cv.getContext('2d'); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, W, H); x.fillStyle = 'rgba(0,0,12,.965)'; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'destination-out';
      const hole = (px, py, r, a) => { const gr = x.createRadialGradient(px, py, r * .35, px, py, r); gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(px - r, py - r, r * 2, r * 2); };
      hole(P.x - camX, GROUND - P.h * .5, c.R, 1); if (!E.dead && E.act) hole(E.x - camX, GROUND - E.h * .5, 150, .9);
      g.drawImage(c.cv, 0, 0); if (!E.dead) { const ex = E.x - camX, ey = GROUND - E.h * .78, pulse = .75 + .25 * Math.sin(now * 5); g.save(); g.globalAlpha = pulse; g.fillStyle = '#ff3a3a'; for (const dx of [-12, 12]) { g.beginPath(); g.ellipse(ex + dx, ey, 8, 5, 0, 0, 6.283); g.fill(); } g.restore(); }
    } };
  D.hill = { name: 'King of the Hill', ic: 'crown', c: '#ffd34d', goal: 'HOLD THE HILL', blurb: 'Stand on the glowing hill to score. The rival fights you for it.', rules: ['Time on the hill adds to your score', 'If both are on it, nobody scores', 'The hill moves every 20 s'], time: () => 150,
    setup(c) { c.need = [20, 30, 40][c.lv]; c.rate = [.8, .9, 1][c.lv]; c.x = WORLD_W / 2; c.r = 190; c.sc = { P: 0, E: 0 }; c.mv = 20; c.st = ''; },
    tick(c, dt) { c.mv -= dt; if (c.mv <= 0) { c.mv = 20; let nx = c.x; for (let i = 0; i < 8 && Math.abs(nx - c.x) < 500; i++) nx = clamp(WORLD_W / 2 + rnd(-900, 900), WALL_L + 250, WALL_R - 250); c.x = nx; floatText(nx, GROUND - 160, 'HILL MOVED', '#ffd34d', 28); sfx('chime'); }
      const a = inZone(P, c.x, c.r), b = inZone(E, c.x, c.r); c.st = a && b ? 'CONTESTED' : a ? 'YOU HOLD IT' : b ? 'RIVAL HOLDS IT' : 'TAKE THE HILL'; if (a && !b) c.sc.P += dt; if (b && !a) c.sc.E += dt * c.rate;
      if (c.sc.P >= c.need) { c.out = 'KING OF THE HILL'; CHL.finish(true, 'KING OF THE HILL!'); } else if (c.sc.E >= c.need) { c.out = 'THE RIVAL TOOK THE HILL'; CHL.finish(false, 'RIVAL WINS'); } },
    ai(c, f, inp) { if (f !== E || f.dead || f.act || f.hitT > 0 || Math.abs(P.x - f.x) < 300) return; const dx = c.x - f.x; inp.l = dx < -60; inp.r = dx > 60; if (Math.abs(dx) <= 60) inp.melee = inp.ranged = inp.special = inp.special2 = inp.special3 = inp.beam = false; },
    timeUp(c) { const w = c.sc.P > c.sc.E; c.out = w ? 'MORE TIME ON THE HILL' : 'THE RIVAL HELD IT LONGER'; CHL.finish(w, 'TIME UP'); },
    hud: c => ({ t: 'HILL', line: `${c.st}  ${Math.ceil(c.mv)} s`, bars: [bar(c.sc.P / c.need, '#ffd34d', 'YOU ' + c.sc.P.toFixed(1) + ' / ' + c.need + ' s'), bar(c.sc.E / c.need, '#ff6a6a', 'RIVAL ' + c.sc.E.toFixed(1) + ' / ' + c.need + ' s', 'R')] }),
    back(c, g) { const x = c.x, y = GROUND + 6, p = .5 + .5 * Math.sin(now * 3), gr = g.createRadialGradient(x, y, 20, x, y, c.r); gr.addColorStop(0, 'rgba(255,214,90,.55)'); gr.addColorStop(1, 'rgba(255,214,90,0)'); g.save(); g.translate(x, y); g.scale(1, .2); g.translate(-x, -y); g.fillStyle = gr; g.beginPath(); g.arc(x, y, c.r, 0, 6.283); g.fill(); g.strokeStyle = `rgba(255,230,140,${.55 + .3 * p})`; g.lineWidth = 6; g.beginPath(); g.arc(x, y, c.r * .96, 0, 6.283); g.stroke(); g.restore(); },
    front(c, g) { const x = c.x, gr = g.createLinearGradient(0, GROUND - 260, 0, GROUND); gr.addColorStop(0, 'rgba(255,230,150,0)'); gr.addColorStop(1, 'rgba(255,230,150,.22)'); g.fillStyle = gr; g.fillRect(x - 110, GROUND - 260, 220, 260); } };
  D.mirror = { name: 'Mirror Duel', ic: 'double-ringed-orb', c: '#7ad0ff', goal: 'WIN BY KO', blurb: 'You fight a copy of your own Pokemon with the same moves.', rules: ['Same species, same moves, tinted blue', 'No type or stat edge for anyone', 'Pure skill'], time: () => 180,
    setup(c) { E.specs = P.specs.slice(); setAbil(E, P.abBase); E.maxhp = E.hp = E.hpTrail = P.maxhp * [.9, 1, 1.05][c.lv]; document.body.classList.add('chMirror'); $('nameB').innerHTML = nm(E.p.name).toUpperCase() + '<small>MIRROR</small>'; },
    end() { document.body.classList.remove('chMirror'); }, hud: () => ({ t: 'MIRROR DUEL', line: 'SAME POKEMON, SAME MOVES' }) };
  D.combo = { name: 'Combo Rush', ic: 'punch-blast', c: '#ff7ac0', goal: 'COMBO IN 60 s', blurb: 'Chain hits without being hit or pausing, within 60 seconds.', rules: ['Target combo 8, 12 or 16 by level', 'Being hit breaks the combo', 'It fights back softly and cannot die'], time: () => 60,
    setup(c) { c.target = [8, 12, 16][c.lv]; },
    tick(c, dt) { if (E.hp < E.maxhp * .35) E.hp = E.maxhp * .9; if (P.cbN >= c.target && now - P.cbT < 1.3) { c.out = 'COMBO x' + P.cbN; CHL.finish(true, 'COMBO!'); } },
    dmg: (c, att) => att === E ? .7 : 1, hit(c, att, def, d, bl) { if (def === P && att === E && !bl && d > 0) { P.cbN = 0; P.cbT = -9; } },
    timeUp(c) { c.out = 'NO COMBO IN TIME'; CHL.finish(false, 'TIME UP'); },
    hud: c => { const n = now - P.cbT < 1.3 ? P.cbN : 0; return { t: 'COMBO RUSH', line: `${n} / ${c.target}`, bars: [bar(n / c.target, '#ff7ac0', 'COMBO')] }; } };
  D.lava = { name: 'Floor Is Lava', ic: 'fire-wave', c: '#ff7a1a', goal: 'WIN BY KO', blurb: 'Lava patches break out of the floor. Jump, dash and push the opponent into them.', rules: ['Patches show a warning outline first', 'Standing on lava burns HP for both fighters', 'Jump or dash off; knock-backs can throw it in'], time: () => 150,
    setup(c) { c.p = []; c.spawn = 2; c.dps = [.02, .03, .04][c.lv]; c.warnT = [1.8, 1.5, 1]; c.warnT = c.warnT[c.lv]; c.avoid = 0; c.txt = { P: 0, E: 0 }; },
    tick(c, dt) {
      c.spawn -= dt; if (c.spawn <= 0 && c.p.length < 2) { c.spawn = 3; const r = 150, f = Math.random() < .5 ? P : E; let x = f.x + rnd(-150, 150); if (Math.abs(x - P.x) < r && Math.abs(x - E.x) < r) x += (x >= f.x ? 1 : -1) * r * 1.3; c.p.push({ x: clamp(x, WALL_L + r, WALL_R - r), r, t: 0 }); }
      for (const p of c.p) { p.t += dt; if (p.t > c.warnT && p.t < c.warnT + 4.5) for (const [k, f] of [['P', P], ['E', E]]) if (inZone(f, p.x, p.r * .9)) { f.hp -= f.maxhp * c.dps * dt; c.txt[k] -= dt; if (c.txt[k] <= 0) { c.txt[k] = .7; floatText(f.x, GROUND - f.h - 10, '-' + Math.round(c.dps * 100) + '%', '#ff8a3a', 20); spark(f.x, GROUND - 10, '#ff7a1a', 4, 120); } if (f.hp <= 0 && !f.dead) { f.hp = 0; ko(f, other(f)); } } }
      c.p = c.p.filter(p => p.t < c.warnT + 5.1); c.avoid -= dt; if (c.avoid <= 0) { c.avoid = .6; c.go = Math.random() < .7; }
    },
    ai(c, f, inp) { if (f !== E || !c.go || f.dead || f.hitT > 0) return; const p = c.p.find(q => Math.abs(f.x - q.x) < q.r + 40); if (p) { const d = away(f, p.x); inp.l = d.l; inp.r = d.r; if (!f.act && f.z <= 0 && Math.random() < .02) inp.up = true; } },
    hud: c => ({ t: 'FLOOR IS LAVA', line: c.p.some(p => p.t < c.warnT) ? 'LAVA INCOMING' : 'KEEP MOVING' }),
    back(c, g) { for (const p of c.p) { const warn = p.t < c.warnT, fade = p.t > c.warnT + 4.5 ? 1 - (p.t - c.warnT - 4.5) / .6 : 1, y = GROUND + 8; g.save(); g.translate(p.x, y); g.scale(1, .2); if (warn) { g.strokeStyle = `rgba(255,120,40,${.5 + .4 * Math.sin(now * 14)})`; g.lineWidth = 5; g.setLineDash([22, 14]); g.beginPath(); g.arc(0, 0, p.r, 0, 6.283); g.stroke(); g.fillStyle = 'rgba(255,90,30,.12)'; g.fill(); } else { const k = Math.min(1, (p.t - c.warnT) / .25), gr = g.createRadialGradient(0, 0, 4, 0, 0, p.r); gr.addColorStop(0, `rgba(255,240,160,${fade})`); gr.addColorStop(.35, `rgba(255,150,40,${fade})`); gr.addColorStop(.75, `rgba(220,60,20,${fade})`); gr.addColorStop(1, `rgba(90,20,8,${fade * .8})`); g.globalAlpha = fade; g.fillStyle = gr; g.beginPath(); g.arc(0, 0, p.r * k, 0, 6.283); g.fill(); g.strokeStyle = `rgba(255,200,90,${fade * .9})`; g.lineWidth = 6; g.setLineDash([]); g.beginPath(); g.arc(0, 0, p.r * k, 0, 6.283); g.stroke(); } g.restore(); if (!warn && fade > .2) for (let i = 0; i < 6; i++) { const u = (now * .8 + i * .37) % 1, bx = p.x + Math.sin(i * 7.3) * p.r * .7; g.fillStyle = `rgba(255,200,90,${(1 - u) * .8 * fade})`; g.beginPath(); g.arc(bx, y - u * 70, 3 + (1 - u) * 5, 0, 6.283); g.fill(); } } } };
  // the strongest legendaries by base stats; Easy draws from the weaker half of them, Hard from the strongest
  const LEGENDS = ['mewtwo', 'lugia', 'ho-oh', 'kyogre', 'groudon', 'rayquaza', 'deoxys', 'latias', 'latios', 'mew', 'celebi', 'jirachi', 'regirock', 'regice', 'registeel'];
  const pickLegend = (lv, you) => { const all = LEGENDS.map(n => POKEDEX.find(p => p.name === n)).filter(p => p && p.id !== you).sort((a, b) => bst(b) - bst(a)), n = all.length, pool = lv === 0 ? all.slice(Math.floor(n / 2)) : lv === 2 ? all.slice(0, Math.ceil(n / 2)) : all; return pool[Math.floor(Math.random() * pool.length)].id; };
  const pickMine = c => { const opp = E.p, all = rivalPool(selYou, 1).filter(p => p.id !== opp.id && !c.used.includes(p.id)), ok = all.filter(p => tourEdge(opp, p) < 2), pool = ok.length ? ok : all; return pool.length ? pool[Math.floor(Math.random() * pool.length)].id : 0; };
  D.shift = { name: 'Shapeshifter', ic: 'butterfly', c: '#ff9a3a', goal: 'WIN BY KO', blurb: 'Your own Pokemon turns into a random one every 20 seconds.', rules: ['You change form every 15 to 25 s', 'New forms match your strength and never get hard-countered by the rival', 'HP percent and stamina carry over; 0.8 s invulnerable at each change'], time: () => 180,
    setup(c) { c.int = [25, 20, 15][c.lv]; c.nextT = c.int; c.form = 1; c.swapping = false; c.pre = {}; c.used = [selYou]; c.nx = pickMine(c); E.maxhp *= [.85, .9, .95][c.lv]; E.hp = E.hpTrail = E.maxhp; },
    tick(c, dt) { if (c.swapping || P.dead || !c.nx) return; c.nextT -= dt; if (c.nextT < 4 && !c.pre[c.nx]) c.pre[c.nx] = loadSet(dexById(c.nx)); if (c.nextT <= 0) CHL.swapMe(c); },
    hud: c => ({ t: 'SHAPESHIFTER', line: `FORM ${c.form}  CHANGE ${Math.max(0, Math.ceil(c.nextT))} s`, sub: c.nextT < 3 && c.nx ? `CHANGING INTO: <img src="assets/pose/hg/${dexById(c.nx).name}.png" style="filter:brightness(0) opacity(.75)"> ???` : '' }) };
  D.legend = { name: 'Defeat a Legend', ic: 'dragon-head', c: '#9a7aff', goal: 'WIN BY KO', blurb: 'A random legendary from the 15 strongest takes you on. You get a head start.', rules: ['The rival is one of the 15 strongest legendaries', 'You get bonus HP and damage (more on Easy)', 'It deals a little less on Easy and Normal'], time: () => 180,
    setup(c) { P.maxhp *= [1.4, 1.3, 1.2][c.lv]; P.hp = P.hpTrail = P.maxhp; },
    dmg: (c, att) => att === E ? [.8, .9, 1][c.lv] : [1.15, 1.1, 1.05][c.lv], hud: c => ({ t: 'LEGEND', line: nm(E.p.name).toUpperCase() }) };
  const ORDER = ['laststand', 'hunter', 'unbreakable', 'evolve', 'rescue', 'portal', 'dual'], NEWC = ['tri', 'legend', 'shift', 'blood', 'rage', 'walls', 'blackout', 'hill', 'mirror', 'combo', 'lava'];

  // ---------------------------------------------------------------- drawing for the world objects
  // while you hold the action button in a zone: a beam from your Pokemon to the objective; otherwise a key prompt above it
  function holdFx(g, c, z, tx, ty, col) {
    if (P.dead || !z) return; const px = P.x, py = GROUND - P.h * .55;
    if (c.chan) {
      g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; const k = .6 + .4 * Math.sin(now * 16);
      g.strokeStyle = col; g.globalAlpha = .35 * k; g.lineWidth = 16; g.beginPath(); g.moveTo(px, py); g.lineTo(tx, ty); g.stroke(); g.globalAlpha = .9; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(px, py); g.lineTo(tx, ty); g.stroke();
      for (let i = 0; i < 8; i++) { const u = (now * 1.4 + i / 8) % 1; g.globalAlpha = Math.sin(u * 3.1416); g.fillStyle = col; g.beginPath(); g.arc(lerpv(tx, px, u), lerpv(ty, py, u) + Math.sin(u * 9 + i) * 8, 4, 0, 6.283); g.fill(); }
      const gl = g.createRadialGradient(px, py, 6, px, py, 90); gl.addColorStop(0, col); gl.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = .3 * k; g.fillStyle = gl; g.fillRect(px - 90, py - 90, 180, 180); g.restore();
    } else if (inZone(P, z.x, z.r)) {
      const mob = document.body.classList.contains('mob'), s = 1 + .08 * Math.sin(now * 8), kx = px, ky = GROUND - P.h - 100; g.save(); g.translate(kx, ky); g.scale(s, s); g.fillStyle = 'rgba(10,16,40,.92)'; g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); g.rect(-24, -24, 48, 48); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 ' + (mob ? 13 : 28) + 'px system-ui'; g.fillText(mob ? 'HOLD' : 'F', 0, 1); g.font = '800 11px system-ui'; g.fillStyle = col; g.fillText(mob ? 'THE BUTTON' : 'HOLD', 0, 38); g.restore();
    }
  }
  function ringAbove(g, f, col) { if (f <= 0) return; const px = P.x, py = GROUND - P.h - 44; g.save(); g.lineWidth = 9; g.strokeStyle = 'rgba(0,0,0,.55)'; g.beginPath(); g.arc(px, py, 24, 0, 6.283); g.stroke(); g.strokeStyle = col; g.beginPath(); g.arc(px, py, 24, -1.5708, -1.5708 + 6.283 * Math.min(1, f)); g.stroke(); g.restore(); }
  function drawCage(g, c, front) {
    const x = c.cx, t = now * .5, N = 10, R = 74 * (1 + c.open * .7), Ht = 176, a0 = 1 - c.open;
    if (c.freed && !front) c.open = Math.min(1, c.open + hudDt * 1.2);
    if (!front) { // glowing zone on the floor, the captive and the back bars
      g.save(); g.translate(x, GROUND + 6); g.scale(1, .22); const gr = g.createRadialGradient(0, 0, 10, 0, 0, c.r); gr.addColorStop(0, 'rgba(190,120,255,.5)'); gr.addColorStop(1, 'rgba(190,120,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, c.r, 0, 6.283); g.fill(); g.strokeStyle = `rgba(210,160,255,${.5 + .3 * Math.sin(now * 4)})`; g.lineWidth = 5; g.setLineDash([26, 16]); g.lineDashOffset = -now * 30; g.beginPath(); g.arc(0, 0, c.r, 0, 6.283); g.stroke(); g.restore();
      if (c.cap && c.cap.complete && c.cap.naturalWidth) { const h = 104, w = c.cap.naturalWidth / c.cap.naturalHeight * h, hop = c.open > 0 ? Math.abs(Math.sin(now * 6)) * 30 * c.open : Math.abs(Math.sin(now * 2.2)) * 5; g.imageSmoothingEnabled = false; g.drawImage(c.cap, x - w / 2, GROUND - 4 - h - hop, w, h); }
    }
    for (let i = 0; i < N; i++) { const a = i / N * 6.283 + t, depth = Math.sin(a); if ((depth > 0) !== front) continue; const bx = x + Math.cos(a) * R, by = GROUND + depth * R * .26, top = by - Ht - c.open * 40; g.strokeStyle = `rgba(190,140,255,${(front ? .55 : .8) * a0})`; g.lineWidth = front ? 6 : 4; g.beginPath(); g.moveTo(bx, by); g.lineTo(bx, top); g.stroke(); g.strokeStyle = `rgba(245,235,255,${(front ? .75 : .5) * a0})`; g.lineWidth = 2; g.beginPath(); g.moveTo(bx, by); g.lineTo(bx, top); g.stroke(); }
    if (front && a0 > .02) { g.save(); g.globalAlpha = a0; g.strokeStyle = 'rgba(210,170,255,.85)'; g.lineWidth = 5; for (const yy of [GROUND, GROUND - Ht - c.open * 40]) { g.beginPath(); g.ellipse(x, yy, R, R * .26, 0, 0, 6.283); g.stroke(); } g.restore(); }
    if (front && !c.freed) holdFx(g, c, { x: c.cx, r: c.r }, x, GROUND - 90, '#c890ff'); if (front && !c.freed) { const p = c.prog / 5; if (p > 0) { const px = P.x, py = GROUND - P.h - 44; g.save(); g.lineWidth = 9; g.strokeStyle = 'rgba(0,0,0,.55)'; g.beginPath(); g.arc(px, py, 24, 0, 6.283); g.stroke(); g.strokeStyle = '#c890ff'; g.beginPath(); g.arc(px, py, 24, -1.5708, -1.5708 + 6.283 * p); g.stroke(); g.restore(); } }
  }
  function drawPortal(g, c, front) {
    const p = c.portal, x = p.x, k = Math.min(1, (c.t - p.born) / .6) * (p.life < 1.2 ? Math.max(0, p.life / 1.2) : 1), t = now;
    if (!front) { g.save(); g.translate(x, GROUND + 6); g.scale(1, .2); const gr = g.createRadialGradient(0, 0, 8, 0, 0, 110 * k); gr.addColorStop(0, 'rgba(120,230,255,.7)'); gr.addColorStop(1, 'rgba(60,160,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 110 * k, 0, 6.283); g.fill(); g.restore(); return; }
    const cy = GROUND - 112; g.save(); g.globalAlpha = k;
    const gl = g.createRadialGradient(x, cy, 8, x, cy, 120); gl.addColorStop(0, 'rgba(210,250,255,.55)'); gl.addColorStop(1, 'rgba(60,170,255,0)'); g.fillStyle = gl; g.fillRect(x - 120, cy - 130, 240, 260);
    for (let i = 0; i < 7; i++) { const rx = (58 - i * 6.5) * k, ry = (108 - i * 12) * k, a = t * (1.6 + i * .25) + i * .9; g.strokeStyle = `rgba(${i % 2 ? '170,140,255' : '110,220,255'},${.85 - i * .08})`; g.lineWidth = 6 - i * .6; g.beginPath(); g.ellipse(x, cy, rx, ry, 0, a, a + 3.9); g.stroke(); }
    g.fillStyle = 'rgba(235,252,255,.85)'; g.beginPath(); g.ellipse(x, cy, 18 * k, 52 * k, 0, 0, 6.283); g.fill(); g.restore(); holdFx(g, c, { x, r: 95 }, x, cy, '#7ae8ff'); ringAbove(g, c.hold.P / 3, '#7ae8ff');
  }

  // ---------------------------------------------------------------- the menu
  const CHIPS = {
    laststand: [['nested-hearts', '10% HP EACH'], ['poison-bottle', 'NO HEALING'], ['alarm-clock', '1.5 s GRACE']],
    hunter: [['boot-prints', 'NEVER FASTER'], ['hourglass', 'BREATHER / 15 s'], ['stopwatch', 'SURVIVE 90 s']],
    unbreakable: [['bolt-spell-cast', 'INFINITE STAMINA'], ['shield-impact', 'ITS DAMAGE x0.85'], ['stopwatch', '60 s OR KO']],
    evolve: [['clockwise-rotation', 'SWAP / 15 s'], ['nested-hearts', 'ONE SHARED POOL'], ['shield-reflect', '0.8 s SAFE']],
    rescue: [['padlock', 'HOLD TO OPEN'], ['stopwatch', '5 s IN THE ZONE'], ['checked-shield', 'GUARD KEEPS IT']],
    portal: [['bullseye', 'HOLD 3 s'], ['crossed-swords', 'RIVAL RACES'], ['alarm-clock', 'OPENS / 20 s']],
    tri: [['sword-clash', 'FREE-FOR-ALL'], ['crossed-swords', 'AIs FIGHT EACH OTHER'], ['trophy', 'LAST ONE STANDING']],
    dual: [['crossed-swords', '2 ENEMIES'], ['nested-hearts', 'YOU +25% HP'], ['shield-impact', 'ENEMY 2 SOFTER']],
    legend: [['dragon-head', 'LEGENDARY RIVAL'], ['nested-hearts', 'YOU: BONUS HP'], ['fist', 'YOU: BONUS DAMAGE']],
    shift: [['butterfly', 'YOU CHANGE / 20 s'], ['nested-hearts', 'HP CARRIES OVER'], ['shield-reflect', '0.8 s SAFE']],
    blood: [['nested-hearts', 'DRAINS 1-2%/s'], ['fist', 'HIT TO HEAL'], ['stopwatch', 'PAUSES 1 s']],
    rage: [['flame', 'RAGE +1 / 15 s'], ['fist', 'MORE DAMAGE'], ['nested-hearts', 'ITS HP -10%']],
    walls: [['broken-wall', 'HALF ARENA'], ['alarm-clock', 'WARNING 2 s'], ['boot-kick', 'WALL HITS +10%']],
    blackout: [['eye-target', 'LIMITED SIGHT'], ['ghost', 'GLOWING EYES'], ['sparkles', 'FLASH ON ATTACK']],
    hill: [['bullseye', 'HOLD THE ZONE'], ['stopwatch', '20 / 30 / 40 s'], ['boot-prints', 'MOVES / 20 s']],
    mirror: [['sword-clash', 'SAME MOVES'], ['shield-reflect', 'NO EDGE'], ['target-arrows', 'PURE SKILL']],
    combo: [['fist', '8 / 12 / 16 HITS'], ['stopwatch', '60 s'], ['shield-impact', 'HIT BREAKS IT']],
    lava: [['volcano', 'LAVA PATCHES'], ['alarm-clock', 'WARNING FIRST'], ['boot-kick', 'PUSH IT IN']]
  }, GOAL_IC = { tri: 'crossed-swords', legend: 'crossed-swords', shift: 'crossed-swords', laststand: 'crossed-swords', hunter: 'stopwatch', unbreakable: 'stopwatch', evolve: 'trophy', rescue: 'padlock', portal: 'magic-portal', dual: 'stopwatch', blood: 'crossed-swords', rage: 'crossed-swords', walls: 'crossed-swords', blackout: 'crossed-swords', hill: 'bullseye', mirror: 'crossed-swords', combo: 'fist', lava: 'crossed-swords' };
  const owned = id => owns(id);
  function card(id) {
    const d = D[id], m = (rec[id] && rec[id].m) || [0, 0, 0], ch = CHIPS[id] || [];
    return `<div class="chCard" data-id="${id}" style="--c:${d.c}" title="${d.rules.join('. ').replace(/"/g, '')}.">${NEWC.includes(id) ? '<span class="rib">NEW</span>' : ''}<div class="wmw"><div class="wm">${svg(d.ic)}</div></div><div class="top"><div class="bdg">${svg(d.ic)}</div><div><h3>${d.name.toUpperCase()}</h3><span class="goal">${svg(GOAL_IC[id])}${d.goal}</span></div></div><p>${d.blurb}</p><div class="chips">${ch.map(([i, x]) => `<div class="ci">${svg(i)}<span>${x}</span></div>`).join('')}</div><div class="foot"><span>${m.some(Boolean) ? 'CLEARED' : 'NOT CLEARED'}</span><div class="chMed">${m.map((v, i) => `<b class="${v ? 'm' + (i + 1) : ''}" title="${LV[i]}">${svg('medal')}</b>`).join('')}</div></div></div>`;
  }
  function refresh() {
    const el = $h('chPane'); if (!el) return; if (!owned(selYou)) { const o = POKEDEX.map(p => p.id).filter(owned); if (o.length) selYou = o[0]; }
    const you = dexById(selYou), L = BAND[lvl];
    const pk = (cls, p, label, extra) => `<div class="chPk ${cls}" style="--tc:${TYPE_HEX[p.types[0]] || '#3a4a7a'}"><img src="assets/pose/hg/${p.name}.png" alt=""><div><span class="ct">${label}</span><b>${nm(p.name).toUpperCase()}</b><small>${p.types.join(' / ').toUpperCase()}  |  STRENGTH ${bst(p)}</small>${extra}</div></div>`;
    const ai = arenaIx(), arBtn = `<button class="chArena" id="chArena">${ai < 0 ? '<i>?</i>' : `<img src="${arThumb(THEMES[ai])}" alt="">`}<span>ARENA: ${ai < 0 ? 'RANDOM' : THEMES[ai].name.replace(/</g, '&lt;').toUpperCase()}</span><b>\u203a</b></button>`;
    el.innerHTML = `<div class="chTop"><button class="chip" id="chBack">BACK</button><h1>CHALLENGES</h1></div><div class="chScroll"><div class="chPair">${pk('you', you, 'YOUR POKEMON', '<button id="chPick">CHANGE</button>')}<div class="chMid"><b style="color:#fff;letter-spacing:2px">LEVEL</b><div class="lv">${LV.map((l, i) => `<button data-l="${i}" class="${i === lvl ? 'on' : ''}">${l.toUpperCase()}</button>`).join('')}</div>${arBtn}<span>Every challenge draws a random rival of similar strength (${Math.round(L[0] * 100)}% to +${Math.round(L[1] * 100)}%)</span></div></div>${CHL.wavesCard ? CHL.wavesCard() : ''}<div class="chSec">THE FIRST SEVEN</div><div class="chGrid">${ORDER.map(card).join('')}</div><div class="chSec">MORE CHALLENGES</div><div class="chGrid">${NEWC.map(card).join('')}</div></div>`;
    $h('chBack').onclick = () => showScreen('title'); $h('chPick').onclick = () => openPicker('you'); $h('chArena').onclick = pickArena;
    el.querySelectorAll('.chMid .lv button').forEach(b => b.onclick = () => { lvl = +b.dataset.l; refresh(); });
    el.querySelectorAll('.chCard').forEach(c => c.onclick = () => start(c.dataset.id));
  }
  function titleSub() { const n = Object.values(rec).filter(r => r.m && r.m.some(Boolean)).length, e = $h('tChalSub'); if (e) e.textContent = ' ' + n + ' / ' + (ORDER.length + NEWC.length) + ' CLEARED'; }

  // ---------------------------------------------------------------- running a challenge
  async function start(id) {
    if (!owned(selYou)) { $h('chPane').querySelector('.chTop h1').textContent = 'PICK AN UNLOCKED POKEMON'; return; }
    const d = D[id], you = selYou; newOpp(); let rival = id === 'mirror' ? you : id === 'legend' ? pickLegend(lvl, you) : id === 'waves' ? CHL.waves.first(you) : oppId;
    saved = { bo: bestOf, diff: selDiff, rival: selRival }; bestOf = 1; selDiff = LV[lvl]; const c = { id, d, lv: lvl, t: 0, id2: 0, out: '' };
    if (id === 'evolve') { c.forms = pickForms(you, lvl, rival, 9); rival = c.forms[0]; }
    if (id === 'tri') { const o = rivalPool(you, lvl).filter(p => p.id !== rival); let p2 = lvl === 2 ? pickLegend(2, you) : o[Math.floor(Math.random() * o.length)]; for (let k = 0; k < 8 && p2.id === rival; k++) p2 = lvl === 2 ? pickLegend(2, you) : o[Math.floor(Math.random() * o.length)]; if (p2.id === rival) p2 = o.find(p => p.id !== rival) || p2; c.id2 = p2.id; c.set2 = await loadSet(dexById(c.id2)); }
    if (id === 'dual') { const o = rivalPool(you, lvl).filter(p => p.id !== rival); c.id2 = o[Math.floor(Math.random() * o.length)].id; c.set2 = await loadSet(dexById(c.id2)); }
    selRival = rival; themeIdx = arenaIx() >= 0 ? arenaIx() : Math.floor(Math.random() * THEMES.length); setTheme(THEMES[themeIdx]); audio(); CHL.run = c; await startMatch({ chal: true });
  }
  function restore() {
    if (!CHL.run && !saved) return; const c = CHL.run; if (c && c.d.end) c.d.end(c);
    if (saved) { bestOf = saved.bo; selDiff = saved.diff; selRival = saved.rival; saved = null; }
    CHL.run = null; WALL_L = WORLD_W / 2 - 1500; WALL_R = WORLD_W / 2 + 1500; document.body.classList.remove('chMirror', 'chAct'); hudHide(); hudTxt = '';
    if (CHL.E2) { CHL.E2.el.style.display = 'none'; CHL.E2 = null; } if (CHL.E3) { CHL.E3.el.style.display = 'none'; CHL.E3 = null; } $h('imgC').style.display = $h('cvC').style.display = $h('imgD').style.display = $h('cvD').style.display = 'none';
  }
  function finish(win, msg) { if (state !== 'fight') return; winner = win ? P : E; state = 'ko'; overT = 0; showMsg(msg || '', 1800); }
  // a single fight started from the open world: the foe and level are chosen by the world, the result goes back to it (world.js)
  async function startWorld(foe, diff, theme) {
    saved = { bo: bestOf, diff: selDiff, rival: selRival }; bestOf = 1; selDiff = diff; selRival = foe; const ti = THEMES.findIndex(t => t.id === theme); themeIdx = ti >= 0 ? ti : Math.floor(Math.random() * THEMES.length); setTheme(THEMES[themeIdx]); audio();
    CHL.run = { id: 'world', d: D.world, lv: 0, t: 0, id2: 0, out: '' }; await startMatch({ chal: true });
  }
  function hudShow(col) { for (const id of ['chHud', 'chML', 'chMR', 'chToast']) { const e = $h(id); if (e) { e.style.display = 'block'; e.style.setProperty('--c', col); } } }
  function hudHide() { for (const id of ['chHud', 'chML', 'chMR', 'chToast']) { const e = $h(id); if (e) { e.style.display = 'none'; e.classList.remove('on'); } } }
  // a short pill in the middle, the meters tucked under each fighter's card, and tips as a toast that fades by itself
  function hudRender(c) {
    const h = c.d.hud(c); if (!h) return; const L = [], R = [];
    for (const b of h.bars || []) (b.s === 'R' ? R : L).push(`<div class="chB" style="--c:${b.c || c.d.c}"><i style="width:${Math.round(clamp(b.f, 0, 1) * 1000) / 10}%"></i><span>${b.txt || ''}</span></div>`);
    const pill = `<div class="chL"><b>${h.t}</b>${h.line || ''}</div>`, s = pill + '|' + L.join('') + '|' + R.join('');
    if (s !== hudTxt) { hudTxt = s; $h('chHud').innerHTML = pill; $h('chML').innerHTML = L.join(''); $h('chMR').innerHTML = R.join(''); }
    if (h.sub && h.sub !== c.lastSub) { c.lastSub = h.sub; c.toastUntil = c.t + 3.4; $h('chToast').innerHTML = h.sub; } else if (!h.sub) c.lastSub = '';
    $h('chToast').classList.toggle('on', c.t < (c.toastUntil || 0));
  }
  async function swap(c) {
    c.swapping = true; const nid = c.forms[c.idx + 1], p = dexById(nid); let set; try { set = await (c.pre[nid] || loadSet(p)); } catch (e) { c.swapping = false; c.nextT = 5; return; }
    if (CHL.run !== c || state !== 'fight') { c.swapping = false; return; }
    const old = E, frac = old.hp / old.maxhp, nf = makeFighter(p, 1, true, DIFF[selDiff].hp * [2.4, 2.2, 2.0][c.lv], set);
    nf.x = old.x; nf.face = old.face; nf.lane = old.lane; nf.lp = old.lp; nf.hp = nf.hpTrail = nf.maxhp * frac; nf.sta = old.sta; nf.ki = old.ki; nf.inv = .8; if (old.wc && old.wc.remove) old.wc.remove();
    E = nf; cur.pb = p; cur.sb = set; selRival = nid; c.idx++; c.nextT = 15; prepFighters([[nf, 'B']]); applyOutline(); setHudColours();
    $h('faceB').src = `assets/pose/hg/${p.name}.png`; $h('nameB').innerHTML = nm(p.name).toUpperCase() + `<small>${nf.ability.name}</small>`; if (SPV) SPV.warm([nf.kit.ranged.type, nf.kit.beam.type, ...nf.specs.map(s => s && s.type)]);
    boom(nf.x, GROUND - nf.h * .5, 170, '#ffffff', 24); puff(nf.x, GROUND, 14, 'rgba(255,255,255,.6)', 120); floatText(nf.x, GROUND - nf.h - 30, 'EVOLVE!', '#7dffb0', 36); flashCol = '255,255,255'; flashT = .14; shake = Math.max(shake, 10); sfx('chime'); c.swapping = false;
  }
  async function swapMe(c) {
    c.swapping = true; const nid = c.nx, p = dexById(nid); let set; try { set = await (c.pre[nid] || loadSet(p)); } catch (e) { c.swapping = false; c.nextT = 5; return; }
    if (CHL.run !== c || state !== 'fight' || P.dead) { c.swapping = false; return; }
    const old = P, frac = old.hp / old.maxhp, nf = makeFighter(p, -1, false, 1, set);
    nf.x = old.x; nf.face = old.face; nf.lane = old.lane; nf.lp = old.lp; nf.hp = nf.hpTrail = nf.maxhp * frac; nf.sta = old.sta; nf.ki = old.ki; nf.inv = .8; if (old.wc && old.wc.remove) old.wc.remove();
    P = nf; cur.pa = p; cur.sa = set; c.used.push(nid); c.form++; c.nextT = c.int; prepFighters([[nf, 'A']]); applyOutline(); setHudColours(); refreshControls();
    $h('faceA').src = `assets/pose/hg/${p.name}.png`; $h('nameA').innerHTML = nm(p.name).toUpperCase() + `<small>${nf.ability.name}</small>`; if (SPV) SPV.warm([nf.kit.ranged.type, nf.kit.beam.type, ...nf.specs.map(s => s && s.type)]);
    boom(nf.x, GROUND - nf.h * .5, 170, '#ffe2b0', 24); puff(nf.x, GROUND, 14, 'rgba(255,255,255,.6)', 120); floatText(nf.x, GROUND - nf.h - 30, nm(p.name).toUpperCase() + '!', '#ffb45a', 30); flashCol = '255,210,140'; flashT = .14; shake = Math.max(shake, 10); sfx('chime');
    c.nx = pickMine(c); c.swapping = false; c.toastUntil = 0; c.lastSub = '';
  }
  function result(me, win) {
    const c = CHL.run; if (c.d.result) return c.d.result(c, me, win);
    const d = c.d, lv = c.lv, t = c.t, hpPct = Math.round(Math.max(0, me.hp) / me.maxhp * 100); let med = 0;
    if (win) { med = lv + 1; const r = rec[c.id] || (rec[c.id] = { m: [0, 0, 0], best: {} }); r.m[lv] = 1; if (!r.best[lv] || t < r.best[lv]) r.best[lv] = Math.round(t * 10) / 10; saveRec(); titleSub(); }
    const rw = PROG.award({ win, you: selYou, foe: selRival, diff: selDiff, bo: 1, t, rounds: 1, taken: stats.taken });
    $('over').classList.toggle('lose', !win); $('winImg').src = spriteUrl(win ? me.p : other(me).p); $('winStars').innerHTML = win ? Array.from({ length: 26 }, (_, i) => { const a = i / 26 * 6.283, r = 70 + (i % 3) * 22; return `<i style="left:${95 + Math.cos(a) * r}px;top:${95 + Math.sin(a) * r}px;animation-delay:${(i * .09).toFixed(2)}s;--s:${(.6 + (i % 4) * .22).toFixed(2)}"></i>`; }).join('') : '';
    $('overT').textContent = win ? 'CHALLENGE CLEARED' : 'CHALLENGE FAILED'; $('overT').style.color = win ? '#7dff9a' : '#ff8a8a';
    $('overS').textContent = `${d.name}: ${c.out || (win ? 'you won' : 'you lost')} on ${LV[lv]}.`;
    $('ovGrade').innerHTML = (win ? `<div class="gr g${med === 3 ? 'S' : med === 2 ? 'A' : 'B'}">${MN[med][0]}</div><div class="gt"><b>${MN[med]} MEDAL</b><small>${LV[lv].toUpperCase()} CLEARED</small></div>` : '') + (rw && rw.pts ? `<div class="gp"><b>+${rw.pts}</b><small>POINTS</small></div>` : '');
    const tile = (v, l, k) => `<div class="os ${k}"><b>${v}</b><small>${l}</small></div>`; $('ostats').innerHTML = tile(Math.round(stats.dealt), 'DAMAGE DEALT', 'g') + tile(Math.round(stats.taken), 'DAMAGE TAKEN', 'r') + tile(fmtT(t), 'TIME', '') + tile(hpPct + '%', 'HP LEFT', hpPct >= 50 ? 'g' : hpPct >= 20 ? 'o' : 'r');
    const r = rec[c.id]; $('oinfo').innerHTML = `<div class="oc wide"><b>${d.name.toUpperCase()}</b><small>${d.rules.join('. ')}.</small></div>` + (r && r.best[lv] ? `<div class="oc gold"><b>BEST ${LV[lv].toUpperCase()} TIME</b><small>${r.best[lv]} s</small></div>` : '');
    $('againBtn').textContent = win ? 'NEXT RIVAL' : 'TRY AGAIN'; $('againBtn').disabled = false; $('menuBtn').textContent = 'CHALLENGES'; $('menuBtn').style.display = ''; hudHide(); $('over').classList.add('on');
  }

  const api = {
    refresh, restore, start, arena: arenaIx, startWorld, finish, swap, swapMe, titleSub, D, bar, svg, hudShow, hudHide, LEGENDS, LV, rec: () => rec,
    setup() { const c = CHL.run; c.t = 0; c.msg = ''; matchTime = c.d.time(c.lv); hudShow(c.d.c); hudTxt = ''; c.d.setup && c.d.setup(c); c.act = c.chan = false; document.body.classList.toggle('chAct', !!c.d.hold); const ba = $h('ic_act'); if (ba) ba.innerHTML = c.d.hold ? svg(c.d.hold).replace('<svg', '<svg class="sv" style="width:36px;height:36px;margin:0"') : ''; hudRender(c); },
    playerAdj(inp) { const c = CHL.run, d = c.d; c.act = !!inp.act; c.chan = false; if (!d.zone || !c.act || P.dead || P.hitT > 0 || P.act) return; const z = d.zone(c); if (!z || !inZone(P, z.x, z.r)) return; c.chan = true; inp.l = inp.r = inp.up = inp.upHold = inp.dash = inp.melee = inp.ranged = inp.special = inp.special2 = inp.special3 = inp.beam = inp.grab = inp.laneBack = inp.laneFront = inp.charge = false; },
    tick(dt) { const c = CHL.run; c.t += dt; c.d.tick && c.d.tick(c, dt); hudAt -= dt; if (hudAt <= 0) { hudAt = .07; hudRender(c); } },
    aiAdj(f, inp, dt) { const c = CHL.run; if (c && c.d.ai && !f.dead) c.d.ai(c, f, inp, dt); },
    dmgMul(att, def) { const c = CHL.run; return c && c.d.dmg ? c.d.dmg(c, att, def) || 1 : 1; },
    onHit(att, def, d, bl, amount) { const c = CHL.run; if (c && c.d.hit) c.d.hit(c, att, def, d, bl, amount); },
    timeUp() { const c = CHL.run; if (c.d.timeUp) c.d.timeUp(c); else CHL.finish(P.hp / P.maxhp >= E.hp / E.maxhp, 'TIME UP'); },
    partKo(def) { const c = CHL.run; if (c && c.d.partKo) return c.d.partKo(c, def); return !!(c && c.id === 'dual' && CHL.E2 && ((def === E && !CHL.E2.dead) || (def === CHL.E2 && !E.dead))); },
    tgt() { const c = CHL.run; if (c && c.d.tgt) return c.d.tgt(c); if (!c || c.id !== 'dual' || !CHL.E2) return E; const a = E.dead ? null : E, b = CHL.E2.dead ? null : CHL.E2; if (a && b) return Math.abs(a.x - P.x) <= Math.abs(b.x - P.x) ? a : b; return a || b || E; },
    ffaMid() { const a = [P, E, CHL.E2].filter(f => f && !f.dead); return a.length ? a.reduce((s, f) => s + f.x, 0) / a.length : P.x; },
    camE() { return CHL.run && (CHL.run.id === 'dual' || CHL.run.d.tgt) ? CHL.tgt() : E; },
    updE2(dt) { for (const f of [CHL.E2, CHL.E3]) { if (!f) continue; const o = other(f); if (f.dead || f.hp <= 0) { upd(f, o, {}, dt); continue; } const inp = aiInput(f, o, dt); CHL.aiAdj(f, inp, dt); aiBeamAnswer(f, o); upd(f, o, inp, dt); } },
    sepE2() { const xs = [E, CHL.E2, CHL.E3].filter(Boolean); for (let i = 1; i < xs.length; i++) separate(P, xs[i]); for (let i = 0; i < xs.length; i++) for (let j = i + 1; j < xs.length; j++) { const a = xs[i], b = xs[j]; separate(a, b); if (!a.dead && !b.dead && Math.abs(a.x - b.x) < 170) { const s = sgn(b.x - a.x) || 1; a.x = clamp(a.x - s * 4, WALL_L, WALL_R); b.x = clamp(b.x + s * 4, WALL_L, WALL_R); } } },
    drawBack(g) { const c = CHL.run; if (c.d.back) c.d.back(c, g); }, drawFront(g) { const c = CHL.run; if (c.d.front) c.d.front(c, g); }, drawScreen(g) { const c = CHL.run; if (c.d.screen) c.d.screen(c, g); },
    result, again() { const id = CHL.run.id; restore(); newOpp(); start(id); }, exit() { restore(); showScreen('chPane'); refresh(); }
  };
  const btn = $h('tChal'); if (btn) { btn.insertAdjacentHTML('afterbegin', svg('skull-crossed-bones').replace('<svg', '<svg class="sv"')); btn.onclick = () => { audio(); showScreen('chPane'); refresh(); }; titleSub(); }
  return api;
})());
