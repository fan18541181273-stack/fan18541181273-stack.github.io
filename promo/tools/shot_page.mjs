#!/usr/bin/env node
/**
 * shot_page.mjs — fast multi-shot QA screenshots for promo/index.html (one Chrome session).
 * Usage: node promo/tools/shot_page.mjs --base http://127.0.0.1:8131/promo/ --out promo/frames/qa
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const args = {};
for (let i = 2; i < process.argv.length; i++) { if (process.argv[i].startsWith('--')) { args[process.argv[i].slice(2)] = process.argv[i + 1]; i++; } }
const base = args.base || 'http://127.0.0.1:8131/promo/';
const outDir = resolve(args.out || 'promo/frames/qa');
mkdirSync(outDir, { recursive: true });
const profileDir = mkdtempSync(join(tmpdir(), 'promo-shot-'));
const port = 9700 + Math.floor(Math.random() * 200);
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profileDir}`, '--no-first-run', '--no-default-browser-check', '--disable-gpu', '--hide-scrollbars', '--remote-allow-origins=*', 'about:blank'], { stdio: ['ignore', 'ignore', 'ignore'] });
async function fj(u) { const r = await fetch(u); return r.json(); }
let ver; for (let i = 0; i < 80; i++) { try { ver = await fj(`http://127.0.0.1:${port}/json/version`); break; } catch { await sleep(200); } }
const targets = await fj(`http://127.0.0.1:${port}/json/list`);
const ws = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.addEventListener('open', res, { once: true }); ws.addEventListener('error', rej, { once: true }); });
let seq = 0; const pending = new Map(); const events = new Map();
ws.addEventListener('message', ev => { let m; try { m = JSON.parse(ev.data); } catch { return; } if (m.id && pending.has(m.id)) { const { res, rej } = pending.get(m.id); pending.delete(m.id); m.error ? rej(new Error(m.error.message)) : res(m.result); } else if (m.method && events.has(m.method)) events.get(m.method).forEach(h => h(m.params)); });
const send = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pending.set(id, { res, rej }); ws.send(JSON.stringify({ id, method, params })); });
const on = (method, h) => { if (!events.has(method)) events.set(method, []); events.get(method).push(h); };
const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.text); return r.result?.value; };
let loaded = false; on('Page.loadEventFired', () => { loaded = true; });
await Promise.all([send('Page.enable'), send('Runtime.enable')]);
const errors = []; on('Runtime.exceptionThrown', p => errors.push(p.exceptionDetails?.exception?.description || 'ex'));
on('Runtime.consoleAPICalled', p => { if (p.type === 'error') errors.push((p.args || []).map(a => a.value || '').join(' ')); });

async function shot(name, width, height, mobile, hash, full) {
  loaded = false;
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
  await send('Page.navigate', { url: base + (hash || '') });
  for (let i = 0; i < 100 && !loaded; i++) await sleep(80);
  await ev('document.fonts.ready.then(()=>true)');
  await sleep(900);
  if (hash) { await ev(`(function(){var el=document.querySelector(${JSON.stringify(hash)}); if(el) el.scrollIntoView({block:'start'}); return true;})()`); await sleep(700); }
  let params = { format: 'png', fromSurface: true };
  if (full) {
    // trigger lazy images before the full-page shot
    await ev(`(function(){Array.from(document.images).forEach(function(im){im.loading='eager';}); return true;})()`);
    await sleep(300);
    await ev(`(async function(){var h=document.documentElement.scrollHeight; for(var y=0;y<h;y+=Math.max(300, innerHeight*0.8)){window.scrollTo(0,y); await new Promise(function(r){setTimeout(r,80);});} window.scrollTo(0,0); await new Promise(function(r){setTimeout(r,350);}); return true;})()`);
    await ev(`Promise.all(Array.from(document.images).map(function(im){return im.decode?im.decode().catch(function(){}):Promise.resolve();})).then(function(){return true;})`);
    await sleep(400);
    const m = await send('Page.getLayoutMetrics');
    const cs = m.cssContentSize || m.contentSize;
    params = { format: 'jpeg', quality: 82, fromSurface: true, captureBeyondViewport: true, clip: { x: 0, y: 0, width: Math.ceil(cs.width), height: Math.min(24000, Math.ceil(cs.height)), scale: 1 } };
  }
  const res = await send('Page.captureScreenshot', params);
  const f = join(outDir, name + (full ? '.jpg' : '.png'));
  writeFileSync(f, Buffer.from(res.data, 'base64'));
  console.log('shot', name, width + 'x' + height, full ? 'full' : '', '->', f);
}

try {
  if (args.only === 'full') {
    await shot('desk-full', 1440, 1000, false, '', true);
    await shot('mob-full', 390, 844, true, '', true);
    console.log('errors:', errors.length ? errors.slice(0, 6) : 'none');
    process.exit(0);
  }
  await shot('desk-top', 1440, 1000, false, '', false);
  await shot('desk-film', 1440, 1000, false, '#film', false);
  await shot('desk-argument', 1440, 1000, false, '#argument', false);
  await shot('desk-numbers', 1440, 1000, false, '#numbers', false);
  await shot('desk-chapters', 1440, 1000, false, '#chapters', false);
  await shot('desk-interactions', 1440, 1000, false, '#interactions', false);
  await shot('desk-inside', 1440, 1000, false, '#inside', false);
  await shot('desk-making', 1440, 1000, false, '#making', false);
  await shot('desk-downloads', 1440, 1000, false, '#downloads', false);
  await shot('desk-credits', 1440, 1000, false, '#credits', false);
  await shot('desk-enter', 1440, 1000, false, '#enter', false);
  await shot('desk-full', 1440, 1000, false, '', true);
  await shot('mob-top', 390, 844, true, '', false);
  await shot('mob-film', 390, 844, true, '#film', false);
  await shot('mob-numbers', 390, 844, true, '#numbers', false);
  await shot('mob-chapters', 390, 844, true, '#chapters', false);
  await shot('mob-making', 390, 844, true, '#making', false);
  await shot('mob-downloads', 390, 844, true, '#downloads', false);
  await shot('mob-enter', 390, 844, true, '#enter', false);
  await shot('mob-full', 390, 844, true, '', true);
  const overflow = await ev(`(function(){var d=document.documentElement; var w=[]; document.querySelectorAll('*').forEach(function(el){var r=el.getBoundingClientRect(); if(r.right>innerWidth+2 && r.width>0) w.push(el.tagName+'.'+(el.className||'').toString().slice(0,30)+':'+Math.round(r.right));}); return JSON.stringify({sw:d.scrollWidth, iw:innerWidth, over:w.slice(0,12)});})()`);
  console.log('mobile overflow check:', overflow);
  console.log('errors:', errors.length ? errors.slice(0, 6) : 'none');
} finally {
  try { await Promise.race([send('Browser.close'), sleep(1000)]); } catch {}
  try { ws.close(); } catch {}
  try { chrome.kill('SIGKILL'); } catch {}
  try { rmSync(profileDir, { recursive: true, force: true }); } catch {}
}
