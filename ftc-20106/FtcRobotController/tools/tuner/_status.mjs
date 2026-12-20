// 连接自检：输出 OpMode/状态、电池电压、可见的 @Config 类
//
// 默认直连机器人 Wi-Fi：ws://192.168.43.1:8000
// 走 USB / adb 转发时显式指定本地地址（先运行 tools\dashboard.ps1）：
//   node _status.mjs --url=ws://127.0.0.1:8000
//   $env:FTC_DASH_URL='ws://127.0.0.1:8000'; node _status.mjs
//
// 用法：
//   node _status.mjs
//   node _status.mjs --host=192.168.43.1 --port=8000
//   node _status.mjs --json
//   node _status.mjs --help
import { DashClient } from './dash.mjs';

const HELP = `连接自检：输出 OpMode/状态、电池电压、可见的 @Config 类。

用法:
  node _status.mjs [选项]

连接地址（优先级从高到低）:
  构造参数 > 命令行 --url/--host/--port > 环境变量 FTC_DASH_URL / FTC_ROBOT_IP / FTC_ROBOT_HOST / FTC_DASH_WS_PORT > 默认 ws://192.168.43.1:8000

选项:
  --url=ws://host:port   完整 WebSocket 地址
  --host=<ip>            机器人 IP / 主机名（默认 192.168.43.1）
  --port=<port>          WebSocket 端口（默认 8000）
  --timeout=<ms>         连接超时，默认 4000
  --json                 输出 JSON（便于脚本处理）
  --help, -h             显示帮助

示例:
  node _status.mjs                              # 默认直连机器人 Wi-Fi
  node _status.mjs --url=ws://127.0.0.1:8000    # USB / adb 转发
  $env:FTC_DASH_URL='ws://127.0.0.1:8000'; node _status.mjs
`;

function parseArgs(argv) {
  const opts = { json: false, help: false, timeout: 4000 };
  for (let i = 0; i < argv.length; i++) {
    const a = String(argv[i]);
    if (a === '--json') opts.json = true;
    else if (a === '--help' || a === '-h') opts.help = true;
    else if (a === '--timeout' || a.startsWith('--timeout=')) {
      const raw = a === '--timeout' ? argv[++i] : a.slice('--timeout='.length);
      const n = Number(raw);
      if (!Number.isFinite(n) || n < 500) {
        console.error('!! --timeout 需要 >= 500 的毫秒数，例如 --timeout=4000');
        process.exit(2);
      }
      opts.timeout = Math.round(n);
    }
  }
  return opts;
}

function targetNote(client) {
  if (client.source === 'default') return '（默认：直连机器人 Wi-Fi）';
  if (client.source.startsWith('cli:')) return `（命令行 ${client.source.slice(4)}）`;
  if (client.source.startsWith('env:')) return `（环境变量 ${client.source.slice(4)}）`;
  return `（${client.source}）`;
}

function describeOpMode(st) {
  if (!st) return '(未收到 RECEIVE_ROBOT_STATUS)';
  const name = st.activeOpMode || '(无)';
  const state = st.activeOpModeStatus || '(未知)';
  return `${name} / ${state}`;
}

function describeFlags(st) {
  if (!st) return 'N/A';
  return `enabled=${st.enabled ?? '?'}, available=${st.available ?? '?'}`;
}

function describeBattery(st) {
  if (!st) return '不可用（未收到状态）';
  const v = Number(st.batteryVoltage);
  if (!Number.isFinite(v) || v < 0) {
    return `不可用（status.batteryVoltage=${st.batteryVoltage ?? 'N/A'}；OpMode 未加载硬件或 Dashboard 未接到事件循环）`;
  }
  return `${v.toFixed(2)} V`;
}

function textOrNone(s) {
  if (s === undefined || s === null || String(s).trim() === '') return '(无)';
  return String(s).trim();
}

