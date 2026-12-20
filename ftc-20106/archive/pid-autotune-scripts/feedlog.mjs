// 喂球扰动记录器：连续采样，不改任何参数
import { DashClient, sleep, waitFor } from './dash.mjs';
import fs from 'node:fs';

const args = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, '').split('=')));
const tag = args.tag ?? 'feed';
const dur = Number(args.duration ?? 150);
const CLS = 'shooterpeng';

fs.mkdirSync('_probe/feed', { recursive: true });
const c = new DashClient();
await c.connect();
await waitFor(() => c.config && c.telemetry, 8000);

const rows = [];
const t0 = Date.now();
c.onTelemetry((d) => {
  rows.push({ t: (Date.now() - t0) / 1000, target: Number(d['目标RPM']), rpm: Number(d['实际RPM']), power: Number(d['功率']) });
});

console.log('RECORDING tag=' + tag + ' dur=' + dur + 's target=' + c.get(CLS, 'TARGET_RPM') + ' kP=' + c.get(CLS, 'kP'));

for (let s = 0; s < dur; s += 10) {
  await sleep(10000);
  const last = rows[rows.length - 1];
  if (last) console.log('t=' + Math.round(last.t) + 's  rpm=' + last.rpm.toFixed(0) + '  power=' + last.power.toFixed(3) + '  frames=' + rows.length);
}

fs.writeFileSync('_probe/feed/' + tag + '.csv', 't,target,rpm,power\n' + rows.map(r => [r.t.toFixed(3), r.target.toFixed(0), r.rpm.toFixed(1), r.power.toFixed(4)].join(',')).join('\n'));
console.log('DONE ' + rows.length + ' frames -> _probe/feed/' + tag + '.csv');
process.exit(0);
