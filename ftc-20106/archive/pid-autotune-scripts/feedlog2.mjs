import { DashClient, sleep, waitFor } from './dash.mjs';
import fs from 'node:fs';

const args = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, '').split('=')));
const tag = args.tag ?? 'feed';
const dur = Number(args.duration ?? 150);
const kp = args.kp ? Number(args.kp) : null;
const outFile = args.out;
const CLS = 'shooterpeng';

const c = new DashClient();
await c.connect();
await waitFor(() => c.config && c.telemetry, 8000);

if (kp !== null) {
  c.set(CLS, { kP: kp, TARGET_RPM: 3500 });
  await sleep(2500);
}
const appliedKp = c.get(CLS, 'kP');
const rows = [];
const t0 = Date.now();
c.onTelemetry((d, ts) => {
  rows.push({ t: (Date.now() - t0) / 1000, ts: ts ?? 0, target: Number(d['目标RPM']), rpm: Number(d['实际RPM']), power: Number(d['功率']) });
});

console.log('RECORDING tag=' + tag + ' kP=' + appliedKp + ' target=' + c.get(CLS, 'TARGET_RPM') + ' dur=' + dur);
for (let s = 0; s < dur; s += 10) {
  await sleep(10000);
  const last = rows[rows.length - 1];
  if (last) console.log('t=' + Math.round(last.t) + 's rpm=' + last.rpm.toFixed(0) + ' frames=' + rows.length);
}

const header = 't,ts,target,rpm,power';
const body = rows.map(r => [r.t.toFixed(3), r.ts, r.target.toFixed(0), r.rpm.toFixed(1), r.power.toFixed(4)].join(',')).join(String.fromCharCode(10));
fs.writeFileSync(outFile + '.csv', header + String.fromCharCode(10) + body);
console.log('DONE ' + rows.length + ' frames -> ' + outFile + '.csv');
process.exit(0);
