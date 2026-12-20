import fs from 'node:fs';
const lines = fs.readFileSync('_probe/feed/group1_kp1e-3.csv', 'utf8').trim().split('\n').slice(1);
const rows = lines.map(l => { const p = l.split(','); return { t: +p[0], rpm: +p[2], pw: +p[3] }; });
// 打印 60~70 秒窗口，看掉速波形
const win = rows.filter(r => r.t >= 62 && r.t <= 70);
console.log('=== t=62~70s 波形 ===');
for (const r of win) {
  const bar = '#'.repeat(Math.max(0, Math.round((r.rpm - 3400) / 2)));
  console.log(('t=' + r.t.toFixed(1)).padEnd(8) + ' rpm=' + r.rpm.toFixed(0).padStart(5) + '  pwr=' + r.pw.toFixed(3) + '  ' + bar);
}
