import fs from 'node:fs';
const HOST = '192.168.43.1';
// 实验脚本：路径按本文件位置解析，不依赖本机绝对路径。
const APK = new URL('../../TeamCode/build/outputs/apk/debug/TeamCode-debug.apk', import.meta.url);
const buf = fs.readFileSync(APK);
console.log('APK bytes: ' + buf.length);
const fd = new FormData();
fd.append('file', new Blob([buf]), 'TeamCode-debug.apk');
fd.append('force', 'true');
const res = await fetch(`http://${HOST}:8080/updateControlHubAPK`, { method: 'POST', body: fd });
const text = await res.text();
console.log('upload HTTP ' + res.status + '  ' + text.slice(0, 300));
let id = '';
try { id = JSON.parse(text).uploadIdentifier || ''; } catch {}
if (!id) { console.log('没有 uploadIdentifier，退出'); process.exit(1); }
console.log('uploadIdentifier=' + id);
const ws = new WebSocket(`ws://${HOST}:8081`);
let done = false;
ws.onopen = () => {
  console.log('ws open');
  ws.send(JSON.stringify({namespace:'system', type:'subscribeToNamespace', payload:'ControlHubUpdater'}));
  ws.send(JSON.stringify({namespace:'ControlHubUpdater', type:'bind', payload:id}));
};
ws.onmessage = (ev) => {
  let m; try { m = JSON.parse(ev.data); } catch { return; }
  if (m.type === 'notification') {
    let p = {}; try { p = JSON.parse(m.payload); } catch {}
    console.log('NOTIFY[' + (p.presentationType||'') + '] ' + String(p.message||'').slice(0,200));
    if (p.presentationType === 'PROMPT') {
      console.log('-> confirm');
      ws.send(JSON.stringify({namespace:'ControlHubUpdater', type:'confirmDangerousAction', payload:id}));
    }
  } else if (m.namespace === 'ControlHubUpdater') {
    console.log('msg ' + m.type + ' ' + String(m.payload||'').slice(0,200));
  }
};
ws.onerror = (e) => console.log('ws error');
ws.onclose = () => console.log('ws closed');
setTimeout(() => { ws.close(); console.log('timeout'); process.exit(0); }, 240000);