const url = 'ws://127.0.0.1:8000';
console.log('connecting', url, '| node', process.version);
let count = 0;
const ws = new WebSocket(url);
ws.onopen = () => console.log('OPEN');
ws.onmessage = (e) => {
  count++;
  const s = typeof e.data === 'string' ? e.data : '[binary ' + (e.data.byteLength ?? '?') + 'B]';
  if (count <= 6) console.log('MSG' + count + ' (' + s.length + '): ' + s.slice(0, 700));
};
ws.onerror = (e) => console.log('ERROR', e && (e.message || e.type));
ws.onclose = (e) => console.log('CLOSE code=' + e.code + ' reason=' + e.reason);
setTimeout(() => { console.log('TOTAL messages in 6s:', count); try { ws.close(); } catch {} process.exit(0); }, 6000);
