// 通过 RC 网页通道上传 APK：HTTP POST /updateControlHubAPK + WebSocket (8081) 确认安装
// 用法: node fast-deploy.mjs <robot-ip> <apk-path>
import fs from 'node:fs';

const host = process.argv[2] || '192.168.43.1';
const apkPath = process.argv[3];
if (!apkPath || !fs.existsSync(apkPath)) { console.error('APK 不存在: ' + apkPath); process.exit(2); }
const buf = fs.readFileSync(apkPath);
console.log('上传 ' + (buf.length/1048576).toFixed(1) + ' MB -> ' + host);

const fd = new FormData();
fd.append('file', new Blob([buf]), 'TeamCode-debug.apk');
fd.append('force', 'true');
let res;
try { res = await fetch(`http://${host}:8080/updateControlHubAPK`, { method: 'POST', body: fd }); }
catch (e) { console.error('HTTP 上传失败: ' + e.message); process.exit(3); }
const text = await res.text();
console.log('HTTP ' + res.status + ' ' + text.slice(0, 200));
if (res.status !== 200) process.exit(4);
let uploadId = '';
try { uploadId = JSON.parse(text).uploadIdentifier || ''; } catch {}
if (!uploadId) { console.error('没有 uploadIdentifier'); process.exit(5); }

const ws = new WebSocket(`ws://${host}:8081`);
let sawInstall = false, finished = false;
ws.onopen = () => {
  ws.send(JSON.stringify({ namespace: 'system', type: 'subscribeToNamespace', payload: 'ControlHubUpdater' }));
  ws.send(JSON.stringify({ namespace: 'ControlHubUpdater', type: 'bind', payload: uploadId }));
};
ws.onmessage = (ev) => {
  let m; try { m = JSON.parse(ev.data); } catch { return; }
  if (m.type === 'notification') {
    let p = {}; try { p = JSON.parse(m.payload); } catch {}
    const msg = String(p.message || '').replace(/\n/g, ' | ');
    console.log('[' + (p.presentationType || '') + '] ' + msg);
    if (/installing|installation/i.test(msg)) sawInstall = true;
    if (p.presentationType === 'PROMPT') {
      console.log('-> 确认安装');
      ws.send(JSON.stringify({ namespace: 'ControlHubUpdater', type: 'confirmDangerousAction', payload: uploadId }));
    }
  }
};
ws.onclose = () => {
  if (sawInstall) { console.log('连接断开（RC 重启安装中）'); finished = true; process.exit(0); }
};
ws.onerror = () => {};

const deadline = Date.now() + 180000;
const t = setInterval(() => {
  if (Date.now() > deadline) { clearInterval(t); console.log('超时'); process.exit(6); }
  if (finished) { clearInterval(t); }
}, 1000);