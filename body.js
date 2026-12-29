// Body feel. "Use stats to change behaviour" (Settings, Gameplay): weight and speed give each fighter a body class, the defences and height matter, and heavy, ghost
// and four-legged Pokemon dash their own way. Always on: early presses are remembered, perfect dodge, dash attack, charged hit, dive kick, directional finishers,
// quick get-up and the landing stomp. Online the host's setting is used.
// Everything here runs inside the simulation, so it must never use Math.random for anything that matters.
const BODY = (() => {
  // spd run, jump, dash speed, atk melee speed, dmg dealt, kb knock-back taken; lane: delay before moving, invincible time, wait before the next, slide rate
  const T = {
    off: { id: '', name: '', spd: 1, jump: 1, dash: 1, atk: 1, dmg: 1, kb: 1 },
    feather: { id: 'feather', name: 'FEATHERWEIGHT', spd: 1.12, jump: 1.08, dash: 1, atk: 1.18, dmg: .85, kb: 1.2, chain: 3, dashes: 2, lane: { delay: 0, win: .3, cool: .35, rate: 1.5 } },
    speed: { id: 'speed', name: 'SPEEDSTER', spd: 1.16, jump: 1.04, dash: 1.1, atk: 1.15, dmg: .88, kb: 1.1, dashCancel: true, lane: { delay: 0, win: .28, cool: .35, rate: 1.45 } },
    all: { id: 'all', name: 'ALL-ROUNDER', spd: 1, jump: 1, dash: 1, atk: 1, dmg: 1, kb: 1, lane: { delay: .05, win: .22, cool: .5, rate: 1.1 } },
    bruiser: { id: 'bruiser', name: 'BRUISER', spd: .93, jump: .95, dash: .95, atk: .94, dmg: 1.08, kb: .85, guardWear: 1.6, grab: .1, lane: { delay: .1, win: .18, cool: .65, rate: .95 } },
    titan: { id: 'titan', name: 'TITAN', spd: .86, jump: .84, dash: .9, atk: .86, dmg: 1.08, kb: .7, armor: true, quake: true, guardWear: 1.3, lane: { delay: .18, win: .15, cool: .8, rate: .8 } },
  };
  const even = () => balanced && !NETG.on; // Balanced stats keeps the class moves but evens out damage and defence
  const cls = p => p.w >= 300 || (p.w >= 150 && p.spe < 80) ? 'titan' : p.spe >= 100 && p.w < 80 ? 'speed' : p.w <= 15 ? 'feather' : (p.w >= 60 && p.atk >= 85) || p.w >= 100 ? 'bruiser' : 'all';
  const CONTACT = new Set(['combo', 'dash', 'leap', 'spin', 'slash', 'quake', 'dig', 'swoop', 'boulder']);
  const QUAD = new Set([1,2,3,19,20,25,29,30,32,33,37,38,52,53,58,59,77,78,79,111,128,133,134,135,136,152,153,154,156,157,161,162,172,179,196,197,203,220,221,228,229,231,232,234,243,244,245,258,261,262,263,264,287,300,301,304,305,309,310,322,323,324,357,359,365,372,373,387,388,389,399,403,404,405,410,411,417,418,419,431,432,434,435,449,450,470,471,473,483,485,492,493]); // PokeAPI body shape "quadruped"
  const slug = n => n.toLowerCase().replace(/ /g, '-');
  const physical = (name, key) => { const m = MOVEDEX[slug(name)]; return m && m.cls !== 'status' ? m.cls === 'physical' : CONTACT.has(key); };
  const guardK = v => clamp(1 - (v - 75) * .0025, .72, 1.15);
  const dashKind = (p, types) => { const c = cls(p); return types.includes('ghost') ? 'ghost' : c !== 'feather' && c !== 'titan' && p.spe >= 60 && QUAD.has(p.id) ? 'pounce' : p.w >= 100 ? 'charge' : ''; };
  const reachK = h => clamp(1 + (h - 142) / 142 * .6, .8, 1.22);
  const ABOUT = { // what a player should expect from each class
    feather: ['Dodges at once and stays safe longer', 'Double dash and a 4-hit combo', 'Quick attacks, but weak hits and thrown far'],
    speed: ['The fastest: runs, dashes and attacks quicker', 'Dodges at once and can dash out of its own attack', 'Low damage'],
    all: ['Average speed, damage and dodge'],
    bruiser: ['Hits harder, wears down guards and grabs better', 'Slower, and a bit slow to evade'],
    titan: ['Slow to evade: change lane early', 'Slow walk, slow attacks and a low jump', 'Light hits do not make it flinch', 'Hits 8% harder, and its landing after a jump sends a shockwave'],
  };
  const DASH_TXT = { ghost: 'Ghost dash: passes through the foe and comes out behind', pounce: 'Pounce: its dash is a low leap that hits on landing. Guard it, then punish', charge: 'Shoulder charge: a slow rush that light hits cannot stop. Jump or change lane' };
  function notes(p) {
    const c = cls(p), lines = [...ABOUT[c]], d = dashKind(p, p.types);
    if (d) lines.push(DASH_TXT[d]);
    for (const [v, kind] of [[p.def, 'physical'], [p.spd, 'special']]) { const n = Math.round((guardK(v) - 1) * 100); if (Math.abs(n) >= 5) lines.push(`Takes ${Math.abs(n)}% ${n < 0 ? 'less' : 'more'} damage from ${kind} moves`); }
    const r = reachK(clamp((70 + 85 * Math.sqrt(p.h)) * .92, 100, 190)); // the drawn height, as in makeFighter
    if (r >= 1.08) lines.push('Tall: longer reach, easier to hit'); else if (r <= .92) lines.push('Small: shorter reach, harder to hit');
    return { name: T[c].name, lines, always: p.w >= 100 ? 'Heavy: it lands with a stomp that shakes the screen and cracks the floor' : '' };
  }
  return {
    notes,
    of: p => GM.body ? T[cls(p)] : T.off,
    pounces: f => !!f.body.id && dashKind(f.p, f.kit.types) === 'pounce',
    charges: f => !!f.body.id && dashKind(f.p, f.kit.types) === 'charge',
    ghosts: f => !!f.body.id && dashKind(f.p, f.kit.types) === 'ghost',
    reach: f => f.body.id ? reachK(f.h) : 1,
    guard: f => f.body && f.body.id && !even() ? guardK(f.p.def) : 1,
    note(f) { // which defence the foe will use against what was just cast
      const a = f.act; if (a.name === 'ranged') f.lastPhys = physical(f.kit.ranged.name); else if (a.name === 'sp') f.lastPhys = physical(a.sp.name, a.key); else if (a.name === 'beam') f.lastPhys = false;
    },
    hit(att, def, amount) { // damage multiplier: the attacker's class, the defender's Defense or Sp. Def, and a perfect-dodge counter
      let m = 1;
      if (att.body && att.body.id && !even()) { const a = att.act, phys = a && (a.name === 'melee' || a.name === 'grab' || a.charge) ? true : att.lastPhys; m = att.body.dmg * guardK(phys ? def.p.def : def.p.spd); }
      if (att.perfT > now && amount > 0 && !att.reflecting) { m *= 1.35; att.perfT = 0; }
      return m;
    },
    shrugs: (def, big) => !big && def.hitT <= 0 && !!((def.body && def.body.armor) || (def.act && def.act.charge)), // light hits do not make it flinch (a stun already running is not cut short)
  };
})();

