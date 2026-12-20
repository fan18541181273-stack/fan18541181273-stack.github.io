# -*- coding: utf-8 -*-
import csv, io
from pathlib import Path

OUT = Path(__file__).resolve().parents[1] / '02_视频与素材资源库.csv'

# group, category, type, title, source, url, year, priority, why, borrow, use, rights
R = []
def add(*args):
    R.append(args)

# ============================================================
# 参考片：F1 / 赛车 / 汽车
# ============================================================
G = '参考片'; C = 'F1 / 赛车 / 汽车发布片'
add(G,C,'官方视频/文章','Mercedes-AMG F1 2026 Season Launch — A New Era Begins','Mercedes-AMG F1','https://www.mercedesamgf1.com/news/mercedes-amg-f1-season-launch-2026-a-new-era-begins','2026','S',
    'W17 数字发布：新规、新动力、车手与高层访谈；黑场、技术拆解、“new era”叙事。',
    '把“新规/新赛季”翻译成“新机器人/新赛季”；用技术规格做证据，不用空洞口号；看发布片如何把“等待”剪成节奏。',
    'S/L/N 的开场、技术段与落版节奏','参考观看（官方版权，不可复用）')
add(G,C,'官方直播回放','LIVESTREAM: Re-watch Mercedes’ 2026 F1 season launch','Formula 1','https://www.formula1.com/en/latest/article/livestream-watch-as-mercedes-stage-their-official-2026-f1-season-launch.4Tso6QWGirnBfvCBBAlvyC','2026','A',
    '整场发布会：等待→揭幕→访谈→赛道，是“发布仪式”的完整样本。',
    '揭幕前的等待与铺垫；主持人/车手/工程师的人味；不要只剪“车”，要剪“仪式”。',
    'S 的 0–4s 铺垫、N 的人味段','参考观看（官方版权，不可复用）')
add(G,C,'官方页面','Mercedes-AMG F1 W17 2026 — Launch & Shakedown','Mercedes-AMG F1','https://www.mercedesamgf1.com/car/2026','2026','A',
    '官方 2026 车页：技术规格、图片、Silverstone/Barcelona 首航。',
    '技术规格的命名与排版层级；官方如何用短句描述“新世代”；把“规格”做成画面证据。',
    'S 的规格卡文案；30s 导演版技术段','参考观看（官方版权，不可复用）')
add(G,C,'官方视频/页面','Mercedes-AMG F1 W15 E Performance Launch (2024)','Mercedes-AMG F1','https://www.mercedesamgf1.com/cars/2024','2024','S',
    '经典新车发布：静态展车 + 车手 + 工程团队；车不动，但发布片仍然“快”。',
    '核心依据：F1 发布片的车本来就不动；速度感来自镜头、灯、声、字与剪辑，而非机器人动作。',
    'S 版“静止产品片”的直接依据','参考观看（官方版权，不可复用）')
add(G,C,'官方视频/文章','F1 75 Live 2025 — Mercedes livery reveal','Mercedes-AMG F1','https://www.mercedesamgf1.com/news/the-underground-red-carpet-and-new-liveries-wrapping-up-f1-75-live','2025','A',
    'O2 现场涂装揭幕：灯光、舞台、观众能量与车手出场。',
    '揭幕瞬间的“等待—亮灯—全场”结构；大屏/舞台的视觉占比；结尾的仪式感。',
    'L 的高潮/落版；N 的现场感','参考观看（官方版权，不可复用）')
add(G,C,'官方短片','Mercedes-AMG ONE — short movie','Mercedes-AMG','https://youtu.be/l_kZj2xMRT8','2018','S',
    'F1 技术下放超跑：材质、引擎、设计细节；从“赛道技术”到“量产车”的证据链。',
    '微距 + 声浪 + 技术转译；如何把“3500 RPM 的飞轮”讲成机器人的“引擎”；不要贴 F1 logo。',
    'S 的 3,500 RPM 段；机械微距逻辑','参考观看（官方版权，不可复用）')
add(G,C,'官方页面','2026 Formula 1 Regulations — official hub','Formula 1','https://www.formula1.com/en/page/2026-f1-regulations','2026','S',
    '2026 新规：更轻、更电动、主动空气动力学；官方解释“为什么变”。',
    '用“规则变化”讲技术故事；新旧对比、数字与图示；技术解释如何不枯燥。',
    'N 的规则/技术段；评论区科普','参考观看（官方版权，不可复用）')
add(G,C,'官方 campaign 文章','F1 “All To Drive For” campaign — 60s / 30s / 15s formats','Formula 1 (corporate)','https://corp.formula1.com/think-you-know-formula-1-campaign-to-mark-2026-formula-1-season-launches-with-damson-idris-and-the-f1-drivers/','2026','S',
    '同一 campaign 同时做 60/30/15s；Damson Idris + 车手；从长版到短版的剪法。',
    '如何把 60s 剪成 15s：保钩子、保口号、保一个动作；一条素材多版本投放。',
    'L/M 的 15s 结构；多版本发布','参考观看（官方版权，不可复用）')
add(G,C,'官方视频/文章','F1 is back — and it’s all to drive for (2026 teaser)','Formula 1','https://www.formula1.com/en/latest/article/watch-f1-is-back-and-its-all-to-drive-for.6c31jsUNe7uVnJdILzD76Q','2026','A',
    '新赛车、新动力、新车队；短促、宣言式 2026 预告。',
    '“新纪元”预告的 15–30s 结构；用一个人（Damson Idris）串起速度/新规则/新队。',
    'L 的预告版；M 的钩子','参考观看（官方版权，不可复用）')
add(G,C,'官方视频/文章','WATCH: How F1 drivers adapt to the 2026 regulations','Formula 1','https://www.formula1.com/en/latest/article/watch-palmer-bottas-and-montoya-explain-how-drivers-adapt-to-new-regulations.1CdHaDJo3U3XdQwzhiiD0D','2026','B',
    '车手/评论员对谈 + 赛道画面：技术解释的“人话”版本。',
    '让车手/队员用一句话解释技术；不要念参数表；访谈与赛道动作交替。',
    'N 的技术解释段；评论区话术','参考观看（官方版权，不可复用）')
add(G,C,'官方预告','F1 The Movie — official trailer','Warner Bros.','https://www.warnerbros.com/movies/f1','2025','A',
    '电影级赛车剪辑：引擎、轮胎、无线电、人群与 Brad Pitt；情绪与速度。',
    '用声音做节奏：无线电/引擎/倒计时；赛道的“速度感”不是靠转场；注意不要照搬镜头。',
    'L 的 drop/音效情绪；M 的强钩子','参考观看（官方版权，不可复用）')
add(G,C,'B站中字预告','【中英字幕】一级方程式赛车主题影片《F1》预告','Bilibili（搬运/字幕）','https://www.bilibili.com/video/BV1Zpcoe7EB1/','2025','B',
    'F1 电影预告中文版；可访问、可看字幕节奏。',
    '中文平台如何呈现赛车/速度；字幕位置与节奏。',
    'L/M 的中文平台参考','参考观看（搬运/版权归原方）')
add(G,C,'动态设计/片头','Audi Rings Reimagined II — F1 2026 idents','FutureDeluxe','https://futuredeluxe.com/work/audi-rings','2026','S',
    '为 Audi × Sky Sports F1 2026 做的三支 ident：高压橙线缆、LED、皮革；材料/光/动态。',
    '把品牌符号拆成材质实验；极简黑场 + 一个材质 + 一个光；如何让 3s 片头也像产品片。',
    'S 的转场/图形语言；片头','参考观看（官方/代理商版权，不可复用）')
add(G,C,'官方/新闻','Cadillac F1 Team — first livery reveal film','Cadillac F1 / The Athletic','https://www.cadillacf1team.com/news/cadillac-formula-1-r-team-reveals-historic-first-livery','2026','A',
    '超级碗 LX 首秀；电影化揭幕；JFK 1962 演讲采样；Sam Piling 导演。',
    '“宣言式旁白 + 大场面 + 揭幕”的叙事；等待/历史感；不要模仿具体镜头。',
    'N/L 的叙事野心；30s 导演版','参考观看（官方版权，不可复用）')
add(G,C,'广告案例','Ferrari F80 — “The Day Before the Launch”','Ads of the World','https://www.adsoftheworld.com/campaigns/the-day-before-the-launch','2024','A',
    'Ferrari F80 发布前夜 campaign：期待、悬念、发布仪式。',
    '“发布前”的张力：不直接给产品，先给等待；把“还没上场”做成悬念。',
    'S 的“还没上场”概念；M 的预热','参考观看（广告案例/版权归原方）')
add(G,C,'官方新闻/图片','McLaren W1 — new supercar reveal','McLaren Press','https://cars.mclaren.press/','2024','A',
    'McLaren W1 发布：设计、性能、材质；超跑发布片的图文语法。',
    '设计细节与性能数字的平衡；用“材料/结构”而不是“贴纸”讲高级感。',
    'S 的设计段；视觉系统','参考观看（官方版权，不可复用）')
add(G,C,'B站视频','Mercedes-Benz AMG GT 63 Pro 4Matic+（F1 安全车 30 周年）','Bilibili（搬运/官方广告）','https://www.bilibili.com/video/BV1R73i6dEhm/','2024','A',
    'AMG GT 63 Pro 安全车：赛道、灯光、黑金/速度感。',
    '赛道/安全车/夜色；如何把“车”拍成“仪式”；不要用未授权素材。',
    'L 的赛道氛围；颜色参考','参考观看（版权归原方）')
add(G,C,'B站合集','【高清中字】F1 2024 新车发布合集（完结）','Bilibili（字幕组）','https://www.bilibili.com/video/BV11Z421U7qm/','2024','A',
    '10 支车队 2024 发布片合集；一晚上看完各队发布片语法。',
    '横向比较：舞台/口号/揭幕/车手/技术段；找出“贵”的共性：黑场、留白、声音、节奏。',
    'S/L/N 的参考对照','参考观看（搬运/版权归原方）')
