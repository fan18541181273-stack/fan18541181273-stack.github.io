import { DashClient, sleep } from './dash.mjs';
const c = new DashClient();
const seen = [];
c.ws.addEventListener('message', (ev) => { try { const m = JSON.parse(ev.data); if (m.type === 'RECEIVE_OP_MODE_LIST') seen.push(m.opModeInfoList); } catch {} });
await c.connect();
await sleep(2500);
if (seen.length) {
  const list = seen[seen.length - 1];
  const by = {}; for (const o of list) (by[o.group] = by[o.group] || []).push(o.name);
  for (const [g, n] of Object.entries(by)) console.log(g + ': ' + n.join(' / '));
} else console.log('没收到 OpMode 列表');
process.exit(0);