'use strict';
// Rank-up celebration: a full-screen sequence for a new mastery rank, a new type rank or a newly unlocked fighter.
// RU.show([{ k:'mastery', id, lv, from, to } | { k:'type', id, ty, lv, from, to } | { k:'unlock', id, tier, bonus }]); items play one after the other.
// Icons: game-icons.net (CC BY 3.0) via GI_UI. Sounds use the game's own tone()/noise()/sfx().
const RU = (() => {
  const RC = { 1: ['#cd7f32', '#ffd6a6', '#6a3a08'], 2: ['#cfd8e6', '#ffffff', '#5a6a85'], 3: ['#ffd34d', '#fff3b0', '#a86b00'], 4: ['#ff5a7a', '#ffd0da', '#8a1030'] };
  const ICON = ['medal', 'rank-1', 'rank-2', 'rank-3', 'laurels-trophy'], NAME = ['', 'ROOKIE', 'ADEPT', 'EXPERT', 'MASTER'];
  const gi = n => GI_UI[n] ? `<svg class="rsI" viewBox="0 0 512 512"><path d="${GI_UI[n]}"/></svg>` : '';
  const CSS = `
#ru{position:absolute;inset:0;display:none;overflow:hidden;z-index:70;--c:#ffd34d;--c2:#fff3b0;--c3:#a86b00;--tc:#fff;cursor:pointer;user-select:none;color:#fff;text-align:center}
#ru.on{display:block}
#ru .dim{position:absolute;inset:0;background:radial-gradient(circle at 50% 42%,rgba(10,8,30,.95) 0,rgba(4,3,14,.98) 70%);opacity:0;animation:ruDim .4s forwards}
@keyframes ruDim{to{opacity:1}}
#ruB{position:absolute;left:0;top:0;width:1000px;height:500px;transform:scale(.96);transform-origin:0 0;overflow:hidden}
#ru .rays{position:absolute;left:50%;top:200px;width:1500px;height:1500px;margin:-750px 0 0 -750px;border-radius:50%;opacity:0;background:repeating-conic-gradient(from 0deg,color-mix(in srgb,var(--c) 38%,transparent) 0 6deg,transparent 6deg 18deg);-webkit-mask:radial-gradient(circle,#000 0,transparent 62%);mask:radial-gradient(circle,#000 0,transparent 62%);animation:ruRay .8s .15s forwards,ruSpin 36s linear infinite}
@keyframes ruRay{to{opacity:.9}}@keyframes ruSpin{to{transform:rotate(360deg)}}
#ru .glow{position:absolute;left:50%;top:200px;width:460px;height:460px;margin:-230px 0 0 -230px;border-radius:50%;background:radial-gradient(circle,color-mix(in srgb,var(--c) 55%,transparent) 0,transparent 65%);opacity:0;animation:ruGlow 1s .5s forwards,ruBr 2.4s 1.6s ease-in-out infinite}
@keyframes ruGlow{to{opacity:1}}@keyframes ruBr{50%{transform:scale(1.12);opacity:.8}}
#ru canvas{position:absolute;inset:0;pointer-events:none}
#ru .flash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none}
#ru .flash.on{animation:ruFl .55s ease-out}@keyframes ruFl{0%{opacity:.95}100%{opacity:0}}
#ru .shk{position:absolute;inset:0}
#ru .shk.on{animation:ruShk .5s}
@keyframes ruShk{0%{transform:translate(0)}10%{transform:translate(-9px,5px)}22%{transform:translate(8px,-6px)}34%{transform:translate(-6px,-4px)}46%{transform:translate(5px,5px)}60%{transform:translate(-3px,2px)}100%{transform:none}}
#ru .hero{position:absolute;left:50%;top:200px;width:160px;height:160px;margin:-80px 0 0 -80px;opacity:0}
#ru .hero.on{animation:ruSlam .5s cubic-bezier(.5,0,1,.6) forwards}
@keyframes ruSlam{0%{transform:scale(5.5);opacity:0;filter:blur(14px)}60%{opacity:1}100%{transform:scale(1);opacity:1;filter:blur(0)}}
#ru .settle{animation:ruSet .5s cubic-bezier(.2,1.8,.4,1) forwards;opacity:1}
@keyframes ruSet{0%{transform:scale(1)}30%{transform:scale(1.2)}100%{transform:scale(1)}}
#ru .float{animation:ruFlo 3s ease-in-out infinite;opacity:1}@keyframes ruFlo{50%{transform:translateY(-7px) scale(1.02)}}
#ru .laurel{position:absolute;left:50%;top:200px;width:220px;height:220px;margin:-110px 0 0 -110px;color:var(--c);opacity:0;filter:drop-shadow(0 0 16px var(--c))}
#ru .laurel.on{animation:ruLau .8s forwards}@keyframes ruLau{from{transform:scale(.3) rotate(-30deg);opacity:0}to{transform:scale(1);opacity:.55}}
#ru .disc{position:absolute;inset:0;border-radius:50%;background:radial-gradient(circle at 35% 28%,var(--c2),var(--c) 45%,var(--c3));box-shadow:0 0 0 7px color-mix(in srgb,var(--c3) 85%,#000),0 0 0 11px var(--c2),0 0 60px 14px color-mix(in srgb,var(--c) 70%,transparent),inset 0 -12px 26px rgba(0,0,0,.35),inset 0 10px 18px rgba(255,255,255,.45);overflow:hidden}
#ru .disc::after,#ru .card::after{content:"";position:absolute;inset:0;background:linear-gradient(115deg,transparent 35%,rgba(255,255,255,.75) 50%,transparent 65%);transform:translateX(-120%);animation:ruShine 2.8s 1.2s infinite}
@keyframes ruShine{0%{transform:translateX(-120%)}35%,100%{transform:translateX(120%)}}
#ru .disc .rsI{position:absolute;left:21%;top:21%;width:58%;height:58%;fill:#2a1600;opacity:.88;filter:drop-shadow(0 2px 0 rgba(255,255,255,.45))}
#ru .ring{position:absolute;left:50%;top:200px;width:160px;height:160px;margin:-80px 0 0 -80px;border-radius:50%;border:5px solid var(--c2);opacity:0}
#ru .ring.on{animation:ruRg .9s ease-out forwards}@keyframes ruRg{0%{transform:scale(.8);opacity:.95;border-width:10px}100%{transform:scale(5.4);opacity:0;border-width:1px}}
#ru .tag{position:absolute;left:0;right:0;top:14px;font:900 14px system-ui,sans-serif;letter-spacing:7px;color:var(--c2);opacity:0}
#ru .tag.on{animation:ruTg .5s forwards}@keyframes ruTg{from{opacity:0;letter-spacing:30px}to{opacity:1;letter-spacing:7px}}
#ru .big{position:absolute;left:0;right:0;top:34px;font:900 52px/1 system-ui,sans-serif;letter-spacing:10px;text-transform:uppercase;white-space:nowrap;display:flex;justify-content:center;background:linear-gradient(#fff,var(--c2) 45%,var(--c));-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 4px 0 rgba(0,0,0,.55)) drop-shadow(0 0 20px color-mix(in srgb,var(--c) 70%,transparent))}
#ru .big i{display:inline-block;font-style:normal;opacity:0;transform:translateY(-70px) scale(2.4)}
#ru .big.on i{animation:ruLtr .42s cubic-bezier(.2,1.5,.4,1) forwards;animation-delay:calc(var(--i) * 55ms)}
@keyframes ruLtr{to{opacity:1;transform:none}}
#ru .rule{position:absolute;left:50%;top:94px;height:3px;width:0;background:linear-gradient(90deg,transparent,var(--c2),transparent);transform:translateX(-50%)}
#ru .rule.on{animation:ruRu .6s forwards}@keyframes ruRu{to{width:560px}}
#ru .name{position:absolute;left:0;right:0;top:312px;opacity:0}
#ru .name.on{animation:ruNm .55s cubic-bezier(.2,1.4,.4,1) forwards}@keyframes ruNm{from{opacity:0;transform:scale(2.2)}to{opacity:1;transform:none}}
#ru .name b{display:block;font:900 46px/1 system-ui,sans-serif;letter-spacing:8px;color:#fff;text-shadow:0 4px 0 rgba(0,0,0,.6),0 0 24px var(--c);text-transform:uppercase}
#ru .name small{display:flex;align-items:center;justify-content:center;gap:12px;margin-top:8px;font:800 14px system-ui,sans-serif;letter-spacing:3px;color:#cdd6f4}
#ru .name small s{text-decoration:none;color:#8fa0d8}#ru .name small em{font-style:normal;color:var(--c2)}#ru .name small u{text-decoration:none;color:var(--c);font-size:18px}
#ru .mon{position:absolute;left:70px;top:130px;width:190px;opacity:0}
#ru .mon.on{animation:ruMon .7s cubic-bezier(.2,1.2,.4,1) forwards}@keyframes ruMon{from{opacity:0;transform:translateX(-120px) scale(.7)}to{opacity:1;transform:none}}
#ru .mon .im{width:170px;height:170px;margin:0 auto;display:flex;align-items:flex-end;justify-content:center;background:radial-gradient(closest-side at 50% 70%,color-mix(in srgb,var(--tc) 45%,transparent),transparent)}
#ru .mon img{width:100%;height:100%;object-fit:contain;object-position:bottom;image-rendering:pixelated;filter:drop-shadow(2px 0 0 var(--tc)) drop-shadow(-2px 0 0 var(--tc)) drop-shadow(0 2px 0 var(--tc)) drop-shadow(0 -2px 0 var(--tc)) drop-shadow(0 8px 12px rgba(0,0,0,.6));animation:ruBob 1.6s ease-in-out infinite}
@keyframes ruBob{50%{transform:translateY(-6px)}}
#ru .mon b{display:block;margin-top:6px;font:900 15px system-ui,sans-serif;letter-spacing:2px;color:#fff;text-transform:uppercase}
#ru .rw{position:absolute;right:60px;top:130px;width:240px;display:flex;flex-direction:column;gap:8px}
#ru .rw div{display:flex;align-items:center;gap:10px;padding:9px 12px;border-radius:12px;background:linear-gradient(90deg,rgba(255,255,255,.14),rgba(255,255,255,.05));border:1px solid color-mix(in srgb,var(--c) 60%,transparent);opacity:0;text-align:left}
#ru .rw div.on{animation:ruRw .5s cubic-bezier(.2,1.5,.4,1) forwards}@keyframes ruRw{from{opacity:0;transform:translateX(80px) scale(.8)}to{opacity:1;transform:none}}
#ru .rw .ic{width:30px;height:30px;flex:none;color:var(--c)}#ru .rw .ic .rsI{width:100%;height:100%;fill:currentColor}
#ru .rw b{display:block;font:800 12px system-ui,sans-serif;letter-spacing:1px;color:#fff}#ru .rw small{font:600 11px system-ui,sans-serif;color:#aab7d8}
#ru .xp{position:absolute;left:50%;bottom:52px;width:560px;margin-left:-280px;opacity:0}
#ru .xp.on{animation:ruXp .4s forwards}@keyframes ruXp{to{opacity:1}}
#ru .xp .l{display:flex;justify-content:space-between;font:800 11px system-ui,sans-serif;letter-spacing:1.5px;color:#cdd6f4;margin-bottom:5px}#ru .xp .l b{color:#fff}
#ru .xp .t{position:relative;height:16px;border-radius:9px;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.25);overflow:hidden}
#ru .xp .t i{position:absolute;left:0;top:0;bottom:0;width:0;border-radius:9px;background:linear-gradient(#fff,var(--c) 40%,var(--c3));box-shadow:0 0 14px var(--c)}
#ru .xp .t u{position:absolute;top:0;bottom:0;width:2px;background:rgba(0,0,0,.35)}
#ru .xp.done .t{box-shadow:0 0 18px var(--c)}
#ru .tap{position:absolute;left:0;right:0;bottom:16px;font:800 12px system-ui,sans-serif;letter-spacing:4px;color:#cdd6f4;opacity:0}
#ru .tap.on{animation:ruTp 1.4s infinite}@keyframes ruTp{0%,100%{opacity:.35}50%{opacity:1}}
#ru .card{position:absolute;left:50%;top:208px;width:180px;height:196px;margin:-98px 0 0 -90px;border-radius:20px;opacity:0;background:linear-gradient(160deg,#27327a,#121a46);border:3px solid var(--c);box-shadow:0 0 50px 8px color-mix(in srgb,var(--c) 55%,transparent),inset 0 0 40px rgba(255,255,255,.08);overflow:hidden}
#ru .card.on{animation:ruSlam .5s cubic-bezier(.5,0,1,.6) forwards}
#ru .card.settle,#ru .card.float{opacity:1}
#ru .card .im{height:124px;display:flex;align-items:flex-end;justify-content:center;padding:6px 8px 0;background:radial-gradient(circle at 50% 80%,color-mix(in srgb,var(--tc) 55%,transparent),transparent 70%)}
#ru .card img{width:100%;height:100%;object-fit:contain;object-position:bottom;image-rendering:pixelated;filter:brightness(0) drop-shadow(0 0 8px #000)}
#ru .card.rev img{animation:ruRev 1s forwards}@keyframes ruRev{0%{filter:brightness(0)}30%{filter:brightness(6)}100%{filter:brightness(1) drop-shadow(2px 0 0 var(--tc)) drop-shadow(-2px 0 0 var(--tc)) drop-shadow(0 2px 0 var(--tc)) drop-shadow(0 -2px 0 var(--tc))}}
#ru .card b{display:block;font:900 18px system-ui,sans-serif;letter-spacing:2px;color:#fff;text-transform:uppercase}#ru .card small{font:800 11px system-ui,sans-serif;letter-spacing:2px;color:var(--c2)}
#ru .hide{display:none!important}`;
  const HTML = `<div class="dim"></div><div id="ruB"><div class="rays"></div><div class="glow"></div><div class="shk">
<div class="laurel"></div><div class="hero"><div class="disc"></div></div>
<div class="card"><div class="im"><img alt=""></div><b></b><small></small></div>
<div class="ring"></div><div class="ring"></div>
<div class="tag"></div><div class="big"></div><div class="rule"></div><div class="name"></div>
<div class="mon"><div class="im"><img alt=""></div><b></b></div><div class="rw"></div>
<div class="xp"><div class="l"><span></span><b></b></div><div class="t"><i></i></div></div></div>
<canvas width="1000" height="500"></canvas><div class="flash"></div><div class="tap">TAP TO CONTINUE</div></div>`;
  let el = null, E = null, Q = [], T = [], P = [], raf = 0, lt = 0, open = false, done = false, skip = false, cx = null, xpFinal = null;

  function build() {
    if (el) return;
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    el = document.createElement('div'); el.id = 'ru'; el.innerHTML = HTML; document.getElementById('stage').appendChild(el);
    const q = s => el.querySelector(s);
    E = { shk: q('.shk'), hero: q('.hero'), disc: q('.disc'), card: q('.card'), laurel: q('.laurel'), r1: el.querySelectorAll('.ring')[0], r2: el.querySelectorAll('.ring')[1], tag: q('.tag'), big: q('.big'), rule: q('.rule'), name: q('.name'), mon: q('.mon'), rw: q('.rw'), xp: q('.xp'), xl: q('.xp .l span'), xr: q('.xp .l b'), xt: q('.xp .t'), xf: q('.xp .t i'), tap: q('.tap'), flash: q('.flash'), cImg: q('.card img'), cName: q('.card b'), cSub: q('.card small'), mImg: q('.mon img'), mName: q('.mon b') };
    for (const k of ['shk', 'hero', 'card', 'laurel', 'r1', 'r2', 'tag', 'big', 'rule', 'name', 'mon', 'xp', 'tap', 'flash']) E[k].dataset.b = E[k].className;
    cx = q('canvas').getContext('2d');
    el.onclick = () => { if (done) close(); else skipAll(); };
    document.addEventListener('keydown', e => { if (!open) return; if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') { e.stopPropagation(); e.preventDefault(); if (done) close(); else skipAll(); } }, true);
  }
  // ---- sound
  const S = {
    whoosh: () => noise(.5, .16),
    boom: () => { tone(150, .55, 'sine', .3, -110); noise(.35, .2); sfx('boom'); },
    fan: () => [392, 523, 659, 784, 1047].forEach((f, i) => setTimeout(() => { if (open && !skip) tone(f, .9, 'sawtooth', .04); }, i * 70)),
    chime: () => { sfx('chime'); [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => { if (open && !skip) tone(f, .7, 'triangle', .1); }, i * 90)); },
    tick: () => tone(1800, .04, 'square', .03), pop: () => tone(700, .12, 'triangle', .08, 700),
  };
  // ---- particles
  const burst = (x, y, n, col) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = 180 + Math.random() * 620; P.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, g: 520, l: 0, m: .8 + Math.random() * .9, s: 2 + Math.random() * 4, c: col[i % col.length], k: 's' }); } };
  const confetti = (n, col) => { for (let i = 0; i < n; i++) P.push({ x: Math.random() * 1000, y: -20 - Math.random() * 200, vx: (Math.random() - .5) * 60, vy: 90 + Math.random() * 130, g: 20, l: 0, m: 5, s: 6 + Math.random() * 6, c: col[i % col.length], k: 'c', r: Math.random() * 6, vr: (Math.random() - .5) * 10 }); };
  const embers = (n, col) => { for (let i = 0; i < n; i++) P.push({ x: Math.random() * 1000, y: 520, vx: (Math.random() - .5) * 40, vy: -60 - Math.random() * 120, g: 0, l: 0, m: 4, s: 2 + Math.random() * 3, c: col[0], k: 'e' }); };
  function loop(t) {
    const dt = Math.min(.05, (t - lt) / 1000 || 0); lt = t; cx.clearRect(0, 0, 1000, 500);
    P = P.filter(p => (p.l += dt) < p.m || (p.k === 'c' && p.y < 540));
    for (const p of P) {
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      const a = p.k === 's' ? 1 - p.l / p.m : p.k === 'e' ? Math.min(1, p.l * 2) * (1 - p.l / p.m) : 1; cx.globalAlpha = Math.max(0, a); cx.fillStyle = p.c;
      if (p.k === 'c') { p.r += p.vr * dt; cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); cx.scale(1, Math.cos(p.r * 2)); cx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); cx.restore(); }
      else { cx.beginPath(); cx.arc(p.x, p.y, p.s * (p.k === 's' ? a : 1), 0, 6.283); cx.fill(); }
    }
    cx.globalAlpha = 1; raf = requestAnimationFrame(loop);
  }
  const at = (ms, fn) => { T.push(setTimeout(() => { if (!skip) fn(); }, ms)); };
  function reset() {
    T.forEach(clearTimeout); T = []; P = []; done = false; skip = false; xpFinal = null; cancelAnimationFrame(raf);
    for (const k of Object.keys(E)) if (E[k].dataset && E[k].dataset.b !== undefined) E[k].className = E[k].dataset.b;
    E.rw.innerHTML = ''; if (cx) cx.clearRect(0, 0, 1000, 500);
  }
  function close() { reset(); el.classList.remove('on'); open = false; if (Q.length) setTimeout(next, 300); }
  function next() { const it = Q.shift(); if (it) { open = true; play(it); } }
  function show(list) { try { build(); Q.push(...list); if (!open) next(); } catch (e) { } }

  // ---- what to show for each kind
  function spec(it) {
    const p = POKEDEX[it.id - 1], hx = t => TYPE_HEX[t] || '#888', nmx = nm(p.name);
    const R = typeof PROG !== 'undefined' ? PROG : null;
    if (it.k === 'unlock') {
      const pw = p.hp + p.atk + p.def + p.spa + p.spd + p.spe, lv = it.tier >= 5 ? 4 : it.tier === 4 ? 3 : it.tier === 3 ? 2 : 1;
      return { lv, tc: hx(p.types[0]), tag: 'RESEARCH COMPLETE', big: 'NEW FIGHTER', unlock: true, img: stillUrl(p), cName: nmx, cSub: `TIER ${['', 'I', 'II', 'III', 'IV', 'V'][it.tier] || it.tier} \u00b7 POWER ${pw}`,
        name: `<b>${nmx}</b><small><s>${p.types.join(' ').toUpperCase()}</s><u>\u2605</u><em>JOINED YOUR TEAM</em></small>`,
        rw: [['trophy', 'UNLOCKED', 'Added to your fighters'], ['swords-power', 'POWER ' + pw, `HP ${p.hp} \u00b7 ATK ${p.atk} \u00b7 SPE ${p.spe}`]].concat(it.bonus ? [['medal', 'TIER CLEARED', '+' + it.bonus + ' bonus points']] : []) };
    }
    const lv = it.lv, isT = it.k === 'type', MLV = R.MLV, TRK = R.TRK;
    const arr = isT ? TRK : MLV, pv = arr[lv - 1] || 0, pc = arr[lv], nx = arr[lv + 1] || 0;
    const rn = isT ? 'RANK ' + lv : NAME[lv], rf = isT ? (lv > 1 ? 'RANK ' + (lv - 1) : 'UNRANKED') : (NAME[lv - 1] || 'UNRANKED');
    const nextR = nx ? ['crown', 'NEXT RANK', (isT ? 'Rank ' + (lv + 1) : NAME[lv + 1]) + ' at ' + nx + ' points'] : ['laurels-trophy', 'TOP RANK', 'Nothing higher to earn'];
    const rw = isT ? [['sparkles', it.ty.toUpperCase() + ' TREE', 'Pok\u00e9mon that need rank ' + lv + ' are now open'], nextR]
      : [lv === 2 ? ['bolt-spell-cast', 'SIGNATURE MOVES', 'Adept opens its \u2605 moves'] : ['swords-power', 'EVOLUTION', 'This rank counts for its evolutions'], nextR];
    return { lv, tc: hx(isT ? it.ty : p.types[0]), tag: (isT ? it.ty.toUpperCase() : nmx.toUpperCase()) + ' MASTERY', big: 'RANK UP', img: stillUrl(p), mon: isT ? it.ty.toUpperCase() + ' TYPE' : nmx,
      name: `<b>${rn}</b><small><s>${rf}</s><u>\u25B6</u><em>${rn}</em></small>`, rw,
      xp: { label: isT ? 'TYPE POINTS' : 'MASTERY POINTS', rn, from: it.from, to: it.to, pv, pc, nx } };
  }
  function play(it) {
    reset(); const s = spec(it), col = RC[s.lv], cols = [col[0], col[1], '#fff'], U = !!s.unlock;
    el.style.setProperty('--c', col[0]); el.style.setProperty('--c2', col[1]); el.style.setProperty('--c3', col[2]); el.style.setProperty('--tc', s.tc);
    E.laurel.innerHTML = gi('laurels-trophy'); E.disc.innerHTML = gi(ICON[s.lv]);
    E.hero.classList.toggle('hide', U); E.card.classList.toggle('hide', !U); E.mon.classList.toggle('hide', U); E.xp.classList.toggle('hide', U || !s.xp);
    E.tag.textContent = s.tag; E.big.innerHTML = [...s.big].map((c, i) => `<i style="--i:${i}">${c === ' ' ? '&nbsp;' : c}</i>`).join(''); E.name.innerHTML = s.name; E.name.style.top = U ? '320px' : '312px';
    if (U) { E.cImg.src = s.img; E.cName.textContent = s.cName; E.cSub.textContent = s.cSub; } else { E.mImg.src = s.img; E.mName.textContent = s.mon; }
    E.rw.innerHTML = s.rw.map(r => `<div><span class="ic">${gi(r[0])}</span><span><b>${r[1]}</b><small>${r[2]}</small></span></div>`).join('');
    const X = s.xp;
    if (X) {
      E.xl.textContent = X.label; E.xt.innerHTML = '<i></i>' + [.25, .5, .75].map(x => `<u style="left:${x * 100}%"></u>`).join(''); E.xf = E.xt.querySelector('i');
      E.xr.textContent = `${X.from} / ${X.pc}`;
      xpFinal = tr => { const f = E.xf; f.style.transition = tr ? 'width .5s ease-out' : 'none'; f.style.width = (X.nx > X.pc ? Math.max(4, (X.to - X.pc) / (X.nx - X.pc) * 100) : 100) + '%'; E.xr.textContent = X.nx > X.pc ? `${X.to} / ${X.nx}` : `${X.to} \u00b7 MAX`; E.xl.textContent = X.label + ' \u00b7 ' + X.rn + ' REACHED'; E.xp.classList.add('done'); };
    }
    el.classList.add('on'); lt = performance.now(); raf = requestAnimationFrame(loop);
    const hero = U ? E.card : E.hero;
    at(0, S.whoosh);
    at(350, () => hero.classList.add('on'));
    at(850, () => { hero.classList.remove('on'); hero.classList.add('settle'); E.flash.classList.add('on'); E.shk.classList.add('on'); E.r1.classList.add('on'); setTimeout(() => E.r2.classList.add('on'), 150); E.laurel.classList.add('on'); burst(500, 200, 90, cols); S.boom(); if (U) E.card.classList.add('rev'); E.tag.classList.add('on'); });
    at(1000, () => { E.big.classList.add('on'); E.rule.classList.add('on'); });
    at(1100, S.fan);
    at(1350, () => { E.name.classList.add('on'); S.chime(); burst(500, 360, 36, cols); });
    at(1500, () => { E.mon.classList.add('on'); S.pop(); });
    at(1700, () => { hero.classList.remove('settle'); hero.classList.add('float'); confetti(90, cols); embers(40, cols); });
    if (X) {
      at(1700, () => { E.xp.classList.add('on'); const f = E.xf; f.style.transition = 'none'; f.style.width = Math.max(0, (X.from - X.pv) / (X.pc - X.pv) * 100) + '%'; f.offsetWidth; f.style.transition = 'width .9s cubic-bezier(.2,.7,.2,1)'; f.style.width = '100%'; for (let i = 0; i < 8; i++) setTimeout(() => { if (open && !skip) S.tick(); }, i * 110); });
      at(2650, () => { const f = E.xf; f.style.transition = 'none'; f.style.width = '0%'; f.offsetWidth; xpFinal(true); burst(500, 430, 30, cols); S.pop(); });
    }
    s.rw.forEach((_, i) => at(2200 + i * 260, () => { const d = E.rw.children[i]; if (d) { d.classList.add('on'); S.pop(); } }));
    at(3300, () => { E.tap.classList.add('on'); done = true; confetti(50, cols); });
  }
  function skipAll() {
    skip = true; T.forEach(clearTimeout); T = [];
    for (const k of ['tag', 'big', 'rule', 'name', 'mon', 'laurel', 'xp', 'tap']) E[k].classList.add('on');
    const U = !E.card.classList.contains('hide'); if (U) E.card.className = 'card float rev'; else E.hero.className = 'hero float';
    [...E.rw.children].forEach(d => d.classList.add('on')); if (xpFinal) xpFinal(false); done = true;
  }
  return { show, isOpen: () => open };
})();
