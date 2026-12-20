// 双客户端实验：A 先连，1.5s 后 B 连，看 A 会不会被踢
function mk(tag) {
  const ws = new WebSocket('ws://127.0.0.1:8000');
  const t0 = Date.now();
  ws.onopen = () => console.log('[' + tag + '] open @' + (Date.now()-t0) + 'ms');
  ws.onmessage = () => {};
  ws.onclose = (e) => console.log('[' + tag + '] CLOSED @' + (Date.now()-t0) + 'ms code=' + e.code);
  ws.onerror = () => {};
  return ws;
}
const a = mk('A');
setTimeout(() => mk('B'), 1500);
setTimeout(() => { console.log('10s 后结束'); process.exit(0); }, 10000);
