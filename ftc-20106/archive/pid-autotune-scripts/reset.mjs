import { DashClient, sleep } from './dash.mjs';
const c = new DashClient(); await c.connect(); await sleep(500);
c.set('shooterpeng', { TARGET_RPM: 3500 }); await sleep(1200);
console.log('TARGET_RPM =', c.get('shooterpeng','TARGET_RPM'));
process.exit(0);