function startDash(f, dir) {
  const cost = f.ability.gale ? 0 : DASH_STA, a = { name: 'dash', t: 0, dir: dir || f.face };
  if (BODY.charges(f)) a.charge = true; else if (BODY.ghosts(f)) a.ghost = true; else if (BODY.pounces(f) && !isFly(f)) a.pounce = true;
  if (!canSpend(f, cost)) return false; spend(f, cost);
  if (a.pounce) f.vz = 600;
  if (f.body.dashes) { f.dashN = now - (f.dashAt || -9) < 1 ? (f.dashN || 0) + 1 : 1; f.dashCool = f.dashN < f.body.dashes ? .22 : .9; if (f.dashN >= f.body.dashes) f.dashN = 0; f.dashAt = now; }
  else f.dashCool = a.charge ? 1.1 : a.pounce ? .9 : .6;
  f.act = a; sfx('dash'); return true;
}
function dashTick(f, o, a, dt) {
  if (a.charge) { // shoulder charge: slower than a dash, shoves the foe and is not stopped by light hits
    f.vx = a.dir * (a.t < .42 ? 620 * f.body.dash : 140); ghost(f);
    if (!a.hit && a.t > .06 && a.t < .45 && Math.abs(o.z + o.lift - f.z - f.lift) < 60 && inReach(f, o, 12)) { a.hit = true; damage(f, o, f.kit.melee.dmg * .8, a.dir * 640, center(o), true, f.kit.melee.type); f.vx *= .3; shake = Math.max(shake, 9); }
    if (a.t >= .55) endAct(f); return;
  }
  if (a.pounce) { // a low leap that hits as it comes down; guard it and punish the landing
    if (a.down === undefined && f.z <= 0 && a.t > .1) { a.down = a.t; if (!a.hit) f.whiffT = .2; }
    if (a.down !== undefined) { f.vx = 0; if (a.t - a.down > .16) endAct(f); return; }
    f.vx = a.dir * (a.hit ? a.after : 640); ghost(f);
    if (!a.hit && a.t > .18 && inReach(f, o, 14)) { a.hit = true; a.after = o.guarding ? -260 : 120; damage(f, o, f.kit.melee.dmg * .8, a.dir * 360, center(o), false, f.kit.melee.type); f.vx = a.dir * a.after; }
    return;
  }
  f.vx = a.dir * (a.t < .22 ? 1000 * f.body.dash : 250);
  if (a.ghost) { // ghost dash: untouchable and faded, and it comes out behind a foe that is close enough
    if (a.t < .3) { f.inv = Math.max(f.inv, .06); f.fade = .3; } else f.fade = 1;
    if (!a.through && a.t >= .1 && !o.dead && Math.sign(o.x - f.x) === a.dir && Math.abs(o.x - f.x) < 330 && Math.abs(f.lp - o.lp) < .6) { a.through = true; puff(f.x, GROUND + laneY(f), 6, 'rgba(120,80,170,.7)', 90); f.x = clamp(o.x + a.dir * (o.w * .35 + f.w * .35 + 20), WALL_L, WALL_R); f.face = -a.dir; a.t = .24; f.vx = 0; }
    if (a.t >= .34) endAct(f); return;
  }
  if (a.t < .2) f.inv = Math.max(f.inv, .06); ghost(f);
  if (isFly(f) && a.dir === (Math.sign(o.x - f.x) || f.face)) { const c1 = center(f), c2 = center(o); aimLunge(f, o, dt, Math.min(2500, Math.abs(f.vx) * Math.abs(c2.y - c1.y) / Math.max(120, Math.abs(c2.x - c1.x)))); } // dashing at the foe flies the straight line to it
  if (a.t >= .3) endAct(f);
}

