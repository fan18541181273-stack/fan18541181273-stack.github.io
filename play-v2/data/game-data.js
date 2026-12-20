/* ============================================================================
 * 《科举模拟 / KEJU SIMULATOR》— engine fallback content (GDD §13.2 shape)
 * Owner: game-engineer. Online source of truth: data/content.js (game-writer).
 * This file keeps the game fully playable if content.js is missing or partial.
 * All user-visible strings are {zh,en}. No HTML. Facts labelled; numbers are
 * game conventions (see rules / sources). Classic script: sets window.KJFallbackContent.
 * ========================================================================== */
(function () {
  'use strict';
  var C = {};

  C.version = '1.0.0-fallback';

  C.meta = {
    title: { zh: '科举模拟', en: 'KEJU SIMULATOR' },
    seal: '考',
    tagline: { zh: '一千人入场，一张榜定终身', en: 'One thousand candidates. One list.' },
    thesis: { zh: '它许诺人人可考，却注定绝大多数人落榜。', en: 'It promised everyone a chance—and consigned most to the outside of the list.' },
    subtitle: { zh: '用九天六夜，把一张卷子写进一千个人的命运里', en: 'Nine days, six nights, one paper—inside the fate of a thousand candidates.' },
    credit: { zh: 'Curated by Evan', en: 'Curated by Evan' },
    disclaimer: {
      zh: '本作是历史情境游戏，不是历史模拟或预测；数值、事件、判定与结局为游戏化设定。0.94% 为历史参照（道光浙江乡试，按约一万人估算），非全国平均、非个人概率，也不用于判定中举。',
      en: 'A historical-setting game, not a simulation or a forecast: numbers, events, checks and endings are game conventions. 0.94% is historical context only (Zhejiang under Daoguang, on an assumed 10,000 candidates)—not a national average, not your odds, and not how you pass.'
    },
    deepRead: { zh: '深读 · 金榜六章', en: 'Deep read · Six chapters' },
    howto: { zh: '怎么玩', en: 'How to play' }
  };

  /* ---------------------------------------------------------------- profiles */
  C.profiles = [
    {
      id: 'qing-daoguang-zhejiang',
      name: { zh: '清道光 · 浙江', en: 'Qing, Daoguang era · Zhejiang' },
      short: { zh: '浙江', en: 'Zhejiang' },
      era: { zh: '清 · 道光年间（1821–1850）', en: 'Qing · Daoguang reign (1821–1850)' },
      refRate: 0.0094,
      refLabel: { zh: '约 0.94%（按约一万人估算）', en: 'c. 0.94% (on an assumed 10,000 candidates)' },
      refNote: { zh: '伍跃 2016；估算，非实际应试统计', en: 'Wu Yue 2016; an estimate, not a count of actual candidates' },
      refSources: ['wu2016'],
      dotsPass: 9,
      dotsLabel: { zh: '1,000 人里约 9 人中举（示意）', en: 'about 9 of 1,000 pass (illustrative)' },
      lines: { juren: 730, huishi: 760, yijia: 810, zhuangyuan: 835 },
      eventWeights: { mosquito: 2, 'rain-damp': 2, drum: 1.5, 'neighbor-fast': 1.5, 'rain-leak': 2, 'paper-wet': 1.5 },
      huishiSet: 'qing',
      dianshiSet: 'qing',
      sources: ['wu2016', 'dianshi-rank'],
      focal: ['zhejiang'],
      mapNote: { zh: '浙江一省，十一道府；省城杭州，贡院在此。历史政区为示意重构，非精确测绘。', en: 'Zhejiang, eleven prefectures; the provincial capital Hangzhou held the examination hall. Historical boundaries are schematic.' },
      intro: {
        zh: '道光年间，浙江乡试约一万人入场，解额 94 名。你从十一府中的某一府启程，赴杭州应考。',
        en: 'Under Daoguang, roughly ten thousand candidates sat the Zhejiang provincial examination for 94 places. You set out from one of eleven prefectures for Hangzhou.'
      },
      provinces: [
        { id: 'hangzhou', name: { zh: '杭州府', en: 'Hangzhou' }, fee: 2, style: { zh: '经义', en: 'Classics' }, lore: { zh: '省城所在，贡院在此；文风盛，竞争亦盛。', en: 'Seat of the provincial capital and the examination hall; strong style, strong competition.' }, province: 'zhejiang' },
        { id: 'jiaxing', name: { zh: '嘉兴府', en: 'Jiaxing' }, fee: 2, style: { zh: '经义', en: 'Classics' }, lore: { zh: '浙北水乡，舟行半日可至省城。', en: 'Water country north of the bay; half a day by boat to the capital.' }, province: 'zhejiang' },
        { id: 'huzhou', name: { zh: '湖州府', en: 'Huzhou' }, fee: 2, style: { zh: '诗赋', en: 'Poetry' }, lore: { zh: '太湖南岸，笔札与刻书之地。', en: 'South shore of Lake Tai; a land of brushes and printing.' }, province: 'zhejiang' },
        { id: 'ningbo', name: { zh: '宁波府', en: 'Ningbo' }, fee: 4, style: { zh: '策论', en: 'Policy' }, lore: { zh: '海舶通商，士人留心时务。', en: 'A port of sea trade; scholars mind practical affairs.' }, province: 'zhejiang' },
        { id: 'shaoxing', name: { zh: '绍兴府', en: 'Shaoxing' }, fee: 3, style: { zh: '经义', en: 'Classics' }, lore: { zh: '师爷与讼师之乡，熟于律例文牍。', en: 'Home of clerks and legal secretaries; fluent in statutes and documents.' }, province: 'zhejiang' },
        { id: 'taizhou', name: { zh: '台州府', en: 'Taizhou' }, fee: 5, style: { zh: '经义', en: 'Classics' }, lore: { zh: '山海之间，路远而士风朴厚。', en: 'Between mountains and sea; a long road and a steady scholarly temper.' }, province: 'zhejiang' },
        { id: 'jinhua', name: { zh: '金华府', en: 'Jinhua' }, fee: 4, style: { zh: '经义', en: 'Classics' }, lore: { zh: '婺学故地，重经义与师承。', en: 'Old ground of the Wu school; classics and teachers matter.' }, province: 'zhejiang' },
        { id: 'quzhou', name: { zh: '衢州府', en: 'Quzhou' }, fee: 5, style: { zh: '经义', en: 'Classics' }, lore: { zh: '浙西门户，通赣皖驿路。', en: 'The western gate of Zhejiang, on the post road to Jiangxi and Anhui.' }, province: 'zhejiang' },
        { id: 'yanzhou', name: { zh: '严州府', en: 'Yanzhou' }, fee: 3, style: { zh: '诗赋', en: 'Poetry' }, lore: { zh: '富春江上，山水清远。', en: 'On the Fuchun River; clear hills and distant water.' }, province: 'zhejiang' },
        { id: 'wenzhou', name: { zh: '温州府', en: 'Wenzhou' }, fee: 6, style: { zh: '策论', en: 'Policy' }, lore: { zh: '浙南滨海，商贾与文士并兴。', en: 'On the southern coast; merchants and scholars rise together.' }, province: 'zhejiang' },
        { id: 'chuzhou', name: { zh: '处州府', en: 'Chuzhou' }, fee: 6, style: { zh: '经义', en: 'Classics' }, lore: { zh: '括苍山中，路最远，行囊最轻。', en: 'In the Kuocang hills; the longest road and the lightest purse.' }, province: 'zhejiang' }
      ],
      exams: [
        { session: 1, potiId: 'zj-s1', tabooId: 'taboo-r1' },
        { session: 2, potiId: 'zj-s2', tabooId: 'taboo-r2' },
        { session: 3, potiId: 'zj-s3', tabooId: 'taboo-r3' }
      ]
    },
    {
      id: 'qing-qianlong-shandong',
      name: { zh: '清乾隆二十四年 · 山东', en: 'Qing, 1759 · Shandong' },
      short: { zh: '山东', en: 'Shandong' },
      era: { zh: '清 · 乾隆二十四年（1759）', en: 'Qing · 1759' },
      refRate: 0.0144,
      refLabel: { zh: '约 1.4%（4,800 人应考，取 69 人）', en: 'c. 1.4% (4,800 candidates, 69 passes)' },
      refNote: { zh: '伍跃 2016 所列案例；单省单年，不是全国平均', en: 'Case reported by Wu Yue 2016; one province, one year—not a national average' },
      refSources: ['wu2016'],
      dotsPass: 14,
      dotsLabel: { zh: '1,000 人里约 14 人中举（示意）', en: 'about 14 of 1,000 pass (illustrative)' },
      lines: { juren: 690, huishi: 760, yijia: 810, zhuangyuan: 835 },
      eventWeights: { heat: 2, 'food-bad': 2, chill: 1.5, 'drunk-neighbor': 1.5 },
      huishiSet: 'qing',
      dianshiSet: 'qing',
      sources: ['wu2016', 'dianshi-rank'],
      focal: ['shandong'],
      mapNote: { zh: '山东一省，八府；省城济南。乾隆二十四年乡试：4,800 人应考，取 69 人。', en: 'Shandong, eight prefectures; capital Jinan. In 1759, 4,800 candidates sat and 69 passed.' },
      intro: {
        zh: '乾隆二十四年，山东乡试 4,800 人应考，取 69 人。你从八府中的某一府启程，赴济南应考。',
        en: 'In 1759, 4,800 candidates sat the Shandong provincial examination; 69 passed. You set out from one of eight prefectures for Jinan.'
      },
      provinces: [
        { id: 'jinan', name: { zh: '济南府', en: 'Jinan' }, fee: 2, style: { zh: '经义', en: 'Classics' }, lore: { zh: '省城所在，贡院在此。', en: 'Provincial capital and seat of the examination hall.' }, province: 'shandong' },
        { id: 'yanzhou', name: { zh: '兖州府', en: 'Yanzhou' }, fee: 3, style: { zh: '经义', en: 'Classics' }, lore: { zh: '孔孟故里，经学传统深厚。', en: 'Home of Confucius and Mencius; a deep classical tradition.' }, province: 'shandong' },
        { id: 'dongchang', name: { zh: '东昌府', en: 'Dongchang' }, fee: 3, style: { zh: '诗赋', en: 'Poetry' }, lore: { zh: '运河沿岸，商旅辐辏。', en: 'On the Grand Canal; merchants and travellers gather.' }, province: 'shandong' },
        { id: 'qingzhou', name: { zh: '青州府', en: 'Qingzhou' }, fee: 4, style: { zh: '经义', en: 'Classics' }, lore: { zh: '古九州之一，士风质朴。', en: 'One of the ancient provinces; plain and steady scholarly manners.' }, province: 'shandong' },
        { id: 'dengzhou', name: { zh: '登州府', en: 'Dengzhou' }, fee: 6, style: { zh: '策论', en: 'Policy' }, lore: { zh: '胶东半岛，海防与海运要地。', en: 'On the Jiaodong peninsula; coastal defence and sea transport.' }, province: 'shandong' },
        { id: 'laizhou', name: { zh: '莱州府', en: 'Laizhou' }, fee: 5, style: { zh: '策论', en: 'Policy' }, lore: { zh: '滨海盐场，民风坚忍。', en: 'Coastal salt grounds; a hardy people.' }, province: 'shandong' },
        { id: 'yizhou', name: { zh: '沂州府', en: 'Yizhou' }, fee: 4, style: { zh: '经义', en: 'Classics' }, lore: { zh: '沂蒙山区，路远而寒。', en: 'In the Yimeng hills; a long road and cold nights.' }, province: 'shandong' },
        { id: 'caozhou', name: { zh: '曹州府', en: 'Caozhou' }, fee: 5, style: { zh: '经义', en: 'Classics' }, lore: { zh: '鲁西南平原，河道屡决。', en: 'The southwestern plain; rivers that repeatedly break their banks.' }, province: 'shandong' }
      ],
      exams: [
        { session: 1, potiId: 'generic-s1', tabooId: 'taboo-r1' },
        { session: 2, potiId: 'generic-s2', tabooId: 'taboo-r2' },
        { session: 3, potiId: 'generic-s3', tabooId: 'taboo-r3' }
      ]
    },
    {
      id: 'qing-qianlong-jiangnan',
      name: { zh: '清乾隆三年 · 江南', en: 'Qing, 1738 · Jiangnan' },
      short: { zh: '江南', en: 'Jiangnan' },
      era: { zh: '清 · 乾隆三年（1738）', en: 'Qing · 1738' },
      refRate: 0.0074,
      refLabel: { zh: '约 0.7%（17,000 人应考，取 126 人）', en: 'c. 0.7% (17,000 candidates, 126 passes)' },
      refNote: { zh: '伍跃 2016 所列案例；苏皖合闱，单考区单年', en: 'Case reported by Wu Yue 2016; Jiangsu–Anhui joint examination, one region, one year' },
      refSources: ['wu2016'],
      dotsPass: 7,
      dotsLabel: { zh: '1,000 人里约 7 人中举（示意）', en: 'about 7 of 1,000 pass (illustrative)' },
      lines: { juren: 745, huishi: 760, yijia: 810, zhuangyuan: 835 },
      eventWeights: { 'neighbor-fast': 2, rumor: 1.5, 'examiner-taste': 1.5, mosquito: 2, 'rain-damp': 1.5, 'paper-wet': 1.5 },
      huishiSet: 'qing',
      dianshiSet: 'qing',
      sources: ['wu2016', 'dianshi-rank'],
      focal: ['jiangsu', 'anhui'],
      mapNote: { zh: '江南（苏皖合闱）：江苏、安徽士子同赴江宁（南京）乡试。乾隆三年 17,000 人应考，取 126 人。', en: 'Jiangnan (Jiangsu–Anhui joint examination): candidates from both provinces sat at Jiangning (Nanjing). In 1738, 17,000 sat for 126 places.' },
      intro: {
        zh: '乾隆三年，江南乡试 17,000 人应考，取 126 人。你从苏皖八府中的某一府启程，赴江宁应考。',
        en: 'In 1738, 17,000 candidates sat the Jiangnan provincial examination for 126 places. You set out from one of eight prefectures for Jiangning.'
      },
      provinces: [
        { id: 'jiangning', name: { zh: '江宁府', en: 'Jiangning' }, fee: 2, style: { zh: '经义', en: 'Classics' }, lore: { zh: '省城所在，江南贡院在此。', en: 'Seat of the provincial capital and the Jiangnan examination hall.' }, province: 'jiangsu' },
        { id: 'suzhou', name: { zh: '苏州府', en: 'Suzhou' }, fee: 3, style: { zh: '诗赋', en: 'Poetry' }, lore: { zh: '文风最盛，才子辈出。', en: 'The strongest literary style; talents in abundance.' }, province: 'jiangsu' },
        { id: 'songjiang', name: { zh: '松江府', en: 'Songjiang' }, fee: 3, style: { zh: '经义', en: 'Classics' }, lore: { zh: '棉布与书画并盛。', en: 'Cotton cloth and painting flourish together.' }, province: 'jiangsu' },
        { id: 'changzhou', name: { zh: '常州府', en: 'Changzhou' }, fee: 3, style: { zh: '经义', en: 'Classics' }, lore: { zh: '学派林立，经学尤盛。', en: 'Schools abound; classical studies especially strong.' }, province: 'jiangsu' },
        { id: 'zhenjiang', name: { zh: '镇江府', en: 'Zhenjiang' }, fee: 2, style: { zh: '策论', en: 'Policy' }, lore: { zh: '大江之滨，漕运咽喉。', en: 'On the great river; the throat of grain transport.' }, province: 'jiangsu' },
        { id: 'yangzhou', name: { zh: '扬州府', en: 'Yangzhou' }, fee: 3, style: { zh: '诗赋', en: 'Poetry' }, lore: { zh: '盐商云集，园林与诗社相望。', en: 'Salt merchants gather; gardens and poetry societies face one another.' }, province: 'jiangsu' },
        { id: 'anqing', name: { zh: '安庆府', en: 'Anqing' }, fee: 5, style: { zh: '经义', en: 'Classics' }, lore: { zh: '皖西南，江行数日方至。', en: 'Southwestern Anhui; days downriver to the hall.' }, province: 'anhui' },
        { id: 'huizhou', name: { zh: '徽州府', en: 'Huizhou' }, fee: 6, style: { zh: '经义', en: 'Classics' }, lore: { zh: '商贾与书院并盛，山路崎岖。', en: 'Merchants and academies flourish; the mountain roads are rough.' }, province: 'anhui' }
      ],
      exams: [
        { session: 1, potiId: 'generic-s1', tabooId: 'taboo-r1' },
        { session: 2, potiId: 'generic-s2', tabooId: 'taboo-r2' },
        { session: 3, potiId: 'generic-s3', tabooId: 'taboo-r3' }
      ]
    },
    {
      id: 'ming-wanli',
      name: { zh: '明万历 · 全国平均', en: 'Ming, Wanli era · national average' },
      short: { zh: '明万历', en: 'Ming Wanli' },
      era: { zh: '明 · 万历年间（1573–1620）', en: 'Ming · Wanli reign (1573–1620)' },
      refRate: 0.035,
      refLabel: { zh: '约 3.1%–3.95%（乡试实际平均区间）', en: 'c. 3.1%–3.95% (actual provincial average range)' },
      refNote: { zh: '郭培贵 2006；时段实际平均，不是万历某一科；1,000 点中举数示意取 35（区间约 31–40）', en: 'Guo Peigui 2006; period averages, not one Wanli sitting; the 1,000-dot pass count is illustrative (35; range c. 31–40)' },
      refSources: ['guo2006'],
      dotsPass: 35,
      dotsLabel: { zh: '1,000 人里约 35 人中举（示意取中；约 31–40）', en: 'about 35 of 1,000 pass (illustrative; c. 31–40)' },
      lines: { juren: 660, huishi: 730, yijia: 800, zhuangyuan: 825 },
      eventWeights: { 'drunk-neighbor': 2, 'ghost-noise': 2, 'patrol-sit': 1.5, 'neighbor-fast': 1.5, heat: 1.5, rumor: 1.5, 'examiner-taste': 1.5 },
      huishiSet: 'ming',
      dianshiSet: 'ming',
      sources: ['guo2006', 'dianshi-rank'],
      focal: ['beizhili', 'nanzhili', 'shandong', 'shanxi', 'henan', 'shaanxi', 'zhejiang', 'jiangxi', 'huguang', 'sichuan', 'fujian', 'guangdong', 'guangxi', 'yunnan', 'guizhou'],
      mapNote: { zh: '两京十三省（示意）。会试分南/北/中卷：1439 年首定南 55 / 北 35 / 中 10，1550 年后稳定严格；乡试解额分省。', en: 'Two capitals and thirteen provinces (schematic). Metropolitan quotas: south 55 / north 35 / central 10 from 1439, strict after 1550.' },
      intro: {
        zh: '明万历年间，乡试实际平均录取约 3.1%–3.95%；会试洪武至万历中平均约 8.6%；殿试不黜落、只排名。你从两京十三省之一启程赴乡试。',
        en: 'Under Wanli, actual provincial averages ran about 3.1%–3.95%; the metropolitan examination averaged about 8.6% (Hongwu–mid-Wanli); the palace examination ranked without eliminating. You set out from one of the two capitals and thirteen provinces.'
      },
      provinces: [
        { id: 'nanzhili', name: { zh: '南直隶', en: 'Southern Zhili' }, fee: 3, style: { zh: '经义', en: 'Classics' }, roll: { zh: '南卷', en: 'South quota' }, lore: { zh: '江南文风最盛；会试南卷。', en: 'The strongest literary region; south quota at the metropolitan exam.' }, province: 'jiangsu' },
        { id: 'zhejiang', name: { zh: '浙江', en: 'Zhejiang' }, fee: 4, style: { zh: '经义', en: 'Classics' }, roll: { zh: '南卷', en: 'South quota' }, lore: { zh: '文风盛，解额有定；会试南卷。', en: 'Strong style and fixed provincial quota; south quota at the metropolitan exam.' }, province: 'zhejiang' },
        { id: 'jiangxi', name: { zh: '江西', en: 'Jiangxi' }, fee: 4, style: { zh: '经义', en: 'Classics' }, roll: { zh: '南卷', en: 'South quota' }, lore: { zh: '书院林立，科举大省；会试南卷。', en: 'Academies everywhere; a great examination province; south quota.' }, province: 'jiangxi' },
        { id: 'fujian', name: { zh: '福建', en: 'Fujian' }, fee: 5, style: { zh: '经义', en: 'Classics' }, roll: { zh: '南卷', en: 'South quota' }, lore: { zh: '滨海多山，科举颇盛；会试南卷。', en: 'Coastal and mountainous; a strong examination record; south quota.' }, province: 'fujian' },
        { id: 'huguang', name: { zh: '湖广', en: 'Huguang' }, fee: 4, style: { zh: '策论', en: 'Policy' }, roll: { zh: '南卷', en: 'South quota' }, lore: { zh: '楚地广阔，南北要冲；会试南卷。', en: 'Vast Chu country, a north–south crossroads; south quota.' }, province: 'hubei' },
        { id: 'guangdong', name: { zh: '广东', en: 'Guangdong' }, fee: 6, style: { zh: '策论', en: 'Policy' }, roll: { zh: '南卷', en: 'South quota' }, lore: { zh: '岭南滨海，路远；会试南卷。', en: 'The far southern coast; a long road; south quota.' }, province: 'guangdong' },
        { id: 'shandong', name: { zh: '山东', en: 'Shandong' }, fee: 4, style: { zh: '经义', en: 'Classics' }, roll: { zh: '北卷', en: 'North quota' }, lore: { zh: '孔孟故里，经学深厚；会试北卷。', en: 'Home of Confucius and Mencius; north quota.' }, province: 'shandong' },
        { id: 'shanxi', name: { zh: '山西', en: 'Shanxi' }, fee: 4, style: { zh: '经义', en: 'Classics' }, roll: { zh: '北卷', en: 'North quota' }, lore: { zh: '晋商与书院并盛；会试北卷。', en: 'Shanxi merchants and academies; north quota.' }, province: 'shanxi' },
        { id: 'henan', name: { zh: '河南', en: 'Henan' }, fee: 4, style: { zh: '经义', en: 'Classics' }, roll: { zh: '北卷', en: 'North quota' }, lore: { zh: '中原腹地，人口稠密；会试北卷。', en: 'The central plains, densely peopled; north quota.' }, province: 'henan' },
        { id: 'shaanxi', name: { zh: '陕西', en: 'Shaanxi' }, fee: 5, style: { zh: '策论', en: 'Policy' }, roll: { zh: '北卷', en: 'North quota' }, lore: { zh: '关中形胜，边事时闻；会试北卷。', en: 'The Guanzhong heartland, with frontier news; north quota.' }, province: 'shaanxi' },
        { id: 'beizhili', name: { zh: '北直隶', en: 'Northern Zhili' }, fee: 4, style: { zh: '经义', en: 'Classics' }, roll: { zh: '北卷', en: 'North quota' }, lore: { zh: '京师所在，科场最近；会试北卷。', en: 'Seat of the capital, closest to the halls; north quota.' }, province: 'zhili' },
        { id: 'sichuan', name: { zh: '四川', en: 'Sichuan' }, fee: 6, style: { zh: '策论', en: 'Policy' }, roll: { zh: '中卷', en: 'Central quota' }, lore: { zh: '蜀道艰难；会试中卷。', en: 'The hard road into Shu; central quota.' }, province: 'sichuan' },
        { id: 'guangxi', name: { zh: '广西', en: 'Guangxi' }, fee: 6, style: { zh: '经义', en: 'Classics' }, roll: { zh: '中卷', en: 'Central quota' }, lore: { zh: '岭西南疆；会试中卷。', en: 'The south-western frontier; central quota.' }, province: 'guangxi' },
        { id: 'yunnan', name: { zh: '云南', en: 'Yunnan' }, fee: 6, style: { zh: '策论', en: 'Policy' }, roll: { zh: '中卷', en: 'Central quota' }, lore: { zh: '西南万里；会试中卷。', en: 'Ten thousand li to the south-west; central quota.' }, province: 'yunnan' },
        { id: 'guizhou', name: { zh: '贵州', en: 'Guizhou' }, fee: 6, style: { zh: '经义', en: 'Classics' }, roll: { zh: '中卷', en: 'Central quota' }, lore: { zh: '黔中山高路远；会试中卷。', en: 'High mountains and long roads; central quota.' }, province: 'guizhou' }
      ],
      exams: [
        { session: 1, potiId: 'generic-s1', tabooId: 'taboo-r1' },
        { session: 2, potiId: 'generic-s2', tabooId: 'taboo-r2' },
        { session: 3, potiId: 'generic-s3', tabooId: 'taboo-r3' }
      ]
    }
  ];

  /* ---------------------------------------------------------------- families */
  C.families = [
    {
      id: 'commoner', name: { zh: '平民 / 寒素', en: 'Commoner household' }, desc: { zh: '父祖无功名', en: 'No degree or office in the previous three generations' },
      facets: { zh: '银两 少 · 书籍 少 · 退路 少（示意）', en: 'resources low · books low · fallbacks low (illustrative)' },
      perk: { zh: '体力 +0 · 无道具 · 师友提示 0', en: 'No items; no family hints' },
      retreat: { zh: '落第之后，多半归乡教书、耕读，或再等三年。', en: 'After failure: teaching in the village, farming and reading—or waiting three years to sit again.' },
      start: { silver: 6, body: 76, mind: 76, hints: 0, oilPaper: 0, spareCandle: 0 },
      note: { zh: '平均而言，书籍、良师、门路与退路都更少——这些不会被计入录取率，却决定你能否走到考场。', en: 'On average, fewer books, teachers, connections and fallbacks—none of it counted in a pass rate, all of it shaping whether you reach the hall.' }
    },
    {
      id: 'gentry', name: { zh: '士绅 / 书香', en: 'Gentry / lettered household' }, desc: { zh: '父祖有功名，或为塾师、生员', en: 'A degree in the family, or a teacher or licentiate among father or grandfather' },
      facets: { zh: '银两 中 · 书籍 中 · 退路 中（示意）', en: 'resources mid · books mid · fallbacks mid (illustrative)' },
      perk: { zh: '油纸 ×1 · 师友提示 1', en: '1 oiled paper; 1 family hint' },
      retreat: { zh: '落第之后，可做塾师、幕友，或再考。', en: 'After failure: a village school, a secretary’s post—or another attempt.' },
      start: { silver: 11, body: 78, mind: 78, hints: 1, oilPaper: 1, spareCandle: 0 },
      note: { zh: '平均而言，家中更可能有经书、师友与应试经验——这些不进录取率，却影响你走多远。', en: 'On average, more classics, teachers and exam experience at home—not in any pass rate, yet shaping how far you go.' }
    },
    {
      id: 'official', name: { zh: '官宦', en: 'Official household' }, desc: { zh: '父祖任官', en: 'Father or grandfather held office' },
      facets: { zh: '银两 多 · 信息 多 · 退路 多（示意）', en: 'resources high · information high · fallbacks high (illustrative)' },
      perk: { zh: '油纸 ×1 · 备烛 ×1 · 师友提示 2', en: '1 oiled paper; 1 spare candle; 2 family hints' },
      retreat: { zh: '落第之后，门路较多：入幕、捐监、再考，或由家族另作安排。', en: 'After failure: more doors—a staff post, purchase of a student status, another attempt, or a family arrangement.' },
      start: { silver: 18, body: 80, mind: 82, hints: 2, oilPaper: 1, spareCandle: 1 },
      note: { zh: '平均而言，更早接触经典与考场规则，也更有退路——这些不进录取率，却影响你如何面对落榜。', en: 'On average, earlier access to the classics and exam protocol, and more fallbacks—not in any pass rate, yet shaping how you face failure.' }
    }
  ];
  C.familyFrame = { zh: '家世不改变已刊录取率与中举线；它改变的是你带进考场的资源、信息与退路。', en: 'Family background changes neither the published rates nor the pass line; it changes what you carry into the hall.' };
  C.familyWeights = { commoner: 0.55, gentry: 0.33, official: 0.12 };

  /* ---------------------------------------------------------------- gates */
  C.gates = {
    intro: {
      zh: '入场之前，还有两道门：童试与科考。史料没有给童试留下全国统一的录取率；科考只有明代有约 10% 的参照。两关都按“游戏化判定”呈现。',
      en: 'Before the provincial hall stand two gates: the entry examination and the qualifying test. No national pass rate survives for the entry gate; only the Ming qualifying test has a figure, about 10%. Both are presented as game checks.'
    },
    duiju: [
      {
        id: 'duiju-1', profiles: ['*'],
        stem: { zh: '青砖听夜雨', en: 'Grey bricks listen to the night rain' },
        note: { zh: '对句重词性、结构、平仄与意境。请选出对得最工稳的一句下联。', en: 'Couplets pair word class, structure, tone and mood. Pick the best-matched second line.' },
        options: [
          { id: 'a', text: { zh: '白纸写秋风', en: 'White paper writes the autumn wind' }, grade: 'excellent', comment: { zh: '工对：青/白（颜色）、砖/纸（器物）、听/写（动词）、夜/秋（时令）、雨/风（天象），结构、词性、意境都相称。', en: 'Excellent: colour, object, verb, season and weather all pair; a well-matched line in every position.' } },
          { id: 'b', text: { zh: '红烛照春山', en: 'Red candles light the spring hills' }, grade: 'good', comment: { zh: '宽对：红/青、烛/砖、照/听、春/夜、山/雨大体可对，惟意境一暖一冷，稍隔。', en: 'Acceptable: most positions pair, but the warm candlelight and cold spring hills sit a little apart.' } },
          { id: 'c', text: { zh: '夜雨打青砖', en: 'Night rain beats on grey bricks' }, grade: 'bad', comment: { zh: '失对：用题面回敬上联，词序颠倒、意思重复，不成对。', en: 'Failed: it turns the first line back on itself, reversing the order and repeating its sense.' } },
          { id: 'd', text: { zh: '听雨到天明', en: 'Listening to rain until dawn' }, grade: 'bad', comment: { zh: '失对：结构是 1-1-3，与上联 2-1-2 不齐，且重复了“听”字。', en: 'Failed: the structure 1-1-3 does not match 2-1-2, and it repeats the word “listen.”' } }
        ],
        explain: { zh: '对句没有唯一答案；这里选的是词性、结构、意境都更相称的一句。', en: 'A couplet has no single answer; here we choose the line that best matches word class, structure and mood.' },
        basis: { kind: 'game', refs: [], note: { zh: '游戏化拟联；用于演示属对规则，不冒充古人原句。', en: 'A game-composed couplet demonstrating parallelism; not presented as a historical line.' } }
      }
    ]
  };

  /* ---------------------------------------------------------------- actions (names/desc only; numbers are engine-owned per GDD §5.3) */
  C.actions = {
    day: [
      { id: 'write', name: { zh: '写卷', en: 'Write the paper' }, desc: { zh: '伏案行文，把这一场写下去', en: 'Bend to the desk and write this session.' } },
      { id: 'think', name: { zh: '构思', en: 'Study & plan' }, desc: { zh: '理清题旨与章法，攒一点腹稿', en: 'Work out the theme and structure; store an idea.' } },
      { id: 'rest', name: { zh: '歇息', en: 'Rest' }, desc: { zh: '靠墙闭目，养一养力气', en: 'Lean on the wall and close your eyes.' } },
      { id: 'eat', name: { zh: '饮食', en: 'Eat' }, desc: { zh: '花二两银子换一顿热饭；银两不足只能吃冷食', en: 'Two taels for a hot meal; with no silver, cold rations.' } },
      { id: 'doctor', name: { zh: '求医', en: 'Call a doctor' }, desc: { zh: '花三两银子抓药；病了能清病，没病也能养一养', en: 'Three taels for medicine: clears sickness, or restores a little strength.' } },
      { id: 'social', name: { zh: '社交', en: 'Sound out the hall' }, desc: { zh: '与邻号、号军攀谈，换一条有用的消息', en: 'Talk with neighbours and guards; bring back a useful message.' } }
    ],
    night: [
      { id: 'sleep', name: { zh: '安睡', en: 'Sleep' }, desc: { zh: '和衣卧在木板上，养回体力与心神', en: 'Lie down on the boards and recover body and mind.' } },
      { id: 'write', name: { zh: '熬夜写卷', en: 'Burn the candle' }, desc: { zh: '借烛光再写一段；损耗比白天更大', en: 'Write on by candlelight; it costs more than daylight.' } },
      { id: 'quiet', name: { zh: '静坐', en: 'Sit quietly' }, desc: { zh: '听雨、听更鼓，把心收回来，想一点文章', en: 'Listen to the rain and the drum; settle the mind and think.' } }
    ]
  };

  /* ---------------------------------------------------------------- poti (I2) */
  C.poti = [
    {
      id: 'kekao', profiles: ['*'], session: 0, kind: 'poti',
      prompt: { zh: '君子喻于义，小人喻于利。', en: 'The gentleman understands what is right; the small man understands what is profitable.' },
      note: { zh: '题出《论语·里仁》。“喻”字是题眼：宜从“义/利”对举处落笔，点破而不直露。', en: 'From the Analects (Li Ren). The pivot is 喻, “to understand”: open from the pairing of right and profit, hinting rather than spelling out.' },
      blocks: [
        { id: 'a', text: { zh: '君子所喻，惟义而已', en: 'What the gentleman understands is rightness alone' }, tier: 'best' },
        { id: 'b', text: { zh: '义利之辨，即君子小人之分', en: 'The test of right and profit divides gentleman from small man' }, tier: 'ok' },
        { id: 'c', text: { zh: '圣人以义利分君子小人', en: 'The Sage divides gentleman and small man by right and profit' }, tier: 'best' },
        { id: 'd', text: { zh: '君子小人之别，在其所好', en: 'Gentleman and small man differ in what they like' }, tier: 'bad', why: '泛泛而论“所好”，漏掉“义/利”与“喻”字。' },
        { id: 'e', text: { zh: '人皆趋利，圣人特为君子讳', en: 'All men seek profit; the Sage merely excuses the gentleman' }, tier: 'bad', why: '曲解题旨，与圣人语气相悖。' },
        { id: 'f', text: { zh: '喻义则君子，喻利则小人', en: 'Understand rightness and you are a gentleman; understand profit and you are a small man' }, tier: 'ok' }
      ],
      feedback: {
        upper: { zh: '破得含蓄：以“喻”字为眼，从“义/利”对举处点破，不直解题面。上等。', en: 'A subtle opening: it takes 喻 as the pivot and opens from the pairing of right and profit without spelling out the prompt. Upper grade.' },
        middle: { zh: '意思不错，但偏于直解或复述题面，余味稍薄。中等。', en: 'The sense is right, but it states or repeats the prompt too directly; the opening has little reserve. Middle grade.' },
        lower: { zh: '离题或犯题面：既未抓住“喻”字，也未落到“义/利”对举。下等。', en: 'Off the theme: it misses both 喻 and the pairing of right and profit. Lower grade.' }
      },
      evidence: { kind: 'game', refs: [], note: { zh: '题出《论语·里仁》；句块、等第与朱批为游戏化评分，非真实考官评语。', en: 'Prompt from the Analects (Li Ren); the blocks, grades and comments are game scoring, not a real examiner’s words.' } },
      source: 'exam-questions'
    },
    {
      id: 'zj-s1', profiles: ['qing-daoguang-zhejiang'], session: 1, kind: 'poti',
      prompt: { zh: '巍巍乎，舜禹之有天下也，而不与焉。', en: 'How lofty: Shun and Yu possessed the empire, yet did not take it as their own.' },
      note: { zh: '道光二年壬午科浙江乡试首场四书题（林则徐《壬午日记》）；题眼在“不与”：有天下而不以天下为己有。', en: 'First-session Four Books prompt, Zhejiang 1822 (Lin Zexu’s diary). The pivot is 不与: holding the empire without making it one’s own.' },
      blocks: [
        { id: 'a', text: { zh: '圣人赞舜禹之有天下，而特揭其不与之心', en: 'The Sage praises Shun and Yu’s possession of the empire and singles out their not-claiming heart' }, tier: 'best' },
        { id: 'b', text: { zh: '有天下而不与，乃所以为巍巍也', en: 'To hold the empire and not claim it—that is what made them lofty' }, tier: 'best' },
        { id: 'c', text: { zh: '舜禹有天下而不与，圣人所以赞其巍巍', en: 'Shun and Yu held the empire without claiming it; hence the Sage praised their loftiness' }, tier: 'ok' },
        { id: 'd', text: { zh: '有天下者，当如舜禹之不与，而后可', en: 'Whoever holds the empire should be like Shun and Yu, not claiming it' }, tier: 'ok' },
        { id: 'e', text: { zh: '舜禹之治天下，巍巍乎其有成功也', en: 'Shun and Yu governed the empire, and their achievement was lofty' }, tier: 'bad', why: '题眼在“不与”，此句落在“成功”，把题旨读偏了。' },
        { id: 'f', text: { zh: '巍巍者，舜禹之德，非其位也', en: 'Their loftiness was virtue, not their position' }, tier: 'bad', why: '虽涉“巍巍”，却撇开“有天下而不与”的对照，近于泛论。' }
      ],
      feedback: {
        upper: { zh: '抓住“不与”二字：有天下而不以天下为己有，正是“巍巍”所在。上等。', en: 'It seizes on 不与: holding the empire without claiming it is precisely what made them lofty. Upper grade.' },
        middle: { zh: '点到了“不与”与“巍巍”，但偏于复述或泛论，未再进一层。中等。', en: 'It touches 不与 and 巍巍, but repeats or generalises rather than opening the theme. Middle grade.' },
        lower: { zh: '题眼偏移：或落在“成功”，或撇开“有天下”的对照，未能破出“不与”之意。下等。', en: 'The pivot is missed: it lands on “achievement” or drops the contrast of holding the empire. Lower grade.' }
      },
      evidence: { kind: 'documented', refs: ['lin-zexu-rinwu'], note: { zh: '题面据道光二年壬午科浙江乡试首场四书题（林则徐《壬午日记》）；句块与等第为游戏化评分。', en: 'Prompt: 1822 Zhejiang provincial examination, session one (Lin Zexu’s diary); blocks and grading are game conventions.' } },
      source: 'lin-zexu-rinwu'
    },
    {
      id: 'zj-s2', profiles: ['qing-daoguang-zhejiang'], session: 2, kind: 'poti',
      prompt: { zh: '民为贵，社稷次之，君为轻。', en: 'The people are the most precious; the altars of soil and grain come next; the ruler is the lightest.' },
      note: { zh: '拟题（仿五经义，非道光二年二场原题）。题眼在“贵/轻”的次序：民、社稷、君三者相较。', en: 'A game-composed prompt in the style of a Five Classics essay (not the actual 1822 session-two question). The pivot is the order of 贵 and 轻 among people, altars and ruler.' },
      blocks: [
        { id: 'a', text: { zh: '以贵轻声轻重，而民之重见矣', en: 'By weighing 贵 against 轻, the weight of the people becomes visible' }, tier: 'best' },
        { id: 'b', text: { zh: '三者有轻重，而民独为其贵', en: 'Among the three there are weights, and the people alone are the most precious' }, tier: 'best' },
        { id: 'c', text: { zh: '民贵于社稷，社稷贵于君', en: 'The people outweigh the altars; the altars outweigh the ruler' }, tier: 'ok' },
        { id: 'd', text: { zh: '孟子以民为贵，所以警世', en: 'Mencius puts the people first in order to warn the age' }, tier: 'ok' },
        { id: 'e', text: { zh: '君为轻，故当以社稷为重', en: 'The ruler is light, therefore the altars should be the weight' }, tier: 'bad', why: '漏掉“民为贵”，把三者次序读残了。' },
        { id: 'f', text: { zh: '民者，社稷之本也', en: 'The people are the root of the altars' }, tier: 'bad', why: '泛论“民为本”，未扣住“贵/轻”的排比。' }
      ],
      feedback: {
        upper: { zh: '从“贵/轻”的对照处落笔，三层次序一目了然，破得切而含蓄。上等。', en: 'It opens from the 贵/轻 contrast and makes the three-tier order clear at a glance. Upper grade.' },
        middle: { zh: '次序大致不差，但偏于直译或借题发挥，少了一层对照。中等。', en: 'The order is roughly right, but it translates or moralises rather than using the contrast. Middle grade.' },
        lower: { zh: '漏掉“民为贵”或丢失“贵/轻”排比，题旨不全。下等。', en: 'It drops “the people are most precious” or loses the 贵/轻 parallel; the theme is incomplete. Lower grade.' }
      },
      evidence: { kind: 'game', refs: ['lin-zexu-rinwu'], note: { zh: '拟题（仿五经义）；道光二年二场原题见林则徐《壬午日记》，此处不冒充原题。', en: 'Game-composed prompt in Five Classics style; the actual 1822 session-two prompts are recorded in Lin Zexu’s diary and are not claimed here.' } },
      source: 'lin-zexu-rinwu'
    },
    {
      id: 'zj-s3', profiles: ['qing-daoguang-zhejiang'], session: 3, kind: 'poti',
      prompt: { zh: '问：河工与漕运，孰先？', en: 'Question: between river works and grain transport, which comes first?' },
      note: { zh: '拟题（仿策问，非道光二年三场原题）。策问重“有本有末、有缓有急”：先立权衡标准，再落具体主张。', en: 'A game-composed policy question (not the actual 1822 session-three prompt). A policy answer needs a criterion first—then a concrete proposal.' },
      blocks: [
        { id: 'a', text: { zh: '河工与漕运相表里，当先定其本末', en: 'River works and grain transport are two sides of one body; first fix which is root and which branch' }, tier: 'best' },
        { id: 'b', text: { zh: '治河所以通漕，通漕所以裕国', en: 'Taming the river serves grain transport; grain transport serves the realm’s store' }, tier: 'best' },
        { id: 'c', text: { zh: '漕运不可缓，河工亦不可废', en: 'Grain transport cannot wait; river works cannot be abandoned either' }, tier: 'ok' },
        { id: 'd', text: { zh: '当察其岁之丰歉，以为先后', en: 'One should weigh each year’s harvest before fixing the order' }, tier: 'ok' },
        { id: 'e', text: { zh: '河工为重，漕运可缓', en: 'River works matter most; grain transport can wait' }, tier: 'bad', why: '只断一端，未立权衡标准，策问失其“策”。' },
        { id: 'f', text: { zh: '漕运为重，河工可缓', en: 'Grain transport matters most; river works can wait' }, tier: 'bad', why: '同样只断一端，且忽略了河决与漕阻的因果。' }
      ],
      feedback: {
        upper: { zh: '先立“本末/表里”之衡，再落主张，有策有断。上等。', en: 'It first sets a criterion (root and branch, one body) and then takes a position—policy with judgement. Upper grade.' },
        middle: { zh: '两端兼顾，但少一个明确的权衡标准，主张略显骑墙。中等。', en: 'It weighs both sides but lacks a clear criterion; the proposal sits on the fence. Middle grade.' },
        lower: { zh: '只断一端而未立标准，策问变成了站队。下等。', en: 'It picks a side without a criterion; a policy question becomes a cheer. Lower grade.' }
      },
      evidence: { kind: 'game', refs: ['lin-zexu-rinwu'], note: { zh: '拟题（仿策问）；道光二年三场策问五道（经、学校、考课、蚕桑、海塘）见林则徐《壬午日记》。', en: 'Game-composed policy prompt; the actual 1822 session-three questions (classics, schools, assessment, sericulture, sea walls) are recorded in Lin Zexu’s diary.' } },
      source: 'lin-zexu-rinwu'
    },
    {
      id: 'generic-s1', profiles: ['*'], session: 1, kind: 'poti',
      prompt: { zh: '学而时习之，不亦说乎。', en: 'To learn and practice it in due season—is that not a joy?' },
      note: { zh: '拟题（仿四书题）。题眼在“学”与“时习”的相因：玩味“时”字与“说”字。', en: 'Game-composed Four Books prompt. The pivot is the relation of 学 to 时习: savour 时 (“in due season”) and 说 (“joy”).' },
      blocks: [
        { id: 'a', text: { zh: '学而必时习之，而后说生焉', en: 'Learning must be practised in due season; only then does joy arise' }, tier: 'best' },
        { id: 'b', text: { zh: '时习者，学之所由说也', en: 'Timely practice is that through which learning comes to delight' }, tier: 'best' },
        { id: 'c', text: { zh: '学而时习，圣人所以示人以求说之方', en: 'Learning and timely practice: the Sage shows the way to joy' }, tier: 'ok' },
        { id: 'd', text: { zh: '不亦说乎，言学之可乐也', en: '“Is that not a joy?”—learning is delightful' }, tier: 'ok' },
        { id: 'e', text: { zh: '学贵于习，习则能熟', en: 'Learning values practice; practice brings mastery' }, tier: 'bad', why: '落在“熟”上，丢掉“时”与“说”两层。' },
        { id: 'f', text: { zh: '学而时习，可以为人师矣', en: 'Learn and practise in season, and one may become a teacher' }, tier: 'bad', why: '把下句“可以为师”的意思提前，题旨错位。' }
      ],
      feedback: {
        upper: { zh: '从“学—时习—说”的相因处落笔，“时”字不虚设。上等。', en: 'It opens from the chain 学—时习—说, giving 时 its full force. Upper grade.' },
        middle: { zh: '大意不差，但偏于复述或单提一层。中等。', en: 'The sense is right, but it repeats or singles out one layer only. Middle grade.' },
        lower: { zh: '“时”与“说”两层俱失，或错位到下句。下等。', en: 'It loses both 时 and 说, or slips into the next sentence. Lower grade.' }
      },
      evidence: { kind: 'game', refs: ['exam-questions'], note: { zh: '拟题（仿四书题），非某科原题；题面出《论语·学而》。', en: 'Game-composed prompt in Four Books style, not a real sitting; text from the Analects (Xue Er).' } },
      source: 'exam-questions'
    },
    {
      id: 'generic-s2', profiles: ['*'], session: 2, kind: 'poti',
      prompt: { zh: '道之以德，齐之以礼，有耻且格。', en: 'Lead them by virtue, order them by ritual, and they will have a sense of shame and reform themselves.' },
      note: { zh: '拟题（仿四书题）。题眼在“德/礼”与“耻/格”的相因：教化何以胜于政刑。', en: 'Game-composed Four Books prompt. The pivot is how 德 and 礼 produce 耻 and 格: why moral government outweighs punishment.' },
      blocks: [
        { id: 'a', text: { zh: '德礼以为本，而耻格之效自至', en: 'Virtue and ritual as root, and the effect of shame and reform follows of itself' }, tier: 'best' },
        { id: 'b', text: { zh: '道以德、齐以礼，所以养其耻心', en: 'Leading by virtue and ordering by ritual cultivates the sense of shame' }, tier: 'best' },
        { id: 'c', text: { zh: '德礼之化，胜于政刑', en: 'The transforming power of virtue and ritual surpasses law and punishment' }, tier: 'ok' },
        { id: 'd', text: { zh: '民有耻则自格，非政刑所能强', en: 'A people with shame reform themselves; force of law cannot compel it' }, tier: 'ok' },
        { id: 'e', text: { zh: '政刑足以治民，德礼为缓', en: 'Law and punishment suffice to govern; virtue and ritual are slow' }, tier: 'bad', why: '与题旨相反，把“德礼”为“本”读成了“缓”。' },
        { id: 'f', text: { zh: '道之以德，民自不犯', en: 'Lead them by virtue and the people will not offend' }, tier: 'bad', why: '泛说“不犯”，未扣“耻”与“格”的次第。' }
      ],
      feedback: {
        upper: { zh: '以“德礼为本—耻格自至”立骨，因果分明。上等。', en: 'It builds on “virtue and ritual as root—shame and reform follow,” with clear causation. Upper grade.' },
        middle: { zh: '能说德礼胜政刑，但少一层“耻/格”的次第。中等。', en: 'It says virtue and ritual surpass law, but misses the sequence of 耻 and 格. Middle grade.' },
        lower: { zh: '把德礼读成“缓”，或丢掉“耻/格”，题旨走样。下等。', en: 'It reads virtue and ritual as “slow,” or drops 耻 and 格. Lower grade.' }
      },
      evidence: { kind: 'game', refs: ['exam-questions'], note: { zh: '拟题（仿四书题），非某科原题；题面出《论语·为政》。', en: 'Game-composed prompt in Four Books style, not a real sitting; text from the Analects (Wei Zheng).' } },
      source: 'exam-questions'
    },
    {
      id: 'generic-s3', profiles: ['*'], session: 3, kind: 'poti',
      prompt: { zh: '问：为政以德，譬如北辰，居其所而众星共之。', en: 'Question: governing by virtue is like the North Star—it stays in its place and the stars turn around it.' },
      note: { zh: '拟题（仿策问）。题眼在“居其所”与“众星共之”：德政不是无为，而是以自身为枢。', en: 'Game-composed policy prompt. The pivot is 居其所 and 众星共之: rule by virtue is not inaction but becoming the pivot.' },
      blocks: [
        { id: 'a', text: { zh: '为政以德，非无所为也，自居其所以为枢耳', en: 'Governing by virtue is not doing nothing: one holds one’s place and becomes the pivot' }, tier: 'best' },
        { id: 'b', text: { zh: '北辰不动而众星共，德政不劳而天下归', en: 'The pole star stays still while the stars turn; virtuous rule does not strain while the realm gathers' }, tier: 'best' },
        { id: 'c', text: { zh: '德者政之本，故人君当先修其身', en: 'Virtue is the root of government; the ruler must first cultivate himself' }, tier: 'ok' },
        { id: 'd', text: { zh: '居其所者，守其位也；共之者，归其德也', en: 'To stay in place is to hold one’s post; to turn around it is to return to its virtue' }, tier: 'ok' },
        { id: 'e', text: { zh: '为政以德，则可不劳而治', en: 'Govern by virtue and one may rule without effort' }, tier: 'bad', why: '把“以德”读成“不劳”，近于无为而治的误读。' },
        { id: 'f', text: { zh: '众星共之，言民之从君也', en: '“The stars turn around it” means the people follow the ruler' }, tier: 'bad', why: '只解比喻表层的“民从君”，未扣“德”与“居其所”。' }
      ],
      feedback: {
        upper: { zh: '从“居其所”立论：德政是自为枢机，而非无所作为，破得深且稳。上等。', en: 'It argues from 居其所: rule by virtue is becoming the pivot, not doing nothing. Upper grade.' },
        middle: { zh: '能紧扣“德为本”，但“北辰/众星”的比喻与“枢”义未打通。中等。', en: 'It holds “virtue as root” but does not link the pole-star image to the idea of a pivot. Middle grade.' },
        lower: { zh: '读成“不劳而治”或只解表面比喻，题旨偏软。下等。', en: 'It reads as “effortless rule” or only unpacks the surface image. Lower grade.' }
      },
      evidence: { kind: 'game', refs: ['exam-questions'], note: { zh: '拟题（仿策问），非某科原题；题面出《论语·为政》。', en: 'Game-composed policy prompt, not a real sitting; text from the Analects (Wei Zheng).' } },
      source: 'exam-questions'
    }
  ];

  /* ---------------------------------------------------------------- taboo (I5) — format/违规 questions (讳字待历史审校；降级方案) */
  C.taboo = [
    {
      id: 'taboo-r0', kind: 'format', profiles: ['*'], cycle: 0,
      instruction: { zh: '科考草稿里有两处格式之误，另有一处看似可疑、其实合式。点选你有把握的问题（最多 3 处），再请考官过目。', en: 'In this qualifying-test draft two things break the format; one looks suspicious but is correct. Select what you are sure of (up to 3), then submit.' },
      text: [
        { line: 1, segments: [ { t: '题目：「君子喻于义，小人喻于利」', mark: 'none' } ] },
        { line: 2, segments: [ { t: '破题：君子所喻者义，小人所喻者利。', mark: 'none' } ] },
        { line: 3, segments: [ { t: '起讲：且夫义利之辨，自古而然。', mark: 'none' } ] },
        { line: 4, segments: [ { t: '正文：君子', mark: 'none' }, { t: '谕', mark: 'real', why: { zh: '题目误写：题纸作「喻」，卷中写作「谕」，须照题纸改正。', en: 'Miswritten prompt: the paper reads 喻, the essay reads 谕; copy the prompt exactly.' }, fix: { zh: '照题纸改回「喻」', en: 'Restore 喻' } }, { t: '于义，小人之于利。', mark: 'none' } ] },
        { line: 5, segments: [ { t: '（卷中一处涂改，', mark: 'none' }, { t: '未注明所改字数', mark: 'real', why: { zh: '涂改未注明：受卷官核对涂改，未注明字数/所改之字，易被挑为违式。', en: 'Unmarked correction: a correction without noting what was changed invites the receiving officer’s objection.' }, fix: { zh: '注明「涂去某字，改某字」，或换纸重抄', en: 'Note what was struck and changed, or recopy on fresh paper' } }, { t: '。）', mark: 'none' } ] },
        { line: 6, segments: [ { t: '（引《论语》称「子曰」，另行低二格书写）', mark: 'decoy', why: { zh: '引经称「子曰」并依式书写，合式，不误。', en: 'Quoting the Analects with “the Master said” and proper spacing is correct.' } } ] }
      ],
      evidence: { kind: 'mixed', refs: ['njiemuseum-shihua'], note: { zh: '格式/违式为游戏化题面，参照受卷官核对题目、越幅、曳白、污卷、挖补等（待历史审校）；不涉御讳字。', en: 'Format questions are game-composed, drawing on receiving officers’ checks (miswritten prompt, overrunning lines, blanks, blots, patching); no imperial naming-taboo characters are used. Pending historical review.' } },
      source: 'njiemuseum-shihua'
    },
    {
      id: 'taboo-r1', kind: 'format', profiles: ['*'], cycle: 1,
      instruction: { zh: '第一场草稿：两处违式，一处诱饵。圈出问题，最多 3 处。', en: 'Session-one draft: two violations and one decoy. Mark the problems, up to 3.' },
      text: [
        { line: 1, segments: [ { t: '破题：圣人赞舜禹之有天下，而特揭其「不与」之心。', mark: 'none' } ] },
        { line: 2, segments: [ { t: '承题：夫有天下而不与，', mark: 'none' }, { t: '此句越出朱丝栏外', mark: 'real', why: { zh: '越幅：字出界栏一格，违式；受卷官可贴出。', en: 'Overrunning the ruled lines: a character outside the column is a format violation; the paper may be posted out.' }, fix: { zh: '收在栏内，必要时换纸重抄', en: 'Keep within the column; recopy if needed' } }, { t: '，乃所以为巍巍也。', mark: 'none' } ] },
        { line: 3, segments: [ { t: '起讲：且夫巍巍者，非以位也，以心也。', mark: 'none' } ] },
        { line: 4, segments: [ { t: '（卷角有一团墨污，', mark: 'none' }, { t: '漫过两行字迹', mark: 'real', why: { zh: '污卷：墨污漫过字迹，须重抄；挖补亦违式。', en: 'Blotted paper: ink has spread across two lines; recopy—patching is itself a violation.' }, fix: { zh: '换纸重抄；勿用挖补', en: 'Recopy on fresh paper; do not patch' } }, { t: '。）', mark: 'none' } ] },
        { line: 5, segments: [ { t: '（行文遇「皇上」二字，另行抬头书写）', mark: 'decoy', why: { zh: '抬头合式，不误。', en: 'Raising the line for “the Emperor” is prescribed, not an error.' } } ] }
      ],
      evidence: { kind: 'mixed', refs: ['njiemuseum-shihua', 'shang-yanliu'], note: { zh: '格式/违式为游戏化题面；越幅、污卷、挖补等有制度依据，具体判例待历史审校。', en: 'Format violations are game-composed; overrunning, blots and patching rest on institutional practice; specific cases pending historical review.' } },
      source: 'njiemuseum-shihua'
    },
    {
      id: 'taboo-r2', kind: 'format', profiles: ['*'], cycle: 2,
      instruction: { zh: '第二场草稿：两处违式，一处诱饵。圈出问题，最多 3 处。', en: 'Session-two draft: two violations and one decoy. Mark the problems, up to 3.' },
      text: [
        { line: 1, segments: [ { t: '破题：以贵轻声轻重，而民之重见矣。', mark: 'none' } ] },
        { line: 2, segments: [ { t: '承题：民为贵，社稷次之，君为轻。', mark: 'none' } ] },
        { line: 3, segments: [ { t: '（引《孟子》文，', mark: 'none' }, { t: '误题作《论语》', mark: 'real', why: { zh: '出处误写：「民为贵」出《孟子·尽心下》，误作《论语》，考官视为不学。', en: 'Wrong source: “the people are most precious” is from Mencius (Jin Xin II), not the Analects.' }, fix: { zh: '改题《孟子·尽心下》', en: 'Correct to Mencius, Jin Xin II' } }, { t: '。）', mark: 'none' } ] },
        { line: 4, segments: [ { t: '起讲：且夫三者有轻重，', mark: 'none' }, { t: '而民独为其贵', mark: 'none' }, { t: '。', mark: 'none' } ] },
        { line: 5, segments: [ { t: '（文中一处漏写，', mark: 'none' }, { t: '留白三行未补', mark: 'real', why: { zh: '漏写留白：卷面留下三行空白未补，受卷官可挑为不完/不整。', en: 'Unfilled blank: three blank lines left in the essay; the receiving officer may treat it as incomplete or untidy.' }, fix: { zh: '补写完整，或注明「此段删」并整卷重抄', en: 'Fill it in, or mark the deletion clearly and recopy' } }, { t: '。）', mark: 'none' } ] },
        { line: 6, segments: [ { t: '（异体字「為」写作「为」，通篇一律）', mark: 'decoy', why: { zh: '通篇一律的通用俗写，不误；考卷不因通行异体字为难。', en: 'A consistent common variant is acceptable; examiners did not penalise ordinary variant forms.' } } ] }
      ],
      evidence: { kind: 'mixed', refs: ['njiemuseum-shihua'], note: { zh: '格式/出处题为游戏化题面；出处误写与漏写留白为示意，待历史审校。', en: 'Game-composed format questions; wrong-source and unfilled-blank items are illustrative. Pending historical review.' } },
      source: 'njiemuseum-shihua'
    },
    {
      id: 'taboo-r3', kind: 'format', profiles: ['*'], cycle: 3,
      instruction: { zh: '第三场草稿：两处违式，一处诱饵。圈出问题，最多 3 处。', en: 'Session-three draft: two violations and one decoy. Mark the problems, up to 3.' },
      text: [
        { line: 1, segments: [ { t: '题目：问河工与漕运，孰先？', mark: 'none' } ] },
        { line: 2, segments: [ { t: '（卷首把题目误写作「问河工与漕运疏」）', mark: 'real', why: { zh: '题目误写：卷首题目须与题纸一字不差；多一「疏」字即违式。', en: 'Miswritten prompt: the heading must match the question paper exactly; an added 疏 is a violation.' }, fix: { zh: '照题纸改回「问河工与漕运，孰先？」', en: 'Copy the prompt exactly from the question paper' } }, { t: '', mark: 'none' } ] },
        { line: 3, segments: [ { t: '破题：河工与漕运相表里，当先定其本末。', mark: 'none' } ] },
        { line: 4, segments: [ { t: '（卷末一处涂改，', mark: 'none' }, { t: '未注明所改字数', mark: 'real', why: { zh: '涂改未注明：第三场收卷最严，涂改须注明字数或重抄。', en: 'Unmarked correction: in the final session a correction must state what changed or the paper must be recopied.' }, fix: { zh: '注明或重抄', en: 'Mark it clearly or recopy' } }, { t: '。）', mark: 'none' } ] },
        { line: 5, segments: [ { t: '（卷末已注明「涂去三字，改某字」，并盖印）', mark: 'decoy', why: { zh: '涂改已依式注明，合式，不误。', en: 'A clearly marked correction with a seal is proper and not an error.' } } ] }
      ],
      evidence: { kind: 'mixed', refs: ['njiemuseum-shihua'], note: { zh: '格式/违式为游戏化题面，参照受卷官核对与收卷规则；待历史审校。', en: 'Game-composed format questions drawing on receiving-officer checks and hand-in rules; pending historical review.' } },
      source: 'njiemuseum-shihua'
    }
  ];

  /* ---------------------------------------------------------------- events (7 fixed + 16 random fallback; writer supplies 28) */
  C.events = [
    /* --- fixed choice events --- */
    {
      id: 'entrance-search', name: { zh: '入场搜检', en: 'The search at the gate' }, slots: ['FIXED'], profiles: ['*'], tone: 'neutral', kind: 'choice',
      trigger: { zh: '天未亮，贡院头门。官役两行排立，考生解襟解袜；饽饽被切开，蜡台被倒转检查。轮到你走上前。', en: 'Before dawn at the examination hall gate. Runners stand in two rows; candidates open their coats and turn out their socks; buns are cut open, candlesticks held upside down. Your turn comes.' },
      options: [
        { id: 'submit', label: { zh: '解开衣襟，任其搜检', en: 'Open your coat and submit to the search' }, show: { zh: '体力 −2 · 心神 −2', en: 'Body −2 · Mind −2' }, effects: { body: -2, mind: -2 }, result: { zh: '官役翻过考篮，挥手放行。你抱着卷袋走进号巷，晨雾还没散。', en: 'A runner turns over your basket and waves you through. You carry your paper bag into the cell lane; the morning mist has not lifted.' } },
        { id: 'tip', label: { zh: '递几文钱，求个快些', en: 'Slip a few coins for a quicker search' }, show: { zh: '银两 −1 · 心神 0', en: 'Silver −1 · Mind 0' }, requires: { silver: 1 }, effects: { silver: -1 }, result: { zh: '钱塞进袖口，官役的手快了些。你并不觉得体面，只想快点进去。', en: 'The coins slide into a sleeve and the search speeds up. You do not feel proud—only eager to get inside.' } },
        { id: 'argue', label: { zh: '与差役分辩两句', en: 'Argue a little with the runner' }, show: { zh: '心神 −5', en: 'Mind −5' }, effects: { mind: -5 }, result: { zh: '你话没说完，就被一句“规矩如此”堵了回去。众人侧目，你的耳根发热。', en: 'You get half a sentence out before “those are the rules” silences you. Heads turn; your ears burn.' } }
      ],
      basis: { kind: 'mixed', refs: ['chinanews-soujian', 'njiemuseum-shihua'], note: { zh: '搜检制度有据（开襟解袜、饽饽切开、蜡台空心等）；具体选项与数值为游戏化。本作不展示任何夹带方法。', en: 'The search is documented (open coats, cut buns, hollow candlesticks); options and numbers are game conventions. No smuggling method is shown.' } }
    },
    {
      id: 'mid-autumn', name: { zh: '号舍中秋', en: 'A moonlit night in the cell' }, slots: ['FIXED'], profiles: ['*'], tone: 'positive', kind: 'choice',
      trigger: { zh: '第三场夜里，号舍分到月饼四枚。远处更鼓敲过，月亮悬在号巷上方，瓦上泛着白光。', en: 'Third session, at night: four mooncakes are given to each candidate. The watch-drum sounds far off; the moon hangs over the cell lane and the tiles turn pale.' },
      options: [
        { id: 'moon', label: { zh: '望一会儿月，把心放远一点', en: 'Watch the moon and let your mind travel' }, show: { zh: '心神 +6 · 体力 −2', en: 'Mind +6 · Body −2' }, effects: { mind: 6, body: -2 }, result: { zh: '你想起来时路上的桂花，也想起家里那盏灯。月亮照在瓦上，像一层薄薄的霜。', en: 'You think of osmanthus on the road here, and of a lamp at home. Moonlight lies on the tiles like thin frost.' } },
        { id: 'share', label: { zh: '把月饼分两枚给邻号', en: 'Pass two mooncakes to the next cell' }, show: { zh: '心神 +4 · 消息 +1', en: 'Mind +4 · Message +1' }, effects: { mind: 4, messages: 1 }, result: { zh: '隔板那头低声谢了一句，又回赠你半句考题传闻。你们没有照面，却都松了口气。', en: 'A low thanks comes through the board, with half a rumour about the questions. You never see each other’s face, yet both breathe easier.' } },
        { id: 'sleep', label: { zh: '吹灯早睡，养足精神', en: 'Blow out the candle and sleep early' }, show: { zh: '体力 +8 · 心神 +2', en: 'Body +8 · Mind +2' }, effects: { body: 8, mind: 2 }, result: { zh: '月饼留了一枚在枕边。你听着檐角的滴答声，很快睡着了。', en: 'One mooncake stays by your pillow. You listen to the eaves dripping and fall asleep quickly.' } }
      ],
      basis: { kind: 'mixed', refs: ['lin-zexu-rinwu', 'njiemuseum-shihua'], note: { zh: '道光二年八月十五“士子每人加给月饼四枚”（林则徐《壬午日记》）；中秋与号舍生活为有据场景，选项与数值为游戏化。若日期待核未定，视为“第三场夜·月圆”。', en: 'In 1822, four mooncakes were issued to each candidate on the fifteenth of the eighth month (Lin Zexu’s diary). The scene is documented; options and numbers are game conventions.' } }
    },
    {
      id: 'paper-call', name: { zh: '催卷', en: 'The call to hand in' }, slots: ['FIXED'], profiles: ['*'], tone: 'neutral', kind: 'choice',
      trigger: { zh: '第三场最后一日。号巷里传来催卷的梆声，巡场高声提醒：“未时交卷，过时不候。”', en: 'The last day of the third session. The watchman’s clapper sounds down the lane and a runner calls out: “Papers in by the wei hour—no late papers.”' },
      options: [
        { id: 'check', label: { zh: '收笔检查：题目、界栏、涂改', en: 'Stop and check: prompt, margins, corrections' }, show: { zh: '卷面整洁 +2 · 心神 +2', en: 'Neatness +2 · Mind +2' }, effects: { neat: 2, mind: 2 }, result: { zh: '你把题目对了一遍，把越出栏外的一字收回。心里踏实了些。', en: 'You check the heading and pull one stray character back inside the column. You feel steadier.' } },
        { id: 'rush', label: { zh: '再抢写一段', en: 'Squeeze in one more passage' }, show: { zh: '卷面 +3 · 体力 −4 · 心神 −3', en: 'Paper +3 · Body −4 · Mind −3' }, effects: { paper: 3, body: -4, mind: -3 }, result: { zh: '笔尖追着梆声跑，最后几个字有些发飘。你又多写了一段。', en: 'Your brush races the clapper; the last characters wobble. You have one more passage down.' } },
        { id: 'wait', label: { zh: '静心待收，不再动笔', en: 'Sit still and wait for the call' }, show: { zh: '心神 +4 · 体力 +1', en: 'Mind +4 · Body +1' }, effects: { mind: 4, body: 1 }, result: { zh: '你把笔搁好，看墨迹一点点干下去。能写的都写了。', en: 'You set the brush down and watch the ink dry. What could be written has been written.' } }
      ],
      basis: { kind: 'mixed', refs: ['xuzeng-kechang', 'lin-zexu-rinwu'], note: { zh: '清代乡试限时交卷（乾隆二十三年后未时交卷）；催卷与收卷为有据制度，选项与数值为游戏化。', en: 'Qing provincial examinations enforced a hand-in hour (wei hour after 1758); the call is documented, options and numbers are game conventions.' } }
    },
    /* --- emergency shells (interaction is run by I4; options empty) --- */
    { id: 'rain-leak', name: { zh: '夜雨漏舍', en: 'Rain leaks into the cell' }, slots: ['FIXED'], profiles: ['*'], tone: 'negative', kind: 'emergency', variant: 'rain',
      trigger: { zh: '夜雨从瓦缝滴下来，三处落点先后渗水。卷子摊在案上，得把卷挪开，或用油纸挡住。', en: 'Night rain drips through the tiles at three spots. Your paper lies open on the desk: move it clear, or catch the drops with oiled paper.' },
      options: [], basis: { kind: 'mixed', refs: ['njiemuseum-shihua', 'lin-zexu-rinwu'], note: { zh: '号舍漏雨有诗证/日记依据；机制与数值为游戏化。', en: 'Leaking cells are recorded in poetry and diaries; the mechanic and numbers are game conventions.' } } },
    { id: 'patrol-sit', name: { zh: '巡场端坐', en: 'The patrol passes' }, slots: ['FIXED'], profiles: ['*'], tone: 'neutral', kind: 'emergency', variant: 'patrol',
      trigger: { zh: '巡场差役沿号巷走过三次。脚步声渐近时，须停笔端坐——不得交头接耳，不得继续奋笔。', en: 'The patrol walks the lane three times. When footsteps near, stop writing and sit upright—no talking, no scribbling.' },
      options: [], basis: { kind: 'mixed', refs: ['njiemuseum-shihua', 'lin-zexu-rinwu'], note: { zh: '封门后巡场、查号有据；机制与数值为游戏化。', en: 'Patrols after the gates closed are documented; the mechanic and numbers are game conventions.' } } },
    { id: 'candle-wind', name: { zh: '风灭护烛', en: 'Wind against the candle' }, slots: ['FIXED'], profiles: ['*'], tone: 'negative', kind: 'emergency', variant: 'candle',
      trigger: { zh: '夜风三次灌进号舍，烛焰剧烈倾伏。在火苗将灭之前挡住风口——否则，这一夜就要摸黑。', en: 'Three gusts pour into the cell and the flame bends hard. Shield it before it goes out—or spend the night in the dark.' },
      options: [], basis: { kind: 'mixed', refs: ['njiemuseum-shihua'], note: { zh: '号舍夜风与烛火有诗证依据；机制与数值为游戏化。', en: 'Wind and candlelight in the cells are recorded in poetry; the mechanic and numbers are game conventions.' } } },
    { id: 'seal-copy', name: { zh: '交卷弥封', en: 'Sealing and copying' }, slots: ['FIXED'], profiles: ['*'], tone: 'neutral', kind: 'auto',
      trigger: { zh: '你的卷子被收走：名字被糊住，书吏用朱笔抄成朱卷。考官读到的，是朱卷——不是你的字，也不是你的九天。', en: 'Your paper is taken: the name is sealed, and a clerk recopies it in red ink. What examiners read is the vermilion copy—not your hand, not your nine days.' },
      options: [], basis: { kind: 'documented', refs: ['shang-yanliu', 'zhujuan'], note: { zh: '乡试弥封、誊录有据；考官读朱卷而非原卷。', en: 'Provincial examinations sealed names and recopied papers; examiners read the vermilion copy, not the original.' } } },

    /* --- random pool --- */
    {
      id: 'first-night', name: { zh: '初夜更鼓', en: 'The first night’s drum' }, slots: ['D1N'], profiles: ['*'], weight: 1, tone: 'neutral', kind: 'choice',
      trigger: { zh: '入场第一夜。更鼓从远处敲过来，木板床又硬又短，你翻了几次身。', en: 'Your first night in the cell. The watch-drum carries from far off; the board bed is hard and short, and you turn over again and again.' },
      options: [
        { id: 'count', label: { zh: '数更到天明', en: 'Count the watches till dawn' }, show: { zh: '体力 −3 · 心神 −3', en: 'Body −3 · Mind −3' }, effects: { body: -3, mind: -3 }, result: { zh: '你数到五更，听见邻号翻身。天亮时眼圈发青。', en: 'You count to the fifth watch and hear a neighbour turn. By dawn your eyes are dark.' } },
        { id: 'listen', label: { zh: '静听雨声，想一点文章', en: 'Listen to the rain and think' }, show: { zh: '心神 −1 · 构思 +1', en: 'Mind −1 · Idea +1' }, effects: { mind: -1, ideas: 1 }, result: { zh: '雨声里，一个句子忽然自己接上了。你把它记在心里。', en: 'In the rain, one sentence suddenly completes itself. You keep it in mind.' } },
        { id: 'sleep', label: { zh: '蒙头早睡', en: 'Pull the blanket over your head' }, show: { zh: '体力 +3 · 心神 +1', en: 'Body +3 · Mind +1' }, effects: { body: 3, mind: 1 }, result: { zh: '你把油布帘掖好，逼自己睡下。睡着了，便听不见更鼓。', en: 'You tuck the oilcloth curtain and make yourself sleep. Asleep, you cannot hear the drum.' } }
      ],
      basis: { kind: 'game', refs: ['cctv-jiangnan'], note: { zh: '号舍初夜与更鼓为有据场景；事件与数值为游戏化。', en: 'The first night and the watch-drum are documented setting; the event and numbers are game conventions.' } }
    },
    {
      id: 'mosquito', name: { zh: '蚊虫', en: 'Mosquitoes' }, slots: ['D1N', 'D6D', 'D8D'], profiles: ['*'], weight: 1, tone: 'negative', kind: 'choice',
      trigger: { zh: '湿热未退，蚊虫绕着烛火打转。你写两行，挠三下。', en: 'The damp heat will not lift; mosquitoes circle the candle. Two lines written, three scratches.' },
      options: [
        { id: 'endure', label: { zh: '忍着', en: 'Endure it' }, show: { zh: '体力 −3 · 心神 −2', en: 'Body −3 · Mind −2' }, effects: { body: -3, mind: -2 }, result: { zh: '手腕上添了几个红点，文章也写得断断续续。', en: 'Red welts join the dots on your wrist; the essay comes in fits and starts.' } },
        { id: 'herb', label: { zh: '买一把艾草熏一熏', en: 'Buy mugwort to smoke them out' }, show: { zh: '银两 −1', en: 'Silver −1' }, requires: { silver: 1 }, effects: { silver: -1 }, result: { zh: '艾烟升起，蚊虫退了些。苦味里，你反倒静了下来。', en: 'Mugwort smoke rises and the mosquitoes retreat a little. In the bitter smell you grow calmer.' } },
        { id: 'slap', label: { zh: '起身拍打', en: 'Get up and swat them' }, show: { zh: '体力 −2 · 心神 −3', en: 'Body −2 · Mind −3' }, effects: { body: -2, mind: -3 }, result: { zh: '你追着蚊虫拍了半晌，墙上留下几个血点，睡意也散了。', en: 'You chase them for a while; blood spots mark the wall and your sleepiness is gone.' } }
      ],
      basis: { kind: 'mixed', refs: ['njiemuseum-shihua'], note: { zh: '江南号舍蚊虫有记述；具体事件与数值为游戏化。', en: 'Mosquitoes in Jiangnan cells are recorded; the event and numbers are game conventions.' } }
    },
    {
      id: 'heat', name: { zh: '酷热', en: 'The heat' }, slots: ['D3D', 'D6D', 'D8D'], profiles: ['*'], weight: 1, tone: 'negative', kind: 'choice',
      trigger: { zh: '八月的号舍像一只蒸笼。汗把纸边洇软，墨也干得比平日快。', en: 'The cell is a steamer. Sweat softens the edge of the paper; the ink dries faster than usual.' },
      options: [
        { id: 'fan', label: { zh: '宽衣挥扇，慢慢写', en: 'Loosen your robe and fan yourself' }, show: { zh: '体力 −3 · 心神 −1', en: 'Body −3 · Mind −1' }, effects: { body: -3, mind: -1 }, result: { zh: '扇子摇得手腕发酸，好歹写下去几行。', en: 'Your wrist aches from fanning, but a few lines get written.' } },
        { id: 'wet', label: { zh: '用凉水湿巾敷一敷', en: 'Cool your brow with a wet cloth' }, show: { zh: '银两 −1 · 体力 −1', en: 'Silver −1 · Body −1' }, requires: { silver: 1 }, effects: { silver: -1, body: -1 }, result: { zh: '凉意从额头压下来，你清醒了一刻钟，够写一段。', en: 'Coolness settles on your brow; you are clear for a quarter of an hour—enough for one passage.' } },
        { id: 'push', label: { zh: '硬撑快写', en: 'Push through and write fast' }, show: { zh: '体力 −6 · 心神 −2', en: 'Body −6 · Mind −2' }, effects: { body: -6, mind: -2 }, result: { zh: '你写得比平日快，也比平日糙。汗滴在纸上，洇开一个小小的圆。', en: 'You write faster and rougher than usual. A drop of sweat falls and spreads into a small circle.' } }
      ],
      basis: { kind: 'mixed', refs: ['lin-zexu-rinwu', 'njiemuseum-shihua'], note: { zh: '道光二年“晴，甚热”；江南号舍“秋老虎”有记述；事件与数值为游戏化。', en: '1822: “clear, very hot”; the Jiangnan cells’ “autumn tiger” heat is recorded; event and numbers are game conventions.' } }
    },
    {
      id: 'neighbor-collapse', name: { zh: '邻号病倒', en: 'A neighbour collapses' }, slots: ['D3D', 'D4N', 'D6D', 'D8D'], profiles: ['*'], weight: 1, tone: 'negative', kind: 'choice',
      trigger: { zh: '隔壁传来呻吟，接着是木板挪动的声音。巡场的人把邻号考生架了出去。号巷里静了一瞬。', en: 'Groans next door, then the scrape of boards. The patrol carries the candidate from the next cell out. The lane goes quiet for a moment.' },
      options: [
        { id: 'call', label: { zh: '举手唤号军来帮忙', en: 'Raise your hand and call the guard' }, show: { zh: '心神 −4', en: 'Mind −4' }, effects: { mind: -4 }, result: { zh: '号军快步过来。你听见他们低声说“扶出去，别惊动别人”。你坐回案前，手有点抖。', en: 'A guard hurries over. You hear them murmur, “Carry him out; don’t disturb the others.” You sit back down; your hand shakes a little.' } },
        { id: 'water', label: { zh: '隔着木板递一碗水', en: 'Pass a bowl of water through the board' }, show: { zh: '心神 −2 · 体力 −1', en: 'Mind −2 · Body −1' }, effects: { mind: -2, body: -1 }, result: { zh: '水碗从板缝递过去，有人接了。你说不清这算不算坏了规矩。', en: 'The bowl passes through the gap in the boards and someone takes it. You cannot say whether this breaks the rules.' } },
        { id: 'ignore', label: { zh: '充耳不闻，继续写', en: 'Shut it out and keep writing' }, show: { zh: '心神 −6', en: 'Mind −6' }, effects: { mind: -6 }, result: { zh: '你逼自己盯着卷面，可每个字底下都响着那声呻吟。', en: 'You force your eyes to the page, but under every character sounds that groan.' } }
      ],
      basis: { kind: 'mixed', refs: ['lin-zexu-rinwu'], note: { zh: '道光二年“昨日士子病者数人，于今晨扶出，幸俱无故”；事件选项与数值为游戏化；不作猎奇描写。', en: '1822: “several candidates fell ill and were carried out this morning, fortunately none seriously.” Options and numbers are game conventions; no lurid detail.' } }
    },
    {
      id: 'neighbor-fast', name: { zh: '邻号落笔如飞', en: 'Next door writes like rain' }, slots: ['D3D', 'D6D', 'D8D'], profiles: ['*'], weight: 1, tone: 'negative', kind: 'choice',
      trigger: { zh: '隔壁的笔声密得像雨点，一页翻过又是一页。你忽然觉得自己的文章一无是处。', en: 'The brush next door moves like rain, page after page. Suddenly your own essay feels worthless.' },
      options: [
        { id: 'focus', label: { zh: '塞耳定神，只写自己的', en: 'Block it out and write your own' }, show: { zh: '心神 −2', en: 'Mind −2' }, effects: { mind: -2 }, result: { zh: '你把心思按回题面。他写得快，未必写得稳。', en: 'You press your mind back to the prompt. He writes fast; that does not mean he writes well.' } },
        { id: 'race', label: { zh: '较劲抢写', en: 'Race him' }, show: { zh: '下次写卷进度 +2 · 心神 −5', en: 'Next write progress +2 · Mind −5' }, effects: { nextWriteProgress: 2, mind: -5 }, result: { zh: '你咬着牙追他的笔速，字比平日潦草。至少，你没有停下来。', en: 'You grit your teeth and chase his pace; the characters are rougher than usual. At least you did not stop.' } },
        { id: 'pause', label: { zh: '停笔歇一歇', en: 'Stop and rest a moment' }, show: { zh: '体力 +2 · 心神 −2', en: 'Body +2 · Mind −2' }, effects: { body: 2, mind: -2 }, result: { zh: '你搁下笔，闭了会儿眼。再睁眼时，隔壁的笔声还在，但没那么刺耳了。', en: 'You put the brush down and close your eyes. When you open them the sound is still there, but less piercing.' } }
      ],
      basis: { kind: 'game', refs: ['njiemuseum-shihua'], note: { zh: '号舍相邻、同场压力为有据场景；事件与数值为游戏化。', en: 'Adjacent cells and peer pressure are documented setting; the event and numbers are game conventions.' } }
    },
    {
      id: 'rumor', name: { zh: '邻号议论题目', en: 'Whispers about the prompt' }, slots: ['D4N'], profiles: ['*'], weight: 1, tone: 'neutral', kind: 'choice',
      trigger: { zh: '夜深了，隔壁有人压低声音和另一号说话，隐约提到“这一题的题眼”。号舍本不许交语。', en: 'Late at night, someone next door whispers to another cell; “the pivot of this prompt” drifts over. Talking between cells is forbidden.' },
      options: [
        { id: 'listen', label: { zh: '侧耳听两句', en: 'Listen for a moment' }, show: { zh: '消息 +1 · 心神 −2', en: 'Message +1 · Mind −2' }, effects: { messages: 1, mind: -2 }, result: { zh: '你听了个大概。不知道是真是假，但总归多了半条线索。', en: 'You catch the gist. True or not, it is half a clue more than you had.' } },
        { id: 'ignore', label: { zh: '不听，守住自己的题', en: 'Refuse to listen' }, show: { zh: '心神 +2', en: 'Mind +2' }, effects: { mind: 2 }, result: { zh: '你把耳朵留给雨声。别人的题眼未必是你的题眼。', en: 'You give your ears to the rain. Their pivot need not be yours.' } },
        { id: 'join', label: { zh: '低声附和一句', en: 'Murmur a word in reply' }, show: { zh: '消息 +1 · 心神 −3', en: 'Message +1 · Mind −3' }, effects: { messages: 1, mind: -3 }, result: { zh: '你压低声音接了一句，隔壁很快没了动静。你才想起：这是违禁的。', en: 'You murmur a reply; the next cell falls silent. Then you remember: this is forbidden.' } }
      ],
      basis: { kind: 'mixed', refs: ['njiemuseum-shihua', 'lin-zexu-rinwu'], note: { zh: '号舍交语有禁（林则徐规约）；“消息”机制为游戏化。', en: 'Conversation between cells was forbidden (Lin Zexu’s rules); the “message” mechanic is a game convention.' } }
    },
    {
      id: 'ink-low', name: { zh: '墨尽', en: 'Out of ink' }, slots: ['D4N', 'D6D'], profiles: ['*'], weight: 1, tone: 'negative', kind: 'choice',
      trigger: { zh: '磨到一半，墨锭只剩薄薄一片。砚里的墨，撑不过今晚了。', en: 'Halfway through grinding, the inkstick is down to a sliver. What is in the inkstone will not last the night.' },
      options: [
        { id: 'borrow', label: { zh: '向邻号借一点', en: 'Borrow from the next cell' }, show: { zh: '心神 +1 · 下次写卷进度 −1', en: 'Mind +1 · Next write progress −1' }, effects: { mind: 1, nextWriteProgress: -1 }, result: { zh: '邻号从板缝递来半锭墨。你道了谢，也欠了半个人情。', en: 'Half an inkstick comes through the gap. You thank him—and owe half a favour.' } },
        { id: 'buy', label: { zh: '花二两银子请号军代买', en: 'Pay two taels for a runner to buy ink' }, show: { zh: '银两 −2', en: 'Silver −2' }, requires: { silver: 2 }, effects: { silver: -2 }, result: { zh: '号军收了钱，半晌递来一块新墨。贵是贵，夜里总算不至于断墨。', en: 'The runner takes the money and returns with a fresh inkstick. Dear, but the night will not run dry.' } },
        { id: 'thin', label: { zh: '研淡墨将就', en: 'Grind what is left thin' }, show: { zh: '下次写卷稳定 −8', en: 'Next write stability −8' }, effects: { nextWriteStability: -8 }, result: { zh: '淡墨写出来的字发灰，笔锋也涩。你只能提醒自己落笔更稳些。', en: 'Thin ink gives grey characters and a dragging brush. You tell yourself to be steadier.' } }
      ],
      basis: { kind: 'game', refs: ['njiemuseum-shihua'], note: { zh: '号舍自备笔墨、号军代买为有据场景；事件与数值为游戏化。', en: 'Candidates brought their own ink and brushes and runners could buy supplies; the event and numbers are game conventions.' } }
    },
    {
      id: 'chill', name: { zh: '夜寒受凉', en: 'A cold night' }, slots: ['D4N'], profiles: ['*'], weight: 1, tone: 'negative', kind: 'choice',
      trigger: { zh: '半夜风从瓦缝灌进来，你蜷着腿睡到天亮，喉咙发紧，身上一阵阵发冷。', en: 'Wind pours through the tiles before dawn. You sleep curled up, wake with a tight throat and chills running through you.' },
      options: [
        { id: 'pay', label: { zh: '花三两请号军寻药', en: 'Pay three taels for medicine' }, show: { zh: '银两 −3 · 清病 · 心神 +1', en: 'Silver −3 · Sickness cleared · Mind +1' }, requires: { silver: 3 }, effects: { silver: -3, sick: 0, mind: 1 }, result: { zh: '药苦得发涩，但身上暖过来了。你裹紧衣服，把这一夜熬过去。', en: 'The medicine is bitter, but warmth returns. You wrap up tight and get through the night.' } },
        { id: 'endure', label: { zh: '硬扛', en: 'Tough it out' }, show: { zh: '生病 2 天 · 体力 −3', en: 'Sick for 2 days · Body −3' }, effects: { sick: 2, body: -3 }, result: { zh: '你咳了两声，没当回事。可这病，怕是要跟着你两天。', en: 'You cough twice and think little of it. But this will follow you for two days.' } },
        { id: 'borrow', label: { zh: '向邻号借药', en: 'Borrow medicine from a neighbour' }, show: { zh: '生病 1 天 · 心神 −2', en: 'Sick for 1 day · Mind −2' }, effects: { sick: 1, mind: -2 }, result: { zh: '邻号递来两丸药，嘱咐你多喝热水。你欠了情，病也轻些。', en: 'A neighbour passes two pills and tells you to drink hot water. You owe a favour, and the illness is lighter.' } }
      ],
      basis: { kind: 'mixed', refs: ['lin-zexu-rinwu', 'njiemuseum-shihua'], note: { zh: '道光二年“下午风起，夜甚凉”；号舍夜寒与求医为有据场景，事件与数值为游戏化。', en: '1822: “wind rose in the afternoon; the night was very cold.” Cold nights and seeking medicine are documented setting; the event and numbers are game conventions.' } }
    },
    {
      id: 'food-bad', name: { zh: '饭食不洁', en: 'A bad meal' }, slots: ['D3D', 'D6D', 'D8D'], profiles: ['*'], weight: 1, tone: 'negative', kind: 'choice',
      trigger: { zh: '号军送来的饭食有一股淡淡的馊味，菜叶上还沾着泥。你肚子已经饿了半天。', en: 'The meal a runner brought smells faintly sour; there is mud on the greens. You have been hungry for hours.' },
      options: [
        { id: 'eat', label: { zh: '照吃', en: 'Eat it anyway' }, show: { zh: '体力 −2 · 可能生病（由本局签决定）', en: 'Body −2 · may fall sick (determined by seed)' }, effects: { body: -2 }, roll: { p: 0.5, effects: { sick: 2 }, result: { zh: '半夜里肚子绞着疼。你捂着肚子坐起来，知道坏事了。', en: 'Before midnight your stomach knots. You sit up clutching it and know you are in trouble.' } }, result: { zh: '你把饭吃了，没尝出什么异样。也许只是多心。', en: 'You eat it and notice nothing wrong. Perhaps you imagined the smell.' } },
        { id: 'dry', label: { zh: '只吃自带的干粮', en: 'Eat only your own dry rations' }, show: { zh: '体力 −3 · 心神 −2', en: 'Body −3 · Mind −2' }, effects: { body: -3, mind: -2 }, result: { zh: '干粮又硬又干。你嚼了半天，喝了半壶水才咽下去。', en: 'The rations are hard and dry. You chew a long while and need half a flask of water to swallow them.' } },
        { id: 'hot', label: { zh: '花二两换一份号军热饭', en: 'Pay two taels for a hot meal' }, show: { zh: '银两 −2 · 体力 +2 · 心神 +2', en: 'Silver −2 · Body +2 · Mind +2' }, requires: { silver: 2 }, effects: { silver: -2, body: 2, mind: 2 }, result: { zh: '热饭下肚，人总算活过来一点。银子换来的不只是饭，也是安心。', en: 'Hot food goes down and you feel human again. The silver bought not only a meal but peace of mind.' } }
      ],
      basis: { kind: 'mixed', refs: ['lin-zexu-rinwu', 'njiemuseum-shihua'], note: { zh: '号舍饮食与场中供给有据；不洁与生病概率为游戏化（由 seed 判定）。', en: 'Food in the cells and hall provisions are documented; the bad meal and 50% sickness are game conventions (seed-determined).' } }
    },
    {
      id: 'ink-blot', name: { zh: '墨污卷面', en: 'An ink blot' }, slots: ['D3D', 'D6D', 'D8D'], profiles: ['*'], weight: 1, tone: 'negative', kind: 'choice',
      trigger: { zh: '一滴墨从笔尖落在卷面，恰好压住两个字。你盯着它，心也沉了一下。', en: 'A drop of ink falls from the brush onto the page, right across two characters. You stare at it; your heart sinks.' },
      options: [
        { id: 'scrape', label: { zh: '刮去重写', en: 'Scrape it off and rewrite' }, show: { zh: '卷面整洁 −8 · 心神 −4 · 体力 −2', en: 'Neatness −8 · Mind −4 · Body −2' }, effects: { neat: -8, mind: -4, body: -2 }, result: { zh: '你拿小刀小心地刮，纸还是起了毛。字补上了，疤也留下了。', en: 'You scrape carefully with a small blade; the paper still furs. The characters return, the scar remains.' } },
        { id: 'trace', label: { zh: '就着墨迹描改', en: 'Work the blot into the characters' }, show: { zh: '卷面整洁 −5 · 下次写卷稳定 −5', en: 'Neatness −5 · Next write stability −5' }, effects: { neat: -5, nextWriteStability: -5 }, result: { zh: '你把墨团描成了字的一部分，远看还行，近看发黑。', en: 'You trace the blot into part of the character. From afar it passes; up close it is black.' } },
        { id: 'recopy', label: { zh: '换纸重抄这一页', en: 'Recopy the page on fresh paper' }, show: { zh: '银两 −2 · 体力 −4 · 卷面整洁 −2', en: 'Silver −2 · Body −4 · Neatness −2' }, requires: { silver: 2 }, effects: { silver: -2, body: -4, neat: -2 }, result: { zh: '你从卷袋底抽出一张新纸，一笔一画重抄。费时费力，但干净。', en: 'You draw fresh paper from the bottom of your bag and copy it stroke by stroke. Slow and tiring—but clean.' } }
      ],
      basis: { kind: 'game', refs: ['njiemuseum-shihua'], note: { zh: '墨污与挖补/重抄为有据场景；事件与数值为游戏化。', en: 'Blots and recopying or patching are documented setting; the event and numbers are game conventions.' } }
    },
    {
      id: 'rain-damp', name: { zh: '连日阴雨', en: 'Days of rain' }, slots: ['D3D', 'D4N'], profiles: ['*'], weight: 1, tone: 'negative', kind: 'choice',
      trigger: { zh: '雨连着下了两日，号舍里什么都潮：砖墙、被褥、还有卷袋里的纸。', en: 'Rain has fallen for two days and everything in the cell is damp: brick walls, bedding, the paper in your bag.' },
      options: [
        { id: 'wrap', label: { zh: '把卷贴身收好', en: 'Keep the paper close to your body' }, show: { zh: '心神 −1', en: 'Mind −1' }, effects: { mind: -1 }, result: { zh: '你把卷子贴着胸口，隔着衣襟能感觉到一点暖。纸没受潮。', en: 'You hold the paper against your chest and feel a little warmth through your clothes. It stays dry.' } },
        { id: 'ignore', label: { zh: '顾不上，随它去', en: 'Leave it; there is no time' }, show: { zh: '卷面整洁 −4 · 体力 −3 · 心神 −2', en: 'Neatness −4 · Body −3 · Mind −2' }, effects: { neat: -4, body: -3, mind: -2 }, result: { zh: '夜里湿气漫上来，卷角软得发皱。你摸了摸，心里发沉。', en: 'Damp creeps up overnight; the corners wrinkle and soften. You touch them and your spirits sink.' } }
      ],
      basis: { kind: 'mixed', refs: ['lin-zexu-rinwu', 'njiemuseum-shihua'], note: { zh: '道光二年八月十六雨；号舍潮湿为有据场景；事件与数值为游戏化。', en: 'Rain on the sixteenth of the eighth month, 1822; damp cells are documented setting; the event and numbers are game conventions.' } }
    },
    {
      id: 'drum', name: { zh: '更鼓难眠', en: 'Sleepless with the drum' }, slots: ['D4N'], profiles: ['*'], weight: 1, tone: 'negative', kind: 'choice',
      trigger: { zh: '更鼓敲过三更。你数着瓦上的雨声，脑子却越来越清醒。', en: 'The drum sounds the third watch. You count the rain on the tiles and your mind grows more awake.' },
      options: [
        { id: 'count', label: { zh: '数更到天明', en: 'Count the watches till dawn' }, show: { zh: '体力 −4 · 心神 −4', en: 'Body −4 · Mind −4' }, effects: { body: -4, mind: -4 }, result: { zh: '你数到五更，听见邻号的鼻息。天亮时头像灌了铅。', en: 'You count to the fifth watch and hear a neighbour breathing. By dawn your head is full of lead.' } },
        { id: 'sit', label: { zh: '起身静坐', en: 'Sit up and meditate' }, show: { zh: '心神 +4 · 体力 −4', en: 'Mind +4 · Body −4' }, effects: { mind: 4, body: -4 }, result: { zh: '你在黑暗里坐了半晌，把呼吸放慢。困意没来，心倒静了。', en: 'You sit in the dark for a while and slow your breath. Sleep does not come, but calm does.' } },
        { id: 'recite', label: { zh: '默背旧文', en: 'Recite old essays in your head' }, show: { zh: '体力 −3 · 构思 +1', en: 'Body −3 · Idea +1' }, effects: { body: -3, ideas: 1 }, result: { zh: '你背起一篇旧作，背着背着，忽然想到这一题可以怎样起笔。', en: 'You recite an old essay, and somewhere in it a way into the present prompt appears.' } }
      ],
      basis: { kind: 'game', refs: ['njiemuseum-shihua'], note: { zh: '更鼓与失眠为有据场景；事件与数值为游戏化。', en: 'The watch-drum and sleeplessness are documented setting; the event and numbers are game conventions.' } }
    },
    {
      id: 'letter-home', name: { zh: '怀中家书', en: 'A letter from home' }, slots: ['D1N', 'D6D'], profiles: ['*'], weight: 1, tone: 'neutral', kind: 'choice',
      trigger: { zh: '你摸到怀里那封入场前揣着的家书。考中不许通家书，这封信你一直没拆。', en: 'You touch the letter from home that you carried in before the gates closed. Letters are not allowed in the hall; you have never opened it.' },
      options: [
        { id: 'read', label: { zh: '展信重读', en: 'Open and read it again' }, show: { zh: '心神 +5 · 体力 −1', en: 'Mind +5 · Body −1' }, effects: { mind: 5, body: -1 }, result: { zh: '纸上有灶火的烟味。母亲只写了两件事：添衣，别熬太晚。你看了很久。', en: 'The paper smells faintly of the kitchen fire. Your mother writes only two things: dress warm; do not stay up too late. You read it for a long time.' } },
        { id: 'keep', label: { zh: '收好不读，先顾眼前', en: 'Put it away and mind the task' }, show: { zh: '心神 −2 · 下次写卷进度 +1', en: 'Mind −2 · Next write progress +1' }, effects: { mind: -2, nextWriteProgress: 1 }, result: { zh: '你把信按回怀里，压住心口那点酸。眼前这张卷子，比什么都实在。', en: 'You press the letter back against your chest and hold down the ache. The paper before you is what is real.' } },
        { id: 'reply', label: { zh: '就着烛光写几行回信', en: 'Write a few lines back by candlelight' }, show: { zh: '体力 −2 · 心神 +6 · 构思 +1', en: 'Body −2 · Mind +6 · Idea +1' }, effects: { body: -2, mind: 6, ideas: 1 }, result: { zh: '你写了“儿在此安好，勿念”。写完才发现，自己真的静下来了。', en: 'You write: “Your son is well here; do not worry.” Only after finishing do you realise you have grown calm.' } }
      ],
      basis: { kind: 'mixed', refs: ['njiemuseum-shihua', 'zhujuan'], note: { zh: '入场后不得通家书为有据制度，故此信为入场前所揣；事件与数值为游戏化。', en: 'Letters were barred once the gates closed, so this letter was carried in beforehand; the event and numbers are game conventions.' } }
    },
    {
      id: 'gift-food', name: { zh: '邻号分饼', en: 'A neighbour shares a cake' }, slots: ['D3D', 'D6D', 'D8D'], profiles: ['*'], weight: 1, tone: 'positive', kind: 'choice',
      trigger: { zh: '邻号从板缝递来半块胡饼，还温着。他压低声音说：“家里带的，多了。”', en: 'Half a sesame cake comes through the gap in the boards, still warm. “Brought from home,” he murmurs. “Too much.”' },
      options: [
        { id: 'take', label: { zh: '收下道谢', en: 'Take it and thank him' }, show: { zh: '体力 +5 · 心神 +3', en: 'Body +5 · Mind +3' }, effects: { body: 5, mind: 3 }, result: { zh: '饼还带着炉火的香气。你吃得很慢，心里暖了一块。', en: 'The cake still carries the smell of the oven. You eat slowly and something in you warms.' } },
        { id: 'return', label: { zh: '回赠一枚干果', en: 'Give back a dried fruit in return' }, show: { zh: '银两 −1 · 体力 +5 · 心神 +4', en: 'Silver −1 · Body +5 · Mind +4' }, requires: { silver: 1 }, effects: { silver: -1, body: 5, mind: 4 }, result: { zh: '你把随身的干果递过去。隔着木板，你们谁也没再多说。', en: 'You pass back a dried fruit. Through the boards neither of you says more.' } },
        { id: 'decline', label: { zh: '婉谢', en: 'Politely decline' }, show: { zh: '心神 −1', en: 'Mind −1' }, effects: { mind: -1 }, result: { zh: '你说“心领了”。饼被收回板缝那头。你听见他轻轻叹了口气。', en: 'You say “much obliged.” The cake withdraws through the gap. You hear him sigh softly.' } }
      ],
      basis: { kind: 'game', refs: ['njiemuseum-shihua'], note: { zh: '号舍相邻借物/分食为有据场景；事件与数值为游戏化。', en: 'Sharing between adjacent cells is documented setting; the event and numbers are game conventions.' } }
    },
    {
      id: 'nightmare', name: { zh: '落榜噩梦', en: 'A nightmare of the list' }, slots: ['D4N', 'D6D'], profiles: ['*'], weight: 1, tone: 'negative', kind: 'choice',
      trigger: { zh: '你梦见放榜那天，人潮散尽，榜上从头到尾没有你的名字。惊醒时，烛已短了一截。', en: 'You dream of the day the list goes up: the crowd thins, and from top to bottom your name is not there. You wake to a candle burned shorter.' },
      options: [
        { id: 'sit', label: { zh: '惊醒静坐', en: 'Sit up in the dark' }, show: { zh: '心神 −3 · 构思 +1', en: 'Mind −3 · Idea +1' }, effects: { mind: -3, ideas: 1 }, result: { zh: '你坐着把梦里的空白想了一遍，反倒想出一个可写的起句。', en: 'Sitting with the blankness of the dream, you find an opening line you could write.' } },
        { id: 'laugh', label: { zh: '自嘲一笑', en: 'Laugh at yourself' }, show: { zh: '心神 +2', en: 'Mind +2' }, effects: { mind: 2 }, result: { zh: '“还没放榜呢。”你低声对自己说，重新躺下。', en: '“The list isn’t up yet,” you whisper to yourself, and lie down again.' } },
        { id: 'family', label: { zh: '想起家人', en: 'Think of your family' }, show: { zh: '心神 −4 · 体力 +2', en: 'Mind −4 · Body +2' }, effects: { mind: -4, body: 2 }, result: { zh: '你想起出门时门口站着的人，鼻子一酸，反倒觉得身上有了点力气。', en: 'You think of the people standing at the gate when you left. Your nose stings—and somehow you feel a little stronger.' } }
      ],
      basis: { kind: 'game', refs: ['njiemuseum-shihua'], note: { zh: '考场心理压力为有据场景（蒲松龄“七似”）；事件与数值为游戏化。', en: 'Exam-hall anxiety is documented (Pu Songling’s “seven likenesses”); the event and numbers are game conventions.' } }
    },
    {
      id: 'lucky-idea', name: { zh: '文思泉涌', en: 'A rush of ideas' }, slots: ['D3D', 'D6D', 'D8D'], profiles: ['*'], weight: 1, tone: 'positive', kind: 'choice',
      trigger: { zh: '你盯着题面，忽然几个意思自己接上了：起、承、转、合像一条线。手比脑子还快。', en: 'Staring at the prompt, several ideas connect on their own: opening,承接, turn, close, like a single thread. Your hand is faster than your thought.' },
      options: [
        { id: 'write', label: { zh: '趁势写下去', en: 'Seize it and write' }, show: { zh: '下次写卷进度 +2 · 心神 −1', en: 'Next write progress +2 · Mind −1' }, effects: { nextWriteProgress: 2, mind: -1 }, result: { zh: '你顺着这股劲写下去，连字都比平日挺拔。', en: 'You ride the surge; even your characters stand straighter than usual.' } },
        { id: 'note', label: { zh: '先记提纲，稳住心神', en: 'Jot the outline and steady yourself' }, show: { zh: '构思 +1 · 心神 +2', en: 'Idea +1 · Mind +2' }, effects: { ideas: 1, mind: 2 }, result: { zh: '你把几个要点记在草稿纸上，心里有了底。好文章不怕慢一点。', en: 'You mark the main points on scratch paper; now you have ground under you. A good essay can afford to be slow.' } }
      ],
      basis: { kind: 'game', refs: [], note: { zh: '考场灵感为游戏化事件；不宣称“押中真题”。', en: 'Exam-hall inspiration is a game event; no claim of predicting a real prompt.' } }
    }
  ];

  /* ---------------------------------------------------------------- endings (11 canonical ids) */
  C.endings = [
    {
      id: 'tongshi-fail', seal: '止', bonus: 10, tone: 'fail',
      name: { zh: '童试止步', en: 'Stopped at the Entry Gate' },
      tagline: { zh: '你连号舍的门都没摸到', en: 'You never reached the cell' },
      body: { zh: '县、府、院三试未过，你仍是童生。史料没有留下全国统一的童试录取率，只留下生员的规模，与无数被挡在门外的人。', en: 'You did not pass the entry tests and remain a tongsheng. No national pass rate for this gate survives—only the size of the shengyuan body, and the many who never entered it.' },
      history: { zh: '童试无全国统一录取率；明中后期生员约 25–50 万。洪秀全约 1830–1843 年四次赴广州应童试（府试）未中生员，终生为童生。', en: 'There is no national pass rate for the entry examination; in the mid-to-late Ming there were roughly 250,000–500,000 shengyuan. Hong Xiuquan sat the entry-level prefectural test four times (c. 1830–1843), never became a shengyuan, and remained a tongsheng for life.' },
      sources: ['hong-xiuquan', 'guo2006'], people: ['hongxiuquan'],
      share: { title: { zh: '我停在了第一道门', en: 'I stopped at the first gate' }, fact: { zh: '童试无全国统一录取率；洪秀全四次童试落第，终生童生。', en: 'No national pass rate survives for the entry gate; Hong Xiuquan failed it four times.' } },
      next: { zh: '下次：对句先看词性与结构是否成对——「青砖」对「白纸」，「听」对「写」。', en: 'Next time: check word class and structure first—bricks pair with paper, listening with writing.' },
      evidence: { kind: 'mixed', note: { zh: '对句判定为游戏化；童试口径与洪秀全事实有据。', en: 'The couplet check is a game convention; the entry-gate framing and Hong Xiuquan facts are documented.' } }
    },
    {
      id: 'kekao-fail', seal: '止', bonus: 20, tone: 'fail',
      name: { zh: '科考止步', en: 'Stopped at the Qualifying Test' },
      tagline: { zh: '有生员之名，无乡试之票', en: 'A licentiate’s name, without a ticket to the provincial hall' },
      body: { zh: '你已有生员的名分，却在科考破题上落了“下等”，拿不到乡试的入场券。科考是乡试前的资格考——有人在这里停了很多年。', en: 'You hold the status of shengyuan, but a lower-grade opening in the qualifying test leaves you without a ticket to the provincial examination. Some candidates stopped at this gate for years.' },
      history: { zh: '科考是乡试的资格考。明代科考录取约 10%（8%–11%，郭培贵 2006）；清代无可靠统计。本关判定为游戏化设定，不是历史概率。', en: 'The qualifying test screened candidates for the provincial examination. In the Ming the pass rate was about 10% (8%–11%, Guo Peigui 2006); no reliable Qing figure exists. This check is a game convention, not a historical probability.' },
      sources: ['guo2006', 'dianshi-rank'], people: ['blank-page'],
      share: { title: { zh: '有生员之名，无乡试之票', en: 'A licentiate’s name, no ticket to the provincial hall' }, fact: { zh: '明代科考约 10%（8%–11%）；清代无可靠统计。', en: 'Ming qualifying test c. 10% (8%–11%); no reliable Qing figure.' } },
      next: { zh: '下次：破题先抓题眼（如「喻」字），用两句话点破，不要泛泛议论或复述题面。', en: 'Next time: find the pivot first (here, 喻), then open in two lines—do not generalise or repeat the prompt.' },
      evidence: { kind: 'mixed', note: { zh: '破题评分与止步条件为游戏化；科考口径有据。', en: 'Opening grading and the stop condition are game conventions; the qualifying-test framing is documented.' } }
    },
    {
      id: 'collapse-body', seal: '病', bonus: 15, tone: 'fail',
      name: { zh: '病倒号舍', en: 'Collapsed in the Cell' },
      tagline: { zh: '身体先交了白卷', en: 'The body handed in first' },
      body: { zh: '巡场的人把你扶出号舍；烛还亮着，卷子停在半途。号舍约 1.3–1.4 平方米，九天六夜，吃睡写都在这一格。你的身体先于卷子停下。', en: 'They carry you out of the cell; the candle still burns and the paper stops halfway. A cell is about 1.3–1.4 m², and for nine days and six nights you eat, sleep and write in it. Your body stopped before the paper did.' },
      history: { zh: '道光二年壬午科浙江乡试，林则徐记“昨日士子病者数人，于今晨扶出，幸俱无故”。号舍湿热、夜凉、饮食不洁，病倒并不罕见；触发与数值为游戏化。', en: 'At the 1822 Zhejiang provincial examination Lin Zexu recorded that several candidates had fallen ill and were carried out. Damp heat, cold nights and poor food made collapse no rarity; triggers and numbers are game conventions.' },
      sources: ['lin-zexu-rinwu', 'cctv-jiangnan'], people: ['blank-page'],
      share: { title: { zh: '身体先交了白卷', en: 'The body handed in first' }, fact: { zh: '号舍约 1.3–1.4 m²，九天六夜吃睡写都在这一格。', en: 'A cell of about 1.3–1.4 m², for nine days and six nights.' } },
      next: { zh: '下次：体力低于 35 就别再熬夜；「歇息」「饮食」「求医」比多写一页更值。', en: 'Next time: do not burn the candle below 35 body; rest, food and medicine are worth more than one more page.' },
      evidence: { kind: 'mixed', note: { zh: '人物与场景有据；早退触发与数值为游戏化。', en: 'Setting is documented; the early-exit trigger and numbers are game conventions.' } }
    },
    {
      id: 'collapse-mind', seal: '竭', bonus: 15, tone: 'fail',
      name: { zh: '心神耗尽', en: 'Mind Spent' },
      tagline: { zh: '人还在号舍，心已离场', en: 'The body stayed; the mind left first' },
      body: { zh: '你盯着题面，笔悬在半空，一个字也落不下去。更鼓、雨声、邻号的咳嗽、写不完的卷——这台机器会把人磨到尽头。这不是意志力的判决。', en: 'You stare at the prompt, brush suspended, and not one character will fall. The drum, the rain, a neighbour’s cough, the unfinished paper—the machine grinds people to their limit. This is not a verdict on your will.' },
      history: { zh: '蒲松龄《聊斋志异·王子安》写考生入场到落榜“七似”；缪莲仙诗写号舍失眠与更鼓。文学与记述，不是统计；号舍没有“崩溃”这一栏，只有“未终场”。', en: 'Pu Songling’s “Prince An” describes the “seven likenesses” of a candidate from entering the hall to failing; Miao Lianxian’s poems record sleeplessness and the watch-drum. Literature and testimony, not statistics.' },
      sources: ['njiemuseum-shihua', 'cctv-jiangnan'], people: ['blank-page'],
      share: { title: { zh: '人还在号舍，心已离场', en: 'The body stayed; the mind left first' }, fact: { zh: '号舍没有“崩溃”这一栏，只有“未终场”。', en: 'The register has no column for “breakdown”—only “did not finish.”' } },
      next: { zh: '下次：心神低于 35 时选「静坐」或「安睡」；熬夜一次扣 10 点心神。', en: 'Next time: below 35 mind, choose “sit quietly” or “sleep”; a night of writing costs 10 mind.' },
      evidence: { kind: 'mixed', note: { zh: '心理压力与“七似”有据；触发与数值为游戏化，不污名化精神健康。', en: 'Exam pressure and the “seven likenesses” are documented; the trigger and numbers are game conventions and do not stigmatise mental health.' } }
    },
    {
      id: 'paper-unfinished', seal: '缺', bonus: 25, tone: 'fail',
      name: { zh: '卷未完成', en: 'The Paper Stops Halfway' },
      tagline: { zh: '没有写完的卷子，不会成为朱卷', en: 'An unfinished paper never becomes a vermilion copy' },
      body: { zh: '你撑到了最后一天，但卷面不到完卷线。未完成、欠卷的卷子不誊录、不入榜；在档案里，它只留下一句“未终场”。', en: 'You lasted to the last day, but the paper falls short of the completion line. An unfinished paper is not copied and not ranked; in the record it leaves only “did not finish.”' },
      history: { zh: '道光二年浙江乡试，首场贴出 18 名皆曳白不完，二场 7 名、三场 15 名（林则徐《壬午日记》）。完卷是科举的基本门槛；本题“完卷线 60”为游戏化设定。', en: 'In 1822, 18 candidates were posted out of the first session for blank or unfinished papers, 7 out of the second and 15 out of the third (Lin Zexu’s diary). Completing the paper was a basic threshold; the “completion line 60” is a game convention.' },
      sources: ['lin-zexu-rinwu', 'shang-yanliu'], people: ['blank-page'],
      share: { title: { zh: '没有写完的卷子，不会成为朱卷', en: 'An unfinished paper never becomes a vermilion copy' }, fact: { zh: '道光二年浙江乡试首场贴出 18 名，皆曳白不完。', en: 'In 1822, 18 candidates were posted out of the first session for blank or unfinished papers.' } },
      next: { zh: '下次：卷面要到 60 才完卷；每场目标 20/40/60，写卷日尽量选「写卷」。', en: 'Next time: reach 60 to complete; session targets are 20/40/60—choose “write” on writing days.' },
      evidence: { kind: 'mixed', note: { zh: '不完卷/贴出有据；完卷线与数值为游戏化。', en: 'Unfinished papers and posting-out are documented; the completion line and numbers are game conventions.' } }
    },
    {
      id: 'xiangshi-fail', seal: '落第', bonus: 40, tone: 'fail',
      name: { zh: '榜外 · 乡试落第', en: 'Outside the List' },
      tagline: { zh: '榜上无名，榜外有名字', en: 'No name on the list. A name beyond it.' },
      body: { zh: '你写完了三场，名字却不在榜上。1,000 个点里那少数亮起的点没有你。落第是绝大多数人的结局；它不是你的全部——榜外还有另一张名单。', en: 'You finished three sessions, and your name is not on the list. Among a thousand dots only a few light up, and none of them is you. Failure is most people’s ending; it is not the whole of you—there is another list beyond this one.' },
      history: { zh: '道光年间浙江乡试解额 94 名，伍跃按约一万人估算约 0.94%（估算，非实录应试人数、非全国平均、非个人概率）。落第者多不载于史。', en: 'Zhejiang under Daoguang had 94 provincial places; Wu Yue estimated about 0.94% on an assumed 10,000 candidates—an estimate, not an actual count, not a national average, not your odds. Most who failed never entered the record.' },
      sources: ['wu2016', 'yuan-hongdao-xuwei', 'zizhitongjian'], people: ['pusongling', 'xuwei', 'huangchao'],
      share: { title: { zh: '榜上无名，榜外有名字', en: 'No name on the list. A name beyond it.' }, fact: { zh: '道光浙江乡试约 0.94%（估算，按约一万人计）；落第是常态。', en: 'Zhejiang under Daoguang: c. 0.94% on an assumed 10,000 candidates; failure was the norm.' } },
      next: { zh: '下次：破题抓题眼、写卷稳住节奏、少熬夜；把卷质与卷面一起堆上去。', en: 'Next time: seize the pivot, steady your writing rhythm, sleep more, and lift both paper and quality together.' },
      evidence: { kind: 'mixed', note: { zh: '0.94% 口径与人物有据；结局由表现分决定，非抽签。', en: 'The 0.94% framing and people are documented; the ending is decided by performance, not a draw.' } }
    },
    {
      id: 'juren-silence', seal: '举人', bonus: 65, tone: 'juren',
      name: { zh: '举人 · 史料沉默', en: 'Juren · The Record Falls Silent' },
      tagline: { zh: '名字在榜上，档案在更高处沉默', en: 'Your name is on the list; the record falls silent above it' },
      body: { zh: '你的名字在桂榜上，你成了举人——这是真的。你没有再赴会试；再往前，清代会试没有可靠的录取数字，本作不编。举人已具备选官资格，人生并非只有一条路。', en: 'Your name is on the Gui list: you are a juren—that much the record gives. You did not go on to the metropolitan examination; beyond it, no reliable Qing pass rate survives, and none is invented here. A juren already held a route to office; a life has more than one road.' },
      history: { zh: '乡试中举称举人，第一名称解元；举人可赴京会试（公车）。清代会试无可靠统计；左宗棠三次会试不第，后以举人入仕，收复新疆、兴办洋务。', en: 'Those who passed the provincial examination were juren; the first was jieyuan. Juren could travel to the capital for the metropolitan examination. No reliable Qing metropolitan rate exists; Zuo Zongtang failed it three times, entered office as a juren, and later recovered Xinjiang and promoted modern industry.' },
      sources: ['wu2016', 'qingshigao-zuozongtang'], people: ['zuozongtang'],
      share: { title: { zh: '名字在榜上，档案在更高处沉默', en: 'A name on the list; silence above it' }, fact: { zh: '清代会试无可靠录取统计；本作不编数字。', en: 'No reliable Qing metropolitan pass rate exists; none is invented here.' } },
      next: { zh: '下次：若想再往前，可在中举后选“赴京会试”；那一段是制度剧本/游戏化判定，不是历史统计。', en: 'Next time: after passing, choose “go to the capital” to go further—that stretch is a game scenario, not a historical rate.' },
      evidence: { kind: 'mixed', note: { zh: '中举与史料沉默有据；中举线为游戏化映射。', en: 'The juren status and the archival silence are documented; the pass line is a game mapping.' } }
    },
    {
      id: 'huishi-fail', seal: '止', bonus: 65, tone: 'juren',
      name: { zh: '会试落第 · 仍是举人', en: 'Failed the Metropolitan Exam—Still a Juren' },
      tagline: { zh: '会试榜上无名，仍是举人', en: 'No name on the metropolitan list—still a juren' },
      body: { zh: '乡试榜上有你，会试榜上没有。你仍是举人——这不是回到原点。再往上，清代会试没有可靠统计；明代平均约 8.6%，也只是一个平均值，不是你的判决。', en: 'Your name was on the provincial list, not on the metropolitan one. You are still a juren—this is not back to the start. Above this, no reliable Qing rate survives; the Ming average of about 8.6% is an average, not a verdict on you.' },
      history: { zh: '会试中式称贡士；会试落第仍是举人。左宗棠三次会试不第，后以举人入仕。会试门槛与加分为游戏化设定；清代会试无可靠统计。', en: 'Those who passed the metropolitan examination were gongshi; failing it still left one a juren. Zuo Zongtang failed three times and entered office as a juren. The metropolitan threshold and bonuses are game conventions; no reliable Qing rate exists.' },
      sources: ['qingshigao-zuozongtang', 'guo2006', 'zizhitongjian'], people: ['zuozongtang', 'huangchao'],
      share: { title: { zh: '会试榜上无名，仍是举人', en: 'No metropolitan place—still a juren' }, fact: { zh: '清代会试无可靠统计；明代会试平均约 8.6%（郭培贵 2006）。', en: 'No reliable Qing metropolitan rate; the Ming average was about 8.6% (Guo Peigui 2006).' } },
      next: { zh: '下次：会试策问先立权衡标准再落主张；殿试不黜落，稳住卷面即可。', en: 'Next time: in the policy question, set a criterion before taking a position; the palace exam eliminates no one.' },
      evidence: { kind: 'mixed', note: { zh: '会试制度与人物有据；门槛/加分为游戏化；清 profile 标“制度剧本”。', en: 'Metropolitan institutions and figures are documented; thresholds/bonuses are game conventions; Qing profiles are labelled a game scenario.' } }
    },
    {
      id: 'jinshi', seal: '进士', bonus: 85, tone: 'jinshi',
      name: { zh: '进士', en: 'Jinshi' },
      tagline: { zh: '名字写进了金榜', en: 'Your name is written into the Golden List' },
      body: { zh: '你成了贡士；殿试不黜落，只排名——你已是进士，二甲赐进士出身，三甲赐同进士出身。金榜给了你一个起点，它没有替你写好之后的路。', en: 'You became a gongshi; the palace examination ranks without eliminating. You are a jinshi—second class or third class. The Golden List gave you a starting point; it did not script what came after.' },
      history: { zh: '殿试不黜落、只排名：自北宋嘉祐二年（1057）起，明清沿之；一甲三名：状元、榜眼、探花。进士不等于高官；孟郊 46 岁登第，一生寒素，官位不高。', en: 'From 1057 the palace examination ranked without eliminating; the Ming and Qing followed it. The first class had three: zhuangyuan, bangyan, tanhua. A jinshi was not necessarily a high official: Meng Jiao passed at 46, lived plainly and held minor posts.' },
      sources: ['dianshi-rank', 'mengjiao', 'zhangjian'], people: ['mengjiao', 'zhangjian'],
      share: { title: { zh: '名字写进了金榜', en: 'A name written into the Golden List' }, fact: { zh: '殿试不黜落、只排名：自 1057 年起，明清沿之。', en: 'The palace examination ranked without eliminating from 1057 onward.' } },
      next: { zh: '下次：想冲一甲，把乡试 P 推到一甲线附近；殿试短幕选最切题旨的策论。', en: 'Next time: aim for the first class by pushing P toward the yijia line and choosing the best-grounded policy answer.' },
      evidence: { kind: 'mixed', note: { zh: '殿试制度与人物有据；名次判定为游戏化；清 profile 会试段为制度剧本。', en: 'Palace-exam institutions and figures are documented; ranking checks are game conventions; Qing metropolitan stretch is a game scenario.' } }
    },
    {
      id: 'yijia', seal: '一甲', bonus: 100, tone: 'jinshi',
      name: { zh: '一甲 · 榜眼 / 探花', en: 'First Class · Bangyan or Tanhua' },
      tagline: { zh: '一甲 · 金榜最前面的一列', en: 'First class—the front row of the Golden List' },
      body: { zh: '一甲三名：状元、榜眼、探花；你在最前面的一列里。金榜给了你最高的刻度之一，却没有替你写好之后的路。这是被放大的个体，不是统计样本。', en: 'Three names make the first class: zhuangyuan, bangyan, tanhua—and you are among them. The list gave you one of its highest marks; it did not script what followed. This is an amplified individual, not a statistical sample.' },
      history: { zh: '殿试只排名、不黜落；一甲三名：状元、榜眼、探花。商辂宣德十年浙江乡试第一，正统十年会试、殿试皆第一（旧史称三元）；文天祥 1256 状元，宋亡起兵抗元。金榜给起点，人把它走成另一种结局。', en: 'The palace examination ranked without eliminating; the first class had three names. Shang Lu took first in the 1435 Zhejiang provincial examination and in both the 1445 metropolitan and palace examinations; Wen Tianxiang was zhuangyuan in 1256 and later raised troops against the Yuan. The list gave a starting point; people turned it into another ending.' },
      sources: ['dianshi-rank', 'mingshi-shanglu', 'songshi-wentianxiang'], people: ['shanglu', 'wentianxiang'],
      share: { title: { zh: '一甲 · 金榜最前面的一列', en: 'First class—the front row of the Golden List' }, fact: { zh: '一甲三名：状元、榜眼、探花；殿试只排名、不黜落。', en: 'Three names in the first class; the palace exam ranked without eliminating.' } },
      next: { zh: '下次：只差一步——把 P 再推高到状元线，或换一个 profile 再走一遭。', en: 'Next time: one step short—push P to the zhuangyuan line, or try another profile.' },
      evidence: { kind: 'mixed', note: { zh: '殿试制度与人物有据；名次判定为游戏化；清 profile 会试段为制度剧本。', en: 'Palace-exam institutions and figures are documented; ranking checks are game conventions; Qing metropolitan stretch is a game scenario.' } }
    },
    {
      id: 'zhuangyuan', seal: '状元', bonus: 100, tone: 'jinshi',
      name: { zh: '状元', en: 'Zhuangyuan' },
      tagline: { zh: '金榜最高处，也只是起点', en: 'The top of the list is still only a starting point' },
      body: { zh: '殿试一甲第一名。金榜给了你最高的刻度，却没有替你写好之后的路——“春风得意”只是片刻，不是全部。这是被放大的个体，不是统计样本。', en: 'First in the first class of the palace examination. The list gave you its highest mark; it did not script the rest. “Spring breeze” is a moment, not a life. This is an amplified individual, not a statistical sample.' },
      history: { zh: '殿试只排名、不黜落；一甲三名：状元、榜眼、探花。文天祥 1256、商辂 1445（旧史称三元）、张謇 1894、刘春霖 1904 末科状元；1905 年科举废止，金榜成为历史。', en: 'The palace examination ranked without eliminating; the first class had three names. Wen Tianxiang (1256), Shang Lu (1445), Zhang Jian (1894) and Liu Chunlin (1904), the last zhuangyuan; the examination was abolished in 1905 and the Golden List became history.' },
      sources: ['ntmofa-liu', 'fhac', 'dianshi-rank', 'songshi-wentianxiang'], people: ['wentianxiang', 'liuchunlin'],
      share: { title: { zh: '状元 · 金榜最高处，也只是起点', en: 'Zhuangyuan—the top of the list is still a start' }, fact: { zh: '刘春霖 1904 末科状元；一年后科举废止。', en: 'Liu Chunlin was the last zhuangyuan in 1904; the examination was abolished a year later.' } },
      next: { zh: '下次：换一个 profile 或家世，看看同一台机器对另一种出身意味着什么。', en: 'Next time: try another profile or family, and see what the same machine means for a different start.' },
      evidence: { kind: 'mixed', note: { zh: '殿试制度与人物有据；名次判定为游戏化；清 profile 会试段为制度剧本。', en: 'Palace-exam institutions and figures are documented; ranking checks are game conventions; Qing metropolitan stretch is a game scenario.' } }
    }
  ];

  /* ---------------------------------------------------------------- people cards */
  C.people = [
    { id: 'pusongling', kind: 'outside', name: { zh: '蒲松龄', en: 'Pu Songling' }, era: { zh: '清 · 1640–1715', en: 'Qing · 1640–1715' }, role: { zh: '小说家 · 《聊斋志异》作者', en: 'Novelist; author of Liaozhai Zhiyi' },
      story: { zh: '十九岁在县、府、道试名列第一，成为生员；此后屡试不第；七十一岁循例成为岁贡生。考场没有给他举人的名分，他却在《聊斋志异》里写下了另一份名单，和一篇《王子安》，把考生入场到落第的七种神情写得比任何统计都细。', en: 'At nineteen he placed first in the county, prefectural and college tests and became a shengyuan; afterwards he failed the higher examinations again and again, becoming a gongsheng under the regular rule only at seventy-one. The hall gave him no juren’s name; in Liaozhai Zhiyi—and in “Prince An”—he wrote another list, and seven likenesses of a candidate from the gate to failure.' },
      sources: ['wu2016', 'njiemuseum-shihua'], seal: '外' },
    { id: 'xuwei', kind: 'outside', name: { zh: '徐渭', en: 'Xu Wei' }, era: { zh: '明 · 1521–1593', en: 'Ming · 1521–1593' }, role: { zh: '书画家、诗人 · 幕僚', en: 'Painter, calligrapher, poet; adviser' },
      story: { zh: '袁宏道《徐文长传》说他“然数奇，屡试辄蹶”；后来入胡宗宪幕，幕主倒台后人生急转直下，却以书画与诗文名世。考场没有收下他，后世把他写进了另一部艺术史。', en: 'Yuan Hongdao’s biography says “his luck was poor; again and again he sat and stumbled.” He later served on Hu Zongxian’s staff; after his patron fell his life collapsed, yet he became famous as a painter, calligrapher and writer. The hall did not take him in; later ages wrote him into another history—of art.' },
      sources: ['yuan-hongdao-xuwei'], seal: '外' },
    { id: 'huangchao', kind: 'outside', name: { zh: '黄巢', en: 'Huang Chao' }, era: { zh: '唐 · 9 世纪', en: 'Tang · 9th century' }, role: { zh: '唐末起义领袖 · 屡举进士不第', en: 'Late-Tang rebel leader; repeatedly failed the jinshi' },
      story: { zh: '《资治通鉴》只用六个字记下他的科举经历：“屡举进士不第”，随后是“遂为盗”。后来他成为唐末起义领袖，攻入长安。唐代进士科不是明清的五道门；落第与起义之间，隔着唐末的财政、藩镇与灾荒，不是一条简单的因果线。', en: 'The Zizhi Tongjian spends six characters on his examinations: “repeatedly failed the jinshi”—then, “and turned to banditry.” He later became a rebel leader and entered Chang’an. The Tang jinshi was not the Ming–Qing five gates; between failure and rebellion lay the fiscal collapse, warlordism and famine of the late Tang—not a simple causal line.' },
      sources: ['zizhitongjian'], seal: '外' },
    { id: 'zuozongtang', kind: 'outside', name: { zh: '左宗棠', en: 'Zuo Zongtang' }, era: { zh: '清 · 1812–1885', en: 'Qing · 1812–1885' }, role: { zh: '晚清重臣 · 收复新疆、兴办洋务', en: 'Late-Qing statesman; recovered Xinjiang, promoted modern industry' },
      story: { zh: '三次会试不第，后以举人身份入仕；收复新疆、兴办洋务，成为晚清重臣。金榜上没有他的名字，历史的版图上却有。这不是“落榜更好”的证明：大多数落榜者没有留下名字，左宗棠只有一个。', en: 'He failed the metropolitan examination three times and entered office as a juren; he later recovered Xinjiang and promoted modern industry, becoming a leading late-Qing statesman. His name is not on the Golden List; it is on the map. This does not prove failure is better: most who failed left no name; there was only one Zuo Zongtang.' },
      sources: ['qingshigao-zuozongtang'], seal: '外' },
    { id: 'hongxiuquan', kind: 'outside', name: { zh: '洪秀全', en: 'Hong Xiuquan' }, era: { zh: '清 · 1814–1864', en: 'Qing · 1814–1864' }, role: { zh: '太平天国运动领袖 · 童试四次落第', en: 'Leader of the Taiping movement; failed the entry test four times' },
      story: { zh: '约 1830–1843 年，四次赴广州应童试（府试）落第，终生为童生。后来他领导太平天国运动。不是乡试落第——他连生员都没有考中。落榜只是他漫长道路上的一个节点，远不是全部解释。', en: 'Between about 1830 and 1843 he went to Guangzhou four times to sit the entry-level prefectural test and never became a shengyuan, remaining a tongsheng all his life. He later led the Taiping movement. This was not a provincial-examination failure—he never even became a licentiate. Failure was one node on a long road, not the whole explanation.' },
      sources: ['hong-xiuquan'], seal: '外' },
    { id: 'mengjiao', kind: 'gold', name: { zh: '孟郊', en: 'Meng Jiao' }, era: { zh: '唐 · 751–814', en: 'Tang · 751–814' }, role: { zh: '进士 · 诗人，《登科后》作者', en: 'Jinshi; poet, author of “After Passing the Examination”' },
      story: { zh: '贞元十二年（796）登进士第，写下“春风得意马蹄疾，一日看尽长安花”。那是成功者的时间感；但他登第时已不再年轻，一生寒素，官位不高——“春风得意”是片刻，不是全部。', en: 'He passed the jinshi in 796 and wrote: “Elated by the spring breeze, my horse’s hooves fly; in a single day I see all of Chang’an’s flowers.” That is the time-sense of success—but he was no longer young, lived plainly and held minor posts. The spring breeze was a moment, not a life.' },
      sources: ['mengjiao', 'mengjiao-bio'], seal: '第' },
    { id: 'zhangjian', kind: 'gold', name: { zh: '张謇', en: 'Zhang Jian' }, era: { zh: '清 · 1853–1926', en: 'Qing · 1853–1926' }, role: { zh: '状元 · 实业家、教育家', en: 'Zhuangyuan; industrialist and educator' },
      story: { zh: '光绪二十年（1894）中状元。此后他没有停在官场，而是转向实业与教育，成为近代实业家、教育家——金榜给了他起点，他用它做了另一件事。', en: 'Zhuangyuan in 1894. He did not stay in office; he turned to industry and education and became a leading modern industrialist and educator. The list gave him a starting point; he used it for something else.' },
      sources: ['zhangjian'], seal: '第' },
    { id: 'shanglu', kind: 'gold', name: { zh: '商辂', en: 'Shang Lu' }, era: { zh: '明 · 1414–1486', en: 'Ming · 1414–1486' }, role: { zh: '三元及第 · 乡试、会试、殿试皆第一（旧史称）', en: 'First in all three: provincial, metropolitan and palace (as old histories put it)' },
      story: { zh: '宣德十年（1435）浙江乡试第一，正统十年（1445）会试、殿试皆第一——旧史称明代三试第一者仅商辂一人（明代另有黄观三试第一之说，因靖难被除名）。金榜给了他最高的刻度，却没有替他写好之后的仕途起落。', en: 'First in the 1435 Zhejiang provincial examination and first in both the 1445 metropolitan and palace examinations—old histories call him the only Ming figure to take first in all three (another, Huang Guan, is also cited but was purged after the Jingnan war). The list gave him its highest mark; it did not script his later rise and fall in office.' },
      sources: ['mingshi-shanglu', 'sinica-shanglu'], seal: '第' },
    { id: 'wentianxiang', kind: 'gold', name: { zh: '文天祥', en: 'Wen Tianxiang' }, era: { zh: '南宋 · 1236–1283', en: 'Southern Song · 1236–1283' }, role: { zh: '状元 · 宋末抗元者', en: 'Zhuangyuan; resistance leader' },
      story: { zh: '宝祐四年（1256）殿试第一。宋亡之际，他散尽家财起兵抗元，兵败被执，始终不肯降——金榜给了他一个起点，他把它走成了另一种结局。', en: 'First in the 1256 palace examination. When the Song fell he raised troops against the Yuan, was captured, and refused to surrender—the list gave him a starting point; he turned it into a different kind of ending.' },
      sources: ['songshi-wentianxiang'], seal: '第' },
    { id: 'liuchunlin', kind: 'gold', name: { zh: '刘春霖', en: 'Liu Chunlin' }, era: { zh: '清 · 1872–1944', en: 'Qing · 1872–1944' }, role: { zh: '末科状元 · 中国最后一位状元', en: 'Last zhuangyuan in Chinese history' },
      story: { zh: '光绪三十年（1904）甲辰科状元，也是中国历史上最后一位状元。一年之后，延续约一千三百年的科举被废止；他的名字，成了金榜的最后一页。', en: 'Zhuangyuan of the 1904 jiachen examination—the last zhuangyuan in Chinese history. A year later the examination, roughly 1,300 years old, was abolished; his name became the last page of the Golden List.' },
      sources: ['ntmofa-liu', 'fhac'], seal: '第' },
    { id: 'blank-page', kind: 'blank', name: { zh: '空白页 · 无名者', en: 'The Blank Page' }, era: { zh: '任何一科', en: 'Any sitting' }, role: { zh: '档案里没有留下名字的人', en: 'Those whose names never entered the record' },
      story: { zh: '落榜者的卷子几乎都被时间抹掉了。能读到的朱卷，大多是成功者的档案；《清代朱卷集成》收录的 8,235 份朱卷，是从这条链里留下来的少数。这一页不编造名字——它只提醒你，空白也是史料。', en: 'The papers of those who failed were largely erased by time. Most surviving vermilion copies are the archives of the successful; the 8,235 copies in Qingdai Zhujuan Jicheng are the few that came down this chain. This page invents no name—it only reminds you that blankness, too, is evidence.' },
      sources: ['zhujuan', 'shang-yanliu'], seal: '缺' }
  ];

  /* ---------------------------------------------------------------- huishi / dianshi (short choice scenes) */
  C.huishi = [
    {
      id: 'huishi-ming', set: 'ming',
      title: { zh: '会试 · 春闱策问', en: 'The Metropolitan Examination · a policy question' },
      prompt: { zh: '策问：今岁河决，漕运阻滞，库帑有限。子以为当先治河、先通漕，抑或先赈灾？', en: 'Policy question: this year the river has broken its banks, grain transport is blocked, and the treasury is thin. Should you first tame the river, open the transport, or relieve the stricken?' },
      options: [
        { text: { zh: '先赈灾安民，再以工代赈修河通漕', en: 'Relieve the people first, then use relief works to repair the river and reopen transport' }, grade: 'upper', bonus: 20, feedback: { zh: '先安民、再以工代赈，缓急与财用相济，策有本末。上等。', en: 'People first, then relief works: urgency and treasury are reconciled, and the policy has a root and a branch. Upper grade.' } },
        { text: { zh: '先通漕以济京师，河工徐图', en: 'Open grain transport to feed the capital first; plan river works later' }, grade: 'middle', bonus: 12, feedback: { zh: '先通漕有现实考虑，但河不治则漕终难久通。中等。', en: 'Reopening transport is practical, but without river works it cannot last. Middle grade.' } },
        { text: { zh: '先治河，漕运暂改海运', en: 'Tame the river first; shift grain transport to the sea for now' }, grade: 'middle', bonus: 12, feedback: { zh: '改海运可解一时之急，然海道风险与旧制阻力未及细论。中等。', en: 'Sea transport eases the moment, but its risks and institutional resistance go undiscussed. Middle grade.' } },
        { text: { zh: '严催州县，限期完漕', en: 'Press the prefectures hard to meet the grain quota on time' }, grade: 'lower', bonus: 4, feedback: { zh: '只催州县而不问河、灾，是责其不能而予其无具。下等。', en: 'Pressing the prefectures without addressing river or famine demands results without means. Lower grade.' } }
      ],
      source: 'guo2006',
      basis: { kind: 'game', refs: ['guo2006'], note: { zh: '策问为游戏化拟题，非真实会试题；明代会试洪武至万历中平均约 8.6%，本幕不按其抽签。', en: 'A game-composed policy question, not a real metropolitan prompt. The Ming metropolitan average was about 8.6% (Hongwu–mid-Wanli); this scene is not a draw on that rate.' } }
    },
    {
      id: 'huishi-qing', set: 'qing',
      title: { zh: '会试 · 春闱策问（制度剧本）', en: 'The Metropolitan Examination · a policy question (game scenario)' },
      prompt: { zh: '策问：今岁河决，漕运阻滞，库帑有限。子以为当先治河、先通漕，抑或先赈灾？', en: 'Policy question: this year the river has broken its banks, grain transport is blocked, and the treasury is thin. Should you first tame the river, open the transport, or relieve the stricken?' },
      options: [
        { text: { zh: '先赈灾安民，再以工代赈修河通漕', en: 'Relieve the people first, then use relief works to repair the river and reopen transport' }, grade: 'upper', bonus: 20, feedback: { zh: '先安民、再以工代赈，缓急与财用相济，策有本末。上等。', en: 'People first, then relief works: urgency and treasury are reconciled, and the policy has a root and a branch. Upper grade.' } },
        { text: { zh: '先通漕以济京师，河工徐图', en: 'Open grain transport to feed the capital first; plan river works later' }, grade: 'middle', bonus: 12, feedback: { zh: '先通漕有现实考虑，但河不治则漕终难久通。中等。', en: 'Reopening transport is practical, but without river works it cannot last. Middle grade.' } },
        { text: { zh: '先治河，漕运暂改海运', en: 'Tame the river first; shift grain transport to the sea for now' }, grade: 'middle', bonus: 12, feedback: { zh: '改海运可解一时之急，然海道风险与旧制阻力未及细论。中等。', en: 'Sea transport eases the moment, but its risks and institutional resistance go undiscussed. Middle grade.' } },
        { text: { zh: '严催州县，限期完漕', en: 'Press the prefectures hard to meet the grain quota on time' }, grade: 'lower', bonus: 4, feedback: { zh: '只催州县而不问河、灾，是责其不能而予其无具。下等。', en: 'Pressing the prefectures without addressing river or famine demands results without means. Lower grade.' } }
      ],
      source: 'wu2016',
      basis: { kind: 'game', refs: ['qingshigao-zuozongtang', 'wu2016'], note: { zh: '清代会试无可靠录取统计；本幕为制度剧本/游戏化判定，非历史统计。', en: 'No reliable Qing metropolitan pass rate survives; this is a game scenario, not a historical statistic.' } }
    }
  ];
  C.dianshi = [
    {
      id: 'dianshi-ming', set: 'ming',
      title: { zh: '殿试 · 对策', en: 'The Palace Examination · a response' },
      prompt: { zh: '殿试策问：为治之道，当以何为先？殿试只弥封、不誊录，卷面是你亲笔。', en: 'Palace question: in the art of government, what comes first? The palace paper is sealed but not recopied—the hand on the page is your own.' },
      options: [
        { text: { zh: '正心诚意，以身为天下先', en: 'Rectify the heart and will; make your own person the realm’s first example' }, grade: 'upper', bonus: 20, feedback: { zh: '从君心立论，纲举目张，且合殿试对策体。上等。', en: 'It grounds governance in the ruler’s heart, sets the frame, and suits the palace response. Upper grade.' } },
        { text: { zh: '循吏奉行，事归有司', en: 'Let competent officials carry out policy; leave affairs to the offices' }, grade: 'middle', bonus: 12, feedback: { zh: '重吏治与执行，切实可行，惟少一层“本”的统摄。中等。', en: 'It values good administration and is workable, but lacks a unifying root. Middle grade.' } },
        { text: { zh: '广积财赋，充实府库', en: 'Accumulate revenue and fill the treasury' }, grade: 'middle', bonus: 12, feedback: { zh: '财用为治之要，然只言富而不言教与德，体段稍窄。中等。', en: 'Revenue matters, but wealth without teaching or virtue is a narrow frame. Middle grade.' } },
        { text: { zh: '严刑峻法，使民畏之', en: 'Make the law severe so that the people fear it' }, grade: 'lower', bonus: 4, feedback: { zh: '以刑为治，非殿试对策所尚；且未及教化与民生。下等。', en: 'Rule by punishment is not what a palace response should recommend; it ignores teaching and livelihood. Lower grade.' } }
      ],
      source: 'dianshi-rank',
      basis: { kind: 'game', refs: ['dianshi-rank', 'shang-yanliu'], note: { zh: '殿试不黜落、只排名，只弥封不誊录；对策为游戏化拟题，名次由游戏化判定。', en: 'The palace examination ranked without eliminating; it was sealed but not recopied. The question is game-composed; the ranking is a game check.' } }
    },
    {
      id: 'dianshi-qing', set: 'qing',
      title: { zh: '殿试 · 对策（制度剧本）', en: 'The Palace Examination · a response (game scenario)' },
      prompt: { zh: '殿试策问：为治之道，当以何为先？殿试只弥封、不誊录，卷面是你亲笔。', en: 'Palace question: in the art of government, what comes first? The palace paper is sealed but not recopied—the hand on the page is your own.' },
      options: [
        { text: { zh: '正心诚意，以身为天下先', en: 'Rectify the heart and will; make your own person the realm’s first example' }, grade: 'upper', bonus: 20, feedback: { zh: '从君心立论，纲举目张，且合殿试对策体。上等。', en: 'It grounds governance in the ruler’s heart, sets the frame, and suits the palace response. Upper grade.' } },
        { text: { zh: '循吏奉行，事归有司', en: 'Let competent officials carry out policy; leave affairs to the offices' }, grade: 'middle', bonus: 12, feedback: { zh: '重吏治与执行，切实可行，惟少一层“本”的统摄。中等。', en: 'It values good administration and is workable, but lacks a unifying root. Middle grade.' } },
        { text: { zh: '广积财赋，充实府库', en: 'Accumulate revenue and fill the treasury' }, grade: 'middle', bonus: 12, feedback: { zh: '财用为治之要，然只言富而不言教与德，体段稍窄。中等。', en: 'Revenue matters, but wealth without teaching or virtue is a narrow frame. Middle grade.' } },
        { text: { zh: '严刑峻法，使民畏之', en: 'Make the law severe so that the people fear it' }, grade: 'lower', bonus: 4, feedback: { zh: '以刑为治，非殿试对策所尚；且未及教化与民生。下等。', en: 'Rule by punishment is not what a palace response should recommend; it ignores teaching and livelihood. Lower grade.' } }
      ],
      source: 'dianshi-rank',
      basis: { kind: 'game', refs: ['dianshi-rank', 'shang-yanliu'], note: { zh: '殿试不黜落、只排名为有据制度；清代会试段为制度剧本/游戏化判定；策问为拟题。', en: 'Ranking without elimination is documented; the Qing metropolitan stretch is a game scenario; the question is game-composed.' } }
    }
  ];

  /* ---------------------------------------------------------------- list (放榜) */
  C.list = {
    kicker: { zh: '乡试 · 桂榜', en: 'Provincial examination · the Cassia List' },
    title: { zh: '放榜', en: 'The List' },
    subtitle: { zh: '桂榜 / 乙榜 · 游戏化拟名，非真实金榜', en: 'The Gui list · game-composed names, not a historical list' },
    note: { zh: '榜上姓名为游戏化拟名，不与真实历史人物重合。乡试放榜史称桂榜（乙榜）；“金榜”特指殿试榜。清代大金榜为黄纸长卷、满汉合璧，本游戏仅示汉文，且非复刻。', en: 'All names are game-composed and do not correspond to real historical figures. The provincial list was called the Gui list; the “Golden List” is the palace list. The Qing Grand Golden List was a long yellow scroll in Manchu and Chinese; this is neither a copy nor a reconstruction.' },
    found: { zh: '榜上有你的名字', en: 'Your name is on the list' },
    notFound: { zh: '榜上没有你的名字', en: 'Your name is not on the list' },
    direct: { zh: '直接揭榜', en: 'Reveal my result' },
    hint: { zh: '在榜上找到你的名字并点选；也可以直接揭榜。', en: 'Find and click your name on the list—or reveal your result directly.' },
    directConfirm: { zh: '直接揭晓（跳过寻找）', en: 'Reveal directly (skip searching)' },
    tail: { zh: '以下空白', en: 'The rest is blank' },
    source: 'wu2016',
    surnames: ['沈', '陈', '周', '顾', '陆', '俞', '张', '王', '李', '赵', '孙', '吴', '徐', '朱', '胡', '林', '何', '高', '郭', '罗', '郑', '梁', '谢', '韩', '唐', '冯', '于', '董', '萧', '程'],
    givenNames: ['砚秋', '慕云', '清和', '景明', '之澜', '怀瑾', '书言', '望舒', '知远', '季常', '子安', '明远', '慎之', '玉堂', '鹤年', '行简', '星槎', '兰亭', '竹君', '春帆', '文渊', '允中', '立言', '守拙', '敬之', '云章', '焕然', '锡九', '镜湖', '梅生']
  };

  /* ---------------------------------------------------------------- tutorial / rules / share */
  C.tutorial = [
    { kicker: { zh: '01 · 抽身', en: '01 · Draw a start' }, title: { zh: '出身是抽的', en: 'Your start is drawn' }, body: { zh: '选时代与考区，抽籍贯与家世。家世不改变已刊录取率与中举线，只改变你带进考场的银两、体力、心神、道具与提示。', en: 'Pick an era and region, then draw a native place and a household. Family changes neither published rates nor the pass line; it changes the silver, strength, mind, items and hints you carry in.' } },
    { kicker: { zh: '02 · 九天', en: '02 · Nine days' }, title: { zh: '九天六夜，十八个行动', en: 'Nine days, eighteen actions' }, body: { zh: '每天昼、夜各选一个行动：写卷推进卷面，构思加卷质，歇息与安睡养体力心神。每场卷面目标 20 / 40 / 60，完卷线 60；体力或心神归零即止。', en: 'Each day and night you choose one action: writing advances the paper, planning builds quality, rest and sleep restore body and mind. Session targets are 20/40/60; the completion line is 60. If body or mind hits zero, the run ends.' } },
    { kicker: { zh: '03 · 四手', en: '03 · Four moves' }, title: { zh: '破题、写卷、避讳、应急', en: 'Opening, writing, checking, coping' }, body: { zh: '破题选两块最切题旨的句块；写卷在稳区落笔，快慢各有权衡；避讳圈出触讳或违式之处；号舍应急护卷、端坐、护烛。都可键盘与触屏完成，也都可在设置里开辅助。', en: 'Choose the two blocks that best open the prompt; strike the brush in the steady zone, balancing speed and quality; circle taboo or format faults; cope with rain, patrol and wind. All are keyboard- and touch-playable, and assisted modes are in settings.' } },
    { kicker: { zh: '04 · 放榜', en: '04 · The list' }, title: { zh: '表现分决定结局', en: 'Performance decides the ending' }, body: { zh: '科举分 0–1000 = 卷面 250 + 卷质 350 + 临场 200 + 身心策略 100 + 结局 100。中举由表现分 P 与各考区中举线决定；0.94% 只是历史参照，不是你的概率。中举后可止步举人，或赴京会试（清代为制度剧本/游戏化判定）。', en: 'Score 0–1000 = paper 250 + quality 350 + presence 200 + resilience 100 + ending 100. Passing is decided by performance P against your region’s line; 0.94% is historical context, not your odds. After passing, stop as a juren or go to the capital (for Qing profiles, a game scenario).' } }
  ];

  C.rules = {
    title: { zh: '规则与口径', en: 'Rules & framing' },
    lead: { zh: '这是一局 8–13 分钟的科举模拟。数值是游戏化设定；史实口径与局限见来源页。', en: 'One sitting takes 8–13 minutes. Numbers are game conventions; historical framing and limits are on the Sources page.' },
    items: [
      { k: { zh: '行动', en: 'Actions' }, v: { zh: '9 天 × 昼/夜，共 18 格；昼 6 选 1，夜 3 选 1。', en: '9 days × day/night = 18 turns; choose 1 of 6 by day, 1 of 3 by night.' } },
      { k: { zh: '卷面', en: 'Paper' }, v: { zh: '写卷推进；每场目标 20/40/60；第 9 天夜低于 60 即“卷未完成”。', en: 'Writing advances it; session targets 20/40/60; below 60 at the end = “unfinished.”' } },
      { k: { zh: '健康', en: 'Health' }, v: { zh: '体力或心神 ≤0 立即早退；生病每天扣体力、写卷更耗神；求医可清病。', en: 'Body or mind ≤0 ends the run at once; sickness drains body daily and makes writing costlier; a doctor clears it.' } },
      { k: { zh: '科举分', en: 'Score' }, v: { zh: '卷面 250 + 卷质 350 + 临场 200 + 身心/策略 100 + 结局 100；前四项为表现分 P（0–900）。', en: 'Paper 250 + quality 350 + presence 200 + resilience 100 + ending 100; the first four are performance P (0–900).' } },
      { k: { zh: '中举线', en: 'Pass line' }, v: { zh: '明 660 · 山东 690 · 浙江 730 · 江南 745；按历史参照率校准的游戏化映射，不是概率。', en: 'Ming 660 · Shandong 690 · Zhejiang 730 · Jiangnan 745; a game mapping calibrated to historical rates, not probabilities.' } },
      { k: { zh: '会试/殿试', en: 'Higher gates' }, v: { zh: '会试线：明 730 / 清 760；一甲线：明 800 / 清 810；状元线：明 825 / 清 835。殿试不黜落、只排名。清代会试无可靠统计，赴京段为制度剧本/游戏化判定。', en: 'Metropolitan line: Ming 730 / Qing 760; first class: Ming 800 / Qing 810; zhuangyuan: Ming 825 / Qing 835. The palace exam ranks without eliminating. No reliable Qing metropolitan rate exists; the Qing stretch is a game scenario.' } },
      { k: { zh: '家世', en: 'Family' }, v: { zh: '只改初始银两/体力/心神/道具/提示与结局退路文案；不改公式权重与中举线。', en: 'Changes only starting silver/body/mind/items/hints and retreat text; never formula weights or the pass line.' } },
      { k: { zh: '0.94%', en: '0.94%' }, v: { zh: '道光浙江乡试解额 94 名，伍跃按约一万人估算；是历史参照，不是全国平均、不是你的概率、不参与判定。', en: '94 Zhejiang places on an assumed 10,000 candidates (Wu Yue 2016); historical context only—not a national average, not your odds, not used to decide anything.' } },
      { k: { zh: '存档', en: 'Saving' }, v: { zh: '自动存于本机浏览器；不采集真实姓名、邮箱或设备指纹。', en: 'Auto-saved in this browser only; no real names, emails or fingerprints collected.' } }
    ],
    caveat: { zh: '这是被放大的个体，不是统计样本。你的结局由本局表现决定；历史参照率只是背景。', en: 'This is an amplified individual, not a statistical sample. Your ending is decided by this run’s performance; historical rates are background only.' },
    rates: [
      { label: { zh: '浙江 · 道光', en: 'Zhejiang · Daoguang' }, value: { zh: '约 0.94%', en: 'c. 0.94%' }, note: { zh: '解额 94；按约一万人估算（伍跃 2016）', en: '94 places on an assumed 10,000 (Wu Yue 2016)' } },
      { label: { zh: '江南 · 乾隆三年', en: 'Jiangnan · 1738' }, value: { zh: '约 0.7%', en: 'c. 0.7%' }, note: { zh: '17,000 人应考，取 126 人；单考区单年', en: '17,000 candidates, 126 passes; one region, one year' } },
      { label: { zh: '山东 · 乾隆二十四年', en: 'Shandong · 1759' }, value: { zh: '约 1.4%', en: 'c. 1.4%' }, note: { zh: '4,800 人应考，取 69 人；单省单年', en: '4,800 candidates, 69 passes; one province, one year' } },
      { label: { zh: '明 · 乡试', en: 'Ming · provincial' }, value: { zh: '3.1%–3.95%', en: '3.1%–3.95%' }, note: { zh: '时段实际平均，非某一科', en: 'period actual averages, not one sitting' } }
    ]
  };

  C.share = {
    heading: { zh: '我的科举成绩单', en: 'My examination scorecard' },
    line: { zh: '把这张成绩单发出去——不剧透过程，只留一个名字和一个分数。', en: 'Send the scorecard—no spoilers, just a name and a score.' },
    copied: { zh: '战绩文本已复制', en: 'Score text copied' },
    copy: { zh: '复制战绩文本', en: 'Copy score text' },
    download: { zh: '下载分享卡 PNG', en: 'Download card PNG' },
    platform: { zh: '系统分享', en: 'Share' },
    privacy: { zh: '分享卡只含你自己的成绩，不含他人数据；不采集真实姓名。', en: 'The card holds only your own result, never others’ data; no real names collected.' },
    foot: { zh: '科举模拟 · 历史情境游戏，数值为游戏化设定；0.94% 为历史参照（道光浙江，按约一万人估算），非个人概率。', en: 'KEJU SIMULATOR · a historical-setting game with game conventions; 0.94% is historical context (Zhejiang, assumed 10,000), not personal odds.' }
  };

  C.sources = {
    wu2016: { label: { zh: '伍跃 2016', en: 'Wu Yue 2016' } },
    guo2006: { label: { zh: '郭培贵 2006', en: 'Guo Peigui 2006' } },
    'dianshi-rank': { label: { zh: '上海市教育考试院；郭培贵 2006', en: 'Shanghai Examinations Authority; Guo Peigui 2006' } },
    he1962: { label: { zh: '何炳棣 1962', en: 'Ping-ti Ho 1962' } },
    xu2017: { label: { zh: '徐泓 2017', en: 'Xu Hong 2017' } },
    beattie1979: { label: { zh: 'Beattie 1979', en: 'Hilary Beattie 1979' } },
    wu2009: { label: { zh: '吴宣德 2009', en: 'Wu Xuande 2009' } },
    'ming-quota': { label: { zh: '郭培贵《明代会试分卷录取制》', en: 'Guo Peigui on Ming regional quotas' } },
    zhujuan: { label: { zh: '《清代朱卷集成》', en: 'Qingdai Zhujuan Jicheng' } },
    'shang-yanliu': { label: { zh: '商衍鎏《清代科举考试述录》', en: 'Shang Yanliu, Qing Imperial Examinations' } },
    fhac: { label: { zh: '中国第一历史档案馆·大金榜', en: 'First Historical Archives: Grand Golden List' } },
    njiemuseum: { label: { zh: '南京中国科举博物馆', en: 'China Imperial Examination Museum' } },
    'cctv-jiangnan': { label: { zh: '央视《江南贡院》', en: 'CCTV: Jiangnan Examination Hall' } },
    'exam-questions': { label: { zh: '《科举考试参考书》书影（1887）', en: 'Qing examination reference book (1887)' } },
    rizhilu: { label: { zh: '顾炎武《日知录·拟题》', en: 'Gu Yanwu, Rizhilu' } },
    'songshi-wentianxiang': { label: { zh: '《宋史·文天祥传》', en: 'History of Song: Wen Tianxiang' } },
    'mingshi-shanglu': { label: { zh: '《明史·商辂传》', en: 'History of Ming: Shang Lu' } },
    'sinica-shanglu': { label: { zh: '中研院人名权威：商辂', en: 'Academia Sinica Name Authority: Shang Lu' } },
    mengjiao: { label: { zh: '孟郊《登科后》', en: 'Meng Jiao, “After Passing”' } },
    'mengjiao-bio': { label: { zh: '《唐才子传·孟郊》', en: 'Tang caizi zhuan: Meng Jiao' } },
    zhangjian: { label: { zh: '章开沅《张謇传》', en: 'Zhang Kaiyuan, Biography of Zhang Jian' } },
    'ntmofa-liu': { label: { zh: '台南市美术馆：刘春霖', en: 'Tainan Art Museum: Liu Chunlin' } },
    'hong-xiuquan': { label: { zh: '罗尔纲《太平天国史》；Britannica', en: 'Luo Ergang; Britannica' } },
    zizhitongjian: { label: { zh: '《资治通鉴》卷二五二', en: 'Zizhi Tongjian, juan 252' } },
    'yuan-hongdao-xuwei': { label: { zh: '袁宏道《徐文长传》', en: 'Yuan Hongdao, “Biography of Xu Wenchang”' } },
    'qingshigao-zuozongtang': { label: { zh: '《清史稿·左宗棠传》', en: 'Draft History of Qing: Zuo Zongtang' } },
    'lin-zexu-rinwu': { label: { zh: '林则徐《壬午日记》释读（道光二年浙江乡试）', en: 'Lin Zexu’s 1822 diary (Zhejiang provincial examination)' } },
    'njiemuseum-shihua': { label: { zh: '江南贡院史话（馆藏叙述）', en: 'Jiangnan Examination Hall historical notes' } },
    'chinanews-soujian': { label: { zh: '中新网：清代搜检制度', en: 'China News: Qing search rules' } },
    'xuzeng-kechang': { label: { zh: '清代科场交卷时刻', en: 'Qing hand-in rules' } },
    'kechang-tiaoli': { label: { zh: '《钦定科场条例》', en: 'Imperially Authorised Examination Regulations' } }
  };

  C.ui = {};

  window.KJFallbackContent = C;
})();
