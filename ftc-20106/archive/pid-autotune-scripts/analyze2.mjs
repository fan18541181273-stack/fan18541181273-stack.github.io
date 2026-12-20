import fs from 'node:fs';
const file = process.argv[2];
const target = 3500;
const raw = fs.readFileSync(file, 'utf8').trim().split(String.fromCharCode(10)).slice(1);
const rows = raw.map(l => { const p = l.split(','); return { t: +p[0], rpm: +p[2], pw: +p[3] }; });
const TH = target - 60;
const dips = [];
let cur = null;
for (const r of rows) {
  if (r.rpm < TH) {
    if (!cur || r.t - cur.end > 3.0) { if (cur) dips.push(cur); cur = { start: r.t, end: r.t, min: r.rpm, minT: r.t, minPw: r.pw }; }
    else { cur.end = r.t; if (r.rpm < cur.min) { cur.min = r.rpm; cur.minT = r.t; cur.minPw = r.pw; } }
  }
}
if (cur) dips.push(cur);
console.log('阈值 ' + TH + ' RPM，合并间隔 3 秒');
console.log('检测到 ' + dips.length + ' 个球');
console.log('');
console.log('球号   起始s    最低RPM   掉速   最低点功率   恢复ms');
dips.forEach((d, i) => {
  const back = rows.find(r => r.t > d.minT && Math.abs(r.rpm - target) <= 30 && r.t - d.minT < 6);
  const rec = back ? ((back.t - d.start) * 1000).toFixed(0) : '>6000';
  console.log(('#' + (i+1)).padEnd(7) + d.start.toFixed(1).padStart(7) + String(d.min.toFixed(0)).padStart(9) + String((target - d.min).toFixed(0)).padStart(7) + String(d.minPw.toFixed(3)).padStart(12) + String(rec).padStart(9));
});
const drops = dips.map(d => target - d.min);
if (drops.length) { const avg = drops.reduce((a, b) => a + b, 0) / drops.length; console.log(''); console.log('平均掉速 ' + avg.toFixed(0) + ' RPM (' + (avg / target * 100).toFixed(1) + '%)'); }