// a dodge is perfect when something was about to land
const harmless = a => (TM[a.key] && TM[a.key].self) || (MOVEDEX[a.sp.name.toLowerCase().replace(/ /g, '-')] || {}).cls === 'status';
function threatened(f, o) {
  const a = o.act;
  if (!o.dead && a && Math.abs(o.x - f.x) < 230 && Math.abs(o.lp - f.lp) < .6 && o.face === (Math.sign(f.x - o.x) || o.face) && ((a.name === 'melee' && a.t < .28 && !a.holding) || (a.name === 'grab' && a.t < .32) || (a.name === 'sp' && a.t < .4 && !harmless(a)) || (a.name === 'dash' && (a.charge || a.pounce)))) return true;
  if (a && a.name === 'beam' && a.t > .7 && a.t < 1.3) return true;
  const c = center(f); return projectiles.some(p => p.owner !== f && Math.sign(f.x - p.x) === Math.sign(p.vx) && Math.abs(f.x - p.x) < 210 && Math.abs(p.y - c.y) < f.h * .8);
}
function doLane(f, o, nl, ev) {
  const perfect = threatened(f, o);
  f.lane = nl; f.laneCool = ev.cool; f.laneRate = ev.rate; f.inv = Math.max(f.inv, ev.win); ghost(f); puff(f.x, GROUND + laneY(f), 4, 'rgba(230,200,150,.5)', 50); sfx('whip');
  if (perfect) { f.perfT = now + 1.2; f.sta = Math.min(100, f.sta + 15); f.ki = Math.min(100, f.ki + 8); f.inv = Math.max(f.inv, .3); floatText(f.x, GROUND - f.z - f.lift - f.h - 16, 'PERFECT DODGE', '#7ff4ff', 24); sfx('parry'); }
}
function laneStep(f, o, to) { // heavy bodies take a moment to get moving
  const ev = f.body.lane || evadeStats(f);
  if (ev.delay) f.laneQ = { to, t: ev.delay, ev }; else doLane(f, o, to, ev);
}
function laneTick(f, o, dt) {
  const q = f.laneQ; if (!q) return;
  if (f.hitT > 0 || f.sleepT > 0 || f.freezeT > 0 || f.dead) f.laneQ = null; else if ((q.t -= dt) <= 0) { f.laneQ = null; doLane(f, o, q.to, q.ev); }
}

