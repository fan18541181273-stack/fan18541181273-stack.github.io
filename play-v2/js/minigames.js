/* ============================================================================
 * 《科举模拟 / KEJU SIMULATOR》— non-quiz interactions (I2–I6)
 * Owner: mini-game-engineer (task-25). Classic script, no deps, no fetch.
 * Sets window.KJMinigames.
 *
 *   KJMinigames.mount(hostEl, { type, lang, state, data, config, onDone, onCancel })
 *     type: 'couplet' | 'duiju' | 'poti' | 'write' | 'emergency' | 'taboo' | 'list'
 *     returns { type, root, destroy() }
 *   onDone(result) is called exactly once. All results carry:
 *     { type, success, score (0..1), result: { zh, en }, ...type-specific fields }
 *
 * Contract & data shapes: see design/08-minigames.md and data/SCHEMA.md (v2 / GDD v1.1).
 * State is read-only; this module never mutates `state` and never applies engine fx
 * itself (except reporting penalty/bonus fields for emergency; see docs).
 * ========================================================================== */
(function () {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  var VERSION = '1.0.0';
  var D = document;
  var uidSeq = 0;

  /* ======================================================================== utils */
  function isObj(v) { return !!v && typeof v === 'object'; }
  function clamp(n, a, b) { n = Number(n); if (isNaN(n)) n = a; return Math.max(a, Math.min(b, n)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function pad2(n) { n = Number(n) || 0; return (n < 10 ? '0' : '') + n; }
  function normLang(l) { return String(l || '').toLowerCase().indexOf('en') === 0 ? 'en' : 'zh'; }
  function hashSeed(str) {
    str = String(str == null ? '' : str);
    var h = 2166136261 >>> 0;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rngFor(seed, tag) {
    var a = (hashSeed(String(seed == null ? '1' : seed) + '|' + String(tag || '')) ^ 0x9E3779B9) >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function fmt(tpl, vars) {
    return String(tpl == null ? '' : tpl).replace(/\{(\w+)\}/g, function (m, k) {
      return vars && vars[k] != null ? String(vars[k]) : m;
    });
  }
  function mapArr(v, fn) { return Array.isArray(v) ? v.map(fn) : []; }

  /* ======================================================================== fallbacks
   * Compact, playable bilingual fallbacks. Engine normally passes content.js /
   * game-data.js data; these keep the module safe to mount with { type } alone. */
  var FB = {};

  FB.duiju = [
    {
      id: 'fb-duiju-1',
      stem: { zh: '风声雨声读书声，声声入耳', en: 'Wind, rain, the sound of reading—every sound enters the ear' },
      note: { zh: '叠字对：选出对得最工稳的一句下联。', en: 'A repeated-character couplet: pick the best-matched second line.' },
      options: [
        { text: { zh: '家事国事天下事，事事关心', en: 'Family, state, the affairs of the realm—every affair concerns the heart' }, grade: 'excellent', comment: { zh: '工对：叠字、词性、结构、意境皆相称。“声”入耳，“事”关心，由听觉转入关切，不落合掌。', en: 'Excellent: repeated characters, word classes, structure and mood all pair. Sound enters the ear; affairs enter the heart.' } },
        { text: { zh: '春色秋色山水色，色色入眼', en: 'Spring, autumn, the colours of hills and waters—every colour enters the eye' }, grade: 'good', comment: { zh: '宽对：叠字与“入”字结构可对，词性大体相称；惟“色色入眼”与“声声入耳”一听觉一视觉，意境稍隔。', en: 'Acceptable: the repeated pattern and the “enters” structure pair, but colour-to-eye against sound-to-ear sits a little apart.' } },
        { text: { zh: '风声雨声读书声，句句入心', en: 'Wind, rain, the sound of reading—every line enters the heart' }, grade: 'bad', comment: { zh: '失对：回用上联原句，犯复；“句句入心”与“声声入耳”意近合掌，不成对。', en: 'Failed: it reuses the first line and repeats its sense; “every line enters the heart” is not a true pair.' } },
        { text: { zh: '家事国事天下事，事事入耳', en: 'Family, state, the affairs of the realm—every affair enters the ear' }, grade: 'bad', comment: { zh: '失对：末三字“事事入耳”与“声声入耳”合掌，且“事”不能“入耳”，主谓不搭。', en: 'Failed: “every affair enters the ear” repeats “every sound enters the ear,” and affairs cannot enter an ear.' } }
      ],
      explain: { zh: '叠字对要字字有对、意意相生：上联写“声”入耳，下联写“事”关心，才不落合掌。', en: 'A repeated-character pair should pair word for word and deepen the sense: sound enters the ear, affairs concern the heart.' },
      basis: { kind: 'game', note: { zh: '游戏化拟联；叠字对范式参考常见书院联语，不作史料引用。', en: 'Game-composed couplet in a common academy style; not cited as a historical text.' } }
    },
    {
      id: 'fb-duiju-2',
      stem: { zh: '墨池春水暖', en: 'Warm spring water in the ink pool' },
      note: { zh: '五言拟联：注意词性、结构、平仄与意境。', en: 'A five-character couplet: watch word class, structure, tone and mood.' },
      options: [
        { text: { zh: '笔阵晓风清', en: 'A clear dawn wind over the brush array' }, grade: 'excellent', comment: { zh: '工对：墨池/笔阵（名物并称）、春水/晓风（偏正）、暖/清（形容词相对），平仄相协，意境清雅，切合书写。', en: 'Excellent: ink pool / brush array, spring water / dawn wind, warm / clear—all pair, with a clean mood that fits writing.' } },
        { text: { zh: '书窗夜月寒', en: 'A cold night moon at the study window' }, grade: 'good', comment: { zh: '宽对：书窗/墨池、夜月/春水、寒/暖（反对）大体可对；惟“窗”与“池”、“月”与“水”门类稍远，意境一冷一暖。', en: 'Acceptable: window / pool, night moon / spring water, cold / warm roughly pair; but the categories sit a little apart.' } },
        { text: { zh: '砚台墨汁浓', en: 'Thick ink in the inkstone' }, grade: 'bad', comment: { zh: '失对：“墨”字与上联“墨池”犯复，“砚台”与“墨池”合掌，“浓”与“暖”皆写墨态，意思重复。', en: 'Failed: 墨 repeats 墨池; inkstone and ink pool are too close; 浓 and 暖 both describe the ink.' } },
        { text: { zh: '庭前柳色新', en: 'Fresh willow colour before the courtyard' }, grade: 'bad', comment: { zh: '失对：“庭前”是方位结构，对“墨池”名物不工；“柳色”与“春水”门类失对，且未切书写之事。', en: 'Failed: “before the courtyard” does not pair with the noun “ink pool”; willow colour misses the writing scene.' } }
      ],
      explain: { zh: '对句忌“合掌”（上下联说同一件事）与“犯复”（重复用字）；工对要门类相当、结构相称。', en: 'Avoid saying the same thing twice and repeating words; a strong pair matches category and structure.' },
      basis: { kind: 'game', note: { zh: '游戏化拟联，不冒充古人原句。', en: 'Game-composed couplet, not presented as a historical line.' } }
    },
    {
      id: 'fb-duiju-3',
      stem: { zh: '半窗明月听更漏', en: 'Half a window of bright moon; listening to the watch-drum' },
      note: { zh: '七言拟联：号舍夜读的意象，注意结构、平仄与犯复。', en: 'A seven-character couplet set in a night cell: watch structure, tone and repetition.' },
      options: [
        { text: { zh: '一盏寒灯伴卷香', en: 'One cold lamp keeping company with the scent of the scroll' }, grade: 'excellent', comment: { zh: '工对：半窗/一盏（数量+名物）、明月/寒灯、听/伴、更漏/卷香，结构相当，平仄相协，意境切合号舍夜读。', en: 'Excellent: half a window / one lamp, bright moon / cold lamp, listen / keep company, watch-drum / scroll scent—well matched in a night-cell mood.' } },
        { text: { zh: '满院清风翻书声', en: 'A courtyard of clear wind turning the sound of pages' }, grade: 'good', comment: { zh: '宽对：满院/半窗、清风/明月大体可对；惟“翻书声”与“听更漏”结构稍异，且“书声”与“卷香”意近。', en: 'Acceptable: courtyard / window and clear wind / bright moon pair; but “turning page-sounds” sits uneasily with “listening to the watch-drum.”' } },
        { text: { zh: '三更细雨落檐前', en: 'Third watch, fine rain falling before the eaves' }, grade: 'bad', comment: { zh: '失对：“三更”对“半窗”结构不工；“更”字与上联“更漏”犯复；“落檐前”对“听更漏”动补对动宾，不齐。', en: 'Failed: “third watch” does not pair with “half a window”; 更 repeats 更漏; the structures do not match.' } },
        { text: { zh: '半窗明月照无眠', en: 'Half a window of bright moon shining on the sleepless' }, grade: 'bad', comment: { zh: '失对：回用上联“半窗明月”，犯复；“照无眠”与“听更漏”结构不类。', en: 'Failed: it reuses “half a window of bright moon” and the ending does not pair structurally.' } }
      ],
      explain: { zh: '对句先看结构（2-2-3 之类），再看词性、平仄与意境；回用上联原字最易失对。', en: 'Read structure first, then word class, tone and mood; reusing the first line’s words is the quickest way to fail.' },
      basis: { kind: 'game', note: { zh: '游戏化拟联，不冒充古人原句。', en: 'Game-composed couplet, not presented as a historical line.' } }
    }
  ];

  FB.potiKekao = {
    id: 'fb-kekao', session: 0, kind: 'poti',
    prompt: { zh: '君子喻于义，小人喻于利。', en: 'The gentleman understands what is right; the small man understands what is profitable.' },
    note: { zh: '题出《论语·里仁》。“喻”字是题眼：宜从“义/利”对举处落笔，点破而不直露。', en: 'From the Analects (Li Ren). The pivot is 喻, “to understand”: open from the pairing of right and profit, hinting rather than spelling out.' },
    blocks: [
      { id: 'a', text: { zh: '君子所喻，惟义而已', en: 'What the gentleman understands is rightness alone' }, tier: 'best' },
      { id: 'b', text: { zh: '义利之辨，即君子小人之分', en: 'The test of right and profit divides gentleman from small man' }, tier: 'ok' },
      { id: 'c', text: { zh: '圣人以义利分君子小人', en: 'The Sage divides gentleman and small man by right and profit' }, tier: 'best' },
      { id: 'd', text: { zh: '君子小人之别，在其所好', en: 'Gentleman and small man differ in what they like' }, tier: 'bad', why: { zh: '泛泛而论“所好”，漏掉“义/利”与“喻”字。', en: 'It generalises about “what they like” and drops both 义/利 and 喻.' } },
      { id: 'e', text: { zh: '人皆趋利，圣人特为君子讳', en: 'All men seek profit; the Sage merely excuses the gentleman' }, tier: 'bad', why: { zh: '曲解题旨，与圣人语气相悖。', en: 'It bends the theme and contradicts the Sage’s tone.' } },
      { id: 'f', text: { zh: '喻义则君子，喻利则小人', en: 'Understand rightness and you are a gentleman; understand profit and you are a small man' }, tier: 'ok' }
    ],
    feedback: {
      upper: { zh: '破得含蓄：以“喻”字为眼，从“义/利”对举处点破，不直解题面。上等。', en: 'A subtle opening: it takes 喻 as the pivot and opens from the pairing of right and profit without spelling out the prompt. Upper grade.' },
      middle: { zh: '意思不错，但偏于直解或复述题面，余味稍薄。中等。', en: 'The sense is right, but it states or repeats the prompt too directly; the opening has little reserve. Middle grade.' },
      lower: { zh: '离题或犯题面：既未抓住“喻”字，也未落到“义/利”对举。下等。', en: 'Off the theme: it misses both 喻 and the pairing of right and profit. Lower grade.' }
    },
    evidence: { kind: 'game', note: { zh: '题出《论语·里仁》；句块、等第与朱批为游戏化评分，非真实考官评语。', en: 'Prompt from the Analects (Li Ren); the blocks, grades and comments are game scoring, not a real examiner’s words.' } }
  };

  FB.potiXiangshi = {
    id: 'fb-xiangshi-s1', session: 1, kind: 'poti',
    prompt: { zh: '巍巍乎，舜禹之有天下也，而不与焉。', en: 'How lofty: Shun and Yu possessed the empire, yet did not take it as their own.' },
    note: { zh: '题眼在“不与”：有天下而不以天下为己有。句块、等第为游戏化评分。', en: 'The pivot is 不与: holding the empire without making it one’s own. Blocks and grading are game conventions.' },
    blocks: [
      { id: 'a', text: { zh: '圣人赞舜禹之有天下，而特揭其不与之心', en: 'The Sage praises Shun and Yu’s possession of the empire and singles out their not-claiming heart' }, tier: 'best' },
      { id: 'b', text: { zh: '有天下而不与，乃所以为巍巍也', en: 'To hold the empire and not claim it—that is what made them lofty' }, tier: 'best' },
      { id: 'c', text: { zh: '舜禹有天下而不与，圣人所以赞其巍巍', en: 'Shun and Yu held the empire without claiming it; hence the Sage praised their loftiness' }, tier: 'ok' },
      { id: 'd', text: { zh: '有天下者，当如舜禹之不与，而后可', en: 'Whoever holds the empire should be like Shun and Yu, not claiming it' }, tier: 'ok' },
      { id: 'e', text: { zh: '舜禹之治天下，巍巍乎其有成功也', en: 'Shun and Yu governed the empire, and their achievement was lofty' }, tier: 'bad', why: { zh: '题眼在“不与”，此句落在“成功”，把题旨读偏了。', en: 'The pivot is 不与; this lands on “achievement” and misses the theme.' } },
      { id: 'f', text: { zh: '巍巍者，舜禹之德，非其位也', en: 'Their loftiness was virtue, not their position' }, tier: 'bad', why: { zh: '虽涉“巍巍”，却撇开“有天下而不与”的对照，近于泛论。', en: 'It mentions 巍巍 but drops the contrast of holding the empire without claiming it.' } }
    ],
    feedback: {
      upper: { zh: '抓住“不与”二字：有天下而不以天下为己有，正是“巍巍”所在。上等。', en: 'It seizes on 不与: holding the empire without claiming it is precisely what made them lofty. Upper grade.' },
      middle: { zh: '点到了“不与”与“巍巍”，但偏于复述或泛论，未再进一层。中等。', en: 'It touches 不与 and 巍巍, but repeats or generalises rather than opening the theme. Middle grade.' },
      lower: { zh: '题眼偏移：或落在“成功”，或撇开“有天下”的对照，未能破出“不与”之意。下等。', en: 'The pivot is missed: it lands on “achievement” or drops the contrast of holding the empire. Lower grade.' }
    },
    evidence: { kind: 'game', note: { zh: '题面仿道光二年浙江乡试首场四书题（林则徐《壬午日记》）；句块、等第与朱批为游戏化评分。', en: 'Prompt modelled on the 1822 Zhejiang first-session question (Lin Zexu’s diary); blocks, grades and comments are game scoring.' } }
  };

  FB.taboo = {
    id: 'fb-taboo-r0', kind: 'format', cycle: 0,
    instruction: { zh: '草稿里有两处违式，另有一处看似可疑、其实合式。点选你有把握的问题（最多 3 处），再请考官过目。', en: 'In this draft two things break the format; one looks suspicious but is correct. Select what you are sure of (up to 3), then submit.' },
    text: [
      { line: 1, segments: [{ t: '题目：学而时习之', mark: 'none' }] },
      { line: 2, segments: [{ t: '破题：学而时习，圣人以「说」言，见学之可乐也。', mark: 'none' }] },
      { line: 3, segments: [{ t: '首行题目误作', mark: 'none' }, { t: '学而时习', mark: 'real', why: { zh: '题目漏一「之」字；试卷首行题目须与题纸相符，题字有误属违式。', en: 'The heading drops the final 之; the title must match the question paper exactly.' }, fix: { zh: '照题纸补作「学而时习之」，或换纸重抄。', en: 'Restore 学而时习之 as printed, or recopy on fresh paper.' } }, { t: '，漏一「之」字；', mark: 'none' }] },
      { line: 4, segments: [{ t: '（一处涂改，', mark: 'none' }, { t: '未注明所改字数', mark: 'real', why: { zh: '涂改未注明：受卷官核对涂改，未注明所改字数或字样，易被挑为违式。', en: 'An unmarked correction: without noting what was changed, the receiving officer may treat it as a violation.' }, fix: { zh: '注明「涂去某字，改某字」，或换纸重抄。', en: 'Note what was struck and changed, or recopy on fresh paper.' } }, { t: '。）', mark: 'none' }] },
      { line: 5, segments: [{ t: '（引《论语》称「子曰」，另行低二格书写）', mark: 'decoy', why: { zh: '引经称「子曰」并依式另行书写，合式，不误。', en: 'Quoting the Analects with “the Master said” and proper spacing is correct.' } }] }
    ],
    explain: { zh: '科场违式不止“字丑”：题目误写、涂改未注明、越幅、漏写、污卷、触讳等，都可能被受卷官贴出。遇到可疑处，先分辨“违式”与“古字/通假/合式抬头”。', en: 'Format faults went well beyond bad handwriting: a miswritten title, an unmarked correction, overrunning the lines, blanks, blots or a taboo character could all get a paper posted out. Separate real violations from legitimate variants, quotations and spacing.' },
    assistHint: { zh: '本轮检查：题目是否与题纸相符；涂改是否注明；古字通假、依式抬头不算错。', en: 'This round: does the heading match the question paper? Is a correction marked? Old variants and prescribed spacing are not errors.' },
    evidence: { kind: 'mixed', note: { zh: '格式/违式为游戏化题面，参照受卷官核对题目、越幅、曳白、污卷、挖补等（待历史审校）；不涉御讳字。', en: 'Format questions are game-composed, drawing on receiving officers’ checks; no imperial naming-taboo characters are used. Pending historical review.' } },
    source: 'njiemuseum-shihua'
  };

  FB.list = {
    kicker: { zh: '乡试 · 桂榜', en: 'Provincial examination · the Cassia List' },
    title: { zh: '放榜', en: 'The List' },
    subtitle: { zh: '桂榜 / 乙榜 · 游戏化拟名，非真实金榜', en: 'The Gui list · game-composed names, not a historical list' },
    note: { zh: '榜上姓名为游戏化拟名，不与真实历史人物重合。乡试放榜史称桂榜（乙榜）；“金榜”特指殿试榜。', en: 'All names are game-composed and do not correspond to real historical figures. The provincial list was called the Gui list; the “Golden List” is the palace list.' },
    found: { zh: '榜上有你的名字', en: 'Your name is on the list' },
    notFound: { zh: '榜上没有你的名字', en: 'Your name is not on the list' },
    direct: { zh: '直接揭榜', en: 'Reveal my result' },
    hint: { zh: '在榜上找到你的名字并点选；也可以直接揭榜。', en: 'Find and click your name on the list—or reveal your result directly.' },
    tail: { zh: '以下空白', en: 'The rest is blank' },
    titleOfRank: { zh: '第 {n} 名', en: 'No. {n}' },
    source: 'wu2016',
    surnames: ['沈', '陈', '周', '顾', '陆', '俞', '张', '王', '李', '赵', '孙', '吴', '徐', '朱', '胡', '林', '何', '高', '郭', '罗', '郑', '梁', '谢', '韩', '唐', '冯', '于', '董', '萧', '程', '傅', '吕', '苏', '卢', '蒋', '蔡', '贾', '丁', '魏', '薛'],
    givenNames: ['砚秋', '慕云', '清和', '景明', '之澜', '怀瑾', '书言', '望舒', '知远', '季常', '子安', '明远', '慎之', '玉堂', '鹤年', '行简', '星槎', '兰亭', '竹君', '春帆', '文渊', '允中', '立言', '守拙', '敬之', '云章', '焕然', '锡九', '镜湖', '梅生', '叔平', '伯谦', '仲舒', '汝霖', '若谷', '克明', '允升', '元吉', '贞白', '思齐']
  };

  FB.emergency = {
    rain: {
      kicker: { zh: '号舍应急 · 雨漏护卷', en: 'Cell emergency · Rain on the paper' },
      name: { zh: '夜雨漏舍', en: 'Rain leaks into the cell' },
      trigger: { zh: '夜雨从瓦缝滴下来，三处落点先后渗水。卷子摊在案上，得把卷挪开，或用油纸挡住。', en: 'Night rain drips through the tiles at three spots. Your paper lies open on the desk: move it clear, or catch the drops with oiled paper.' },
      basis: { zh: '号舍漏雨有诗证/日记依据；机制与数值为游戏化。', en: 'Leaking cells are recorded in poetry and diaries; the mechanic and numbers are game conventions.' }
    },
    candle: {
      kicker: { zh: '号舍应急 · 风灭护烛', en: 'Cell emergency · Wind against the candle' },
      name: { zh: '风灭护烛', en: 'Wind against the candle' },
      trigger: { zh: '夜风三次灌进号舍，烛焰剧烈倾伏。在火苗将灭之前挡住风口——否则，这一夜就要摸黑。', en: 'Three gusts pour into the cell and the flame bends hard. Shield it before it goes out—or spend the night in the dark.' },
      basis: { zh: '号舍夜风与烛火有诗证依据；机制与数值为游戏化。', en: 'Wind and candlelight in the cells are recorded in poetry; the mechanic and numbers are game conventions.' }
    },
    patrol: {
      kicker: { zh: '号舍应急 · 巡场端坐', en: 'Cell emergency · The patrol passes' },
      name: { zh: '巡场端坐', en: 'The patrol passes' },
      trigger: { zh: '巡场差役沿号巷走过三次。脚步声渐近时，须停笔端坐——不得交头接耳，不得继续奋笔。', en: 'The patrol walks the lane three times. When footsteps near, stop writing and sit upright—no talking, no scribbling.' },
      basis: { zh: '封门后巡场、查号有据；机制与数值为游戏化。', en: 'Patrols after the gates closed are documented; the mechanic and numbers are game conventions.' }
    }
  };

  /* labels for evidence / basis kinds */
  function basisLabel(kind, lang) {
    var map = {
      documented: { zh: '有据', en: 'Documented' },
      inference: { zh: '推论', en: 'Inference' },
      convention: { zh: '游戏化', en: 'Game convention' },
      'game-convention': { zh: '游戏化', en: 'Game convention' },
      game: { zh: '游戏化', en: 'Game convention' },
      mixed: { zh: '有据 + 游戏化', en: 'Mixed' }
    };
    var m = map[kind] || map.game;
    return lang === 'en' ? m.en : m.zh;
  }

  /* ======================================================================== data resolvers */
  function pickDuiju(data, state) {
    var d = data;
    if (isObj(d) && d.gates && d.gates.duiju) d = d.gates.duiju;
    else if (isObj(d) && Array.isArray(d.rounds)) d = d.rounds;
    else if (isObj(d) && isObj(d.duiju)) d = d.duiju;
    var rounds = [];
    if (Array.isArray(d)) rounds = d;
    else if (isObj(d) && Array.isArray(d.options)) rounds = [d];
    else if (isObj(d) && Array.isArray(d.rounds)) rounds = d.rounds;
    rounds = (rounds || []).filter(function (r) { return r && Array.isArray(r.options) && r.options.length; });
    if (!rounds.length) rounds = FB.duiju;
    return rounds;
  }
  function normDuijuGrade(o) {
    var g = o && o.grade;
    if (g === 'excellent' || g === 'best' || g === 'upper' || g === '工') return 'excellent';
    if (g === 'good' || g === 'ok' || g === 'fair' || g === 'middle' || g === '宽') return 'good';
    if (g === 'bad' || g === 'poor' || g === 'lower' || g === 'wrong' || g === '失') return 'bad';
    if (o && o.ok === true) return 'good';
    if (o && o.correct === true) return 'good';
    return 'bad';
  }
  function duijuPassLine(data, rounds) {
    var pl = data && !Array.isArray(data) ? Number(data.passLine) : NaN;
    if (!pl && isObj(data) && isObj(data.config)) pl = Number(data.config.passLine);
    if (!pl || isNaN(pl)) pl = Math.max(1, Math.ceil(rounds.length * 2 / 3));
    return clamp(Math.round(pl), 1, rounds.length);
  }

  function pickPoti(data, state) {
    var d = data;
    if (isObj(d) && d.gates) {
      if (state.ctx === 'kekao' && d.gates.kekao && (d.gates.kekao.blocks || d.gates.kekao.options)) d = d.gates.kekao;
      else if (Array.isArray(d.poti)) d = d.poti;
      else if (d.gates.kekao) d = d.gates.kekao;
    }
    if (isObj(d) && Array.isArray(d.poti)) d = d.poti;
    if (isObj(d) && isObj(d.kekao) && Array.isArray(d.kekao.blocks)) d = d.kekao;
    if (Array.isArray(d)) {
      var ctx0 = state.ctx || (Number(state.session) > 0 ? 'xiangshi' : 'kekao');
      if (ctx0 === 'kekao') {
        var k = null, i;
        for (i = 0; i < d.length; i++) { if (d[i] && (d[i].id === 'kekao' || d[i].session === 0 || d[i].id === 'kekao-poti')) { k = d[i]; break; } }
        d = k || d[0];
      } else {
        var prof = state.profileId, sid = Number(state.session) || 1, found = null;
        var cands = d.filter(function (x) {
          if (!x || !x.session || x.id === 'kekao') return false;
          if (!prof || !x.profiles || x.profiles.indexOf('*') >= 0 || x.profiles.indexOf(prof) >= 0) return true;
          return false;
        });
        for (i = 0; i < cands.length; i++) { if (cands[i].session === sid) { found = cands[i]; break; } }
        if (!found) {
          for (i = 0; i < d.length; i++) { if (d[i] && d[i].session === sid && d[i].id !== 'kekao') { found = d[i]; break; } }
        }
        d = found || cands[0] || d[0];
      }
    }
    if (isObj(d) && Array.isArray(d.blocks) && d.blocks.length) return d;
    if (isObj(d) && Array.isArray(d.options) && d.options.length) return d;
    if (isObj(d) && isObj(d.data)) return pickPoti(d.data, state);
    var isKekao = state.ctx === 'kekao' || (state.ctx == null && state.session == null);
    return isKekao ? FB.potiKekao : FB.potiXiangshi;
  }

  function pickTaboo(data, state) {
    var d = data;
    if (isObj(d) && Array.isArray(d.taboo)) d = d.taboo;
    if (Array.isArray(d)) {
      var list = d, cyc = state.cycle != null ? Number(state.cycle) : (state.ctx === 'kekao' ? 0 : (Number(state.session) || 1));
      var prof = state.profileId, pick = null, i;
      if (state.tabooId) { for (i = 0; i < list.length; i++) if (list[i] && list[i].id === state.tabooId) { pick = list[i]; break; } }
      if (!pick) {
        for (i = 0; i < list.length; i++) {
          var t = list[i];
          if (!t || t.cycle !== cyc) continue;
          if (!prof || !t.profiles || t.profiles.indexOf('*') >= 0 || t.profiles.indexOf(prof) >= 0) { pick = t; break; }
        }
      }
      if (!pick) { for (i = 0; i < list.length; i++) if (list[i] && list[i].id === 'taboo-r' + cyc) { pick = list[i]; break; } }
      if (!pick) pick = list[cyc] || list[0];
      d = pick;
    }
    if (isObj(d) && isObj(d.data) && !d.text && !d.instruction) return pickTaboo(d.data, state);
    if (isObj(d) && (d.text || d.candidates || d.issues)) return d;
    return FB.taboo;
  }

  function pickList(data, state) {
    var d = data;
    if (isObj(d) && isObj(d.list)) d = d.list;
    if (isObj(d) && d.list && Array.isArray(d.list.surnames)) d = d.list;
    if (Array.isArray(d)) d = { names: d };
    if (!isObj(d)) d = {};
    return d;
  }

  function pickEmergency(data, state) {
    var d = isObj(data) ? data : {};
    var v = d.variant || d.kind || state.emergencyVariant || null;
    if (!v && state.ctx && isObj(state.ctx)) v = state.ctx.variant || null;
    if (!v && typeof state.ctx === 'string' && /^(rain|candle|patrol)$/.test(state.ctx)) v = state.ctx;
    if (!v) {
      var id = String(d.id || '');
      if (id.indexOf('rain') >= 0) v = 'rain';
      else if (id.indexOf('candle') >= 0) v = 'candle';
      else if (id.indexOf('patrol') >= 0) v = 'patrol';
    }
    if (v === 'rain-leak') v = 'rain';
    if (v === 'candle-wind') v = 'candle';
    if (v === 'patrol-sit') v = 'patrol';
    if (v !== 'rain' && v !== 'candle' && v !== 'patrol') v = 'rain';
    return { variant: v, event: d, fb: FB.emergency[v] };
  }

  /* ======================================================================== runtime */
  var factories = {};

  function mount(host, opts) {
    if (typeof host === 'string') host = D.querySelector(host);
    if (!host || !host.appendChild) return null;
    opts = isObj(opts) ? opts : {};
    var reqType = String(opts.type || '');
    var canon = reqType === 'couplet' || reqType === 'duiju' ? 'couplet' : reqType;
    if (canon === 'map' || !factories[canon]) return null;

    var state = isObj(opts.state) ? opts.state : {};
    var data = opts.data != null ? opts.data : (opts.config != null ? opts.config : {});
    if (opts.data == null && opts.config != null && isObj(opts.config) && opts.config.data != null) data = opts.config.data;
    var lang = normLang(opts.lang || state.lang || 'zh');
    var reduced;
    if (state.reducedMotion != null) reduced = !!state.reducedMotion;
    else {
      try { reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
      catch (e) { reduced = false; }
    }
    var assist;
    if (canon === 'write' || canon === 'emergency') assist = state.assist != null ? !!state.assist : reduced;
    else assist = !!state.assist;
    var config = isObj(opts.config) ? opts.config : {};
    var timeScale = clamp(config.timeScale != null ? config.timeScale : (data && data.timeScale != null ? data.timeScale : 1), 0.1, 3);

    var uid = 'kjmg' + (++uidSeq) + '-' + Math.floor(Math.random() * 1e6).toString(36);
    var root = D.createElement('section');
    root.className = 'kjmg kjmg--' + canon;
    root.setAttribute('data-kjmg-type', canon);
    root.setAttribute('data-kjmg-requested', reqType || canon);
    root.setAttribute('data-kjmg-phase', 'init');
    root.setAttribute('tabindex', '-1');
    root.setAttribute('role', 'region');
    root.setAttribute('aria-labelledby', uid + '-title');
    root.setAttribute('lang', lang === 'en' ? 'en' : 'zh-CN');
    if (reduced) root.classList.add('kjmg--reduced');
    root.innerHTML = '<div class="kjmg-live sr-only" role="status" aria-live="polite" aria-atomic="true"></div><div class="kjmg-frame"></div>';
    var frame = root.querySelector('.kjmg-frame');
    var liveEl = root.querySelector('.kjmg-live');

    var cleanups = [];
    var timers = new Set();
    var loops = new Map();
    var loopSeq = 0;
    var destroyed = false, cancelled = false, finished = false;
    var keyHandler = null;
    var startTs = Date.now();

    function teardown() {
      timers.forEach(function (id) { clearTimeout(id); });
      timers.clear();
      loops.forEach(function (raf) { cancelAnimationFrame(raf); });
      loops.clear();
      cleanups.forEach(function (fn) { try { fn(); } catch (e) {} });
      cleanups.length = 0;
    }

    var ctx = {
      uid: uid,
      host: host,
      root: root,
      frame: frame,
      liveEl: liveEl,
      state: state,
      data: data,
      lang: lang,
      reduced: reduced,
      assist: assist,
      timeScale: timeScale,
      reqType: reqType || canon,
      canon: canon,
      opts: opts,
      t: function (zh, en) { return lang === 'en' ? en : zh; },
      L: function (v) {
        if (v == null) return '';
        if (typeof v === 'string' || typeof v === 'number') return String(v);
        if (isObj(v)) {
          if (v[lang] != null && v[lang] !== '') return String(v[lang]);
          if (v.zh != null) return String(v.zh);
          if (v.en != null) return String(v.en);
          return '';
        }
        if (Array.isArray(v)) return v.map(ctx.L).join(' ');
        return String(v);
      },
      esc: esc,
      fmt: fmt,
      clamp: clamp,
      rng: function (tag) { return rngFor(state.seed != null ? state.seed : '1', tag || canon); },
      srcLabel: function (key) {
        if (key == null) return '';
        try {
          var C = window.KJContent || window.KJFallbackContent || null;
          if (C && C.sources && C.sources[key]) {
            var lab = C.sources[key].label || C.sources[key].short || C.sources[key];
            if (lab) return ctx.L(lab);
          }
        } catch (e) { /* ignore */ }
        return String(key);
      },
      sfx: function (name) {
        if (state.muted || state.sfx === false) return;
        try {
          var a = window.KJA || window.KJAudio || null;
          if (!a) return;
          if (typeof a.sfx === 'function') a.sfx(name);
          else if (typeof a.play === 'function') a.play(name);
        } catch (e) { /* audio must never block or throw */ }
      },
      announce: function (msg) {
        if (!liveEl) return;
        liveEl.textContent = '';
        var s = String(msg || '');
        if (!s) return;
        // a micro-delay makes repeated identical announcements speak again
        ctx.later(function () { liveEl.textContent = s; }, 30);
      },
      setPhase: function (p) { root.setAttribute('data-kjmg-phase', String(p || '')); },
      setMeta: function (k, v) { root.setAttribute('data-kjmg-' + k, String(v == null ? '' : v)); },
      on: function (target, ev, fn, opt) {
        target.addEventListener(ev, fn, opt);
        cleanups.push(function () { target.removeEventListener(ev, fn, opt); });
      },
      later: function (fn, ms) {
        var id = setTimeout(function () {
          timers.delete(id);
          if (destroyed || cancelled) return;
          try { fn(); } catch (e) { /* isolated */ }
        }, Math.max(0, ms || 0));
        timers.add(id);
        return id;
      },
      clearLater: function (id) { if (id != null) { clearTimeout(id); timers.delete(id); } },
      loop: function (fn) {
        var id = ++loopSeq, stopped = false;
        function step(now) {
          if (stopped || destroyed || cancelled || finished) { loops.delete(id); return; }
          var keep;
          try { keep = fn(now); } catch (e) { keep = false; }
          if (keep === false) { loops.delete(id); return; }
          loops.set(id, requestAnimationFrame(step));
        }
        loops.set(id, requestAnimationFrame(step));
        return function stop() {
          stopped = true;
          var raf = loops.get(id);
          if (raf) cancelAnimationFrame(raf);
          loops.delete(id);
        };
      },
      focus: function (el) {
        if (!el || !el.focus) return;
        try { el.focus({ preventScroll: true }); } catch (e) { try { el.focus(); } catch (e2) {} }
      },
      bindKeys: function (fn) { keyHandler = fn; },
      done: function (result) {
        if (finished || destroyed || cancelled) return;
        finished = true;
        root.setAttribute('data-kjmg-done', '1');
        var r = result || {};
        r.type = reqType || canon;
        r.canonicalType = canon;
        r.lang = lang;
        if (!r.result) r.result = { zh: '', en: '' };
        teardown();
        if (typeof opts.onDone === 'function') opts.onDone(r);
      },
      cancel: function () {
        if (finished || destroyed || cancelled) return;
        cancelled = true;
        teardown();
        if (root.parentNode) root.parentNode.removeChild(root);
        if (typeof opts.onCancel === 'function') opts.onCancel();
      },
      destroy: function () {
        if (destroyed) return;
        destroyed = true;
        teardown();
        if (root.parentNode) root.parentNode.removeChild(root);
      },
      elapsed: function () { return Date.now() - startTs; }
    };

    // Global key capture: only while focus is inside our root (or nothing/body is focused),
    // and only keys the active game claims. Capture phase so engine global shortcuts don't fire.
    function globalKey(e) {
      if (destroyed || cancelled || finished) return;
      if (!root.isConnected) return;
      if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
      var ae = D.activeElement;
      var t = e.target;
      var inRoot = !!(ae && root.contains(ae)) || !!(t && root.contains && root.contains(t));
      var neutral = !ae || ae === D.body || ae === D.documentElement || ae === root;
      if (!inRoot && !neutral) return;
      var tag = t && t.tagName ? String(t.tagName).toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || (t && t.isContentEditable)) return;
      if (!keyHandler) return;
      var isButton = !!(t && t.closest && t.closest('button, a[href]'));
      var handled = false;
      try {
        handled = keyHandler(e, {
          key: e.key, code: e.code, target: t, isButton: isButton, inRoot: inRoot, neutral: neutral
        });
      } catch (err) { handled = false; }
      if (handled) {
        e.preventDefault();
        e.stopPropagation();
        if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      }
    }
    window.addEventListener('keydown', globalKey, true);
    cleanups.push(function () { window.removeEventListener('keydown', globalKey, true); });

    host.appendChild(root);
    ctx.focus(root);

    try {
      factories[canon](ctx);
    } catch (err) {
      teardown();
      if (root.parentNode) root.parentNode.removeChild(root);
      throw err; // let the engine fall back to its built-in version
    }
    return {
      type: reqType || canon,
      canonicalType: canon,
      version: VERSION,
      root: root,
      destroy: ctx.destroy,
      cancel: ctx.cancel
    };
  }

  /* ======================================================================== shared views */
  function headerHTML(ctx, o) {
    o = o || {};
    var tags = o.tags ? '<div class="kjmg-tags">' + o.tags + '</div>' : '';
    return '<header class="kjmg-head">' +
      (o.kicker ? '<div class="kjmg-kicker">' + esc(o.kicker) + '</div>' : '') +
      '<div class="kjmg-headrow">' +
      '<h2 class="kjmg-title" id="' + ctx.uid + '-title">' + esc(o.title || '') + '</h2>' +
      (o.step ? '<div class="kjmg-step">' + esc(o.step) + '</div>' : '') +
      '</div>' +
      (o.sub ? '<p class="kjmg-sub">' + esc(o.sub) + '</p>' : '') +
      tags +
      '</header>';
  }
  function tagHTML(text, cls) {
    return '<span class="kjmg-tag' + (cls ? ' ' + cls : '') + '">' + esc(text) + '</span>';
  }
  function basisHTML(ctx, obj, extraNote) {
    // obj: { kind, note, refs } or a string note
    var kind = null, note = null, refs = [];
    if (isObj(obj)) { kind = obj.kind || obj.label; note = obj.note; refs = obj.refs || obj.sources || []; }
    else if (typeof obj === 'string') note = obj;
    if (extraNote) note = extraNote;
    var bits = [];
    if (kind) bits.push(basisLabel(kind, ctx.lang));
    if (refs && refs.length) {
      var labs = refs.slice(0, 3).map(function (k) { return ctx.srcLabel(k); });
      if (refs.length > 3) labs.push('+' + (refs.length - 3));
      bits.push(labs.join(ctx.lang === 'en' ? '; ' : '、'));
    }
    var label = bits.join(' · ');
    var noteStr = note ? ctx.L(note) : '';
    if (!label && !noteStr) return '';
    return '<p class="kjmg-basis">' +
      (label ? '<span class="kjmg-basis-kind">' + esc(label) + '</span>' : '') +
      (noteStr ? '<span class="kjmg-basis-note">' + esc(noteStr) + '</span>' : '') +
      '</p>';
  }
  function sourceLine(ctx, kind, note, refs) {
    return basisHTML(ctx, { kind: kind, note: note, refs: refs });
  }

  /* ======================================================================== 1. COUPLET / DUIJU */
  factories.couplet = function (ctx) {
    var rounds = pickDuiju(ctx.data, ctx.state);
    var passLine = duijuPassLine(ctx.data, rounds);
    var idx = 0, chosen = -1, locks = [], phase = 'question';
    var picks = [];
    ctx.root.classList.add('kjmg--paper');
    ctx.bindKeys(onKey);

    function gradeFor(o) { return normDuijuGrade(o); }
    function gradeWord(g) {
      if (g === 'excellent') return ctx.t('工对', 'Excellent');
      if (g === 'good') return ctx.t('宽对', 'Acceptable');
      return ctx.t('失对', 'Failed');
    }
    function gradeSeal(g) {
      if (g === 'excellent') return ctx.t('工', 'A');
      if (g === 'good') return ctx.t('宽', 'B');
      return ctx.t('失', '×');
    }
    function roundView() {
      var r = rounds[idx];
      var opts = r.options || [];
      var stem = ctx.L(r.stem);
      var stemZh = r.stem && isObj(r.stem) ? r.stem.zh : '';
      var note = ctx.L(r.note || r.hint || '');
      var basis = r.basis || r.evidence || null;
      var html = headerHTML(ctx, {
        kicker: ctx.t('童试 · 对句', 'Entry examination · Couplet'),
        title: ctx.t('对句', 'Couplet'),
        step: ctx.t('第 {n} / {m} 联', 'Couplet {n} / {m}').replace('{n}', idx + 1).replace('{m}', rounds.length),
        sub: ctx.t('上联已出，选一句对得最工稳的下联。对 {p} 联即过线；失对可以再来。', 'A first line is given; pick the best-matched second line. Pass {p} to clear the round; a miss can be retried.').replace('{p}', passLine),
        tags: tagHTML(ctx.t('童试无全国统一录取率 · 游戏化判定', 'No national pass rate survives · game check'), 'red') + (r.source ? tagHTML(ctx.t('来源 ', 'Source ') + ctx.srcLabel(r.source)) : '')
      });
      html += '<div class="kjmg-stage">';
      html += '<div class="kjmg-couplet-card">' +
        '<div class="kjmg-couplet-tag">' + esc(ctx.t('上联', 'First line')) + '</div>' +
        '<p class="kjmg-couplet-stem">' + esc(stem) + '</p>' +
        (ctx.lang === 'en' && stemZh ? '<p class="kjmg-couplet-zh" lang="zh-CN">' + esc(stemZh) + '</p>' : '') +
        '</div>';
      if (note) html += '<p class="kjmg-note kjmg-note--center">' + esc(note) + '</p>';
      if (ctx.assist) html += '<p class="kjmg-assist-note">' + esc(ctx.t('塾师提示：对句看词性、结构、平仄与意境；忌合掌、犯复、意隔。', 'Tutor’s hint: check word class, structure, tone and mood; avoid saying the same thing twice or repeating words.')) + '</p>';
      html += '<div class="kjmg-options" role="group" aria-label="' + esc(ctx.t('下联选项', 'Second-line options')) + '">';
      opts.forEach(function (o, i) {
        var g = gradeFor(o);
        html += '<button type="button" class="kjmg-opt kjmg-opt--couplet" data-kj-act="pick" data-kj-val="' + i + '" aria-label="' + esc(ctx.t('选项 ', 'Option ') + (i + 1) + '：' + ctx.L(o.text) + '（' + gradeWord(g) + '）') + '">' +
          '<span class="kjmg-opt-key" aria-hidden="true">' + (i + 1) + '</span>' +
          '<span class="kjmg-opt-text">' + esc(ctx.L(o.text)) + '</span>' +
          '<span class="kjmg-opt-mark" aria-hidden="true"></span>' +
          '</button>';
      });
      html += '</div>';
      html += '<p class="kjmg-keyhint">' + esc(ctx.t('键盘：按 1–4 选择；点击亦可。', 'Keyboard: press 1–4 to choose, or click.')) + '</p>';
      html += '</div>';
      if (basis) html += '<div class="kjmg-foot">' + basisHTML(ctx, basis) + '</div>';
      return html;
    }

    function feedbackView() {
      var r = rounds[idx];
      var o = r.options[chosen];
      var g = gradeFor(o);
      var bestIdx = -1;
      for (var i = 0; i < r.options.length; i++) { if (gradeFor(r.options[i]) === 'excellent') { bestIdx = i; break; } }
      var html = headerHTML(ctx, {
        kicker: ctx.t('童试 · 对句', 'Entry examination · Couplet'),
        title: ctx.t('对句', 'Couplet'),
        step: ctx.t('第 {n} / {m} 联', 'Couplet {n} / {m}').replace('{n}', idx + 1).replace('{m}', rounds.length),
        sub: ctx.t('塾师朱批', 'The tutor’s red-ink comment')
      });
      html += '<div class="kjmg-stage">';
      html += '<div class="kjmg-couplet-card kjmg-couplet-card--small">' +
        '<div class="kjmg-couplet-tag">' + esc(ctx.t('上联', 'First line')) + '</div>' +
        '<p class="kjmg-couplet-stem">' + esc(ctx.L(r.stem)) + '</p></div>';
      html += '<div class="kjmg-feedback kjmg-feedback--' + g + '">' +
        '<div class="kjmg-feedback-head">' +
        '<span class="kjmg-grade kjmg-grade--' + g + '">' + esc(gradeWord(g)) + '</span>' +
        '<span class="kjmg-feedback-title">' + esc(g === 'bad' ? ctx.t('这一联失对了', 'This line missed') : ctx.t('这一联对上了', 'This line pairs')) + '</span>' +
        '</div>' +
        '<p class="kjmg-feedback-pick"><span class="kjmg-mono-label">' + esc(ctx.t('你选', 'You chose')) + '</span>' + esc(ctx.L(o.text)) + '</p>' +
        '<p class="kjmg-feedback-comment">' + esc(ctx.L(o.comment || o.note || '')) + '</p>' +
        (g === 'bad' && bestIdx >= 0 ? '<div class="kjmg-feedback-better"><span class="kjmg-mono-label">' + esc(ctx.t('更工稳的下联', 'A stronger match')) + '</span><p>' + esc(ctx.L(r.options[bestIdx].text)) + '</p><p class="kjmg-feedback-comment">' + esc(ctx.L(r.options[bestIdx].comment || '')) + '</p></div>' : '') +
        (r.explain ? '<p class="kjmg-feedback-explain"><span class="kjmg-mono-label">' + esc(ctx.t('记一句', 'Take away')) + '</span>' + esc(ctx.L(r.explain)) + '</p>' : '') +
        '</div>';
      html += '<div class="kjmg-actions"><button type="button" class="kjmg-btn kjmg-btn--primary" data-kj-act="next">' +
        esc(idx + 1 >= rounds.length ? ctx.t('看结果', 'See result') : ctx.t('下一联', 'Next couplet')) + ' <kbd>Enter</kbd></button></div>';
      html += '</div>';
      return html;
    }

    function resultView() {
      var passedCount = 0, exc = 0, good = 0, bad = 0, scoreSum = 0;
      picks.forEach(function (p) {
        if (p.grade !== 'bad') passedCount++;
        if (p.grade === 'excellent') exc++;
        else if (p.grade === 'good') good++;
        else bad++;
        scoreSum += p.grade === 'excellent' ? 1 : p.grade === 'good' ? 0.7 : 0;
      });
      var passed = passedCount >= passLine;
      var score = rounds.length ? scoreSum / rounds.length : 0;
      var html = headerHTML(ctx, {
        kicker: ctx.t('童试 · 放榜前', 'Entry examination · Before the list'),
        title: ctx.t('对句结果', 'Couplet result'),
        step: ctx.t('过线 {p} / {m} 联', 'Pass line {p} / {m}').replace('{p}', passLine).replace('{m}', rounds.length),
        sub: passed ? ctx.t('过线。塾师点了点头，你可以入场了。', 'You cleared the line. The tutor nods: you may enter.') : ctx.t('未过线。对句只是第一道门——可以再来一次。', 'Below the line. The couplet is only the first gate—you can try again.')
      });
      html += '<div class="kjmg-stage">';
      html += '<div class="kjmg-result ' + (passed ? 'kjmg-result--pass' : 'kjmg-result--fail') + '">' +
        '<div class="kjmg-result-head">' +
        '<span class="kjmg-seal kjmg-seal--lg' + (passed ? '' : ' kjmg-seal--ghost') + '" aria-hidden="true">' + esc(passed ? ctx.t('过', 'Pass') : ctx.t('止', 'Stop')) + '</span>' +
        '<div><div class="kjmg-result-kicker">' + esc(passed ? ctx.t('对句过线', 'Couplet passed') : ctx.t('对句未过线', 'Couplet below the line')) + '</div>' +
        '<div class="kjmg-result-title">' + esc(ctx.t('对上 {c} / {m} 联', '{c} of {m} couplets passed').replace('{c}', passedCount).replace('{m}', rounds.length)) + '</div>' +
        '<div class="kjmg-result-sub">' + esc(ctx.t('工对 {a} · 宽对 {b} · 失对 {c}', 'Excellent {a} · Acceptable {b} · Failed {c}').replace('{a}', exc).replace('{b}', good).replace('{c}', bad)) + '</div></div></div>' +
        '<div class="kjmg-stats">' +
        '<div class="kjmg-stat"><span class="kjmg-stat-k">' + esc(ctx.t('对句分（游戏化）', 'Couplet score (game)')) + '</span><span class="kjmg-stat-v">' + Math.round(score * 100) + '</span></div>' +
        '<div class="kjmg-stat"><span class="kjmg-stat-k">' + esc(ctx.t('过线要求', 'Pass line')) + '</span><span class="kjmg-stat-v">' + passLine + ' / ' + rounds.length + '</span></div>' +
        '<div class="kjmg-stat"><span class="kjmg-stat-k">' + esc(ctx.t('记录方式', 'Recorded as')) + '</span><span class="kjmg-stat-v">' + esc(passed ? ctx.t('过线', 'Passed') : ctx.t('未过线', 'Not passed')) + '</span></div>' +
        '</div>' +
        (picks.length ? '<ul class="kjmg-picklist">' + picks.map(function (p, i) {
          return '<li><span class="kjmg-mono-label">' + esc(ctx.t('第 ', 'No. ') + (i + 1) + ctx.t(' 联', '')) + '</span><span class="kjmg-pick-grade kjmg-pick-grade--' + p.grade + '">' + esc(gradeWord(p.grade)) + '</span><span>' + esc(p.text) + '</span></li>';
        }).join('') + '</ul>' : '') +
        '<p class="kjmg-note">' + esc(passed
          ? ctx.t('对句等第与分数为游戏化判定；史料没有给童试留下全国统一的录取率，这一关不显示“通过率”。', 'Couplet grades and points are a game check; no national pass rate survives for the entry gate, so no “pass rate” is shown.')
          : ctx.t('童试止步不是“你不行”：对句只是第一道门。史料没有全国统一录取率；本局按游戏化判定结算。', 'Stopping here is not a verdict on you: the couplet is only the first gate. No national pass rate survives; this run uses a game check.')) + '</p>';
      html += '<div class="kjmg-actions"><button type="button" class="kjmg-btn kjmg-btn--primary" data-kj-act="done">' + esc(ctx.t('继续', 'Continue')) + ' <kbd>Enter</kbd></button></div>';
      html += '</div></div>';
      return html;
    }

    function render() {
      if (phase === 'question') ctx.frame.innerHTML = roundView();
      else if (phase === 'feedback') ctx.frame.innerHTML = feedbackView();
      else ctx.frame.innerHTML = resultView();
      ctx.setPhase(phase);
    }

    function pick(i) {
      if (phase !== 'question') return;
      var r = rounds[idx];
      if (i < 0 || i >= r.options.length) return;
      chosen = i;
      var g = gradeFor(r.options[i]);
      picks.push({ round: idx, index: i, grade: g, text: ctx.L(r.options[i].text), pass: g !== 'bad' });
      locks.push(g);
      ctx.sfx(g === 'bad' ? 'bad' : 'good');
      phase = 'feedback';
      render();
      var gWord = gradeWord(g);
      ctx.announce(ctx.t('第 {n} 联：{g}。', 'Couplet {n}: {g}.').replace('{n}', idx + 1).replace('{g}', gWord) + ' ' + ctx.L(r.options[i].comment || ''));
      var btn = ctx.frame.querySelector('[data-kj-act="next"]');
      ctx.focus(btn || ctx.root);
    }

    function next() {
      if (phase !== 'feedback') return;
      if (idx + 1 >= rounds.length) {
        phase = 'result';
        render();
        ctx.focus(ctx.frame.querySelector('[data-kj-act="done"]') || ctx.root);
        ctx.announce(ctx.t('对句结果已出。', 'Couplet result is ready.'));
        return;
      }
      idx++; chosen = -1; phase = 'question';
      render();
      ctx.focus(ctx.root);
      ctx.announce(ctx.t('第 {n} 联，上联：', 'Couplet {n}, first line: ').replace('{n}', idx + 1) + ctx.L(rounds[idx].stem));
    }

    function finish() {
      var exc = 0, good = 0, bad = 0, passedCount = 0, scoreSum = 0;
      picks.forEach(function (p) {
        if (p.grade !== 'bad') passedCount++;
        if (p.grade === 'excellent') { exc++; scoreSum += 1; }
        else if (p.grade === 'good') { good++; scoreSum += 0.7; }
        else bad++;
      });
      var roundsN = rounds.length;
      var score = roundsN ? scoreSum / roundsN : 0;
      var passed = passedCount >= passLine;
      var passedScores = picks.filter(function (p) { return p.grade !== 'bad'; }).map(function (p) { return p.grade === 'excellent' ? 100 : 70; });
      var duijuScore = passed ? Math.round(passedScores.reduce(function (a, b) { return a + b; }, 0) / Math.max(1, passedScores.length)) : 0;
      ctx.done({
        passed: passed,
        success: passed,
        correct: passedCount,
        rounds: roundsN,
        score: Math.round(score * 100) / 100,
        duijuScore: duijuScore,
        gateScore: duijuScore,
        roundScores: picks.map(function (p) { return p.grade === 'excellent' ? 100 : p.grade === 'good' ? 70 : 0; }),
        excellent: exc, good: good, bad: bad,
        passLine: passLine,
        detail: { picks: picks, passLine: passLine, rounds: roundsN, passedScores: passedScores },
        result: passed
          ? { zh: '对句过线：对上 ' + passedCount + ' / ' + roundsN + ' 联。', en: 'Couplet passed: ' + passedCount + ' of ' + roundsN + ' matched.' }
          : { zh: '对句未过线：对上 ' + passedCount + ' / ' + roundsN + ' 联。', en: 'Couplet below the line: ' + passedCount + ' of ' + roundsN + ' matched.' }
      });
    }

    function onKey(e, info) {
      if (phase === 'question') {
        if (/^[1-9]$/.test(info.key)) { pick(Number(info.key) - 1); return true; }
        return false;
      }
      if (phase === 'feedback') {
        if (info.key === 'Enter' || info.key === ' ' || info.code === 'Space') { next(); return true; }
        return false;
      }
      if (phase === 'result') {
        if (info.key === 'Enter' || info.key === ' ' || info.code === 'Space') { finish(); return true; }
        return false;
      }
      return false;
    }

    ctx.on(ctx.frame, 'click', function (e) {
      var el = e.target.closest ? e.target.closest('[data-kj-act]') : null;
      if (!el || !ctx.frame.contains(el)) return;
      var act = el.getAttribute('data-kj-act');
      if (act === 'pick') { ctx.sfx('tap'); pick(Number(el.getAttribute('data-kj-val'))); }
      else if (act === 'next') { ctx.sfx('tap'); next(); }
      else if (act === 'done') { ctx.sfx('confirm'); finish(); }
    });

    render();
    ctx.announce(ctx.t('童试对句：第 1 联，上联 ', 'Entry couplet: first line ') + ctx.L(rounds[0].stem));
  };

  /* ======================================================================== 2. POTI (破题) */
  factories.poti = function (ctx) {
    var model = pickPoti(ctx.data, ctx.state);
    var ctxKind = (ctx.state.ctx === 'kekao' || ctx.state.ctx === 'xiangshi') ? ctx.state.ctx
      : (model && (model.id === 'kekao' || model.session === 0) ? 'kekao' : 'xiangshi');
    var mode = (model && Array.isArray(model.blocks) && model.blocks.length) ? 'blocks' : 'options';
    var blocks = mode === 'blocks' ? model.blocks.slice(0, 6) : [];
    var options = mode === 'options' ? model.options.slice(0, 4) : [];
    var n = mode === 'blocks' ? blocks.length : options.length;

    var hintsAvail = Number(ctx.state.hints) || 0;
    var messagesAvail = Number(ctx.state.messages) || 0;
    var hintUsed = false, msgUsed = false, reselectUsed = false;
    var hintLine = '';
    var eliminated = {};     // block index -> 'hint' | 'msg'
    var hintRemoved = {};    // legacy options eliminated by message
    var removedLegacy = -1;
    var selected = [];       // block indices in slot order
    var chosen = -1;         // legacy option index
    var phase = 'select';
    var started = Date.now();
    var timeoutId = null;
    var feedbackGrade = null;

    ctx.root.classList.add('kjmg--paper');
    ctx.bindKeys(onKey);

    function blocksTier(i) { return blocks[i] ? blocks[i].tier : 'bad'; }
    function computeGrade() {
      if (mode === 'blocks') {
        var best = 0, bad = 0;
        selected.forEach(function (i) {
          var t = blocksTier(i);
          if (t === 'best') best++;
          else if (t === 'bad') bad++;
        });
        if (selected.length === 2 && best === 2) return 'good';
        if (bad === 0 && best >= 1) return 'fair';
        return 'poor';
      }
      var o = options[chosen];
      if (!o) return 'poor';
      var g = o.grade;
      if (g === 'good' || g === 'upper' || g === 'excellent' || g === 'best') return 'good';
      if (g === 'fair' || g === 'middle' || g === 'ok') return 'fair';
      return 'poor';
    }
    function defaultsFor(grade) {
      if (grade === 'good') return { quality: 8, presence: 14 };
      if (grade === 'fair') return { quality: 5, presence: 8 };
      return { quality: 2, presence: 2 };
    }
    function gradeMeta() {
      if (gradeMeta._c) return gradeMeta._c;
      var m = mode === 'blocks' ? null : options[chosen];
      var d = defaultsFor(feedbackGrade);
      var q = m && m.quality != null ? clamp(m.quality, 0, 10) : d.quality;
      var p = m && m.presence != null ? clamp(m.presence, 0, 16) : d.presence;
      gradeMeta._c = { quality: q, presence: p };
      return gradeMeta._c;
    }
    function feedbackText(grade) {
      var fb = model.feedback || {};
      var key = grade === 'good' ? 'upper' : grade === 'fair' ? 'middle' : 'lower';
      var v = fb[key] || fb[grade];
      if (!v) {
        if (grade === 'good') return ctx.t('切中题眼，破得含蓄有层次。上等。', 'It seizes the pivot and opens with subtlety. Upper grade.');
        if (grade === 'fair') return ctx.t('意思不差，但偏于直述或复述题面。中等。', 'The sense is right, but it states or repeats the prompt too directly. Middle grade.');
        return ctx.t('题眼偏移或犯题面。下等。', 'The pivot is missed or the prompt is repeated. Lower grade.');
      }
      return ctx.L(v);
    }
    function gradeLabel(g) {
      return g === 'good' ? ctx.t('上等', 'Upper') : g === 'fair' ? ctx.t('中等', 'Middle') : ctx.t('下等', 'Lower');
    }
    function promptTags() {
      var tags = tagHTML(ctx.t('等第与朱批为游戏化评分', 'Grades and comments are game scoring'), 'red');
      var ev = model.evidence || model.basis;
      if (ev && ev.kind) tags += tagHTML(basisLabel(ev.kind, ctx.lang));
      if (model.source) tags += tagHTML(ctx.t('来源 ', 'Source ') + ctx.srcLabel(model.source));
      return tags;
    }
    function promptBlock() {
      return '<div class="kjmg-prompt">' +
        (model.label ? '<div class="kjmg-prompt-kicker">' + esc(isObj(model.label) ? ctx.L(model.label) : basisLabel(model.label, ctx.lang)) + '</div>' : '') +
        '<p class="kjmg-prompt-text">' + esc(ctx.L(model.prompt)) + '</p>' +
        (ctx.lang === 'en' && model.prompt && isObj(model.prompt) && model.prompt.zh ? '<p class="kjmg-prompt-zh" lang="zh-CN">' + esc(model.prompt.zh) + '</p>' : '') +
        (model.note ? '<p class="kjmg-prompt-note"><span class="kjmg-mono-label">' + esc(ctx.t('题注', 'Note')) + '</span>' + esc(ctx.L(model.note)) + '</p>' : '') +
        '</div>';
    }
    function slotsHTML() {
      var s1 = selected[0] != null ? ctx.L(blocks[selected[0]].text) : null;
      var s2 = selected[1] != null ? ctx.L(blocks[selected[1]].text) : null;
      return '<div class="kjmg-slots" aria-label="' + esc(ctx.t('已选句块', 'Selected blocks')) + '">' +
        '<div class="kjmg-slot' + (s1 ? ' is-filled' : '') + '"><span class="kjmg-slot-k">' + esc(ctx.t('起句', 'Opening')) + '</span><span class="kjmg-slot-v">' + esc(s1 || ctx.t('点选句块放入', 'Pick a block')) + '</span></div>' +
        '<div class="kjmg-slot' + (s2 ? ' is-filled' : '') + '"><span class="kjmg-slot-k">' + esc(ctx.t('承句', 'Carrying line')) + '</span><span class="kjmg-slot-v">' + esc(s2 || ctx.t('再选一块', 'Pick one more')) + '</span></div>' +
        '</div>';
    }

    function selectView() {
      var isKekao = ctxKind === 'kekao';
      var html = headerHTML(ctx, {
        kicker: isKekao ? ctx.t('科考 · 破题', 'Qualifying test · Opening the theme') : ctx.t('乡试 · 破题', 'Provincial examination · Opening the theme'),
        title: ctx.t('破题', 'Opening the theme'),
        step: isKekao ? ctx.t('门 2 · 科考', 'Gate 2 · Qualifying test') : ctx.t('第 {n} 场 · 发题', 'Session {n} · Prompt').replace('{n}', Number(ctx.state.session) || 1),
        sub: mode === 'blocks'
          ? ctx.t('从六个句块中选两块，依次作“起句”“承句”。两块都切中题旨为上等；不犯题面、至少一块切题为中等；其余为下等。', 'Pick two of the six blocks, in order, as “opening” and “carrying line.” Two on-theme blocks make an upper grade; no off-theme block and at least one on-theme makes middle; anything else is lower.')
          : ctx.t('从四个开头中选一个最切题旨的。选后由考官给朱批。', 'Pick the opening that best seizes the theme; the examiner will comment.'),
        tags: promptTags()
      });
      html += '<div class="kjmg-stage">' + promptBlock();
      if (ctx.assist) {
        var hint = model.assistHint ? ctx.L(model.assistHint) : (model.note ? ctx.L(model.note) : ctx.t('破题要诀：抓住题眼，含蓄点破，不直抄题面、不添字、不套语。', 'Opening rule: seize the pivot, hint rather than spell out, never copy or pad the prompt.'));
        html += '<p class="kjmg-assist-note">' + esc(ctx.t('辅助提示：', 'Assist: ') + hint) + '</p>';
      }
      if (mode === 'blocks') {
        html += slotsHTML();
        html += '<div class="kjmg-blocks" role="group" aria-label="' + esc(ctx.t('句块', 'Blocks')) + '">';
        blocks.forEach(function (b, i) {
          var isSel = selected.indexOf(i) >= 0;
          var elim = eliminated[i];
          var slotNo = selected.indexOf(i);
          html += '<button type="button" class="kjmg-block' + (isSel ? ' is-selected' : '') + (elim ? ' is-eliminated' : '') + '" data-kj-act="block" data-kj-val="' + i + '"' +
            ' aria-pressed="' + (isSel ? 'true' : 'false') + '"' + (elim ? ' disabled' : '') + '>' +
            '<span class="kjmg-block-key" aria-hidden="true">' + (i + 1) + '</span>' +
            '<span class="kjmg-block-text">' + esc(ctx.L(b.text)) + '</span>' +
            (isSel ? '<span class="kjmg-block-slot">' + esc(slotNo === 0 ? ctx.t('起', '1') : ctx.t('承', '2')) + '</span>' : '') +
            (elim ? '<span class="kjmg-block-elim">' + esc(elim === 'hint' ? ctx.t('师说已划去', 'Ruled out by hint') : ctx.t('消息已划去', 'Ruled out by message')) + '</span>' : '') +
            '</button>';
        });
        html += '</div>';
        html += '<div class="kjmg-tools">' +
          '<button type="button" class="kjmg-btn kjmg-btn--soft" data-kj-act="hint"' + ((hintUsed || hintsAvail <= 0 || countBadLeft() === 0) ? ' disabled' : '') + '>' + esc(hintUsed ? ctx.t('师说已用', 'Hint used') : ctx.t('回想师说（−1 提示）', 'Recall the teacher (−1 hint)')) + '</button>' +
          '<button type="button" class="kjmg-btn kjmg-btn--soft" data-kj-act="message"' + ((msgUsed || messagesAvail <= 0 || countBadLeft() === 0) ? ' disabled' : '') + '>' + esc(msgUsed ? ctx.t('消息已用', 'Message used') : ctx.t('用一条消息（−1）', 'Use a message (−1)')) + '</button>' +
          '<button type="button" class="kjmg-btn kjmg-btn--soft" data-kj-act="reselect"' + ((reselectUsed || selected.length === 0) ? ' disabled' : '') + '>' + esc(reselectUsed ? ctx.t('已重选', 'Re-picked') : ctx.t('再想一刻（1 次）', 'Rethink once')) + '</button>' +
          '</div>';
        if (hintLine) html += '<p class="kjmg-hintline" role="note">' + esc(hintLine) + '</p>';
        html += '<div class="kjmg-actions"><button type="button" class="kjmg-btn kjmg-btn--primary" data-kj-act="submit"' + (selected.length !== 2 ? ' disabled' : '') + '>' + esc(ctx.t('呈给考官', 'Submit to the examiner')) + ' <kbd>Enter</kbd></button></div>';
        html += '<p class="kjmg-keyhint">' + esc(ctx.t('键盘：1–6 选/取消句块；Enter 提交；Esc 清空重选。选错可再点取消。', 'Keyboard: 1–6 pick/unpick; Enter submits; Esc clears. Click a selected block to remove it.')) + '</p>';
      } else {
        html += '<div class="kjmg-options" role="radiogroup" aria-label="' + esc(ctx.t('破题开头', 'Opening options')) + '">';
        options.forEach(function (o, i) {
          var isSel = chosen === i;
          var gone = hintRemoved[i];
          html += '<button type="button" class="kjmg-opt kjmg-opt--poti' + (isSel ? ' is-selected' : '') + '" role="radio" aria-checked="' + (isSel ? 'true' : 'false') + '" data-kj-act="opt" data-kj-val="' + i + '"' + (gone ? ' disabled' : '') + '>' +
            '<span class="kjmg-opt-key" aria-hidden="true">' + (i + 1) + '</span>' +
            '<span class="kjmg-opt-text">' + esc(ctx.L(o.text)) + '</span>' +
            (gone ? '<span class="kjmg-block-elim">' + esc(ctx.t('消息已划去', 'Ruled out by message')) + '</span>' : '') +
            '</button>';
        });
        html += '</div>';
        html += '<div class="kjmg-tools">' +
          '<button type="button" class="kjmg-btn kjmg-btn--soft" data-kj-act="hint"' + ((hintUsed || hintsAvail <= 0) ? ' disabled' : '') + '>' + esc(hintUsed ? ctx.t('师说已用', 'Hint used') : ctx.t('回想师说（−1 提示）', 'Recall the teacher (−1 hint)')) + '</button>' +
          '<button type="button" class="kjmg-btn kjmg-btn--soft" data-kj-act="message"' + ((msgUsed || messagesAvail <= 0 || countPoorLeft() === 0) ? ' disabled' : '') + '>' + esc(msgUsed ? ctx.t('消息已用', 'Message used') : ctx.t('用一条消息（−1）', 'Use a message (−1)')) + '</button>' +
          '<button type="button" class="kjmg-btn kjmg-btn--soft" data-kj-act="reselect"' + ((reselectUsed || chosen < 0) ? ' disabled' : '') + '>' + esc(reselectUsed ? ctx.t('已重选', 'Re-picked') : ctx.t('再想一刻（1 次）', 'Rethink once')) + '</button>' +
          '</div>';
        if (hintLine) html += '<p class="kjmg-hintline" role="note">' + esc(hintLine) + '</p>';
        html += '<div class="kjmg-actions"><button type="button" class="kjmg-btn kjmg-btn--primary" data-kj-act="submit"' + (chosen < 0 ? ' disabled' : '') + '>' + esc(ctx.t('呈给考官', 'Submit to the examiner')) + ' <kbd>Enter</kbd></button></div>';
        html += '<p class="kjmg-keyhint">' + esc(ctx.t('键盘：1–4 选择开头；Enter 提交；Esc 清空重选。', 'Keyboard: 1–4 pick an opening; Enter submits; Esc clears.')) + '</p>';
      }
      html += '</div>';
      var ev = model.evidence || model.basis;
      if (ev && (ev.note || ev.refs)) html += '<div class="kjmg-foot">' + basisHTML(ctx, ev) + '</div>';
      return html;
    }

    function countBadLeft() {
      var c = 0;
      for (var i = 0; i < blocks.length; i++) { if (blocksTier(i) === 'bad' && !eliminated[i]) c++; }
      return c;
    }
    function countPoorLeft() {
      var c = 0;
      for (var i = 0; i < options.length; i++) { if (i !== removedLegacy && normGrade(options[i]) === 'poor') c++; }
      return c;
    }
    function normGrade(o) {
      var g = o && o.grade;
      if (g === 'good' || g === 'upper' || g === 'excellent' || g === 'best') return 'good';
      if (g === 'fair' || g === 'middle' || g === 'ok') return 'fair';
      return 'poor';
    }

    function feedbackView() {
      var g = feedbackGrade;
      var meta = gradeMeta();
      var isKekao = ctxKind === 'kekao';
      var html = headerHTML(ctx, {
        kicker: isKekao ? ctx.t('科考 · 破题朱批', 'Qualifying test · Examiner’s comment') : ctx.t('乡试 · 破题朱批', 'Provincial examination · Examiner’s comment'),
        title: ctx.t('破题', 'Opening the theme'),
        step: gradeLabel(g),
        sub: isKekao ? (g === 'poor' ? ctx.t('科考破题下等：止步于第二道门。', 'Lower grade in the qualifying test: the second gate stops here.') : ctx.t('科考破题' + gradeLabel(g) + '：过关。', 'Qualifying-test opening: ' + gradeLabel(g) + '—you pass.'))
          : ctx.t('本场破题计入卷质（上 100 / 中 65 / 下 30）。', 'This opening counts toward quality (upper 100 / middle 65 / lower 30).')
      });
      html += '<div class="kjmg-stage">' + promptBlock();
      html += '<div class="kjmg-feedback kjmg-feedback--' + (g === 'good' ? 'excellent' : g === 'fair' ? 'good' : 'bad') + '">' +
        '<div class="kjmg-feedback-head">' +
        '<span class="kjmg-grade kjmg-grade--' + (g === 'good' ? 'excellent' : g === 'fair' ? 'good' : 'bad') + '">' + esc(gradeLabel(g)) + '</span>' +
        '<span class="kjmg-feedback-title">' + esc(isKekao ? (g === 'poor' ? ctx.t('下等 · 科考止步', 'Lower · stops at the qualifying test') : ctx.t('破题过关', 'Opening passed')) : ctx.t('考官朱批', 'Examiner’s comment')) + '</span>' +
        '</div>' +
        '<p class="kjmg-feedback-comment">' + esc(feedbackText(g)) + '</p>';
      if (mode === 'blocks') {
        html += '<div class="kjmg-feedback-sub"><span class="kjmg-mono-label">' + esc(ctx.t('你选的句块', 'Your blocks')) + '</span></div><ul class="kjmg-picklist">';
        selected.forEach(function (i, si) {
          var b = blocks[i];
          var t = b.tier;
          html += '<li><span class="kjmg-mono-label">' + esc(si === 0 ? ctx.t('起句', 'Opening') : ctx.t('承句', 'Carrying')) + '</span>' +
            '<span class="kjmg-pick-grade kjmg-pick-grade--' + (t === 'best' ? 'excellent' : t === 'ok' ? 'good' : 'bad') + '">' + esc(t === 'best' ? ctx.t('切题', 'On theme') : t === 'ok' ? ctx.t('可接受', 'Acceptable') : ctx.t('离题', 'Off theme')) + '</span>' +
            '<span>' + esc(ctx.L(b.text)) + '</span>' +
            (t === 'bad' && b.why ? '<span class="kjmg-pick-why">' + esc(ctx.L(b.why)) + '</span>' : '') +
            '</li>';
        });
        html += '</ul>';
        if (g !== 'good') {
          var bests = [];
          blocks.forEach(function (b, i) { if (b.tier === 'best' && selected.indexOf(i) < 0) bests.push(b); });
          if (bests.length) {
            html += '<div class="kjmg-feedback-better"><span class="kjmg-mono-label">' + esc(ctx.t('更切题的一种破法', 'A more on-theme opening')) + '</span>';
            bests.slice(0, 2).forEach(function (b) {
              html += '<p class="kjmg-better-block">' + esc(ctx.L(b.text)) + (b.why ? ' <span class="kjmg-better-why">' + esc(ctx.L(b.why)) + '</span>' : '') + '</p>';
            });
            html += '<p class="kjmg-feedback-comment">' + esc(ctx.t('两块都从题眼处落笔、点破而不直露，合为上等。', 'Two blocks that both open from the pivot—hinting, not spelling out—make an upper grade.')) + '</p></div>';
          }
        }
      } else {
        html += '<p class="kjmg-feedback-pick"><span class="kjmg-mono-label">' + esc(ctx.t('你选的开头', 'Your opening')) + '</span>' + esc(ctx.L(options[chosen].text)) + '</p>';
        if (g !== 'good') {
          var goodIdx = -1;
          for (var i = 0; i < options.length; i++) { if (normGrade(options[i]) === 'good') { goodIdx = i; break; } }
          if (goodIdx >= 0) html += '<div class="kjmg-feedback-better"><span class="kjmg-mono-label">' + esc(ctx.t('更切题的开头', 'A more on-theme opening')) + '</span><p>' + esc(ctx.L(options[goodIdx].text)) + '</p><p class="kjmg-feedback-comment">' + esc(ctx.L(options[goodIdx].comment || '')) + '</p></div>';
        }
        if (hintLine) html += '<p class="kjmg-hintline">' + esc(hintLine) + '</p>';
      }
      html += '<div class="kjmg-chips">' +
        '<span class="kjmg-chip">' + esc(ctx.t('卷质 ', 'Quality +')) + '+' + meta.quality + '</span>' +
        '<span class="kjmg-chip">' + esc(ctx.t('临场 ', 'Presence +')) + '+' + meta.presence + '</span>' +
        (mode === 'blocks' ? '<span class="kjmg-chip">' + esc(ctx.t('提示 ', 'Hints ')) + (hintUsed ? '−1' : '0') + ' · ' + esc(ctx.t('消息 ', 'Messages ')) + (msgUsed ? '−1' : '0') + '</span>' : '') +
        '</div>';
      html += '<p class="kjmg-note">' + esc(isKekao
        ? (g === 'poor' ? ctx.t('破题下等不是“你不会写”：题眼抓偏在科场很常见。本局按游戏化判定结算；可“再考一次”，换个考区或签。', 'A lower opening is not “you cannot write”: missing the pivot was common. This run uses a game check; start again with the same or another region.')
          : ctx.t('科考仅明代有约 10% 的参照（郭培贵 2006）；清代无可靠统计，本关为游戏化判定。', 'Only the Ming qualifying test has a reference figure (about 10%, Guo Peigui 2006); no reliable Qing figure survives, so this gate is a game check.'))
        : ctx.t('破题等第为游戏化评分，非真实考官口味；乡试不因破题下等止步，但会拉低卷质。', 'Opening grades are game scoring, not a real examiner’s taste; a lower opening does not end the provincial run, but lowers quality.')) + '</p>';
      html += '<div class="kjmg-actions"><button type="button" class="kjmg-btn kjmg-btn--primary" data-kj-act="continue">' + esc(ctx.t('继续', 'Continue')) + ' <kbd>Enter</kbd></button></div>';
      html += '</div>';
      var ev = model.evidence || model.basis;
      if (ev && (ev.note || ev.refs)) html += '<div class="kjmg-foot">' + basisHTML(ctx, ev) + '</div>';
      return html;
    }

    function render() {
      ctx.frame.innerHTML = phase === 'select' ? selectView() : feedbackView();
      ctx.setPhase(phase);
    }

    function selectedSummary() {
      if (mode === 'blocks') {
        return selected.map(function (i) { return ctx.L(blocks[i].text); }).join('；');
      }
      return chosen >= 0 ? ctx.L(options[chosen].text) : '';
    }

    function toggleBlock(i) {
      if (phase !== 'select' || i < 0 || i >= blocks.length || eliminated[i]) return;
      var at = selected.indexOf(i);
      if (at >= 0) selected.splice(at, 1);
      else if (selected.length < 2) selected.push(i);
      else { ctx.announce(ctx.t('已选两块；先点一块取消，再换。', 'Two blocks selected; remove one before adding another.')); return; }
      ctx.sfx('tap');
      render();
      ctx.focus(ctx.root);
      ctx.announce(selected.length === 0 ? ctx.t('已清空句块。', 'Blocks cleared.')
        : ctx.t('已选 {n} 块：{s}', '{n} selected: {s}').replace('{n}', selected.length).replace('{s}', selectedSummary()));
    }
    function pickOption(i) {
      if (phase !== 'select' || i < 0 || i >= options.length || i === removedLegacy) return;
      chosen = i;
      ctx.sfx('tap');
      render();
      ctx.focus(ctx.root);
      ctx.announce(ctx.t('已选开头：', 'Opening selected: ') + ctx.L(options[i].text));
    }
    function useHint() {
      if (phase !== 'select' || hintUsed || hintsAvail <= 0) return;
      if (mode === 'blocks') {
        if (countBadLeft() === 0) return;
        var target = -1, i;
        for (i = 0; i < blocks.length; i++) { if (blocksTier(i) === 'bad' && !eliminated[i] && selected.indexOf(i) < 0) { target = i; break; } }
        if (target < 0) { for (i = 0; i < blocks.length; i++) { if (blocksTier(i) === 'bad' && !eliminated[i]) { target = i; break; } } }
        if (target >= 0) {
          eliminated[target] = 'hint';
          var at = selected.indexOf(target);
          if (at >= 0) selected.splice(at, 1);
        }
        hintUsed = true;
        hintLine = ctx.t('师说：有些句子只是把题面换个说法，或把题旨读偏了——已替你划去一块。', 'The teacher: some lines merely rephrase the prompt or bend its theme—one block is ruled out for you.');
      } else {
        hintUsed = true;
        hintLine = ctx.t('师说：' + (model.note ? ctx.L(model.note) : ctx.t('先抓题眼，再看哪一句破得含蓄不直露。', 'Find the pivot first; then ask which opening hints rather than spells out.')), 'The teacher: ' + (model.note ? ctx.L(model.note) : 'Find the pivot first; then ask which opening hints rather than spells out.'));
      }
      ctx.sfx('paper');
      render();
      ctx.focus(ctx.frame.querySelector('[data-kj-act="hint"]') || ctx.root);
      ctx.announce(hintLine);
    }
    function useMessage() {
      if (phase !== 'select' || msgUsed || messagesAvail <= 0) return;
      if (mode === 'blocks') {
        if (countBadLeft() === 0) return;
        var target = -1, i;
        for (i = 0; i < blocks.length; i++) { if (blocksTier(i) === 'bad' && !eliminated[i]) { target = i; break; } }
        if (target >= 0) {
          eliminated[target] = 'msg';
          var at = selected.indexOf(target);
          if (at >= 0) selected.splice(at, 1);
        }
        msgUsed = true;
        hintLine = ctx.t('消息：邻号递来一句话——“那几句离题，别选。”已划去一块。', 'A message from a neighbour: “Those lines are off the theme—don’t pick them.” One block is ruled out.');
      } else {
        if (countPoorLeft() === 0) return;
        var p = -1, j;
        for (j = 0; j < options.length; j++) { if (j !== removedLegacy && normGrade(options[j]) === 'poor') { p = j; break; } }
        if (p >= 0) { hintRemoved[p] = true; if (chosen === p) chosen = -1; }
        msgUsed = true;
        hintLine = ctx.t('消息：邻号递来一句话——“有一个开头题眼偏了。”已替你划去。', 'A message from a neighbour: “One opening misses the pivot.” It is ruled out for you.');
      }
      ctx.sfx('paper');
      render();
      ctx.focus(ctx.frame.querySelector('[data-kj-act="message"]') || ctx.root);
      ctx.announce(hintLine);
    }
    function reselect() {
      if (phase !== 'select' || reselectUsed) return;
      if (mode === 'blocks' && selected.length === 0) return;
      if (mode === 'options' && chosen < 0) return;
      selected = []; chosen = -1; reselectUsed = true;
      ctx.sfx('back');
      render();
      ctx.focus(ctx.root);
      ctx.announce(ctx.t('已清空重选。', 'Cleared; pick again.'));
    }

    function submit(timedOut) {
      if (phase !== 'select') return;
      if (timeoutId) { ctx.clearLater(timeoutId); timeoutId = null; }
      if (mode === 'blocks') {
        if (selected.length === 0 && !timedOut) return;
      } else {
        if (chosen < 0 && !timedOut) return;
      }
      feedbackGrade = computeGrade();
      gradeMeta._c = null;
      phase = 'feedback';
      ctx.setMeta('grade', feedbackGrade);
      render();
      ctx.sfx(feedbackGrade === 'poor' ? 'bad' : 'good');
      var gWord = gradeLabel(feedbackGrade);
      ctx.announce(ctx.t('破题{ga}。', 'Opening: {ga}.').replace('{ga}', gWord) + ' ' + feedbackText(feedbackGrade));
      ctx.focus(ctx.frame.querySelector('[data-kj-act="continue"]') || ctx.root);
    }

    function finish() {
      if (phase !== 'feedback') return;
      var g = feedbackGrade;
      var meta = gradeMeta();
      var score = g === 'good' ? 1 : g === 'fair' ? 0.65 : 0.3;
      var themeScore = g === 'good' ? 100 : g === 'fair' ? 65 : 30;
      ctx.done({
        grade: g,
        success: g !== 'poor',
        score: score,
        quality: meta.quality,
        presence: meta.presence,
        themeScore: themeScore,
        hintsUsed: hintUsed ? 1 : 0,
        messagesUsed: msgUsed ? 1 : 0,
        ctx: ctxKind,
        detail: {
          ctx: ctxKind, mode: mode,
          selected: mode === 'blocks' ? selected.map(function (i) { return { id: blocks[i].id || i, tier: blocksTier(i) }; }) : [{ index: chosen, grade: g }],
          hintsUsed: hintUsed ? 1 : 0, messagesUsed: msgUsed ? 1 : 0,
          timedOut: !!finish._timedOut
        },
        result: g === 'good'
          ? { zh: '破题上等：切中题眼，含蓄有层次。', en: 'Upper grade: the pivot is seized, with subtlety.' }
          : g === 'fair'
            ? { zh: '破题中等：意思不差，尚欠一层。', en: 'Middle grade: the sense is right, but it wants another layer.' }
            : { zh: '破题下等：题眼偏移或犯题面。', en: 'Lower grade: the pivot is missed or the prompt repeated.' }
      });
    }

    function onKey(e, info) {
      if (phase === 'feedback') {
        if (info.key === 'Enter' || info.key === ' ' || info.code === 'Space') { finish(); return true; }
        return false;
      }
      if (phase !== 'select') return false;
      var k = info.key;
      if (/^[1-6]$/.test(k)) {
        var i = Number(k) - 1;
        if (mode === 'blocks') {
          if (i < blocks.length) { toggleBlock(i); return true; }
        } else if (i < options.length) { pickOption(i); return true; }
        return false;
      }
      if (k === 'Escape') {
        if (mode === 'blocks' && selected.length) { selected = []; render(); ctx.focus(ctx.root); ctx.announce(ctx.t('已清空句块。', 'Blocks cleared.')); return true; }
        if (mode === 'options' && chosen >= 0) { chosen = -1; render(); ctx.focus(ctx.root); ctx.announce(ctx.t('已清空选择。', 'Selection cleared.')); return true; }
        return false;
      }
      if (k === 'Enter' || k === ' ' || info.code === 'Space') {
        if (info.isButton) return false; // let native buttons (submit, hint, etc.) handle
        if (mode === 'blocks' && selected.length === 2) { submit(); return true; }
        if (mode === 'options' && chosen >= 0) { submit(); return true; }
        if ((mode === 'blocks' ? selected.length === 0 : chosen < 0)) {
          ctx.announce(mode === 'blocks' ? ctx.t('请先选两块句块，再呈给考官。', 'Pick two blocks before submitting.') : ctx.t('请先选一个开头，再呈给考官。', 'Pick an opening before submitting.'));
          return true;
        }
        return false;
      }
      return false;
    }

    ctx.on(ctx.frame, 'click', function (e) {
      var el = e.target.closest ? e.target.closest('[data-kj-act]') : null;
      if (!el || !ctx.frame.contains(el)) return;
      if (el.disabled) return;
      var act = el.getAttribute('data-kj-act');
      var val = Number(el.getAttribute('data-kj-val'));
      if (act === 'block') toggleBlock(val);
      else if (act === 'opt') pickOption(val);
      else if (act === 'hint') useHint();
      else if (act === 'message') useMessage();
      else if (act === 'reselect') reselect();
      else if (act === 'submit') { ctx.sfx('confirm'); submit(false); }
      else if (act === 'continue') { ctx.sfx('confirm'); finish(); }
    });

    render();
    // hard timeout per GDD §6.2: 60s without submit → settle current selection
    timeoutId = ctx.later(function () {
      if (phase === 'select') {
        finish._timedOut = true;
        submit(true);
      }
    }, 60000);
    ctx.announce(ctx.t('破题：', 'Opening the theme: ') + ctx.L(model.prompt));
  };

  function nowMs() {
    try { return (window.performance && window.performance.now) ? window.performance.now() : Date.now(); }
    catch (e) { return Date.now(); }
  }

  /* ======================================================================== 3. WRITE (写卷 · 运笔) */
  factories.write = function (ctx) {
    var STANCE = {
      gong: {
        beats: 4, beatMs: 1800, safe: 0.225, good: 0.40, base: 8,
        zh: '工笔', en: 'Steady hand', zhDesc: '4 拍 · 每拍 1.8 秒 · 稳区 45% · 卷面 +8–12 · 稳中求质', enDesc: '4 beats · 1.8 s each · 45% steady zone · paper +8–12'
      },
      xing: {
        beats: 5, beatMs: 1400, safe: 0.19, good: 0.38, base: 11,
        zh: '行笔', en: 'Swift hand', zhDesc: '5 拍 · 每拍 1.4 秒 · 稳区 38% · 卷面 +11–15 · 快而多险', enDesc: '5 beats · 1.4 s each · 38% steady zone · paper +11–15'
      }
    };
    var COL_TEXTS = ['圣人立言', '以垂后世', '学者循理', '以尽己心', '笔下有法'];
    var ideasAvail = clamp(Number(ctx.state.ideas) || 0, 0, 4);
    var sick = Number(ctx.state.sick) > 0;
    var candleOut = !!ctx.state.candleOut;
    var sickPenalty = sick ? 10 : 0;
    var candlePenalty = candleOut ? 15 : 0;
    var stance = 'gong';
    var useIdeas = ideasAvail > 0;
    var phase = 'prepare';
    var beatIdx = 0, beatResults = [];
    var beatStart = 0, beatDur = 0, beatLocked = false, beatSafe = 0, beatGood = 0;
    var stopLoop = null, hardTimer = null, pausedAt = 0, readyTimer = null;
    var result = null;
    var continueFocused = false;

    ctx.root.classList.add('kjmg--night');
    ctx.bindKeys(onKey);

    function stanceName(st) { return ctx.lang === 'en' ? st.en : st.zh; }
    function dayContext() {
      var bits = [];
      if (ctx.state.day != null) bits.push(ctx.t('第 ' + ctx.state.day + ' 天', 'Day ' + ctx.state.day));
      if (ctx.state.session != null) bits.push(ctx.t('第 ' + ctx.state.session + ' 场', 'Session ' + ctx.state.session));
      if (ctx.state.slot) bits.push(String(ctx.state.slot).slice(-1) === 'N' ? ctx.t('夜', 'night') : ctx.t('昼', 'day'));
      return bits.join(' · ') || ctx.t('号舍 · 朱丝栏', 'The cell · vermilion-ruled paper');
    }
    function penaltiesHTML() {
      var bits = [];
      if (sick) bits.push('<span class="kjmg-chip kjmg-chip--warn">' + esc(ctx.t('带病执笔 · 稳定 −10', 'Writing while ill · stability −10')) + '</span>');
      if (candleOut) bits.push('<span class="kjmg-chip kjmg-chip--warn">' + esc(ctx.t('烛灭 · 稳定 −15', 'Candle out · stability −15')) + '</span>');
      return bits.length ? '<div class="kjmg-chips kjmg-chips--start">' + bits.join('') + '</div>' : '';
    }

    /* ---------- prepare ---------- */
    function prepareHTML() {
      var g = STANCE.gong, x = STANCE.xing;
      var html = headerHTML(ctx, {
        kicker: ctx.t('写卷 · 运笔', 'Writing · The brush'),
        title: ctx.t('落笔', 'Set the brush down'),
        step: dayContext(),
        sub: ctx.t('选一种写法，再落笔。工笔稳、行笔快：速度与卷质，总得自己权衡。', 'Choose a hand, then write. Steady is safer; swift covers more paper—speed against quality is your call.'),
        tags: tagHTML(ctx.t('手感与节奏为游戏化', 'Brush feel is a game convention'), 'red') + (ideasAvail > 0 ? tagHTML(ctx.t('构思 ×' + ideasAvail, 'Ideas ×' + ideasAvail)) : '')
      });
      html += '<div class="kjmg-stage">';
      if (ctx.assist) {
        html += '<p class="kjmg-assist-note">' + esc(ctx.t('稳写辅助已开启：不要求按拍，选好写法后落笔即按普通玩家平均水平结算（工笔 85 / 行笔 70）。', 'Steady-writing assist is on: no timed beats. Pick a hand and write; it settles at an average-player result (steady 85 / swift 70).')) + '</p>';
      }
      html += '<div class="kjmg-stances" role="radiogroup" aria-label="' + esc(ctx.t('写法', 'Hand')) + '">';
      [['gong', g], ['xing', x]].forEach(function (pair, i) {
        var key = pair[0], st = pair[1];
        var on = stance === key;
        html += '<button type="button" class="kjmg-stance' + (on ? ' is-selected' : '') + '" role="radio" aria-checked="' + (on ? 'true' : 'false') + '" data-kj-act="stance" data-kj-val="' + key + '">' +
          '<span class="kjmg-stance-head"><span class="kjmg-stance-key" aria-hidden="true">' + (i + 1) + '</span><span class="kjmg-stance-name">' + esc(stanceName(st)) + '</span>' +
          (on ? '<span class="kjmg-stance-on">' + esc(ctx.t('已选', 'Selected')) + '</span>' : '') + '</span>' +
          '<span class="kjmg-stance-desc">' + esc(ctx.lang === 'en' ? st.enDesc : st.zhDesc) + '</span>' +
          '</button>';
      });
      html += '</div>';
      html += '<div class="kjmg-prep-extra">' +
        '<label class="kjmg-check' + (ideasAvail > 0 ? '' : ' is-disabled') + '"><input type="checkbox" data-kj-ref="ideas"' + (useIdeas && ideasAvail > 0 ? ' checked' : '') + (ideasAvail > 0 ? '' : ' disabled') + '>' +
        '<span>' + esc(ctx.t('带腹稿（构思 −1：卷面 +2 · 卷质 +6）', 'Carry a plan (ideas −1: paper +2 · quality +6)')) + (ideasAvail > 0 ? ' <b class="kjmg-mono">×' + ideasAvail + '</b>' : ' <b class="kjmg-muted">' + esc(ctx.t('无构思', 'no ideas')) + '</b>') + '</span></label>' +
        penaltiesHTML() +
        '</div>';
      html += '<div class="kjmg-actions">' +
        (typeof ctx.opts.onCancel === 'function' ? '<button type="button" class="kjmg-btn kjmg-btn--soft" data-kj-act="cancel">' + esc(ctx.t('再想想', 'Think again')) + ' <kbd>Esc</kbd></button>' : '') +
        '<button type="button" class="kjmg-btn kjmg-btn--primary kjmg-btn--candle" data-kj-act="start">' + esc(ctx.t('落笔', 'Begin writing')) + ' <kbd>Enter</kbd></button></div>';
      html += '<p class="kjmg-keyhint">' + esc(ctx.t('键盘：1 / 2（或 ← / →）选写法；Enter 落笔；Tab 到勾选与按钮。', 'Keyboard: 1 / 2 (or ← / →) picks a hand; Enter begins; Tab reaches the checkbox and buttons.')) + '</p>';
      html += '<p class="kjmg-note">' + esc(ctx.t('写卷不设硬失败：失拍只少一点卷面与卷质，全失也保留基础进度。手感与节奏为游戏化，非真实毛笔模拟。', 'Writing has no hard failure: a missed beat costs a little paper and quality; even all misses keep the base progress. Brush feel is a game convention, not a simulation of a real brush.')) + '</p>';
      html += '</div>';
      return html;
    }
    function renderPrepare() {
      phase = 'prepare';
      ctx.frame.innerHTML = prepareHTML();
      ctx.setPhase('prepare');
      ctx.focus(ctx.root);
    }
    function updateStanceUI() {
      var btns = ctx.frame.querySelectorAll('.kjmg-stance');
      for (var i = 0; i < btns.length; i++) {
        var on = btns[i].getAttribute('data-kj-val') === stance;
        btns[i].classList.toggle('is-selected', on);
        btns[i].setAttribute('aria-checked', on ? 'true' : 'false');
        var onEl = btns[i].querySelector('.kjmg-stance-on');
        if (on && !onEl) {
          var sp = D.createElement('span'); sp.className = 'kjmg-stance-on'; sp.textContent = ctx.t('已选', 'Selected');
          btns[i].querySelector('.kjmg-stance-head').appendChild(sp);
        } else if (!on && onEl) onEl.parentNode.removeChild(onEl);
      }
    }
    function setStance(k) {
      if (phase !== 'prepare' || !STANCE[k] || stance === k) return;
      stance = k;
      ctx.sfx('tap');
      updateStanceUI();
      ctx.announce(ctx.t('已选写法：', 'Hand: ') + stanceName(STANCE[k]));
    }

    /* ---------- beat ---------- */
    function beatHTML() {
      var st = STANCE[stance];
      var cols = '';
      for (var i = 0; i < 5; i++) {
        cols += '<div class="kjmg-sheet-col' + (i === 0 ? ' is-current' : '') + '" data-col="' + i + '"><span class="kjmg-sheet-v">' + esc(COL_TEXTS[i]) + '</span><span class="kjmg-sheet-bot" aria-hidden="true"></span></div>';
      }
      var safeW = (st.safe * 200).toFixed(2), goodW = (st.good * 200).toFixed(2);
      var safeL = (50 - st.safe * 100).toFixed(2), goodL = (50 - st.good * 100).toFixed(2);
      var html = headerHTML(ctx, {
        kicker: ctx.t('写卷 · 运笔', 'Writing · The brush'),
        title: ctx.t('落笔', 'Set the brush down'),
        step: dayContext(),
        sub: ctx.t('笔锋扫到中央润处（稳区）时落笔。每拍只计一次；漏拍只算失。', 'Strike as the brush tip crosses the damp centre (the steady zone). One input per beat; a missed beat is only a miss.'),
        tags: tagHTML(stanceName(st) + ' · ' + st.beats + ctx.t(' 拍', ' beats'))
      });
      html += '<div class="kjmg-stage kjmg-stage--write">' +
        '<div class="kjmg-sheet" aria-hidden="true">' + cols + '</div>' +
        '<div class="kjmg-beatbar"><div class="kjmg-beat-status" data-kj-ref="status">' + esc(ctx.t('第 1 / ' + st.beats + ' 拍 · 起笔', 'Beat 1 / ' + st.beats + ' · ready')) + '</div>' +
        '<div class="kjmg-beat-fb" data-kj-ref="fb" aria-hidden="true"></div></div>' +
        '<div class="kjmg-track" data-kj-ref="track" data-kj-act="strike" role="presentation" style="--safe-l:' + safeL + '%;--safe-w:' + safeW + '%;--good-l:' + goodL + '%;--good-w:' + goodW + '%">' +
        '<span class="kjmg-track-zone is-good"></span><span class="kjmg-track-zone is-safe"></span>' +
        '<span class="kjmg-track-mid" aria-hidden="true"></span>' +
        '<span class="kjmg-track-label is-l">' + esc(ctx.t('起笔', 'Start')) + '</span><span class="kjmg-track-label is-c">' + esc(ctx.t('稳区', 'Steady')) + '</span><span class="kjmg-track-label is-r">' + esc(ctx.t('收笔', 'End')) + '</span>' +
        '<span class="kjmg-marker" data-kj-ref="marker"></span></div>' +
        '<div class="kjmg-strike-row"><button type="button" class="kjmg-strike" data-kj-act="strike">' + esc(ctx.t('落笔', 'Strike')) + ' <kbd>Space</kbd></button></div>' +
        '<p class="kjmg-keyhint">' + esc(ctx.t('键盘：Space / Enter / 方向键落笔；触屏：点“落笔”或墨槽。', 'Keyboard: Space / Enter / arrow keys to strike; touch: tap “Strike” or the ink track.')) + '</p>' +
        '</div>';
      return html;
    }
    function renderBeat() {
      ctx.frame.innerHTML = beatHTML();
      ctx.setPhase('ready');
    }
    function setMarker(p) {
      var m = ctx.frame.querySelector('[data-kj-ref="marker"]');
      if (m) m.style.left = (clamp(p, 0, 1) * 100).toFixed(2) + '%';
    }
    function setStatus(txt) {
      var s = ctx.frame.querySelector('[data-kj-ref="status"]');
      if (s) s.textContent = txt;
    }
    function beatLabel(kind) {
      return kind === 'steady' ? ctx.t('稳', 'Steady') : kind === 'good' ? ctx.t('良', 'Good') : ctx.t('失', 'Miss');
    }

    function startBeat(i) {
      if (phase !== 'beat' && phase !== 'ready') return;
      phase = 'beat';
      var st = STANCE[stance];
      beatIdx = i;
      beatLocked = false;
      beatSafe = st.safe; beatGood = st.good;
      beatDur = st.beatMs * ctx.timeScale;
      beatStart = nowMs();
      pausedAt = 0;
      ctx.setPhase('beat');
      ctx.setMeta('beat', i + 1);
      setStatus(ctx.t('第 ' + (i + 1) + ' / ' + st.beats + ' 拍 · 起笔', 'Beat ' + (i + 1) + ' / ' + st.beats + ' · ready'));
      var fb = ctx.frame.querySelector('[data-kj-ref="fb"]');
      if (fb) { fb.className = 'kjmg-beat-fb'; fb.textContent = ''; }
      var cols = ctx.frame.querySelectorAll('.kjmg-sheet-col');
      for (var c = 0; c < cols.length; c++) cols[c].classList.toggle('is-current', c === i);
      setMarker(0);
      ctx.announce(ctx.t('第 ' + (i + 1) + ' 拍，起笔。', 'Beat ' + (i + 1) + ', ready.'));
      if (stopLoop) { stopLoop(); stopLoop = null; }
      stopLoop = ctx.loop(function (now) {
        if (phase !== 'beat' || beatLocked) return false;
        var p = clamp((now - beatStart) / beatDur, 0, 1);
        setMarker(p);
        if (p >= 1) { resolveBeat('miss', 1, true); return false; }
        return true;
      });
    }

    function resolveBeat(kind, p, auto) {
      if (phase !== 'beat' || beatLocked) return;
      beatLocked = true;
      if (stopLoop) { stopLoop(); stopLoop = null; }
      var st = STANCE[stance];
      beatResults.push({ kind: kind, p: Math.round(clamp(p, 0, 1) * 1000) / 1000 });
      ctx.setMeta('beat', beatIdx + 1);
      setMarker(clamp(p, 0, 1));
      if (kind === 'miss') ctx.sfx('bad'); else if (kind === 'steady') ctx.sfx('good'); else ctx.sfx('ink');
      var col = ctx.frame.querySelector('.kjmg-sheet-col[data-col="' + beatIdx + '"]');
      if (col) {
        col.classList.remove('is-current');
        col.classList.add(kind === 'steady' ? 'is-steady' : kind === 'good' ? 'is-good' : 'is-miss');
      }
      var fb = ctx.frame.querySelector('[data-kj-ref="fb"]');
      if (fb) {
        fb.textContent = kind === 'miss' ? (auto ? ctx.t('失 · 漏拍', 'Miss · too slow') : ctx.t('失 · 偏锋', 'Miss · off the mark')) : beatLabel(kind) + (kind === 'steady' ? ' · 墨润' : ' · 尚可');
        fb.className = 'kjmg-beat-fb is-show is-' + kind;
      }
      setStatus(ctx.t('第 ' + (beatIdx + 1) + ' / ' + st.beats + ' 拍 · ' + beatLabel(kind), 'Beat ' + (beatIdx + 1) + ' / ' + st.beats + ' · ' + beatLabel(kind)));
      ctx.announce(ctx.t('第 ' + (beatIdx + 1) + ' 拍：', 'Beat ' + (beatIdx + 1) + ': ') + beatLabel(kind));
      var fbDelay = Math.max(100, (ctx.reduced ? 200 : 400) * ctx.timeScale);
      ctx.later(function () {
        if (phase !== 'beat') return;
        if (beatIdx + 1 >= st.beats) { finishWrite(); return; }
        var next = beatIdx + 1;
        if (beatIdx === 1) { // after the second beat: dip the brush (visual ritual only)
          ctx.setPhase('dip');
          setStatus(ctx.t('蘸墨…', 'Dipping the brush…'));
          var m = ctx.frame.querySelector('[data-kj-ref="marker"]');
          if (m) m.style.left = '0%';
          ctx.sfx('draft');
          ctx.later(function () { if (phase === 'beat') startBeat(next); }, Math.max(90, (ctx.reduced ? 160 : 340) * ctx.timeScale));
        } else {
          startBeat(next);
        }
      }, fbDelay);
    }

    function strike() {
      if (phase === 'ready') { ctx.announce(ctx.t('笔锋未动，稍候。', 'Wait for the brush to move.')); return; }
      if (phase !== 'beat' || beatLocked) return;
      var now = nowMs();
      var p = clamp((now - beatStart) / beatDur, 0, 1);
      if (p >= 1) { resolveBeat('miss', 1, true); return; }
      var d = Math.abs(p - 0.5);
      var kind = d <= beatSafe ? 'steady' : (d <= beatGood ? 'good' : 'miss');
      ctx.sfx('ink');
      resolveBeat(kind, p, false);
    }

    function onVis() {
      if (phase !== 'beat' || beatLocked) return;
      if (D.hidden) { if (!pausedAt) pausedAt = nowMs(); }
      else if (pausedAt) { beatStart += nowMs() - pausedAt; pausedAt = 0; }
    }
    ctx.on(D, 'visibilitychange', onVis);

    function beginBeats() {
      phase = 'ready';
      beatIdx = 0; beatResults = [];
      renderBeat();
      ctx.focus(ctx.root);
      ctx.setMeta('stance', stance);
      readyTimer = ctx.later(function () { if (phase === 'ready') startBeat(0); }, Math.max(140, (ctx.reduced ? 320 : 560) * ctx.timeScale));
      if (hardTimer) ctx.clearLater(hardTimer);
      hardTimer = ctx.later(function () { hardTimeout(); }, 25000);
    }
    function hardTimeout() {
      if (phase === 'result') return;
      hardTimer = null;
      if (phase === 'beat' || phase === 'ready' || phase === 'dip') {
        while (beatResults.length < STANCE[stance].beats) beatResults.push({ kind: 'miss', p: 1 });
        finishWrite();
      }
    }

    function computeResult(assistRun) {
      var st = STANCE[stance];
      var steady = 0, good = 0, miss = 0;
      if (assistRun) {
        if (stance === 'gong') { steady = 4; good = 0; miss = 0; }
        else { steady = 5; good = 0; miss = 0; }
      } else {
        beatResults.forEach(function (r) {
          if (r.kind === 'steady') steady++;
          else if (r.kind === 'good') good++;
          else miss++;
        });
        while (beatResults.length < st.beats) { miss++; beatResults.push({ kind: 'miss', p: 1 }); }
      }
      var rawStability = assistRun
        ? (stance === 'gong' ? 85 : 76)
        : Math.round(100 * (2 * steady + good) / (2 * st.beats));
      // QA #2 (lead-approved): running hand carries a real stability cost (T-0.06) so the two stances trade off.
      if (stance === 'xing') rawStability = Math.max(0, rawStability - 6);
      var stability = clamp(rawStability - sickPenalty - candlePenalty, 0, 100);
      var ideasUsed = (useIdeas && ideasAvail > 0) ? 1 : 0;
      var progress = assistRun
        ? ((stance === 'gong' ? 10 : 13) + (ideasUsed ? 2 : 0))
        : (st.base + Math.round(2 * steady / st.beats) + (ideasUsed ? 2 : 0));
      var writeScore = clamp(Math.min(100, stability + (ideasUsed ? 6 : 0)), 0, 100);
      var quality = Math.round(writeScore / 10);
      var rzh, ren;
      if (stability >= 85) { rzh = '笔锋稳，卷面又添一截。'; ren = 'A steady hand—another stretch of paper filled.'; }
      else if (stability >= 60) { rzh = '写得不算慢，这一段落了纸。'; ren = 'Not fast, not bad—this stretch is down on paper.'; }
      else { rzh = '笔有些发飘，好在还是写下来了。'; ren = 'The brush wobbled, but the stretch is written.'; }
      return {
        success: writeScore >= 50,
        score: Math.round(writeScore) / 100,
        paper: progress,
        quality: quality,
        blot: miss,
        stability: stability,
        writeScore: writeScore,
        progress: progress,
        ideasUsed: ideasUsed,
        sickPenalty: sickPenalty,
        candlePenalty: candlePenalty,
        stance: stance,
        assist: !!assistRun,
        detail: {
          assist: !!assistRun, stance: stance, beats: st.beats,
          steady: steady, good: good, miss: miss,
          baseProgress: st.base, rawStability: rawStability,
          ideasAvailable: ideasAvail, sick: sick, candleOut: candleOut,
          pValues: beatResults.map(function (r) { return r.p; }),
          day: ctx.state.day != null ? ctx.state.day : null,
          session: ctx.state.session != null ? ctx.state.session : null,
          slot: ctx.state.slot || null
        },
        result: { zh: rzh, en: ren }
      };
    }

    function finishWrite() {
      if (phase === 'result') return;
      if (stopLoop) { stopLoop(); stopLoop = null; }
      if (hardTimer) { ctx.clearLater(hardTimer); hardTimer = null; }
      result = computeResult(false);
      phase = 'result';
      renderResult();
    }
    function runAssist() {
      phase = 'result';
      result = computeResult(true);
      ctx.sfx('draft');
      renderResult();
    }

    /* ---------- result ---------- */
    function resultHTML() {
      var r = result;
      var st = STANCE[stance];
      var html = headerHTML(ctx, {
        kicker: ctx.t('写卷 · 本段写毕', 'Writing · Stretch complete'),
        title: ctx.t('收笔', 'Brush lifted'),
        step: dayContext(),
        sub: r.assist ? ctx.t('稳写辅助：按普通玩家平均水平结算，不占优、不惩罚。', 'Steady-writing assist: settled at the average-player result—no bonus, no penalty.') : ctx.t('本段写完。数字都在下面，卷面与卷质已记入本局。', 'The stretch is done. Every number is below; paper and quality are recorded.')
      });
      html += '<div class="kjmg-stage">';
      html += '<div class="kjmg-result kjmg-result--write">' +
        '<div class="kjmg-result-head">' +
        '<span class="kjmg-seal kjmg-seal--lg" aria-hidden="true">' + esc(ctx.t('卷', 'Ink')) + '</span>' +
        '<div><div class="kjmg-result-kicker">' + esc(stanceName(st)) + ' · ' + (r.assist ? ctx.t('稳写辅助', 'Assist') : ctx.t('按拍落笔', 'Timed beats')) + '</div>' +
        '<div class="kjmg-result-title">' + esc(ctx.t('卷面 +' + r.paper + ' · 卷质 +' + r.quality + '', 'Paper +' + r.paper + ' · Quality +' + r.quality)) + '</div>' +
        '<div class="kjmg-result-sub">' + esc(ctx.t('稳定度 ' + r.stability + ' · 写卷分 ' + r.writeScore, 'Stability ' + r.stability + ' · Write score ' + r.writeScore)) + '</div></div></div>';
      html += '<div class="kjmg-stats">' +
        '<div class="kjmg-stat"><span class="kjmg-stat-k">' + esc(ctx.t('稳', 'Steady')) + '</span><span class="kjmg-stat-v">' + (r.assist ? '—' : r.detail.steady) + '</span></div>' +
        '<div class="kjmg-stat"><span class="kjmg-stat-k">' + esc(ctx.t('良', 'Good')) + '</span><span class="kjmg-stat-v">' + (r.assist ? '—' : r.detail.good) + '</span></div>' +
        '<div class="kjmg-stat"><span class="kjmg-stat-k">' + esc(ctx.t('失', 'Miss')) + '</span><span class="kjmg-stat-v">' + (r.assist ? '—' : r.detail.miss) + '</span></div>' +
        '<div class="kjmg-stat"><span class="kjmg-stat-k">' + esc(ctx.t('稳定度', 'Stability')) + '</span><span class="kjmg-stat-v">' + r.stability + '</span></div>' +
        '</div>';
      html += '<ul class="kjmg-breakdown">';
      html += '<li><span>' + esc(ctx.t('稳定度', 'Stability')) + '</span><b>' + esc(r.assist ? (stance === 'gong' ? '85' : '76') + ' ' + ctx.t('（辅助基准）', '(assist baseline)') : (r.detail.steady + ' ' + ctx.t('稳', 'steady') + ' · ' + r.detail.good + ' ' + ctx.t('良', 'good') + ' · ' + r.detail.miss + ' ' + ctx.t('失', 'miss'))) + '</b></li>';
      if (r.sickPenalty) html += '<li class="is-warn"><span>' + esc(ctx.t('带病执笔', 'Writing while ill')) + '</span><b>−' + r.sickPenalty + '</b></li>';
      if (r.candlePenalty) html += '<li class="is-warn"><span>' + esc(ctx.t('烛灭（无备烛）', 'Candle out (no spare)')) + '</span><b>−' + r.candlePenalty + '</b></li>';
      html += '<li><span>' + esc(ctx.t('写卷分（稳定度 + 腹稿 6）', 'Write score (stability + plan 6)')) + '</span><b>' + r.writeScore + '</b></li>';
      html += '<li><span>' + esc(ctx.t('卷面进度（基础 + 稳拍 + 腹稿 2）', 'Paper progress (base + steady beats + plan 2)')) + '</span><b>+' + r.paper + '</b></li>';
      html += '<li><span>' + esc(ctx.t('腹稿', 'Plan / ideas')) + '</span><b>' + (r.ideasUsed ? ctx.t('−1', '−1') : ctx.t('未用', 'unused')) + '</b></li>';
      html += '</ul>';
      html += '<p class="kjmg-note">' + esc(r.assist
        ? ctx.t('稳写辅助的校准原则：等价于普通玩家平均水平，不占优、不惩罚；带病/烛灭修正照常。', 'Assist calibration: equivalent to an average player—no advantage, no penalty; illness and candle penalties still apply.')
        : ctx.t('写卷不设硬失败：全失仍得基础进度；手感与节奏为游戏化，非真实毛笔模拟。', 'No hard failure: even all misses keep base progress. Brush feel is a game convention, not a simulation of a real brush.')) + '</p>';
      html += '<div class="kjmg-actions"><button type="button" class="kjmg-btn kjmg-btn--primary kjmg-btn--candle" data-kj-act="continue">' + esc(ctx.t('继续', 'Continue')) + ' <kbd>Enter</kbd></button></div>';
      html += '</div></div>';
      return html;
    }
    function renderResult() {
      phase = 'result';
      ctx.frame.innerHTML = resultHTML();
      ctx.setPhase('result');
      ctx.setMeta('result', 'done');
      ctx.sfx('stamp');
      var btn = ctx.frame.querySelector('[data-kj-act="continue"]');
      ctx.focus(btn || ctx.root);
      ctx.announce(ctx.t('本段写毕：卷面 +' + result.paper + '，卷质 +' + result.quality + '，稳定度 ' + result.stability + '。', 'Stretch complete: paper +' + result.paper + ', quality +' + result.quality + ', stability ' + result.stability + '.'));
    }
    function finishDone() {
      if (phase !== 'result' || !result) return;
      ctx.done(result);
    }
    function cancel() {
      if (phase !== 'prepare') return;
      ctx.cancel();
    }

    function onKey(e, info) {
      var k = info.key;
      if (phase === 'prepare') {
        if (k === '1' || k === 'ArrowLeft') { setStance('gong'); return true; }
        if (k === '2' || k === 'ArrowRight') { setStance('xing'); return true; }
        if (k === 'Escape') { if (typeof ctx.opts.onCancel === 'function') { cancel(); return true; } return false; }
        if (k === 'Enter' || k === ' ' || info.code === 'Space') {
          if (info.isButton) return false;
          beginOrAssist();
          return true;
        }
        return false;
      }
      if (phase === 'beat' || phase === 'ready' || phase === 'dip') {
        if (k === ' ' || k === 'Enter' || info.code === 'Space' || k === 'ArrowUp' || k === 'ArrowDown' || k === 'ArrowLeft' || k === 'ArrowRight') {
          strike();
          return true;
        }
        return false;
      }
      if (phase === 'result') {
        if (k === 'Enter' || k === ' ' || info.code === 'Space') { finishDone(); return true; }
        return false;
      }
      return false;
    }
    function beginOrAssist() {
      if (phase !== 'prepare') return;
      if (ctx.assist) { ctx.sfx('draft'); runAssist(); }
      else { ctx.sfx('confirm'); beginBeats(); }
    }

    ctx.on(ctx.frame, 'click', function (e) {
      var el = e.target.closest ? e.target.closest('[data-kj-act]') : null;
      if (!el || !ctx.frame.contains(el)) return;
      if (el.disabled) return;
      var act = el.getAttribute('data-kj-act');
      if (act === 'stance') { setStance(el.getAttribute('data-kj-val')); }
      else if (act === 'start') { beginOrAssist(); }
      else if (act === 'cancel') { cancel(); }
      else if (act === 'strike') { strike(); }
      else if (act === 'continue') { finishDone(); }
    });
    ctx.on(ctx.frame, 'change', function (e) {
      var t = e.target;
      if (t && t.getAttribute && t.getAttribute('data-kj-ref') === 'ideas') {
        useIdeas = !!t.checked && ideasAvail > 0;
        ctx.announce(useIdeas ? ctx.t('将带腹稿：消耗 1 构思，卷面 +2、卷质 +6。', 'Carrying a plan: 1 idea spent, paper +2, quality +6.') : ctx.t('不带腹稿。', 'No plan carried.'));
      }
    });
    renderPrepare();
    ctx.announce(ctx.t('写卷：选一种写法，再落笔。工笔稳，行笔快。', 'Writing: choose a hand, then begin. Steady is safer; swift covers more.'));
  };

  /* ======================================================================== 4. EMERGENCY (号舍应急) */
  factories.emergency = function (ctx) {
    var info = pickEmergency(ctx.data, ctx.state);
    var variant = info.variant;
    var ev = info.event || {};
    var fb = info.fb;
    var OIL_ALIASES = ['oilcloth', 'oilCloth', 'oilPaper', 'oilpaper', 'oil_paper', 'oil', '油纸'];
    var CANDLE_ALIASES = ['spareCandle', 'spare_candle', 'goodCandle', 'good_candle', 'candle', '备烛'];

    function countAliases(obj, aliases) {
      if (!obj || typeof obj !== 'object') return 0;
      var best = 0;
      for (var i = 0; i < aliases.length; i++) {
        var k = aliases[i];
        if (obj[k] != null) {
          var v = obj[k];
          if (typeof v === 'number') best = Math.max(best, v);
          else if (v === true) best = Math.max(best, 1);
          else if (isObj(v)) best = Math.max(best, Number(v.count) || (v.owned ? 1 : 0));
        }
      }
      return best;
    }
    function scanArr(arr, aliases) {
      if (!Array.isArray(arr)) return 0;
      var n = 0;
      for (var i = 0; i < arr.length; i++) {
        var x = arr[i];
        if (typeof x === 'string' && aliases.indexOf(x) >= 0) n++;
        else if (isObj(x) && (aliases.indexOf(x.id) >= 0 || aliases.indexOf(x.key) >= 0 || aliases.indexOf(x.name) >= 0)) n += Number(x.count) || 1;
      }
      return n;
    }
    function itemCount(kind) {
      var aliases = kind === 'oilcloth' ? OIL_ALIASES : CANDLE_ALIASES;
      var c = 0;
      c = Math.max(c, countAliases(ctx.state, aliases), countAliases(ctx.state.items, aliases), countAliases(ctx.state.inventory, aliases), countAliases(ctx.state.bag, aliases), countAliases(ev, aliases));
      c = Math.max(c, scanArr(ctx.state.items, aliases), scanArr(ctx.state.inventory, aliases), scanArr(ev.items, aliases));
      var extra = kind === 'oilcloth' ? ['hasOilcloth', 'hasOilPaper', 'hasOil', 'oilcloth'] : ['hasSpareCandle', 'hasCandle', 'spareCandle'];
      for (var j = 0; j < extra.length; j++) {
        if (ctx.state[extra[j]] || ev[extra[j]]) c = Math.max(c, 1);
      }
      if (kind === 'oilcloth' && ctx.state.oilcloth === 0 && c === 0) { /* explicit zero */ }
      return c;
    }

    var oilLeft = itemCount('oilcloth');
    var spareLeft = itemCount('spareCandle');
    var oilUsed = false, spareUsed = false, saved = false;
    var phase = 'rounds';            // rounds | assist | result
    var roundIdx = 0, successes = 0, misses = 0, roundLogs = [];
    var roundState = 'idle';         // idle | calm | warn | feedback
    var targetZone = 1, paperPos = 1, oilclothThisRound = false;
    var roundResolved = false;
    var warnStart = 0, windowMs = 0, calmMs = 0;
    var stopLoop = null, hardTimer = null, roundTimer = null, fbTimer = null;
    var finalPoints = 0, finalCandleOut = false, finalSaved = false;
    var penalty = {}, bonus = {};
    var assistChoice = -1;
    var helpTick = 0;
    var result = null;

    var rng = ctx.rng('emergency:' + variant + ':' + (ctx.state.slot || ''));
    var targets = [0, 1, 2];
    for (var ti = targets.length - 1; ti > 0; ti--) {
      var tj = Math.floor(rng() * (ti + 1));
      var tmp = targets[ti]; targets[ti] = targets[tj]; targets[tj] = tmp;
    }

    ctx.root.classList.add('kjmg--night');
    ctx.bindKeys(onKey);

    function kicker() { return ctx.L(ev.kicker || fb.kicker); }
    function name() { return ctx.L(ev.name || fb.name); }
    function trigger() { return ctx.L(ev.trigger || fb.trigger); }
    function basisNote() {
      if (ev.basis && isObj(ev.basis)) return { kind: ev.basis.kind || 'mixed', note: ev.basis.note, refs: ev.basis.refs || [] };
      return { kind: 'mixed', note: fb.basis || '', refs: [] };
    }
    function variantLabel() {
      if (variant === 'rain') return ctx.t('雨漏护卷', 'Rain on the paper');
      if (variant === 'candle') return ctx.t('风灭护烛', 'Wind against the candle');
      return ctx.t('巡场端坐', 'The patrol passes');
    }
    function zoneName(z) { return z === 0 ? ctx.t('左', 'left') : z === 1 ? ctx.t('中', 'centre') : ctx.t('右', 'right'); }
    function safeZoneFor(target) { return target === 0 ? 1 : target === 2 ? 1 : 0; }
    function toast(msg) {
      var el = ctx.frame.querySelector('[data-kj-ref="roundfb"]');
      if (el) { el.textContent = msg; el.className = 'kjmg-roundfb is-show is-neutral'; }
      ctx.announce(msg);
      if (fbTimer) ctx.clearLater(fbTimer);
      fbTimer = ctx.later(function () {
        var e2 = ctx.frame.querySelector('[data-kj-ref="roundfb"]');
        if (e2 && e2.className.indexOf('is-neutral') >= 0) { e2.className = 'kjmg-roundfb'; e2.textContent = ''; }
      }, 1100);
    }

    function header(step, sub, tags) {
      return headerHTML(ctx, {
        kicker: kicker(),
        title: name(),
        step: step || '',
        sub: sub || trigger(),
        tags: tags || (tagHTML(variantLabel(), 'candle') + tagHTML(basisLabel(basisNote().kind, ctx.lang)))
      });
    }

    /* ---------- scene markup ---------- */
    function pipsHTML() {
      var out = '<div class="kjmg-pips" aria-hidden="true">';
      for (var i = 0; i < 3; i++) out += '<span class="kjmg-pip" data-kj-pip="' + i + '"><i></i></span>';
      out += '</div>';
      return out;
    }
    function rainSceneHTML() {
      var drips = '', zones = '';
      for (var i = 0; i < 3; i++) {
        drips += '<div class="kjmg-drip" data-zone="' + i + '"><span class="kjmg-drop" aria-hidden="true"></span><span class="kjmg-drip-label">' + esc(zoneName(i)) + '</span></div>';
        zones += '<button type="button" class="kjmg-zonebtn" data-kj-act="move" data-kj-val="' + i + '" aria-pressed="' + (i === paperPos ? 'true' : 'false') + '">' + esc(ctx.t('移到', 'Move ') + zoneName(i)) + '</button>';
      }
      return '<div class="kjmg-scene kjmg-scene--rain" data-kj-ref="scene" data-kjmg-window="idle" data-kj-target="1" data-kj-pos="1">' +
        '<div class="kjmg-rainlayer" aria-hidden="true"></div>' +
        '<div class="kjmg-bricks" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>' +
        '<div class="kjmg-driprow">' + drips + '</div>' +
        '<div class="kjmg-paperrail"><div class="kjmg-paperchip" data-kj-ref="chip" role="img" aria-label="' + esc(ctx.t('你的卷子', 'Your paper')) + '"><span>' + esc(ctx.t('卷', 'Paper')) + '</span><i aria-hidden="true"></i></div></div>' +
        '<div class="kjmg-zonerow">' + zones + '</div>' +
        '<div class="kjmg-timer"><span class="kjmg-count" data-kj-ref="count">—</span><div class="kjmg-windowbar"><i data-kj-ref="bar"></i></div></div>' +
        '<div class="kjmg-roundfb" data-kj-ref="roundfb" role="status"></div>' +
        '</div>';
    }
    function candleSceneHTML() {
      return '<div class="kjmg-scene kjmg-scene--candle" data-kj-ref="scene" data-kjmg-window="idle">' +
        '<div class="kjmg-windlines" aria-hidden="true"><i></i><i></i><i></i><i></i></div>' +
        '<div class="kjmg-candlewrap">' +
        '<div class="kjmg-glow" aria-hidden="true"></div>' +
        '<div class="kjmg-flame" aria-hidden="true"></div>' +
        '<div class="kjmg-candlebody" aria-hidden="true"></div>' +
        '<div class="kjmg-candledish" aria-hidden="true"></div>' +
        '</div>' +
        '<div class="kjmg-gustlabel" data-kj-ref="roundlabel">' + esc(ctx.t('夜风未起', 'The night is still')) + '</div>' +
        '<div class="kjmg-timer"><span class="kjmg-count" data-kj-ref="count">—</span><div class="kjmg-windowbar"><i data-kj-ref="bar"></i></div></div>' +
        '<div class="kjmg-roundfb" data-kj-ref="roundfb" role="status"></div>' +
        '</div>';
    }
    function patrolSceneHTML() {
      return '<div class="kjmg-scene kjmg-scene--patrol" data-kj-ref="scene" data-kjmg-window="idle">' +
        '<div class="kjmg-lane" aria-hidden="true">' +
        '<div class="kjmg-cellrow"><span></span><span></span><span></span></div>' +
        '<div class="kjmg-lantern"><i></i></div>' +
        '<div class="kjmg-shadow"></div>' +
        '<div class="kjmg-laneglow"></div>' +
        '</div>' +
        '<div class="kjmg-gustlabel" data-kj-ref="roundlabel">' + esc(ctx.t('号巷寂静', 'The lane is quiet')) + '</div>' +
        '<div class="kjmg-timer"><span class="kjmg-count" data-kj-ref="count">—</span><div class="kjmg-windowbar"><i data-kj-ref="bar"></i></div></div>' +
        '<div class="kjmg-roundfb" data-kj-ref="roundfb" role="status"></div>' +
        '</div>';
    }
    function sceneHTML() {
      if (variant === 'rain') return rainSceneHTML();
      if (variant === 'candle') return candleSceneHTML();
      return patrolSceneHTML();
    }
    function actionHint() {
      if (variant === 'rain') return ctx.t('按 ← / → 移卷，或点下方落点；Space / Enter 用油纸护住（没有油纸时自动移到干处）；也可以拖动“卷”。', 'Use ← / → or the zone buttons to move the paper; Space / Enter uses oiled paper (or moves clear if you have none); you can drag the paper too.');
      if (variant === 'candle') return ctx.t('风起时按 Space / Enter，或点画面 / 按钮挡风；提前按不算错。', 'When the gust comes, press Space / Enter or tap the scene / button to shield the flame; early presses are harmless.');
      return ctx.t('“巡场将至”时按 Space / Enter，或点画面 / 按钮停笔端坐；乱按不算错，只是正襟危坐。', 'When the patrol nears, press Space / Enter or tap the scene / button to stop and sit upright; stray presses only make you sit straighter.');
    }
    function primaryLabel() {
      if (variant === 'rain') {
        if (oilLeft > 0) return ctx.t('用油纸护住（剩 ' + oilLeft + '）', 'Shield with oiled paper (' + oilLeft + ' left)');
        return ctx.t('移到干处（Space）', 'Move clear (Space)');
      }
      if (variant === 'candle') return ctx.t('挡风（Space）', 'Shield the flame (Space)');
      return ctx.t('停笔端坐（Space）', 'Stop & sit upright (Space)');
    }
    function primaryAct() { return variant === 'rain' ? 'shield' : 'action'; }
    function itemTagsHTML() {
      var out = '';
      if (variant === 'rain' && oilLeft > 0) out += tagHTML(ctx.t('油纸 ×' + oilLeft, 'Oiled paper ×' + oilLeft));
      if (variant === 'candle' && spareLeft > 0) out += tagHTML(ctx.t('备烛 ×' + spareLeft, 'Spare candle ×' + spareLeft));
      return out;
    }

    /* ---------- rounds view ---------- */
    function roundsHTML() {
      var html = header(
        ctx.t('第 1 / 3 ' + (variant === 'rain' ? '滴' : variant === 'candle' ? '阵风' : '次巡场'), '1 / 3 ' + (variant === 'rain' ? 'drops' : variant === 'candle' ? 'gusts' : 'passes')),
        null,
        tagHTML(variantLabel(), 'candle') + tagHTML(basisLabel(basisNote().kind, ctx.lang)) + '<span class="kjmg-tagwrap" data-kj-ref="itemtags">' + itemTagsHTML() + '</span>'
      );
      html += '<div class="kjmg-stage kjmg-stage--emergency">';
      html += '<div class="kjmg-emerg-top"><div class="kjmg-emerg-step" data-kj-ref="steptext">' + esc(ctx.t('第 1 / 3 ' + (variant === 'rain' ? '滴' : variant === 'candle' ? '阵风' : '次'), '1 / 3 ' + (variant === 'rain' ? 'drop' : variant === 'candle' ? 'gust' : 'pass'))) + '</div>' + pipsHTML() + '</div>';
      html += sceneHTML();
      html += '<div class="kjmg-actionrow"><button type="button" class="kjmg-btn kjmg-btn--candle kjmg-primary-act" data-kj-act="' + primaryAct() + '" data-kj-ref="primary">' + esc(primaryLabel()) + '</button></div>';
      html += '<p class="kjmg-keyhint">' + esc(actionHint()) + '</p>';
      html += '</div>';
      html += '<div class="kjmg-foot">' + basisHTML(ctx, basisNote()) + '</div>';
      return html;
    }
    function updatePrimary() {
      var b = ctx.frame.querySelector('[data-kj-ref="primary"]');
      if (b) { b.textContent = primaryLabel(); b.setAttribute('data-kj-act', primaryAct()); }
      var it = ctx.frame.querySelector('[data-kj-ref="itemtags"]');
      if (it) it.innerHTML = itemTagsHTML();
    }
    function updatePips() {
      var pips = ctx.frame.querySelectorAll('[data-kj-pip]');
      for (var i = 0; i < pips.length; i++) {
        var idx = Number(pips[i].getAttribute('data-kj-pip'));
        var log = roundLogs[idx];
        pips[i].classList.toggle('is-ok', !!(log && log.ok));
        pips[i].classList.toggle('is-bad', !!(log && !log.ok));
        pips[i].classList.toggle('is-current', idx === roundIdx && !log && phase === 'rounds');
      }
    }
    function setScene(attrs) {
      var sc = ctx.frame.querySelector('[data-kj-ref="scene"]');
      if (!sc) return;
      Object.keys(attrs || {}).forEach(function (k) {
        if (k === 'class') return;
        sc.setAttribute('data-kj-' + k, String(attrs[k]));
      });
    }
    function setWindowState(w) {
      var sc = ctx.frame.querySelector('[data-kj-ref="scene"]');
      if (sc) sc.setAttribute('data-kjmg-window', w);
      ctx.setPhase(w === 'warn' ? 'warn' : w === 'feedback' ? 'feedback' : 'wait');
      ctx.setMeta('window', w);
    }
    function setBar(frac) {
      var bar = ctx.frame.querySelector('[data-kj-ref="bar"]');
      if (bar) bar.style.width = (clamp(frac, 0, 1) * 100).toFixed(1) + '%';
    }
    function setCount(txt) {
      var c = ctx.frame.querySelector('[data-kj-ref="count"]');
      if (c) c.textContent = txt;
    }
    function setRoundLabel(txt) {
      var l = ctx.frame.querySelector('[data-kj-ref="roundlabel"]');
      if (l) l.textContent = txt;
    }
    function setStep(txt) {
      var s = ctx.frame.querySelector('[data-kj-ref="steptext"]');
      if (s) s.textContent = txt;
    }
    function showRoundFb(txt, kind) {
      var el = ctx.frame.querySelector('[data-kj-ref="roundfb"]');
      if (el) { el.textContent = txt; el.className = 'kjmg-roundfb is-show is-' + (kind || 'neutral'); }
    }
    function clearRoundFb() {
      var el = ctx.frame.querySelector('[data-kj-ref="roundfb"]');
      if (el) { el.className = 'kjmg-roundfb'; el.textContent = ''; }
    }
    function updatePaperPos() {
      var sc = ctx.frame.querySelector('[data-kj-ref="scene"]');
      if (sc) sc.setAttribute('data-kj-pos', String(paperPos));
      var btns = ctx.frame.querySelectorAll('.kjmg-zonebtn');
      for (var i = 0; i < btns.length; i++) btns[i].setAttribute('aria-pressed', Number(btns[i].getAttribute('data-kj-val')) === paperPos ? 'true' : 'false');
    }

    function renderRounds() {
      phase = 'rounds';
      ctx.frame.innerHTML = roundsHTML();
      ctx.setPhase('idle');
      updatePips();
      bindDrag();
    }

    function bindDrag() {
      if (variant !== 'rain') return;
      var chip = ctx.frame.querySelector('[data-kj-ref="chip"]');
      var rail = ctx.frame.querySelector('.kjmg-paperrail');
      if (!chip || !rail) return;
      var dragging = false;
      function zoneAt(clientX) {
        var r = rail.getBoundingClientRect();
        if (!r.width) return paperPos;
        return clamp(Math.floor(((clientX - r.left) / r.width) * 3), 0, 2);
      }
      ctx.on(chip, 'pointerdown', function (e) {
        if (phase !== 'rounds') return;
        dragging = true;
        try { chip.setPointerCapture(e.pointerId); } catch (err) {}
        e.preventDefault();
      });
      ctx.on(chip, 'pointermove', function (e) {
        if (!dragging) return;
        var z = zoneAt(e.clientX);
        if (z !== paperPos) { paperPos = z; updatePaperPos(); ctx.sfx('tap'); }
      });
      function endDrag(e) {
        if (!dragging) return;
        dragging = false;
        try { chip.releasePointerCapture(e.pointerId); } catch (err) {}
        ctx.announce(ctx.t('卷已移到' + zoneName(paperPos) + '侧。', 'Paper moved to the ' + zoneName(paperPos) + '.'));
      }
      ctx.on(chip, 'pointerup', endDrag);
      ctx.on(chip, 'pointercancel', endDrag);
    }

    /* ---------- round flow ---------- */
    function firstCalm() { return ctx.reduced ? 500 : 850; }
    function calmBetween() { return ctx.reduced ? 300 : 460; }
    function fbWait() { return ctx.reduced ? 420 : 720; }

    function startRound(i) {
      if (phase !== 'rounds') return;
      if (hardTimer && i === 0) { /* keep */ }
      roundIdx = i;
      roundResolved = false;
      oilclothThisRound = false;
      roundState = 'calm';
      clearRoundFb();
      var isRain = variant === 'rain';
      if (isRain) {
        targetZone = targets[i] != null ? targets[i] : (i % 3);
        setScene({ window: 'idle', target: String(targetZone), pos: String(paperPos), hit: '0', safe: '0' });
        updatePaperPos();
      } else {
        setScene({ window: 'idle' });
      }
      if (isRain) {
        setRoundLabel(ctx.t('第 ' + (i + 1) + ' 滴 · 先看落点', 'Drop ' + (i + 1) + ' · watch the spot'));
        setStep(ctx.t('第 ' + (i + 1) + ' / 3 滴', 'Drop ' + (i + 1) + ' / 3'));
      } else if (variant === 'candle') {
        setRoundLabel(ctx.t('夜风未起', 'The night is still'));
        setStep(ctx.t('第 ' + (i + 1) + ' / 3 阵风', 'Gust ' + (i + 1) + ' / 3'));
      } else {
        setRoundLabel(ctx.t('号巷寂静', 'The lane is quiet'));
        setStep(ctx.t('第 ' + (i + 1) + ' / 3 次巡场', 'Pass ' + (i + 1) + ' / 3'));
      }
      setCount('—');
      setBar(0);
      setWindowState('idle');
      ctx.setMeta('round', i + 1);
      updatePips();
      updatePrimary();
      var calm = i === 0 ? firstCalm() : calmBetween();
      roundTimer = ctx.later(function () { enterWarn(); }, Math.max(180, calm * ctx.timeScale));
    }

    function enterWarn() {
      if (phase !== 'rounds' || roundState === 'feedback') return;
      roundState = 'warn';
      warnStart = nowMs();
      var isRain = variant === 'rain', isCandle = variant === 'candle';
      windowMs = (isRain ? 1500 : isCandle ? 1400 : 2700) * ctx.timeScale;
      setWindowState('warn');
      if (isRain) {
        setScene({ target: String(targetZone), window: 'warn' });
        var dz = targetZone === 0 ? ctx.t('左侧', 'left') : targetZone === 1 ? ctx.t('中间', 'centre') : ctx.t('右侧', 'right');
        setRoundLabel(ctx.t('雨落在' + dz + '！', 'Rain at the ' + dz + '!'));
        ctx.announce(ctx.t('第 ' + (roundIdx + 1) + ' 滴：雨落在' + dz + '。快移卷，或用油纸。', 'Drop ' + (roundIdx + 1) + ': rain at the ' + dz + '. Move the paper or use oiled paper.'));
        ctx.sfx('rain');
      } else if (isCandle) {
        setScene({ window: 'warn' });
        setRoundLabel(ctx.t('风起！', 'Gust!'));
        ctx.announce(ctx.t('风起！按 Space 或点击挡风。', 'Gust! Press Space or tap to shield the flame.'));
        ctx.sfx('wind');
      } else {
        setScene({ window: 'warn' });
        setRoundLabel(ctx.t('巡场将至', 'The patrol nears'));
        ctx.announce(ctx.t('巡场将至：停笔端坐，按 Space 或点击。', 'The patrol nears: stop and sit upright. Press Space or tap.'));
        ctx.sfx('footstep');
      }
      if (stopLoop) { stopLoop(); stopLoop = null; }
      var passSwitched = false;
      stopLoop = ctx.loop(function (now) {
        if (phase !== 'rounds' || roundState !== 'warn') return false;
        var el = now - warnStart;
        var left = Math.max(0, windowMs - el);
        setBar(left / windowMs);
        if (isRain) setCount((left / 1000).toFixed(1) + 's');
        else if (isCandle) setCount((left / 1000).toFixed(1) + 's');
        else {
          setCount((left / 1000).toFixed(1) + 's');
          if (!passSwitched && el >= 1200) { passSwitched = true; setRoundLabel(ctx.t('巡场经过', 'The patrol passes')); ctx.sfx('footstep'); }
        }
        if (el >= windowMs) {
          if (isRain) {
            var clear = oilclothThisRound || paperPos !== targetZone;
            resolveRound(clear, oilclothThisRound ? 'oil' : (paperPos !== targetZone ? 'move' : 'hit'));
          } else if (isCandle) resolveRound(false, 'miss');
          else resolveRound(false, 'caught');
          return false;
        }
        return true;
      });
    }

    function moveTo(zone, silent) {
      if (phase !== 'rounds') return;
      var z = clamp(Math.round(zone), 0, 2);
      if (z === paperPos) { if (!silent) toast(ctx.t('卷已在这里。', 'The paper is already here.')); return; }
      paperPos = z;
      updatePaperPos();
      ctx.sfx('tap');
      if (!silent) ctx.announce(ctx.t('卷移到' + zoneName(z) + '侧。', 'Paper moved to the ' + zoneName(z) + '.'));
    }
    function useOilcloth() {
      if (phase !== 'rounds' || roundState !== 'warn' || oilLeft <= 0) return;
      oilLeft--; oilUsed = true; oilclothThisRound = true;
      ctx.sfx('paper');
      resolveRound(true, 'oil');
    }
    function doPrimary() {
      if (phase !== 'rounds') return;
      if (variant === 'rain') {
        if (roundState === 'warn') {
          if (oilLeft > 0) useOilcloth();
          else {
            var safe = safeZoneFor(targetZone);
            if (paperPos === safe) {
              ctx.announce(ctx.t('卷已不在落点，等水滴落下。', 'The paper is already clear; wait for the drop.'));
            } else {
              moveTo(safe, false);
              showRoundFb(ctx.t('卷已移到干处', 'Paper moved clear'), 'neutral');
            }
          }
        } else if (roundState === 'calm') {
          toast(ctx.t('雨还没漏，先看落点。', 'No rain yet—watch where it falls.'));
        }
        return;
      }
      // candle / patrol / scene tap
      if (roundState === 'warn') {
        resolveRound(true, variant === 'candle' ? 'shield' : 'sit');
      } else if (roundState === 'calm') {
        if (variant === 'candle') toast(ctx.t('风还没起，稳住手。', 'No gust yet—hold steady.'));
        else toast(ctx.t('巡场还没到，正襟危坐。', 'No patrol yet; you sit a little straighter.'));
      }
    }

    function resolveRound(ok, how) {
      if (phase !== 'rounds' || roundState === 'feedback' || roundResolved) return;
      roundResolved = true;
      roundState = 'feedback';
      if (stopLoop) { stopLoop(); stopLoop = null; }
      if (roundTimer) { ctx.clearLater(roundTimer); roundTimer = null; }
      roundLogs.push({ ok: ok, how: how, target: targetZone, pos: paperPos, oil: oilclothThisRound, round: roundIdx + 1 });
      if (ok) successes++; else misses++;
      updatePips();
      setWindowState('feedback');
      var isRain = variant === 'rain', isCandle = variant === 'candle';
      if (isRain) {
        if (ok) {
          setScene({ window: 'idle', safe: '1', hit: '0' });
          setRoundLabel(how === 'oil' ? ctx.t('油纸挡住了这一滴', 'Oiled paper caught the drop') : ctx.t('卷已避开，护住了', 'Paper clear—drop avoided'));
          showRoundFb(ctx.t('护住！', 'Shielded!'), 'good');
          ctx.sfx('good');
          ctx.announce(ctx.t('第 ' + (roundIdx + 1) + ' 滴：护住。', 'Drop ' + (roundIdx + 1) + ': shielded.'));
        } else {
          setScene({ window: 'idle', hit: '1', safe: '0' });
          setRoundLabel(ctx.t('卷角洇湿了', 'A corner of the paper is wet'));
          showRoundFb(ctx.t('未护住 · 卷面整洁 −8', 'Missed · neatness −8'), 'bad');
          ctx.sfx('bad');
          ctx.announce(ctx.t('第 ' + (roundIdx + 1) + ' 滴：未护住，卷面整洁 −8。', 'Drop ' + (roundIdx + 1) + ': missed, neatness −8.'));
        }
      } else if (isCandle) {
        if (ok) {
          setScene({ window: 'idle', shielded: '1' });
          setRoundLabel(ctx.t('护住了烛火', 'Flame shielded'));
          showRoundFb(ctx.t('护住！', 'Shielded!'), 'good');
          ctx.sfx('good');
          ctx.announce(ctx.t('第 ' + (roundIdx + 1) + ' 阵风：护住。', 'Gust ' + (roundIdx + 1) + ': shielded.'));
        } else {
          setScene({ window: 'idle', gusted: '1' });
          setRoundLabel(ctx.t('烛焰一暗', 'The flame gutters'));
          showRoundFb(ctx.t('未护住 · 烛焰一暗', 'Missed · the flame dips'), 'bad');
          ctx.sfx('bad');
          ctx.announce(ctx.t('第 ' + (roundIdx + 1) + ' 阵风：未护住，烛焰一暗。', 'Gust ' + (roundIdx + 1) + ': missed, the flame dips.'));
        }
      } else {
        if (ok) {
          setRoundLabel(ctx.t('端坐无事', 'Seated, unremarked'));
          showRoundFb(ctx.t('端坐无事', 'Seated—no trouble'), 'good');
          ctx.sfx('good');
          ctx.announce(ctx.t('第 ' + (roundIdx + 1) + ' 次巡场：端坐无事。', 'Pass ' + (roundIdx + 1) + ': seated, no trouble.'));
        } else {
          setRoundLabel(ctx.t('被呵斥：不得奋笔', 'Rebuked: no scribbling'));
          showRoundFb(ctx.t('被呵斥 · 心神 −5 · 卷面 −4', 'Rebuked · mind −5 · neatness −4'), 'bad');
          ctx.sfx('bad');
          ctx.announce(ctx.t('第 ' + (roundIdx + 1) + ' 次巡场：被呵斥，心神 −5，卷面 −4。', 'Pass ' + (roundIdx + 1) + ': rebuked, mind −5, neatness −4.'));
        }
      }
      var wait = fbWait();
      fbTimer = ctx.later(function () {
        if (phase !== 'rounds') return;
        if (roundIdx + 1 < 3) { startRound(roundIdx + 1); }
        else { finishRounds(); }
      }, Math.max(220, wait * ctx.timeScale));
    }

    function finishRounds() {
      if (phase === 'result') return;
      if (stopLoop) { stopLoop(); stopLoop = null; }
      if (hardTimer) { ctx.clearLater(hardTimer); hardTimer = null; }
      if (fbTimer) { ctx.clearLater(fbTimer); fbTimer = null; }
      while (roundLogs.length < 3) roundLogs.push({ ok: false, how: 'timeout', round: roundLogs.length + 1 });
      if (phase === 'rounds' && roundLogs.length === 3) {
        // recompute successes/misses from logs (timeout guard)
        successes = 0; misses = 0;
        roundLogs.forEach(function (l) { if (l.ok) successes++; else misses++; });
      }
      computeOutcome(false);
      phase = 'result';
      renderResult();
    }

    function computeOutcome(isAssist) {
      finalPoints = successes === 3 ? 100 : successes === 2 ? 70 : successes === 1 ? 40 : 0;
      finalCandleOut = false; finalSaved = false;
      penalty = {}; bonus = {};
      if (variant === 'rain') {
        if (misses > 0) penalty.neat = -8 * misses;
      } else if (variant === 'patrol') {
        if (misses > 0) { penalty.mind = -5 * misses; penalty.neat = -4 * misses; }
        if (misses === 0) bonus.mind = 2;
      } else if (variant === 'candle') {
        if (isAssist) {
          if (assistChoice === 0) {
            finalPoints = 100; finalCandleOut = false;
          } else if (assistChoice === 1) {
            if (spareLeft > 0) {
              spareLeft--; spareUsed = true; saved = true; finalSaved = true;
              finalPoints = 70; finalCandleOut = false;
            } else {
              // tried to use a spare that isn't there: the flame still goes out
              finalPoints = 40; finalCandleOut = true; penalty.mind = -3;
            }
          } else {
            // "let it go": deliberately do NOT auto-use a spare candle
            finalPoints = 0; finalCandleOut = true; penalty.mind = -3;
          }
        } else if (misses >= 2) {
          if (spareLeft > 0) {
            spareLeft--; spareUsed = true; saved = true; finalSaved = true;
            finalPoints = 70; finalCandleOut = false;
          } else {
            finalCandleOut = true; penalty.mind = -3;
            finalPoints = successes === 1 ? 40 : 0;
          }
        }
      }
      return finalPoints;
    }

    function assistOptions() {
      var hasOil = oilLeft > 0, hasSpare = spareLeft > 0;
      if (variant === 'rain') {
        return [
          { zh: '把卷移到干处', en: 'Move the paper to dry ground', zhSub: '护住 3 / 3 滴 → 应急 100', enSub: '3 / 3 drops shielded → 100' },
          { zh: '用油纸护住', en: 'Shield with oiled paper', zhSub: hasOil ? '油纸 ×1 → 应急 100' : '没有油纸 → 护住 2 / 3 滴 → 70', enSub: hasOil ? 'Oiled paper ×1 → 100' : 'No oiled paper → 2 / 3 shielded → 70' },
          { zh: '先护墨', en: 'Save the ink first', zhSub: '护住 1 / 3 滴 → 40；卷面整洁 −16', enSub: '1 / 3 shielded → 40; neatness −16' }
        ];
      }
      if (variant === 'candle') {
        return [
          { zh: '合掌挡风', en: 'Cup your hands to shield the flame', zhSub: '护住 3 / 3 阵 → 100', enSub: '3 / 3 gusts shielded → 100' },
          { zh: '用备烛', en: 'Use the spare candle', zhSub: hasSpare ? '备烛 ×1 → 改判 70，烛复明' : '没有备烛：烛灭 → 40，心神 −3', enSub: hasSpare ? 'Spare candle ×1 → 70, flame relit' : 'No spare: flame out → 40, mind −3' },
          { zh: '随它去', en: 'Let it go', zhSub: '烛灭 → 0；今晚熬夜写卷稳定 −15', enSub: 'Flame out → 0; writing tonight takes −15 stability' }
        ];
      }
      return [
        { zh: '停笔端坐', en: 'Stop writing and sit upright', zhSub: '3 / 3 → 100；巡场点头而过：心神 +2', enSub: '3 / 3 → 100; the patrol nods: mind +2' },
        { zh: '继续写', en: 'Keep writing', zhSub: '1 / 3 → 40；心神 −10 · 卷面整洁 −8', enSub: '1 / 3 → 40; mind −10 · neatness −8' },
        { zh: '抬头张望', en: 'Look up and around', zhSub: '0 / 3 → 0；心神 −15 · 卷面整洁 −12', enSub: '0 / 3 → 0; mind −15 · neatness −12' }
      ];
    }
    function renderAssist() {
      phase = 'assist';
      var opts = assistOptions();
      var html = header(
        ctx.t('辅助模式 · 三选一', 'Assist mode · Choose one response'),
        ctx.t('辅助模式不要求按拍或反应：选一个应对方式，按与普通模式等价的规则结算。', 'Assist mode asks for no timing or reflexes: choose a response and it settles under the same rules as normal play.'),
        tagHTML(ctx.t('辅助', 'Assist'), 'candle') + tagHTML(variantLabel(), 'candle') + tagHTML(basisLabel(basisNote().kind, ctx.lang))
      );
      html += '<div class="kjmg-stage kjmg-stage--emergency">' + sceneHTML();
      html += '<div class="kjmg-assist-opts" role="group" aria-label="' + esc(ctx.t('应对方式', 'Your response')) + '">';
      opts.forEach(function (o, i) {
        html += '<button type="button" class="kjmg-assist-opt" data-kj-act="assist" data-kj-val="' + i + '">' +
          '<span class="kjmg-opt-key" aria-hidden="true">' + (i + 1) + '</span>' +
          '<span class="kjmg-assist-body"><span class="kjmg-assist-name">' + esc(ctx.lang === 'en' ? o.en : o.zh) + '</span>' +
          '<span class="kjmg-assist-sub">' + esc(ctx.lang === 'en' ? o.enSub : o.zhSub) + '</span></span></button>';
      });
      html += '</div>';
      html += '<p class="kjmg-keyhint">' + esc(ctx.t('键盘：按 1–3 或 Tab + Enter 选择；点选亦可。', 'Keyboard: press 1–3 or Tab + Enter; clicking works too.')) + '</p>';
      html += '</div><div class="kjmg-foot">' + basisHTML(ctx, basisNote()) + '</div>';
      ctx.frame.innerHTML = html;
      ctx.setPhase('assist');
      ctx.focus(ctx.root);
      ctx.announce(ctx.t('辅助模式：选择一个应对方式。', 'Assist mode: choose a response.'));
    }
    function chooseAssist(i) {
      if (phase !== 'assist') return;
      assistChoice = clamp(i, 0, 2);
      roundLogs = [];
      if (variant === 'rain') {
        if (assistChoice === 0) { successes = 3; misses = 0; }
        else if (assistChoice === 1) {
          if (oilLeft > 0) { oilLeft--; oilUsed = true; successes = 3; misses = 0; }
          else { successes = 2; misses = 1; }
        } else { successes = 1; misses = 2; }
      } else if (variant === 'candle') {
        if (assistChoice === 0) { successes = 3; misses = 0; }
        else if (assistChoice === 1) {
          if (spareLeft > 0) { successes = 2; misses = 1; }
          else { successes = 1; misses = 2; }
        } else { successes = 0; misses = 3; }
      } else {
        if (assistChoice === 0) { successes = 3; misses = 0; }
        else if (assistChoice === 1) { successes = 1; misses = 2; }
        else { successes = 0; misses = 3; }
      }
      if (hardTimer) { ctx.clearLater(hardTimer); hardTimer = null; }
      for (var r = 0; r < 3; r++) roundLogs.push({ ok: r < successes, how: 'assist', round: r + 1 });
      computeOutcome(true);
      phase = 'result';
      ctx.sfx(finalPoints >= 70 ? 'good' : 'bad');
      renderResult();
    }

    /* ---------- result ---------- */
    function outcomeNote() {
      if (variant === 'rain') {
        if (misses === 0) return ctx.t('三滴都护住了：卷面整洁未损。', 'All three drops shielded: no neatness lost.');
        return ctx.t('未护 ' + misses + ' 滴：卷面整洁 −' + (8 * misses) + '（不致死，只是卷面受损）。', misses + ' drop(s) missed: neatness −' + (8 * misses) + ' (not fatal—the paper just suffers).');
      }
      if (variant === 'patrol') {
        if (misses === 0) return ctx.t('三次巡场都端坐无事：巡场点头而过，心神 +2。', 'All three passes seated without trouble: the patrol nods; mind +2.');
        return ctx.t('被呵斥 ' + misses + ' 次：心神 −' + (5 * misses) + '、卷面整洁 −' + (4 * misses) + '；不记名、不逐出。', 'Rebuked ' + misses + ' time(s): mind −' + (5 * misses) + ', neatness −' + (4 * misses) + '; no name taken, no expulsion.');
      }
      // candle
      if (finalSaved) return ctx.t('你摸出备烛，重新点上——这一夜还能写（改判 70）。', 'You feel for the spare candle and relight it—the night is still yours (scored 70).');
      if (finalCandleOut) return ctx.t('烛灭了：今晚若熬夜写卷，稳定 −15；若安睡 / 静坐，心神 −3。', 'The candle is out: writing tonight takes −15 stability; sleeping or sitting quietly costs mind −3.');
      if (misses === 0) return ctx.t('三次风起都护住了：烛火安稳。', 'All three gusts shielded: the flame holds.');
      return ctx.t('护住 ' + successes + ' / 3 阵风：烛焰晃了几晃，终究没灭。', 'Shielded ' + successes + ' / 3 gusts: the flame wavered but held.');
    }
    function penaltyChips() {
      var out = '';
      if (penalty && penalty.mind) out += '<span class="kjmg-chip kjmg-chip--warn">' + esc(ctx.t('心神 ', 'Mind ') + penalty.mind) + '</span>';
      if (penalty && penalty.neat) out += '<span class="kjmg-chip kjmg-chip--warn">' + esc(ctx.t('卷面整洁 ', 'Neatness ') + penalty.neat) + '</span>';
      if (penalty && penalty.paper) out += '<span class="kjmg-chip kjmg-chip--warn">' + esc(ctx.t('卷面 ', 'Paper ') + penalty.paper) + '</span>';
      if (bonus && bonus.mind) out += '<span class="kjmg-chip kjmg-chip--gold">' + esc(ctx.t('心神 +', 'Mind +') + bonus.mind) + '</span>';
      if (oilUsed) out += '<span class="kjmg-chip">' + esc(ctx.t('油纸已用 ×1', 'Oiled paper used ×1')) + '</span>';
      if (spareUsed) out += '<span class="kjmg-chip">' + esc(ctx.t('备烛已用 ×1', 'Spare candle used ×1')) + '</span>';
      return out ? '<div class="kjmg-chips">' + out + '</div>' : '';
    }
    function renderResult() {
      var seal = finalPoints >= 100 ? ctx.t('安', 'Safe') : finalPoints >= 70 ? ctx.t('护', 'Held') : finalPoints >= 40 ? ctx.t('险', 'Narrow') : ctx.t('失', 'Lost');
      var title = variant === 'rain'
        ? ctx.t('护住 {s} / 3 滴', '{s} / 3 drops shielded').replace('{s}', successes)
        : variant === 'candle'
          ? (finalSaved ? ctx.t('备烛续上，烛火复明', 'Spare candle lit; flame restored') : finalCandleOut ? ctx.t('烛灭了', 'The candle is out') : ctx.t('护住 {s} / 3 阵风', '{s} / 3 gusts shielded').replace('{s}', successes))
          : ctx.t('端坐 {s} / 3 次', '{s} / 3 passes seated').replace('{s}', successes);
      var rzh, ren;
      if (variant === 'rain') {
        rzh = '护住 ' + successes + ' / 3 滴' + (misses ? '，卷角洇湿 ' + misses + ' 处。' : '，卷面未湿。');
        ren = successes + ' of 3 drops shielded' + (misses ? '; ' + misses + ' wet corner(s).' : '; the paper stayed dry.');
      } else if (variant === 'candle') {
        if (finalSaved) { rzh = '备烛续上，这一夜还能写。'; ren = 'The spare candle is lit; the night is still yours.'; }
        else if (finalCandleOut) { rzh = '烛灭了，这一夜要摸黑。'; ren = 'The candle is out; the night goes dark.'; }
        else { rzh = '护住 ' + successes + ' / 3 阵风，烛火未灭。'; ren = successes + ' of 3 gusts shielded; the flame holds.'; }
      } else {
        rzh = misses === 0 ? '巡场三次，端坐无事。' : '被呵斥 ' + misses + ' 次，心神与卷面受损。';
        ren = misses === 0 ? 'Three passes, seated without trouble.' : 'Rebuked ' + misses + ' time(s); mind and neatness suffer.';
      }
      var html = header(
        ctx.t('号舍应急 · 结算', 'Cell emergency · Result'),
        ctx.t('应急不决定生死，只影响临场与状态；失手也可以继续。', 'Emergencies never decide life or death—they shape presence and condition, and you can carry on.'),
        tagHTML(variantLabel(), 'candle') + (ctx.assist ? tagHTML(ctx.t('辅助', 'Assist'), 'candle') : '')
      );
      html += '<div class="kjmg-stage"><div class="kjmg-result kjmg-result--emergency">' +
        '<div class="kjmg-result-head">' +
        '<span class="kjmg-seal kjmg-seal--lg' + (finalPoints >= 70 ? '' : ' kjmg-seal--ghost') + '" aria-hidden="true">' + esc(seal) + '</span>' +
        '<div><div class="kjmg-result-kicker">' + esc(name()) + ' · ' + esc(variantLabel()) + '</div>' +
        '<div class="kjmg-result-title">' + esc(title) + '</div>' +
        '<div class="kjmg-result-sub">' + esc(ctx.t('应急分 ', 'Emergency score ') + finalPoints + ' / 100') + '</div></div></div>' +
        '<div class="kjmg-stats">' +
        '<div class="kjmg-stat"><span class="kjmg-stat-k">' + esc(ctx.t('应急分', 'Emergency')) + '</span><span class="kjmg-stat-v">' + finalPoints + '</span></div>' +
        '<div class="kjmg-stat"><span class="kjmg-stat-k">' + esc(ctx.t('护住', 'Shielded')) + '</span><span class="kjmg-stat-v">' + successes + ' / 3</span></div>' +
        '<div class="kjmg-stat"><span class="kjmg-stat-k">' + esc(ctx.t('记录', 'Recorded as')) + '</span><span class="kjmg-stat-v">' + esc(finalPoints === 100 ? '100' : finalPoints === 70 ? '70' : finalPoints === 40 ? '40' : '0') + '</span></div>' +
        '</div>' +
        penaltyChips() +
        '<p class="kjmg-note kjmg-note--strong">' + esc(outcomeNote()) + '</p>' +
        (ctx.assist ? '<p class="kjmg-note">' + esc(ctx.t('辅助模式：按三选一结算，评分与普通模式等价。', 'Assist mode: settled from your choice under the same scoring as normal play.')) + '</p>' : '') +
        '<p class="kjmg-note">' + esc(ctx.t('机制与数值为游戏化；护卷、端坐、护烛的史料依据见下方与来源页。', 'Mechanics and numbers are game conventions; the documentary basis for rain, patrol and candle is below and on the Sources page.')) + '</p>' +
        '<div class="kjmg-actions"><button type="button" class="kjmg-btn kjmg-btn--primary kjmg-btn--candle" data-kj-act="continue">' + esc(ctx.t('继续', 'Continue')) + ' <kbd>Enter</kbd></button></div>' +
        '</div></div>';
      html += '<div class="kjmg-foot">' + basisHTML(ctx, basisNote()) + '</div>';
      ctx.frame.innerHTML = html;
      ctx.setPhase('result');
      ctx.setMeta('result', 'done');
      ctx.sfx('stamp');
      var btn = ctx.frame.querySelector('[data-kj-act="continue"]');
      ctx.focus(btn || ctx.root);
      ctx.announce(ctx.t('应急结算：', 'Emergency result: ') + name() + '，' + rzh);
      result = {
        success: finalPoints >= 70,
        score: Math.round(finalPoints) / 100,
        points: finalPoints,
        saved: finalSaved,
        candleOut: finalCandleOut,
        spareUsed: spareUsed,
        oilclothUsed: oilUsed,
        penalty: penalty,
        bonus: bonus,
        detail: {
          variant: variant, assists: !!ctx.assist, assistChoice: assistChoice,
          successes: successes, misses: misses, rounds: 3,
          rawSuccesses: successes, logs: roundLogs,
          action: ctx.state.action || null
        },
        result: { zh: rzh, en: ren }
      };
    }
    function finishDone() {
      if (phase !== 'result' || !result) return;
      ctx.done(result);
    }

    function onKey(e, info) {
      var k = info.key;
      if (phase === 'assist') {
        if (/^[1-3]$/.test(k)) { chooseAssist(Number(k) - 1); return true; }
        if (k === 'Enter' || k === ' ' || info.code === 'Space') {
          if (info.isButton) return false;
          return false;
        }
        return false;
      }
      if (phase === 'result') {
        if (k === 'Enter' || k === ' ' || info.code === 'Space') { finishDone(); return true; }
        return false;
      }
      if (variant === 'rain') {
        if (k === 'ArrowLeft') { moveTo(paperPos - 1, false); return true; }
        if (k === 'ArrowRight') { moveTo(paperPos + 1, false); return true; }
        if (k === '1' || k === '2' || k === '3') { moveTo(Number(k) - 1, false); return true; }
        if (k === 'o' || k === 'O') { if (oilLeft > 0) useOilcloth(); return true; }
        if (k === ' ' || k === 'Enter' || info.code === 'Space') {
          if (info.isButton && info.target && info.target.getAttribute && info.target.getAttribute('data-kj-act') === 'move') return false;
          doPrimary(); return true;
        }
        return false;
      }
      if (k === ' ' || k === 'Enter' || info.code === 'Space') { doPrimary(); return true; }
      return false;
    }

    ctx.on(ctx.frame, 'click', function (e) {
      var el = e.target.closest ? e.target.closest('[data-kj-act]') : null;
      if (!el || !ctx.frame.contains(el)) return;
      if (el.disabled) return;
      var act = el.getAttribute('data-kj-act');
      if (act === 'move') { moveTo(Number(el.getAttribute('data-kj-val')), false); }
      else if (act === 'shield' || act === 'action') { doPrimary(); }
      else if (act === 'assist') { ctx.sfx('tap'); chooseAssist(Number(el.getAttribute('data-kj-val'))); }
      else if (act === 'continue') { ctx.sfx('confirm'); finishDone(); }
    });

    // start
    hardTimer = ctx.later(function () {
      if (phase === 'rounds') {
        if (stopLoop) { stopLoop(); stopLoop = null; }
        while (roundLogs.length < 3) roundLogs.push({ ok: false, how: 'timeout', round: roundLogs.length + 1 });
        finishRounds();
      }
    }, 20000);
    if (ctx.assist) {
      renderAssist();
    } else {
      renderRounds();
      startRound(0);
    }
  };

  /* ======================================================================== 5. TABOO (审题避讳) */
  function buildTabooModel(d) {
    d = isObj(d) ? d : {};
    var out = {
      instruction: d.instruction || d.prompt || { zh: '圈出草稿中有问题的地方，再请考官过目。', en: 'Mark the problems in the draft, then submit to the examiner.' },
      explain: d.explain || '', assistHint: d.assistHint || '',
      evidence: d.evidence || null, source: d.source || '', label: d.label || '', ctxKind: d.kind || 'format',
      lines: [], candidates: []
    };
    var text = d.text;
    var issues = Array.isArray(d.issues) ? d.issues : [];
    var decoys = Array.isArray(d.decoys) ? d.decoys : [];
    var segLines = Array.isArray(text) && text.some(function (l) { return l && Array.isArray(l.segments); });
    if (segLines) {
      var anyMark = false;
      text.forEach(function (l) { (l.segments || []).forEach(function (s) { if (s && (s.mark === 'real' || s.mark === 'decoy')) anyMark = true; }); });
      if (anyMark) {
        text.forEach(function (ln, li) {
          var segs = [];
          (ln.segments || []).forEach(function (s) {
            if (!s) return;
            if (s.mark === 'real' || s.mark === 'decoy') {
              var ci = out.candidates.length;
              var tok = String(s.t == null ? '' : s.t).trim();
              var src = matchByToken(s.mark === 'real' ? issues : decoys, tok);
              var why = s.why || (src && (src.why || src.reason)) || '';
              var fix = s.fix || (src && src.fix) || '';
              var pen = (src && src.penalty != null) ? src.penalty : (s.penalty != null ? s.penalty : 4);
              segs.push({ t: s.t, mark: s.mark, candIndex: ci });
              out.candidates.push({ key: 'c' + ci, t: String(s.t == null ? '' : s.t), mark: s.mark, why: why, fix: fix, penalty: pen, line: li });
            } else segs.push({ t: s.t, mark: 'none' });
          });
          out.lines.push({ segments: segs });
        });
        return normaliseTabooModel(out);
      }
      text = text.map(function (l) { return (l.segments || []).map(function (s) { return s && s.t != null ? String(s.t) : ''; }).join(''); });
    }
    var parsed = parsePlainTaboo(text, issues, decoys, d);
    out.lines = parsed.lines;
    out.candidates = parsed.candidates;
    if (!out.candidates.length && Array.isArray(d.candidates)) {
      d.candidates.forEach(function (c) {
        if (!c) return;
        var mark = c.mark === 'real' || c.mark === 'decoy' ? c.mark : (c.real ? 'real' : 'decoy');
        var ci = out.candidates.length;
        var tok = String(c.t || c.text || '');
        out.candidates.push({ key: 'c' + ci, t: tok, mark: mark, why: c.why || c.reason || '', fix: c.fix || '', penalty: c.penalty != null ? c.penalty : 4 });
        out.lines.push({ segments: [{ t: tok, mark: mark, candIndex: ci }] });
      });
    }
    if (!out.candidates.length) {
      var fb = buildTabooModel(FB.taboo);
      fb.instruction = out.instruction || fb.instruction;
      return fb;
    }
    return normaliseTabooModel(out);
  }
  function matchByToken(arr, tok) {
    if (!Array.isArray(arr) || !arr.length) return null;
    var t = String(tok || '').trim(), i;
    for (i = 0; i < arr.length; i++) { if (arr[i] && arr[i].token != null && String(arr[i].token).trim() === t) return arr[i]; }
    for (i = 0; i < arr.length; i++) {
      var k = arr[i] && arr[i].token != null ? String(arr[i].token).trim() : '';
      if (k && (t.indexOf(k) >= 0 || k.indexOf(t) >= 0)) return arr[i];
    }
    return null;
  }
  function normaliseTabooModel(out) {
    out.candidates.forEach(function (c) {
      c.t = String(c.t == null ? '' : c.t);
      if (!c.why) c.why = c.mark === 'real'
        ? { zh: '此处违式，须改。', en: 'This breaks the format and must be corrected.' }
        : { zh: '此处合式，不误。', en: 'This is in order; not an error.' };
      if (c.mark === 'real' && !c.fix) c.fix = { zh: '依式改正或换纸重抄。', en: 'Correct it to the prescribed form, or recopy on fresh paper.' };
      if (c.penalty == null) c.penalty = c.mark === 'real' ? 4 : 0;
    });
    return out;
  }
  function parsePlainTaboo(text, issues, decoys, d) {
    var rawLines;
    if (Array.isArray(text)) rawLines = text.map(function (x) { return x == null ? '' : String(x); });
    else rawLines = String(text == null ? '' : text).split('\n');
    var lines = [], candidates = [];
    var hasBracket = false;
    rawLines.forEach(function (l) { if (/【[^】]*】/.test(l)) hasBracket = true; });
    function addCand(segs, txt, li) {
      var t = String(txt == null ? '' : txt).trim();
      var issue = matchByToken(issues, t);
      var dec = issue ? null : matchByToken(decoys, t);
      var ci = candidates.length;
      var mark = issue ? 'real' : 'decoy';
      var src = issue || dec || {};
      var why = src.why || src.reason || (issue ? '' : (d && d.decoyReason) || '');
      var fix = issue ? (src.fix || '') : '';
      var pen = issue ? (src.penalty != null ? src.penalty : 4) : 0;
      var key = li + ':' + segs.length;
      segs.push({ t: txt, mark: mark, candIndex: ci, key: key });
      candidates.push({ key: key, t: txt, mark: mark, why: why, fix: fix, penalty: pen, line: li });
    }
    if (hasBracket) {
      rawLines.forEach(function (line, li) {
        var segs = [], re = /【([^】]*)】/g, last = 0, m;
        while ((m = re.exec(line))) {
          if (m.index > last) segs.push({ t: line.slice(last, m.index), mark: 'none' });
          addCand(segs, m[1].trim(), li);
          last = m.index + m[0].length;
        }
        if (last < line.length) segs.push({ t: line.slice(last), mark: 'none' });
        lines.push({ segments: segs });
      });
      return { lines: lines, candidates: candidates };
    }
    var items = [];
    issues.forEach(function (it) { if (it && it.token != null && String(it.token).trim()) items.push({ token: String(it.token).trim() }); });
    decoys.forEach(function (it) { if (it && it.token != null && String(it.token).trim()) items.push({ token: String(it.token).trim() }); });
    items.sort(function (a, b) { return b.token.length - a.token.length; });
    if (items.length) {
      rawLines.forEach(function (line, li) {
        var segs = [], pos = 0, guard = 0;
        while (pos < line.length && guard++ < 30) {
          var at = -1;
          items.forEach(function (it) { var p = line.indexOf(it.token, pos); if (p >= 0 && (at < 0 || p < at)) at = p; });
          if (at < 0) break;
          if (at > pos) segs.push({ t: line.slice(pos, at), mark: 'none' });
          var hit = null;
          for (var q = 0; q < items.length; q++) { if (line.substr(at, items[q].token.length) === items[q].token) { hit = items[q]; break; } }
          if (!hit) break;
          addCand(segs, hit.token, li);
          pos = at + hit.token.length;
        }
        if (pos < line.length) segs.push({ t: line.slice(pos), mark: 'none' });
        lines.push({ segments: segs });
      });
    }
    if (!candidates.length) {
      rawLines.forEach(function (line) { lines.push({ segments: [{ t: line, mark: 'none' }] }); });
      items.forEach(function (it) {
        var segs = [];
        addCand(segs, it.token, lines.length);
        lines.push({ segments: segs });
      });
    }
    return { lines: lines, candidates: candidates };
  }

  factories.taboo = function (ctx) {
    var model = buildTabooModel(pickTaboo(ctx.data, ctx.state));
    var cands = model.candidates;
    var total = 0, decoyTotal = 0;
    cands.forEach(function (c) { if (c.mark === 'real') total++; else decoyTotal++; });
    var maxPicks = Math.min(3, Math.max(1, cands.length));
    var sel = {}, auto = {}, msgUsed = false, phase = 'select', timedOut = false;
    var messagesAvail = Number(ctx.state.messages) || 0;
    var timeoutId = null, res = null, startedAt = Date.now();
    var isKekao = ctx.state.ctx === 'kekao';

    ctx.root.classList.add('kjmg--paper');
    ctx.bindKeys(onKey);

    function chosenCount() { return Object.keys(sel).length + Object.keys(auto).length; }
    function isChosen(ci) { return !!(sel[ci] || auto[ci]); }
    function unselectedReal() {
      for (var i = 0; i < cands.length; i++) { if (cands[i].mark === 'real' && !isChosen(i)) return i; }
      return -1;
    }
    function canMessage() {
      return messagesAvail > 0 && !msgUsed && unselectedReal() >= 0 && chosenCount() < maxPicks;
    }
    function evidenceTag() {
      var tags = tagHTML(ctx.t('本轮：' + total + ' 处问题 · ' + decoyTotal + ' 处诱饵', 'This round: ' + total + ' issue(s) · ' + decoyTotal + ' decoy(s)'), 'red');
      if (model.evidence && model.evidence.kind) tags += tagHTML(basisLabel(model.evidence.kind, ctx.lang));
      if (model.source) tags += tagHTML(ctx.t('来源 ', 'Source ') + ctx.srcLabel(model.source));
      return tags;
    }
    function draftSelectHTML() {
      var html = '<div class="kjmg-draft" aria-label="' + esc(ctx.t('草稿', 'Draft')) + '">';
      model.lines.forEach(function (ln) {
        html += '<p class="kjmg-draft-line">';
        (ln.segments || []).forEach(function (seg) {
          if (seg.candIndex != null) {
            var ci = seg.candIndex, c = cands[ci];
            var on = isChosen(ci), isAuto = !!auto[ci];
            html += '<button type="button" class="kjmg-tok' + (on ? ' is-selected' : '') + (isAuto ? ' is-auto' : '') + '" data-kj-act="tok" data-kj-val="' + ci + '" aria-pressed="' + (on ? 'true' : 'false') + '"' + (isAuto ? ' disabled' : '') + ' aria-label="' + esc(c.t + '（' + (isAuto ? ctx.t('消息已标出', 'marked by message') : on ? ctx.t('已圈选', 'marked') : ctx.t('未圈选', 'not marked')) + '）') + '">' +
              esc(seg.t) + '<span class="kjmg-tok-mark" aria-hidden="true"></span>' +
              '<span class="kjmg-tok-tag" aria-hidden="true">' + (isAuto ? esc(ctx.t('消息', 'msg')) : '') + '</span></button>';
          } else html += '<span class="kjmg-draft-text">' + esc(seg.t) + '</span>';
        });
        html += '</p>';
      });
      html += '</div>';
      return html;
    }
    function draftMarkedHTML() {
      var html = '<div class="kjmg-draft kjmg-draft--marked" aria-label="' + esc(ctx.t('草稿批注', 'Annotated draft')) + '">';
      model.lines.forEach(function (ln) {
        html += '<p class="kjmg-draft-line">';
        (ln.segments || []).forEach(function (seg) {
          if (seg.candIndex != null) {
            var ci = seg.candIndex, c = cands[ci], st;
            if (c.mark === 'real') st = (sel[ci] || auto[ci]) ? 'caught' : 'missed';
            else st = sel[ci] ? 'wrong' : 'clean';
            html += '<span class="kjmg-tok kjmg-tok--' + st + '">' + esc(seg.t) + '<span class="kjmg-tok-mark" aria-hidden="true"></span></span>';
          } else html += '<span class="kjmg-draft-text">' + esc(seg.t) + '</span>';
        });
        html += '</p>';
      });
      html += '</div>';
      return html;
    }
    function statusOf(ci) {
      var c = cands[ci];
      if (c.mark === 'real') return (sel[ci] || auto[ci]) ? { key: 'caught', zh: '圈中', en: 'Caught' } : { key: 'missed', zh: '漏掉', en: 'Missed' };
      return sel[ci] ? { key: 'wrong', zh: '误圈', en: 'Wrong mark' } : { key: 'clean', zh: '合式 · 未误圈', en: 'In order · not marked' };
    }
    function assistText() {
      if (model.assistHint) return ctx.L(model.assistHint);
      return ctx.t('本轮检查：题目是否照题纸写对；涂改是否注明；越幅、污卷、漏写、出处误写等格式问题；古字通假、依式抬头、已注明的涂改不算错。', 'This round: does the heading match the question paper? Are corrections marked? Check overrunning, blots, blanks and wrong sources; old variants, prescribed spacing and properly marked corrections are not errors.');
    }
    function selectedHTML() {
      var html = headerHTML(ctx, {
        kicker: isKekao ? ctx.t('审题避讳 · 科考', 'Checking the draft · Qualifying test') : ctx.t('审题避讳 · 落卷前检查', 'Checking the draft · Before sealing'),
        title: ctx.t('审题避讳', 'Checking the draft'),
        step: isKekao ? ctx.t('科考 · 第 1 轮', 'Qualifying test · Round 1') : ctx.t('第 ' + (Number(ctx.state.session) || 1) + ' 场 · 落卷前', 'Session ' + (Number(ctx.state.session) || 1) + ' · Before sealing'),
        sub: ctx.L(model.instruction),
        tags: evidenceTag()
      });
      html += '<div class="kjmg-stage">';
      if (ctx.assist) html += '<p class="kjmg-assist-note">' + esc(ctx.t('辅助提示：', 'Assist: ') + assistText()) + '</p>';
      html += draftSelectHTML();
      html += '<div class="kjmg-taboo-bar"><span class="kjmg-markcount" data-kj-ref="markcount" role="status">' + esc(ctx.t('已圈 ' + chosenCount() + ' / ' + maxPicks + ' 处', chosenCount() + ' / ' + maxPicks + ' marked')) + '</span>' +
        '<span class="kjmg-taboo-rule">' + esc(ctx.t('真问题 +35 · 诱饵 −20 · 底分 30', 'Real +35 · decoy −20 · base 30')) + '</span></div>';
      html += '<div class="kjmg-tools">' +
        '<button type="button" class="kjmg-btn kjmg-btn--soft" data-kj-act="message"' + (canMessage() ? '' : ' disabled') + '>' + esc(msgUsed ? ctx.t('消息已用', 'Message used') : ctx.t('用一条消息（剩 ' + messagesAvail + '）', 'Use a message (' + messagesAvail + ' left)')) + '</button>' +
        '</div>';
      html += '<div class="kjmg-actions"><button type="button" class="kjmg-btn kjmg-btn--primary" data-kj-act="submit">' + esc(ctx.t('请考官过目', 'Submit to the examiner')) + ' <kbd>Enter</kbd></button></div>';
      html += '<p class="kjmg-keyhint">' + esc(ctx.t('点选字句圈出/取消，最多圈 ' + maxPicks + ' 处；键盘：Tab / 方向键移动，Space 圈选，Enter 提交，Esc 清空。', 'Click a phrase to mark/unmark, up to ' + maxPicks + '; keyboard: Tab / arrows move, Space marks, Enter submits, Esc clears.')) + '</p>';
      html += '</div>';
      if (model.evidence && (model.evidence.note || model.evidence.refs)) html += '<div class="kjmg-foot">' + basisHTML(ctx, model.evidence) + '</div>';
      return html;
    }
    function feedbackHTML() {
      var tp = res ? res.found : 0, fp = res ? res.fp : 0;
      var html = headerHTML(ctx, {
        kicker: isKekao ? ctx.t('审题避讳 · 科考朱批', 'Checking the draft · Qualifying comment') : ctx.t('审题避讳 · 考官过目', 'Checking the draft · Examiner’s review'),
        title: ctx.t('审题避讳', 'Checking the draft'),
        step: ctx.t('本轮得分 ' + res.score100 + ' / 100', 'Round score ' + res.score100 + ' / 100'),
        sub: ctx.t('圈中 ' + tp + ' 处，漏 ' + (total - tp) + ' 处，误圈 ' + fp + ' 处。' + (timedOut ? ctx.t('（时辰到，按已圈结算）', ' (Time up—settled on your marks.)') : ''), 'Caught ' + tp + ', missed ' + (total - tp) + ', wrong marks ' + fp + '.' + (timedOut ? ' (Time up—settled on your marks.)' : '')),
        tags: evidenceTag()
      });
      html += '<div class="kjmg-stage">';
      html += '<div class="kjmg-scorebanner kjmg-scorebanner--' + (res.score100 >= 80 ? 'great' : res.score100 >= 65 ? 'ok' : 'low') + '">' +
        '<div class="kjmg-scorebanner-num"><b>' + res.score100 + '</b><span>/ 100</span></div>' +
        '<div class="kjmg-scorebanner-info"><div class="kjmg-scorebanner-title">' + esc(ctx.t('本轮得分', 'Round score')) + '</div>' +
        '<div class="kjmg-scorebanner-formula">' + esc(ctx.t('30 + 35×' + tp + ' − 20×' + fp + ' = ' + res.score100, '30 + 35×' + tp + ' − 20×' + fp + ' = ' + res.score100)) + (res.detail && res.detail.clamped ? ' ' + esc(ctx.t('（按 0–100 截断）', '(clamped to 0–100)')) : '') + '</div></div></div>';
      html += draftMarkedHTML();
      html += '<ul class="kjmg-taboo-review">';
      cands.forEach(function (c, ci) {
        var st = statusOf(ci);
        html += '<li class="kjmg-review kjmg-review--' + st.key + '">' +
          '<div class="kjmg-review-head"><span class="kjmg-review-tag">' + esc(ctx.lang === 'en' ? st.en : st.zh) + '</span><span class="kjmg-review-token">' + esc(c.t) + '</span>' + (auto[ci] ? '<span class="kjmg-review-auto">' + esc(ctx.t('消息标出', 'marked by message')) + '</span>' : '') + '</div>' +
          '<p class="kjmg-review-why"><span class="kjmg-mono-label">' + esc(ctx.t('为什么', 'Why')) + '</span>' + esc(ctx.L(c.why)) + '</p>' +
          (c.mark === 'real' && c.fix ? '<p class="kjmg-review-fix"><span class="kjmg-mono-label">' + esc(ctx.t('应改', 'Fix')) + '</span>' + esc(ctx.L(c.fix)) + '</p>' : '') +
          '</li>';
      });
      html += '</ul>';
      if (model.explain) {
        html += '<div class="kjmg-tutor"><div class="kjmg-tutor-k">' + esc(ctx.t('塾师按语', 'Tutor’s note')) + '</div><p>' + esc(ctx.L(model.explain)) + '</p></div>';
      }
      html += '<p class="kjmg-note">' + esc(isKekao
        ? ctx.t('科考避讳只计入门 2 的 gateScore，不单独作为止步条件；错/漏不扣到 0。', 'The qualifying-round check counts only toward the Gate 2 score; it never ends the run on its own, and misses never zero you out.')
        : ctx.t('避讳 / 格式计入临场分；错漏只影响本轮得分，不影响生死。', 'This check counts toward presence; misses affect only this round’s score, not survival.')) + '</p>';
      html += '<div class="kjmg-actions"><button type="button" class="kjmg-btn kjmg-btn--primary" data-kj-act="continue">' + esc(ctx.t('继续', 'Continue')) + ' <kbd>Enter</kbd></button></div>';
      html += '</div>';
      if (model.evidence && (model.evidence.note || model.evidence.refs)) html += '<div class="kjmg-foot">' + basisHTML(ctx, model.evidence) + '</div>';
      return html;
    }
    function render() {
      ctx.frame.innerHTML = phase === 'select' ? selectedHTML() : feedbackHTML();
      ctx.setPhase(phase);
    }

    function focusTok(ci) {
      var el = ctx.frame.querySelector('[data-kj-act="tok"][data-kj-val="' + ci + '"]');
      ctx.focus(el || ctx.root);
    }
    function toggle(ci) {
      if (phase !== 'select') return;
      ci = Number(ci);
      if (!cands[ci]) return;
      if (auto[ci]) { ctx.announce(ctx.t('这处已由消息标出。', 'This one is already marked by message.')); return; }
      if (sel[ci]) delete sel[ci];
      else {
        if (chosenCount() >= maxPicks) {
          ctx.announce(ctx.t('最多圈 ' + maxPicks + ' 处，先取消一处。', 'Up to ' + maxPicks + ' marks—remove one first.'));
          return;
        }
        sel[ci] = true;
      }
      ctx.sfx('tap');
      render();
      focusTok(ci);
      ctx.announce(ctx.t('已圈 ' + chosenCount() + ' / ' + maxPicks + ' 处。', chosenCount() + ' / ' + maxPicks + ' marked.'));
    }
    function useMessage() {
      if (phase !== 'select' || !canMessage()) return;
      var ci = unselectedReal();
      if (ci < 0) return;
      auto[ci] = true; msgUsed = true;
      ctx.sfx('paper');
      render();
      ctx.focus(ctx.frame.querySelector('[data-kj-act="submit"]') || ctx.root);
      ctx.announce(ctx.t('消息已用：标出一处真问题（计圈中）。', 'Message used: one real issue marked (counts as caught).'));
    }
    function submit(fromTimeout) {
      if (phase !== 'select') return;
      if (timeoutId) { ctx.clearLater(timeoutId); timeoutId = null; }
      var tp = 0, fp = 0, missedList = [], fpList = [];
      cands.forEach(function (c, ci) {
        if (c.mark === 'real') { if (sel[ci] || auto[ci]) tp++; else missedList.push(ci); }
        else if (sel[ci]) { fp++; fpList.push(ci); }
      });
      var raw = 30 + 35 * tp - 20 * fp;
      var score100 = clamp(Math.round(raw), 0, 100);
      var missedPenalty = 0;
      missedList.forEach(function (ci) { missedPenalty += Number(cands[ci].penalty) || 4; });
      var perfect = tp === total && fp === 0 && total > 0;
      var rzh, ren;
      if (perfect) { rzh = '违式都圈中了，没有误圈——本轮满分。'; ren = 'Every violation caught, no false mark—full marks this round.'; }
      else if (fp > 0) { rzh = '圈中 ' + tp + ' 处，误圈 ' + fp + ' 处：合式之处也可能看着可疑，先辨规则。'; ren = 'Caught ' + tp + ', mis-marked ' + fp + ': proper forms can look suspicious—check the rule first.'; }
      else { rzh = '圈中 ' + tp + ' / ' + total + ' 处，漏了 ' + missedList.length + ' 处。'; ren = 'Caught ' + tp + ' of ' + total + ', missed ' + missedList.length + '.'; }
      res = {
        success: score100 >= 65,
        score: Math.round(score100) / 100,
        score100: score100,
        found: tp,
        total: total,
        fp: fp,
        messagesUsed: msgUsed ? 1 : 0,
        penalty: missedPenalty ? { paper: -missedPenalty } : {},
        bonus: perfect ? { quality: 4, presence: 6 } : {},
        detail: {
          selected: Object.keys(sel).map(Number), auto: Object.keys(auto).map(Number),
          missed: missedList, fpList: fpList, rawScore: raw, clamped: raw !== score100,
          timedOut: !!timedOut, kind: model.ctxKind || 'format', source: model.source || null
        },
        result: { zh: rzh, en: ren }
      };
      phase = 'feedback';
      ctx.sfx(perfect ? 'good' : (fp > 0 || tp === 0 ? 'bad' : 'ok'));
      render();
      var btn = ctx.frame.querySelector('[data-kj-act="continue"]');
      ctx.focus(btn || ctx.root);
      ctx.announce(ctx.t('本轮得分 ' + score100 + ' 分：圈中 ' + tp + '，漏 ' + missedList.length + '，误圈 ' + fp + '。', 'Round score ' + score100 + ': caught ' + tp + ', missed ' + missedList.length + ', wrong marks ' + fp + '.') + ' ' + rzh);
    }
    function finishDone() {
      if (phase !== 'feedback' || !res) return;
      ctx.done(res);
    }

    function onKey(e, info) {
      var k = info.key;
      if (phase === 'feedback') {
        if (k === 'Enter' || k === ' ' || info.code === 'Space') { finishDone(); return true; }
        return false;
      }
      if (phase !== 'select') return false;
      var act = info.target && info.target.getAttribute ? info.target.getAttribute('data-kj-act') : null;
      if (k === 'Enter') {
        if (info.isButton && (act === 'message' || act === 'submit')) return false; // native
        submit(false);
        return true;
      }
      if (k === ' ' || info.code === 'Space') {
        if (info.isButton) return false; // native: candidate toggle / button click
        return false;
      }
      if (k === 'Escape') {
        if (Object.keys(sel).length) {
          sel = {};
          render();
          ctx.focus(ctx.root);
          ctx.announce(ctx.t('已清空圈选。', 'Marks cleared.'));
          return true;
        }
        return false;
      }
      if (k === 'ArrowLeft' || k === 'ArrowUp' || k === 'ArrowRight' || k === 'ArrowDown') {
        var cur = info.target && info.target.getAttribute ? Number(info.target.getAttribute('data-kj-val')) : NaN;
        if (isNaN(cur) || act !== 'tok') return false;
        var dir = (k === 'ArrowRight' || k === 'ArrowDown') ? 1 : -1;
        var next = clamp(cur + dir, 0, cands.length - 1);
        var el = ctx.frame.querySelector('[data-kj-act="tok"][data-kj-val="' + next + '"]');
        if (el) { ctx.focus(el); ctx.announce(cands[next].t + '，' + (isChosen(next) ? ctx.t('已圈选', 'marked') : ctx.t('未圈选', 'not marked'))); }
        return true;
      }
      return false;
    }

    ctx.on(ctx.frame, 'click', function (e) {
      var el = e.target.closest ? e.target.closest('[data-kj-act]') : null;
      if (!el || !ctx.frame.contains(el)) return;
      if (el.disabled) return;
      var act = el.getAttribute('data-kj-act');
      if (act === 'tok') toggle(Number(el.getAttribute('data-kj-val')));
      else if (act === 'message') { useMessage(); }
      else if (act === 'submit') { ctx.sfx('confirm'); submit(false); }
      else if (act === 'continue') { ctx.sfx('confirm'); finishDone(); }
    });

    render();
    timeoutId = ctx.later(function () {
      if (phase === 'select') {
        timedOut = true;
        submit(true);
      }
    }, 40000);
    ctx.focus(ctx.root);
    ctx.announce(ctx.t('审题避讳：', 'Checking the draft: ') + ctx.L(model.instruction));
  };

  /* ======================================================================== 6. LIST (放榜) */
  factories.list = function (ctx) {
    var d = pickList(ctx.data, ctx.state);
    var st = ctx.state;
    var profilePass = { 'qing-daoguang-zhejiang': 9, 'qing-qianlong-jiangnan': 7, 'qing-qianlong-shandong': 14, 'ming-wanli': 35 };
    var F = FB.list;
    var title = d.title || F.title;
    var kicker = d.kicker || F.kicker;
    var subtitle = d.subtitle || F.subtitle;
    var note = d.note || F.note;
    var foundTitle = d.found || F.found;
    var notFoundTitle = d.notFound || F.notFound;
    var directLabel = d.direct || F.direct;
    var directConfirm = d.directConfirm || directLabel;
    var hint = d.hint || F.hint;
    var tail = d.tail || F.tail;
    var titleOfRank = d.titleOfRank || F.titleOfRank;
    var pools = {
      surnames: (Array.isArray(d.surnames) && d.surnames.length) ? d.surnames : F.surnames,
      givenNames: (Array.isArray(d.givenNames) && d.givenNames.length) ? d.givenNames : F.givenNames
    };
    var N = clamp(Number(st.passCount || d.passCount || profilePass[st.profileId] || 9) || 9, 1, 150);
    var rng = rngFor(st.seed != null ? st.seed : '1', 'list:' + N + ':' + (st.profileId || ''));
    var playerName = st.name || st.examName || st.playerName || d.playerName || '';
    var passed = st.passed != null ? !!st.passed : (st.rank != null && Number(st.rank) > 0);
    var rankIn = Number(st.rank || st.provincialRank || d.rank || 0) || 0;
    var rows = buildRows();
    var ownIndex = -1;
    N = rows.length;
    for (var ri = 0; ri < rows.length; ri++) { if (rows[ri].own) { ownIndex = ri; break; } }
    var playerRank = ownIndex >= 0 ? ownIndex + 1 : null;

    var phase = 'list';
    var active = 0;
    var wrongClicks = 0;
    var atEnd = false;
    var wasAtEnd = false;
    var reveal = null;
    var startedAt = Date.now();
    var listEl = null;
    var scrollP = 0;

    ctx.root.classList.add('kjmg--list');
    ctx.bindKeys(onKey);

    function rname(n) {
      var tpl = ctx.L(titleOfRank);
      return fmt(tpl, { n: n, rank: n });
    }
    function makePlayerName() {
      var s = pools.surnames[Math.floor(rng() * pools.surnames.length)];
      var g = pools.givenNames[Math.floor(rng() * pools.givenNames.length)];
      return String(s) + String(g);
    }
    function buildRows() {
      var source = null;
      if (Array.isArray(st.listRows) && st.listRows.length) source = st.listRows;
      else if (Array.isArray(st.listNames) && st.listNames.length) source = st.listNames;
      else if (Array.isArray(d.listRows) && d.listRows.length) source = d.listRows;
      else if (Array.isArray(d.rows) && d.rows.length) source = d.rows;
      else if (Array.isArray(d.entries) && d.entries.length) source = d.entries;
      else if (Array.isArray(d.names) && d.names.length) source = d.names;
      var out = [];
      var usedNames = {};
      if (source) {
        source.forEach(function (x) {
          if (isObj(x)) out.push({ name: String(x.name != null ? x.name : ''), place: x.place || null, own: !!x.isPlayer });
          else out.push({ name: String(x), place: null, own: false });
        });
      }
      if (playerName) usedNames[playerName] = true;
      function genName() {
        var guard = 0;
        while (guard++ < 120) {
          var nm = String(pools.surnames[Math.floor(rng() * pools.surnames.length)]) + String(pools.givenNames[Math.floor(rng() * pools.givenNames.length)]);
          if (usedNames[nm]) continue;
          usedNames[nm] = true;
          return nm;
        }
        return '某' + (out.length + 1);
      }
      if (!source) {
        while (out.length < N) out.push({ name: genName(), place: null, own: false });
      }
      var targetN = out.length || N;
      while (out.length < targetN) out.push({ name: genName(), place: null, own: false });
      // make sure the ticket has a name even if the engine didn't pass one
      if (!playerName) {
        if (passed && rankIn && out[clamp(rankIn - 1, 0, out.length - 1)]) {
          playerName = out[clamp(rankIn - 1, 0, out.length - 1)].name;
        } else {
          playerName = genName();
        }
      }
      // drop any placeholder entry for the player; we re-insert at the exact rank
      var filtered = [];
      out.forEach(function (r) { if (r.name !== playerName) filtered.push(r); });
      if (passed) {
        var rank = rankIn ? clamp(rankIn, 1, Math.max(1, targetN)) : (1 + Math.floor(rng() * Math.max(1, targetN)));
        rank = clamp(rank, 1, Math.max(1, targetN));
        while (filtered.length < rank - 1) filtered.push({ name: genName(), place: null, own: false });
        var old = filtered[rank - 1] || null;
        var ownRow = { name: playerName, place: old ? old.place : null, own: true };
        if (old) filtered[rank - 1] = ownRow; else filtered.push(ownRow);
        while (filtered.length < targetN) filtered.push({ name: genName(), place: null, own: false });
        if (filtered.length > targetN) filtered.length = targetN;
      } else if (filtered.length > targetN) {
        filtered.length = targetN;
      }
      filtered.forEach(function (r, i) { r.rank = i + 1; });
      return filtered;
    }

    function headerHTMLFor() {
      return '<header class="kjmg-head kjmg-head--list">' +
        '<div class="kjmg-kicker">' + esc(ctx.L(kicker)) + '</div>' +
        '<div class="kjmg-headrow"><h2 class="kjmg-title" id="' + ctx.uid + '-title">' + esc(ctx.L(title)) + '</h2>' +
        '<div class="kjmg-step">' + esc(ctx.t('榜上 ' + N + ' 人', N + ' names on the list')) + '</div></div>' +
        '<p class="kjmg-sub">' + esc(ctx.L(subtitle)) + '</p>' +
        '<div class="kjmg-ticket" aria-label="' + esc(ctx.t('你的榜名', 'Your name on the list')) + '">' +
        '<span class="kjmg-ticket-k">' + esc(ctx.t('你的榜名', 'Your name on the list')) + '</span>' +
        '<span class="kjmg-ticket-name">' + esc(playerName) + '</span>' +
        '<span class="kjmg-ticket-hint">' + esc(ctx.t('在榜上找到它', 'find it on the list')) + '</span>' +
        '</div>' +
        (hint ? '<p class="kjmg-hint kjmg-hint--list">' + esc(ctx.L(hint)) + '</p>' : '') +
        '</header>';
    }
    function rowHTML(r, i) {
      var ownCls = (ctx.assist && r.own) ? ' is-own' : '';
      var label = rname(i + 1) + '，' + r.name + (r.place ? '，' + ctx.L(r.place) : '');
      return '<button type="button" role="option" class="kjmg-name' + ownCls + '" id="' + ctx.uid + '-opt-' + i + '" data-kj-act="name" data-kj-val="' + i + '" tabindex="' + (i === active ? '0' : '-1') + '" aria-selected="' + (i === active ? 'true' : 'false') + '" aria-label="' + esc(label) + '">' +
        '<span class="kjmg-name-rank" aria-hidden="true">' + (i + 1) + '</span>' +
        '<span class="kjmg-name-body"><span class="kjmg-name-text">' + esc(r.name) + '</span>' +
        (r.place ? '<span class="kjmg-name-place">' + esc(ctx.L(r.place)) + '</span>' : '') + '</span>' +
        (i === 0 ? '<span class="kjmg-name-first">' + esc(ctx.t('解元', 'First')) + '</span>' : '') +
        (ctx.assist && r.own ? '<span class="kjmg-name-own">' + esc(ctx.t('你', 'You')) + '</span>' : '') +
        '</button>';
    }
    function listHTML() {
      var rowsHtml = '';
      rows.forEach(function (r, i) { rowsHtml += rowHTML(r, i); });
      var html = headerHTMLFor();
      html += '<div class="kjmg-stage kjmg-stage--list">';
      html += '<div class="kjmg-listwrap"><div class="kjmg-list" data-kj-ref="list" role="listbox" aria-label="' + esc(ctx.t('乡试榜，共 ' + N + ' 人', 'The list, ' + N + ' names')) + '" aria-activedescendant="' + ctx.uid + '-opt-' + active + '">' + rowsHtml + '</div></div>';
      html += '<div class="kjmg-list-tail"><span>' + esc(ctx.L(tail)) + '</span></div>';
      html += '<div class="kjmg-listbar">' +
        '<button type="button" class="kjmg-btn kjmg-btn--ghost" data-kj-act="direct" aria-label="' + esc(ctx.L(directConfirm)) + '">' + esc(ctx.L(directLabel)) + '</button>' +
        '<button type="button" class="kjmg-btn kjmg-btn--primary" data-kj-act="tail" data-kj-ref="tailbtn" disabled>' + esc(ctx.t('看完了 · 榜上无名', 'I’ve read it—my name is not here')) + '</button>' +
        '</div>';
      html += '<p class="kjmg-tailhint" data-kj-ref="tailhint">' + esc(ctx.t('若榜上没有你的名字：滚到榜尾后点“看完了 · 榜上无名”；也可以直接揭榜。', 'If your name is not on the list: scroll to the end, then tap “I’ve read it—my name is not here”; or reveal directly.')) + '</p>';
      html += '<p class="kjmg-keyhint">' + esc(ctx.t('键盘：Tab 进榜，方向键 / PageUp / PageDown / Home / End 移动，Enter 选名字；Esc 不退出。', 'Keyboard: Tab into the list; arrows / PageUp / PageDown / Home / End move; Enter picks a name.')) + '</p>';
      html += '</div>';
      html += '<div class="kjmg-foot">' + '<p class="kjmg-basis"><span class="kjmg-basis-kind">' + esc(ctx.t('游戏化拟名 · 非历史名单', 'Game-composed names · not a historical list')) + '</span><span class="kjmg-basis-note">' + esc(ctx.L(note)) + '</span>' + (d.source ? '<span class="kjmg-basis-src">' + esc(ctx.t('来源：', 'Source: ') + ctx.srcLabel(d.source)) + '</span>' : '') + '</p></div>';
      return html;
    }
    function bindList() {
      listEl = ctx.frame.querySelector('[data-kj-ref="list"]');
      if (!listEl) return;
      ctx.on(listEl, 'scroll', function () {
        if (listEl.scrollHeight > listEl.clientHeight + 2) scrollP = clamp(listEl.scrollTop / (listEl.scrollHeight - listEl.clientHeight), 0, 1);
        updateAtEnd();
      }, { passive: true });
      ctx.later(updateAtEnd, 40);
      ctx.later(updateAtEnd, 260);
    }
    function updateAtEnd() {
      if (!listEl || phase !== 'list') return;
      var scrollable = listEl.scrollHeight > listEl.clientHeight + 4;
      var end = listEl.scrollTop + listEl.clientHeight >= listEl.scrollHeight - 24;
      atEnd = end;
      var btn = ctx.frame.querySelector('[data-kj-ref="tailbtn"]');
      if (btn) btn.disabled = !atEnd;
      if (atEnd && !wasAtEnd) {
        wasAtEnd = true;
        if (scrollable) {
          var hintEl = ctx.frame.querySelector('[data-kj-ref="tailhint"]');
          if (hintEl) hintEl.textContent = ctx.t('已到榜尾。若榜上没有你的名字，点“看完了 · 榜上无名”。', 'You are at the end. If your name is not here, tap “I’ve read it—my name is not here”.');
          ctx.announce(ctx.t('已到榜尾。', 'You have reached the end of the list.'));
        }
      }
    }
    function currentScrollP() {
      if (!listEl) return 0;
      if (listEl.scrollHeight <= listEl.clientHeight + 2) return 1;
      return clamp(listEl.scrollTop / (listEl.scrollHeight - listEl.clientHeight), 0, 1);
    }
    function setActive(i, doFocus) {
      if (!rows.length) return;
      i = clamp(i, 0, rows.length - 1);
      if (listEl) {
        var prev = listEl.querySelector('[data-kj-val="' + active + '"]');
        if (prev) { prev.setAttribute('tabindex', '-1'); prev.setAttribute('aria-selected', 'false'); }
        var next = listEl.querySelector('[data-kj-val="' + i + '"]');
        if (next) {
          next.setAttribute('tabindex', '0');
          next.setAttribute('aria-selected', 'true');
          if (doFocus) {
            ctx.focus(next);
            try { next.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (err) { /* older browsers */ }
          }
        }
        listEl.setAttribute('aria-activedescendant', ctx.uid + '-opt-' + i);
      }
      active = i;
      if (doFocus) {
        var link = ctx.frame.querySelector('[data-kj-ref="tailbtn"]');
        if (link) ctx.later(updateAtEnd, 60);
      }
    }
    function computeTension(revealedBy) {
      var sp = currentScrollP();
      var el = Math.min(1, (Date.now() - startedAt) / 12000);
      var t = 0.25 + 0.35 * sp + 0.15 * el + 0.10 * (Math.min(3, wrongClicks) / 3);
      if (revealedBy === 'click') t += 0.15;
      if (revealedBy === 'direct') t -= 0.12;
      return Math.round(clamp(t, 0, 1) * 100) / 100;
    }
    function wrongName(i) {
      wrongClicks++;
      var row = listEl ? listEl.querySelector('[data-kj-val="' + i + '"]') : null;
      if (row) {
        row.classList.add('is-wrong');
        ctx.later(function () { if (row) row.classList.remove('is-wrong'); }, 520);
      }
      ctx.sfx('back');
      var msg = ctx.t('这不是你的名字，再找找。', 'That is not your name—keep looking.');
      var hintEl = ctx.frame.querySelector('[data-kj-ref="tailhint"]');
      if (hintEl) {
        hintEl.textContent = msg;
        ctx.later(function () {
          if (phase === 'list' && hintEl && hintEl.textContent === msg) {
            hintEl.textContent = atEnd
              ? ctx.t('已到榜尾。若榜上没有你的名字，点“看完了 · 榜上无名”。', 'You are at the end. If your name is not here, tap “I’ve read it—my name is not here”.')
              : ctx.t('若榜上没有你的名字：滚到榜尾后点“看完了 · 榜上无名”；也可以直接揭榜。', 'If your name is not on the list: scroll to the end, then tap “I’ve read it—my name is not here”; or reveal directly.');
          }
        }, 1600);
      }
      ctx.announce(ctx.t('这不是你的名字。', 'That is not your name.'));
    }
    function selectRow(i) {
      if (phase !== 'list') return;
      if (i === ownIndex) {
        ctx.sfx('drum');
        revealFound('click');
      } else {
        wrongName(i);
      }
    }
    function revealFound(by) {
      if (phase !== 'list') return;
      reveal = { found: true, rank: playerRank, revealedBy: by, missedByPlayer: by === 'tail', wrongClicks: wrongClicks, tension: computeTension(by), scrollP: currentScrollP() };
      phase = 'reveal';
      ctx.sfx('win');
      renderReveal();
    }
    function revealNotFound(by) {
      if (phase !== 'list') return;
      reveal = { found: false, rank: null, revealedBy: by, missedByPlayer: false, wrongClicks: wrongClicks, tension: computeTension(by), scrollP: currentScrollP() };
      phase = 'reveal';
      ctx.sfx('bell');
      renderReveal();
    }
    function directReveal() {
      if (phase !== 'list') return;
      if (ownIndex >= 0) revealFound('direct');
      else revealNotFound('direct');
    }
    function tailReveal() {
      if (phase !== 'list' || !atEnd) {
        if (phase === 'list') ctx.announce(ctx.t('先滚到榜尾，再点“看完了 · 榜上无名”。', 'Scroll to the end of the list first.'));
        return;
      }
      if (ownIndex >= 0) revealFound('tail');
      else revealNotFound('tail');
    }
    function renderReveal() {
      var found = reveal.found;
      var sealTxt = found ? '及第' : '榜外';
      var html = '<header class="kjmg-head kjmg-head--list">' +
        '<div class="kjmg-kicker">' + esc(ctx.L(kicker)) + '</div>' +
        '<div class="kjmg-headrow"><h2 class="kjmg-title" id="' + ctx.uid + '-title">' + esc(ctx.L(title)) + '</h2>' +
        '<div class="kjmg-step">' + esc(found ? ctx.t('榜上有名', 'On the list') : ctx.t('榜外', 'Outside the list')) + '</div></div>' +
        '</header>';
      html += '<div class="kjmg-stage kjmg-stage--reveal"><div class="kjmg-reveal kjmg-reveal--' + (found ? 'found' : 'none') + '">' +
        '<div class="kjmg-reveal-seal"><span class="kjmg-seal kjmg-seal--xl' + (found ? '' : ' kjmg-seal--ghost') + '" aria-hidden="true">' + esc(sealTxt) + '</span></div>' +
        '<div class="kjmg-reveal-body">' +
        '<div class="kjmg-reveal-kicker">' + esc(found ? ctx.t('桂榜 · 乡试', 'The Gui list · Provincial examination') : ctx.t('桂榜 · 乡试', 'The Gui list · Provincial examination')) + '</div>' +
        '<h3 class="kjmg-reveal-title">' + esc(ctx.L(found ? foundTitle : notFoundTitle)) + '</h3>';
      if (found) {
        html += '<div class="kjmg-reveal-name">' + esc(playerName) + '</div>' +
          '<div class="kjmg-reveal-rank">' + esc(rname(playerRank)) + (playerRank === 1 ? ' · ' + esc(ctx.t('解元', 'First place')) : '') + '</div>';
      } else {
        html += '<div class="kjmg-reveal-blank">— ' + esc(ctx.L(tail)) + ' —</div>';
      }
      if (found) {
        html += '<p class="kjmg-reveal-note">' + esc(ctx.t('榜上共 ' + N + ' 人；名次为游戏化映射，由本局表现分决定。', 'The list holds ' + N + ' names; the rank is a game mapping of this run’s performance.')) + '</p>';
        if (reveal.revealedBy === 'direct') html += '<p class="kjmg-reveal-note">' + esc(ctx.t('你选择了直接揭榜（跳过寻找）。', 'You chose to reveal directly (skipping the search).')) + '</p>';
        if (reveal.missedByPlayer) html += '<p class="kjmg-reveal-note">' + esc(ctx.t('你刚在榜尾没找到它——名字其实就在第 ' + playerRank + ' 名。', 'You reached the end without finding it—your name is actually at No. ' + playerRank + '.')) + '</p>';
        html += '<p class="kjmg-reveal-note kjmg-reveal-note--soft">' + esc(ctx.t('乡试榜称桂榜（乙榜）；“金榜”特指殿试榜。中举后是止步举人还是赴京会试，由你决定。', 'The provincial list was the Gui list; the “Golden List” belongs to the palace examination. Whether you stop as a juren or go on to the capital is your choice.')) + '</p>';
      } else {
        var _profRef = (function () { try { var Cc = window.KJContent; var pid = ctx.state && ctx.state.profileId; var ps = (Cc && Cc.profiles) || []; for (var i = 0; i < ps.length; i++) { if (ps[i].id === pid) { var rl = ps[i].refLabel || {}; return ctx.lang === 'en' ? (rl.en || '0.94%') : (rl.zh || '0.94%'); } } } catch (e) { } return ctx.lang === 'en' ? '0.94%' : '0.94%'; })();
        if (ctx.lang === 'en') html += '<p class="kjmg-reveal-note">' + esc('The list holds ' + N + ' names and none is yours. This is not a lottery: the outcome follows this run’s performance against the pass line; ' + _profRef + ' is historical context, not your odds.') + '</p>';
        else html += '<p class="kjmg-reveal-note">' + esc('榜上共 ' + N + ' 人，没有你的名字。这不是抽签：去留由本局表现分与中举线决定；' + _profRef + ' 只是历史参照，不是你的概率。') + '</p>';
        html += '<p class="kjmg-reveal-note">' + esc(ctx.t('落第者可于十日内到布政司查落卷（史料有据）。榜外不是终点。', 'Unsuccessful candidates could inspect their papers at the provincial treasury within ten days (documented). Being outside the list is not the end.')) + '</p>';
      }
      html += '</div></div>' +
        '<div class="kjmg-actions"><button type="button" class="kjmg-btn kjmg-btn--primary" data-kj-act="continue">' + esc(ctx.t('继续', 'Continue')) + ' <kbd>Enter</kbd></button></div>' +
        '</div>';
      html += '<div class="kjmg-foot">' + '<p class="kjmg-basis"><span class="kjmg-basis-kind">' + esc(ctx.t('游戏化拟名 · 非历史名单', 'Game-composed names · not a historical list')) + '</span><span class="kjmg-basis-note">' + esc(ctx.L(note)) + '</span></p></div>';
      ctx.frame.innerHTML = html;
      ctx.setPhase('reveal');
      ctx.setMeta('found', found ? '1' : '0');
      ctx.setMeta('revealed-by', reveal.revealedBy);
      var btn = ctx.frame.querySelector('[data-kj-act="continue"]');
      ctx.focus(btn || ctx.root);
      ctx.announce(found
        ? ctx.t('榜上有你的名字：', 'Your name is on the list: ') + playerName + '，' + rname(playerRank) + '。'
        : ctx.t('榜上没有你的名字。', 'Your name is not on the list.'));
    }
    function buildResult() {
      var found = !!reveal.found;
      var by = reveal.revealedBy;
      var name = playerName;
      var rank = found ? playerRank : null;
      var rzh, ren;
      if (found) {
        rzh = '榜上有名：' + name + '，' + rname(rank) + '。';
        ren = 'Your name is on the list: ' + name + ', ' + rname(rank) + '.';
      } else {
        rzh = '榜上无名：以下空白，' + name + ' 不在这张榜上。';
        ren = 'Not on the list: the rest is blank, and ' + name + ' is not on it.';
      }
      return {
        found: found,
        success: true,
        rank: rank,
        name: name,
        score: found ? 1 : (by === 'direct' ? 0.5 : 0.75),
        tension: reveal.tension,
        directReveal: by === 'direct',
        missedByPlayer: !!reveal.missedByPlayer,
        wrongClicks: wrongClicks,
        detail: {
          passCount: N, scrollProgress: reveal.scrollP, elapsedMs: Date.now() - startedAt,
          atEnd: atEnd, revealedBy: by, ownIndex: ownIndex, ownRank: playerRank,
          missedByPlayer: !!reveal.missedByPlayer, wrongClicks: wrongClicks
        },
        result: { zh: rzh, en: ren }
      };
    }
    function finishDone() {
      if (phase !== 'reveal' || !reveal) return;
      ctx.done(buildResult());
    }

    function onKey(e, info) {
      var k = info.key;
      if (phase === 'reveal') {
        if (k === 'Enter' || k === ' ' || info.code === 'Space') { finishDone(); return true; }
        return false;
      }
      if (phase !== 'list') return false;
      var inList = !!(info.target && info.target.closest && info.target.closest('.kjmg-list'));
      var ae = D.activeElement;
      var aeInList = !!(ae && ae.closest && ae.closest('.kjmg-list'));
      if (!inList && !aeInList) return false;
      var rowAct = info.target && info.target.getAttribute ? info.target.getAttribute('data-kj-act') : null;
      if ((k === 'Enter' || k === ' ' || info.code === 'Space') && rowAct === 'name') {
        selectRow(Number(info.target.getAttribute('data-kj-val')));
        return true;
      }
      if (k === 'ArrowDown' || k === 'ArrowRight') { setActive(active + 1, true); return true; }
      if (k === 'ArrowUp' || k === 'ArrowLeft') { setActive(active - 1, true); return true; }
      if (k === 'PageDown') { setActive(active + 6, true); return true; }
      if (k === 'PageUp') { setActive(active - 6, true); return true; }
      if (k === 'Home') { setActive(0, true); return true; }
      if (k === 'End') { setActive(rows.length - 1, true); ctx.later(updateAtEnd, 80); return true; }
      return false;
    }

    ctx.on(ctx.frame, 'click', function (e) {
      var el = e.target.closest ? e.target.closest('[data-kj-act]') : null;
      if (!el || !ctx.frame.contains(el)) return;
      if (el.disabled) return;
      var act = el.getAttribute('data-kj-act');
      if (act === 'name') { ctx.sfx('tap'); selectRow(Number(el.getAttribute('data-kj-val'))); }
      else if (act === 'direct') { ctx.sfx('confirm'); directReveal(); }
      else if (act === 'tail') { ctx.sfx('confirm'); tailReveal(); }
      else if (act === 'continue') { ctx.sfx('confirm'); finishDone(); }
    });

    function renderList() {
      phase = 'list';
      ctx.frame.innerHTML = listHTML();
      ctx.setPhase('list');
      bindList();
      // initial focus: active option inside the list (GDD §6.6); keep page from jumping
      var first = ctx.frame.querySelector('[data-kj-val="' + active + '"]');
      ctx.focus(first || ctx.root);
      ctx.announce(ctx.t('放榜：榜上共 ' + N + ' 人。你的榜名是 ' + playerName + '。在榜上找到它。', 'The list: ' + N + ' names. Your examination name is ' + playerName + '. Find it on the list.'));
    }

    renderList();
  };

  /* ======================================================================== export */
  window.KJMinigames = {
    version: VERSION,
    types: ['couplet', 'duiju', 'poti', 'write', 'emergency', 'taboo', 'list'],
    mount: mount,
    fallback: FB
  };
})();
