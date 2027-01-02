// Sprite sorter: tap the extra sprites (and, if you like, the game's own 2D sprites) into categories in a grid, or swipe them one at a time. Every change is saved at once (localStorage pf_xsort) and used in the next fight.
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
  let S = { data: {}, own: 0, bak: {}, last: '', my: {}, bakA: {}, flip: {}, bakF: {} }; try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.data) S = Object.assign(S, s); } catch (e) { }
  S.bak = S.bak || {}; S.my = S.my || {}; S.bakA = S.bakA || {}; S.flip = S.flip || {}; S.bakF = S.bakF || {};
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } };
  // the editor's selection (data/editorpicks.js) stands in for every Pokemon the player has not changed; the first change copies it into their own
  const PICKS = window.EDITOR_PICKS || { data: {}, my: {} }; let picksOn = true; try { picksOn = localStorage.getItem('pf_picks') !== '0'; } catch (e) { }
  const mine = n => n in S.data || n in S.my, src = n => mine(n) || !picksOn ? S : PICKS, copy = o => JSON.parse(JSON.stringify(o));
  const adopt = n => { if (mine(n)) return; S.data[n] = picksOn && PICKS.data[n] ? copy(PICKS.data[n]) : {}; if (picksOn && PICKS.my[n]) S.my[n] = copy(PICKS.my[n]); if (picksOn && PICKS.flip && PICKS.flip[n]) S.flip[n] = copy(PICKS.flip[n]); };
  // sprites that face the wrong way: mirrored everywhere they are used
  const flipsOf = n => (src(n).flip || {})[n] || {}, flipOf = (n, id) => flipsOf(n)[id] ? 1 : 0;
  const flipCss = id => flipOf(cur, id) ? ' style="transform:scaleX(-1)"' : '';
  const canFlip = id => id !== 'o:front' && id !== 'o:back'; // the game's own moving sprites cannot be mirrored
  function toggleFlip(id) { adopt(cur); const f = S.flip[cur] = S.flip[cur] || {}; if (f[id]) delete f[id]; else f[id] = 1; if (!Object.keys(f).length) delete S.flip[cur]; delete S.bak[cur]; save(); }
  const tagsOf = (n, k) => { const d = src(n).data[n]; return (d && d[k]) || []; };
  const setTags = (n, k, t) => { adopt(n); S.data[n] = S.data[n] || {}; if (t.length) S.data[n][k] = t; else delete S.data[n][k]; };
  const dexP = () => POKEDEX.filter(p => typeof XS !== 'undefined' && XS[p.id]);
  let cur = null, q = [], undo = [], drag = null, built = false, imgTok = 0, multi = null;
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
#sr_sflip{position:absolute;right:calc(50% - 114px);top:14px;z-index:3;background:#1b1f33ee;border:2px solid #5b6fd0;border-radius:10px;padding:6px 10px;font-size:11px;font-weight:700}
#sr_anTabs{display:grid;grid-template-columns:repeat(4,1fr)}#sr_anTabs button{padding:6px 0;font-size:10px}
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
#sr_done{display:none;text-align:center;padding:10px}
.sr-btn.wide.show{display:block;background:#2b3566;border-color:#5b6fd0}
.sr-btn.wide.show.on{background:#3b8a52;border-color:#7dff9a}.sr-pill.on,.sr-btn.on{background:#3b8a52!important;border-color:#7dff9a!important}
.sr-one{height:96px;object-fit:contain;image-rendering:pixelated;margin-bottom:8px}.sr-ticks{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:10px}.sr-ticks button{background:#1b1f33;border:2px solid #2c3354;border-radius:12px;padding:12px 4px;font-weight:700;font-size:12px}.sr-ticks button.on{background:#2a2f52;border-color:#7dff9a}
.sr-top{position:sticky;top:-14px;background:#0a0b14;z-index:2;padding-bottom:6px}
.sr-tabs{display:flex;gap:6px;margin-bottom:8px}.sr-tabs button{flex:1;background:#1b1f33;border:2px solid #2c3354;border-radius:10px;padding:8px 0;font-size:11px;font-weight:700}.sr-tabs button.on{border-color:#ffb73a;background:#2a2f52}
#sr_anStage{position:relative;height:170px;background:linear-gradient(#242a4a,#151831);border-radius:12px;overflow:hidden}#sr_anCv{display:block;width:100%;height:170px}
#sr_edCv{display:block;width:100%;height:270px;flex:none;background:linear-gradient(#242a4a,#151831);border-radius:12px;touch-action:none;margin-bottom:10px}
.sr-slide{display:flex;align-items:center;gap:10px;font-weight:700;font-size:12px;margin-bottom:10px}.sr-slide input{flex:1;height:32px}
.sr-frames em{position:absolute;right:2px;bottom:-22px;color:#ffb73a;font-style:normal;font-size:13px}
#sr_anEmpty{position:absolute;left:8px;right:8px;top:60px;text-align:center;color:#7f89b0;font-size:12px}
.sr-frames{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-top:6px}.sr-frames div{position:relative;height:64px;background:#0b0d1a;border:2px dashed #2c3354;border-radius:10px;text-align:center;color:#57608a;line-height:60px}.sr-frames img{width:100%;height:60px;object-fit:contain;image-rendering:pixelated}.sr-frames i{position:absolute;right:-4px;top:-6px;width:20px;height:20px;border-radius:50%;background:#a8362a;color:#fff;font:700 12px/20px sans-serif;cursor:pointer}
#sr_anGrid div{position:relative;border:2px solid transparent}#sr_anGrid div.on{border-color:#ffb73a}#sr_anGrid b{position:absolute;left:3px;top:1px;color:#ffb73a;font-size:13px}
#sr_phone.grid>.sr-compass,#sr_phone.grid>#sr_hint,#sr_phone.grid>.sr-btn.wide,#sr_phone.grid>.sr-bar{display:none!important}
#sr_grid{display:none;flex:1;min-height:0;flex-direction:column}#sr_phone.grid>#sr_grid{display:flex}
#sr_gTabs{display:grid;grid-template-columns:repeat(5,1fr);gap:4px;padding:8px 10px 0}
#sr_gTabs button{padding:4px 0 3px;font-size:9px;font-weight:700;line-height:1.25;background:#1b1f33;border:2px solid #2c3354;border-bottom:4px solid var(--c);border-radius:10px}
#sr_gTabs b{display:block;font-size:13px;color:var(--c)}#sr_gTabs button.on{background:var(--c);border-color:#fff}#sr_gTabs button.on b{color:#fff}
.sr-glbl{display:flex;justify-content:space-between;padding:6px 12px 3px;font-size:11px;font-weight:700;color:#9aa3c4}
#sr_gStrip{display:flex;flex-wrap:wrap;align-content:flex-start;gap:4px;margin:0 10px;padding:4px;height:96px;flex:none;overflow:auto;background:#0b0d1a;border:2px dashed #2c3354;border-radius:10px}
#sr_gStrip div{position:relative;width:42px;height:42px;background:#171a2c;border-radius:8px;cursor:pointer}#sr_gStrip img{width:100%;height:100%;object-fit:contain;image-rendering:pixelated}
#sr_gStrip i{position:absolute;right:-2px;top:-2px;width:14px;height:14px;border-radius:50%;background:#a8362a;font:700 9px/14px sans-serif;text-align:center}
#sr_gStrip p{margin:auto;color:#57608a;font-size:11px}
.sr-gfil{display:flex;gap:5px;padding:7px 10px 5px}.sr-gfil button{flex:1;padding:7px 0;font-size:10px;font-weight:700;background:#1b1f33;border:2px solid #2c3354;border-radius:10px}.sr-gfil button.on{border-color:#ffb73a;background:#2a2f52}.sr-gfil #sr_gSize{flex:0 0 54px}
#sr_gCells{flex:1;min-height:0;overflow:auto;display:grid;grid-template-columns:repeat(4,1fr);grid-auto-rows:max-content;gap:6px;padding:2px 10px 10px}#sr_gCells.big{grid-template-columns:repeat(3,1fr)}
.sr-cell{position:relative;background:#0b0d1a;border:3px solid transparent;border-radius:10px;text-align:center;font-size:10px;color:#7f89b0;padding:2px;cursor:pointer}
.sr-cell img{width:100%;height:68px;object-fit:contain;image-rendering:pixelated;display:block;pointer-events:none}#sr_gCells.big img{height:102px}
.sr-cell.on{border-color:var(--c);background:#1e2340}.sr-cell.on:before{content:"\\2713";position:absolute;left:2px;top:2px;width:18px;height:18px;border-radius:50%;background:var(--c);color:#fff;font:700 12px/18px sans-serif}
.sr-cell.rej img{opacity:.3}
.sr-cell .more{position:absolute;right:1px;top:1px;width:24px;height:20px;border-radius:6px;background:#2a2f4acc;font-size:12px;line-height:16px;color:#e8ecf8}
.sr-cell .dots{display:flex;gap:2px;justify-content:center;height:7px;margin-top:1px}.sr-cell s{width:7px;height:7px;border-radius:50%;background:var(--c)}
.sr-gbar{display:flex;gap:6px;padding:6px 10px 12px;border-top:1px solid #2c3354}.sr-gbar button{flex:1;padding:11px 0;font-size:11px;font-weight:700;background:#1b1f33;border:2px solid #2c3354;border-radius:12px}`;
  function build() {
    if (built) return; built = true;
    const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
    const root = document.createElement('div'); root.id = 'sr_root';
    root.innerHTML = `<div id="sr_phone">
  <div class="sr-head"><button class="sr-ib sm" id="sr_prevP">&#9664;</button><div class="sr-who" id="sr_who"><img id="sr_whoImg"><div style="min-width:0"><b id="sr_whoName"></b><small id="sr_whoStat"></small></div></div><button class="sr-ib sm" id="sr_nextP">&#9654;</button><button class="sr-ib" id="sr_menu">&#9776;</button><button class="sr-ib" id="sr_close">&#10005;</button></div>
  <div class="sr-prog"><i id="sr_progI"></i></div><div class="sr-note" id="sr_note"></div>
  <div id="sr_grid"><div id="sr_gTabs"></div><div class="sr-glbl"><span id="sr_gStripT"></span><span>tap &#10005; to remove</span></div><div id="sr_gStrip"></div>
    <div class="sr-gfil"><button data-f="all" class="on">ALL</button><button data-f="todo">NOT SORTED</button><button data-f="in">IN THIS</button><button data-f="out">NOT IN THIS</button><button id="sr_gSize">BIG</button></div>
    <div id="sr_gCells"></div><div class="sr-gbar"><button id="sr_gUndo">&#8630; UNDO</button><button id="sr_gSwipe">SWIPE MODE</button><button id="sr_gAnim">MY ANIMATIONS</button></div></div>
  <div class="sr-compass">
    <div class="sr-pill" data-d="NW"></div><div class="sr-pill" data-d="N"></div><div class="sr-pill" data-d="NE"></div><div class="sr-pill" data-d="W"></div>
    <div id="sr_cardwrap"><button id="sr_sflip">&#8646; FLIP</button><div id="sr_card"><div id="sr_stage"><div id="sr_ground"></div><div id="sr_ac"><div id="sr_flip"><img id="sr_spr"></div></div><div id="sr_big"></div></div><div id="sr_meta"></div></div>
      <div id="sr_done"><h3 style="justify-content:center;margin-bottom:6px">All sorted</h3><div class="sr-help">Nothing left for this Pok&eacute;mon.</div><button class="sr-act" id="sr_next">Next Pok&eacute;mon with sprites left</button></div></div>
    <div class="sr-pill" data-d="E"></div><div class="sr-pill" data-d="SW"></div><div class="sr-pill" data-d="S"></div><div class="sr-pill" data-d="SE"></div>
  </div>
  <div id="sr_hint">Swipe toward a category, or drop the card on a button. SKIP leaves the sprite random.</div>
  <button class="sr-btn wide show" id="sr_toGrid">ALL SPRITES AT ONCE (GRID)</button>
  <button class="sr-btn wide" id="sr_wing" data-x="wings"></button>
  <button class="sr-btn wide show" id="sr_multi">USE IN SEVERAL CATEGORIES</button>
  <button class="sr-btn wide show" id="sr_anim">MY ANIMATIONS &middot; stand, walk, attacks, charge and more</button>
  <div class="sr-bar"><button class="sr-btn gray" id="sr_undo">&#8630;<br>UNDO</button><button class="sr-btn" data-x="jump"></button><button class="sr-btn" data-x="guard"></button><button class="sr-btn" data-x="charge"></button><button class="sr-btn" data-x="any"></button><button class="sr-btn gray" id="sr_skip" data-drop="random">&#8631;<br>SKIP<br><span class="n">random</span></button></div>
  <div class="sr-sheet" id="sr_shPick"><h3>Pok&eacute;mon <button class="sr-ib" id="sr_xp">&#10005;</button></h3><input id="sr_q" placeholder="Search name or number"><div id="sr_pickList"></div></div>
  <div class="sr-sheet" id="sr_shMenu"><h3><span id="sr_menuT">Sprites</span><button class="sr-ib" id="sr_xm">&#10005;</button></h3><div id="sr_menuBody"></div></div>
  <div class="sr-sheet" id="sr_shAnim"><div class="sr-top"><h3><span id="sr_anT"></span><button class="sr-ib" id="sr_xa">&#10005;</button></h3><div class="sr-tabs" id="sr_anTabs"></div><div class="sr-tabs" id="sr_anSets"></div><div id="sr_anStage"><canvas id="sr_anCv"></canvas><div id="sr_anEmpty"></div></div><div class="sr-frames" id="sr_anFr"></div></div><div class="sr-help" id="sr_anHelp" style="margin-top:18px"></div><div id="sr_anOpt"></div><div class="sr-thumbs" id="sr_anGrid"></div></div>
  <div class="sr-sheet" id="sr_shEdit"><h3><span id="sr_edN"></span><button class="sr-ib" id="sr_xe">&#10005;</button></h3><div class="sr-help" id="sr_edHelp"></div><canvas id="sr_edCv"></canvas>
    <label class="sr-slide">SIZE<input type="range" id="sr_edK" min="50" max="160"></label><label class="sr-slide">TILT<input type="range" id="sr_edR" min="-45" max="45"></label>
    <div class="sr-tabs"><button id="sr_edFlip">FLIP</button><button id="sr_edCrop">CROP</button><button id="sr_edReset">RESET</button></div>
    <div class="sr-tabs"><button id="sr_edPrev">&#9664; FRAME</button><button id="sr_edNext">FRAME &#9654;</button></div><button class="sr-act" id="sr_edDone">DONE</button></div>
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
    $('flip').style.transform = flipOf(cur, k) ? 'none' : 'scaleX(-1)'; $('sflip').style.display = canFlip(k) ? '' : 'none'; el.src = url(p, k);
  }
  function show() {
    if (multi) { multi = null; paintMulti(); }
    const p = pOf(cur), has = q.length > 0, all = list(p), left = q.length, done = all.length - left;
    $('card').style.display = has ? '' : 'none'; $('done').style.display = has ? 'none' : 'block'; $('undo').style.opacity = undo.length ? 1 : .4; $('hint').style.visibility = has ? '' : 'hidden'; $('progI').style.width = (done / Math.max(1, all.length) * 100) + '%';
    $('whoImg').src = `assets/xs/${p.name}/${XS[p.id][0][0]}.webp`; $('whoName').textContent = p.name; $('whoStat').textContent = `#${p.id} \u00b7 ${done} of ${all.length} sorted`;
    $('wing').style.display = isFlyT(p) ? 'block' : 'none'; const nt = $('note'); nt.style.display = S.bak[p.name] !== undefined ? 'block' : 'none'; nt.textContent = 'Restored to default. Menu \u2192 Undo restore brings your sorting back.';
    counts(); if (gridOn) { renderGrid(); return; } if (!has) return; put(p, q[0]);
    const lab = q[0].startsWith('o:') ? OWN.find(o => o[0] === q[0].slice(2))[2] : '#' + q[0]; $('meta').innerHTML = `<b>${lab}</b> \u00b7 ${left} left`;
    const c = $('card'); c.style.transform = ''; c.className = 'enter'; c.style.borderColor = '';
  }
  function commit(k) {
    if (!q.length) return;
    if (multi && k !== 'random') { multi = toggled(multi, k); paintMulti(); const c = $('card'); c.style.transform = ''; c.className = ''; return; } // still picking: tick it and stay on this sprite
    const s = q.shift(), prev = tagsOf(cur, s).slice(); undo.push({ p: cur, s, prev }); setTags(cur, s, [].concat(k)); delete S.bak[cur]; save(); show();
  }
  function paintMulti() {
    document.querySelectorAll('#sr_root [data-k],#sr_root [data-x]').forEach(e => e.classList.toggle('on', !!multi && multi.includes(e.dataset.k || e.dataset.x)));
    const b = $('multi'); b.classList.toggle('on', !!multi); b.textContent = !multi ? 'USE IN SEVERAL CATEGORIES' : multi.length ? 'SAVE ' + multi.length + ' AND NEXT \u25B6' : 'Tap every category that fits';
  }
  function undoLast() { const u = undo.pop(); if (!u) return; if (u.p !== cur) cur = u.p; setTags(u.p, u.s, u.prev); q = gridOn ? pending(pOf(cur)) : [u.s, ...q.filter(x => x !== u.s)]; save(); show(); toast('Undone'); }

  // ---- grid: pick a category, then tap every sprite that belongs in it
  const GORDER = 'stand strike cast dash hurt down jump guard charge air wings any reject'.split(' '), cells = new Map();
  let gridOn = true, gCat = 'strike', gFil = 'all', gBig = false, gKey = '';
  const label = k => k.startsWith('o:') ? 'game ' + k.slice(2) : '#' + k;
  function gridTap(id, k) { const prev = tagsOf(cur, id).slice(); undo.push({ p: cur, s: id, prev }); setTags(cur, id, toggled(prev, k)); delete S.bak[cur]; save(); q = pending(pOf(cur)); show(); }
  function renderGrid() {
    const p = pOf(cur), all = list(p), have = id => tagsOf(cur, id).filter(t => t !== 'random'), box = $('gCells');
    if (gCat === 'wings' && !isFlyT(p)) gCat = 'strike';
    $('gUndo').style.opacity = undo.length ? 1 : .4;
    const tabs = $('gTabs'); tabs.innerHTML = '';
    for (const k of GORDER) {
      if (k === 'wings' && !isFlyT(p)) continue;
      const c = byK(k), b = document.createElement('button'); b.style.setProperty('--c', c.c); b.className = k === gCat ? 'on' : ''; b.innerHTML = `${c.n}<b>${all.filter(id => have(id).includes(k)).length}</b>`; b.onclick = () => { gCat = k; renderGrid(); }; tabs.append(b);
    }
    const inCat = all.filter(id => have(id).includes(gCat)), st = $('gStrip'); $('gStripT').textContent = `In ${byK(gCat).n}: ${inCat.length}`; st.innerHTML = inCat.length ? '' : '<p>Nothing yet. Tap sprites below.</p>';
    for (const id of inCat) { const d = document.createElement('div'); d.innerHTML = `<img src="${url(p, id)}"${flipCss(id)}><i>&#10005;</i>`; d.onclick = () => gridTap(id, gCat); st.append(d); }
    const key = cur + '|' + all.length;
    if (key !== gKey) { // cells are built once per Pokemon so a tap does not reload the pictures
      gKey = key; box.innerHTML = ''; cells.clear(); box.scrollTop = 0;
      for (const id of all) {
        const d = document.createElement('div'); d.innerHTML = `<img src="${url(p, id)}" loading="lazy"><button class="more">&#8943;</button><div class="dots"></div>${label(id)}`;
        d.onclick = e => { if (!e.target.classList.contains('more')) { gridTap(id, gCat); return; } openTick(id, null); $('shMenu').classList.add('on'); $('shMenu').scrollTop = 0; };
        box.append(d); cells.set(id, d);
      }
    }
    for (const [id, d] of cells) {
      const t = have(id), on = t.includes(gCat);
      d.className = 'sr-cell' + (on ? ' on' : '') + (t.includes('reject') ? ' rej' : ''); d.style.setProperty('--c', byK(gCat).c);
      d.style.display = (gFil === 'todo' && t.length) || (gFil === 'in' && !on) || (gFil === 'out' && on) ? 'none' : '';
      d.querySelector('img').style.transform = flipOf(cur, id) ? 'scaleX(-1)' : '';
      d.querySelector('.dots').innerHTML = t.map(k => byK(k) ? `<s style="--c:${byK(k).c}"></s>` : '').join('');
    }
  }
  function setGrid(on) { gridOn = on; gid('sr_phone').classList.toggle('grid', on); q = pending(pOf(cur)); show(); }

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

  // ---- my animations: up to 3 animations of 5 sprites per action, chosen by the player
  // a frame is { s: sprite id, m: mirrored, x, y: offset in sprite heights, k: size, r: tilt in degrees, c: [left, top, right, bottom] cut off }
  const ROLES = [['stand', 'STAND', 'Loops while standing and replaces the idle animation. One sprite is fine with breathing on.'], ['walk', 'WALK', 'Loops while walking on the ground and replaces the game\u2019s walk.'], ['strike', 'STRIKE', 'Plays on punches, dashes and rushing moves.'], ['cast', 'CAST', 'Plays on shots, beams and specials.'],
    ['dash', 'DASH', 'Plays on dashes. Without it the strike frames are used.'], ['hurt', 'HURT', 'Plays each time it is hit.'], ['down', 'KNOCKDOWN', 'Plays on a heavy hit and when it is knocked out.'], ['charge', 'CHARGE', 'Loops while charging KI.'],
    ['jump', 'JUMP', 'Plays while it is in a jump.'], ['guard', 'GUARD', 'Loops while guarding.'], ['air', 'FLY / AIR', 'Flying types: plays on diving attacks.'], ['wings', 'WINGS OPEN', 'Flying types: loops while it is in the air.']];
  const FLY_ROLES = ['air', 'wings'], LOOPS = ['stand', 'walk', 'charge', 'guard', 'wings'];
  const SPEEDS = [.6, 1, 1.6], SPEED_N = ['Slow', 'Normal', 'Fast'], FXS = ['cut', 'bounce', 'fade'], SLOTS = 5, loops = r => LOOPS.includes(r);
  let role = 'stand', setI = 0, raf = 0, edI = 0, cropping = false, grip = null; const pics = new Map(), bakes = new Map();
  const myOf = () => src(cur).my[cur] || {};
  function setMy(key, val) { adopt(cur); const m = S.my[cur] = S.my[cur] || {}; if (val && val.length !== 0) m[key] = val; else delete m[key]; if (!Object.keys(m).length) delete S.my[cur]; delete S.bak[cur]; save(); }
  const setsOf = (m, r) => { const v = m[r] || [], L = v.length && !Array.isArray(v[0]) ? [v] : v; return [0, 1, 2].map(i => L[i] || []); }; // a single list is how the first version saved it
  const frs = () => setsOf(myOf(), role)[setI];
  function setFrames(L) { const s = setsOf(myOf(), role); s[setI] = L; setMy(role, s.some(x => x.length) ? s : 0); }
  const F = f => ({ s: f.s, m: f.m || 0, x: f.x || 0, y: f.y || 0, k: f.k || 1, r: f.r || 0, c: f.c || null });
  const optOf = (m, r) => ({ spd: 1, ord: loops(r) ? 'pong' : 'once', fx: 'cut', ...(m.opt || {})[r] });
  const seq = (i, n, ord) => { if (ord === 'once') return Math.min(i, n - 1); if (ord === 'loop' || n < 3) return i % n; const k = i % (2 * n - 2); return k < n ? k : 2 * n - 2 - k; };
  const defOn = k => !tagsOf(cur, k).includes('reject');
  function toggleDef(k) { setTags(cur, k, defOn(k) ? ['reject'] : []); save(); q = pending(pOf(cur)); show(); renderAnim(); }
  const pool = p => [...OWN.filter(o => !['front', 'back', 'hgb', 'frb'].includes(o[0]) && (o[0] !== 'fr' || p.id <= 151) && (o[0] !== 'fly' || (typeof FLY_POSE !== 'undefined' && FLY_POSE.has(p.id)))).map(o => 'o:' + o[0]), ...XS[p.id].map(r => r[0])];
  function optBtnAdd(label, on, fn) { const b = document.createElement('button'); b.className = 'sr-act ' + (on ? '' : 'gray'); b.textContent = label + ': ' + (on ? 'ON' : 'OFF'); b.onclick = fn; $('anOpt').append(b); }
  function renderAnim() {
    const p = pOf(cur); if (FLY_ROLES.includes(role) && !isFlyT(p)) { role = 'stand'; setI = 0; }
    const frames = frs(), sets = setsOf(myOf(), role), r = ROLES.find(x => x[0] === role), any = sets.some(x => x.length);
    $('anT').textContent = 'My animations: ' + cur; $('anHelp').textContent = r[2] + ' Tap a sprite below to add or remove it. Tap a frame to move, resize, flip or crop it. With 2 or 3 animations the fight picks one at random.';
    const tabs = $('anTabs'); tabs.innerHTML = ''; for (const [k, n] of ROLES) { if (FLY_ROLES.includes(k) && !isFlyT(p)) continue; const b = document.createElement('button'), c = setsOf(myOf(), k).filter(x => x.length).length; b.className = k === role ? 'on' : ''; b.textContent = n + (c ? ' ' + c : ''); b.onclick = () => { role = k; setI = 0; renderAnim(); }; tabs.append(b); }
    const pick = $('anSets'); pick.innerHTML = ''; sets.forEach((s, i) => { const b = document.createElement('button'); b.className = i === setI ? 'on' : ''; b.textContent = 'ANIM ' + (i + 1) + (s.length ? ' (' + s.length + ')' : ''); b.onclick = () => { setI = i; renderAnim(); }; pick.append(b); });
    const fr = $('anFr'); fr.innerHTML = '';
    for (let i = 0; i < SLOTS; i++) {
      const d = document.createElement('div'), f0 = frames[i]; fr.append(d); if (!f0) { d.textContent = i + 1; continue; }
      d.innerHTML = '<img style="transform:scaleX(-1)"><i>&#10005;</i><em>&#9998;</em>'; const im = d.querySelector('img');
      pic(p, f0.s).wait.then(() => { im.src = baked(p, F(f0)).c.toDataURL(); });
      d.onclick = e => { if (e.target.tagName === 'I') { setFrames(frames.filter((_, j) => j !== i)); renderAnim(); } else openEd(i); };
    }
    $('anOpt').innerHTML = '';
    const add = (label, fn) => { const b = document.createElement('button'); b.className = 'sr-act gray'; b.textContent = label; b.onclick = fn; $('anOpt').append(b); };
    if (!frames.length) sets.forEach((s, i) => { if (s.length) add('Copy animation ' + (i + 1) + ' here', () => { setFrames(s.map(f => ({ ...f }))); renderAnim(); }); });
    if (frames.length > 1) {
      add('AUTO-FIT: same size, feet and middle lined up', autoFit);
      const o = optOf(myOf(), role), ords = loops(role) ? ['pong', 'loop'] : ['once', 'loop'], names = { pong: 'Back/forth', loop: loops(role) ? 'Round' : 'Repeat', once: 'Once' }, row = document.createElement('div'); row.className = 'sr-tabs';
      for (const [label, change] of [['SPEED: ' + SPEED_N[o.spd], { spd: (o.spd + 1) % 3 }], ['PLAY: ' + names[o.ord], { ord: ords[(ords.indexOf(o.ord) + 1) % 2] }], ['BLEND: ' + o.fx, { fx: FXS[(FXS.indexOf(o.fx) + 1) % 3] }]]) { const b = document.createElement('button'); b.textContent = label; b.onclick = () => { setMy('opt', { ...myOf().opt, [role]: { ...o, ...change } }); renderAnim(); }; row.append(b); }
      $('anOpt').append(row);
    }
    if (role === 'stand') optBtnAdd('Breathing while standing', !!myOf().breathe, () => { setMy('breathe', myOf().breathe ? 0 : 1); renderAnim(); });
    if (any) { const keep = { ...myOf().keep }; optBtnAdd('Also play the game\u2019s own animation, picked at random', !!keep[role], () => { if (keep[role]) delete keep[role]; else keep[role] = 1; setMy('keep', Object.keys(keep).length ? keep : 0); renderAnim(); }); }
    else if (role === 'stand') optBtnAdd('Game\u2019s idle animation', defOn('o:front'), () => toggleDef('o:front'));
    else if (role === 'walk') optBtnAdd('Game\u2019s walk animation', !myOf().noWalk, () => { setMy('noWalk', myOf().noWalk ? 0 : 1); renderAnim(); });
    else if (role === 'strike') optBtnAdd('Game\u2019s back animation', defOn('o:back'), () => toggleDef('o:back'));
    const grid = $('anGrid'), top = $('shAnim').scrollTop; grid.innerHTML = '';
    for (const id of pool(p)) { const at = frames.findIndex(f => f.s === id), d = document.createElement('div'); d.className = at >= 0 ? 'on' : ''; d.innerHTML = `<img src="${url(p, id)}" loading="lazy"${flipCss(id)}>${id.startsWith('o:') ? 'game ' + id.slice(2) : '#' + id}${at >= 0 ? `<b>${at + 1}</b>` : ''}`;
      d.onclick = () => { const f = frames.slice(); if (at >= 0) f.splice(at, 1); else if (f.length < SLOTS) f.push({ s: id }); else { toast(SLOTS + ' frames is the most. Remove one first'); return; } setFrames(f); renderAnim(); }; grid.append(d); }
    $('shAnim').scrollTop = top;
  }
  async function autoFit() { // every frame the same visible height, feet on the line, middle of the body in the middle
    const p = pOf(cur), L = frs().map(F); await Promise.all(L.map(f => pic(p, f.s).wait));
    const M = L.map(f => { const b = baked(p, f), w = b.c.width, h = b.c.height, d = b.c.getContext('2d').getImageData(0, 0, w, h).data; let sx = 0, n = 0, y0 = h, y1 = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 40) { sx += x; n++; y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return { w, h, cx: n ? sx / n : w / 2, y1: n ? y1 : h - 1, tall: (n ? y1 - y0 + 1 : h) / Math.sqrt(b.m) }; });
    const avg = M.reduce((a, m) => a + m.tall, 0) / M.length, round = v => Math.round(v * 1000) / 1000;
    setFrames(L.map((f, i) => { const m = M[i], k = round(clamp(avg / m.tall, .6, 1.6)); return { ...f, k, x: round((m.cx - m.w / 2) * k / m.h), y: -round((m.h - 1 - m.y1) * k / m.h) }; }));
    renderAnim(); toast('Frames lined up');
  }
  function pic(p, id) { // one loaded picture per sprite
    const key = p.name + '/' + id; let e = pics.get(key);
    if (!e) { const im = new Image(); e = { im, ok: false }; e.wait = new Promise(res => { im.onload = () => { e.ok = true; res(); }; }); pics.set(key, e); im.src = url(p, id); }
    return e;
  }
  function bake(im, fr, whole) { // the sprite cut to its visible pixels, cropped and mirrored; the canvas keeps the uncut size so cropping never moves or rescales what is left
    const b = measure(im), c = document.createElement('canvas'), w = c.width = b.bw, h = c.height = b.bh, g = c.getContext('2d');
    const [l, t, r, u] = (!whole && fr.c) || [0, 0, 0, 0], x0 = Math.round(l * w), y0 = Math.round(t * h), cw = Math.max(1, w - x0 - Math.round(r * w)), ch = Math.max(1, h - y0 - Math.round(u * h));
    if (fr.m) { g.translate(w, 0); g.scale(-1, 1); }
    g.drawImage(im, b.x + x0, b.y + y0, cw, ch, x0, y0, cw, ch);
    return { c, m: b.m };
  }
  function baked(p, fr, whole) {
    const e = pic(p, fr.s); if (!e.ok) return null;
    const m = fr.m ^ flipOf(p.name, fr.s), key = [p.name, fr.s, m, whole ? '' : fr.c].join('|'); let b = bakes.get(key);
    if (!b) { if (bakes.size > 200) bakes.clear(); bakes.set(key, b = bake(e.im, { ...fr, m }, whole)); }
    return b;
  }
  const fit = (b, W, maxH) => Math.min(maxH * .8 / (1.3 * Math.sqrt(b.m)), (W - 20) / b.c.width, maxH / b.c.height);
  function stage(cv, H, gy) { // a sharp, cleared canvas with the ground line
    const W = cv.clientWidth, d = window.devicePixelRatio || 1; if (cv.width !== Math.round(W * d)) { cv.width = Math.round(W * d); cv.height = H * d; }
    const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H); g.imageSmoothingEnabled = false; g.fillStyle = '#ffb73a99'; g.fillRect(0, gy, W, 1); return { g, W };
  }
  function drawFrame(g, p, fr, W, gy, maxH, alpha = 1, br = 0, hop = 1) { // facing right, the same order of moves as in a fight; hop < 1 is a bounce still settling
    const b = baked(p, fr); if (!b) return; const K = fit(b, W, maxH), w = b.c.width * K, h = b.c.height * K;
    g.save(); g.globalAlpha = alpha; g.translate(W / 2 + fr.x * h, gy - fr.y * h - Math.sin(hop * Math.PI) * 5); g.rotate(fr.r * Math.PI / 180); g.scale(-fr.k * (1 - .015 * br) * (1 + .06 * (1 - hop)), fr.k * (1 + .035 * br) * (1 - .09 * (1 - hop))); g.drawImage(b.c, -w / 2, -h, w, h); g.restore();
  }
  function animTick(ms) {
    if (!$('shAnim').classList.contains('on')) { raf = 0; return; }
    raf = requestAnimationFrame(animTick);
    const p = pOf(cur), L = frs().map(F), t = ms / 1000, o = optOf(myOf(), role), { g, W } = stage($('anCv'), 170, 150);
    $('anEmpty').textContent = L.length ? '' : role === 'stand' && !defOn('o:front') ? 'No frames: the game shows a still sprite' : 'No frames yet: the game\u2019s own animation is used';
    if (!L.length) return;
    const step = (role === 'stand' ? .35 : loops(role) ? .14 : .09) / SPEEDS[o.spd], tt = o.ord === 'once' ? t % (L.length * step + .7) : t, i = Math.floor(tt / step), at = seq(i, L.length, o.ord), was = i ? seq(i - 1, L.length, o.ord) : at, since = at === was ? 9 : tt - i * step, br = role === 'stand' && myOf().breathe ? Math.sin(t * 3) : 0;
    if (o.fx === 'fade' && since < .12) { drawFrame(g, p, L[was], W, 150, 140, .85 * (1 - since / .12), br); drawFrame(g, p, L[at], W, 150, 140, .35 + .65 * since / .12, br); }
    else drawFrame(g, p, L[at], W, 150, 140, 1, br, o.fx === 'bounce' ? Math.min(1, since / .15) : 1);
  }
  function openAnim() { if (!cur) return; closeSheets(); $('shAnim').classList.add('on'); $('shAnim').scrollTop = 0; setI = 0; renderAnim(); if (!raf) raf = requestAnimationFrame(animTick); }

  // ---- frame editor
  const edList = () => frs();
  function openEd(i) { edI = i; cropping = false; $('shEdit').classList.add('on'); $('shEdit').scrollTop = 0; loadEd(); }
  function loadEd() { drawEd(); Promise.all(edList().map(f => pic(pOf(cur), f.s).wait)).then(drawEd); }
  function closeEd() { $('shEdit').classList.remove('on'); renderAnim(); }
  function edit(change) { const L = edList().slice(); L[edI] = { ...L[edI], ...change }; setFrames(L); drawEd(); }
  function cropBox(p, fr, W) { // where the whole sprite sits while cropping, and the kept part inside it (as seen on screen)
    const b = baked(p, fr, true), K = fit(b, W, 200), w = b.c.width * K, h = b.c.height * K, x = W / 2 - w / 2, y = 225 - h;
    const c = fr.c || [0, 0, 0, 0], side = fr.m ^ flipOf(p.name, fr.s) ? [c[0], c[1], c[2], c[3]] : [c[2], c[1], c[0], c[3]];
    return { b, x, y, w, h, side, xs: [x + side[0] * w, x + w - side[2] * w], ys: [y + side[1] * h, y + h - side[3] * h] };
  }
  function drawEd() {
    if (!$('shEdit').classList.contains('on')) return;
    const p = pOf(cur), L = edList(), fr = F(L[edI]), { g, W } = stage($('edCv'), 270, 225);
    $('edN').textContent = `${role.toUpperCase()} frame ${edI + 1} of ${L.length}`; $('edK').value = Math.round(fr.k * 100); $('edR').value = fr.r;
    $('edCrop').className = cropping ? 'on' : ''; $('edCrop').textContent = cropping ? 'DONE CROPPING' : 'CROP';
    $('edHelp').textContent = cropping ? 'Drag the orange corners around the part you want to keep.' : 'Drag the sprite to move it. The faint one is the frame before.';
    if (!pic(p, fr.s).ok) return;
    if (!cropping) { if (L.length > 1) drawFrame(g, p, F(L[(edI + L.length - 1) % L.length]), W, 225, 200, .28); drawFrame(g, p, fr, W, 225, 200); return; }
    const r = cropBox(p, fr, W), [x0, x1] = r.xs, [y0, y1] = r.ys;
    g.save(); g.translate(W / 2, 225); g.scale(-1, 1); g.drawImage(r.b.c, -r.w / 2, -r.h, r.w, r.h); g.restore();
    g.fillStyle = 'rgba(7,8,15,.75)'; g.fillRect(r.x, r.y, r.w, y0 - r.y); g.fillRect(r.x, y1, r.w, r.y + r.h - y1); g.fillRect(r.x, y0, x0 - r.x, y1 - y0); g.fillRect(x1, y0, r.x + r.w - x1, y1 - y0);
    g.strokeStyle = g.fillStyle = '#ffb73a'; g.lineWidth = 2; g.strokeRect(x0, y0, x1 - x0, y1 - y0); for (const x of r.xs) for (const y of r.ys) { g.beginPath(); g.arc(x, y, 9, 0, 6.283); g.fill(); }
  }
  function wireEd() {
    const cv = $('edCv'), at = e => { const q = cv.getBoundingClientRect(); return [e.clientX - q.left, e.clientY - q.top]; };
    cv.addEventListener('pointerdown', e => {
      const p = pOf(cur), fr = F(edList()[edI]), [px, py] = at(e), W = cv.clientWidth; if (!pic(p, fr.s).ok) return;
      if (cropping) { const r = cropBox(p, fr, W), near = (v, a) => Math.abs(v - a[0]) < Math.abs(v - a[1]) ? 0 : 1; grip = { cx: near(px, r.xs), cy: near(py, r.ys) }; }
      else { const b = baked(p, fr); grip = { px, py, x: fr.x, y: fr.y, h: b.c.height * fit(b, W, 200) }; }
      try { cv.setPointerCapture(e.pointerId); } catch (x) { }
    });
    cv.addEventListener('pointermove', e => {
      if (!grip) return; const [px, py] = at(e), fr = F(edList()[edI]);
      if (!cropping) { edit({ x: clamp(grip.x + (px - grip.px) / grip.h, -1.5, 1.5), y: clamp(grip.y - (py - grip.py) / grip.h, -1, 1.5) }); return; }
      const r = cropBox(pOf(cur), fr, cv.clientWidth), s = r.side.slice(), ux = (px - r.x) / r.w, uy = (py - r.y) / r.h;
      if (grip.cx) s[2] = clamp(1 - ux, 0, .8 - s[0]); else s[0] = clamp(ux, 0, .8 - s[2]);
      if (grip.cy) s[3] = clamp(1 - uy, 0, .8 - s[1]); else s[1] = clamp(uy, 0, .8 - s[3]);
      const c = (fr.m ^ flipOf(cur, fr.s) ? [s[0], s[1], s[2], s[3]] : [s[2], s[1], s[0], s[3]]).map(v => Math.round(v * 100) / 100); edit({ c: c.some(v => v) ? c : null });
    });
    cv.addEventListener('pointerup', () => grip = null); cv.addEventListener('pointercancel', () => grip = null);
    $('edK').oninput = e => edit({ k: e.target.value / 100 }); $('edR').oninput = e => edit({ r: +e.target.value });
    $('edFlip').onclick = () => edit({ m: F(edList()[edI]).m ? 0 : 1 });
    $('edCrop').onclick = () => { cropping = !cropping; drawEd(); };
    $('edReset').onclick = () => edit({ m: 0, x: 0, y: 0, k: 1, r: 0, c: null });
    for (const [id, d] of [['edPrev', -1], ['edNext', 1]]) $(id).onclick = () => { const n = edList().length; edI = (edI + d + n) % n; cropping = false; loadEd(); };
    $('edDone').onclick = $('xe').onclick = closeEd;
  }

  // ---- Pokémon list, menu, restore, export
  const closeSheets = () => { const o = document.querySelector('#sr_root .sr-sheet.on'); document.querySelectorAll('#sr_root .sr-sheet').forEach(s => s.classList.remove('on')); if (o && o.id === 'sr_shMenu' && gridOn) renderGrid(); return !!o; };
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
      for (const k of ids) { const d = document.createElement('div'); d.innerHTML = `<img src="${url(p, k)}"${flipCss(k)}>${k.startsWith('o:') ? 'game ' + k.slice(2) : '#' + k}`; d.onclick = () => openTick(k, cat); t.append(d); }
      $('menuT').textContent = c.n + ' (' + ids.length + ')'; const back = document.createElement('button'); back.className = 'sr-act gray'; back.textContent = '\u25C0 Back. Tap a sprite to change where it is used'; back.onclick = () => openMenu(); b.append(back);
      if (cat === 'stand') act('Breathing while standing: ' + (myOf().breathe ? 'ON' : 'OFF'), myOf().breathe ? '' : 'gray', () => { setMy('breathe', myOf().breathe ? 0 : 1); openMenu(cat); });
      b.append(t);
    } else {
      $('menuT').textContent = 'Sprites: ' + cur;
      const h = document.createElement('div'); h.className = 'sr-help'; h.innerHTML = 'REJECT = ignored, the game never uses that sprite. A sprite with a category is used only there (ANY = every attack and hit). Skipped or unsorted sprites stay random, as before. Everything is saved as you go.'; b.append(h);
      act(S.own ? '\u2611 Showing the game\u2019s own 2D sprites too (tap to hide)' : '\u2610 Also show the game\u2019s own 2D sprites, with animations (tap)', 'gray', () => { S.own = S.own ? 0 : 1; save(); q = pending(p); show(); openMenu(); });
      for (const c of ALL) { const ids = list(p).filter(k => tagsOf(cur, k).includes(c.k)), r = document.createElement('div'); r.className = 'sr-row'; r.innerHTML = `<span style="width:12px;height:12px;border-radius:50%;background:${c.c};flex:none"></span><div class="grow">${c.n}</div><b>${ids.length}</b>`; r.onclick = () => openMenu(c.k); b.append(r); }
      if (S.bak[cur] !== undefined) act('\u21B6 Undo restore for ' + cur, '', () => { if (S.bak[cur]) S.data[cur] = S.bak[cur]; if (S.bakA[cur]) S.my[cur] = S.bakA[cur]; if (S.bakF[cur]) S.flip[cur] = S.bakF[cur]; delete S.bak[cur]; save(); q = pending(p); show(); openMenu(); toast('Your sorting is back'); });
      act('Restore ' + cur + ' to default', 'gray', () => { S.bak[cur] = S.data[cur] ? JSON.parse(JSON.stringify(S.data[cur])) : null; S.bakA[cur] = S.my[cur] ? JSON.parse(JSON.stringify(S.my[cur])) : null; S.bakF[cur] = S.flip[cur] ? JSON.parse(JSON.stringify(S.flip[cur])) : null; delete S.data[cur]; delete S.my[cur]; delete S.flip[cur]; save(); undo = []; q = pending(p); show(); closeSheets(); toast('Restored. Menu \u2192 Undo restore reverts it'); });
      if (EXAMPLE[cur]) act('Load my Charizard example (auto-sorted)', 'gray', () => { S.bak[cur] = S.data[cur] ? JSON.parse(JSON.stringify(S.data[cur])) : null; const have = new Set(list(p)); S.data[cur] = {}; for (const [cc, ids] of Object.entries(EXAMPLE[cur])) for (const id of ids.split(' ')) if (have.has(id)) { const t = S.data[cur][id] || []; if (!t.includes(cc)) t.push(cc); S.data[cur][id] = t; } save(); q = pending(p); show(); closeSheets(); toast('Example loaded. Undo restore reverts it'); });
      act('Restore ALL Pok\u00e9mon to default', 'red', () => { if (confirm('Clear all sprite sorting for every Pok\u00e9mon?')) { S.bakAll = JSON.stringify(S.data); S.bakAllA = JSON.stringify(S.my); S.bakAllF = JSON.stringify(S.flip); S.data = {}; S.my = {}; S.flip = {}; S.bak = {}; save(); undo = []; q = pending(p); show(); closeSheets(); toast('All restored. Menu \u2192 Undo restore all reverts it'); } });
      if (S.bakAll) act('\u21B6 Undo restore all', '', () => { try { S.data = JSON.parse(S.bakAll); S.my = JSON.parse(S.bakAllA || '{}'); S.flip = JSON.parse(S.bakAllF || '{}'); } catch (e) { } delete S.bakAll; delete S.bakAllA; delete S.bakAllF; save(); q = pending(p); show(); openMenu(); toast('Your sorting is back'); });
      act('Save everything to Downloads', 'gray', () => doSave(exportData(false))); act('Share\u2026', 'gray', () => doShare(exportData(false))); act('Copy this Pok\u00e9mon only', 'gray', () => doCopy(exportData(true)));
    }
    $('shMenu').classList.add('on');
  }
  const toggled = (tags, k) => tags.includes(k) ? tags.filter(x => x !== k) : k === 'reject' ? ['reject'] : [...tags.filter(x => x !== 'reject' && x !== 'random'), k]; // reject stands alone
  function openTick(id, from) { // every category as a tick box, for one sprite
    const p = pOf(cur), b = $('menuBody'), have = tagsOf(cur, id); b.innerHTML = ''; $('menuT').textContent = 'Where is it used?';
    const im = document.createElement('img'); im.src = url(p, id); im.className = 'sr-one'; if (flipOf(cur, id)) im.style.transform = 'scaleX(-1)'; const box = document.createElement('div'); box.className = 'sr-ticks'; b.append(im, box);
    if (canFlip(id)) act((flipOf(cur, id) ? '\u2611' : '\u2610') + ' Flip (this sprite faces the wrong way)', 'gray', () => { toggleFlip(id); openTick(id, from); });
    b.append(box);
    for (const c of ALL) { if (c === RANDOM || (c === WINGS && !isFlyT(p))) continue; const t = document.createElement('button'), on = have.includes(c.k); t.className = on ? 'on' : ''; t.innerHTML = `${on ? '\u2611' : '\u2610'} ${c.n}`; t.onclick = () => { const prev = tagsOf(cur, id).slice(); undo.push({ p: cur, s: id, prev }); setTags(cur, id, toggled(prev, c.k)); save(); openTick(id, from); }; box.append(t); }
    act('Done', '', () => { q = pending(p); show(); if (from === null) closeSheets(); else openMenu(from); });
  }
  function exportData(only) {
    const out = { version: 1, note: 'unsorted, skipped and random sprites are used anywhere by the game; o:* are the game\u2019s own sprites', categories: ALL.map(c => ({ key: c.k, name: c.n })), pokemon: {} };
    for (const p of only ? [pOf(cur)] : dexP()) { const by = {}; for (const c of ALL) { const ids = Object.keys(src(p.name).data[p.name] || {}).filter(k => tagsOf(p.name, k).includes(c.k)); if (ids.length) by[c.k] = ids; } if (Object.keys(by).length || src(p.name).my[p.name] || Object.keys(flipsOf(p.name)).length || only) out.pokemon[p.name] = { id: p.id, byCategory: by, animations: src(p.name).my[p.name], flipped: Object.keys(flipsOf(p.name)) }; }
    return JSON.stringify(out, null, 1);
  }
  const stamp = () => { const d = new Date(), z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}_${z(d.getHours())}${z(d.getMinutes())}`; };
  function doSave(t) { const name = `sprite_sort_${stamp()}.json`; if (window.PF && PF.saveFile) toast(PF.saveFile(name, t)); else { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'application/json' })); a.download = name; a.click(); toast('Downloaded ' + name); } }
  function doShare(t) { if (window.PF && PF.shareText) PF.shareText(t); else doCopy(t); }
  function doCopy(t) { if (window.PF && PF.copyText) { PF.copyText(t); return; } try { if (navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(t); toast('Copied'); return; } } catch (e) { } const x = document.createElement('textarea'); x.value = t; document.body.append(x); x.select(); document.execCommand('copy'); x.remove(); toast('Copied'); }

  function wire() {
    wireEd(); ring(); const card = $('card');
    card.addEventListener('pointerdown', e => { if (!q.length) return; drag = { x: e.clientX, y: e.clientY }; card.className = ''; try { card.setPointerCapture(e.pointerId); } catch (x) { } });
    card.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y, dist = Math.hypot(dx, dy); card.style.transform = `translate(${dx}px,${dy}px) rotate(${dx * .04}deg)`; const t = targetAt(e.clientX, e.clientY, dx, dy, dist); Object.assign(drag, { cat: t.cat, hit: t.hit, dx, dy, dist }); setHot(t.cat); });
    card.addEventListener('pointerup', release); card.addEventListener('pointercancel', release);
    $('undo').onclick = undoLast; $('skip').onclick = () => { if (q.length) commit('random'); };
    $('prevP').onclick = () => step(-1); $('nextP').onclick = () => step(1); $('who').onclick = () => { $('q').value = ''; renderPick(''); $('shPick').classList.add('on'); }; $('q').oninput = e => renderPick(e.target.value);
    $('menu').onclick = () => openMenu(); $('close').onclick = close; $('xp').onclick = $('xm').onclick = $('xa').onclick = closeSheets; $('anim').onclick = openAnim;
    $('sflip').onclick = () => { if (!q.length) return; toggleFlip(q[0]); put(pOf(cur), q[0]); toast(flipOf(cur, q[0]) ? 'Flipped. The game mirrors this sprite' : 'Back to how it was'); };
    $('next').onclick = () => { const n = dexP().find(p => pending(p).length); if (n) choose(n.name); else toast('Everything is sorted'); };
    $('multi').onclick = () => { if (!q.length) return; if (!multi) { multi = []; paintMulti(); return; } const L = multi; multi = null; paintMulti(); if (L.length) commit(L); };
    $('toGrid').onclick = () => setGrid(true); $('gSwipe').onclick = () => setGrid(false); $('gUndo').onclick = undoLast; $('gAnim').onclick = openAnim;
    $('gSize').onclick = () => { gBig = !gBig; $('gSize').textContent = gBig ? 'SMALL' : 'BIG'; $('gCells').classList.toggle('big', gBig); };
    const fil = document.querySelectorAll('#sr_root .sr-gfil [data-f]'); fil.forEach(b => b.onclick = () => { gFil = b.dataset.f; fil.forEach(x => x.classList.toggle('on', x === b)); renderGrid(); });
  }
  function open() {
    build(); const L = dexP(), sel = typeof selYou === 'number' && POKEDEX[selYou - 1] && XS[selYou] ? POKEDEX[selYou - 1].name : null, want = sel || S.last;
    gid('sr_root').classList.add('on'); gridOn = true; gid('sr_phone').classList.add('grid'); if (window.PF && PF.orient) PF.orient(true); choose(L.some(p => p.name === want) ? want : L[0].name);
  }
  function close() { const r = gid('sr_root'); if (r) r.classList.remove('on'); if (window.PF && PF.orient) PF.orient(false); if (typeof refreshMenu === 'function') try { refreshMenu(); } catch (e) { } }
  const isOpen = () => { const r = gid('sr_root'); return !!r && r.classList.contains('on'); };
  const optBtn = gid('optSort'); if (optBtn) optBtn.onclick = open;
  const chips = () => document.querySelectorAll('.pickchip'), paintPicks = () => chips().forEach(b => b.classList.toggle('sel', (b.dataset.v === '1') === picksOn));
  chips().forEach(b => b.onclick = () => { picksOn = b.dataset.v === '1'; try { localStorage.setItem('pf_picks', b.dataset.v); } catch (e) { } paintPicks(); }); paintPicks();
  // tags the game uses: { spriteId or 'o:hg': [categories] }, without skipped ones
  function tags(name) { const o = {}, d = src(name).data[name]; if (d) for (const k in d) { const t = d[k].filter(x => x !== 'random'); if (t.length) o[k] = t; } return o; }
  // the player's own animations for the game: frames per action, breathing, and which default animations are switched off
  function anims(name) {
    const m = src(name).my[name] || {}, o = { keep: m.keep || {}, breathe: !!m.breathe, noWalk: !!m.noWalk, noFront: tagsOf(name, 'o:front').includes('reject'), noBack: tagsOf(name, 'o:back').includes('reject') };
    const mir = f => { const x = F(f); x.m ^= flipOf(name, x.s); return x; };
    for (const [r] of ROLES) o[r] = setsOf(m, r).filter(s => s.length).map(s => s.map(mir));
    o.opt = {}; for (const [r] of ROLES) { const q = optOf(m, r); o.opt[r] = { ord: q.ord, spd: SPEEDS[q.spd], fx: q.fx }; }
    return o;
  }
  return { open, close, isOpen, back: () => { if (isOpen() && $('shEdit').classList.contains('on')) closeEd(); else if (!closeSheets()) { if (isOpen() && !gridOn) setGrid(true); else close(); } }, tags, anims, bake, flips: flipsOf, roles: ROLES.map(r => r[0]), loops, url: (name, k) => url(pOf(name), k), ownKey: k => OWNKEY[k.slice(2)] };
})();
