import { DashClient, sleep } from './dash.mjs';
const c = new DashClient();
await c.connect();
await sleep(1200);
const st = () => new Promise(res => {
  const h = (ev) => { const m = JSON.parse(ev.data); if (m.type === 'RECEIVE_ROBOT_STATUS') { c.ws.removeEventListener('message', h); res(m.status); } };
  c.ws.addEventListener('message', h);
  c.ws.send(JSON.stringify({ type: 'GET_ROBOT_STATUS' }));
  setTimeout(() => res(null), 2500);
});
// 拿 OpMode 列表
const list = await new Promise(res => {
  let got = false;
  const h = (ev) => { const m = JSON.parse(ev.data); if (m.type === 'RECEIVE_OP_MODE_LIST') { got = true; c.ws.removeEventListener('message', h); res(m.opModeInfoList); } };
  c.ws.addEventListener('message', h);
  c.ws.send(JSON.stringify({ type: 'GET_CONFIG' }));
  setTimeout(() => { if (!got) res(null); }, 2500);
});
console.log('OpMode 列表: ' + (list ? list.map(o => o.name).join(' | ') : '没收到'));
console.log('发 INIT...');
c.ws.send(JSON.stringify({ type: 'INIT_OP_MODE', opModeName: 'Shooter Basic' }));
for (let i = 0; i < 8; i++) { await sleep(700); const s = await st(); console.log('  ' + (i+1) + 's: ' + (s ? s.activeOpMode + '/' + s.activeOpModeStatus : '?')); }
console.log('发 START...');
c.ws.send(JSON.stringify({ type: 'START_OP_MODE' }));
for (let i = 0; i < 6; i++) { await sleep(700); const s = await st(); console.log('  ' + (i+1) + 's: ' + (s ? s.activeOpMode + '/' + s.activeOpModeStatus : '?')); }
process.exit(0);