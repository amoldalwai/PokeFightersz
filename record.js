'use strict';
// Per-Pok\u00e9mon record ("dossier"): every offline fight with a Pok\u00e9mon is logged (wins, damage, best combo, parries, crits,
// moves used, matchups by type, last 20 fights) and shown in one pane. Opened from the research panel, the result screen and the
// podium button next to each portrait during a fight. Stored in localStorage 'pf_rec'. Icons: game-icons.net (CC BY 3.0) via GI_UI.
const REC = (() => {
  const KEY = 'pf_rec', HMAX = 20, MVMAX = 8;
  let S = {}; try { const r = JSON.parse(localStorage.getItem(KEY) || '{}'); if (r && typeof r === 'object') S = r; } catch (e) { S = {}; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } };
  const $$ = id => document.getElementById(id);
  const gi = n => GI_UI[n] ? `<svg class="rsI" viewBox="0 0 512 512"><path d="${GI_UI[n]}"/></svg>` : '';
  const dx = id => POKEDEX[id - 1], hex = t => TYPE_HEX[t] || '#888';
  const blank = () => ({ f: 0, w: 0, dl: 0, tk: 0, bc: 0, pr: 0, cr: 0, pf: 0, ft: 0, st: 0, bs: 0, rs: 0, mv: {}, vs: {}, h: [] });
  const fmtT = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
  const allTypes = () => [...new Set([...Object.keys(TYPE_HEX), ...POKEDEX.flatMap(p => p.types)])];

  // ---- logging one finished offline fight; returns the new personal bests for the result screen
  // o = { you, foe, win, dealt, taken, combo, parry, crit, t, mv: {label: count}, diff }
  function add(o) {
    const r = S[o.you] || (S[o.you] = blank()), news = [];
    const first = !r.f, ratio = o.dealt / Math.max(1, o.taken);
    r.f++; r.dl += Math.round(o.dealt); r.tk += Math.round(o.taken); r.pr += o.parry || 0; r.cr += o.crit || 0; r.rs += Math.min(99, ratio);
    if (o.combo > r.bc) { if (r.f > 1 && o.combo >= 3) news.push(['punch', 'NEW BEST COMBO ' + o.combo]); r.bc = o.combo; }
    if (o.win) {
      r.w++; r.st++;
      if (r.st > r.bs) { if (r.st >= 3 && r.bs >= 2) news.push(['flame', 'BEST STREAK ' + r.st]); r.bs = r.st; }
      const t = Math.round(o.t);
      if (!r.ft || t < r.ft) { if (r.ft && r.w > 2) news.push(['stopwatch', 'FASTEST WIN ' + fmtT(t)]); r.ft = t; }
      if (o.taken < 1) { r.pf++; news.push(['laurels-trophy', 'FLAWLESS WIN']); }
      if (r.w === 1) news.push(['trophy', 'FIRST WIN']); else if ([10, 25, 50, 100, 250].includes(r.w)) news.push(['trophy', r.w + ' WINS']);
    } else r.st = 0;
    for (const [k, n] of Object.entries(o.mv || {})) r.mv[k] = (r.mv[k] || 0) + n;
    const keep = Object.entries(r.mv).sort((a, b) => b[1] - a[1]).slice(0, MVMAX); r.mv = Object.fromEntries(keep);
    for (const ty of new Set(dx(o.foe).types)) { const v = r.vs[ty] || (r.vs[ty] = [0, 0]); v[o.win ? 0 : 1]++; }
    r.h.unshift([o.foe, o.win ? 1 : 0, Math.round(Math.min(99, ratio) * 10), Math.round(o.t), o.combo || 0, String(o.diff || 'n')[0]]); if (r.h.length > HMAX) r.h.length = HMAX;
    save(); if (first) news.unshift(['id-card', 'RECORD STARTED']);
    return news;
  }
  const get = id => S[id] || null;
  const wipe = () => { S = {}; save(); };

  // ---- result screen: one line under the mastery chip, tap it to open the whole record
  function line(id, news) {
    const r = S[id]; if (!r) return '';
    return `<div class="rcRes" data-id="${id}"><b>${gi('podium')}</b><div><i>${r.w}W \u2013 ${r.f - r.w}L \u00b7 ${pct(r.w, r.f)}% \u00b7 ${r.st >= 2 ? r.st + ' WIN STREAK' : 'TAP FOR FULL RECORD'}</i>${news && news.length ? `<span>${news.map(n => `<u>${gi(n[0])}${n[1]}</u>`).join('')}</span>` : ''}</div></div>`;
  }
  // small chip for picker tiles
  const chipOf = id => { const r = S[id]; return r && r.f ? `<span class="rcChip" title="Your record with this Pok\u00e9mon">${r.w}-${r.f - r.w}</span>` : ''; };

  // ---- the pane
  let cur = 1, tab = 'ov', fromB = false;
  const TABS = [['ov', 'OVERVIEW', 'id-card'], ['mv', 'MOVES', 'bolt-spell-cast'], ['vs', 'MATCHUPS', 'target-arrows'], ['hi', 'HISTORY', 'scroll-unfurled']];
  const tile = (ic, v, l, c) => `<div class="rcT ${c || ''}"><div>${gi(ic)}</div><b>${v}</b><small>${l}</small></div>`;
  function insights(r, p) {
    const out = [], nmx = n => nm(n);
    const vs = Object.entries(r.vs).filter(([, v]) => v[0] + v[1] >= 2).map(([t, v]) => [t, v[0] / (v[0] + v[1]), v[0] + v[1]]);
    if (vs.length >= 2) {
      vs.sort((a, b) => b[1] - a[1] || b[2] - a[2]); const b = vs[0], w = vs[vs.length - 1];
      if (b[1] > .5) out.push(['good', `Strong against <b>${b[0].toUpperCase()}</b> opponents: ${Math.round(b[1] * 100)}% wins in ${b[2]} fights.`]);
      if (w[1] < .5 && w[0] !== b[0]) out.push(['bad', `Struggles against <b>${w[0].toUpperCase()}</b> opponents: ${Math.round(w[1] * 100)}% wins in ${w[2]} fights.`]);
    }
    const mv = Object.entries(r.mv).sort((a, b) => b[1] - a[1]), tot = mv.reduce((a, b) => a + b[1], 0);
    if (mv.length) out.push(['info', `Favourite move: <b>${mv[0][0]}</b>, ${pct(mv[0][1], tot)}% of the moves you used.`]);
    if (r.f >= 3) out.push(['info', `Averages <b>${(r.rs / r.f).toFixed(1)}\u00d7</b> damage ratio and <b>${(r.pr / r.f).toFixed(1)}</b> parries per fight.`]);
    return out.slice(0, 3);
  }
  function body(r, p) {
    if (tab === 'ov') {
      const ins = insights(r, p);
      return `<div class="rcTiles">${tile('crossed-swords', r.f, 'FIGHTS')}${tile('trophy', pct(r.w, r.f) + '%', 'WIN RATE', 'g')}${tile('flame', r.bs, 'BEST STREAK', 'o')}${tile('punch', r.bc, 'BEST COMBO', 'o')}${tile('shield-reflect', r.pr, 'PARRIES', 'c')}${tile('bullseye', r.cr, 'CRITICAL HITS', 'y')}${tile('stopwatch', r.ft ? fmtT(r.ft) : '\u2013', 'FASTEST WIN')}${tile('laurels-trophy', r.pf, 'FLAWLESS WINS', 'y')}</div>`
        + `<div class="rcIns">${ins.length ? ins.map(i => `<div class="${i[0]}">${i[1]}</div>`).join('') : '<div class="info">Fight a few more times and insights about matchups and favourite moves show up here.</div>'}</div>`
        + `<div class="rcSub">DAMAGE: <b>${r.dl.toLocaleString()}</b> dealt \u00b7 <b>${r.tk.toLocaleString()}</b> taken over ${r.f} fight${r.f === 1 ? '' : 's'}</div>`;
    }
    if (tab === 'mv') {
      const mv = Object.entries(r.mv).sort((a, b) => b[1] - a[1]), tot = mv.reduce((a, b) => a + b[1], 0), top = mv.length ? mv[0][1] : 1;
      return `<div class="rcBars">${mv.length ? mv.map(([k, n], i) => `<div class="rcB"><span>${k}</span><div><i style="width:${Math.max(4, n / top * 100)}%;--c:${hex(p.types[0])}"></i></div><em>${pct(n, tot)}%</em><small>${n}</small></div>`).join('') : '<div class="rcEmpty">No moves counted yet.</div>'}</div><div class="rcSub">Your most used moves with ${nm(p.name)}, across all recorded fights.</div>`;
    }
    if (tab === 'vs') {
      return `<div class="rcGrid">${allTypes().map(t => { const v = r.vs[t], n = v ? v[0] + v[1] : 0, w = n ? v[0] / n : 0; return `<div class="rcM${n ? '' : ' no'}" style="--c:${hex(t)};--w:${Math.round(w * 100)}"><b>${t.toUpperCase()}</b><span>${n ? v[0] + '-' + v[1] : '\u2013'}</span><i style="width:${n ? Math.round(w * 100) : 0}%"></i></div>`; }).join('')}</div><div class="rcSub">Wins and losses against each opponent type. A dual-type opponent counts for both of its types.</div>`;
    }
    const h = r.h, mx = 40;
    const spark = h.length > 1 ? `<div class="rcSpark" title="Damage ratio, oldest to newest">${h.slice().reverse().map(x => `<i class="${x[1] ? 'w' : 'l'}" style="height:${Math.max(8, Math.min(100, x[2] / mx * 100))}%"></i>`).join('')}</div>` : '';
    return spark + `<div class="rcHist">${h.map(x => { const f = dx(x[0]); return `<div class="${x[1] ? 'w' : 'l'}"><img src="${stillUrl(f)}" alt=""><b>${nm(f.name)}</b><span>${x[1] ? 'WIN' : 'LOSS'}</span><em>${(x[2] / 10).toFixed(1)}\u00d7</em><small>${fmtT(x[3])} \u00b7 combo ${x[4]} \u00b7 ${{ e: 'easy', n: 'normal', h: 'hard' }[x[5]] || x[5]}</small></div>`; }).join('')}</div>`;
  }
  function render() {
    const p = dx(cur), r = S[cur], c = hex(p.types[0]), B = $$('rcBoard');
    const ids = Object.keys(S).map(Number).filter(i => S[i].f).sort((a, b) => S[b].f - S[a].f).slice(0, 7); if (!ids.includes(cur)) ids.unshift(cur); ids.length = Math.min(ids.length, 7);
    const mr = typeof PROG !== 'undefined' ? PROG.mini(cur, true) : '';
    const left = `<div class="rcL" style="--c:${c}"><div class="rcSp"><img src="${stillUrl(p)}" alt=""></div><h2>${nm(p.name)}</h2><div>${p.types.map(x => `<span class="rsTag" style="background:${hex(x)}">${x}</span>`).join('')}</div>`
      + (r ? `<div class="rcWL"><b class="g">${r.w}</b><small>W</small><b class="r">${r.f - r.w}</b><small>L</small></div><div class="rcRate"><i style="width:${pct(r.w, r.f)}%"></i></div><div class="rcRt">${pct(r.w, r.f)}% WIN RATE</div>` : '') + `<div class="rcMs">${mr}</div>`
      + (r && r.st >= 2 ? `<div class="rcStreak">${gi('flame')}${r.st} WIN STREAK</div>` : '') + `</div>`;
    const tabs = `<div class="rcTabs">${TABS.map(t => `<div class="rcTab${t[0] === tab ? ' sel' : ''}" data-t="${t[0]}">${gi(t[2])}${t[1]}</div>`).join('')}</div>`;
    const right = `<div class="rcR" style="--c:${c}">${r ? tabs + `<div class="rcBody">${body(r, p)}</div>` : `<div class="rcNone">${gi('scroll-unfurled')}<b>NO FIGHTS RECORDED YET</b><small>Every offline fight with ${nm(p.name)} is recorded here, win or lose: wins, best combo, parries, favourite moves and how it does against each type.<br>Practice, trials, demos and online matches are not counted.</small></div>`}</div>`;
    B.innerHTML = `<div id="rcHdr"><button class="rsBack" id="rcBack">&larr; BACK</button><h1>${gi('podium')}RECORD<small>Your fights with this Pok\u00e9mon</small></h1><div class="rsSp"></div><div class="rcThs">${ids.map(i => `<div class="rcTh${i === cur ? ' sel' : ''}" data-id="${i}" style="--c:${hex(dx(i).types[0])}" title="${nm(dx(i).name)}"><img src="${stillUrl(dx(i))}" alt=""></div>`).join('')}</div></div><div id="rcMain">${left}${right}</div>`;
  }
  function open(id, battle) { cur = id; tab = 'ov'; fromB = !!battle; render(); $$('recPane').classList.add('on'); }
  function close() { $$('recPane').classList.remove('on'); if (fromB) { fromB = false; if (typeof state !== 'undefined' && state === 'pause' && typeof togglePause === 'function') togglePause(); } }
  const isOpen = () => $$('recPane').classList.contains('on');
  function init() {
    const P = $$('recPane'); if (!P) return;
    P.onclick = e => {
      if (e.target.closest('#rcBack')) { close(); return; }
      const t = e.target.closest('.rcTab'); if (t) { tab = t.dataset.t; render(); return; }
      const h = e.target.closest('.rcTh'); if (h) { cur = +h.dataset.id; render(); }
    };
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && isOpen()) { e.stopPropagation(); e.preventDefault(); close(); } }, true);
    document.addEventListener('click', e => { const r = e.target.closest('.rcRes'); if (r) open(+r.dataset.id); });
  }
  return { add, get, wipe, line, chipOf, open, close, isOpen, init, _get: () => S, _set: v => { S = v; save(); } };
})();
