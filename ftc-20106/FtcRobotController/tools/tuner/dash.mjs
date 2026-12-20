// FTC Dashboard 客户端：读写 @Config、订阅遥测、读取机器人状态
//
// 连接地址解析（优先级从高到低）：
//   1. 构造参数：new DashClient('ws://host:8000') / new DashClient({ host, port }) / new DashClient({ url })
//   2. 命令行参数：--url=ws://host:8000 / --host=host / --port=8000（也支持 --url <值> 形式）
//   3. 环境变量：FTC_DASH_URL / FTC_ROBOT_IP（别名 FTC_ROBOT_HOST） / FTC_DASH_WS_PORT
//   4. 默认：ws://192.168.43.1:8000 —— 电脑直连机器人 Wi-Fi，不默认使用 127.0.0.1 的 adb 转发
//
// 走 USB / adb 转发时显式指定本地地址：
//   node _status.mjs --url=ws://127.0.0.1:8000
//   $env:FTC_DASH_URL='ws://127.0.0.1:8000'; node _status.mjs
// 注意：旧 adb forward 可能把 127.0.0.1:8000 指向 emulator-5554，先用 adb forward --list 确认。
//
// 协议来自 com.acmerobotics.slothboard:dashboard:0.3.2+0.6.0 源码：
//   - 连接建立后服务端主动推送 RECEIVE_CONFIG（字段 configRoot）和 RECEIVE_CONFIG_BASELINE
//   - GET_ROBOT_STATUS -> RECEIVE_ROBOT_STATUS（字段 status；也用于心跳续命）
//   - SAVE_CONFIG 载荷 = {type:'SAVE_CONFIG', configDiff:{__type:'custom',__value:{<类>: {__type:'custom',__value:{<变量>: {__type:'double',__value:v}}}}}}
//   - configRoot 的顶层 key 是 @Config 类的简单类名；"__hardware__" 是硬件配置类目，不是 @Config 类

export const DEFAULT_ROBOT_HOST = '192.168.43.1';
export const DEFAULT_DASH_HTTP_PORT = 8080;
export const DEFAULT_DASH_WS_PORT = 8000;
export const DEFAULT_DASH_WS_URL = `ws://${DEFAULT_ROBOT_HOST}:${DEFAULT_DASH_WS_PORT}`;

const WS_SCHEME_RE = /^wss?:\/\//i;
const ANY_SCHEME_RE = /^[a-z][a-z0-9+.-]*:\/\//i;
const LOCAL_HOSTS = new Set(['127.0.0.1', 'localhost', '::1']);

function validatePort(value) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > 65535) {
    throw new Error(`端口无效: ${value}（应为 1-65535 的整数）`);
  }
  return n;
}

function stripBrackets(host) {
  return String(host).replace(/^\[|\]$/g, '');
}

/** 解析 "host" 或 "host:port"（IPv6 用 "[::1]:8000" 形式） */
function parseHostSpec(raw) {
  const s = String(raw).trim().replace(/\/+$/, '');
  if (!s) throw new Error('host 不能为空');
  if (ANY_SCHEME_RE.test(s)) {
    throw new Error(`host 只填主机名/IP，不要带协议: ${raw}`);
  }
  let m = s.match(/^\[([^\]]+)\](?::(\d+))?$/);
  if (m) return { host: `[${m[1]}]`, port: m[2] !== undefined ? validatePort(m[2]) : undefined };
  m = s.match(/^([^:\s]+):(\d+)$/);
  if (m) return { host: m[1], port: validatePort(m[2]) };
  if (/[\s/]/.test(s) || s.includes(':')) throw new Error(`无法解析 host: ${raw}`);
  return { host: s };
}

