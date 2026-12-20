// 心跳实验：每 2s 发 GET_ROBOT_STATUS
const ws = new WebSocket('ws://127.0.0.1:8000');
const t0 = Date.now();
let msgs = 0, lastTypes = [];
ws.onopen = () => {
  console.log('open');
  setInterval(() => {
    if (ws.readyState === 1) ws.send(JSON.stringify({ type: 'GET_ROBOT_STATUS' }));
  }, 2000);
};
ws.onmessage = (e) => {
  msgs++;
  try { const m = JSON.parse(e.data); if (m.type) lastTypes.push(m.type); } catch {}
};
ws.onclose = (e) => console.log('CLOSED @' + (Date.now()-t0) + 'ms code=' + e.code);
ws.onerror = () => {};
setTimeout(() => {
  console.log('12s: 收到 ' + msgs + ' 条, 存活=' + (ws.readyState === 1));
  console.log('类型: ' + [...new Set(lastTypes)].slice(0,6).join(', '));
  process.exit(0);
}, 12000);
