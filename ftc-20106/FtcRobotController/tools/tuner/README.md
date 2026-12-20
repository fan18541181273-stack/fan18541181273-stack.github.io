# 飞轮自动调参工具（PC 端）

用 FTC Dashboard 的 WebSocket 读写 `@Config`、采集遥测、自动跑实验。
**不需要** Driver Station 参与调参（OpMode 仍由人在 DS 或 Dashboard 里 Start）。

## 网络连接（先看这里）

机器人 Dashboard 在机器人 Wi-Fi 直连时：

- 网页：`http://192.168.43.1:8080/dash`
- WebSocket：`ws://192.168.43.1:8000`

### 场景 A：电脑直连机器人 Wi-Fi（推荐，默认）

把电脑 Wi-Fi 切到机器人热点（**本工具不会自动切/断开 Wi-Fi，需要人手动切**），然后：

```powershell
powershell -ExecutionPolicy Bypass -File tools\dashboard.ps1   # 探测直连，能通就直接打开网页
cd tools\tuner
node _status.mjs                                               # 默认连 ws://192.168.43.1:8000
```

- tuner 脚本默认就连 **机器人 IP**，不再默认 `ws://127.0.0.1:8000`。
- `tools\dashboard.ps1` 会先探测 `http://192.168.43.1:8080/dash`；直连可达时**直接打开该 URL，不碰 adb 转发**（旧 emulator 转发也会被忽略）。

### 场景 B：直连不可用，改走 USB / adb 转发

再运行一次 `tools\dashboard.ps1`。它只在直连探测失败后才会走 adb，并且：

1. 从 `adb devices -l` 选择真正的机器人设备，**排除** `emulator-5554` 以及 `sdk_gphone` / `emu64` / `goldfish` / `ranchu` 等模拟器；
2. 清理占用本地 8080/8000 的旧转发（例如之前指向 `emulator-5554` 的转发）；
3. 用 `adb -s <机器人> forward tcp:8080 tcp:8080`、`tcp:8000 tcp:8000` 建立转发；
4. 等 `http://127.0.0.1:8080/dash` 就绪后打开浏览器；
5. 找不到机器人、adb 不可用或转发失败时，打印当前 adb 设备 / Wi-Fi / 直连探测结果和排查建议。

走转发时，tuner 脚本必须**显式指定本地地址**（默认仍是机器人 IP）：

```powershell
cd tools\tuner
$env:FTC_DASH_URL = 'ws://127.0.0.1:8000'
node _status.mjs
node step.mjs --url=ws://127.0.0.1:8000 --low=3400 --high=3800 --kf=0.000177 --kp=0.001
```

注意事项：

- **不要默认用 `127.0.0.1`**：旧转发可能指向 `emulator-5554`，连上去的不是机器人。用 `adb forward --list` 确认 serial 是机器人（如 `192.168.43.1:5555`），不是 `emulator-5554`。
- adb 转发是临时的：拔插 USB、重启 adb/Android Studio、机器人重启后都会丢，重跑 `tools\dashboard.ps1`。
- 无线 adb 经常 offline：脚本在未发现在线机器人、且机器人 5555 端口可达时，会先 `adb disconnect` 掉同名离线条目再 `adb connect 192.168.43.1:5555`；不想自动连接可加 `-NoAdbConnect`。无线 adb 不可用时插 USB 也可以（脚本同样会选非模拟器设备）。
- `tools\dashboard-watchdog.ps1`、`tools\restore-pid.ps1` 仍是旧的 `127.0.0.1` 转发逻辑（本次未改，超出本次范围）；如果同时在用，注意它可能把 8080/8000 又补成指向 emulator 的转发。
- 机器人 Wi-Fi SSID 以 Control Hub 屏幕为准（历史配置出现过 `20106-RC` / `FTC-NOkn`）；电脑只有一块网卡时，连机器人热点期间没有外网。

### 覆盖连接地址（优先级从高到低）

| 方式 | 写法 |
|---|---|
| 构造参数 | `new DashClient('ws://127.0.0.1:8000')`、`new DashClient({ host: '192.168.43.1', port: 8000 })`、`new DashClient({ url })` |
| 命令行 | `--url=ws://127.0.0.1:8000`、`--host=192.168.43.1`、`--port=8000`（也可写成 `--url <值>`） |
| 环境变量 | `FTC_DASH_URL`、`FTC_ROBOT_IP`（别名 `FTC_ROBOT_HOST`）、`FTC_DASH_WS_PORT` |
| 默认 | `ws://192.168.43.1:8000`（电脑直连机器人 Wi-Fi） |

