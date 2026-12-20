import { DashClient, sleep, waitFor } from './dash.mjs';
const c = new DashClient();
await c.connect();
await waitFor(() => c.telemetry, 8000);
for (let i = 0; i < 5; i++) {
  await sleep(1000);
  const d = c.telemetry;
  console.log('目标=' + d['目标RPM'] + '  实际=' + Number(d['实际RPM']).toFixed(0) + '  误差=' + Number(d['误差RPM']).toFixed(0) + '  功率=' + Number(d['功率']).toFixed(3) + '  已到速=' + d['已到速'] + '  传动轮功率=' + d['传动轮功率']);
}
process.exit(0);