// a press that comes a moment before the fighter is free is kept for that moment (players only)
const BUF_KEYS = ['melee', 'special', 'special2', 'special3', 'ranged', 'beam', 'grab', 'dash', 'up'], BUF_T = .18;
function bufferPress(f, inp, dt) {
  if (f.bufT > 0) f.bufT -= dt;
  if (f.isAI) return; const k = BUF_KEYS.find(n => inp[n]);
  if (k && (f.act || f.hitT > 0 || f.sleepT > 0 || f.freezeT > 0 || f.whiffT > 0 || f.z > 0)) { f.bufK = k; f.bufT = BUF_T; }
}
const buffered = (f, inp) => f.bufT > 0 ? { ...inp, [f.bufK]: true } : inp;

// ---- always on: dive kick, charged hit, directional finishers, quick get-up
function startMelee(f, o, inp) { // down + attack in the air is a dive kick
  const air = f.z > 45 || (isFly(f) && f.lift > 45);
  startAct(f, 'melee'); const a = f.act;
  if (!air || !inp.down || !a || a.name !== 'melee') return;
  a.dive = true; a.fly = a.home = null; f.air = false; f.z += f.lift; f.lift = f.lv = 0; f.face = Math.sign(o.x - f.x) || f.face; f.jumped = false;
}
function diveTick(f, o, a, dt) {
  if (a.lag !== undefined) { a.lag += dt; f.vx = 0; if (a.lag > .25) endAct(f); return; }
  if (f.z <= 0 && a.t > .05) { a.lag = 0; f.vx = 0; if (!a.landed) f.whiffT = .25; return; }
  if (a.t < .08) { f.vz = f.vx = 0; return; } // a short hang so it can be read
  f.vz = -950; f.vx = f.face * 600; ghost(f);
  if (!a.hit && inReach(f, o, f.kit.melee.reach * BODY.reach(f) * .6)) {
    a.hit = true; a.landed = damage(f, o, f.kit.melee.dmg * 1.2, f.face * 420, center(o), true, f.kit.melee.type); meleeFx(f, o, f.kit.melee.name, true);
    if (f.act === a) endAct(f); f.vz = 380; f.kvx = 0;
  }
}
// holding attack through the wind-up loads a slow blow that breaks a guard; a tap is the normal jab
function chargeHold(f, a, dt) {
  if (a.n || a.rush || a.released || a.t < .095) return false;
  if (f.holdAtk && (a.held || 0) < .9) {
    const was = a.held || 0; a.held = was + dt; a.t = .095;
    if (a.held >= .1) { if (!a.holding) { a.holding = true; sfx('charge'); } if (Math.floor(a.held / .12) !== Math.floor(was / .12)) puff(f.x, GROUND - f.z - f.lift - f.h * .4, a.held >= .45 ? 5 : 2, a.held >= .45 ? 'rgba(255,210,70,.9)' : 'rgba(235,235,225,.6)', 80); }
    if (was < .45 && a.held >= .45) { sfx('ctick'); jpush({ k: 'ring', x: f.x, y: GROUND + laneY(f) - 2, col: '#ffd34d', t: 0, life: .35, r: 90, flat: 1 }); }
    return true;
  }
  a.released = true; a.holding = false;
  if ((a.held || 0) >= .45) { a.heavy = true; spend(f, f.kit.melee.sta * .8); }
  return false;
}
function heavyHit(f, o, a) {
  f.breaker = true; a.landed = damage(f, o, f.kit.melee.dmg * 1.9, f.face * 640, center(o), true, f.kit.melee.type); f.breaker = false; if (a.landed && o.z < 60) IMPACT.add('slab', o.x, { ly: laneY(o) }); meleeFx(f, o, f.kit.melee.name, true);
}
function finisher(f, o, a, dir) { // last hit of a combo: down sweeps, forward pushes (neutral or up launches as before)
  const sweep = dir === 'sweep';
  if (sweep && o.z + o.lift > 40) return; // jumping over a sweep
  a.landed = damage(f, o, f.kit.melee.dmg * 1.15, f.face * (sweep ? 140 : 900), center(o), true, f.kit.melee.type); meleeFx(f, o, f.kit.melee.name, true);
  if (!a.landed || o.hitT <= 0 || o.dead) return;
  o.smash = false; o.hv = sweep ? 0 : 2; o.hitT = Math.max(o.hitT, sweep ? 1.25 : 1); o.inv = Math.max(o.inv, o.hitT + .35); // hv 2 is the long skid
  o.toss = sweep ? 1 : 0; o.tossV = 200; o.vz = sweep ? 240 : 170; o.kvx = f.face * (sweep ? 140 : 1400 * (o.body.kb || 1));
  floatText(o.x, GROUND - o.z - o.lift - o.h - 34, sweep ? 'SWEEP!' : 'PUSH!', '#ffd34d', 26);
}
function getUp(f) {
  f.toss = f.tossV = f.hv = 0; f.smash = false; f.hitT = .1; f.kvx *= .3; f.vz = 300; f.inv = Math.max(f.inv, .45); f.bufT = 0; f.downAt = -9;
  floatText(f.x, GROUND - f.h - 24, 'QUICK GET-UP', '#7dff9a', 20); sfx('whip');
}
function quickUp(f) { // tap jump as you touch the floor after a knockdown
  if (!f.hitBig || f.hitT <= .2 || f.dead) return;
  f.downAt = now;
  if (f.isAI ? Math.random() < (selDiff === 'Hard' ? .3 : selDiff === 'Normal' ? .15 : .05) : now - (f.upAt ?? -9) < .2) getUp(f);
}
function feelTick(f, o, inp) { // remember what is held this frame
  f.holdAtk = !!inp.hold;
  f.dirIn = f.isAI ? (f.act && f.act.aiDir) || '' : inp.down ? 'sweep' : (o.x > f.x ? inp.r : inp.l) ? 'push' : '';
  if (inp.up) { f.upAt = now; if (f.hitT > .2 && f.hitBig && !f.dead && now - (f.downAt ?? -9) < .15) getUp(f); }
}

