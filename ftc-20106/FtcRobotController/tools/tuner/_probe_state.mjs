import { DashClient, sleep } from './dash.mjs';
const c = new DashClient();
try { await c.connect(6000); } catch (e) { console.log('WS 连不上: ' + e.message); process.exit(1); }
await sleep(1000);
const st = await new Promise(res => {
  const h = (ev) => { const m = JSON.parse(ev.data); if (m.type === 'RECEIVE_ROBOT_STATUS') { c.ws.removeEventListener('message', h); res(m.status); } };
  c.ws.addEventListener('message', h);
  c.ws.send(JSON.stringify({ type: 'GET_ROBOT_STATUS' }));
  setTimeout(() => res(null), 3000);
});
console.log('WS 已连上');
console.log('status = ' + JSON.stringify(st));
process.exit(0);