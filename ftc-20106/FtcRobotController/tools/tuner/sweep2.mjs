// 组合扫描：kP × kD × alpha
import { DashClient, sleep, waitFor } from './dash.mjs';
import fs from 'node:fs';

const CLS = 'ShooterBasic';
const args = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, '').split('=')));
const kF = Number(args.kf);
const low = Number(args.low ?? 3400);
const high = Number(args.high ?? 3800);
const combos = JSON.parse(fs.readFileSync(args.combos, 'utf8'));

const c = new DashClient();
await c.connect();
await waitFor(() => c.config && c.telemetry, 8000);
let buf = [];
c.onTelemetry((d) => buf.push({ t: Date.now(), rpm: Number(d['实际RPM']), power: Number(d['功率']) }));

const out = [];
for (const p of combos) {
  c.set(CLS, { kF, kP: p.kP, kD: p.kD ?? 0, FILTER_ALPHA: p.alpha ?? 0.4, TARGET_RPM: low });
  await sleep(3500);
  buf = [];
  const t0 = Date.now();
  c.set(CLS, { TARGET_RPM: high });
  await sleep(6000);
  const rows = buf.map(r => ({ ...r, dt: (r.t - t0) / 1000 })).sort((a, b) => a.dt - b.dt);
  // 3 点滑动平均降噪
  const sm = rows.map((r, i) => {
    const w = rows.slice(Math.max(0, i - 1), i + 2);
    return { dt: r.dt, rpm: w.reduce((s, x) => s + x.rpm, 0) / w.length, power: r.power };
  });
  const y0 = sm.slice(0, 3).reduce((s, r) => s + r.rpm, 0) / 3;
  const dy = high - y0;
  const peak = Math.max(...sm.map(r => r.rpm));
  const os = (peak - high) / dy * 100;
  const t10 = sm.find(r => r.rpm >= y0 + 0.1 * dy);
  const t90 = sm.find(r => r.rpm >= y0 + 0.9 * dy);
  const rise = (t10 && t90) ? (t90.dt - t10.dt) * 1000 : null;
  const band = 50;
  let settle = null;
  for (let i = sm.length - 1; i >= 0; i--) {
    if (Math.abs(sm[i].rpm - high) > band) { settle = i + 1 < sm.length ? sm[i + 1].dt * 1000 : null; break; }
  }
  const tail = sm.filter(r => r.dt > 4);
  const ss = tail.reduce((s, r) => s + r.rpm, 0) / tail.length;
  const ripple = tail.length ? Math.max(...tail.map(r => r.rpm)) - Math.min(...tail.map(r => r.rpm)) : 0;
  const row = { ...p, rise_ms: rise && Math.round(rise), os_pct: +os.toFixed(1), settle_ms: settle && Math.round(settle), ss_err: +(ss - high).toFixed(0), ripple: +ripple.toFixed(0) };
  out.push(row);
  console.log(JSON.stringify(row));
  fs.writeFileSync('_probe/steps/c_' + p.kP + '_' + (p.kD ?? 0) + '_' + (p.alpha ?? 0.4) + '.csv',
    'dt,rpm,power\n' + rows.map(r => [r.dt.toFixed(3), r.rpm.toFixed(1), r.power.toFixed(4)].join(',')).join('\n'));
}

// 评分：超调权重高，其次稳定时间、上升时间
function score(r) {
  const os = Math.max(0, r.os_pct);
  const st = r.settle_ms ?? 5000;
  const ri = r.rise_ms ?? 2000;
  return 2.0 * os + 0.002 * st + 0.001 * ri;
}
out.forEach(r => r.score = +score(r).toFixed(2));
out.sort((a, b) => a.score - b.score);
console.log('\n=== 排名 ===');
for (const r of out) console.log(JSON.stringify(r));
process.exit(0);