add(G,C,'B站视频','【英字】2024 梅奔 W15 新车发布会（汉密尔顿相关部分）','Bilibili（搬运/字幕）','https://www.bilibili.com/video/BV19W421P7y7/','2024','B',
    'W15 发布会的人味：车手采访、车队文化、粉丝情绪。',
    '明星/情感在发布片里的位置；人味如何让冷机器有温度。',
    'N 的人味段','参考观看（搬运/版权归原方）')
add(G,C,'B站视频','中字｜梅奔 W17 发布会｜Toto 谈乔治·拉塞尔','Bilibili（搬运/字幕）','https://www.bilibili.com/video/BV19RFTzZE2y/','2026','B',
    'W17 发布会中文剪辑；Toto 对车手/赛车的定调。',
    '技术领导者的一句话定调；发布会访谈的“金句”剪法。',
    'N 的旁白/采访；S 的“新世代”气质','参考观看（搬运/版权归原方）')

# ============================================================
# 参考片：Apple / 科技产品
# ============================================================
C = 'Apple / 科技产品片'
add(G,C,'官方广告','iPhone 15 Pro — “Titanium”','Apple (YouTube)','https://www.youtube.com/watch?v=rayRgPVWL_A','2023','S',
    '一块钛从宇宙落到掌心，变成手机边框；约 30s 单一材质叙事。',
    '一个材质/一个数字讲一个产品；微观→宏观的尺度转换；金属高光与声音设计；短句落版。',
    'S 的“单一卖点”结构；金属/3,500 RPM 段','参考观看（Apple 版权，不可复用）')
add(G,C,'文章（含视频）','First iPhone 15 Pro ad highlights new titanium finish','9to5Mac','https://9to5mac.com/2023/09/14/first-iphone-15-pro-ad-titanium/','2023','B',
    'Titanium 广告的文字描述/嵌入；不方便看 YouTube 时读图文。',
    '学“从宇宙到掌心”的尺度转换；一个卖点只讲一遍。',
    'S 的文案逻辑；英文短句','参考观看（文章/视频版权归原方）')
add(G,C,'官方广告','Introducing the new Mac Pro and Pro Display XDR','Apple (YouTube)','https://www.youtube.com/watch?v=wl4Hg23RQHQ','2019','S',
    '制造过程→产品：金属加工、散热、模块化；约 5 分钟产品片。',
    '把“怎么做出来”拍成产品片；机械微距、工艺、结构；从工艺到产品的证据链。',
    'S 的齿轮/碳纤段落；N 的工程段','参考观看（Apple 版权，不可复用）')
add(G,C,'官方发布片','Introducing Apple Vision Pro','Apple (YouTube)','https://www.youtube.com/watch?v=TX9qSaGXFyg','2023','S',
    '产品即英雄：体验→设计→技术；黑场、留白、镜头呼吸。',
    '先体验后技术；每段只说一件事；Apple 式“产品在画面中心”的构图；克制配乐。',
    'N 的整体结构；S 的留白/落版','参考观看（Apple 版权，不可复用）')
add(G,C,'官方新闻稿','Apple 推出 iPhone 15 Pro 及 iPhone 15 Pro Max','Apple Newsroom','https://www.apple.com/newsroom/2023/09/apple-unveils-iphone-15-pro-and-iphone-15-pro-max/','2023','B',
    '官方文案与设计语言：钛金属、轻、坚固、相机。',
    '学“短句 + 形容词”的克制；不要堆参数；每个卖点配一个动词/画面。',
    '文案系统；S 的字卡','参考观看（官方文案，可引用事实；不可搬运图文）')
add(G,C,'官方新闻稿','Apple 发布全新 Mac Pro 和 Pro Display XDR','Apple Newsroom','https://www.apple.com/newsroom/2019/06/apple-unveils-powerful-all-new-mac-pro-and-groundbreaking-pro-display-xdr/','2019','B',
    '官方发布稿：性能/模块化/散热；专业产品的信息层级。',
    '专业产品如何讲“为谁而造”；规格与场景的对应。',
    'S 的规格卡；30s 导演版','参考观看（官方文案）')
add(G,C,'B站官方/搬运','有请 iPhone 15 Pro | Apple','Bilibili（Apple 官方/搬运）','https://www.bilibili.com/video/BV1cy4y1F7Zu/','2023','A',
    'iPhone 15 Pro 中文版发布视频；可访问，看中文字幕/节奏。',
    '中文版如何保留 Apple 的克制；中英字幕的字号/位置；产品镜头。',
    'S/M 的中文平台参考','参考观看（版权归原方）')
add(G,C,'B站视频','【苹果Apple】别眨眼！70秒看77个动态Logo！','Bilibili（搬运）','https://www.bilibili.com/video/BV1w7411f7ap/','2018','A',
    '2018 Apple 发布会开场：77 个动态 logo、70 秒；纯动态图形/节奏。',
    '用单一符号做无限变奏；动态图形的节奏；黑场＋logo 的“仪式感”。',
    'S 的片头/转场；品牌图形','参考观看（搬运/版权归原方）')
add(G,C,'B站视频','2026 苹果秋季新品发布会完整回放｜iPhone 18 Pro / 折叠屏','Bilibili（搬运/字幕）','https://www.bilibili.com/video/BV1rSaC66Eeu/','2026','A',
    '2026 Apple 秋季发布会完整回放；iPhone 18 Pro、折叠屏、新 CEO 首秀。',
    '2026 年 Apple 的舞台/转场/“One more thing”节奏；新 CEO 的“克制”；产品片在发布会里的位置。',
    'S/N 的发布片语法；2026 语境','参考观看（搬运/版权归原方）')
add(G,C,'产品发布片','Nothing Phone (3) — launch films','FutureDeluxe / LBB','https://lbbonline.com/news/Design-Meets-Interaction-in-FutureDeluxes-Films-for-Nothing-Phone-3','2025','S',
    'Nothing Phone (3) 三支发布片：Glyph 交互、材料、光；功能美学。',
    '把硬件“特征”变成视觉母题；动态图形与光的节奏；产品片也可以有“玩法”。',
    'S 的 HUD/灯效；L 的节奏','参考观看（代理商/品牌版权，不可复用）')
add(G,C,'媒体视频','大疆 DJI Mavic 4 Pro 首发体验评测','IT之家','https://www.ithome.com/0/852/730.htm','2025','B',
    '无人机产品实拍/体验；不是官方发布片，但可看产品镜头。',
    '户外产品镜头、运动/速度；哪些能动、哪些不能抄。',
    'L 的航拍/速度参考','参考观看（媒体版权，不可复用）')
add(G,C,'幕后/体验','Making Vision Pro / A Guided Tour of Vision Pro','9to5Mac','https://9to5mac.com/2024/01/19/apple-offers-in-depth-look-at-vision-pro-in-new-guided-tour-video/','2024','A',
    '制造/体验幕后与 guided tour；产品片之外的人与过程。',
    '幕后+体验的叙事；把“工程过程”变成内容；Apple 式的人味。',
    'N 的人/过程；BTS 选题','参考观看（媒体/Apple 版权）')
add(G,C,'B站视频','WWDC26 上库克用 1 分钟低调谢幕','Bilibili（评论/搬运）','https://www.bilibili.com/video/BV1dJEL6JEW5/','2026','B',
    '库克谢幕 1 分钟：克制、留白、情绪；Apple 式结尾。',
    '少即是多；结尾的情绪与“谢谢”；不要过度煽情。',
    'S/N 的落版/结尾','参考观看（搬运/评论版权归原方）')
add(G,C,'文章/工艺拆解','Apple’s mesmerizing Mac Pro manufacturing process explained','The Verge','https://www.theverge.com/design/2013/10/24/5023196/apple-mac-pro-manufacturing-process-explained-by-product-designer','2013','B',
    'Mac Pro 制造工艺拆解：挤压、CNC、阳极氧化。',
    '“高级感”来自工艺过程；机械/金属镜头的逻辑。',
    'S 的机械/碳纤段；BTS','参考观看（媒体版权）')

# ============================================================
# 参考片：FTC/FRC/机器人
# ============================================================
C = 'FTC / FRC / 机器人'
add(G,C,'官方频道','FIRST Tech Challenge — YouTube','FIRST','https://www.youtube.com/@FIRSTTechChallenge','—','S',
    'FTC 官方：赛季 reveal、game animation、规则/队伍/赛事内容。',
    '看官方如何用 30–60s 讲一个赛季；BIOBUZZ 的官方色彩/关键词/节奏。',
    'N 的赛季语境；M 的官方参考','参考观看（FIRST 版权）')
add(G,C,'官方频道','FIRST Robotics Competition — YouTube','FIRST','https://www.youtube.com/@FIRSTRoboticsCompetition','—','A',
    'FRC 官方：REBUILT/赛季 reveal、赛事集锦、field tour。',
    'FRC 的“大场面/体育化”叙事；FTC 可以借它的节奏，不必学它的规模。',
    'L/N 的赛事氛围','参考观看（FIRST 版权）')
add(G,C,'官方新闻稿','FIRST Tech Challenge Teams to Draw Inspiration from the Natural World During BIOBUZZ','FIRST','https://www.firstinspires.org/about/press-room/first-tech-challenge-teams-to-draw-inspiration-from-the-natural-world-during-biobuzz-presented-by-rtx','2026','S',
    '官方主题：生物多样性/传粉者；“more than 120,000 students”；BIOBUZZ 的“自然世界”灵感。',
    '把赛季主题翻译成“蜂巢/授粉/生物多样性”；不要只拍“机器”，拍“它为什么存在”。',
    'N 的概念依据；S 的“蜂”叙事','官方资料（可引用事实；不可搬运图文）')
add(G,C,'官方博客','The Kickoff of BIOBUZZ presented by RTX Is Almost Here!','FIRST','https://www.firstinspires.org/community-blog/kickoff-of-biobuzz-is-almost-here','2026','A',
    'BIOBUZZ 开赛/直播信息；赛季时间线。',
    '赛季 launch 的节奏；官方预告语感。',
    'N 的背景；发布时机','官方资料（参考）')
