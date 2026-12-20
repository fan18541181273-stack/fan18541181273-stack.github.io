import { DashClient, sleep } from './dash.mjs';
const c = new DashClient();
await c.connect();
await sleep(800);
// 拿机器人状态
const st = await new Promise(res => {
  const h = (ev) => { const m = JSON.parse(ev.data); if (m.type === 'RECEIVE_ROBOT_STATUS') { c.ws.removeEventListener('message', h); res(m.status); } };
  c.ws.addEventListener('message', h);
  c.ws.send(JSON.stringify({ type: 'GET_ROBOT_STATUS' }));
  setTimeout(() => res(null), 3000);
});
console.log('状态: ' + JSON.stringify(st));
console.log('配置类目: ' + JSON.stringify(Object.keys(c.config?.__value || {})));
process.exit(0);