import { DashClient, sleep } from './dash.mjs';
const c = new DashClient();
await c.connect();
await sleep(1000);
const send = (o) => c.ws.send(JSON.stringify(o));
send({ type: 'STOP_OP_MODE' }); await sleep(1500);
send({ type: 'INIT_OP_MODE', opModeName: 'Hardware' }); await sleep(2500);
send({ type: 'START_OP_MODE' }); await sleep(3500);
const motors = c.config.__value['__hardware__'].__value['Motors'].__value;
for (const name of ['shooter1','shooter2','transit']) {
  const d = motors[name];
  if (!d) { console.log(name + ': 不存在'); continue; }
  const f = {}; for (const [k,v] of Object.entries(d.__value)) f[k] = v.__value;
  console.log(name + ' = ' + JSON.stringify(f));
}
// 给 shooter1 加电，看位置会不会变
send({ type: 'SAVE_CONFIG', configDiff: { __type: 'custom', __value: { '__hardware__': { __type: 'custom', __value: { 'Motors': { __type: 'custom', __value: { 'shooter1': { __type: 'custom', __value: { 'Power': { __type: 'double', __value: 0.5 } } } } } } } } } });
await sleep(3000);
const d2 = c.config.__value['__hardware__'].__value['Motors'].__value['shooter1'].__value;
const out = {}; for (const [k,v] of Object.entries(d2)) out[k] = v.__value;
console.log('通电 3 秒后 shooter1 = ' + JSON.stringify(out));
process.exit(0);