add(G,C,'官方资源页','FIRST Tech Challenge 2026–2027 Game & Season Materials','FIRST','https://ftc-resources.firstinspires.org/ftc/game','2026','S',
    'BIOBUZZ 官方 game animation、field tour、手册与 Team Updates。',
    '官方 game animation 的叙事/色彩/规则表达；做视频前核对规则与术语。',
    'N/M 的事实与规则；片尾“以官方手册为准”','官方资料（参考；游戏动画版权归 FIRST）')
add(G,C,'官方品牌规范','FIRST Brand & Logo Files / Branding Guidelines','FIRST','https://www.firstinspires.org/brand/logos-guidelines','—','S',
    'FIRST/FTC 官方 logo、品牌规范与使用边界。',
    '落版/队标/赛季 logo 的正确用法；不要改色/变形/与别的符号组合。',
    '所有版本的落版/合规','官方资料（按规范使用）')
add(G,C,'官方品牌 PDF','FIRST CANOPY 2027 Season Brand Guide','FIRST','https://www.firstinspires.org/hubfs/web/brand/season/2027/downloads/first-canopy-brandguide.pdf','2026','S',
    '2027 赛季（FIRST CANOPY / BIOBUZZ）品牌指南：赛季 logo 的使用规则。',
    '关键：不得修改、动画化、扭曲商标，或与其他符号/文字/图像组合；落版用静态、未修改的官方素材。',
    '落版/发布合规；避免 logo 动画违规','官方资料（按规范使用）')
add(G,C,'官方事实页','FTC Event Web — Team 20106 HDKWA','FIRST','https://ftc-events.firstinspires.org/team/20106','—','S',
    '20106 / HDKWA，北京，2021 新秀；官方队伍记录。',
    '对外文案只写可核实身份；队名/赛季/队伍编号；不编造成绩/奖项。',
    '所有版本的事实核查','官方资料（可引用事实）')
add(G,C,'官方视频','BIOBUZZ Robot in 30 Hours — Day 2 Updates from Georgia Tech','FIRST Tech Challenge','https://youtu.be/bR91YppIwNk','2026','S',
    'Georgia Tech 三队 30 小时造机器人；双发射/供球概念；真实工程过程。',
    '工程过程/真机器人/动作镜头；如何拍“还没完成”的真实感；BIOBUZZ 机构参考。',
    'N 的工程段；L 的动作参考','参考观看（FIRST 版权）')
add(G,C,'社区索引','FUN FTC | BIOBUZZ Content Thread','Chief Delphi','https://www.chiefdelphi.com/t/fun-ftc-biobuzz-content-thread/524050','2026','A',
    'BIOBUZZ 社区视频/内容聚合帖：Ri3D、build thread、队伍视频。',
    '找更多 BIOBUZZ 参考的入口；看社区在讨论什么（也可做评论区话题）。',
    'research/选题；评论区话题','参考观看（社区链接）')
add(G,C,'B站视频','6场比赛12座奖杯！FTC 19705 WXYZ 2025-26 赛季全纪录','Bilibili（队伍自制）','https://www.bilibili.com/video/BV1sYbR6gEB7/','2025','S',
    '中国 FTC 队伍 19705 WXYZ 的赛季纪录片：6 场/12 奖杯；真实队伍故事。',
    '赛季纪实的叙事：人、失败、比赛、奖杯；中文平台语感；不是“炫技”，是“经历”。',
    'N 的叙事/中文平台参考；M 的人味','参考观看（队伍版权，转载需授权）')
add(G,C,'B站视频','FTC 2025-2026 考古采样（Decode）比赛介绍【中文配音】','Bilibili（队伍 20827 制作）','https://www.bilibili.com/video/BV1ahYgzmEzG/','2025','B',
    'FIRST 官方游戏介绍的中文配音/字幕版；看游戏片如何讲规则。',
    '游戏片的规则表达；中文术语；色彩/节奏。',
    'N 的规则段；评论区科普','参考观看（搬运/版权归原方）')
add(G,C,'B站视频','BIOBUZZ 赛季“花朵”的组装教程','Bilibili（搬运 Andymark）','https://www.bilibili.com/video/BV1k8h76eEh3/','2026','B',
    'BIOBUZZ 场地“花朵”/蜂巢设施组装；看真实 FIELD 的颜色/结构。',
    '场景/道具/配色；如果要在视频里出现 FLOWER/HIVE，先看实物长什么样。',
    'M 的 field 镜头；N 的场景','参考观看（搬运/版权归原方）')
add(G,C,'B站视频','FTC #6626 UNCERTAINTY — Trailer’s Trailer','Bilibili（队伍自制）','https://www.bilibili.com/video/BV1NE411r7pV/','—','A',
    '中国 FTC 队伍 6626 的预告片；中文队宣的语气/节奏。',
    '学生队如何把“我们是谁/我们想做什么”讲得不像招新 PPT；中文预告片的情绪。',
    'M/L 的中文平台语气；N 的队宣','参考观看（队伍版权）')
add(G,C,'视频/帖','FRC Team 254 — 2025 Robot “Undertow” reveal','Team 254 / YouTube','https://www.youtube.com/watch?v=VsM3n2gduFI','2025','S',
    '顶级 FRC 队伍 254 的 2025 机器人 reveal；结构、音乐、节奏、队名。',
    '强队 reveal 的“开场—机器人—细节—队名”；声音与剪辑的完成度；不要抄镜头/音乐。',
    'L 的结构；S 的质感标准','参考观看（队伍版权）')
add(G,C,'视频/帖','FRC 971 Spartan Robotics 2026 robot reveal — “Mixtape”','Chief Delphi','https://www.chiefdelphi.com/t/frc-971-spartan-robotics-2026-robot-reveal-mixtape/515582','2026','S',
    '当前赛季顶级队伍 971 的 2026 reveal “Mixtape”；最新 reveal 形式。',
    '2026 年 reveal 的节奏/音乐/标题/“mixtape”概念；如何把机器人拍成“作品”。',
    'L 的最新参考；M 的“作品感”','参考观看（队伍版权）')
add(G,C,'视频/帖','Team 1678 Citrus Circuits — 2025 Robot “SubLime” reveal','Chief Delphi','https://www.chiefdelphi.com/t/1678-citrus-circuits-2025-robot-sublime/493150','2025','A',
    '1678 的 2025 机器人 reveal；同时提醒：reveal 也可能引发争议/撤回。',
    'reveal 的传播风险（画面/音乐/安全/形象）；发布前多一道审片。',
    'L 的 reveal 结构；风险检查','参考观看（队伍版权）')
add(G,C,'视频/帖','Citrus Circuits 2025 Season Recap','Chief Delphi','https://www.chiefdelphi.com/t/citrus-circuits-2025-season-recap/504242','2025','A',
    '1678 赛季 recap：设计→测试→比赛→世锦赛；队伍媒体团队作品。',
    '赛季 recap 的叙事线；如何把工程过程与比赛结果缝在一起。',
    'N 的 30s/赛季叙事','参考观看（队伍版权）')
add(G,C,'视频/采访','Behind the Bumpers — Team 4414 HighTide (REEFSCAPE)','FUN Robotics Network / YouTube','https://youtu.be/AK34whcAeC0','2025','A',
    '顶级队伍 4414 的机器人采访/展示；机构、策略、工程细节。',
    '“技术细节 + 人”的展示方式；采访式内容如何不闷；机器人动作/机构特写。',
    'N 的工程段；BTS 选题','参考观看（媒体/队伍版权）')
add(G,C,'视频/帖','FRC 2141 — 2025 Robot Reveal and Tech Binder','Chief Delphi','https://www.chiefdelphi.com/t/2141-2025-robot-reveal-and-tech-binder/501139','2025','B',
    '赛季后“晚到的 reveal”；轻松、玩音乐；Tech Binder 同步公开。',
    'reveal 也可以不端着：幽默/音乐/团队个性；技术文件与视频一起发。',
    'M 的轻松感；N 的 BTS','参考观看（队伍版权）')
add(G,C,'视频/帖','FRC 1323 MadTown Robot Reveal','Chief Delphi','https://www.chiefdelphi.com/t/1323-madtown-robot-reveal/495568','2025','B',
    '1323 的 reveal 讨论帖：机器人、策略、观众反馈。',
    '看观众怎么评价 reveal；哪些点会被夸/被吐槽。',
    'L 的观众视角；评论区研究','参考观看（社区）')
add(G,C,'赛事/游戏','FRC 2026 REBUILT game & season','FIRST Robotics BC','https://firstroboticsbc.org/2026-rebuilt-game-and-season/','2026','B',
    'FRC 2026 REBUILT：赛季主题/游戏/ kickoff；对照 FTC BIOBUZZ。',
    'FRC 的“主题/世界/视觉”如何影响赛季传播；BIOBUZZ 的“自然/蜂”是更独特的机会。',
    'N 的主题对照；M 的“赛季感”','参考观看（官方/协会资料）')
add(G,C,'搜索','YouTube 搜索：FTC 20106 HDKWA / BIOBUZZ','YouTube','https://www.youtube.com/results?search_query=FTC+20106+HDKWA+BIOBUZZ','—','B',
    '目前未确认 20106 的公开 YouTube 频道；先搜索，避免错过队内旧视频。',
    '如找到队内旧片，可做“before/after”或“成长线”；没有就自己建频道。',
    '账号矩阵/发布','搜索入口')

# ============================================================
# 参考片：中文平台 / 创作者 / 视觉
# ============================================================
C = '中文平台 / 创作者 / 视觉'
add(G,C,'B站频道','影视飓风 — Bilibili','影视飓风','https://space.bilibili.com/946974','—','S',
    '中国头部影视制作团队：产品/汽车广告、幕后、器材/流程、教程。',
    '高质感产品片/BTS/工程流程；看他们怎么把“制作过程”拍成内容；学习布光/声音/调色。',
    'S/L 的画面标准；BTS 选题','参考观看（版权归原方）')
add(G,C,'B站频道','老师好我叫何同学 — Bilibili','何同学','https://space.bilibili.com/163637592','—','S',
    '科技产品故事/体验/DIY；Apple 式叙事的中文代表。',
    '把一个产品/技术讲成故事；演示/情绪/金句；中文科技内容的“人味”。',
    'N/M 的叙事；中文文案','参考观看（版权归原方）')