// the computer knows about the new tricks too
function bodyAi(f, o, i) {
  const a = o.act, d = Math.abs(o.x - f.x), lane = Math.abs(o.lane - f.lane) < 1, skill = selDiff === 'Hard' ? .75 : selDiff === 'Normal' ? .45 : .2;
  if (a && a.name === 'dash' && a.charge && d < 320 && lane && !a.seen) { a.seen = true; if (Math.random() < skill) { i.guard = false; if (Math.random() < .5) i.up = true; else i[f.lane > 0 ? 'laneBack' : 'laneFront'] = true; } } // get out of the way of a charge
  if (a && a.name === 'dash' && a.through && !a.seen) { a.seen = true; if (Math.random() < skill) { i.guard = false; i.melee = true; } } // strike a ghost as it comes back
  if (a && a.name === 'dash' && a.pounce && d < 320 && lane && !a.seen) { a.seen = true; if (Math.random() < skill) f.aiGuard = now + .5; } // guard a pounce
  if (now < (f.aiGuard || 0)) i.guard = true;
  if (now < (f.aiHold || 0)) i.hold = true; else if (!f.act && d < 150 && lane && Math.random() < skill * (o.guarding ? .08 : .006)) { f.aiHold = now + .6; i.hold = i.melee = true; i.guard = false; } // charged hit, mostly to break a held guard
  if (f.z > 60 && d < 170 && lane && !f.act && Math.random() < skill * .06) { i.down = i.melee = true; } // dive kick
  const m = f.act;
  if (!m) { if (BODY.charges(f) && d > 160 && d < 380 && lane && f.dashCool <= 0 && Math.random() < .008) { i.dash = true; i.l = o.x < f.x; i.r = o.x > f.x; } return; }
  if (m.name === 'melee' && m.n && !m.aiDir) m.aiDir = Math.random() < skill * .5 ? (Math.random() < .5 ? 'sweep' : 'push') : 'launch';
  if (m.name === 'dash' && !m.charge && !m.pounce && m.t > .1 && d < 200 && lane && !m.ran) { m.ran = true; if (Math.random() < skill) i.melee = true; } // dash attack
  if (f.body.dashCancel && m.name === 'melee' && m.landed && m.t > .28 && !m.ran) { m.ran = true; if (Math.random() < skill * .3) { i.dash = true; i.l = o.x > f.x; i.r = !i.l; } } // a speedster slips away
}

