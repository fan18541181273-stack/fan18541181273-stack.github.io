// 用 SAVE_CONFIG 改 TARGET_RPM
const url = 'ws://127.0.0.1:8000';
const newTarget = Number(process.argv[2] || 3500);
let cfg = null, tlm = null, sent = false, samples = [];
const ws = new WebSocket(url);

function pick(t) {
  for (const e of (t.telemetry || [])) {
    if (e.data && Object.keys(e.data).length) return e.data;
  }
  return null;
}

ws.onopen = () => console.log('OPEN');
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.configRoot) {
    cfg = m.configRoot;
    console.log('配置里 TARGET_RPM =', cfg.__value?.shooterpeng?.__value?.TARGET_RPM?.__value);
  }
  if (m.telemetry) {
    const d = pick(m);
    if (d) { tlm = d; samples.push(Number(d['目标RPM'])); }
  }
  if (cfg && !sent) {
    sent = true;
    const oldVal = cfg.__value.shooterpeng.__value.TARGET_RPM.__value;
    const msg = {
      type: 'SAVE_CONFIG',
      configDiff: {
        __type: 'custom',
        __value: { shooterpeng: { __type: 'custom', __value: { TARGET_RPM: { __type: 'double', __value: newTarget } } } }
      }
    };
    ws.send(JSON.stringify(msg));
    console.log('已发送 SAVE_CONFIG: TARGET_RPM ' + oldVal + ' -> ' + newTarget);
    setTimeout(() => {
      const last = samples.slice(-5).join(', ');
      console.log('4 秒内收到遥测 ' + samples.length + ' 帧，最近的目标RPM: ' + last);
      console.log('实际RPM(最后) = ' + (tlm ? Number(tlm['实际RPM']).toFixed(0) : 'N/A'));
      process.exit(0);
    }, 4000);
  }
};
ws.onerror = (e) => console.log('ERROR', e && (e.message || e.type));
ws.onclose = (e) => console.log('CLOSE ' + e.code);
setTimeout(() => { console.log('TIMEOUT'); process.exit(2); }, 20000);
