import { DashClient, sleep } from './dash.mjs';
const c = new DashClient();
await c.connect();
await sleep(1000);
const save = (name, v) => c.ws.send(JSON.stringify({ type: 'SAVE_CONFIG', configDiff: { __type: 'custom', __value: {
  '__hardware__': { __type: 'custom', __value: { 'Motors': { __type: 'custom', __value: {
    [name]: { __type: 'custom', __value: { 'Power': { __type: 'double', __value: v } } } } } } } } } }));
const vel = (n) => Number(c.config.__value['__hardware__'].__value['Motors'].__value[n].__value['Velocity'].__value);
const both = async (a, b, label) => {
  save('shooter1', a); save('shooter2', b);
  await sleep(2500);
  console.log(label + ': shooter1=' + a + ' shooter2=' + b + '  ->  s1 速度=' + vel('shooter1').toFixed(0));
};
await both(0.5, 0, '只开 shooter1');
await both(0, 0, '都关');
await both(0.5, 0.5, '同向 +/+');
await both(0, 0, '都关');
await both(0.5, -0.5, '反向 +/-');
await both(0, 0, '都关');
process.exit(0);