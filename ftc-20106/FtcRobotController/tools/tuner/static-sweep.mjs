#!/usr/bin/env node
// 静态稳态扫描：用 gogogo 的 ShooterSubsystem 测试目标。
// 需要机器人上 gogogo 已经 RUNNING。会临时把 USE_DASH_TARGET 设为 true，扫描完恢复。
//
// 用法:
//   node static-sweep.mjs
//   node static-sweep.mjs --targets=2800,3100,3400,3700,4000,4200 --settle=3000 --sample=4000
//
// 输出每个目标点的稳态均值，并用 power/scale ~= kS + kV*rawRPM 做最小二乘拟合。
// 只打印候选 kS/kV，不自动改增益。

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DashClient, sleep } from './dash.mjs';

function parseArgs(argv) {
  const out = { targets: [2800, 3100, 3400, 3700, 4000, 4200], settleMs: 3000, sampleMs: 4000 };
  for (const arg of argv) {
    if (arg.startsWith('--targets=')) out.targets = arg.slice(10).split(',').map(Number).filter(Number.isFinite);
    else if (arg.startsWith('--settle=')) out.settleMs = Math.max(500, Number(arg.slice(9)) || 3000);
    else if (arg.startsWith('--sample=')) out.sampleMs = Math.max(500, Number(arg.slice(9)) || 4000);
    else if (arg === '--help') {
      console.log('用法: node static-sweep.mjs [--targets=2800,3100,3400,3700,4000,4200] [--settle=3000] [--sample=4000]');
      process.exit(0);
    } else {
      console.error('未知参数: ' + arg);
      process.exit(2);
    }
  }
  if (out.targets.length < 2) { console.error('至少需要 2 个目标点'); process.exit(2); }
  return out;
}

const opts = parseArgs(process.argv.slice(2));
const cls = 'ShooterSubsystem';
const KEYS = [
  'Shooter 目标RPM', 'Shooter 实际RPM', 'Shooter 原始RPM', 'Shooter 误差RPM',
  'Shooter 功率', 'Shooter 前馈', 'Shooter 反馈',
  'Shooter 电压V', 'Shooter 原始电压V', 'Shooter 补偿系数',
  'Shooter 有效kS', 'Shooter 有效kV', 'Shooter 有效kP',
];

const c = new DashClient();
let frames = [];
let last = null;
let overrideWasOn = false;
let targetBefore = null;

function stats(values) {
  const a = values.filter(Number.isFinite);
  if (a.length === 0) return { n: 0, mean: NaN, std: NaN, min: NaN, max: NaN };
  const mean = a.reduce((s, v) => s + v, 0) / a.length;
  const variance = a.reduce((s, v) => s + (v - mean) * (v - mean), 0) / a.length;
  return { n: a.length, mean, std: Math.sqrt(variance), min: Math.min(...a), max: Math.max(...a) };
}

function fitLine(points) {
  const n = points.length;
  const sx = points.reduce((s, p) => s + p.x, 0);
  const sy = points.reduce((s, p) => s + p.y, 0);
  const sxx = points.reduce((s, p) => s + p.x * p.x, 0);
  const sxy = points.reduce((s, p) => s + p.x * p.y, 0);
  const denom = n * sxx - sx * sx;
  if (Math.abs(denom) < 1e-9) return null;
  const kV = (n * sxy - sx * sy) / denom;
  const kS = (sy - kV * sx) / n;
  const yMean = sy / n;
  const ssTot = points.reduce((s, p) => s + (p.y - yMean) ** 2, 0);
  const ssRes = points.reduce((s, p) => s + (p.y - (kS + kV * p.x)) ** 2, 0);
  return { kS, kV, r2: ssTot > 0 ? 1 - ssRes / ssTot : 1, ssRes, ssTot };
}

async function waitFor(fn, timeoutMs = 3000, pollMs = 50) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    const v = fn();
    if (v) return v;
    await sleep(pollMs);
  }
  return null;
}

