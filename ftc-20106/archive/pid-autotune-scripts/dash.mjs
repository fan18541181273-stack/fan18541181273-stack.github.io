// FTC Dashboard 客户端：读写 @Config、订阅遥测
// 协议来自 com.acmerobotics.dashboard 源码反编译：
//   - 服务端只认 SAVE_CONFIG / GET_CONFIG / START_OP_MODE 等，没有 UPDATE_CONFIG
//   - SAVE_CONFIG 载荷 = {type:'SAVE_CONFIG', configDiff:{__type:'custom',__value:{<类>: {__type:'custom',__value:{<变量>: {__type:'double',__value:v}}}}}}

export class DashClient {
  constructor(url = 'ws://127.0.0.1:8000') {
    this.url = url;
    this.ws = null;
    this.config = null;      // 原始 configRoot
    this.telemetry = null;   // 最新一帧 data
    this.tlmHandlers = [];
    this.cfgHandlers = [];
  }

  connect(timeoutMs = 8000) {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(this.url);
      this.ws = ws;
      let done = false;
      const timer = setTimeout(() => { if (!done) { done = true; reject(new Error('connect timeout')); } }, timeoutMs);

      ws.onopen = () => {
        // 服务器 5 秒收不到消息就会断开；每 2 秒发一次 GET_ROBOT_STATUS 续命
        this.hb = setInterval(() => {
          if (ws.readyState === 1) ws.send(JSON.stringify({ type: 'GET_ROBOT_STATUS' }));
        }, 2000);
        if (!done) { done = true; clearTimeout(timer); resolve(this); }
      };
      ws.onerror = (e) => { if (!done) { done = true; clearTimeout(timer); reject(new Error('ws error')); } };
      ws.onclose = () => { if (this.hb) clearInterval(this.hb); this.ws = null; };
      ws.onmessage = (ev) => {
        let m; try { m = JSON.parse(ev.data); } catch { return; }
        if (m.configRoot) { this.config = m.configRoot; this.cfgHandlers.forEach(h => h(m.configRoot)); }
        if (m.telemetry) {
          for (const p of m.telemetry) {
            if (p.data && Object.keys(p.data).length) {
              this.telemetry = p.data;
              this.tlmHandlers.push; // noop
              for (const h of this.tlmHandlers) h(p.data, p.timestamp);
              break;
            }
          }
        }
      };
    });
  }

  onTelemetry(fn) { this.tlmHandlers.push(fn); return this; }
  onConfig(fn) { this.cfgHandlers.push(fn); return this; }

  /** 读某个类里的某个变量当前值 */
  get(cls, name) {
    return this.config?.__value?.[cls]?.__value?.[name]?.__value;
  }

  /** 写一个或多个变量：set('shooterpeng', {TARGET_RPM: 3500, kP: 3e-4}) */
  set(cls, values) {
    if (!this.ws || this.ws.readyState !== 1) throw new Error('not connected');
    const inner = {};
    for (const [k, v] of Object.entries(values)) {
      inner[k] = typeof v === 'boolean' ? { __type: 'boolean', __value: v } : { __type: 'double', __value: v };
    }
    const msg = {
      type: 'SAVE_CONFIG',
      configDiff: { __type: 'custom', __value: { [cls]: { __type: 'custom', __value: inner } } }
    };
    this.ws.send(JSON.stringify(msg));
  }

  close() { if (this.hb) clearInterval(this.hb); try { this.ws?.close(); } catch {} }
}

export const sleep = (ms) => new Promise(r => setTimeout(r, ms));

export async function waitFor(fn, timeoutMs = 5000, pollMs = 50) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    const v = fn();
    if (v) return v;
    await sleep(pollMs);
  }
  throw new Error('waitFor timeout');
}