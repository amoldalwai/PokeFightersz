// Downloads the FusionDex gallery sprites (plain Pokemon only, no fusions) for dex ids 1..N into a raw folder.
// usage: node --use-system-ca tools/fetch_extrasprites.js [maxId=100] [rawDir=%TEMP%/fd_raw] [minId=1]   then: python tools/build_extrasprites.py [rawDir]
// Files that already exist are skipped, so it can be re-run; an existing index.json is kept and merged. Writes <rawDir>/index.json: { id: { name, s: [sprite ids], a: { sprite id: artists } } }.
// FusionDex numbers Hoenn Pokemon differently from the Pokedex (Treecko is #276), so the number is read from each page title.
const fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm');
const maxId = +process.argv[2] || 100, raw = process.argv[3] || path.join(os.tmpdir(), 'fd_raw'), minId = +process.argv[4] || 1;
const dex = vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'data', 'pokedex.js'), 'utf8') + ';POKEDEX');
const H = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/124.0 Safari/537.36', Referer: 'https://www.fusiondex.org/' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function pool(items, n, fn) { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) await fn(items[i++]); })); }
async function get(url, bin) { for (let t = 0; t < 4; t++) { try { const r = await fetch(url, { headers: H }); if (!r.ok) throw new Error(r.status); return bin ? Buffer.from(await r.arrayBuffer()) : await r.text(); } catch (e) { await sleep(500 * (t + 1)); } } return null; }
(async () => {
  fs.mkdirSync(raw, { recursive: true }); const idx = path.join(raw, 'index.json'), index = fs.existsSync(idx) ? JSON.parse(fs.readFileSync(idx, 'utf8')) : {}, failed = []; let files = 0;
  await pool(dex.filter(p => p.id >= minId && p.id <= maxId), 4, async p => {
    const html = await get(`https://www.fusiondex.org/${p.name}/`); if (!html) { failed.push(p.name); return; }
    const fid = +((html.match(/<title>[^#<]*#(\d+)/) || [])[1] || p.id);
    const g = html.slice(html.indexOf('<section class="gallery">')), arts = g.match(/<article class="sprite-preview[^"]*">[\s\S]*?<\/article>/g) || [], sp = [];
    for (const a of arts) {
      const m = a.match(new RegExp('src="(https://cdn\\.fusiondex\\.org/[^"]+/pif/(' + fid + '[a-z]*)\\.png)"')); if (!m) continue;
      sp.push({ url: m[1], s: m[2], a: (a.match(/<span class="artists">([\s\S]*?)<\/span>/) || [, ''])[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim() });
    }
    const dir = path.join(raw, p.name); fs.mkdirSync(dir, { recursive: true }); const ok = [];
    await pool(sp, 6, async x => {
      const f = path.join(dir, x.s + '.png');
      if (!fs.existsSync(f)) { const b = await get(x.url, true); if (b) fs.writeFileSync(f, b); }
      if (fs.existsSync(f)) { ok.push(x); files++; }
    });
    index[p.id] = { name: p.name, s: ok.map(x => x.s).sort(), a: Object.fromEntries(ok.map(x => [x.s, x.a])) };
    if (ok.length < sp.length) failed.push(p.name + ' (' + (sp.length - ok.length) + ' images)');
    process.stdout.write(p.id + ' ' + p.name + ' ' + ok.length + '\n');
  });
  fs.writeFileSync(idx, JSON.stringify(index));
  console.log('pokemon', Object.keys(index).length, 'sprites', files, 'failed', failed.length ? failed.join(', ') : 'none', 'raw', raw);
})();
