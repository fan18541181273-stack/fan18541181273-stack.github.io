import { DashClient, sleep } from './dash.mjs';
const c = new DashClient();
await c.connect();
await sleep(1000);
function setPos(p) {
  c.ws.send(JSON.stringify({ type: 'SAVE_CONFIG', configDiff: { __type: 'custom', __value: {
    '__hardware__': { __type: 'custom', __value: { 'Servos': { __type: 'custom', __value: {
      's0': { __type: 'custom', __value: { 'Position': { __type: 'double', __value: p } } },
      's1': { __type: 'custom', __value: { 'Position': { __type: 'double', __value: p } } }
    } } } } } } }));
}
for (const p of [0.0, 0.25, 0.5, 0.75, 1.0, 0.5]) {
  setPos(p);
  console.log('设定 ' + p + ' ...');
  await sleep(1800);
}
const s = c.config.__value['__hardware__'].__value['Servos'].__value;
console.log('回读: s0=' + s['s0'].__value['Position'].__value + ' s1=' + s['s1'].__value['Position'].__value);
process.exit(0);