import { DashClient, sleep } from './dash.mjs';
const c = new DashClient();
await c.connect();
await sleep(1000);
const send = (o) => c.ws.send(JSON.stringify(o));
send({ type: 'STOP_OP_MODE' }); await sleep(1200);
send({ type: 'INIT_OP_MODE', opModeName: 'Shooter Basic' }); await sleep(3000);
send({ type: 'START_OP_MODE' }); await sleep(2500);
c.set('ShooterBasic', { S0_REVERSED: false, S1_REVERSED: true, TARGET_RPM: 3500 });
console.log('已设 S0_REVERSED=false, S1_REVERSED=true');
await sleep(1500);
for (let i = 0; i < 10; i++) {
  await sleep(900);
  const d = c.telemetry;
  if (!d) continue;
  console.log('t=' + i + '  目标=' + d['目标RPM'] + '  实际=' + Number(d['实际RPM']).toFixed(0) + '  功率=' + Number(d['功率']).toFixed(3) + '  到速=' + d['已到速']);
}
process.exit(0);