add(G,C,'B站频道','极速拍档 — Bilibili','极速拍档','https://space.bilibili.com/25150941','—','A',
    '汽车文化/评测/公路/人物故事；速度与情绪。',
    '车/速度/人；如何拍“热爱”；不是只拍参数；中文汽车内容的语感。',
    'L 的情绪/车文化；N 的人物','参考观看（版权归原方）')
add(G,C,'B站视频','一分钟！中毒车内 BOSE 音响｜荣威 RX5 MAX','Bilibili（影视飓风 × 荣威）','https://www.bilibili.com/video/BV1k4411U7U2/','—','S',
    '1 分钟汽车产品片：声音是主角；耳机向；车内空间/材质/光。',
    '1 分钟产品片结构：一个核心体验（声音）→ 场景 → 细节 → 情绪落点；声音设计先行。',
    'M/S 的 1 分钟参考；声音系统','参考观看（品牌/制作方版权）')
add(G,C,'B站视频','好莱坞摄影大师，重现电影经典场面（荣耀 RobotPhone × F1/TRON）','Bilibili（荣耀）','https://www.bilibili.com/video/BV1x4gA6mEy9/','2026','S',
    '奥斯卡摄影指导 Claudio Miranda 用手机复刻《F1：狂飙飞车》/《创：战纪》画面；光影/运镜/幕后。',
    '手机也能拍出 F1 级光影；侧逆光/运动/镜头选择；如何用“限制”（手机）做卖点。',
    'L 的实拍参考；S 的光影','参考观看（品牌/制作方版权）')
add(G,C,'B站视频','何同学 × 石头 G30S Pro｜新品速览','Bilibili（石头科技）','https://www.bilibili.com/video/BV1E16KB7Ew4/','2026','A',
    '何同学式产品速览：技术卖点→场景演示→人；品牌合作片。',
    '把“越障技术”翻译成生活场景；演示/对比/节奏；产品片里的“人”。',
    'N/M 的产品叙事；演示设计','参考观看（品牌/创作者版权）')
add(G,C,'B站视频','这一定是全 B 站最牛的德国之行！（8KRAW 汽车旅行）','Bilibili（8KRAW）','https://www.bilibili.com/video/BV1MT421U7QP/','2024','A',
    '8KRAW 摄影师的德国汽车之旅：4K/8K、公路、森林、汽车。',
    '公路/汽车/自然光的质感；如何用环境衬托产品；旅行叙事。',
    'L 的公路/速度；N 的自然/宽阔','参考观看（创作者版权）')
add(G,C,'B站视频','耗时 6 年！5 个摄影师，把广西拍成了震撼级大片','Bilibili（8KRAW）','https://www.bilibili.com/video/BV1SmdbBuEhU/','2026','B',
    '8KRAW 长篇自然/人文摄影：色彩、耐心、尺度。',
    '自然色彩/光线/构图；如果做 BIOBUZZ 的“自然×机械”反差可参考；不要照搬镜头。',
    'N 的自然/色彩；S 的质感','参考观看（创作者版权）')
add(G,C,'B站图文','关于一条热门视频 背后的故事…（极速拍档）','Bilibili 专栏','https://www.bilibili.com/opus/766949883621933121','2023','S',
    '极速拍档把 vlog 改成“v电影”：人物先行、情绪爆发、好莱坞式爽片结构。',
    '“视频的重点是人”；从记录到电影；低谷→爆发的结构；不要只堆画面。',
    'N 的叙事结构；M 的人味','参考观看（创作者版权）')
add(G,C,'B站图文','一年更新 100 期！这一年我们是怎么做视频的？（影视飓风）','Bilibili 专栏','https://www.bilibili.com/opus/611886218089665256','2022','B',
    '影视飓风的制作流程/设备/团队/工作方法；真实 BTS。',
    '制作流程/分工/设备；如何把“怎么拍”做成内容；学生队的低成本替代。',
    '拍摄/剪辑流程；BTS 选题','参考观看（创作者版权）')
add(G,C,'设计参考','The Art of the Title','The Art of the Title','https://www.artofthetitle.com/','—','A',
    '片头/片尾/字幕设计档案；电影/剧集/品牌的 title sequence。',
    '片头/落版的字体、节奏、图形；找 5–10 个参考帧；不要照搬。',
    'S 的片头/落版；字体/版式','参考观看（版权归原方）')
add(G,C,'设计参考','Fonts In Use','Fonts In Use','https://fontsinuse.com/','—','A',
    '字体在实际设计中的应用档案；可按车型/品牌/年代搜索。',
    '字体搭配/字号/字距；找到“汽车/科技/运动”类型的字体用法。',
    'S 的字体系统；海报/封面','参考观看（版权归原方）')
add(G,C,'设计参考','Typeset in the Future','Typeset in the Future','https://typesetinthefuture.com/','—','B',
    '科幻/未来主义视觉语言（Apple/太空/界面/字体）分析。',
    '未来感从何而来：字体/网格/界面/留白；不要堆赛博霓虹。',
    'S 的视觉语言；HUD','参考观看（版权归原方）')
add(G,C,'灵感板','Savee','Savee','https://savee.it/','—','A',
    '视觉灵感收藏/情绪板；可按暗调/金属/汽车/排版搜索。',
    '收集 F1/Apple/机械/黑场/黄色参考；建立 30–50 张的 moodboard。',
    '拍摄/调色前的 moodboard','参考观看（版权归原方）')
add(G,C,'灵感板','Are.na','Are.na','https://www.are.na/','—','A',
    '研究型灵感收藏；可建频道/协作；适合做“视觉/叙事/品牌”研究。',
    '把“F1 发布片语法/Apple 产品片/蜂巢”分成三个 channel；团队共享。',
    'research/moodboard','参考观看（版权归原方）')
add(G,C,'设计作品','Behance','Behance','https://www.behance.net/','—','B',
    '设计师作品集：汽车/科技/品牌/动态设计。',
    '找 F1/汽车/科技 concept/海报/动态；学排版与视觉系统。',
    '海报/封面/视觉系统','参考观看（版权归原方）')
add(G,C,'视觉灵感','Cosmos','Cosmos','https://www.cosmos.so/','—','B',
    '视觉灵感/色彩/构图/材质；偏编辑/艺术方向。',
    '色彩/构图/材质；给“黑/花粉黄/信号蓝”找参考。',
    'moodboard/调色','参考观看（版权归原方）')
add(G,C,'界面参考','Mobbin','Mobbin','https://mobbin.com/','—','B',
    '移动端/网页 UI 模式库；科技产品界面/遥测/HUD 参考。',
    'HUD/数据卡/按钮/网格；不是直接抄，而是学信息层级。',
    'HUD/规格卡设计','参考观看（版权归原方）')
add(G,C,'品牌参考','Brand New (UnderConsideration)','UnderConsideration','https://www.underconsideration.com/brandnew/','—','B',
    '品牌识别/换标/视觉系统评论。',
    '队标/队名/落版的品牌感；避免“社团 PPT”感。',
    '队标/落版/品牌系统','参考观看（版权归原方）')
add(G,C,'品牌参考','The Brand Identity','The Brand Identity','https://the-brandidentity.com/','—','B',
    '品牌设计案例/访谈；视觉系统/字体/色彩。',
    '品牌系统的一致性；如何用一套色/字/图形贯穿所有物料。',
    '视觉系统/周边/封面','参考观看（版权归原方）')

# ============================================================
# 剪辑/导演/设计学习（频道）
# ============================================================
C = '剪辑 / 导演 / 设计学习'
for title, src, url, pri, why, borrow, use in [
 ('StudioBinder — YouTube','StudioBinder','https://www.youtube.com/@StudioBinder','A','镜头表/分镜/场面调度/电影语言；大量视频随笔。','镜头表、分镜、镜头运动、剪辑节奏；拍前 1 小时看一个视频就够。','拍摄/分镜/剪辑学习'),
 ('Every Frame a Painting — YouTube','Every Frame a Painting','https://www.youtube.com/@EveryFrameAPainting','A','剪辑/构图/视觉叙事经典分析。','如何用画面/剪辑讲故事；镜头为什么这样接。','分镜/剪辑思维'),
 ('This Guy Edits — YouTube','This Guy Edits','https://www.youtube.com/@ThisGuyEdits','A','剪辑实战/节奏/叙事；剪辑师视角。','切点/节奏/情绪；如何“剪掉”而不是“加上”。','剪辑/节奏'),
 ('Thomas Flight — YouTube','Thomas Flight','https://www.youtube.com/@ThomasFlight','A','电影/镜头/声音分析。','声音与画面的关系；氛围/留白。','剪辑/声音/分析'),
 ('Film Riot — YouTube','Film Riot','https://www.youtube.com/@FilmRiot','B','低成本拍摄/特效/后期技巧；实用。','0 预算拍法/特效；手机/单灯技巧。','低成本拍摄/后期'),
 ('Corridor Crew — YouTube','Corridor Crew','https://www.youtube.com/@CorridorCrew','B','VFX/视效 breakdown；看“假”是怎么做的。','VFX/合成/跟踪的思路；避免假动作/假画面。','VFX/合成参考'),
 ('School of Motion — YouTube','School of Motion','https://www.youtube.com/@SchoolofMotion','A','动态设计/关键帧/风格帧；Motion 教育。','动态图形/文字动画/节奏；HUD/标题的动效原则。','HUD/标题/动态设计'),
 ('The Futur — YouTube','The Futur','https://www.youtube.com/@TheFutur','A','设计/品牌/提案/定价；设计师视角。','怎么做提案/怎么讲设计；品牌/版式。','提案/品牌/版式'),
 ('PremiumBeat — YouTube','PremiumBeat','https://www.youtube.com/@PremiumBeat','B','音乐/剪辑/视频制作技巧。','音乐与剪辑的配合；版权音乐选择。','音乐/剪辑'),
 ('Artlist — YouTube','Artlist','https://www.youtube.com/@Artlist','B','音乐/创意/视频制作；品牌片案例。','授权音乐的使用/创意灵感。','音乐/创意'),
 ('Musicbed — YouTube','Musicbed','https://www.youtube.com/@Musicbed','B','音乐/电影感/品牌片；音乐与叙事。','选曲/情绪弧线。','音乐/叙事'),
 ('Aputure — YouTube','Aputure','https://www.youtube.com/@Aputure','A','灯光教学/产品布光/电影灯。','侧逆光/轮廓光/柔光/负补；产品布光。','布光/拍摄'),
 ('ARRI — YouTube','ARRI','https://www.youtube.com/@ARRI','B','电影摄影机/镜头/灯光；高规格制作。','镜头/色彩/画质；了解“电影感”的技术来源。','摄影/调色'),
 ('Cooke Optics — YouTube','Cooke Optics','https://www.youtube.com/@CookeOptics','B','镜头/“Cooke Look”；画面质感。','镜头/焦外/色彩；不要迷信设备，知道差别即可。','摄影/质感'),
 ('Video Copilot — YouTube','Video Copilot','https://www.youtube.com/@VideoCopilot','A','AE 教程/插件（Saber/Element 3D）；VFX。','AE 跟踪/发光/3D 字；如果做高阶版再学。','AE/高阶后期'),
]:
    add(G,C,'YouTube 频道',title,src,url,'—',pri,why,borrow,use,'参考观看（版权归原方）')

