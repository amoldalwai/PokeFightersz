'use strict';
// Pokémon research: every offline single-player battle pays points (win or lose) and mastery for the fighter used.
// Points buy fighters along each type's tree, but a stronger fighter also needs mastery, an evolution trial and, higher up, cup badges.
// Progress is one short JSON value in localStorage ('pf_prog'). It survives app updates; only uninstalling (or clearing app data) removes it.
// Online battles never look at it: everyone has every Pokémon there.
const PROG = (() => {
  const KEY = 'pf_prog', N = 493, COST = [0, 150, 350, 700, 1200, 2500], ROM = ['', 'I', 'II', 'III', 'IV', 'V'], LEGMIN = 12, OFFER = [1, 4, 7, 172, 74, 92];
  const NW = 120, NH = 148, CWID = 158, RH = 164, PADX = 16, PADY = 14;
  const DIFFM = { Easy: .75, Normal: 1, Hard: 1.5 };
  const MLV = [0, 6, 24, 60, 120], MNAME = ['', 'ROOKIE', 'ADEPT', 'EXPERT', 'MASTER'], TRK = [0, 30, 90, 200], RICON = ['medal', 'rank-1', 'rank-2', 'rank-3', 'laurels-trophy'];
  const TRIAL_FEE = 25, TRIAL_SECS = 45, DAY_FULL = 10;
  const fresh = () => ({ p: 0, b: 0, own: new Uint8Array(N + 1), ua: 0, streak: 0, st: 0, d: '', m: '', rc: 0, mv: {}, ms: {}, tr: {}, dd: '', dn: 0, ab: {} });
  let S = fresh(), type = 'water', sel = 0, picks = new Set(), toastT = 0, trial = null;
  const $$ = id => document.getElementById(id);
  const dx = id => POKEDEX[id - 1], prim = id => dx(id).types[0], bst = id => { const p = dx(id); return p.hp + p.atk + p.def + p.spa + p.spd + p.spe; };
  const tier = id => TREE[id][0], par = id => TREE[id][1];
  const hex = t => TYPE_HEX[t] || '#888';
  const gi = n => GI_UI[n] ? `<svg class="rsI" viewBox="0 0 512 512"><path d="${GI_UI[n]}"/></svg>` : '';
  // ---- saving: points, battles, a bit map of the fighters, and a few small counters
  const pack = own => { const a = new Uint8Array((N + 7) >> 3); for (let i = 1; i <= N; i++) if (own[i]) a[(i - 1) >> 3] |= 1 << ((i - 1) & 7); let s = ''; for (const x of a) s += String.fromCharCode(x); return btoa(s); };
  const unpack = b64 => { const s = atob(b64), own = new Uint8Array(N + 1); if (s.length < 49) throw 0; for (let i = 1; i <= N; i++) if (s.charCodeAt((i - 1) >> 3) & (1 << ((i - 1) & 7))) own[i] = 1; return own; };
  // moves bought beyond a Pokémon's first four: "pokedexNo:id.id;..." where an id is the position of the move name in MOVE_IDS (data/moveids.js)
  const mvEnc = () => Object.entries(S.mv).filter(([, a]) => a.length).map(([p, a]) => p + ':' + a.join('.')).join(';');
  const mvDec = s => { const o = {}; if (typeof s !== 'string') return o; for (const part of s.split(';')) { const [p, ids] = part.split(':'), pn = +p; if (!(pn >= 1 && pn <= N) || !ids) continue; const a = ids.split('.').map(Number).filter(x => Number.isInteger(x) && x >= 0 && x < MOVE_IDS.length); if (a.length) o[pn] = [...new Set(a)]; } return o; };
  // mastery points per fighter "pokedexNo:points;..." and the fighters whose trial was passed "no.no"
  const msEnc = () => Object.entries(S.ms).filter(([, v]) => v > 0).map(([p, v]) => p + ':' + v).join(';');
  const msDec = s => { const o = {}; if (typeof s !== 'string') return o; for (const part of s.split(';')) { const [p, v] = part.split(':'), pn = +p, vn = +v; if (pn >= 1 && pn <= N && vn > 0 && isFinite(vn)) o[pn] = Math.min(vn | 0, 99999); } return o; };
  const trEnc = () => Object.keys(S.tr).join('.');
  const trDec = s => { const o = {}; if (typeof s === 'string') for (const x of s.split('.')) { const n = +x; if (n >= 1 && n <= N) o[n] = 1; } return o; };
  // abilities bought with points "slug.slug": one purchase works for every Pokémon
  const abEnc = () => Object.keys(S.ab).join('.');
  const abDec = s => { const o = {}; if (typeof s === 'string') for (const x of s.split('.')) if (/^[a-z]{2,24}(-[a-z]{2,24}){0,2}$/.test(x)) o[x] = 1; return o; };
  const enc = () => JSON.stringify({ v: 1, p: S.p, b: S.b, u: pack(S.own), a: S.ua, s: S.streak, t: S.st, d: S.d, m: S.m, r: S.rc, k: mvEnc(), M: msEnc(), T: trEnc(), D: S.dd, Y: S.dn, A: abEnc() });
  function dec(txt) {
    const r = JSON.parse(txt); if (!r || r.v !== 1 || typeof r.p !== 'number' || typeof r.u !== 'string' || !isFinite(r.p)) throw 0;
    return { p: Math.max(0, Math.min(1e9, r.p | 0)), b: Math.max(0, r.b | 0), own: unpack(r.u), ua: r.a ? 1 : 0, streak: Math.max(0, r.s | 0), st: r.t ? 1 : 0, d: typeof r.d === 'string' ? r.d.slice(0, 10) : '', m: typeof r.m === 'string' ? r.m.slice(0, 12) : '', rc: Math.max(0, r.r | 0), mv: mvDec(r.k), ms: msDec(r.M), tr: trDec(r.T), dd: typeof r.D === 'string' ? r.D.slice(0, 10) : '', dn: Math.max(0, r.Y | 0), ab: abDec(r.A) };
  }
  const save = () => { try { localStorage.setItem(KEY, enc()); } catch (e) { } };
  try { const raw = localStorage.getItem(KEY); if (raw) S = dec(raw); } catch (e) { S = fresh(); }
  const count = () => { let n = 0; for (let i = 1; i <= N; i++) n += S.own[i]; return n; };
  const owns = id => !!S.ua || S.own[id] === 1;
  const firstOwned = () => { for (let i = 1; i <= N; i++) if (S.own[i]) return i; return 0; };
  // ---- mastery: points earned by fighting with a Pokémon, four ranks. Type mastery adds up every fighter of one main type.
  const mpts = id => S.ms[id] || 0;
  const mLv = id => { const m = mpts(id); let l = 0; for (let i = 1; i < 5; i++) if (m >= MLV[i]) l = i; return l; };
  const typePts = t => { let n = 0; for (const id in S.ms) if (prim(+id) === t) n += S.ms[id]; return n; };
  const typeRank = t => { const n = typePts(t); let r = 0; for (let i = 1; i < 4; i++) if (n >= TRK[i]) r = i; return r; };
  const needLv = t => t <= 2 ? 1 : t === 3 ? 2 : 3, needRank = t => t <= 2 ? 1 : t === 3 ? 2 : 3;
  const medal = lv => `<span class="rsMedal l${lv}">${gi(RICON[lv])}</span>`;
  const pipsOf = lv => `<span class="rsPips l${lv}">${[1, 2, 3, 4].map(k => `<i class="${k <= lv ? 'on' : ''}"></i>`).join('')}</span>`;
  const mini = (id, txt) => { const lv = mLv(id); return `<span class="mst l${lv}" title="${MNAME[lv] || 'UNRANKED'} \u00b7 ${mpts(id)} mastery points"><b>${gi(RICON[lv])}</b>${txt ? `<em>${MNAME[lv] || 'NEW'}</em>` : pipsOf(lv)}</span>`; };
  // cup badges live in game.js (badges.cup); a type without a cup counts as won
  const cupOfType = t => CUPS.find(c => c.type === t);
  const hasBadge = t => { const c = cupOfType(t); return !c || !!badges.cup[c.id]; };
  const badgeCount = () => CUPS.filter(c => c.type && badges.cup[c.id]).length;
  const cost = id => Math.round(COST[tier(id)] * (1 + Math.min(.5, .02 * count())) / 5) * 5; // every Pokémon you own makes the next one 2% dearer, up to +50%
  // what a fighter needs besides points: tier II to V need mastery of the earlier stage (or type mastery without one), a trial, and from tier IV a cup badge
  function reqs(id) {
    const t = tier(id), ty = prim(id), p = par(id), out = [];
    if (t < 2) return out;
    if (p) out.push({ k: 'mastery', ok: owns(p) && mLv(p) >= needLv(t), p, l: needLv(t) }); else out.push({ k: 'type', ok: typeRank(ty) >= needRank(t), ty, r: needRank(t) });
    if (t >= 4) out.push({ k: 'badge', ok: hasBadge(ty), ty });
    if (!p && t === 5) { out.push({ k: 'owned', ok: count() >= LEGMIN }); out.push({ k: 'badges3', ok: badgeCount() >= 3 }); }
    out.push({ k: 'trial', ok: !!S.tr[id], p });
    return out;
  }
  // owned / trial (everything but the trial is met) / avail / avail poor / locked
  function status(id) {
    if (owns(id)) return 'owned';
    const p = par(id); if (p && !owns(p)) return 'locked';
    const rs = reqs(id); if (!rs.filter(r => r.k !== 'trial').every(r => r.ok)) return 'locked';
    if (rs.some(r => r.k === 'trial' && !r.ok)) return 'trial';
    return S.p >= cost(id) ? 'avail' : 'avail poor';
  }
  // ---- the tree layout of one type: one link per fighter (its earlier evolution), rows lined up with the parent so lines stay straight
  const TC = {};
  function build(t) {
    if (TC[t]) return TC[t];
    const L = []; for (let i = 1; i <= N; i++) if (prim(i) === t) L.push(i); L.sort((a, b) => bst(a) - bst(b) || a - b);
    const inL = new Set(L), pr = {}, kids = {}, tiers = [...new Set(L.map(tier))].sort((a, b) => a - b);
    for (const id of L) { const q = par(id); if (q && inL.has(q)) { pr[id] = q; (kids[q] = kids[q] || []).push(id); } }
    let row = 0; const rowOf = {};
    const place = id => { const k = (kids[id] || []).sort((a, b) => bst(a) - bst(b)); if (!k.length) { rowOf[id] = row++; return; } k.forEach(place); rowOf[id] = rowOf[k[0]]; };
    for (const id of L.filter(id => !pr[id])) { place(id); row += .3; }
    return TC[t] = { L, tiers, par: pr, rowOf, rows: row };
  }
  let TY = null; const types = () => TY || (TY = [...new Set(POKEDEX.map(p => p.types[0]))].sort((a, b) => Object.keys(TYPE_HEX).indexOf(a) - Object.keys(TYPE_HEX).indexOf(b))); // lazy: TYPE_HEX lives in game.js, which loads after this file
  function cheapest() { // the nearest goal: the cheapest fighter that can be unlocked right now
    let best = 0, bc = 1e9; for (const t of types()) for (const id of build(t).L) { if (status(id).startsWith('avail')) { const c = cost(id); if (c < bc) { bc = c; best = id; } } }
    return best ? { id: best, cost: bc } : null;
  }
  const fmt = n => n >= 1e7 ? Math.floor(n / 1e6) + 'M' : n >= 1e4 ? Math.floor(n / 1e3) + 'K' : String(n);
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  // ---- points and mastery for a finished offline fight (the caller skips practice, the lab, watching, trials and online)
  function award(o) {
    S.b++; S.streak = o.win ? S.streak + 1 : 0;
    const key = o.you + '-' + o.foe; if (S.m === key) S.rc++; else { S.m = key; S.rc = 0; }
    const parts = []; let sub = o.win ? 100 : 40, mult = 1;
    if (o.t < 8) { save(); return { pts: 0, parts: ['TOO SHORT TO COUNT'], goal: goal(), m: null }; }
    parts.push((o.win ? 'WIN ' : 'LOSS ') + sub);
    if (o.win) {
      const st = Math.min(50, (S.streak - 1) * 10); if (st) { sub += st; parts.push('STREAK +' + st); }
      if (o.taken < 1) { sub += 25; parts.push('FLAWLESS +25'); }
      if (o.t / Math.max(1, o.rounds) <= 20) { sub += 15; parts.push('QUICK KO +15'); }
    }
    const dm = DIFFM[o.diff] || 1; if (dm !== 1) { mult *= dm; parts.push(o.diff.toUpperCase() + ' \u00d7' + dm); }
    if (o.bo > 1) { mult *= 1.25; parts.push('BEST OF ' + o.bo + ' \u00d71.25'); }
    const rf = Math.max(.4, 1 - .2 * S.rc); if (rf < 1) { mult *= rf; parts.push('SAME MATCHUP \u00d7' + rf.toFixed(1)); }
    if (o.win && S.d !== today()) { S.d = today(); mult *= 2; parts.push('FIRST WIN TODAY \u00d72'); }
    const td = today(); if (S.dd !== td) { S.dd = td; S.dn = 0; } S.dn++; if (S.dn > DAY_FULL) { mult *= .5; parts.push('OVER ' + DAY_FULL + ' FIGHTS TODAY \u00d70.5'); }
    const pts = Math.round(sub * mult); S.p += pts;
    const add = o.win ? ({ Hard: 4, Normal: 3, Easy: 2 }[o.diff] || 3) : 1, before = mLv(o.you), op = mpts(o.you), ty = prim(o.you), tb = typeRank(ty), tp0 = typePts(ty); S.ms[o.you] = mpts(o.you) + add; const lv = mLv(o.you), ta = typeRank(ty);
    const m = { id: o.you, add, lv, up: lv > before, from: op, pts: mpts(o.you), base: MLV[lv], next: lv >= 4 ? 0 : MLV[lv + 1], ty: { t: ty, lv: ta, up: ta > tb, from: tp0, to: typePts(ty) } };
    save(); paint();
    return { pts, parts, goal: goal(), m };
  }
  const chip = m => { const pc = m.next ? Math.round((m.pts - m.base) / (m.next - m.base) * 100) : 100; return `<div class="gm${m.up ? ' up' : ''}">${medal(m.lv)}<div><b>${nm(dx(m.id).name).toUpperCase()} MASTERY +${m.add}</b><small>${m.up ? 'RANK UP! ' : ''}${MNAME[m.lv] || 'UNRANKED'}${m.next ? ' \u00b7 ' + m.pts + '/' + m.next : ' \u00b7 MAX'}</small><span class="gbar"><u style="width:${pc}%"></u></span></div></div>`; };
  function goal() { const c = cheapest(); return c ? { name: nm(dx(c.id).name), cost: c.cost, have: S.p } : null; }
  function add(n) { S.p += Math.max(0, n | 0); save(); paint(); }
  function grant(id) { if (owns(id)) return false; S.own[id] = 1; save(); paint(); return true; } // a fighter won outside the research tree (caught in the open world)
  // ---- buying
  function buy(id) {
    const c = cost(id); if (owns(id) || S.p < c || status(id) !== 'avail') return;
    S.p -= c; S.own[id] = 1;
    let msg = 'UNLOCKED ' + nm(dx(id).name).toUpperCase(), bonus = 0; const T = build(prim(id)), same = T.L.filter(x => tier(x) === tier(id));
    if (same.every(x => S.own[x])) { const b = Math.round(c / 2); bonus = b; S.p += b; msg += '  \u00b7  TIER ' + ROM[tier(id)] + ' CLEARED +' + b; }
    save(); paint(); toast(msg, ''); render();
    if (typeof RU !== 'undefined') RU.show([{ k: 'unlock', id, tier: tier(id), bonus }]);
  }
  function toast(t, cl) { const e = $$('rsToast'); e.textContent = t; e.className = 'show ' + cl; clearTimeout(toastT); toastT = setTimeout(() => { e.className = cl; }, 2200); }
  // ---- moves: the first FREE_MOVES of a Pokémon's list are free, the rest are bought; the price follows the move's stamina cost (its strength). Signature moves also need ADEPT mastery.
  const FREE_MOVES = 4; let midx = null;
  const moveId = name => { if (!midx) { midx = {}; MOVE_IDS.forEach((n, i) => { midx[n] = i; }); } return midx[name]; };
  const hasMove = (pid, name) => { if (S.ua) return true; const id = moveId(name); return id === undefined || (S.mv[pid] || []).includes(id); };
  const moveCost = sta => Math.round((20 + 3.2 * (sta - 20)) / 5) * 5, movePower = sta => sta < 35 ? 1 : sta < 50 ? 2 : sta < 65 ? 3 : sta < 80 ? 4 : 5;
  function buyMove(pid, name, sta, sig) {
    const id = moveId(name), c = moveCost(sta); if (id === undefined || hasMove(pid, name) || S.p < c || (sig && mLv(pid) < 2)) return false;
    S.p -= c; (S.mv[pid] = S.mv[pid] || []).push(id); save(); paint(); return true;
  }
  const hasAb = slug => !!S.ua || !!S.ab[slug];
  function buyAb(slug, cost, pid, needAdept) {
    if (hasAb(slug) || S.p < cost || (needAdept && mLv(pid) < 2)) return false;
    S.p -= cost; S.ab[slug] = 1; save(); paint(); return true;
  }
  // ---- evolution trials: your Pokémon fights the one you want, at 75% strength and with a 45 s clock, and you pass by meeting one random goal (a win is not needed)
  const GOALS = [
    { n: 'Survive the clock', d: 'Stay on your feet until the 45 s clock runs out.', ic: 'stopwatch', ok: r => r.alive, hud: r => Math.min(TRIAL_SECS, Math.floor(r.t)) + ' / ' + TRIAL_SECS + ' s' },
    { n: 'Deal 40% damage', d: 'Take 40% of the rival\u2019s health with your attacks.', ic: 'crossed-swords', ok: r => r.dealt >= .4 * r.foeMax, hud: r => Math.min(100, Math.round(r.dealt / r.foeMax * 100)) + ' / 40%' },
    { n: 'Cast 4 specials', d: 'Use your specials four times during the fight.', ic: 'bolt-spell-cast', ok: r => r.mc.special >= 4, hud: r => Math.min(4, r.mc.special) + ' / 4' },
    { n: 'Stay healthy', d: 'Still have at least 50% of your health when the clock ends.', ic: 'checked-shield', ok: r => r.alive && r.hp >= 50, hud: r => 'HP ' + r.hp + '% (keep 50%)' },
    { n: 'Use every move kind', d: 'Use melee, ranged and specials at least twice each.', ic: 'swords-power', ok: r => r.mc.melee >= 2 && r.mc.ranged >= 2 && r.mc.special >= 2, hud: r => 'MELEE ' + Math.min(2, r.mc.melee) + '/2 \u00b7 SHOTS ' + Math.min(2, r.mc.ranged) + '/2 \u00b7 SPECIALS ' + Math.min(2, r.mc.special) + '/2' },
    { n: 'Out-damage it', d: 'Deal more damage than you take before the clock ends.', ic: 'target-arrows', ok: r => r.dealt > r.taken && r.dealt > 0, hud: r => Math.round(r.dealt) + ' dealt vs ' + Math.round(r.taken) + ' taken' },
  ];
  const challenger = id => { const p = par(id); if (p) return owns(p) ? p : 0; let best = 0, bm = -1; for (let i = 1; i <= N; i++) if (S.own[i] && prim(i) === prim(id)) { const m = mpts(i); if (m > bm || (m === bm && bst(i) > bst(best))) { bm = m; best = i; } } return best; };
  function trialOpen(id) {
    const you = challenger(id); if (!you || S.p < TRIAL_FEE) return; trial = { id, you, goal: -1 };
    const p = par(id) ? 'EVOLUTION' : 'PROVING';
    $$('trBox').innerHTML = `<div class="trT">${p} TRIAL</div><div class="trVs"><div class="p"><img src="${stillUrl(dx(you))}" alt=""><small>YOU</small><b>${nm(dx(you).name)}</b></div><div class="x">VS</div><div class="p"><img src="${stillUrl(dx(id))}" alt=""><small>RIVAL AT 75% STRENGTH</small><b>${nm(dx(id).name)}</b></div></div>`
      + `<div class="trInfo">When you start, one goal is picked at random and a ${TRIAL_SECS} s clock begins. You pass by meeting the goal, so you do not have to win.<br>Each attempt costs ${TRIAL_FEE} points (you have ${S.p}).</div>`
      + `<div class="trBtns"><button class="rsAct go" id="trGo">START \u00b7 ${TRIAL_FEE} POINTS</button><button class="rsAct off" id="trNo">CANCEL</button></div>`;
    $$('trialPane').classList.add('on');
    $$('trNo').onclick = () => $$('trialPane').classList.remove('on');
    $$('trGo').onclick = () => {
      if (S.p < TRIAL_FEE) return; S.p -= TRIAL_FEE; save(); paint(); trial.goal = Math.floor(Math.random() * GOALS.length); const g = GOALS[trial.goal];
      $$('trBox').innerHTML = `<div class="trT">YOUR GOAL</div><div class="chal"><div class="ic">${gi(g.ic)}</div><div><b>${g.n}</b><small>${g.d}</small></div></div><div class="trInfo">${TRIAL_SECS} s clock \u00b7 the rival has 75% strength \u00b7 the goal is shown at the top of the fight.</div><div class="trBtns"><button class="rsAct go" id="trFight">FIGHT!</button></div>`;
      $$('trFight').onclick = () => { $$('trialPane').classList.remove('on'); startTrial(trial.id, trial.you, trial.goal); };
    };
  }
  const trialPass = id => { S.tr[id] = 1; save(); };
  const trialEval = (goal, r) => GOALS[goal].ok(r), trialHud = (goal, r) => GOALS[goal].hud(r);
  // ---- the research screen
  function render() {
    $$('rsPts').textContent = S.p.toLocaleString(); $$('rsOwn').textContent = S.ua ? N : count(); $$('rsBadges').innerHTML = gi('trophy') + badgeCount() + ' / ' + CUPS.filter(c => c.type).length;
    $$('rsUa').classList.toggle('on', !!S.ua); const so = $$('optUA'); if (so) so.classList.toggle('on', !!S.ua);
    const tabs = $$('rsTabs'); tabs.innerHTML = types().map(t => { const T = build(t), o = T.L.filter(owns).length, r = typeRank(t); return `<div class="rsTab${t === type ? ' sel' : ''}" data-t="${t}" style="--c:${hex(t)}"><b>${t}</b><span>${o}/${T.L.length}${r ? gi(RICON[r]) : ''}</span></div>`; }).join('');
    const T = build(type), H = Math.max(300, T.rows * RH + PADY * 2), Wd = T.tiers.length * CWID + PADX * 2, cx = ti => PADX + T.tiers.indexOf(ti) * CWID;
    const tree = $$('rsTree'); tree.style.width = Wd + 'px'; tree.style.height = H + 'px';
    const cols = $$('rsCols'); cols.style.width = Wd + 'px'; cols.innerHTML = T.tiers.map(ti => `<div style="left:${cx(ti)}px">TIER ${ROM[ti]}<i>${COST[ti]}</i></div>`).join('');
    const pos = {}; for (const id of T.L) pos[id] = { x: cx(tier(id)), y: PADY + T.rowOf[id] * RH };
    let svg = ''; for (const id in T.par) {
      const a = pos[T.par[id]], b = pos[id], on = owns(T.par[id]), x1 = a.x + NW, y1 = a.y + NH / 2, x2 = b.x, y2 = b.y + NH / 2, xm = x2 - 16;
      svg += `<path d="${y1 === y2 ? `M${x1} ${y1}H${x2}` : `M${x1} ${y1}H${xm}V${y2}H${x2}`}" fill="none" stroke="${on ? hex(type) : '#3a4684'}" stroke-width="${on ? 3 : 2}" stroke-linejoin="round"${on ? '' : ' stroke-dasharray="6 5"'}/>`;
    }
    const nodes = T.L.map(id => {
      const st = status(id), p = dx(id); let foot;
      if (st === 'owned') foot = '\u2713 UNLOCKED';
      else {
        const rs = reqs(id), ok = a => a.every(r => r.ok), t2 = tier(id), ic = r => `<span class="rsRq ${r ? 'ok' : ''}">`;
        const m = rs.filter(r => r.k === 'mastery' || r.k === 'type'), b = rs.filter(r => r.k === 'badge' || r.k === 'badges3' || r.k === 'owned'), t = rs.filter(r => r.k === 'trial');
        foot = (m.length ? ic(ok(m)) + gi(RICON[m[0].k === 'mastery' ? needLv(t2) : needRank(t2)]) + '</span>' : '') + (b.length ? ic(ok(b)) + gi('trophy') + '</span>' : '') + (t.length ? ic(ok(t)) + gi('crossed-swords') + '</span>' : '') + `<span class="rsCoin sm">P</span>${cost(id)}`;
      }
      return `<div class="rsNode ${st}${tier(id) === 5 ? ' leg' : ''}${sel === id ? ' sel' : ''}" data-id="${id}" style="--c:${hex(p.types[0])};left:${pos[id].x}px;top:${pos[id].y}px">${st === 'owned' ? medal(mLv(id)) : ''}<img src="${stillUrl(p)}" alt=""><b>${nm(p.name)}</b><i>TIER ${ROM[tier(id)]} \u00b7 POWER ${bst(id)}</i>${st === 'owned' ? pipsOf(mLv(id)) : ''}<u>${foot}</u></div>`;
    }).join('');
    tree.innerHTML = `<svg id="rsLinks" width="${Wd}" height="${H}">${svg}</svg>` + nodes;
    panel();
  }
  const bar = (pc, lv) => `<div class="rsBar l${lv}"><i style="width:${Math.max(0, Math.min(100, pc))}%"></i></div>`;
  const row = (ic, title, sub, ok, extra = '') => `<div class="rsReq${ok ? ' ok' : ''}"><div class="ic">${gi(ic)}</div><div class="tx"><b>${title}</b><small>${sub}</small>${extra}</div><div class="st">${ok ? '\u2713' : ''}</div></div>`;
  function masteryRow(id) { const lv = mLv(id), pts = mpts(id), nx = lv >= 4 ? 0 : MLV[lv + 1]; return row(RICON[lv], `${nm(dx(id).name)} mastery: ${MNAME[lv] || 'not ranked yet'}`, `${pts} mastery points${nx ? ' \u00b7 next rank at ' + nx : ' \u00b7 top rank'}`, lv > 0, bar(nx ? (pts - MLV[lv]) / (nx - MLV[lv]) * 100 : 100, lv)); }
  function dexBlock(id) { // Pokedex entry (category, size, habitat, ability and the PokeAPI text) from data/dexinfo.js
    const p = dx(id), d = typeof DEXINFO !== 'undefined' && DEXINFO[id]; if (!d) return '';
    const ab = typeof ABIL_OF !== 'undefined' && ABIL_OF[id], f = (k, v) => `<span>${k}<b>${v}</b></span>`;
    return `<div class="rsDex"><div class="rsDh">${gi('scroll-unfurled')}<b>POK\u00c9DEX</b><em>${d[0]} Pok\u00e9mon</em></div><div class="rsDf">${f('HEIGHT', p.h + ' m')}${f('WEIGHT', p.w + ' kg')}${d[1] ? f('HABITAT', nm(d[1])) : ''}${ab ? f('ABILITY', nm(ab)) : ''}</div><p>${d[2]}</p></div>`;
  }
  function feelBlock(id) { // how it fights, from body.js
    if (typeof BODY === 'undefined') return '';
    const n = BODY.notes(dx(id)), li = a => a.map(t => `<li>${t}</li>`).join('');
    return `<div class="rsDex rsFeel"><div class="rsDh">${gi('crossed-swords')}<b>IN BATTLE</b><em>${n.name}</em></div><ul>${li(n.lines)}${n.always ? li([n.always]) : ''}</ul>${GM.body ? '' : '<small>Turn on <b>Use stats to change behaviour</b> (Settings, Gameplay) to fight this way.' + (n.always ? ' The stomp is always on.' : '') + '</small>'}</div>`;
  }
  function panel() {
    const P = $$('rsPanel'), id = sel;
    if (!id || prim(id) !== type) {
      const r = typeRank(type), pts = typePts(type), nx = r >= 3 ? 0 : TRK[r + 1];
      P.innerHTML = `<div class="rsHead"><div class="rsBig" style="--c:${hex(type)}">${medal(r)}</div><div><h2>${type.toUpperCase()} MASTERY</h2><div class="rsNote">${r ? 'RANK ' + r : 'No rank yet'} \u00b7 ${pts} points${nx ? ' \u00b7 next at ' + nx : ' \u00b7 top rank'}</div></div></div>${bar(nx ? (pts - TRK[r]) / (nx - TRK[r]) * 100 : 100, r)}`
        + `<div class="rsNote">Fight with any ${type} Pok\u00e9mon you own to raise this. Tap a Pok\u00e9mon to see what it needs.<br><br><b>Mastery</b> comes from fighting with a Pok\u00e9mon: a win gives 3 (4 on Hard), a loss 1. Its evolution needs it at a rank (Rookie, Adept or Expert), a short trial, and from tier IV a cup badge. Pok\u00e9mon with no earlier evolution need ${type} mastery rank instead. Signature \u2605 moves need Adept.<br><br>Points are earned in every offline fight; after ${DAY_FULL} fights a day they pay half.</div>`;
      return;
    }
    const p = dx(id), st = status(id), t = tier(id), q = par(id), c = cost(id);
    P.style.setProperty('--c', hex(p.types[0]));
    let html = `<div class="rsHead"><div class="rsBig" style="--c:${hex(p.types[0])}"><img src="${stillUrl(p)}" alt=""></div><div><h2>${nm(p.name)}${t === 5 ? ' <span style="color:#ffd34d">\u2605</span>' : ''}</h2><div>${p.types.map(x => `<span class="rsTag" style="background:${hex(x)}">${x}</span>`).join('')}<span class="rsTag" style="background:#2d3978">TIER ${ROM[t]}</span></div><div class="rsChips"><span>HP ${p.hp}</span><span>ATK ${p.atk}</span><span>SPA ${p.spa}</span><span>SPE ${p.spe}</span><span>POWER ${bst(id)}</span>${st === 'owned' ? '' : `<span class="pr">PRICE ${c}</span>`}</div></div></div>`;
    html += feelBlock(id) + dexBlock(id);
    if (st === 'owned') {
      html += masteryRow(id) + `<div class="rsNote">Win with ${nm(p.name)} to raise its mastery. Adept unlocks its signature \u2605 moves, and higher ranks open its evolutions.</div><div id="rsBtn" class="own">\u2713 UNLOCKED</div>`;
      const rc = typeof REC !== 'undefined' && REC.get(id); html += `<div id="rsRec" data-id="${id}">${gi('podium')}<span>VIEW RECORD</span><small>${rc ? rc.w + 'W \u2013 ' + (rc.f - rc.w) + 'L' : 'no fights yet'}</small></div>`;
    } else {
      const rs = reqs(id);
      for (const r of rs) {
        if (r.k === 'mastery') { const pp = mpts(r.p), tg = MLV[r.l]; html += row(RICON[r.l], `${nm(dx(r.p).name)} mastery: ${MNAME[r.l]}`, owns(r.p) ? `${Math.min(pp, tg)} / ${tg} mastery points` : 'Unlock ' + nm(dx(r.p).name) + ' first', r.ok, bar(owns(r.p) ? pp / tg * 100 : 0, r.l)); }
        else if (r.k === 'type') { html += row(RICON[r.r], `${r.ty.toUpperCase()} mastery rank ${r.r}`, `${Math.min(typePts(r.ty), TRK[r.r])} / ${TRK[r.r]} type points \u00b7 fight with any ${r.ty} Pok\u00e9mon`, r.ok, bar(typePts(r.ty) / TRK[r.r] * 100, r.r)); }
        else if (r.k === 'badge') html += row('trophy', `${r.ty.toUpperCase()} cup badge`, 'Win the ' + r.ty + ' tournament cup', r.ok);
        else if (r.k === 'owned') html += row('medal', LEGMIN + ' Pok\u00e9mon owned', count() + ' / ' + LEGMIN, r.ok);
        else if (r.k === 'badges3') html += row('trophy', '3 cup badges', badgeCount() + ' / 3', r.ok);
        else if (r.k === 'trial') html += row('crossed-swords', (q ? 'Evolution' : 'Proving') + ' trial', r.ok ? 'Passed' : `${q ? nm(dx(q).name) : 'Your best ' + prim(id) + ' fighter'} vs ${nm(p.name)}: one random goal, ${TRIAL_FEE} points an attempt`, r.ok);
      }
      if (st === 'avail') html += `<div id="rsBtn" class="go" data-id="${id}">UNLOCK \u00b7 ${c} POINTS</div>`;
      else if (st === 'avail poor') html += `<div id="rsBtn" class="poor">NEED ${c - S.p} MORE POINTS</div>`;
      else if (st === 'trial') html += S.p >= TRIAL_FEE ? `<div id="rsBtn" class="trial" data-id="${id}">TAKE THE ${q ? 'EVOLUTION' : 'PROVING'} TRIAL \u00b7 ${TRIAL_FEE} POINTS</div>` : `<div id="rsBtn" class="poor">NEED ${TRIAL_FEE} POINTS FOR A TRIAL</div>`;
      else { const miss = rs.filter(r => !r.ok && r.k !== 'trial').map(r => ({ mastery: 'MASTERY', type: 'TYPE RANK', badge: 'CUP BADGE', owned: '12 OWNED', badges3: '3 BADGES' }[r.k])); if (q && !owns(q)) miss.unshift('EARLIER STAGE'); html += `<div id="rsBtn" class="lock">\ud83d\udd12 MISSING: ${miss.join(', ') || 'EARLIER STAGE'}</div>`; }
    }
    P.innerHTML = html; P.scrollTop = 0;
  }
  function open() {
    audio(); type = prim(owns(selYou) ? selYou : firstOwned() || selYou); sel = 0;
    showScreen('treePane'); render(); $$('rsTreeWrap').scrollTo(0, 0);
  }
  function openTo(id) { type = prim(id); sel = id; showScreen('treePane'); render(); const n = $$('rsTree').querySelector('.rsNode.sel'); if (n) $$('rsTreeWrap').scrollTo(Math.max(0, n.offsetLeft - 180), Math.max(0, n.offsetTop - 40)); }
  // ---- first launch: pick 1 to 3 starters
  function starters() {
    picks = new Set(); const o = $$('starOffer');
    o.innerHTML = OFFER.map(id => { const p = dx(id); return `<div class="rsOc" data-id="${id}" style="--c:${hex(p.types[0])}"><img src="${stillUrl(p)}" alt=""><b>${nm(p.name)}</b><small>POWER ${bst(id)}</small><span class="tg">${p.types[0]}</span></div>`; }).join('');
    const g = $$('starGo'); g.className = 'off'; g.textContent = 'PICK 1 TO 3'; $$('starPane').classList.add('on');
  }
  function backupMsg(t, ok) { const m = $$('pgMsg'); m.textContent = t; m.style.color = ok ? '#7dff9a' : '#ff8a8a'; }
  function paint() {
    const a = $$('tPts'); if (a) a.textContent = fmt(S.p); const b = $$('tResSub'); if (b) b.textContent = (S.ua ? N : count()) + '/' + N;
    const so = $$('optUA'); if (so) so.classList.toggle('on', !!S.ua); const mp = $$('mpPts'); if (mp) mp.textContent = S.p.toLocaleString();
  }
  function setUA(v) { S.ua = v ? 1 : 0; save(); paint(); if ($$('treePane').classList.contains('on')) render(); if (typeof refreshMenu === 'function') refreshMenu(); }
  function init() {
    $$('rsTabs').onclick = e => { const t = e.target.closest('.rsTab'); if (!t) return; type = t.dataset.t; sel = 0; render(); $$('rsTreeWrap').scrollTo(0, 0); };
    $$('rsTree').onclick = e => { const n = e.target.closest('.rsNode'); if (!n) return; sel = +n.dataset.id; render(); };
    $$('rsPanel').onclick = e => { const rr = e.target.closest('#rsRec'); if (rr) { REC.open(+rr.dataset.id); return; } const g = e.target.closest('#rsBtn.go'); if (g) { buy(+g.dataset.id); return; } const t = e.target.closest('#rsBtn.trial'); if (t) trialOpen(+t.dataset.id); };
    $$('rsBack').onclick = () => { audio(); showScreen('title'); };
    $$('rsUa').onclick = () => setUA(!S.ua); $$('optUA').onclick = () => setUA(!S.ua);
    $$('tRes').onclick = open; $$('tPtsB').onclick = open;
    $$('starOffer').onclick = e => {
      const c = e.target.closest('.rsOc'); if (!c) return; const id = +c.dataset.id;
      if (picks.has(id)) picks.delete(id); else if (picks.size < 3) picks.add(id);
      c.classList.toggle('on', picks.has(id)); const g = $$('starGo'); g.className = picks.size ? '' : 'off'; g.textContent = picks.size ? 'START WITH ' + picks.size : 'PICK 1 TO 3';
    };
    $$('starGo').onclick = () => {
      if (!picks.size) return; for (const id of picks) S.own[id] = 1; S.st = 1; save(); $$('starPane').classList.remove('on'); selYou = [...picks][0]; paint(); refreshMenu();
      setTimeout(() => { try { if (!localStorage.getItem('pf_howto') && screenName === 'title') { localStorage.setItem('pf_howto', '1'); $$('htOffer').classList.add('on'); } } catch (e) { } }, 500);
    };
    // backup: the whole save as one short code
    $$('pgMake').onclick = () => { $$('pgCode').value = 'PF1:' + btoa(enc()); backupMsg('Code created. Copy it and keep it somewhere safe.', true); };
    $$('pgCopy').onclick = () => {
      const t = $$('pgCode'); if (!t.value) $$('pgMake').onclick(); t.focus(); t.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (e) { }
      if (!ok && navigator.clipboard) navigator.clipboard.writeText(t.value).then(() => backupMsg('Copied.', true), () => backupMsg('Select the code and copy it by hand.', false)); else backupMsg(ok ? 'Copied.' : 'Select the code and copy it by hand.', ok);
    };
    $$('pgImp').onclick = () => {
      try { const t = $$('pgTxt').value.trim().replace(/^PF1:/, ''); if (!t) throw 0; const n = dec(atob(t)); S = n; S.st = 1; save(); paint(); if (!owns(selYou)) selYou = firstOwned() || selYou; refreshMenu(); backupMsg(`Restored: ${count()} Pok\u00e9mon, ${S.p} points.`, true); $$('pgTxt').value = ''; }
      catch (e) { backupMsg('That code is not valid. Nothing was changed.', false); }
    };
    let rt = 0; const rb = $$('pgReset');
    rb.onclick = () => {
      if (!rt) { rb.textContent = 'TAP AGAIN: THIS ERASES ALL PROGRESS'; rt = setTimeout(() => { rt = 0; rb.textContent = 'ERASE PROGRESS'; }, 3500); return; }
      clearTimeout(rt); rt = 0; rb.textContent = 'ERASE PROGRESS'; S = fresh(); save(); if (typeof REC !== 'undefined') REC.wipe(); paint(); $$('pgCode').value = ''; backupMsg('Progress erased.', true); starters();
    };
    paint(); if (!S.st && !demoUrl && !q.has('preview') && !q.has('go') && !q.has('howto')) setTimeout(starters, 0);
  }
  return {
    init, owns, firstOwned, award, add, grant, count, paint, open, openTo, setUA, hasMove, buyMove, hasAb, buyAb, moveCost, movePower, FREE_MOVES, needStart: () => !S.st, status,
    mLv, mpts, mini, chip, trialOpen, trialPass, trialEval, trialHud, TRIAL_SECS, TRIAL_FEE, GOALS, goalName: g => GOALS[g].n, typeRank, typePts, MNAME, MLV, TRK, gi,
    get ua() { return !!S.ua; }, get points() { return S.p; },
    // test helpers
    _get: () => S, _set: v => { S = v; save(); paint(); }, _fresh: fresh, _cost: cost, _reqs: reqs,
  };
})();
