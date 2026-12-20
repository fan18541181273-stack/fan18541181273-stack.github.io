import { DashClient, sleep } from './dash.mjs';
const c = new DashClient();
await c.connect();
await sleep(1200);
c.set('ShooterBasic', { S0_REVERSED: false, S1_REVERSED: false, TARGET_RPM: 3500 });
console.log('已设 S0=false, S1=false');
await sleep(1200);
for (let i = 0; i < 10; i++) {
  await sleep(900);
  const d = c.telemetry;
  if (!d) continue;
  console.log('t=' + i + '  实际=' + Number(d['实际RPM']).toFixed(0) + ' RPM   功率=' + Number(d['功率']).toFixed(3) + '  到速=' + d['已到速']);
}
process.exit(0);