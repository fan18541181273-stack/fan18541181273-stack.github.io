// kP 扫描：每个 kP 做一次阶跃，算指标
import { DashClient, sleep, waitFor } from './dash.mjs';
import fs from 'node:fs';

const CLS = 'shooterpeng';
const args = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, '').split('=')));
const kF = Number(args.kf);
const low = Number(args.low ?? 3400);
const high = Number(args.high ?? 3800);
const kps = (args.kps ?? '0.0002,0.0005,0.0008,0.0012').split(',').map(Number);
const kD = Number(args.kd ?? 0);
const alpha = Number(args.alpha ?? 0.4);

const c = new DashClient();
await c.connect();
await waitFor(() => c.config && c.telemetry, 8000);

let buf = [];
c.onTelemetry((d) => buf.push({ t: Date.now(), rpm: Number(d['实际RPM']), target: Number(d['目标RPM']), power: Number(d['功率']) }));

const results = [];
for (const kP of kps) {
  c.set(CLS, { kF, kP, kD, FILTER_ALPHA: alpha, TARGET_RPM: low });
  await sleep(3500);
  buf = [];
  const t0 = Date.now();
  c.set(CLS, { TARGET_RPM: high });
  await sleep(6000);
  const rows = buf.map(r => ({ ...r, dt: (r.t - t0) / 1000 }));

  const y0 = rows.slice(0, 3).reduce((s, r) => s + r.rpm, 0) / 3;
  const dy = high - y0;
  const peak = Math.max(...rows.map(r => r.rpm));
  const os = (peak - high) / dy * 100;
  const t10 = rows.find(r => r.rpm >= y0 + 0.1 * dy);
  const t90 = rows.find(r => r.rpm >= y0 + 0.9 * dy);
  const rise = (t10 && t90) ? (t90.dt - t10.dt) * 1000 : null;
  const band = 40;
  let settle = null;
  for (let i = rows.length - 1; i >= 0; i--) {
    if (Math.abs(rows[i].rpm - high) > band) { settle = i + 1 < rows.length ? rows[i + 1].dt * 1000 : null; break; }
  }
  const tail = rows.filter(r => r.dt > 4);
  const ss = tail.reduce((s, r) => s + r.rpm, 0) / tail.length;
  const ripple = tail.length ? Math.max(...tail.map(r => r.rpm)) - Math.min(...tail.map(r => r.rpm)) : 0;
  const pwRipple = tail.length ? Math.sqrt(tail.reduce((s, r) => s + (r.power - ss / 100000) ** 2, 0) / tail.length) : 0;

  results.push({ kP, rise_ms: rise && Math.round(rise), os_pct: +os.toFixed(1), peak: +peak.toFixed(0), settle_ms: settle && Math.round(settle), ss: +ss.toFixed(0), ss_err: +(ss - high).toFixed(0), ripple: +ripple.toFixed(0) });
  fs.writeFileSync('_probe/steps/kp_' + kP + '.csv', 'dt,rpm,target,power\n' + rows.map(r => [r.dt.toFixed(3), r.rpm.toFixed(1), r.target, r.power.toFixed(4)].join(',')).join('\n'));
  console.log('kP=' + kP + ' → ' + JSON.stringify(results[results.length - 1]));
}
console.log('\n=== CSV 已存 _probe/steps/kp_*.csv ===');
process.exit(0);
