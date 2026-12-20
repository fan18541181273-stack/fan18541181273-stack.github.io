import { DashClient, sleep } from './dash.mjs';
const c = new DashClient();
await c.connect();
await sleep(1000);
const send = (o) => c.ws.send(JSON.stringify(o));
send({ type: 'STOP_OP_MODE' }); await sleep(1500);
send({ type: 'INIT_OP_MODE', opModeName: 'Hardware' }); await sleep(2500);
send({ type: 'START_OP_MODE' }); await sleep(3500);
const hw = c.config?.__value?.['__hardware__']?.__value;
if (!hw) { console.log('没有 __hardware__'); process.exit(0); }
console.log('硬件分组: ' + JSON.stringify(Object.keys(hw)));
for (const [gname, g] of Object.entries(hw)) {
  const names = Object.keys(g.__value || {});
  if (/analog/i.test(gname)) {
    console.log('>>> ' + gname + ': ' + JSON.stringify(names));
    for (const n of names) { const f = {}; for (const [k,v] of Object.entries(g.__value[n].__value)) f[k] = v.__value; console.log('  ' + n + ' = ' + JSON.stringify(f)); }
  } else {
    console.log('  ' + gname + ': ' + JSON.stringify(names));
  }
}
process.exit(0);