/** 规范化 WebSocket URL；未写端口时按 Dashboard 默认的 8000 处理 */
function normalizeWsUrl(raw) {
  const s = String(raw).trim();
  if (!WS_SCHEME_RE.test(s)) {
    if (ANY_SCHEME_RE.test(s)) {
      throw new Error(`Dashboard WebSocket 地址必须是 ws:// 或 wss://，收到: ${s}（http://.../dash 只用于浏览器）`);
    }
    throw new Error(`无效的 Dashboard WebSocket 地址: ${s}`);
  }
  let u;
  try {
    u = new URL(s);
  } catch {
    throw new Error(`无效的 Dashboard WebSocket 地址: ${s}`);
  }
  if (!u.hostname) throw new Error(`无效的 Dashboard WebSocket 地址: ${s}`);
  if (!u.port) u.port = String(DEFAULT_DASH_WS_PORT);
  if (u.pathname === '/' && !u.search && !u.hash) return `${u.protocol}//${u.host}`;
  return u.toString();
}

function buildWsUrl(host, port) {
  return `ws://${String(host).trim()}:${port}`;
}

/**
 * 解析 tuner 全局参数：--url / --host / --port（别名 --ws-url / --robot-ip / --ws-port）。
 * 只识别这几个连接参数，其它 --kf=... 之类的脚本参数原样忽略。
 */
export function parseDashArgs(argv = process.argv.slice(2)) {
  const aliases = { 'ws-url': 'url', 'robot-ip': 'host', 'ws-port': 'port' };
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const raw = String(argv[i]);
    if (!raw.startsWith('--')) continue;
    const eq = raw.indexOf('=');
    let name = eq === -1 ? raw.slice(2) : raw.slice(2, eq);
    let value = eq === -1 ? undefined : raw.slice(eq + 1);
    name = aliases[name] || name;
    if (name !== 'url' && name !== 'host' && name !== 'port') continue;
    if (value === undefined) {
      const next = argv[i + 1];
      if (next !== undefined && !String(next).startsWith('--')) {
        value = String(next);
        i++;
      }
    }
    if (value === undefined || value === '') throw new Error(`--${name} 需要一个值`);
    out[name] = value;
  }
  return out;
}

/**
 * 解析最终连接地址。
 * @param {string|{url?:string,host?:string,port?:number|string}|undefined} explicit 构造参数
 * @param {{env?: object, argv?: string[]}} [options] 便于测试注入 env/argv
 * @returns {{url:string, source:string, host:string, port:number}}
 */
