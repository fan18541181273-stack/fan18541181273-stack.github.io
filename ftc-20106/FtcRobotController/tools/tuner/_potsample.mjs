import { DashClient, sleep } from './dash.mjs';
import { writeFileSync } from 'node:fs';
const c = new DashClient();
await c.connect();
await sleep(1000);
const rows = [];
let min = 99, max = -1;
const t0 = Date.now();
while (Date.now() - t0 < 45000) {
  await sleep(200);
  const d = c.telemetry;
  if (!d) continue;
  const v = Number(d['电压V']);
  if (!isFinite(v)) continue;
  if (v < min) min = v;
  if (v > max) max = v;
  rows.push(((Date.now()-t0)/1000).toFixed(2) + ',' + v.toFixed(3));
}
writeFileSync(new URL('./pot_samples.csv', import.meta.url), 't,V\n' + rows.join('\n'));
console.log('样本数 ' + rows.length + '  最小 ' + min.toFixed(3) + '  最大 ' + max.toFixed(3));
const buckets = {};
for (const r of rows) { const v = Number(r.split(',')[1]); const b = (Math.floor(v*10)/10).toFixed(1); buckets[b] = (buckets[b]||0)+1; }
console.log('分布: ' + Object.entries(buckets).sort((a,b)=>a[0]-b[0]).map(([k,v])=>k+'V:'+v).join('  '));
process.exit(0);