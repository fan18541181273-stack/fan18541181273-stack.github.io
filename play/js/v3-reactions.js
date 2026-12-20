/*!
 * v3-reactions.js — 《科举模拟》V3「灯下铸卷」文思泉涌 · 书写程度反应条（方案 A）
 * ============================================================================
 * Owner: reaction-engineer（task-44）· 版本 1.0.0 · 2026-12-19
 * 契约：design/12-v3-implementation-plan.md §2.4；参数：research/09 方案 A、balance §0.2/§3。
 * 样式：site/src/v3/css/reaction.css（class 前缀 `kj3r-`；本文件只操作 DOM，不依赖 UI 模块）。
 * 加载：index.html 中 classic script；Node 可 require 纯逻辑部分（bandFor / judge / geometry 等）。
 *
 * ── 快速契约（UI / engine 请以此为准）────────────────────────────────────────
 *
 * window.KJ3Reactions.run(spec, opts?) -> Promise<Result>
 *   opts: { mount?: HTMLElement, onStart?, onResult?, onPause?, onResume?, onCancel?, onAttempt?, feedbackMs? }
 *   - mount：可选。传入时覆盖层挂到该节点内（全屏 fixed、z-index 1200）；不传则挂 document.body。
 *     请确保 mount 及其祖先无 display:none / transform / filter / contain。
 *   - 正常流程（含暂停、切后台、失手、超时、辅助/自动/跳过、cancel）**必定 resolve、不 reject**；
 *     仅无可恢复的环境错误（如 Node 无 DOM 却跑 timing 模式）才 reject。
 *   - 调用方需在调用前锁定背景（inert / pointer-events:none）；结束后本模块还原焦点。
 *   - 覆盖层根：`.kj3r`，含 `data-kj3r-root`、`data-phase="ready|sweep|paused|feedback|steady|summary"`、
 *     `data-band`、`data-live-band`、`data-mode`、`data-lang`、`data-reduced`、`data-colorblind`、
 *     `data-t0`（sweep 起始 performance.now 时间戳，供 QA）、`data-t`、`data-sweep`。
 *
 * spec（除注明外均可省略）:
 *   tier:'casual'|'standard'|'expert'   // 仅元数据/记录，不改变判定（难度由 session/paperTier/posture 决定）
 *   session:1|2|3                       // S1/S2/S3 → 单程 T 1500/1300/1150ms（接受 'S2' 等字符串）
 *   paperTier:0..30                     // 卷阶；≥8 再 −100ms，≥16 再 −100ms（下限 850ms）
 *   posture:'gong'|'xing'|'dianshi'     // dianshi = 殿试「搏」→ T=1000ms（固定，不叠卷阶加速）；gong/xing 同参数
 *   mode:'window'|'stroke'|'dianshi'    // 'dianshi' 等价 posture:'dianshi'（engine 的 getReactionSpec 直接可用）
 *   assist?:boolean                     // 显式 true=稳写（固定得中 ×1.5）；false=本局强制关闭辅助（含放大/减速）；
 *                                       //   缺省=读 settings.assist
 *   auto?:boolean|'skip'|'steady'       // 自动落笔：不等待输入，固定得中 ×1.5（band:'good', r:1.5）；
 *                                       //   auto:'skip' 等价 skip:true
 *   skip?:boolean                       // 跳过本笔：固定偏锋 ×1.0（不罚不奖）；优先于 auto/assist
 *   assistAllowed?:boolean              // false → 忽略 settings 里的稳写/放大/减速（显式 spec 仍有效）
 *   autoAllowed?:boolean                // false → 忽略 spec.auto
 *   reducedMotion?:boolean              // 覆盖 settings/系统 prefers-reduced-motion
 *   reduceMotion?:boolean               // 别名（engine getReactionSpec 使用）
 *   colorblind?:boolean                 // 色盲友好高对比色板/纹样
 *   lang:'zh'|'en'                      // 默认 settings.lang / 'zh'
 *   calibrationMs?:number               // 非 0 时覆盖 settings.calibrationMs（engine 传 0 不会覆盖用户校准）
 *   practice?:boolean                   // 标记练习（结果 practice:true）；run 仍只跑 1 次；多次用 practice()
 *   practiceCount?:number               // practice() 用：次数，默认 3；0/'∞' 表示练到用户结束
 *   strokeIndex?:number                 // 窗口第几笔（1 起，默认 1）
 *   windowStrokes?:number               // 窗口总笔数（默认 3；dianshi 默认 1）
 *   rSum?:number                        // 本卷此前已累计的 Σ(r_eff−1)（engine 传入，整卷累加）
 *   rws?:number                         // 本笔前当前 R_ws（可选；缺省由 rSum 推）
 *   rwsParams?:{factor,cap,floor,capAdd} // 默认 tuned：{factor:0.25, cap:1.75, floor:0.6, capAdd:0}
 *   combo?:false|true|{eligible:boolean, bonus?:0.25, cap?:3.0} // 连笔就绪信息（仅展示/预览；engine 负责实际叠加）
 *   ticket?:string|{tier:'bai'|'ping'|'jia'|'shen', name?, upgrade?, upgradeAllowed?} // 本笔朱批签预览（可选）
 *   upgradeAllowed?:boolean             // 本窗神来升签是否还可用（engine 判断；默认 true）
 *   allowPerfectUpgrade?:boolean        // 别名
 *   label?:string                       // 顶部标题覆盖（默认「文思泉涌」/「殿试 · 搏」/「文思练习」）
 *   sound?:boolean                      // 覆盖 settings.sound
 *
 * Result（Promise 值；关键字段在前）:
 *   band:'perfect'|'great'|'good'|'fair'|'miss'  // 神来/妙笔/得中/偏锋/失手。**偏锋= 'fair'**（plan §2.3 契约；
 *                                                //   research 的 'edge' 作为别名：另附 bandKey:'edge'）
 *   r:2.5|2.0|1.5|1.0|0.6                      // 书写档位原始倍率（**不含连笔 +0.25、不含端砚 +0.3**；engine 自行叠加）
 *   d:number                                    // 距中心占整条宽度比例（0..0.5，含辅助/校准后的判定距离；timeout=0.5）
 *   ms:number|null                              // 有符号误差 ms（+偏晚 / −偏早，已减校准）；timeout/steady/auto/skip/cancel 时 null
 *   assist:boolean                              // 本次是否使用辅助/自动/跳过/放大/减速（供排行榜/统计标记）
 *   —— 以下为附加信息（可忽略）——
 *   bandKey:'perfect'|'great'|'good'|'edge'|'miss' // research 命名（偏锋='edge'）
 *   dPct, early, timeout, cancelled, practice, steady, auto, skip, source
 *   rawMs:number|null, calibMs:number, pressElapsedMs:number|null, round:1|2|null
 *   T, oneWayMs, sweepMs, winScale, timeScale, halfWidths{perfect,great,good,fair}, halfMs{...}
 *   nearMiss:null|{band,r,diffMs}               // 差 ≤10ms 到上一档（不改变结果）
 *   combo:{eligible,bonus,cap,applied,rEffective,hit} // 预览：命中且 eligible → rEffective=r+bonus（cap 3.0）
 *   rws:null|{rSumBefore,rSumAfter,rwsBefore,rwsAfter,factor,cap,floor,capped,floored,rEffective}
 *   ticket:null|{tier,name,upgradeTo,upgradeApplied,upgradedName}
 *   upgrade:{allowed,eligible,applied,from,to}
 *   dianshiD:null|number                        // 殿试读卷 d：神来 10 / 妙笔 8 / 得中 6 / 偏锋 3 / 失手 0（稳写/自动=6）
 *   bandCount? etc. 不保证；请只依赖上面列出的字段。
 *
 * 判定几何（方案 A；无随机变速/假动作/漂移中心）:
 *   - 指针单程 T；走 1 个往返 = 2T（墨心经过 2 次：t0+T/2、t0+3T/2）；2T 内未按 = 失手。
 *   - 位置 p(t) = 0→1→0 三角波，仅由墙钟时间计算（不累积 dt）；帧率无关。
 *   - 判定只用输入事件时间戳：elapsed = pickEventTime(ev.timeStamp) − t0；e = elapsed − 最近墨心；
 *     e_adj = e − calibrationMs；d = |e_adj| / T；按 d 落档。
 *   - 半宽（占整条）：神来 1.2% / 妙笔 2.8% / 得中 5.0% / 偏锋 12.5%（含则 ≤，精确边界归高档）。
 *   - 起手 0.4s（预备）内所有输入忽略且不锁定；首按锁定；忽略 repeat/连按/多指/其他键。
 *   - 暂停：Esc 切换；window blur / visibilitychange hidden 自动暂停；恢复从起手重来（不判负）。
 *   - 校准方向：正补偿 = 玩家常按晚（e_adj = e − calibrationMs）。实时档位预览按指针视觉位置（raw），
 *     判定与结果 ms/d 用补偿后 e_adj；校准≠0 时结果卡注明校准值，rawMs 另附。
 *   - 辅助：稳写=固定得中 ×1.5（不判时机、无连笔）；放大窗（半宽 ×1.35）/减速（T ×1.20）可叠，
 *     总时间窗几何均分 clamp ≤1.4×；触发任一辅助 → assist:true。
 *   - 失手：band:'miss', r:0.6，不破卷（由 engine 处理）；不升签、不连笔。
 *
 * 其它 API:
 *   practice(spec, opts?) -> Promise<PracticeResult>  // 多次循环（不计成绩、可重试）；resolve 为最后一次结果 +
 *                                                     //   {practice:true, attempts:[Result], stats:{count,bands,hitRate,
 *                                                     //    perfectRate,biasMs,meanAbsMs,medianAbsMs,p50AbsMs,p90AbsMs,
 *                                                     //    sdSignedMs,suggestedCalibMs}}
 *   bandFor(d, opts?) -> {band, r}                    // 纯函数；d=距中心占整条宽比例；opts.windowScale 可放大半宽
 *   judge(spec, elapsedMs|null) -> Result             // 纯判定（不碰 DOM；用当前 settings 的校准/辅助窗；不触发稳写）
 *   geometry(spec, opts?) -> {T, sweepMs, prerollMs, halfWidths, halfMs, bands, ...} // 供 UI 展示“神来 ≤±18ms”
 *   positionAt(elapsedMs, T) -> 0..1                  // 三角波位置
 *   pickEventTime(timeStamp, nowMs) -> number         // 事件时间戳合法性校验（不同量纲/0 → 回退 now）
 *   liveAt(spec, elapsedMs) -> {p, d, band, r, ms}    // 当前指针位置的实时预览（raw，不含校准）
 *   calibrate(ms?) / getSettings() / setSettings(patch) / resetSettings()
 *   estimateCalibration(samples, baseCalib?) -> number // 中位数偏差 → 5ms 步进、±100 clamp；baseCalib 为当前校准
 *   summarizeErrors(samples|results, currentCalib?) -> stats
 *   cancel() / isActive()                             // 取消当前会话（resolve cancelled:true + band miss，调用方丢弃）
 *   mountDemo(el) -> {destroy}                        // 开发/试玩面板（review/v3-reaction-demo.html）
 *
 * settings（localStorage key `keju.v3.reactions`；Node 下仅内存）:
 *   { assist:false, wideWindow:false, slowPointer:false, reducedMotion:null, colorblind:false,
 *     calibrationMs:0, sound:true, haptic:false, lang:'zh', showSkip:false }
 *   reducedMotion: null=跟随系统 prefers-reduced-motion; true/false=强制。
 *
 * 音频：若 window.KJ3Audio 存在，调用 `sfx(name)`（无则 `play(name)`），name ∈
 *   'reaction-start' | 'reaction-perfect' | 'reaction-great' | 'reaction-good' | 'reaction-fair' |
 *   'reaction-miss' | 'reaction-steady' | 'reaction-skip' | 'reaction-pause' | 'reaction-resume'。
 *   静音（settings.sound=false 或 spec.sound=false）时不发声；KJ3Audio 缺失/无方法时用内置极轻 WebAudio 合成兜底。
 *   静音可玩；所有音频信息均有视觉/文字/读屏替代。
 *
 * 无障碍：覆盖层 role=dialog aria-modal；条本体 aria-hidden；aria-live="assertive" 播报
 *   入口/预备/暂停/结果/失手/练习总结；真实按钮（落笔/暂停/继续/跳过/再试一次/结束）；Tab 圈定；
 *   色盲：位置 + 形状 + 文字 + 亮度/纹样四重编码；reduced-motion：保留指针运动与墨心收束，去震屏/闪光/拖尾/粒子。
 *
 * 可调常量：见 LIMITS（PREROLL_MS / MIN_ONE_WAY_MS / ROUND_TRIPS / TIER_THRESHOLDS / AID / …）。
 * 殿试「搏」固定 T=1000ms（不叠卷阶加速）；下限 850ms 为防御下限（applyPaperTier 覆盖，当前场次组合最低 950ms）。
 * ============================================================================
 */
