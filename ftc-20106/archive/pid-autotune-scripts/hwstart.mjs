import { DashClient, sleep, waitFor } from './dash.mjs';
const c = new DashClient();
await c.connect();
await sleep(800);
const send = (o) => c.ws.send(JSON.stringify(o));
// 停掉当前，启动内置 Hardware OpMode
send({ type: 'STOP_OP_MODE' }); await sleep(1500);
send({ type: 'INIT_OP_MODE', opModeName: 'Hardware' }); await sleep(2500);
send({ type: 'START_OP_MODE' }); await sleep(3500);
console.log('配置类目: ' + JSON.stringify(Object.keys(c.config?.__value || {})));
const hw = c.config?.__value?.['__hardware__'];
if (!hw) { console.log('没有 __hardware__ 类目'); process.exit(0); }
const devices = Object.keys(hw.__value || {});
console.log('硬件设备数: ' + devices.length);
console.log('设备名: ' + JSON.stringify(devices));
for (const n of ['s0','s1']) {
  const d = hw.__value[n];
  if (!d) { console.log(n + ': 没找到'); continue; }
  const fields = {};
  for (const [k, v] of Object.entries(d.__value || {})) fields[k] = v.__value;
  console.log(n + ' 字段: ' + JSON.stringify(fields));
}
process.exit(0);