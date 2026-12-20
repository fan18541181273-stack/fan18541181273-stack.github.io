/* ============================================================================
 * 《科举模拟 / KEJU SIMULATOR》— UI kit: strings, icons, scene, map, dots, share card
 * Owner: game-engineer. Classic script: window.KJUI.
 * ========================================================================== */
(function () {
  'use strict';
  var U = window.KJUI = {};

  /* ============================================================ localization */
  U.L = function (obj, lang) {
    if (obj == null) return '';
    if (typeof obj === 'string' || typeof obj === 'number') return String(obj);
    if (Array.isArray(obj)) return obj.map(function (x) { return U.L(x, lang); }).join('');
    if (lang === 'en') return obj.en != null ? String(obj.en) : (obj.zh != null ? String(obj.zh) : '');
    return obj.zh != null ? String(obj.zh) : (obj.en != null ? String(obj.en) : '');
  };
  U.esc = function (s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  };
  U.attr = U.esc;

  /* ============================================================ UI strings (content.ui overrides by key) */
  var STR = {
    /* global */
    brand: { zh: '科举模拟', en: 'KEJU SIMULATOR' },
    brandSub: { zh: '一千人入场，一张榜定终身', en: 'One thousand candidates. One list.' },
    skip: { zh: '跳过', en: 'Skip' },
    close: { zh: '关闭', en: 'Close' },
    back: { zh: '返回', en: 'Back' },
    next: { zh: '继续', en: 'Continue' },
    confirm: { zh: '确认', en: 'Confirm' },
    cancel: { zh: '取消', en: 'Cancel' },
    begin: { zh: '开始科举模拟', en: 'Begin the simulation' },
    beginShort: { zh: '开始', en: 'Begin' },
    howto: { zh: '怎么玩', en: 'How to play' },
    tutorial: { zh: '教程', en: 'Tutorial' },
    rules: { zh: '规则与口径', en: 'Rules & framing' },
    settings: { zh: '设置', en: 'Settings' },
    soundOn: { zh: '声音：开', en: 'Sound: on' },
    soundOff: { zh: '声音：关', en: 'Sound: off' },
    reduceMotion: { zh: '减少动效', en: 'Reduce motion' },
    langToggle: { zh: 'EN', en: '中文' },
    langToggleLabel: { zh: '切换到英文', en: 'Switch to Chinese' },
    gallery: { zh: '结局图鉴', en: 'Ending gallery' },
    leaderboard: { zh: '金榜 · 玩家榜', en: 'The Golden List · players' },
    deepRead: { zh: '深读 · 金榜六章', en: 'Deep read · Six chapters' },
    sources: { zh: '来源与方法', en: 'Sources & methods' },
    about: { zh: '关于', en: 'About' },
    promo: { zh: '宣传片', en: 'Film' },
    home: { zh: '主题首页', en: 'Home' },
    continueRun: { zh: '继续上局', en: 'Resume last run' },
    continueDetail: { zh: '第 {day} 天 · {stage}', en: 'Day {day} · {stage}' },
    newRun: { zh: '重新开始（清除存档）', en: 'Start over (clear save)' },
    resume: { zh: '继续上局', en: 'Resume' },
    loading: { zh: '研墨中…', en: 'Grinding ink…' },
    historicalRef: { zh: '历史参照', en: 'Historical reference' },
    gameConvention: { zh: '游戏化', en: 'Game convention' },
    notYourOdds: { zh: '不是你的概率', en: 'not your odds' },
    footerNote: { zh: '本作是历史情境游戏，不是历史模拟或预测；数值、事件与结局为游戏化设定。0.94% 为历史参照（道光浙江乡试，按约一万人估算），非全国平均、非个人概率、不参与中举判定。', en: 'A historical-setting game, not a simulation or forecast: numbers, events and endings are game conventions. 0.94% is historical context (Zhejiang under Daoguang, on an assumed 10,000 candidates)—not a national average, not your odds, and not used to decide anything.' },
    aiNote: { zh: 'AI 协作制作；史料、引文与局限见来源页。Curated by Evan.', en: 'Made with AI collaboration; sources, quotations and limits are on the Sources page. Curated by Evan.' },
    /* title */
    titleKicker: { zh: '2D 历史模拟 · 5–15 分钟 · 免费网页游戏', en: 'A 2D historical simulation · 5–15 minutes · free in your browser' },
    titleThesis: { zh: '它许诺人人可考，却注定绝大多数人落榜。', en: 'It promised everyone a chance—and consigned most to the outside of the list.' },
    titleSub: { zh: '用九天六夜，把一张卷子写进一千个人的命运里', en: 'Nine days, six nights, one paper—inside the fate of a thousand candidates.' },
    titleMeta1: { zh: '4 个时代与考区', en: '4 eras & regions' },
    titleMeta2: { zh: '11 种结局', en: '11 endings' },
    titleMeta3: { zh: '1,000 个点 · 你的红点', en: '1,000 dots · your red dot' },
    titleMeta4: { zh: '金榜 · 玩家榜', en: 'The Golden List · players' },
    enterHint: { zh: '抽一个你无法选择的出身，再做所有能选择的事。', en: 'Draw a start you cannot choose; then do everything you can.' },
    galleryProgress: { zh: '结局图鉴 {n}/11', en: 'Endings {n}/11' },
    boardPreview: { zh: '金榜 · 玩家榜', en: 'The Golden List · players' },
    /* setup */
    stepRegion: { zh: '选时代与考区', en: 'Choose era & region' },
    stepOrigin: { zh: '抽籍贯与家世', en: 'Draw origin & household' },
    stepDots: { zh: '1,000 个点 · 入场', en: '1,000 dots · enter' },
    stepOf: { zh: '第 {n} / 3 步', en: 'Step {n} / 3' },
    chooseEra: { zh: '选择你的时代与考区', en: 'Choose your era and examination region' },
    chooseEraLead: { zh: '每个考区有各自的史料参照与中举线；中举线按历史参照率校准，是游戏化映射，不是概率。', en: 'Each region has its own historical reference and pass line. The pass line is a game mapping calibrated to historical rates—not a probability.' },
    passLine: { zh: '中举线', en: 'Pass line' },
    passLineNote: { zh: '表现分 P ≥ 中举线即中举；P = 卷面 + 卷质 + 临场 + 身心策略（0–900）', en: 'P ≥ the line passes; P = paper + quality + presence + resilience (0–900)' },
    dotsPass: { zh: '1,000 点中举数（示意）', en: 'Passes among 1,000 (illustrative)' },
    refLabel: { zh: '历史参照', en: 'Historical reference' },
    mainScenario: { zh: '主打磨剧本', en: 'Main scenario' },
    selectRegion: { zh: '选这个考区', en: 'Choose this region' },
    selected: { zh: '已选', en: 'Selected' },
    originTitle: { zh: '抽籍贯与家世', en: 'Draw your native place and household' },
    originLead: { zh: '出身是抽的：你可以选一个意向府，但签不由你定；家世只改变资源、信息与退路，不改变中举线。', en: 'Your start is drawn: you may name a preferred prefecture, but not the lot; household changes resources, information and fallbacks—never the pass line.' },
    mapTitle: { zh: '天下 · 乡试分卷与案例', en: 'The empire · provincial quotas & cases' },
    mapSchematic: { zh: '示意重构 · 非精确疆域', en: 'Schematic · not a survey map' },
    intended: { zh: '意向府（可选）', en: 'Preferred prefecture (optional)' },
    intendedNone: { zh: '不设意向，任签落地', en: 'No preference—let the lot fall' },
    drawOrigin: { zh: '抽籍贯签', en: 'Draw a native-place lot' },
    redrawOrigin: { zh: '再求一签', en: 'Draw again' },
    redrawLeft: { zh: '还可重抽 {n} 次', en: '{n} redraws left' },
    lotDrawn: { zh: '签已落定', en: 'The lot is cast' },
    lotOf: { zh: '籍贯签', en: 'Native-place lot' },
    fee: { zh: '路费', en: 'Travel' },
    feeUnit: { zh: '两', en: 'taels' },
    style: { zh: '文风', en: 'Style' },
    roll: { zh: '会试分卷', en: 'Metropolitan quota' },
    confirmOrigin: { zh: '就从这个籍贯启程', en: 'Set out from here' },
    familyTitle: { zh: '抽家世签', en: 'Draw a household lot' },
    familyDraw: { zh: '抽家世签', en: 'Draw a household lot' },
    familyRedraw: { zh: '换一签', en: 'Draw again' },
    familyDrawn: { zh: '你的家世', en: 'Your household' },
    familyNote: { zh: '家世权重（平民 55% / 士绅 33% / 官宦 12%）为游戏化设定，不代表全体考生家庭的实际比例。', en: 'Household weights (commoner 55% / gentry 33% / official 12%) are game conventions, not the actual distribution of candidates’ families.' },
    familyFrame: { zh: '家世不改已刊录取率与中举线；它改变你带进考场的资源、信息与退路。', en: 'Household changes neither published rates nor the pass line; it changes what you carry into the hall.' },
    originSummary: { zh: '你的出身', en: 'Your start' },
    originChange: { zh: '重抽籍贯/家世', en: 'Redraw origin' },
    startConfirm: { zh: '确认出身，看 1,000 个点', en: 'Confirm and see the 1,000 dots' },
    dotsTitle: { zh: '1,000 个点，{n} 个会亮起', en: '1,000 dots; {n} will light up' },
    dotsLead: { zh: '1,000 个点代表与你同场的 1,000 名示意考生，不是实际人数。现在，你是其中一个红点。', en: 'The 1,000 dots stand for 1,000 illustrative candidates in your sitting—not an actual count. For now, you are one red dot among them.' },
    dotsPassNote: { zh: '中举点 = round(历史参照率 × 1,000)：{n}（示意）。历史参照率只是背景；你能否中举，由表现分与中举线决定。', en: 'Pass dots = round(historical reference × 1,000): {n} (illustrative). The rate is background only; passing is decided by P and the line.' },
    dotsSkip: { zh: '跳过动画', en: 'Skip animation' },
    rulesTitle: { zh: '入场前，先看清这台机器', en: 'Before you enter, know the machine' },
    ruleTime: { zh: '九天六夜 = 3 场 × 3 天；18 个昼夜格，其中 14 个行动格 + 3 次入场安顿 + 交卷。', en: 'Nine days, six nights = 3 sessions × 3 days; 18 day/night slots: 14 actions, 3 entry settle, and the hand-in.' },
    rulePaper: { zh: '写卷推进卷面；完卷线 60；三场交卷目标 20 / 40 / 60。', en: 'Writing advances the paper; completion line 60; session targets 20 / 40 / 60.' },
    ruleHealth: { zh: '体力或心神归零即早退；生病每天扣体力，写卷更耗神。', en: 'Body or mind at zero ends the run; sickness drains body daily and makes writing costlier.' },
    ruleScore: { zh: '科举分 = 卷面 250 + 卷质 350 + 临场 200 + 身心策略 100 + 结局 100。', en: 'Score = paper 250 + quality 350 + presence 200 + resilience 100 + ending 100.' },
    ruleRef: { zh: '0.94% 是道光浙江乡试的估算（按约一万人），不是全国平均、不是你的概率，也不参与判定。', en: '0.94% is an estimate for Zhejiang under Daoguang (assumed 10,000)—not a national average, not your odds, and not used to decide.' },
    ruleFamily: { zh: '家世只改初始资源、道具、提示与退路文案；不改公式与中举线。', en: 'Household changes starting resources, items, hints and retreat text only—never formula weights or the pass line.' },
    ruleHelp: { zh: '可用键盘：Tab 移动，Enter/Space 确认，1–9 直选，Esc 关闭；设置里可开写卷/应急辅助。', en: 'Keyboard: Tab to move, Enter/Space to confirm, 1–9 to pick, Esc to close; writing/emergency assists are in Settings.' },
    tutorialTitle: { zh: '四步，学会这台机器', en: 'Four steps to the machine' },
    tutorialStart: { zh: '开始童试', en: 'Begin the entry test' },
    tutorialSkip: { zh: '跳过教程', en: 'Skip tutorial' },
    prev: { zh: '上一步', en: 'Back' },
    ready: { zh: '我已入场', en: 'Enter the hall' },
    /* act 1 */
    act1Kicker: { zh: '第一幕 · 入门', en: 'Act I · The entry gates' },
    gate1: { zh: '门 1 · 童试 · 对句', en: 'Gate 1 · Entry test · couplets' },
    gate2: { zh: '门 2 · 科考 · 破题与避讳', en: 'Gate 2 · Qualifying test · opening & checking' },
    gate0: { zh: '门 0 · 科考 · 审题避讳', en: 'Gate 0 · Qualifying test · checking' },
    act1Lead: { zh: '童试无全国统一录取率；科考仅明代有约 10% 的参照（郭培贵 2006）。两关都按游戏化判定呈现，不是历史概率。', en: 'No national pass rate survives for the entry test; only the Ming qualifying test has a figure, about 10% (Guo Peigui 2006). Both are game checks, not historical probabilities.' },
    act1LeadMing: { zh: '明代科考（乡试资格考）约 10%（8%–11%，郭培贵 2006）；童试无全国统一录取率。两关按游戏化判定呈现，不是历史概率。', en: 'The Ming qualifying test passed about 10% (8%–11%, Guo Peigui 2006); no national entry-test rate survives. Both are game checks, not probabilities.' },
    duijuTitle: { zh: '童试 · 对句', en: 'Entry test · couplets' },
    duijuLead: { zh: '塾师出一上联，请从四句中选出对得最工稳的一句下联。失对可再想一刻（一次）。', en: 'The schoolmaster sets a first line; pick the best-matched second line from four. After a miss you may think once more (one retry).' },
    duijuRound: { zh: '第 {n} / {total} 联', en: 'Couplet {n} / {total}' },
    duijuSubmit: { zh: '呈给塾师', en: 'Show the master' },
    duijuRetry: { zh: '再想一刻（重选一次）', en: 'Think once more (one retry)' },
    duijuPass: { zh: '对句过关', en: 'Couplets passed' },
    duijuFail: { zh: '失对，止步童试', en: 'Missed the couplet—stopped at the entry gate' },
    kekaoTitle: { zh: '科考 · 破题', en: 'Qualifying test · opening the theme' },
    kekaoLead: { zh: '从六块句块中选出两句，组成破题：先起句，后承句。抓题眼、点破而不直露。', en: 'Choose two of six blocks to open the prompt: an opening line, then a supporting line. Seize the pivot. Hint, do not spell out.' },
    kekaoTabooTitle: { zh: '科考 · 审题避讳', en: 'Qualifying test · checking the draft' },
    kekaoFail: { zh: '破题下等，科考止步', en: 'Lower-grade opening—stopped at the qualifying test' },
    act1Pass: { zh: '两关已过，取得乡试资格', en: 'Both gates passed—you hold a ticket to the provincial examination' },
    enterProvincial: { zh: '赴省城 · 入场', en: 'To the provincial hall' },
    /* xiangshi HUD */
    dayN: { zh: '第 {n} 天', en: 'Day {n}' },
    sessionN: { zh: '第 {n} 场', en: 'Session {n}' },
    dayEntry: { zh: '入场日', en: 'Entry day' },
    dayMain: { zh: '正场日', en: 'Examination day' },
    dayExit: { zh: '出场日', en: 'Hand-in day' },
    phaseDay: { zh: '昼', en: 'Day' },
    phaseNight: { zh: '夜', en: 'Night' },
    statBody: { zh: '体力', en: 'Body' },
    statMind: { zh: '心神', en: 'Mind' },
    statPaper: { zh: '卷面', en: 'Paper' },
    statQuality: { zh: '卷质', en: 'Quality' },
    statSilver: { zh: '银两', en: 'Silver' },
    statIdeas: { zh: '构思', en: 'Ideas' },
    statMessages: { zh: '消息', en: 'Messages' },
    statHints: { zh: '提示', en: 'Hints' },
    statNeat: { zh: '整洁', en: 'Neatness' },
    statSick: { zh: '抱病', en: 'Sick' },
    statOil: { zh: '油纸', en: 'Oil paper' },
    statCandle: { zh: '备烛', en: 'Spare candle' },
    completeLine: { zh: '完卷线 60', en: 'Completion 60' },
    sessionTarget: { zh: '本场目标 {n}', en: 'Session target {n}' },
    lowWarn: { zh: '再撑会倒下：歇息 +13、饮食 +9（2 两）、求医 +8（3 两）', en: 'Pushing on may end the run: rest +13, eat +9 (2 taels), doctor +8 (3 taels).' },
    lowBody: { zh: '体力不支', en: 'Body failing' },
    lowMind: { zh: '心神将尽', en: 'Mind failing' },
    timeLeft: { zh: '更漏 {mm}:{ss}', en: 'Clepsydra {mm}:{ss}' },
    hardCapWarn: { zh: '更漏将尽：可开启快进或直接收卷。', en: 'The clepsydra is nearly dry: speed up or hand in.' },
    hardCapFast: { zh: '快进至放榜', en: 'Fast-forward to the list' },
    dayTypeEntry: { zh: '入场', en: 'Entry' },
    dayTypeMain: { zh: '正场', en: 'Exam' },
    dayTypeExit: { zh: '出场', en: 'Hand-in' },
    /* events */
    eventKicker: { zh: '号舍事件', en: 'In the cell' },
    eventFixed: { zh: '固定事件', en: 'Fixed event' },
    eventRandom: { zh: '随机事件', en: 'Random event' },
    eventEmergency: { zh: '号舍应急', en: 'Coping' },
    eventAuto: { zh: '收卷', en: 'Hand-in' },
    chooseOne: { zh: '选择你的应对', en: 'Choose your response' },
    expected: { zh: '预计变化', en: 'Expected' },
    requirements: { zh: '需要', en: 'Requires' },
    notEnoughSilver: { zh: '银两不足', en: 'Not enough silver' },
    sourceLabel: { zh: '依据', en: 'Basis' },
    basisDocumented: { zh: '有据', en: 'Documented' },
    basisEstimate: { zh: '合理推演', en: 'Estimate' },
    basisGame: { zh: '游戏化', en: 'Game convention' },
    basisMixed: { zh: '有据 + 游戏化', en: 'Documented + game convention' },
    eventResult: { zh: '结果', en: 'Result' },
    continueBtn: { zh: '继续', en: 'Continue' },
    autoApplied: { zh: '自动结算', en: 'Applied automatically' },
    /* actions */
    actionTitle: { zh: '选一个行动', en: 'Choose one action' },
    actionDayLead: { zh: '昼：写卷、构思、歇息、饮食、求医、社交——选一个。', en: 'Day: write, plan, rest, eat, see a doctor, or sound out the hall—choose one.' },
    actionNightQiLead: { zh: '题未发，号舍夜：安睡、静坐或温书（不可写卷）。', en: 'No prompt yet, a cell night: sleep, sit quietly, or review—no writing.' },
    actionNightWingLead: { zh: '正场夜：安睡、熬夜写卷或静坐。', en: 'Examination night: sleep, write by candle, or sit quietly.' },
    actionNightHomeLead: { zh: '回寓夜：安睡、静坐、家书或温书。', en: 'Back at your lodging: sleep, sit quietly, a letter home, or review.' },
    settleTitle: { zh: '入场安顿', en: 'Settle into the cell' },
    settleLead: { zh: '木板、卷具、邻号——先把自己安顿下来。', en: 'Boards, paper, brushes, a neighbour—first, settle yourself.' },
    settleBody: { zh: '铺好木板、摆好卷具', en: 'Lay out the boards and your writing things' },
    settleBodySub: { zh: '体力 +2', en: 'Body +2' },
    settleIdea: { zh: '默诵旧文', en: 'Recite old essays to yourself' },
    settleIdeaSub: { zh: '构思 +1 · 体力 −2', en: 'Idea +1 · Body −2' },
    settleMsg: { zh: '与邻号寒暄', en: 'Pass a word with the next cell' },
    settleMsgSub: { zh: '消息 +1 · 心神 +2 · 30% 被巡场喝止', en: 'Message +1 · Mind +2 · 30% patrol reprimand' },
    enterHall: { zh: '进入考场', en: 'Enter the hall' },
    riskSocial: { zh: '30% 被巡场喝止：无消息，心神 −4', en: '30% patrol reprimand: no message, mind −4' },
    socialCaught: { zh: '被巡场喝止：没换来消息，反被呵斥', en: 'Scolded by the patrol: no message, and a reprimand' },
    settleMsgOk: { zh: '与邻号寒暄：消息 +1 · 心神 +2', en: 'A word with the next cell: message +1, mind +2' },
    settleCaught: { zh: '被巡场喝止：未得消息，心神 −3', en: 'Scolded by the patrol: no message, mind −3' },
    reentryNote: { zh: '再入场：搜检、领卷、按号入舍。心神 −1。', en: 'Re-entering: search, collect your paper, find your cell. Mind −1.' },
    actWrite: { zh: '写卷', en: 'Write the paper' },
    actThink: { zh: '构思', en: 'Study & plan' },
    actRest: { zh: '歇息', en: 'Rest' },
    actEat: { zh: '饮食', en: 'Eat' },
    actDoctor: { zh: '求医', en: 'Doctor' },
    actSocial: { zh: '社交', en: 'Social' },
    actSleep: { zh: '安睡', en: 'Sleep' },
    actQuiet: { zh: '静坐', en: 'Sit quietly' },
    actRead: { zh: '温书', en: 'Review' },
    actLetter: { zh: '家书', en: 'Letter home' },
    actWriteHint: { zh: '进入写卷：在稳区落笔；可带腹稿', en: 'Opens the writing rhythm; may use an idea' },
    disabledSilver3: { zh: '银两不足（3 两）；可歇息硬扛', en: 'Needs 3 taels; rest and tough it out' },
    disabledSilver2: { zh: '银两不足（2 两）', en: 'Needs 2 taels' },
    disabledLetterMax: { zh: '家书已写两封', en: 'Two letters already written' },
    coldMeal: { zh: '冷食（银两不足）', en: 'Cold rations (no silver)' },
    clearSick: { zh: '清病', en: 'Clears sickness' },
    ideaFull: { zh: '腹稿已满', en: 'Ideas full' },
    sickNote: { zh: '抱病：写卷稳定 −10、体力额外 −2', en: 'Sick: writing stability −10, extra body −2' },
    candleOutNote: { zh: '烛灭了：本夜熬夜写卷稳定 −15；安睡/静坐则心神 −3', en: 'Candle out: writing tonight takes −15 stability; sleeping or sitting costs −3 mind' },
    nextSlot: { zh: '下一格', en: 'Next' },
    dayEndToday: { zh: '今日', en: 'Today' },
    dayEndStats: { zh: '数值', en: 'Stats' },
    dayEndNext: { zh: '下一格', en: 'Next' },
    handinTitle: { zh: '交卷 · 第 {n} 场', en: 'Hand in · Session {n}' },
    handinTarget: { zh: '本场目标：卷面 ≥ {t}', en: 'Session target: paper ≥ {t}' },
    handinOk: { zh: '本场达标', en: 'Target met' },
    handinShort: { zh: '本场欠卷', en: 'Short of target' },
    handinNote: { zh: '受卷官核对越幅、曳白、污卷与未完；未达标只记“欠卷”，不影响继续。', en: 'Receiving officers check overrunning, blanks, blots and unfinished papers; missing a target is recorded as “short” and does not end the run.' },
    sealTitle: { zh: '交卷 · 弥封 · 誊录', en: 'Hand-in · sealing · copying' },
    sealBody: { zh: '你的卷子被收走：名字被糊住，书吏用朱笔抄成朱卷。考官读到的，是朱卷——不是你的字，也不是你的九天。', en: 'Your paper is taken: the name is sealed, and a clerk recopies it in red ink. Examiners read the vermilion copy—not your hand, not your nine days.' },
    sealGo: { zh: '去看桂榜', en: 'Go to the list' },
    dayEndFlavor: { zh: '号舍的灯还亮着，你数着更声睡去。', en: 'The cell lamp still burns; you count the watches and sleep.' },
    /* write */
    writeTitle: { zh: '写卷 · 运笔', en: 'Writing · brush rhythm' },
    writeLead: { zh: '笔锋自左向右扫过墨槽；在中央“稳”区落笔。稳的拍子越多，卷质越高；写得快，卷面推进更多。', en: 'The brush sweeps across the ink trough; strike in the central “steady” zone. More steady beats raise quality; the quick stance advances the paper further.' },
    writeStanceGong: { zh: '工笔（稳）', en: 'Careful hand (steady)' },
    writeStanceGongDesc: { zh: '4 拍 · 稳区宽 · 基础进度 8 · 稳扎稳打', en: '4 beats · wide steady zone · base 8 · steady and sure' },
    writeStanceXing: { zh: '行笔（快）', en: 'Running hand (fast)' },
    writeStanceXingDesc: { zh: '5 拍 · 稳区窄 · 基础进度 11 · 多写一点，易失手', en: '5 beats · narrow zone · base 11 · more written, easier to miss' },
    writeWithIdea: { zh: '带腹稿（−1 构思：卷面 +2、卷质 +6）', en: 'Use an idea (−1 idea: paper +2, quality +6)' },
    writeNoIdea: { zh: '无腹稿可用', en: 'No ideas stored' },
    writeStart: { zh: '落笔', en: 'Begin writing' },
    writeAssist: { zh: '稳写辅助（不依赖反应）', en: 'Steady-writing assist (no reaction needed)' },
    writeAssistDesc: { zh: '辅助模式：工笔稳定 85 / 行笔 76；不占优，也不惩罚。', en: 'Assist: careful hand stability 85 / running hand 76; neither a bonus nor a penalty.' },
    writeReconsider: { zh: '再想想', en: 'Reconsider' },
    writeBeat: { zh: '第 {n} / {total} 拍', en: 'Beat {n} / {total}' },
    writeSteady: { zh: '稳', en: 'Steady' },
    writeGood: { zh: '良', en: 'Fair' },
    writeMiss: { zh: '失', en: 'Missed' },
    writePress: { zh: '按 Space / Enter 或点按墨槽落笔', en: 'Press Space / Enter or tap the trough to strike' },
    writeResult: { zh: '本段写完', en: 'Passage finished' },
    writeStability: { zh: '稳定', en: 'Stability' },
    writeProgress: { zh: '卷面', en: 'Progress' },
    writeQuality: { zh: '卷质', en: 'Quality' },
    writeIdeaUsed: { zh: '腹稿 −1', en: 'Idea −1' },
    writeSickPenalty: { zh: '带病执笔：稳定 −10', en: 'Writing while sick: stability −10' },
    writeCandlePenalty: { zh: '烛灭执笔：稳定 −15', en: 'Writing in the dark: stability −15' },
    writeNextMod: { zh: '事件修正', en: 'Event modifiers' },
    writeTapHint: { zh: '稳区在中央墨色最润处；Go/Enter/点击均可。', en: 'The steady zone is the dark band in the middle; Go/Enter/tap all work.' },
    writeDone: { zh: '收笔', en: 'Lift the brush' },
    /* poti / taboo */
    potiTitle: { zh: '破题', en: 'Opening the theme' },
    potiPick: { zh: '选出两句，组成破题（先起句，后承句）', en: 'Choose two blocks: an opening line, then a supporting line' },
    potiSlot1: { zh: '起句', en: 'Opening' },
    potiSlot2: { zh: '承句', en: 'Support' },
    potiSubmit: { zh: '呈给考官', en: 'Present to the examiner' },
    potiRetry: { zh: '再想一刻（重选一次）', en: 'Think once more (one retry)' },
    potiHint: { zh: '回想师说（划去一个下等句块）', en: 'Recall your teacher (strike one poor block)' },
    potiMessage: { zh: '用一条消息（划去一个下等句块）', en: 'Use a message (strike one poor block)' },
    potiHintUsed: { zh: '已划去一个下等句块', en: 'One poor block struck' },
    potiMsgUsed: { zh: '消息 −1：划去一个下等句块', en: 'Message −1: one poor block struck' },
    potiNoHint: { zh: '师友提示已用尽', en: 'No family hints left' },
    potiNoMsg: { zh: '没有消息可用', en: 'No messages' },
    potiNote: { zh: '题注', en: 'Note' },
    potiGradeUpper: { zh: '上等', en: 'Upper grade' },
    potiGradeMiddle: { zh: '中等', en: 'Middle grade' },
    potiGradeLower: { zh: '下等', en: 'Lower grade' },
    potiGrade: { zh: '考官等第', en: 'Examiner’s grade' },
    potiTheme: { zh: '题旨分', en: 'Theme score' },
    potiRetryLeft: { zh: '还可重选 {n} 次', en: '{n} retries left' },
    potiStruck: { zh: '已划去', en: 'Struck' },
    tabooTitle: { zh: '审题避讳', en: 'Checking the draft' },
    tabooSubmit: { zh: '请考官过目', en: 'Submit to the examiner' },
    tabooHint: { zh: '点选草稿中有问题的地方（最多 3 处），再请考官过目。', en: 'Mark the problems in the draft (up to 3), then submit.' },
    tabooMsg: { zh: '用一条消息（标出一处真问题）', en: 'Use a message (mark one real issue)' },
    tabooMarked: { zh: '已圈 {n} 处', en: '{n} marked' },
    tabooMax: { zh: '最多圈 3 处', en: 'Up to 3 marks' },
    tabooFound: { zh: '圈中', en: 'Caught' },
    tabooMissed: { zh: '漏掉', en: 'Missed' },
    tabooWrong: { zh: '误圈', en: 'Wrong mark' },
    tabooCorrect: { zh: '此处合式', en: 'This is in order' },
    tabooScore: { zh: '本轮得分', en: 'Round score' },
    tabooFormula: { zh: '得分 = 30 + 35×圈中 − 20×误圈（0–100）', en: 'Score = 30 + 35×caught − 20×wrong (0–100)' },
    tabooNeedFix: { zh: '应改', en: 'Fix' },
    tabooCheck: { zh: '本轮检查', en: 'This round checks' },
    tabooWhy: { zh: '为什么', en: 'Why' },
    /* emergency */
    emgRainTitle: { zh: '雨漏护卷', en: 'Rain in the cell' },
    emgRainLead: { zh: '三滴雨先后落下。在雨滴落下前，把卷移到安全位置（←/→ 或点选），或用油纸挡住。', en: 'Three drops fall. Move the paper clear before each drop lands (←/→ or tap), or catch it with oiled paper.' },
    emgRainDrop: { zh: '第 {n} / 3 滴', en: 'Drop {n} / 3' },
    emgRainLeft: { zh: '左', en: 'Left' },
    emgRainMid: { zh: '中', en: 'Middle' },
    emgRainRight: { zh: '右', en: 'Right' },
    emgRainOil: { zh: '用油纸挡（剩 {n}）', en: 'Use oil paper ({n} left)' },
    emgRainSafe: { zh: '卷已移开', en: 'Paper moved clear' },
    emgRainHit: { zh: '卷角洇湿', en: 'The corner is soaked' },
    emgRainBlocked: { zh: '油纸挡住了这一滴', en: 'Oiled paper caught the drop' },
    emgPatrolTitle: { zh: '巡场端坐', en: 'The patrol passes' },
    emgPatrolLead: { zh: '巡场差役走过三次。听到“巡场将至”后，在差役经过时停笔端坐（Space/Enter/按钮）。', en: 'The patrol passes three times. When you hear “patrol coming,” stop and sit upright as they pass (Space/Enter/button).' },
    emgPatrolComing: { zh: '巡场将至…', en: 'Patrol coming…' },
    emgPatrolPass: { zh: '差役经过！停笔端坐', en: 'Passing now! Stop and sit upright' },
    emgPatrolOk: { zh: '端坐无事', en: 'Sat upright—no trouble' },
    emgPatrolFail: { zh: '被呵斥：不得喧哗 / 奋笔', en: 'Scolded: no talking, no scribbling' },
    emgPatrolBtn: { zh: '停笔端坐', en: 'Stop and sit upright' },
    emgPatrolTimes: { zh: '第 {n} / 3 次', en: 'Pass {n} / 3' },
    emgCandleTitle: { zh: '风灭护烛', en: 'Wind against the candle' },
    emgCandleLead: { zh: '夜风三次灌入。风起时立刻挡风（Space/Enter/按钮），别让烛火灭掉。', en: 'Three gusts pour in. When wind rises, shield the flame at once (Space/Enter/button).' },
    emgCandleGust: { zh: '风起！挡风', en: 'Gust! Shield the flame' },
    emgCandleWind: { zh: '第 {n} / 3 阵风', en: 'Gust {n} / 3' },
    emgCandleOk: { zh: '护住了', en: 'Shielded' },
    emgCandleFail: { zh: '烛灭了', en: 'The flame goes out' },
    emgCandleSaved: { zh: '你摸出备烛，重新点上（改判 70）', en: 'You find the spare candle and relight it (scored 70)' },
    emgCandleOut: { zh: '没有备烛：烛灭了', en: 'No spare candle: the flame is out' },
    emgAssist: { zh: '辅助模式（三选一）', en: 'Assist mode (choose one)' },
    emgAssistRain: { zh: ['把卷移到干处', '用油纸护住', '先护墨'], en: ['Move the paper to dry ground', 'Catch the drops with oiled paper', 'Save the ink first'] },
    emgAssistPatrol: { zh: ['停笔端坐', '继续写', '抬头张望'], en: ['Stop and sit upright', 'Keep writing', 'Look up and around'] },
    emgAssistCandle: { zh: ['合掌挡风', '用备烛', '随它去'], en: ['Cup your hands to shield it', 'Use the spare candle', 'Let it go'] },
    emgResult: { zh: '应急结算', en: 'Coping result' },
    emgPoints: { zh: '应急分', en: 'Coping score' },
    emgHeld: { zh: '护住 {n} / 3', en: 'Held {n} / 3' },
    emgContinue: { zh: '继续', en: 'Continue' },
    /* list */
    listTitle: { zh: '桂榜', en: 'The Cassia List' },
    listFind: { zh: '在榜上找到你的名字并点选（榜名：{name}）', en: 'Find and click your name (exam name: {name})' },
    listSearch: { zh: '按姓名或名次筛选', en: 'Filter by name or rank' },
    listDirect: { zh: '直接揭榜', en: 'Reveal my result' },
    listNotMe: { zh: '这不是你的名字', en: 'This is not your name' },
    listNoName: { zh: '看完了 · 榜上无名', en: 'Seen it all · my name is not here' },
    listFound: { zh: '榜上有你的名字', en: 'Your name is on the list' },
    listFoundSub: { zh: '{name} · 第 {rank} 名 · {title}', en: '{name} · No. {rank} · {title}' },
    listNotFound: { zh: '榜上没有你的名字', en: 'Your name is not on this list' },
    listNotFoundSub: { zh: '1,000 个点里，{n} 个亮起；没有你。', en: 'Of 1,000 dots, {n} light up; none of them is you.' },
    listJieyuan: { zh: '解元', en: 'Jieyuan' },
    listJingkui: { zh: '经魁', en: 'Jingkui' },
    listWenkui: { zh: '文魁', en: 'Wenkui' },
    listRankN: { zh: '第 {n} 名', en: 'No. {n}' },
    listDirectNote: { zh: '直接揭晓（跳过寻找）', en: 'Reveal directly (skip searching)' },
    listContinue: { zh: '继续', en: 'Continue' },
    listAssistHint: { zh: '辅助模式：你的名字已加朱点', en: 'Assist: your name is marked with a red dot' },
    /* next gate */
    nextGateKicker: { zh: '第三幕 · 下一道门', en: 'Act III · The next gate' },
    nextGateTitle: { zh: '你的名字在桂榜上', en: 'Your name is on the Cassia List' },
    nextGateJuren: { zh: '你成了举人。第一名称解元，其余称举人；举人已具备选官资格。', en: 'You are a juren. The first place is jieyuan; the rest are juren. A juren already held a route to office.' },
    nextGateMing: { zh: '会试：洪武至万历中平均约 8.6%（郭培贵 2006；后期或更低）；殿试不黜落、只排名。本关判定为游戏化阈值，不是 8.6% 抽签。', en: 'Metropolitan examination: about 8.6% on average from Hongwu to mid-Wanli (Guo Peigui 2006; lower later); the palace examination ranks without eliminating. This check is a game threshold, not an 8.6% draw.' },
    nextGateQing: { zh: '清代会试与殿试没有可靠的录取率；史料在这里沉默。你面前有两条路：止步举人，或赴京会试（制度剧本）。赴京段为制度示意与游戏化判定，不是历史统计；不显示任何编造的通过率。', en: 'No reliable Qing metropolitan or palace pass rate survives; the record falls silent. Two roads: stop as a juren, or go to the capital (an institutional script). The capital stretch is a game scenario, not a historical statistic, and shows no invented rate.' },
    nextGateStop: { zh: '止步 · 举人（史料沉默）', en: 'Stop here · juren (the record falls silent)' },
    nextGateStopDesc: { zh: '你的名字在桂榜上；再往前，史料没有给出数字。', en: 'Your name is on the list; beyond it the record gives no numbers.' },
    nextGateStopDescMing: { zh: '会试有据约 8.6%，但你选择不再赴京。举人已是功名，人生不止一条路。', en: 'The Ming metropolitan rate is documented (c. 8.6%), but you choose not to go. A juren is already a degree; a life has more than one road.' },
    nextGateGo: { zh: '赴京会试 · 公车北上', en: 'Go to the capital · the metropolitan examination' },
    nextGateGoDesc: { zh: '明：有据参照 + 游戏化判定。清：制度剧本·强标注（无可靠录取率）。', en: 'Ming: documented reference + game check. Qing: institutional script, clearly labelled (no reliable rate).' },
    nextGateBadgeMing: { zh: '有据参照：会试约 8.6% · 殿试只排名', en: 'Documented reference: metropolitan c. 8.6% · palace ranks only' },
    nextGateBadgeQing: { zh: '制度剧本 · 无可靠录取率', en: 'Institutional script · no reliable rate' },
    nextGateRank: { zh: '桂榜第 {rank} 名 · {title}', en: 'Cassia List No. {rank} · {title}' },
    nextGateNote: { zh: '会试线 {h} · 一甲线 {y} · 状元线 {z}（游戏化阈值，非概率）', en: 'Metropolitan line {h} · first class {y} · zhuangyuan {z} (game thresholds, not probabilities)' },
    nextGateLuming: { zh: '中举之后有鹿鸣宴、牌坊银与公车盘费；举人可赴京会试。左宗棠三次会试不第，后以举人入仕。', en: 'After passing came the deer-cry banquet, plaque silver and travel money; juren could go to the capital. Zuo Zongtang failed three times and entered office as a juren.' },
    /* higher */
    huishiTitle: { zh: '会试 · 春闱策问', en: 'Metropolitan examination · policy question' },
    huishiLeadMing: { zh: '有据参照：明代会试洪武至万历中平均约 8.6%（郭培贵 2006）。本关判定为游戏化阈值，不是 8.6% 抽签。', en: 'Documented reference: the Ming metropolitan examination averaged about 8.6% (Hongwu–mid-Wanli; Guo Peigui 2006). This check is a game threshold, not a draw on 8.6%.' },
    huishiLeadQing: { zh: '制度剧本 · 无可靠录取率：清代会试与殿试没有可靠统计；本段为制度示意与游戏化判定，不是历史统计。', en: 'Institutional script · no reliable rate: no reliable Qing metropolitan or palace figures survive. This stretch is a game scenario, not a historical statistic.' },
    huishiSubmit: { zh: '呈卷', en: 'Submit' },
    huishiResult: { zh: '会试放榜', en: 'Metropolitan result' },
    huishiPass: { zh: '会试中式，成为贡士；进入殿试。', en: 'You pass the metropolitan examination and become a gongshi; on to the palace examination.' },
    huishiFail: { zh: '会试榜上无名；你仍是举人。', en: 'No place on the metropolitan list; you remain a juren.' },
    huishiBonus: { zh: '会试加分', en: 'Metropolitan bonus' },
    huishiTotal: { zh: '会试总分 = P {p} + 加分 {c} = {t}', en: 'Metropolitan total = P {p} + bonus {c} = {t}' },
    dianshiTitle: { zh: '殿试 · 对策', en: 'Palace examination · response' },
    dianshiLead: { zh: '殿试不黜落、只排名：自 1057 年起，明清沿之；殿试只弥封、不誊录，卷面是你亲笔。你已是贡士，这一场只定名次。', en: 'The palace examination ranks without eliminating (from 1057; Ming and Qing followed). It was sealed but not recopied—the hand is your own. You are already a gongshi; this only fixes your rank.' },
    dianshiSubmit: { zh: '呈卷', en: 'Submit' },
    dianshiResult: { zh: '殿试放榜 · 金榜', en: 'Palace result · the Golden List' },
    dianshiBonus: { zh: '殿试加分', en: 'Palace bonus' },
    dianshiTotal: { zh: '殿试总分 = 会试总分 {h} + 加分 {d} = {t}', en: 'Palace total = metropolitan total {h} + bonus {d} = {t}' },
    dianshiGoldList: { zh: '金榜短榜（游戏化名次，非真实金榜）', en: 'A short Golden List (game ranks, not the historical list)' },
    dianshiRankYijia: { zh: '一甲 · 第 {n} 名', en: 'First class · No. {n}' },
    dianshiRankJinshi: { zh: '二甲 / 三甲 · 第 {n} 名', en: 'Second / third class · No. {n}' },
    highContinue: { zh: '看结局', en: 'See your ending' },
    /* ending */
    endingKicker: { zh: '结局', en: 'Ending' },
    endingNew: { zh: '新结局', en: 'New ending' },
    endingScore: { zh: '科举分', en: 'Examination score' },
    endingP: { zh: '表现分 P', en: 'Performance P' },
    endingLine: { zh: '中举线', en: 'Pass line' },
    endingPassed: { zh: '中举', en: 'Passed' },
    endingFailed: { zh: '未中', en: 'Not passed' },
    breakdownPaper: { zh: '卷面', en: 'Paper' },
    breakdownQuality: { zh: '卷质', en: 'Quality' },
    breakdownPresence: { zh: '临场', en: 'Presence' },
    breakdownResilience: { zh: '身心 / 策略', en: 'Resilience' },
    breakdownEnding: { zh: '结局', en: 'Ending' },
    whyScore: { zh: '查落卷 · 为什么是这个分', en: 'Review the paper · why this score' },
    whyHide: { zh: '收起落卷', en: 'Hide review' },
    whyIntro: { zh: '落第者十日内可到布政司查阅落卷；这里是你的“卷子”与分项算法——朱批为游戏化生成，不冒充真实考官。', en: 'Those who failed could inspect their papers at the provincial treasury within ten days. Here is your “paper” and the scoring arithmetic—the red comments are game-generated, not a real examiner’s.' },
    whyInputs: { zh: '原始输入', en: 'Raw inputs' },
    whyFormula: { zh: '公式', en: 'Formulas' },
    whyFit: { zh: '早退上限：按规则对早退结局的 P 上限做了截断（服务端一致性）。', en: 'Early-exit cap: P was trimmed to the rule’s early-exit ceiling (server consistency).' },
    endingAmplified: { zh: '这是被放大的个体，不是统计样本。', en: 'This is an amplified individual, not a statistical sample.' },
    endingRefLine: { zh: '历史参照：{rate}（{note}）。它不是你的概率，也不是本局的中举方式。', en: 'Historical reference: {rate} ({note}). It is not your odds, and not how this run was decided.' },
    endingYourLine: { zh: '你的表现分：P {p} / 中举线 {line} → {res}；科举分 {score}。能否中举由表现分与中举线决定。', en: 'Your performance: P {p} / pass line {line} → {res}; score {score}. Passing is decided by performance and the line.' },
    endingDotsPass: { zh: '中举：1,000 个点里 {n} 个亮起，你是其中一个。', en: 'Passed: {n} of 1,000 dots light up, and you are one of them.' },
    endingDotsFail: { zh: '榜外：1,000 个点里 {n} 个亮起，你停在其余 {dark} 个暗点中。', en: 'Outside the list: {n} of 1,000 dots light up; you stay among the other {dark}.' },
    endingDotsEarly: { zh: '你进了场，但没能让名字抵达榜上。', en: 'You entered the hall, but your name never reached the list.' },
    endingDotsOut: { zh: '你甚至没有走进这 1,000 个点里。', en: 'You never even stepped into the 1,000 dots.' },
    endingPercentile: { zh: '在已提交的 {total} 份答卷中，你超过了 {x}% 的考生（{scope}）。这是玩家表现，不是历史录取率。', en: 'Among {total} submitted papers, you placed above {x}% of candidates ({scope}). This is player performance, not a historical rate.' },
    endingPercentileLow: { zh: '暂列第 {rank} / 共 {total} 位（样本不足 5 位，暂不计算超过 X%）。', en: 'Currently No. {rank} of {total} (fewer than 5 samples—no percentile yet).' },
    endingPendingPct: { zh: '提交后查看你在玩家中的名次；本机榜满 5 份后也会给出本机百分位。', en: 'Submit to see your rank among players; the local board shows a percentile once it has 5 entries.' },
    endingCompleted: { zh: '你完成了 {n}% 的九天（{done} / 18 格）。', en: 'You completed {n}% of the nine days ({done} / 18 slots).' },
    endingTime: { zh: '本局用时 {mm}:{ss}', en: 'Run time {mm}:{ss}' },
    endingSeed: { zh: '签号 {seed}', en: 'Seed {seed}' },
    endingPeople: { zh: '榜外的人，后来改写了历史', en: 'Outside the list, some rewrote history' },
    endingPeopleGold: { zh: '金榜上的人，后来走了不同的路', en: 'On the Golden List, they walked different roads' },
    endingPeopleNote: { zh: '人物卡为示意呈现，非史料原文；不简化因果。', en: 'Cards are illustrative, not primary sources; no simple causation is claimed.' },
    endingReviewCard: { zh: '落第者十日内可到布政司查阅落卷；落卷交县府学。', en: 'Those who failed could inspect their papers at the provincial treasury within ten days; failed papers went to the local schools.' },
    endingFubang: { zh: '你的卷子曾入堂备 / 副榜边——副贡不算举人，不能赴会试。', en: 'Your paper reached the reserve edge—a supplementary rank, not a juren, and no route to the metropolitan examination.' },
    endingProfileNote: { zh: '本局考区：{profile} · 家世：{family} · 家世只改变资源，不改变中举线。', en: 'Region: {profile} · Household: {family}. Household changes resources, never the pass line.' },
    endingQingNote: { zh: '制度剧本 · 游戏化结果：清代会试/殿试无可靠录取率；本段为制度示意与游戏化判定，不是历史统计。', en: 'Institutional script · game result: no reliable Qing metropolitan/palace rate survives; this stretch is a game scenario, not a historical statistic.' },
    endingMingNote: { zh: '有据参照：明代会试平均约 8.6%（郭培贵 2006）；殿试只排名。本局名次为游戏化判定。', en: 'Documented reference: the Ming metropolitan average was about 8.6% (Guo Peigui 2006); the palace exam ranked only. The rank here is a game check.' },
    endingAgain: { zh: '再考一次', en: 'Sit it again' },
    againSame: { zh: '同签再考', en: 'Same seed' },
    againSameDesc: { zh: '同一签、同一事件序列，换一种打法', en: 'Same seed and event order, a different play' },
    againNew: { zh: '换一签', en: 'New seed' },
    againNewDesc: { zh: '新签、重抽籍贯与家世', en: 'New seed, redraw origin and household' },
    againRegion: { zh: '换考区', en: 'Change region' },
    againRegionDesc: { zh: '回序章，换一个时代与考区', en: 'Back to the prologue, another era' },
    copySeed: { zh: '复制同签挑战链接', en: 'Copy same-seed challenge link' },
    copied: { zh: '已复制', en: 'Copied' },
    /* leaderboard */
    lbTitle: { zh: '金榜 · 玩家榜', en: 'The Golden List · players' },
    lbNote: { zh: '借游戏之名；历史金榜为殿试榜。本榜为玩家表现分排序，与历史录取率无关。', en: 'Borrowing the name: the historical Golden List was the palace list. This board ranks players’ performance scores and has nothing to do with historical rates.' },
    lbTabOverall: { zh: '金榜（总榜）', en: 'Golden List (all)' },
    lbTabProfile: { zh: '同年榜（本考区）', en: 'Same-year list (this region)' },
    lbEmpty: { zh: '还没有人上榜——做第一个留下名字的人。', en: 'No one is on the list yet—be the first to leave a name.' },
    lbOffline: { zh: '本机榜（未连接在线榜）', en: 'Local board (not connected to the online list)' },
    lbOnline: { zh: '在线榜', en: 'Online list' },
    lbRefresh: { zh: '刷新', en: 'Refresh' },
    lbLoading: { zh: '正在看榜…', en: 'Reading the list…' },
    lbError: { zh: '在线榜暂时不可用，已显示本机记录。', en: 'The online list is unavailable; showing local records.' },
    lbRank: { zh: '名次', en: 'Rank' },
    lbName: { zh: '考生', en: 'Candidate' },
    lbScore: { zh: '科举分', en: 'Score' },
    lbEnding: { zh: '结局', en: 'Ending' },
    lbRegion: { zh: '考区', en: 'Region' },
    lbFamily: { zh: '家世', en: 'Household' },
    lbDate: { zh: '日期', en: 'Date' },
    lbYou: { zh: '你', en: 'You' },
    lbFirst: { zh: '榜首', en: 'No. 1' },
    lbTotal: { zh: '共 {n} 位考生', en: '{n} candidates' },
    lbSelfRank: { zh: '我的名次', en: 'My place' },
    lbDisclosure: { zh: '榜单成绩为玩家自报，已做范围、分项与结局一致性校验；把它当作同场互看，而不是电竞排名。', en: 'Scores are self-reported with range, breakdown and ending consistency checks; treat this as a shared year-list, not an esports ladder.' },
    lbPrivacy: { zh: '不采集真实姓名、邮箱或设备指纹；提交可选、可匿名。', en: 'No real names, emails or fingerprints collected; submission is optional and can be anonymous.' },
    submitTitle: { zh: '记入金榜 · 玩家榜', en: 'Enter the Golden List · players' },
    submitNote: { zh: '可选、可匿名；只记录你的成绩与结局，不含真实姓名或联系方式。', en: 'Optional and anonymous; records only your score and ending—no real names or contact details.' },
    nickname: { zh: '昵称（1–16 字，可留空匿名）', en: 'Nickname (1–16 chars; leave blank to be anonymous)' },
    nicknamePlaceholder: { zh: '匿名考生', en: 'Anonymous Candidate' },
    anonymous: { zh: '匿名上榜', en: 'Submit anonymously' },
    submitBtn: { zh: '提交到金榜', en: 'Submit to the Golden List' },
    submitLocalBtn: { zh: '记入本机榜（离线）', en: 'Record on local board (offline)' },
    submitting: { zh: '正在提交…', en: 'Submitting…' },
    submittedOk: { zh: '已上榜：金榜第 {rank} / {total} 位；同年榜第 {prank} / {ptotal} 位。', en: 'On the list: No. {rank} of {total} overall; No. {prank} of {ptotal} in your region.' } ,
    submittedLocal: { zh: '已记入本机榜；在线榜恢复后可再来提交。', en: 'Recorded on the local board; submit again when the online list returns.' },
    submittedAlready: { zh: '这份成绩已经提交过了（按已上榜处理）。', en: 'This run was already submitted (treated as on the list).' },
    submitError: { zh: '提交失败：{msg}', en: 'Submission failed: {msg}' },
    submitNeedName: { zh: '请填写昵称，或勾选匿名', en: 'Enter a nickname or choose anonymous' },
    submitNoAuto: { zh: '未提交到在线榜；本机已保留记录。', en: 'Not submitted online; a local record is kept.' },
    submitDone: { zh: '已提交', en: 'Submitted' },
    submitLater: { zh: '暂不上榜', en: 'Not now' },
    boardSeeAll: { zh: '查看完整榜单', en: 'See the full list' },
    lbDisclaimerFoot: { zh: '「金榜」在历史上特指殿试榜；本榜借用其名，是玩家表现榜，非史料榜单。', en: '“The Golden List” historically meant the palace list; this board borrows the name and ranks players’ performance only.' },
    /* gallery */
    galTitle: { zh: '结局图鉴', en: 'Ending gallery' },
    galProgress: { zh: '已解锁 {n} / 11', en: 'Unlocked {n} / 11' },
    galLocked: { zh: '未至', en: 'Not yet reached' },
    galHint: { zh: '提示', en: 'Hint' },
    galCount: { zh: '到达 {n} 次 · 最佳 {s} 分', en: 'Reached {n}× · best {s}' },
    galPeople: { zh: '人物卡', en: 'People cards' },
    galPeopleLocked: { zh: '在榜外遇见', en: 'Meet them outside the list' },
    galClose: { zh: '关闭图鉴', en: 'Close gallery' },
    /* settings */
    setTitle: { zh: '设置', en: 'Settings' },
    setLang: { zh: '语言', en: 'Language' },
    setSfx: { zh: '音效', en: 'Sound effects' },
    setMusic: { zh: '环境音 / 音乐', en: 'Ambience / music' },
    setReduce: { zh: '减少动效', en: 'Reduce motion' },
    setTiming: { zh: '写卷与应急的反应玩法', en: 'Reaction play for writing & coping' },
    setTimingOff: { zh: '关 = 使用稳写 / 三选一辅助', en: 'Off = steady-writing / choice assists' },
    setSkip: { zh: '快进已读文本', en: 'Fast-forward read text' },
    setTips: { zh: '显示预计数值', en: 'Show expected numbers' },
    setNick: { zh: '默认昵称', en: 'Default nickname' },
    setAuto: { zh: '默认提交到金榜', en: 'Submit by default' },
    setReset: { zh: '重置本机数据', en: 'Reset local data' },
    setResetConfirm: { zh: '再点一次确认：清除存档、图鉴、本机榜与设置', en: 'Click again to confirm: clears save, gallery, local board and settings' },
    setResetDone: { zh: '本机数据已清除', en: 'Local data cleared' },
    saved: { zh: '已保存', en: 'Saved' },
    on: { zh: '开', en: 'On' },
    off: { zh: '关', en: 'Off' },
    /* share */
    shareTitle: { zh: '我的成绩单', en: 'My scorecard' },
    shareLead: { zh: '把这张成绩单发出去——不剧透过程，只留一个名字和一个分数。', en: 'Send the scorecard—no spoilers, just a name and a score.' },
    shareOpen: { zh: '生成分享卡', en: 'Make a scorecard' },
    shareDownload: { zh: '下载 PNG', en: 'Download PNG' },
    shareCopy: { zh: '复制战绩文本', en: 'Copy score text' },
    sharePlatform: { zh: '系统分享', en: 'Share' },
    shareCopied: { zh: '战绩文本已复制', en: 'Score text copied' },
    sharePreview: { zh: '分享卡预览', en: 'Scorecard preview' },
    sharePrivacy: { zh: '分享卡只含你自己的成绩，不含他人数据；不采集真实姓名。', en: 'The card holds only your own result, never others’ data; no real names collected.' },
    shareFailed: { zh: '生成失败：已改为复制战绩文本。', en: 'Generation failed: copied the score text instead.' },
    /* misc */
    closeEsc: { zh: '按 Esc 关闭', en: 'Esc to close' },
    notFound: { zh: '未找到', en: 'Not found' },
    retry: { zh: '重试', en: 'Retry' },
    newEndingUnlocked: { zh: '新结局已收入图鉴', en: 'New ending added to the gallery' },
    audioTap: { zh: '点击任意处启用声音', en: 'Click anywhere to enable sound' }
  };
  U.STR = STR;
  var UI_ALIAS = { continueBtn: 'continue', submitBtn: 'submit', lbOffline: 'offlineBoard', lbOnline: 'onlineBoard', lbEmpty: 'emptyBoard', beginShort: 'begin' };
  U.t = function (C, lang, key, vars) {
    var over = (C && C.ui) || {};
    var entry = over[key] || (UI_ALIAS[key] ? over[UI_ALIAS[key]] : null) || STR[key];
    var s = entry ? U.L(entry, lang) : key;
    if (vars) Object.keys(vars).forEach(function (k) { s = s.replace(new RegExp('\\{' + k + '\\}', 'g'), String(vars[k])); });
    return s;
  };

  /* ============================================================ icons */
  var ICONS = {
    body: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c2.2 0 3.6 1.7 3.6 4 0 1.4-.4 2.4-1.1 3.2l3.3 2.2c.8.5 1.2 1.2 1.2 2.2v2.8c0 .8-.6 1.4-1.4 1.4H6.4c-.8 0-1.4-.6-1.4-1.4v-2.8c0-1 .4-1.7 1.2-2.2l3.3-2.2C8.8 9.4 8.4 8.4 8.4 7c0-2.3 1.4-4 3.6-4Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
    mind: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4.2c-2.2-1.6-5-1.4-6.4.2-1.5 1.7-1.4 4.4-.4 6.3-1 1.5-1 3.7.2 5.1 1.3 1.6 3.6 2 5.4 1.2 1.1.9 2.6.9 3.7 0 1.8.8 4.1.4 5.4-1.2 1.2-1.4 1.2-3.6.2-5.1 1-1.9 1.1-4.6-.4-6.3-1.4-1.6-4.2-1.8-6.4-.2Z" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 5v14M8.2 9.4c1 .4 1.8 1 2.3 1.9M15.8 9.4c-1 .4-1.8 1-2.3 1.9" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>',
    paper: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="3.5" width="14" height="17" rx="1.2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M9 3.5v17M12 3.5v17M15 3.5v17M5 7h14M5 17h14" stroke="currentColor" stroke-width="1" opacity=".55"/></svg>',
    quality: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20c2-1.3 3.4-1.3 5.2-.2 2 1.2 3.8 1.1 5.5-.2 1.4-1 2.4-1.2 3.3-1" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M15.5 4.5c1.6 2.5 1.5 5.6-.4 8-1 1.2-2.2 2-3.6 2.5-2.6-.4-4.4-2.4-4.5-5.1-.2-3.2 2-5.8 5.2-6.2.9-.1 2 0 3.3.8Z" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
    silver: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7.6" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="9.6" y="9.6" width="4.8" height="4.8" rx=".6" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>',
    ideas: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 17.5h6M10 20h4M8.5 14.5C7.3 13.4 6.5 12 6.5 10.2 6.5 7 9 4.5 12 4.5s5.5 2.5 5.5 5.7c0 1.8-.8 3.2-2 4.3-.6.6-.9 1.2-.9 2H9.4c0-.8-.3-1.4-.9-2Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    msg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 6.5h15v10h-8l-4 3v-3h-3Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M8 10h8M8 13h5" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>',
    hint: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 6.5c2.5-1 5-.4 7.5 1.4 2.5-1.8 5-2.4 7.5-1.4v10.2c-2.5-1-5-.4-7.5 1.4-2.5-1.8-5-2.4-7.5-1.4Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M12 8v10" stroke="currentColor" stroke-width="1.3"/></svg>',
    candle: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2c1.8 2.2 2.8 3.9 2.8 5.4a2.8 2.8 0 0 1-5.6 0c0-1.5 1-3.2 2.8-5.4Z" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="9.2" y="11.5" width="5.6" height="8.5" rx="1" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M7 20.5h10" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 7.5V12l3 2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    seal: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 8h8v8H8Z" fill="none" stroke="currentColor" stroke-width="1.2" opacity=".6"/></svg>',
    rain: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 14.5a4 4 0 0 1 .4-8 5.5 5.5 0 0 1 10.5 1.6A3.3 3.3 0 0 1 17 14.5Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M8.5 17.5 7.5 20M12.5 17.5 11.5 20M16.5 17.5 15.5 20" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    sound: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M15 9.2c1.4 1.5 1.4 4.1 0 5.6M17.6 6.8c2.8 2.8 2.8 7.6 0 10.4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    mute: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="m15.5 9.5 5 5M20.5 9.5l-5 5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    gear: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M6 6l1.6 1.6M16.4 16.4 18 18M18 6l-1.6 1.6M7.6 16.4 6 18" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    info: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 10.5V16M12 7.8v.3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6.5 18.5 12 13 17.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    share: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M8 7.5 12 3.5l4 4M5 13v5.5h14V13" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    trophy: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4.5h8v5.2a4 4 0 0 1-8 0Z" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 6H5.2c0 2.6 1.2 4 3 4.2M16 6h2.8c0 2.6-1.2 4-3 4.2M12 13.7v3.6M8.5 20h7M9.8 17.3h4.4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>'
  };
  U.icon = function (name) { return ICONS[name] || ''; };

  /* ============================================================ effects helpers */
  U.fxChips = function (fx, lang, C, opts) {
    if (!fx) return '';
    opts = opts || {};
    var map = { body: 'statBody', mind: 'statMind', paper: 'statPaper', silver: 'statSilver', ideas: 'statIdeas', neat: 'statNeat', messages: 'statMessages', hints: 'statHints', oilPaper: 'statOil', spareCandle: 'statCandle', nextWriteProgress: 'statPaper', nextWriteStability: 'statQuality' };
    var out = [];
    Object.keys(map).forEach(function (k) {
      if (typeof fx[k] !== 'number' || fx[k] === 0) return;
      var v = fx[k], sign = v > 0 ? '+' : '−';
      var cls = v > 0 ? 'pos' : 'neg';
      out.push('<span class="kj-chip ' + cls + '">' + U.esc(U.t(C, lang, map[k])) + ' ' + sign + Math.abs(v) + '</span>');
    });
    if (typeof fx.sick === 'number' && fx.sick !== 0) out.push('<span class="kj-chip neg">' + U.esc(U.t(C, lang, 'statSick')) + ' ' + fx.sick + '</span>');
    if (fx._cold) out.push('<span class="kj-chip neg">' + U.esc(U.t(C, lang, 'coldMeal')) + '</span>');
    return out.join('');
  };
  U.fmtFxText = function (fx, lang, C) {
    var chips = U.fxChips(fx, lang, C);
    return chips ? chips : '';
  };

  /* ============================================================ art probing (optional assets from scene-artist) */
  U.asset = { cell: {}, map: {}, ready: false };
  U.probeAssets = function (cb) {
    var states = ['day', 'dusk', 'night', 'rain', 'sick', 'sleep', 'write', 'collect'];
    var pending = 0, done = false;
    function finish() { if (done) return; done = true; U.asset.ready = true; if (cb) cb(); }
    function tryImg(url, ok) {
      pending++;
      var img = new Image();
      img.onload = function () { ok(true); pending--; if (pending <= 0) finish(); };
      img.onerror = function () { ok(false); pending--; if (pending <= 0) finish(); };
      img.src = url;
    }
    try { states.forEach(function (s) { U.asset.cell[s] = false; tryImg('assets/art/cell/cell-' + s + '.svg', function (ok) { U.asset.cell[s] = ok; }); }); } catch (e) { finish(); }
    try {
      ['qing-daoguang-zhejiang', 'qing-qianlong-shandong', 'qing-qianlong-jiangnan', 'ming-wanli'].forEach(function (p) {
        U.asset.map[p] = false;
        tryImg('assets/art/map/profiles/keju-map-' + p + '.svg', function (ok) { U.asset.map[p] = ok; });
      });
    } catch (e2) { /* ignore */ }
    setTimeout(finish, 900);
  };

  /* ============================================================ fallback cell scene (inline SVG, original) */
  U.cellSVG = function (st) {
    st = st || {};
    var time = st.time || 'day'; // day | night | dusk
    var weather = st.weather || 'none'; // none | rain | moon | heat
    var pose = st.pose || 'rest'; // write | rest | sleep
    var sick = !!st.sick;
    var cls = 'kj-cell-svg';
    var inkLines = '';
    var n = Math.max(0, Math.min(30, Math.round((st.paper || 0) / 100 * 30)));
    for (var i = 0; i < 30; i++) {
      var col = i % 10, row = Math.floor(i / 10);
      inkLines += '<rect x="' + (260 + col * 4.4) + '" y="' + (218 + row * 11) + '" width="2" height="8" opacity="' + (i < n ? 1 : 0) + '"/>';
    }
    var rainLines = '';
    if (weather === 'rain') {
      for (var r = 0; r < 16; r++) {
        var rx = 20 + r * 37, ry = 10 + ((r * 53) % 140);
        rainLines += '<line x1="' + rx + '" y1="' + ry + '" x2="' + (rx - 8) + '" y2="' + (ry + 28) + '"/>';
      }
    }
    var fig = pose === 'sleep'
      ? '<g class="kj-fig-sleep"><rect x="100" y="256" width="78" height="14" rx="7" fill="#3D3429"/><circle cx="170" cy="258" r="9" fill="#3D3429"/><path d="M106 258c10-8 30-10 44-6" stroke="#F3E9D3" stroke-width="1.4" fill="none" opacity=".35"/></g>'
      : '<g class="kj-fig-seated ' + (pose === 'write' ? 'is-write' : 'is-rest') + '"><path d="M286 200c-26 2-42 22-46 52h124c-4-30-20-50-46-52z" fill="#3D3429"/><path d="M300 200l-14 0 14 12 14-12z" fill="#F3E9D3" opacity=".9"/><circle cx="300" cy="184" r="15" fill="#3D3429"/><path d="M286 176c2-10 26-10 28 0" fill="#1A1713"/><path d="M292 188c2 2 4 2 6 0M304 188c2 2 4 2 6 0" stroke="#F3E9D3" stroke-width="1.2" fill="none" opacity=".55"/><path class="kj-arm" d="M330 214c14 8 22 22 24 34l7 0c-1-15-10-30-25-40z" fill="#3D3429"/></g>';
    return '' +
      '<svg class="' + cls + '" viewBox="0 0 600 420" role="img" aria-label="' + U.esc(st.alt || '号舍场景示意：日/夜/雨与考生状态（原创插画）') + '" focusable="false">' +
      '<defs>' +
      '<pattern id="kjbrick" width="46" height="22" patternUnits="userSpaceOnUse"><rect width="46" height="22" fill="#EADCC0"/><path d="M0 0H46M0 22H46M12 0V22M35 0V22" stroke="rgba(107,74,47,.3)" stroke-width="1" fill="none"/></pattern>' +
      '<radialGradient id="kjglow" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#F6D38A" stop-opacity=".92"/><stop offset="100%" stop-color="#F6D38A" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="kjnight" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#243033"/><stop offset="100%" stop-color="#101517"/></linearGradient>' +
      '</defs>' +
      '<rect x="0" y="0" width="600" height="420" fill="' + (time === 'night' ? '#171E20' : '#F3E9D3') + '"/>' +
      '<rect x="78" y="58" width="444" height="248" fill="' + (time === 'night' ? '#2A3737' : 'url(#kjbrick)') + '"/>' +
      '<polygon points="0,58 78,58 78,306 0,420" fill="' + (time === 'night' ? '#1F2A2B' : '#E2D2B2') + '"/>' +
      '<polygon points="600,58 522,58 522,306 600,420" fill="' + (time === 'night' ? '#1F2A2B' : '#E2D2B2') + '"/>' +
      '<path d="M0 58H600M78 58V306M522 58V306" stroke="rgba(26,23,19,.35)" stroke-width="1" fill="none"/>' +
      '<rect x="66" y="44" width="468" height="16" fill="#6B4A2F"/><rect x="66" y="60" width="18" height="252" fill="#6B4A2F"/><rect x="516" y="60" width="18" height="252" fill="#6B4A2F"/>' +
      '<rect x="268" y="70" width="64" height="24" fill="#6B4A2F" stroke="#4A3220" stroke-width="1"/><text x="300" y="87" text-anchor="middle" font-family="Noto Serif SC, serif" font-size="14" font-weight="700" fill="#F3E9D3" letter-spacing="3">号舍</text>' +
      '<rect x="406" y="108" width="86" height="70" fill="' + (time === 'night' ? '#0E1416' : '#DDE4E4') + '" stroke="#6B4A2F" stroke-width="5"/>' +
      '<path d="M449 108V178M406 143H492M427 108V178M471 108V178" stroke="#6B4A2F" stroke-width="2.4" fill="none"/>' +
      (time === 'night' && weather !== 'rain' ? '<circle cx="449" cy="140" r="16" fill="#F4E7B8" opacity=".85"/>' : '') +
      (weather === 'rain' ? '<g class="kj-rain">' + rainLines + '</g>' : '') +
      '<rect x="0" y="306" width="600" height="114" fill="' + (time === 'night' ? '#1B2426' : '#D9C6A3') + '"/>' +
      '<path d="M0 306H600M0 340H600M0 378H600M120 306V420M260 306V420M400 306V420M520 306V420" stroke="rgba(107,74,47,.25)" stroke-width="1" fill="none"/>' +
      '<path d="M78 306H522" stroke="#6B4A2F" stroke-width="3"/>' +
      '<rect x="92" y="282" width="92" height="16" fill="#8A5F3A" rx="2"/><rect x="100" y="268" width="76" height="14" rx="4" fill="#B7A07A"/>' +
      '<rect x="176" y="252" width="248" height="14" fill="#8A5F3A" rx="2"/><rect x="176" y="266" width="248" height="5" fill="#6B4A2F"/><rect x="190" y="271" width="12" height="62" fill="#6B4A2F"/><rect x="398" y="271" width="12" height="62" fill="#6B4A2F"/>' +
      fig +
      '<g><rect x="246" y="212" width="122" height="42" fill="' + (time === 'night' ? '#F1D9A8' : '#FBF6E9') + '" stroke="#A63B2A" stroke-width="1.4"/><path d="M258 212V254M272 212V254M286 212V254M300 212V254M314 212V254M328 212V254M342 212V254M356 212V254" stroke="rgba(166,59,42,.35)" stroke-width="1"/><g fill="#3D3429">' + inkLines + '</g></g>' +
      '<rect x="208" y="244" width="28" height="8" rx="2" fill="#2B241D"/><ellipse cx="222" cy="247" rx="9" ry="2.4" fill="#4C4438"/><path d="M236 246L254 226" stroke="#5C4A32" stroke-width="2.4" stroke-linecap="round"/><path d="M254 226l5-6" stroke="#1A1713" stroke-width="3" stroke-linecap="round"/>' +
      '<circle id="kjcandleGlow" cx="398" cy="228" r="' + (time === 'night' ? 62 : 40) + '" fill="url(#kjglow)" opacity="' + (time === 'night' ? '.95' : '.3') + '"/>' +
      '<rect x="394" y="226" width="8" height="26" fill="#EAD9B4" stroke="#B7A07A" stroke-width="1"/><path d="M390 252h16l3 6h-22z" fill="#6B4A2F"/>' +
      '<g class="kj-flame"><ellipse cx="398" cy="218" rx="4.2" ry="8" fill="#E9A23B"/><ellipse cx="398" cy="220" rx="2.2" ry="5" fill="#F8E7B0"/></g>' +
      '<ellipse cx="462" cy="248" rx="13" ry="4" fill="#7E6A4E"/><path d="M449 248c0 8 5 12 13 12s13-4 13-12" fill="#B7A07A" stroke="#6B4A2F" stroke-width="1.2"/>' +
      (sick ? '<path d="M430 236c0 6 4 9 9 9s9-3 9-9" fill="#8C9A8A" stroke="#5C6A5C" stroke-width="1.2"/><path d="M434 232c2-6 6-6 8 0" stroke="rgba(90,110,90,.6)" stroke-width="1.2" fill="none"/>' : '') +
      (time === 'night' ? '<rect x="0" y="0" width="600" height="420" fill="#101517" opacity=".28"/>' : '') +
      '</svg>';
  };
  U.cellStateFor = function (run, opts) {
    opts = opts || {};
    if (opts.leave === 'sleep') return { state: 'sleep', img: 'sleep', time: 'night', pose: 'sleep', weather: 'none' };
    var slot = run.slot || 'D1D';
    var m = { day: parseInt(slot.slice(1, 2), 10), phase: slot.slice(2) };
    var night = m.phase === 'N';
    var weather = 'none';
    if (slot === 'D2N' || slot === 'D9D' || slot === 'D8N') weather = 'rain';
    if (slot === 'D8N') weather = 'moon';
    if (run.sick > 0) return { state: 'sick', img: 'sick', time: night ? 'night' : 'day', pose: 'rest', weather: 'none', sick: true };
    if (opts.pose === 'write' || opts.action === 'write') return { state: night ? 'night' : 'write', img: night ? 'night' : 'write', time: night ? 'night' : 'day', pose: 'write', weather: weather };
    if (night) return { state: weather === 'moon' ? 'night' : 'night', img: 'night', time: 'night', pose: 'rest', weather: weather };
    if (weather === 'rain') return { state: 'rain', img: 'rain', time: 'day', pose: 'rest', weather: 'rain' };
    return { state: 'day', img: 'day', time: 'day', pose: 'rest', weather: 'none' };
  };
  U.sceneHTML = function (run, opts) {
    opts = opts || {};
    var st = U.cellStateFor(run, opts);
    var artOk = U.asset.ready && U.asset.cell && U.asset.cell[st.img];
    var fallback = U.cellSVG({ time: st.time, weather: st.weather, pose: st.pose, sick: st.sick, paper: run.paper });
    if (artOk) {
      return '<div class="kj-scene kj-scene--art" data-state="' + st.state + '"><img class="kj-scene-img" src="assets/art/cell/cell-' + st.img + '.svg" alt="" onerror="this.classList.add(\'is-missing\');this.nextElementSibling.classList.add(\'is-shown\')"><div class="kj-scene-fb">' + fallback + '</div></div>';
    }
    return '<div class="kj-scene" data-state="' + st.state + '">' + fallback + '</div>';
  };

  /* ============================================================ fallback map (cartogram, 18 Qing provinces + Ming layers) */
  var MAP_PROV = [
    { id: 'gansu', x: 74, y: 86, w: 74, h: 46 },
    { id: 'shaanxi', x: 158, y: 92, w: 68, h: 52 },
    { id: 'shanxi', x: 236, y: 62, w: 62, h: 48 },
    { id: 'zhili', x: 308, y: 44, w: 72, h: 48 },
    { id: 'shandong', x: 392, y: 78, w: 78, h: 52 },
    { id: 'henan', x: 262, y: 132, w: 72, h: 52 },
    { id: 'sichuan', x: 96, y: 168, w: 88, h: 62 },
    { id: 'hubei', x: 240, y: 200, w: 74, h: 50 },
    { id: 'anhui', x: 344, y: 180, w: 58, h: 52 },
    { id: 'jiangsu', x: 410, y: 150, w: 66, h: 54 },
    { id: 'zhejiang', x: 452, y: 218, w: 62, h: 58 },
    { id: 'jiangxi', x: 344, y: 246, w: 60, h: 62 },
    { id: 'hunan', x: 262, y: 266, w: 68, h: 56 },
    { id: 'fujian', x: 438, y: 296, w: 58, h: 52 },
    { id: 'yunnan', x: 100, y: 300, w: 82, h: 58 },
    { id: 'guizhou', x: 196, y: 326, w: 66, h: 48 },
    { id: 'guangxi', x: 280, y: 356, w: 74, h: 46 },
    { id: 'guangdong', x: 372, y: 362, w: 82, h: 48 }
  ];
  var MAP_MING = {
    beizhili: { x: 308, y: 44, w: 72, h: 48 }, nanzhili: { x: 384, y: 152, w: 92, h: 56 }, shandong: { x: 392, y: 78, w: 78, h: 52 },
    shanxi: { x: 236, y: 62, w: 62, h: 48 }, henan: { x: 262, y: 132, w: 72, h: 52 }, shaanxi: { x: 158, y: 92, w: 68, h: 52 },
    zhejiang: { x: 452, y: 218, w: 62, h: 58 }, jiangxi: { x: 344, y: 246, w: 60, h: 62 }, huguang: { x: 240, y: 200, w: 86, h: 112 },
    sichuan: { x: 96, y: 168, w: 88, h: 62 }, fujian: { x: 438, y: 296, w: 58, h: 52 }, guangdong: { x: 372, y: 362, w: 82, h: 48 },
    guangxi: { x: 280, y: 356, w: 74, h: 46 }, yunnan: { x: 100, y: 300, w: 82, h: 58 }, guizhou: { x: 196, y: 326, w: 66, h: 48 }
  };
  var MAP_NAMES = {
    zhili: { zh: '直隶', en: 'Zhili' }, shandong: { zh: '山东', en: 'Shandong' }, shanxi: { zh: '山西', en: 'Shanxi' }, henan: { zh: '河南', en: 'Henan' },
    jiangsu: { zh: '江苏', en: 'Jiangsu' }, anhui: { zh: '安徽', en: 'Anhui' }, jiangxi: { zh: '江西', en: 'Jiangxi' }, zhejiang: { zh: '浙江', en: 'Zhejiang' },
    fujian: { zh: '福建', en: 'Fujian' }, hubei: { zh: '湖北', en: 'Hubei' }, hunan: { zh: '湖南', en: 'Hunan' }, shaanxi: { zh: '陕西', en: 'Shaanxi' },
    gansu: { zh: '甘肃', en: 'Gansu' }, sichuan: { zh: '四川', en: 'Sichuan' }, guangdong: { zh: '广东', en: 'Guangdong' }, guangxi: { zh: '广西', en: 'Guangxi' },
    yunnan: { zh: '云南', en: 'Yunnan' }, guizhou: { zh: '贵州', en: 'Guizhou' },
    beizhili: { zh: '北直隶', en: 'Northern Zhili' }, nanzhili: { zh: '南直隶', en: 'Southern Zhili' }, huguang: { zh: '湖广', en: 'Huguang' }
  };
  U.MAP_NAMES = MAP_NAMES;
  U.MAP_PROV = MAP_PROV;
  U.MAP_MING = MAP_MING;
  /** Fallback inline map (schematic cartogram). opts: {profileId, focal:[], selected, ming:bool, onPick:false} */
  U.mapFallbackSVG = function (C, profileId, selected) {
    var prof = null; (C.profiles || []).forEach(function (p) { if (p.id === profileId) prof = p; });
    var ming = profileId === 'ming-wanli';
    var focal = (prof && prof.focal) || [];
    var provs = ming ? MAP_MING : MAP_PROV;
    var out = '<svg class="kj-map-svg" viewBox="0 0 560 440" role="group" aria-label="' + U.esc('历史政区示意地图') + '">';
    out += '<defs>' +
      '<pattern id="kjhatchS" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="7" stroke="rgba(166,59,42,.55)" stroke-width="2"/></pattern>' +
      '<pattern id="kjhatchN" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><line x1="0" y1="0" x2="0" y2="7" stroke="rgba(76,91,87,.6)" stroke-width="2"/></pattern>' +
      '<pattern id="kjhatchC" width="8" height="8" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.5" fill="rgba(185,138,66,.85)"/></pattern>' +
      '</defs>';
    // 计里画方 grid
    out += '<g opacity=".45" stroke="rgba(166,59,42,.22)" stroke-width=".7">';
    for (var gx = 20; gx < 560; gx += 44) out += '<line x1="' + gx + '" y1="8" x2="' + gx + '" y2="432"/>';
    for (var gy = 20; gy < 440; gy += 44) out += '<line x1="8" y1="' + gy + '" x2="552" y2="' + gy + '"/>';
    out += '</g>';
    // coastline + rivers (schematic)
    out += '<path d="M474 14 C502 60 512 118 500 168 C492 208 508 252 496 296 C486 334 462 380 438 426" fill="none" stroke="rgba(26,23,19,.55)" stroke-width="1.6" stroke-dasharray="1 0"/>';
    out += '<path d="M486 22 C516 70 524 126 512 176 C504 214 518 258 506 300 C496 338 474 384 450 430" fill="none" stroke="rgba(26,23,19,.22)" stroke-width="1"/>';
    out += '<path d="M74 148 C130 126 190 128 236 140 C286 152 330 150 386 132" fill="none" stroke="rgba(92,116,121,.6)" stroke-width="2.2" stroke-linecap="round"/>';
    out += '<path d="M88 250 C150 244 210 258 268 262 C330 266 382 238 430 218 C458 206 482 196 504 190" fill="none" stroke="rgba(92,116,121,.85)" stroke-width="3" stroke-linecap="round"/>';
    out += '<text x="500" y="150" font-size="10" fill="rgba(92,116,121,.9)" font-family="Noto Serif SC, serif" letter-spacing="2">东海</text>';
    // province tiles
    var list = ming ? Object.keys(MAP_MING) : MAP_PROV.map(function (p) { return p.id; });
    list.forEach(function (id) {
      var box = ming ? MAP_MING[id] : MAP_PROV.filter(function (p) { return p.id === id; })[0];
      if (!box) return;
      var isFocal = focal.indexOf(id) >= 0;
      var isSel = selected === id;
      var name = MAP_NAMES[id] || { zh: id, en: id };
      var rollPat = '';
      if (ming) {
        var roll = ({ nanzhili: 'south', zhejiang: 'south', jiangxi: 'south', fujian: 'south', huguang: 'south', guangdong: 'south', shandong: 'north', shanxi: 'north', henan: 'north', shaanxi: 'north', beizhili: 'north', sichuan: 'central', guangxi: 'central', yunnan: 'central', guizhou: 'central' })[id] || 'north';
        rollPat = roll === 'south' ? 'url(#kjhatchS)' : roll === 'north' ? 'url(#kjhatchN)' : 'url(#kjhatchC)';
      }
      out += '<g class="kj-prov' + (isFocal ? ' is-focal' : '') + (isSel ? ' is-selected' : '') + (ming ? ' is-ming' : '') + '" data-province="' + id + '" tabindex="0" role="button" aria-label="' + U.esc(U.L(name, 'zh')) + '">';
      out += '<rect x="' + box.x + '" y="' + box.y + '" width="' + box.w + '" height="' + box.h + '" rx="3" fill="' + (isFocal ? '#F6EBD4' : 'rgba(240,230,208,.72)') + '" stroke="' + (isSel ? '#A63B2A' : isFocal ? 'rgba(166,59,42,.75)' : 'rgba(26,23,19,.28)') + '" stroke-width="' + (isSel ? 2.2 : 1.2) + '"/>';
      if (rollPat) out += '<rect x="' + (box.x + 2) + '" y="' + (box.y + 2) + '" width="' + (box.w - 4) + '" height="' + (box.h - 4) + '" rx="2" fill="' + rollPat + '" opacity=".5"/>';
      out += '<text x="' + (box.x + box.w / 2) + '" y="' + (box.y + box.h / 2 + 4) + '" text-anchor="middle" font-family="Noto Serif SC, Songti SC, serif" font-size="' + (name.zh.length > 2 ? 12 : 14) + '" font-weight="700" fill="' + (isFocal ? '#1A1713' : 'rgba(61,52,41,.86)') + '" letter-spacing="1">' + U.esc(name.zh) + '</text>';
      out += '</g>';
    });
    // case markers on Qing map
    if (!ming) {
      var marks = [{ id: 'zhejiang', x: 483, y: 205, rate: '0.94%*' }, { id: 'shandong', x: 431, y: 66, rate: '1.4%' }, { id: 'jiangsu', x: 443, y: 139, rate: '0.7%' }];
      marks.forEach(function (m) {
        if (focal.indexOf(m.id) < 0 && !(m.id === 'jiangsu' && focal.indexOf('anhui') >= 0)) return;
        if (profileId === 'qing-qianlong-jiangnan' && m.id === 'jiangsu') m.rate = '0.7%';
        if (profileId === 'qing-daoguang-zhejiang' && m.id === 'zhejiang') m.rate = '0.94%*';
        out += '<g class="kj-map-case"><circle cx="' + m.x + '" cy="' + m.y + '" r="13" fill="rgba(166,59,42,.12)" stroke="#A63B2A" stroke-width="1.2"/><text x="' + m.x + '" y="' + (m.y + 3.5) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="8.5" font-weight="600" fill="#7E2A20">' + m.rate + '</text></g>';
      });
    }
    // exterior faded
    out += '<g opacity=".55" font-family="Noto Serif SC, serif" font-size="10" fill="rgba(61,52,41,.6)">';
    out += '<text x="24" y="34">蒙古</text><text x="24" y="112">新疆</text><text x="34" y="290">西藏</text><text x="128" y="204">青海</text><text x="500" y="42">盛京</text>';
    out += '</g>';
    out += '</svg>';
    return out;
  };
  /** Art map (if scene-artist delivered) with centroid hotspots from KJ_MAP_DATA. */
  U.mapArtHTML = function (C, profileId, selected) {
    var md = window.KJ_MAP_DATA;
    if (!md || !md.provinces) return null;
    var ming = profileId === 'ming-wanli';
    var src = (ming && md.mingProvinces) ? md.mingProvinces : md.provinces;
    var prof = null; (C.profiles || []).forEach(function (p) { if (p.id === profileId) prof = p; });
    var focal = (prof && prof.focal) || [];
    var imgUrl = (md.profiles && md.profiles[profileId] && md.profiles[profileId].mapSvg) ? md.profiles[profileId].mapSvg.replace(/^assets\//, 'assets/') : ('assets/art/map/profiles/keju-map-' + profileId + '.svg');
    if (imgUrl.indexOf('assets/') !== 0) imgUrl = 'assets/art/map/profiles/keju-map-' + profileId + '.svg';
    var out = '<div class="kj-map-artwrap" data-profile="' + U.esc(profileId) + '"><img class="kj-map-img" src="' + U.esc(imgUrl) + '" alt="' + U.esc('历史政区示意地图') + '" onerror="this.closest(\'.kj-map-artwrap\').classList.add(\'is-missing\')">';
    Object.keys(src).forEach(function (id) {
      var pr = src[id];
      if (!pr || !pr.centroid) return;
      var isFocal = ming ? true : focal.indexOf(id) >= 0;
      if (!ming && !isFocal) return;
      var x = (pr.centroid[0] / 1200) * 100, y = (pr.centroid[1] / 800) * 100;
      var isSel = selected === id;
      var nm = pr.name || MAP_NAMES[id] || { zh: id, en: id };
      out += '<button type="button" class="kj-hot' + (isFocal ? ' is-focal' : '') + (isSel ? ' is-selected' : '') + '" data-province="' + U.esc(id) + '" style="left:' + x.toFixed(2) + '%;top:' + y.toFixed(2) + '%" aria-label="' + U.esc(U.L(nm, 'zh')) + '" title="' + U.esc(U.L(nm, 'zh')) + '"></button>';
    });
    out += '</div>';
    return out;
  };

  /* ============================================================ 1,000 dots (Canvas) */
  U.drawDots = function (canvas, opts) {
    if (!canvas || !canvas.getContext) return;
    opts = opts || {};
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var W = canvas.clientWidth || 640, H = canvas.clientHeight || 200;
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    var seed = opts.seed || '100000';
    var rnd = window.KJEngine ? window.KJEngine.rngFor(String(seed), 'dots') : function () { return 0.5; };
    var N = 1000, passN = opts.passCount || 9, mode = opts.mode || 'setup';
    // deterministic positions with jitter in a loose grid
    var cols = 50, rows = 20;
    var pts = [];
    for (var i = 0; i < N; i++) {
      var c = i % cols, r = Math.floor(i / cols);
      var jx = (rnd() - 0.5) * 0.72, jy = (rnd() - 0.5) * 0.72;
      pts.push({ x: (c + 0.5 + jx) / cols, y: (r + 0.5 + jy) / rows, r: 0.85 + rnd() * 0.75, idx: i });
    }
    // choose pass indices deterministically scattered: use last passN-ish spread across list, or random
    var passSet = {};
    var chosen = [];
    for (var k = 0; k < passN; k++) {
      var idx = Math.floor(((k + 0.5) / passN) * N + (rnd() - 0.5) * (N / passN) * 0.6);
      idx = Math.max(0, Math.min(N - 1, idx));
      while (passSet[idx]) idx = (idx + 1) % N;
      passSet[idx] = true; chosen.push(idx);
    }
    // player red dot: own index deterministically; in pass mode pick one of pass indices; fail mode pick non-pass; early/out: outside
    var playerIdx;
    if (mode === 'pass') playerIdx = chosen[Math.max(0, Math.min(chosen.length - 1, Math.floor((opts.rank || 1) - 1) % chosen.length))];
    else if (mode === 'fail') { playerIdx = Math.floor(rnd() * N); while (passSet[playerIdx]) playerIdx = (playerIdx + 7) % N; }
    else { playerIdx = Math.floor(rnd() * N); while (passSet[playerIdx]) playerIdx = (playerIdx + 7) % N; }
    var padX = 10, padY = 12, usableW = W - padX * 2, usableH = H - padY * 2;
    var passColor = opts.dark ? '#E8C77A' : '#B98A42';
    var dimColor = opts.dark ? 'rgba(240,230,208,.28)' : 'rgba(61,52,41,.34)';
    var red = '#C0392B';
    for (var j = 0; j < N; j++) {
      var p = pts[j];
      var x = padX + p.x * usableW, y = padY + p.y * usableH;
      var isPass = !!passSet[j];
      var isPlayer = j === playerIdx && mode !== 'out';
      ctx.beginPath();
      if (isPass && (mode === 'pass' || mode === 'fail')) {
        ctx.arc(x, y, p.r + 1.3, 0, Math.PI * 2); ctx.fillStyle = passColor; ctx.globalAlpha = 1; ctx.fill();
        if (opts.dark) { ctx.beginPath(); ctx.arc(x, y, p.r + 3.2, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(232,199,122,.35)'; ctx.lineWidth = 1; ctx.stroke(); }
      } else {
        ctx.arc(x, y, p.r, 0, Math.PI * 2); ctx.fillStyle = dimColor; ctx.globalAlpha = 1; ctx.fill();
      }
      if (isPlayer) {
        ctx.beginPath(); ctx.arc(x, y, p.r + 3.6, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(192,57,43,.22)'; ctx.fill();
        ctx.beginPath(); ctx.arc(x, y, p.r + 2.2, 0, Math.PI * 2); ctx.fillStyle = red; ctx.fill();
        ctx.beginPath(); ctx.arc(x, y, p.r + 4.6, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(192,57,43,.85)'; ctx.lineWidth = 1.2; ctx.stroke();
      }
      if (mode === 'out' && j === playerIdx) {
        ctx.beginPath(); ctx.arc(x, y, p.r + 2, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(126,42,32,.6)'; ctx.lineWidth = 1.2; ctx.stroke();
      }
    }
    // label
    ctx.globalAlpha = 1;
    ctx.font = '600 10px "IBM Plex Mono", monospace';
    ctx.fillStyle = opts.dark ? 'rgba(240,230,208,.62)' : 'rgba(61,52,41,.7)';
    ctx.textAlign = 'right';
    ctx.fillText('1,000 candidates · ' + passN + ' pass', W - 10, 12);
  };

  /* ============================================================ share card (Canvas 1080×1350) */
  U.drawShareCard = function (canvas, C, end, lang, opts) {
    opts = opts || {};
    if (!canvas || !canvas.getContext) return false;
    var W = 1080, H = 1350;
    canvas.width = W; canvas.height = H;
    var ctx = canvas.getContext('2d');
    var L = lang === 'en' ? 'en' : 'zh';
    var def = end.ending || (window.KJEngine && window.KJEngine.endingDef(C, end.id)) || {};
    var prof = (window.KJEngine && window.KJEngine.profile(C, end.profileId)) || {};
    var fam = (window.KJEngine && window.KJEngine.family(C, end.familyId)) || {};
    var t = function (o) { return U.L(o, L); };
    var fontZh = '"Noto Serif SC", "Songti SC", "STSong", serif';
    var fontEn = '"Newsreader", Georgia, serif';
    var mono = '"IBM Plex Mono", ui-monospace, monospace';
    // paper background
    ctx.fillStyle = '#F0E6D0'; ctx.fillRect(0, 0, W, H);
    // subtle grain lines
    ctx.strokeStyle = 'rgba(26,23,19,.05)'; ctx.lineWidth = 1;
    for (var y = 0; y < H; y += 6) { ctx.beginPath(); ctx.moveTo(0, y + (y % 12 ? 2 : 0)); ctx.lineTo(W, y); ctx.stroke(); }
    // top band
    var dark = (end.id === 'zhuangyuan' || end.id === 'yijia' || end.id === 'jinshi' || end.id === 'juren-silence' || end.id === 'huishi-fail');
    ctx.fillStyle = '#101517'; ctx.fillRect(0, 0, W, 232);
    // --- night band motif: cell window + rain lines
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, 232); ctx.clip();
    ctx.strokeStyle = 'rgba(240,180,94,.35)'; ctx.lineWidth = 2;
    for (var r = 0; r < 26; r++) { var rx = 60 + r * 39; ctx.beginPath(); ctx.moveTo(rx, 20 + (r * 37) % 160); ctx.lineTo(rx - 18, 78 + (r * 37) % 160); ctx.stroke(); }
    ctx.fillStyle = 'rgba(240,180,94,.9)'; ctx.beginPath(); ctx.arc(880, 120, 46, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(240,180,94,.2)'; ctx.beginPath(); ctx.arc(880, 120, 110, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // brands
    ctx.fillStyle = '#F8F2E3'; ctx.textBaseline = 'alphabetic';
    ctx.font = '900 48px ' + fontZh; ctx.fillText('科举模拟', 72, 88);
    ctx.font = '500 22px ' + fontEn; ctx.fillStyle = 'rgba(248,242,227,.82)'; ctx.fillText('K E J U   S I M U L A T O R', 320, 86);
    ctx.fillStyle = '#D8B26B'; ctx.font = '600 20px ' + mono; ctx.fillText('ONE THOUSAND CANDIDATES. ONE LIST.', 72, 128);
    ctx.fillStyle = 'rgba(248,242,227,.72)'; ctx.font = '400 20px ' + fontZh; ctx.fillText(t(prof.name) + ' · ' + t(fam.name) + ' · ' + (L === 'en' ? 'Seed ' : '签号 ') + end.seed, 72, 168);
    // seal
    ctx.save(); ctx.translate(958, 188); ctx.rotate(-0.05); ctx.fillStyle = '#A63B2A'; ctx.fillRect(-56, -56, 112, 112); ctx.strokeStyle = 'rgba(248,242,227,.7)'; ctx.lineWidth = 4; ctx.strokeRect(-46, -46, 92, 92); ctx.fillStyle = '#F8F2E3'; ctx.font = '900 ' + (String(t(def.seal) || '榜').length > 1 ? 40 : 54) + 'px ' + fontZh; ctx.textAlign = 'center'; ctx.fillText(t(def.seal) || '榜', 0, 18); ctx.restore();
    // ending title
    ctx.textAlign = 'left';
    ctx.fillStyle = '#1A1713'; ctx.font = '900 72px ' + fontZh; ctx.fillText(t(def.name), 72, 330);
    var sub = t(def.tagline); ctx.fillStyle = '#7E2A20'; ctx.font = '600 30px ' + (L === 'en' ? fontEn : fontZh);
    if (sub.length > 34 && L === 'en') { ctx.font = '600 26px ' + fontEn; }
    ctx.fillText(sub, 72, 386);
    // score
    ctx.fillStyle = '#1A1713'; ctx.font = '700 22px ' + mono; ctx.fillText(L === 'en' ? 'SCORE' : '科举分', 72, 462);
    ctx.font = '700 128px ' + fontEn; ctx.fillText(String(end.score), 72, 580);
    ctx.font = '500 34px ' + fontEn; ctx.fillStyle = '#6C5E4C'; ctx.fillText('/ 1000', 72 + ctx.measureText(String(end.score)).width + 190, 576);
    // breakdown bars
    var b = end.breakdown || {};
    var rows = [
      { k: L === 'en' ? 'Paper' : '卷面', v: b.paper || 0, max: 250 },
      { k: L === 'en' ? 'Quality' : '卷质', v: b.quality || 0, max: 350 },
      { k: L === 'en' ? 'Presence' : '临场', v: b.presence || 0, max: 200 },
      { k: L === 'en' ? 'Resilience' : '身心 · 策略', v: b.resilience || 0, max: 100 },
      { k: L === 'en' ? 'Ending' : '结局', v: b.endingBonus || 0, max: 100 }
    ];
    var rx = 560, ry = 450, rw = 448, rh = 30, gap = 20;
    rows.forEach(function (row, i) {
      var yy = ry + i * (rh + gap);
      ctx.fillStyle = '#1A1713'; ctx.font = '600 20px ' + (L === 'en' ? fontEn : fontZh); ctx.fillText(row.k, rx, yy + 16);
      ctx.fillStyle = 'rgba(26,23,19,.12)'; ctx.fillRect(rx, yy + 24, rw, 6);
      ctx.fillStyle = i === 4 ? '#A63B2A' : '#3D3429'; ctx.fillRect(rx, yy + 24, Math.max(0, Math.min(1, row.v / row.max)) * rw, 6);
      ctx.fillStyle = '#6C5E4C'; ctx.font = '500 18px ' + mono; ctx.textAlign = 'right'; ctx.fillText(row.v + '/' + row.max, rx + rw, yy + 16); ctx.textAlign = 'left';
    });
    // divider
    ctx.strokeStyle = 'rgba(26,23,19,.22)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(72, 660); ctx.lineTo(1008, 660); ctx.stroke();
    // line of fact
    ctx.fillStyle = '#1A1713'; ctx.font = '500 28px ' + (L === 'en' ? fontEn : fontZh);
    var fact = t((def.share && def.share.fact) || '');
    U.wrapText(ctx, fact, 72, 716, 936, 40);
    // dots strip
    var dotsY = 880, dotsX = 72, dotsW = 936, dotsH = 150;
    ctx.fillStyle = 'rgba(16,21,23,.06)'; ctx.fillRect(dotsX, dotsY, dotsW, dotsH);
    var rnd = (window.KJEngine ? window.KJEngine.rngFor(String(end.seed), 'dots') : function () { return 0.5; });
    var N = 1000, passN = end.passCount || 9, passSet = {};
    for (var k = 0; k < passN; k++) { var ix = Math.floor(((k + 0.5) / passN) * N + (rnd() - 0.5) * (N / passN) * 0.6); ix = Math.max(0, Math.min(N - 1, ix)); while (passSet[ix]) ix = (ix + 1) % N; passSet[ix] = true; }
    var passed = end.passed;
    var playerIdx = Math.floor(rnd() * N); while (passSet[playerIdx]) playerIdx = (playerIdx + 7) % N;
    if (passed) { var arr = Object.keys(passSet).map(Number); var rank = Math.max(1, Math.min(passN, end.rank || 1)); arr.sort(function (a, c) { return a - c; }); playerIdx = arr[(rank - 1) % arr.length]; }
    for (var j = 0; j < N; j++) {
      var c = j % 50, rr = Math.floor(j / 50);
      var px = dotsX + 10 + (c + 0.5 + (rnd() - 0.5) * .6) / 50 * (dotsW - 20);
      var py = dotsY + 12 + (rr + 0.5 + (rnd() - 0.5) * .6) / 20 * (dotsH - 24);
      var isPass = !!passSet[j];
      ctx.beginPath(); ctx.arc(px, py, isPass && (passed || !passed) ? 2.4 : 1.5, 0, Math.PI * 2);
      ctx.fillStyle = (isPass && passed !== undefined) ? (passed ? '#B98A42' : 'rgba(185,138,66,.55)') : 'rgba(61,52,41,.34)';
      if (passed || end.id === 'xiangshi-fail' || end.id === 'juren-silence' || end.id === 'huishi-fail' || end.id === 'jinshi' || end.id === 'yijia' || end.id === 'zhuangyuan') { ctx.fill(); }
      if (j === playerIdx) {
        ctx.beginPath(); ctx.arc(px, py, 6.6, 0, Math.PI * 2); ctx.fillStyle = 'rgba(192,57,43,.25)'; ctx.fill();
        ctx.beginPath(); ctx.arc(px, py, 4.2, 0, Math.PI * 2); ctx.fillStyle = '#C0392B'; ctx.fill();
      }
    }
    ctx.fillStyle = '#3D3429'; ctx.font = '600 22px ' + fontZh; ctx.fillText(L === 'en' ? '1,000 candidates · ' + passN + ' pass (illustrative)' : '1,000 个考生点 · ' + passN + ' 人亮起（示意）', dotsX + 4, dotsY + dotsH + 34);
    var pct = (opts && opts.percentile != null) ? opts.percentile : null;
    if (pct != null) { ctx.fillStyle = '#7E2A20'; ctx.font = '700 24px ' + fontZh; ctx.textAlign = 'right'; ctx.fillText(L === 'en' ? 'Above ' + pct + '% of submitted papers' : '超过 ' + pct + '% 的已提交答卷', dotsX + dotsW, dotsY + dotsH + 34); ctx.textAlign = 'left'; }
    // footer
    ctx.strokeStyle = 'rgba(26,23,19,.22)'; ctx.beginPath(); ctx.moveTo(72, 1150); ctx.lineTo(1008, 1150); ctx.stroke();
    ctx.fillStyle = '#6C5E4C'; ctx.font = '500 20px ' + fontZh;
    ctx.fillText(L === 'en' ? 'Historical context: 0.94% — Zhejiang under Daoguang, 94 places on an assumed 10,000 candidates (estimate); not your odds.' : '历史参照：0.94% —— 道光浙江乡试，解额 94 名，按约一万人估算（估算）；不是你的概率。', 72, 1192);
    ctx.fillStyle = '#7E2A20'; ctx.font = '600 22px ' + fontZh;
    ctx.fillText(L === 'en' ? 'This is an amplified individual, not a statistical sample.' : '这是被放大的个体，不是统计样本。', 72, 1234);
    ctx.fillStyle = '#6C5E4C'; ctx.font = '500 20px ' + fontZh;
    ctx.fillText(L === 'en' ? 'Play /play/ · Curated by Evan · AI collaboration disclosed · Game conventions, not history.' : '来抽一次身份：/play/ · Curated by Evan · AI 协作披露 · 数值为游戏化设定', 72, 1280);
    ctx.fillStyle = 'rgba(126,42,32,.55)'; ctx.font = '400 18px ' + mono; ctx.fillText('KEJU SIMULATOR · ' + new Date().toISOString().slice(0, 10), 72, 1322);
    return true;
  };
  U.wrapText = function (ctx, text, x, y, maxWidth, lineHeight) {
    var words = String(text || '').split(/(\s+)/);
    var line = '', yy = y;
    if (/[\u4e00-\u9fff]/.test(String(text || ''))) {
      // CJK: break by character
      var chars = String(text || '').split('');
      for (var i = 0; i < chars.length; i++) {
        var test = line + chars[i];
        if (ctx.measureText(test).width > maxWidth && line) { ctx.fillText(line, x, yy); line = chars[i]; yy += lineHeight; }
        else line = test;
      }
      if (line) ctx.fillText(line, x, yy);
      return yy + lineHeight;
    }
    for (var k = 0; k < words.length; k++) {
      var test2 = line + words[k];
      if (ctx.measureText(test2).width > maxWidth && line) { ctx.fillText(line, x, yy); line = words[k].replace(/^\s+/, ''); yy += lineHeight; }
      else line = test2;
    }
    if (line) ctx.fillText(line, x, yy);
    return yy + lineHeight;
  };

  /* ============================================================ seal helper */
  U.sealHTML = function (text, size, extraCls) {
    var s = String(text || '榜');
    var cls = 'kj-seal' + (s.length > 1 ? ' is-two' : '') + (extraCls ? ' ' + extraCls : '');
    return '<span class="' + cls + '" aria-hidden="true"><span>' + U.esc(s) + '</span></span>';
  };

  /* ============================================================ basis label helper */
  U.basisInfo = function (ev, lang, C) {
    if (!ev) return null;
    var src = ev.sources || (ev.source ? [ev.source] : []);
    var label = ev.label || ev.basis && ev.basis.kind || 'game-convention';
    var parts = ev.labelParts || null;
    var note = ev.labelNote || (ev.basis && ev.basis.note) || null;
    var refs = (ev.basis && ev.basis.refs) || [];
    if (src.length === 0 && refs.length) src = refs;
    return { label: label, parts: parts, note: note, sources: src, briefRef: ev.briefRef || null };
  };

  /* ============================================================ tiny formatting */
  U.pad2 = function (n) { return (n < 10 ? '0' : '') + n; };
  U.mmss = function (ms) { var s = Math.max(0, Math.floor((ms || 0) / 1000)); return U.pad2(Math.floor(s / 60)) + ':' + U.pad2(s % 60); };
  U.today = function () { try { return new Date().toISOString().slice(0, 10); } catch (e) { return ''; } };
})();
