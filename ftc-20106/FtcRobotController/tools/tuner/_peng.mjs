import { DashClient, sleep } from './dash.mjs';
const c = new DashClient();
await c.connect();
await sleep(1500);
const cats = Object.keys(c.config?.__value || {});
console.log('配置类目: ' + JSON.stringify(cats));
const peng = c.config?.__value?.['PENG'];
if (peng) {
  const f = {}; for (const [k, v] of Object.entries(peng.__value)) f[k] = v.__value;
  console.log('PENG 可调参数: ' + JSON.stringify(f));
} else console.log('PENG 类目还没出现');
process.exit(0);