// cutins.js: anime-style cut-ins for big casts, K.O.s and incoming beams, plus a camera push on every special.
// Ported from mockups/battle_cutins_v3.html. Visual only and offline only; the fight is frozen while a cut-in plays (game.js `cine`).
const CI = (() => {
  'use strict';
  const AS = 'assets/', clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k), easeOut = k => 1 - (1 - k) * (1 - k), ph = (t, a, b) => clamp((t - a) / (b - a)), back = k => { const c = 2.70158; return 1 + c * Math.pow(k - 1, 3) + 1.70158 * Math.pow(k - 1, 2); }, pick = a => a[Math.floor(Math.random() * a.length)], hz = (i, f) => Math.abs(Math.sin(i * 127.1 + f * 311.7) * 43758.5453) % 1;
  const DEF = { freq: 'rare', style: 'random', frame: 'random', danger: 'rare', push: 'on', hit: 'on', ko: 'on', rf: 'off' };
  const OK = { freq: ['off', 'rare', 'normal', 'often'], style: ['random', 'space', 'ride', 'panels', 'clones', 'card', 'scan', 'eyes'], frame: ['random', 'off', 'bars', 'iris', 'swoosh'], danger: ['off', 'rare', 'normal'], push: ['on', 'off'], hit: ['on', 'off'], ko: ['on', 'off'], rf: ['off', 'on'] };
  const O = { ...DEF };
  try { const s = JSON.parse(localStorage.getItem('pf_ci') || '{}'); for (const k in DEF) if (OK[k].includes(s[k])) O[k] = s[k]; } catch (e) { }
  const FREQ = { rare: { p: .34, gap: 20 }, normal: { p: 1, gap: 10 }, often: { p: 1, gap: 6 } }, DNG = { rare: { p: .5, gap: 14 }, normal: { p: 1, gap: 8 } };
  const EMO = { normal: '\u2B50', fire: '\uD83D\uDD25', water: '\uD83D\uDCA7', electric: '\u26A1', grass: '\uD83C\uDF43', ice: '\u2744', fighting: '\uD83D\uDC4A', poison: '\u2620', ground: '\uD83C\uDFDC', flying: '\uD83D\uDD4A', psychic: '\uD83D\uDD2E', bug: '\uD83D\uDC1B', rock: '\u26F0', ghost: '\uD83D\uDC7B', dragon: '\uD83D\uDC09', dark: '\uD83C\uDF11', steel: '\uD83D\uDEE1', fairy: '\u2728' };
  const SRC = (key, n) => ({ front: AS + 'front/' + n + '.gif', hg: AS + 'pose/hg/' + n + '.png', hgb: AS + 'pose/hgb/' + n + '.png', p3: AS + 'pose/p3/' + n + '.png', p4: AS + 'pose/p4/' + n + '.png', ani: AS + 'ani/' + n + '.gif', back: AS + 'pose/back/' + n + '.gif' }[key]);
  const CSS = `
#ciR{position:absolute;left:0;top:0;right:0;bottom:0;z-index:44;display:none;pointer-events:none;overflow:hidden;font-family:var(--uif,system-ui,"Segoe UI",sans-serif)}
#ciC{position:absolute;left:0;top:0;right:0;bottom:0;overflow:hidden}
#ciD{position:absolute;left:50%;top:0;width:960px;height:480px;margin-left:-480px}
#ciCv,#ciOv{position:absolute;left:0;top:0;width:960px;height:480px}
#ciR .cisp{position:absolute;left:0;top:0;max-width:none;transform-origin:50% 50%;image-rendering:pixelated;will-change:transform}
#ciFl{position:absolute;left:0;top:0;right:0;bottom:0;background:#fff;opacity:0;z-index:5}
#ciBt,#ciBb{position:absolute;left:0;right:0;height:56px;background:#000;z-index:6}
#ciBt{top:0;transform:translateY(-56px)}#ciBb{bottom:0;transform:translateY(56px)}
#ciIris{position:absolute;left:0;top:0;right:0;bottom:0;z-index:7;display:none}
#ciRing{position:absolute;left:50%;top:240px;border-radius:50%;z-index:8;transform:translate(-50%,-50%);display:none;background:linear-gradient(transparent calc(50% - 5px),#101018 calc(50% - 5px),#101018 calc(50% + 5px),transparent calc(50% + 5px)),linear-gradient(#e8362e 50%,#fff 50%);-webkit-mask:radial-gradient(circle closest-side,transparent calc(100% - 14px),#000 calc(100% - 13px));mask:radial-gradient(circle closest-side,transparent calc(100% - 14px),#000 calc(100% - 13px))}
#ciSw{position:absolute;left:50%;top:-60px;width:1700px;height:600px;margin-left:-850px;z-index:7;display:none}
#ciR .cirib{position:absolute;left:-40px;top:318px;width:1040px;height:96px;overflow:hidden;border-top:4px solid #fff;border-bottom:4px solid #fff;z-index:40;transform-origin:0 50%;box-shadow:0 0 30px 4px var(--g)}
#ciR .cirib b{position:absolute;left:84px;top:6px;font:900 54px/1 var(--uif,system-ui);font-style:italic;color:#fff;-webkit-text-stroke:2px #1a0610;paint-order:stroke fill;text-shadow:4px 4px 0 #1a0610;letter-spacing:2px;white-space:nowrap}
#ciR .cirib i{position:absolute;left:88px;top:68px;font:800 15px/1 var(--uif,system-ui);letter-spacing:6px;color:#ffe9a8;text-shadow:1px 1px 0 #1a0610}
#ciR .cipn{position:absolute;left:0;top:0;width:960px;height:480px;overflow:hidden;background:#07050f}
#ciR .cipn .cirays{position:absolute;width:1300px;height:1300px;opacity:.85}
#ciR .cipn .cidots{position:absolute;left:0;top:0;right:0;bottom:0;background:radial-gradient(circle,rgba(0,0,0,.35) 1.6px,transparent 2.2px) 0 0/10px 10px}
#ciR .cicap{position:absolute;padding:3px 9px;background:#fff;color:#111;font:900 13px/1.1 var(--uif,system-ui);letter-spacing:1px;border:2px solid #111;box-shadow:3px 3px 0 #111;z-index:30}
#ciR .cibig{position:absolute;left:0;top:0;white-space:nowrap;font:900 118px/1 var(--uif,system-ui);font-style:italic;color:#fff;-webkit-text-stroke:5px #1a0610;paint-order:stroke fill;text-shadow:8px 8px 0 #1a0610;z-index:45}
#ciR .cicw{position:absolute;left:350px;top:60px;width:260px;height:360px;perspective:1200px;z-index:30}
#ciR .cicw .cicard3{position:absolute;left:0;top:0;right:0;bottom:0;transform-style:preserve-3d}
#ciR .cicw .cibk,#ciR .cicw .cifc{position:absolute;left:0;top:0;right:0;bottom:0;border-radius:16px;backface-visibility:hidden;-webkit-backface-visibility:hidden;box-sizing:border-box}
#ciR .cicw .cibk{transform:rotateY(180deg);border:9px solid #e8d48a;background:radial-gradient(circle at 50% 50%,#fff 0 14%,#111 14% 17%,#e83a3a 17% 38%,#b01818 38% 100%);box-shadow:0 0 40px rgba(255,255,255,.35)}
#ciR .cicw .cifc{border:9px solid;border-image:linear-gradient(135deg,#fff3a8,#e0a020 40%,#fff3a8 60%,#c88a10) 1;border-image-slice:1;background:linear-gradient(#1a2048,#0b0f26);overflow:hidden;box-shadow:0 0 50px var(--g)}
#ciR .cicw .cihd{display:flex;align-items:center;gap:6px;padding:5px 7px;font:900 15px var(--uif,system-ui);background:linear-gradient(90deg,#2a3270,#10163a);color:#fff}
#ciR .cicw .cihd b{flex:1}#ciR .cicw .cihd span{font-size:12px;color:#ffd}#ciR .cicw .cihd em{width:24px;height:24px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-size:14px;border:2px solid #fff}
#ciR .cicw .ciart{position:relative;margin:4px 8px;height:190px;border:3px solid #e8d48a;overflow:hidden}
#ciR .cicw .ciholo{position:absolute;left:0;top:0;right:0;bottom:0;z-index:5;mix-blend-mode:screen;background:linear-gradient(115deg,transparent 30%,rgba(255,255,255,.6) 44%,rgba(255,120,255,.35) 52%,rgba(120,255,255,.3) 58%,transparent 70%);background-size:300% 100%}
#ciR .cicw .cimv{padding:4px 12px;display:flex;justify-content:space-between;font:900 18px var(--uif,system-ui);font-style:italic;color:#fff}
#ciR .cicw .cimv span{color:#ffd34d}
#ciR .cicw .cift{padding:2px 12px;font:700 11px var(--uif,system-ui);color:#9fb0e8;letter-spacing:2px}
#ciR .cihud{position:absolute;color:#5dffb2;font:700 15px/1.5 ui-monospace,Consolas,monospace;text-shadow:0 0 6px #0f8;z-index:35;letter-spacing:1px}
#ciR .cihud b{display:block;font-size:26px;color:#c8ffe6}
#ciR .cihud small{opacity:.7;font-size:11px;letter-spacing:3px}
#ciR .cieff{position:absolute;left:0;top:0;white-space:nowrap;font:900 56px/1 var(--uif,system-ui);font-style:italic;letter-spacing:2px;-webkit-text-stroke:3px #000;paint-order:stroke fill;z-index:40}
#ciR .ciins{position:absolute;left:30px;top:372px;color:#c8ffe6;font:800 13px/1.3 var(--uif,system-ui);letter-spacing:2px;z-index:35;padding-left:110px}
#ciR .ciins b{display:block;font-size:20px;color:#fff}#ciR .ciins i{color:#5dffb2;font-style:normal}
#ciR .ciclash{position:absolute;left:0;top:0;white-space:nowrap;font:900 130px/1 var(--uif,system-ui);font-style:italic;color:#fff;-webkit-text-stroke:6px #111;paint-order:stroke fill;text-shadow:9px 9px 0 #111,0 0 40px #fff;z-index:45}
#ciR .cinm{position:absolute;bottom:24px;font:900 28px/1 var(--uif,system-ui);font-style:italic;color:#fff;-webkit-text-stroke:2px #111;paint-order:stroke fill;text-shadow:3px 3px 0 #111;z-index:40}
#ciR .cinm small{display:block;font-size:13px;letter-spacing:4px}
#ciR .cidng{position:absolute;left:40px;top:150px;z-index:40;transform-origin:0 50%}
#ciR .cidng b{display:block;font:900 76px/1 var(--uif,system-ui);font-style:italic;letter-spacing:2px;color:#fff;-webkit-text-stroke:2px #1a0610;paint-order:stroke fill;text-shadow:5px 5px 0 #1a0610}
#ciR .cidng i{display:block;margin-top:4px;font:800 18px/1 var(--uif,system-ui);font-style:normal;letter-spacing:5px;color:#ffe9a8;text-shadow:2px 2px 0 #1a0610}
#ciR .ciwarn{position:absolute;left:0;top:0;font:900 100px/1 var(--uif,system-ui);font-style:italic;color:#ff3b3b;-webkit-text-stroke:3px #fff;paint-order:stroke fill;text-shadow:0 0 14px #ff3b3b;z-index:41}
#ciR .cisweat{position:absolute;left:0;top:0;width:30px;height:44px;background:linear-gradient(#e8fbff,#5ad0ff);border-radius:50% 50% 50% 50%/65% 65% 35% 35%;border:2px solid #0a4a7a;z-index:41}
.seg.ciwrap{flex-wrap:wrap;justify-content:flex-end;max-width:430px;border-radius:20px}`;
  let A = null, B = null, root, C, D, cv, g, ov, FL, BT, BB, IR, RG, SW, pend = null, lastAt = -99, lastId = '', dAt = -99, pushT = 0, pushX = 0;
  const S = { id: null, r: 0, a: 0, e: null, wp: 0, speed: 1, sh: 0, flash: 0, t: 0 };
  const fi = (f, sp, cost) => { const ty = f.kit.types[0] || 'normal', cl = colsOf(ty); return { k: f.p.name, n: f.p.name.toUpperCase(), ty, types: f.kit.types, c: [cl[1], cl[0]], sp: (sp || '').toUpperCase(), icon: EMO[ty] || '\u2B50', cost: cost || 0, hp: Math.round(f.hp) }; };
  const stars = Array.from({ length: 230 }, (_, i) => ({ a: hz(i, 1) * 6.283, r: hz(i, 2), sp: .5 + hz(i, 3) * 1.6, l: .04 + hz(i, 4) * .14, c: hz(i, 5) < .2 }));
  function mk(key, h, par, who) { const im = document.createElement('img'); im.className = 'cisp'; im.src = SRC(key, (who || A).k); im.style.height = h + 'px'; if (key === 'ani') im.style.imageRendering = 'auto'; (par || ov).appendChild(im); return im; }
  function div(cls, html, par, css) { const e = document.createElement('div'); e.className = cls; e.innerHTML = html || ''; if (css) e.style.cssText = css; (par || ov).appendChild(e); return e; }
  function put(e, x, y, s = 1, rot = 0, op = 1, flip = 0, fl2 = '', z = 0) { e.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%) rotate(${rot}deg) scale(${flip ? -s : s},${s})`; e.style.opacity = op; e.style.filter = fl2; e.style.zIndex = z; e.style.display = op <= .003 ? 'none' : 'block'; }
  const SIL = c => `brightness(0) invert(1) drop-shadow(0 0 10px ${c})`, GLOW = c => `drop-shadow(0 0 14px ${c})`;
  function warp(speed, alpha, tint, cx = 480, cy = 240, Rr) { const R = Rr || Math.hypot(cx, cy) + 60; g.lineCap = 'round'; for (const s of stars) { const q = (s.r * R + S.wp * s.sp * R * .8) % R, len = (4 + q * s.l * 2.2) * (.4 + speed * .6), ca = Math.cos(s.a), sa = Math.sin(s.a); g.globalAlpha = alpha * clamp(q / R * 1.6); g.strokeStyle = s.c ? (tint || '#ffd0d0') : '#d7ebff'; g.lineWidth = .6 + q / R * 2.2; g.beginPath(); g.moveTo(cx + ca * (q - len), cy + sa * (q - len)); g.lineTo(cx + ca * q, cy + sa * q); g.stroke(); } g.globalAlpha = 1; }
  function clear() { g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, 960, 480); }
  function ring(x, y, r0, r1, k, col, w = 6) { if (k <= 0 || k >= 1) return; g.globalAlpha = 1 - k; g.strokeStyle = col; g.lineWidth = w * (1 - k) + 1; g.beginPath(); g.arc(x, y, lerp(r0, r1, easeOut(k)), 0, 6.283); g.stroke(); g.globalAlpha = 1; }
  function bounds(im, cb) { // the visible box of a sprite; falls back to the whole image when the pixels cannot be read
    const go = () => { const w = im.naturalWidth, h = im.naturalHeight; if (!w) return; let r = { w, h, x0: 0, x1: w - 1, y0: 0, y1: h - 1, fx: w / 2 }; try { const cn = document.createElement('canvas'); cn.width = w; cn.height = h; const cx = cn.getContext('2d'); cx.drawImage(im, 0, 0); const px = cx.getImageData(0, 0, w, h).data; let y0 = h, y1 = 0, x0 = w, x1 = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (px[(y * w + x) * 4 + 3] > 40) { if (y < y0) y0 = y; if (y > y1) y1 = y; if (x < x0) x0 = x; if (x > x1) x1 = x; } if (y1 >= y0) { const bh = y1 - y0 + 1; let sx = 0, n = 0; for (let y = y0; y < y0 + Math.max(2, bh * .3); y++) for (let x = 0; x < w; x++) if (px[(y * w + x) * 4 + 3] > 40) { sx += x; n++; } r = { w, h, x0, x1, y0, y1, fx: n ? sx / n : (x0 + x1) / 2 }; } } catch (e) { } r.bw = r.x1 - r.x0 + 1; r.bh = r.y1 - r.y0 + 1; r.cx = (r.x0 + r.x1) / 2; r.cy = (r.y0 + r.y1) / 2; cb(r); };
    im.onload = go; if (im.complete && im.naturalWidth) go();
  }
  function beam(x0, x1, y, h, col, t) { const xa = Math.min(x0, x1), w = Math.abs(x1 - x0); if (w < 3) return; g.save(); const gv = g.createLinearGradient(0, y - h / 2, 0, y + h / 2); gv.addColorStop(0, col[0] + '00'); gv.addColorStop(.3, col[0]); gv.addColorStop(.5, '#fff'); gv.addColorStop(.7, col[0]); gv.addColorStop(1, col[0] + '00'); g.fillStyle = gv; g.shadowColor = col[1]; g.shadowBlur = 30; g.fillRect(xa, y - h / 2, w, h); g.shadowBlur = 0; g.strokeStyle = '#fff'; g.globalAlpha = .65; g.lineWidth = 3; const dir = x1 > x0 ? 1 : -1; for (let i = 0; i < 12; i++) { const q = (t * 900 + i * 83) % Math.max(1, w - 60), sx = x0 + dir * q, yy = y + (i % 5 - 2) * h * .16; g.beginPath(); g.moveTo(sx, yy); g.lineTo(sx + dir * 60, yy); g.stroke(); } g.restore(); }
  function sphere(x, y, R, ca, cb) { g.save(); g.shadowColor = '#fff'; g.shadowBlur = 40; for (const [side, col] of [[0, ca], [1, cb]]) { g.save(); g.beginPath(); g.rect(side ? x : x - R * 2, y - R * 2, R * 2, R * 4); g.clip(); const gr = g.createRadialGradient(x, y, R * .1, x, y, R); gr.addColorStop(0, '#fff'); gr.addColorStop(.5, col[1]); gr.addColorStop(2 / 2, col[0]); g.fillStyle = gr; g.beginPath(); g.arc(x, y, R, 0, 6.283); g.fill(); g.restore(); } g.restore(); }
  const ribbon = () => { const r = div('cirib', `<b>${A.sp}</b><i>${A.n}  /  ${A.ty.toUpperCase()}</i>`); r.style.background = `linear-gradient(100deg,#1a0610 0%,${A.c[0]} 40%,${A.c[1]} 60%,#1a0610 100%)`; r.style.setProperty('--g', A.c[0]); return r; };
  const slide = (e, k1, k2) => { e.style.transform = `translateX(${-1100 * (1 - ease(k1)) + 1100 * ease(k2)}px) skewY(-5deg)`; };
  const strip = (r, h, sl) => { const y0 = 240 - h / 2, y1 = 240 + h / 2; return [[0, y0 + sl], [960, y0 - sl], [960, y1 - sl], [0, y1 + sl]]; };
  function stripFill(pts, c0, c1, c2, rot) { g.save(); g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.clip(); const gr = g.createRadialGradient(480, 240, 10, 480, 240, 520); gr.addColorStop(0, c0); gr.addColorStop(.45, c1); gr.addColorStop(1, c2); g.fillStyle = gr; g.fillRect(0, 0, 960, 480); g.fillStyle = 'rgba(255,255,255,.16)'; for (let i = 0; i < 24; i++) { const a = i * .2618 + rot; g.beginPath(); g.moveTo(480, 240); g.lineTo(480 + Math.cos(a) * 900, 240 + Math.sin(a) * 900); g.lineTo(480 + Math.cos(a + .07) * 900, 240 + Math.sin(a + .07) * 900); g.closePath(); g.fill(); } g.restore(); g.strokeStyle = '#fff'; g.lineWidth = 7; g.shadowColor = c0; g.shadowBlur = 22; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); g.lineTo(pts[1][0], pts[1][1]); g.moveTo(pts[3][0], pts[3][1]); g.lineTo(pts[2][0], pts[2][1]); g.stroke(); g.shadowBlur = 0; }
  const poly = pts => `polygon(${pts.map(p => p[0] + 'px ' + p[1] + 'px').join(',')})`;
  const IDEAS = {};
  IDEAS.space = { dur0: 2.5, tgt: 1.9, bgc: '#02030a',
    init() { const e = S.e = {}; e.seq = ['hgb', 'p3', 'p4', 'hg', 'ani'].map(k => mk(k, 250)); e.echo = [0, 1, 2].map(() => mk('front', 300)); e.fin = mk('front', 300); e.rib = ribbon(); },
    frame(r) { const e = S.e, c = A.c; clear(); S.a = ease(ph(r, 0, .06)) * (1 - ease(ph(r, 2.3, 2.5))); S.speed = Math.max(.3, .35 + 5.5 * ease(ph(r, .1, 1.3)) - 4.8 * ease(ph(r, 1.7, 2.2)));
      g.fillStyle = '#02030a'; g.fillRect(0, 0, 960, 480); const gr = g.createRadialGradient(480, 240, 20, 480, 240, 520); gr.addColorStop(0, c[0] + '55'); gr.addColorStop(1, '#0000'); g.fillStyle = gr; g.fillRect(0, 0, 960, 480);
      warp(S.speed, .95, c[1]); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 10; i++) { const sp = 1200 + (i % 4) * 500, x = ((i * 173 + S.wp * sp * .35) % 1500) - 300, y = (i * 83) % 480; g.save(); g.translate(x, y); g.globalAlpha = .25 + (i % 3) * .12; const l = g.createLinearGradient(-260, 0, 0, 0); l.addColorStop(0, '#0000'); l.addColorStop(1, c[1]); g.fillStyle = l; g.fillRect(-260, -1.5, 260, 3); g.restore(); } g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
      const PATH = [[[-230, 300], [250, 110], [480, 400], [720, 130], [1190, 300]], [[1190, 170], [760, 390], [480, 90], [220, 380], [-230, 200]], [[300, 710], [130, 460], [430, 260], [190, 60], [300, -230]], [[660, -230], [830, 60], [560, 250], [800, 430], [660, 710]], [[-210, 650], [250, 340], [430, 430], [700, 140], [1170, -170]]];
      e.seq.forEach((im, i) => { const P = PATH[i], k = ph(r, .1 + i * .17, .56 + i * .17), act = k > 0 && k < 1, at = q => { const n = P.length - 1, s = clamp(q) * n, j = Math.min(n - 1, Math.floor(s)), f = s - j; return [lerp(P[j][0], P[j + 1][0], f), lerp(P[j][1], P[j + 1][1], f), P[j + 1][0] - P[j][0], P[j + 1][1] - P[j][1]]; }, [x, y, dx, dy] = at(k);
        if (act) { g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.lineJoin = 'round'; let px = x, py = y; for (let j = 1; j <= 12; j++) { const [tx, ty] = at(k - j * .012), f = 1 - j / 13; g.strokeStyle = c[1]; g.globalAlpha = .5 * f; g.lineWidth = 70 * f + 6; g.beginPath(); g.moveTo(px, py); g.lineTo(tx, ty); g.stroke(); g.strokeStyle = '#fff'; g.globalAlpha = .8 * f; g.lineWidth = 7 * f + 1; g.beginPath(); g.moveTo(px, py); g.lineTo(tx, ty); g.stroke(); px = tx; py = ty; } g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
        put(im, x, y, 1.15, Math.atan2(dy, Math.abs(dx)) * 57.3 * .35, act ? 1 : 0, dx > 0 ? 1 : 0, i < 2 ? SIL(c[1]) : i < 4 ? `brightness(1.4) saturate(1.4) ${GLOW(c[0])}` : '', i + 2); });
      const kf = ph(r, 1.25, 1.62), on = r >= 1.25, fs = on ? lerp(.25, 1, back(kf)) * (1 + .04 * Math.sin(r * 14) * ph(r, 1.7, 2.3)) : 0;
      put(e.fin, 480, 225, fs, 0, on ? 1 : 0, 0, r < 1.36 ? SIL(c[1]) : GLOW(c[0]), 20);
      e.echo.forEach((im, j) => { const dl = (j + 1) * .08, kk = ph(r, 1.25 + dl, 1.62 + dl), off = (j + 1) * -90 * (1 - ph(r, 1.7, 2.1)); put(im, 480 + off, 225 - (j + 1) * 14 * (1 - ph(r, 1.7, 2.1)), lerp(.25, 1, back(kk)), 0, r > 1.3 ? .38 / (j + 1) : 0, 0, SIL(c[0]), 19 - j); });
      ring(480, 225, 30, 700, ph(r, 1.25, 1.85), c[1], 10); S.flash = r >= 1.22 && r < 1.4 ? (1 - ph(r, 1.22, 1.4)) * .75 : 0; S.sh = r >= 1.25 ? 9 * Math.exp(-(r - 1.25) * 7) : 0; slide(e.rib, ph(r, 1.35, 1.6), ph(r, 2.2, 2.45)); } };
  IDEAS.ride = { dur0: 3.0, tgt: 2.1, bgc: '#02030a',
    init() { const e = S.e = {}; e.fr = mk('front', 300); e.rib = ribbon(); },
    frame(r) { const e = S.e, c = A.c, tri = t => 4 * Math.abs((((t % 1) + 1) % 1) - .5) - 1, vx = t => 480 + 270 * tri(t * 1.15), vy = t => 240 + 80 * tri(t * 1.7 + .3); clear(); S.a = ease(ph(r, 0, .08)) * (1 - ease(ph(r, 2.75, 3.0)));
      const run = 1 - ease(ph(r, 1.9, 2.2)); S.speed = run * (1.2 + 4.5 * ease(ph(r, .1, 1.0))) + .3 * (1 - run); const cx = vx(r), cy = vy(r);
      g.fillStyle = '#02030a'; g.fillRect(0, 0, 960, 480); const gr = g.createRadialGradient(cx, cy, 20, cx, cy, 560); gr.addColorStop(0, c[0] + '66'); gr.addColorStop(1, '#0000'); g.fillStyle = gr; g.fillRect(0, 0, 960, 480);
      warp(S.speed, .95, c[1], cx, cy, 1000);
      g.lineCap = 'round'; for (let j = 0; j < 7; j++) { const p = (S.wp * .2 + j / 7) % 1, age = p * .8, rx = vx(r - age), ry = vy(r - age), rad = 14 + 780 * p * p; g.globalAlpha = clamp(p * 3) * (1 - ph(p, .85, 1)) * .9 * clamp(run + .2); g.strokeStyle = j % 2 ? c[1] : c[0]; g.lineWidth = 1.5 + 7 * p; g.beginPath(); g.ellipse(rx, ry, rad, rad * .82, 0, 0, 6.283); g.stroke(); } g.globalAlpha = 1;
      g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 12; i++) { const a = i * .52 + S.wp * .05, q = ((S.wp * .5 * (.6 + i % 3 * .3) + i * .19) % 1), len = 60 + q * 340; g.globalAlpha = .4 * q * run; g.strokeStyle = c[1]; g.lineWidth = 1 + q * 3; g.beginPath(); g.moveTo(cx + Math.cos(a) * q * q * 820, cy + Math.sin(a) * q * q * 680); g.lineTo(cx + Math.cos(a) * (q * q * 820 + len * q), cy + Math.sin(a) * (q * q * 680 + len * q)); g.stroke(); } g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
      const bob = Math.sin(r * 7) * 5, fin = r >= 1.9, pop = fin ? 1 + .12 * Math.exp(-(r - 1.9) * 9) : 1;
      put(e.fr, 480, 250 + bob, 1.1 * pop, 0, 1, 0, r >= 1.9 && r < 1.98 ? SIL(c[1]) : GLOW(c[0]), 14);
      ring(480, 245, 30, 720, ph(r, 1.9, 2.5), c[1], 12); S.flash = r >= 1.88 && r < 2.08 ? (1 - ph(r, 1.88, 2.08)) * .8 : 0; S.sh = fin ? 10 * Math.exp(-(r - 1.9) * 7) : 1.6 * run; slide(e.rib, ph(r, 2.05, 2.3), ph(r, 2.7, 2.95)); } };
  IDEAS.panels = { dur0: 2.5, tgt: 1.9, bgc: '#07050f',
    init() { const e = S.e = {}; e.white = div('', null, null, 'position:absolute;left:0;top:0;width:960px;height:480px;background:#fff'); const polys = ['0px 0px,330px 0px,260px 480px,0px 480px', '338px 0px,640px 0px,570px 480px,268px 480px', '648px 0px,960px 0px,960px 480px,578px 480px'], cx = [170, 470, 810], cap = ['EYES OPEN...', 'POWER GATHERS!', 'HERE IT COMES!'], cp = [[16, 16], [350, 430], [690, 16]]; e.p = []; e.rays = [];
      polys.forEach((po, i) => { const p = div('cipn', '<div class="cirays"></div><div class="cidots"></div>', null, `clip-path:polygon(${po})`); const ry = p.firstChild; ry.style.left = (cx[i] - 650) + 'px'; ry.style.top = '-410px'; ry.style.background = `repeating-conic-gradient(from 0deg at 50% 50%,${A.c[0]} 0 3deg,#0000 3deg 9deg),radial-gradient(circle,${A.c[1]},${A.c[0]} 40%,#12081c 90%)`; e.rays.push(ry); div('cicap', cap[i], p, `left:${cp[i][0]}px;top:${cp[i][1]}px`); e.p.push(p); });
      e.im = [mk('front', 640, e.p[0]), mk('p3', 300, e.p[1]), mk('p4', 300, e.p[2])]; e.title = div('cibig', A.sp); e.title.style.color = A.c[1]; },
    frame(r) { const e = S.e, c = A.c; clear(); S.a = 1; const ent = [.1, .34, .58], dir = [[-960, 0], [0, -520], [960, 0]], pos = [[170, 360], [465, 262], [810, 262]]; let sh = 0;
      e.white.style.opacity = ease(ph(r, 0, .1)) * (1 - ease(ph(r, 2.2, 2.4)));
      e.p.forEach((p, i) => { const k = back(ph(r, ent[i], ent[i] + .3)), out = ease(ph(r, 2.05 + i * .07, 2.4 + i * .07)), dx = dir[i][0] ? dir[i][0] * (1 - k + out) : 0, dy = dir[i][1] ? dir[i][1] * (1 - k + out) : 0; p.style.transform = `translate(${dx}px,${dy}px)`; p.style.display = r >= ent[i] ? 'block' : 'none'; e.rays[i].style.transform = `rotate(${r * 25 * (i % 2 ? -1 : 1)}deg)`;
        const t = r - ent[i]; if (t > 0) sh += 10 * Math.exp(-t * 9); put(e.im[i], pos[i][0], pos[i][1], 1 + .1 * Math.max(0, t), 0, 1, 0, t < .09 ? SIL(c[1]) : GLOW(c[0]), 5); });
      S.sh = sh; const kt = ph(r, 1.2, 1.42); S.flash = r >= 1.18 && r < 1.38 ? (1 - ph(r, 1.18, 1.38)) * .8 : 0;
      const tw = e.title.offsetWidth || 520; e.title.style.transform = `translate(${480 - tw / 2}px,195px) rotate(-7deg) scale(${lerp(3, 1, back(kt))})`; e.title.style.opacity = r < 1.2 ? 0 : 1 - ease(ph(r, 2.0, 2.2)); } };
  IDEAS.clones = { dur0: 2.7, tgt: 2.0, bgc: '#03040c',
    init() { const e = S.e = {}; e.cl = ['front', 'hg', 'p3', 'p4', 'ani', 'front', 'hg', 'p4'].map(k => mk(k, 210)); e.main = mk('front', 300); e.rib = ribbon(); },
    frame(r) { const e = S.e, c = A.c; clear(); S.a = ease(ph(r, 0, .08)) * (1 - ease(ph(r, 2.5, 2.7))); S.speed = .6 + 2.5 * ease(ph(r, .3, 1.7)) - 2 * ease(ph(r, 2, 2.4));
      g.fillStyle = '#03040c'; g.fillRect(0, 0, 960, 480); let gr = g.createRadialGradient(480, 300, 10, 480, 300, 480); gr.addColorStop(0, c[0] + '66'); gr.addColorStop(1, '#0000'); g.fillStyle = gr; g.fillRect(0, 0, 960, 480); warp(S.speed, .8, c[1]);
      const rs = ease(ph(r, .1, .5)); g.save(); g.translate(480, 330); g.scale(1, .24); g.lineWidth = 8; g.strokeStyle = c[1]; g.globalAlpha = .9 * rs; g.beginPath(); g.arc(0, 0, 330 * rs, 0, 6.283); g.stroke(); g.lineWidth = 3; g.setLineDash([22, 16]); g.lineDashOffset = -r * 140; g.strokeStyle = c[0]; g.beginPath(); g.arc(0, 0, 260 * rs, 0, 6.283); g.stroke(); g.restore(); g.globalAlpha = 1;
      const lg = g.createLinearGradient(0, 0, 0, 330); lg.addColorStop(0, '#0000'); lg.addColorStop(1, c[0] + '44'); g.fillStyle = lg; g.fillRect(380, 0, 200, 330);
      const sp = ease(ph(r, .3, .8)), conv = ease(ph(r, 1.7, 2.0)), th = 2 * r + 3.4 * r * r, w = 2 + 6.8 * r;
      e.cl.forEach((im, i) => { const t = i * Math.PI / 4 + th, rf = sp * (1 - conv), x = 480 + 330 * Math.cos(t) * rf, y = 290 + 75 * Math.sin(t) * rf - 50, dp = (Math.sin(t) + 1) / 2, s = (.5 + .7 * dp) * (1 - conv * .5); const flick = w > 8 && ((i + Math.floor(r * 30)) % 2 === 0); put(im, x, y, s, Math.cos(t) * 6, sp > .02 ? 1 - conv * .5 : 0, Math.cos(t) > 0 ? 0 : 1, flick ? SIL(c[1]) : `brightness(${.55 + .6 * dp}) ${GLOW(c[0])}`, Math.round(dp * 10) + 6); });
      const pu = 1 + .28 * ease(ph(r, 2.0, 2.2)) * (1 - ph(r, 2.2, 2.6)); put(e.main, 480, 250, pu, 0, 1, 0, conv > .5 ? GLOW(c[1]) : '', 5);
      ring(480, 250, 20, 640, ph(r, 1.95, 2.5), c[1], 12); S.flash = r >= 1.95 && r < 2.15 ? (1 - ph(r, 1.95, 2.15)) * .7 : 0; S.sh = r >= 1.95 ? 10 * Math.exp(-(r - 1.95) * 7) : 0; slide(e.rib, ph(r, 2.05, 2.3), ph(r, 2.5, 2.7)); } };
  IDEAS.card = { dur0: 2.7, tgt: 2.0, bgc: '#04050e',
    init() { const e = S.e = {}; const dmg = A.cost ? `KI ${A.cost}` : 'ULT';
      e.w = div('cicw', `<div class="cicard3"><div class="cibk"></div><div class="cifc"><div class="cihd"><b>${A.n}</b><span>HP ${A.hp}</span><em style="background:${A.c[0]}">${A.icon}</em></div><div class="ciart" style="background:radial-gradient(circle at 50% 60%,${A.c[1]},${A.c[0]} 45%,#0b0f26 100%)"><div class="ciholo"></div></div><div class="cimv"><b>${A.sp}</b><span>${dmg}</span></div><div class="cift">${A.ty.toUpperCase()} TYPE  *  SPECIAL</div></div></div>`); e.w.style.setProperty('--g', A.c[0]);
      e.c3 = e.w.firstChild; e.holo = e.w.querySelector('.ciholo'); e.art = e.w.querySelector('.ciart'); e.im = mk('ani', 185, e.art); put(e.im, 100, 100, 1, 0, 1, 0, '', 1); },
    frame(r) { const e = S.e, c = A.c; clear(); S.a = ease(ph(r, 0, .1)) * (1 - ease(ph(r, 2.4, 2.7)));
      g.fillStyle = '#04050e'; g.fillRect(0, 0, 960, 480); g.save(); g.translate(480, 240); g.rotate(r * .5); for (let i = 0; i < 20; i++) { g.rotate(Math.PI / 10); g.fillStyle = i % 2 ? c[0] + '55' : c[1] + '22'; g.beginPath(); g.moveTo(0, 0); g.lineTo(900, -60); g.lineTo(900, 60); g.closePath(); g.fill(); } g.restore();
      const vg = g.createRadialGradient(480, 240, 120, 480, 240, 620); vg.addColorStop(0, '#0000'); vg.addColorStop(1, '#000c'); g.fillStyle = vg; g.fillRect(0, 0, 960, 480);
      const kf = ease(ph(r, .15, .85)), sl = ph(r, .85, 1.0), out = ease(ph(r, 1.9, 2.4)); let s = lerp(3.4, 1.35, kf), y = lerp(-380, 0, kf), dg = lerp(540, 0, kf), z = lerp(-30, 0, kf); if (r >= .85) s = lerp(1.35, 1, sl * sl);
      const fl2 = r >= 1.0 ? Math.sin(r * 3) * 4 : 0, x = -430 * out; y += -170 * out + fl2; s *= 1 - .8 * out; z -= 60 * out;
      e.c3.style.transform = `translate3d(${x}px,${y}px,0) rotateY(${dg}deg) rotateZ(${z}deg) scale(${s})`; e.w.style.opacity = 1 - ph(r, 2.3, 2.4); e.holo.style.backgroundPosition = ((r * 60) % 300) + '% 0';
      ring(480, 400, 30, 520, ph(r, .95, 1.5), c[1], 10); ring(480, 400, 10, 380, ph(r, 1.0, 1.6), '#fff', 4); S.flash = r >= .95 && r < 1.1 ? (1 - ph(r, .95, 1.1)) * .55 : 0; S.sh = r >= .95 ? 14 * Math.exp(-(r - .95) * 8) : 0; } };
  IDEAS.scan = { dur0: 2.8, tgt: 2.1, bgc: '#02100f',
    init() { const e = S.e = {}; const ef = effect(A.ty, B.types); e.gr = mk('front', 250, null, B); e.col = mk('front', 250, null, B);
      e.l = div('cihud', `<small>TARGET</small><b>${B.n}</b><small>TYPE</small><b>${B.icon} ${B.ty.toUpperCase()}</b><small>HP</small><b>${B.hp}</b>`, null, 'left:40px;top:140px');
      e.r = div('cihud', '', null, 'right:40px;top:140px;text-align:right;left:auto;width:260px'); e.r.innerHTML = `<small>RANGE</small><b id="ciRng">640 m</b><small>CASTER</small><b>${A.n}</b><small>KI</small><b>${A.cost || 100}</b>`; e.rng = e.r.querySelector('#ciRng');
      e.eff = div('cieff', ef > 1 ? 'SUPER EFFECTIVE' : ef === 0 ? 'NO EFFECT' : ef < 1 ? 'NOT VERY EFFECTIVE' : 'NORMAL HIT'); e.eff.style.color = ef > 1 ? '#ff5a3a' : ef < 1 ? '#9fb0ff' : '#fff';
      e.ins = div('ciins', `<small>CASTING</small><b>${A.sp}</b><i>${A.ty.toUpperCase()}</i>`); e.back = mk('back', 130); put(e.back, 70, 420, 1, 0, 1, 0, '', 36); },
    frame(r) { const e = S.e; clear(); S.a = ease(ph(r, 0, .08)); const G = '#5dffb2', zz = 1 + 2.2 * ease(ph(r, 2.4, 2.75)), lk = r > 1.5;
      ov.style.transformOrigin = cv.style.transformOrigin = '480px 245px'; ov.style.transform = cv.style.transform = `scale(${zz})`;
      g.fillStyle = '#02100f'; g.fillRect(0, 0, 960, 480); g.strokeStyle = '#0f4a3a'; g.lineWidth = 1; g.globalAlpha = .55; const o = (r * 30) % 48; for (let x = -o; x < 960; x += 48) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 480); g.stroke(); } for (let y = 0; y < 480; y += 48) { g.beginPath(); g.moveTo(0, y); g.lineTo(960, y); g.stroke(); } g.globalAlpha = .12; g.fillStyle = '#000'; for (let y = 0; y < 480; y += 3) g.fillRect(0, y, 960, 1); g.globalAlpha = 1;
      const col = lk ? '#ff4a4a' : G; g.strokeStyle = col; g.fillStyle = col; g.save(); g.translate(480, 245); g.rotate(r * .7); g.lineWidth = 2; for (let i = 0; i < 72; i++) { g.rotate(Math.PI / 36); g.beginPath(); g.moveTo(190, 0); g.lineTo(190 + (i % 6 ? 8 : 20), 0); g.stroke(); } g.restore(); g.save(); g.translate(480, 245); g.rotate(-r * .5); g.setLineDash([18, 10]); g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 158, 0, 6.283); g.stroke(); g.restore();
      const hs = lerp(460, 150, ease(ph(r, .1, .9))), L = 44; g.lineWidth = 5; for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const x = 480 + sx * hs, y = 245 + sy * hs * .82; g.beginPath(); g.moveTo(x, y - sy * L); g.lineTo(x, y); g.lineTo(x - sx * L, y); g.stroke(); }
      g.lineWidth = 2; g.beginPath(); g.moveTo(454, 245); g.lineTo(472, 245); g.moveTo(488, 245); g.lineTo(506, 245); g.moveTo(480, 219); g.lineTo(480, 237); g.moveTo(480, 253); g.lineTo(480, 271); g.stroke();
      const ks = ph(r, .7, 1.5); if (ks > 0 && ks < 1) { const y = 245 - 130 + 260 * ks, lg = g.createLinearGradient(0, y - 28, 0, y); lg.addColorStop(0, '#0000'); lg.addColorStop(1, G + 'aa'); g.fillStyle = lg; g.fillRect(330, y - 28, 300, 28); g.fillStyle = '#c8ffe6'; g.fillRect(330, y - 1, 300, 3); }
      put(e.gr, 480, 248, 1, 0, ph(r, .3, .5), 0, 'brightness(.55) sepia(1) hue-rotate(80deg) saturate(5) contrast(1.2)', 5); put(e.col, 480, 248, 1, 0, ks > 0 ? 1 : 0, 0, '', 6); e.col.style.clipPath = `inset(0 0 ${(1 - ks) * 100}% 0)`;
      e.l.querySelectorAll('small,b').forEach((n, i) => n.style.opacity = ph(r, .3 + i * .12, .42 + i * .12)); e.r.querySelectorAll('small,b').forEach((n, i) => n.style.opacity = ph(r, .5 + i * .12, .62 + i * .12)); e.rng.textContent = Math.round(lerp(640, 120, ease(ph(r, .4, 1.8)))) + ' m';
      const ke = ph(r, 1.5, 1.75); e.eff.style.opacity = r < 1.5 ? 0 : 1 - ph(r, 2.3, 2.4); const ew = e.eff.offsetWidth || 560; e.eff.style.transform = `translate(${600 - ew / 2}px,396px) rotate(-3deg) scale(${lerp(2.6, 1, back(ke))})`;
      e.ins.style.opacity = ph(r, .9, 1.1); e.back.style.opacity = ph(r, .9, 1.1); S.flash = (r >= 1.5 && r < 1.65 ? (1 - ph(r, 1.5, 1.65)) * .35 : 0) + (r >= 2.55 ? ph(r, 2.55, 2.8) * .9 : 0); S.sh = r >= 1.5 ? 8 * Math.exp(-(r - 1.5) * 9) : 0; } };
  IDEAS.clash = { dur0: 2.5, tgt: 1.8, bgc: '#03040c',
    init() { const e = S.e = {}; e.a = [0, 1, 2, 3].map(() => mk('front', 260, null, A)); e.b = [0, 1, 2, 3].map(() => mk('front', 260, null, B)); e.t = div('ciclash', 'CLASH!'); e.na = div('cinm', `<small>${A.ty.toUpperCase()}</small>${A.n}`, null, 'left:40px'); e.nb = div('cinm', `<small>${B.ty.toUpperCase()}</small>${B.n}`, null, 'right:40px;text-align:right'); e.crack = Array.from({ length: 12 }, (_, i) => [480 + (i % 2 ? 1 : -1) * (10 + hz(i, 7) * 40), i * 40 + hz(i, 8) * 20]); },
    frame(r) { const e = S.e, ca = A.c, cb = B.c; clear(); S.a = ease(ph(r, 0, .06)) * (1 - ease(ph(r, 2.2, 2.5)));
      const wk = ease(ph(r, 0, .18)); g.fillStyle = '#03040c'; g.fillRect(0, 0, 960, 480);
      g.save(); g.translate(-600 * (1 - wk), 0); let gr = g.createLinearGradient(0, 0, 560, 0); gr.addColorStop(0, '#0a0a18'); gr.addColorStop(1, ca[0] + 'aa'); g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.lineTo(600, 0); g.lineTo(360, 480); g.lineTo(0, 480); g.closePath(); g.fill(); g.restore();
      g.save(); g.translate(600 * (1 - wk), 0); gr = g.createLinearGradient(960, 0, 400, 0); gr.addColorStop(0, '#0a0a18'); gr.addColorStop(1, cb[0] + 'aa'); g.fillStyle = gr; g.beginPath(); g.moveTo(600, 0); g.lineTo(960, 0); g.lineTo(960, 480); g.lineTo(360, 480); g.closePath(); g.fill(); g.restore();
      g.lineCap = 'round'; for (let i = 0; i < 44; i++) { const y = (i * 37) % 480, sp = 700 * (.6 + (i % 3) * .3), len = 110 + (i % 4) * 40, q = ((S.t * sp + i * 97) % 700); g.lineWidth = 1 + i % 3; g.globalAlpha = .55; g.strokeStyle = ca[1]; const xa = q - 100; if (xa < 620) { g.beginPath(); g.moveTo(xa, y); g.lineTo(xa + len, y); g.stroke(); } g.strokeStyle = cb[1]; const xb = 960 - q + 100; if (xb > 340) { g.beginPath(); g.moveTo(xb, y); g.lineTo(xb - len, y); g.stroke(); } } g.globalAlpha = 1;
      const kc = ease(ph(r, .1, 1.0)), kc2 = kc * kc, rec = easeOut(ph(r, 1.0, 1.55)); let ax = lerp(-170, 400, kc2), bx = lerp(1130, 560, kc2); ax = lerp(ax, 240, rec); bx = lerp(bx, 720, rec);
      const imp = r >= 1.0, rot = imp ? -8 * Math.exp(-(r - 1) * 4) : 0;
      e.a.forEach((im, j) => put(im, ax - j * (1 - rec) * 70, 260, 1.0, rot, j === 0 ? 1 : (r > .15 ? .3 / j : 0), 1, j === 0 ? (imp && r < 1.12 ? SIL('#fff') : GLOW(ca[0])) : SIL(ca[0]), 9 - j));
      e.b.forEach((im, j) => put(im, bx + j * (1 - rec) * 70, 260, 1.0, -rot, j === 0 ? 1 : (r > .15 ? .3 / j : 0), 0, j === 0 ? (imp && r < 1.12 ? SIL('#fff') : GLOW(cb[0])) : SIL(cb[0]), 9 - j));
      if (imp) { const q = r - 1; ring(480, 250, 10, 520, ph(q, 0, .5), '#fff', 12); ring(480, 250, 10, 380, ph(q, .08, .55), ca[1], 8); ring(480, 250, 10, 380, ph(q, .12, .6), cb[1], 8); g.globalCompositeOperation = 'lighter'; g.strokeStyle = '#fff'; g.lineWidth = 6; g.shadowColor = '#fff'; g.shadowBlur = 22; g.globalAlpha = 1 - ph(q, .5, .9); g.beginPath(); g.moveTo(600, 0); e.crack.forEach((p, i) => g.lineTo(lerp(600 - i * 20, 360, i / 11) + p[0] - 480 + (i % 2 ? -18 : 18), p[1])); g.lineTo(360, 480); g.stroke(); g.shadowBlur = 0; g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
      const kt = ph(r, 1.05, 1.3), tw = e.t.offsetWidth || 560; e.t.style.opacity = r < 1.05 ? 0 : 1 - ease(ph(r, 2.0, 2.2)); e.t.style.transform = `translate(${480 - tw / 2}px,150px) rotate(-6deg) scale(${lerp(3, 1, back(kt))})`; e.na.style.opacity = e.nb.style.opacity = ph(r, .1, .3);
      S.flash = r >= 1.0 && r < 1.2 ? (1 - ph(r, 1.0, 1.2)) * .85 : 0; S.sh = r >= 1.0 ? 16 * Math.exp(-(r - 1) * 6) : 0; } };
  IDEAS.eyes = { dur0: 1.9, tgt: 1.5, bgc: 'rgba(0,0,0,.84)',
    init() { const e = S.e = {}; e.box = div('', null, null, 'position:absolute;left:0;top:0;width:960px;height:480px;overflow:hidden;z-index:5'); e.im = mk('front', 300, e.box); e.hd = null; bounds(e.im, b => { e.hd = b; b.s = clamp(640 / b.bh, 4, 22); b.fy = b.y0 + b.bh * .33; e.im.style.height = (b.h * b.s) + 'px'; });
      e.gl = div('', '<i style="position:absolute;left:50%;top:50%;width:230px;height:6px;transform:translate(-50%,-50%);background:linear-gradient(90deg,#0000,#fff,#0000)"></i><i style="position:absolute;left:50%;top:50%;width:6px;height:230px;transform:translate(-50%,-50%);background:linear-gradient(#0000,#fff,#0000)"></i><i style="position:absolute;left:50%;top:50%;width:70px;height:70px;transform:translate(-50%,-50%);border-radius:50%;background:radial-gradient(circle,#fff 25%,rgba(255,255,255,.5) 50%,#0000 72%)"></i>', e.box, 'position:absolute;left:0;top:0;width:240px;height:240px;z-index:9;opacity:0');
      e.sw = div('', null, e.box, 'position:absolute;top:-60px;width:120px;height:600px;background:linear-gradient(90deg,#0000,rgba(255,255,255,.75),#0000);opacity:0;z-index:8;transform:skewX(-20deg)'); },
    frame(r) { const e = S.e, c = A.c; clear(); S.a = ease(ph(r, 0, .05)) * (1 - ease(ph(r, 1.75, 1.9)));
      const op = ease(ph(r, .05, .3)), sn = 1 - ease(ph(r, 1.5, 1.68)), h = 340 * op * sn, pts = strip(r, h, 22);
      g.fillStyle = 'rgba(0,0,0,.84)'; g.fillRect(0, 0, 960, 480); g.strokeStyle = '#fff'; g.lineWidth = 1; for (let i = 0; i < 40; i++) { const a = i * .157 + r * .2, r0 = 130 + (i % 5) * 40; g.globalAlpha = .07 + (i % 4) * .03; g.beginPath(); g.moveTo(480 + Math.cos(a) * r0, 240 + Math.sin(a) * r0 * .6); g.lineTo(480 + Math.cos(a) * 700, 240 + Math.sin(a) * 700 * .6); g.stroke(); } g.globalAlpha = 1;
      if (h > 2) stripFill(pts, c[1], c[0], '#12081c', r * .35); e.box.style.clipPath = poly(pts);
      const zoom = 1 + .1 * ph(r, .3, 1.5) + .2 * ease(ph(r, 1.0, 1.1)) * (1 - ease(ph(r, 1.2, 1.5))), H = e.hd; if (H) put(e.im, 480 + (H.w / 2 - H.fx) * H.s * zoom, 240 + (H.h / 2 - H.fy) * H.s * zoom, zoom, 0, op > .02 ? 1 : 0, 0, '', 5); else put(e.im, 480, 240, 1, 0, 0);
      const t = r - .62, g1 = t > 0 && t < .5 ? Math.sin(Math.PI * t / .5) : 0; e.gl.style.opacity = g1; e.gl.style.transform = `translate(380px,112px) scale(${.4 + g1}) rotate(${t * 60}deg)`;
      const ts = ph(r, .8, 1.15); e.sw.style.left = lerp(-200, 1100, ts) + 'px'; e.sw.style.opacity = ts > 0 && ts < 1 ? 1 : 0;
      if (r >= 1.5) { const k = ph(r, 1.5, 1.9); g.strokeStyle = '#fff'; g.lineWidth = 2; for (let i = 0; i < 36; i++) { const a = i * .1745, r0 = 40 + k * 500; g.globalAlpha = .7 * (1 - k); g.beginPath(); g.moveTo(480 + Math.cos(a) * r0, 240 + Math.sin(a) * r0 * .7); g.lineTo(480 + Math.cos(a) * (r0 + 90), 240 + Math.sin(a) * (r0 + 90) * .7); g.stroke(); } g.globalAlpha = 1; }
      S.flash = r >= 1.5 && r < 1.64 ? (1 - ph(r, 1.5, 1.64)) * .55 : 0; S.sh = r >= 1.5 ? 6 * Math.exp(-(r - 1.5) * 9) : 0; } };
  IDEAS.struggle = { dur0: 3.5, tgt: 2.3, bgc: '#080a1a',
    init() { const e = S.e = {}; e.a = mk('front', 230); e.b = mk('front', 230, null, B); e.t = div('ciclash', 'BEAM STRUGGLE!'); e.t.style.fontSize = '84px'; e.t2 = div('ciclash', 'BREAKTHROUGH!'); e.t2.style.fontSize = '84px'; e.t2.style.color = A.c[1]; },
    frame(r) { const e = S.e, ca = A.c, cb = B.c; clear(); S.a = ease(ph(r, 0, .08)) * (1 - ease(ph(r, 3.25, 3.5)));
      const bg = g.createLinearGradient(0, 0, 0, 480); bg.addColorStop(0, '#05070f'); bg.addColorStop(1, '#1a1030'); g.fillStyle = bg; g.fillRect(0, 0, 960, 480); g.fillStyle = '#0c0a18'; g.fillRect(0, 400, 960, 80);
      const osc = (55 * Math.sin(r * 6.5) * ph(r, .6, 1) + 25 * Math.sin(r * 17) * ph(r, .8, 1.2)) * (1 - ph(r, 2.1, 2.4)), mid = 480 + osc + 220 * ease(ph(r, 2.1, 2.7)), Y = 290, boom = r >= 2.72, la = ph(r, .25, .7), h = 64 + 10 * Math.sin(r * 30);
      if (la > 0) { beam(235, boom ? lerp(mid, 1000, ease(ph(r, 2.72, 3.0))) : lerp(235, mid, la), Y, h * (boom ? 1.4 : 1), ca, r); if (!boom) beam(725, lerp(725, mid, la), Y, h, cb, r + .3); }
      if (la >= 1 && !boom) { const R = 30 + 26 * ph(r, .7, 1.3) + 5 * Math.sin(r * 40), fr = Math.floor(r * 24); sphere(mid, Y, R, ca, cb); g.save(); g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.shadowColor = '#fff'; g.shadowBlur = 14; for (let i = 0; i < 7; i++) { const an = hz(i, fr) * 6.283, len = 90 + hz(i + 9, fr) * 130; g.beginPath(); g.moveTo(mid + Math.cos(an) * R, Y + Math.sin(an) * R); for (let j = 1; j <= 5; j++) { const d2 = R + len * j / 5, jt = (hz(i * 5 + j, fr) - .5) * 34; g.lineTo(mid + Math.cos(an) * d2 - Math.sin(an) * jt, Y + Math.sin(an) * d2 + Math.cos(an) * jt); } g.stroke(); } g.restore(); g.fillStyle = '#fff'; for (let i = 0; i < 18; i++) { const an = i * .349 + r * 3, dd = R + ((r * 300 + i * 53) % 170); g.globalAlpha = 1 - (dd - R) / 170; g.beginPath(); g.arc(mid + Math.cos(an) * dd, Y + Math.sin(an) * dd, 3, 0, 6.283); g.fill(); } g.globalAlpha = 1; }
      const bo = ease(ph(r, .45, .7)) * (1 - ease(ph(r, 2.9, 3.1))); if (bo > .01) { const x0 = 230, w = 500, y = 34, sh = clamp((mid - 235) / 490); g.save(); g.globalAlpha = bo; g.fillStyle = '#111'; g.fillRect(x0, y, w, 16); g.fillStyle = ca[0]; g.fillRect(x0, y, w * sh, 16); g.fillStyle = cb[0]; g.fillRect(x0 + w * sh, y, w * (1 - sh), 16); g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(x0, y, w, 16); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x0 + w * sh, y - 8); g.lineTo(x0 + w * sh + 8, y + 8); g.lineTo(x0 + w * sh, y + 24); g.lineTo(x0 + w * sh - 8, y + 8); g.closePath(); g.fill(); g.font = '900 15px system-ui'; g.textAlign = 'right'; g.fillText(A.n, x0 - 10, y + 14); g.textAlign = 'left'; g.fillText(B.n, x0 + w + 10, y + 14); g.restore(); }
      put(e.a, 140 - (boom ? 0 : 4 * Math.sin(r * 40)), 300, 1, 0, 1, 1, GLOW(ca[0]), 9);
      const fp = ph(r, 2.72, 3.3); put(e.b, boom ? 820 + 600 * ease(fp) : 820 + 4 * Math.sin(r * 40), boom ? 300 - 260 * ease(fp) : 300, 1, boom ? 540 * fp : 0, boom ? 1 - ph(fp, .7, 1) : 1, 0, GLOW(cb[0]), 9);
      if (boom) { ring(780, 290, 20, 640, ph(r, 2.72, 3.3), '#fff', 12); ring(780, 290, 20, 480, ph(r, 2.78, 3.3), ca[1], 8); }
      const tw = e.t.offsetWidth || 640, k1 = ph(r, .25, .5); e.t.style.opacity = r < .25 ? 0 : 1 - ph(r, 1.3, 1.5); e.t.style.transform = `translate(${480 - tw / 2}px,70px) rotate(-5deg) scale(${lerp(3, 1, back(k1))})`;
      const tw2 = e.t2.offsetWidth || 640, k2 = ph(r, 2.72, 2.95); e.t2.style.opacity = r < 2.72 ? 0 : 1 - ease(ph(r, 3.1, 3.3)); e.t2.style.transform = `translate(${480 - tw2 / 2}px,70px) rotate(-5deg) scale(${lerp(3, 1, back(k2))})`;
      S.flash = r >= 2.7 && r < 2.95 ? .9 * (1 - ph(r, 2.7, 2.95)) : 0; S.sh = boom ? 18 * Math.exp(-(r - 2.72) * 6) : 4 + 10 * ph(r, .6, 2.1); } };
  IDEAS.danger = { dur0: 1.6, tgt: 1.3, bgc: '#03040b',
    init() { const e = S.e = {}; e.box = div('', null, null, 'position:absolute;left:0;top:0;width:960px;height:480px;overflow:hidden;z-index:5'); e.im = mk('front', 300, e.box, B); e.hd = null; bounds(e.im, b => { e.hd = b; b.s = clamp(Math.min(270 / b.bh, 420 / b.bw), 2, 22); e.im.style.height = (b.h * b.s) + 'px'; });
      e.sw = div('', null, e.box, 'position:absolute;top:-60px;width:120px;height:600px;background:linear-gradient(90deg,#0000,rgba(255,255,255,.75),#0000);opacity:0;z-index:8;transform:skewX(-20deg)'); e.tx = div('cidng', `<b>DANGER!</b><i>${A.sp} INCOMING</i>`); e.wn = div('ciwarn', '!!'); e.sd = div('cisweat', ''); },
    frame(r) { const e = S.e; clear(); S.a = ease(ph(r, 0, .06)) * (1 - ease(ph(r, 1.45, 1.6))); S.speed = 3;
      g.fillStyle = '#03040b'; g.fillRect(0, 0, 960, 480); let gr = g.createRadialGradient(630, 240, 10, 630, 240, 380); gr.addColorStop(0, 'rgba(255,40,60,.42)'); gr.addColorStop(1, 'rgba(255,40,60,0)'); g.fillStyle = gr; g.fillRect(0, 0, 960, 480); warp(S.speed, .9, '#ffd0d0');
      const op = ease(ph(r, .08, .3)), sn = 1 - ease(ph(r, 1.35, 1.5)), h = 300 * op * sn, pts = strip(r, h, 22); if (h > 2) stripFill(pts, '#ff2a3a', '#b01020', '#1a0610', r * .5); e.box.style.clipPath = poly(pts);
      const kp = ph(r, .18, .42), H = e.hd, zoom = lerp(.5, 1, back(kp)) * (1 + .06 * ph(r, .6, 1.3)), shk = Math.sin(r * 70) * 2.4 * kp; if (H) put(e.im, 640 + (1 - kp) * 160 + shk + (H.w / 2 - H.cx) * H.s * zoom, 250 + Math.abs(shk) + (H.h / 2 - H.cy) * H.s * zoom, zoom, 0, op > .02 ? 1 : 0, 0, 'drop-shadow(0 0 18px #ff3b3b) brightness(1.1)', 5); else put(e.im, 640, 250, 1, 0, 0);
      const kt = ph(r, .2, .45) * (1 - ph(r, 1.3, 1.45)); e.tx.style.opacity = kt; e.tx.style.transform = `translateX(${(1 - back(clamp(kt))) * -80}px) skewY(-6deg)`;
      const wk = ph(r, .3, .48) * (1 - ph(r, 1.25, 1.4)); e.wn.style.opacity = wk; e.wn.style.transform = `translate(${430}px,${60 - 8 * wk}px) rotate(-8deg) scale(${.7 + .5 * back(clamp(wk))})`;
      const sw2 = ph(r, .4, .6) * (1 - ph(r, 1.25, 1.4)); e.sd.style.opacity = sw2; e.sd.style.transform = `translate(${800}px,${120 + 14 * sw2}px)`;
      const ts = ph(r, .5, .85); e.sw.style.left = lerp(-200, 1100, ts) + 'px'; e.sw.style.opacity = ts > 0 && ts < 1 ? 1 : 0;
      S.flash = r >= .06 && r < .16 ? (1 - ph(r, .06, .16)) * .7 : 0; S.sh = r >= .2 ? 4 : 0; } };
  function framing(t, c) { const F = c.fr, q = c.dur, k = F !== 'off' ? ease(ph(t, 0, .12)) * (1 - ease(ph(t, q - .25, q))) : 0; BT.style.transform = `translateY(${-(1 - k) * 56}px)`; BB.style.transform = `translateY(${(1 - k) * 56}px)`; let vis = 1;
    if (F === 'iris' && t < .36) { const R = t < .14 ? lerp(760, 0, ease(t / .14)) : lerp(0, 760, ease((t - .14) / .22)); vis = t < .14 ? 0 : 1; IR.style.display = 'block'; IR.style.background = `radial-gradient(circle at 50% 240px,transparent ${R}px,#0a0a14 ${R + 1}px)`; RG.style.display = R > 2 && R < 750 ? 'block' : 'none'; RG.style.width = RG.style.height = (2 * R + 28) + 'px'; } else { IR.style.display = RG.style.display = 'none'; }
    if (F === 'swoosh' && t < .3) { const x = lerp(-2100, 2100, ease(t / .3)); SW.style.display = 'block'; SW.style.background = `linear-gradient(90deg,#fff 0,#fff 3%,${A.c[0]} 3%,${A.c[0]} 97%,#fff 97%)`; SW.style.transform = `translateX(${x}px) skewX(-20deg)`; vis = t < .14 ? 0 : 1; } else SW.style.display = 'none';
    return vis; }
  const rf = () => O.rf === 'on';
  function draw(c) { // called every frame while the fight is frozen on a cut-in
    const q = IDEAS[S.id]; if (!q) { c.t = c.dur; return; }
    try {
      const sc = q.dur0 / q.tgt, dt = typeof hudDt === 'number' ? hudDt : .016; S.t = performance.now() / 1000; S.r = c.t * sc; S.speed = 1; q.frame(S.r); S.wp += dt * sc * S.speed;
      const vis = framing(c.t, c); C.style.opacity = S.a * vis; FL.style.opacity = rf() ? Math.min(S.flash, .12) : S.flash;
      const sh = rf() ? S.sh * .3 : S.sh; D.style.transform = `translate(${Math.sin(S.t * 90) * sh}px,${Math.cos(S.t * 77) * sh * .6}px)`;
    } catch (e) { console.error(e); c.t = c.dur; }
  }
  function hideUi() { if (!root) return; root.style.display = 'none'; ov.innerHTML = ''; ov.style.transform = cv.style.transform = ''; ov.style.transformOrigin = cv.style.transformOrigin = ''; BT.style.transform = 'translateY(-56px)'; BB.style.transform = 'translateY(56px)'; IR.style.display = RG.style.display = SW.style.display = 'none'; FL.style.opacity = 0; D.style.transform = ''; S.id = null; S.e = null; }
  function begin(id, f, o, name, cost, danger) {
    const q = IDEAS[id]; A = fi(f, name, cost); B = fi(o);
    if (danger) A.sp = (name || '').toUpperCase();
    S.id = id; S.wp = 0; S.r = 0; S.a = 0; S.flash = 0; S.sh = 0; ov.innerHTML = ''; ov.style.transform = cv.style.transform = ''; ov.style.transformOrigin = cv.style.transformOrigin = '';
    const fr = O.frame === 'random' ? pick(['bars', 'iris', 'swoosh']) : O.frame;
    try { q.init(); } catch (e) { console.error(e); hideUi(); return false; }
    C.style.background = q.bgc; C.style.opacity = 0; root.style.display = 'block';
    cine = { ci: true, id, f, ty: A.ty, cols: colsOf(A.ty), t: 0, dur: q.tgt, grand: null, o: 1, fr }; draw(cine); return true;
  }
  const idle = () => typeof NETG !== 'undefined' && !NETG.on && !lab && !cine;
  let plan = null; // a cut-in waiting for the moment its move is released
  const LEAD = .14; // the cut-in starts this much before the release, so its first frames land as the move fires
  const contact = a => (typeof CONTACT_SP !== 'undefined' && CONTACT_SP.has(a.key)) || (typeof TM !== 'undefined' && TM[a.key] && TM[a.key].rush); // dashes, combos and leaps are close-range: no cut-in
  const relOf = (kind, a) => { if (kind === 'beam') return .85; const c = typeof TM !== 'undefined' && TM[a.key], h = c && c.h && c.h[0] ? c.h[0][0] : .6; return clamp(h / ((c && c.ts) || 1.35) - .05, .25, 1); }; // seconds into the cast: just before the beam fires, or before the first hit of a special
  const pairOf = (kind, o) => { const oa = o.act; if (kind === 'beam' && ((oa && oa.name === 'beam') || beams.some(b => b.owner === o))) return 'struggle'; if (oa && (oa.name === 'beam' || oa.name === 'sp')) return 'clash'; return null; };
  function counter(f, o, pair) { // why this cast is about to be countered, or null
    if (f.dead || o.dead) return 'gone';
    if (f.hitT > 0 || f.sleepT > 0 || f.freezeT > 0) return 'hit'; // the caster has been hit
    if (o.guarding || o.shieldT > 0 || o.counterT > 0) return 'guard'; // it would be blocked
    if (pair) return null; // Clash and Beam Struggle need the foe's own cast
    if (projectiles.some(p => p.owner === o && p.life > 0) || beams.some(b => b.owner === o)) return 'shot'; // a shot or beam is already on its way
    if (o.act || o.charging) return 'busy'; // the foe is attacking, casting or charging
    return null;
  }
  function cast(f, o, kind, name, cost, a) { // a cast has started: false = the game's own attacker cut-in may play; 'plan' = a cut-in will play at the release; 'none' = nothing
    if (O.freq === 'off') return false;
    if (!idle() || state !== 'fight' || f.noCine || !o || o.hazard || o.dead || !a || plan) return 'none';
    const fq = FREQ[O.freq], big = kind === 'beam' || cost >= 16;
    const cut = (big || O.freq === 'often') && !(kind === 'sp' && contact(a)) && now - lastAt >= fq.gap && Math.random() < fq.p;
    const dn = kind === 'beam' && O.danger !== 'off' && now - dAt >= DNG[O.danger].gap && Math.random() < DNG[O.danger].p;
    if (!cut && !dn) return 'none';
    if (!pairOf(kind, o) && counter(f, o, false)) return 'none'; // a counter is already on its way
    plan = { f, o, a, kind, name, cost, cut, dn, rel: relOf(kind, a) }; return 'plan';
  }
  function tick() { // every fight frame: play the planned cut-in when the move is released, unless it is about to be countered
    const p = plan; if (!p) return;
    if (state !== 'fight' || cine || p.f.act !== p.a || p.f.dead || p.o.dead || p.f.hitT > 0) { plan = null; return; } // the cast was interrupted or ended
    if (p.a.t < p.rel - LEAD) return;
    plan = null; const pair = pairOf(p.kind, p.o); if (counter(p.f, p.o, !!pair)) return;
    let id;
    if (pair) { id = pair; p.dn = false; }
    else { let pool = O.style === 'random' ? ['space', 'ride', 'panels', 'clones', 'card', 'eyes'].concat(p.kind === 'beam' ? ['scan'] : []) : [O.style]; if (O.style === 'scan' && p.kind !== 'beam') pool = ['space', 'eyes']; id = pick(pool.filter(x => x !== lastId).length ? pool.filter(x => x !== lastId) : pool); }
    if (p.cut) { if (!begin(id, p.f, p.o, p.name, p.cost)) return; lastAt = now; lastId = id; if (p.dn) { dAt = now; pend = { f: p.f, o: p.o, name: p.name }; } }
    else if (p.dn) { dAt = now; begin('danger', p.f, p.o, p.name, 0, true); }
  }
  function end() { hideUi(); if (pend) { const p = pend; pend = null; if (state === 'fight' && !p.f.dead && !p.o.dead) begin('danger', p.f, p.o, p.name, 0, true); } }
  function push(f) { if (O.push !== 'on' || typeof NETG === 'undefined' || NETG.on || lab || !f) return; pushT = .9; pushX = f.x; }
  function pushStep(dt) { if (pushT <= 0) return 0; pushT = Math.max(0, pushT - dt); const age = .9 - pushT; return ease(clamp(age / .25)) * (1 - ease(clamp((age - .28) / .62))); }
  function pre(f) { if ((O.freq === 'off' && O.danger === 'off') || !f || !f.p) return; for (const k of ['front', 'hg', 'hgb', 'p3', 'p4', 'back']) { const im = new Image(); im.src = SRC(k, f.p.name); } }
  function mark() { document.querySelectorAll('[data-ci]').forEach(seg => seg.querySelectorAll('button').forEach(b => b.classList.toggle('sel', b.dataset.v === O[seg.dataset.ci]))); }
  function set(k, v) { if (!OK[k] || !OK[k].includes(v)) return; O[k] = v; try { localStorage.setItem('pf_ci', JSON.stringify(O)); } catch (e) { } mark(); }
  function reset() { Object.assign(O, DEF); try { localStorage.removeItem('pf_ci'); } catch (e) { } mark(); }
  function init() {
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    root = document.createElement('div'); root.id = 'ciR';
    root.innerHTML = '<div id="ciC"><div id="ciD"><canvas id="ciCv" width="960" height="480"></canvas><div id="ciOv"></div></div></div><div id="ciFl"></div><div id="ciBt"></div><div id="ciBb"></div><div id="ciIris"></div><div id="ciRing"></div><div id="ciSw"></div>';
    $('cine').insertAdjacentElement('afterend', root);
    C = $('ciC'); D = $('ciD'); cv = $('ciCv'); g = cv.getContext('2d'); ov = $('ciOv'); FL = $('ciFl'); BT = $('ciBt'); BB = $('ciBb'); IR = $('ciIris'); RG = $('ciRing'); SW = $('ciSw');
    document.querySelectorAll('[data-ci]').forEach(seg => seg.querySelectorAll('button').forEach(b => { b.onclick = () => set(seg.dataset.ci, b.dataset.v); })); mark();
  }
  init();
  return { cast, tick, ko: () => false, end, draw, hide: () => { hideUi(); plan = null; pend = null; }, push, pushStep, pre, reset, rf, force: (id, f, o, name, cost) => begin(id, f, o, name, cost, id === 'danger'), get pushX() { return pushX; }, hit: (d0, def) => O.hit === 'on' && O.rf !== 'on' && d0 >= def.maxhp * .035, koOn: () => O.ko === 'on', O };
})();