export function resolveDashboardUrl(explicit, options = {}) {
  const env = options.env ?? process.env;
  const argv = options.argv ?? process.argv.slice(2);
  const cli = parseDashArgs(argv);

  let urlCand = null;   // { url, level, source }
  let hostCand = null;  // { host, level, source }
  let portCand = null;  // { port, level, source }

  const setUrl = (raw, level, source) => {
    if (raw === undefined || raw === null || String(raw).trim() === '') return;
    if (urlCand !== null && level >= urlCand.level) return;
    urlCand = { url: normalizeWsUrl(raw), level, source };
  };
  const setHost = (raw, level, source) => {
    if (raw === undefined || raw === null || String(raw).trim() === '') return;
    if (hostCand !== null && level >= hostCand.level) return;
    const spec = parseHostSpec(raw);
    hostCand = { host: spec.host, level, source };
    if (spec.port !== undefined && (portCand === null || level < portCand.level)) {
      portCand = { port: spec.port, level, source: `${source}:port` };
    }
  };
  const setPort = (raw, level, source) => {
    if (raw === undefined || raw === null || String(raw).trim() === '') return;
    if (portCand !== null && level > portCand.level) return;
    portCand = { port: validatePort(raw), level, source };
  };

  // 1) 构造参数（最高优先级）
  if (typeof explicit === 'string') {
    const s = explicit.trim();
    if (s) {
      if (WS_SCHEME_RE.test(s)) setUrl(s, 0, 'parameter:url');
      else if (ANY_SCHEME_RE.test(s)) {
        throw new Error(`不支持的 Dashboard 地址: ${s}（WebSocket 请用 ws:// 或 wss://；http://.../dash 只用于浏览器）`);
      } else setHost(s, 0, 'parameter:host');
    }
  } else if (explicit && typeof explicit === 'object') {
    if (explicit.url !== undefined) setUrl(explicit.url, 0, 'parameter:url');
    if (explicit.host !== undefined) setHost(explicit.host, 0, 'parameter:host');
    if (explicit.port !== undefined) setPort(explicit.port, 0, 'parameter:port');
  } else if (explicit !== undefined && explicit !== null) {
    throw new TypeError('DashClient 参数应为 URL 字符串、{url}/{host,port} 对象，或省略');
  }

  // 2) 命令行参数
  if (cli.url !== undefined) setUrl(cli.url, 1, 'cli:--url');
  if (cli.host !== undefined) setHost(cli.host, 1, 'cli:--host');
  if (cli.port !== undefined) setPort(cli.port, 1, 'cli:--port');

  // 3) 环境变量
  if (env.FTC_DASH_URL !== undefined && String(env.FTC_DASH_URL).trim() !== '') {
    setUrl(env.FTC_DASH_URL, 2, 'env:FTC_DASH_URL');
  }
  if (env.FTC_ROBOT_IP !== undefined && String(env.FTC_ROBOT_IP).trim() !== '') {
    setHost(env.FTC_ROBOT_IP, 2, 'env:FTC_ROBOT_IP');
  } else if (env.FTC_ROBOT_HOST !== undefined && String(env.FTC_ROBOT_HOST).trim() !== '') {
    setHost(env.FTC_ROBOT_HOST, 2, 'env:FTC_ROBOT_HOST');
  }
  if (env.FTC_DASH_WS_PORT !== undefined && String(env.FTC_DASH_WS_PORT).trim() !== '') {
    setPort(env.FTC_DASH_WS_PORT, 2, 'env:FTC_DASH_WS_PORT');
  }

  // 4) 默认：直连机器人 Wi-Fi
  setHost(DEFAULT_ROBOT_HOST, 3, 'default');
  setPort(DEFAULT_DASH_WS_PORT, 3, 'default');

  // URL 与 host 谁优先级高用谁；同一优先级时 URL 优先
  if (urlCand && (!hostCand || urlCand.level <= hostCand.level)) {
    const u = new URL(urlCand.url);
    return {
      url: urlCand.url,
      source: urlCand.source,
      host: stripBrackets(u.hostname),
      port: Number(u.port || DEFAULT_DASH_WS_PORT),
    };
  }
  const host = hostCand.host;
  const port = portCand.port;
  return { url: buildWsUrl(host, port), source: hostCand.source, host: stripBrackets(host), port };
}

export class DashClient {
  /**
   * @param {string|{url?:string,host?:string,port?:number|string}|undefined} options
   *   - 省略：按 CLI > 环境变量 > 默认 ws://192.168.43.1:8000 解析
   *   - 字符串：完整 ws:// URL，或 host / host:port
   *   - 对象：{url} 或 {host, port}
   */
  constructor(options = {}) {
    const resolved = resolveDashboardUrl(options);
    this.url = resolved.url;
    this.host = resolved.host;
    this.port = resolved.port;
    this.source = resolved.source;
    this.ws = null;
    this.config = null;      // 原始 configRoot
    this.telemetry = null;   // 最新一帧 data
    this.status = null;      // 最新一次 RECEIVE_ROBOT_STATUS 的 status
    this.tlmHandlers = [];
    this.cfgHandlers = [];
    this.hb = null;
    this._statusWaiters = new Set();
    this._configWaiters = new Set();
  }