function printHints(client) {
  console.error('');
  console.error('排查:');
  console.error('  1) 电脑是否已连机器人 Wi-Fi？机器人 Dashboard 网页: http://192.168.43.1:8080/dash（本脚本不会切换 Wi-Fi）');
  console.error('  2) 机器人 RC 应用是否在运行、Dashboard 是否已启用？刚重启要等十几秒。');
  console.error('  3) 走 USB/adb 转发？先运行 tools\\dashboard.ps1，再执行 node _status.mjs --url=ws://127.0.0.1:8000（或设 FTC_DASH_URL）。');
  console.error('  4) 看 adb forward --list：127.0.0.1 的转发必须指向机器人，不能是 emulator-5554。');
  if (client && client.source === 'default') {
    console.error('  当前用默认地址 ws://192.168.43.1:8000；也可显式指定 --host / --port。');
  }
}

const opts = parseArgs(process.argv.slice(2));
if (opts.help) {
  console.log(HELP);
  process.exit(0);
}

let client;
try {
  client = new DashClient();
} catch (e) {
  console.error(`!! 连接地址参数错误: ${e.message}`);
  process.exit(2);
}

if (!opts.json) console.log(`目标 = ${client.url}${targetNote(client)}`);

let statusError = null;
let configError = null;
let connectError = null;
let status = null;

try {
  await client.connect(opts.timeout);
  const statusTimeout = Math.max(1000, Math.min(3000, opts.timeout));
  try {
    status = await client.getStatus(statusTimeout);
  } catch (e) {
    statusError = e;
  }
  try {
    await client.getConfig(2000);
  } catch (e) {
    configError = e;
  }
} catch (e) {
  connectError = e;
}

// 心跳可能已顺带带回状态；getStatus 超时也再兜底看一次缓存
if (!status && client.status) status = client.status;

const configClasses = client.configClasses();
const result = {
  ok: Boolean(!connectError && status && client.config),
  url: client.url,
  source: client.source,
  activeOpMode: status ? (status.activeOpMode ?? null) : null,
  activeOpModeStatus: status ? (status.activeOpModeStatus ?? null) : null,
  batteryVoltage: status ? (status.batteryVoltage ?? null) : null,
  status,
  configClasses,
  error: connectError ? connectError.message : null,
  statusError: statusError ? statusError.message : null,
  configError: configError ? configError.message : null,
};

let exitCode = 0;

if (opts.json) {
  exitCode = result.ok ? 0 : 1;
  console.log(JSON.stringify(result, null, 2));
} else if (connectError) {
  console.error(`!! 连接失败: ${connectError.message}`);
  printHints(client);
  exitCode = 1;
} else {
  console.log(`OpMode = ${describeOpMode(status)}`);
  console.log(`状态 = ${describeFlags(status)}`);
  console.log(`电压 = ${describeBattery(status)}`);
  console.log(`警告 = ${textOrNone(status?.warningMessage)}`);
  console.log(`错误 = ${textOrNone(status?.errorMessage)}`);

  if (!status) {
    console.error(`!! 已连上 WebSocket，但没收到机器人状态: ${statusError ? statusError.message : '超时'}`);
    exitCode = 1;
  }

  if (configClasses.length) {
    console.log(`@Config 类 (${configClasses.length}):`);
    for (const cls of configClasses) {
      if (cls.count === 0) {
        console.log(`  - ${cls.name} (0 项)`);
      } else {
        const preview = cls.fields.slice(0, 8).join(', ');
        const more = cls.count > 8 ? ' …' : '';
        console.log(`  - ${cls.name} (${cls.count} 项: ${preview}${more})`);
      }
    }
  } else {
    console.log('@Config 类 (0): (未收到可见的 @Config 类；确认 OpMode 已加载且类带 @Config)');
  }

  if (!client.config) {
    console.error(`!! 没收到配置树: ${configError ? configError.message : '超时'}`);
    exitCode = 1;
  }
}

try { client.close(); } catch { }
process.exitCode = exitCode;
// WebSocket 关闭握手可能拖住进程；正常会很快退出，兜底 500ms 后强制退出
const forceExit = setTimeout(() => process.exit(exitCode), 500);
forceExit.unref();
