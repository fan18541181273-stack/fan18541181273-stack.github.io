import { DashClient, sleep } from './dash.mjs';
import { appendFileSync } from 'node:fs';
const f = new URL('./pot_log.csv', import.meta.url);
const c = new DashClient();
await c.connect();
await sleep(1000);
if (process.argv.includes('--fresh')) appendFileSync(f, 't,V\n');
const t0 = Date.now();
while (Date.now() - t0 < 360000) {
  await sleep(150);
  const d = c.telemetry;
  if (!d) continue;
  const v = Number(d['电压V']);
  if (!isFinite(v)) continue;
  appendFileSync(f, ((Date.now()-t0)/1000).toFixed(2) + ',' + v.toFixed(3) + '\n');
}
console.log('done');
process.exit(0);