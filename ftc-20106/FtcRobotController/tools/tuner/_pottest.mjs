import { DashClient, sleep } from './dash.mjs';
const c = new DashClient();
await c.connect();
await sleep(1000);
const send = (o) => c.ws.send(JSON.stringify(o));
send({ type: 'STOP_OP_MODE' }); await sleep(1200);
send({ type: 'INIT_OP_MODE', opModeName: '模拟输入测试' }); await sleep(2500);
send({ type: 'START_OP_MODE' }); await sleep(2000);
for (let i = 0; i < 12; i++) {
  await sleep(800);
  const d = c.telemetry;
  if (d) console.log((i*0.8).toFixed(1) + 's  电压=' + d['电压V'] + '  maxV=' + d['maxV']);
  else console.log((i*0.8).toFixed(1) + 's  没遥测');
}
process.exit(0);