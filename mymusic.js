// My songs: audio files the player imports in Settings > Audio. They are copied into IndexedDB and play in menus and/or battles,
// either shuffled or one chosen song. game.js feeds tick() every 50 ms and silences its own music while a place uses a song.
const MM = (() => {
  'use strict';
  const $ = id => document.getElementById(id), DB = 'pf_songs', ST = 's', PLACES = ['menu', 'battle'];
  let songs = [], dbp = null, pv = null, pvId = null, lastVol = 0, msg = '', last = {}, cool = 0;
  const cur = { place: null, id: null, a: null, url: null, vol: 0, tok: 0 };
  const sel = { menu: 'off', battle: 'off' }; // 'off' = the built-in music, 'random' = shuffle my songs, or a song id
  try { for (const p of PLACES) { const v = localStorage.getItem('pf_mm_' + p); if (v) sel[p] = v; } } catch (e) { }

  const db = () => dbp || (dbp = new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(ST, { keyPath: 'id', autoIncrement: true });
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  }));
  const tx = (mode, f) => db().then(d => new Promise((res, rej) => {
    const t = d.transaction(ST, mode); let out; const rq = f(t.objectStore(ST)); if (rq) rq.onsuccess = () => { out = rq.result; };
    t.oncomplete = () => res(out); t.onerror = t.onabort = () => rej(t.error);
  }));
  const isAudio = f => (f.type || '').startsWith('audio') || /\.(mp3|m4a|aac|ogg|oga|opus|wav|flac)$/i.test(f.name);
  const clean = n => n.replace(/\.[^.]+$/, '').replace(/[_]+/g, ' ').trim() || 'Song';
  const mb = n => (n / 1048576).toFixed(1) + ' MB';
  const save = p => { try { localStorage.setItem('pf_mm_' + p, sel[p]); } catch (e) { } };

  function on(p) { const s = sel[p]; return s !== 'off' && songs.length > 0 && (s === 'random' || songs.some(x => String(x.id) === s)); }
  function choose(p) {
    const s = sel[p]; if (s !== 'random') return +s;
    const pool = songs.length > 1 ? songs.filter(x => x.id !== cur.id && x.id !== last[p]) : songs; return pool[Math.floor(Math.random() * pool.length)].id;
  }
  function drop() { if (cur.a) { try { cur.a.pause(); cur.a.onended = cur.a.onerror = null; } catch (e) { } } if (cur.url) URL.revokeObjectURL(cur.url); cur.a = cur.url = null; }
  function start(p) { // pick a song for this place and begin loading it
    const id = choose(p), tok = ++cur.tok; cur.place = p; last[p] = cur.id = id;
    tx('readonly', s => s.get(id)).then(rec => {
      if (tok !== cur.tok) return;
      if (!rec) { songs = songs.filter(x => x.id !== id); fixSel(); render(); cur.place = null; return; }
      drop(); const url = URL.createObjectURL(rec.blob), a = new Audio(url); a.loop = sel[p] !== 'random'; a.volume = 0; cur.a = a; cur.url = url; cur.vol = 0;
      a.onended = () => { cur.place = null; }; // shuffle: the next tick picks another song
      a.onerror = () => { msg = 'Could not play "' + rec.name + '"'; render(); cur.place = null; cool = performance.now() + 5000; };
    }).catch(() => { if (tok === cur.tok) cur.place = null; });
  }
  function tick(place, o) { // called by the game every 50 ms: place = 'menu' | 'battle' | null, o = { vol, hold, bg }
    lastVol = o.vol; if (pv) pv.volume = Math.min(1, Math.max(0, o.vol));
    if (pv && place === 'battle') stopPv();
    const want = !!place && !o.hold && !o.bg && !pv && on(place);
    if (want && cur.place !== place && performance.now() >= cool) start(place);
    const a = cur.a; if (!a) return;
    const target = want && cur.place === place ? o.vol : 0;
    cur.vol += (target - cur.vol) * (target < cur.vol ? .45 : .12); a.volume = Math.min(1, Math.max(0, cur.vol));
    if (o.bg) { if (!a.paused) a.pause(); } else if (target > 0 && a.paused) { const p = a.play(); if (p && p.catch) p.catch(() => { }); } else if (target === 0 && cur.vol < .01 && !a.paused) a.pause();
  }
  const want = p => on(p) || (!!pv && p === 'menu'); // the game keeps its own music off while a place uses a song or one is previewed

  function fixSel() { for (const p of PLACES) { const s = sel[p]; if (s !== 'off' && s !== 'random' && !songs.some(x => String(x.id) === s)) sel[p] = songs.length ? 'random' : 'off'; if (s === 'random' && !songs.length) sel[p] = 'off'; save(p); } }
  function set(p, v) { sel[p] = v; save(p); if (cur.place === p) { cur.place = null; cur.tok++; } render(); }
  function cycle(p) { const order = ['off', 'random', ...songs.map(x => String(x.id))]; set(p, order[(order.indexOf(sel[p]) + 1) % order.length]); }

  function stopPv() { if (pv) { try { pv.pause(); } catch (e) { } if (pv._u) URL.revokeObjectURL(pv._u); } pv = pvId = null; render(); }
  function preview(id) {
    if (pvId === id) { stopPv(); return; } stopPv();
    tx('readonly', s => s.get(id)).then(rec => {
      if (!rec) return; const u = URL.createObjectURL(rec.blob), a = new Audio(u); a._u = u; a.volume = Math.min(1, lastVol); a.onended = () => { if (pv === a) stopPv(); };
      pv = a; pvId = id; render(); const p = a.play(); if (p && p.catch) p.catch(() => { });
    }).catch(() => { });
  }
  function remove(id) {
    if (pvId === id) stopPv(); if (cur.id === id) { cur.tok++; cur.place = null; drop(); }
    tx('readwrite', s => s.delete(id)).then(() => { songs = songs.filter(x => x.id !== id); fixSel(); msg = ''; render(); }).catch(() => { msg = 'Could not remove the song'; render(); });
  }
  async function add(files) {
    const ok = [...files].filter(isAudio); if (!ok.length) { msg = 'Pick audio files (mp3, m4a, ogg, wav)'; render(); return; }
    let n = 0; msg = 'Adding...'; render();
    for (const f of ok) {
      try { await tx('readwrite', s => s.add({ name: clean(f.name), size: f.size, blob: f })); n++; }
      catch (e) { msg = (n ? 'Added ' + n + '. ' : '') + 'Not enough storage for "' + clean(f.name) + '"'; await load(); render(); return; }
    }
    const first = !songs.length; await load(); if (first && songs.length) for (const p of PLACES) { sel[p] = 'random'; save(p); }
    msg = 'Added ' + n + (n === 1 ? ' song' : ' songs'); render();
  }
  function load() { return tx('readonly', s => s.getAll()).then(all => { songs = (all || []).map(r => ({ id: r.id, name: r.name, size: r.size })); fixSel(); }).catch(() => { songs = []; }); }

  function label(p) { const s = sel[p]; if (s === 'off') return 'Built-in \u203A'; if (s === 'random') return 'My songs: shuffle \u203A'; const x = songs.find(z => String(z.id) === s); return (x ? x.name : 'Song') + ' \u203A'; }
  function render() {
    if (!$('mmList')) return;
    for (const p of PLACES) { const b = $(p === 'menu' ? 'mmMenu' : 'mmBattle'); b.textContent = songs.length ? label(p) : 'Add songs first'; b.disabled = !songs.length; }
    $('mmSub').textContent = msg || (songs.length ? songs.length + (songs.length === 1 ? ' song' : ' songs') + ' added' : 'Add your own mp3 songs to play in menus and fights');
    const l = $('mmList'); l.innerHTML = ''; l.style.display = songs.length ? '' : 'none';
    for (const s of songs) {
      const r = document.createElement('div'); r.className = 'mmrow';
      const n = document.createElement('div'); n.className = 't'; const b = document.createElement('b'); b.textContent = s.name; const sm = document.createElement('small'); sm.textContent = mb(s.size); n.append(b, sm);
      const pb = document.createElement('button'); pb.className = 'mmb'; pb.textContent = pvId === s.id ? '\u25A0' : '\u25B6'; pb.title = 'Preview'; pb.onclick = () => preview(s.id);
      const rb = document.createElement('button'); rb.className = 'mmb'; rb.textContent = '\u2715'; rb.title = 'Remove'; rb.onclick = () => remove(s.id);
      r.append(n, pb, rb); l.appendChild(r);
    }
  }
  function dim(off) { for (const id of ['rMyM', 'rMyB', 'rMyS']) { const e = $(id); if (e) e.classList.toggle('dim', off); } const l = $('mmList'); if (l) l.classList.toggle('dim', off); }
  function reset() { for (const p of PLACES) { sel[p] = 'off'; save(p); } cur.place = null; cur.tok++; render(); }

  function init() {
    if (!$('mmAdd')) return;
    $('mmMenu').onclick = () => cycle('menu'); $('mmBattle').onclick = () => cycle('battle');
    $('mmAdd').onclick = () => $('mmFile').click();
    $('mmFile').onchange = e => { const f = e.target.files; if (f && f.length) add(f); e.target.value = ''; };
    render(); if (window.indexedDB) load().then(render); else { msg = 'Saving songs is not available here'; $('mmAdd').disabled = true; render(); }
  }
  init();
  return { tick, want, reset, dim, add, get songs() { return songs; }, get sel() { return sel; }, set, get now() { return cur.a ? { place: cur.place, id: cur.id, paused: cur.a.paused, vol: +cur.a.volume.toFixed(3) } : null; } };
})();