function landStomp(f, o) { // heavy Pokemon stomp and shake the screen; small ones only tap
  const w = f.p.w, titan = w >= 100 && BODY.notes(f.p).name === 'TITAN';
  if (w >= 100 && (f.jumped || f.peakZ > 60)) IMPACT.add('crack', f.x, { ly: laneY(f), k: titan ? .9 : .7 });
  if (w >= 100) { const k = clamp((w - 100) / 300, 0, 1); sfx(titan ? 'stompT' : 'stomp'); shake = Math.max(shake, 7 + 6 * k); puff(f.x, GROUND, 10, 'rgba(190,170,130,.8)', 130 + 80 * k); }
  else sfx(w < 30 ? 'landS' : 'land');
  if (f.jumped && f.body.quake && !o.dead && o.z <= 0 && Math.abs(o.x - f.x) < 190 && Math.abs(o.lp - f.lp) < .6) { // a titan's landing shockwave
    jpush({ k: 'ring', x: f.x, y: GROUND + laneY(f) - 2, col: '#e8c890', t: 0, life: .45, r: 190, flat: 1 });
    damage(f, o, f.kit.melee.dmg * .45, (Math.sign(o.x - f.x) || f.face) * 420, center(o), false, 'ground');
  }
  f.jumped = false;
}