# ============================================================
# 素材：Stock 视频
# ============================================================
G = '素材'; C = 'Stock 视频'
stock = [
 ('Pexels — Videos','Pexels','https://www.pexels.com/videos/','S','免费视频素材库；Pexels License：免费商用、通常无需署名；不得转售/再分发原始素材。','搜索词：macro gear / servo motor / carbon fiber / metal factory / honeycomb / dark smoke / race car / robot arm；下载前看单条许可/人物品牌。','通用 B-roll/氛围/特写','免费可商用（Pexels License；看条款）'),
 ('Pixabay — Videos','Pixabay','https://pixabay.com/videos/','S','免费视频/动画；Pixabay Content License：免费商用、无需署名；不得再分发。','搜索词：gears / machine / technology / particles / ink / smoke / light rays / factory；避免 identifiable people/brands。','通用 B-roll/背景/纹理','免费可商用（Pixabay License；看条款）'),
 ('Mixkit — Free Stock Video','Mixkit','https://mixkit.co/free-stock-video/','S','免费视频/音效/音乐/模板；Mixkit License：免费商用，无需署名（欢迎署名）；不得再分发。','搜索词：technology / machine / metal / abstract / city / car；适合做转场/背景/光效。','通用 B-roll/转场/背景','免费可商用（Mixkit License）'),
 ('Coverr','Coverr','https://coverr.co/','A','免费视频素材；偏生活方式/城市/自然/科技。','搜索词：workshop / technology / dark / light / abstract。','背景/氛围','免费可商用（看单条/条款）'),
 ('Videvo','Videvo','https://www.videvo.net/','A','免费/付费视频、动态图形、音效；部分免费需署名。','搜索词：gear / robot / technology / particle / smoke；下载前看单条 license。','动态图形/背景/音效','免费/付费；看单条许可'),
 ('Mazwai','Mazwai','https://mazwai.com/','B','精选电影感免费视频；多为 CC BY（需署名）。','搜索词：machine / industry / dark / abstract / car。','电影感 B-roll','免费；多为 CC BY（需署名，看单条）'),
 ('Vidsplay','Vidsplay','https://www.vidsplay.com/','B','免费视频素材；覆盖自然/城市/科技。','搜索词：gears / light / smoke / factory。','背景/氛围','免费；看单条'),
 ('Videezy','Videezy','https://www.videezy.com/','B','免费/付费视频、AE 模板；免费素材通常需署名。','搜索词：technology / metal / gears / particles / light。','B-roll/模板','免费需署名/付费；看单条'),
 ('Life of Vids','Life of Vids','https://www.lifeofvids.com/','B','免费视频；偏生活/城市/自然。','搜索词：workshop / light / nature / people（需肖像）。','氛围/人味','免费；看单条'),
 ('Artgrid','Artgrid','https://artgrid.io/','S','订阅制电影感素材；机械/科技/汽车/工厂/自然；可商用（看订阅条款）。','搜索词：industrial / macro / technology / automotive / dark studio / smoke。','高质量 B-roll/S 版空镜','付费可商用（看订阅条款）'),
 ('Storyblocks','Storyblocks','https://www.storyblocks.com/','A','订阅制视频/音频/模板；可商用（看条款）。','搜索词：machine / gear / race / light / abstract / factory。','B-roll/模板/音乐','付费可商用（看条款）'),
 ('Envato Elements','Envato Elements','https://elements.envato.com/','A','订阅制视频/音乐/音效/模板/字体；Elements License。','搜索词：technology / car / gear / HUD / titles / light leak。','模板/音乐/素材一站式','付费可商用（Elements License）'),
 ('Motion Array','Motion Array','https://motionarray.com/','A','订阅制 AE/PR 模板、视频、音乐；可商用（看条款）。','搜索词：tech opener / HUD / cinematic titles / light / gear。','AE/PR 模板/B-roll','付费可商用（看条款）'),
 ('Pond5','Pond5','https://www.pond5.com/','A','按条/订阅的视频/音乐/音效；授权类型多。','搜索词：gear macro / servo / robot / race / smoke；看清 rights。','特定镜头/音效/音乐','付费（看单条许可）'),
 ('Shutterstock','Shutterstock','https://www.shutterstock.com/','B','大型版权素材库；按条/订阅；适合找精确参考。','搜索词：mechanical gear / robotic arm / dark factory / light rays。','特定镜头/参考','付费（看单条许可）'),
 ('Getty Images','Getty Images','https://www.gettyimages.com/','B','高端版权素材/新闻图片；贵；适合找“大片感”的参考。','搜索词：F1 / pit crew / factory / robot / dark studio；不要直接买来伪装新闻。','参考/高预算镜头','付费（权利管理，价格高）'),
 ('Adobe Stock','Adobe Stock','https://stock.adobe.com/','B','Adobe 生态素材/模板/音乐；可商用（看条款）。','搜索词：technology / gears / robot / dark / particles。','B-roll/模板','付费（看条款）'),
 ('Filmsupply','Filmsupply','https://www.filmsupply.com/','A','电影感广告素材/定制；高质感汽车/科技/人物。','看“广告级”镜头/调色；如预算有限只参考。','质感参考/高预算 B-roll','付费可商用（看条款）'),
 ('Dissolve','Dissolve','https://dissolve.com/','B','电影感 stock 视频；适合找特定氛围。','搜索词：industrial / automotive / smoke / macro / light。','氛围/特定镜头','付费（看条款）'),
 ('ActionVFX','ActionVFX','https://www.actionvfx.com/','A','VFX 素材：烟雾/火花/碎片/爆炸/枪火（不要用于“武器”表达）。','可用：烟雾/尘埃/碎片/光效；不要用爆炸/枪火把机器人拍成武器。','氛围/粒子/合成','付费/部分免费；看许可'),
 ('ProductionCrate','ProductionCrate','https://www.productioncrate.com/','A','VFX/音效/3D/模板；免费+付费。','搜索词：smoke / particles / sparks / lens flare / HUD / whoosh。','VFX/音效/转场','免费/付费；看单条'),
 ('RocketStock','RocketStock','https://www.rocketstock.com/','B','免费/付费视频/模板/音效；偏科技/抽象。','搜索词：tech / glitch / particles / light / HUD。','背景/转场','免费/付费；看单条'),
 ('NASA Image and Video Library','NASA','https://images.nasa.gov/','B','NASA 公共领域视频/图片；太空/科技/地球/火箭。','可用：太空/地球/科技纹理；NASA 不背书；不要用 NASA logo 暗示合作。','科技/太空背景；S 的“宇宙”尺度','公共领域（遵守 NASA 使用指南）'),
 ('Wikimedia Commons','Wikimedia Commons','https://commons.wikimedia.org/','B','公共领域/CC 图片/视频；适合找真实机械/场馆/历史素材。','搜索词：gear / factory / robot / F1；逐条看许可证/署名。','特定参考/历史素材','CC/公共领域（看单条）'),
 ('Internet Archive','Internet Archive','https://archive.org/','B','档案视频/音频/网页；部分为公共领域或 CC。','找老工业/科技/广告片参考；逐条看许可；不要用版权片。','参考/档案素材','公共领域/CC（看单条）'),
]
for name,src,url,pri,why,search,use,rights in stock:
    add(G,C,'素材站',name,src,url,'—',pri,why,search,use,rights)

