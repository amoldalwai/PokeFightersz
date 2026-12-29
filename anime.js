// Settings, Audio, Enable Anime Sound: a Pokemon's voice (says its name) and roar on specials, cut-ins, the ultimate and winning. Sound only.
// Clips: assets/anime/{v,r}/<dex id>.mp3 with index.txt listing what each id has (tools/build_anime.js). Without them this does nothing.
const ANIME = (() => {
  let on = false, vol = 80, freq = 'all', style = 'split', btn = false, has = '', turn = 0;
  const STYLES = ['split', 'turns', 'both', 'voice', 'roar'], used = new WeakMap();
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, put = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } };
  on = get('pf_anime') === '1'; btn = get('pf_crybtn') === '1'; freq = get('pf_animef') === 'some' ? 'some' : 'all'; if (STYLES.includes(get('pf_animes'))) style = get('pf_animes');
  { const v = get('pf_vanime'); if (v !== null && +v >= 0 && +v <= 100) vol = +v; }
  const bufs = new Map(), talk = new WeakMap(), GAP = 7000, MAX_CACHE = 32;
  { const x = new XMLHttpRequest(); x.open('GET', 'assets/anime/index.txt'); x.onload = () => { const t = (x.responseText || '').trim(); if (/^[-vrb]+$/.test(t)) { has = t; sync(); } }; x.onerror = () => { }; x.send(); }
  const kind = (id, want) => { const h = has[id]; return !h || h === '-' ? '' : h === 'b' ? want : h; }; // a missing voice or roar borrows the other
  function load(key) {
    let p = bufs.get(key); if (p) return p;
    const a = audio(); if (!a) return Promise.resolve(null);
    p = new Promise(res => {
      const x = new XMLHttpRequest(), fail = () => { bufs.delete(key); res(null); }; x.open('GET', 'assets/anime/' + key + '.mp3'); x.responseType = 'arraybuffer'; x.onerror = fail;
      x.onload = () => { try { const d = a.decodeAudioData(x.response, res, fail); if (d && d.catch) d.catch(() => { }); } catch (e) { fail(); } }; x.send();
    });
    bufs.set(key, p); if (bufs.size > MAX_CACHE) bufs.delete(bufs.keys().next().value); return p;
  }
  let loud = null; // the clips are boosted to sit above music and effects, with a limiter so they cannot clip
  function bus() {
    if (!loud) { const lim = ac.createDynamicsCompressor(); lim.threshold.value = -4; lim.knee.value = 3; lim.ratio.value = 20; lim.attack.value = .002; lim.release.value = .12; lim.connect(ac.destination); loud = ac.createGain(); loud.gain.value = 1.7; loud.connect(lim); }
    return loud;
  }
  // 'v' voice, 'r' roar, 'b' both (the roar leads and the voice comes in over it)
  // urgent (cut-in, ultimate, win, test) replaces whatever this fighter is saying; a roar on a plain special never talks over it
  function play(f, want, urgent) {
    if (!f || !f.p || muted || vol <= 0 || !kind(f.p.id, 'v')) return '';
    const id = f.p.id, parts = want === 'b' && has[id] === 'b' ? ['r', 'v'] : [kind(id, want === 'b' ? 'v' : want)];
    const t = performance.now(), cur = talk.get(f);
    if (cur && !urgent && (t < cur.until || (freq === 'some' && t - cur.at < GAP))) return '';
    if (cur) for (const s of cur.src) try { s.stop(); } catch (e) { }
    const me = { at: t, until: t + 1500, src: [] }; talk.set(f, me);
    me.ready = Promise.all(parts.map(k => load(k + '/' + id))).then(bs => {
      if (bs.some(b => !b) || talk.get(f) !== me || performance.now() - me.at > 900) return 1;
      let delay = 0, end = 0;
      bs.forEach((b, i) => {
        const s = ac.createBufferSource(), g = ac.createGain(); g.gain.value = vol / 100 * (bs.length > 1 && !i ? .7 : 1); s.buffer = b; s.connect(g); g.connect(bus()); s.start(ac.currentTime + delay); me.src.push(s);
        end = Math.max(end, delay + b.duration); delay = Math.min(.45, b.duration * .6);
      });
      me.until = performance.now() + end * 1000; if (typeof MSFX !== 'undefined') MSFX.duck(end); voiceDuck(end);
      return end;
    });
    return parts.length > 1 ? 'b' : parts[0];
  }
  // which sound a move gets under the chosen style; big = cut-in or ultimate
  function move(f, big) {
    const n = used.get(f) || 0, want = style === 'voice' ? 'v' : style === 'roar' ? 'r' : style === 'both' ? 'b' : style === 'turns' ? (n % 2 ? 'v' : 'r') : big ? 'v' : 'r';
    if (play(f, want, big)) used.set(f, n + 1);
  }
  const greet = () => style === 'roar' ? 'r' : style === 'both' ? 'b' : 'v'; // versus screen and winning
  // a hurt fighter cries out, mostly on a critical: always its own cry, never the voice that says its name
  const hurtAt = new WeakMap();
  function hurt(f, crit) {
    if (!on || !f || !f.p || (has[f.p.id] !== 'r' && has[f.p.id] !== 'b')) return;
    const t = performance.now(); if (t - (hurtAt.get(f) ?? -1e9) < 5000 || Math.random() > (crit ? .8 : .08)) return;
    if (play(f, 'r', false)) hurtAt.set(f, t);
  }
  function preload(f) { if ((!on && !btn) || !f || !f.p) return; for (const k of ['v', 'r']) if (kind(f.p.id, k) === k) load(k + '/' + f.p.id); }
  function versus(a, b) { // the two fighters, one after the other
    if (!on || !a || !b) return;
    if (!play(a, greet(), true)) { play(b, greet(), true); return; }
    talk.get(a).ready.then(sec => setTimeout(() => play(b, greet(), true), sec * 1000 + 150));
  }
  function test() { // the on-screen button: voice, roar and both in turn, whether or not the setting is on
    const k = play(meF(), ['v', 'r', 'b'][turn++ % 3], true), el = document.querySelector('.btn[data-k=cry] span');
    if (el) el.textContent = k === 'v' ? 'VOICE' : k === 'r' ? 'ROAR' : k === 'b' ? 'BOTH' : 'NONE';
  }
  function sync() {
    const $ = id => document.getElementById(id); document.body.classList.toggle('cryBtn', btn && !!has);
    if (!$('optAnime')) return;
    $('optAnime').classList.toggle('on', on); $('optCry').classList.toggle('on', btn); $('vAnime').value = vol; $('oAnime').textContent = vol + '%';
    document.querySelectorAll('.animefchip').forEach(b => b.classList.toggle('sel', b.dataset.f === freq)); document.querySelectorAll('.animeschip').forEach(b => b.classList.toggle('sel', b.dataset.s === style));
    for (const id of ['rAni', 'rAniV', 'rAniS', 'rAniF']) if ($(id)) $(id).classList.toggle('dim', typeof muted !== 'undefined' && muted);
  }
  const reloadFighters = () => { if (typeof FS === 'function' && typeof P !== 'undefined' && P) for (const f of FS()) preload(f); };
  function init() {
    const $ = id => document.getElementById(id), b = document.querySelector('.btn[data-k=cry]');
    if (b) b.addEventListener('pointerdown', test);
    if (!$('optAnime')) return;
    $('optAnime').onclick = () => { on = !on; put('pf_anime', on ? '1' : '0'); reloadFighters(); sync(); };
    $('optCry').onclick = () => { btn = !btn; put('pf_crybtn', btn ? '1' : '0'); reloadFighters(); sync(); };
    $('vAnime').oninput = () => { vol = +$('vAnime').value; put('pf_vanime', String(vol)); sync(); };
    document.querySelectorAll('.animefchip').forEach(c => c.onclick = () => { freq = c.dataset.f; put('pf_animef', freq); sync(); });
    document.querySelectorAll('.animeschip').forEach(c => c.onclick = () => { style = c.dataset.s; put('pf_animes', style); sync(); });
    sync();
  }
  init();
  return {
    preload, versus, sync, hurt,
    cast(f, cutIn) { if (on) move(f, cutIn); },
    voice(f) { if (on) move(f, true); },
    win(f) { if (on) play(f, greet(), true); },
    reset() { on = btn = false; vol = 80; freq = 'all'; style = 'split'; put('pf_anime', '0'); put('pf_crybtn', '0'); put('pf_vanime', '80'); put('pf_animef', 'all'); put('pf_animes', 'split'); sync(); },
  };
})();
