// 离线自测：不连机器人、不切 Wi-Fi、不调用真实 adb，也不打开浏览器。
//
// 覆盖：
//   - 所有 tools/tuner/*.mjs 的 Node 语法检查
//   - DashClient 地址解析（默认直连机器人 IP / 构造参数 / CLI / 环境变量 / 优先级）
//   - mock Dashboard WebSocket：@Config 推送、GET_ROBOT_STATUS、SAVE_CONFIG、心跳
//   - _status.mjs 端到端（文本、--json、离线失败提示）
//   - tools/dashboard.ps1 直连路径（mock HTTP）
//   - tools/dashboard.ps1 adb 回退路径（fake adb：排除 emulator、清理旧转发、只给机器人建转发）
//   - tools/dashboard.ps1 找不到机器人时的清晰报错
//
// 用法：
//   node selftest.mjs
import http from 'node:http';
import net from 'node:net';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  DashClient,
  DEFAULT_DASH_WS_URL,
  parseDashArgs,
  resolveDashboardUrl,
} from './dash.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const NODE = process.execPath;
const STATUS_MJS = path.join(__dirname, '_status.mjs');
const DASH_PS = path.resolve(__dirname, '..', 'dashboard.ps1');
const WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const IS_WINDOWS = process.platform === 'win32';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let passed = 0;
let failed = 0;
let skipped = 0;
const failures = [];

function assert(cond, message) {
  if (!cond) throw new Error(message);
}

function assertEq(actual, expected, label = 'value') {
  if (actual !== expected) {
    throw new Error(`${label}: 期望 ${JSON.stringify(expected)}，实际 ${JSON.stringify(actual)}`);
  }
}

async function test(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`[PASS] ${name}`);
  } catch (e) {
    failed++;
    const detail = e?.stack || String(e);
    failures.push({ name, detail });
    console.log(`[FAIL] ${name}: ${e?.message || e}`);
  }
}

function skip(name, reason) {
  skipped++;
  console.log(`[SKIP] ${name}: ${reason}`);
}

async function waitUntil(fn, timeoutMs = 3000, intervalMs = 25) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (fn()) return true;
    await sleep(intervalMs);
  }
  return false;
}

// Windows PowerShell 5.1 在无控制台（windowsHide）时可能输出 GBK/ANSI；按 UTF-8 解不出来再退回 GBK
function decodeBuffer(buf) {
  const utf8 = buf.toString('utf8');
  if (!utf8.includes('\uFFFD')) return utf8;
  try { return new TextDecoder('gbk').decode(buf); } catch { return utf8; }
}

function runProcess(cmd, args, { timeoutMs = 20000, env = process.env } = {}) {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args, { env, windowsHide: true });
    const out = [];
    const err = [];
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      try { p.kill(); } catch { }
    }, timeoutMs);
    p.stdout.on('data', (d) => out.push(d));
    p.stderr.on('data', (d) => err.push(d));
    p.on('error', (e) => {
      clearTimeout(timer);
      reject(e);
    });
    p.on('close', (code, signal) => {
      clearTimeout(timer);
      resolve({
        code,
        signal,
        timedOut,
        stdout: decodeBuffer(Buffer.concat(out)),
        stderr: decodeBuffer(Buffer.concat(err)),
      });
    });
  });
}

function listen(server, port, host) {
  return new Promise((resolve, reject) => {
    const onError = (e) => {
      server.off('listening', onListening);
      reject(e);
    };
    const onListening = () => {
      server.off('error', onError);
      resolve();
    };
    server.once('error', onError);
    server.once('listening', onListening);
    server.listen(port, host);
  });
}

async function closeHttpServer(server) {
  if (!server) return;
  try {
    if (typeof server.closeAllConnections === 'function') server.closeAllConnections();
  } catch { }
  await new Promise((resolve) => {
    try { server.close(() => resolve()); } catch { resolve(); }
  });
}

async function getFreePort(host = '127.0.0.1') {
  const s = net.createServer();
  await new Promise((resolve, reject) => {
    s.once('error', reject);
    s.listen(0, host, resolve);
  });
  const port = s.address().port;
  await new Promise((resolve) => s.close(resolve));
  return port;
}

