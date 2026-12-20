import { DashClient, sleep, waitFor } from './dash.mjs';
const CLS = 'shooterpeng';
const FIN = { kF: 1.77e-4, kP: 1.0e-3, kD: 0, FILTER_ALPHA: 0.4, TARGET_RPM: 3500 };

const c = new DashClient();
await c.connect();
await waitFor(() => c.config && c.telemetry, 8000);
c.set(CLS, FIN);
await sleep(2500);

const readback = {};
for (const k of Object.keys(FIN)) readback[k] = c.get(CLS, k);
console.log('写入后回读: ' + JSON.stringify(readback));

// 稳态检查
let buf = [];
c.onTelemetry((d) => buf.push(Number(d['实际RPM'])));
await sleep(4000);
const tail = buf.slice(-8);
const avg = tail.reduce((s, x) => s + x, 0) / tail.length;
console.log('3500 目标稳态: ' + avg.toFixed(0) + ' RPM, 误差 ' + (3500 - avg).toFixed(0));

// 电池
const st = await new Promise(res => {
  const h = (ev) => { const m = JSON.parse(ev.data); if (m.type === 'RECEIVE_ROBOT_STATUS') { c.ws.removeEventListener('message', h); res(m.status); } };
  c.ws.addEventListener('message', h);
  c.ws.send(JSON.stringify({ type: 'GET_ROBOT_STATUS' }));
  setTimeout(() => res(null), 3000);
});
console.log('电池: ' + (st ? st.batteryVoltage : '?') + ' V, OpMode: ' + (st ? st.activeOpMode + '/' + st.activeOpModeStatus : '?'));
process.exit(0);
