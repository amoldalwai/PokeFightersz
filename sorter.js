// Sprite sorter: swipe the extra sprites (and, if you like, the game's own 2D sprites) into categories. Every swipe is saved at once (localStorage pf_xsort) and used in the next fight.
// Rules the game applies (see rolePool in game.js): reject = never used; a sprite with categories is used only for those (any = every attack and hit); a sprite without one stays random, like before.
const SORT = (() => {
  const KEY = 'pf_xsort', $ = id => document.getElementById('sr_' + id), gid = id => document.getElementById(id);
  const CATS = [
    { k: 'strike', n: 'STRIKE', c: '#c8372b', d: 'E', ar: '→' }, { k: 'dash', n: 'DASH', c: '#c9a414', d: 'SE', ar: '↘' }, { k: 'reject', n: 'REJECT', c: '#a8362a', d: 'S', ar: '↓' },
    { k: 'down', n: 'KNOCKDOWN', c: '#9c2f8f', d: 'SW', ar: '↙' }, { k: 'hurt', n: 'HURT', c: '#6a52c4', d: 'W', ar: '←' }, { k: 'stand', n: 'STAND', c: '#3b8a52', d: 'NW', ar: '↖' },
    { k: 'air', n: 'FLY / AIR', c: '#2f86c4', d: 'N', ar: '↑' }, { k: 'cast', n: 'CAST', c: '#d0731a', d: 'NE', ar: '↗' }];
  const EXTRA = [{ k: 'jump', n: 'JUMP', c: '#3fb8a0' }, { k: 'guard', n: 'GUARD', c: '#4a8f9c' }, { k: 'charge', n: 'CHARGE', c: '#d04a8a' }, { k: 'any', n: 'ANY', c: '#6f7ca8' }];
  const WINGS = { k: 'wings', n: 'WINGS OPEN', c: '#e0a02f' }, RANDOM = { k: 'random', n: 'SKIPPED (random)', c: '#8a8fa8' }, ALL = [...CATS, ...EXTRA, WINGS, RANDOM], byK = k => ALL.find(c => c.k === k);
  // the game's own 2D sprites; the key is the sprite id used in the saved data, the game's pose name comes from OWNKEY
  const OWN = [['front', 'assets/front/%.gif', 'game: idle animation'], ['back', 'assets/pose/back/%.gif', 'game: back animation'], ['hg', 'assets/pose/hg/%.png', 'game: stand'], ['hgb', 'assets/pose/hgb/%.png', 'game: back'],
    ['p4', 'assets/pose/p4/%.png', 'game: attack'], ['p3', 'assets/pose/p3/%.png', 'game: hurt'], ['fr', 'assets/pose/fr/%.png', 'game: cast'], ['frb', 'assets/pose/frb/%.png', 'game: back 2'], ['fly', 'assets/pose/fly/%.png', 'game: flying']];
  const OWNKEY = { front: 'front', back: 'back', hg: 'hg', hgb: 'hgb', p4: 'atk', p3: 'hurt', fr: 'fr', frb: 'frb', fly: 'fly' };
  const EXAMPLE = { charizard: { stand: '6 6a 6d 6c 6e 6f 6p 6ah 6ai 6an 6ao 6ap 6aq 6av 6aa 6ab 6ad', cast: '6b 6g 6j 6k 6n 6o 6q 6u 6ae 6ag 6aj 6ac 6am 6ar 6ak', strike: '6h 6i 6t 6v 6w 6x 6af 6as 6aw 6l 6ad',
    hurt: '6s 6m 6l 6r 6y 6z 6ak 6at', down: '6y 6z 6s 6at 6au 6ak', air: '6h 6al 6at 6au 6ak 6ab 6aa 6t', wings: '6h 6al 6at 6au 6t' } };
  let S = { data: {}, own: 0, bak: {}, last: '' }; try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.data) S = Object.assign(S, s); } catch (e) { }
  S.bak = S.bak || {};
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } };
  const tagsOf = (n, k) => (S.data[n] && S.data[n][k]) || [];
  const setTags = (n, k, t) => { S.data[n] = S.data[n] || {}; if (t.length) S.data[n][k] = t; else delete S.data[n][k]; };
  const dexP = () => POKEDEX.filter(p => typeof XS !== 'undefined' && XS[p.id]);
  let cur = null, q = [], undo = [], drag = null, built = false, imgTok = 0;
  const pOf = n => POKEDEX.find(p => p.name === n);
  const isFlyT = p => p.types.includes('flying');
  function list(p) {
    const own = S.own ? OWN.filter(o => (o[0] !== 'fr' && o[0] !== 'frb' || p.id <= 151) && (o[0] !== 'fly' || (typeof FLY_POSE !== 'undefined' && FLY_POSE.has(p.id)))).map(o => 'o:' + o[0]) : [];
    return [...own, ...XS[p.id].map(r => r[0])];
  }
  const url = (p, k) => k.startsWith('o:') ? OWN.find(o => o[0] === k.slice(2))[1].replace('%', p.name) : `assets/xs/${p.name}/${k}.webp`;
  const massOf = (p, k) => { const r = XS[p.id].find(x => x[0] === k); return r ? r[1] : 0; };
  const pending = p => list(p).filter(k => !tagsOf(p.name, k).length);
  const toast = m => { const t = $('toast'); t.textContent = m; t.style.display = 'block'; clearTimeout(toast.t); toast.t = setTimeout(() => t.style.display = 'none', 2400); };

  // ---- markup
  const CSS = `#sr_root{all:initial;position:fixed;inset:0;z-index:9000;display:none;background:#07080f;color:#e8ecf8;font:14px/1.35 Roboto,'Segoe UI',system-ui,sans-serif;justify-content:center;user-select:none;-webkit-user-select:none}
#sr_root.on{display:flex}#sr_root *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
:where(#sr_root button){all:unset;box-sizing:border-box;cursor:pointer;text-align:center}
#sr_phone{width:100%;max-width:430px;height:100%;background:#12141f;display:flex;flex-direction:column;position:relative;overflow:hidden}
.sr-head{display:flex;align-items:center;gap:6px;padding:10px 10px 6px}
.sr-who{flex:1;display:flex;align-items:center;gap:8px;background:#1b1f33;border:1px solid #2c3354;border-radius:12px;padding:6px 10px;cursor:pointer;min-width:0}
.sr-who img{width:34px;height:34px;object-fit:contain;image-rendering:pixelated;flex:none}.sr-who b{text-transform:capitalize;font-size:16px;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sr-who small{display:block;color:#9aa3c4;font-size:11px}
.sr-ib{background:#1b1f33;border:1px solid #2c3354;border-radius:12px;width:38px;height:44px;font-size:17px;line-height:44px;flex:none}.sr-ib.sm{width:32px}
.sr-prog{height:4px;background:#2c3354;margin:0 10px;border-radius:2px}.sr-prog i{display:block;height:100%;background:#3bd470;border-radius:2px;width:0}
.sr-note{margin:6px 10px 0;padding:5px 10px;background:#3a2f10;border:1px solid #c98a14;border-radius:10px;font-size:11px;color:#ffd58a;text-align:center;display:none}
.sr-compass{flex:1;display:grid;grid-template-columns:78px 1fr 78px;grid-template-rows:auto 1fr auto;gap:8px;padding:10px;min-height:0}
.sr-pill{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;background:#1b1f33;border:2px solid #2c3354;border-radius:14px;padding:8px 2px;font-size:11px;font-weight:700;letter-spacing:.03em;min-height:52px}
.sr-pill .ar{font-size:16px;line-height:1}.sr-pill .n,.sr-btn .n{color:#7f89b0;font-weight:600;font-size:10px}.sr-pill.hot,.sr-btn.hot{transform:scale(1.08);background:#2a2f52;border-color:#ffb73a}
#sr_root [data-d=NW]{grid-area:1/1}#sr_root [data-d=N]{grid-area:1/2}#sr_root [data-d=NE]{grid-area:1/3}#sr_root [data-d=W]{grid-area:2/1}#sr_root [data-d=E]{grid-area:2/3}#sr_root [data-d=SW]{grid-area:3/1}#sr_root [data-d=S]{grid-area:3/2}#sr_root [data-d=SE]{grid-area:3/3}
.sr-pill[data-d=W],.sr-pill[data-d=E]{align-self:center;min-height:90px}
#sr_cardwrap{grid-area:2/2;position:relative;display:flex;align-items:center;justify-content:center;min-height:0}
#sr_card{width:100%;max-width:240px;background:#1b2036;border:3px solid #333c66;border-radius:18px;padding:8px;touch-action:none;position:relative;will-change:transform}
#sr_card.fly{transition:transform .2s ease-in,opacity .2s ease-in;opacity:0}#sr_card.back{transition:transform .18s ease-out}#sr_card.enter{animation:sr_enter .18s ease-out}
@keyframes sr_enter{from{transform:scale(.85);opacity:0}to{transform:none;opacity:1}}
#sr_stage{position:relative;height:240px;background:linear-gradient(#242a4a,#151831);border-radius:12px;overflow:hidden}
#sr_ground{position:absolute;left:0;right:0;top:212px;height:1px;background:#ffb73a;opacity:.6}
#sr_ac{position:absolute;left:50%;top:212px;width:0;height:0}#sr_flip{position:absolute;left:0;top:0;width:0;height:0}#sr_spr{position:absolute;image-rendering:pixelated;max-width:none;pointer-events:none}
#sr_big{position:absolute;left:0;right:0;top:90px;text-align:center;font-weight:800;font-size:22px;letter-spacing:.06em;opacity:0;text-shadow:0 2px 6px #000;pointer-events:none}
#sr_meta{text-align:center;font-size:12px;color:#9aa3c4;margin-top:6px;min-height:18px}#sr_meta b{color:#e8ecf8}
#sr_hint{text-align:center;color:#7f89b0;font-size:11px;padding:0 12px 4px}
.sr-bar{display:flex;gap:6px;padding:4px 10px 12px}
.sr-btn{flex:1;min-width:0;background:#1b1f33;border:2px solid #2c3354;border-radius:14px;padding:9px 0;font-size:10px;font-weight:700}.sr-btn.gray{background:#2a2f4a;flex:0 0 52px}
.sr-btn .dot{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:3px}.sr-btn.wide{display:none;flex:none;width:calc(100% - 20px);margin:0 10px 6px;padding:8px 0;font-size:11px}
.sr-sheet{position:absolute;inset:0;background:#0a0b14;z-index:20;display:none;flex-direction:column;padding:14px;overflow:auto}.sr-sheet.on{display:flex}
.sr-sheet h3{margin:0 0 10px;font-size:16px;color:#ffb73a;display:flex;align-items:center}.sr-sheet h3 .sr-ib{margin-left:auto}
.sr-row{display:flex;align-items:center;gap:10px;background:#1b1f33;border:1px solid #2c3354;border-radius:12px;padding:8px 10px;margin-bottom:8px}
.sr-row img{width:40px;height:40px;object-fit:contain;image-rendering:pixelated}.sr-row .grow{flex:1;min-width:0}.sr-row .nm{text-transform:capitalize;font-weight:700}
.sr-bar2{height:5px;background:#2c3354;border-radius:3px;margin-top:4px}.sr-bar2 i{display:block;height:100%;background:#3bd470;border-radius:3px}
.sr-thumbs{display:grid;grid-template-columns:repeat(auto-fill,minmax(72px,1fr));gap:6px}.sr-thumbs div{background:#0b0d1a;border-radius:8px;text-align:center;font-size:10px;color:#7f89b0;padding:2px;cursor:pointer}.sr-thumbs img{width:100%;height:66px;object-fit:contain;image-rendering:pixelated}
.sr-act{display:block;background:#2f7fe0;border-radius:12px;padding:12px;font-weight:700;margin-bottom:8px;width:100%}.sr-act.gray{background:#3a4268}.sr-act.red{background:#a8362a}
.sr-help{color:#9aa3c4;font-size:12px;margin:2px 0 10px}
#sr_q{width:100%;background:#1b1f33;border:1px solid #2c3354;color:#e8ecf8;border-radius:10px;padding:10px;font:inherit;margin-bottom:10px;user-select:text;-webkit-user-select:text}
#sr_toast{position:absolute;bottom:90px;left:50%;transform:translateX(-50%);background:#2f7fe0;padding:8px 14px;border-radius:10px;display:none;z-index:30;font-size:13px;max-width:90%;text-align:center}
#sr_done{display:none;text-align:center;padding:10px}`;
  function build() {
    if (built) return; built = true;
    const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
    const root = document.createElement('div'); root.id = 'sr_root';
    root.innerHTML = `<div id="sr_phone">
  <div class="sr-head"><button class="sr-ib sm" id="sr_prevP">&#9664;</button><div class="sr-who" id="sr_who"><img id="sr_whoImg"><div style="min-width:0"><b id="sr_whoName"></b><small id="sr_whoStat"></small></div></div><button class="sr-ib sm" id="sr_nextP">&#9654;</button><button class="sr-ib" id="sr_menu">&#9776;</button><button class="sr-ib" id="sr_close">&#10005;</button></div>
  <div class="sr-prog"><i id="sr_progI"></i></div><div class="sr-note" id="sr_note"></div>
  <div class="sr-compass">
    <div class="sr-pill" data-d="NW"></div><div class="sr-pill" data-d="N"></div><div class="sr-pill" data-d="NE"></div><div class="sr-pill" data-d="W"></div>
    <div id="sr_cardwrap"><div id="sr_card"><div id="sr_stage"><div id="sr_ground"></div><div id="sr_ac"><div id="sr_flip"><img id="sr_spr"></div></div><div id="sr_big"></div></div><div id="sr_meta"></div></div>
      <div id="sr_done"><h3 style="justify-content:center;margin-bottom:6px">All sorted</h3><div class="sr-help">Nothing left for this Pok&eacute;mon.</div><button class="sr-act" id="sr_next">Next Pok&eacute;mon with sprites left</button></div></div>
    <div class="sr-pill" data-d="E"></div><div class="sr-pill" data-d="SW"></div><div class="sr-pill" data-d="S"></div><div class="sr-pill" data-d="SE"></div>
  </div>
  <div id="sr_hint">Swipe toward a category, or drop the card on a button. SKIP leaves the sprite random.</div>
  <button class="sr-btn wide" id="sr_wing" data-x="wings"></button>
  <div class="sr-bar"><button class="sr-btn gray" id="sr_undo">&#8630;<br>UNDO</button><button class="sr-btn" data-x="jump"></button><button class="sr-btn" data-x="guard"></button><button class="sr-btn" data-x="charge"></button><button class="sr-btn" data-x="any"></button><button class="sr-btn gray" id="sr_skip" data-drop="random">&#8631;<br>SKIP<br><span class="n">random</span></button></div>
  <div class="sr-sheet" id="sr_shPick"><h3>Pok&eacute;mon <button class="sr-ib" id="sr_xp">&#10005;</button></h3><input id="sr_q" placeholder="Search name or number"><div id="sr_pickList"></div></div>
  <div class="sr-sheet" id="sr_shMenu"><h3><span id="sr_menuT">Sprites</span><button class="sr-ib" id="sr_xm">&#10005;</button></h3><div id="sr_menuBody"></div></div>
  <div id="sr_toast"></div></div>`;
    document.body.append(root); wire();
  }

  // ---- ring, buttons, card
  function ring() {
    for (const c of CATS) { const el = document.querySelector(`#sr_root .sr-pill[data-d=${c.d}]`); el.dataset.k = c.k; el.style.borderColor = c.c + '88'; el.innerHTML = `<span class="ar" style="color:${c.c}">${c.ar}</span><span>${c.n}</span><span class="n"></span>`; el.onclick = () => { if (q.length) commit(c.k); }; }
    document.querySelectorAll('#sr_root .sr-btn[data-x]').forEach(b => { const c = byK(b.dataset.x); b.innerHTML = `<span class="dot" style="background:${c.c}"></span>${c.n}<br><span class="n"></span>`; b.onclick = () => { if (q.length) commit(c.k); }; });
  }
  function counts() {
    const n = {}, p = pOf(cur); for (const k of list(p)) for (const t of tagsOf(cur, k)) n[t] = (n[t] || 0) + 1;
    document.querySelectorAll('#sr_root .sr-pill[data-k]').forEach(e => e.querySelector('.n').textContent = n[e.dataset.k] || 0);
    document.querySelectorAll('#sr_root .sr-btn[data-x]').forEach(e => e.querySelector('.n').textContent = n[e.dataset.x] || 0);
  }
  function measure(im) { // visible box and pixel count of a game sprite (needs readable pixels; falls back to the whole image)
    try { const c = document.createElement('canvas'), w = c.width = im.naturalWidth, h = c.height = im.naturalHeight, g = c.getContext('2d'); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, w, h).data; let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1, m = 0;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 40) { m++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      if (x1 >= 0) return { x: x0, y: y0, bw: x1 - x0 + 1, bh: y1 - y0 + 1, m }; } catch (e) { }
    return { x: 0, y: 0, bw: im.naturalWidth, bh: im.naturalHeight, m: im.naturalWidth * im.naturalHeight * .5 };
  }
  function put(p, k) { // every sprite is drawn with the same visible body size, feet on the line, facing right as in a fight
    const el = $('spr'), tok = ++imgTok, W = $('stage').clientWidth - 12; el.style.opacity = 0;
    el.onload = () => { if (tok !== imgTok) return; const own = k.startsWith('o:'), b = own ? measure(el) : { x: 0, y: 0, bw: el.naturalWidth, bh: el.naturalHeight, m: massOf(p, k) || el.naturalWidth * el.naturalHeight * .5 };
      const kk = Math.min(150 / (1.3 * Math.sqrt(b.m)), W / b.bw, 200 / b.bh), w = el.naturalWidth * kk, h = el.naturalHeight * kk;
      el.style.width = w + 'px'; el.style.height = h + 'px'; el.style.left = -(b.x + b.bw / 2) * kk + 'px'; el.style.top = -(b.y + b.bh) * kk + 'px'; el.style.opacity = 1; };
    el.onerror = () => { if (tok === imgTok && q[0] === k) { q.shift(); show(); } }; // a sprite whose file is gone is skipped
    $('flip').style.transform = 'scaleX(-1)'; el.src = url(p, k);
  }
  function show() {
    const p = pOf(cur), has = q.length > 0, all = list(p), left = q.length, done = all.length - left;
    $('card').style.display = has ? '' : 'none'; $('done').style.display = has ? 'none' : 'block'; $('undo').style.opacity = undo.length ? 1 : .4; $('hint').style.visibility = has ? '' : 'hidden'; $('progI').style.width = (done / Math.max(1, all.length) * 100) + '%';
    $('whoImg').src = `assets/xs/${p.name}/${XS[p.id][0][0]}.webp`; $('whoName').textContent = p.name; $('whoStat').textContent = `#${p.id} \u00b7 ${done} of ${all.length} sorted`;
    $('wing').style.display = isFlyT(p) ? 'block' : 'none'; const nt = $('note'); nt.style.display = S.bak[p.name] !== undefined ? 'block' : 'none'; nt.textContent = 'Restored to default. Menu \u2192 Undo restore brings your sorting back.';
    counts(); if (!has) return; put(p, q[0]);
    const lab = q[0].startsWith('o:') ? OWN.find(o => o[0] === q[0].slice(2))[2] : '#' + q[0]; $('meta').innerHTML = `<b>${lab}</b> \u00b7 ${left} left`;
    const c = $('card'); c.style.transform = ''; c.className = 'enter'; c.style.borderColor = '';
  }
  function commit(k) { if (!q.length) return; const s = q.shift(), prev = tagsOf(cur, s).slice(); undo.push({ p: cur, s, prev }); setTags(cur, s, [k]); delete S.bak[cur]; save(); show(); }
  function undoLast() { const u = undo.pop(); if (!u) return; if (u.p !== cur) cur = u.p; setTags(u.p, u.s, u.prev); q = [u.s, ...q.filter(x => x !== u.s)]; save(); show(); toast('Undone'); }

  // ---- swiping (a pill or lower button under the finger wins; otherwise the direction decides)
  const sectorOf = (dx, dy) => (Math.round(Math.atan2(dy, dx) * 180 / Math.PI / 45) + 8) % 8, TH_SHOW = 36, TH_GO = 90;
  function targetAt(x, y, dx, dy, dist) {
    for (const el of document.elementsFromPoint(x, y)) { const t = el.closest && el.closest('#sr_root [data-k],#sr_root [data-x],#sr_root [data-drop]'); if (t && !$('card').contains(t)) { const c = byK(t.dataset.k || t.dataset.x || t.dataset.drop); if (c) return { cat: c, hit: true }; } }
    return dist > TH_SHOW ? { cat: CATS[sectorOf(dx, dy)], hit: false } : { cat: null, hit: false };
  }
  function setHot(cat) {
    document.querySelectorAll('#sr_root .sr-pill,#sr_root .sr-btn').forEach(e => e.classList.toggle('hot', !!cat && (e.dataset.k || e.dataset.x || e.dataset.drop) === cat.k));
    const l = $('big'), cd = $('card'); if (cat) { l.textContent = (cat.ar || '') + ' ' + cat.n; l.style.color = cat.c; l.style.opacity = 1; cd.style.borderColor = cat.c; } else { l.style.opacity = 0; cd.style.borderColor = ''; }
  }
  function release() {
    if (!drag) return; const d = drag; drag = null; setHot(null); const card = $('card');
    if (d.cat && (d.hit || d.dist > TH_GO)) { const m = d.hit ? 1 : 1000 / Math.max(1, d.dist); card.className = 'fly'; card.style.transform = `translate(${d.dx * m}px,${d.dy * m}px) rotate(${d.dx * .08}deg)`; setTimeout(() => commit(d.cat.k), 190); }
    else { card.className = 'back'; card.style.transform = ''; }
  }

  // ---- Pokémon list, menu, restore, export
  const closeSheets = () => { const o = document.querySelector('#sr_root .sr-sheet.on'); document.querySelectorAll('#sr_root .sr-sheet').forEach(s => s.classList.remove('on')); return !!o; };
  function choose(n) { closeSheets(); cur = n; S.last = n; save(); undo = []; q = pending(pOf(n)); show(); }
  function step(d) { const L = dexP(), i = L.findIndex(p => p.name === cur); choose(L[(i + d + L.length) % L.length].name); }
  function renderPick(f) {
    const l = $('pickList'); l.innerHTML = ''; f = f.trim().toLowerCase();
    for (const p of dexP()) { if (f && !(p.name.includes(f) || String(p.id) === f)) continue; const all = list(p), done = all.filter(k => tagsOf(p.name, k).length).length, r = document.createElement('div'); r.className = 'sr-row';
      r.innerHTML = `<img src="assets/xs/${p.name}/${XS[p.id][0][0]}.webp" loading="lazy"><div class="grow"><span class="nm">${p.name}</span> <small style="color:#7f89b0">#${p.id} \u00b7 ${done}/${all.length}</small><div class="sr-bar2"><i style="width:${done / all.length * 100}%"></i></div></div>`; r.onclick = () => choose(p.name); l.append(r); }
  }
  function act(label, cls, fn) { const b = document.createElement('button'); b.className = 'sr-act ' + cls; b.textContent = label; b.onclick = fn; $('menuBody').append(b); }
  function openMenu(cat) {
    const b = $('menuBody'), p = pOf(cur); b.innerHTML = '';
    if (cat) {
      const c = byK(cat), ids = list(p).filter(k => tagsOf(cur, k).includes(cat)), t = document.createElement('div'); t.className = 'sr-thumbs';
      for (const k of ids) { const d = document.createElement('div'); d.innerHTML = `<img src="${url(p, k)}">${k.startsWith('o:') ? 'game ' + k.slice(2) : '#' + k}`; d.onclick = () => { setTags(cur, k, tagsOf(cur, k).filter(x => x !== cat)); save(); q = pending(p); show(); openMenu(cat); toast('Sent back'); }; t.append(d); }
      $('menuT').textContent = c.n + ' (' + ids.length + ')'; const back = document.createElement('button'); back.className = 'sr-act gray'; back.textContent = '\u25C0 Back: tap a sprite to send it back'; back.onclick = () => openMenu(); b.append(back, t);
    } else {
      $('menuT').textContent = 'Sprites: ' + cur;
      const h = document.createElement('div'); h.className = 'sr-help'; h.innerHTML = 'REJECT = ignored, the game never uses that sprite. A sprite with a category is used only there (ANY = every attack and hit). Skipped or unsorted sprites stay random, as before. Everything is saved as you go.'; b.append(h);
      act(S.own ? '\u2611 Showing the game\u2019s own 2D sprites too (tap to hide)' : '\u2610 Also show the game\u2019s own 2D sprites, with animations (tap)', 'gray', () => { S.own = S.own ? 0 : 1; save(); q = pending(p); show(); openMenu(); });
      for (const c of ALL) { const ids = list(p).filter(k => tagsOf(cur, k).includes(c.k)), r = document.createElement('div'); r.className = 'sr-row'; r.innerHTML = `<span style="width:12px;height:12px;border-radius:50%;background:${c.c};flex:none"></span><div class="grow">${c.n}</div><b>${ids.length}</b>`; r.onclick = () => openMenu(c.k); b.append(r); }
      if (S.bak[cur] !== undefined) act('\u21B6 Undo restore for ' + cur, '', () => { if (S.bak[cur]) S.data[cur] = S.bak[cur]; delete S.bak[cur]; save(); q = pending(p); show(); openMenu(); toast('Your sorting is back'); });
      act('Restore ' + cur + ' to default (all random, as now)', 'gray', () => { S.bak[cur] = S.data[cur] ? JSON.parse(JSON.stringify(S.data[cur])) : null; delete S.data[cur]; save(); undo = []; q = pending(p); show(); closeSheets(); toast('Restored. Menu \u2192 Undo restore reverts it'); });
      if (EXAMPLE[cur]) act('Load my Charizard example (auto-sorted)', 'gray', () => { S.bak[cur] = S.data[cur] ? JSON.parse(JSON.stringify(S.data[cur])) : null; const have = new Set(list(p)); S.data[cur] = {}; for (const [cc, ids] of Object.entries(EXAMPLE[cur])) for (const id of ids.split(' ')) if (have.has(id)) { const t = S.data[cur][id] || []; if (!t.includes(cc)) t.push(cc); S.data[cur][id] = t; } save(); q = pending(p); show(); closeSheets(); toast('Example loaded. Undo restore reverts it'); });
      act('Restore ALL Pok\u00e9mon to default', 'red', () => { if (confirm('Clear all sprite sorting for every Pok\u00e9mon?')) { S.bakAll = JSON.stringify(S.data); S.data = {}; S.bak = {}; save(); undo = []; q = pending(p); show(); closeSheets(); toast('All restored. Menu \u2192 Undo restore all reverts it'); } });
      if (S.bakAll) act('\u21B6 Undo restore all', '', () => { try { S.data = JSON.parse(S.bakAll); } catch (e) { } delete S.bakAll; save(); q = pending(p); show(); openMenu(); toast('Your sorting is back'); });
      act('Save everything to Downloads', 'gray', () => doSave(exportData(false))); act('Share\u2026', 'gray', () => doShare(exportData(false))); act('Copy this Pok\u00e9mon only', 'gray', () => doCopy(exportData(true)));
    }
    $('shMenu').classList.add('on');
  }
  function exportData(only) {
    const out = { version: 1, note: 'unsorted, skipped and random sprites are used anywhere by the game; o:* are the game\u2019s own sprites', categories: ALL.map(c => ({ key: c.k, name: c.n })), pokemon: {} };
    for (const p of only ? [pOf(cur)] : dexP()) { const by = {}; for (const c of ALL) { const ids = Object.keys(S.data[p.name] || {}).filter(k => tagsOf(p.name, k).includes(c.k)); if (ids.length) by[c.k] = ids; } if (Object.keys(by).length || only) out.pokemon[p.name] = { id: p.id, byCategory: by }; }
    return JSON.stringify(out, null, 1);
  }
  const stamp = () => { const d = new Date(), z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}_${z(d.getHours())}${z(d.getMinutes())}`; };
  function doSave(t) { const name = `sprite_sort_${stamp()}.json`; if (window.PF && PF.saveFile) toast(PF.saveFile(name, t)); else { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'application/json' })); a.download = name; a.click(); toast('Downloaded ' + name); } }
  function doShare(t) { if (window.PF && PF.shareText) PF.shareText(t); else doCopy(t); }
  function doCopy(t) { if (window.PF && PF.copyText) { PF.copyText(t); return; } try { if (navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(t); toast('Copied'); return; } } catch (e) { } const x = document.createElement('textarea'); x.value = t; document.body.append(x); x.select(); document.execCommand('copy'); x.remove(); toast('Copied'); }

  function wire() {
    ring(); const card = $('card');
    card.addEventListener('pointerdown', e => { if (!q.length) return; drag = { x: e.clientX, y: e.clientY }; card.className = ''; try { card.setPointerCapture(e.pointerId); } catch (x) { } });
    card.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y, dist = Math.hypot(dx, dy); card.style.transform = `translate(${dx}px,${dy}px) rotate(${dx * .04}deg)`; const t = targetAt(e.clientX, e.clientY, dx, dy, dist); Object.assign(drag, { cat: t.cat, hit: t.hit, dx, dy, dist }); setHot(t.cat); });
    card.addEventListener('pointerup', release); card.addEventListener('pointercancel', release);
    $('undo').onclick = undoLast; $('skip').onclick = () => { if (q.length) commit('random'); };
    $('prevP').onclick = () => step(-1); $('nextP').onclick = () => step(1); $('who').onclick = () => { $('q').value = ''; renderPick(''); $('shPick').classList.add('on'); }; $('q').oninput = e => renderPick(e.target.value);
    $('menu').onclick = () => openMenu(); $('close').onclick = close; $('xp').onclick = $('xm').onclick = closeSheets;
    $('next').onclick = () => { const n = dexP().find(p => pending(p).length); if (n) choose(n.name); else toast('Everything is sorted'); };
  }
  function open() {
    build(); const L = dexP(), sel = typeof selYou === 'number' && POKEDEX[selYou - 1] && XS[selYou] ? POKEDEX[selYou - 1].name : null, want = sel || S.last;
    gid('sr_root').classList.add('on'); if (window.PF && PF.orient) PF.orient(true); choose(L.some(p => p.name === want) ? want : L[0].name);
  }
  function close() { const r = gid('sr_root'); if (r) r.classList.remove('on'); if (window.PF && PF.orient) PF.orient(false); if (typeof refreshMenu === 'function') try { refreshMenu(); } catch (e) { } }
  const isOpen = () => { const r = gid('sr_root'); return !!r && r.classList.contains('on'); };
  const optBtn = gid('optSort'); if (optBtn) optBtn.onclick = open;
  // tags the game uses: { spriteId or 'o:hg': [categories] }, without skipped ones
  function tags(name) { const o = {}, d = S.data[name]; if (d) for (const k in d) { const t = d[k].filter(x => x !== 'random'); if (t.length) o[k] = t; } return o; }
  return { open, close, isOpen, back: () => { if (!closeSheets()) close(); }, tags, ownKey: k => OWNKEY[k.slice(2)] };
})();