  connect(timeoutMs = 8000) {
    if (typeof WebSocket === 'undefined') {
      return Promise.reject(new Error('当前 Node 没有内置 WebSocket；需要 Node >= 22（或全局 WebSocket）'));
    }
    return new Promise((resolve, reject) => {
      let ws;
      try {
        ws = new WebSocket(this.url);
      } catch (e) {
        reject(this._connError(`无法创建 WebSocket: ${e?.message || e}`, 'WS_CREATE'));
        return;
      }
      this.ws = ws;
      this.config = null;
      this.telemetry = null;
      this.status = null;
      let settled = false;
      let timer = null;

      const fail = (err) => {
        if (settled) return;
        settled = true;
        if (timer) clearTimeout(timer);
        if (this.ws === ws) this.ws = null;
        try { ws.close(); } catch { }
        reject(err);
      };

      timer = setTimeout(() => {
        fail(this._connError(`连接超时（${timeoutMs} ms）`, 'TIMEOUT'));
      }, timeoutMs);

      ws.onopen = () => {
        if (settled) {
          // 已超时/失败后才打开：关掉，避免留下半开连接
          try { ws.close(); } catch { }
          return;
        }
        settled = true;
        clearTimeout(timer);
        // 服务器 5 秒收不到消息就会断开；每 2 秒发一次 GET_ROBOT_STATUS 续命
        this.hb = setInterval(() => {
          try {
            if (ws.readyState === 1) ws.send(JSON.stringify({ type: 'GET_ROBOT_STATUS' }));
          } catch { }
        }, 2000);
        resolve(this);
      };

      ws.onerror = () => {
        if (!settled) fail(this._connError('WebSocket 连接失败（连接被拒绝或不可达）', 'WS_ERROR'));
      };

      ws.onclose = (ev) => {
        if (this.hb) { clearInterval(this.hb); this.hb = null; }
        if (this.ws === ws) this.ws = null;
        this._rejectWaiters(new Error(`连接已关闭（code=${ev?.code ?? '?'}）`));
        if (!settled) {
          fail(this._connError(`WebSocket 在连接建立前关闭（code=${ev?.code ?? '?'}）`, 'WS_CLOSED'));
        }
      };

      ws.onmessage = (ev) => this._onMessage(ev);
    });
  }

  _connError(message, code) {
    const local = LOCAL_HOSTS.has(this.host);
    const hint = local
      ? '127.0.0.1 只有在 adb forward 指向机器人时才是机器人（旧转发可能指向 emulator-5554，先看 adb forward --list）；直连机器人 Wi-Fi 请用默认 ws://192.168.43.1:8000'
      : '确认电脑已连机器人 Wi-Fi、RC 应用正在运行且 Dashboard 已启用；若走 USB/adb 转发，请用 --url=ws://127.0.0.1:8000 或 FTC_DASH_URL=ws://127.0.0.1:8000';
    const err = new Error(`连接 ${this.url} 失败：${message}（${hint}）`);
    err.code = code;
    err.url = this.url;
    return err;
  }

  _onMessage(ev) {
    let m;
    try { m = JSON.parse(ev.data); } catch { return; }

    // RECEIVE_CONFIG：服务端在连接建立时主动推送；GET_CONFIG 也会触发
    if (m.type === 'RECEIVE_CONFIG' || m.configRoot) {
      if (m.configRoot) {
        this.config = m.configRoot;
        for (const h of this.cfgHandlers) { try { h(m.configRoot); } catch { } }
        for (const w of [...this._configWaiters]) w.ok(m.configRoot);
      }
    }

    if (m.type === 'RECEIVE_ROBOT_STATUS') {
      this.status = m.status ?? null;
      for (const w of [...this._statusWaiters]) w.ok(this.status);
    }

    if (m.telemetry) {
      for (const p of m.telemetry) {
        if (p.data && Object.keys(p.data).length) {
          this.telemetry = p.data;
          for (const h of this.tlmHandlers) { try { h(p.data, p.timestamp); } catch { } }
          break;
        }
      }
    }
  }

  _rejectWaiters(err) {
    for (const w of [...this._statusWaiters]) w.fail(err);
    for (const w of [...this._configWaiters]) w.fail(err);
  }

  /** 发任意 Dashboard 消息（对象），例如 {type:'START_OP_MODE'} */
  send(message) {
    if (!this.ws || this.ws.readyState !== 1) throw new Error('not connected');
    this.ws.send(JSON.stringify(message));
  }