try {
  await c.connect(10000);
  await sleep(700);

  const status = await c.getStatus(3000);
  if (!status || status.activeOpMode !== 'gogogo' || status.activeOpModeStatus !== 'RUNNING') {
    console.error('需要 gogogo / RUNNING，当前: ' + (status ? `${status.activeOpMode}/${status.activeOpModeStatus}` : '无状态'));
    process.exit(2);
  }

  const cfg = (k) => c.get(cls, k);
  const base = { kS: cfg('kS'), kV: cfg('kV'), kP: cfg('kP'), V_REF: cfg('V_REF'), VOLTAGE_COMP: cfg('VOLTAGE_COMP') };
  overrideWasOn = cfg('USE_DASH_TARGET') === true;
  targetBefore = cfg('DASH_TARGET_RPM');
  console.log('当前增益: ' + JSON.stringify(base));

  c.onTelemetry((d) => {
    last = d;
    const f = { t: Date.now() };
    for (const k of KEYS) {
      // Dashboard 把 telemetry 数值按字符串发送，Graph 前端也是 parseFloat；这里统一转数字。
      const v = Number(d[k]);
      if (!Number.isFinite(v)) return;
      f[k] = v;
    }
    frames.push(f);
  });

  c.set(cls, { USE_DASH_TARGET: true });
  await waitFor(() => cfg('USE_DASH_TARGET') === true, 2000);
  c.set(cls, { DASH_TARGET_RPM: 3425 });
  await waitFor(() => last && Math.abs(last['Shooter 目标RPM'] - 3425) < 0.5, 3000);
  await sleep(500);

  const results = [];
  console.log('\n目标RPM | 原始均值 | 滤波均值 | 误差均值 | 功率均值 | 电压V | scale | power/scale | n | rawStd');
  for (const target of opts.targets) {
    c.set(cls, { DASH_TARGET_RPM: target });
    const applied = await waitFor(() => last && Math.abs(last['Shooter 目标RPM'] - target) < 0.5, 3000);
    if (!applied) throw new Error('目标没有切换成功: ' + target);
    await sleep(opts.settleMs);
    frames = [];
    await sleep(opts.sampleMs);

    const valid = frames.filter((f) => Number.isFinite(f['Shooter 原始RPM']));
    if (valid.length < 5) throw new Error('采样不足: ' + target + ' n=' + valid.length);
    const raw = stats(valid.map((f) => f['Shooter 原始RPM']));
    const filt = stats(valid.map((f) => f['Shooter 实际RPM']));
    const err = stats(valid.map((f) => f['Shooter 误差RPM']));
    const pwr = stats(valid.map((f) => f['Shooter 功率']));
    const volt = stats(valid.map((f) => f['Shooter 电压V']));
    const scale = stats(valid.map((f) => f['Shooter 补偿系数']));
    const yStats = stats(valid.map((f) => f['Shooter 功率'] / f['Shooter 补偿系数']));
    const p = {
      target, rawMean: raw.mean, rawStd: raw.std, rawMin: raw.min, rawMax: raw.max,
      filtMean: filt.mean, errorMean: err.mean, powerMean: pwr.mean, voltageMean: volt.mean,
      scaleMean: scale.mean, yMean: yStats.mean, n: valid.length,
    };
    results.push(p);
    console.log(
      `${target} | ${p.rawMean.toFixed(1)} | ${p.filtMean.toFixed(1)} | ${p.errorMean.toFixed(1)} | ` +
      `${p.powerMean.toFixed(4)} | ${p.voltageMean.toFixed(2)} | ${p.scaleMean.toFixed(4)} | ` +
      `${p.yMean.toFixed(4)} | ${p.n} | ${p.rawStd.toFixed(1)}`
    );
  }

  const fit = fitLine(results.map((p) => ({ x: p.rawMean, y: p.yMean })));
  console.log('\n拟合 power/scale = kS + kV * rawRPM');
  if (!fit) {
    console.log('无法拟合');
  } else {
    console.log(`候选 kS = ${fit.kS.toFixed(6)}   kV = ${fit.kV.toExponential(4)}   R² = ${fit.r2.toFixed(4)}`);
    for (const p of results) {
      const pred = fit.kS + fit.kV * p.rawMean;
      console.log(`  ${p.target}: measured=${p.yMean.toFixed(4)} pred=${pred.toFixed(4)} residual=${(p.yMean - pred).toFixed(4)}`);
    }
  }

  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const outDir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'data');
  fs.mkdirSync(outDir, { recursive: true });
  const outFile = path.join(outDir, `static-sweep-${stamp}.json`);
  fs.writeFileSync(outFile, JSON.stringify({
    timestamp: new Date().toISOString(), base, targets: opts.targets,
    settleMs: opts.settleMs, sampleMs: opts.sampleMs, results, fit,
    batteryVoltage: status.batteryVoltage,
  }, null, 2));
  console.log('已保存: ' + outFile);
} catch (e) {
  console.error('失败: ' + (e && e.message ? e.message : e));
} finally {
  try {
    // 恢复临时目标覆盖：先让实例目标回到 3425，再关闭覆盖。
    c.set(cls, { DASH_TARGET_RPM: 3425 });
    await sleep(1000);
    c.set(cls, { USE_DASH_TARGET: overrideWasOn });
    if (!overrideWasOn) console.log('已关闭 USE_DASH_TARGET；目标恢复 3425');
  } catch (e) {
    console.error('恢复失败: ' + (e && e.message ? e.message : e));
  }
  try { c.close(); } catch { }
  process.exit(0);
}
