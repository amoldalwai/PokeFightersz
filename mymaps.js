// My Maps: upload a picture or GIF, crop it, mark where the floor is, then choose the terrain, categories and settings. Maps live on this device only (offline play).
const MYMAPS = (() => {
  BUILTIN = THEMES.length; // every script before this one has finished adding built-in arenas
  const MAX = 30, PW = 640, PH = 320, TYP = GROUND / H;
  const TAGS = [['classic', 'Classic'], ['anim', 'Animated'], ['ai', 'AI'], ['custom', 'Custom']], LAYOUTS = [['one', 'One picture'], ['mirror', 'Mirrored repeat']];
  // built-in arenas keep their categories here; a player's map carries its own
  const TK = 'pf_maptags'; let tagStore = {}; try { tagStore = JSON.parse(localStorage.getItem(TK)) || {}; } catch (e) { }
  const tagsOf = t => t.custom ? t.tags || ['custom'] : tagStore[t.id] || (t.ev ? ['classic', 'anim'] : ['classic']);
  // a map's own camera zoom overrides the Camera zoom setting; '' keeps the setting
  const ZOOMS = [['', 'Default'], ['wide', 'Wide'], ['normal', 'Normal'], ['close', 'Close'], ['auto', 'Auto']], ZK = 'pf_mapzoom'; let zoomStore = {}; try { zoomStore = JSON.parse(localStorage.getItem(ZK)) || {}; } catch (e) { }
  const zoomOf = t => (t.custom ? t.zoom : zoomStore[t.id]) || '';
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
  const FIELDS = ['id', 'ts', 'name', 'props', 'amt', 'tod', 'haz', 'amb', 'gc', 'url', 'thumb', 'v', 'gif', 'crop', 'floor', 'layout', 'tags', 'zoom'], recOf = t => Object.fromEntries(FIELDS.map(k => [k, t[k]]));
  const count = () => THEMES.length - BUILTIN;
  function reg(rec) { const t = { ...rec, custom: true }; THEMES.push(t); themeReg(t, true); return t; }
  const redraw = () => { if ($$('arenaPane').classList.contains('on')) drawArenas(); };
  async function load() { try { db = await idbOpen(); mode = 'idb'; } catch (e) { mode = 'ls'; } try { for (const r of (await st.all()).sort((a, b) => a.ts - b.ts)) reg(r); await seed(); } catch (e) { } redraw(); }
  // the animated maps that come with the game are added once, so a deleted one stays deleted; one already added by hand is not added twice
  async function seed() {
    if (localStorage.getItem('pf_gifmaps') || !window.GIF_MAPS) return;
    for (const [i, m] of GIF_MAPS.entries()) {
      const len = 'data:image/gif;base64,'.length + Math.ceil(m.size / 3) * 4;
      if (count() >= MAX || THEMES.some(t => t.custom && t.gif && (t.url === m.file || t.url.length === len))) continue;
      const rec = { id: 'gm' + i, ts: Date.now() + i, v: 2, gif: true, url: m.file, crop: [0, 0, 1, 1], floor: m.floor, layout: m.layout, name: m.name, props: [], amt: 'normal', tod: 'day', haz: 'none', amb: 'none', tags: [...m.tags], zoom: '', gc: m.gc, thumb: m.thumb };
      await st.put(rec); reg(rec);
    }
    localStorage.setItem('pf_gifmaps', '1');
  }
  // a map's GIF is either stored as a data URL or is a file inside the app (fetch cannot read those, XMLHttpRequest can)
  const bytesOf = url => url.startsWith('data:') ? Promise.resolve(Uint8Array.from(atob(url.slice(url.indexOf(',') + 1)), c => c.charCodeAt(0))) : new Promise((res, rej) => { const x = new XMLHttpRequest(); x.open('GET', url); x.responseType = 'arraybuffer'; x.onload = () => x.response && x.response.byteLength ? res(new Uint8Array(x.response)) : rej(new Error('empty ' + url)); x.onerror = rej; x.send(); });

  // ---- pictures and GIF frames
  const canvasOf = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const stillOf = url => new Promise((res, rej) => { const im = new Image(); im.onload = () => { const c = canvasOf(im.naturalWidth, im.naturalHeight); c.getContext('2d').drawImage(im, 0, 0); res(c); }; im.onerror = rej; im.src = url; });
  const still = c => ({ frames: [c], ends: [1], total: 1 });
  // a canvas only ever shows a GIF's first frame, so the frames are decoded once and then picked by the clock
  async function decode(url) {
    if (!window.ImageDecoder) return still(await stillOf(url));
    const data = await bytesOf(url), dec = new ImageDecoder({ data, type: 'image/gif' });
    await dec.tracks.ready; await dec.completed;
    const n = dec.tracks.selectedTrack.frameCount, frames = [], ends = []; let total = 0, step = 1, w = 0, h = 0;
    for (let i = 0; i < n; i++) {
      const { image } = await dec.decode({ frameIndex: i });
      if (!i) { const k = Math.min(1, 960 / image.displayWidth); w = Math.round(image.displayWidth * k); h = Math.round(image.displayHeight * k); step = Math.max(1, Math.ceil(n * w * h * 4 / (96 * 1048576))); } // a long GIF drops frames to stay under 96 MB
      total += (image.duration || 100000) / 1000;
      if (i % step === 0) { const c = canvasOf(w, h); c.getContext('2d').drawImage(image, 0, 0, w, h); frames.push(c); ends.push(total); } else ends[ends.length - 1] = total;
      image.close();
    }
    dec.close(); return { frames, ends, total };
  }
  const frameAt = a => { const t = performance.now() % a.total; let i = 0; while (i < a.ends.length - 1 && a.ends[i] <= t) i++; return i; };

  // ---- the cropped part of a picture in a view W x H, with its floor line on GROUND
  function place(m, iw, ih, W) {
    const [l, t, r, b] = m.crop, cw = (r - l) * iw, ch = (b - t) * ih, above = Math.max(1, (m.floor - t) * ih), k = m.layout === 'one' ? Math.max(W / cw, H / ch, GROUND / above) : H / ch;
    return { sx: l * iw, sy: t * ih, sw: cw, sh: ch, w: Math.round(cw * k), h: ch * k, y: GROUND - above * k };
  }
  function paintView(g, src, m, W, camX) {
    const p = place(m, src.width, src.height, W), seam = m.layout === 'one' ? 0 : 1, sx = p.sx + 2 * seam, sw = p.sw - 4 * seam; // mirrored copies lose 2 source px a side and overlap, so no line shows where they meet
    const tile = (x, flip) => {
      g.save(); g.translate(flip ? x + p.w : x, 0); if (flip) g.scale(-1, 1);
      g.drawImage(src, sx, p.sy, sw, p.sh, -seam, p.y, p.w + 2 * seam, p.h);
      if (p.y > 0) g.drawImage(src, sx, p.sy, sw, 1, -seam, 0, p.w + 2 * seam, p.y + 1); // the top and bottom rows stretch so sky and ground continue
      if (p.y + p.h < H) g.drawImage(src, sx, p.sy + p.sh - 1, sw, 1, -seam, p.y + p.h - 1, p.w + 2 * seam, H - p.y - p.h + 1);
      g.restore();
    };
    if (m.layout === 'one') { const span = WALL_R - WALL_L, u = clamp((camX + W / 2 - WALL_L) / span, 0, 1), spare = p.w - W, slide = Math.max(0, Math.min(spare, .55 * (span - W))); tile(-(spare - slide) / 2 - u * slide, false); }
    else { const off = Math.floor(camX * .55); for (let i = Math.floor(off / p.w); i * p.w - off < W; i++) tile(i * p.w - off, ((i % 2) + 2) % 2 === 1); }
  }

  // ---- the map in play
  let live = null;
  async function source(t) { // a still picture, or the first GIF frame while the rest are kept for playing
    if (!t.gif) { live = null; if (!t.img) t.img = await stillOf(t.url); return t.img; }
    if (!live || live.id !== t.id) { const a = await decode(t.url); live = { id: t.id, at: 0, ...a }; }
    return live.frames[0];
  }
  function tick(t) { if (!live || live.id !== t.id) return false; const i = frameAt(live); if (i === live.at) return false; live.at = i; return true; }
  const draw = (g, t, W, camX, img) => paintView(g, live && live.id === t.id ? live.frames[live.at] : img, t, W, camX);

  // ---- drawing helpers
  function render(src, m, w, h) { const c = canvasOf(w, h), g = c.getContext('2d'); g.setTransform(w / 1300, 0, 0, h / H, 0, 0); paintView(g, src, m, 1300, WORLD_W / 2 - 650); return c; }
  const thumbOf = (src, m) => render(src, m, 320, 160).toDataURL('image/jpeg', .75);
  function groundCol(src, m) { const d = render(src, m, 260, 130).getContext('2d').getImageData(0, Math.round(TYP * 130) + 1, 260, 4).data; let r = 0, g = 0, b = 0, n = d.length / 4; for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; } return rgbHex([r / n, g / n, b / n]); }
  function sil(g, x, y, h) { // a stand-in fighter so the floor line can be judged
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(x, y, h * .26, h * .06, 0, 0, 6.283); g.fill();
    g.fillStyle = 'rgba(255,255,255,.55)'; g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 2; g.beginPath(); (g.roundRect || g.rect).call(g, x - h * .17, y - h * .66, h * .34, h * .66, h * .1); g.fill(); g.stroke(); g.beginPath(); g.arc(x, y - h * .76, h * .13, 0, 6.283); g.fill(); g.stroke();
  }

  // ---- editor
  let ed = null;
  const ZOOM_K = { wide: .85, close: 1.3 }; // the same sizes the fight camera uses
  const say = t => { $$('meMsg').textContent = t || ''; };
  function chips(id, list, multi, get, set) {
    const el = $$(id); el.innerHTML = list.map(([v, l]) => `<button class="chip" data-v="${v}">${l}</button>`).join('');
    const mark = () => [...el.children].forEach(b => b.classList.toggle('sel', multi ? get().includes(b.dataset.v) : get() === b.dataset.v));
    el.onclick = e => { const b = e.target.closest('.chip'); if (!b) return; set(b.dataset.v); mark(); }; mark();
  }
  const shown = () => ed && ed.s && ed.s.anim ? ed.s.anim.frames[frameAt(ed.s.anim)] : null;
  const boxOf = img => { const k = Math.min(PW / img.width, PH / img.height), w = img.width * k, h = img.height * k; return { x: (PW - w) / 2, y: (PH - h) / 2, w, h }; };
  function paint() {
    if (!ed) return; const c = $$('mePrev'), g = c.getContext('2d'); g.clearRect(0, 0, PW, PH); g.fillStyle = '#10162e'; g.fillRect(0, 0, PW, PH);
    const sh = (x, y, h = PH * .27) => sil(g, x, y, h), img = shown();
    if (ed.step === 'info') { // as it will look in a fight, the camera panning slowly
      if (img) { g.save(); g.scale(PW / 1300, PH / H); paintView(g, img, ed.s, 1300, WORLD_W / 2 - 650 + Math.sin(performance.now() / 2500) * 900); g.restore(); }
      else if (ed.prev && (ed.prev.width || ed.prev.naturalWidth)) g.drawImage(ed.prev, 0, 0, PW, PH);
      if (!ed.builtin) { const k = ZOOM_K[ed.d.zoom || camPref] || 1; for (const x of [.3, .7]) sil(g, PW / 2 + (x - .5) * PW * k, TYP * PH, PH * .27 * k); }
      return;
    }
    if (!img) { g.fillStyle = '#9fb0d8'; g.font = '700 16px system-ui'; g.textAlign = 'center'; g.fillText('Choose a picture or GIF to begin', PW / 2, PH / 2); g.textAlign = 'start'; return; }
    const b = boxOf(img), [l, t, r, u] = ed.s.crop, x0 = b.x + l * b.w, x1 = b.x + r * b.w, y0 = b.y + t * b.h, y1 = b.y + u * b.h;
    g.drawImage(img, b.x, b.y, b.w, b.h);
    g.fillStyle = 'rgba(0,0,0,.65)'; g.fillRect(b.x, b.y, b.w, y0 - b.y); g.fillRect(b.x, y1, b.w, b.y + b.h - y1); g.fillRect(b.x, y0, x0 - b.x, y1 - y0); g.fillRect(x1, y0, b.x + b.w - x1, y1 - y0);
    g.strokeStyle = g.fillStyle = '#ffb73a'; g.lineWidth = 3; g.strokeRect(x0, y0, x1 - x0, y1 - y0);
    if (ed.step === 'pic') for (const x of [x0, (x0 + x1) / 2, x1]) for (const y of [y0, (y0 + y1) / 2, y1]) { if (x === (x0 + x1) / 2 && y === (y0 + y1) / 2) continue; g.beginPath(); g.arc(clamp(x, 10, PW - 10), clamp(y, 10, PH - 10), 9, 0, 6.283); g.fill(); }
    if (ed.step === 'floor') { const y = b.y + ed.s.floor * b.h, h = (y1 - y0) * .27; g.strokeStyle = '#ffd34d'; g.setLineDash([10, 6]); g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); g.setLineDash([]); sh(x0 + (x1 - x0) * .3, y, h); sh(x0 + (x1 - x0) * .7, y, h); g.fillStyle = '#ffd34d'; g.font = '700 13px system-ui'; g.fillText('FLOOR', x0 + 8, y - 8); }
  }
  let running = false; // GIF frames and the panning preview need repainting while the editor is open
  function loop() { if (!ed || !$$('mapEd').classList.contains('on')) { running = false; return; } if (ed.s && ed.s.anim && (ed.s.anim.frames.length > 1 || ed.step === 'info')) paint(); requestAnimationFrame(loop); }
  function go(step) {
    ed.step = step; for (const b of $$('meTabs').children) { b.classList.toggle('sel', b.dataset.t === step); b.disabled = !ed.s && b.dataset.t !== (ed.t ? 'info' : 'pic'); }
    for (const p of document.querySelectorAll('.mePg')) p.classList.toggle('on', p.dataset.p === step);
    $$('meHint').textContent = { pic: 'Drag the orange edges to crop, drag inside to move the box.', floor: 'Drag the line to where the ground is. Fighters stand on it.', info: ed.builtin ? 'Choose its categories and camera zoom.' : ed.t ? 'Rename the map and change its categories, zoom, terrain and settings.' : 'Name it and choose its categories and zoom. The fighters stand where shown.' }[step];
    $$('meNext').style.display = step === 'info' ? 'none' : ''; $$('meNext').disabled = !ed.s; $$('meSave').style.display = step === 'info' || ed.t ? '' : 'none';
    if (ed.s) $$('meFloor').value = ed.s.floor; say(''); paint();
  }
  function open(t) {
    const builtin = !!t && !t.custom, d = t && t.custom ? { name: t.name, props: [...t.props], amt: t.amt, tod: t.tod, haz: t.haz, amb: t.amb } : { name: t ? t.name : '', props: ['rock', 'tuft'], amt: 'normal', tod: 'day', haz: 'none', amb: 'none' };
    d.tags = t ? [...tagsOf(t)] : ['custom']; d.zoom = t ? zoomOf(t) : '';
    ed = { t, builtin, d, s: null, prev: null, step: 'pic' };
    $$('mapEd').classList.toggle('tagsOnly', builtin); $$('meTitle').textContent = ed.builtin ? 'ARENA SETTINGS' : t ? 'EDIT MAP' : 'NEW MAP'; $$('meName').value = d.name; $$('meName').disabled = builtin;
    chips('meTags', TAGS, true, () => ed.d.tags, v => { const a = ed.d.tags, i = a.indexOf(v); if (i >= 0) a.splice(i, 1); else a.push(v); });
    chips('meZoom', ZOOMS, false, () => ed.d.zoom, v => { ed.d.zoom = v; paint(); });
    chips('meKinds', KINDS, true, () => ed.d.props, v => { const a = ed.d.props, i = a.indexOf(v); if (i >= 0) a.splice(i, 1); else a.push(v); });
    chips('meLayout', LAYOUTS, false, () => ed.s ? ed.s.layout : '', v => { if (ed.s) { ed.s.layout = v; paint(); } });
    for (const k of ['amt', 'tod', 'haz', 'amb']) chips('me' + k[0].toUpperCase() + k.slice(1), OPTS[k], false, () => ed.d[k], v => { ed.d[k] = v; });
    if (t) {
      const src = builtin ? arThumb(t) : t.thumb, im = new Image(), mine = ed; im.onload = () => { if (ed === mine) { ed.prev = im; paint(); } }; im.src = src;
      if (t.custom && t.v === 2) decode2(t.url, t.gif).then(anim => { if (ed !== mine) return; ed.s = { url: t.url, gif: t.gif, anim, crop: [...t.crop], floor: t.floor, layout: t.layout }; chips('meLayout', LAYOUTS, false, () => ed.s.layout, v => { ed.s.layout = v; paint(); }); go(ed.step); }).catch(() => say('The picture of this map could not be read.'));
    }
    $$('mapEd').classList.add('on'); go(t ? 'info' : 'pic'); if (!running) { running = true; requestAnimationFrame(loop); }
  }
  const decode2 = async (url, gif) => gif ? decode(url) : still(await stillOf(url));
  async function picture(url, gif) { // what is stored: a GIF as it is, a still picture scaled down to 1600 px
    if (gif) return { url, gif, anim: await decode(url) };
    const full = await stillOf(url), k = Math.min(1, 1600 / Math.max(full.width, full.height)), c = canvasOf(Math.round(full.width * k), Math.round(full.height * k)); c.getContext('2d').drawImage(full, 0, 0, c.width, c.height);
    return { url: c.toDataURL('image/jpeg', .88), gif, anim: still(c) };
  }
  async function loadFile(f) {
    if (!f || !ed) return; const mine = ed;
    try {
      const gif = String.fromCharCode(...new Uint8Array(await f.slice(0, 4).arrayBuffer())) === 'GIF8';
      if (gif && f.size > 8 * 1048576) { say('That GIF is over 8 MB. Pick a smaller one.'); return; }
      say('Reading the file...');
      const raw = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(f); });
      const pic = await picture(gif ? raw.replace(/^data:[^;]*/, 'data:image/gif') : raw, gif); if (ed !== mine) return;
      ed.s = { ...pic, crop: [0, 0, 1, 1], floor: .88, layout: 'one' }; chips('meLayout', LAYOUTS, false, () => ed.s.layout, v => { ed.s.layout = v; paint(); });
      if (gif && !ed.t && !ed.d.tags.includes('anim')) { ed.d.tags.push('anim'); chips('meTags', TAGS, true, () => ed.d.tags, v => { const a = ed.d.tags, i = a.indexOf(v); if (i >= 0) a.splice(i, 1); else a.push(v); }); }
      go('pic');
    } catch (e) { say('That file could not be opened as a picture.'); }
  }
  function made(s, d, name) {
    const src = s.anim.frames[0], m = { crop: [...s.crop], floor: s.floor, layout: s.layout };
    return { v: 2, gif: s.gif, url: s.url, ...m, name, props: [...d.props], amt: d.amt, tod: d.tod, haz: d.haz, amb: d.amb, tags: [...d.tags], zoom: d.zoom || '', gc: groundCol(src, m), thumb: thumbOf(src, m) };
  }
  const newId = () => 'u' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
  async function save() {
    const d = ed.d, t = ed.t;
    if (ed.builtin) { tagStore[t.id] = [...d.tags]; if (d.zoom) zoomStore[t.id] = d.zoom; else delete zoomStore[t.id]; try { localStorage.setItem(TK, JSON.stringify(tagStore)); localStorage.setItem(ZK, JSON.stringify(zoomStore)); } catch (e) { } $$('mapEd').classList.remove('on'); ed = null; drawArenas(); return; }
    const name = $$('meName').value.trim().slice(0, 24) || 'My Map'; let fresh = null; $$('meSave').disabled = true;
    try {
      const rec = !t ? { id: newId(), ts: Date.now(), ...made(ed.s, d, name) } : ed.s ? { ...recOf(t), ...made(ed.s, d, name) } : { ...recOf(t), name, props: [...d.props], amt: d.amt, tod: d.tod, haz: d.haz, amb: d.amb, tags: [...d.tags], zoom: d.zoom };
      await st.put(rec);
      if (t) { Object.assign(t, rec); t.img = null; if (live && live.id === t.id) live = null; themeReg(t, true); if (curTheme === t) { if (t.v === 2) setTheme(t); makeProps(); } } else fresh = reg(rec);
    } catch (e) { say('Could not save: not enough space on this device.'); $$('meSave').disabled = false; return; }
    $$('meSave').disabled = false; $$('mapEd').classList.remove('on'); ed = null;
    if (fresh) { themeIdx = THEMES.indexOf(fresh); setTheme(fresh); refreshMenu(); arTab = 'my'; arPg = -1; }
    drawArenas();
  }
  async function addMap(name, url, o = {}) { // adds a picture or GIF without the editor
    if (count() >= MAX) return false;
    const pic = await picture(url, url.startsWith('data:image/gif')), s = { ...pic, crop: o.crop || [0, 0, 1, 1], floor: o.floor || .88, layout: o.layout || 'one' };
    const rec = { id: newId(), ts: Date.now(), ...made(s, { props: [], amt: 'normal', tod: 'day', haz: 'none', amb: 'none', zoom: o.zoom, tags: o.tags || (pic.gif ? ['custom', 'anim'] : ['custom']) }, name) };
    await st.put(rec); reg(rec); redraw(); return true;
  }
  function back() {
    if ($$('meDel').classList.contains('on')) { $$('meDel').classList.remove('on'); return; }
    if (!ed) { $$('mapEd').classList.remove('on'); return; }
    if (ed.step === 'info' && !ed.t) go('floor'); else if (ed.step === 'floor' && !ed.t) go('pic'); else { $$('mapEd').classList.remove('on'); ed = null; }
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
  function wire() {
    const c = $$('mePrev'); let grip = null;
    const at = e => { const r = c.getBoundingClientRect(), b = boxOf(shown()); return { x: ((e.clientX - r.left) * PW / r.width - b.x) / b.w, y: ((e.clientY - r.top) * PH / r.height - b.y) / b.h, tx: 24 / b.w, ty: 24 / b.h }; };
    const floorTo = y => { const s = ed.s; s.floor = clamp(y, s.crop[1] + (s.crop[3] - s.crop[1]) * .25, s.crop[3]); $$('meFloor').value = s.floor; };
    c.onpointerdown = e => {
      if (!ed || !ed.s || ed.step === 'info') return; try { c.setPointerCapture(e.pointerId); } catch (x) { }
      const q = at(e), [l, t, r, u] = ed.s.crop;
      if (ed.step === 'floor') { grip = { floor: true }; floorTo(q.y); paint(); return; }
      const gx = Math.abs(q.x - l) < q.tx ? 0 : Math.abs(q.x - r) < q.tx ? 2 : null, gy = Math.abs(q.y - t) < q.ty ? 1 : Math.abs(q.y - u) < q.ty ? 3 : null;
      grip = { gx, gy, x: q.x, y: q.y, crop: [...ed.s.crop] };
    };
    c.onpointermove = e => {
      if (!grip || !ed || !ed.s) return; const q = at(e), s = ed.s;
      if (grip.floor) { floorTo(q.y); paint(); return; }
      const k = [...grip.crop], x = clamp(q.x, 0, 1), y = clamp(q.y, 0, 1);
      if (grip.gx === null && grip.gy === null) { const dx = clamp(q.x - grip.x, -k[0], 1 - k[2]), dy = clamp(q.y - grip.y, -k[1], 1 - k[3]); k[0] += dx; k[2] += dx; k[1] += dy; k[3] += dy; s.floor += k[1] - s.crop[1]; }
      if (grip.gx === 0) k[0] = Math.min(x, k[2] - .25); if (grip.gx === 2) k[2] = Math.max(x, k[0] + .25);
      if (grip.gy === 1) k[1] = Math.min(y, k[3] - .35); if (grip.gy === 3) k[3] = Math.max(y, k[1] + .35);
      s.crop = k; floorTo(s.floor); paint();
    };
    c.onpointerup = c.onpointercancel = () => grip = null;
    $$('meFloor').oninput = e => { if (ed && ed.s) { floorTo(+e.target.value); paint(); } };
    $$('meFile').onchange = e => { const f = e.target.files[0]; e.target.value = ''; loadFile(f); };
    $$('mePick').onclick = () => $$('meFile').click();
    $$('meBack').onclick = back; $$('meNext').onclick = () => go(ed.step === 'pic' ? 'floor' : 'info'); $$('meSave').onclick = save;
    $$('meTabs').onclick = e => { const b = e.target.closest('button'); if (b && !b.disabled && ed) go(b.dataset.t); };
    $$('meDelNo').onclick = () => $$('meDel').classList.remove('on');
    $$('meName').oninput = () => { if (ed) ed.d.name = $$('meName').value; };
  }
  wire(); load();
  return { MAX, add, edit: open, del, back, addMap, tagsOf, zoomOf, count, source, tick, draw };
})();
window.MYMAPS = MYMAPS;
