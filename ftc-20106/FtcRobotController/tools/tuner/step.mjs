// 阶跃实验：设定增益 -> 稳速 -> 上台阶 -> 下台阶 -> 计算指标
import { DashClient, sleep, waitFor } from './dash.mjs';
import fs from 'node:fs';

const args = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, '').split('=')));
const CLS = 'ShooterBasic';
const low  = Number(args.low  ?? 3300);
const high = Number(args.high ?? 3700);
const kF = Number(args.kf ?? 1.5e-4);
const kP = Number(args.kp ?? 5e-4);
const kD = Number(args.kd ?? 0);
const alpha = Number(args.alpha ?? 0.4);
const tag = args.tag ?? 'run';

const c = new DashClient();
await c.connect();
await waitFor(() => c.config && c.telemetry, 8000);

// 应用参数
c.set(CLS, { kF, kP, kD, FILTER_ALPHA: alpha, TARGET_RPM: low });
await sleep(600);

const rows = [];
const t0 = Date.now();
const onTlm = (d, ts) => {
  rows.push({
    t: (Date.now() - t0) / 1000,
    target: Number(d['目标RPM']),
    rpm: Number(d['实际RPM']),
    err: Number(d['误差RPM']),
    power: Number(d['功率']),
  });
};
c.onTelemetry(onTlm);

// 1) 稳速 low
c.set(CLS, { TARGET_RPM: low });
await sleep(4000);
const tStepUp = (Date.now() - t0) / 1000;
// 2) 上台阶
c.set(CLS, { TARGET_RPM: high });
await sleep(6000);
const tStepDown = (Date.now() - t0) / 1000;
// 3) 下台阶
c.set(CLS, { TARGET_RPM: low });
await sleep(6000);

c.onTelemetry(() => {});
c.close();

// ---- 指标计算 ----
function metrics(tStep, from, to) {
  const after = rows.filter(r => r.t >= tStep && r.t <= tStep + 5);
  const before = rows.filter(r => r.t >= tStep - 0.5 && r.t < tStep);
  if (!after.length || !before.length) return null;
  const y0 = before.reduce((s, r) => s + r.rpm, 0) / before.length;
  const dy = to - y0;
  const rise = after.find(r => r.rpm >= y0 + 0.9 * dy);
  const rise10 = after.find(r => r.rpm >= y0 + 0.1 * dy);
  const peak = Math.max(...after.map(r => r.rpm));
  const os = (peak - to) / Math.abs(dy) * 100;
  const band = 40;
  let settle = null;
  for (let i = after.length - 1; i >= 0; i--) {
    if (Math.abs(after[i].rpm - to) > band) { settle = i + 1 < after.length ? after[i + 1].t - tStep : null; break; }
  }
  const tail = after.filter(r => r.t >= tStep + 4);
  const ss = tail.length ? tail.reduce((s, r) => s + r.rpm, 0) / tail.length : NaN;
  return {
    from: +y0.toFixed(0), to,
    rise_ms: rise ? Math.round((rise.t - tStep) * 1000) : null,
    rise10_ms: rise10 ? Math.round((rise10.t - tStep) * 1000) : null,
    overshoot_pct: +os.toFixed(1),
    peak: +peak.toFixed(0),
    settle_ms: settle ? Math.round(settle * 1000) : null,
    steady: +ss.toFixed(0),
    steady_err: +(ss - to).toFixed(0),
    ripple: tail.length ? +(Math.max(...tail.map(r => r.rpm)) - Math.min(...tail.map(r => r.rpm))).toFixed(0) : null,
  };
}

const up = metrics(tStepUp, low, high);
const down = metrics(tStepDown, high, low);

fs.mkdirSync('_probe/steps', { recursive: true });
const csv = 't,target,rpm,err,power\n' + rows.map(r => [r.t.toFixed(3), r.target.toFixed(0), r.rpm.toFixed(1), r.err.toFixed(1), r.power.toFixed(4)].join(',')).join('\n');
fs.writeFileSync('_probe/steps/' + tag + '.csv', csv);

console.log(JSON.stringify({ params: { kF, kP, kD, alpha, low, high }, frames: rows.length, up, down }, null, 2));
