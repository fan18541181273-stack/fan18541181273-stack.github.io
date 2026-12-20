import { DashClient, sleep } from './dash.mjs';
const c = new DashClient();
await c.connect(); await sleep(800);
c.ws.send(JSON.stringify({ type: 'START_OP_MODE' }));
console.log('START sent');
await sleep(3000);
for (let i = 0; i < 8; i++) { const d = c.telemetry; console.log(i + ' ' + JSON.stringify(d ? {step:d['当前步骤'], v:d['电压V']} : null)); await sleep(1500); }
process.exit(0);