// movenames.js: shows which move was just used, by you or the computer, in the styles and as often as chosen in Settings.
const MN = (() => {
  const KEY = 'pf_mn', STYLES = ['bubble', 'tag', 'text', 'log'], FREQS = ['off', 'sp', 'all'], O = { freq: 'all', style: ['bubble'] }; // no style picked = a random one each move
  try { const s = JSON.parse(localStorage.getItem(KEY) || '{}'); if (FREQS.includes(s.freq)) O.freq = s.freq; if (Array.isArray(s.style)) O.style = s.style.filter(v => STYLES.includes(v)); } catch (e) { }
  const host = document.getElementById('mvbA').parentNode, els = {}, last = {}, logs = { l: [], r: [] };
  for (const s of ['l', 'r']) for (const k of ['tag', 'text', 'log']) { const d = document.createElement('div'); d.className = `mn mn-${k} ${s}`; host.insertBefore(d, document.getElementById('mvbA')); els[k + s] = d; }

  const line = e => `<div style="--c:${e.c}">${e.name}${e.n > 1 ? ` <em>x${e.n}</em>` : ''}</div>`;
  function paintLog(s) {
    const el = els['log' + s], t = performance.now(); logs[s] = logs[s].filter(e => t - e.t < 4000); el.innerHTML = logs[s].map(line).join('');
    clearTimeout(el.t); if (logs[s].length) el.t = setTimeout(() => paintLog(s), 4020 - (t - logs[s][logs[s].length - 1].t));
  }
  function bubble(f, name, ty, icon, ability, times, again) {
    if (ability) abilityBadge(f, name); else moveBanner(f, name + times, ty, icon);
    (f === P ? $('mvbA') : $('mvbB')).style.animationDelay = again ? '-.19s' : ''; // a repeat stays put instead of sliding in again
  }
  function show(f, name, ty, icon, special, ability) {
    if (O.freq === 'off' || (O.freq === 'sp' && !special)) return;
    const s = f === P ? 'l' : 'r', t = performance.now(), c = colsOf(ty)[1], again = !!last[s] && last[s].name === name && t - last[s].t < 3000, n = again ? last[s].n + 1 : 1;
    const pool = O.style.length ? O.style : STYLES, style = pool.length === 1 ? pool[0] : pool[Math.floor(NETG.vr() * pool.length)], was = last[s] && last[s].style;
    last[s] = { name, n, t, style };
    const L = logs[s]; if (again && L[0] && L[0].name === name) Object.assign(L[0], { n, t }); else L.unshift({ name, n, t, c }); L.length = Math.min(L.length, 3);
    if (style !== was) { for (const k of ['tag', 'text']) els[k + s].classList.remove('on'); (s === 'l' ? $('mvbA') : $('mvbB')).classList.remove('on'); }
    if (style === 'log') { paintLog(s); return; }
    els['log' + s].innerHTML = '';
    if (style === 'bubble') { bubble(f, name, ty, icon, ability, n > 1 ? ' x' + n : '', again && was === 'bubble'); return; }
    const el = els[style + s]; el.style.setProperty('--c', c);
    el.innerHTML = (style === 'tag' ? ico(icon || MV_TYI[ty] || 'star-four-points') : '<i></i>') + `<span>${name}${n > 1 ? ` <em>x${n}</em>` : ''}</span>`;
    el.classList.add('on'); clearTimeout(el.t); el.t = setTimeout(() => el.classList.remove('on'), 1300);
  }
  // the attack a fighter has just started
  function act(f) {
    const a = f.act, k = f.kit;
    if (a.name === 'sp') show(f, a.sp.name, a.sp.type, a.sp.icon, true);
    else if (a.name === 'melee' || a.name === 'ranged' || a.name === 'beam') { const m = k[a.name]; show(f, m.name, m.type || k.types[0], m.icon, false); }
    else if (a.name === 'grab') show(f, 'Grab', 'normal', 'boxing-glove', false);
  }
  function clear() {
    for (const s of ['l', 'r']) { logs[s] = []; delete last[s]; paintLog(s); for (const k of ['tag', 'text']) els[k + s].classList.remove('on'); }
    $('mvbA').classList.remove('on'); $('mvbB').classList.remove('on');
  }

  function mark() {
    document.querySelectorAll('.mnfchip').forEach(b => b.classList.toggle('sel', b.dataset.v === O.freq));
    document.querySelectorAll('.mnschip').forEach(b => b.classList.toggle('sel', b.dataset.v === 'random' ? !O.style.length : O.style.includes(b.dataset.v)));
  }
  function set(k, v) {
    if (k === 'freq') O.freq = v; else O.style = v === 'random' ? [] : O.style.includes(v) ? O.style.filter(x => x !== v) : [...O.style, v];
    try { localStorage.setItem(KEY, JSON.stringify(O)); } catch (e) { } clear(); mark();
  }
  function reset() { O.freq = 'all'; O.style = ['bubble']; try { localStorage.removeItem(KEY); } catch (e) { } clear(); mark(); }
  document.querySelectorAll('.mnfchip').forEach(b => b.onclick = () => set('freq', b.dataset.v)); document.querySelectorAll('.mnschip').forEach(b => b.onclick = () => set('style', b.dataset.v)); mark();
  return { act, show, clear, reset, O };
})();