# ============================================================
# 音乐
# ============================================================
G = '音乐'; C = '音乐'
music = [
 ('Artlist','Artlist','https://artlist.io/','S','订阅制音乐/音效；适合电影/科技/品牌片；可商用（看订阅/平台条款）。','搜索：hybrid trailer / cinematic electronic / tech pulse / tension / sport / minimal tech；S 版 120–128 BPM，L 版更冲。','S/L 的 BGM；品牌片','付费可商用（看订阅条款）'),
 ('Epidemic Sound','Epidemic Sound','https://www.epidemicsound.com/','S','订阅制音乐/音效；社交/YouTube 常用；频道白名单/商业条款。','搜索：cinematic trailer / hybrid / electronic / tension / minimal technology；注意频道/平台授权。','S/L/M 的 BGM','付费可商用（看条款/白名单）'),
 ('Musicbed','Musicbed','https://www.musicbed.com/','S','高品质电影/品牌音乐；适合“高级感/情绪”。','搜索：cinematic / hybrid / ambient / tech / emotional；30s 导演版更合适。','N 的叙事；S 的收束','付费可商用（看条款）'),
 ('Soundstripe','Soundstripe','https://www.soundstripe.com/','A','订阅制音乐/音效；YouTube/社交/客户项目。','搜索：cinematic / electronic / trailer / tech / minimal。','S/L 的 BGM','付费可商用（看条款）'),
 ('AudioJungle','AudioJungle','https://audiojungle.net/','A','按曲购买；项目许可分类型；曲库巨大。','搜索：hybrid trailer / technology / cinematic sport / minimal tech；看项目许可。','特定风格 BGM','付费（看项目许可）'),
 ('PremiumBeat','PremiumBeat','https://www.premiumbeat.com/','A','按曲/订阅；高质量预告片/科技/品牌音乐。','搜索：hybrid / trailer / tech / cinematic / sport。','S/L 的 BGM','付费（看许可）'),
 ('Uppbeat','Uppbeat','https://uppbeat.io/','A','免费+付费；免费需署名/有限制（不能用于客户/付费广告）；适合学生队。','搜索：cinematic / technology / trailer / minimal；免费曲目要在片尾/简介署名；看 free license。','S/M 的低预算 BGM','免费需署名/付费；看条款'),
 ('Pixabay Music','Pixabay','https://pixabay.com/music/','A','免费音乐；Pixabay License；免费商用，无需署名；不得再分发。','搜索：cinematic / electronic / technology / trailer / ambient；质量参差，需筛。','S/M 的低预算 BGM','免费可商用（Pixabay License）'),
 ('Chosic','Chosic','https://www.chosic.com/free-music/','B','免费音乐聚合；CC/署名要求因曲而异。','搜索：cinematic / technology / trailer / ambient；逐曲看许可/署名。','低预算 BGM','免费/CC（逐曲看许可）'),
 ('Free Music Archive','FMA','https://freemusicarchive.org/','B','CC 音乐库；风格多；逐曲看 CC BY/ BY-NC。','搜索：electronic / cinematic / experimental / ambient；注意 NC（不可商用）限制。','低预算/实验 BGM','CC（逐曲看许可）'),
 ('Bensound','Bensound','https://www.bensound.com/','B','免费需署名；付费可免署名/商用；曲风偏企业/科技。','搜索：technology / cinematic / corporate / electronic；免费版看署名要求。','低预算 BGM','免费需署名/付费'),
 ('YouTube Audio Library','YouTube Studio','https://www.youtube.com/audiolibrary','A','YouTube 免费音乐/音效；仅限 YouTube 使用；部分需署名。','适合 YouTube Shorts；不要拿到抖音/视频号/B站使用；看“attribution”标记。','YouTube 版 BGM','免费（仅 YouTube；看署名）'),
 ('剪映音乐库','剪映专业版','https://www.capcut.cn/','A','剪映内置音乐/音效；使用受平台条款限制；跨平台需确认。','剪映内可搜：科技/燃/预告/节奏/机械；发布抖音/视频号前看曲库授权范围。','抖音/视频号快速版','平台内使用（看剪映条款）'),
 ('抖音音乐库','抖音','https://www.douyin.com/','A','抖音站内音乐；仅站内使用；跨平台/商业用途需确认。','站内发布可用热门/推荐音乐；B站/官网版另选授权曲。','抖音发布','平台内使用（看平台条款）'),
 ('爱给网','爱给网','https://www.aigei.com/','B','中文素材/音乐/音效站；免费/付费混合；逐条看许可。','搜索：科技 / 机械 / 预告 / 节奏 / 音效；注意“免费”不等于可商用。','中文低预算素材','免费/付费；逐条看许可'),
 ('F1 电影原声（Hans Zimmer）— B站参考','Bilibili（参考）','https://www.bilibili.com/video/BV1zPaT6vExE/','B','《F1：狂飙飞车》原声的“速度/心跳/电子+管弦”分析；仅作听感参考。','听结构：心跳脉冲/持续低音/电子推高/管弦爆发；不要用原曲。','L 的音乐结构参考','仅参考，不可商用/不可用原曲'),
]
for name,src,url,pri,why,search,use,rights in music:
    add(G,C,'音乐站/曲库',name,src,url,'—',pri,why,search,use,rights)

# ============================================================
# 音效
# ============================================================
G = '音效'; C = '音效 / SFX'
sfx = [
 ('Freesound','Freesound','https://freesound.org/','S','CC0/CC BY/CC BY-NC 音效库；质量参差但量大。','搜索：servo / motor whir / flywheel / gear / ratchet / metal impact / ball bounce / riser / whoosh / camera shutter；逐条看许可/署名；避开 NC。','机械/球/伺服/转场/环境','CC0/CC BY/CC BY-NC（逐条看）'),
 ('Pixabay Sound Effects','Pixabay','https://pixabay.com/sound-effects/','S','免费音效；Pixabay License；免费商用。','搜索：servo / machine / metal / whoosh / riser / impact / ball；免费商用。','通用音效','免费可商用（Pixabay License）'),
 ('Mixkit Sound Effects','Mixkit','https://mixkit.co/free-sound-effects/','A','免费音效；Mixkit License；免费商用。','搜索：whoosh / impact / tech / camera / machine。','转场/UI/环境','免费可商用（Mixkit License）'),
 ('Zapsplat','Zapsplat','https://www.zapsplat.com/','A','免费/付费音效；免费需署名；Gold 免署名。','搜索：servo / motor / gear / metal / riser / impact / whoosh；免费版看署名。','机械/转场/环境','免费需署名/付费'),
 ('Soundly','Soundly','https://www.soundly.com/','A','音效管理/搜索；免费+付费；适合找机械/影视音效。','搜索：servo / motor / metal / industrial / cinematic；看单个音效许可。','机械/影视感','免费/付费；看单条'),
 ('Boom Library','Boom Library','https://www.boomlibrary.com/','A','高端音效包；机械/金属/电影感；付费。','看：Mechanical / Cinematic / Trailer / Metal；预算有限只用参考。','高端机械/预告音效','付费（看许可）'),
 ('Artlist SFX','Artlist','https://artlist.io/sound-effects','A','订阅制音效；与音乐同一平台；适合一站式。','搜索：servo / motor / robot / metal / riser / impact / whoosh。','机械/转场/环境','付费可商用（看条款）'),
 ('Epidemic Sound SFX','Epidemic Sound','https://www.epidemicsound.com/sound-effects/','B','订阅制音效；与音乐同平台。','搜索：machine / servo / metal / whoosh / riser / tech。','通用/转场','付费可商用（看条款）'),
 ('ActionVFX','ActionVFX','https://www.actionvfx.com/','B','VFX/音效；烟雾/火花/碎片；不要用爆炸/枪火做“武器”表达。','搜索：smoke / dust / debris / spark / whoosh；选“氛围”不选“武器”。','氛围/合成','付费/部分免费'),
 ('ProductionCrate','ProductionCrate','https://www.productioncrate.com/','B','免费/付费音效/VFX/模板；适合做 whoosh/riser/HUD。','搜索：whoosh / riser / impact / UI / sci-fi；看许可。','转场/UI/氛围','免费/付费；看单条'),
 ('爱给网 音效','爱给网','https://www.aigei.com/sound/','A','中文音效/素材；免费/付费；逐条看许可。','搜索：机械 / 伺服 / 金属 / 转场 / 科技；注意商用授权。','中文低预算音效','免费/付费；逐条看许可'),
 ('耳聆网','耳聆网','https://www.ear0.com/','A','中文 CC 音效/环境声社区；适合环境/机械/自然。','搜索：机械 / 电机 / 齿轮 / 球场 / 环境；逐条看 CC 许可/署名。','环境/真实感','CC（逐条看；常需署名）'),
 ('剪映音效库','剪映专业版','https://www.capcut.cn/','S','剪映内置音效：机械/科技/转场/UI/氛围；使用受平台条款限制。','搜索：科技 / 机械 / 转场 / 重音 / 电流 / 电机；快速剪片首选；跨平台看授权。','快速版/抖音/视频号','平台内使用（看剪映条款）'),
]
for name,src,url,pri,why,search,use,rights in sfx:
    add(G,C,'音效站',name,src,url,'—',pri,why,search,use,rights)

# ============================================================
# 字体
# ============================================================
G = '字体'; C = '字体（商用许可需复核）'
fonts = [
 ('Google Fonts','Google','https://fonts.google.com/','S','大量 OFL 开源字体；免费商用；保留 OFL 许可。','首选：Barlow Condensed / Bebas Neue / IBM Plex Mono / Inter / JetBrains Mono / Space Grotesk。','英文标题/HUD/正文','OFL 1.1（免费商用；保留许可）'),
 ('Barlow Condensed','Google Fonts','https://fonts.google.com/specimen/Barlow+Condensed','S','窄体、硬朗、运动感；F1/科技标题的好选择；OFL。','用 ExtraBold/Italic 做大标题；“APEX / POLLINATOR / 20106”；字距 +2–4%。','S/L/M 的主标题','OFL 1.1'),
 ('Bebas Neue','Google Fonts','https://fonts.google.com/specimen/Bebas+Neue','S','全大写窄体；冲击力强；免费商用；OFL。','用于大数字/短标题；不要全片小字都用；字距 +3–6%。','S/L 的标题/数字','OFL 1.1'),
 ('IBM Plex Mono','Google Fonts','https://fonts.google.com/specimen/IBM+Plex+Mono','S','等宽、技术/遥测感；适合 HUD/规格卡；OFL。','“3,500 RPM / 3% DIP / ~300 MS / TURRET // LOCK”；字距 +8–12%。','HUD/规格卡/角标','OFL 1.1'),
 ('Inter','Google Fonts','https://fonts.google.com/specimen/Inter','A','中性、清晰、Apple 式现代感；OFL。','正文/落版/字幕；不要用太多字重。','正文/落版','OFL 1.1'),
 ('JetBrains Mono','Google Fonts','https://fonts.google.com/specimen/JetBrains+Mono','A','程序员/遥测感等宽；OFL。','HUD/数字/代码屏幕；比 IBM Plex Mono 更“工程”。','HUD/数字','OFL 1.1'),
 ('Space Grotesk','Google Fonts','https://fonts.google.com/specimen/Space+Grotesk','A','现代科技感；OFL。','替代 Inter 做科技正文/副标题。','副标题/正文','OFL 1.1'),
 ('MiSans（小米）','Xiaomi','https://hyperos.mi.com/font/','S','官方宣布免费商用；现代中文黑体；多字重。','中文主标题/字幕；“蜂忙不息 · 20106”；发布前看官方许可页。','中文标题/字幕','免费商用（官方声明；保留许可页）'),
 ('HarmonyOS Sans（华为）','Huawei','https://developer.huawei.com/consumer/cn/design/resource/','A','华为官方字体；可免费商用（看官方条款）；现代中文黑体。','中文标题/正文；跨平台；保留许可页。','中文标题/字幕','免费商用（官方条款；复核）'),
 ('阿里巴巴普惠体','Alibaba','https://www.alibabafonts.com/','A','官方免费商用；字重多、覆盖广；适合中文正文/标题。','中文正文/落版；免费商用；保留许可。','中文正文/落版','免费商用（官方声明）'),
 ('思源黑体 / Source Han Sans','Adobe','https://github.com/adobe-fonts/source-han-sans','S','OFL 开源；覆盖广、字重全；可商用。','中文标题/正文；备选 MiSans；注意文件体积。','中文标题/正文','OFL 1.1'),
 ('得意黑 / Smiley Sans','Atelier Anchor','https://github.com/atelier-anchor/smiley-sans','B','OFL 开源；窄斜、有个性；适合标题/海报。','中文大标题/海报；“蜂巢顶点/蜂忙不息”；不要整片正文。','中文标题/海报','OFL 1.1'),
 ('霞鹜文楷 / LXGW WenKai','LXGW','https://github.com/lxgw/LxgwWenKai','B','OFL 开源；人文/手写感；适合叙事/温暖段落。','N 的人味段/引语；不要与硬核科技标题混用。','叙事字幕/引语','OFL 1.1'),
]
for name,src,url,pri,why,search,use,rights in fonts:
    add(G,C,'字体',name,src,url,'—',pri,why,search,use,rights)

