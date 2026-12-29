// Move sound effects (assets/movesfx, names mapped in data/movesfx.js). A clip plays once per cast and only while that cast is still doing something.
// Event clips (status, faint, ball...) are short one-shots that just play out.
// Sound only: it reads the simulation and never touches the shared random generator.
const MSFX = (() => {
  let on = true, vol = 70, out = null, last = 0;
  try { on = localStorage.getItem('pf_msfx') !== '0'; const v = localStorage.getItem('pf_vmsfx'); if (v !== null && +v >= 0 && +v <= 100) vol = +v; } catch (e) { }
  const buf = {}, voices = [], CUES = new Set(['charge', 'whip', 'shot', 'beam', 'leaf']), MAX = 6, MIN_PLAY = 300, LATE = 500;
  const enabled = () => on && vol > 0 && !muted;
  const idFor = (name, type) => MSFX_MAP[slugOf(name)] || MSFX_TYPE[type] || MSFX_TYPE.normal;
  function load(id) {
    if (buf[id] !== undefined) return; const a = audio(); if (!a) return; buf[id] = null;
    const x = new XMLHttpRequest(), fail = () => { delete buf[id]; }; x.open('GET', 'assets/movesfx/' + id + '.mp3'); x.responseType = 'arraybuffer'; x.onerror = fail;
    x.onload = () => { try { const p = a.decodeAudioData(x.response, b => { buf[id] = b; }, fail); if (p && p.catch) p.catch(() => { }); } catch (e) { fail(); } }; x.send();
  }
  let dk = null; // a second gain so lowering the move sounds under a Pokemon's voice does not fight the volume setting
  function bus() { if (!out) { out = ac.createGain(); dk = ac.createGain(); out.connect(dk); dk.connect(ac.destination); } out.gain.value = vol / 100; return out; }
  function duck(sec) { if (!ac) return; bus(); const t = ac.currentTime, g = dk.gain; g.cancelScheduledValues(t); g.setValueAtTime(.35, t); g.setValueAtTime(.35, t + sec); g.linearRampToValueAtTime(1, t + sec + .25); }
  function start(v) {
    const b = buf[v.id]; if (v.src || !b) return;
    const s = ac.createBufferSource(); v.gain = ac.createGain(); v.src = s; s.buffer = b; s.connect(v.gain); v.gain.connect(bus()); s.onended = () => { if (v.src === s) v.over = true; }; s.start();
  }
  const evAt = {};
  function event(name) { // false means nothing will play, so the caller keeps the game's own cue
    const id = MSFX_EVENT[name]; if (!id || !enabled()) return false;
    const t = performance.now(), gap = name === 'super' || name === 'weak' ? 1500 : 400; if (t - (evAt[name] || -9999) < gap) return true;
    if (!buf[id]) { load(id); return false; }
    evAt[name] = t; const s = ac.createBufferSource(); s.buffer = buf[id]; s.connect(bus()); s.start(); return true;
  }
  const loadEvents = () => { if (enabled()) for (const k in MSFX_EVENT) load(MSFX_EVENT[k]); };
  addEventListener('pointerdown', () => setTimeout(loadEvents, 0), { once: true });
  function stop(v, fade = .06) {
    const i = voices.indexOf(v); if (i >= 0) voices.splice(i, 1);
    if (!v.src) return; try { const t = ac.currentTime; v.gain.gain.setValueAtTime(1, t); v.gain.gain.linearRampToValueAtTime(0, t + fade); v.src.stop(t + fade + .01); } catch (e) { }
  }
  let clash = []; // the two beam sounds, looped for as long as the beams push against each other
  function endClash() { for (const { s, g } of clash) try { const t = ac.currentTime; g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + .3); s.stop(t + .32); } catch (e) { } clash = []; }
  function clashTick() {
    if (typeof bclash === 'undefined' || !bclash || !enabled() || state !== 'fight') { if (clash.length) endClash(); return; }
    if (clash.length) return;
    for (const f of [P, E]) {
      const k = f.kit.beam, id = idFor(k.name, k.type || f.kit.types[0]), b = buf[id]; if (!b) { load(id); continue; }
      for (const v of voices.slice()) if (v.f === f && v.id === id) stop(v, .2);
      const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; if (b.duration > .8) { s.loopStart = b.duration * .2; s.loopEnd = b.duration * .75; } // skips the attack and the fade-out
      g.gain.setValueAtTime(0, ac.currentTime); g.gain.linearRampToValueAtTime(.85, ac.currentTime + .15); s.connect(g); g.connect(bus()); s.start(); clash.push({ s, g });
    }
  }
  const stopAll = () => { while (voices.length) stop(voices[0]); if (clash.length) endClash(); };
  function cast(f, name, type) {
    if (!enabled() || !f.act || !name) return;
    const id = idFor(name, type); for (const v of voices.slice()) if (v.f === f && v.id === id) stop(v); // a repeated move restarts its sound instead of stacking it
    while (voices.length >= MAX) stop(voices[0]);
    const v = { f, a: f.act, id, born: performance.now(), open: true }; voices.push(v); f.msv = v; load(id); start(v);
  }
  function replay(f) { // a cut-in froze the fight right after the cast: the sound starts again as the move really begins
    const v = f && f.msv; if (!enabled() || !v || v.a !== f.act || f.act.t > .2) return;
    stop(v); v.src = null; v.over = false; v.born = performance.now(); v.open = true; voices.push(v); start(v);
  }
  // the things a cast puts in the arena; whatever its caster adds while the cast is running belongs to it
  const world = () => [projectiles, waves, pillars, rocks, zones, tzones, vines, beams];
  function tick() {
    clashTick();
    if (!voices.length) return;
    if (!enabled() || (state !== 'fight' && state !== 'ko')) return stopAll();
    const lists = world(), busy = new Set();
    for (const arr of lists) for (const it of arr) { if (it.msv === undefined) it.msv = it.owner && it.owner.msv && it.owner.msv.open ? it.owner.msv : null; if (it.msv) busy.add(it.msv); }
    for (const i of tfx) if (i.a) for (const v of voices) if (v.a === i.a) busy.add(v);
    const t = performance.now();
    for (const v of voices.slice()) {
      const acting = v.f.act === v.a && !v.f.dead; if (!acting) v.open = false;
      if (!v.src) { if (t - v.born > LATE) stop(v); else start(v); }
      if (v.over) stop(v); else if (!acting && !busy.has(v) && t - v.born > MIN_PLAY) stop(v, .25);
    }
  }
  if (typeof SPFX !== 'undefined') { const s = SPFX.snd; SPFX.snd = (...x) => { if (!(on && vol > 0)) s(...x); }; } // the older special-move samples would double up with the move sound
  return {
    cast, tick, stopAll, event, replay, duck,
    blocked(f) { for (const v of voices.slice()) if (v.f === f) stop(v); },
    covers: n => CUES.has(n) && voices.some(v => v.src), // the synth cast cue stays quiet while a move clip is playing
    preload(f) { if (!enabled()) return; loadEvents(); const k = f.kit; for (const m of [k.melee, k.ranged]) load(idFor(m.name, m.type)); load(idFor(k.beam.name, k.beam.type || k.types[0])); for (const s of f.specs) if (s) load(idFor(s.name, s.type)); },
    get on() { return on; }, get vol() { return vol; },
    setOn(v) { on = v; try { localStorage.setItem('pf_msfx', v ? '1' : '0'); } catch (e) { } if (!v) stopAll(); },
    setVol(v) { vol = v; if (out) out.gain.value = v / 100; try { localStorage.setItem('pf_vmsfx', String(v)); } catch (e) { } },
  };
})();
