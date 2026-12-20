import { DashClient, sleep } from './dash.mjs';
const c = new DashClient();
await c.connect();
await sleep(1200);
const st = await new Promise(res => {
  const h = (ev) => { const m = JSON.parse(ev.data); if (m.type === 'RECEIVE_ROBOT_STATUS') { c.ws.removeEventListener('message', h); res(m.status); } };
  c.ws.addEventListener('message', h);
  c.ws.send(JSON.stringify({ type: 'GET_ROBOT_STATUS' }));
  setTimeout(() => res(null), 3000);
});
console.log('OpMode = ' + (st && st.activeOpMode) + ' / ' + (st && st.activeOpModeStatus));
console.log('电压 = ' + (st && st.batteryVoltage));
const cats = Object.keys(c.config?.__value || {});
console.log('配置类目 = ' + JSON.stringify(cats));
console.log('有 __hardware__ = ' + cats.includes('__hardware__'));
if (cats.includes('__hardware__')) {
  const s = c.config.__value['__hardware__'].__value['Servos'].__value;
  for (const n of ['s0','s1']) if (s[n]) console.log(n + '.Position = ' + s[n].__value['Position'].__value);
}
process.exit(0);