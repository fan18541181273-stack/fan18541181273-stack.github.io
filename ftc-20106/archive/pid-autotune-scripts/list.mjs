import { DashClient, sleep } from './dash.mjs';
const c = new DashClient();
await c.connect();
await sleep(1500);
const list = await new Promise(res => {
  const h = (ev) => { const m = JSON.parse(ev.data); if (m.type === 'RECEIVE_OP_MODE_LIST') { c.ws.removeEventListener('message', h); res(m.opModeInfoList); } };
  c.ws.addEventListener('message', h);
  c.ws.send(JSON.stringify({ type: 'GET_ROBOT_STATUS' }));
  setTimeout(() => res(null), 3000);
});
if (list) { const byGroup = {}; for (const o of list) (byGroup[o.group] = byGroup[o.group] || []).push(o.name); for (const [g, n] of Object.entries(byGroup)) console.log(g + ' : ' + n.join(' / ')); }
else console.log('没拿到列表');
process.exit(0);