# ============================================================
# 工具 / 模板 / 插件
# ============================================================
G = '工具'; C = '软件 / 模板 / 插件 / AI'
tools = [
 ('剪映专业版','ByteDance','https://www.capcut.cn/','S','本机已装；一日交付首选；关键帧/曲线变速/智能补帧/调色/文字/音效/踩点。','S/M 主剪；L 也能剪；模板/特效要克制；导出 1080×1920/30fps。','剪辑/调色/字幕/音效','免费（部分素材/会员付费；看条款）'),
 ('DaVinci Resolve','Blackmagic Design','https://www.blackmagicdesign.com/products/davinciresolve','S','免费版足够：剪辑/调色/Fusion/混音；电影感 LUT/降噪。','16:9 导演版/高阶调色；Kodak 2383/LUT；Fusion HUD。','高阶调色/合成/混音','免费版可用；Studio 付费'),
 ('Adobe Premiere Pro','Adobe','https://www.adobe.com/products/premiere.html','A','专业剪辑；与 AE/PS 联动；适合 16:9 导演版。','多轨/嵌套/字幕；如果团队已有 Adobe 就用。','高阶剪辑','付费订阅'),
 ('Adobe After Effects','Adobe','https://www.adobe.com/products/aftereffects.html','A','跟踪/合成/3D 字/HUD/粒子；高阶质感。','跟踪 20106/转塔；照片 2.5D 视差；HUD；不要过度。','高阶特效/HUD','付费订阅'),
 ('Topaz Video AI','Topaz Labs','https://www.topazlabs.com/topaz-video-ai','A','放大/补帧/降噪；可救 960×540 原片/照片。','把原片放大到 1080p/4K、补帧；不要指望救回细节；先试 10s。','旧素材修复/放大','付费（试用）'),
 ('Video Copilot Saber','Video Copilot','https://www.videocopilot.net/tutorials/saber/','S','免费 AE 插件：能量光束/描边/光剑；做 HUD/线条/光效。','给 20106 轮廓/光线/转场加“光”；克制；不要全片霓虹。','AE 光效/HUD','免费（AE 插件）'),
 ('Deep Glow','AEScripts','https://aescripts.com/deep-glow/','A','AE 高质量发光/光晕；让金属高光/灯带更“贵”。','高光/灯带/标题发光；不要过曝；与颗粒/暗角搭配。','AE 发光/质感','付费（AE 插件）'),
 ('Element 3D','Video Copilot','https://www.videocopilot.net/products/element3d/','B','AE 3D 建模/挤出/材质；可做 20106 立体字/机械件。','20106 立体字/机械结构；时间不够不要碰。','AE 3D 字/产品','付费（AE 插件）'),
 ('Trapcode Suite','Red Giant','https://www.redgiant.com/products/trapcode-suite/','B','Particular/Form 等粒子/3D 效果；烟雾/粒子/线条。','粒子/蜂群/粉尘；不要粒子暴雨；与实拍合成要克制。','AE 粒子/氛围','付费'),
 ('Red Giant Universe','Red Giant','https://www.redgiant.com/products/universe/','B','AE/PR 滤镜/转场/光效/胶片；快速风格化。','胶片颗粒/光晕/色散；不要模板感。','AE/PR 调色/风格化','付费'),
 ('Duik','Rainbox Lab','https://rainboxlab.org/tools/duik/','B','AE 角色绑定/动画；如果做卡通蜂/吉祥物。','不推荐本项目用卡通蜂；如做幕后/花絮可玩。','AE 角色动画','免费/开源'),
 ('Flow','AEScripts','https://aescripts.com/flow/','A','AE 缓动曲线预设；让关键帧更自然。','标题/光扫/镜头移动的缓动；不要机械线性。','AE 动画','付费（有免费试用）'),
 ('Ease and Wizz','AEScripts','https://aescripts.com/ease-and-wizz/','A','AE 缓动/表达式；方便做自然运动。','标题/滑入/镜头曲线；不要弹跳。','AE 动画','免费/付费（看页面）'),
 ('AEJuice','AEJuice','https://aejuice.com/','B','AE 预设/插件/素材；特效/转场/音效。','找光效/粒子/转场；挑 1–2 个用，不要套模板。','AE 预设/素材','免费+付费'),
 ('Motion Bro','Motion Bro','https://motionbro.com/','B','AE/PR 预设/模板；打字/转场/特效。','HUD/文字/转场；用前改到自己的字体/颜色。','AE/PR 模板','免费+付费'),
 ('Mister Horse','Mister Horse','https://misterhorse.com/','B','PR/AE 动画预设/模板；标题/转场。','标题/下三分之一；克制。','PR/AE 模板','免费+付费'),
 ('Film Impact','Film Impact','https://www.filmimpact.com/','B','PR 转场/特效插件；流畅转场。','不要花哨转场；只用一个“黑场/叠化”即可。','PR 转场','付费'),
 ('Figma','Figma','https://www.figma.com/','A','做 HUD/规格卡/海报/分镜/Key Art；团队协作。','画 1080×1920 的 HUD PNG、分镜、封面；导出透明 PNG。','HUD/分镜/封面','免费/付费'),
 ('Canva','Canva','https://www.canva.com/','A','模板/字体/图形；快速做封面/字幕/简单 HUD。','封面/社媒图/简单信息图；不要用“科技模板”堆满。','封面/社媒图','免费/付费'),
 ('Photopea','Photopea','https://www.photopea.com/','A','网页版 PS；抠图/修图/合成/调色。','做 20106 蓝牌/机器人局部抠图、封面、调色；免费。','图片处理/封面','免费（广告支持）'),
 ('Audacity','Audacity','https://www.audacityteam.org/','A','免费音频编辑/降噪/剪辑/混音。','处理真声/飞轮声/环境声；降噪/淡入淡出/响度；导出 WAV。','音频处理','免费/开源'),
 ('HandBrake','HandBrake','https://handbrake.fr/','A','视频转码/压缩/裁剪；批量。','交付前转 H.264/码率；不要多次转码；备份母版。','转码/交付','免费/开源'),
 ('OBS Studio','OBS','https://obsproject.com/','B','录屏/录机位/直播；可录调参界面。','录代码/遥测/花絮；注意隐私（Wi-Fi/账号/学号）。','录屏/花絮','免费/开源'),
 ('Runway','Runway','https://runwayml.com/','B','AI 视频/图像/生成；可做抽象蜂巢/粒子/氛围背景。','只做抽象背景/纹理；不要伪造机器人动作/命中/队员；注意版权/平台标注。','AI 背景/氛围（谨慎）','付费/试用；看条款'),
 ('Kling（可灵）','Kling AI','https://klingai.com/','B','AI 视频；中文可用；可做氛围/概念镜头。','只做抽象/氛围；不要生成“机器人真的发射/命中”冒充实拍；标注 AI。','AI 氛围（谨慎）','付费/试用；看条款'),
 ('Google Veo','Google DeepMind','https://deepmind.google/technologies/veo/','B','AI 视频生成；高质量；但不可控/版权/标注。','只做背景/概念；不要伪造事实；注意平台/学校规定。','AI 氛围（谨慎）','付费/有限访问；看条款'),
 ('ElevenLabs','ElevenLabs','https://elevenlabs.io/','B','AI 配音/声音克隆；可做英文 VO。','只做临时 VO/placeholder；最终用队员真声；如用需标注；不要克隆他人声音。','VO（谨慎）','付费/试用；看条款'),
 ('Midjourney','Midjourney','https://www.midjourney.com/','B','AI 图像；可做 moodboard/概念海报/蜂巢纹理。','做 moodboard/海报概念；不要冒充真实照片；注意版权/风格；不要生成官方 logo。','概念图/moodboard','付费；看条款'),
]
for name,src,url,pri,why,search,use,rights in tools:
    add(G,C,'工具/插件',name,src,url,'—',pri,why,search,use,rights)

