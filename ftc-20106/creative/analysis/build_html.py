# -*- coding: utf-8 -*-
import csv, json, html
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
BASE = ROOT / 'creative'
OUT = BASE / '创意手册.html'
rows = list(csv.DictReader(open(BASE / '02_视频与素材资源库.csv', encoding='utf-8-sig')))
total = len(rows)
from collections import Counter
gc = Counter(r['group'] for r in rows)
pc = Counter(r['priority'] for r in rows)
cc = Counter(r['category'] for r in rows)
group_order = ['参考片','素材','音乐','音效','字体','工具','官方资料','搜索入口']
def esc(s):
    return html.escape(str(s), quote=True)
def chip(text, cls=''):
    return f'<span class="chip {cls}">{esc(text)}</span>'

# ---------- CUT DATA ----------
cuts = [
 dict(id='s-cut', code='S', badge='主推 · 0 补拍', title='STILL. 3,500 RPM.', sub='20.0s · 9:16 · 静态产品片', best='B站 / 视频号 / 官网 / 评委 / 赞助商', pickup='0 补拍；可选真声 / 黑背景 hero / 手 / 微距',
      oneliner='它没有动。但它的飞轮、齿轮和声音，全都指向 3,500 转。',
      meta='音乐：120 BPM 半速工业脉冲 + 冷 pad；0–2s 无音乐；6s 抽掉；10.0–10.5 屏息；10.5s drop。原片只进 1080×608 画面带，竖屏 hero 用 P170。',
      beats=[
       ('0.0–0.5','PHOTO','3,500 RPM.','目标 · 双飞轮','P172 齿轮极近，冷调快推','飞轮啸叫 0→满速 + 金属“嗒”'),
       ('0.5–2.0','SRC','IT DIDN\'T MOVE.','它没有动。','原片 0.0–1.0 进 1080×608 画面带；不抖不假动','满速 whine + sub + ratchet'),
       ('2.0–4.0','PHOTO','ITS FLYWHEEL IS TUNED FOR 3,500 RPM.','它的飞轮，是按 3,500 转调的。','P172 齿轮/黄电机慢推 + 冷蓝轮廓光','脉冲进入；whine 渐强'),
       ('4.0–6.0','PHOTO+SRC','DUAL FLYWHEEL. / TARGET: 3,500 RPM. / 3% DIP. / ~300 MS BACK.','双飞轮 / 目标 3,500 转 / 每喂一球掉 3% / 约 300ms 拉回','4×0.5s 规格四连；角标 8 FEEDS · TEAM BENCH · 12-07','每 0.5s tick；5.5s whine 掉速→拉回'),
       ('6.0–8.0','BLACK+PHOTO','NUMBERS ARE EASY TO WRITE. MAKING THEM REPEAT IS THE HARD PART.','数字不难写。难的是，让它每次都一样。','0.5s 黑场 → P172 慢推；极简','音乐抽掉；pad + tick-tock + 心跳；7.5s riser'),
       ('8.0–10.0','PHOTO+SRC','INTAKE. FEED. / CARBON. 20106. / MECANUM. TURRET. / EXPOSED GEARS.','吸球。传送 / 碳纤维。20106 / 麦轮。转塔 / 外露齿轮','4×0.5s 结构堆叠；黄/蓝小色块闪切','脉冲加速；每拍 whine/ratchet；9.9 两帧黑闪'),
       ('10.0–10.5','BLACK','STILL.','静止。','黑场；极小 20106 居中','音乐全停；只留 whine + sub；0.5s 屏息'),
       ('10.5–12.0','PHOTO','IT\'S NOT SLOW. IT\'S JUST STILL.','它不慢。它只是还静着。','P170 竖屏全屏慢推 + 光扫；12.0 两帧白闪','DROP：sub + 全速 whine + 音乐 full'),
       ('12.0–13.0','PHOTO','BEES HAVE WINGS.','蜜蜂有翅膀。','P169 裁切：20106 + 吸球 + 飞轮；光扫','低蜂鸣叠 whine；ratchet'),
       ('13.0–14.0','PHOTO+SRC','THIS ONE HAS 3,500 RPM.','这台，有 3,500 转。','P172 → 原片 11.5–12.0 齿轮画面带','重击；whine 峰值；14.0 硬收'),
       ('14.0–16.0','SRC','EVERY GEAR HAS A REASON.','每一颗齿轮，都有理由。','原片 10.0–12.0 画面带，0.5× 慢放；颗粒/光斑','音乐收束为宽 pad；whine 渐降'),
       ('16.0–17.5','PHOTO+SRC','BUILT IN A CLASSROOM. AIMED AT THE HIVE.','在教室里造出来，朝蜂巢去。','P169 渐亮；可选 0.5s 手/背影','尾段 + 教室环境底噪回来'),
       ('17.5–18.5','BLACK','IT HASN\'T MOVED YET.','它还没上场。','黑场白字居中','几乎静音；一声 tick；18.5 短 hit'),
       ('18.5–20.0','END CARD','FOLLOW 20106. WATCH IT MOVE FOR REAL.','关注 20106，看它真正动起来。','落版：20106 / HDKWA / APEX POLLINATOR / BIOBUZZ 2026–27 / TIP THE HIVE.','尾音 + 终场 servo tick'),
      ],
      foot='完整逐拍表 / 15s 删减 / fallback → 01 §3；SRT：assets/subtitles/20106_STILL_3500_20s_zh-en.srt',
      link='01_创意提案与分镜.md', srt='assets/subtitles/20106_STILL_3500_20s_zh-en.srt'),
 dict(id='m-cut', code='M', badge='流量番外 · 0 补拍', title='F1 ON A GYM FLOOR', sub='14.0s · 9:16 · 元叙事 / before-after', best='抖音 / B站 / 视频号', pickup='0 补拍；可选 2–3 个“土法棚”镜头',
      oneliner='0 元拍摄、0 动作、0 摄影棚：把教室/工位拍成 F1 发车格；它还是没动——动的是镜头、光和声。',
      meta='音乐：120–128 BPM 工业电子/预告片；保留 0–2s 原片真实底噪；8.0s 重拍；10.5s 急停；结尾收干。口径：0 元拍摄/置景，不是“全片 0 元制作”。',
      beats=[
       ('0.0–0.5','SRC','0 BUDGET. 0 MOTION. 0 STUDIO.','0 元拍摄。0 动作。0 摄影棚。','原片 0.0–0.5 未调色，画面带；REC + 15:42/教室','原片底噪 + 相机“滴”；无音乐'),
       ('0.5–1.0','BLACK','SO WE SHOT IT LIKE AN F1 LAUNCH.','那就拍成 F1 发布片。','黑场；字砸入','clap + sub drop；whine 从 0 起'),
       ('1.0–2.0','SRC','12.43 SECONDS. IT NEVER MOVED.','12.43 秒。它一动没动。','原片 0.5–1.0 进 RAW 取景框；BEFORE','原片原声；whine 压成“墙后”闷响'),
       ('2.0–3.5','PICKUP/GRAPHIC','BLACK. LIGHT. SOUND.','压黑。给光。做声。','3×0.5s“土法棚”/图标：黑 T 恤、手电、白纸、手机录音','三记不同质感 hit；whine 爬升；3.5 重击'),
       ('3.5–5.5','PHOTO','SAME ROBOT. SAME AFTERNOON.','同一台机器人。同一个下午。','P172 齿轮 → P169 20106；冷调、光扫、慢推','鼓点进入；clap/snare；whine/ratchet 节奏化'),
       ('5.5–8.0','PHOTO+SRC','DIFFERENT EYES. / DUAL FLYWHEEL. CARBON FIBER. 20106.','换一种看法。/ 双飞轮。碳纤维。20106。','P171 → P170 → 原片齿轮 → 原片英雄；慢推/1.2×','每个 0.5s 一记 ratchet/tick；7.0 起 riser'),
       ('8.0–9.5','SRC+PHOTO','WE TURNED A CLASSROOM INTO A GRID.','把教室，拍成发车格。','DROP：齿轮微距 → P172 → 原片齿轮 → P170','8.0 重拍：sub + 全速 whine + 音乐 full'),
       ('9.5–10.5','SRC+PHOTO','STILL. 3,500 RPM.','静止。3,500 转。','P170 全屏 → 原片英雄 20106 光扫','蜂鸣/riser；10.5 硬收留 0.5s 尾音'),
       ('10.5–12.0','BLACK','IT STILL DIDN\'T MOVE. THE CAMERA, THE LIGHT AND THE SOUND DID.','它还是没动。动的是镜头、光和声。','黑场；可选 0.25s 废片闪回（需同意）；小字 NO ROBOT MOTION. SOUND DESIGNED.','音乐骤停；whine 尾音 + ratchet + 房间底噪'),
       ('12.0–13.0','END CARD','0 BUDGET F1 LAUNCH.','0 元 F1 发布片。','落版：20106 · HDKWA · BIOBUZZ 蜂忙不息；非官方/风格致敬；0 元拍摄/置景','尾音 + soft boom；whine 降速；单声 tick'),
       ('13.0–14.0','CTA','NEXT: WATCH IT ACTUALLY MOVE.','下一条，拍它真的动起来。','评论引导：最想先看哪个机构动？飞轮/吸球/转塔/底盘','tick + 尾音收；14.0 干净结束'),
      ],
      foot='完整逐拍表 / 承诺-兑现表 / 最小补拍 → 01 §5；SRT：assets/subtitles/20106_F1_ON_A_GYM_FLOOR_14s_zh-en.srt',
      link='01_创意提案与分镜.md', srt='assets/subtitles/20106_F1_ON_A_GYM_FLOOR_14s_zh-en.srt'),
 dict(id='l-cut', code='L', badge='补拍升级 · 20–45min', title='APEX POLLINATOR: LIVE', sub='15.0s · 9:16 · F1 排位赛式动作片', best='抖音 / Reels / Shorts；想要“超燃”', pickup='P0：S01 球落 / S02 飞轮 / S03 转塔 / S05 发射命中 / S06 英雄',
      oneliner='蜜蜂有翅膀。它有 3,500 转。40 颗花粉、8+8 颗花蜜，一次翻转。',
      meta='音乐：120–128 BPM hybrid trailer；5.5s drop；真机械声/球声优先；9.3s 回到人；14.8s 黑场。需要补拍；不要用原片硬凑。',
      beats=[
       ('0.0–0.7','PICKUP','HDKWA / 20106','—','S01 黄球落入白轮，慢动作，黑底','环境骤停；sub thump；球/伺服'),
       ('0.7–1.5','PICKUP','APEX / POLLINATOR','—','S06 机器人从黑暗出现；低角度/侧逆光；标题后到 0.2s','标题 hit；whine 渐入'),
       ('1.5–2.7','PICKUP','HDKWA / 20106 / INTAKE // READY','—','S07 20106 蓝牌 + S04 白轮吸球，微距快切','金属 tick；电机 + 球轻响'),
       ('2.7–3.9','PICKUP','BEES HAVE WINGS.','蜜蜂有翅膀。','S06 完整英雄镜头；低角度慢环绕；20106 入画','spin-up 渐起；build'),
       ('3.9–4.7','PICKUP','THIS ONE HAS 3,500 RPM.','这台，有 3,500 转。','S02 飞轮全速；金属高光；微距','飞轮全速；riser'),
       ('4.7–5.5','PICKUP','TURRET // LOCK','转塔锁定','S03 转塔快速转到位停住；HUD 括号/十字','舵机 + 棘轮；riser 到顶'),
       ('5.5–6.3','PICKUP','40 POLLEN. 8+8 NECTAR.','40 颗花粉。8+8 颗花蜜。','S05 发射瞬间；球离开发射口；慢动作','DROP：launch thock + whoosh + sub'),
       ('6.3–7.1','PICKUP','HIVE TIP +20','蜂巢翻转 +20','S05 球命中 CELL/HIVE；练习靶/概念演示需标注','命中闷响 + sub + 计分 blip'),
       ('7.1–8.1','PICKUP','3,500 RPM / 3% DIP / ~300 MS','8 FEEDS · TEAM BENCH · 12-07','S08 齿轮 → S02 飞轮 → S07 20106；三连 0.33s','三下金属 tick；音乐全速'),
       ('8.1–9.3','PICKUP','TIP THE HIVE.','蜂巢要翻。','S06 低角度英雄；LED 亮；20106 居中偏下','音乐 peak；低频脉冲'),
       ('9.3–10.5','PICKUP','BUILT BY STUDENTS. TESTED IN MILLISECONDS.','学生造的。用毫秒验收。','S09 手握遥控器/代码屏幕/击掌剪影','音乐收束；按键/键盘/呼吸'),
       ('10.5–12.0','PICKUP','HDKWA 20106 / BIOBUZZ 2026–27','—','S06 或 S05 最后一发/回稳/英雄慢绕；黑场渐变','尾音；机械回位'),
       ('12.0–14.8','END CARD','FOLLOW THE HIVE. SEE YOU AT THE FIELD.','关注蜂巢，下一场见。','落版：20106 / HDKWA / BIOBUZZ 2026–27 / TIP THE HIVE.','尾音 + 终场 servo tick'),
       ('14.8–15.0','BLACK','—','—','黑场','静音'),
      ],
      foot='完整逐拍表 / 补拍清单 / 安全条 → 01 §4 + 03；SRT：assets/subtitles/20106_APEX_POLLINATOR_LIVE_15s_zh-en.srt',
      link='01_创意提案与分镜.md', srt='assets/subtitles/20106_APEX_POLLINATOR_LIVE_15s_zh-en.srt'),
 dict(id='n-cut', code='N', badge='赛季叙事 · 2 个补拍', title='THE ODD ONE IN THE HIVE', sub='22.0s · 9:16 / 16:9 · BIOBUZZ 叙事', best='赛季先导 / 招新 / 现场大屏 / 家长 / 评委', pickup='必须：黄球滚动 + 手/队友；建议：微距 / 黑背景 hero / 真声',
      oneliner='蜂巢里有一只不飞的蜂：没有翅膀，只有飞轮；不靠本能，靠调参。',
      meta='音乐：108 BPM 有机电子 + 拨弦/低弦 + 轻打击；自然→机械→合流→人→品牌；12.5s drop。先补 2 个镜头，否则会变科教片。',
      beats=[
       ('0.0–1.5','PICKUP','BEES HAVE WINGS. THIS ONE HAS 3,500 RPM.','蜜蜂有翅膀。这台，有 3,500 转。','黄球滚向吸球口（补拍）→ P172 齿轮；蜂鸣变形为 whine','蜂鸣 + 球滚 + 重击'),
       ('1.5–4.5','PHOTO+SRC','IT DOESN\'T FLY. IT DOESN\'T PICK FLOWERS. IT DOESN\'T MAKE HONEY. ITS JOB: GET POLLEN TO THE HIVE.','它不飞。它不采花。它不酿蜜。它的任务：把花粉送进蜂巢。','P170 吸球白轮 → P169 20106 → P169 黄蓝球；暖调/浅景深','有机脉冲 + 拨弦 + 球声'),
       ('4.5–7.0','PHOTO','40 POLLEN. 8+8 NECTAR. ONE HIVE TIP: 20 POINTS.','40 粒花粉。8+8 滴花蜜。一次 HIVE TIP：20 分。','黄球 → 蓝球 → 20106/转塔；细线数字动画','计数 tick + 轻打击 + 拨弦'),
       ('7.0–9.5','PHOTO+SRC','30 SECONDS AUTO. 8 SECONDS TRANSITION. 2 MINUTES TELEOP.','30 秒自动。8 秒过渡。2 分钟手动。','转塔/同步带 → 飞轮 → 齿轮；时钟滴答加速（信息过载可删）','时钟 + riser；9.5 前短静音'),
       ('9.5–12.5','SRC+PHOTO','IT DOESN\'T RUN ON INSTINCT. IT RUNS ON TUNING.','它不靠本能。它靠调参。','齿轮慢放 → P172 → 同步带；可选真实调参曲线（需批准）','棘轮/伺服/whine 爬升；300ms 掉速拉回'),
       ('12.5–15.5','PHOTO+SRC','THE ODD ONE IN THE HIVE. NO WINGS. ONE FLYWHEEL. NO INSTINCT. JUST 3,500 RPM.','蜂巢里的异类。没有翅膀，只有飞轮。没有本能，只有 3,500 转。','P170 光扫 → P172 → P169；黄/蓝小色块','12.5 重拍：sub + whine + 音乐 full'),
       ('15.5–18.0','PICKUP','IT DOESN\'T GET FASTER ON ITS OWN. WE TUNED IT, AGAIN AND AGAIN. A GROUP OF STUDENTS.','它不会自己变快。是我们，一遍一遍把它调准。一群中学生。','手/队友围在机器人旁；拧螺丝/贴牌/调参屏幕；不露脸/代码','音乐转暖/低弦 + 心跳 + 环境底噪'),
       ('18.0–20.5','PHOTO','BEES HAVE WINGS. THIS ONE HAS 3,500 RPM.','蜜蜂有翅膀。这台，有 3,500 转。','P169 → P170 慢推 + 光扫','蜂鸣 + whine 合流；19.0 重击'),
       ('20.5–22.0','END CARD','COME TO THE FIELD. SEE IT FOR REAL.','来现场，看它真的。','落版：20106 · HDKWA · BIOBUZZ 蜂忙不息；小字免责声明/规则以官方手册为准','蜂鸣渐远 + 单声 tick + 暖尾音'),
      ],
      foot='完整 22s 逐拍表 / 最小补拍 / 风险 → research/concepts_independent.md §4；也可直接按 01 §6 执行。',
      link='research/concepts_independent.md', srt=''),
]

