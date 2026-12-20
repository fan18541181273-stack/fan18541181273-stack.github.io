/* ============================================================================
 * 《科举模拟 / KEJU SIMULATOR》V3「灯下铸卷」— events.js
 * Owner: data-engineer (task-46). Classic script, no DOM/fetch/imports.
 *
 * 28 events = 固定/制度 8 (group:'institution') + 号舍生活 12 (group:'cell')
 *            + 场间/风险/情感 8 (group:'interlude')
 * Source of truth: design/v3-content-tables.md §3 (v1.1).
 *
 * NO knowledge / language questions. Options are resource / risk / synergy
 * trade-offs only. No female candidates. No operational cheating detail.
 * 0.94% never appears as a probability or in any event effect.
 *
 * Effect shape (engine-lead DSL, 2026-12-19):
 *   { trigger:'onEvent', op, value?, bag?, sign?, ... }
 *   option.effects = [ops]; option.roll = { chance, effects, elseEffects } for
 *   probabilistic branches; option.grantRelic / option.grantConsumable for
 *   item grants; option.ifHasRelic = { relic, effects } for relic-conditional
 *   branches (engine: prefer ifHasRelic when the player owns the relic).
 *   option.preview = { zh, en } one-line chips for direct display.
 *   option.quality = 0..1 (feeds P's event-presence component; rough estimate
 *   from content-table option strength).
 *
 * Browser: window.KJ3Events = [...] and window.KJ3Data.events = [...]
 * Node:    require('./events.js') -> array of 28 items.
 * ========================================================================== */
