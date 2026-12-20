import { DashClient, sleep } from './dash.mjs';
const c = new DashClient();
await c.connect();
await sleep(1500);
const hw = c.config.__value['__hardware__'].__value;
const servos = hw['Servos'].__value;
console.log('舵机列表: ' + JSON.stringify(Object.keys(servos)));
for (const n of ['s0','s1']) {
  const d = servos[n];
  if (!d) { console.log(n + ' 不存在'); continue; }
  const f = {}; for (const [k,v] of Object.entries(d.__value)) f[k] = v.__value;
  console.log(n + ' 字段: ' + JSON.stringify(f));
}
// 写入 0.5
const msg = { type: 'SAVE_CONFIG', configDiff: { __type: 'custom', __value: {
  '__hardware__': { __type: 'custom', __value: {
    'Servos': { __type: 'custom', __value: {
      's0': { __type: 'custom', __value: { 'Position': { __type: 'double', __value: 0.5 } } },
      's1': { __type: 'custom', __value: { 'Position': { __type: 'double', __value: 0.5 } } }
    } }
  } }
} } };
c.ws.send(JSON.stringify(msg));
console.log('已发送 s0/s1 = 0.5');
await sleep(2500);
const s2 = c.config.__value['__hardware__'].__value['Servos'].__value;
for (const n of ['s0','s1']) {
  if (s2[n]) console.log(n + ' 当前位置: ' + s2[n].__value['Position'].__value);
}
process.exit(0);