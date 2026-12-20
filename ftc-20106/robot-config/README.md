# 机器人配置（Driver Station）

这里的 XML 不是“备份文件”，而是本队当前硬件在 Driver Station 中的配置快照。

| 文件 | 说明 |
|---|---|
| [20106-biobuzz-DS-config.xml](20106-biobuzz-DS-config.xml) | **当前配置**，对应机器人上的 `/sdcard/FIRST/20106biobuzz.xml`（2026-12-15 之后生效） |
| [20106-biobuzz-DS-config-before-gimbalPot.xml](20106-biobuzz-DS-config-before-gimbalPot.xml) | 加入 `gimbalPot` 之前的备份；**缺少 Analog 0 的 `gimbalPot`**，不要当作当前配置使用 |

## 配置里的名字必须和代码一致

| 代码里的名字 | 配置中的设备 |
|---|---|
| `lf` `lb` `rf` `rb` | Control Hub 电机 0–3 |
| `shooter1` `shooter2` | Expansion Hub 2 电机 0 / 1 |
| `transit` / `intake` | Expansion Hub 2 电机 2 / 3 |
| `blocker` | Expansion Hub 2 舵机 0 |
| `t1` `t2` | Servo Hub 3 舵机 2 / 3 |
| `c1` `c2` | Servo Hub 3 舵机 0 / 1 |
| `led` | Control Hub 舵机 5 |
| `0` `1` `2` `3` | Control Hub 数字口 0–3（球传感器） |
| `imu` | Control Hub 内置 IMU |
| `od` | Control Hub I2C 2 的 Pinpoint |
| `gimbalPot` | Control Hub Analog 0（云台电位器） |

## 注意

- 代码里只接了 `shooter1` 的编码器；`shooter2` 编码器在硬件上未接，配置里仍保留电机。
- 两个飞轮电机需要**反相驱动**；如果重新配置后方向不对，先检查这一点。
- 在 Driver Station 重新保存配置时，确认 `gimbalPot` 和 `led` 没有被覆盖掉；丢掉 `gimbalPot` 会使回旋保护不可靠。
- 不要在公开仓库里放实际 Wi-Fi 密码、Control Hub 登录凭据或设备序列号；这里只保留设备名与端口。