  /**
   * 请求机器人状态（OpMode / 运行状态 / 电池电压 / 警告与错误）。
   * 对应 GET_ROBOT_STATUS -> RECEIVE_ROBOT_STATUS。
   */
  getStatus(timeoutMs = 3000) {
    return new Promise((resolve, reject) => {
      if (!this.ws || this.ws.readyState !== 1) {
        reject(new Error('not connected'));
        return;
      }
      let timer = null;
      const waiter = {
        ok: (status) => {
          if (timer) clearTimeout(timer);
          this._statusWaiters.delete(waiter);
          resolve(status);
        },
        fail: (err) => {
          if (timer) clearTimeout(timer);
          this._statusWaiters.delete(waiter);
          reject(err);
        },
      };
      this._statusWaiters.add(waiter);
      timer = setTimeout(() => {
        waiter.fail(new Error(`GET_ROBOT_STATUS 超时（${timeoutMs} ms）: ${this.url}`));
      }, timeoutMs);
      try {
        this.send({ type: 'GET_ROBOT_STATUS' });
      } catch (e) {
        waiter.fail(e);
      }
    });
  }

  /**
   * 获取配置树。服务端连接时已主动推送；若没收到则发 GET_CONFIG 再等。
   */
  getConfig(timeoutMs = 2000) {
    if (this.config) return Promise.resolve(this.config);
    return new Promise((resolve, reject) => {
      if (!this.ws || this.ws.readyState !== 1) {
        reject(new Error('not connected'));
        return;
      }
      let timer = null;
      const waiter = {
        ok: (cfg) => {
          if (timer) clearTimeout(timer);
          this._configWaiters.delete(waiter);
          resolve(cfg);
        },
        fail: (err) => {
          if (timer) clearTimeout(timer);
          this._configWaiters.delete(waiter);
          reject(err);
        },
      };
      this._configWaiters.add(waiter);
      timer = setTimeout(() => {
        waiter.fail(new Error(`GET_CONFIG 超时（${timeoutMs} ms）: ${this.url}`));
      }, timeoutMs);
      try {
        this.send({ type: 'GET_CONFIG' });
      } catch (e) {
        waiter.fail(e);
      }
    });
  }

  /**
   * 当前可见的 @Config 类（configRoot 顶层类目，排除 __hardware__）。
   * @returns {{name:string, fields:string[], count:number}[]} 按类名排序
   */
  configClasses() {
    const root = this.config && this.config.__value;
    if (!root || typeof root !== 'object') return [];
    return Object.keys(root)
      .filter((name) => name !== '__hardware__')
      .sort()
      .map((name) => {
        const raw = root[name];
        const vars = raw && raw.__value && typeof raw.__value === 'object' ? raw.__value : {};
        const fields = Object.keys(vars).sort();
        return { name, fields, count: fields.length };
      });
  }

  onTelemetry(fn) { this.tlmHandlers.push(fn); return this; }
  onConfig(fn) { this.cfgHandlers.push(fn); return this; }

  /** 读某个类里的某个变量当前值 */
  get(cls, name) {
    return this.config?.__value?.[cls]?.__value?.[name]?.__value;
  }

  /** 写一个或多个变量：set('ShooterBasic', {TARGET_RPM: 3500, kP: 3e-4}) */
  set(cls, values) {
    if (!this.ws || this.ws.readyState !== 1) throw new Error('not connected');
    const inner = {};
    for (const [k, v] of Object.entries(values)) {
      inner[k] = typeof v === 'boolean' ? { __type: 'boolean', __value: v } : { __type: 'double', __value: v };
    }
    const msg = {
      type: 'SAVE_CONFIG',
      configDiff: { __type: 'custom', __value: { [cls]: { __type: 'custom', __value: inner } } },
    };
    this.ws.send(JSON.stringify(msg));
  }

  close() {
    if (this.hb) { clearInterval(this.hb); this.hb = null; }
    const ws = this.ws;
    this.ws = null;
    this._rejectWaiters(new Error('连接已关闭'));
    try { ws?.close(); } catch { }
  }
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function waitFor(fn, timeoutMs = 5000, pollMs = 50) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    const v = fn();
    if (v) return v;
    await sleep(pollMs);
  }
  throw new Error('waitFor timeout');
}
