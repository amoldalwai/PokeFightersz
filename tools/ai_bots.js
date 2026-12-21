// Human-like scripted bots for tuning the AI. Load into the game page, then: await bench('label', brain, {knob:value}, bots, reps)
window.BOTS = (() => {
  const R = Math.random, toward = () => E.x > P.x ? 'd' : 'a', away = () => E.x > P.x ? 'a' : 'd', clear = () => { keys.a = keys.d = keys.s = false; };
  return {
    spammer: s => { clear(); const d = Math.abs(E.x - P.x); if (d < 260) keys[away()] = true; else if (d > 480) keys[toward()] = true; if (d > 180 && d < 520 && R() < .05) pulse.ranged = true; if (R() < .01) keys.s = true; },
    turtle: s => { clear(); const d = Math.abs(E.x - P.x); keys.s = true; if (d > 220) { keys.s = false; keys[toward()] = true; } if (d < 150 && s.t % 140 === 0) { keys.s = false; pulse.melee = true; } },
    whiffer: s => { clear(); const d = Math.abs(E.x - P.x); if (d > 125) keys[toward()] = true; if (d < 190 && s.t % 22 === 0) pulse.melee = true; if (s.t % 160 === 0) pulse.dash = true; },
    combo: s => { clear(); const d = Math.abs(E.x - P.x); if (d > 120) keys[toward()] = true; else { const k = s.t % 130; if (k === 0 || k === 20) pulse.melee = true; if (k === 40) pulse.special = true; if (k === 70) keys.s = true; } },
    mixed: s => { clear(); const d = Math.abs(E.x - P.x); if (d > 260) keys[toward()] = true; else if (d < 110 && R() < .3) keys[away()] = true; if (d < 150 && R() < .5) pulse.melee = true; else if (d > 180 && d < 500 && R() < .25) pulse.ranged = true; if (R() < .04) keys.s = true; },
  };
})();
window.runBot = async (name, a, b, brain, diff, secs) => {
  GM.brain = brain; selDiff = diff; bestOf = 1; selYou = a; selRival = b; await startMatch({});
  let g = 0, started = 0; const s = { t: 0 }, bot = BOTS[name];
  while (state !== 'over' && state !== 'menu' && g < 60 * (secs + 8) && (started === 0 || s.t < 60 * secs)) {
    g++; now += 1 / 60; if (state === 'intro' && vsWait) vsStart();
    if (state === 'fight') { started = 1; s.t++; bot(s); }
    step(1 / 60);
  }
  keys.a = keys.d = keys.s = false;
  return { bot: P.hp / P.maxhp, ai: E.hp / E.maxhp, t: s.t / 60 };
};
window.bench = async (label, brain, patch, bots = ['spammer', 'mixed', 'whiffer'], reps = 4, diff = 'Hard') => {
  const H = DIFF[diff], save = { ...H }; Object.assign(H, patch);
  const pairs = [[6, 9], [68, 65], [94, 25], [150, 143]]; let w = 0, n = 0, df = 0;
  for (const bot of bots) for (const [a, b] of pairs) for (let i = 0; i < reps; i++) { aiLoss = 0; localStorage.removeItem('pf_aimem'); const r = await runBot(bot, a, b, brain, diff, 60); n++; if (r.ai > r.bot) w++; df += r.ai - r.bot; }
  Object.assign(H, save); return `${label}: AIwin ${w}/${n} avgDiff ${(df / n * 100).toFixed(1)}`;
};
