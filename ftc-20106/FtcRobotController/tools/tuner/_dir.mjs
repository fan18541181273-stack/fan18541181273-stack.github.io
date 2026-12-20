import { DashClient, sleep } from './dash.mjs';
const c = new DashClient();
await c.connect();
await sleep(1000);
const save = (name, v) => c.ws.send(JSON.stringify({ type: 'SAVE_CONFIG', configDiff: { __type: 'custom', __value: {
  '__hardware__': { __type: 'custom', __value: { 'Motors': { __type: 'custom', __value: {
    [name]: { __type: 'custom', __value: { 'Power': { __type: 'double', __value: v } } } } } } } } } }));
const read = (n) => { const d = c.config.__value['__hardware__'].__value['Motors'].__value[n].__value; return { v: d['Velocity'].__value, p: d['Power'].__value, cur: d['Current'].__value }; };
for (const [n, p] of [['shooter1', 0.5], ['shooter1', 0], ['shooter2', 0.5], ['shooter2', 0], ['shooter1', -0.5], ['shooter1', 0]]) {
  save(n, p); await sleep(2200);
  const r = read(n);
  console.log(n + ' power=' + p + '  ->  velocity=' + r.v + ' ticks/s (' + (Number(r.v)/28*60).toFixed(0) + ' RPM), current=' + r.cur);
}
process.exit(0);