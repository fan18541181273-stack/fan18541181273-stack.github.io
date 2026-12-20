import fs from 'node:fs';
const file = process.argv[2];
const target = 3500;
const lines = fs.readFileSync(file, 'utf8').trim().split('\n').slice(1);
const rows = lines.map(l => { const [t, tg, rpm, pw] = l.split(','); return { t: +t, target: +tg, rpm: +rpm, power: +pw }; });

// 3 点滑动平均
const sm = rows.map((r, i) => {
  const w = rows.slice(Math.max(0, i - 1), i + 2);
  return { t: r.t, rpm: w.reduce((s, x) => s + x.rpm, 0) / w.length, power: r.power, raw: r.rpm };
});

const minRpm = Math.min(...sm.map(r => r.rpm));
const maxRpm = Math.max(...sm.map(r => r.rpm));
const meanRpm = sm.reduce((s, r) => s + r.rpm, 0) / sm.length;
const sd = Math.sqrt(sm.reduce((s, r) => s + (r.rpm - meanRpm) ** 2, 0) / sm.length);
console.log('样本 ' + sm.length + ' 帧, 时长 ' + sm[sm.length-1].t.toFixed(0) + 's');
console.log('均值 ' + meanRpm.toFixed(1) + ' 标准差 ' + sd.toFixed(1) + ' 最低 ' + minRpm.toFixed(0) + ' 最高 ' + maxRpm.toFixed(0));

// 事件检测：低于 target-25
const TH = target - 25;
let events = [], cur = null;
for (const r of sm) {
  if (r.rpm < TH) {
    if (!cur) cur = { start: r.t, min: r.rpm, minT: r.t, samples: [r] };
    else { cur.samples.push(r); if (r.rpm < cur.min) { cur.min = r.rpm; cur.minT = r.t; } }
  } else if (cur) {
    // 事件结束（间隔超过 1.5s 才真正结束）
    if (r.t - cur.samples[cur.samples.length - 1].t > 1.5) { events.push(cur); cur = null; }
  }
}
if (cur) events.push(cur);
// 合并间隔 <1.5s 的相邻事件
const merged = [];
for (const e of events) {
  const last = merged[merged.length - 1];
  if (last && e.start - last.end < 1.5) { last.end = e.end ?? e.samples[e.samples.length-1].t; if (e.min < last.min) last.min = e.min; }
  else merged.push({ ...e, end: e.samples[e.samples.length - 1].t });
}

console.log('\n检测到 ' + merged.length + ' 次掉速事件（阈值 ' + TH + ' RPM）');
merged.forEach((e, i) => {
  const startT = e.start;
  const rec = sm.find(r => r.t > e.minT && Math.abs(r.rpm - target) <= 30);
  const recT = rec ? rec.t : null;
  console.log('  #' + (i+1) + '  t=' + startT.toFixed(1) + 's  最低 ' + e.min.toFixed(0) + ' RPM (掉 ' + (target - e.min).toFixed(0) + ')  ' +
    (recT ? '恢复 ' + ((recT - startT) * 1000).toFixed(0) + ' ms' : '未恢复'));
});

// 打印最低 15 个采样点，帮助确认有没有球
const lowest = [...sm].sort((a, b) => a.rpm - b.rpm).slice(0, 15);
console.log('\n最低的 15 个采样点:');
for (const r of lowest) console.log('  t=' + r.t.toFixed(1) + 's  rpm=' + r.rpm.toFixed(0));
