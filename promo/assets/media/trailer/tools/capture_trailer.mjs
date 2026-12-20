#!/usr/bin/env node
/**
 * capture_trailer.mjs — deterministic frame capture for promo/game-trailer.html
 * Adapted from promo/tools/capture_film.mjs (same method: bundled Node + Chrome + CDP).
 *
 *   node promo/assets/media/trailer/tools/capture_trailer.mjs --stills "0.8,1.8,3.0,4.8,7.5,8.6,9.9,11.0,12.5,14.4,15.8,17.9,19.6,21.8" --out promo/assets/media/trailer/stills
 *   node promo/assets/media/trailer/tools/capture_trailer.mjs --frames --fps 30 --out promo/assets/media/trailer/frames/f30
 *
 * Options: --start 0 --end 23 --quality 93 --port 8123
 */
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtempSync, rmSync, writeFileSync, mkdirSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, extname, dirname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const PROMO = resolve(HERE, '../../../..'); // history-site/promo
const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = ms => new Promise(r => setTimeout(r, ms));

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) continue;
    const k = a.slice(2), n = argv[i + 1];
    if (n === undefined || n.startsWith('--')) out[k] = true;
    else { out[k] = n; i++; }
  }
  return out;
}
const args = parseArgs(process.argv.slice(2));
const fps = Number(args.fps || 30);
const start = Number(args.start || 0);
const DUR = 23.0;
const end = Number(args.end || DUR);
const quality = Number(args.quality || 93);
const outDir = resolve(String(args.out || join(PROMO, 'assets', 'media', 'trailer', 'frames', 'f30')));
mkdirSync(outDir, { recursive: true });

/* ---------- tiny static server for promo/ ---------- */
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff': 'font/woff', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json', '.mp4': 'video/mp4', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.srt': 'text/plain; charset=utf-8', '.vtt': 'text/vtt' };
const server = createServer((req, res) => {
  try {
    let p = decodeURIComponent(req.url.split('?')[0]);
    if (p === '/') p = '/index.html';
    const fp = normalize(join(PROMO, p));
    if (!fp.startsWith(PROMO) || !existsSync(fp)) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'Content-Type': MIME[extname(fp)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(readFileSync(fp));
  } catch (e) { res.writeHead(500); res.end(String(e)); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const port = server.address().port;

/* ---------- Chrome + CDP ---------- */
const profileDir = mkdtempSync(join(tmpdir(), 'trailer-capture-'));
const dbgPort = Number(args.port || (9400 + Math.floor(Math.random() * 300)));
const chrome = spawn(CHROME, [
  '--headless=new', `--remote-debugging-port=${dbgPort}`, `--user-data-dir=${profileDir}`,
  '--window-size=1920,1080', '--force-device-scale-factor=1', '--hide-scrollbars',
  '--no-first-run', '--no-default-browser-check', '--disable-gpu',
  '--disable-background-timer-throttling', '--disable-renderer-backgrounding',
  '--disable-backgrounding-occluded-windows', '--remote-allow-origins=*',
  '--font-render-hinting=none', 'about:blank'
], { stdio: ['ignore', 'ignore', 'pipe'] });
let chromeErr = '';
chrome.stderr.on('data', d => { chromeErr += d.toString(); });

async function fetchJson(url) { const r = await fetch(url); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }
let version;
for (let i = 0; i < 100; i++) { try { version = await fetchJson(`http://127.0.0.1:${dbgPort}/json/version`); break; } catch { await sleep(200); } }
if (!version) { console.error('Chrome failed to start:', chromeErr.slice(-800)); process.exit(1); }
const targets = await fetchJson(`http://127.0.0.1:${dbgPort}/json/list`);
const target = targets.find(t => t.type === 'page');
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.addEventListener('open', res, { once: true }); ws.addEventListener('error', () => rej(new Error('ws error')), { once: true }); });
let seq = 0; const pending = new Map(); const events = new Map();
ws.addEventListener('message', ev => {
  let m; try { m = JSON.parse(ev.data); } catch { return; }
  if (m.id && pending.has(m.id)) { const { res, rej } = pending.get(m.id); pending.delete(m.id); if (m.error) rej(new Error(m.error.message)); else res(m.result); }
  else if (m.method && events.has(m.method)) events.get(m.method).forEach(h => h(m.params));
});
const send = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pending.set(id, { res, rej }); ws.send(JSON.stringify({ id, method, params })); });
const on = (method, h) => { if (!events.has(method)) events.set(method, []); events.get(method).push(h); };
const evalJS = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error('eval: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
  return r.result?.value;
};

const errors = [];
on('Runtime.exceptionThrown', p => errors.push(p.exceptionDetails?.exception?.description || p.exceptionDetails?.text || 'exception'));
on('Runtime.consoleAPICalled', p => { if (p.type === 'error') errors.push((p.args || []).map(a => a.value ?? a.description ?? '').join(' ')); });

await Promise.all([send('Page.enable'), send('Runtime.enable'), send('Log.enable')]);
await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
const t0 = Date.now();
await send('Page.navigate', { url: `http://127.0.0.1:${port}/game-trailer.html?capture=1` });
for (let i = 0; i < 400; i++) {
  const ok = await evalJS('!!window.__FILM_READY__').catch(() => false);
  if (ok) break;
  await sleep(100);
  if (i === 399) { console.error('trailer never became ready'); console.error(errors.join('\n')); }
}
console.log(`[capture] ready in ${Date.now() - t0}ms; errors=${errors.length}`);
if (errors.length) console.log(errors.slice(0, 10).join('\n'));
await evalJS('window.pauseFilm && window.pauseFilm(); 1');

async function shot(t, file) {
  // set time, wait two animation frames so styles/canvas flush, then capture
  await evalJS(`window.setTime(${t}); new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r(true))))`);
  const res = await send('Page.captureScreenshot', { format: 'jpeg', quality, fromSurface: true, captureBeyondViewport: false });
  writeFileSync(file, Buffer.from(res.data, 'base64'));
}

let count = 0;
const started = Date.now();
try {
  if (args.stills) {
    const times = String(args.stills).split(',').map(s => Number(s.trim())).filter(n => !Number.isNaN(n));
    for (const t of times) {
      const f = join(outDir, `still_${t.toFixed(2).padStart(5, '0')}.jpg`);
      await shot(t, f); count++;
      console.log(`  still t=${t.toFixed(2)} -> ${f}`);
    }
  } else {
    const total = Math.round((end - start) * fps);
    const base = Math.round(start * fps);
    for (let i = 0; i < total; i++) {
      const idx = base + i;
      const t = idx / fps;
      const f = join(outDir, `f_${String(idx).padStart(5, '0')}.jpg`);
      await shot(Math.min(t, DUR), f);
      count++;
      if (i % 30 === 0) {
        const el = (Date.now() - started) / 1000;
        const per = el / Math.max(1, i + 1);
        console.log(`  frame ${idx}/${Math.round(end * fps)} t=${t.toFixed(2)}  ${per.toFixed(3)}s/frame  eta ${((total - i) * per / 60).toFixed(1)}min`);
      }
    }
    console.log(`[capture] wrote ${count} frames (${fps}fps, ${start}-${end}s) in ${((Date.now() - started) / 1000).toFixed(1)}s`);
  }
} finally {
  try { await Promise.race([send('Browser.close'), sleep(1200)]); } catch {}
  try { ws.close(); } catch {}
  try { chrome.kill('SIGKILL'); } catch {}
  try { rmSync(profileDir, { recursive: true, force: true }); } catch {}
  server.close();
}
if (errors.length) { console.error('[capture] page errors:', errors.slice(0, 8)); }