def cuts_html():
    out=[]
    for i,c in enumerate(cuts):
        hidden = '' if i==0 else ' hidden'
        beats=''.join(
            f'<div class="beat"><div class="beat-time">{esc(t)}</div><div class="beat-body"><div class="beat-top"><span class="tag tag-{esc(tag.lower().split("+")[0])}">{esc(tag)}</span><span class="beat-en">{esc(en)}</span></div><div class="beat-zh">{esc(zh)}</div><div class="beat-desc">{esc(desc)}</div><div class="beat-snd">♪ {esc(snd)}</div></div></div>'
            for (t,tag,en,zh,desc,snd) in c['beats'])
        srt_btn = f'<a class="btn small" href="{esc(c["srt"])}" download>下载中英 SRT</a>' if c['srt'] else ''
        out.append(f'''<div class="cut-panel" id="{c["id"]}" data-cut="{c["code"]}"{hidden}>
  <div class="cut-head">
    <div class="cut-code">{c["code"]}</div>
    <div class="cut-titlewrap">
      <div class="cut-badge">{esc(c["badge"])} · {esc(c["sub"])}</div>
      <h3>{esc(c["title"])}</h3>
      <p class="cut-line">{esc(c["oneliner"])}</p>
    </div>
    <div class="cut-meta"><div><span>最适合</span>{esc(c["best"])}</div><div><span>补拍</span>{esc(c["pickup"])}</div></div>
  </div>
  <div class="cut-notes">{esc(c["meta"])}</div>
  <div class="beat-grid">{beats}</div>
  <div class="cut-foot"><span>{esc(c["foot"])}</span><span class="cut-actions"><a class="btn small" href="{esc(c["link"])}">完整脚本 →</a>{srt_btn}</span></div>
</div>''')
    return '\n'.join(out)

