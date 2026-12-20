// 测试：通过 WebSocket 改 TARGET_RPM
const url = 'ws://127.0.0.1:8000';
const newTarget = Number(process.argv[2] || 3400);
let cfg = null, tlm = null, sent = false;
const ws = new WebSocket(url);

function pick(t) {
  const arr = t.telemetry || [];
  for (const e of arr) if (e.data && Object.keys(e.data).length) return e.data;
  return null;
}

ws.onopen = () => console.log('OPEN');
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.configRoot) {
    cfg = m.configRoot;
    console.log('收到配置, shooterpeng.TARGET_RPM =', cfg.__value?.shooterpeng?.__value?.TARGET_RPM?.__value);
  }
  if (m.telemetry) {
    const d = pick(m);
    if (d) tlm = d;
  }
  if (cfg && !sent) {
    sent = true;
    const oldVal = cfg.__value.shooterpeng.__value.TARGET_RPM.__value;
    cfg.__value.shooterpeng.__value.TARGET_RPM.__value = newTarget;
    const msg = { type: 'UPDATE_CONFIG', configRoot: cfg };
    ws.send(JSON.stringify(msg));
    console.log('已发送 UPDATE_CONFIG: TARGET_RPM ' + oldVal + ' -> ' + newTarget + ' (' + JSON.stringify(msg).length + ' bytes)');
    setTimeout(() => {
      console.log('3 秒后遥测: 目标RPM=' + tlm['目标RPM'] + ' 实际RPM=' + Number(tlm['实际RPM']).toFixed(0) + ' 功率=' + Number(tlm['功率']).toFixed(3));
      process.exit(0);
    }, 3000);
  }
};
ws.onerror = (e) => console.log('ERROR', e && (e.message || e.type));
ws.onclose = (e) => console.log('CLOSE ' + e.code);
setTimeout(() => { console.log('TIMEOUT, tlm=', tlm && tlm['目标RPM']); process.exit(2); }, 15000);