(function (global, factory) {
  'use strict';
  var api = factory(global);
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global && typeof global === 'object') {
    try { global.KJ3Reactions = api; } catch (e) { /* ignore */ }
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this), function (global) {
  'use strict';

  var VERSION = '1.0.0';

  // ────────────────────────────────────────────────────────────────────────────
  // 1. 常量与档位定义
  // ────────────────────────────────────────────────────────────────────────────
  var BAND_ORDER = ['perfect', 'great', 'good', 'fair', 'miss'];
  var HALF_WIDTHS = { perfect: 0.012, great: 0.028, good: 0.050, fair: 0.125 }; // 占整条宽比例（半宽）
  var MULT = { perfect: 2.5, great: 2.0, good: 1.5, fair: 1.0, miss: 0.6 };
  var CONTRIB = { perfect: 0.75, great: 0.50, good: 0.25, fair: 0, miss: -0.20 };
  var BANDS = {
    perfect: { key: 'perfect', r: 2.5, halfWidth: 0.012, zh: '神来', en: 'Perfect', subZh: '完美', subEn: 'Perfect', shape: 'diamond', tone: 'gold' },
    great: { key: 'great', r: 2.0, halfWidth: 0.028, zh: '妙笔', en: 'Great', subZh: '上佳', subEn: 'Great', shape: 'ring', tone: 'goldred' },
    good: { key: 'good', r: 1.5, halfWidth: 0.050, zh: '得中', en: 'Good', subZh: '良好', subEn: 'Good', shape: 'band', tone: 'warm' },
    fair: { key: 'fair', r: 1.0, halfWidth: 0.125, zh: '偏锋', en: 'Edge', subZh: '寻常', subEn: 'Edge', shape: 'hatch', tone: 'ash' },
    miss: { key: 'miss', r: 0.6, halfWidth: null, zh: '失手', en: 'Miss', subZh: '失准', subEn: 'Miss', shape: 'blot', tone: 'cold' }
  };

  var SESSION_ONE_WAY_MS = { 1: 1500, 2: 1300, 3: 1150 };
  var DIANSHI_ONE_WAY_MS = 1000;
  var PREROLL_MS = 400;            // 起手预备（忽略输入，不锁定、不判负）
  var ROUND_TRIPS = 1;             // 往返次数；sweep = 2*ROUND_TRIPS*T；中心经过 PASSES 次
  var PASSES = 2 * ROUND_TRIPS;    // 2 次经过墨心（t0+T/2、t0+3T/2）
  var MIN_ONE_WAY_MS = 850;        // 防御下限（当前组合最低 950ms；applyPaperTier 可测）
  var TIER_THRESHOLDS = [8, 16];
  var TIER_STEP_MS = 100;
  var DIANSHI_D = { perfect: 9, great: 7, good: 5, fair: 2, miss: 0 }; // tuned 殿试搏
  var NEAR_MISS_MS = 10;
  var CALIB_LIMIT_MS = 100;
  var AID = { windowScale: 1.35, timeScale: 1.20, totalCap: 1.40 };
  var DEFAULT_RWS = { factor: 0.25, cap: 1.75, floor: 0.6, capAdd: 0 };
  var EPS = 1e-9;
  var STORAGE_KEY = 'keju.v3.reactions';
  var FEEDBACK = {
    base: 640, perfect: 760, miss: 660,
    reducedBase: 380, reducedPerfect: 440, reducedMiss: 400,
    steady: 520, steadyReduced: 320,
    skip: 440, skipReduced: 300
  };
  var TICKET_TIERS = ['bai', 'ping', 'jia', 'shen', 'break'];
  var TICKET_NAMES = {
    bai: { zh: '败笔', en: 'Stained' },
    ping: { zh: '平笔', en: 'Plain' },
    jia: { zh: '佳笔', en: 'Fine' },
    shen: { zh: '神来之笔', en: 'Inspired' },
    break: { zh: '破卷', en: 'Ruined' }
  };
  var UPGRADE_MAP = { bai: 'ping', ping: 'jia', jia: 'shen', shen: 'shen' };
  var TICKET_ALIAS = {
    bai: 'bai', '败': 'bai', '败笔': 'bai', stained: 'bai', setback: 'bai', bad: 'bai',
    ping: 'ping', '平': 'ping', '平笔': 'ping', plain: 'ping', hold: 'ping', normal: 'ping',
    jia: 'jia', '佳': 'jia', '佳笔': 'jia', fine: 'jia', good: 'jia', success: 'jia',
    shen: 'shen', '神': 'shen', '神来': 'shen', '神来之笔': 'shen', inspired: 'shen', god: 'shen', great: 'shen', divine: 'shen',
    break: 'break', '破': 'break', '破卷': 'break', ruin: 'break', ruined: 'break', breakage: 'break'
  };

  var LIMITS = {
    prerollMs: PREROLL_MS,
    roundTrips: ROUND_TRIPS,
    passes: PASSES,
    minOneWayMs: MIN_ONE_WAY_MS,
    sessionOneWayMs: SESSION_ONE_WAY_MS,
    dianshiOneWayMs: DIANSHI_ONE_WAY_MS,
    tierThresholds: TIER_THRESHOLDS,
    tierStepMs: TIER_STEP_MS,
    halfWidths: HALF_WIDTHS,
    mult: MULT,
    contrib: CONTRIB,
    dianshiD: DIANSHI_D,
    nearMissMs: NEAR_MISS_MS,
    calibLimitMs: CALIB_LIMIT_MS,
    aid: AID,
    defaultRws: DEFAULT_RWS,
    feedback: FEEDBACK
  };

  // ────────────────────────────────────────────────────────────────────────────
  // 2. 文案（zh / en）
  // ────────────────────────────────────────────────────────────────────────────
  var STRINGS = {
    zh: {
      eyebrow: '灯下铸卷 · 书写程度',
      surge: '文思泉涌',
      dianshiEyebrow: '殿试读卷',
      dianshiTitle: '殿试 · 搏',
      dianshiHint: '读卷 d：神来 10 · 妙笔 8 · 得中 6 · 偏锋 3 · 失手 0',
      dianshiAssistHint: '辅助：得中 → d 5',
      practiceEyebrow: '练习 · 不计成绩',
      practiceTitle: '文思练习',
      strokeOf: function (i, n) { return ' · 第 ' + i + ' / ' + n + ' 笔'; },
      attemptOf: function (i, n) { return n ? ' · 第 ' + i + ' / ' + n + ' 次' : ' · 第 ' + i + ' 次'; },
      instruction: '笔锋到墨心时按 空格 / 点击',
      instructionTouch: '墨心亮时点按',
      readyInstr: '预备… 笔锋将起',
      press: '落笔',
      pressKbd: '空格',
      pressAria: '落笔（空格 / Enter / 点击）',
      pause: '暂停',
      pauseAria: '暂停（Esc）',
      skip: '跳过 ×1.0',
      skipAria: '跳过本笔，按偏锋 ×1.0 结算',
      resume: '继续落笔',
      resumeAria: '继续落笔（Esc 或点击）',
      ticketPrefix: '朱批签',
      ticketUpgrade: function (to) { return '神来 → 升为 ' + to; },
      ticketTop: '神来之笔已是顶档',
      ticketUsed: '本窗升签已用',
      ticketHint: '神来 → 本笔签升一档',
      ticketUsedShort: '本窗升签已用',
      comboReady: '连笔就绪 · 命中 r+0.25',
      comboTag: '连笔就绪 · 命中 +0.25',
      calibTag: function (v) { return '校准 ' + (v > 0 ? '+' : '') + v + 'ms'; },
      rwsShort: '文思倍率',
      rwsCurrent: function (v) { return '文思倍率 当前 ' + v + ' · 整卷只乘一次'; },
      rwsPreview: function (before, after, cond, note) { return '文思倍率 ' + before + ' → ' + after + '（若' + cond + '；整卷只乘一次' + (note || '') + '）'; },
      rwsFinal: function (before, after, note) { return '文思倍率 ' + before + ' → ' + after + ' · 整卷只乘一次' + (note || ''); },
      rwsCap: ' · 已封顶',
      rwsFloor: ' · 已触底',
      rwsNone: '整卷文思倍率只乘一次',
      hint: 'Esc 暂停 · 失手不破卷 · 越近墨心倍率越高',
      pausedTitle: '已暂停',
      pausedSub: '按 Esc 或点击继续（将从预备重来，不判负）',
      pausedSubShort: '按 Esc 或点击继续（将从预备重来）',
      early: '偏早',
      late: '偏晚',
      centerHit: '正中墨心',
      noPress: '未落笔（超时）',
      pressedErr: function (dir, ms, pct) { return dir + ' ' + ms + 'ms · 距中心 ' + pct + '%'; },
      centerErr: function (pct) { return '正中墨心 · 距中心 ' + pct + '%'; },
      calibNote: function (v, rawDir, rawMs) { return '校准 ' + (v > 0 ? '+' : '') + v + 'ms 已补偿（原始' + rawDir + ' ' + rawMs + 'ms）'; },
      explain: function (pct, name, r, zone, hwPct, hwMs) { return '距中心 ' + pct + '% → ' + name + ' ×' + r + '（' + zone + '区 ≤' + hwPct + ' · ±' + hwMs + '）'; },
      explainMiss: function (pct, hwPct, hwMs) { return '距中心 ' + pct + '% → 失手 ×0.6（偏锋区 ≤' + hwPct + ' · ±' + hwMs + '）'; },
      explainTimeout: function (hwPct, hwMs) { return '未落笔（超时）→ 失手 ×0.6（偏锋区 ≤' + hwPct + ' · ±' + hwMs + '）'; },
      nearMiss: function (d, next) { return '差 ' + d + 'ms 就是 ' + next; },
      upgradeTicketApplied: function (from, to) { return '朱批签：' + from + ' → ' + to + '（神来升一档）'; },
      upgradeTicketTop: function (from) { return '朱批签：' + from + '（已是顶档）'; },
      upgradeTicketUsed: function (from) { return '朱批签：' + from + '（本窗升签已用）'; },
      upgradeTicketNo: function (from) { return '朱批签：' + from + '（神来才升档）'; },
      upgradeNoTicket: '神来 → 本笔朱批签升一档（抽签时结算）',
      upgradeNoTicketUsed: '神来（本窗升签已用）',
      comboApplied: function (name, r, reff) { return '连笔 +0.25：' + name + ' ' + r + ' → ' + reff; },
      comboBroken: '连笔中断（本笔未命中）',
      rwsResult: function (before, after, sumAfter, note) { return '文思倍率：' + before + ' → ' + after + '（Σ ' + sumAfter + ' · 整卷只乘一次' + (note || '') + '）'; },
      dianshiLine: function (name, d) { return '殿试读卷：' + name + ' → d +' + d; },
      steadyTitle: '稳写辅助',
      steadySub: '固定得中 ×1.5 · 不判时机',
      steadyExplain: '不参与时机判定 → 得中 ×1.5；无神来升签、无连笔、无完美连击',
      autoTitle: '自动落笔',
      autoSub: '固定得中 ×1.5',
      skipTitle: '跳过本笔',
      skipExplain: '固定偏锋 ×1.0 · 不罚不奖 · 不升签 · 不连笔',
      nextStroke: function (i, n) { return '继续第 ' + i + ' / ' + n + ' 笔…'; },
      nextSettle: '本笔落定…',
      nextDianshi: '读卷落定…',
      dianshiSub: '殿试读卷 d',
      hintPerfect: '已到神来区：该笔签升一档（每窗限 1 次）',
      hintGreat: '再近一点到神来区（≤±' + '{p}' + 'ms）',
      hintGood: '再近一点到妙笔区（≤±' + '{p}' + 'ms）',
      hintFair: '再近一点到得中区（≤±' + '{p}' + 'ms）',
      hintMissKey: '下次等墨心收束环闭合再按；失手不破卷',
      retry: '再试一次',
      retryKbd: '空格 / Enter',
      finish: '结束练习',
      finishKbd: 'Esc',
      done: '完成',
      doneKbd: '空格 / Enter',
      practiceHint: '再按 空格 / Enter 再试一次 · Esc 结束练习',
      practiceHintSummary: '按 空格 / Enter 完成（不计成绩）',
      practiceDoneTitle: function (n) { return '练习完成 · ' + n + ' 次'; },
      statHit: function (hits, n, pct, perfect) { return '得中+ ' + hits + '/' + n + '（' + pct + '%）· 神来 ' + perfect + ' 次'; },
      statErr: function (bias, meanAbs, p50, p90) { return '平均偏差 ' + bias + 'ms · 平均 |误差| ' + meanAbs + 'ms · P50 ' + p50 + 'ms · P90 ' + p90 + 'ms'; },
      statCalib: function (sug, dir) { return '校准建议：' + (sug > 0 ? '+' : '') + sug + 'ms' + (sug === 0 ? '（无需调整）' : '（你偏' + dir + '）'); },
      statCalibNote: '可在设置 → 校准时差中应用；练习不计成绩、不影响卷值',
      liveReady: function (i, n) { return '文思泉涌，第 ' + i + ' / ' + n + ' 笔。预备后笔锋移动，到墨心时按空格或点击。越近墨心，倍率越高；失手不破卷。'; },
      liveReadyDianshi: '殿试搏，一锤定音。预备后笔锋移动，到墨心时按空格或点击。',
      liveReadyPractice: function (i, n) { return '文思练习，第 ' + i + (n ? ' / ' + n : '') + ' 次。预备后笔锋移动，到墨心时按空格或点击。'; },
      liveSweep: '笔锋起。到墨心时按空格或点击。',
      livePaused: '已暂停。按 Esc 或点击继续，将从预备重来。',
      liveResumed: '继续。预备…',
      liveSteady: '稳写辅助，固定得中 ×1.5。',
      liveSkip: '已跳过本笔，偏锋 ×1.0，不罚不奖。',
      liveResult: function (name, r, dir, ms, pct) { return name + '，书写程度 ×' + r + '，' + dir + ' ' + ms + ' 毫秒，距中心 ' + pct + '%。'; },
      liveTimeout: '失手，未落笔，书写程度 ×0.6，失手不破卷。',
      liveMissTail: '失手不破卷、不升签。',
      liveUpgrade: function (txt) { return txt + '。'; },
      liveCombo: function (name, r, reff) { return '连笔命中，' + name + ' ' + r + ' 加 0.25 为 ' + reff + '。'; },
      liveRws: function (after) { return '文思倍率预览 ' + after + '。'; },
      liveDianshi: function (d) { return '殿试读卷 d ' + d + '。'; },
      livePracticeRetry: '按空格再试一次，按 Esc 结束练习。',
      livePracticeDone: function (n, hits, sug) { return '练习完成，共 ' + n + ' 次，得中及以上 ' + hits + ' 次，校准建议 ' + (sug > 0 ? '+' : '') + sug + ' 毫秒。'; },
      ariaDialog: '文思泉涌 · 书写程度',
      ariaDialogDianshi: '殿试 · 搏 · 书写程度',
      ariaDialogPractice: '文思练习',
      tapToContinue: '点击任意处继续',
      tagBonus: '三笔助笔 · 按出书写程度',
      tagDianshi: '一锤定音 · 越近墨心 d 越高',
      tagPractice: '不计成绩 · 可重试'
    },
    en: {
      eyebrow: 'Writing Degree · Under the Lamp',
      surge: 'Inspiration Surge',
      dianshiEyebrow: 'Palace Reading',
      dianshiTitle: 'Palace Exam · Gamble',
      dianshiHint: 'Reading d: Perfect 10 · Great 8 · Good 6 · Edge 3 · Miss 0',
      dianshiAssistHint: 'Assist: Good → d 5',
      practiceEyebrow: 'Practice · Unscored',
      practiceTitle: 'Inspiration Practice',
      strokeOf: function (i, n) { return ' · Stroke ' + i + ' / ' + n; },
      attemptOf: function (i, n) { return n ? ' · Attempt ' + i + ' / ' + n : ' · Attempt ' + i; },
      instruction: 'Press when the tip meets the ink-heart',
      instructionTouch: 'Tap when the ink-heart closes',
      readyInstr: 'Ready… the tip is about to move',
      press: 'Stroke',
      pressKbd: 'Space',
      pressAria: 'Stroke (Space / Enter / click)',
      pause: 'Pause',
      pauseAria: 'Pause (Esc)',
      skip: 'Skip ×1.0',
      skipAria: 'Skip this stroke, settle as Edge ×1.0',
      resume: 'Resume',
      resumeAria: 'Resume (Esc or click)',
      ticketPrefix: 'Vermilion slip',
      ticketUpgrade: function (to) { return 'Perfect → ' + to; },
      ticketTop: 'Inspired is already the top tier',
      ticketUsed: 'Upgrade used this window',
      ticketHint: 'Perfect → sign upgraded one tier',
      ticketUsedShort: 'Upgrade used this window',
      comboReady: 'Combo ready · hit gives r+0.25',
      comboTag: 'Combo ready · hit +0.25',
      calibTag: function (v) { return 'Offset ' + (v > 0 ? '+' : '') + v + 'ms'; },
      rwsShort: 'R_ws',
      rwsCurrent: function (v) { return 'R_ws now ' + v + ' · applied once per scroll'; },
      rwsPreview: function (before, after, cond, note) { return 'R_ws ' + before + ' → ' + after + ' (if ' + cond + '; once per scroll' + (note || '') + ')'; },
      rwsFinal: function (before, after, note) { return 'R_ws ' + before + ' → ' + after + ' · once per scroll' + (note || ''); },
      rwsCap: ' · capped',
      rwsFloor: ' · floored',
      rwsNone: 'R_ws applies once per scroll',
      hint: 'Esc pause · miss never ruins the scroll · closer = higher',
      pausedTitle: 'Paused',
      pausedSub: 'Press Esc or click to resume (restarts from ready, no penalty)',
      pausedSubShort: 'Press Esc or click to resume (restarts from ready)',
      early: 'early',
      late: 'late',
      centerHit: 'dead centre',
      noPress: 'No press (timed out)',
      pressedErr: function (dir, ms, pct) { return dir + ' ' + ms + 'ms · ' + pct + '% from centre'; },
      centerErr: function (pct) { return 'Dead centre · ' + pct + '% from centre'; },
      calibNote: function (v, rawDir, rawMs) { return 'Offset ' + (v > 0 ? '+' : '') + v + 'ms applied (raw ' + rawDir + ' ' + rawMs + 'ms)'; },
      explain: function (pct, name, r, zone, hwPct, hwMs) { return pct + '% from centre → ' + name + ' ×' + r + ' (' + zone + ' ≤' + hwPct + ' · ±' + hwMs + ')'; },
      explainMiss: function (pct, hwPct, hwMs) { return pct + '% from centre → Miss ×0.6 (Edge ≤' + hwPct + ' · ±' + hwMs + ')'; },
      explainTimeout: function (hwPct, hwMs) { return 'No press (timed out) → Miss ×0.6 (Edge ≤' + hwPct + ' · ±' + hwMs + ')'; },
      nearMiss: function (d, next) { return d + 'ms short of ' + next; },
      upgradeTicketApplied: function (from, to) { return 'Vermilion slip: ' + from + ' → ' + to + ' (Perfect upgrade)'; },
      upgradeTicketTop: function (from) { return 'Vermilion slip: ' + from + ' (already top tier)'; },
      upgradeTicketUsed: function (from) { return 'Vermilion slip: ' + from + ' (upgrade used this window)'; },
      upgradeTicketNo: function (from) { return 'Vermilion slip: ' + from + ' (Perfect upgrades it)'; },
      upgradeNoTicket: 'Perfect → this slip is upgraded one tier (resolved on the draw)',
      upgradeNoTicketUsed: 'Perfect (upgrade already used this window)',
      comboApplied: function (name, r, reff) { return 'Combo +0.25: ' + name + ' ' + r + ' → ' + reff; },
      comboBroken: 'Combo broken (not a hit)',
      rwsResult: function (before, after, sumAfter, note) { return 'Inspiration multiplier R_ws: ' + before + ' → ' + after + ' (Σ ' + sumAfter + ' · once per scroll' + (note || '') + ')'; },
      dianshiLine: function (name, d) { return 'Palace reading: ' + name + ' → d +' + d; },
      steadyTitle: 'Steady Assist',
      steadySub: 'Fixed Good ×1.5 · no timing',
      steadyExplain: 'No timing check → Good ×1.5; no Perfect upgrade, no combo, no all-perfect bonus',
      autoTitle: 'Auto Stroke',
      autoSub: 'Fixed Good ×1.5',
      skipTitle: 'Stroke Skipped',
      skipExplain: 'Fixed Edge ×1.0 · no reward, no penalty · no upgrade, no combo',
      nextStroke: function (i, n) { return 'Continuing stroke ' + i + ' / ' + n + '…'; },
      nextSettle: 'Settling this stroke…',
      nextDianshi: 'Reading settles…',
      dianshiSub: 'Palace reading d',
      hintPerfect: 'Perfect zone reached: this slip upgrades one tier (once per window)',
      hintGreat: 'A little closer for Perfect (≤±{p}ms)',
      hintGood: 'A little closer for Great (≤±{p}ms)',
      hintFair: 'A little closer for Good (≤±{p}ms)',
      hintMissKey: 'Next time press when the ink-heart halo closes; a miss never ruins the scroll',
      retry: 'Try again',
      retryKbd: 'Space / Enter',
      finish: 'End practice',
      finishKbd: 'Esc',
      done: 'Done',
      doneKbd: 'Space / Enter',
      practiceHint: 'Press Space / Enter to try again · Esc to end practice',
      practiceHintSummary: 'Press Space / Enter to finish (unscored)',
      practiceDoneTitle: function (n) { return 'Practice complete · ' + n + ' strokes'; },
      statHit: function (hits, n, pct, perfect) { return 'Good+ ' + hits + '/' + n + ' (' + pct + '%) · Perfect ' + perfect; },
      statErr: function (bias, meanAbs, p50, p90) { return 'Mean bias ' + bias + 'ms · mean |err| ' + meanAbs + 'ms · P50 ' + p50 + 'ms · P90 ' + p90 + 'ms'; },
      statCalib: function (sug, dir) { return 'Suggested offset: ' + (sug > 0 ? '+' : '') + sug + 'ms' + (sug === 0 ? ' (no change needed)' : ' (you press ' + dir + ')'); },
      statCalibNote: 'Apply it in Settings → Calibration. Practice is unscored and does not affect paper value.',
      liveReady: function (i, n) { return 'Inspiration Surge, stroke ' + i + ' of ' + n + '. After ready the tip moves; press Space or click at the ink-heart. Closer means a higher multiplier. A miss never ruins the scroll.'; },
      liveReadyDianshi: 'Palace Exam gamble. After ready the tip moves; press Space or click at the ink-heart.',
      liveReadyPractice: function (i, n) { return 'Inspiration practice, attempt ' + i + (n ? ' of ' + n : '') + '. After ready the tip moves; press Space or click at the ink-heart.'; },
      liveSweep: 'The tip moves. Press at the ink-heart.',
      livePaused: 'Paused. Press Esc or click to resume; it restarts from ready.',
      liveResumed: 'Resuming. Ready…',
      liveSteady: 'Steady assist: fixed Good ×1.5.',
      liveSkip: 'Stroke skipped: Edge ×1.0, no reward, no penalty.',
      liveResult: function (name, r, dir, ms, pct) { return name + ', writing degree ×' + r + ', ' + dir + ' ' + ms + ' milliseconds, ' + pct + '% from centre.'; },
      liveTimeout: 'Miss, no press, writing degree ×0.6. A miss never ruins the scroll.',
      liveMissTail: 'A miss never ruins the scroll and does not upgrade the slip.',
      liveUpgrade: function (txt) { return txt + '.'; },
      liveCombo: function (name, r, reff) { return 'Combo hit: ' + name + ' ' + r + ' plus 0.25 becomes ' + reff + '.'; },
      liveRws: function (after) { return 'Inspiration multiplier R_ws preview ' + after + '.'; },
      liveDianshi: function (d) { return 'Palace reading d ' + d + '.'; },
      livePracticeRetry: 'Press Space to try again, or Esc to end practice.',
      livePracticeDone: function (n, hits, sug) { return 'Practice complete, ' + n + ' strokes, ' + hits + ' Good or better, suggested offset ' + (sug > 0 ? '+' : '') + sug + ' milliseconds.'; },
      ariaDialog: 'Inspiration Surge · Writing Degree',
      ariaDialogDianshi: 'Palace Exam · Gamble · Writing Degree',
      ariaDialogPractice: 'Inspiration Practice',
      tapToContinue: 'Click anywhere to continue',
      tagBonus: '3 bonus strokes · press your writing degree',
      tagDianshi: 'One decisive stroke · closer = higher d',
      tagPractice: 'Unscored · retry freely'
    }
  };

  // ────────────────────────────────────────────────────────────────────────────
  // 3. 小工具
  // ────────────────────────────────────────────────────────────────────────────
  function isFiniteNum(v) { return typeof v === 'number' && isFinite(v); }
  function clampNum(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function clampInt(v, lo, hi) { var n = Math.round(Number(v)); if (!isFinite(n)) n = lo; return n < lo ? lo : (n > hi ? hi : n); }
  function round2(v) { return Math.round(v * 100) / 100; }
  function round3(v) { return Math.round(v * 1000) / 1000; }
  function round4(v) { return Math.round(v * 10000) / 10000; }
  function clampCalib(v) {
    var n = Number(v);
    if (!isFinite(n)) return 0;
    n = Math.round(n);
    n = clampNum(n, -CALIB_LIMIT_MS, CALIB_LIMIT_MS);
    return n === 0 ? 0 : n;
  }
  function fmtNum(v, digits) {
    var n = Number(v);
    if (!isFinite(n)) return '0';
    var d = (digits == null ? 3 : digits);
    var s = n.toFixed(d);
    if (s.indexOf('.') >= 0) s = s.replace(/0+$/, '').replace(/\.$/, '');
    if (s === '-0') s = '0';
    return s;
  }
  function fmtR(v) { var n = Number(v); return isFinite(n) ? n.toFixed(1) : '0.0'; }
  function fmtMs(v) { return fmtNum(v, 2) + 'ms'; }
  function fmtPct(v) { return fmtNum(v, 2) + '%'; }
  function fmtSigned(v) { var n = Number(v); if (!isFinite(n)) return '0'; return (n > 0 ? '+' : '') + fmtNum(n, 2); }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (ch) {
      return ch === '&' ? '&amp;' : ch === '<' ? '&lt;' : ch === '>' ? '&gt;' : ch === '"' ? '&quot;' : '&#39;';
    });
  }
  function langOf(v) { return v === 'en' ? 'en' : 'zh'; }
  function bandName(band, lang) { var b = BANDS[band] || BANDS.miss; return lang === 'en' ? b.en : b.zh; }
  function bandKeyFor(band) { return band === 'fair' ? 'edge' : band; }
  function i18nFor(lang) { return STRINGS[langOf(lang)] || STRINGS.zh; }

  function nowMs() {
    if (global.performance && typeof global.performance.now === 'function') return global.performance.now();
    return Date.now();
  }
  function osReducedMotion() {
    try {
      if (global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
    } catch (e) { /* ignore */ }
    return false;
  }

  // ────────────────────────────────────────────────────────────────────────────
  // 4. 设置
  // ────────────────────────────────────────────────────────────────────────────
  var DEFAULT_SETTINGS = Object.freeze({
    assist: false,
    wideWindow: false,
    slowPointer: false,
    reducedMotion: null, // null = follow OS
    colorblind: false,
    calibrationMs: 0,
    sound: true,
    haptic: false,
    lang: 'zh',
    showSkip: false
  });
  var settingsCache = null;

  function loadSettings() {
    var out = {};
    for (var k in DEFAULT_SETTINGS) if (Object.prototype.hasOwnProperty.call(DEFAULT_SETTINGS, k)) out[k] = DEFAULT_SETTINGS[k];
    try {
      var raw = null;
      if (global.localStorage && typeof global.localStorage.getItem === 'function') raw = global.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          ['assist', 'wideWindow', 'slowPointer', 'colorblind', 'sound', 'haptic', 'showSkip'].forEach(function (key) {
            if (typeof parsed[key] === 'boolean') out[key] = parsed[key];
          });
          if (parsed.reducedMotion === null || typeof parsed.reducedMotion === 'boolean') out.reducedMotion = parsed.reducedMotion;
          if (isFiniteNum(parsed.calibrationMs)) out.calibrationMs = clampCalib(parsed.calibrationMs);
          if (parsed.lang === 'en' || parsed.lang === 'zh') out.lang = parsed.lang;
        }
      }
    } catch (e) { /* storage unavailable — keep defaults */ }
    return out;
  }
  function persistSettings() {
    try {
      if (global.localStorage && typeof global.localStorage.setItem === 'function') {
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify(settingsCache));
      }
    } catch (e) { /* ignore */ }
  }
  function getSettings() {
    if (!settingsCache) settingsCache = loadSettings();
    var out = {};
    for (var k in settingsCache) if (Object.prototype.hasOwnProperty.call(settingsCache, k)) out[k] = settingsCache[k];
    return out;
  }
  function setSettings(patch) {
    if (!settingsCache) settingsCache = loadSettings();
    if (patch && typeof patch === 'object') {
      ['assist', 'wideWindow', 'slowPointer', 'colorblind', 'sound', 'haptic', 'showSkip'].forEach(function (key) {
        if (typeof patch[key] === 'boolean') settingsCache[key] = patch[key];
      });
      if ('reducedMotion' in patch) {
        var rm = patch.reducedMotion;
        if (rm === null || rm === undefined || rm === 'auto') settingsCache.reducedMotion = null;
        else if (typeof rm === 'boolean') settingsCache.reducedMotion = rm;
        else if (rm === 'on' || rm === 'reduce') settingsCache.reducedMotion = true;
        else if (rm === 'off') settingsCache.reducedMotion = false;
      }
      if ('calibrationMs' in patch && isFiniteNum(Number(patch.calibrationMs))) settingsCache.calibrationMs = clampCalib(patch.calibrationMs);
      if (patch.lang === 'en' || patch.lang === 'zh') settingsCache.lang = patch.lang;
    }
    persistSettings();
    return getSettings();
  }
  function resetSettings() {
    settingsCache = {};
    for (var k in DEFAULT_SETTINGS) if (Object.prototype.hasOwnProperty.call(DEFAULT_SETTINGS, k)) settingsCache[k] = DEFAULT_SETTINGS[k];
    persistSettings();
    return getSettings();
  }
  function calibrate(ms) {
    if (ms === undefined || ms === null) return getSettings();
    if (typeof ms === 'object' && 'calibrationMs' in ms) ms = ms.calibrationMs;
    if (!isFiniteNum(Number(ms))) ms = 0;
    setSettings({ calibrationMs: ms });
    return getSettings();
  }

  // ────────────────────────────────────────────────────────────────────────────
  // 5. 纯几何 / 判定
  // ────────────────────────────────────────────────────────────────────────────
  /** 卷阶加速：每达阈值 −100ms；返回不低于下限 850ms。 */
  function applyPaperTier(baseT, paperTier) {
    var t = Number(baseT);
    var tier = clampInt(paperTier, 0, 30);
    for (var i = 0; i < TIER_THRESHOLDS.length; i++) {
      if (tier >= TIER_THRESHOLDS[i]) t -= TIER_STEP_MS;
    }
    return Math.max(MIN_ONE_WAY_MS, t);
  }

  function normalizeSession(v) {
    if (typeof v === 'string') {
      var m = v.match(/([1-3])/);
      if (m) return Number(m[1]);
    }
    var n = Number(v);
    if (isFinite(n)) {
      if (n <= 1) return 1;
      if (n >= 3) return 3;
      return Math.max(1, Math.min(3, Math.round(n)));
    }
    return 1;
  }

  function clampD(d) {
    var x = Number(d);
    if (!isFinite(x)) return 0;
    return Math.abs(x);
  }

  /**
   * 纯函数：按距中心占整条宽度的比例 d 判档。
   * 边界含等于：d ≤ 1.2% → perfect；≤2.8% → great；≤5.0% → good；≤12.5% → fair；否则 miss。
   * opts.windowScale：放大判定窗倍数（默认 1；辅助 1.35 等），半宽按比例放大。
   */
  function bandFor(d, opts) {
    var x = clampD(d);
    var ws = (opts && isFiniteNum(opts.windowScale) && opts.windowScale > 0) ? opts.windowScale : 1;
    var hw = opts && opts.halfWidths ? opts.halfWidths : null;
    var p = (hw ? hw.perfect : HALF_WIDTHS.perfect) * (hw ? 1 : ws);
    var gr = (hw ? hw.great : HALF_WIDTHS.great) * (hw ? 1 : ws);
    var go = (hw ? hw.good : HALF_WIDTHS.good) * (hw ? 1 : ws);
    var fa = (hw ? hw.fair : HALF_WIDTHS.fair) * (hw ? 1 : ws);
    if (x <= p + EPS) return { band: 'perfect', r: MULT.perfect };
    if (x <= gr + EPS) return { band: 'great', r: MULT.great };
    if (x <= go + EPS) return { band: 'good', r: MULT.good };
    if (x <= fa + EPS) return { band: 'fair', r: MULT.fair };
    return { band: 'miss', r: MULT.miss };
  }

  /** 三角波：elapsed 相对 sweep 起点；0→1→0；返回 0..1。仅依赖时间，不依赖帧。 */
  function positionAt(elapsedMs, oneWayT) {
    var t = Number(elapsedMs);
    var T = Number(oneWayT);
    if (!isFinite(t) || !isFinite(T) || T <= 0) return 0;
    if (t <= 0) return 0;
    if (t >= 2 * T) return 0;
    var x = t / T;
    return x <= 1 ? x : 2 - x;
  }

  /** 事件时间戳与 performance.now 同量纲校验；异常/epoch/0 → 回退 now。 */
  function pickEventTime(timeStamp, now) {
    var n = isFiniteNum(now) ? now : nowMs();
    var ts = Number(timeStamp);
    if (isFiniteNum(ts) && ts > 0 && Math.abs(ts - n) < 5000) return ts;
    return n;
  }

  function normalizeRwsParams(raw) {
    var p = (raw && typeof raw === 'object') ? raw : {};
    return {
      factor: isFiniteNum(p.factor) ? p.factor : DEFAULT_RWS.factor,
      cap: isFiniteNum(p.cap) ? p.cap : DEFAULT_RWS.cap,
      floor: isFiniteNum(p.floor) ? p.floor : DEFAULT_RWS.floor,
      capAdd: isFiniteNum(p.capAdd) ? p.capAdd : DEFAULT_RWS.capAdd
    };
  }

  function parseTicket(raw, lang, upgradeAllowedDefault) {
    if (raw === null || raw === undefined || raw === '') return null;
    var L = i18nFor(lang);
    var tier = null;
    var name = null;
    var upgrade = null;
    var upgradeAllowed = upgradeAllowedDefault !== false;
    if (typeof raw === 'string') {
      var key = raw.trim();
      var lower = key.toLowerCase();
      if (TICKET_ALIAS[lower]) tier = TICKET_ALIAS[lower];
      else if (TICKET_ALIAS[key]) tier = TICKET_ALIAS[key];
      if (!tier) name = key;
    } else if (typeof raw === 'object') {
      var t = raw.tier !== undefined ? raw.tier : (raw.key !== undefined ? raw.key : raw.id);
      if (t !== undefined && t !== null) {
        var tl = String(t).toLowerCase();
        tier = TICKET_ALIAS[tl] || TICKET_ALIAS[String(t)] || null;
        if (!tier && TICKET_TIERS.indexOf(tl) >= 0) tier = tl;
      }
      if (raw.name !== undefined && raw.name !== null) {
        if (typeof raw.name === 'string') name = raw.name;
        else if (typeof raw.name === 'object') name = raw.name[langOf(lang)] || raw.name.zh || raw.name.en || null;
      }
      if (raw.upgrade !== undefined && raw.upgrade !== null) {
        if (typeof raw.upgrade === 'string') upgrade = raw.upgrade;
        else if (typeof raw.upgrade === 'object') upgrade = raw.upgrade[langOf(lang)] || raw.upgrade.zh || raw.upgrade.en || null;
      }
      if (typeof raw.upgradeAllowed === 'boolean') upgradeAllowed = raw.upgradeAllowed;
    }
    if (!tier && !name) return null;
    if (!name && tier) name = TICKET_NAMES[tier] ? TICKET_NAMES[tier][langOf(lang)] : tier;
    var upTier = tier && UPGRADE_MAP[tier] ? UPGRADE_MAP[tier] : null;
    var upName = upgrade || (upTier && TICKET_NAMES[upTier] ? TICKET_NAMES[upTier][langOf(lang)] : null);
    return {
      tier: tier,
      name: name || (tier ? TICKET_NAMES[tier][langOf(lang)] : ''),
      upgradeToTier: upTier,
      upgradeToName: upName,
      upgradeAllowed: upgradeAllowed,
      alreadyTop: tier === 'shen',
      canUpgrade: !!(tier && upTier && upTier !== tier)
    };
  }

  function parseCombo(raw) {
    var out = { eligible: false, bonus: 0.25, cap: 3.0 };
    if (raw === true) out.eligible = true;
    else if (raw && typeof raw === 'object') {
      out.eligible = !!raw.eligible || raw.ready === true || raw.combo === true;
      if (isFiniteNum(raw.bonus)) out.bonus = raw.bonus;
      if (isFiniteNum(raw.cap)) out.cap = raw.cap;
    }
    return out;
  }

  function normalizePracticeCount(v, def) {
    if (v === 0 || v === 'inf' || v === '∞' || v === Infinity || v === 'infinite') return 0;
    var n = Number(v);
    if (isFinite(n) && n > 0) return Math.min(50, Math.round(n));
    return def;
  }

  /**
   * 解析 spec + settings → 内部上下文 ctx。
   * options: { forceTiming?:boolean, practiceMode?:boolean, forcePracticeTiming?:boolean }
   */
  function resolveSpec(rawSpec, settingsIn, options) {
    var s = (rawSpec && typeof rawSpec === 'object') ? rawSpec : {};
    var st = {};
    for (var k in DEFAULT_SETTINGS) if (Object.prototype.hasOwnProperty.call(DEFAULT_SETTINGS, k)) st[k] = DEFAULT_SETTINGS[k];
    if (settingsIn && typeof settingsIn === 'object') {
      for (var k2 in st) if (Object.prototype.hasOwnProperty.call(settingsIn, k2)) st[k2] = settingsIn[k2];
    }
    var opt = options || {};
    var postureRaw = String(s.posture || '').toLowerCase();
    var modeRaw = String(s.mode || '').toLowerCase();
    var isDianshi = postureRaw === 'dianshi' || modeRaw === 'dianshi' || modeRaw === 'dianshi-bo' || modeRaw === 'dianshi_gamble';
    var posture = isDianshi ? 'dianshi' : (postureRaw === 'xing' ? 'xing' : 'gong');
    var session = normalizeSession(s.session);
    var paperTier = clampInt(s.paperTier, 0, 30);
    var tier = (s.tier === 'casual' || s.tier === 'standard' || s.tier === 'expert') ? s.tier : 'standard';
    var lang = (s.lang === 'en' || s.lang === 'zh') ? s.lang : langOf(st.lang);
    var allowAssist = s.assistAllowed !== false;
    var autoAllowed = s.autoAllowed !== false;

    var practiceMode = !!opt.practiceMode || !!s.practice;
    var skipReq = s.skip === true || s.auto === 'skip';
    var autoReq = (s.auto === true || s.auto === 'steady') && autoAllowed;
    var assistExplicit = typeof s.assist === 'boolean' ? s.assist : undefined;
    var explicitNonTiming = skipReq || autoReq || assistExplicit === true;
    var ignoreSettingsAssist = !!opt.forcePracticeTiming && !explicitNonTiming;

    var action = 'timing';
    if (opt.forceTiming) {
      action = 'timing';
    } else if (skipReq) {
      action = 'skip';
    } else if (autoReq) {
      action = 'auto';
    } else if (assistExplicit === true && allowAssist) {
      action = 'steady';
    } else if (assistExplicit === false) {
      action = 'timing';
    } else if (!ignoreSettingsAssist && allowAssist && st.assist) {
      action = 'steady';
    }

    var aidsAllowed = allowAssist && action === 'timing' && assistExplicit !== false;
    var wide = aidsAllowed && !!st.wideWindow;
    var slow = aidsAllowed && !!st.slowPointer;
    var winScale = wide ? AID.windowScale : 1;
    var timeScale = slow ? AID.timeScale : 1;
    var rawTotal = winScale * timeScale;
    if (rawTotal > AID.totalCap) {
      var f = Math.sqrt(AID.totalCap / rawTotal);
      winScale *= f;
      timeScale *= f;
    }
    var baseT = isDianshi ? DIANSHI_ONE_WAY_MS : (SESSION_ONE_WAY_MS[session] || 1500);
    var tBase = isDianshi ? baseT : applyPaperTier(baseT, paperTier);
    var T = tBase * timeScale;
    var sweepMs = T * PASSES;
    var halfWidths = {
      perfect: HALF_WIDTHS.perfect * winScale,
      great: HALF_WIDTHS.great * winScale,
      good: HALF_WIDTHS.good * winScale,
      fair: HALF_WIDTHS.fair * winScale
    };
    var halfMs = {
      perfect: HALF_WIDTHS.perfect * winScale * T,
      great: HALF_WIDTHS.great * winScale * T,
      good: HALF_WIDTHS.good * winScale * T,
      fair: HALF_WIDTHS.fair * winScale * T
    };

    // 减少动效
    var rm;
    if (typeof s.reducedMotion === 'boolean') rm = s.reducedMotion;
    else if (typeof s.reduceMotion === 'boolean') rm = s.reduceMotion;
    else if (typeof st.reducedMotion === 'boolean') rm = st.reducedMotion;
    else rm = osReducedMotion();
    var colorblind = typeof s.colorblind === 'boolean' ? s.colorblind : !!st.colorblind;

    // 校准：spec 显式非 0 优先；否则 settings（engine 传 0 不覆盖用户校准）
    var calibMs = clampCalib(st.calibrationMs);
    if (isFiniteNum(s.calibrationMs) && Number(s.calibrationMs) !== 0) calibMs = clampCalib(s.calibrationMs);

    var rSumGiven = isFiniteNum(s.rSum);
    var rwsGiven = isFiniteNum(s.rws);
    var rwsParams = normalizeRwsParams(s.rwsParams);

    var windowStrokes = clampInt(s.windowStrokes != null ? s.windowStrokes : (isDianshi ? 1 : 3), 1, 12);
    var strokeIndex = clampInt(s.strokeIndex != null ? s.strokeIndex : 1, 1, windowStrokes);
    var label = (typeof s.label === 'string' && s.label.trim()) ? s.label.trim() : ((typeof s.title === 'string' && s.title.trim()) ? s.title.trim() : '');
    var upgradeAllowed = s.upgradeAllowed !== undefined ? s.upgradeAllowed !== false
      : (s.allowPerfectUpgrade !== undefined ? s.allowPerfectUpgrade !== false
        : (s.perfectUpgradeLimit === 0 ? false : true));
    var ticket = parseTicket(s.ticket, lang, upgradeAllowed);
    if (ticket && ticket.upgradeAllowed === false) upgradeAllowed = false;
    if (isDianshi) upgradeAllowed = false; // 殿试「搏」无朱批签升档，只有读卷 d
    var combo = parseCombo(s.combo);
    var sound = typeof s.sound === 'boolean' ? s.sound : st.sound !== false;
    var haptic = !!st.haptic;
    var assistMark = action !== 'timing' || winScale !== 1 || timeScale !== 1;
    var practiceCount = normalizePracticeCount(s.practiceCount, 3);

    return {
      rawSpec: s,
      tier: tier,
      session: session,
      paperTier: paperTier,
      posture: posture,
      dianshi: isDianshi,
      lang: lang,
      action: action,
      practice: practiceMode,
      practiceCount: practiceCount,
      allowAssist: allowAssist,
      autoAllowed: autoAllowed,
      wide: wide,
      slow: slow,
      winScale: winScale,
      timeScale: timeScale,
      baseT: baseT,
      tBase: tBase,
      T: T,
      sweepMs: sweepMs,
      prerollMs: PREROLL_MS,
      passes: PASSES,
      halfWidths: halfWidths,
      halfMs: halfMs,
      reducedMotion: !!rm,
      colorblind: colorblind,
      calibrationMs: calibMs,
      rSumGiven: rSumGiven,
      rwsGiven: rwsGiven,
      rSum: rSumGiven ? s.rSum : 0,
      rws: rwsGiven ? s.rws : null,
      rwsParams: rwsParams,
      hasRwsInfo: rSumGiven || rwsGiven,
      strokeIndex: strokeIndex,
      windowStrokes: windowStrokes,
      label: label,
      upgradeAllowed: upgradeAllowed,
      ticket: ticket,
      combo: combo,
      sound: sound,
      haptic: haptic,
      assistMark: assistMark,
      source: 'timing'
    };
  }

  function geometryFromCtx(ctx) {
    var L = i18nFor(ctx.lang);
    var bands = [];
    ['perfect', 'great', 'good', 'fair', 'miss'].forEach(function (b) {
      var info = BANDS[b];
      bands.push({
        band: b,
        bandKey: bandKeyFor(b),
        r: info.r,
        name: ctx.lang === 'en' ? info.en : info.zh,
        sub: ctx.lang === 'en' ? info.subEn : info.subZh,
        shape: info.shape,
        halfWidth: info.halfWidth === null ? null : ctx.halfWidths[b],
        halfWidthPct: info.halfWidth === null ? null : round3(ctx.halfWidths[b] * 100),
        halfMs: info.halfWidth === null ? null : round3(ctx.halfMs[b])
      });
    });
    return {
      tier: ctx.tier,
      session: ctx.session,
      paperTier: ctx.paperTier,
      posture: ctx.posture,
      dianshi: ctx.dianshi,
      lang: ctx.lang,
      action: ctx.action,
      assist: ctx.assistMark,
      baseOneWayMs: ctx.baseT,
      oneWayMs: round2(ctx.T),
      T: round2(ctx.T),
      sweepMs: round2(ctx.sweepMs),
      prerollMs: ctx.prerollMs,
      roundTrips: ROUND_TRIPS,
      passes: ctx.passes,
      winScale: round4(ctx.winScale),
      timeScale: round4(ctx.timeScale),
      totalWindowScale: round4(ctx.winScale * ctx.timeScale),
      wide: ctx.wide,
      slow: ctx.slow,
      calibrationMs: ctx.calibrationMs,
      reducedMotion: ctx.reducedMotion,
      colorblind: ctx.colorblind,
      halfWidths: { perfect: ctx.halfWidths.perfect, great: ctx.halfWidths.great, good: ctx.halfWidths.good, fair: ctx.halfWidths.fair },
      halfWidthsPct: {
        perfect: round3(ctx.halfWidths.perfect * 100),
        great: round3(ctx.halfWidths.great * 100),
        good: round3(ctx.halfWidths.good * 100),
        fair: round3(ctx.halfWidths.fair * 100)
      },
      halfMs: {
        perfect: round3(ctx.halfMs.perfect),
        great: round3(ctx.halfMs.great),
        good: round3(ctx.halfMs.good),
        fair: round3(ctx.halfMs.fair)
      },
      bands: bands,
      dianshiD: ctx.dianshi ? DIANSHI_D : null,
      upgradeAllowed: ctx.upgradeAllowed
    };
  }

  function geometry(rawSpec, opts) {
    var st = (opts && opts.settings) ? opts.settings : getSettings();
    var ctx = resolveSpec(rawSpec, st, {});
    return geometryFromCtx(ctx);
  }

  /** 计算 elapsed 对应的原始（视觉）偏移；输出 {rawE,e,d,band,r,round,absE}。e 已减校准。 */
  function offsetAt(ctx, elapsedMs) {
    var T = ctx.T;
    var t = Number(elapsedMs);
    if (!isFinite(t)) t = 0;
    t = clampNum(t, 0, ctx.sweepMs);
    var bestRaw = null;
    var bestRound = 1;
    for (var k = 0; k < ctx.passes; k++) {
      var center = (2 * k + 1) * T / 2;
      var e = t - center;
      if (bestRaw === null || Math.abs(e) < Math.abs(bestRaw)) {
        bestRaw = e;
        bestRound = k + 1;
      }
    }
    var rawE = round3(bestRaw);
    var eAdj = round3(rawE - ctx.calibrationMs);
    var absE = Math.abs(eAdj);
    var d = absE / T;
    var br = bandFor(d, { windowScale: ctx.winScale });
    return { rawE: rawE, e: eAdj, absE: absE, d: d, band: br.band, r: br.r, round: bestRound };
  }

  /** 实时预览（视觉位置，raw，不含校准）：当前按会落在哪一档。 */
  function liveAt(rawSpec, elapsedMs) {
    var ctx = resolveSpec(rawSpec, getSettings(), { forceTiming: true });
    var t = clampNum(Number(elapsedMs) || 0, 0, ctx.sweepMs);
    var rawBand = previewAt(ctx, t);
    var p = positionAt(t, ctx.T);
    return {
      p: p,
      elapsedMs: t,
      d: rawBand.d,
      dPct: rawBand.d * 100,
      band: rawBand.band,
      r: rawBand.r,
      ms: rawBand.rawE,
      T: round2(ctx.T),
      sweepMs: round2(ctx.sweepMs)
    };
  }

  /** 内部：按视觉 raw 位置算实时档位（不含校准）。 */
  function previewAt(ctx, elapsedMs) {
    var T = ctx.T;
    var t = clampNum(Number(elapsedMs) || 0, 0, ctx.sweepMs);
    var bestRaw = null;
    var bestRound = 1;
    for (var k = 0; k < ctx.passes; k++) {
      var center = (2 * k + 1) * T / 2;
      var e = t - center;
      if (bestRaw === null || Math.abs(e) < Math.abs(bestRaw)) { bestRaw = e; bestRound = k + 1; }
    }
    var rawE = round3(bestRaw);
    var absRaw = Math.abs(rawE);
    var d = absRaw / T;
    var br = bandFor(d, { windowScale: ctx.winScale });
    return { rawE: rawE, absRaw: absRaw, d: d, band: br.band, r: br.r, round: bestRound };
  }

  // ── 结果构造 ────────────────────────────────────────────────────────────────
  function commonResult(ctx, source) {
    return {
      band: 'miss',
      r: MULT.miss,
      d: 0.5,
      ms: null,
      assist: ctx.assistMark,
      bandKey: 'miss',
      dPct: 50,
      early: false,
      timeout: false,
      cancelled: false,
      practice: ctx.practice,
      steady: false,
      auto: false,
      skip: false,
      source: source || 'timing',
      round: null,
      pressElapsedMs: null,
      rawMs: null,
      calibMs: ctx.calibrationMs,
      T: round2(ctx.T),
      oneWayMs: round2(ctx.T),
      sweepMs: round2(ctx.sweepMs),
      winScale: round3(ctx.winScale),
      timeScale: round3(ctx.timeScale),
      halfWidths: { perfect: ctx.halfWidths.perfect, great: ctx.halfWidths.great, good: ctx.halfWidths.good, fair: ctx.halfWidths.fair },
      halfMs: {
        perfect: round3(ctx.halfMs.perfect),
        great: round3(ctx.halfMs.great),
        good: round3(ctx.halfMs.good),
        fair: round3(ctx.halfMs.fair)
      },
      nearMiss: null,
      combo: { eligible: ctx.combo.eligible, bonus: ctx.combo.bonus, cap: ctx.combo.cap, applied: false, rEffective: MULT.miss, hit: false },
      rws: null,
      ticket: null,
      upgrade: { allowed: ctx.upgradeAllowed, eligible: false, applied: false, from: null, to: null },
      dianshiD: ctx.dianshi ? DIANSHI_D.miss : null
    };
  }

  function ticketResult(ctx, band, upgradeApplied) {
    if (!ctx.ticket) return null;
    var t = ctx.ticket;
    return {
      tier: t.tier,
      name: t.name,
      upgradeTo: t.upgradeToName,
      upgradeApplied: !!upgradeApplied,
      upgradedName: upgradeApplied ? t.upgradeToName : t.name
    };
  }

  function upgradeInfo(ctx, band) {
    var tk = ctx.ticket;
    var eligible = band === 'perfect';
    var applied = false;
    var from = null;
    var to = null;
    if (tk && tk.tier) {
      from = tk.name;
      if (eligible && ctx.upgradeAllowed && tk.canUpgrade) {
        applied = true;
        to = tk.upgradeToName;
      } else if (eligible && tk.alreadyTop) {
        to = tk.name;
      }
    }
    return { allowed: ctx.upgradeAllowed, eligible: eligible, applied: applied, from: from, to: to };
  }

  function comboInfo(ctx, band, r, allowCombo) {
    var hit = band === 'perfect' || band === 'great' || band === 'good';
    var applied = !!allowCombo && ctx.combo.eligible && hit;
    var rEff = applied ? Math.min(ctx.combo.cap, r + ctx.combo.bonus) : r;
    return { eligible: ctx.combo.eligible, bonus: ctx.combo.bonus, cap: ctx.combo.cap, applied: applied, rEffective: rEff, hit: hit };
  }

  function computeRws(ctx, rEffective) {
    if (!ctx.hasRwsInfo) return null;
    var p = ctx.rwsParams;
    var max = p.cap + p.capAdd;
    var rSumBefore;
    var rwsBefore;
    var rwsAfter;
    if (ctx.rSumGiven) {
      rSumBefore = ctx.rSum;
      rwsBefore = ctx.rwsGiven ? ctx.rws : clampNum(1 + p.factor * rSumBefore, p.floor, max);
    } else if (ctx.rwsGiven) {
      rwsBefore = ctx.rws;
      rSumBefore = p.factor !== 0 ? (rwsBefore - 1) / p.factor : 0;
    } else {
      rSumBefore = 0;
      rwsBefore = clampNum(1, p.floor, max);
    }
    var rSumAfter = rSumBefore + (rEffective - 1);
    if (ctx.rSumGiven) {
      rwsAfter = clampNum(1 + p.factor * rSumAfter, p.floor, max);
    } else {
      rwsAfter = clampNum(rwsBefore + p.factor * (rEffective - 1), p.floor, max);
    }
    return {
      rSumBefore: round4(rSumBefore),
      rSumAfter: round4(rSumAfter),
      rwsBefore: round4(rwsBefore),
      rwsAfter: round4(rwsAfter),
      factor: p.factor,
      cap: max,
      floor: p.floor,
      capped: rwsAfter >= max - 1e-9,
      floored: rwsAfter <= p.floor + 1e-9,
      rEffective: rEffective
    };
  }

  function nearMissFor(ctx, band, absE) {
    if (band === 'perfect') return null;
    var idx = BAND_ORDER.indexOf(band);
    if (idx <= 0) return null;
    var next = BAND_ORDER[idx - 1];
    if (!next || next === 'miss') return null;
    var boundary = ctx.halfMs[next];
    if (!isFiniteNum(boundary)) return null;
    var gap = absE - boundary;
    if (gap >= -EPS && gap <= NEAR_MISS_MS + EPS) {
      return { band: next, r: MULT[next], diffMs: round3(Math.max(0, gap)) };
    }
    return null;
  }

  function finalizeTimingResult(ctx, band, r, d, eAdj, rawE, absE, round, elapsed, source, allowCombo) {
    var res = commonResult(ctx, source);
    res.band = band;
    res.r = r;
    res.bandKey = bandKeyFor(band);
    res.d = d;
    res.dPct = d * 100;
    res.ms = round3(eAdj);
    res.rawMs = round3(rawE);
    res.early = eAdj < 0;
    res.timeout = false;
    res.round = round;
    res.pressElapsedMs = round3(elapsed);
    var combo = comboInfo(ctx, band, r, allowCombo !== false);
    res.combo = combo;
    var rws = computeRws(ctx, combo.rEffective);
    res.rws = rws;
    res.nearMiss = nearMissFor(ctx, band, absE);
    res.upgrade = upgradeInfo(ctx, band);
    res.ticket = ticketResult(ctx, band, res.upgrade.applied);
    res.dianshiD = ctx.dianshi ? DIANSHI_D[band] : null;
    return res;
  }

  function makeTimeoutResult(ctx, source) {
    var res = commonResult(ctx, source || 'timeout');
    res.band = 'miss';
    res.r = MULT.miss;
    res.bandKey = 'miss';
    res.d = 0.5;
    res.dPct = 50;
    res.ms = null;
    res.rawMs = null;
    res.timeout = true;
    res.early = false;
    res.round = null;
    res.pressElapsedMs = null;
    var combo = comboInfo(ctx, 'miss', MULT.miss, false);
    res.combo = combo;
    res.rws = computeRws(ctx, MULT.miss);
    res.nearMiss = null;
    res.upgrade = upgradeInfo(ctx, 'miss');
    res.ticket = ticketResult(ctx, 'miss', false);
    res.dianshiD = ctx.dianshi ? DIANSHI_D.miss : null;
    return res;
  }

  function makeCancelledResult(ctx) {
    var res = makeTimeoutResult(ctx, 'cancel');
    res.cancelled = true;
    res.assist = ctx.assistMark;
    res.practice = ctx.practice;
    return res;
  }

  function makeSteadyResult(ctx, kind) {
    var res = commonResult(ctx, kind === 'auto' ? 'auto' : 'steady');
    var band = 'good';
    var r = MULT.good;
    if (kind === 'skip') { band = 'fair'; r = MULT.fair; }
    res.band = band;
    res.r = r;
    res.bandKey = bandKeyFor(band);
    res.d = kind === 'skip' ? HALF_WIDTHS.fair : 0;
    res.dPct = res.d * 100;
    res.ms = null;
    res.rawMs = null;
    res.early = false;
    res.timeout = false;
    res.assist = true;
    res.steady = kind !== 'skip' && kind !== 'auto';
    res.auto = kind === 'auto';
    res.skip = kind === 'skip';
    res.source = kind === 'skip' ? 'skip' : (kind === 'auto' ? 'auto' : 'steady');
    var combo = comboInfo(ctx, band, r, false); // 辅助/跳过不吃连笔
    res.combo = combo;
    res.rws = computeRws(ctx, r);
    res.nearMiss = null;
    res.upgrade = upgradeInfo(ctx, band);
    res.ticket = ticketResult(ctx, band, false);
    res.dianshiD = ctx.dianshi ? DIANSHI_D[band] : null;
    return res;
  }

  /** 纯判定：elapsedMs 为相对 sweep 起点（t0）的毫秒；null/≥sweepMs → 超时失手。 */
  function judgeElapsed(ctx, elapsedMs) {
    if (elapsedMs === null || elapsedMs === undefined || !isFiniteNum(Number(elapsedMs)) || Number(elapsedMs) >= ctx.sweepMs) {
      return makeTimeoutResult(ctx, 'timeout');
    }
    var t = Math.max(0, Number(elapsedMs));
    var off = offsetAt(ctx, t);
    return finalizeTimingResult(ctx, off.band, off.r, off.d, off.e, off.rawE, off.absE, off.round, t, 'judge', true);
  }

  /**
   * 公开纯判定：judge(spec, elapsedMs, opts?)。
   * 不触碰 DOM；使用当前 settings 的校准/放大/减速（不触发稳写/自动/跳过，始终按时间判定）。
   * opts.settings 可注入设置（测试用）。
   */
  function judge(rawSpec, elapsedMs, opts) {
    var st = (opts && opts.settings) ? opts.settings : getSettings();
    var ctx = resolveSpec(rawSpec, st, { forceTiming: true });
    var res = judgeElapsed(ctx, elapsedMs);
    res.assist = ctx.assistMark;
    res.practice = !!ctx.practice;
    res.source = res.timeout ? 'timeout' : 'judge';
    return res;
  }

  // ── 统计 / 校准 ─────────────────────────────────────────────────────────────
  function median(sorted) {
    var n = sorted.length;
    if (!n) return 0;
    if (n % 2 === 1) return sorted[(n - 1) / 2];
    return (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
  }
  function percentile(sorted, p) {
    var n = sorted.length;
    if (!n) return 0;
    var idx = Math.ceil((p / 100) * n) - 1;
    if (idx < 0) idx = 0;
    if (idx >= n) idx = n - 1;
    return sorted[idx];
  }
  function mean(arr) {
    if (!arr.length) return 0;
    var sum = 0;
    for (var i = 0; i < arr.length; i++) sum += arr[i];
    return sum / arr.length;
  }
  function sd(arr) {
    if (arr.length < 2) return 0;
    var m = mean(arr);
    var s = 0;
    for (var i = 0; i < arr.length; i++) { var d = arr[i] - m; s += d * d; }
    return Math.sqrt(s / arr.length);
  }

  /**
   * 校准建议：samples = 有符号误差（+偏晚/−偏早）或 result 数组；返回 5ms 步进、±100 clamp 的“新校准值”。
   * baseCalib = 当前校准值（新建议 = baseCalib + 中位数偏差）。
   */
  function estimateCalibration(samples, baseCalib) {
    var xs = [];
    (samples || []).forEach(function (x) {
      var v = (x && typeof x === 'object') ? x.ms : x;
      if (isFiniteNum(v)) xs.push(v);
    });
    var base = clampCalib(isFiniteNum(baseCalib) ? baseCalib : 0);
    if (!xs.length) return base;
    xs.sort(function (a, b) { return a - b; });
    var med = median(xs);
    var snapped = Math.round(med / 5) * 5;
    return clampCalib(base + snapped);
  }

  /**
   * 汇总误差/档位。samples 可为数字数组或 Result 数组。返回：
   * {count, signedCount, bands, hits, hitRate, perfectRate, biasMs, meanAbsMs, medianAbsMs,
   *  p50AbsMs, p90AbsMs, sdSignedMs, suggestedCalibMs}
   */
  function summarizeErrors(samples, currentCalib) {
    var list = samples || [];
    var bands = { perfect: 0, great: 0, good: 0, fair: 0, miss: 0 };
    var signed = [];
    var total = 0;
    list.forEach(function (item) {
      if (item === null || item === undefined) return;
      total += 1;
      if (typeof item === 'object') {
        if (item.band && bands[item.band] !== undefined) bands[item.band] += 1;
        if (isFiniteNum(item.ms)) signed.push(item.ms);
      } else if (isFiniteNum(item)) {
        signed.push(item);
      }
    });
    var abs = signed.map(function (v) { return Math.abs(v); }).sort(function (a, b) { return a - b; });
    var hits = bands.perfect + bands.great + bands.good;
    var n = total;
    var meanSigned = mean(signed);
    return {
      count: n,
      signedCount: signed.length,
      bands: bands,
      hits: hits,
      hitRate: n ? hits / n : 0,
      perfectRate: n ? bands.perfect / n : 0,
      biasMs: round2(meanSigned),
      meanAbsMs: round2(mean(abs)),
      medianAbsMs: round2(median(abs)),
      p50AbsMs: round2(percentile(abs, 50)),
      p90AbsMs: round2(percentile(abs, 90)),
      sdSignedMs: round2(sd(signed)),
      suggestedCalibMs: estimateCalibration(signed, isFiniteNum(currentCalib) ? currentCalib : 0)
    };
  }

  // ────────────────────────────────────────────────────────────────────────────
  // 6. 音频（KJ3Audio 优先；否则极轻 WebAudio 兜底）
  // ────────────────────────────────────────────────────────────────────────────
  var audioCtx = null;
  var audioFailed = false;
  function getAudio() {
    if (audioCtx || audioFailed) return audioCtx;
    try {
      var AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) { audioFailed = true; return null; }
      audioCtx = new AC();
      return audioCtx;
    } catch (e) { audioFailed = true; return null; }
  }
  function fallbackTone(name) {
    var ac = getAudio();
    if (!ac) return;
    try {
      if (ac.state === 'suspended' && typeof ac.resume === 'function') { try { ac.resume(); } catch (e) { /* ignore */ } }
      var specs = {
        'reaction-start': [[520, 0, 0.05, 0.025]],
        'reaction-perfect': [[880, 0, 0.28, 0.05], [1318.5, 0.06, 0.34, 0.04], [1760, 0.12, 0.3, 0.022]],
        'reaction-great': [[784, 0, 0.2, 0.038], [1174.7, 0.05, 0.24, 0.026]],
        'reaction-good': [[587.3, 0, 0.16, 0.032], [784, 0.035, 0.16, 0.018]],
        'reaction-fair': [[330, 0, 0.14, 0.03]],
        'reaction-miss': [[196, 0, 0.24, 0.045], [164.8, 0.04, 0.26, 0.03]],
        'reaction-steady': [[659.3, 0, 0.16, 0.028]],
        'reaction-skip': [[392, 0, 0.12, 0.024]],
        'reaction-pause': [[440, 0, 0.08, 0.02]],
        'reaction-resume': [[523.3, 0, 0.08, 0.02]]
      };
      var notes = specs[name] || specs['reaction-good'];
      var t0 = ac.currentTime + 0.005;
      for (var i = 0; i < notes.length; i++) {
        var n = notes[i];
        var osc = ac.createOscillator();
        var gain = ac.createGain();
        osc.type = name === 'reaction-miss' ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(n[0], t0 + n[1]);
        gain.gain.setValueAtTime(0.0001, t0 + n[1]);
        gain.gain.exponentialRampToValueAtTime(n[3], t0 + n[1] + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + n[1] + n[2]);
        osc.connect(gain);
        gain.connect(ac.destination);
        osc.start(t0 + n[1]);
        osc.stop(t0 + n[1] + n[2] + 0.03);
      }
    } catch (e) { /* silent */ }
  }
  function playSfx(ctx, name) {
    if (!ctx.sound) return;
    try {
      var A = global.KJ3Audio;
      if (A && typeof A === 'object') {
        if (typeof A.sfx === 'function') { A.sfx(name); return; }
        if (typeof A.play === 'function') { A.play(name); return; }
      }
    } catch (e) { /* fall through to synth */ }
    fallbackTone(name);
  }
  /** 预热音频：在起手预备期创建 WebAudio 上下文（创建可能耗时 100–300ms），避免在指针扫过时卡主线程。 */
  function prewarmAudio(ctx) {
    if (!ctx || !ctx.sound) return;
    var hasAudioApi = false;
    try {
      var A = global.KJ3Audio;
      if (A && (typeof A.sfx === 'function' || typeof A.play === 'function')) {
        hasAudioApi = true;
        if (typeof A.init === 'function') { try { A.init(); } catch (e) { /* ignore */ } }
      }
    } catch (e) { /* ignore */ }
    if (hasAudioApi) return;
    getAudio();
  }
  function vibrate(ctx, ms) {
    if (!ctx.haptic || ctx.reducedMotion) return;
    try { if (global.navigator && typeof global.navigator.vibrate === 'function') global.navigator.vibrate(ms); } catch (e) { /* ignore */ }
  }

  // ────────────────────────────────────────────────────────────────────────────
  // 7. 对局队列与公开入口（run / practice）
  // ────────────────────────────────────────────────────────────────────────────
  var queueTail = Promise.resolve();
  var activeSession = null;
  var uidSeq = 0;

  function enqueue(task) {
    var run = queueTail.then(task, task);
    queueTail = run.then(function () {}, function () {});
    return run;
  }

  function canUseDom() {
    return typeof global.document !== 'undefined' && global.document && typeof global.document.createElement === 'function';
  }

  function run(rawSpec, opts) {
    var o = opts || {};
    var specIsPractice = !!(rawSpec && rawSpec.practice);
    var ctx;
    try {
      ctx = resolveSpec(rawSpec, getSettings(), { practiceMode: specIsPractice });
    } catch (err) {
      return Promise.reject(err);
    }
    // auto：不弹条，直接按稳写/自动结果返回（浏览器/Node 一致）
    if (ctx.action === 'auto') {
      return Promise.resolve(makeSteadyResult(ctx, 'auto'));
    }
    if (!canUseDom()) {
      if (ctx.action === 'steady' || ctx.action === 'skip') {
        return Promise.resolve(makeSteadyResult(ctx, ctx.action));
      }
      return Promise.reject(new Error('KJ3Reactions.run(timing) requires a browser DOM; use judge()/bandFor() in Node, or pass assist/auto/skip.'));
    }
    return enqueue(function () {
      return new Promise(function (resolve, reject) {
        var session = null;
        try {
          session = createOverlaySession(ctx, o, {
            mode: 'single',
            onFinish: function (result) { activeSession = null; resolve(result); },
            onError: function (err) { activeSession = null; reject(err); }
          });
          activeSession = session;
          session.start();
        } catch (err) {
          activeSession = null;
          try { if (session) session.destroy(); } catch (e2) { /* ignore */ }
          reject(err);
        }
      });
    });
  }

  function practice(rawSpec, opts) {
    var o = opts || {};
    var s = (rawSpec && typeof rawSpec === 'object') ? rawSpec : {};
    var count = normalizePracticeCount(s.practiceCount, 3);
    var explicitNonTiming = s.skip === true || s.auto === true || s.auto === 'skip' || s.auto === 'steady' || s.assist === true;
    var ctx;
    try {
      ctx = resolveSpec(s, getSettings(), {
        practiceMode: true,
        forcePracticeTiming: !explicitNonTiming
      });
    } catch (err) {
      return Promise.reject(err);
    }
    ctx.practiceCount = count;
    // auto：直接按次数生成结果（不弹条）
    if (ctx.action === 'auto') {
      var autoCount = count > 0 ? count : 3;
      var attempts = [];
      for (var i = 0; i < autoCount; i++) {
        var r = makeSteadyResult(ctx, 'auto');
        r.practice = true;
        attempts.push(r);
      }
      var last = attempts[attempts.length - 1];
      return Promise.resolve(Object.assign({}, last, {
        practice: true,
        attempts: attempts,
        stats: summarizeErrors(attempts, ctx.calibrationMs)
      }));
    }
    if (!canUseDom()) {
      return Promise.reject(new Error('KJ3Reactions.practice requires a browser DOM.'));
    }
    return enqueue(function () {
      return new Promise(function (resolve, reject) {
        var session = null;
        try {
          session = createOverlaySession(ctx, o, {
            mode: 'practice',
            practiceCount: count,
            onFinish: function (result) { activeSession = null; resolve(result); },
            onError: function (err) { activeSession = null; reject(err); }
          });
          activeSession = session;
          session.start();
        } catch (err) {
          activeSession = null;
          try { if (session) session.destroy(); } catch (e2) { /* ignore */ }
          reject(err);
        }
      });
    });
  }

  function cancel() {
    if (activeSession && typeof activeSession.cancel === 'function') activeSession.cancel();
  }
  function isActive() { return !!activeSession; }

  // ────────────────────────────────────────────────────────────────────────────
  // 8. 覆盖层会话（DOM）
  // ────────────────────────────────────────────────────────────────────────────
  function createOverlaySession(ctx, opts, hooks) {
    var doc = global.document;
    var win = global.window || global;
    var T = i18nFor(ctx.lang);
    var L = ctx.lang;
    var isPractice = hooks.mode === 'practice';
    var targetCount = hooks.practiceCount || 0;
    var root = null;
    var els = {};
    var uid = 'kj3r-' + (++uidSeq) + '-' + Math.random().toString(36).slice(2, 7);
    var timers = { ready: 0, timeout: 0, feedback: 0, announce: 0 };
    var rafId = 0;
    var phase = 'idle';
    var paused = false;
    var locked = false;
    var t0 = 0;
    var trackW = 600;
    var attemptIndex = 0;
    var attempts = [];
    var currentResult = null;
    var practiceStage = 'result';
    var finished = false;
    var destroyed = false;
    var previousFocus = null;
    var lastLiveBand = '';
    var lastMetaBand = '';
    var badgeW = 78;
    var bound = [];

    // ── 小工具 ────────────────────────────────────────────────────────────────
    function on(target, type, fn, opt) {
      if (!target || !target.addEventListener) return;
      target.addEventListener(type, fn, opt);
      bound.push({ target: target, type: type, fn: fn, opt: opt });
    }
    function clearTimers() {
      ['ready', 'timeout', 'feedback', 'announce'].forEach(function (k) {
        if (timers[k]) { try { clearTimeout(timers[k]); } catch (e) { /* ignore */ } timers[k] = 0; }
      });
    }
    function stopRaf() {
      if (rafId) { try { (win.cancelAnimationFrame || clearTimeout)(rafId); } catch (e) { /* ignore */ } rafId = 0; }
    }
    function startRaf() {
      stopRaf();
      var raf = win.requestAnimationFrame || function (cb) { return setTimeout(function () { cb(nowMs()); }, 16); };
      var step = function () {
        rafId = 0;
        if (destroyed || finished || phase !== 'sweep' || paused) return;
        var el = nowMs() - t0;
        if (el >= ctx.sweepMs) { finishTimeout(); return; }
        renderSweep(el);
        rafId = raf(step);
      };
      rafId = raf(step);
    }
    function say(text) {
      if (!els.live) return;
      els.live.textContent = '';
      if (timers.announce) { try { clearTimeout(timers.announce); } catch (e) { /* ignore */ } }
      timers.announce = setTimeout(function () {
        timers.announce = 0;
        if (els.live && !destroyed) els.live.textContent = text;
      }, 30);
    }

    // ── DOM 模板 ──────────────────────────────────────────────────────────────
    function buildMarkup() {
      var zonesHtml = '';
      ['fair', 'good', 'great', 'perfect'].forEach(function (b) {
        var w = (2 * ctx.halfWidths[b] * 100).toFixed(4);
        zonesHtml += '<div class="kj3r__zone kj3r__zone--' + b + '" data-zone="' + b + '" style="width:' + w + '%"></div>';
      });
      var ticksHtml = '';
      ['fair', 'good', 'great', 'perfect'].forEach(function (b) {
        var hw = ctx.halfWidths[b] * 100;
        ticksHtml += '<span class="kj3r__tick kj3r__tick--' + b + '" style="left:' + (50 - hw).toFixed(4) + '%"></span>';
        ticksHtml += '<span class="kj3r__tick kj3r__tick--' + b + '" style="left:' + (50 + hw).toFixed(4) + '%"></span>';
      });
      var edgeMs = fmtNum(ctx.halfMs.fair, 2);
      var chipsHtml = '';
      ['miss', 'fair', 'good', 'great', 'perfect'].forEach(function (b) {
        var info = BANDS[b];
        chipsHtml += '<span class="kj3r__chip" data-chip="' + b + '" data-band="' + b + '">' +
          '<i class="kj3r__shape kj3r__shape--' + info.shape + '" aria-hidden="true"></i>' +
          '<span>' + esc(bandName(b, L)) + ' ×' + fmtR(info.r) + '</span></span>';
      });
      var showSkip = !!getSettings().showSkip && ctx.action === 'timing';
      return '' +
        '<div class="kj3r__scrim" aria-hidden="true"></div>' +
        '<div class="kj3r__glow" aria-hidden="true"></div>' +
        '<div class="kj3r__panel" data-kj3r-panel>' +
          '<div class="kj3r__ripple" aria-hidden="true"></div>' +
          '<div class="kj3r__head">' +
            '<div class="kj3r__titles">' +
              '<div class="kj3r__eyebrow"><span class="kj3r__seal" aria-hidden="true">文</span><span data-kj3r-eyebrow></span></div>' +
              '<h2 class="kj3r__title" id="' + uid + '-title"><span data-kj3r-title></span><span class="kj3r__count" data-kj3r-count></span></h2>' +
            '</div>' +
            '<div class="kj3r__tools">' +
              '<button type="button" class="kj3r__ghost" data-kj3r-pause data-kj3r-control aria-keyshortcuts="Escape"><span data-kj3r-pauselabel></span></button>' +
              (showSkip ? '<button type="button" class="kj3r__ghost" data-kj3r-skip data-kj3r-control><span data-kj3r-skiplabel></span></button>' : '') +
            '</div>' +
          '</div>' +
          '<div class="kj3r__subrow" data-kj3r-subrow>' +
            '<span class="kj3r__tag kj3r__tag--mode" data-kj3r-modetag></span>' +
            '<span class="kj3r__tag kj3r__tag--ticket" data-kj3r-ticket hidden></span>' +
            '<span class="kj3r__tag kj3r__tag--combo" data-kj3r-combo hidden></span>' +
            '<span class="kj3r__tag kj3r__tag--calib" data-kj3r-calib hidden></span>' +
          '</div>' +
          '<p class="kj3r__instr" id="' + uid + '-desc" data-kj3r-instr></p>' +
          '<div class="kj3r__stage" aria-hidden="true">' +
            '<div class="kj3r__bar" data-kj3r-bar aria-hidden="true">' +
              '<div class="kj3r__inkline"></div>' +
              zonesHtml +
              '<div class="kj3r__ticks">' + ticksHtml + '</div>' +
              '<div class="kj3r__centerline"></div>' +
              '<div class="kj3r__halo" data-kj3r-halo></div>' +
              '<div class="kj3r__core"><i class="kj3r__core-diamond"></i></div>' +
              '<span class="kj3r__ghost-tip" data-kj3r-ghost="0"></span>' +
              '<span class="kj3r__ghost-tip" data-kj3r-ghost="1"></span>' +
              '<span class="kj3r__ghost-tip" data-kj3r-ghost="2"></span>' +
              '<div class="kj3r__hitmark" data-kj3r-hitmark hidden></div>' +
              '<div class="kj3r__tip" data-kj3r-tip></div>' +
              '<div class="kj3r__badge" data-kj3r-badge></div>' +
            '</div>' +
            '<div class="kj3r__scale"><span>−<b data-kj3r-scale-edge></b>ms</span><span class="kj3r__scale-mid">朱心</span><span>+<b data-kj3r-scale-edge2></b>ms</span></div>' +
          '</div>' +
          '<div class="kj3r__chips" aria-hidden="true">' + chipsHtml + '</div>' +
          '<div class="kj3r__meta" data-kj3r-meta hidden><span class="kj3r__rws" data-kj3r-rws></span></div>' +
          '<div class="kj3r__actions" data-kj3r-actions>' +
            '<button type="button" class="kj3r__press" data-kj3r-pressbtn data-kj3r-press aria-keyshortcuts="Space Enter">' +
              '<span class="kj3r__press-main"><span data-kj3r-presslabel></span><kbd data-kj3r-presskbd></kbd></span>' +
              '<span class="kj3r__press-sub" data-kj3r-presssub></span>' +
            '</button>' +
            '<span class="kj3r__foot" data-kj3r-foot></span>' +
          '</div>' +
          '<div class="kj3r__result" data-kj3r-result hidden></div>' +
          '<div class="kj3r__paused" data-kj3r-paused hidden>' +
            '<div class="kj3r__paused-inner">' +
              '<div class="kj3r__paused-mark" aria-hidden="true">〓</div>' +
              '<div class="kj3r__paused-title" data-kj3r-pausedtitle></div>' +
              '<p class="kj3r__paused-sub" data-kj3r-pausedsub></p>' +
              '<button type="button" class="kj3r__pbtn kj3r__pbtn--primary" data-kj3r-resume data-kj3r-control>' +
                '<span data-kj3r-resumelabel></span><kbd>Esc</kbd></button>' +
            '</div>' +
          '</div>' +
          '<div class="kj3r__live" role="status" aria-live="assertive" aria-atomic="true" data-kj3r-live></div>' +
        '</div>';
    }

    function mountDom() {
      var host = (opts.mount && opts.mount.nodeType === 1) ? opts.mount : doc.body;
      if (!host) throw new Error('KJ3Reactions: no mount target (document.body missing)');
      previousFocus = (doc.activeElement && doc.activeElement !== doc.body) ? doc.activeElement : null;
      root = doc.createElement('div');
      root.className = 'kj3r';
      root.setAttribute('data-kj3r-root', '');
      root.setAttribute('role', 'dialog');
      root.setAttribute('aria-modal', 'true');
      root.setAttribute('aria-labelledby', uid + '-title');
      root.setAttribute('aria-describedby', uid + '-desc');
      root.setAttribute('tabindex', '-1');
      root.setAttribute('data-lang', L);
      root.setAttribute('data-phase', 'idle');
      root.setAttribute('data-band', '');
      root.setAttribute('data-live-band', '');
      root.setAttribute('data-mode', ctx.action);
      root.setAttribute('data-reduced', String(!!ctx.reducedMotion));
      root.setAttribute('data-colorblind', String(!!ctx.colorblind));
      root.setAttribute('data-practice', String(isPractice));
      root.setAttribute('data-t', String(round2(ctx.T)));
      root.setAttribute('data-sweep', String(round2(ctx.sweepMs)));
      root.setAttribute('data-preroll', String(PREROLL_MS));
      if (isPractice) root.setAttribute('aria-label', T.ariaDialogPractice);
      root.innerHTML = buildMarkup();
      host.appendChild(root);
      root.setAttribute('aria-label', ctx.dianshi ? T.ariaDialogDianshi : (isPractice ? T.ariaDialogPractice : T.ariaDialog));
      // 移除会被 aria-label 覆盖的 labelledby? 保留 labelledby 更好（读标题）；aria-label 会覆盖 labelledby，故用 aria-label 作为简洁名，详情在描述里。
      root.removeAttribute('aria-labelledby');
      var q = function (sel) { return root.querySelector(sel); };
      els = {
        scrim: q('.kj3r__scrim'),
        panel: q('[data-kj3r-panel]'),
        eyebrow: q('[data-kj3r-eyebrow]'),
        title: q('[data-kj3r-title]'),
        count: q('[data-kj3r-count]'),
        pauseBtn: q('[data-kj3r-pause]'),
        pauseLabel: q('[data-kj3r-pauselabel]'),
        skipBtn: q('[data-kj3r-skip]'),
        skipLabel: q('[data-kj3r-skiplabel]'),
        modeTag: q('[data-kj3r-modetag]'),
        ticket: q('[data-kj3r-ticket]'),
        combo: q('[data-kj3r-combo]'),
        calib: q('[data-kj3r-calib]'),
        instr: q('[data-kj3r-instr]'),
        stage: q('.kj3r__stage'),
        bar: q('[data-kj3r-bar]'),
        halo: q('[data-kj3r-halo]'),
        tip: q('[data-kj3r-tip]'),
        badge: q('[data-kj3r-badge]'),
        hitmark: q('[data-kj3r-hitmark]'),
        ghosts: [q('[data-kj3r-ghost="0"]'), q('[data-kj3r-ghost="1"]'), q('[data-kj3r-ghost="2"]')],
        scaleEdge: q('[data-kj3r-scale-edge]'),
        scaleEdge2: q('[data-kj3r-scale-edge2]'),
        chipsWrap: q('.kj3r__chips'),
        chips: Array.prototype.slice.call(root.querySelectorAll('[data-chip]')),
        meta: q('[data-kj3r-meta]'),
        rws: q('[data-kj3r-rws]'),
        actions: q('[data-kj3r-actions]'),
        pressBtn: q('[data-kj3r-pressbtn]'),
        pressLabel: q('[data-kj3r-presslabel]'),
        pressKbd: q('[data-kj3r-presskbd]'),
        pressSub: q('[data-kj3r-presssub]'),
        foot: q('[data-kj3r-foot]'),
        result: q('[data-kj3r-result]'),
        paused: q('[data-kj3r-paused]'),
        pausedTitle: q('[data-kj3r-pausedtitle]'),
        pausedSub: q('[data-kj3r-pausedsub]'),
        resumeBtn: q('[data-kj3r-resume]'),
        resumeLabel: q('[data-kj3r-resumelabel]'),
        live: q('[data-kj3r-live]')
      };
      // 静态文案
      els.pauseLabel.textContent = T.pause;
      if (els.pauseBtn) { els.pauseBtn.setAttribute('aria-label', T.pauseAria); els.pauseBtn.setAttribute('title', T.pauseAria); }
      if (els.skipLabel) els.skipLabel.textContent = T.skip;
      if (els.skipBtn) { els.skipBtn.setAttribute('aria-label', T.skipAria); els.skipBtn.setAttribute('title', T.skipAria); }
      els.pressLabel.textContent = T.press;
      els.pressKbd.textContent = T.pressKbd;
      els.pressBtn.setAttribute('aria-label', T.pressAria);
      els.pressSub.textContent = '';
      els.foot.textContent = T.hint;
      els.pausedTitle.textContent = T.pausedTitle;
      els.pausedSub.textContent = T.pausedSub;
      els.resumeLabel.textContent = T.resume;
      els.resumeBtn.setAttribute('aria-label', T.resumeAria);
      els.scaleEdge.textContent = fmtNum(ctx.halfMs.fair, 2);
      els.scaleEdge2.textContent = fmtNum(ctx.halfMs.fair, 2);
      if (!getSettings().showSkip && els.skipBtn) { els.skipBtn.hidden = true; }
    }

    // ── 头部/标签渲染 ─────────────────────────────────────────────────────────
    function headerTexts() {
      if (isPractice) {
        return {
          eyebrow: T.practiceEyebrow,
          title: ctx.label || T.practiceTitle,
          count: T.attemptOf(attemptIndex, targetCount || 0)
        };
      }
      if (ctx.dianshi) {
        return { eyebrow: T.dianshiEyebrow, title: ctx.label || T.dianshiTitle, count: '' };
      }
      return { eyebrow: T.eyebrow, title: ctx.label || T.surge, count: T.strokeOf(ctx.strokeIndex, ctx.windowStrokes) };
    }

    function applyHeader() {
      var h = headerTexts();
      els.eyebrow.textContent = h.eyebrow;
      els.title.textContent = h.title;
      els.count.textContent = h.count || '';
      // 模式标签
      if (ctx.dianshi) els.modeTag.textContent = (ctx.action === 'steady' || ctx.action === 'auto') ? T.dianshiAssistHint : T.dianshiHint;
      else if (isPractice) els.modeTag.textContent = T.tagPractice;
      else els.modeTag.textContent = T.tagBonus;
      els.modeTag.hidden = !els.modeTag.textContent;
      // 朱批签 / 升签（仅真实时机判定显示；练习/稳写/跳过不承诺神来升签）
      var tk = ctx.ticket;
      var ticketText = '';
      if (isPractice || ctx.action === 'steady' || ctx.action === 'skip' || ctx.dianshi) {
        ticketText = '';
      } else if (tk) {
        ticketText = T.ticketPrefix + ' · ' + tk.name;
        if (tk.tier === 'shen') ticketText += '（' + T.ticketTop + '）';
        else if (tk.canUpgrade && ctx.upgradeAllowed) ticketText += ' · ' + T.ticketUpgrade(tk.upgradeToName);
        else if (!ctx.upgradeAllowed) ticketText += ' · ' + T.ticketUsed;
      } else if (ctx.upgradeAllowed) {
        ticketText = T.ticketHint;
      } else {
        ticketText = T.ticketUsedShort;
      }
      els.ticket.textContent = ticketText;
      els.ticket.hidden = !ticketText;
      els.ticket.setAttribute('data-kind', tk ? (tk.tier || 'custom') : 'hint');
      // 连笔
      if (ctx.combo.eligible && !isPractice && ctx.action === 'timing') {
        els.combo.textContent = T.comboTag;
        els.combo.hidden = false;
      } else {
        els.combo.hidden = true;
      }
      // 校准
      if (ctx.calibrationMs !== 0) {
        els.calib.textContent = T.calibTag(ctx.calibrationMs);
        els.calib.hidden = false;
      } else {
        els.calib.hidden = true;
      }
      // 音频/操作脚注
      els.foot.textContent = T.hint;
      // R_ws meta
      renderMetaReady();
    }

    function currentRwsBefore() {
      if (!ctx.hasRwsInfo) return null;
      var p = ctx.rwsParams;
      var max = p.cap + p.capAdd;
      if (ctx.rSumGiven) {
        return ctx.rwsGiven ? ctx.rws : clampNum(1 + p.factor * ctx.rSum, p.floor, max);
      }
      if (ctx.rwsGiven) return ctx.rws;
      return 1;
    }

    function previewRwsFor(band) {
      if (!ctx.hasRwsInfo) return null;
      var r = BANDS[band] ? BANDS[band].r : MULT.miss;
      var hit = band === 'perfect' || band === 'great' || band === 'good';
      var applied = ctx.combo.eligible && hit;
      var rEff = applied ? Math.min(ctx.combo.cap, r + ctx.combo.bonus) : r;
      return computeRws(ctx, rEff);
    }

    function rwsNote(rws) {
      return (rws.capped ? T.rwsCap : '') + (rws.floored ? T.rwsFloor : '');
    }

    function renderMetaReady() {
      if (!ctx.hasRwsInfo) { els.meta.hidden = true; return; }
      var before = currentRwsBefore();
      els.meta.hidden = false;
      els.rws.textContent = T.rwsCurrent(fmtNum(before, 3));
    }

    function renderMetaLive(band) {
      if (!ctx.hasRwsInfo) { els.meta.hidden = true; return; }
      if (band === lastMetaBand) return;
      lastMetaBand = band;
      var rws = previewRwsFor(band);
      var hitBand = band === 'perfect' || band === 'great' || band === 'good';
      var cond = bandName(band, L);
      if (ctx.combo.eligible && hitBand) cond += L === 'en' ? ' +combo' : ' +连笔';
      els.meta.hidden = false;
      els.rws.textContent = T.rwsPreview(fmtNum(rws.rwsBefore, 3), fmtNum(rws.rwsAfter, 3), cond, rwsNote(rws));
    }

    function renderMetaFinal(res) {
      if (!ctx.hasRwsInfo || !res || !res.rws) { els.meta.hidden = true; return; }
      els.meta.hidden = false;
      els.rws.textContent = T.rwsFinal(fmtNum(res.rws.rwsBefore, 3), fmtNum(res.rws.rwsAfter, 3), rwsNote(res.rws));
    }

    // ── 指针/条渲染 ───────────────────────────────────────────────────────────
    function measure() {
      if (!els.bar) return;
      var w = 0;
      try { w = els.bar.getBoundingClientRect().width || els.bar.clientWidth || 0; } catch (e) { w = 0; }
      trackW = Math.max(120, w || 600);
      if (els.halo) els.halo.style.width = Math.max(10, 2 * ctx.halfWidths.fair * trackW) + 'px';
      if (els.halo) els.halo.style.height = Math.max(30, Math.min(64, ctx.halfWidths.fair * 2 * trackW * 0.34)) + 'px';
    }

    function setBadge(band) {
      if (!els.badge) return;
      var info = BANDS[band] || BANDS.miss;
      els.badge.setAttribute('data-band', band);
      els.badge.innerHTML = '<i class="kj3r__shape kj3r__shape--' + info.shape + '" aria-hidden="true"></i><span>' + esc(bandName(band, L)) + ' ×' + fmtR(info.r) + '</span>';
      try { badgeW = els.badge.offsetWidth || badgeW; } catch (e) { /* ignore */ }
    }

    function placeBadge(x) {
      if (!els.badge) return;
      var half = badgeW / 2 + 3;
      var bx = Math.min(Math.max(x, half), Math.max(half, trackW - half));
      els.badge.style.transform = 'translate3d(' + bx.toFixed(2) + 'px, 0, 0) translateX(-50%)';
    }

    function setChipsActive(band) {
      for (var i = 0; i < els.chips.length; i++) {
        var c = els.chips[i];
        var on = c.getAttribute('data-chip') === band;
        if (on) c.classList.add('is-active'); else c.classList.remove('is-active');
      }
    }

    function moveTip(x, opacity) {
      if (!els.tip) return;
      els.tip.style.transform = 'translate3d(' + x.toFixed(2) + 'px, 0, 0) translateX(-50%)';
      els.tip.style.opacity = opacity == null ? '1' : String(opacity);
    }

    function hideGhosts() {
      for (var i = 0; i < els.ghosts.length; i++) {
        if (els.ghosts[i]) els.ghosts[i].style.opacity = '0';
      }
    }

    function renderSweep(elapsed) {
      var p = positionAt(elapsed, ctx.T);
      var x = p * trackW;
      moveTip(x, 1);
      // 拖尾（reduced-motion 无）
      if (ctx.reducedMotion) {
        hideGhosts();
      } else {
        for (var i = 0; i < els.ghosts.length; i++) {
          var ge = elapsed - 24 * (i + 1);
          var g = els.ghosts[i];
          if (!g) continue;
          if (ge <= 0 || ge >= ctx.sweepMs) { g.style.opacity = '0'; continue; }
          var gp = positionAt(ge, ctx.T) * trackW;
          g.style.transform = 'translate3d(' + gp.toFixed(2) + 'px, 0, 0) translateX(-50%)';
          g.style.opacity = String(0.22 - i * 0.06);
        }
      }
      // 实时档位（视觉 raw）
      var pv = previewAt(ctx, elapsed);
      if (pv.band !== lastLiveBand) {
        lastLiveBand = pv.band;
        root.setAttribute('data-live-band', pv.band);
        setBadge(pv.band);
        setChipsActive(pv.band);
        renderMetaLive(pv.band);
      }
      placeBadge(x);
      // 墨心收束环
      if (els.halo) {
        var absRaw = pv.absRaw;
        var edgeMs = ctx.halfMs.fair;
        if (absRaw <= edgeMs + 0.01 && !ctx.reducedMotion) {
          var q = clampNum(1 - absRaw / edgeMs, 0, 1);
          var target = ctx.halfWidths.perfect / ctx.halfWidths.fair;
          var scale = 1 - q * (1 - target);
          els.halo.style.opacity = '1';
          els.halo.style.transform = 'translate(-50%, -50%) scale(' + scale.toFixed(4) + ')';
        } else if (absRaw <= edgeMs + 0.01 && ctx.reducedMotion) {
          // reduced-motion：保留收束（无脉冲/发光），同公式
          var q2 = clampNum(1 - absRaw / edgeMs, 0, 1);
          var target2 = ctx.halfWidths.perfect / ctx.halfWidths.fair;
          var scale2 = 1 - q2 * (1 - target2);
          els.halo.style.opacity = '1';
          els.halo.style.transform = 'translate(-50%, -50%) scale(' + scale2.toFixed(4) + ')';
        } else {
          els.halo.style.opacity = '0';
        }
      }
    }

    function setBadgeStatic(band, text) {
      if (!els.badge) return;
      var info = BANDS[band] || BANDS.miss;
      els.badge.setAttribute('data-band', band || '');
      var shape = (band && BANDS[band]) ? '<i class="kj3r__shape kj3r__shape--' + info.shape + '" aria-hidden="true"></i>' : '';
      els.badge.innerHTML = shape + '<span>' + esc(text) + '</span>';
      try { badgeW = els.badge.offsetWidth || badgeW; } catch (e) { /* ignore */ }
    }

    function freezePointerAt(result, elapsed) {
      if (els.ghosts) hideGhosts();
      if (ctx.reducedMotion) hideGhosts();
      if (els.halo) els.halo.style.opacity = '0';
      if (result && !result.timeout && !result.steady && !result.skip && !result.auto && isFiniteNum(elapsed)) {
        var p = positionAt(elapsed, ctx.T);
        var x = p * trackW;
        moveTip(x, 1);
        if (els.hitmark) {
          els.hitmark.hidden = false;
          els.hitmark.style.left = (p * 100).toFixed(4) + '%';
          els.hitmark.setAttribute('data-band', result.band);
        }
        setBadge(result.band);
        placeBadge(x);
        setChipsActive(result.band);
      } else if (result && result.skip) {
        moveTip(trackW * 0.5, 0.25);
        if (els.hitmark) els.hitmark.hidden = true;
        setBadgeStatic('fair', bandName('fair', L) + ' ×' + fmtR(1.0));
        placeBadge(trackW * 0.5);
        setChipsActive('fair');
      } else if (result && result.steady) {
        moveTip(trackW * 0.5, 0.25);
        if (els.hitmark) els.hitmark.hidden = true;
        setBadgeStatic('good', bandName('good', L) + ' ×' + fmtR(1.5));
        placeBadge(trackW * 0.5);
        setChipsActive('good');
      } else {
        // timeout
        if (els.tip) els.tip.style.opacity = '0.25';
        if (els.hitmark) els.hitmark.hidden = true;
        setBadgeStatic('miss', bandName('miss', L) + ' ×' + fmtR(0.6));
        placeBadge(trackW * 0.5);
        setChipsActive('miss');
      }
    }

    // ── 结果卡 HTML ───────────────────────────────────────────────────────────
    function stampHtml(band, name, shape) {
      return '<span class="kj3r__stamp" data-band="' + band + '">' +
        '<i class="kj3r__shape kj3r__shape--' + shape + '" aria-hidden="true"></i>' +
        '<span class="kj3r__stamp-name">' + esc(name) + '</span>' +
        '</span>';
    }

    function zoneLabel(zone) {
      return bandName(zone, L);
    }

    function buildResultHtml(res) {
      var isEn = L === 'en';
      var band = res.band;
      var info = BANDS[band] || BANDS.miss;
      var name = bandName(band, L);
      var hw = ctx.halfWidths;
      var hm = ctx.halfMs;
      var zoneForBound = band === 'miss' ? 'fair' : band;
      var hwPct = fmtPct(hw[zoneForBound] * 100);
      var hwMs = fmtMs(hm[zoneForBound]);
      var html = '';
      var isSpecial = res.steady || res.skip;

      // 顶部印章 + 倍率
      var titleName = res.steady ? T.steadyTitle : (res.skip ? T.skipTitle : name);
      var stampShape = res.steady ? 'band' : (res.skip ? 'hatch' : info.shape);
      var isDianshi = !!ctx.dianshi;
      var mult = isDianshi ? ('d +' + (res.dianshiD != null ? res.dianshiD : 0)) : ('×' + fmtR(res.r));
      html += '<div class="kj3r__res-head">' + stampHtml(res.steady ? 'good' : band, titleName, stampShape) +
        '<span class="kj3r__res-mult" data-band="' + (res.steady ? 'good' : band) + '">' + mult + '</span>' +
        (res.steady ? '<span class="kj3r__res-sub">' + esc(T.steadySub) + '</span>' : '') +
        (res.skip ? '<span class="kj3r__res-sub">' + esc(L === 'en' ? 'Edge ×1.0' : '偏锋 ×1.0') + '</span>' : '') +
        (isDianshi ? '<span class="kj3r__res-sub">' + esc(T.dianshiSub) + '</span>' : '') +
        '</div>';

      // 误差行
      var errLine = '';
      var explainLine = '';
      if (res.steady) {
        explainLine = T.steadyExplain;
      } else if (res.skip) {
        explainLine = T.skipExplain;
      } else if (res.timeout) {
        errLine = T.noPress;
        explainLine = T.explainTimeout(hwPct, hwMs);
      } else {
        var absMs = Math.abs(res.ms);
        var pct = fmtNum(res.d * 100, 2);
        if (absMs < 0.05) errLine = T.centerHit;
        else errLine = T.pressedErr(res.early ? T.early : T.late, fmtNum(absMs, 1), pct);
        if (band === 'miss') explainLine = T.explainMiss(pct, hwPct, hwMs);
        else explainLine = T.explain(pct, name, fmtR(res.r), zoneLabel(zoneForBound), hwPct, hwMs);
      }
      if (errLine) html += '<div class="kj3r__res-err">' + esc(errLine) + '</div>';
      if (explainLine) html += '<div class="kj3r__res-explain">' + esc(explainLine) + '</div>';

      // 校准提示
      if (ctx.calibrationMs !== 0 && !res.steady && !res.skip && !res.timeout) {
        var rawAbs = Math.abs(res.rawMs != null ? res.rawMs : 0);
        var rawDir = res.rawMs < 0 ? T.early : T.late;
        html += '<div class="kj3r__res-calib">' + esc(T.calibNote(ctx.calibrationMs, rawDir, fmtNum(rawAbs, 1))) + '</div>';
      }

      // 近失
      if (res.nearMiss) {
        html += '<div class="kj3r__nearmiss"><i class="kj3r__shape kj3r__shape--' + (BANDS[res.nearMiss.band] || BANDS.miss).shape + '" aria-hidden="true"></i>' +
          esc(T.nearMiss(fmtNum(res.nearMiss.diffMs, 1), bandName(res.nearMiss.band, L))) + '</div>';
      }

      // 明细行
      var lines = [];
      // 朱批签 / 升签
      var upLine = '';
      if (isDianshi) {
        upLine = '';
      } else if (res.upgrade && res.upgrade.eligible) {
        if (ctx.ticket) {
          var tk = ctx.ticket;
          if (res.upgrade.applied && tk.upgradeToName) upLine = T.upgradeTicketApplied(tk.name, tk.upgradeToName);
          else if (tk.alreadyTop) upLine = T.upgradeTicketTop(tk.name);
          else if (!res.upgrade.allowed) upLine = T.upgradeTicketUsed(tk.name);
          else upLine = T.upgradeTicketNo(tk.name);
        } else {
          upLine = res.upgrade.allowed ? T.upgradeNoTicket : T.upgradeNoTicketUsed;
        }
      } else if (ctx.ticket && !res.steady && !res.skip) {
        upLine = T.upgradeTicketNo(ctx.ticket.name);
      }
      if (upLine) lines.push(upLine);

      // 连笔
      if (!res.steady && !res.skip && ctx.combo.eligible) {
        if (res.combo.applied) lines.push(T.comboApplied(name, fmtR(res.r), fmtNum(res.combo.rEffective, 2)));
        else if (!res.timeout) lines.push(T.comboBroken);
      }

      // 文思倍率
      if (res.rws) {
        var note = rwsNote(res.rws);
        lines.push(T.rwsResult(fmtNum(res.rws.rwsBefore, 3), fmtNum(res.rws.rwsAfter, 3), fmtSigned(res.rws.rSumAfter), note));
      }

      // 殿试读卷：d 已在大号倍率位与副标展示（避免重复）

      if (lines.length) {
        html += '<ul class="kj3r__res-lines">';
        for (var i = 0; i < lines.length; i++) html += '<li>' + esc(lines[i]) + '</li>';
        html += '</ul>';
      }

      // 下一步提示（非练习）
      var tipLine = '';
      if (!res.steady && !res.skip && !isDianshi) {
        if (res.timeout || band === 'miss') tipLine = T.hintMissKey;
        else if (band === 'perfect') tipLine = T.hintPerfect;
        else if (band === 'great') tipLine = T.hintGreat.replace('{p}', fmtNum(hm.perfect, 1));
        else if (band === 'good') tipLine = T.hintGood.replace('{p}', fmtNum(hm.great, 1));
        else if (band === 'fair') tipLine = T.hintFair.replace('{p}', fmtNum(hm.good, 1));
      }
      if (tipLine && !isPractice) html += '<div class="kj3r__res-tip">' + esc(tipLine) + '</div>';

      // 练习按钮 / 下一步
      if (isPractice) {
        if (practiceStage === 'result') {
          html += '<div class="kj3r__pbtns">' +
            '<button type="button" class="kj3r__pbtn kj3r__pbtn--primary" data-kj3r-practice-retry data-kj3r-control>' +
              '<span>' + esc(T.retry) + '</span><kbd>' + esc(T.retryKbd) + '</kbd></button>' +
            '<button type="button" class="kj3r__pbtn kj3r__pbtn--ghost" data-kj3r-practice-finish data-kj3r-control>' +
              '<span>' + esc(T.finish) + '</span><kbd>' + esc(T.finishKbd) + '</kbd></button>' +
            '</div>' +
            '<div class="kj3r__res-next">' + esc(T.practiceHint) + '</div>';
        }
      } else {
        var nextLine;
        if (res.timeout && ctx.dianshi) nextLine = T.nextDianshi;
        else if (ctx.dianshi) nextLine = T.nextDianshi;
        else if (ctx.strokeIndex + 1 <= ctx.windowStrokes) nextLine = T.nextStroke(ctx.strokeIndex + 1, ctx.windowStrokes);
        else nextLine = T.nextSettle;
        html += '<div class="kj3r__res-next">' + esc(nextLine) + '</div>';
      }

      return '<div class="kj3r__res-inner" data-band="' + (res.steady ? 'good' : band) + '">' +
        '<div class="kj3r__burst" aria-hidden="true">' +
          '<span class="kj3r__burst-ring"></span>' +
          '<span class="kj3r__burst-petal kj3r__burst-petal--1"></span>' +
          '<span class="kj3r__burst-petal kj3r__burst-petal--2"></span>' +
          '<span class="kj3r__burst-petal kj3r__burst-petal--3"></span>' +
          '<span class="kj3r__burst-petal kj3r__burst-petal--4"></span>' +
          '<span class="kj3r__burst-petal kj3r__burst-petal--5"></span>' +
          '<span class="kj3r__burst-petal kj3r__burst-petal--6"></span>' +
        '</div>' +
        html + '</div>';
    }

    function buildSummaryHtml() {
      var stats = summarizeErrors(attempts, ctx.calibrationMs);
      var hitPct = fmtNum(stats.hitRate * 100, 0);
      var sug = stats.suggestedCalibMs;
      var dir = sug > ctx.calibrationMs ? T.late : T.early;
      var html = '<div class="kj3r__res-inner kj3r__summary" data-band="perfect">' +
        '<div class="kj3r__summary-head">' +
          '<span class="kj3r__stamp" data-band="perfect"><i class="kj3r__shape kj3r__shape--diamond" aria-hidden="true"></i><span class="kj3r__stamp-name">' + esc(T.practiceDoneTitle(stats.count)) + '</span></span>' +
        '</div>' +
        '<div class="kj3r__stats">' +
          '<div class="kj3r__stat">' + esc(T.statHit(stats.hits, stats.count, hitPct, stats.bands.perfect)) + '</div>' +
          '<div class="kj3r__stat">' + esc(T.statErr(fmtSigned(stats.biasMs), fmtNum(stats.meanAbsMs, 1), fmtNum(stats.p50AbsMs, 1), fmtNum(stats.p90AbsMs, 1))) + '</div>' +
          '<div class="kj3r__stat kj3r__stat--calib">' + esc(T.statCalib(sug, dir)) + '</div>' +
        '</div>' +
        '<div class="kj3r__pbtns"><button type="button" class="kj3r__pbtn kj3r__pbtn--primary" data-kj3r-practice-finish data-kj3r-control>' +
          '<span>' + esc(T.done) + '</span><kbd>' + esc(T.doneKbd) + '</kbd></button></div>' +
        '<div class="kj3r__res-next">' + esc(T.statCalibNote) + '</div>' +
        '</div>';
      return html;
    }

    function announceResult(res) {
      var name = bandName(res.band, L);
      if (res.steady) return T.liveSteady;
      if (res.skip) return T.liveSkip;
      if (res.timeout) {
        var s0 = T.liveTimeout;
        if (res.dianshiD != null) s0 += ' ' + T.liveDianshi(res.dianshiD);
        if (isPractice) s0 += ' ' + T.livePracticeRetry;
        return s0;
      }
      var dir = res.early ? T.early : T.late;
      var msTxt = fmtNum(Math.abs(res.ms), 1);
      var pct = fmtNum(res.d * 100, 2);
      var s = T.liveResult(name, fmtR(res.r), dir, msTxt, pct);
      if (res.band === 'miss') s += T.liveMissTail;
      if (res.upgrade && res.upgrade.eligible && !ctx.dianshi) {
        if (ctx.ticket) {
          var tk = ctx.ticket;
          if (res.upgrade.applied && tk.upgradeToName) s += T.liveUpgrade(T.upgradeTicketApplied(tk.name, tk.upgradeToName));
          else if (tk.alreadyTop) s += T.liveUpgrade(T.upgradeTicketTop(tk.name));
          else if (!res.upgrade.allowed) s += T.liveUpgrade(T.upgradeTicketUsed(tk.name));
        } else {
          s += T.liveUpgrade(res.upgrade.allowed ? T.upgradeNoTicket : T.upgradeNoTicketUsed);
        }
      }
      if (res.combo.applied) s += T.liveCombo(name, fmtR(res.r), fmtNum(res.combo.rEffective, 2));
      if (res.rws) s += T.liveRws(fmtNum(res.rws.rwsAfter, 3));
      if (res.dianshiD != null) s += T.liveDianshi(res.dianshiD);
      if (isPractice) s += ' ' + T.livePracticeRetry;
      return s;
    }

    // ── 状态切换 ──────────────────────────────────────────────────────────────
    function showOnly(which) {
      var bar = which === 'bar';
      var frozen = which === 'result' || which === 'summary';
      if (els.actions) els.actions.hidden = !bar;
      if (els.result) els.result.hidden = !frozen;
      if (els.paused) els.paused.hidden = which !== 'paused';
      if (els.instr) els.instr.hidden = frozen || which === 'paused';
      if (els.stage) els.stage.classList.toggle('is-dim', !bar && which !== 'paused');
      if (els.chipsWrap) els.chipsWrap.classList.toggle('is-dim', !bar && which !== 'paused');
      if (els.meta) els.meta.classList.toggle('is-dim', !bar && which !== 'paused');
      if (els.pauseBtn) els.pauseBtn.style.display = bar ? '' : 'none';
      if (els.skipBtn) els.skipBtn.style.display = bar ? '' : 'none';
    }

    function resetToBar() {
      stopRaf();
      clearTimers();
      locked = false;
      paused = false;
      phase = 'ready';
      currentResult = null;
      lastLiveBand = '';
      lastMetaBand = '';
      if (els.result) { els.result.hidden = true; els.result.innerHTML = ''; }
      if (els.paused) els.paused.hidden = true;
      if (els.hitmark) els.hitmark.hidden = true;
      if (els.tip) els.tip.style.opacity = '1';
      if (els.halo) els.halo.style.opacity = '0';
      for (var i = 0; i < els.ghosts.length; i++) if (els.ghosts[i]) els.ghosts[i].style.opacity = '0';
      root.setAttribute('data-phase', 'ready');
      root.setAttribute('data-band', '');
      root.setAttribute('data-live-band', '');
      root.removeAttribute('data-t0');
      setChipsActive('');
      setBadgeStatic('', T.readyInstr);
      placeBadge(0);
      showOnly('bar');
      applyHeader();
      if (els.instr) els.instr.textContent = T.readyInstr;
      if (els.pressSub) els.pressSub.textContent = '';
      measure();
      moveTip(0, 1);
    }

    function beginReady() {
      resetToBar();
      var h = headerTexts();
      var liveText;
      if (isPractice) liveText = T.liveReadyPractice(attemptIndex, targetCount || 0);
      else if (ctx.dianshi) liveText = T.liveReadyDianshi;
      else liveText = T.liveReady(ctx.strokeIndex, ctx.windowStrokes);
      void h;
      say(liveText);
      try { if (els.pressBtn && typeof els.pressBtn.focus === 'function') els.pressBtn.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
      timers.ready = setTimeout(function () {
        timers.ready = 0;
        if (destroyed || finished || paused || phase !== 'ready') return;
        beginSweep();
      }, PREROLL_MS);
    }

    function beginSweep() {
      if (destroyed || finished) return;
      phase = 'sweep';
      locked = false;
      paused = false;
      t0 = nowMs();
      root.setAttribute('data-phase', 'sweep');
      root.setAttribute('data-t0', String(t0));
      if (els.instr) els.instr.textContent = T.instruction;
      setBadgeStatic('', '—');
      if (els.badge) els.badge.setAttribute('data-band', '');
      setChipsActive('');
      lastLiveBand = '';
      lastMetaBand = '';
      measure();
      playSfx(ctx, 'reaction-start');
      say(T.liveSweep);
      timers.timeout = setTimeout(function () {
        timers.timeout = 0;
        if (destroyed || finished || paused || phase !== 'sweep' || locked) return;
        finishTimeout();
      }, ctx.sweepMs + 24);
      startRaf();
    }

    function scheduleFeedbackDelay(res) {
      if (isFiniteNum(opts.feedbackMs)) return Math.max(0, Number(opts.feedbackMs));
      if (ctx.reducedMotion) {
        if (res.steady) return FEEDBACK.steadyReduced;
        if (res.skip) return FEEDBACK.skipReduced;
        if (res.band === 'perfect') return FEEDBACK.reducedPerfect;
        if (res.timeout || res.band === 'miss') return FEEDBACK.reducedMiss;
        return FEEDBACK.reducedBase;
      }
      if (res.steady) return FEEDBACK.steady;
      if (res.skip) return FEEDBACK.skip;
      if (res.band === 'perfect') return FEEDBACK.perfect;
      if (res.timeout || res.band === 'miss') return FEEDBACK.miss;
      return FEEDBACK.base;
    }

    function presentResult(res, meta) {
      if (destroyed || finished) return;
      meta = meta || {};
      currentResult = res;
      locked = true;
      paused = false;
      stopRaf();
      if (timers.timeout) { try { clearTimeout(timers.timeout); } catch (e) { /* ignore */ } timers.timeout = 0; }
      if (timers.ready) { try { clearTimeout(timers.ready); } catch (e) { /* ignore */ } timers.ready = 0; }
      phase = 'feedback';
      if (res.band === 'perfect' && !res.steady && !res.skip) {
        // 神来
      }
      root.setAttribute('data-band', res.band);
      root.setAttribute('data-phase', 'feedback');
      if (els.instr) els.instr.hidden = true;
      freezePointerAt(res, meta.elapsed);
      renderMetaFinal(res);
      // 练习阶段判定
      if (isPractice) {
        attempts.push(res);
        practiceStage = (targetCount > 0 && attempts.length >= targetCount) ? 'summary' : 'result';
      }
      if (els.result) {
        els.result.hidden = false;
        if (isPractice && practiceStage === 'summary') {
          els.result.innerHTML = buildSummaryHtml();
          root.setAttribute('data-phase', 'summary');
        } else {
          els.result.innerHTML = buildResultHtml(res);
        }
      }
      showOnly(isPractice && practiceStage === 'summary' ? 'summary' : 'result');
      if (els.paused) els.paused.hidden = true;
      // 声音/触觉
      if (res.steady) playSfx(ctx, 'reaction-steady');
      else if (res.skip) playSfx(ctx, 'reaction-skip');
      else if (res.band === 'perfect') { playSfx(ctx, 'reaction-perfect'); vibrate(ctx, 14); }
      else if (res.band === 'great') { playSfx(ctx, 'reaction-great'); vibrate(ctx, 8); }
      else if (res.band === 'good') playSfx(ctx, 'reaction-good');
      else if (res.band === 'fair') playSfx(ctx, 'reaction-fair');
      else playSfx(ctx, 'reaction-miss');
      // 播报 + 回调
      if (isPractice && practiceStage === 'summary') {
        var st = summarizeErrors(attempts, ctx.calibrationMs);
        say(T.livePracticeDone(st.count, st.hits, st.suggestedCalibMs));
      } else {
        say(announceResult(res));
      }
      try {
        if (typeof opts.onResult === 'function') opts.onResult(res);
        if (isPractice && typeof opts.onAttempt === 'function') opts.onAttempt(res, attempts.length);
      } catch (e) { /* callback errors must not break flow */ }
      // 焦点
      try {
        if (isPractice) {
          var focusSel = practiceStage === 'summary' ? '[data-kj3r-practice-finish]' : '[data-kj3r-practice-retry]';
          var fb = els.result ? els.result.querySelector(focusSel) : null;
          if (fb) fb.focus({ preventScroll: true });
          else if (root) root.focus({ preventScroll: true });
        } else {
          if (root) root.focus({ preventScroll: true });
        }
      } catch (e) { /* ignore */ }
      // 单次 run：延迟收束；练习：等待用户
      if (!isPractice) {
        var delay = scheduleFeedbackDelay(res);
        timers.feedback = setTimeout(function () {
          timers.feedback = 0;
          finishWithResult(res);
        }, delay);
      }
    }

    function finishWithResult(res) {
      if (finished || destroyed) return;
      finished = true;
      cleanup();
      if (hooks && typeof hooks.onFinish === 'function') hooks.onFinish(res);
    }

    function finishPractice() {
      if (finished || destroyed) return;
      var last = attempts.length ? attempts[attempts.length - 1] : null;
      var stats = summarizeErrors(attempts, ctx.calibrationMs);
      var out = Object.assign({}, last || makeSteadyResult(ctx, 'skip'), {
        practice: true,
        attempts: attempts.slice(),
        stats: stats
      });
      if (last) out.cancelled = false;
      finishWithResult(out);
    }

    function makePracticeFinalCancelled() {
      var res = makeCancelledResult(ctx);
      res.practice = true;
      res.attempts = attempts.slice();
      res.stats = summarizeErrors(attempts, ctx.calibrationMs);
      return res;
    }

    // ── 交互逻辑 ──────────────────────────────────────────────────────────────
    function startAttempt() {
      if (destroyed || finished) return;
      attemptIndex += 1;
      resetToBar();
      if (ctx.action === 'steady' || ctx.action === 'auto') {
        var rs = makeSteadyResult(ctx, ctx.action === 'auto' ? 'auto' : 'steady');
        rs.practice = ctx.practice;
        presentResult(rs, {});
        return;
      }
      if (ctx.action === 'skip') {
        var rk = makeSteadyResult(ctx, 'skip');
        rk.practice = ctx.practice;
        presentResult(rk, {});
        return;
      }
      beginReady();
    }

    function handlePress(ev, source) {
      if (destroyed || finished) return;
      if (paused) { resume(); return; }
      if (phase === 'paused') { resume(); return; }
      if (phase === 'ready') { return; } // 起手忽略且不锁定
      if (phase === 'steady') { finishSteadyNow(); return; }
      if (phase === 'feedback' || phase === 'summary') {
        if (isPractice) {
          if (practiceStage === 'result') startAttempt();
          else finishPractice();
        }
        return;
      }
      if (phase !== 'sweep' || locked) return;
      var now = nowMs();
      var ts = pickEventTime(ev && ev.timeStamp, now);
      var elapsed = ts - t0;
      if (elapsed < 0) return; // 起手内事件（时间戳早于 t0）→ 忽略、不锁定
      if (elapsed >= ctx.sweepMs) { finishTimeout(); return; }
      locked = true;
      stopRaf();
      if (timers.timeout) { try { clearTimeout(timers.timeout); } catch (e) { /* ignore */ } timers.timeout = 0; }
      var res = judgeElapsed(ctx, elapsed);
      res.source = source || 'keyboard';
      res.assist = ctx.assistMark;
      res.practice = ctx.practice;
      presentResult(res, { elapsed: elapsed, pressed: true });
    }

    function finishTimeout() {
      if (destroyed || finished || locked || phase !== 'sweep') return;
      locked = true;
      stopRaf();
      if (timers.timeout) { try { clearTimeout(timers.timeout); } catch (e) { /* ignore */ } timers.timeout = 0; }
      var res = makeTimeoutResult(ctx, 'timeout');
      res.assist = ctx.assistMark;
      res.practice = ctx.practice;
      presentResult(res, { timeout: true });
    }

    function finishSteadyNow() {
      if (phase !== 'steady' || !currentResult) return;
      if (timers.feedback) { try { clearTimeout(timers.feedback); } catch (e) { /* ignore */ } timers.feedback = 0; }
      if (isPractice) {
        // 练习中的稳写卡片：直接推进（或完成）
        if (practiceStage === 'summary') finishPractice();
        else startAttempt();
        return;
      }
      finishWithResult(currentResult);
    }

    function pause(reason) {
      if (destroyed || finished) return;
      if (phase !== 'ready' && phase !== 'sweep') return;
      if (paused) return;
      paused = true;
      if (timers.ready) { try { clearTimeout(timers.ready); } catch (e) { /* ignore */ } timers.ready = 0; }
      if (timers.timeout) { try { clearTimeout(timers.timeout); } catch (e) { /* ignore */ } timers.timeout = 0; }
      stopRaf();
      root.setAttribute('data-phase', 'paused');
      if (els.instr) els.instr.hidden = true;
      showOnly('paused');
      if (els.pausedSub) els.pausedSub.textContent = reason === 'hidden' || reason === 'blur' ? T.pausedSub : T.pausedSubShort;
      say(T.livePaused);
      playSfx(ctx, 'reaction-pause');
      try { if (els.resumeBtn && typeof els.resumeBtn.focus === 'function') els.resumeBtn.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
      try { if (typeof opts.onPause === 'function') opts.onPause({ reason: reason || 'esc' }); } catch (e) { /* ignore */ }
    }

    function resume() {
      if (destroyed || finished || !paused) return;
      paused = false;
      if (els.paused) els.paused.hidden = true;
      playSfx(ctx, 'reaction-resume');
      say(T.liveResumed);
      try { if (typeof opts.onResume === 'function') opts.onResume({}); } catch (e) { /* ignore */ }
      // 从预备重来（不判负、不利用暂停）
      beginReady();
    }

    function doSkip() {
      if (destroyed || finished) return;
      if (paused || phase === 'paused') { resume(); return; }
      if (phase !== 'ready' && phase !== 'sweep') return;
      stopRaf();
      clearTimers();
      locked = true;
      var res = makeSteadyResult(ctx, 'skip');
      res.practice = ctx.practice;
      res.assist = true;
      presentResult(res, {});
    }

    // ── 事件绑定 ──────────────────────────────────────────────────────────────
    function onRootPointerDown(ev) {
      if (destroyed || finished) return;
      if (ev.type === 'pointerdown') {
        if (ev.button !== undefined && ev.button !== 0) return;
        if (ev.isPrimary === false) return;
      } else if (ev.type === 'mousedown') {
        if (ev.button !== 0) return;
      }
      var target = ev.target;
      if (target && target.closest && target.closest('[data-kj3r-control]')) return;
      if (ev.cancelable) { try { ev.preventDefault(); } catch (e) { /* ignore */ } }
      handlePress(ev, 'pointer');
    }

    function onRootClick(ev) {
      if (destroyed || finished) return;
      var target = ev.target;
      var ctrl = target && target.closest ? target.closest('[data-kj3r-control]') : null;
      if (!ctrl) return;
      if (ctrl.hasAttribute('data-kj3r-practice-retry')) {
        if (isPractice && phase === 'feedback' && practiceStage === 'result') startAttempt();
        return;
      }
      if (ctrl.hasAttribute('data-kj3r-practice-finish')) {
        if (isPractice && (phase === 'feedback' || phase === 'summary')) finishPractice();
        return;
      }
      if (ctrl.hasAttribute('data-kj3r-resume')) { resume(); return; }
      if (ctrl.hasAttribute('data-kj3r-pause')) {
        if (paused || phase === 'paused') resume();
        else if (phase === 'ready' || phase === 'sweep') pause('button');
        return;
      }
      if (ctrl.hasAttribute('data-kj3r-skip')) { doSkip(); return; }
    }

    function onKeyDown(ev) {
      if (destroyed || finished) return;
      if (ev.isComposing) return;
      var key = ev.key;
      var code = ev.code;
      var isSpace = key === ' ' || key === 'Spacebar' || code === 'Space';
      var isEnter = key === 'Enter' || code === 'Enter' || code === 'NumpadEnter';
      var isUp = key === 'ArrowUp' || code === 'ArrowUp';
      var isEsc = key === 'Escape' || key === 'Esc';
      var isTab = key === 'Tab' || code === 'Tab';
      if (isTab) { trapTab(ev); return; }
      if (isEsc) {
        if (ev.repeat) return;
        ev.preventDefault();
        if (ev.stopPropagation) ev.stopPropagation();
        if (typeof ev.stopImmediatePropagation === 'function') ev.stopImmediatePropagation();
        if (paused || phase === 'paused') resume();
        else if (phase === 'ready' || phase === 'sweep') pause('esc');
        else if (phase === 'steady') finishSteadyNow();
        else if (isPractice && (phase === 'feedback' || phase === 'summary')) finishPractice();
        return;
      }
      if (!(isSpace || isEnter || isUp)) return;
      if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
      var target = ev.target;
      var ctrl = target && target.closest ? target.closest('[data-kj3r-control]') : null;
      if (ctrl) return; // 让真实按钮走原生 click（Space 在 keyup / Enter 在 keydown）
      if (ev.repeat) {
        if (ev.cancelable) { try { ev.preventDefault(); } catch (e) { /* ignore */ } }
        return;
      }
      if (ev.cancelable) { try { ev.preventDefault(); } catch (e) { /* ignore */ } }
      if (ev.stopPropagation) ev.stopPropagation();
      if (typeof ev.stopImmediatePropagation === 'function') ev.stopImmediatePropagation();
      handlePress(ev, 'keyboard');
    }

    function trapTab(ev) {
      if (!root) return;
      var nodes = Array.prototype.slice.call(root.querySelectorAll('button:not([hidden]):not([disabled]), [href], [tabindex]:not([tabindex="-1"])')).filter(function (el) {
        if (el.hidden) return false;
        try { return el.offsetParent !== null || el === doc.activeElement; } catch (e) { return true; }
      });
      if (!nodes.length) { ev.preventDefault(); try { root.focus(); } catch (e) { /* ignore */ } return; }
      ev.preventDefault();
      var idx = nodes.indexOf(doc.activeElement);
      var next;
      if (ev.shiftKey) next = nodes[(idx <= 0 ? nodes.length : idx) - 1];
      else next = nodes[(idx + 1) % nodes.length];
      try { next.focus({ preventScroll: true }); } catch (e) { try { next.focus(); } catch (e2) { /* ignore */ } }
    }

    function onVisChange() {
      if (destroyed || finished) return;
      if (doc.hidden) pause('hidden');
    }
    function onWinBlur() {
      if (destroyed || finished) return;
      if (phase === 'ready' || phase === 'sweep') pause('blur');
    }
    function onResize() {
      if (destroyed || finished) return;
      measure();
      if (phase === 'ready' && !paused) moveTip(0, 1);
    }
    function onPageHide() {
      if (destroyed || finished) return;
      if (phase === 'ready' || phase === 'sweep' || phase === 'paused' || phase === 'steady' || phase === 'feedback') {
        sessionCancel();
      }
    }

    function bindEvents() {
      on(root, 'click', onRootClick);
      if (win.PointerEvent) on(root, 'pointerdown', onRootPointerDown);
      else {
        on(root, 'mousedown', onRootPointerDown);
        on(root, 'touchstart', onRootPointerDown, { passive: false });
      }
      on(win, 'keydown', onKeyDown, true);
      on(win, 'resize', onResize);
      on(win, 'orientationchange', onResize);
      on(win, 'blur', onWinBlur);
      on(win, 'pagehide', onPageHide);
      on(doc, 'visibilitychange', onVisChange);
    }

    function unbindEvents() {
      for (var i = 0; i < bound.length; i++) {
        var b = bound[i];
        try { b.target.removeEventListener(b.type, b.fn, b.opt); } catch (e) { /* ignore */ }
      }
      bound = [];
    }

    // ── 清理 ──────────────────────────────────────────────────────────────────
    function cleanup() {
      if (destroyed) return;
      destroyed = true;
      stopRaf();
      clearTimers();
      unbindEvents();
      try { if (root && root.parentNode) root.parentNode.removeChild(root); } catch (e) { /* ignore */ }
      root = null;
      els = {};
      // 还原焦点
      try {
        if (previousFocus && doc.contains(previousFocus) && typeof previousFocus.focus === 'function') {
          previousFocus.focus({ preventScroll: true });
        }
      } catch (e) { /* ignore */ }
      previousFocus = null;
    }

    function sessionCancel() {
      if (finished || destroyed) return;
      stopRaf();
      clearTimers();
      var res;
      if (isPractice) res = makePracticeFinalCancelled();
      else res = makeCancelledResult(ctx);
      finished = true;
      cleanup();
      try { if (typeof opts.onCancel === 'function') opts.onCancel(res); } catch (e) { /* ignore */ }
      if (hooks && typeof hooks.onFinish === 'function') hooks.onFinish(res);
    }

    // ── 启动 ──────────────────────────────────────────────────────────────────
    function start() {
      try {
        mountDom();
        bindEvents();
        measure();
        // 在 user activation 内（若 run 由点击/按键触发）先尝试解锁 KJ3Audio；幂等、失败静默
        if (ctx.sound) {
          try {
            var A0 = global.KJ3Audio;
            if (A0 && typeof A0.init === 'function') A0.init();
          } catch (e0) { /* ignore */ }
        }
        // 让覆盖层先完成首帧绘制，再在预备期（0.4s）内预热音频上下文，避免指针扫过时卡主线程
        try { setTimeout(function () { prewarmAudio(ctx); }, 24); } catch (e) { /* ignore */ }
        if (typeof opts.onStart === 'function') {
          try { opts.onStart({ geometry: geometryFromCtx(ctx), spec: Object.assign({}, ctx.rawSpec), practice: isPractice }); } catch (e) { /* ignore */ }
        }
        if (isPractice) {
          attemptIndex = 0;
          attempts = [];
          startAttempt();
        } else {
          startAttempt();
        }
      } catch (err) {
        cleanup();
        if (hooks && typeof hooks.onError === 'function') hooks.onError(err);
        else throw err;
      }
    }

    // 取消（供外部）
    function cancel() { sessionCancel(); }
    function destroy() { if (!destroyed) { if (!finished) { finished = true; } cleanup(); } }

    return { start: start, cancel: cancel, destroy: destroy };
  }

  // ────────────────────────────────────────────────────────────────────────────
  // 9. 开发/试玩面板 mountDemo(el)
  // ────────────────────────────────────────────────────────────────────────────
  function mountDemo(el) {
    if (!canUseDom()) throw new Error('KJ3Reactions.mountDemo requires a DOM');
    var host = typeof el === 'string' ? global.document.querySelector(el) : el;
    if (!host) throw new Error('KJ3Reactions.mountDemo: target not found');
    var L = getSettings().lang || 'zh';
    var TXT = {
      zh: {
        title: '反应条 · 试玩与校准',
        sub: '方案 A：单程 T、往返 2T、墨心经过 2 次；首按锁定；起手 0.4s；失手不破卷。',
        run: '开始一笔（正式流程演示）',
        practice: '练习 3 次',
        calibrate: '校准 8 次（自动应用建议）',
        cancel: '取消当前',
        reset: '重置设置',
        session: '场次', tier: '难度档位', paperTier: '卷阶', posture: '姿态', ticket: '本笔签',
        ticketNone: '不传签（仅升签提示）', comboToggle: '连笔就绪', strokeIndex: '窗口第几笔', windowStrokes: '窗口笔数',
        assist: '稳写辅助', wide: '放大判定区 ×1.35', slow: '减速指针 ×1.20', reduced: '减少动效', colorblind: '色盲友好',
        sound: '音效', showSkip: '显示跳过按钮', calibration: '校准 ±ms',
        log: '结果记录', emptyLog: '还没有记录。点击“开始一笔”或“练习 3 次”。',
        result: '结果', settings: '当前设置', hostNote: '反应条覆盖层会挂在页面 body 上（z-index 1200）。',
        calibrationApplied: '已应用建议校准：', practiceDone: '练习完成：', params: '实时参数'
      },
      en: {
        title: 'Reaction Bar · Playtest & Calibration',
        sub: 'Plan A: one-way T, round trip 2T, 2 centre passes; first press locks; 0.4s ready; a miss never ruins the scroll.',
        run: 'Play one stroke (real flow)',
        practice: 'Practice ×3',
        calibrate: 'Calibrate ×8 (auto-apply)',
        cancel: 'Cancel active',
        reset: 'Reset settings',
        session: 'Session', tier: 'Skill tier', paperTier: 'Paper tier', posture: 'Posture', ticket: 'Slip preview',
        ticketNone: 'No slip (upgrade hint only)', comboToggle: 'Combo ready', strokeIndex: 'Stroke index', windowStrokes: 'Window strokes',
        assist: 'Steady assist', wide: 'Wider window ×1.35', slow: 'Slower pointer ×1.20', reduced: 'Reduced motion', colorblind: 'Colorblind friendly',
        sound: 'Sound', showSkip: 'Show skip button', calibration: 'Calibration ±ms',
        log: 'Result log', emptyLog: 'No records yet. Click “Play one stroke” or “Practice ×3”.',
        result: 'Result', settings: 'Current settings', hostNote: 'The overlay mounts on document.body (z-index 1200).',
        calibrationApplied: 'Suggested calibration applied: ', practiceDone: 'Practice complete: ', params: 'Live parameters'
      }
    }[L];
    host.innerHTML = '' +
      '<section class="kj3d">' +
        '<div class="kj3d__main">' +
          '<header class="kj3d__head"><h2>' + esc(TXT.title) + '</h2><p>' + esc(TXT.sub) + '</p></header>' +
          '<div class="kj3d__actions">' +
            '<button type="button" class="kj3d__btn kj3d__btn--primary" data-demo-run>' + esc(TXT.run) + '</button>' +
            '<button type="button" class="kj3d__btn" data-demo-practice>' + esc(TXT.practice) + '</button>' +
            '<button type="button" class="kj3d__btn" data-demo-calibrate>' + esc(TXT.calibrate) + '</button>' +
            '<button type="button" class="kj3d__btn" data-demo-cancel>' + esc(TXT.cancel) + '</button>' +
          '</div>' +
          '<div class="kj3d__params" data-demo-params></div>' +
          '<div class="kj3d__logwrap"><h3>' + esc(TXT.log) + '</h3><div class="kj3d__log" data-demo-log><p class="kj3d__empty">' + esc(TXT.emptyLog) + '</p></div></div>' +
          '<p class="kj3d__note">' + esc(TXT.hostNote) + '</p>' +
        '</div>' +
        '<aside class="kj3d__side">' +
          '<h3>' + esc(TXT.settings) + '</h3>' +
          '<div class="kj3d__grid">' +
            '<label>' + esc(TXT.session) + '<select data-demo-session><option value="1">S1 · 1500ms</option><option value="2">S2 · 1300ms</option><option value="3">S3 · 1150ms</option></select></label>' +
            '<label>' + esc(TXT.paperTier) + '<input type="number" min="0" max="30" step="1" value="0" data-demo-tier></label>' +
            '<label>' + esc(TXT.posture) + '<select data-demo-posture><option value="gong">工笔 gong</option><option value="xing">行笔 xing</option><option value="dianshi">殿试搏 dianshi</option></select></label>' +
            '<label>' + esc(TXT.tier) + '<select data-demo-skill><option value="casual">casual</option><option value="standard" selected>standard</option><option value="expert">expert</option></select></label>' +
            '<label>' + esc(TXT.strokeIndex) + '<input type="number" min="1" max="9" step="1" value="1" data-demo-stroke></label>' +
            '<label>' + esc(TXT.windowStrokes) + '<input type="number" min="1" max="9" step="1" value="3" data-demo-window></label>' +
            '<label>' + esc(TXT.ticket) + '<select data-demo-ticket><option value="">' + esc(TXT.ticketNone) + '</option><option value="bai">败笔 bai</option><option value="ping">平笔 ping</option><option value="jia">佳笔 jia</option><option value="shen">神来之笔 shen</option></select></label>' +
            '<label>' + esc(TXT.calibration) + '<input type="number" min="-100" max="100" step="5" value="0" data-demo-calib></label>' +
          '</div>' +
          '<div class="kj3d__checks">' +
            '<label><input type="checkbox" data-demo-assist> ' + esc(TXT.assist) + '</label>' +
            '<label><input type="checkbox" data-demo-wide> ' + esc(TXT.wide) + '</label>' +
            '<label><input type="checkbox" data-demo-slow> ' + esc(TXT.slow) + '</label>' +
            '<label><input type="checkbox" data-demo-reduced> ' + esc(TXT.reduced) + '</label>' +
            '<label><input type="checkbox" data-demo-colorblind> ' + esc(TXT.colorblind) + '</label>' +
            '<label><input type="checkbox" data-demo-sound checked> ' + esc(TXT.sound) + '</label>' +
            '<label><input type="checkbox" data-demo-combo> ' + esc(TXT.comboToggle) + '</label>' +
            '<label><input type="checkbox" data-demo-showskip> ' + esc(TXT.showSkip) + '</label>' +
          '</div>' +
          '<button type="button" class="kj3d__btn kj3d__btn--ghost" data-demo-reset>' + esc(TXT.reset) + '</button>' +
        '</aside>' +
      '</section>';
    var q = function (sel) { return host.querySelector(sel); };
    var logEl = q('[data-demo-log]');
    var paramsEl = q('[data-demo-params]');
    var busy = false;
    function pad2(n) { return n < 10 ? '0' + n : String(n); }
    function collectSpec(overrides) {
      var ticketVal = q('[data-demo-ticket]').value;
      var ticket = ticketVal ? { tier: ticketVal } : undefined;
      var spec = {
        tier: q('[data-demo-skill]').value,
        session: Number(q('[data-demo-session]').value),
        paperTier: Number(q('[data-demo-tier]').value),
        posture: q('[data-demo-posture]').value,
        assist: !!q('[data-demo-assist]').checked,
        combo: q('[data-demo-combo]').checked ? { eligible: true } : false,
        strokeIndex: Number(q('[data-demo-stroke]').value),
        windowStrokes: Number(q('[data-demo-window]').value),
        ticket: ticket,
        calibrationMs: Number(q('[data-demo-calib]').value),
        lang: L
      };
      // 让 settings 里的辅助/校准生效（也写回 settings，模拟 UI 设置页）
      setSettings({
        assist: !!q('[data-demo-assist]').checked,
        wideWindow: !!q('[data-demo-wide]').checked,
        slowPointer: !!q('[data-demo-slow]').checked,
        reducedMotion: q('[data-demo-reduced]').checked ? true : null,
        colorblind: !!q('[data-demo-colorblind]').checked,
        sound: !!q('[data-demo-sound]').checked,
        showSkip: !!q('[data-demo-showskip]').checked,
        calibrationMs: Number(q('[data-demo-calib]').value),
        lang: L
      });
      if (overrides) Object.assign(spec, overrides);
      return spec;
    }
    function renderParams() {
      var spec = collectSpec();
      // 不写 settings 的只读预览：直接用 geometry 读取当前 settings
      var g = geometry(spec);
      var rows = [
        ['T（单程）', g.T + 'ms'], ['sweep 2T', g.sweepMs + 'ms'], ['起手', g.prerollMs + 'ms'],
        ['神来', '≤' + g.halfWidthsPct.perfect + '% · ±' + g.halfMs.perfect + 'ms'],
        ['妙笔', '≤' + g.halfWidthsPct.great + '% · ±' + g.halfMs.great + 'ms'],
        ['得中', '≤' + g.halfWidthsPct.good + '% · ±' + g.halfMs.good + 'ms'],
        ['偏锋', '≤' + g.halfWidthsPct.fair + '% · ±' + g.halfMs.fair + 'ms'],
        ['辅助', g.assist ? ('win×' + g.winScale + ' · time×' + g.timeScale + ' → 总×' + g.totalWindowScale) : '关']
      ];
      paramsEl.innerHTML = '<h3>' + esc(TXT.params) + '</h3><div class="kj3d__chips">' + rows.map(function (r) {
        return '<span class="kj3d__chip"><b>' + esc(r[0]) + '</b> ' + esc(r[1]) + '</span>';
      }).join('') + '</div>';
    }
    function appendLog(res, label) {
      if (logEl.querySelector('.kj3d__empty')) logEl.innerHTML = '';
      var item = global.document.createElement('div');
      item.className = 'kj3d__item kj3d__item--' + res.band;
      var msTxt = res.ms == null ? '—' : ((res.ms > 0 ? '+' : '') + fmtNum(res.ms, 1) + 'ms');
      var parts = [
        '<span class="kj3d__item-band">' + esc(bandName(res.band, L)) + ' ×' + fmtNum(res.r) + '</span>',
        '<span class="kj3d__item-ms">' + esc(msTxt) + '</span>',
        '<span class="kj3d__item-d">d=' + fmtNum(res.d * 100, 2) + '%</span>'
      ];
      if (res.timeout) parts.push('<span class="kj3d__item-tag">timeout</span>');
      if (res.steady) parts.push('<span class="kj3d__item-tag">steady</span>');
      if (res.skip) parts.push('<span class="kj3d__item-tag">skip</span>');
      if (res.assist) parts.push('<span class="kj3d__item-tag">assist</span>');
      if (res.rws) parts.push('<span class="kj3d__item-rws">R_ws ' + fmtNum(res.rws.rwsAfter, 3) + '</span>');
      if (res.nearMiss) parts.push('<span class="kj3d__item-near">近失 ' + fmtNum(res.nearMiss.diffMs, 1) + 'ms</span>');
      if (res.combo && res.combo.applied) parts.push('<span class="kj3d__item-combo">r_eff ' + fmtNum(res.combo.rEffective, 2) + '</span>');
      if (res.dianshiD != null) parts.push('<span class="kj3d__item-tag">d=' + res.dianshiD + '</span>');
      item.innerHTML = '<span class="kj3d__item-label">' + esc(label) + '</span>' + parts.join('');
      logEl.insertBefore(item, logEl.firstChild);
      while (logEl.children.length > 24) logEl.removeChild(logEl.lastChild);
    }
    async function doRun() {
      if (busy) return;
      busy = true;
      try {
        var spec = collectSpec();
        var res = await run(spec);
        appendLog(res, 'run');
      } catch (err) {
        appendLog({ band: 'miss', r: 0.6, d: 0, ms: null, assist: false }, 'error: ' + (err && err.message ? err.message : err));
      } finally { busy = false; }
    }
    async function doPractice(count) {
      if (busy) return;
      busy = true;
      try {
        var spec = collectSpec({ practiceCount: count });
        var res = await practice(spec);
        appendLog(res, 'practice');
        if (res && res.stats) {
          appendLog({
            band: 'perfect', r: 1, d: 0, ms: 0, assist: false,
            rws: null
          }, 'stats: hit ' + fmtNum(res.stats.hitRate * 100, 0) + '% · bias ' + fmtSigned(res.stats.biasMs) + 'ms · P50 ' + fmtNum(res.stats.p50AbsMs, 1) + 'ms · suggest ' + (res.stats.suggestedCalibMs > 0 ? '+' : '') + res.stats.suggestedCalibMs + 'ms');
          if (count === 8 && res.stats.suggestedCalibMs != null) {
            calibrate(res.stats.suggestedCalibMs);
            q('[data-demo-calib]').value = String(res.stats.suggestedCalibMs);
            appendLog({ band: 'good', r: 1.5, d: 0, ms: null, assist: true, steady: true }, TXT.calibrationApplied + (res.stats.suggestedCalibMs > 0 ? '+' : '') + res.stats.suggestedCalibMs + 'ms');
            renderParams();
          }
        }
      } catch (err) {
        appendLog({ band: 'miss', r: 0.6, d: 0, ms: null, assist: false }, 'error: ' + (err && err.message ? err.message : err));
      } finally { busy = false; }
    }
    function reassign(ev) {
      if (ev.target && ev.target.closest && ev.target.closest('.kj3d__params')) return; // 参数 chips 不触发
      if (ev.target && ev.target.closest && ev.target.closest('[data-demo-assist]')) q('[data-demo-wide]').checked = false;
      renderParams();
    }
    q('[data-demo-run]').addEventListener('click', doRun);
    q('[data-demo-practice]').addEventListener('click', function () { doPractice(3); });
    q('[data-demo-calibrate]').addEventListener('click', function () { doPractice(8); });
    q('[data-demo-cancel]').addEventListener('click', function () { cancel(); });
    q('[data-demo-reset]').addEventListener('click', function () {
      resetSettings();
      q('[data-demo-assist]').checked = false;
      q('[data-demo-wide]').checked = false;
      q('[data-demo-slow]').checked = false;
      q('[data-demo-reduced]').checked = false;
      q('[data-demo-colorblind]').checked = false;
      q('[data-demo-sound]').checked = true;
      q('[data-demo-combo]').checked = false;
      q('[data-demo-showskip]').checked = false;
      q('[data-demo-calib]').value = '0';
      renderParams();
    });
    host.addEventListener('input', reassign);
    host.addEventListener('change', reassign);
    renderParams();
    return {
      destroy: function () { try { host.innerHTML = ''; } catch (e) { /* ignore */ } },
      refresh: renderParams
    };
  }

  // ────────────────────────────────────────────────────────────────────────────
  // 10. 导出
  // ────────────────────────────────────────────────────────────────────────────
  var api = {
    version: VERSION,
    VERSION: VERSION,
    // 核心
    run: run,
    practice: practice,
    cancel: cancel,
    isActive: isActive,
    calibrate: calibrate,
    getSettings: getSettings,
    setSettings: setSettings,
    resetSettings: resetSettings,
    bandFor: bandFor,
    judge: judge,
    geometry: geometry,
    positionAt: positionAt,
    pickEventTime: pickEventTime,
    liveAt: liveAt,
    estimateCalibration: estimateCalibration,
    summarizeErrors: summarizeErrors,
    applyPaperTier: applyPaperTier,
    mountDemo: mountDemo,
    // 常量（只读参考）
    BAND_ORDER: BAND_ORDER.slice(),
    BANDS: BANDS,
    HALF_WIDTHS: HALF_WIDTHS,
    MULT: MULT,
    CONTRIB: CONTRIB,
    LIMITS: LIMITS,
    DIANSHI_D: DIANSHI_D,
    DEFAULT_SETTINGS: DEFAULT_SETTINGS,
    DEFAULT_RWS: DEFAULT_RWS,
    _test: {
      resolveSpec: resolveSpec,
      geometryFromCtx: geometryFromCtx,
      offsetAt: offsetAt,
      previewAt: previewAt,
      makeSteadyResult: makeSteadyResult,
      makeTimeoutResult: makeTimeoutResult,
      makeCancelledResult: makeCancelledResult,
      parseTicket: parseTicket,
      parseCombo: parseCombo,
      normalizeRwsParams: normalizeRwsParams,
      clampCalib: clampCalib,
      applyPaperTier: applyPaperTier,
      normalizePracticeCount: normalizePracticeCount,
      defaultSettings: function () {
        var o = {};
        for (var k in DEFAULT_SETTINGS) if (Object.prototype.hasOwnProperty.call(DEFAULT_SETTINGS, k)) o[k] = DEFAULT_SETTINGS[k];
        return o;
      }
    }
  };

  return api;
});