# ---------- palette, copy, hooks, data, watchlist, shots ----------
palette = [
 ('Hive Black','#07090B','背景/黑场/落版；保留 3–5% 细节'),
 ('Carbon','#2A2D31','碳纤、阴影、次级信息'),
 ('Titanium','#C9CDD2','金属高光、HUD 细线'),
 ('Paper','#F5F2E8','主文字；比纯白更“胶片”'),
 ('Pollen','#FFD21F','唯一暖色强调；全片 ≤20% 画面'),
 ('Signal Blue','#2F6BFF','极少量冷色强调；20106 牌/LED/HUD'),
]
copy_lines = [
 ('Bees have wings. This one has 3,500 RPM.','蜜蜂有翅膀。它有 3,500 转。','主句；S/L/N 通用'),
 ('Still. 3,500 RPM.','静止。3,500 转。','S 片名句；Still = 静止 + 仍然'),
 ('It didn\'t move.','它没有动。','S 0.5–2.0s 反常识'),
 ('It hasn\'t moved yet.','它还没上场。','S 结尾；把“没动作”翻成未来'),
 ('Numbers are easy to write. Making them repeat is the hard part.','数字不难写。难的是，让它每次都一样。','S 工程段；全片人味句'),
 ('It\'s not slow. It\'s just still.','它不慢。它只是还静着。','S drop 句'),
 ('Every gear has a reason.','每一颗齿轮，都有理由。','S 收敛；可做海报'),
 ('Built in a classroom. Aimed at the hive.','在教室里造出来，朝蜂巢去。','S 人味/语境'),
 ('0 budget. 0 motion. 0 studio.','0 元拍摄。0 动作。0 摄影棚。','M 开头；口径只写拍摄/置景'),
 ('Same robot. Same afternoon. Different eyes.','同一台机器人。同一个下午。换一种看法。','M before→after'),
 ('We turned a classroom into a grid.','把教室，拍成发车格。','M drop 句'),
 ('It still didn\'t move. The camera, the light and the sound did.','它还是没动。动的是镜头、光和声。','M 诚实反转；全片最重要一句'),
 ('40 pollen. 8+8 nectar. One HIVE TIP: 20 points.','40 颗花粉，8+8 颗花蜜，一次 HIVE TIP：20 分。','L/N 规则；以官方手册为准'),
 ('Every feed costs 3%. It takes ~300 ms to get it back.','每喂一球，掉 3%；约 300 毫秒，拉回来。','数据句；8 次台架，待确认'),
 ('The odd one in the hive.','蜂巢里的异类。','N 主题；Odd is a feature'),
 ('No wings. One flywheel.','没有翅膀，只有飞轮。','N 高潮'),
 ('It doesn\'t run on instinct. It runs on tuning.','它不靠本能。它靠调参。','N 工程句'),
 ('It doesn\'t get faster on its own. We tuned it, again and again.','它不会自己变快。是我们，一遍一遍把它调准。','N 团队句'),
]
hooks = [
 ('3,500 RPM.','P172 齿轮/黄电机极近，冷调快推','飞轮啸叫拉满 + 金属“嗒”','先给数字，再给“它没动”的反常识'),
 ('0 BUDGET. 0 MOTION. 0 STUDIO.','原片 0.0–0.5 未调色 + REC 点','原片底噪 + 相机“滴”','反常识数字 + 真实素材'),
 ('SAME ROBOT.','左右分屏：原片灰地 vs P172 冷调齿轮','底噪→whine，中间“咔”','同屏对比，0.5s 就懂“两种拍法”'),
 ('12.43 SECONDS. IT NEVER MOVED.','原片 0.5–1.0 进 RAW 取景框','原片原声；低鼓','真实限制 + 悬念'),
 ('IT DIDN\'T MOVE.','P170 全屏静止；慢推','满速 whine + sub；无音乐','用“静”制造反常识'),
 ('20106.','黑场 0.25s → P172 齿轮 0.25s','三下机械 tick + sub','Apple 式克制 + 编号'),
 ('TARGET: 3,500 RPM.','黑场 + 0→3,500 计数，标 TARGET','whine 拉起 + 计数 tick','数字动画；必须标 TARGET'),
 ('BEES HAVE WINGS.','P170 吸球白轮/黄球局部','蜂鸣 → whine','自然+机械反差；N 版核心'),
]
data_rows = [
 ('3,500 RPM','队内目标值；12-07 实测 3502 @12.11V；12-10 复测 3531–3541 @12.5V；AutoPath 另有 3375','可上屏；标 TARGET / TEAM BENCH；不写“稳定 3500+”','把目标写成结果/比赛实测'),
 ('±11 RPM','仅 12-07 台架、12.11V（三点误差 +9/−2/−11）；12-10 复测 −31~−41 @12.5V','主片不用；如用必须带条件；更稳用 ±15 以内（仍需确认）','12-10 数据对不上；被追问'),
 ('3% 掉速 / ~300 ms','12-07 喂球 8 次：均值掉速 105 RPM≈3.0%（69–154）；恢复中位约 300 ms（单次可到 582/608 ms）','优先用；小字 8 FEEDS · TEAM BENCH · 12-07；写 ~300 ms / median','写成“每次 300 ms / 稳定 300 ms”'),
 ('40 POLLEN / 8+8 NECTAR / HIVE TIP 20 / 30s+8s+2min','官方 BIOBUZZ 手册/规则','可上屏；加“以官方手册为准”','规则说错；把规则说成成绩'),
 ('双飞轮/吸球/转塔/麦轮/碳纤/外露齿轮/20106','照片与原片可见','可上屏；做结构标签；写 Built and tuned by students','写“全自研/100% 自制”'),
 ('学校/奖项/赞助商/队名','公开确认：20106 / HDKWA / 北京 / 2021 新秀；其他需逐项批准','默认只上 20106 · HDKWA · BIOBUZZ；其余逐项确认','编造/误用；未授权校徽/奖项'),
 ('0 元','拍摄/置景可为 0 元；买灯/会员/付费音乐则不是','写“0 元拍摄/0 元置景”；不写“全片 0 元制作”','被拆穿；免费资源列清'),
 ('TURRET // LOCK','视觉化表达；当前未必闭环自瞄','未验证改 ALIGN / READY；不宣称 AI 自瞄','过度承诺；被同行问代码'),
 ('HIVE TIP +20','规则分数；真实 HIVE 翻转才算比赛结果','练习靶/概念演示需标注；不伪造比赛','被当真实比赛成绩/骗审核'),
]
watchlist = [
 ('Mercedes-AMG F1 2026 Season Launch — A New Era Begins','Mercedes-AMG F1','https://www.mercedesamgf1.com/news/mercedes-amg-f1-season-launch-2026-a-new-era-begins','2026 发布片的等待/揭幕/技术段；S 版直接依据'),
 ('Mercedes-AMG F1 W15 2024 launch','Mercedes-AMG F1','https://www.mercedesamgf1.com/cars/2024','车不动，为什么仍然“快”：黑场/侧逆光/声浪'),
 ('F1 “All To Drive For” campaign (60/30/15s)','Formula 1','https://corp.formula1.com/think-you-know-formula-1-campaign-to-mark-2026-formula-1-season-launches-with-damson-idris-and-the-f1-drivers/','同一素材多版本；15s 保留了哪 3 个东西'),
 ('F1 2026 Regulations hub','Formula 1','https://www.formula1.com/en/page/2026-f1-regulations','技术解释不枯燥：数字/对比/人话'),
 ('Audi Rings Reimagined II — F1 2026 idents','FutureDeluxe','https://futuredeluxe.com/work/audi-rings','一个符号 × 三种材质 × 光；3s 片头的高级感'),
 ('iPhone 15 Pro — “Titanium”','Apple','https://www.youtube.com/watch?v=rayRgPVWL_A','一个材质讲一个产品：微观→宏观→落版'),
 ('荣耀 RobotPhone × Claudio Miranda 复刻 F1 电影','Bilibili','https://www.bilibili.com/video/BV1x4gA6mEy9/','手机也能拍 F1 级光影；侧逆光/运动/镜头选择'),
 ('FTC 19705 WXYZ 2025-26 赛季全纪录 + FRC 971 “Mixtape”','Bilibili / Chief Delphi','https://www.bilibili.com/video/BV1sYbR6gEB7/','学生队叙事/强队 reveal 的完成度'),
]
shots = [
 ('S01','球落入吸球口','P0','低机位 15–25cm；120/240fps','黄球从 10cm 落下被白轮咬住；黑底/侧逆光；拍 3–5 条','0.0–0.7s 钩子；L 开头'),
 ('S02','飞轮启动/全速','P0','微距侧面 15–25cm；120/60fps','0→3,500 RPM；拍启动与稳定；固定机器人；镜头不朝发射口','L 3.9s；“3,500 RPM”'),
 ('S03','转塔锁定','P0','中近景 3/4；稳定器慢推；60fps','快转到另一侧停住；拍 2–3 条；操作手可打节奏','L 4.7s；HUD 锁定'),
 ('S05','发射 + 命中','P0','侧面 2–3m；三脚架；60/120fps','朝安全靶/软箱/HIVE；拍 5–8 发；靶后接球毯；清场','L 5.5–7.1s 高潮'),
 ('S06','低角度英雄环绕','P0','贴地 10–20cm；稳定器绕 30–45°；4K 60','强侧逆光/黑底/蓝灯；机器人静止灯亮；拍 2 遍','L 2.7s/8.1s；封面'),
 ('S09','手/屏幕/击掌','P1','手部/过肩/剪影；60fps','暖台灯+屏幕冷光；不拍正脸也可；露脸需同意','L 9.3s；“BUILT BY STUDENTS.”'),
]
platforms = [
 ('抖音 / 视频号','M 14s 或 S 15s；竖屏；前 3s 必须出钩子；强字幕；封面用 key art/对比图','“它没有动。但它的飞轮，是按 3,500 转调的。” / “0 元，把教室里的机器人拍成 F1 发布片。”'),
 ('B站','S 20s / N 22s + 幕后；16:9；标题用“给一台不会动的机器人，拍一条 F1 发布片”','简介写清赛季/事实/免责声明；把“M 的元叙事”作为正片预告/番外；评论区聊数据与幕后'),
 ('小红书','S/M + 概念海报/剧照；偏“视觉/幕后/青年工程师”','标题“把机器人拍成 F1”；配 3 张 key art/剧照/对比图；评论区投票“车 or 蜂”'),
 ('YouTube Shorts / Reels / TikTok','15s 英文版；#FTC #BIOBUZZ #RobotReveal','“It didn’t move. Its flywheel is tuned for 3,500 RPM.”；国际社区可加 Chief Delphi/队伍账号'),
]

# ---------- resource JSON ----------
res_json = json.dumps(rows, ensure_ascii=False).replace('</','<\\/')
group_counts = {g: gc.get(g,0) for g in group_order}
stats = f'{total} 条资源 · 参考片 {gc.get("参考片",0)} · 素材 {gc.get("素材",0)} · 音乐 {gc.get("音乐",0)} · 音效 {gc.get("音效",0)} · 字体 {gc.get("字体",0)} · 工具 {gc.get("工具",0)} · 官方资料 {gc.get("官方资料",0)} · 搜索入口 {gc.get("搜索入口",0)}'

# ---------- build blocks ----------
cuts_block = cuts_html()
palette_html = ''.join(f'<div class="swatch"><div class="sw" style="background:{hexv}"></div><div><b>{esc(name)}</b><code>{hexv}</code><span>{esc(use)}</span></div></div>' for name,hexv,use in palette)
copy_html = ''.join(f'<div class="copyline"><div class="copy-en">{esc(en)}</div><div class="copy-zh">{esc(zh)}</div><span>{esc(note)}</span></div>' for en,zh,note in copy_lines)
hooks_html = ''.join(f'<div class="hook"><div class="hook-num">0{i+1}</div><div class="hook-t">{esc(t)}</div><div class="hook-row"><span>画面</span>{esc(v)}</div><div class="hook-row"><span>声音</span>{esc(s)}</div><div class="hook-row"><span>为什么</span>{esc(w)}</div></div>' for i,(t,v,s,w) in enumerate(hooks))
data_html = ''.join(f'<tr><td><b>{esc(a)}</b></td><td>{esc(b)}</td><td>{esc(c)}</td><td class="warn">{esc(d)}</td></tr>' for a,b,c,d in data_rows)
watch_html = ''.join(f'<a class="watch" href="{esc(u)}" target="_blank" rel="noopener"><div class="watch-num">{i+1:02d}</div><div><div class="watch-t">{esc(t)}</div><div class="watch-s">{esc(s)}</div><div class="watch-w">{esc(w)}</div></div><div class="watch-arrow">↗</div></a>' for i,(t,s,u,w) in enumerate(watchlist))
shots_html = ''.join(f'<div class="shot"><div class="shot-top"><span class="shot-id">{esc(i)}</span><span class="tag tag-{p.lower()}">{esc(p)}</span></div><div class="shot-t">{esc(name)}</div><div class="shot-m">{esc(pos)}</div><div class="shot-d">{esc(act)}</div><div class="shot-u">用于：{esc(use)}</div></div>' for i,name,p,pos,act,use in shots)
platform_html = ''.join(f'<div class="plat"><div class="plat-t">{esc(p)}</div><div class="plat-d">{esc(d)}</div><div class="plat-c">{esc(c)}</div></div>' for p,d,c in platforms)
group_btns = ''.join(f'<button class="pill group-pill" data-group="{esc(g)}">{esc(g)} <em>{gc.get(g,0)}</em></button>' for g in group_order)
query_sets = [
 ('F1 / 汽车', ['Mercedes F1 car launch film','Mercedes W17 launch','F1 2026 regulations','F1 All To Drive For','Ferrari F80 launch film','Audi F1 ident','Cadillac F1 livery film','F1 launch film breakdown']),
 ('Apple / 科技', ['Apple product film','iPhone 15 Pro Titanium','Mac Pro film','Apple Vision Pro film','Nothing Phone launch film','product film breakdown','car commercial lighting','cinematic product video']),
 ('FTC / FRC / 机器人', ['FRC robot reveal 2026','FRC 971 reveal','FRC 254 reveal','FTC robot reveal BIOBUZZ','FTC season recap','Robot in 30 Hours BIOBUZZ','BIOBUZZ reveal','FTC 中国 队伍 宣传片']),
 ('Stock 素材', ['macro gear rotating','gears close up','servo motor','robot arm macro','carbon fiber texture','metal factory','wind tunnel smoke','dark studio light rays','honeycomb abstract','pollen particles','race car night','pit crew']),
 ('音乐 / 音效', ['hybrid trailer','cinematic electronic','tech pulse','industrial tension','minimal technology','sport trailer','servo','motor whir','flywheel','gear ratchet','metal impact','ball bounce','riser','sub drop','whoosh','camera shutter']),
]
queries_html = ''.join(f'<div class="qset"><div class="qset-t">{esc(t)}</div><div class="qchips">{"".join(f"<span class=\"qchip\">{esc(q)}</span>" for q in qs)}</div></div>' for t,qs in query_sets)

