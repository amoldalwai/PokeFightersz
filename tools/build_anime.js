// Pokemon voices for the "Enable Anime Sound" setting, from a local folder of anime clips (one folder per Pokemon: cry.ogg = voice, <name>_cry.ogg = roar).
// Writes assets/anime/{v,r}/<dex id>.mp3 (silence trimmed, loudness evened) and assets/anime/index.txt. Local use only: both are kept out of git.
// Usage: node tools/build_anime.js <clips folder>    (FFMPEG overrides the ffmpeg path)
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm'), { execFileSync } = require('child_process');
const REPO = path.join(__dirname, '..'), SRC = process.argv[2], OUT = path.join(REPO, 'assets', 'anime');
const FF = process.env.FFMPEG || path.join(process.env.LOCALAPPDATA || '', 'Programs/Recordly/resources/app.asar.unpacked/node_modules/ffmpeg-static/ffmpeg.exe');
if (!SRC || !fs.existsSync(SRC)) { console.error('usage: node tools/build_anime.js <clips folder>'); process.exit(1); }
const ctx = {}; vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(REPO, 'data/pokedex.js'), 'utf8') + ';this.D=POKEDEX', ctx);
const flat = s => s.toLowerCase().replace(/[^a-z0-9]/g, ''), folders = new Map();
for (const d of fs.readdirSync(SRC)) { const k = flat(d); (folders.get(k) || folders.set(k, []).get(k)).push(d); }
const FORM = { deoxys: 'deoxys-normal', giratina: 'giratina-altered', shaymin: 'shaymin-land', wormadam: 'wormadam-plant' };
const jobs = [];
for (const p of ctx.D) {
  const files = [...(folders.get(flat(p.name)) || []), ...(FORM[p.name] ? [FORM[p.name]] : [])].filter(d => fs.existsSync(path.join(SRC, d))).flatMap(d => fs.readdirSync(path.join(SRC, d)).map(f => path.join(SRC, d, f)));
  for (const [kind, test] of [['v', f => path.basename(f) === 'cry.ogg'], ['r', f => f.endsWith('_cry.ogg')]]) {
    const f = files.filter(test).map(f => [f, fs.statSync(f).size]).filter(x => x[1] >= 5000).sort((a, b) => b[1] - a[1])[0]; // the 3.5 KB files are empty
    if (f) jobs.push({ id: p.id, kind, src: f[0] });
  }
}
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'pfanime-')), RATE = 44100, BATCH = 40;
const run = args => execFileSync(FF, ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: ['ignore', 'ignore', 'inherit'] });
for (const k of ['v', 'r']) { fs.rmSync(path.join(OUT, k), { recursive: true, force: true }); fs.mkdirSync(path.join(OUT, k), { recursive: true }); }
const has = Array(ctx.D.length + 1).fill('-');
for (let i = 0; i < jobs.length; i += BATCH) {
  const part = jobs.slice(i, i + BATCH), raw = n => path.join(TMP, n + '.raw'), cut = n => path.join(TMP, n + '.cut');
  run([...part.flatMap(j => ['-i', j.src]), ...part.flatMap((j, n) => ['-map', n + ':a', '-ac', '1', '-ar', String(RATE), '-f', 'f32le', raw(n)])]);
  const good = [];
  part.forEach((j, n) => {
    const b = fs.readFileSync(raw(n)), a = new Float32Array(b.buffer, b.byteOffset, b.length >> 2);
    let peak = 0; for (const v of a) peak = Math.max(peak, Math.abs(v));
    if (peak < .02) return;
    let s = 0, e = a.length - 1; while (s < e && Math.abs(a[s]) < peak * .03) s++; while (e > s && Math.abs(a[e]) < peak * .03) e--;
    s = Math.max(0, s - 220); e = Math.min(a.length - 1, e + 2200);
    let sum = 0, count = 0; for (let x = s; x <= e; x++) if (Math.abs(a[x]) > peak * .08) { sum += a[x] * a[x]; count++; }
    const gain = Math.min(.95 / peak, .17 / Math.sqrt(sum / Math.max(1, count))), out = new Float32Array(e - s + 1);
    for (let x = 0; x < out.length; x++) out[x] = a[s + x] * gain * Math.min(1, x / 200, (out.length - 1 - x) / 1500);
    fs.writeFileSync(cut(n), Buffer.from(out.buffer)); good.push({ j, n });
  });
  if (good.length) run([...good.flatMap(g => ['-f', 'f32le', '-ar', String(RATE), '-ac', '1', '-i', cut(g.n)]), ...good.flatMap((g, x) => ['-map', x + ':a', '-c:a', 'libmp3lame', '-q:a', '5', path.join(OUT, g.j.kind, g.j.id + '.mp3')])]);
  for (const { j } of good) has[j.id] = has[j.id] === '-' ? j.kind : 'b';
  console.log(Math.min(i + BATCH, jobs.length) + '/' + jobs.length);
}
fs.writeFileSync(path.join(OUT, 'index.txt'), has.join(''));
fs.rmSync(TMP, { recursive: true, force: true });
const n = c => has.filter((h, i) => i && h === c).length;
console.log(`both ${n('b')}, voice only ${n('v')}, roar only ${n('r')}, none ${n('-')}`);
