// My Maps: upload a picture, crop it, mark where the floor is, then choose the terrain and settings. Maps live on this device only (offline play).
const MYMAPS = (() => {
  BUILTIN = THEMES.length; // every script before this one has finished adding built-in arenas
  const MAX = 16, OW = 1040, OH = 520, PW = 640, PH = 320, TYP = GROUND / H, TY = TYP * OH; // fighters always stand at GROUND, so the picture is shifted until the chosen floor line sits there
  const KINDS = [['rock', 'Rocks'], ['tuft', 'Grass'], ['shard', 'Ice shards'], ['lamp', 'Lamps'], ['bubble', 'Bubbles']];
  const OPTS = {
    amt: [['few', 'Few'], ['normal', 'Normal'], ['many', 'Many']], tod: [['day', 'Day'], ['dusk', 'Dusk'], ['night', 'Night'], ['random', 'Random']],
    haz: [['none', 'None'], ['lightning', 'Lightning'], ['geysers', 'Geysers'], ['rocks', 'Falling rocks'], ['icicles', 'Icicles']], amb: [['none', 'None'], ['leaves', 'Leaves'], ['fireflies', 'Fireflies'], ['embers', 'Embers'], ['snow', 'Snow']],
  };
  const $$ = id => document.getElementById(id);
  // ---- storage: IndexedDB, with localStorage as the fallback when the WebView refuses it
  let db = null, mode = '';
  const LS = 'pf_mymaps', lsAll = () => { try { return JSON.parse(localStorage.getItem(LS) || '[]'); } catch (e) { return []; } };
  const idbOpen = () => new Promise((res, rej) => { try { const r = indexedDB.open('pf_maps', 1); r.onupgradeneeded = () => r.result.createObjectStore('maps', { keyPath: 'id' }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); } });
  const tx = (m, fn) => new Promise((res, rej) => { const t = db.transaction('maps', m), q = fn(t.objectStore('maps')); t.oncomplete = () => res(q && q.result); t.onerror = t.onabort = () => rej(t.error); });
  const st = {
    all: async () => mode === 'idb' ? (await tx('readonly', s => s.getAll())) || [] : lsAll(),
    put: async rec => { if (mode === 'idb') await tx('readwrite', s => s.put(rec)); else { const a = lsAll().filter(x => x.id !== rec.id); a.push(rec); localStorage.setItem(LS, JSON.stringify(a)); } },
    del: async id => { if (mode === 'idb') await tx('readwrite', s => s.delete(id)); else localStorage.setItem(LS, JSON.stringify(lsAll().filter(x => x.id !== id))); },
  };
  const FIELDS = ['id', 'ts', 'name', 'props', 'amt', 'tod', 'haz', 'amb', 'gc', 'url', 'thumb'], recOf = t => Object.fromEntries(FIELDS.map(k => [k, t[k]]));
  const count = () => THEMES.length - BUILTIN;
  function reg(rec) { const t = { ...rec, custom: true }; THEMES.push(t); themeReg(t, true); return t; }
  const redraw = () => { if ($$('arenaPane').classList.contains('on')) drawArenas(); };
  async function load() { try { db = await idbOpen(); mode = 'idb'; } catch (e) { mode = 'ls'; } try { for (const r of (await st.all()).sort((a, b) => a.ts - b.ts)) reg(r); } catch (e) { } redraw(); }

  // ---- drawing helpers
  function drawCrop(g, cw, ch, s) { const iw = s.img.width, ih = s.img.height, k = Math.max(cw / iw, ch / ih) * s.zoom; g.drawImage(s.img, (cw - iw * k) * s.px, (ch - ih * k) * s.py, iw * k, ih * k); }
  function compose(s) { // the cropped picture, shifted so the chosen floor line lands where the fighters stand; the gap is filled by stretching the edge row
    const crop = document.createElement('canvas'); crop.width = OW; crop.height = OH; drawCrop(crop.getContext('2d'), OW, OH, s);
    const c = document.createElement('canvas'); c.width = OW; c.height = OH; const g = c.getContext('2d'), sh = Math.round(TY - s.floor * OH);
    g.drawImage(crop, 0, sh); if (sh > 0) g.drawImage(crop, 0, 0, OW, 1, 0, 0, OW, sh + 1); else if (sh < 0) g.drawImage(crop, 0, OH - 1, OW, 1, 0, OH + sh - 1, OW, -sh + 1);
    return c;
  }
  function groundCol(c) { const d = c.getContext('2d').getImageData(0, Math.round(TY) + 4, OW, 14).data; let r = 0, g = 0, b = 0, n = d.length / 4; for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; } return rgbHex([r / n, g / n, b / n]); }
  function thumbOf(c) { const t = document.createElement('canvas'); t.width = 320; t.height = 160; t.getContext('2d').drawImage(c, 0, 0, 320, 160); return t.toDataURL('image/jpeg', .75); }
  function sil(g, x, y, h) { // a stand-in fighter so the floor line can be judged
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(x, y, h * .26, h * .06, 0, 0, 6.283); g.fill();
    g.fillStyle = 'rgba(255,255,255,.55)'; g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 2; g.beginPath(); (g.roundRect || g.rect).call(g, x - h * .17, y - h * .66, h * .34, h * .66, h * .1); g.fill(); g.stroke(); g.beginPath(); g.arc(x, y - h * .76, h * .13, 0, 6.283); g.fill(); g.stroke();
  }

  // ---- editor
  let ed = null;
  const say = t => { $$('meMsg').textContent = t || ''; };
  function chips(id, list, multi, get, set) {
    const el = $$(id); el.innerHTML = list.map(([v, l]) => `<button class="chip" data-v="${v}">${l}</button>`).join('');
    const mark = () => [...el.children].forEach(b => b.classList.toggle('sel', multi ? get().includes(b.dataset.v) : get() === b.dataset.v));
    el.onclick = e => { const b = e.target.closest('.chip'); if (!b) return; set(b.dataset.v); mark(); }; mark();
  }
  function paint() {
    if (!ed) return; const c = $$('mePrev'), g = c.getContext('2d'); g.clearRect(0, 0, PW, PH); g.fillStyle = '#10162e'; g.fillRect(0, 0, PW, PH);
    const sh = (x, y) => sil(g, x, y, PH * .27);
    if (ed.step === 'info') { const im = ed.comp || ed.prev; if (im && (im.width || im.naturalWidth)) g.drawImage(im, 0, 0, PW, PH); sh(PW * .3, TYP * PH); sh(PW * .7, TYP * PH); return; }
    if (ed.s) {
      drawCrop(g, PW, PH, ed.s);
      if (ed.step === 'floor') { const y = ed.s.floor * PH; g.strokeStyle = '#ffd34d'; g.lineWidth = 3; g.setLineDash([10, 6]); g.beginPath(); g.moveTo(0, y); g.lineTo(PW, y); g.stroke(); g.setLineDash([]); sh(PW * .3, y); sh(PW * .7, y); g.fillStyle = '#ffd34d'; g.font = '700 13px system-ui'; g.fillText('FLOOR', 8, y - 8); }
    } else { g.fillStyle = '#9fb0d8'; g.font = '700 16px system-ui'; g.textAlign = 'center'; g.fillText('Choose a picture to begin', PW / 2, PH / 2); g.textAlign = 'start'; }
  }
  function go(step) {
    ed.step = step; for (const b of $$('meTabs').children) { b.classList.toggle('sel', b.dataset.t === step); b.disabled = !ed.t && !ed.s && b.dataset.t !== 'pic'; b.style.display = ed.t && b.dataset.t !== 'info' ? 'none' : ''; }
    for (const p of document.querySelectorAll('.mePg')) p.classList.toggle('on', p.dataset.p === step);
    if (step === 'info' && !ed.t && ed.s) ed.comp = compose(ed.s);
    $$('meHint').textContent = { pic: 'Drag to move the picture, pinch or use the slider to zoom.', floor: 'Drag the line to where the ground is. Fighters stand on it.', info: ed.t ? 'Rename the map and change its terrain and settings.' : 'Name it and choose the terrain. The fighters stand where shown.' }[step];
    $$('meNext').style.display = step === 'info' ? 'none' : ''; $$('meNext').disabled = !ed.s; $$('meSave').style.display = step === 'info' ? '' : 'none';
    $$('meZoom').value = ed.s ? ed.s.zoom : 1; $$('meFloor').value = ed.s ? ed.s.floor : .8; say(''); paint();
  }
  function open(t) {
    const d = t ? { name: t.name, props: [...t.props], amt: t.amt, tod: t.tod, haz: t.haz, amb: t.amb } : { name: '', props: ['rock', 'tuft'], amt: 'normal', tod: 'day', haz: 'none', amb: 'none' };
    ed = { t, d, s: null, comp: null, prev: null, step: 'pic' };
    $$('meTitle').textContent = t ? 'EDIT MAP' : 'NEW MAP'; $$('meName').value = d.name;
    chips('meKinds', KINDS, true, () => ed.d.props, v => { const a = ed.d.props, i = a.indexOf(v); if (i >= 0) a.splice(i, 1); else a.push(v); });
    for (const k of ['amt', 'tod', 'haz', 'amb']) chips('me' + k[0].toUpperCase() + k.slice(1), OPTS[k], false, () => ed.d[k], v => { ed.d[k] = v; });
    if (t) { if (t.img) ed.prev = t.img; else { const im = new Image(); im.onload = () => { t.img = im; ed.prev = im; paint(); }; im.src = t.url; } }
    $$('mapEd').classList.add('on'); go(t ? 'info' : 'pic');
  }
  function loadFile(f) {
    if (!f) return; const url = URL.createObjectURL(f), im = new Image();
    im.onload = () => { URL.revokeObjectURL(url); const k = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); ed.s = { img: c, zoom: 1, px: .5, py: .5, floor: .8 }; ed.comp = null; go('pic'); };
    im.onerror = () => { URL.revokeObjectURL(url); say('That file could not be opened as a picture.'); };
    im.src = url;
  }
  async function save() {
    const d = ed.d, name = $$('meName').value.trim().slice(0, 24) || 'My Map'; let t = ed.t, made = false; $$('meSave').disabled = true;
    try {
      let rec;
      if (t) rec = { ...recOf(t), name, props: [...d.props], amt: d.amt, tod: d.tod, haz: d.haz, amb: d.amb };
      else { const c = ed.comp || compose(ed.s); rec = { id: 'u' + Date.now().toString(36), ts: Date.now(), name, props: [...d.props], amt: d.amt, tod: d.tod, haz: d.haz, amb: d.amb, gc: groundCol(c), url: c.toDataURL('image/jpeg', .85), thumb: thumbOf(c) }; }
      await st.put(rec);
      if (t) { Object.assign(t, rec); themeReg(t, true); if (curTheme === t) makeProps(); } else { t = reg(rec); made = true; }
    } catch (e) { say('Could not save: not enough space on this device.'); $$('meSave').disabled = false; return; }
    $$('meSave').disabled = false; $$('mapEd').classList.remove('on'); ed = null;
    if (made) { themeIdx = THEMES.indexOf(t); setTheme(t); refreshMenu(); }
    arTab = 'my'; arPg = -1; drawArenas();
  }
  function back() {
    if ($$('meDel').classList.contains('on')) { $$('meDel').classList.remove('on'); return; }
    if (!ed) { $$('mapEd').classList.remove('on'); return; }
    if (ed.step === 'info' && !ed.t) go('floor'); else if (ed.step === 'floor') go('pic'); else { $$('mapEd').classList.remove('on'); ed = null; }
  }
  function add() { if (count() >= MAX) { $$('arCount').textContent = 'MAP LIMIT REACHED (' + MAX + ')'; return; } open(null); $$('meFile').click(); }
  function del(t) {
    $$('meDelTxt').textContent = 'Delete "' + t.name + '"?'; $$('meDel').classList.add('on');
    $$('meDelYes').onclick = async () => {
      $$('meDel').classList.remove('on'); try { await st.del(t.id); } catch (e) { }
      const i = THEMES.indexOf(t); if (i < BUILTIN) return; themeReg(t, false); THEMES.splice(i, 1);
      if (themeIdx === i) { themeIdx = 0; setTheme(THEMES[0]); } else if (themeIdx > i) themeIdx--; refreshMenu(); drawArenas();
    };
  }

  // ---- wiring
  const pts = new Map(); let pinch = 0;
  const pd = () => { const a = [...pts.values()]; return a.length > 1 ? Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) : 0; };
  function wire() {
    const c = $$('mePrev');
    c.onpointerdown = e => { try { c.setPointerCapture(e.pointerId); } catch (x) { } pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); pinch = pd(); if (ed && ed.s && ed.step === 'floor') moveFloor(e); };
    c.onpointermove = e => {
      const p = pts.get(e.pointerId); if (!p || !ed || !ed.s) return; const k = PW / c.getBoundingClientRect().width, dx = (e.clientX - p.x) * k, dy = (e.clientY - p.y) * k; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (ed.step === 'floor') { moveFloor(e); return; }
      if (ed.step !== 'pic') return;
      if (pts.size === 2) { const d = pd(); if (pinch) { ed.s.zoom = clamp(ed.s.zoom * d / pinch, 1, 4); $$('meZoom').value = ed.s.zoom; } pinch = d; paint(); return; }
      const iw = ed.s.img.width, ih = ed.s.img.height, kk = Math.max(PW / iw, PH / ih) * ed.s.zoom, rx = PW - iw * kk, ry = PH - ih * kk;
      if (rx) ed.s.px = clamp(ed.s.px + dx / rx, 0, 1); if (ry) ed.s.py = clamp(ed.s.py + dy / ry, 0, 1); paint();
    };
    c.onpointerup = c.onpointercancel = e => { pts.delete(e.pointerId); pinch = pd(); };
    c.onwheel = e => { if (!ed || !ed.s || ed.step !== 'pic') return; e.preventDefault(); ed.s.zoom = clamp(ed.s.zoom * (e.deltaY < 0 ? 1.08 : .925), 1, 4); $$('meZoom').value = ed.s.zoom; paint(); };
    const moveFloor = e => { const r = c.getBoundingClientRect(); ed.s.floor = clamp((e.clientY - r.top) / r.height, .6, .95); $$('meFloor').value = ed.s.floor; paint(); };
    $$('meZoom').oninput = e => { if (ed && ed.s) { ed.s.zoom = +e.target.value; paint(); } };
    $$('meFloor').oninput = e => { if (ed && ed.s) { ed.s.floor = +e.target.value; paint(); } };
    $$('meFile').onchange = e => { const f = e.target.files[0]; e.target.value = ''; loadFile(f); };
    $$('mePick').onclick = () => $$('meFile').click();
    $$('meBack').onclick = back; $$('meNext').onclick = () => go(ed.step === 'pic' ? 'floor' : 'info'); $$('meSave').onclick = save;
    $$('meTabs').onclick = e => { const b = e.target.closest('button'); if (b && !b.disabled && ed) go(b.dataset.t); };
    $$('meDelNo').onclick = () => $$('meDel').classList.remove('on');
    $$('meName').oninput = () => { if (ed) ed.d.name = $$('meName').value; };
  }
  wire(); load();
  return { MAX, add, edit: open, del, back };
})();
window.MYMAPS = MYMAPS;
