// Headless Edge driver over the DevTools protocol. usage: node pf_edge2.js steps.json
// steps: { url } navigates; { js | file, wait, shot } runs JS (awaiting promises), waits ms, then saves a PNG; the JS result is printed as JSON.
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process'), http = require('http');
const steps = JSON.parse(fs.readFileSync(process.argv[2], 'utf8').replace(/^\uFEFF/, ''));
const edge = ['C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', 'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'].find(fs.existsSync);
const port = 9300 + Math.floor(Math.random() * 500), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pfedge-'));
const proc = cp.spawn(edge, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, '--window-size=1280,720', '--hide-scrollbars', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--disable-gpu', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const get = url => new Promise((res, rej) => http.get(url, r => { let d = ''; r.on('data', c => d += c); r.on('end', () => res(d)); }).on('error', rej));
(async () => {
  let list; for (let i = 0; i < 50; i++) { try { list = JSON.parse(await get(`http://127.0.0.1:${port}/json`)); if (list.find(t => t.type === 'page')) break; } catch (e) { } await sleep(200); }
  const ws = new WebSocket(list.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  await send('Page.enable'); await send('Runtime.enable'); await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  for (const s of steps) {
    if (s.vp) { await send('Emulation.setDeviceMetricsOverride', { width: s.vp[0], height: s.vp[1], deviceScaleFactor: 1, mobile: false }); continue; }
    if (s.url) { await send('Page.navigate', { url: s.url }); await sleep(s.wait || 1500); continue; }
    if (s.js || s.file) {
      const expr = s.file ? fs.readFileSync(s.file, 'utf8') : s.js; const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
      if (r.result && r.result.exceptionDetails) console.log('EXC', JSON.stringify(r.result.exceptionDetails.exception || r.result.exceptionDetails).slice(0, 400));
      else if (r.result && r.result.result && r.result.result.value !== undefined) console.log(JSON.stringify(r.result.result.value));
      if (s.wait) await sleep(s.wait);
      if (s.shot) { const p = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(s.shot, Buffer.from(p.result.data, 'base64')); console.log('shot ' + s.shot); }
    }
  }
  ws.close(); proc.kill(); setTimeout(() => process.exit(0), 300);
})().catch(e => { console.log('ERR', e.message); proc.kill(); process.exit(1); });
