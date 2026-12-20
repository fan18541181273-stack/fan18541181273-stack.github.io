// 定稿：应用最佳参数，验证三个速度点稳态
import { DashClient, sleep, waitFor } from './dash.mjs';
const CLS = 'shooterpeng';
const kF = 1.77e-4, kP = 1.0e-3, kD = 0, alpha = 0.4;
const c = new DashClient();
await c.connect();
let status = null;
await waitFor(() => c.config && c.telemetry, 8000);
c.onTelemetry(() => {});
const ws = c.ws;
const origOnMsg = ws.onmessage;
// 抓一次状态里的电压
const statusMsg = await new Promise(res => {
  const h = (ev) => { const m = JSON.parse(ev.data); if (m.type === 'RECEIVE_ROBOT_STATUS') { ws.removeEventListener('message', h); res(m.status); } };
  ws.addEventListener('message', h);
  ws.send(JSON.stringify({ type: 'GET_ROBOT_STATUS' }));
  setTimeout(() => res(null), 3000);
});
c.set(CLS, { kF, kP, kD, FILTER_ALPHA: alpha, TARGET_RPM: 3500 });
await sleep(1500);
const out = [];
let buf = [];
c.onTelemetry((d) => buf.push(Number(d['实际RPM'])));
for (const t of [3000, 3500, 4000]) {
  buf = [];
  c.set(CLS, { TARGET_RPM: t });
  await sleep(4000);
  const tail = buf.slice(-8);
  const rpm = tail.reduce((s, x) => s + x, 0) / tail.length;
  out.push({ target: t, rpm: +rpm.toFixed(0), err: +(t - rpm).toFixed(0) });
}
console.log(JSON.stringify({ battery: statusMsg?.batteryVoltage, params: { kF, kP, kD, alpha }, steady: out }, null, 2));
process.exit(0);