(function (root, factory) {
  var D = root.KJ3Data || (root.KJ3Data = {});
  factory(D);
  if (typeof module !== 'undefined' && module.exports) module.exports = D.events;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this), function (D) {
  'use strict';

  function X(o) { if (!o.trigger) o.trigger = 'onEvent'; return o; }
  function H(label, src, zh, en) { var t = { zh: zh, en: en }; return { label: label, sourceIds: src || [], sources: src || [], note: t, text: t }; }
  function P(zh, en) { return { zh: zh, en: en }; }

  var EV = [];

  /* ==========================================================================
   * INSTITUTION / FIXED (8)
   * ======================================================================== */
  EV.push(
    {
      id: 'entrance-search', order: 1, group: 'institution', fixed: true,
      name: { zh: '入场搜检', en: 'The Search at the Gate' },
      when: 'fixed', weight: 0, skippable: false,
      tags: ['exam', 'entry', 'risk'],
      label: '有据', labelParts: ['有据', '游戏化'],
      trigger: { sessions: [1, 2, 3], time: 'entry', phase: 'entry', note: '场1 入场前固定必发；场2/3 入场可简化复用（仅“配合”选项）' },
      text: {
        zh: '天未亮，头门排长队；官役两人搜一人：解襟、解袜，饽饽切开，蜡台倒转。',
        en: 'Before dawn the queue at the first gate is long; two runners search each candidate: coats opened, socks turned out, cakes halved, candle-stands inverted.',
      },
      options: [
        {
          id: 'a', label: { zh: '解襟配合', en: 'Open your coat and comply' },
          preview: { zh: '体力−4 · 心神−2', en: 'Body −4 · Mind −2' },
          quality: 0.8, effects: [X({ op: 'bodyAdd', value: -4 }), X({ op: 'mindAdd', value: -2 })],
          result: { zh: '搜检很快过去，你被放进了号巷。', en: 'The search passes quickly; you are let into the lanes.' },
        },
        {
          id: 'b', label: { zh: '赔笑说好话', en: 'Smile and flatter the runners' },
          preview: { zh: '体力−1 · 心神−3', en: 'Body −1 · Mind −3' },
          quality: 0.75, effects: [X({ op: 'bodyAdd', value: -1 }), X({ op: 'mindAdd', value: -3 })],
          result: { zh: '你陪着笑，被从头到脚摸了一遍；总算没有为难你。', en: 'You keep smiling through the pat-down; at least they do not make trouble.' },
        },
        {
          id: 'c', label: { zh: '与差役分辩', en: 'Argue with the runners' },
          preview: { zh: '心神−6 · 嫌疑+1', en: 'Mind −6 · Suspicion +1' },
          quality: 0.35, effects: [X({ op: 'mindAdd', value: -6 }), X({ op: 'suspicionAdd', value: 1 })],
          result: { zh: '你争了两句，差役多看了你一眼，把你的名字记在心上。', en: 'You argue; a runner gives you a second look and keeps your name in mind.' },
        },
      ],
      skipEffects: [],
      sources: ['chinanews-soujian', 'chinanews-zuobi', 'njiemuseum-shihua'],
      history: H('有据', ['chinanews-soujian', 'chinanews-zuobi', 'njiemuseum-shihua'], '搜检细目（解襟、解袜、饽饽切开、蜡台倒转）有据；选项与数值为游戏化；不展示藏法。携禁物者此处按嫌疑查验（入场被查 → tongshi-fail / kekao-fail）。', 'Search details (open coats, turn out socks, halve cakes, invert candle-stands) are documented; the options and numbers are game conventions; no concealment method is shown. Anyone holding forbidden items is checked here by suspicion (caught at entry → tongshi-fail / kekao-fail).'),
      intent: { zh: '开场节奏 + 风险提示；让“守规”与“带禁物”的代价被看见。', en: 'Opening rhythm and risk notice; makes the cost of “playing by the rules” vs. “carrying contraband” visible.' },
    },
    {
      id: 'paper-issue', order: 2, group: 'institution', fixed: true,
      name: { zh: '发题', en: 'The Prompt Arrives' },
      when: 'fixed', weight: 0, skippable: true,
      tags: ['exam', 'morning'],
      label: '有据', labelParts: ['有据', '游戏化'],
      trigger: { sessions: [1, 2, 3], time: 'morning', phase: 'morning', note: '每场正场日晨固定必发' },
      text: {
        zh: '题纸发下，墨还没磨开；号巷里只剩咳嗽与翻纸声。',
        en: 'The prompt sheet is handed out; the ink is not yet ground. In the lanes there is only coughing and rustling paper.',
      },
      options: [
        {
          id: 'a', label: { zh: '先磨墨定神', en: 'Grind ink and steady yourself' },
          preview: { zh: '灯温+8 · 文思+1', en: 'Lamp +8 · Wensi +1' },
          quality: 0.85, effects: [X({ op: 'lampAdd', value: 8 }), X({ op: 'wensiAdd', value: 1 })],
          result: { zh: '墨慢慢化开，心也定了下来。', en: 'The ink opens slowly; your mind settles.' },
        },
        {
          id: 'b', label: { zh: '抢头一笔', en: 'Seize the first stroke' },
          preview: { zh: '本卷首笔灯温−3 · 首笔佳笔+2 签', en: 'First stroke: lamp −3 · success +2' },
          quality: 0.55,
          effects: [
            X({ op: 'lampAdd', value: -3 }),
            X({ op: 'bagAddNext', bag: { success: 2 }, count: 1, when: 'normal', note: '本卷首笔佳笔 +2 签（作用于下一笔普通落笔所用签袋）' }),
          ],
          result: { zh: '你抢着落笔，墨还没匀，指尖已经凉了。', en: 'You rush the first stroke; the ink is uneven and your fingertips turn cold.' },
        },
        {
          id: 'c', label: { zh: '吃两口干粮', en: 'Eat a few bites' },
          preview: { zh: '体力+4 · 心神−1', en: 'Body +4 · Mind −1' },
          quality: 0.65, effects: [X({ op: 'bodyAdd', value: 4 }), X({ op: 'mindAdd', value: -1 })],
          result: { zh: '干粮噎在喉咙里，好歹添了点力气。', en: 'The dry rations stick in your throat, but you gain a little strength.' },
        },
      ],
      skipLabel: { zh: '跳过（先磨墨定神）', en: 'Skip (grind ink and steady yourself)' },
      skipOptionId: 'a', skipEffects: [X({ op: 'lampAdd', value: 8 }), X({ op: 'wensiAdd', value: 1 })],
      skipPreview: { zh: '灯温+8 · 文思+1', en: 'Lamp +8 · Wensi +1' },
      sources: ['lin-zexu-rinwu', 'chunmuseum-dianming', 'njiemuseum-shihua'],
      history: H('有据', ['lin-zexu-rinwu', 'chunmuseum-dianming', 'njiemuseum-shihua'], '发题时刻（寅初/四鼓）有据；只做资源准备，不考题目、不考语文；数值游戏化。', 'The timing of the prompt (early yin hour / fourth watch) is documented; only resource preparation is involved—no prompt content or language question; numbers are game conventions.'),
      intent: { zh: '每场开场三选一；只做资源准备，不考题目。', en: 'A three-way opening choice each session; only resource preparation, never a prompt quiz.' },
    },
    {
      id: 'rain-leak', order: 3, group: 'institution', fixed: false,
      name: { zh: '瓦漏夜雨', en: 'Rain Through the Tiles' },
      when: 'random', weight: 1.2, skippable: true,
      tags: ['rain', 'risk', 'night'],
      label: '有据', labelParts: ['有据', '游戏化'],
      trigger: { sessions: [2, 3], time: 'night', note: '场2 夜 / 雨天；浙江场3 必发；雨夜 ×2 权重。有油纸/油布/护卷蜡/澄心纸时提示自动生效。' },
      text: {
        zh: '夜雨从瓦缝滴下，三处落水；卷摊在案上，一滴就够洇开一片。',
        en: 'Night rain drips through the tiles in three places; the paper lies open on the desk—one drop is enough to bloom into a stain.',
      },
      options: [
        {
          id: 'a', label: { zh: '挪卷盖油布', en: 'Move the paper and cover it' },
          preview: { zh: '体力−3 · 灯温−5 · 卷面无损', en: 'Body −3 · Lamp −5 · paper intact' },
          quality: 0.85, effects: [X({ op: 'bodyAdd', value: -3 }), X({ op: 'lampAdd', value: -5 })],
          result: { zh: '你把卷子挪到干处，又压上一层油布；雨声还在，纸保住了。', en: 'You shift the paper to a dry corner and weight it under oiled cloth; the rain goes on, the sheet is safe.' },
        },
        {
          id: 'b', label: { zh: '不管', en: 'Let it be' },
          preview: { zh: '卷面受损', en: 'Paper damaged' },
          quality: 0.25, effects: [X({ op: 'paperDamage', value: 1 })],
          result: { zh: '一滴水落在卷角，洇开一小片；收卷时，这叫“污卷”。', en: 'A drop lands on the corner and blooms; at collection, this is a “blot”.' },
        },
        {
          id: 'c', label: { zh: '撑到雨停再写', en: 'Wait out the rain' },
          preview: { zh: '损失 1 次落笔机会 · 灯温−4 · 卷面无损', en: 'Lose 1 stroke · Lamp −4 · paper intact' },
          quality: 0.5, effects: [X({ op: 'capDelta', value: -1, note: '损失 1 次落笔机会（下一卷落笔上限 −1）' }), X({ op: 'lampAdd', value: -4 })],
          result: { zh: '你守着卷子等雨歇；雨停了，时辰也短了一截。', en: 'You guard the paper until the rain eases; it stops, but the hour has shortened.' },
        },
      ],
      skipLabel: { zh: '跳过（不管）', en: 'Skip (let it be)' },
      skipOptionId: 'b', skipEffects: [X({ op: 'paperDamage', value: 1 })],
      skipPreview: { zh: '卷面受损', en: 'Paper damaged' },
      sources: ['lin-zexu-rinwu', 'njiemuseum-shihua'],
      history: H('有据', ['lin-zexu-rinwu', 'njiemuseum-shihua'], '缪莲仙“瓦漏还需盖网油”、1822 八月十六雨有据；选项/数值游戏化。', 'Miao Lianxian’s line on covering roof leaks with oiled netting and the rain of the 16th, 1822, are documented; options/numbers are game conventions.'),
      intent: { zh: '卷面风险教学 + 油纸/油布/护卷蜡/澄心纸价值。', en: 'Teaches paper-damage risk and the value of oiled paper/cloth, sealing wax and Chengxin paper.' },
    },
    {
      id: 'cold-night', order: 4, group: 'institution', fixed: false,
      name: { zh: '夜凉风寒', en: 'A Cold Night' },
      when: 'random', weight: 1.0, skippable: true,
      tags: ['cold', 'night'],
      label: '有据', labelParts: ['有据', '游戏化'],
      trigger: { sessions: [2, 3], time: 'night', note: '夜间；山东 1.5、江南/浙江高权重；浙江场2 ×2；夜凉场 ×2。' },
      text: {
        zh: '风从油布帘缝钻进来，手指发僵，砚台边结了一圈凉意。',
        en: 'Wind slips through the oiled-cloth curtain; your fingers stiffen and a ring of cold gathers at the edge of the inkstone.',
      },
      options: [
        {
          id: 'a', label: { zh: '添衣靠墙', en: 'Add a layer and lean on the wall' },
          preview: { zh: '体力−2 · 心神−1', en: 'Body −2 · Mind −1' },
          quality: 0.7, effects: [X({ op: 'bodyAdd', value: -2 }), X({ op: 'mindAdd', value: -1 })],
          result: { zh: '你把旧衣裹紧，靠着墙坐了一会儿；冷，但还撑得住。', en: 'You wrap your old coat tight and sit against the wall; cold, but bearable.' },
        },
        {
          id: 'b', label: { zh: '生小炉 / 喝姜汤', en: 'Light a stove / drink ginger broth' },
          preview: { zh: '有小炉：体力+4 灯温+5 心神+2；无小炉：银两−2 体力+1', en: 'With stove: Body +4, Lamp +5, Mind +2; without: Silver −2, Body +1' },
          quality: 0.9,
          effects: [X({ op: 'silverAdd', value: -2 }), X({ op: 'bodyAdd', value: 1 }), X({ op: 'lampAdd', value: 5 }), X({ op: 'mindAdd', value: 2 })],
          ifHasRelic: {
            relic: 'xiaolu',
            effects: [X({ op: 'bodyAdd', value: 4 }), X({ op: 'lampAdd', value: 5 }), X({ op: 'mindAdd', value: 2 })],
            note: { zh: '带「小炉」时：体力+4、灯温+5、心神+2（不耗银两）；无小炉时：银两−2、体力+1。', en: 'With the Small Stove: Body +4, Lamp +5, Mind +2 (no silver); without: Silver −2, Body +1.' },
          },
          result: { zh: '炉火一起（或一碗姜汤下肚），僵住的手指慢慢活了过来。', en: 'The stove catches (or the ginger broth goes down), and your stiff fingers come back to life.' },
        },
        {
          id: 'c', label: { zh: '硬撑', en: 'Endure it' },
          preview: { zh: '体力−8；体力 ≤15 时病倒', en: 'Body −8; collapse if body ≤15' },
          quality: 0.2,
          effects: [X({ op: 'bodyAdd', value: -8 }), X({ op: 'collapseIf', bodyBelow: 16, ending: 'collapse-body', note: '若本事件后体力 ≤15（<16）触发 collapse-body' })],
          result: { zh: '你咬着牙继续写；手抖得厉害，墨也凝了。', en: 'You grit your teeth and keep writing; your hand shakes and the ink thickens.' },
        },
      ],
      skipLabel: { zh: '跳过（硬撑）', en: 'Skip (endure)' },
      skipOptionId: 'c', skipEffects: [X({ op: 'bodyAdd', value: -8 }), X({ op: 'collapseIf', bodyBelow: 16, ending: 'collapse-body' })],
      skipPreview: { zh: '体力−8；体力 ≤15 时病倒', en: 'Body −8; collapse if body ≤15' },
      sources: ['lin-zexu-rinwu', 'njiemuseum-shihua'],
      history: H('有据', ['lin-zexu-rinwu', 'njiemuseum-shihua'], '1822 “夜甚凉”、缪莲仙“阴寒何处觅衾绸”有据；选项/数值游戏化；小炉/铜手炉/干粮袋联动。', 'The 1822 diary’s “bitterly cold night” and Miao Lianxian’s verse on seeking bedding in the chill are documented; options/numbers are game conventions; interacts with stove / hand warmer / ration pouch.'),
      intent: { zh: '体力/炉具 check；山东“秋凉”与江南“夜凉”共同事件。', en: 'A body/stove check; shared by Shandong’s “autumn chill” and Jiangnan’s “cold night”.' },
    },
    {
      id: 'patrol-sit', order: 5, group: 'institution', fixed: false,
      name: { zh: '巡场端坐', en: 'The Patrol Passes' },
      when: 'random', weight: 1.0, skippable: true,
      tags: ['patrol', 'day', 'risk'],
      label: '有据', labelParts: ['有据', '游戏化'],
      trigger: { sessions: [2, 3], time: 'day', note: '日间；封门后 ×1.5；嫌疑高时 ×1.5。' },
      text: {
        zh: '巡绰官与号军沿号巷走来，脚步格外清楚；号舍里不许交头接耳、不许离号。',
        en: 'The patrol officer and cell guards walk the lanes, their footsteps very clear; talking and leaving your cell are forbidden.',
      },
      options: [
        {
          id: 'a', label: { zh: '停笔端坐', en: 'Stop writing and sit upright' },
          preview: { zh: '心神−2 · 本场嫌疑−1', en: 'Mind −2 · Suspicion −1 this session' },
          quality: 0.85, effects: [X({ op: 'mindAdd', value: -2 }), X({ op: 'suspicionAdd', value: -1 })],
          result: { zh: '你搁下笔，端端正正坐着；巡绰官看了你一眼，走过去了。', en: 'You set down the brush and sit straight; the officer glances at you and moves on.' },
        },
        {
          id: 'b', label: { zh: '抢写一笔', en: 'Sneak one more stroke' },
          preview: { zh: '本卷 +1 次落笔机会 · 嫌疑+1', en: 'This paper +1 stroke · Suspicion +1' },
          quality: 0.5, effects: [X({ op: 'bonusStrokes', value: 1 }), X({ op: 'suspicionAdd', value: 1 })],
          result: { zh: '你趁脚步还远，落了一笔；巡场的人没回头，但你心里发紧。', en: 'You get one stroke down while the steps are far; nobody turns, but your chest tightens.' },
        },
        {
          id: 'c', label: { zh: '起身问好', en: 'Rise and greet them' },
          preview: { zh: '银两−2 · 心神+1', en: 'Silver −2 · Mind +1' },
          quality: 0.65, effects: [X({ op: 'silverAdd', value: -2 }), X({ op: 'mindAdd', value: 1 })],
          result: { zh: '你起身作了个揖，号军点点头，算是打过照面。', en: 'You rise and bow; the guard nods—an acquaintance made.' },
        },
      ],
      skipLabel: { zh: '跳过（停笔端坐）', en: 'Skip (sit upright)' },
      skipOptionId: 'a', skipEffects: [X({ op: 'mindAdd', value: -2 }), X({ op: 'suspicionAdd', value: -1 })],
      skipPreview: { zh: '心神−2 · 本场嫌疑−1', en: 'Mind −2 · Suspicion −1 this session' },
      sources: ['njiemuseum-shihua', 'lin-zexu-rinwu'],
      history: H('有据', ['njiemuseum-shihua', 'lin-zexu-rinwu'], '林则徐规约、封门查号、不得离号有据；数值游戏化。', 'Lin Zexu’s rules on sealing cells and forbidding movement are documented; numbers are game conventions.'),
      intent: { zh: '风险/机会取舍；巡场不是“无脑惩罚”。', en: 'A risk/opportunity trade-off; the patrol is not a mindless punishment.' },
    },
    {
      id: 'mid-autumn', order: 6, group: 'institution', fixed: true,
      name: { zh: '中秋月饼', en: 'Mid-Autumn in the Cell' },
      when: 'fixed', weight: 0, skippable: true,
      tags: ['festival', 'night'],
      label: '有据', labelParts: ['有据', '游戏化'],
      trigger: { sessions: [3], time: 'night', phase: 'night', note: '场3 夜（八月十五）固定必发；只在场3 触发一次。浙江“中秋加饼”在事件结算后另加 体力 +10、心神 +8（profile 规则）。' },
      text: {
        zh: '号舍分到四枚月饼；远处有更鼓，月亮卡在号巷的屋檐上。',
        en: 'Four mooncakes are handed out to each cell; a watch-drum sounds far off, and the moon catches on the eaves of the lane.',
      },
      options: [
        {
          id: 'a', label: { zh: '吃月饼歇片刻', en: 'Eat a mooncake and rest' },
          preview: { zh: '体力+8 · 心神+6 · 灯温−5', en: 'Body +8 · Mind +6 · Lamp −5' },
          quality: 0.95, effects: [X({ op: 'bodyAdd', value: 8 }), X({ op: 'mindAdd', value: 6 }), X({ op: 'lampAdd', value: -5 })],
          result: { zh: '月饼甜得发腻，你却吃得很慢；这一刻，号巷像是安静了下来。', en: 'The mooncake is cloyingly sweet; you eat it slowly. For a moment the lane seems quiet.' },
        },
        {
          id: 'b', label: { zh: '继续写', en: 'Keep writing' },
          preview: { zh: '本卷 +1 次落笔机会 · 体力−4 · 心神−2', en: 'This paper +1 stroke · Body −4 · Mind −2' },
          quality: 0.55, effects: [X({ op: 'bonusStrokes', value: 1 }), X({ op: 'bodyAdd', value: -4 }), X({ op: 'mindAdd', value: -2 })],
          result: { zh: '你把月饼推到一边，借着月光又写了几行。', en: 'You push the mooncake aside and write a few more lines by moonlight.' },
        },
        {
          id: 'c', label: { zh: '分给邻号', en: 'Share with the next cell' },
          preview: { zh: '心神+5 · 本场首次邻号/夜凉事件负面减半', en: 'Mind +5 · first neighbour/cold event this session: harm halved' },
          quality: 0.9,
          effects: [
            X({ op: 'mindAdd', value: 5 }),
            X({ trigger: 'onEvent', op: 'eventMitigate', factor: 0.5, eventTags: ['cold', 'neighbor'], limit: { perSession: 1 }, approx: true, note: '本场首次“邻号/夜凉”事件负面减半；引擎若未在事件选项中支持 eventMitigate，将忽略此条（已报 engine-lead）' }),
          ],
          result: { zh: '你把月饼掰开递过去；隔壁沉默了一会儿，低声说了句“多谢”。', en: 'You break the mooncake and pass it over; after a pause the next cell says, quietly, “Thank you.”' },
        },
      ],
      skipLabel: { zh: '跳过（吃月饼歇片刻）', en: 'Skip (eat and rest)' },
      skipOptionId: 'a', skipEffects: [X({ op: 'bodyAdd', value: 8 }), X({ op: 'mindAdd', value: 6 }), X({ op: 'lampAdd', value: -5 })],
      skipPreview: { zh: '体力+8 · 心神+6 · 灯温−5', en: 'Body +8 · Mind +6 · Lamp −5' },
      sources: ['lin-zexu-rinwu', 'njiemuseum-shihua'],
      history: H('有据', ['lin-zexu-rinwu', 'njiemuseum-shihua'], '1822 “每人加给月饼四枚”、缪莲仙中秋词有据；选项/数值游戏化。', 'The 1822 diary’s “four mooncakes per candidate” and Miao Lianxian’s Mid-Autumn verses are documented; options/numbers are game conventions.'),
      intent: { zh: '情感与资源取舍；人味；不是美食经营。', en: 'An emotional and resource trade-off with a human touch; not a food-management game.' },
    },
    {
      id: 'paper-call', order: 7, group: 'institution', fixed: true,
      name: { zh: '催卷', en: 'The Final Call' },
      when: 'fixed', weight: 0, skippable: true,
      tags: ['exam', 'risk'],
      label: '有据', labelParts: ['有据', '游戏化'],
      trigger: { sessions: [1, 2, 3], time: 'day', phase: 'before-submit', note: '每场交卷前固定必发；跳过=立即收笔。' },
      text: {
        zh: '远处放牌声一响，号巷里有人开始收卷；你的卷还差几行。',
        en: 'A board sounds in the distance and the lanes begin collecting papers; your sheet is still a few lines short.',
      },
      options: [
        {
          id: 'a', label: { zh: '立即收笔', en: 'Stop now' },
          preview: { zh: '无风险', en: 'No risk' },
          quality: 0.8, effects: [],
          result: { zh: '你搁下笔，把卷子拢齐；见好就收，也是一种本事。', en: 'You set the brush down and square the sheets; knowing when to stop is a skill too.' },
        },
        {
          id: 'b', label: { zh: '再抢一笔', en: 'Squeeze in one more stroke' },
          preview: { zh: '本卷 +1 次落笔机会；该笔灯温−10、破卷签+2', en: 'This paper +1 stroke; that stroke: Lamp −10, break +2' },
          quality: 0.4,
          effects: [
            X({ op: 'bonusStrokes', value: 1, heatCost: -10 }),
            X({ op: 'bagAddNext', bag: { break: 2 }, count: 1, when: 'any', approx: true, note: '该额外一笔破卷签 +2（近似：作用于下一笔所用签袋）' }),
          ],
          result: { zh: '你抢着落笔；手一抖，灯焰也跟着晃了一下。', en: 'You force the stroke out; your hand shakes and the flame sways with it.' },
        },
        {
          id: 'c', label: { zh: '求缓一刻', en: 'Ask for a moment' },
          preview: { zh: '银两−3 · 心神−2 · 本卷 +1 次落笔机会且不额外扣灯温', en: 'Silver −3 · Mind −2 · +1 stroke without extra lamp' },
          quality: 0.7, effects: [X({ op: 'silverAdd', value: -3 }), X({ op: 'mindAdd', value: -2 }), X({ op: 'bonusStrokes', value: 1 })],
          result: { zh: '你赔了个不是，讨来片刻；收卷的人哼了一声，走开了。', en: 'You apologise and beg a moment; the collector grunts and moves on.' },
        },
      ],
      skipLabel: { zh: '跳过（立即收笔）', en: 'Skip (stop now)' },
      skipOptionId: 'a', skipEffects: [],
      skipPreview: { zh: '无风险', en: 'No risk' },
      sources: ['xuzeng-kechang', 'beida-time', 'lin-zexu-rinwu'],
      history: H('有据', ['xuzeng-kechang', 'beida-time', 'lin-zexu-rinwu'], '未时交卷/三鼓彻场/放牌有据；选项/数值游戏化。', 'The wei-hour deadline, third-watch closing and board signals are documented; options/numbers are game conventions.'),
      intent: { zh: '收笔/贪婪核心权衡；教玩家“见好就收”。', en: 'The core stop-vs-greed trade-off; teaches when to bank a paper.' },
    },
    {
      id: 'seal-copy', order: 8, group: 'institution', fixed: true,
      name: { zh: '交卷弥封', en: 'Sealed and Copied' },
      when: 'fixed', weight: 0, skippable: true,
      tags: ['exam', 'session-end'],
      label: '有据', labelParts: ['有据', '游戏化'],
      trigger: { sessions: [1, 2, 3], time: 'night', phase: 'session-end', note: '每场末固定过场；跳过=交卷就走。' },
      text: {
        zh: '受卷官逐页核对越幅、曳白、污卷；然后糊名、编号，卷子离手。',
        en: 'The receiving officer checks page by page for overruns, blanks and blots; then the name is sealed and a number assigned, and the paper leaves your hands.',
      },
      options: [
        {
          id: 'a', label: { zh: '请受卷官再看一眼', en: 'Ask the officer for one more look' },
          preview: { zh: '若卷面受损，本次受损惩罚减半；心神+2', en: 'If damaged: penalty halved; Mind +2' },
          quality: 0.9,
          effects: [
            X({ op: 'mindAdd', value: 2 }),
            X({ op: 'damagePenaltyReduce', value: 0.5, approx: true, note: '若本场卷面受损，本次受损惩罚减半（引擎若未支持，按 −10%→−5% 处理；已报 engine-lead）' }),
          ],
          result: { zh: '受卷官皱着眉又翻了一遍，用指甲在卷角压了一下；你道了谢。', en: 'The officer frowns, flips through once more and presses a corner with a nail; you thank him.' },
        },
        {
          id: 'b', label: { zh: '交卷就走', en: 'Hand it in and go' },
          preview: { zh: '心神+1', en: 'Mind +1' },
          quality: 0.75, effects: [X({ op: 'mindAdd', value: 1 })],
          result: { zh: '你把卷子递过去，转身走出号巷；九天还长。', en: 'You hand over the paper and walk out of the lane; nine days is a long stretch.' },
        },
      ],
      skipLabel: { zh: '跳过（交卷就走）', en: 'Skip (hand it in and go)' },
      skipOptionId: 'b', skipEffects: [X({ op: 'mindAdd', value: 1 })],
      skipPreview: { zh: '心神+1', en: 'Mind +1' },
      sources: ['shang-yanliu', 'zhujuan', 'njiemuseum-shihua'],
      history: H('有据', ['shang-yanliu', 'zhujuan', 'njiemuseum-shihua'], '受卷/弥封/誊录/对读有据；数值游戏化；不伪造朱卷、不展示改卷。', 'Receiving, sealing, copying and collation are documented; numbers are game conventions; no forged vermilion copy and no tampering shown.'),
      intent: { zh: '过场 + 卷面/誊录风险提示；不伪造朱卷、不展示改卷。', en: 'A transitional beat plus a paper/copy-room risk reminder; no forged vermilion copy, no tampering shown.' },
    }
  );

  /* ==========================================================================
   * CELL LIFE / RANDOM (12)
   * ======================================================================== */
  EV.push(
    {
      id: 'heat', order: 9, group: 'cell', fixed: false,
      name: { zh: '秋老虎', en: 'Tiger Heat' },
      when: 'random', weight: 1.2, skippable: true,
      tags: ['heat', 'day'],
      label: '有据', labelParts: ['有据', '游戏化'],
      trigger: { sessions: [1, 2], time: 'day', note: '场1/2 日间；江南 2.0、浙江 2.0；酷热场 ×2；山东 0.4。' },
      text: {
        zh: '号巷像蒸笼，汗把纸角洇软；林则徐日记里也写“甚热”。',
        en: 'The lanes are a steamer; sweat softens the corners of the paper. Lin Zexu’s diary also notes it was “very hot”.',
      },
      options: [
        {
          id: 'a', label: { zh: '宽衣静坐', en: 'Loosen your robe and sit still' },
          preview: { zh: '体力−3 · 心神+1', en: 'Body −3 · Mind +1' },
          quality: 0.75, effects: [X({ op: 'bodyAdd', value: -3 }), X({ op: 'mindAdd', value: 1 })],
          result: { zh: '你解开领口，闭目坐了一会儿；汗还在流，心却静了些。', en: 'You loosen your collar and sit with eyes closed; still sweating, but calmer.' },
        },
        {
          id: 'b', label: { zh: '多喝水省着用', en: 'Drink and ration the water' },
          preview: { zh: '体力−2 · 本场首次“缺水”事件免', en: 'Body −2 · first “water shortage” this session avoided' },
          quality: 0.85,
          effects: [
            X({ op: 'bodyAdd', value: -2 }),
            X({ op: 'skipTagOnce', tag: 'water', limit: { perSession: 1 }, note: '本场首次“缺水”事件免' }),
          ],
          result: { zh: '你把水囊收进袖里，一小口一小口地抿。', en: 'You tuck the water bag into your sleeve and sip it a mouthful at a time.' },
        },
        {
          id: 'c', label: { zh: '硬撑快写', en: 'Push through and write fast' },
          preview: { zh: '本卷 +1 次落笔机会 · 体力−8', en: 'This paper +1 stroke · Body −8' },
          quality: 0.45, effects: [X({ op: 'bonusStrokes', value: 1 }), X({ op: 'bodyAdd', value: -8 })],
          result: { zh: '你撩起袖子猛写；墨迹未干就被汗气蒸得发乌。', en: 'You roll up your sleeves and write hard; the ink darkens in the steam before it dries.' },
        },
      ],
      skipLabel: { zh: '跳过（宽衣静坐）', en: 'Skip (loosen robe and sit)' },
      skipOptionId: 'a', skipEffects: [X({ op: 'bodyAdd', value: -3 }), X({ op: 'mindAdd', value: 1 })],
      skipPreview: { zh: '体力−3 · 心神+1', en: 'Body −3 · Mind +1' },
      sources: ['lin-zexu-rinwu', 'njiemuseum-shihua'],
      history: H('有据', ['lin-zexu-rinwu', 'njiemuseum-shihua'], '1822 初七初八甚热、江南秋老虎有据；数值游戏化。', 'The heat of the 7th–8th, 1822, and Jiangnan’s “tiger heat” are documented; numbers are game conventions.'),
      intent: { zh: '酷热环境/体力管理；与“酷热”场次修正同源。', en: 'Heat and body management; shares a source with the “tiger heat” modifier.' },
    },
    {
      id: 'water-short', order: 10, group: 'cell', fixed: false,
      name: { zh: '午后缺水', en: 'The Water Runs Short' },
      when: 'random', weight: 1.2, skippable: true,
      tags: ['water', 'day'],
      label: '有据', labelParts: ['有据', '游戏化'],
      trigger: { sessions: [1, 2], time: 'day', note: '场1/2 午后；江南 1.5、浙江 1.5；山东 0.3。' },
      text: {
        zh: '水缸见了底，催水夫的声音从巷口传来；喉咙发干，墨也稠了。',
        en: 'The water vat is scraped bare and voices call for the water-carrier from the lane mouth; your throat is dry and the ink thickens.',
      },
      options: [
        {
          id: 'a', label: { zh: '省水', en: 'Ration the water' },
          preview: { zh: '体力−5 · 心神−2', en: 'Body −5 · Mind −2' },
          quality: 0.55, effects: [X({ op: 'bodyAdd', value: -5 }), X({ op: 'mindAdd', value: -2 })],
          result: { zh: '你抿了抿干裂的嘴唇，把水囊又扎紧了一道。', en: 'You wet your cracked lips and cinch the water bag tighter.' },
        },
        {
          id: 'b', label: { zh: '等水夫', en: 'Wait for the water-carrier' },
          preview: { zh: '损失 1 次落笔机会 · 体力+3', en: 'Lose 1 stroke · Body +3' },
          quality: 0.65, effects: [X({ op: 'capDelta', value: -1, note: '损失 1 次落笔机会（下一卷落笔上限 −1）' }), X({ op: 'bodyAdd', value: 3 })],
          result: { zh: '你搁笔等着；水夫来得很慢，你灌了个半饱。', en: 'You put the brush down and wait; the carrier comes slowly and you drink your half-fill.' },
        },
        {
          id: 'c', label: { zh: '向邻号借/买水', en: 'Borrow or buy water from the next cell' },
          preview: { zh: '银两−3 · 体力+4 · 心神+1', en: 'Silver −3 · Body +4 · Mind +1' },
          quality: 0.85, effects: [X({ op: 'silverAdd', value: -3 }), X({ op: 'bodyAdd', value: 4 }), X({ op: 'mindAdd', value: 1 })],
          result: { zh: '隔壁递来半瓢水，你给了几文钱；水是温的，却解渴。', en: 'The next cell passes over half a gourd of water for a few coins; it is warm, and it helps.' },
        },
      ],
      skipLabel: { zh: '跳过（省水）', en: 'Skip (ration)' },
      skipOptionId: 'a', skipEffects: [X({ op: 'bodyAdd', value: -5 }), X({ op: 'mindAdd', value: -2 })],
      skipPreview: { zh: '体力−5 · 心神−2', en: 'Body −5 · Mind −2' },
      sources: ['lin-zexu-rinwu'],
      history: H('有据', ['lin-zexu-rinwu'], '1822 午后缺水、三鼓水方运足有据；数值游戏化。', 'The 1822 diary’s afternoon water shortage and water arriving only at the third watch are documented; numbers are game conventions.'),
      intent: { zh: '水/体力/时间的三角取舍。', en: 'A three-way trade-off between water, body and time.' },
    },
    {
      id: 'bad-cell', order: 11, group: 'cell', fixed: false,
      name: { zh: '臭号与号舍', en: 'The Bad Cell' },
      when: 'random', weight: 1.0, skippable: true,
      tags: ['bad-cell', 'cell'],
      label: '有据', labelParts: ['有据', '合理推演', '游戏化'],
      trigger: { sessions: [1], time: 'entry', note: '场1 入场分号后触发一次；浙江 1.5、江南 1.5。' },
      text: {
        zh: '你的号舍离巷尾粪桶不远；湿热的味道顺着墙根往上爬。',
        en: 'Your cell is not far from the latrine bucket at the lane’s end; a damp, hot smell climbs up along the wall.',
      },
      options: [
        {
          id: 'a', label: { zh: '忍着', en: 'Put up with it' },
          preview: { zh: '本场心神−5 · 体力−3', en: 'Mind −5 · Body −3 this session' },
          quality: 0.45, effects: [X({ op: 'mindAdd', value: -5 }), X({ op: 'bodyAdd', value: -3 })],
          result: { zh: '你拿袖子掩住口鼻，把书箱挪到离墙远一点的地方；一天下来，头还是发沉。', en: 'You cover your nose with your sleeve and move the book chest away from the wall; by evening your head is still heavy.' },
        },
        {
          id: 'b', label: { zh: '拿油布/艾把垫高', en: 'Raise the spot with oiled cloth / mugwort' },
          preview: { zh: '银两−3 · 体力−2 · 本场臭号/蚊虫负面减半', en: 'Silver −3 · Body −2 · bad-cell/mosquito harm halved this session' },
          quality: 0.85,
          effects: [
            X({ op: 'silverAdd', value: -3 }), X({ op: 'bodyAdd', value: -2 }),
            X({ trigger: 'onEvent', op: 'eventMitigate', factor: 0.5, eventTags: ['bad-cell', 'mosquito'], limit: { perSession: 1 }, approx: true, note: '本场臭号/蚊虫负面减半；引擎若未在事件选项中支持 eventMitigate，将忽略此条（已报 engine-lead）' }),
          ],
          result: { zh: '你铺开油布，又点了一小把艾草；味道被压下去一些，地方也干净了。', en: 'You spread oiled cloth and burn a little mugwort; the smell is pressed down and the spot is cleaner.' },
        },
        {
          id: 'c', label: { zh: '请号军照应', en: 'Ask the cell guard for a favour' },
          preview: { zh: '银两−2 · 心神−2 · 本场首次事件可重选 1 次', en: 'Silver −2 · Mind −2 · first event this session can be re-chosen once' },
          quality: 0.8,
          effects: [
            X({ op: 'silverAdd', value: -2 }), X({ op: 'mindAdd', value: -2 }),
            X({ op: 'eventRechoose', limit: { perSession: 1 }, note: '本场首次事件可重选 1 次' }),
          ],
          result: { zh: '你塞了几句好话和几文钱；号军答应替你留意着，有事先通个气。', en: 'You offer a few kind words and coins; the guard agrees to keep an eye out and give you a heads-up.' },
        },
      ],
      skipLabel: { zh: '跳过（忍着）', en: 'Skip (put up with it)' },
      skipOptionId: 'a', skipEffects: [X({ op: 'mindAdd', value: -5 }), X({ op: 'bodyAdd', value: -3 })],
      skipPreview: { zh: '本场心神−5 · 体力−3', en: 'Mind −5 · Body −3 this session' },
      sources: ['njiemuseum-shihua', 'chinawriter-jiutian'],
      history: H('有据', ['njiemuseum-shihua', 'chinawriter-jiutian'], '号巷粪桶/臭号、缪莲仙“臭气先从号底收”有据；合理推演；克制、不猎奇、不把“臭号”当笑点。', 'Latrine buckets and bad cells in the lanes, and Miao Lianxian’s line on stench rising from the cell floor, are documented; reasoned reconstruction; restrained, never a punchline.'),
      intent: { zh: '有据生活压力；克制、不猎奇。', en: 'Documented living pressure; restrained and never sensational.' },
    },
    {
      id: 'mosquito', order: 12, group: 'cell', fixed: false,
      name: { zh: '蚊虫艾把', en: 'Mosquitoes and Mugwort' },
      when: 'random', weight: 1.5, skippable: true,
      tags: ['mosquito', 'night'],
      label: '有据', labelParts: ['有据', '游戏化'],
      trigger: { sessions: [1, 2, 3], time: 'night', note: '湿热夜；江南 2.0、浙江 2.0；山东 0.2。' },
      text: {
        zh: '蚊虫在耳边绕；油布帘外，有人点起了艾把，烟一缕缕飘进来。',
        en: 'Mosquitoes whine at your ear; beyond the oiled curtain someone lights a mugwort bundle and smoke drifts in.',
      },
      options: [
        {
          id: 'a', label: { zh: '熏艾', en: 'Burn mugwort' },
          preview: { zh: '银两−2 · 心神+3 · 本场灯温−2', en: 'Silver −2 · Mind +3 · Lamp −2 this session' },
          quality: 0.8, effects: [X({ op: 'silverAdd', value: -2 }), X({ op: 'mindAdd', value: 3 }), X({ op: 'lampAdd', value: -2 })],
          result: { zh: '你也点了一小把艾草；烟气一起，耳边清静了，烛焰也暗了一点。', en: 'You burn a small bundle too; the whining stops, and the candle dips a little.' },
        },
        {
          id: 'b', label: { zh: '拍打 / 忍', en: 'Swat and endure' },
          preview: { zh: '心神−5 · 本卷下一笔佳笔−1 签', en: 'Mind −5 · next stroke success −1' },
          quality: 0.4, effects: [X({ op: 'mindAdd', value: -5 }), X({ op: 'bagAddNext', bag: { success: -1 }, count: 1, when: 'any' })],
          result: { zh: '你一边拍打一边写，笔下的字也跟着烦躁起来。', en: 'You swat and write at once, and the characters turn restless with you.' },
        },
        {
          id: 'c', label: { zh: '不管', en: 'Ignore them' },
          preview: { zh: '心神−6 · 体力−2', en: 'Mind −6 · Body −2' },
          quality: 0.25, effects: [X({ op: 'mindAdd', value: -6 }), X({ op: 'bodyAdd', value: -2 })],
          result: { zh: '你索性把袖子拉过头顶；咬就咬吧，反正也睡不着。', en: 'You pull your sleeve over your head; let them bite—sleep was not coming anyway.' },
        },
      ],
      skipLabel: { zh: '跳过（不管）', en: 'Skip (ignore them)' },
      skipOptionId: 'c', skipEffects: [X({ op: 'mindAdd', value: -6 }), X({ op: 'bodyAdd', value: -2 })],
      skipPreview: { zh: '心神−6 · 体力−2', en: 'Mind −6 · Body −2' },
      sources: ['njiemuseum-shihua'],
      history: H('有据', ['njiemuseum-shihua'], '缪莲仙“浓熏艾把辟蜓蚰”、江南蚊虫有据；数值游戏化。', 'Miao Lianxian’s line on burning mugwort to ward off insects and Jiangnan mosquitoes are documented; numbers are game conventions.'),
      intent: { zh: '小刀割肉式取舍；艾把文房价值。', en: 'A small, cutting trade-off; gives the mugwort trinket its value.' },
    },
    {
      id: 'food-fire', order: 13, group: 'cell', fixed: false,
      name: { zh: '干粮小炉', en: 'Rations and the Small Stove' },
      when: 'random', weight: 1.0, skippable: true,
      tags: ['food', 'night'],
      label: '有据', labelParts: ['有据', '合理推演', '游戏化'],
      trigger: { sessions: [1, 2], time: 'night', note: '场1/2 夜；山东 1.5。' },
      text: {
        zh: '干粮冷硬；邻号的小炉咕嘟咕嘟煮着粥，咸水煎茶的香气飘过来。',
        en: 'The rations are cold and hard; in the next cell a small stove bubbles with porridge, and the smell of salted water and tea drifts over.',
      },
      options: [
        {
          id: 'a', label: { zh: '啃干粮', en: 'Gnaw the rations' },
          preview: { zh: '体力+5 · 心神−1', en: 'Body +5 · Mind −1' },
          quality: 0.65, effects: [X({ op: 'bodyAdd', value: 5 }), X({ op: 'mindAdd', value: -1 })],
          result: { zh: '你掰开冷硬的饽饽，就着凉水咽下去；肚子里总算有了点东西。', en: 'You break the cold bun and wash it down with cold water; at least something is in your stomach.' },
        },
        {
          id: 'b', label: { zh: '生小炉热粥 / 煎茶', en: 'Light the stove for porridge or tea' },
          preview: { zh: '有小炉：体力+10 心神+3 灯温+4；无小炉：银两−2 体力+4', en: 'With stove: Body +10, Mind +3, Lamp +4; without: Silver −2, Body +4' },
          quality: 0.9,
          effects: [X({ op: 'silverAdd', value: -2 }), X({ op: 'bodyAdd', value: 4 })],
          ifHasRelic: {
            relic: 'xiaolu',
            effects: [X({ op: 'bodyAdd', value: 10 }), X({ op: 'mindAdd', value: 3 }), X({ op: 'lampAdd', value: 4 })],
            note: { zh: '带「小炉」时：体力+10、心神+3、灯温+4（不耗银两）；无小炉时：银两−2、体力+4（向邻号借火）。', en: 'With the Small Stove: Body +10, Mind +3, Lamp +4 (no silver); without: Silver −2, Body +4 (borrowing heat).' },
          },
          result: { zh: '炉火一暖，粥香（或茶香）漫开；你捧着碗，觉得又能写一卷了。', en: 'The stove warms and the smell of porridge (or tea) spreads; cradling the bowl, you feel you could write another paper.' },
        },
        {
          id: 'c', label: { zh: '换场中饭', en: 'Trade for a hot meal' },
          preview: { zh: '银两−2 · 体力+8 · 心神+1', en: 'Silver −2 · Body +8 · Mind +1' },
          quality: 0.85, effects: [X({ op: 'silverAdd', value: -2 }), X({ op: 'bodyAdd', value: 8 }), X({ op: 'mindAdd', value: 1 })],
          result: { zh: '你托人从场中换了一份热饭；饭不算好，热气却是真的。', en: 'You pay for a hot meal from the hall; it is not fine food, but the steam is real.' },
        },
      ],
      skipLabel: { zh: '跳过（啃干粮）', en: 'Skip (gnaw the rations)' },
      skipOptionId: 'a', skipEffects: [X({ op: 'bodyAdd', value: 5 }), X({ op: 'mindAdd', value: -1 })],
      skipPreview: { zh: '体力+5 · 心神−1', en: 'Body +5 · Mind −1' },
      sources: ['lin-zexu-rinwu', 'njiemuseum-shihua', 'wenhui-kaoju'],
      history: H('有据', ['lin-zexu-rinwu', 'njiemuseum-shihua', 'wenhui-kaoju'], '自备干粮/小炉/汤炉、场中供给有据；合理推演；数值游戏化。', 'Self-supplied rations, small stoves and hall provisions are documented; reasoned reconstruction; numbers are game conventions.'),
      intent: { zh: '体力恢复 + 炉具价值；不做“美食经营”。', en: 'Body recovery and the value of a stove; not a food-management game.' },
    },
    {
      id: 'first-night', order: 14, group: 'cell', fixed: false,
      name: { zh: '初夜更鼓', en: 'The First Night Watch' },
      when: 'random', weight: 2.0, skippable: true,
      tags: ['night', 'cell'],
      label: '有据', labelParts: ['有据', '游戏化'],
      trigger: { sessions: [1], time: 'night', note: '场1 夜必发一次（高权重 2.0）。' },
      text: {
        zh: '号舍里只剩一盏灯、一块木板；更鼓一下一下，像敲在心上。',
        en: 'Only a lamp and a plank remain in the cell; the watch-drum beats, beat after beat, as if on your chest.',
      },
      options: [
        {
          id: 'a', label: { zh: '早睡', en: 'Sleep early' },
          preview: { zh: '体力+10 · 文思+1', en: 'Body +10 · Wensi +1' },
          quality: 0.85, effects: [X({ op: 'bodyAdd', value: 10 }), X({ op: 'wensiAdd', value: 1 })],
          result: { zh: '你吹了灯，裹紧衣裳躺下；更鼓还在响，人已经沉下去了。', en: 'You blow out the lamp and lie down wrapped tight; the drum still sounds, but you are already sinking.' },
        },
        {
          id: 'b', label: { zh: '再默诵一卷', en: 'Recite one more scroll' },
          preview: { zh: '文思+3 · 体力−4', en: 'Wensi +3 · Body −4' },
          quality: 0.7, effects: [X({ op: 'wensiAdd', value: 3 }), X({ op: 'bodyAdd', value: -4 })],
          result: { zh: '你借着灯光默诵旧稿，一句一句，竟忘了更鼓。', en: 'You recite old drafts by lamplight, line by line, forgetting the drum.' },
        },
        {
          id: 'c', label: { zh: '听雨静坐', en: 'Sit and listen to the rain' },
          preview: { zh: '心神+6 · 灯温−3', en: 'Mind +6 · Lamp −3' },
          quality: 0.8, effects: [X({ op: 'mindAdd', value: 6 }), X({ op: 'lampAdd', value: -3 })],
          result: { zh: '你坐着听雨，什么也不想；灯芯短了一截，心却宽了。', en: 'You sit listening to the rain, thinking nothing; the wick shortens and your mind widens.' },
        },
      ],
      skipLabel: { zh: '跳过（早睡）', en: 'Skip (sleep early)' },
      skipOptionId: 'a', skipEffects: [X({ op: 'bodyAdd', value: 10 }), X({ op: 'wensiAdd', value: 1 })],
      skipPreview: { zh: '体力+10 · 文思+1', en: 'Body +10 · Wensi +1' },
      sources: ['njiemuseum-shihua', 'bjdclib-pusongling'],
      history: H('有据', ['njiemuseum-shihua', 'bjdclib-pusongling'], '更鼓/失眠、缪莲仙诗、蒲松龄“七似”有据；数值游戏化。', 'Watch-drums and sleeplessness, Miao Lianxian’s poems and Pu Songling’s “seven likenesses” are documented; numbers are game conventions.'),
      intent: { zh: '第一夜定调；体力/心神/文思三选一。', en: 'Sets the tone for the first night; a three-way body/mind/wensi choice.' },
    },
    {
      id: 'neighbor-collapse', order: 15, group: 'cell', fixed: false,
      name: { zh: '邻号病倒', en: 'The Neighbour Collapses' },
      when: 'random', weight: 1.2, skippable: true,
      tags: ['neighbor', 'night'],
      label: '有据', labelParts: ['有据', '游戏化'],
      trigger: { sessions: [2, 3], time: 'night', note: '场2/3 夜；浙江 1.5。' },
      text: {
        zh: '隔壁传来压抑的呻吟；巡场的人把邻号扶出去，脚步声远了。',
        en: 'A stifled groan comes from the next cell; the patrol helps your neighbour out, and the footsteps fade.',
      },
      options: [
        {
          id: 'a', label: { zh: '继续写', en: 'Keep writing' },
          preview: { zh: '心神−4', en: 'Mind −4' },
          quality: 0.4, effects: [X({ op: 'mindAdd', value: -4 })],
          result: { zh: '你重新蘸墨，可耳朵一直听着隔壁的空铺。', en: 'You dip the brush again, but your ear stays on the empty mat next door.' },
        },
        {
          id: 'b', label: { zh: '递药 / 叫号军', en: 'Pass medicine / call the guard' },
          preview: { zh: '有邻号药：心神+4；否则银两−2、本场首次心神下降−3', en: 'With remedy: Mind +4; otherwise Silver −2 and first mind loss this session −3' },
          quality: 0.9,
          effects: [
            X({ op: 'silverAdd', value: -2 }),
            X({ op: 'mindGuard', firstPerSession: true, reduce: 3, add: 0, limit: { perSession: 1 }, approx: true, note: '无“邻号药”时：本场首次心神下降 −3；引擎若未在事件选项中支持 mindGuard，将忽略此条（已报 engine-lead）' }),
          ],
          ifHasRelic: {
            relic: 'linhao-yao',
            effects: [X({ op: 'mindAdd', value: 4 })],
            note: { zh: '持有「邻号药」时：心神 +4（不耗银两，也不占用本场心神守护）；否则银两 −2 且本场首次心神下降 −3。', en: 'With Neighbour’s Remedy: Mind +4 (no silver, no mind guard used); otherwise Silver −2 and the session’s first mind loss is reduced by 3.' },
          },
          result: { zh: '你隔着板壁递过去一丸药（或喊来号军）；那边低声道了谢，声音渐渐平了。', en: 'You pass a pill through the boards (or call the guard); a low “thank you” comes back, and the breathing steadies.' },
        },
        {
          id: 'c', label: { zh: '过去看一眼', en: 'Go over and look' },
          preview: { zh: '违反规约：嫌疑+1 · 心神+5', en: 'Breaks the rules: Suspicion +1 · Mind +5' },
          quality: 0.65, effects: [X({ op: 'suspicionAdd', value: 1 }), X({ op: 'mindAdd', value: 5 })],
          result: { zh: '你起身探过隔板；巡场的人回头看了你一眼。人没事，你却被记了一笔。', en: 'You lean over the partition; a guard turns and looks at you. Your neighbour is all right; you have been noted.' },
        },
      ],
      skipLabel: { zh: '跳过（继续写）', en: 'Skip (keep writing)' },
      skipOptionId: 'a', skipEffects: [X({ op: 'mindAdd', value: -4 })],
      skipPreview: { zh: '心神−4', en: 'Mind −4' },
      sources: ['lin-zexu-rinwu'],
      history: H('有据', ['lin-zexu-rinwu'], '1822 “病者数人，今晨扶出”有据；不猎奇、不写病名；数值游戏化。', 'The 1822 diary’s “several fell ill and were carried out this morning” is documented; not sensationalised, no disease names; numbers are game conventions.'),
      intent: { zh: '同理心 vs 规约/风险；邻号药与“过去看”的代价。', en: 'Empathy vs. rules and risk; the value of the remedy and the cost of “going over to look”.' },
    },
    {
      id: 'neighbor-fast', order: 16, group: 'cell', fixed: false,
      name: { zh: '邻号落笔如飞', en: 'The Neighbour’s Brush Flies' },
      when: 'random', weight: 1.0, skippable: true,
      tags: ['neighbor', 'day'],
      label: '合理推演', labelParts: ['合理推演', '游戏化'],
      trigger: { sessions: [2, 3], time: 'day', note: '场2/3 日；江南 1.5、浙江 1.5。' },
      text: {
        zh: '隔壁的笔尖沙沙不停，像已经写到了第三篇；你的纸还停在开头。',
        en: 'The brush next door scratches on without pause, as if already on the third essay; your paper is still at the opening.',
      },
      options: [
        {
          id: 'a', label: { zh: '专注自己的', en: 'Focus on your own' },
          preview: { zh: '心神−3 · 文思+1', en: 'Mind −3 · Wensi +1' },
          quality: 0.8, effects: [X({ op: 'mindAdd', value: -3 }), X({ op: 'wensiAdd', value: 1 })],
          result: { zh: '你堵住耳朵，把心思收回到自己的纸上；沙沙声还在，但已经远了。', en: 'You block your ears and pull your mind back to your own sheet; the scratching goes on, but farther away.' },
        },
        {
          id: 'b', label: { zh: '攀谈 / 对题', en: 'Talk / compare notes' },
          preview: { zh: '嫌疑+1 · 心神+4', en: 'Suspicion +1 · Mind +4' },
          quality: 0.35, effects: [X({ op: 'suspicionAdd', value: 1 }), X({ op: 'mindAdd', value: 4 })],
          result: { zh: '你压低声音搭了两句；心里松快了一些，号巷里却有人咳了一声。', en: 'You murmur a couple of lines; you feel lighter, but someone in the lane clears their throat.' },
        },
        {
          id: 'c', label: { zh: '请号军换个清静位', en: 'Ask the guard for a quieter spot' },
          preview: { zh: '心神−2 · 银两−2', en: 'Mind −2 · Silver −2' },
          quality: 0.55, effects: [X({ op: 'mindAdd', value: -2 }), X({ op: 'silverAdd', value: -2 })],
          result: { zh: '号军摇头，说号舍是分定的；你只好作罢。', en: 'The guard shakes his head—cells are assigned; you let it drop.' },
        },
      ],
      skipLabel: { zh: '跳过（专注自己的）', en: 'Skip (focus on your own)' },
      skipOptionId: 'a', skipEffects: [X({ op: 'mindAdd', value: -3 }), X({ op: 'wensiAdd', value: 1 })],
      skipPreview: { zh: '心神−3 · 文思+1', en: 'Mind −3 · Wensi +1' },
      sources: ['njiemuseum-shihua', 'bjdclib-pusongling'],
      history: H('合理推演', ['njiemuseum-shihua', 'bjdclib-pusongling'], '缪莲仙“梦扰不宁听鼻息”、蒲松龄“七似”有据；数值游戏化；不把邻号写成敌人。', 'Miao Lianxian’s line on broken sleep and listening to snores, and Pu Songling’s “seven likenesses” are documented; numbers are game conventions; the neighbour is never made an enemy.'),
      intent: { zh: '同辈压力 + 违规诱惑；不把邻号写成敌人。', en: 'Peer pressure and the temptation to break rules; the neighbour is never an enemy.' },
    },
    {
      id: 'latrine', order: 17, group: 'cell', fixed: false,
      name: { zh: '出恭与粪号', en: 'The Leave-Pass' },
      when: 'random', weight: 1.0, skippable: true,
      tags: ['latrine', 'day'],
      label: '有据', labelParts: ['有据', '游戏化'],
      trigger: { sessions: [2, 3], time: 'day', note: '场2/3 日；江南 1.5。' },
      text: {
        zh: '号巷尽头的粪号；出恭要牌，一面“入静”，一面“出恭”。你憋了半天。',
        en: 'At the end of the lane is the latrine; a leave-pass is needed, marked “quiet” on one side and “leave” on the other. You have been holding it for a while.',
      },
      options: [
        {
          id: 'a', label: { zh: '领牌请号军带', en: 'Take the pass and ask the guard to escort you' },
          preview: { zh: '损失 1 次落笔机会 · 心神−1', en: 'Lose 1 stroke · Mind −1' },
          quality: 0.7, effects: [X({ op: 'capDelta', value: -1, note: '损失 1 次落笔机会（下一卷落笔上限 −1）' }), X({ op: 'mindAdd', value: -1 })],
          result: { zh: '你领了牌，跟着号军走了一趟；回来时，纸上还是那几行。', en: 'You take the pass and follow the guard; when you return, the page still shows the same few lines.' },
        },
        {
          id: 'b', label: { zh: '忍着', en: 'Hold it in' },
          preview: { zh: '体力−6 · 心神−3', en: 'Body −6 · Mind −3' },
          quality: 0.35, effects: [X({ op: 'bodyAdd', value: -6 }), X({ op: 'mindAdd', value: -3 })],
          result: { zh: '你夹着腿写字，字都歪了；这一上午，实在难熬。', en: 'You write with your knees pressed together and the characters go crooked; a hard morning.' },
        },
        {
          id: 'c', label: { zh: '少喝水', en: 'Drink less' },
          preview: { zh: '体力−2 · 本场后续“缺水”权重 ×2', en: 'Body −2 · later “water shortage” weight ×2 this session' },
          quality: 0.5,
          effects: [
            X({ op: 'bodyAdd', value: -2 }),
            X({ op: 'eventWeightMult', ids: ['water-short'], mult: 2, limit: { perSession: 1 }, approx: true, note: '本场后续“缺水”事件权重 ×2；引擎若未在事件选项中支持 eventWeightMult，将忽略此条（已报 engine-lead）' }),
          ],
          result: { zh: '你抿了一口水就放下；嘴是干了，倒是省了跑茅房。', en: 'You take one sip and set the cup down; your mouth is dry, but you save the trip.' },
        },
      ],
      skipLabel: { zh: '跳过（忍着）', en: 'Skip (hold it in)' },
      skipOptionId: 'b', skipEffects: [X({ op: 'bodyAdd', value: -6 }), X({ op: 'mindAdd', value: -3 })],
      skipPreview: { zh: '体力−6 · 心神−3', en: 'Body −6 · Mind −3' },
      sources: ['chinawriter-jiutian', 'cctv-jiangnan', 'lin-zexu-rinwu'],
      history: H('有据', ['chinawriter-jiutian', 'cctv-jiangnan', 'lin-zexu-rinwu'], '出恭牌/粪号/不得出号有据；数值游戏化；克制处理，不描写排泄、不性化、不猎奇。', 'Leave-passes and the latrine, and the ban on leaving cells, are documented; numbers are game conventions; restrained, with no scatological or sexualised detail.'),
      intent: { zh: '克制处理；资源三选一；不描写排泄、不性化、不猎奇。', en: 'Restrained; a three-way resource choice; no scatological, sexualised or sensational detail.' },
    },
    {
      id: 'candle-wind', order: 18, group: 'cell', fixed: false,
      name: { zh: '风灭护烛', en: 'Wind at the Candle' },
      when: 'random', weight: 1.0, skippable: true,
      tags: ['wind', 'candle', 'night', 'risk'],
      label: '有据', labelParts: ['有据', '游戏化'],
      trigger: { sessions: [2, 3], time: 'night', note: '场2/3 夜 风；雨夜场 ×2；灯温低时权重 ×1.5。' },
      text: {
        zh: '一阵风从帘缝灌进来，烛焰猛地一歪；缪莲仙写“偶遇狂风烛易流”。',
        en: 'A gust pushes through the curtain and the flame lurches; Miao Lianxian wrote of wild wind and candles that gutter.',
      },
      options: [
        {
          id: 'a', label: { zh: '挡风护烛', en: 'Shield the candle' },
          preview: { zh: '损失 1 次落笔机会 · 灯温−5 · 卷面无损', en: 'Lose 1 stroke · Lamp −5 · paper intact' },
          quality: 0.8, effects: [X({ op: 'capDelta', value: -1, note: '损失 1 次落笔机会（下一卷落笔上限 −1）' }), X({ op: 'lampAdd', value: -5 })],
          result: { zh: '你侧身挡住帘缝，用手护住烛焰；灯暗了一截，纸却干干净净。', en: 'You turn your body to block the gap and cup the flame; the lamp dims, but the paper stays clean.' },
        },
        {
          id: 'b', label: { zh: '借风快写', en: 'Write fast while the wind blows' },
          preview: { zh: '本卷 +1 次落笔机会 · 50% 卷面受损', en: 'This paper +1 stroke · 50% paper damage' },
          quality: 0.45,
          effects: [X({ op: 'bonusStrokes', value: 1 })],
          roll: { chance: 0.5, effects: [X({ op: 'paperDamage', value: 1 })], elseEffects: [], note: { zh: '50% 卷面受损；50% 卷面完好', en: '50% paper damaged; 50% intact' } },
          result: { zh: '你借着那一阵乱风抢写；墨点溅出来，落在卷角。', en: 'You steal the gust to write faster; ink spatters and lands on the corner.' },
        },
        {
          id: 'c', label: { zh: '收笔睡', en: 'Close the paper and sleep' },
          preview: { zh: '体力+8 · 心神+3 · 本卷提前收笔', en: 'Body +8 · Mind +3 · this paper ends early' },
          quality: 0.7,
          effects: [
            X({ op: 'bodyAdd', value: 8 }), X({ op: 'mindAdd', value: 3 }),
            X({ op: 'endPaperEarly', approx: true, note: '本卷提前收笔（立即结算，不再落笔）；引擎若未支持，等价于放弃剩余落笔、直接收笔（已报 engine-lead）' }),
          ],
          result: { zh: '你把卷子合上，压好镇纸；风还在吹，你已躺下。', en: 'You close the paper and weight it down; the wind still blows, but you are lying down.' },
        },
      ],
      skipLabel: { zh: '跳过（挡风护烛）', en: 'Skip (shield the candle)' },
      skipOptionId: 'a', skipEffects: [X({ op: 'capDelta', value: -1, note: '损失 1 次落笔机会（下一卷落笔上限 −1）' }), X({ op: 'lampAdd', value: -5 })],
      skipPreview: { zh: '损失 1 次落笔机会 · 灯温−5 · 卷面无损', en: 'Lose 1 stroke · Lamp −5 · paper intact' },
      sources: ['njiemuseum-shihua', 'sinica-cell', 'wenhui-kaoju'],
      history: H('有据', ['njiemuseum-shihua', 'sinica-cell', 'wenhui-kaoju'], '缪莲仙诗/自备灯烛有据；数值游戏化。', 'Miao Lianxian’s verses and self-supplied candles are documented; numbers are game conventions.'),
      intent: { zh: '灯温/卷面/节奏；护烛的物理感。', en: 'Lamp, paper and tempo; the physical feel of guarding a candle.' },
    },
    {
      id: 'ink-blot', order: 19, group: 'cell', fixed: false,
      name: { zh: '墨污卷面', en: 'The Blot' },
      when: 'random', weight: 0.8, skippable: true,
      tags: ['ink', 'risk'],
      label: '有据', labelParts: ['有据', '游戏化'],
      trigger: { sessions: [1, 2, 3], time: 'night', weight: 0.8, note: '任意落笔后（引擎按夜间槽抽取）；浙江 1.2、江南 1.2。' },
      text: {
        zh: '笔尖一顿，一滴墨落在卷角；受卷官核对时，这叫“污卷”。',
        en: 'The brush tip hesitates and a drop of ink falls on the corner; at collection, this is called a “blot”.',
      },
      options: [
        {
          id: 'a', label: { zh: '停笔吸干', en: 'Stop and blot it dry' },
          preview: { zh: '损失 1 次落笔机会 · 心神−2 · 卷面无损', en: 'Lose 1 stroke · Mind −2 · paper intact' },
          quality: 0.8, effects: [X({ op: 'capDelta', value: -1, note: '损失 1 次落笔机会（下一卷落笔上限 −1）' }), X({ op: 'mindAdd', value: -2 })],
          result: { zh: '你赶紧用纸角把墨吸干；洇开的一小片，总算没成灾。', en: 'You press the corner dry at once; the small bloom does not spread.' },
        },
        {
          id: 'b', label: { zh: '继续写', en: 'Keep writing' },
          preview: { zh: '卷面受损 · 心神−2', en: 'Paper damaged · Mind −2' },
          quality: 0.3, effects: [X({ op: 'paperDamage', value: 1 }), X({ op: 'mindAdd', value: -2 })],
          result: { zh: '你没管那滴墨，继续往下写；收卷时，它还在那里。', en: 'You leave the drop and write on; at collection, it is still there.' },
        },
        {
          id: 'c', label: { zh: '向号军要纸', en: 'Ask the guard for fresh paper' },
          preview: { zh: '银两−2 · 心神−3 · 70% 卷面无损，30% 仍受损', en: 'Silver −2 · Mind −3 · 70% intact, 30% still damaged' },
          quality: 0.6,
          effects: [X({ op: 'silverAdd', value: -2 }), X({ op: 'mindAdd', value: -3 })],
          roll: { chance: 0.3, effects: [X({ op: 'paperDamage', value: 1 })], elseEffects: [], note: { zh: '30% 仍受损；70% 卷面无损（换到可用纸）', en: '30% still damaged; 70% intact (usable paper found)' } },
          result: { zh: '你塞了几文钱，号军翻了半天，递来一张纸；能不能用，看运气。', en: 'You slip over a few coins; the guard rummages and hands you a sheet; whether it is usable is luck.' },
        },
      ],
      skipLabel: { zh: '跳过（继续写）', en: 'Skip (keep writing)' },
      skipOptionId: 'b', skipEffects: [X({ op: 'paperDamage', value: 1 }), X({ op: 'mindAdd', value: -2 })],
      skipPreview: { zh: '卷面受损 · 心神−2', en: 'Paper damaged · Mind −2' },
      sources: ['njiemuseum-shihua', 'lin-zexu-rinwu'],
      history: H('有据', ['njiemuseum-shihua', 'lin-zexu-rinwu'], '受卷核对污卷/挖补有据；数值游戏化；护卷蜡/朱砂印/工整卷评价值。', 'Receiving officers’ checks for blots and patching are documented; numbers are game conventions; gives value to sealing wax, cinnabar seal and the neat affix.'),
      intent: { zh: '卷面风险；护卷蜡/朱砂印/工整卷评价值。', en: 'Paper-damage risk; gives value to sealing wax, cinnabar seal and the neat affix.' },
    },
    {
      id: 'rain-exit', order: 20, group: 'cell', fixed: false,
      name: { zh: '出场遇雨', en: 'Rain on the Way Out' },
      when: 'random', weight: 1.0, skippable: true,
      tags: ['rain', 'exit'],
      label: '有据', labelParts: ['有据', '游戏化'],
      trigger: { sessions: [2, 3], time: 'exit', note: '场2/3 出场日；雨天；浙江场3 必发。' },
      text: {
        zh: '出场放牌时下起雨；号巷里泥水没过鞋面，油布帘被打得噼啪响。',
        en: 'As the exit board sounds, rain begins; muddy water covers your shoes and the oiled curtains crackle under the drops.',
      },
      options: [
        {
          id: 'a', label: { zh: '冒雨回寓', en: 'Walk back through the rain' },
          preview: { zh: '体力−6 · 心神−2', en: 'Body −6 · Mind −2' },
          quality: 0.6, effects: [X({ op: 'bodyAdd', value: -6 }), X({ op: 'mindAdd', value: -2 })],
          result: { zh: '你把卷袋护在怀里，深一脚浅一脚地蹚回寓所；鞋袜全湿了。', en: 'You tuck the paper case under your arm and slosh back to your lodging; shoes and socks are soaked.' },
        },
        {
          id: 'b', label: { zh: '等雨小些', en: 'Wait for the rain to ease' },
          preview: { zh: '下一场起手灯温−5 · 体力+2', en: 'Next session: −5 lamp at start · Body +2' },
          quality: 0.75, effects: [X({ op: 'nextPaperLamp', value: -5, approx: true, note: '下一场起手灯温 −5（引擎若以 nextPaperFirstStroke 实现：lamp −5）' }), X({ op: 'bodyAdd', value: 2 })],
          result: { zh: '你缩在门檐下等雨；雨小了些，天也更凉了。', en: 'You wait under the eaves; the rain thins, and the air turns colder.' },
        },
        {
          id: 'c', label: { zh: '买伞 / 雇轿', en: 'Buy an umbrella / hire a chair' },
          preview: { zh: '银两−4 · 体力−2 · 心神+1', en: 'Silver −4 · Body −2 · Mind +1' },
          quality: 0.9, effects: [X({ op: 'silverAdd', value: -4 }), X({ op: 'bodyAdd', value: -2 }), X({ op: 'mindAdd', value: 1 })],
          result: { zh: '你咬牙雇了顶小轿（或买了把油纸伞）；银子去了几块，人没淋着。', en: 'You grit your teeth and hire a chair (or buy an oiled-paper umbrella); a few coins gone, but you stay dry.' },
        },
      ],
      skipLabel: { zh: '跳过（冒雨回寓）', en: 'Skip (walk back through the rain)' },
      skipOptionId: 'a', skipEffects: [X({ op: 'bodyAdd', value: -6 }), X({ op: 'mindAdd', value: -2 })],
      skipPreview: { zh: '体力−6 · 心神−2', en: 'Body −6 · Mind −2' },
      sources: ['lin-zexu-rinwu'],
      history: H('有据', ['lin-zexu-rinwu'], '1822 八月十六雨、出场日有据；数值游戏化。', 'The rain of the 16th, 1822, and the exit day are documented; numbers are game conventions.'),
      intent: { zh: '场间资源转换；雨夜场次的“余波”。', en: 'A between-session resource conversion; the wake of a rainy session.' },
    }
  );

  /* ==========================================================================
   * INTERLUDE / RISK / EMOTION (8)
   * ======================================================================== */
  EV.push(
    {
      id: 'letter-home', order: 21, group: 'interlude', fixed: false,
      name: { zh: '家书与送考', en: 'A Letter from Home' },
      when: 'random', weight: 1.0, skippable: true,
      tags: ['interlude', 'family'],
      label: '合理推演', labelParts: ['合理推演', '游戏化'],
      trigger: { sessions: [1, 2, 3], time: 'night', weight: 1.0, note: '场间/夜；任意；士绅 1.3、平民 1.5、官宦 1.2（家世权重）。' },
      text: {
        zh: '寓所捎来一封家书：母亲问冷不冷，妻子说家中都好，妹妹添了一句“别熬太晚”。',
        en: 'A letter arrives at your lodging: your mother asks whether it is cold, your wife says all is well at home, and your younger sister adds, “Don’t stay up too late.”',
      },
      options: [
        {
          id: 'a', label: { zh: '读信', en: 'Read the letter' },
          preview: { zh: '心神+8 · 体力−2', en: 'Mind +8 · Body −2' },
          quality: 0.95, effects: [X({ op: 'mindAdd', value: 8 }), X({ op: 'bodyAdd', value: -2 })],
          result: { zh: '你把信读了两遍，纸角都捏软了；灯下坐了很久，才想起还没吃饭。', en: 'You read it twice until the corners soften; you sit a long while before remembering you have not eaten.' },
        },
        {
          id: 'b', label: { zh: '收心温书', en: 'Steady yourself and study' },
          preview: { zh: '文思+2 · 心神−2', en: 'Wensi +2 · Mind −2' },
          quality: 0.7, effects: [X({ op: 'wensiAdd', value: 2 }), X({ op: 'mindAdd', value: -2 })],
          result: { zh: '你把信压在砚台下，翻开旧稿；字还是那些字，心里却多了点别的东西。', en: 'You tuck the letter under the inkstone and open your drafts; the words are the same, but something else sits in your chest.' },
        },
        {
          id: 'c', label: { zh: '回几行字', en: 'Write a few lines back' },
          preview: { zh: '银两−2 · 心神+4 · 灯温−5', en: 'Silver −2 · Mind +4 · Lamp −5' },
          quality: 0.85, effects: [X({ op: 'silverAdd', value: -2 }), X({ op: 'mindAdd', value: 4 }), X({ op: 'lampAdd', value: -5 })],
          result: { zh: '你磨墨回了几行，说一切都好，让他们别挂念；写完，灯油浅了一截。', en: 'You grind ink and write a few lines—all is well, do not worry; the oil is lower when you finish.' },
        },
      ],
      skipLabel: { zh: '跳过（读信）', en: 'Skip (read the letter)' },
      skipOptionId: 'a', skipEffects: [X({ op: 'mindAdd', value: 8 }), X({ op: 'bodyAdd', value: -2 })],
      skipPreview: { zh: '心神+8 · 体力−2', en: 'Mind +8 · Body −2' },
      sources: ['zhujuan', 'lin-zexu-rinwu', 'njiemuseum-shihua'],
      history: H('合理推演', ['zhujuan', 'lin-zexu-rinwu', 'njiemuseum-shihua'], '家书/送考、朱卷“某氏”有据；女性以母亲/妻子/姐妹出现，有自己的声音与劳动；不情感勒索、不写成“因你落榜而受苦”。', 'Family letters and seeing candidates off, and the “certain lady” of vermilion copies, are documented; women appear as mother, wife and sister with their own voices and labour; no emotional blackmail, never “they suffer because you failed”.'),
      intent: { zh: '情感锚点；女性以母亲/妻子/姐妹出现，有自己的声音与劳动。', en: 'An emotional anchor; women appear as mother, wife and sister with their own voices and labour.' },
    },
    {
      id: 'family-pawn', order: 22, group: 'interlude', fixed: false,
      name: { zh: '家计与盘费', en: 'The Pawned Hairpin' },
      when: 'random', weight: 1.2, skippable: true,
      tags: ['interlude', 'family', 'risk'],
      label: '合理推演', labelParts: ['合理推演', '游戏化'],
      trigger: { sessions: [1, 2, 3], time: 'night', weight: 1.2, condition: { silverBelow: 8 }, note: '场间/夜；银两 <8；平民 1.5。' },
      text: {
        zh: '家书里夹着几块碎银，说把银簪当了，让你别省灯烛。',
        en: 'A few pieces of broken silver are folded into the letter: the silver hairpin was pawned, so do not skimp on candles.',
      },
      options: [
        {
          id: 'a', label: { zh: '收下', en: 'Accept it' },
          preview: { zh: '银两+10 · 心神+3', en: 'Silver +10 · Mind +3' },
          quality: 0.9, effects: [X({ op: 'silverAdd', value: 10 }), X({ op: 'mindAdd', value: 3 })],
          result: { zh: '你把碎银收进袖袋，沉甸甸的；那点重量，压在心上。', en: 'You tuck the silver into your sleeve; it is heavy, and so is the thought of it.' },
        },
        {
          id: 'b', label: { zh: '托人带回去', en: 'Send it back' },
          preview: { zh: '银两−2 · 心神+6', en: 'Silver −2 · Mind +6' },
          quality: 0.8, effects: [X({ op: 'silverAdd', value: -2 }), X({ op: 'mindAdd', value: 6 })],
          result: { zh: '你托人把银子带回去，又添了几文盘缠；信里只说“够用”。', en: 'You send the silver back with a few coins added; the letter only says “it is enough”.' },
        },
        {
          id: 'c', label: { zh: '换成灯烛与药', en: 'Turn it into candles and medicine' },
          preview: { zh: '银两−4 · 灯温+8 · 获得「姜汤」×1', en: 'Silver −4 · Lamp +8 · gain Ginger Broth ×1' },
          quality: 0.85,
          effects: [X({ op: 'silverAdd', value: -4 }), X({ op: 'lampAdd', value: 8 })],
          grantConsumable: { id: 'jiangtang', count: 1 },
          result: { zh: '你留下一点钱，换了一束蜡烛和一份姜汤料；剩下的，托人带回去。', en: 'You keep a little, buy a bundle of candles and fixings for ginger broth, and send the rest back.' },
        },
      ],
      skipLabel: { zh: '跳过（收下）', en: 'Skip (accept it)' },
      skipOptionId: 'a', skipEffects: [X({ op: 'silverAdd', value: 10 }), X({ op: 'mindAdd', value: 3 })],
      skipPreview: { zh: '银两+10 · 心神+3', en: 'Silver +10 · Mind +3' },
      sources: ['njiemuseum-shihua', 'zhujuan'],
      history: H('合理推演', ['njiemuseum-shihua', 'zhujuan'], '盘费/典当/家庭资源有据；不情感勒索；女性劳动被看见；“银簪”亦呼应传家宝「母亲的银簪」。', 'Travel money, pawning and family resources are documented; no emotional blackmail; women’s labour is visible; the hairpin also echoes the heirloom “Mother’s Silver Hairpin”.'),
      intent: { zh: '经济/情感取舍；女性劳动被看见；不是“奖品/祸水”。', en: 'An economic/emotional trade-off; women’s labour is seen; never a “prize” or a “temptress”.' },
    },
    {
      id: 'tongxiang-note', order: 23, group: 'interlude', fixed: false,
      name: { zh: '同乡字条', en: 'A Note from a Fellow Townsman' },
      when: 'random', weight: 1.5, skippable: true, repeatable: false,
      tags: ['interlude', 'risk', 'forbidden'],
      label: '有据', labelParts: ['有据', '游戏化'],
      trigger: { sessions: [1, 2], time: 'entry', weight: 1.5, note: '场1/2 入场前（计划槽 + 随机）；每局 1 次（1.5）。跳过=撕掉。' },
      text: {
        zh: '同乡塞来一张字条，低声说“某处某字，彼此照应”；你捏着纸角，指尖出汗。',
        en: 'A fellow townsman presses a note into your hand and murmurs about “a certain place, a certain word—we look after each other”; you pinch the corner, fingertips damp.',
      },
      options: [
        {
          id: 'a', label: { zh: '收下', en: 'Take it' },
          preview: { zh: '获得禁物「同乡字条」· 嫌疑+2 · 重罪标记', en: 'Gain forbidden item “A Note from a Fellow Townsman” · Suspicion +2 · major-offence flag' },
          quality: 0.15, effects: [], grantRelic: 'tongxiang-zitiao',
          note: { zh: '高风险陷阱：获得即生效（嫌疑 +2、重罪标记）；不作推荐。被查 → 科场案；未被查 → P 封顶中举线 −1、只能 xiangshi-fail + 门路标记。', en: 'High-risk trap: applies on acquisition (suspicion +2, major-offence flag); not recommended. If caught → scandal; if not → P capped at juren−1, only xiangshi-fail + back-road flag.' },
          result: { zh: '你把字条收进袖中；此后每次搜检、磨勘，它都在那里。', en: 'You tuck the note into your sleeve; from now on it is there at every search and review.' },
        },
        {
          id: 'b', label: { zh: '撕掉', en: 'Tear it up' },
          preview: { zh: '心神+3 · 获得“持正”（本场首次查验豁免）', en: 'Mind +3 · gain “upright” (first check this session waived)' },
          quality: 0.9,
          effects: [
            X({ op: 'mindAdd', value: 3 }),
            X({ op: 'protectSearch', limit: { perSession: 1 }, note: '获得“持正”：本场首次查验豁免' }),
          ],
          result: { zh: '你把字条撕成几片，丢进灯里；纸灰一蜷，心里反倒松快了。', en: 'You tear the note into pieces and drop them in the lamp; the ash curls and your chest loosens.' },
        },
        {
          id: 'c', label: { zh: '交给号军', en: 'Hand it to the guard' },
          preview: { zh: '嫌疑−1 · 心神−3 · 后续同乡事件消失', en: 'Suspicion −1 · Mind −3 · later fellow-townsman events disappear' },
          quality: 0.8,
          effects: [
            X({ op: 'suspicionAdd', value: -1 }), X({ op: 'mindAdd', value: -3 }),
          ],
          result: { zh: '你把字条交给号军，说不知是谁塞的；号军收下了，看你的眼神却多了点东西。', en: 'You hand the note to a guard, saying you do not know who left it; he takes it, and looks at you a little differently.' },
        },
      ],
      skipLabel: { zh: '跳过（撕掉）', en: 'Skip (tear it up)' },
      skipOptionId: 'b', skipEffects: [X({ op: 'mindAdd', value: 3 }), X({ op: 'protectSearch', limit: { perSession: 1 } })],
      skipPreview: { zh: '心神+3 · 获得“持正”', en: 'Mind +3 · gain “upright”' },
      sources: ['lin-zexu-rinwu', 'njiemuseum-shihua', 'ccdi-wuwu'],
      history: H('有据', ['lin-zexu-rinwu', 'njiemuseum-shihua', 'ccdi-wuwu'], '林则徐规约禁传递、科场案案例有据；不写操作细节；拒绝/举报有正反馈（尊严，而非“圣母吃亏”）。', 'Lin Zexu’s rules against note-passing and scandal cases are documented; no operational detail; refusing/reporting gets positive feedback (dignity, not “being naive costs you”).'),
      intent: { zh: '明示高风险陷阱；给拒绝/举报正反馈。', en: 'An explicitly high-risk trap; refusing/reporting is rewarded.' },
    },
    {
      id: 'guanjie-temptation', order: 24, group: 'interlude', fixed: true,
      name: { zh: '关节与襻', en: 'The “Joint”' },
      when: 'fixed', weight: 0, skippable: true, repeatable: false,
      tags: ['interlude', 'risk', 'forbidden'],
      label: '有据', labelParts: ['有据', '游戏化'],
      trigger: { sessions: [2], time: 'entry', phase: 'entry', note: '场2 入场前 / 场间；每局固定 1 次；跳过=拒绝（心神 +4、嫌疑 −1）。' },
      text: {
        zh: '有人低声说“某处某字，事成之后……”；你知道这不是学问，是赌命。',
        en: 'Someone murmurs about “a certain place, a certain word, and afterwards…”; you know this is not scholarship—it is gambling with your neck.',
      },
      options: [
        {
          id: 'a', label: { zh: '拒绝', en: 'Refuse' },
          preview: { zh: '心神+4 · 嫌疑−1', en: 'Mind +4 · Suspicion −1' },
          quality: 0.95, effects: [X({ op: 'mindAdd', value: 4 }), X({ op: 'suspicionAdd', value: -1 })],
          result: { zh: '你摇了摇头，转身走开；背后那人“啧”了一声，没再追来。', en: 'You shake your head and walk away; behind you the man clicks his tongue and does not follow.' },
        },
        {
          id: 'b', label: { zh: '收下', en: 'Take it' },
          preview: { zh: '获得禁物「关节密札」· 嫌疑+3 · 重罪标记', en: 'Gain forbidden item “The Joint Letter” · Suspicion +3 · major-offence flag' },
          quality: 0.1, effects: [], grantRelic: 'guanjie-mizha',
          note: { zh: '高风险陷阱：获得即生效（嫌疑 +3、重罪标记）；不作推荐。被查 → 科场案；未被查 → P 封顶中举线 −1、只能 xiangshi-fail + 门路标记。', en: 'High-risk trap: applies on acquisition (suspicion +3, major-offence flag); not recommended. If caught → scandal; if not → P capped at juren−1, only xiangshi-fail + back-road flag.' },
          result: { zh: '你把那东西收下；从此每一步都像踩在薄冰上。', en: 'You take it; from now on every step feels like walking on thin ice.' },
        },
        {
          id: 'c', label: { zh: '假意应下、转身举报', en: 'Play along, then report it' },
          preview: { zh: '心神−5 · 银两+5 · 嫌疑−1 · 后续不再出现关节事件', en: 'Mind −5 · Silver +5 · Suspicion −1 · no further joint events' },
          quality: 0.8,
          effects: [
            X({ op: 'mindAdd', value: -5 }), X({ op: 'silverAdd', value: 5 }), X({ op: 'suspicionAdd', value: -1 }),
          ],
          result: { zh: '你假意点头，转头把话递到了该去的地方；赏钱不多，那一夜却睡得不安稳。', en: 'You nod along, then pass word to the right place; the reward is small, and that night you do not sleep easy.' },
        },
      ],
      skipLabel: { zh: '跳过（拒绝）', en: 'Skip (refuse)' },
      skipOptionId: 'a', skipEffects: [X({ op: 'mindAdd', value: 4 }), X({ op: 'suspicionAdd', value: -1 })],
      skipPreview: { zh: '心神+4 · 嫌疑−1', en: 'Mind +4 · Suspicion −1' },
      sources: ['njiemuseum-shihua', 'ccdi-wuwu', 'dpm-baiguan'],
      history: H('有据', ['njiemuseum-shihua', 'ccdi-wuwu', 'dpm-baiguan'], '送襻/关节、丁酉/戊午/周福清案有据；不写操作细节、不美化；A/C 都有正反馈。', 'Gift-passing and “joints”, and the Dingyou, Wuwu and Zhou Fuqing cases, are documented; no operational detail and no glamour; both A and C get positive feedback.'),
      intent: { zh: '高风险诱惑；不作最优解；A/C 都有正反馈。', en: 'A high-risk temptation that is never optimal; both refusing and reporting give positive feedback.' },
    },
    {
      id: 'kaoguan-rumor', order: 25, group: 'interlude', fixed: true,
      name: { zh: '主考风闻', en: 'Word About the Examiner' },
      when: 'fixed', weight: 0, skippable: true,
      tags: ['exam', 'interlude'],
      label: '合理推演', labelParts: ['合理推演', '游戏化'],
      trigger: { sessions: [1, 2, 3], time: 'entry', phase: 'before-start', note: '每场开考前固定必发；跳过=不打听。' },
      text: {
        zh: '茶棚里有人压低声音：这一场的主考，听说偏好某一路文章。',
        en: 'In the tea shed someone lowers their voice: this session’s examiner is said to favour a certain manner of writing.',
      },
      options: [
        {
          id: 'a', label: { zh: '花几文打听', en: 'Spend a few coins to ask around' },
          preview: { zh: '银两−3 · 显示本场主考完整规则与反制提示（士绅/官宦免费）', en: 'Silver −3 · full rules and counter hints for this examiner (free for gentry/official)' },
          quality: 0.85,
          effects: [
            X({ op: 'silverAdd', value: -3, costWaivedBy: ['gentry', 'official'], note: '士绅/官宦家世“免费打听”（family kaoguanRumorFree）自动免除这 3 银两' }),
            X({ op: 'examinerIntel', target: 'current', note: '显示本场主考完整规则与反制提示（主考规则本就公开 1 行概要；此处解锁完整反制/权重提示）；不是买题/泄题' }),
          ],
          result: { zh: '几文茶钱换来个准信：主考偏好什么、忌讳什么，你心里有了数。', en: 'A few coins buy a reliable word: what the examiner likes and dislikes—now you know.' },
        },
        {
          id: 'b', label: { zh: '不打听', en: 'Do not ask' },
          preview: { zh: '心神+3 · 主考规则仍公开 1 行概要', en: 'Mind +3 · examiner still shows the one-line summary' },
          quality: 0.8, effects: [X({ op: 'mindAdd', value: 3 })],
          result: { zh: '你端起茶碗没接话；主考规则本就会公开一行，听不听，差别不大。', en: 'You lift your tea and say nothing; the examiner’s rule is public as one line anyway—little lost.' },
        },
        {
          id: 'c', label: { zh: '照自己的路子写', en: 'Write your own way' },
          preview: { zh: '文思+2', en: 'Wensi +2' },
          quality: 0.75, effects: [X({ op: 'wensiAdd', value: 2 })],
          result: { zh: '你付了茶钱起身；风闻是别人的，笔是自己的。', en: 'You pay for the tea and rise; the rumour is theirs, the brush is yours.' },
        },
      ],
      skipLabel: { zh: '跳过（不打听）', en: 'Skip (do not ask)' },
      skipOptionId: 'b', skipEffects: [X({ op: 'mindAdd', value: 3 })],
      skipPreview: { zh: '心神+3', en: 'Mind +3' },
      sources: ['ihp-exam-questions', 'fhac-sanchang', 'njiemuseum-shihua'],
      history: H('合理推演', ['ihp-exam-questions', 'fhac-sanchang', 'njiemuseum-shihua'], '场前风闻/主考偏好；「重经义」有据；游戏化；花钱买“完整反制提示”，不是买题/泄题。', 'Pre-session rumour and examiner preferences; the Classics-first emphasis is documented; paying buys full counter hints, never questions or leaks.'),
      intent: { zh: '降低信息门槛；主考修正每场公开 1 行，花钱买“完整反制提示”。', en: 'Lowers the information barrier: each examiner’s rule is public as one line; coins buy the full counter hints.' },
    },
    {
      id: 'seal-copy-rumor', order: 26, group: 'interlude', fixed: false,
      name: { zh: '誊录风波', en: 'Trouble in the Copy Room' },
      when: 'random', weight: 0.8, skippable: true,
      tags: ['interlude', 'copy'],
      label: '有据', labelParts: ['有据', '游戏化'],
      trigger: { sessions: [1, 2, 3], time: 'night', weight: 0.8, note: '场间/夜；浙江 1.5。' },
      text: {
        zh: '誊录所外吵了起来：书手为抄写先后动了手；有人说，卷子抄错一笔，就白写了。',
        en: 'A quarrel breaks out outside the copy room: scribes have come to blows over copying order; someone says one mis-copied stroke undoes the whole paper.',
      },
      options: [
        {
          id: 'a', label: { zh: '静候', en: 'Wait quietly' },
          preview: { zh: '心神+3', en: 'Mind +3' },
          quality: 0.8, effects: [X({ op: 'mindAdd', value: 3 })],
          result: { zh: '你回寓所坐着；外面的吵闹声渐渐远了，心也静了。', en: 'You go back and sit; the noise outside fades and your mind quiets.' },
        },
        {
          id: 'b', label: { zh: '去誊录所外看看', en: 'Go and look outside the copy room' },
          preview: { zh: '心神+2 · 获得下一条事件/主考的 1 条提示', en: 'Mind +2 · gain 1 hint for the next event/examiner' },
          quality: 0.75,
          effects: [
            X({ op: 'mindAdd', value: 2 }),
            X({ op: 'nextEventHint', approx: true, note: '获得下一条事件/主考的 1 条提示（引擎若未支持，可由 UI 显示下一事件/主考的额外说明；已报 engine-lead）' }),
          ],
          result: { zh: '你远远看了一会儿，听了几句抱怨；至少知道了明天该防着什么。', en: 'You watch from a distance and catch a few complaints; at least you know what to watch for tomorrow.' },
        },
        {
          id: 'c', label: { zh: '找对读生核对', en: 'Ask a collator to check' },
          preview: { zh: '银两−3 · 若本场卷面受损则本次受损惩罚减半', en: 'Silver −3 · if this session’s paper is damaged, penalty halved' },
          quality: 0.85,
          effects: [
            X({ op: 'silverAdd', value: -3 }),
            X({ op: 'damagePenaltyReduce', value: 0.5, approx: true, note: '若本场卷面受损，本次受损惩罚减半（引擎若未支持，按 −10%→−5% 处理）' }),
          ],
          result: { zh: '你托人给对读生递了几文钱；他答应替你留意卷面，有污损先压一压。', en: 'You pass a few coins to a collator; he promises to watch your paper and soften any damage found.' },
        },
      ],
      skipLabel: { zh: '跳过（静候）', en: 'Skip (wait quietly)' },
      skipOptionId: 'a', skipEffects: [X({ op: 'mindAdd', value: 3 })],
      skipPreview: { zh: '心神+3', en: 'Mind +3' },
      sources: ['lin-zexu-rinwu', 'njiemuseum-shihua'],
      history: H('有据', ['lin-zexu-rinwu', 'njiemuseum-shihua'], '1822 八月二十二誊录书手互殴、林则徐亲考誊录、对读有据；不猎奇、不渲染冲突；数值游戏化。', 'The 1822 copyists’ brawl on the 22nd of the eighth month, Lin Zexu’s personal examination of copyists and collation are documented; not sensationalised; numbers are game conventions.'),
      intent: { zh: '把“卷子离手”变成可感的制度环节；不猎奇、不渲染冲突。', en: 'Makes “the paper leaves your hands” a felt institutional step; no sensationalism.' },
    },
    {
      id: 'fever-illness', order: 27, group: 'interlude', fixed: false,
      name: { zh: '旧疾发热', en: 'Fever in the Cell' },
      when: 'random', weight: 1.5, skippable: true,
      tags: ['illness', 'risk', 'night'],
      label: '有据', labelParts: ['有据', '游戏化'],
      trigger: { sessions: [3], time: 'night', weight: 1.5, condition: { bodyBelow: 40 }, note: '场3 夜；若体力 <40；低体力时权重上升；跳过=硬撑。' },
      text: {
        zh: '半夜发起热来，太阳穴一跳一跳；你想起号舍里被扶出去的人。',
        en: 'Fever comes at midnight, temples throbbing; you think of the candidates carried out of the cells.',
      },
      options: [
        {
          id: 'a', label: { zh: '硬撑', en: 'Push through' },
          preview: { zh: '体力−8 · 本卷破卷签+1', en: 'Body −8 · this paper break +1' },
          quality: 0.35,
          effects: [
            X({ op: 'bodyAdd', value: -8 }),
            X({ op: 'sessionBagAdd', bag: 'normal', sign: 'break', value: 1, approx: true, note: '本卷破卷签 +1（近似：本场常规签袋破卷 +1）' }),
            X({ op: 'sessionBagAdd', bag: 'gongbi', sign: 'break', value: 1, approx: true }),
            X({ op: 'sessionBagAdd', bag: 'xingbi', sign: 'break', value: 1, approx: true }),
          ],
          result: { zh: '你咬紧牙关继续写；字在纸上发飘，灯也像隔了一层雾。', en: 'You clench your jaw and write on; the characters float on the page and the lamp seems veiled.' },
        },
        {
          id: 'b', label: { zh: '服药 / 求医', en: 'Take medicine / send for a doctor' },
          preview: { zh: '银两−6 · 体力+12 · 本场心神−2', en: 'Silver −6 · Body +12 · Mind −2 this session' },
          quality: 0.85, effects: [X({ op: 'silverAdd', value: -6 }), X({ op: 'bodyAdd', value: 12 }), X({ op: 'mindAdd', value: -2 })],
          result: { zh: '你托号军请了人，服了药，出了一身汗；天亮时，人总算退了些热。', en: 'You pay the guard to fetch help and take medicine; you sweat it out, and by dawn the fever has eased.' },
        },
        {
          id: 'c', label: { zh: '报告号军、退出本场', en: 'Report to the guard and withdraw' },
          preview: { zh: '本场无卷可交→欠额+1 · 心神−4', en: 'No paper this session → shortfall +1 · Mind −4' },
          quality: 0.6,
          effects: [
            X({ op: 'mindAdd', value: -4 }),
            X({ op: 'forfeitSession', approx: true, note: '报告号军、退出本场：本场无卷可交，欠额 +1（由引擎按欠额规则结算；退出有尊严，不写“懦弱”；已报 engine-lead）' }),
          ],
          result: { zh: '你举手报告，把名字报给了号军；这一场，你不写了。退出不是懦弱，是把命留住。', en: 'You raise your hand and give the guard your name; you will not write this session. Withdrawing is not cowardice—it is keeping your life.' },
        },
      ],
      skipLabel: { zh: '跳过（硬撑）', en: 'Skip (push through)' },
      skipOptionId: 'a', skipEffects: [X({ op: 'bodyAdd', value: -8 }), X({ op: 'sessionBagAdd', bag: 'normal', sign: 'break', value: 1, approx: true }), X({ op: 'sessionBagAdd', bag: 'gongbi', sign: 'break', value: 1, approx: true }), X({ op: 'sessionBagAdd', bag: 'xingbi', sign: 'break', value: 1, approx: true })],
      skipPreview: { zh: '体力−8 · 本卷破卷签+1', en: 'Body −8 · this paper break +1' },
      sources: ['lin-zexu-rinwu', 'njiemuseum-shihua'],
      history: H('有据', ['lin-zexu-rinwu', 'njiemuseum-shihua'], '湿热致病/病者扶出/求医有据；不写“带病坚持=英雄”，不写“退出=懦弱”；不编病名；数值游戏化。', 'Illness from damp heat, candidates carried out and medical help are documented; “pushing on while ill” is not heroic and withdrawing is not cowardice; no disease names invented; numbers are game conventions.'),
      intent: { zh: '身体管理；退出有尊严；不写“带病坚持=英雄”，不写“退出=懦弱”。', en: 'Body management; withdrawal with dignity; neither “pushing on while ill = hero” nor “withdrawal = coward”.' },
    },
    {
      id: 'kechang-an-rumor', order: 28, group: 'interlude', fixed: false,
      name: { zh: '科场案风声', en: 'Whispers of a Scandal' },
      when: 'random', weight: 0.6, skippable: true,
      tags: ['interlude', 'risk'],
      label: '有据', labelParts: ['有据', '游戏化'],
      trigger: { sessions: [2, 3], time: 'entry', weight: 0.6, note: '场2/3 入场前；任意；使用过禁物/嫌疑 ≥2 时 ×2；官宦 1.5。' },
      text: {
        zh: '茶棚里传着科场案的消息：有人被枷号，有人被革职；也有人小声说“风头紧，反而更要做干净”。',
        en: 'In the tea shed people pass on scandal news: someone cangued, someone dismissed; someone murmurs that “with the wind this tight, the safer bet is to play it clean”.',
      },
      options: [
        {
          id: 'a', label: { zh: '安分守己', en: 'Keep your head down' },
          preview: { zh: '心神+2 · 获得“持正”（本场首次查验豁免）', en: 'Mind +2 · gain “upright” (first check this session waived)' },
          quality: 0.9,
          effects: [
            X({ op: 'mindAdd', value: 2 }),
            X({ op: 'protectSearch', limit: { perSession: 1 }, note: '获得“持正”：本场首次查验豁免' }),
          ],
          result: { zh: '你把茶喝完，什么也没接；风头紧，干净最要紧。', en: 'You finish your tea and say nothing; with the wind this tight, clean is best.' },
        },
        {
          id: 'b', label: { zh: '打听门路', en: 'Ask around for a back road' },
          preview: { zh: '银两−2 · 下一条暗摊/禁物事件权重×2 · 嫌疑+1', en: 'Silver −2 · next dark-stall/forbidden event weight ×2 · Suspicion +1' },
          quality: 0.3,
          effects: [
            X({ op: 'silverAdd', value: -2 }), X({ op: 'suspicionAdd', value: 1 }),
            X({ op: 'eventWeightMult', ids: ['tongxiang-note', 'guanjie-temptation'], mult: 2, approx: true, note: '下一条暗摊/禁物事件权重 ×2（近似作用于同乡/关节事件；已报 engine-lead）' }),
          ],
          result: { zh: '你压低声音问了几句；有人朝你挤了挤眼，你却没来由地打了个寒战。', en: 'You ask a few low questions; someone winks at you, and you shiver for no good reason.' },
        },
        {
          id: 'c', label: { zh: '不理会', en: 'Ignore it' },
          preview: { zh: '无效果', en: 'No effect' },
          quality: 0.7, effects: [],
          result: { zh: '你放下茶钱走了；茶棚里的声音，与你无关。', en: 'You leave the tea money and go; the voices in the shed have nothing to do with you.' },
        },
      ],
      skipLabel: { zh: '跳过（不理会）', en: 'Skip (ignore it)' },
      skipOptionId: 'c', skipEffects: [],
      skipPreview: { zh: '无效果', en: 'No effect' },
      sources: ['ccdi-wuwu', 'dpm-baiguan', 'njiemuseum-shihua'],
      history: H('有据', ['ccdi-wuwu', 'dpm-baiguan', 'njiemuseum-shihua'], '丁酉/戊午/周福清案有据；不猎奇行刑；A 给正向回报；B 是诱惑而非推荐。', 'The Dingyou, Wuwu and Zhou Fuqing cases are documented; no sensational execution detail; A is rewarded; B is a temptation, never a recommendation.'),
      intent: { zh: '把“作弊必付代价”的社会氛围讲出来；A 给正向回报；B 是诱惑而非推荐。', en: 'Conveys the social atmosphere in which cheating carries a price; A is rewarded; B tempts but is not recommended.' },
    }
  );

  /* __MORE_EVENTS__ */

  /* --------------------------------------------------------------------------
   * attach + meta + lookups + export
   * ------------------------------------------------------------------------ */
  function indexBy(arr) {
    var m = {};
    for (var i = 0; i < arr.length; i++) if (arr[i] && arr[i].id) m[arr[i].id] = arr[i];
    return m;
  }
  for (var _i = 0; _i < EV.length; _i++) { EV[_i].skip = !!EV[_i].skippable; EV[_i].skipLabel = EV[_i].skipLabel || { zh: '跳过', en: 'Skip' }; }
  D.events = EV;
  D.eventById = indexBy(EV);
  D.eventsMeta = {
    version: '1.0.0',
    counts: {
      total: 28,
      institution: 8,
      cell: 12,
      interlude: 8,
      fixedWhen: EV.filter(function (e) { return e.when === 'fixed'; }).length,
      randomWhen: EV.filter(function (e) { return e.when === 'random'; }).length,
      interludeWhen: EV.filter(function (e) { return e.when === 'interlude'; }).length,
      skippable: EV.filter(function (e) { return e.skippable; }).length,
    },
    fixedIds: EV.filter(function (e) { return e.when === 'fixed'; }).map(function (e) { return e.id; }),
    randomIds: EV.filter(function (e) { return e.when === 'random'; }).map(function (e) { return e.id; }),
    interludeIds: EV.filter(function (e) { return e.when === 'interlude'; }).map(function (e) { return e.id; }),
    triggerRules: {
      fixed: { zh: '固定/制度事件按 trigger 的 session/time/phase 必发；场 1 入场：entrance-search；每场晨：paper-issue；场 3 夜：mid-autumn；交卷前：paper-call；场末：seal-copy；场 2 入场：guanjie-temptation（每局 1 次）；每场开考前：kaoguan-rumor。', en: 'Fixed/institutional events fire by trigger session/time/phase: session 1 entry: entrance-search; every session morning: paper-issue; session 3 night: mid-autumn; before submission: paper-call; session end: seal-copy; session 2 entry: guanjie-temptation (once per run); before each session: kaoguan-rumor.' },
      random: { zh: '随机事件按权重池抽取（不重复）；weight 为基础权重，再乘 profile/family 倍率与环境/事件条件（如浙江场 3 rain-leak/rain-exit 必发、夜凉场 cold-night ×2、嫌疑高 patrol-sit ×1.5、使用禁物/嫌疑≥2 kechang-an-rumor ×2）。', en: 'Random events draw from a weighted pool without repetition; weight is the base, multiplied by profile/family and environment/condition factors (e.g. Zhejiang session 3 forces rain-leak/rain-exit; cold nights double cold-night; high suspicion ×1.5 patrol-sit; forbidden use or suspicion ≥2 doubles kechang-an-rumor).' },
      interlude: { zh: '场间/风险/情感事件在入场前、场间或夜间触发；每局 7–10 个事件；多数可跳过（跳过=默认后果或安全项）。', en: 'Interlude/risk/emotional events fire before entry, between sessions or at night; 7–10 events per run; most are skippable (skip = default consequence or safe option).' },
      noKnowledge: { zh: '本作没有任何知识题/语文题：没有对句、破题、避讳、策问、找错字；事件只做资源/风险/协同取舍。', en: 'No knowledge or language questions exist: no couplet, opening, taboo, policy or error-spotting quiz; events are resource/risk/synergy trade-offs only.' },
      scale: { zh: '事件数值量级：小 2–4 / 中 5–8 / 大 10+；事件不直接给“卷值 +100”这种大数；事件 impact 0.25（tuned）', en: 'Event magnitudes: small 2–4 / medium 5–8 / large 10+; no event hands out a “+100 paper value” windfall; tuned event impact 0.25.' },
      femaleNote: { zh: '玩家固定为男性考生；女性只以母亲/妻子/姐妹出现在家书、银簪、盘费、朱卷“某氏”中；无女考生、无女状元、无女扮男装。', en: 'The player is always a male candidate; women appear only as mother, wife or sister in letters, the hairpin, travel money and the vermilion-copy “a certain lady”; no female candidates, no female zhuangyuan, no cross-dressing plot.' },
      cheatingNote: { zh: '禁物事件（同乡字条/关节与襻/科场案风声）明示高风险陷阱，不写操作细节、不美化、不给出“作弊=最优”的路径；拒绝/举报/守规均有正反馈。', en: 'Forbidden-item events (note, joint, scandal whispers) are explicitly high-risk traps; no operational detail, no glamour, no “cheating is optimal” path; refusing, reporting and keeping clean all get positive feedback.' },
    },
    tagsUsed: EV.reduce(function (acc, e) { (e.tags || []).forEach(function (t) { if (acc.indexOf(t) < 0) acc.push(t); }); return acc; }, []),
  };
  if (typeof window !== 'undefined') window.KJ3Events = EV;
});
