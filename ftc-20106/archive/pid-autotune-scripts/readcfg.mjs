import { DashClient, sleep, waitFor } from './dash.mjs';
const c = new DashClient();
await c.connect();
await waitFor(() => c.config, 15000);
console.log('重启后从代码加载的默认值:');
for (const k of ['kF','kP','kD','FILTER_ALPHA','TARGET_RPM']) console.log('  ' + k + ' = ' + c.get('shooterpeng', k));
process.exit(0);