# ============================================================
# 官方资料 / 事实 / 品牌
# ============================================================
G = '官方资料'; C = '官方事实 / 品牌 / 合规'
official = [
 ('Mercedes-AMG PETRONAS F1 Team','Mercedes-AMG F1','https://www.mercedesamgf1.com/','S','官方车队新闻/车型/发布片；2026 W17/W15/AMG ONE 等参考来源。','看发布片/技术文；不要下载/搬运官方视频/图片/logo。','参考/事实','参考观看（官方版权）'),
 ('Formula 1','Formula 1','https://www.formula1.com/','S','官方赛事/规则/teaser/围场内容；2026 新规与 season launch。','看发布节奏/技术解释/赛季叙事；不要用 F1 官方 logo/画面/音乐。','参考/事实','参考观看（官方版权）'),
 ('Apple Newsroom','Apple','https://www.apple.com/newsroom/','S','Apple 官方新闻稿/图片/发布信息；产品语言/设计哲学。','学文案/产品语言；不要搬运图文/视频/logo。','文案/产品语言','参考（官方版权）'),
 ('FIRST Brand & Logo Files','FIRST','https://www.firstinspires.org/brand/logos-guidelines','S','FIRST/FTC 官方 logo/品牌规范；落版/队标使用。','静态、未修改使用；不改变颜色/比例；不与其他符号/文字组合；不暗示官方背书。','落版/队标/合规','官方资料（按规范使用）'),
 ('FIRST Brand & Assets','FIRST','https://www.firstinspires.org/about/brand','S','FIRST 品牌资产/规范入口；队标/赛季 logo/媒体资源。','下载官方素材；先读规范；保留来源。','落版/品牌','官方资料（按规范使用）'),
 ('FIRST CANOPY 2027 Brand Guide','FIRST','https://www.firstinspires.org/hubfs/web/brand/season/2027/downloads/first-canopy-brandguide.pdf','S','2027 赛季品牌指南；赛季 logo/名称/“不得动画化/变形/组合”等规则。','落版用静态官方 logo；不要给 BIOBUZZ logo 加动画/改色；队标另做。','落版/合规','官方资料（按规范使用）'),
 ('FTC Game & Season Materials (BIOBUZZ)','FIRST','https://ftc-resources.firstinspires.org/ftc/game','S','BIOBUZZ 官方 game animation、field tour、manual、Team Updates。','核对 40/8+8/20、30s+8s+2min 等事实；看游戏动画的视觉/叙事；不要搬运。','N/M 的事实；评论区科普','官方资料（参考；动画版权归 FIRST）'),
 ('BIOBUZZ Competition Manual','FIRST','https://ftc-resources.firstinspires.org/ftc/game/manual?season=biobuzz','S','官方手册；规则/得分/场地/术语的最终依据。','任何规则数字/术语以手册为准；片尾/评论区写“以官方手册为准”；引用 Section 10。','所有文案的事实核查','官方资料（可引用事实）'),
 ('FTC Event Web — Team 20106','FIRST','https://ftc-events.firstinspires.org/team/20106','S','20106 / HDKWA / 北京 / 2021 新秀；官方队伍记录。','只写可核实身份；不编造奖项/成绩；发布前与队长核对。','所有版本的事实','官方资料（可引用事实）'),
 ('FIRST BIOBUZZ Press Release','FIRST','https://www.firstinspires.org/about/press-room/first-tech-challenge-teams-to-draw-inspiration-from-the-natural-world-during-biobuzz-presented-by-rtx','A','官方新闻稿：自然世界/生物多样性/传粉者主题；120,000+ 学生。','把“蜂/授粉/生物多样性”作为赛季叙事；引用官方主题。','N 的概念/公关稿','官方资料（可引用事实）'),
 ('FTC Kickoff — BIOBUZZ','FIRST','https://www.firstinspires.org/community-blog/kickoff-of-biobuzz-is-almost-here','A','BIOBUZZ kickoff/直播信息；赛季时间线。','了解赛季节点/发布时机；不要编造赛程。','发布时机/赛季背景','官方资料（参考）'),
 ('Mercedes-Benz Media','Mercedes-Benz','https://media.mercedes-benz.com/','B','官方媒体库/新闻图片/视频（记者/媒体使用）；学生队仅作参考。','看官方图/发布物料；不可直接用于队宣；如需使用先联系官方/看条款。','参考/媒体资料','参考（官方版权；媒体使用条款）'),
]
for name,src,url,pri,why,search,use,rights in official:
    add(G,C,'官方页面',name,src,url,'—',pri,why,search,use,rights)

# ============================================================
# 搜索入口
# ============================================================
G = '搜索入口'; C = '搜索入口 / 检索词'
searches = [
 ('YouTube — F1 car launch film','YouTube','https://www.youtube.com/results?search_query=Mercedes+F1+car+launch+film','S','找更多 F1/奔驰/AMG 发布片；加年份/车队名。','搜索词：Mercedes F1 car launch film / W17 launch / W15 launch / F1 2026 regulations / F1 launch film breakdown。','参考片扩展','搜索入口'),
 ('YouTube — Apple product film','YouTube','https://www.youtube.com/results?search_query=Apple+product+film+launch','S','找 Apple 产品片/发布会开场/产品影片。','搜索词：Apple product film / iPhone launch film / Mac Pro film / Vision Pro film / Apple event opening。','参考片扩展','搜索入口'),
 ('YouTube — product film breakdown','YouTube','https://www.youtube.com/results?search_query=product+film+breakdown+lighting','A','找产品片/汽车广告的灯光/剪辑/幕后拆解。','搜索词：product film breakdown / car commercial lighting / Apple ad breakdown / F1 launch film breakdown / cinematic product video。','学习/拆解','搜索入口'),
 ('YouTube — FTC/FRC reveal','YouTube','https://www.youtube.com/results?search_query=FRC+robot+reveal+2026','A','找最新 FRC/FTC 队伍 reveal 与赛事片。','搜索词：FRC robot reveal 2026 / FRC 971 reveal / FRC 254 reveal / FTC robot reveal BIOBUZZ / FTC reveal 2026。','参考片扩展','搜索入口'),
 ('Bilibili — 奔驰 F1 宣传片','Bilibili','https://search.bilibili.com/all?keyword=%E5%A5%94%E9%A9%B0+F1+%E5%AE%A3%E4%BC%A0%E7%89%87','S','中文可访问的奔驰/F1 发布片/广告/混剪。','搜索词：奔驰 F1 宣传片 / W17 发布会 / W15 发布 / F1 2026 新规 / AMG 广告。','中文参考','搜索入口'),
 ('Bilibili — 苹果产品片','Bilibili','https://search.bilibili.com/all?keyword=%E8%8B%B9%E6%9E%9C+%E4%BA%A7%E5%93%81%E7%89%87','A','中文可访问的 Apple 产品片/发布会/广告/拆解。','搜索词：苹果 产品片 / iPhone 15 Pro 钛金属 / Apple 发布会 开场 / 苹果 广告 合集。','中文参考','搜索入口'),
 ('Bilibili — FTC 机器人宣传片','Bilibili','https://search.bilibili.com/all?keyword=FTC+%E6%9C%BA%E5%99%A8%E4%BA%BA+%E5%AE%A3%E4%BC%A0%E7%89%87','A','中文 FTC/FRC 队宣/reveal/赛季片。','搜索词：FTC 机器人 宣传片 / FRC reveal / BIOBUZZ / 蜂忙不息 / 机器人 队宣。','中文社区参考','搜索入口'),
 ('Bilibili — 机械美学/卡点','Bilibili','https://search.bilibili.com/all?keyword=%E6%9C%BA%E6%A2%B0%E7%BE%8E%E5%AD%A6+%E5%8D%A1%E7%82%B9','B','中文机械/科技/卡点/超燃混剪参考。','搜索词：机械美学 卡点 / 科技 卡点 / 引擎 混剪 / 机器人 燃向 / 产品片 质感。','节奏/剪辑参考','搜索入口'),
 ('Bilibili — 影视飓风/何同学/极速拍档','Bilibili','https://search.bilibili.com/all?keyword=%E5%BD%B1%E8%A7%86%E9%A3%93%E9%A3%8E+%E5%B9%BF%E5%91%8A','A','中文头部创作者的汽车/产品片/BTS/教程。','搜索词：影视飓风 广告 / 何同学 产品 / 极速拍档 宣传片 / 8KRAW 汽车。','中文制作参考','搜索入口'),
 ('Pexels — 机械/科技素材','Pexels','https://www.pexels.com/search/videos/gear/','A','直接搜机械/齿轮/科技/金属/工厂/烟雾。','搜索词：gear / gears rotating / servo / robot arm / carbon fiber / metal factory / dark smoke / honeycomb / race car / light rays。','素材扩展','搜索入口'),
 ('Pixabay — 机械/科技素材','Pixabay','https://pixabay.com/videos/search/gear/','A','免费机械/科技/抽象/粒子/光。','搜索词：gear / machine / technology / metal / particles / smoke / light / factory / honeycomb。','素材扩展','搜索入口'),
 ('Freesound — 机械/伺服音效','Freesound','https://freesound.org/search/?q=servo','A','搜伺服/电机/飞轮/齿轮/金属/球/riser/whoosh。','搜索词：servo / motor whir / flywheel / gear / ratchet / metal impact / ball bounce / riser / whoosh / room tone。','音效扩展','搜索入口'),
 ('Pixabay SFX — 机械/转场','Pixabay','https://pixabay.com/sound-effects/search/servo/','A','免费音效：伺服/机械/转场/重音。','搜索词：servo / machine / metal / whoosh / riser / impact / camera / UI。','音效扩展','搜索入口'),
 ('YouTube — 旧片/冷门参考','YouTube','https://www.youtube.com/results?search_query=industrial+design+film+gears+macro','B','找工业设计/机械/黑场/微距的冷门参考。','搜索词：industrial design film / mechanical macro / watchmaking film / robot macro / dark product film / engineering film。','质感/镜头扩展','搜索入口'),
]
for name,src,url,pri,why,search,use,rights in searches:
    add(G,C,'搜索入口',name,src,url,'—',pri,why,search,use,rights)

# write CSV
with open(OUT,'w',encoding='utf-8-sig',newline='') as f:
    w=csv.writer(f)
    w.writerow(['group','category','type','title','source','url','year','priority','why','borrow','use','rights'])
    for row in R:
        w.writerow(row)
print('rows',len(R))
from collections import Counter
print('by group',Counter(r[0] for r in R))
print('by priority',Counter(r[7] for r in R))
print('out',OUT)