html_doc = r'''<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>APEX POLLINATOR · 20106 创意手册与海量资源库</title>
<style>
:root{
  --bg:#07090b; --panel:#0d1114; --panel2:#12171b; --ink:#f3f0e6; --muted:#9aa4aa; --dim:#6d777d;
  --line:rgba(255,255,255,.11); --line2:rgba(255,255,255,.18);
  --pollen:#ffd21f; --blue:#4b86ff; --red:#ff5a45; --green:#7de08a;
  --display:"Bahnschrift","Arial Narrow","Noto Sans SC","Microsoft YaHei",sans-serif;
  --body:"Noto Sans SC","Microsoft YaHei","PingFang SC",system-ui,sans-serif;
  --mono:"Cascadia Mono","Consolas","JetBrains Mono",monospace;
  --max:1280px;
}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;background:var(--bg);color:var(--ink);font-family:var(--body);font-size:16px;line-height:1.65;-webkit-font-smoothing:antialiased}
a{color:inherit}
::selection{background:var(--pollen);color:#111}
img{max-width:100%;display:block}
code{font-family:var(--mono);font-size:.86em;color:var(--pollen)}
/* nav */
.topbar{position:sticky;top:0;z-index:50;background:rgba(7,9,11,.86);backdrop-filter:blur(14px);border-bottom:1px solid var(--line)}
.topbar-in{max-width:var(--max);margin:0 auto;padding:12px 24px;display:flex;align-items:center;gap:24px}
.brand{font-family:var(--mono);font-size:13px;letter-spacing:.08em;text-decoration:none;white-space:nowrap;color:var(--ink)}
.brand b{color:var(--pollen)}
.navlinks{margin-left:auto;display:flex;gap:18px;font-size:13px;overflow-x:auto;scrollbar-width:none}
.navlinks::-webkit-scrollbar{display:none}
.navlinks a{text-decoration:none;color:var(--muted);white-space:nowrap;padding:4px 0;border-bottom:1px solid transparent}
.navlinks a:hover{color:var(--ink);border-bottom-color:var(--pollen)}
/* generic */
.wrap{max-width:var(--max);margin:0 auto;padding:0 24px}
section{padding:86px 0;border-bottom:1px solid var(--line);scroll-margin-top:58px}
.eyebrow{font-family:var(--mono);font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:var(--pollen);display:flex;align-items:center;gap:10px}
.eyebrow .dot{width:8px;height:8px;border-radius:50%;background:var(--pollen);box-shadow:0 0 16px var(--pollen)}
.eyebrow.gray{color:var(--muted)} .eyebrow.blue{color:var(--blue)}
h2.sec{font-family:var(--display);font-weight:700;font-stretch:condensed;font-size:clamp(34px,4.4vw,62px);line-height:.98;letter-spacing:-.01em;margin:14px 0 16px;text-transform:uppercase}
h2.sec em{font-style:normal;color:var(--pollen)}
.sec-intro{max-width:820px;color:#c9cdc9;font-size:17px;margin:0 0 34px}
.small{font-size:12px;color:var(--muted)}
.mono{font-family:var(--mono)}
.btn{display:inline-flex;align-items:center;gap:8px;padding:11px 18px;border:1px solid var(--line2);border-radius:999px;text-decoration:none;font-size:14px;color:var(--ink);background:rgba(255,255,255,.03);transition:.2s;cursor:pointer;font-family:var(--body)}
.btn:hover{border-color:var(--pollen);color:var(--pollen);transform:translateY(-1px)}
.btn.primary{background:var(--pollen);color:#0a0b0c;border-color:var(--pollen);font-weight:700}
.btn.primary:hover{background:#fff;color:#111;border-color:#fff}
.btn.small{padding:7px 12px;font-size:12px}
.chip{display:inline-flex;align-items:center;gap:4px;border:1px solid var(--line);border-radius:999px;padding:3px 9px;font-size:11px;font-family:var(--mono);color:var(--muted);white-space:nowrap}
.chip.pollen{color:var(--pollen);border-color:rgba(255,210,31,.35)}
/* hero */
.hero{position:relative;padding:58px 0 70px;overflow:hidden;border-bottom:1px solid var(--line);min-height:86vh;display:flex;align-items:center}
.hero::before{content:"";position:absolute;inset:0;background:
  radial-gradient(900px 520px at 78% 35%,rgba(47,107,255,.20),transparent 62%),
  radial-gradient(700px 480px at 12% 82%,rgba(255,210,31,.10),transparent 60%),
  linear-gradient(rgba(255,255,255,.025) 1px,transparent 1px),
  linear-gradient(90deg,rgba(255,255,255,.025) 1px,transparent 1px);
  background-size:auto,auto,72px 72px,72px 72px;pointer-events:none}
.hero::after{content:"";position:absolute;left:0;top:0;bottom:0;width:38%;background:linear-gradient(90deg,var(--bg) 20%,transparent);pointer-events:none}
.hero-in{position:relative;z-index:2;display:grid;grid-template-columns:minmax(0,1.08fr) minmax(300px,.72fr);gap:48px;align-items:center;width:100%}
.hero h1{font-family:var(--display);font-weight:700;font-stretch:condensed;font-size:clamp(64px,9vw,132px);line-height:.84;letter-spacing:-.015em;margin:18px 0 14px;text-transform:uppercase}
.hero h1 span{color:var(--pollen)}
.tagline{font-family:var(--mono);font-size:clamp(17px,2vw,23px);letter-spacing:.01em;margin:6px 0 2px;color:#fff}
.tagline em{font-style:normal;color:var(--pollen)}
.cnline{font-size:19px;color:#d7d9d2;margin:2px 0 22px;letter-spacing:.04em}
.lede{color:#b9c0bd;max-width:620px;font-size:16px;margin:0 0 26px}
.cta-row{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:22px}
.hero-chips{display:flex;gap:8px;flex-wrap:wrap}
.poster-wrap{position:relative}
.poster-wrap img{border-radius:18px;border:1px solid rgba(255,255,255,.16);box-shadow:0 30px 80px rgba(0,0,0,.65),0 0 0 1px rgba(255,210,31,.12),0 0 80px rgba(47,107,255,.12);width:100%;max-width:420px;margin-left:auto}
.poster-label{font-family:var(--mono);font-size:10px;letter-spacing:.08em;color:var(--dim);text-align:right;margin-top:10px}
/* verdict */
.cards4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}
.vcard{display:flex;flex-direction:column;gap:10px;background:linear-gradient(180deg,rgba(255,255,255,.04),rgba(255,255,255,.015));border:1px solid var(--line);border-radius:16px;padding:18px 18px 16px;text-decoration:none;transition:.25s;position:relative;overflow:hidden}
.vcard:hover{border-color:rgba(255,210,31,.5);transform:translateY(-3px)}
.vcard.primary{border-color:rgba(255,210,31,.55);background:linear-gradient(180deg,rgba(255,210,31,.10),rgba(255,255,255,.02))}
.vcard .v-top{display:flex;justify-content:space-between;align-items:center;gap:8px}
.vcode{font-family:var(--display);font-size:34px;font-weight:700;line-height:1;color:var(--pollen)}
.vbadge{font-family:var(--mono);font-size:9.5px;letter-spacing:.04em;color:var(--muted);border:1px solid var(--line);border-radius:999px;padding:4px 8px;text-align:right}
.vcard h3{font-family:var(--display);font-size:23px;line-height:1.05;margin:2px 0 0;font-weight:700;letter-spacing:.01em}
.vmeta{font-family:var(--mono);font-size:11px;color:var(--muted);letter-spacing:.04em}
.vcard p{font-size:13px;color:#c3c9c5;margin:0;flex:1}
.vcard .vfoot{font-size:11px;color:var(--dim);border-top:1px solid var(--line);padding-top:9px}
.verdict-call{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:18px}
.call{background:rgba(255,255,255,.025);border:1px solid var(--line);border-radius:14px;padding:16px 18px}
.call b{color:var(--pollen)}
.kicker{font-family:var(--mono);font-size:11px;letter-spacing:.12em;color:var(--muted);text-transform:uppercase;margin-bottom:6px}
/* reality */
.reality-grid{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,.95fr);gap:28px;align-items:start}
.video-card{border:1px solid var(--line);border-radius:16px;overflow:hidden;background:#000}
.video-card video{width:100%;display:block;aspect-ratio:16/9;background:#000}
.video-cap{padding:12px 16px;font-size:12px;color:var(--muted);display:flex;gap:10px;flex-wrap:wrap;align-items:center;border-top:1px solid var(--line)}
.facts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.fact{border:1px solid var(--line);border-radius:10px;padding:10px 12px;background:rgba(255,255,255,.02)}
.fact span{display:block;font-family:var(--mono);font-size:10px;letter-spacing:.08em;color:var(--dim);text-transform:uppercase}
.fact b{font-family:var(--display);font-size:21px;font-weight:700;letter-spacing:.01em}
.fact small{display:block;font-size:11px;color:var(--muted);line-height:1.4}
.big-img{border:1px solid var(--line);border-radius:16px;overflow:hidden;margin-top:24px;position:relative;background:#000}
.big-img img{width:100%;height:auto}
.big-cap{padding:10px 14px;font-family:var(--mono);font-size:11px;color:var(--muted);border-top:1px solid var(--line);display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap}
.two-col{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-top:24px}
.note{border:1px solid var(--line);border-radius:14px;padding:16px 18px;background:rgba(255,255,255,.02);font-size:13.5px;color:#c3c9c5}
.note b{color:var(--ink)}
.note.gold{border-color:rgba(255,210,31,.35);background:rgba(255,210,31,.055)}
.note.blue{border-color:rgba(75,134,255,.35);background:rgba(75,134,255,.06)}
.band-demo{display:flex;gap:18px;align-items:center;margin:12px 0 0;flex-wrap:wrap}
.phone{width:126px;height:224px;border:2px solid rgba(255,255,255,.25);border-radius:14px;position:relative;overflow:hidden;background:#0c0f12;flex:none}
.phone .band{position:absolute;left:0;right:0;top:58px;height:66px;background:linear-gradient(135deg,#2b3338,#11161a);border-top:1px solid var(--pollen);border-bottom:1px solid var(--pollen);display:flex;align-items:center;justify-content:center;font-family:var(--mono);font-size:7px;color:var(--pollen);letter-spacing:.08em}
.phone .top-t{position:absolute;left:8px;top:16px;font-family:var(--mono);font-size:6px;color:#b9c0bd}
.phone .bot-t{position:absolute;left:8px;bottom:18px;font-family:var(--display);font-size:13px;font-weight:700;color:var(--pollen);line-height:.9}
.phone .bot-t small{display:block;font-family:var(--mono);font-size:5px;color:#9aa4aa;font-weight:400;letter-spacing:.04em}
.band-key{font-size:12.5px;color:var(--muted);line-height:1.8}
.band-key b{color:var(--ink)}
/* system */
.sys-grid{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-top:26px}
.panel{border:1px solid var(--line);border-radius:16px;padding:20px 20px;background:rgba(255,255,255,.02)}
.panel h4{font-family:var(--mono);font-size:11px;letter-spacing:.12em;color:var(--pollen);text-transform:uppercase;margin:0 0 12px;font-weight:400}
.panel h3{font-family:var(--display);font-size:27px;line-height:1;margin:0 0 8px;font-weight:700}
.panel p{font-size:13.5px;color:#bdc4c0;margin:0}
.swatches{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.swatch{display:flex;gap:10px;align-items:flex-start;border:1px solid var(--line);border-radius:12px;padding:10px;background:rgba(0,0,0,.2)}
.swatch .sw{width:38px;height:38px;border-radius:8px;flex:none;border:1px solid rgba(255,255,255,.2)}
.swatch b{display:block;font-family:var(--mono);font-size:11px;letter-spacing:.03em}
.swatch code{display:block;font-size:10px;color:var(--muted)}
.swatch span{display:block;font-size:10.5px;color:var(--dim);line-height:1.35;margin-top:3px}
.type-spec{display:flex;flex-direction:column;gap:12px}
.type-row{display:flex;align-items:baseline;gap:14px;border-bottom:1px solid var(--line);padding-bottom:10px;flex-wrap:wrap}
.type-row .t1{font-family:var(--display);font-weight:700;font-size:38px;line-height:.9;letter-spacing:.01em}
.type-row .t2{font-family:var(--mono);font-size:13px;color:var(--muted);letter-spacing:.08em}
.type-row .t3{font-family:var(--body);font-size:16px;color:#c9cfca}
.steal{width:100%;border-collapse:collapse;font-size:12.5px;margin-top:10px}
.steal th,.steal td{border-bottom:1px solid var(--line);padding:9px 8px;text-align:left;vertical-align:top}
.steal th{font-family:var(--mono);font-size:10px;letter-spacing:.08em;color:var(--dim);text-transform:uppercase}
.steal td:first-child{color:var(--pollen);font-family:var(--mono);font-size:11px;white-space:nowrap}
.do-dont{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:12px}
.do-dont ul{margin:0;padding-left:18px;font-size:12.5px;color:#c3c9c5;line-height:1.7}
.do-dont li::marker{color:var(--pollen)}
.do-dont .bad li::marker{color:var(--red)}
/* beats */
.tabs{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 18px}
.tab{border:1px solid var(--line);background:rgba(255,255,255,.02);color:var(--muted);border-radius:999px;padding:9px 15px;font-family:var(--mono);font-size:12px;letter-spacing:.04em;cursor:pointer}
.tab:hover{color:var(--ink);border-color:var(--line2)}
.tab.active{background:var(--pollen);color:#0b0c0d;border-color:var(--pollen);font-weight:700}
.cut-panel{margin-top:4px}
.cut-head{display:flex;gap:18px;align-items:flex-start;border:1px solid var(--line);border-radius:16px;padding:20px;background:linear-gradient(180deg,rgba(255,255,255,.04),rgba(255,255,255,.01));position:relative;overflow:hidden}
.cut-code{font-family:var(--display);font-size:74px;line-height:.8;font-weight:700;color:var(--pollen);flex:none}
.cut-titlewrap{flex:1;min-width:0}
.cut-badge{font-family:var(--mono);font-size:10px;letter-spacing:.06em;color:var(--muted);margin-bottom:4px}
.cut-head h3{font-family:var(--display);font-size:clamp(28px,3.4vw,48px);line-height:.95;margin:0 0 6px;font-weight:700}
.cut-line{font-size:14px;color:#c9cfca;margin:0}
.cut-meta{width:230px;flex:none;font-size:11.5px;color:var(--muted);display:flex;flex-direction:column;gap:8px}
.cut-meta span{display:block;font-family:var(--mono);font-size:9px;letter-spacing:.1em;color:var(--dim);text-transform:uppercase}
.cut-notes{font-family:var(--mono);font-size:11.5px;color:#aeb7b3;border-left:2px solid var(--pollen);padding:8px 12px;margin:12px 0 14px;background:rgba(255,255,255,.02);white-space:pre-wrap}
.beat-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.beat{display:flex;gap:10px;border:1px solid var(--line);border-radius:12px;padding:10px 12px;background:rgba(255,255,255,.018);min-height:88px}
.beat-time{font-family:var(--mono);font-size:10px;color:var(--pollen);flex:none;width:62px;padding-top:2px}
.beat-body{min-width:0}
.beat-top{display:flex;gap:7px;align-items:center;flex-wrap:wrap;margin-bottom:3px}
.tag{font-family:var(--mono);font-size:8.5px;letter-spacing:.06em;padding:2px 6px;border-radius:4px;border:1px solid var(--line);color:var(--muted);text-transform:uppercase}
.tag-photo{color:var(--blue);border-color:rgba(75,134,255,.4)}
.tag-src{color:var(--green);border-color:rgba(125,224,138,.35)}
.tag-pickup{color:var(--pollen);border-color:rgba(255,210,31,.4)}
.tag-black,.tag-end{color:#d0d4d6;border-color:var(--line2)}
.tag-pickup\\/graphic{color:var(--pollen)}
.beat-en{font-family:var(--display);font-size:15px;font-weight:700;letter-spacing:.01em;line-height:1.15}
.beat-zh{font-size:12.5px;color:#d9d6cb;margin:1px 0 3px}
.beat-desc{font-size:11.5px;color:var(--muted)}
.beat-snd{font-family:var(--mono);font-size:10px;color:var(--dim);margin-top:3px}
.cut-foot{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-top:14px;font-size:11px;color:var(--dim);border-top:1px solid var(--line);padding-top:12px}
.cut-actions{display:flex;gap:8px;flex-wrap:wrap}
/* copy/hook */
.copy-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.copyline{border:1px solid var(--line);border-radius:11px;padding:11px 13px;background:rgba(255,255,255,.018)}
.copy-en{font-family:var(--display);font-size:19px;font-weight:700;line-height:1.08}
.copy-zh{font-size:13px;color:#d9d6cb;margin:3px 0 5px}
.copyline span{font-size:10.5px;color:var(--dim);font-family:var(--mono)}
.hook-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:9px}
.hook{border:1px solid var(--line);border-radius:12px;padding:13px;background:rgba(255,255,255,.018)}
.hook-num{font-family:var(--mono);font-size:10px;color:var(--pollen)}
.hook-t{font-family:var(--display);font-size:18px;font-weight:700;line-height:1.08;margin:3px 0 7px}
.hook-row{font-size:10.5px;color:var(--muted);line-height:1.5}
.hook-row span{font-family:var(--mono);font-size:8.5px;color:var(--dim);display:block;letter-spacing:.08em;text-transform:uppercase}
/* data */
.datatable{width:100%;border-collapse:collapse;font-size:12.5px;margin-top:8px}
.datatable th,.datatable td{border-bottom:1px solid var(--line);padding:11px 9px;text-align:left;vertical-align:top}
.datatable th{font-family:var(--mono);font-size:10px;letter-spacing:.08em;color:var(--dim);text-transform:uppercase}
.datatable td:first-child{width:150px;color:var(--ink)}
.datatable .warn{color:#ffb3a8}
.fallback{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:16px}
/* shoot */
.shots{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.shot{border:1px solid var(--line);border-radius:14px;padding:14px;background:rgba(255,255,255,.02);display:flex;flex-direction:column;gap:5px}
.shot-top{display:flex;justify-content:space-between;align-items:center}
.shot-id{font-family:var(--mono);font-size:11px;color:var(--pollen)}
.shot-t{font-family:var(--display);font-size:22px;font-weight:700;line-height:1.05}
.shot-m{font-family:var(--mono);font-size:10px;color:var(--muted)}
.shot-d{font-size:12px;color:#c3c9c5;line-height:1.55;flex:1}
.shot-u{font-size:10.5px;color:var(--dim);border-top:1px solid var(--line);padding-top:7px}
/* resources */
.res-head{display:flex;align-items:flex-end;justify-content:space-between;gap:20px;flex-wrap:wrap}
.stats{font-family:var(--mono);font-size:11px;color:var(--muted);line-height:1.8;max-width:760px}
.controls{display:flex;flex-direction:column;gap:10px;margin:18px 0 12px}
.searchrow{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
.search{flex:1;min-width:240px;background:#0b0f12;border:1px solid var(--line2);border-radius:10px;color:var(--ink);padding:11px 13px;font-family:var(--body);font-size:14px;outline:none}
.search:focus{border-color:var(--pollen);box-shadow:0 0 0 3px rgba(255,210,31,.12)}
.pills{display:flex;gap:6px;flex-wrap:wrap}
.pill{border:1px solid var(--line);background:transparent;color:var(--muted);border-radius:999px;padding:6px 11px;font-family:var(--mono);font-size:10.5px;letter-spacing:.03em;cursor:pointer}
.pill em{font-style:normal;color:var(--dim);margin-left:3px;font-size:9px}
.pill:hover{color:var(--ink);border-color:var(--line2)}
.pill.active{background:var(--pollen);color:#0b0c0d;border-color:var(--pollen);font-weight:700}
.pill.active em{color:#5a4a00}
.res-count{font-family:var(--mono);font-size:11px;color:var(--muted);margin:2px 0 8px}
.tablewrap{border:1px solid var(--line);border-radius:14px;overflow:auto;max-height:78vh;background:rgba(255,255,255,.015)}
.rtable{width:100%;border-collapse:collapse;min-width:1040px}
.rtable thead th{position:sticky;top:0;z-index:3;background:#0d1216;border-bottom:1px solid var(--line2);padding:11px 10px;text-align:left;font-family:var(--mono);font-size:9.5px;letter-spacing:.09em;color:var(--dim);text-transform:uppercase}
.rtable td{border-bottom:1px solid rgba(255,255,255,.07);padding:10px 10px;vertical-align:top;font-size:11.5px;line-height:1.55}
.rtable tr:hover td{background:rgba(255,255,255,.025)}
.rp{width:30px;font-family:var(--mono);font-weight:700;font-size:11px}
.rp.S{color:var(--pollen)} .rp.A{color:var(--blue)} .rp.B{color:var(--dim)}
.rt{font-family:var(--display);font-size:15px;font-weight:700;line-height:1.12;letter-spacing:.01em}
.rs{font-family:var(--mono);font-size:9.5px;color:var(--dim);margin-top:3px;letter-spacing:.02em}
.rcat{font-family:var(--mono);font-size:9px;color:var(--muted);border:1px solid var(--line);border-radius:5px;padding:3px 6px;display:inline-block;white-space:normal;max-width:150px}
.rw{color:#c9cfca}
.rb{font-size:10.5px;color:var(--dim);margin-top:4px}
.rb b{color:var(--muted);font-weight:400}
.rrights{color:#b9c0bd;font-size:10.5px;max-width:185px;display:block}
.rlink{font-family:var(--mono);font-size:10px;color:var(--pollen);text-decoration:none;white-space:nowrap}
.rlink:hover{text-decoration:underline}
.empty{padding:30px;text-align:center;color:var(--muted);font-family:var(--mono);font-size:12px}
.quick{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:9px;margin:6px 0 22px}
.watch{display:flex;gap:12px;border:1px solid var(--line);border-radius:12px;padding:12px 13px;text-decoration:none;background:rgba(255,255,255,.018);transition:.2s}
.watch:hover{border-color:rgba(255,210,31,.45);background:rgba(255,210,31,.04)}
.watch-num{font-family:var(--display);font-size:27px;line-height:1;color:var(--pollen);font-weight:700;flex:none}
.watch-t{font-family:var(--display);font-size:15px;font-weight:700;line-height:1.12}
.watch-s{font-family:var(--mono);font-size:9px;color:var(--dim);margin:2px 0 4px}
.watch-w{font-size:11px;color:var(--muted);line-height:1.45}
.watch-arrow{margin-left:auto;color:var(--dim);flex:none}
details{border:1px solid var(--line);border-radius:12px;padding:12px 14px;margin-top:12px;background:rgba(255,255,255,.018)}
details summary{cursor:pointer;font-family:var(--mono);font-size:11px;color:var(--muted);letter-spacing:.04em}
details[open] summary{margin-bottom:12px;color:var(--pollen)}
.qset{margin-bottom:12px}
.qset-t{font-family:var(--mono);font-size:10px;color:var(--pollen);letter-spacing:.08em;margin-bottom:6px;text-transform:uppercase}
.qchips{display:flex;flex-wrap:wrap;gap:5px}
.qchip{font-family:var(--mono);font-size:10px;color:#c3c9c5;border:1px solid var(--line);border-radius:6px;padding:4px 7px;background:rgba(0,0,0,.2)}
/* publish */
.plats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.plat{border:1px solid var(--line);border-radius:14px;padding:15px;background:rgba(255,255,255,.02)}
.plat-t{font-family:var(--display);font-size:23px;font-weight:700;margin-bottom:4px}
.plat-d{font-size:12px;color:#c3c9c5;line-height:1.55}
.plat-c{font-size:11px;color:var(--dim);margin-top:8px;border-top:1px solid var(--line);padding-top:8px}
.checklist{display:grid;grid-template-columns:1fr 1fr;gap:6px 22px;margin-top:12px}
.checklist div{font-size:12px;color:#c3c9c5;line-height:1.6}
.checklist div::before{content:"☐ ";color:var(--pollen);font-family:var(--mono)}
/* footer */
footer{padding:42px 0 60px;color:var(--muted);font-size:12px}
.files{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:16px 0 22px}
.file{display:flex;flex-direction:column;gap:2px;border:1px solid var(--line);border-radius:10px;padding:10px 12px;text-decoration:none}
.file:hover{border-color:var(--pollen)}
.file b{font-size:12px;color:var(--ink)} .file span{font-family:var(--mono);font-size:9px;color:var(--dim)}
.foot-note{font-family:var(--mono);font-size:10px;line-height:1.9;color:var(--dim);border-top:1px solid var(--line);padding-top:16px;margin-top:16px}
/* responsive */
@media(max-width:1050px){
 .hero-in{grid-template-columns:1fr;gap:34px}
 .poster-wrap img{margin:0 auto;max-width:340px}
 .hero::after{display:none}
 .cards4{grid-template-columns:repeat(2,1fr)}
 .reality-grid{grid-template-columns:1fr}
 .sys-grid{grid-template-columns:1fr}
 .hook-grid{grid-template-columns:repeat(2,1fr)}
 .quick{grid-template-columns:repeat(2,1fr)}
 .shots{grid-template-columns:repeat(2,1fr)}
 .files{grid-template-columns:repeat(2,1fr)}
}
@media(max-width:720px){
 section{padding:58px 0}
 .wrap{padding:0 16px}
 .topbar-in{padding:10px 16px;gap:12px}
 .navlinks{gap:12px;font-size:12px}
 .cards4{grid-template-columns:1fr}
 .verdict-call,.two-col,.fallback,.plats,.do-dont{grid-template-columns:1fr}
 .beat-grid,.copy-grid{grid-template-columns:1fr}
 .hook-grid{grid-template-columns:1fr 1fr}
 .quick,.shots,.files{grid-template-columns:1fr}
 .cut-head{flex-wrap:wrap}
 .cut-code{font-size:54px}
 .cut-meta{width:100%}
 .swatches{grid-template-columns:1fr 1fr}
 .hero h1{font-size:62px}
 .facts{grid-template-columns:1fr 1fr}
}
@media print{
 .topbar,.hero::before,.hero::after,.controls,.tablewrap,.video-card{display:none!important}
 body{background:#fff;color:#111}
 section{padding:20px 0;border-color:#ccc}
 .panel,.note,.vcard,.beat,.hook,.copyline,.shot,.plat,.watch{border-color:#ccc;background:#fff;color:#111}
 .muted,.sec-intro,.lede,.beat-desc,.beat-snd,.hook-row,.vcard p,.plat-d,.plat-c{color:#333}
}
</style>
</head>
<body>
<nav class="topbar"><div class="topbar-in">
  <a class="brand" href="#top"><b>20106</b> / APEX POLLINATOR</a>
  <div class="navlinks">
    <a href="#verdict">判断</a><a href="#reality">素材</a><a href="#cuts">四条剪法</a><a href="#system">视觉/文案</a><a href="#data">数据口径</a><a href="#shoot">明日补拍</a><a href="#resources">资源库 213</a><a href="#publish">发布</a>
  </div>
</div></nav>

<header class="hero" id="top"><div class="wrap hero-in">
  <div>
    <div class="eyebrow"><span class="dot"></span> 20106 / HDKWA · BIOBUZZ 2026–27 · 队伍自制概念片</div>
    <h1>APEX<br><span>POLLINATOR</span></h1>
    <p class="tagline">Bees have wings. <em>This one has 3,500 RPM.</em></p>
    <p class="cnline">蜜蜂有翅膀。它有 3,500 转。</p>
    <p class="lede">把 FTC 机器人拍成“蜂巢里的 F1”：F1 发布片的黑场与精密，Apple 产品片的克制与留白，BIOBUZZ 独有的蜂巢叙事。四条剪法，从 0 补拍到 15s 超燃动作，明天就能开工。</p>
    <div class="cta-row"><a class="btn primary" href="#cuts">看四条剪法 ↓</a><a class="btn" href="#resources">打开 213 条资源库 ↗</a><a class="btn" href="01_创意提案与分镜.md">完整提案 Markdown</a></div>
    <div class="hero-chips"><span class="chip pollen">S · 20s 静态产品片 · 0 补拍</span><span class="chip">M · 14s 流量元叙事 · 0 补拍</span><span class="chip">L · 15s 补拍动作版</span><span class="chip">N · 22s 赛季叙事</span></div>
  </div>
  <div class="poster-wrap">
    <img src="assets/keyart_9x16.jpg" alt="APEX POLLINATOR 概念海报：20106 机器人从黑暗中显现，APEX POLLINATOR / Still. 3,500 RPM.">
    <div class="poster-label">CONCEPT KEY ART · 用现有照片制作 · 仅方向示意</div>
  </div>
</div></header>

<section id="verdict"><div class="wrap">
  <div class="eyebrow"><span class="dot"></span> 01 / 先看结论</div>
  <h2 class="sec">四条剪法，<em>明天选一条</em></h2>
  <p class="sec-intro">你手里的原片只有 12.43 秒、没有动作、没有可用现场声。但它刚好适合 F1 发布片里的“展车”语法：<b>车本来就不动；动的是镜头、光、声、字。</b>下面四条剪法共用一套素材/视觉/声音，按时间与目标选。</p>
  <div class="cards4">
    <a class="vcard primary" href="#s-cut"><div class="v-top"><div class="vcode">S</div><div class="vbadge">主推 · 0 补拍</div></div><h3>STILL.<br>3,500 RPM.</h3><div class="vmeta">20.0s · 9:16 · 可删 15s</div><p>它没有动。但它的飞轮、齿轮和声音，全都指向 3,500 转。F1 发布片的静态展车 × Apple 的克制。</p><div class="vfoot">最适合：B站 / 视频号 / 官网 / 评委 / 赞助商</div></a>
    <a class="vcard" href="#m-cut"><div class="v-top"><div class="vcode">M</div><div class="vbadge">流量番外 · 0 补拍</div></div><h3>F1 ON A<br>GYM FLOOR</h3><div class="vmeta">14.0s · 9:16</div><p>0 元拍摄、0 动作、0 摄影棚：把教室/工位拍成 F1 发车格。它还是没动——动的是镜头、光和声。</p><div class="vfoot">最适合：抖音 / B站 / 视频号；强钩子 / 评论</div></a>
    <a class="vcard" href="#l-cut"><div class="v-top"><div class="vcode">L</div><div class="vbadge">补拍升级 · 20–45min</div></div><h3>APEX POLLINATOR:<br>LIVE</h3><div class="vmeta">15.0s · 9:16</div><p>蜜蜂有翅膀。它有 3,500 转。球落、飞轮、转塔、发射、命中：真正的超燃动作版。</p><div class="vfoot">最适合：抖音 / Reels / Shorts；能补拍</div></a>
    <a class="vcard" href="#n-cut"><div class="v-top"><div class="vcode">N</div><div class="vbadge">赛季叙事 · 2 个补拍</div></div><h3>THE ODD ONE<br>IN THE HIVE</h3><div class="vmeta">22.0s · 9:16 / 16:9</div><p>蜂巢里有一只不飞的蜂：没有翅膀，只有飞轮；不靠本能，靠调参。最有 BIOBUZZ 辨识度。</p><div class="vfoot">最适合：赛季先导 / 招新 / 现场 / 家长</div></a>
  </div>
  <div class="verdict-call">
    <div class="call"><div class="kicker">如果只做一条</div><b>要高级/稳 → S</b>（20s 或 15s 删减）；<b>要流量 → M</b>（14s）；<b>能补拍/要超燃 → L</b>（15s）。<br><span class="small">没有“必须全做”；先发一条，再迭代。</span></div>
    <div class="call"><div class="kicker">最优组合（时间允许）</div><b>M（明天先发引流）→ S（48 小时内正片）→ L（补拍升级）→ N（赛季片）</b>。<br><span class="small">M 的“土法棚”/真声/手/球可全部复用到 S/L/N。</span></div>
  </div>
</div></section>

<section id="reality"><div class="wrap">
  <div class="eyebrow"><span class="dot"></span> 02 / 素材体检</div>
  <h2 class="sec">你不是没素材，<em>你有一台停在发布台上的展车</em></h2>
  <p class="sec-intro">先承认限制，再把它变成风格：原片是 12.43s、960×540、一条手持环绕、机器人静止、没有可用现场声；竖屏硬裁只有约 304×540。照片（1706×1279 / 1279×1706）是高清替身。真正要补的不是“动作”，而是<b>声音、光、微距、数字、节奏、人的一秒</b>。</p>
  <div class="reality-grid">
    <div>
      <div class="video-card">
        <video controls preload="metadata" poster="analysis/key_01.jpg"><source src="media/robot-demo-12s.mp4" type="video/mp4">你的浏览器不支持视频播放。</video>
        <div class="video-cap"><span class="chip">原片 12.43s</span><span class="chip">960×540 / 30fps / HEVC</span><span class="chip">手持环绕 · 无剪辑点</span><span class="chip">音频：不可用，需重做</span></div>
      </div>
      <div class="two-col" style="margin-top:12px">
        <div class="note gold"><b>它有什么</b><br>0–2.5s 完整构图；10–12.4s 外露齿轮组；20106 蓝牌；双飞轮/转塔/吸球轮/碳纤；黄顶电机；真实工位质感。</div>
        <div class="note"><b>它缺什么</b><br>机器人动作；发射/命中；人物；干净黑背景；可用现场声；高分辨率竖屏画面；可控灯光。</div>
      </div>
    </div>
    <div>
      <div class="facts">
        <div class="fact"><span>时长</span><b>12.43s</b><small>一条连续镜头</small></div>
        <div class="fact"><span>画幅</span><b>960×540</b><small>16:9；9:16 硬裁 304×540</small></div>
        <div class="fact"><span>帧率</span><b>30fps</b><small>HEVC / ~1.45 Mbps</small></div>
        <div class="fact"><span>声音</span><b>不可用</b><small>底噪 + 4.0s 一次碰撞；无清晰机械声</small></div>
      </div>
      <div class="note blue" style="margin-top:12px"><b>为什么“静止”能成立</b><br>F1 新车发布：车停着，镜头慢推、侧逆光、声浪、数字；Apple：产品在画面中心，一镜一事、短句、留白。你不需要“机器人跑起来”才能高级；你需要的是<b>声音、光、微距、节奏</b>。<br><span class="small">S 版 0 补拍 7.5–8/10；补真声/黑背景 hero/手可到 9.5/10。L 版才需要动作。</span></div>
      <div class="big-img" style="margin-top:14px"><img loading="lazy" src="assets/before_after.jpg" alt="Before/after：同一台机器人原片与冷调压黑、加光、加字后的对比"><div class="big-cap"><span>同一台机器人：左 RAW，右 30 分钟调色+光+字（概念示意）</span><span>0 BUDGET · 0 MOTION · 0 STUDIO</span></div></div>
    </div>
  </div>
  <div class="note gold" style="margin-top:18px">
    <b>竖屏不要硬裁原片（画质分水岭）</b>
    <div class="band-demo">
      <div class="phone"><div class="top-t">HDKWA / 20106</div><div class="band">16:9 画面带 · 1080×608</div><div class="bot-t">3,500 RPM.<small>STILL. / 20106</small></div></div>
      <div class="band-key"><b>原片 → 1080×608 画面带</b>（只放大 1.125×，上下黑场做字）。<br><b>竖屏 hero → 照片 170</b>（天然 9:16，1.125×）。<br><b>P169/171/172 → 9:16 或 4:5 画面带</b>（1.5× 可接受，加颗粒/暗角）。<br><b>安全区</b>：顶部 8%、底部 18%、右侧 10% 留空；重要文字放中间 70%；不要镜像 20106；数字变焦 &lt;110%。</div>
    </div>
  </div>
  <details><summary>展开：原片逐帧关键帧 / 四张照片裁切 / 联系表</summary>
    <div class="two-col">
      <div class="big-img"><img loading="lazy" src="analysis/photo_crops_h.jpg" alt="四张照片的 16:9 裁切建议：169/170/171/172"><div class="big-cap"><span>照片 16:9 裁切（169/170/171/172）</span><span>裁掉腿/鞋/杂物；压暗/虚化</span></div></div>
      <div class="big-img"><img loading="lazy" src="analysis/photo_crops_v.jpg" alt="四张照片的 9:16 裁切建议"><div class="big-cap"><span>照片 9:16 裁切（169/170/171/172）</span><span>170 天然 9:16；其余 1.5×</span></div></div>
    </div>
    <div class="two-col">
      <div class="big-img"><img loading="lazy" src="analysis/contact_1.jpg" alt="原片 0–6s 联系表"><div class="big-cap"><span>原片 0–6s 联系表</span><span>0–2.5s 最稳；2.5–6s 俯视</span></div></div>
      <div class="big-img"><img loading="lazy" src="analysis/contact_2.jpg" alt="原片 6–12.4s 联系表"><div class="big-cap"><span>原片 6–12.4s 联系表</span><span>8–10.5s 晃；10–12.4s 齿轮金矿</span></div></div>
    </div>
  </details>
</div></section>

<section id="system"><div class="wrap">
  <div class="eyebrow"><span class="dot"></span> 03 / 一个概念，三套语法</div>
  <h2 class="sec">F1 的壳，Apple 的留白，<em>BIOBUZZ 的魂</em></h2>
  <p class="sec-intro">“Apex”是 F1 的弯心/顶点；“Pollinator”是传粉者。一个像超跑发布片、实际是竞赛机器人的词，把 F1/Apple 的高级感与 BIOBUZZ 独有的蜂巢叙事扣在一起。别的队可以拍“酷机器人”，20106 可以拍“蜂巢里的顶点猎手”。</p>
  <div class="sys-grid">
    <div class="panel"><h4>FROM F1</h4><h3>车不动，仍然快</h3><p>黑场舞台；侧逆光轮廓；机械微距；遥测数字；由低频/金属声驱动的节奏；发布前的等待；车手/团队的人味；落版克制。不贴 F1/Mercedes 标志、不抄镜头、不用 F1 引擎声冒充机器人。</p></div>
    <div class="panel"><h4>FROM APPLE</h4><h3>一个镜头，只说一件事</h3><p>产品即英雄；短句；大留白；规格作为证据；干净转场；声音的静—动对比；没有废话的落版。不复制 Apple 字体/版式/台词；不把机器人拍成没有温度的消费电子。</p></div>
    <div class="panel"><h4>FROM BIOBUZZ</h4><h3>只有 20106 能讲的故事</h3><p>蜂巢、花粉、花蜜、翻转；黄/蓝球；HIVE TIP 20；蜂群分工/忙碌；自然与机械的反差；“蜂忙不息”。不卡通蜂、不六边形转场堆砌、不伪造成绩、不贬低其他队/其他蜂。</p></div>
    <div class="panel"><h4>STEAL / DON'T STEAL</h4>
      <table class="steal"><tr><th>参考</th><th>偷</th><th>不偷</th></tr>
      <tr><td>F1 发布片</td><td>等待→揭幕→技术段→落版；黑场/侧逆光/微距/声浪/数字</td><td>logo/涂装/官方画面/引擎声/“碾压”叙事</td></tr>
      <tr><td>Apple 产品片</td><td>一镜一事；产品即英雄；短句；规格作为证据；留白</td><td>logo/字体/版式/“One more thing”原句/官方音乐</td></tr>
      <tr><td>FRC/FTC reveal</td><td>强队完成度；真实队伍/工程过程；评论区互动</td><td>大场面/音乐/镜头照搬；假大厂；忽略人</td></tr>
      </table>
    </div>
  </div>

  <div class="sys-grid" style="margin-top:18px">
    <div class="panel"><h4>PALETTE</h4><h3>黑 + 花粉黄 + 一点信号蓝</h3><div class="swatches">__PALETTE__</div><p style="margin-top:10px">冷黑阴影 + 中性金属 + 高光略暖；整体饱和降 15–25%，只保留蓝/黄；高光轻微 halation；颗粒 8–15；暗角 15–25。</p></div>
    <div class="panel"><h4>TYPE</h4><h3>窄体大标题 + 等宽小字</h3>
      <div class="type-spec">
        <div class="type-row"><span class="t1" style="color:var(--pollen)">APEX</span><span class="t2">BARLOW CONDENSED EXTRA BOLD</span></div>
        <div class="type-row"><span class="t1">20106</span><span class="t2">BEBAS NEUE / 大数字</span></div>
        <div class="type-row"><span class="t2" style="font-size:17px;color:var(--ink)">3,500 RPM · 3% DIP · ~300 MS</span><span class="t2">IBM PLEX MONO / HUD</span></div>
        <div class="type-row"><span class="t3">蜂忙不息 · 20106 · 它还没上场。</span><span class="t2">MISANS / 思源黑体</span></div>
      </div>
      <p style="margin-top:10px">全片 ≤2 款；大标题字距 +2–4%；HUD 全大写 +8–12%；中文短句，一行 ≤8 字；不要花字/描边/渐变一起上。</p></div>
  </div>

  <div class="sys-grid" style="margin-top:18px">
    <div class="panel"><h4>SOUND</h4><h3>声音是第二条画面</h3><p><b>whine</b>（飞轮 0→3500）= 引擎声；<b>tick/ratchet</b> = 机械节拍；<b>sub</b> = 重量；<b>0.5s 静音</b> = 屏息；<b>launch thock + air whoosh</b> = 发射；<b>impact + score blip</b> = 命中；<b>终场 servo tick</b> = 关机签名。真声优先；至少 1 处 0.5s 留白；手机外放也要能听清球/伺服/命中。不要用 F1 引擎声/Apple 官方音乐。</p></div>
    <div class="panel"><h4>WHAT LOOKS EXPENSIVE / CHEAP</h4>
      <div class="do-dont">
        <ul><li>黑场/负空间/侧逆光</li><li>微距 + 慢动作（≤0.8s）</li><li>一个暖色 + 一个冷色</li><li>声音先行、静音呼吸</li><li>数字有出处、有对应镜头</li><li>人的一秒（手/屏幕/击掌）</li></ul>
        <ul class="bad"><li>彩虹/多字体/花字</li><li>粒子暴雨/故障/扫描线</li><li>全片“橙青”LUT</li><li>音乐盖住机械声</li><li>假动作/假数据/假成绩</li><li>竖屏硬裁 540p 原片</li></ul>
      </div>
    </div>
  </div>

  <div style="margin-top:28px"><div class="eyebrow gray"><span class="dot"></span> COPY BANK · 直接上屏</div><div class="copy-grid" style="margin-top:12px">__COPY__</div></div>
  <div style="margin-top:28px"><div class="eyebrow gray"><span class="dot"></span> 0.5s HOOKS · 画面+声音+字幕三件套</div><div class="hook-grid" style="margin-top:12px">__HOOKS__</div></div>
  <div class="note gold" style="margin-top:18px"><b>标题/封面 A/B 测试</b>：S「它没有动。但它的飞轮，是按 3,500 转调的」/「给一台不会动的机器人，拍一条 F1 发布片」；M「0 元，把教室里的机器人拍成 F1 发布片」/「同一台机器人，同一个下午，两种拍法」；L「3,500 转的蜂」/「蜜蜂有翅膀，它有 3,500 转」；N「蜂巢里有一只不会飞的蜂」。<br><span class="small">Meta 标题（B站/抖音，非片内）：“你们管它叫车。我们把它当 F1 拍。”；标签：<code>#FTC #FIRSTTechChallenge #BIOBUZZ #蜂忙不息 #20106 #HDKWA #机器人 #F1发布片 #机械美学</code></span></div>
</div></section>

<section id="cuts"><div class="wrap">
  <div class="eyebrow"><span class="dot"></span> 04 / 四条剪法 · 逐拍</div>
  <h2 class="sec">从 20 秒静态，<em>到 15 秒超燃</em></h2>
  <p class="sec-intro">点标签切换。每条都给出“时间 → 画面 → 字幕 → 声音 → 用途”。完整逐拍表、删减版、fallback 与安全条在 <a href="01_创意提案与分镜.md" style="color:var(--pollen)">01_创意提案与分镜.md</a>；S/M/L 可直接下载中英 SRT。</p>
  <div class="tabs" role="tablist">
    <button class="tab active" data-tab="s-cut">S · STILL. 3,500 RPM. · 20s</button>
    <button class="tab" data-tab="m-cut">M · F1 ON A GYM FLOOR · 14s</button>
    <button class="tab" data-tab="l-cut">L · APEX POLLINATOR: LIVE · 15s</button>
    <button class="tab" data-tab="n-cut">N · THE ODD ONE IN THE HIVE · 22s</button>
  </div>
  __CUTS__
</div></section>

<section id="data"><div class="wrap">
  <div class="eyebrow"><span class="dot"></span> 05 / 数据口径卡</div>
  <h2 class="sec">先保护你，<em>再让你炫</em></h2>
  <p class="sec-intro">队内数据是加分项，也是最容易被同行/评委追问的地方。原则：<b>能上屏的只有“有出处的真实数字 + 条件”；没有确认就用 fallback。</b>以下数据来自队内调参记录（12-07/12-10），公开前请队长确认是否对外。</p>
  <div style="overflow:auto"><table class="datatable"><thead><tr><th>说法</th><th>队内口径</th><th>上屏建议</th><th>红线/风险</th></tr></thead><tbody>__DATA__</tbody></table></div>
  <div class="fallback">
    <div class="note gold"><b>数据确认版（主片用）</b><br><code>3,500 RPM</code>（标 TARGET / TEAM BENCH）→ <code>3% DIP</code> → <code>~300 MS</code>；小字 <code>8 FEEDS · TEAM BENCH · 12-07</code>。不写 ±11（12-10 复测对不上）。</div>
    <div class="note"><b>数据未确认 fallback（结构不变）</b><br><code>3,500 RPM</code> → <code>A FLYWHEEL BUILT FOR SPEED</code>；删掉 3%/300ms，改 <code>TUNED UNTIL IT REPEATS</code>；只用可见结构（双飞轮/碳纤/转塔/20106）；片尾去掉 specs 小字。</div>
  </div>
  <div class="note" style="margin-top:12px"><b>其他不能乱写的</b>：① `TURRET // LOCK` 若未验证闭环自瞄，改 `ALIGN`/`READY`；② `HIVE TIP +20` 拍练习靶需标“练习/概念演示”，不伪造比赛；③ 不写“全自研/100% 自制”（含 goBILDA/REV 等现成件）；④ 不写“最强/第一/冠军/碾压”；⑤ 学校/奖项/赞助商/校徽逐项批准；⑥ 20106/HDKWA/北京/2021 新秀来自公开 FTC Event Web，学校名未默认上屏。</div>
</div></section>

<section id="shoot"><div class="wrap">
  <div class="eyebrow"><span class="dot"></span> 06 / 明日补拍</div>
  <h2 class="sec">先拍 5 个镜头，<em>剪 L；不拍就做 S/M</em></h2>
  <p class="sec-intro">S 和 M 可以 0 补拍；L 需要 20–45 分钟的动作素材；N 至少 2 个（黄球滚动 + 手/队友）。拍前先看 <a href="03_明日补拍清单.md" style="color:var(--pollen)">03_明日补拍清单.md</a> 的完整镜头/布景/安全条；安全永远优先于画面。</p>
  <div class="shots">__SHOTS__</div>
  <div class="two-col" style="margin-top:14px">
    <div class="note gold"><b>20 分钟极简</b>：S01 → S02 → S03 → S05 → S06（约 20–25 分钟含布光）；足够 L 15s；S/M 不拍也能做。<br><b>45–60 分钟推荐</b>：加 S04、S07、S08、S09（手/队友/屏幕）。<br><b>90 分钟豪华</b>：加 S10 场地/S11 黑场静帧；拍 16:9 + 9:16 两套；录真声。</div>
    <div class="note"><b>安全（必须）</b>：教练/队长在场；护目镜；清场；软靶/接球毯；不朝人/玻璃/灯/通道；不拆安全件；不喂异物；长发/衣角/挂绳远离；不戴手套靠近旋转件；拍完断电再捡球；异常立即停。任何一条不满足就放弃动作/真声，改做 S/M 或用 SFX。</div>
  </div>
  <div class="note blue" style="margin-top:12px"><b>如果明天不能补拍</b>：直接做 S 或 M（01 §3/§5）；不要硬剪 L。S 用照片承担竖屏 hero + 原片进 1080×608 画面带 + 声音/字体；M 用原片/照片/黑场/字形把“只有 12.43 秒、没动作”拍成内容。<br><span class="small">备选素材：<a href="assets/keyart_9x16.jpg" target="_blank">9:16 概念海报</a> · <a href="assets/keyart_16x9.jpg" target="_blank">16:9 概念海报</a> · <a href="assets/endcard_9x16.jpg" target="_blank">9:16 落版</a> · <a href="assets/endcard_16x9.jpg" target="_blank">16:9 落版</a> · <a href="assets/before_after.jpg" target="_blank">before/after</a>。这些是用现有照片做的方向示意，可替换为团队最终素材/logo。</span></div>
  <details><summary>展开：照片裁切与 9:16 排版建议</summary>
    <div class="big-img"><img loading="lazy" src="analysis/photo_crops_h.jpg" alt="照片 16:9 裁切建议"><div class="big-cap"><span>16:9 裁切：169 / 170 / 171 / 172</span><span>171/172 的腿/鞋务必裁掉</span></div></div>
    <div class="note" style="margin-top:10px">169 → 9:16 裁 560,0,1279,1279；170 → 9:16 裁 160,0,1120,1706；171 → 9:16 裁 480,0,1199,1279；172 → 9:16 裁 650,0,1369,1279。170 天然 9:16（1.125×）；其余 1.5×，加颗粒/暗角可接受。详见 03 §7。</div>
  </details>
</div></section>

<section id="resources"><div class="wrap">
  <div class="res-head">
    <div><div class="eyebrow"><span class="dot"></span> 07 / 海量资源库</div><h2 class="sec">213 条，<em>看、用、授权一次说清</em></h2></div>
    <a class="btn" href="02_视频与素材资源库.csv" download>下载 CSV ↓</a>
  </div>
  <p class="sec-intro">不是“链接堆”：每条都有<b>为什么看、可迁移手法/搜索词、适合哪条片、版权状态</b>。默认显示 <b>S 级（必看/必用，56 条）</b>；点“全部”看 213 条；搜索会自动切到全部。参考片只可学习，不可剪进成片；可商用素材看单条许可。使用说明见 <a href="02_资源库_说明.md" style="color:var(--pollen)">02_资源库_说明.md</a>。</p>
  <div class="stats">__STATS__<br>资源组：__GC__ · 优先级：S 56 / A 88 / B 69 · 采集：2026-12-16 · 官方/搜索来源；打不开时用同标题站内搜索。</div>
  <div style="margin-top:22px"><div class="eyebrow gray"><span class="dot"></span> 今晚 90 分钟 · 只看这 9 条</div><div class="quick" style="margin-top:10px">__WATCH__</div></div>
  <div class="controls">
    <div class="searchrow"><input id="res-search" class="search" type="search" placeholder="搜：F1 / Apple / 齿轮 / 音乐 / 字体 / 版权 / 补拍...（搜索会自动切到全部）"><span class="chip" id="res-count">—</span></div>
    <div class="pills" id="group-pills"><button class="pill active" data-group="全部">全部 <em>213</em></button>__GROUPBTNS__</div>
    <div class="pills" id="priority-pills"><button class="pill active" data-priority="全部">全部</button><button class="pill" data-priority="S">S · 必看/必用</button><button class="pill" data-priority="A">A · 推荐</button><button class="pill" data-priority="B">B · 备选</button></div>
  </div>
  <div class="tablewrap"><table class="rtable"><thead><tr><th>P</th><th>标题 / 来源</th><th>类别</th><th>为什么看 / 怎么用</th><th>版权/许可</th><th>链接</th></tr></thead><tbody id="res-body"></tbody></table></div>
  <div class="empty" id="res-empty" hidden>没有匹配项；换个关键词，或点“全部”。</div>
  <div class="note" style="margin-top:12px"><b>版权一眼看懂</b>：参考观看/官方版权 → 不可剪进成片；免费可商用 → 看单条/保留记录；付费可商用 → 看订阅/项目条款；OFL → 可商用保留许可；平台内 → 仅该平台；CC → 逐条看署名/NC。**F1/Mercedes/Apple/FIRST 官方素材/音乐/logo 均不可直接复用。**</div>
  <details><summary>展开：搜索词矩阵（复制去 YouTube / B站 / 素材站搜更多）</summary><div style="margin-top:10px">__QUERIES__</div></details>
</div></section>

<section id="publish"><div class="wrap">
  <div class="eyebrow"><span class="dot"></span> 08 / 发布与合规</div>
  <h2 class="sec">把它发出去，<em>别踩红线</em></h2>
  <p class="sec-intro">同一套素材，按平台剪不同版本：抖音要钩子/强字幕；B站要完整叙事/幕后；小红书要视觉/投票；英文版走 Shorts/Reels。以下文案可直接改；图片/音乐/字体/人脸/校徽/赞助商逐项确认后再发。</p>
  <div class="plats">__PLATFORMS__</div>
  <div class="two-col" style="margin-top:16px">
    <div class="panel"><h4>PINNED COMMENT</h4><h3>置顶评论先“交代”</h3><p><b>S：</b>“先交代三件事：① 机器人拍摄时是静止的；② 声音为后期设计/安全条件下真声补录；③ 3,500 RPM 是队内台架目标值（12-07、12.11V），不是比赛成绩；3%/300ms 为 8 次喂球的台架统计。下一场，看它真正动起来。”<br><b>M：</b>“答案：0 元拍摄。黑 T 恤当背景、手机手电当灯、白纸当反光板；声音是后期设计的；机器人全程没通电、没动过。你第一眼以为它动了吗？下一条想看哪个机构动？”<br><b>L：</b>“3,500 RPM 是队内台架目标值；机器人和球是真的，灯光/字体/音效是后期。想看训练/调参/翻车，评论区说。”<br><b>N：</b>“规则数字以官方手册为准；我们还没上场，先把它拍好。‘异类’不是贬义——Odd is a feature。来现场，看它真的。”</p></div>
    <div class="panel"><h4>BEFORE YOU POST</h4><h3>发布前 12 项检查</h3><div class="checklist"><div>画面/音乐/音效/字体均有授权或自制</div><div>无 F1/Mercedes/Apple/FIRST 素材/logo 误用</div><div>FIRST/BIOBUZZ logo 静态、未改、未动画化</div><div>无未授权人脸/其他队/赞助商/校徽/奖项</div><div>数据有 TARGET/TEAM BENCH 或 fallback</div><div>HIVE TIP 练习/概念演示已标注</div><div>无危险动作/无“武器/最强/第一”</div><div>落版含 20106/HDKWA/BIOBUZZ/赛季/CTA</div><div>9:16 1080×1920/30fps 或 16:9 24fps</div><div>无 watermark/黑帧/爆音；手机外放测过</div><div>标题/封面/标签/置顶评论就绪</div><div>队长/教练/学校/家长已确认；备份 2 份</div></div></div>
  </div>
  <div class="note gold" style="margin-top:14px"><b>FIRST/BIOBUZZ 品牌底线</b>：官方 logo 按 <a href="https://www.firstinspires.org/brand/logos-guidelines" target="_blank" rel="noopener" style="color:var(--pollen)">FIRST 品牌规范</a> 与 <a href="https://www.firstinspires.org/hubfs/web/brand/season/2027/downloads/first-canopy-brandguide.pdf" target="_blank" rel="noopener" style="color:var(--pollen)">2027 品牌指南</a> 使用；<b>不得修改、动画化、扭曲赛季/项目商标，或与其他符号/文字/图像组合</b>；落版写“队伍自制概念片”；不要暗示 FIRST/F1/Mercedes/Apple 官方背书。<br><span class="small">完整版权/风险/拍摄安全 → 01 §9 + 02_资源库_说明.md §5；补拍 → 03；剪映 → 04。</span></div>
</div></section>

<footer><div class="wrap">
  <div class="eyebrow gray"><span class="dot"></span> FILES / 交付清单</div>
  <div class="files">
    <a class="file" href="00_START_HERE.md"><b>00 · START HERE</b><span>60 秒导航 + 决策树</span></a>
    <a class="file" href="01_创意提案与分镜.md"><b>01 · 创意提案与分镜</b><span>四条剪法 / 逐拍 / 文案 / 发布 / 风险</span></a>
    <a class="file" href="02_视频与素材资源库.csv"><b>02 · 资源库 CSV</b><span>213 条 · 可筛选 · 许可标注</span></a>
    <a class="file" href="02_资源库_说明.md"><b>02 · 资源库说明</b><span>90 分钟看片单 / 搜索词 / 许可</span></a>
    <a class="file" href="03_明日补拍清单.md"><b>03 · 明日补拍清单</b><span>镜头 / 布景 / 安全 / 20–90 分钟</span></a>
    <a class="file" href="04_剪辑执行手册_剪映.md"><b>04 · 剪映执行手册</b><span>15s 时间线 / 调色 / 字体 / 声音</span></a>
    <a class="file" href="assets/subtitles/20106_STILL_3500_20s_zh-en.srt"><b>SRT · S 版</b><span>20s 中英字幕</span></a>
    <a class="file" href="assets/subtitles/20106_F1_ON_A_GYM_FLOOR_14s_zh-en.srt"><b>SRT · M 版</b><span>14s 中英字幕</span></a>
    <a class="file" href="assets/subtitles/20106_APEX_POLLINATOR_LIVE_15s_zh-en.srt"><b>SRT · L 版</b><span>15s 中英字幕</span></a>
  </div>
  <div class="foot-note">
    <b>APEX POLLINATOR</b> · 20106 / HDKWA · BIOBUZZ 2026–27 · 队伍自制概念片。<br>
    风格致敬 F1 发布片与 Apple 产品片；与 Formula 1、Mercedes-AMG Petronas F1 Team、Apple 均无关联，亦未获其赞助/背书。<br>
    3,500 RPM 为队内台架目标值；3%/300ms 为 8 次喂球台架统计（12-07）；发布前请队长确认对外口径。<br>
    本手册是创意与资源包，不是最终成片；不包含任何盗版/破解/去水印/搬运下载链接；参考片只可学习，不可剪进成片。<br>
    数据/日期：2026-12-16 · 需要更新时直接改 CSV / Markdown，再重新生成本页。
  </div>
</div></footer>

<script>
const RES = __RESOURCE_JSON__;
const state = {group:'全部', priority:'S', q:''};
const $ = s => document.querySelector(s);
const esc = s => String(s??'').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function buildGroupButtons(){
  const wrap = document.getElementById('group-pills');
  const counts = {};
  RES.forEach(r => counts[r.group] = (counts[r.group]||0)+1);
  wrap.innerHTML = '<button class="pill active" data-group="全部">全部 <em>'+RES.length+'</em></button>' +
    ['参考片','素材','音乐','音效','字体','工具','官方资料','搜索入口'].map(g=>`<button class="pill" data-group="${g}">${g} <em>${counts[g]||0}</em></button>`).join('');
  wrap.querySelectorAll('.pill').forEach(b=>b.addEventListener('click',()=>{
    state.group=b.dataset.group;
    wrap.querySelectorAll('.pill').forEach(x=>x.classList.toggle('active',x===b));
    render();
  }));
}
function applyFilters(){
  let list = RES.filter(r=>{
    if(state.group!=='全部' && r.group!==state.group) return false;
    if(state.priority!=='全部' && r.priority!==state.priority) return false;
    if(state.q){
      const hay=(r.title+' '+r.source+' '+r.category+' '+r.why+' '+r.borrow+' '+r.use+' '+r.rights+' '+r.type+' '+r.year).toLowerCase();
      if(!hay.includes(state.q.toLowerCase())) return false;
    }
    return true;
  });
  const order={'S':0,'A':1,'B':2};
  list.sort((a,b)=>(order[a.priority]-order[b.priority]) || (a.group>b.group?1:-1));
  return list;
}
function render(){
  const list=applyFilters();
  const body=document.getElementById('res-body');
  document.getElementById('res-count').textContent = `显示 ${list.length} / ${RES.length} 条`;
  document.getElementById('res-empty').hidden = list.length>0;
  body.innerHTML = list.map(r=>`<tr>
    <td class="rp ${esc(r.priority)}">${esc(r.priority)}</td>
    <td><div class="rt">${esc(r.title)}</div><div class="rs">${esc(r.source)} · ${esc(r.type)}${r.year&&r.year!=='—'?' · '+esc(r.year):''}</div></td>
    <td><span class="rcat">${esc(r.category)}</span></td>
    <td><div class="rw">${esc(r.why)}</div><div class="rb"><b>怎么用：</b>${esc(r.borrow)}</div><div class="rb"><b>用于：</b>${esc(r.use)}</div></td>
    <td><span class="rrights">${esc(r.rights)}</span></td>
    <td><a class="rlink" href="${esc(r.url)}" target="_blank" rel="noopener">打开 ↗</a></td>
  </tr>`).join('');
}
function initResources(){
  buildGroupButtons();
  document.querySelectorAll('#priority-pills .pill').forEach(x=>x.classList.toggle('active',x.dataset.priority===state.priority));
  document.querySelectorAll('#priority-pills .pill').forEach(b=>b.addEventListener('click',()=>{
    state.priority=b.dataset.priority;
    document.querySelectorAll('#priority-pills .pill').forEach(x=>x.classList.toggle('active',x===b));
    render();
  }));
  const search=document.getElementById('res-search');
  search.addEventListener('input',()=>{
    const q=search.value.trim();
    state.q=q;
    if(q && (state.group!=='全部' || state.priority!=='全部')){
      state.group='全部'; state.priority='全部';
      document.querySelectorAll('#group-pills .pill').forEach(x=>x.classList.toggle('active',x.dataset.group==='全部'));
      document.querySelectorAll('#priority-pills .pill').forEach(x=>x.classList.toggle('active',x.dataset.priority==='全部'));
    }
    render();
  });
  render();
}
function activateCut(id){
  document.querySelectorAll('.cut-panel').forEach(p=>p.hidden = p.id!==id);
  document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('active',t.dataset.tab===id));
}
document.querySelectorAll('.tab').forEach(t=>t.addEventListener('click',()=>{
  activateCut(t.dataset.tab);
  history.replaceState(null,'','#'+t.dataset.tab);
}));
function handleHash(){
  const h=location.hash.replace('#','');
  if(['s-cut','m-cut','l-cut','n-cut'].includes(h)){
    activateCut(h);
    const el=document.getElementById(h); if(el) setTimeout(()=>el.scrollIntoView({block:'start'}),60);
  }
}
window.addEventListener('hashchange',handleHash);
initResources();
if(location.hash) handleHash();
</script>
</body>
</html>'''

html_doc = (html_doc
  .replace('__PALETTE__', palette_html)
  .replace('__COPY__', copy_html)
  .replace('__HOOKS__', hooks_html)
  .replace('__CUTS__', cuts_block)
  .replace('__DATA__', data_html)
  .replace('__SHOTS__', shots_html)
  .replace('__WATCH__', watch_html)
  .replace('__PLATFORMS__', platform_html)
  .replace('__QUERIES__', queries_html)
  .replace('__RESOURCE_JSON__', res_json)
  .replace('__STATS__', esc(stats))
  .replace('__GC__', esc(' / '.join(f'{g} {gc.get(g,0)}' for g in group_order)))
  .replace('__GROUPBTNS__', group_btns)
)
OUT.write_text(html_doc, encoding='utf-8')
print('wrote', OUT, 'chars', len(html_doc))