- `--url` / `FTC_DASH_URL` 必须是 `ws://` 或 `wss://`；`http://.../dash` 只给浏览器用。URL 没写端口时按 Dashboard 默认 8000 处理。
- 同一优先级同时给了 `--url` 和 `--host` 时 URL 优先；更高优先级的 host 会覆盖更低优先级的 URL（例如 `--host=` 覆盖环境变量 `FTC_DASH_URL`）。
- 其它 tuner 参数（`--kf`、`--low`、`--combos` 等）保持原样，连接参数由 `dash.mjs` 统一解析，不影响各脚本自己的参数。

## 文件

| 文件 | 作用 |
|---|---|
| `dash.mjs` | Dashboard 客户端库：地址解析（默认机器人直连）、连接/心跳（服务器 5 秒无消息会断开）、`getStatus()`、读写 `@Config`、列可见 `@Config` 类、订阅遥测 |
| `_status.mjs` | 连接自检：输出目标地址、OpMode/状态、电池电压、警告/错误、可见的 `@Config` 类；支持 `--json`、`--url/--host/--port`、`--timeout` |
| `selftest.mjs` | 离线自测：mock Dashboard WS / mock HTTP / fake adb，覆盖地址解析、`@Config`/状态、`_status.mjs` 端到端、`dashboard.ps1` 直连与 adb 回退；**不连机器人、不切 Wi-Fi、不调用真实 adb** |
| `step.mjs` | 单次阶跃实验：设定增益 → 稳速 → 上/下台阶 → 算上升时间/超调/稳定时间/稳态误差 |
| `map.mjs` | 静态标定：多个目标转速 → 稳态 RPM 与功率 → 最小二乘拟合 `duty = a + rpm/K` |
| `sweep2.mjs` | 组合扫描：按 `combos.json` 依次跑 kP/kD/α 组合并排名 |

## 需要 node

Node ≥ 22（自带 WebSocket）。本机路径：
`node`

## 用法

```powershell
cd tools\tuner
node _status.mjs                                  # 连接自检（默认直连机器人）
node _status.mjs --url=ws://127.0.0.1:8000        # 走 adb 转发
node _status.mjs --json                           # 机器可读输出
node map.mjs --kf=0.000177                        # 静态标定 + 拟合
node step.mjs --low=3400 --high=3800 --kf=0.000177 --kp=0.001 --kd=0 --alpha=0.4 --tag=test
node sweep2.mjs --kf=0.000177 --low=3400 --high=3800 --combos=combos.json
node selftest.mjs                                 # 离线自测（不需要机器人）
```

CSV 存在 `_probe/steps/`（相对运行时目录）。

`_status.mjs` 输出示例（机器人在线时）：

```
目标 = ws://192.168.43.1:8000（默认：直连机器人 Wi-Fi）
OpMode = Shooter Basic / RUNNING
状态 = enabled=true, available=true
电压 = 12.34 V
警告 = (无)
错误 = (无)
@Config 类 (2):
  - PENG (30 项: ...)
  - ShooterBasic (16 项: ...)
```

- `batteryVoltage` 为 `-1`（未加载硬件/OpMode 管理器不可用）时显示“不可用”，不是 0 V。
- `__hardware__` 类目不列为 `@Config` 类。
- 连接失败/超时/没收到状态或配置时会非零退出，并打印排查步骤。

## 已知坑

- 服务器 **5 秒收不到消息就断开**；`dash.mjs` 每 2 秒发一次 `GET_ROBOT_STATUS` 续命。
- 服务端只认 `SAVE_CONFIG`；发 `UPDATE_CONFIG` 会让服务器抛 NPE 并掐断连接。
- 参数是 RAM 级写入，RC 重启或重新部署后回到代码默认值。
- 同一时间只建议一个客户端在跑实验（浏览器页面开着不影响，但别同时改参数）。
- `tools\dashboard.ps1` 只在直连不可达时才清理旧转发/建 adb 转发；直连可达时完全不碰 adb。
- 机器人离线时无法验证在线数据（OpMode/电压/`@Config` 列表）；离线逻辑用 `node selftest.mjs` 覆盖。机器人上线后建议先跑 `node _status.mjs` 确认真实状态和可见 `@Config` 类。
