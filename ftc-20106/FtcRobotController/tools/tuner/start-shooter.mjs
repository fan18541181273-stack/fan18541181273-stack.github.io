// 一键恢复飞轮调参状态：停掉当前 OpMode -> 启动 Shooter Basic -> 写入标定好的参数
import { DashClient, sleep, waitFor } from './dash.mjs';

const CLS = 'ShooterBasic';
const OP = 'Shooter Basic';
const PARAMS = { kF: 1.77e-4, kP: 1.0e-3, kD: 0, FILTER_ALPHA: 0.4, TARGET_RPM: 3500 };

const c = new DashClient();
await c.connect();
await sleep(800);

const status = () => new Promise(res => {
  const h = (ev) => { const m = JSON.parse(ev.data); if (m.type === 'RECEIVE_ROBOT_STATUS') { c.ws.removeEventListener('message', h); res(m.status); } };
  c.ws.addEventListener('message', h);
  c.ws.send(JSON.stringify({ type: 'GET_ROBOT_STATUS' }));
  setTimeout(() => res(null), 3000);
});

let st = await status();
console.log('当前: ' + (st ? st.activeOpMode + '/' + st.activeOpModeStatus : '?'));

if (st && st.activeOpModeStatus !== 'STOPPED') {
  c.ws.send(JSON.stringify({ type: 'STOP_OP_MODE' }));
  await sleep(2500);
  st = await status();
  console.log('停止后: ' + (st ? st.activeOpMode + '/' + st.activeOpModeStatus : '?'));
}

c.ws.send(JSON.stringify({ type: 'INIT_OP_MODE', opModeName: OP }));
await sleep(4000);
c.ws.send(JSON.stringify({ type: 'START_OP_MODE' }));
await sleep(3000);

st = await status();
console.log('启动后: ' + (st ? st.activeOpMode + '/' + st.activeOpModeStatus : '?'));

c.set(CLS, PARAMS);
await sleep(1500);
const rb = {}; for (const k of Object.keys(PARAMS)) rb[k] = c.get(CLS, k);
console.log('参数回读: ' + JSON.stringify(rb));
console.log('电压: ' + (st ? st.batteryVoltage : '?'));
process.exit(0);