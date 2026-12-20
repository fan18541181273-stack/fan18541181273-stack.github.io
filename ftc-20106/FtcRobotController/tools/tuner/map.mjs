// 静态标定：多个目标转速 -> 稳态 RPM 与功率，拟合 u_ss = a + rpm/K
import { DashClient, sleep, waitFor } from './dash.mjs';

const CLS = 'ShooterBasic';
const targets = [2800, 3200, 3600, 4000, 4200];
const c = new DashClient();
await c.connect();
await waitFor(() => c.config && c.telemetry, 8000);

// 固定测试用增益（kD=0，kP 保持当前，kF 保持当前），只看稳态映射
const argv = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, '').split('=')));
let kF = Number(argv.kf ?? c.get(CLS, 'kF'));
let kP = Number(argv.kp ?? c.get(CLS, 'kP'));
const kD = Number(argv.kd ?? c.get(CLS, 'kD'));
c.set(CLS, { kF, kP, kD });
await sleep(400);
console.log('当前增益 kF=' + kF + ' kP=' + kP + ' kD=' + kD);

const rows = [];
let buf = [];
c.onTelemetry((d) => {
  buf.push({ rpm: Number(d['实际RPM']), power: Number(d['功率']), target: Number(d['目标RPM']) });
});

for (const t of targets) {
  buf = [];
  c.set(CLS, { TARGET_RPM: t });
  await sleep(4500);
  // 取最后 1 秒（约 8 帧）
  const tail = buf.slice(-8);
  const rpm = tail.reduce((s, r) => s + r.rpm, 0) / tail.length;
  const pw = tail.reduce((s, r) => s + r.power, 0) / tail.length;
  rows.push({ target: t, rpm, power: pw, err: t - rpm });
  console.log(t + ' → rpm=' + rpm.toFixed(0) + '  power=' + pw.toFixed(4) + '  err=' + (t - rpm).toFixed(0));
}

// 最小二乘拟合 rpm = K*u - K*a
const n = rows.length;
const Su = rows.reduce((s, r) => s + r.power, 0);
const Sr = rows.reduce((s, r) => s + r.rpm, 0);
const Suu = rows.reduce((s, r) => s + r.power * r.power, 0);
const Sur = rows.reduce((s, r) => s + r.power * r.rpm, 0);
const K = (n * Sur - Su * Sr) / (n * Suu - Su * Su);
const b = (Sr - K * Su) / n;     // rpm 轴截距 = -K*a
const a = -b / K;
console.log('\n拟合: K = ' + K.toFixed(0) + ' RPM/duty,  a = ' + a.toFixed(4) + ' duty');
console.log('即: 稳态需要 duty = a + rpm/K');
for (const r of rows) {
  const pred = a + r.rpm / K;
  console.log('  验证 ' + r.rpm.toFixed(0) + ' RPM: 实测 power=' + r.power.toFixed(4) + ' 预测=' + pred.toFixed(4));
}
process.exit(0);