// 同时占用多个 socket 再一起释放，确保返回的端口互不相同
async function getFreePorts(count, host = '127.0.0.1') {
  const ports = new Set();
  const servers = [];
  while (ports.size < count) {
    const s = net.createServer();
    await new Promise((resolve, reject) => {
      s.once('error', reject);
      s.listen(0, host, resolve);
    });
    ports.add(s.address().port);
    servers.push(s);
  }
  await Promise.all(servers.map((s) => new Promise((resolve) => s.close(resolve))));
  return [...ports];
}

// ---------------------------------------------------------------------------
// 最小 WebSocket 服务端（只实现测试需要的文本帧/关闭帧/ping）
// ---------------------------------------------------------------------------
function encodeFrame(opcode, payload) {
  const len = payload.length;
  let header;
  if (len < 126) {
    header = Buffer.from([0x80 | opcode, len]);
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x80 | opcode;
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x80 | opcode;
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  return Buffer.concat([header, payload]);
}

function createMockDashboard({ configRoot, status }) {
  const received = [];
  const sockets = new Set();
  const server = http.createServer((req, res) => {
    res.writeHead(404);
    res.end('not found');
  });

  server.on('upgrade', (req, socket) => {
    const key = req.headers['sec-websocket-key'];
    if (!key) { socket.destroy(); return; }
    const accept = crypto.createHash('sha1').update(key + WS_GUID).digest('base64');
    socket.write(
      'HTTP/1.1 101 Switching Protocols\r\n' +
      'Upgrade: websocket\r\n' +
      'Connection: Upgrade\r\n' +
      `Sec-WebSocket-Accept: ${accept}\r\n\r\n`
    );
    sockets.add(socket);
    let buf = Buffer.alloc(0);

    const sendRaw = (opcode, payload) => {
      try { socket.write(encodeFrame(opcode, payload)); } catch { }
    };
    const sendJson = (obj) => sendRaw(0x1, Buffer.from(JSON.stringify(obj), 'utf8'));

    // 真实 Dashboard 在连接建立后立即推送 configRoot 和 baseline
    sendJson({ type: 'RECEIVE_CONFIG', configRoot });
    sendJson({ type: 'RECEIVE_CONFIG_BASELINE', configBaseline: configRoot });

    socket.on('close', () => sockets.delete(socket));
    socket.on('error', () => sockets.delete(socket));

    socket.on('data', (chunk) => {
      buf = Buffer.concat([buf, chunk]);
      for (;;) {
        if (buf.length < 2) return;
        const b0 = buf[0];
        const b1 = buf[1];
        const fin = (b0 & 0x80) !== 0;
        const opcode = b0 & 0x0f;
        const masked = (b1 & 0x80) !== 0;
        let len = b1 & 0x7f;
        let off = 2;
        if (len === 126) {
          if (buf.length < 4) return;
          len = buf.readUInt16BE(2);
          off = 4;
        } else if (len === 127) {
          if (buf.length < 10) return;
          len = Number(buf.readBigUInt64BE(2));
          off = 10;
        }
        let mask = null;
        if (masked) {
          if (buf.length < off + 4) return;
          mask = buf.subarray(off, off + 4);
          off += 4;
        }
        if (buf.length < off + len) return;
        const payload = Buffer.from(buf.subarray(off, off + len));
        if (mask) {
          for (let i = 0; i < payload.length; i++) payload[i] ^= mask[i % 4];
        }
        buf = buf.subarray(off + len);
        if (!fin) continue; // 客户端消息不分片
        if (opcode === 0x1) {
          let msg;
          try { msg = JSON.parse(payload.toString('utf8')); } catch { continue; }
          received.push(msg);
          if (msg.type === 'GET_ROBOT_STATUS') {
            sendJson({ type: 'RECEIVE_ROBOT_STATUS', status });
          } else if (msg.type === 'GET_CONFIG') {
            sendJson({ type: 'RECEIVE_CONFIG', configRoot });
          }
        } else if (opcode === 0x8) {
          sendRaw(0x8, Buffer.alloc(0));
          try { socket.end(); } catch { }
          return;
        } else if (opcode === 0x9) {
          sendRaw(0xA, payload);
        }
      }
    });
  });

  return {
    received,
    async listen() {
      await listen(server, 0, '127.0.0.1');
      return server.address().port;
    },
    async close() {
      for (const s of sockets) { try { s.destroy(); } catch { } }
      await closeHttpServer(server);
    },
  };
}

const CONFIG_ROOT = {
  __type: 'custom',
  __value: {
    ShooterBasic: {
      __type: 'custom',
      __value: {
        kP: { __type: 'double', __value: 0.001 },
        kF: { __type: 'double', __value: 0.000177 },
        TARGET_RPM: { __type: 'double', __value: 3500 },
        S0_REVERSED: { __type: 'boolean', __value: false },
      },
    },
    PENG: {
      __type: 'custom',
      __value: {
        kP: { __type: 'double', __value: 0.0019 },
        RPM_INIT: { __type: 'double', __value: 3425 },
      },
    },
    __hardware__: {
      __type: 'custom',
      __value: {
        motors: { __type: 'double', __value: 1 },
      },
    },
  },
};

const ROBOT_STATUS = {
  enabled: true,
  available: true,
  activeOpMode: 'Shooter Basic',
  activeOpModeStatus: 'RUNNING',
  warningMessage: '',
  errorMessage: '',
  batteryVoltage: 12.34,
};

const DASH_HTTP_HANDLER = (req, res) => {
  if (req.url === '/dash') {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end('<html><body>mock dashboard</body></html>');
  } else {
    res.writeHead(404);
    res.end('not found');
  }
};

const FAKE_ADB_SOURCE = `import fs from 'node:fs';
const statePath = __STATE_PATH__;
const args = process.argv.slice(2);
const state = JSON.parse(fs.readFileSync(statePath, 'utf8'));
state.calls.push(args);
const save = () => fs.writeFileSync(statePath, JSON.stringify(state, null, 2));
let i = 0;
let serial = null;
if (args[0] === '-s') { serial = args[1]; i = 2; }
const cmd = args[i];
if (cmd === 'devices') {
  console.log('List of devices attached');
  for (const d of state.devices) console.log(d);
  console.log('');
  save();
  process.exit(0);
}
if (cmd === 'forward') {
  const rest = args.slice(i + 1);
  if (rest[0] === '--list') {
    for (const f of state.forwards) console.log(f.serial + ' ' + f.local + ' ' + f.remote);
    save();
    process.exit(0);
  }
  if (rest[0] === '--remove') {
    state.forwards = state.forwards.filter(f => !(f.serial === serial && f.local === rest[1]));
    save();
    process.exit(0);
  }
  if (rest.length >= 2) {
    state.forwards = state.forwards.filter(f => !(f.serial === serial && f.local === rest[0]));
    state.forwards.push({ serial, local: rest[0], remote: rest[1] });
    save();
    process.exit(0);
  }
}
if (cmd === 'connect') {
  save();
  console.log('connected to ' + args[i + 1]);
  process.exit(0);
}
if (cmd === 'disconnect') { save(); process.exit(0); }
save();
process.exit(0);
`;

const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ftc-tuner-selftest-'));

function makeFakeAdb(name, statePath, initialDevices, initialForwards) {
  const dir = path.join(tempRoot, name);
  fs.mkdirSync(dir, { recursive: true });
  const state = { devices: initialDevices, forwards: initialForwards, calls: [] };
  fs.writeFileSync(statePath, JSON.stringify(state, null, 2));
  const mjs = path.join(dir, 'fake-adb.mjs');
  const cmd = path.join(dir, 'fake-adb.cmd');
  fs.writeFileSync(mjs, FAKE_ADB_SOURCE.replace('__STATE_PATH__', JSON.stringify(statePath)));
  fs.writeFileSync(cmd, `@echo off\r\n"${NODE}" "${mjs}" %*\r\n`);
  return cmd;
}

function psArgs(extra) {
  return ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', DASH_PS, ...extra];
}

// ===========================================================================
// 测试
// ===========================================================================

await test('Node 版本 >= 22（内置 WebSocket）', async () => {
  const major = Number(process.versions.node.split('.')[0]);
  assert(major >= 22, `当前 Node ${process.versions.node}，需要 >= 22`);
});

await test('所有 tools/tuner/*.mjs 语法检查（node --check）', async () => {
  const files = fs.readdirSync(__dirname).filter((f) => f.endsWith('.mjs')).sort();
  assert(files.includes('dash.mjs'), '缺少 dash.mjs');
  assert(files.includes('_status.mjs'), '缺少 _status.mjs');
  assert(files.includes('selftest.mjs'), '缺少 selftest.mjs');
  const bad = [];
  for (const f of files) {
    const r = spawnSync(NODE, ['--check', path.join(__dirname, f)], { encoding: 'utf8' });
    if (r.status !== 0) bad.push(`${f}:\n${(r.stderr || r.stdout || '').trim()}`);
  }
  assert(bad.length === 0, `语法错误:\n${bad.join('\n')}`);
});

await test('地址解析：默认直连 ws://192.168.43.1:8000（不默认 127.0.0.1）', async () => {
  const r = resolveDashboardUrl(undefined, { env: {}, argv: [] });
  assertEq(r.url, 'ws://192.168.43.1:8000', '默认 URL');
  assertEq(r.source, 'default', '来源');
  assertEq(r.url, DEFAULT_DASH_WS_URL, '导出的默认常量');
  assert(!r.url.includes('127.0.0.1'), '默认地址不应是 127.0.0.1');
});

await test('地址解析：构造参数 / CLI / 环境变量及优先级', async () => {
  const p = (explicit, opts) => resolveDashboardUrl(explicit, opts);

  assertEq(p('ws://127.0.0.1:8000', { env: {}, argv: [] }).url, 'ws://127.0.0.1:8000');
  assertEq(p('192.168.43.1', { env: {}, argv: [] }).url, 'ws://192.168.43.1:8000');
  assertEq(p('192.168.43.1:8001', { env: {}, argv: [] }).url, 'ws://192.168.43.1:8001');
  assertEq(p({ host: '10.0.0.5', port: 9000 }, { env: {}, argv: [] }).url, 'ws://10.0.0.5:9000');
  assertEq(p({ url: 'ws://127.0.0.1:9000' }, { env: {}, argv: [] }).url, 'ws://127.0.0.1:9000');

  // CLI / env
  assertEq(p(undefined, { env: {}, argv: ['--url=ws://127.0.0.1:8000'] }).url, 'ws://127.0.0.1:8000');
  assertEq(p(undefined, { env: {}, argv: ['--url', 'ws://127.0.0.1:8000'] }).url, 'ws://127.0.0.1:8000');
  assertEq(p(undefined, { env: {}, argv: ['--host=10.0.0.6', '--port=9001'] }).url, 'ws://10.0.0.6:9001');
  assertEq(p(undefined, { env: { FTC_DASH_URL: 'ws://127.0.0.1:8000' }, argv: [] }).url, 'ws://127.0.0.1:8000');
  assertEq(p(undefined, { env: { FTC_ROBOT_IP: '10.0.0.5', FTC_DASH_WS_PORT: '8123' }, argv: [] }).url, 'ws://10.0.0.5:8123');
  assertEq(p(undefined, { env: { FTC_ROBOT_HOST: '10.0.0.9' }, argv: [] }).url, 'ws://10.0.0.9:8000');

  // 优先级：构造参数 > CLI > env > 默认
  assertEq(p('10.0.0.7', { env: { FTC_DASH_URL: 'ws://127.0.0.1:8000' }, argv: ['--url=ws://127.0.0.1:8000'] }).url, 'ws://10.0.0.7:8000');
  assertEq(p(undefined, { env: { FTC_DASH_URL: 'ws://127.0.0.1:8000' }, argv: ['--host=10.0.0.8', '--port=7777'] }).url, 'ws://10.0.0.8:7777');
  assertEq(p(undefined, { env: { FTC_ROBOT_IP: '1.2.3.4' }, argv: ['--host=10.0.0.6', '--port=9001'] }).url, 'ws://10.0.0.6:9001');

  // 旧脚本里的 --kf 等参数不被连接参数解析器干扰
  const cli = parseDashArgs(['--kf=0.000177', '--url=ws://127.0.0.1:8000', '--low=3400']);
  assertEq(JSON.stringify(cli), JSON.stringify({ url: 'ws://127.0.0.1:8000' }), 'parseDashArgs 只识别连接参数');
});

await test('地址解析：非法地址/端口报错', async () => {
  let e1 = null;
  try { resolveDashboardUrl('http://192.168.43.1:8080/dash', { env: {}, argv: [] }); } catch (e) { e1 = e; }
  assert(e1 && /ws:\/\//.test(e1.message), 'http:// 地址应报错并提示用 ws://');

  let e2 = null;
  try { resolveDashboardUrl(undefined, { env: { FTC_DASH_WS_PORT: '99999' }, argv: [] }); } catch (e) { e2 = e; }
  assert(e2 && /端口/.test(e2.message), '非法端口应报错');

  let e3 = null;
  try { resolveDashboardUrl(undefined, { env: {}, argv: ['--url'] }); } catch (e) { e3 = e; }
  assert(e3 && /需要一个值/.test(e3.message), '--url 缺值应报错');
});

await test('DashClient（mock WS）：@Config、状态、SAVE_CONFIG、心跳', async () => {
  const mock = createMockDashboard({ configRoot: CONFIG_ROOT, status: ROBOT_STATUS });
  const port = await mock.listen();
  const c = new DashClient(`ws://127.0.0.1:${port}`);
  try {
    assertEq(c.url, `ws://127.0.0.1:${port}`, 'url');
    await c.connect(2000);
    assertEq(c.source, 'parameter:url', 'source');

    const cfg = await c.getConfig(1500);
    assert(cfg && cfg.__value, '应收到 configRoot');
    const classes = c.configClasses();
    assertEq(classes.map((x) => x.name).join(','), 'PENG,ShooterBasic', '可见 @Config 类（应排除 __hardware__）');
    assertEq(classes.find((x) => x.name === 'ShooterBasic').count, 4, 'ShooterBasic 字段数');
    assertEq(c.get('ShooterBasic', 'kP'), 0.001, 'get(kP)');

    const st = await c.getStatus(1500);
    assertEq(st.activeOpMode, 'Shooter Basic', 'activeOpMode');
    assertEq(st.activeOpModeStatus, 'RUNNING', 'activeOpModeStatus');
    assertEq(st.batteryVoltage, 12.34, 'batteryVoltage');
    assertEq(c.status.activeOpModeStatus, 'RUNNING', 'c.status 缓存');

    c.set('ShooterBasic', { kP: 0.002, S0_REVERSED: true });
    assert(await waitUntil(() => mock.received.some((m) => m.type === 'SAVE_CONFIG'), 1500), '应收到 SAVE_CONFIG');
    const save = mock.received.find((m) => m.type === 'SAVE_CONFIG');
    const inner = save.configDiff.__value.ShooterBasic.__value;
    assertEq(inner.kP.__type, 'double', 'kP 类型');
    assertEq(inner.kP.__value, 0.002, 'kP 值');
    assertEq(inner.S0_REVERSED.__type, 'boolean', '布尔类型');
    assertEq(inner.S0_REVERSED.__value, true, '布尔值');

    // 心跳：继续等下一次 GET_ROBOT_STATUS（2 秒一次）
    const before = mock.received.filter((m) => m.type === 'GET_ROBOT_STATUS').length;
    const got = await waitUntil(() => mock.received.filter((m) => m.type === 'GET_ROBOT_STATUS').length > before, 3000);
    assert(got, '2 秒心跳未收到');
  } finally {
    try { c.close(); } catch { }
    await sleep(50);
    await mock.close();
  }
});

await test('DashClient：连接被拒绝时报错含目标地址和 127.0.0.1/emulator 提示', async () => {
  const deadPort = await getFreePort();
  const c = new DashClient(`ws://127.0.0.1:${deadPort}`);
  let err = null;
  try { await c.connect(1200); } catch (e) { err = e; }
  assert(err, '应连接失败');
  assert(err.message.includes(`ws://127.0.0.1:${deadPort}`), '错误应包含目标地址');
  assert(err.message.includes('emulator-5554') || err.message.includes('adb forward'), '错误应包含 127.0.0.1/emulator 排查提示');
});

await test('_status.mjs：在线时输出 OpMode/状态、电压、@Config 类', async () => {
  const mock = createMockDashboard({ configRoot: CONFIG_ROOT, status: ROBOT_STATUS });
  const port = await mock.listen();
  try {
    const r = await runProcess(NODE, [STATUS_MJS, `--url=ws://127.0.0.1:${port}`, '--timeout=3000']);
    const out = r.stdout;
    const diag = `code=${r.code}\nstdout=${out}\nstderr=${r.stderr}`;
    assertEq(r.code, 0, `退出码 (${diag})`);
    assert(out.includes(`目标 = ws://127.0.0.1:${port}`), '缺少目标行');
    assert(out.includes('OpMode = Shooter Basic / RUNNING'), '缺少 OpMode 行');
    assert(out.includes('状态 = enabled=true, available=true'), '缺少状态行');
    assert(out.includes('电压 = 12.34 V'), '缺少电压行');
    assert(out.includes('警告 = (无)'), '缺少警告行');
    assert(out.includes('@Config 类 (2):'), '缺少 @Config 类计数');
    assert(out.includes('ShooterBasic (4 项:'), '缺少 ShooterBasic');
    assert(out.includes('PENG (2 项:'), '缺少 PENG');
    assert(!out.includes('__hardware__'), '__hardware__ 不应出现在 @Config 类列表');
  } finally {
    await mock.close();
  }
});

await test('_status.mjs --json：结构化输出', async () => {
  const mock = createMockDashboard({ configRoot: CONFIG_ROOT, status: ROBOT_STATUS });
  const port = await mock.listen();
  try {
    const r = await runProcess(NODE, [STATUS_MJS, `--url=ws://127.0.0.1:${port}`, '--json', '--timeout=3000']);
    assertEq(r.code, 0, `退出码（stdout=${r.stdout} stderr=${r.stderr}）`);
    let data;
    try { data = JSON.parse(r.stdout); } catch { throw new Error(`stdout 不是合法 JSON: ${r.stdout}`); }
    assertEq(data.ok, true, 'ok');
    assertEq(data.url, `ws://127.0.0.1:${port}`, 'url');
    assertEq(data.source, 'cli:--url', 'source');
    assertEq(data.activeOpMode, 'Shooter Basic', 'activeOpMode');
    assertEq(data.activeOpModeStatus, 'RUNNING', 'activeOpModeStatus');
    assertEq(data.batteryVoltage, 12.34, 'batteryVoltage');
    assertEq(data.configClasses.map((x) => x.name).join(','), 'PENG,ShooterBasic', 'configClasses');
  } finally {
    await mock.close();
  }
});

await test('_status.mjs：机器人离线时非零退出并给出排查提示', async () => {
  const deadPort = await getFreePort();
  const r = await runProcess(NODE, [STATUS_MJS, `--url=ws://127.0.0.1:${deadPort}`, '--timeout=800']);
  const out = r.stdout + r.stderr;
  assertEq(r.code, 1, `期望退出码 1，实际 ${r.code}（out=${out}）`);
  assert(out.includes('连接失败'), '缺少连接失败信息');
  assert(out.includes(`ws://127.0.0.1:${deadPort}`), '缺少目标地址');
  assert(out.includes('排查:'), '缺少排查建议');
  assert(out.includes('emulator-5554'), '缺少 emulator 提示');
});

// ---------------------------------------------------------------------------
// PowerShell 脚本测试（仅 Windows；只使用 mock HTTP 和 fake adb）
// ---------------------------------------------------------------------------
if (!IS_WINDOWS) {
  skip('dashboard.ps1 直连/回退/报错测试', '仅在 Windows 上运行（当前平台 ' + process.platform + '）');
} else {
  await test('dashboard.ps1：直连可达时直接打开机器人 URL，不碰 adb', async () => {
    let host = null;
    let server = null;
    for (const h of ['127.0.0.2', '127.0.0.3', '127.0.0.4', '127.0.0.5']) {
      const s = http.createServer(DASH_HTTP_HANDLER);
      try {
        await listen(s, 8080, h);
        host = h;
        server = s;
        break;
      } catch {
        try { s.close(); } catch { }
      }
    }
    if (!server) {
      skip('dashboard.ps1：直连可达时直接打开机器人 URL，不碰 adb', '无法在 127.0.0.x:8080 绑定 mock HTTP');
      return;
    }
    try {
      const r = await runProcess('powershell.exe', psArgs([
        '-RobotIp', host,
        '-NoOpen',
        '-AdbPath', path.join(tempRoot, 'no-such-dir', 'adb.exe'),
        '-ProbeTimeoutSec', '1',
      ]));
      const diag = `code=${r.code}\nstdout=${r.stdout}\nstderr=${r.stderr}`;
      assertEq(r.code, 0, `退出码 (${diag})`);
      assert(r.stdout.includes(`直连可达`), '应提示直连可达');
      assert(r.stdout.includes(`http://${host}:8080/dash`), '应输出直连 URL');
      assert(r.stdout.includes(`ws://${host}:8000`), '应提示 tuner 默认直连地址');
      assert(r.stdout.includes(`-NoOpen`), '应走 -NoOpen 不启动浏览器');
      assert(!r.stdout.includes('改用 adb 转发'), '直连路径不应进入 adb 转发');
      assert(!r.stdout.includes('使用 adb:'), '直连路径不应解析/调用 adb');
    } finally {
      await closeHttpServer(server);
    }
  });

  await test('dashboard.ps1：直连失败时只给机器人建转发、排除 emulator、清理旧转发', async () => {
    const dir = path.join(tempRoot, 'adb-fallback');
    const statePath = path.join(dir, 'adb-state.json');
    const [dashPort, wsPort] = await getFreePorts(2);
    const devices = [
      'emulator-5554          device product:sdk_gphone64_x86_64 model:sdk_gphone64_x86_64 device:emu64xa transport_id:1',
      '192.0.2.1:5555         device product:controlhub model:Control Hub device:controlhub transport_id:2',
    ];
    const forwards = [
      { serial: 'emulator-5554', local: `tcp:${dashPort}`, remote: 'tcp:8080' },
      { serial: 'emulator-5554', local: `tcp:${wsPort}`, remote: 'tcp:8000' },
    ];
    fs.mkdirSync(dir, { recursive: true });
    const fakeAdb = makeFakeAdb('adb-fallback', statePath, devices, forwards);

    const server = http.createServer(DASH_HTTP_HANDLER);
    await listen(server, dashPort, '127.0.0.1');
    try {
      const r = await runProcess('powershell.exe', psArgs([
        '-RobotIp', '192.0.2.1',
        '-DashPort', String(dashPort),
        '-WsPort', String(wsPort),
        '-AdbPath', fakeAdb,
        '-WaitSec', '5',
        '-ProbeTimeoutSec', '1',
        '-NoOpen',
        '-NoAdbConnect',
      ]));
      const diag = `code=${r.code}\nstdout=${r.stdout}\nstderr=${r.stderr}`;
      assertEq(r.code, 0, `退出码 (${diag})`);
      assert(r.stdout.includes('排除模拟器设备: emulator-5554'), '应排除 emulator-5554');
      assert(r.stdout.includes('选择机器人设备: 192.0.2.1:5555'), '应选择机器人设备');
      assert(r.stdout.includes(`移除模拟器旧转发: emulator-5554 tcp:${dashPort} -> tcp:8080`), '应清理旧网页转发');
      assert(r.stdout.includes(`移除模拟器旧转发: emulator-5554 tcp:${wsPort} -> tcp:8000`), '应清理旧 WS 转发');
      assert(r.stdout.includes(`已设置转发: 192.0.2.1:5555 -> 127.0.0.1:${dashPort}(网页) / 127.0.0.1:${wsPort}(实时数据)`), '应建立机器人转发');
      assert(r.stdout.includes(`转发就绪: http://127.0.0.1:${dashPort}/dash`), '应等待本地网页就绪');
      assert(r.stdout.includes(`http://127.0.0.1:${dashPort}/dash`), '应输出本地 URL');
      assert(r.stdout.includes(`FTC_DASH_URL='ws://127.0.0.1:${wsPort}'`), '应提示 tuner 使用本地 WS');

      const after = JSON.parse(fs.readFileSync(statePath, 'utf8'));
      const robotFwds = after.forwards.filter((f) => f.serial === '192.0.2.1:5555');
      assertEq(robotFwds.length, 2, '机器人转发数量');
      assert(robotFwds.some((f) => f.local === `tcp:${dashPort}` && f.remote === 'tcp:8080'), '缺少网页转发');
      assert(robotFwds.some((f) => f.local === `tcp:${wsPort}` && f.remote === 'tcp:8000'), '缺少 WS 转发');
      assert(!after.forwards.some((f) => /emulator/.test(f.serial)), '不应保留 emulator 转发');

      const emuAdds = after.calls.filter((a) => a[0] === '-s' && a[1] === 'emulator-5554' && a[2] === 'forward' && !a.includes('--remove'));
      assertEq(emuAdds.length, 0, '不应给 emulator 建立转发');
      assert(!after.calls.some((a) => a[0] === 'connect'), '-NoAdbConnect 下不应调用 adb connect');
    } finally {
      await closeHttpServer(server);
    }
  });

  await test('dashboard.ps1：只有 emulator / 机器人不在线时清晰报错并排除模拟器', async () => {
    const dir = path.join(tempRoot, 'adb-absent');
    const statePath = path.join(dir, 'adb-state.json');
    fs.mkdirSync(dir, { recursive: true });
    const fakeAdb = makeFakeAdb('adb-absent', statePath, [
      'emulator-5554          device product:sdk_gphone64_x86_64 model:sdk_gphone64_x86_64 device:emu64xa transport_id:1',
    ], []);

    const r = await runProcess('powershell.exe', psArgs([
      '-RobotIp', '192.0.2.1',
      '-AdbPath', fakeAdb,
      '-ProbeTimeoutSec', '1',
      '-NoOpen',
      '-NoAdbConnect',
    ]));
    const out = r.stdout + r.stderr;
    assertEq(r.code, 1, `期望退出码 1，实际 ${r.code}（out=${out}）`);
    assert(out.includes('找不到可用的机器人 adb 设备'), '缺少找不到机器人的报错');
    assert(out.includes('emulator-5554'), '应列出 emulator');
    assert(out.includes('模拟器，已排除'), '应标注已排除模拟器');
    assert(out.includes('排查:'), '应给出排查建议');

    const after = JSON.parse(fs.readFileSync(statePath, 'utf8'));
    assert(!after.calls.some((a) => a[0] === '-s'), '找不到机器人时不应尝试 -s 转发');
    assertEq(after.forwards.length, 0, '找不到机器人时不应建立转发');
  });
}

// ---------------------------------------------------------------------------
// 汇总
// ---------------------------------------------------------------------------
try { fs.rmSync(tempRoot, { recursive: true, force: true }); } catch { }

console.log('');
console.log(`结果: ${passed} 通过, ${failed} 失败, ${skipped} 跳过`);
if (failed > 0) {
  console.log('失败详情:');
  for (const f of failures) console.log(`--- ${f.name} ---\n${f.detail}`);
}
process.exitCode = failed > 0 ? 1 : 0;
