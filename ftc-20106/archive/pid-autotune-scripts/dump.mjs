import { DashClient, sleep } from './dash.mjs';
const c = new DashClient();
await c.connect();
for (let i = 0; i < 40 && !c.config; i++) await sleep(100);
if (!c.config) { console.log('没收到配置'); process.exit(1); }
console.log('配置里的类: ' + JSON.stringify(Object.keys(c.config.__value)));
console.log('');
for (const k of Object.keys(c.config.__value)) {
  const vars = c.config.__value[k].__value;
  const out = {};
  for (const [name, v] of Object.entries(vars)) {
    if (typeof v.__value === 'number' || typeof v.__value === 'boolean') out[name] = v.__value;
  }
  console.log('[' + k + '] ' + JSON.stringify(out));
}
await sleep(1500);
console.log('');
if (c.telemetry) {
  console.log('实时遥测: 目标=' + c.telemetry['目标RPM'] + ' 实际=' + Number(c.telemetry['实际RPM']).toFixed(0) + ' 误差=' + Number(c.telemetry['误差RPM']).toFixed(0) + ' 功率=' + Number(c.telemetry['功率']).toFixed(3));
} else {
  console.log('当前没有 OpMode 在跑（收不到遥测）');
}
process.exit(0);
