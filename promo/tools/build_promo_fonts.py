#!/usr/bin/env python3
"""
Build promo-local WOFF subsets (Noto Serif SC / Newsreader / IBM Plex Mono, all OFL)
covering every character used in the film, the promo page and the site content.
Sources: /tmp/fonts (downloaded OFL TTFs), /tmp/ftpure (pure-python fonttools).
Output: promo/assets/media/fonts/*.woff
"""
from pathlib import Path
import subprocess, sys, tempfile, os

ROOT = Path(__file__).resolve().parents[2]          # history-site/
PROMO = ROOT / 'promo'
OUT = PROMO / 'assets' / 'media' / 'fonts'
OUT.mkdir(parents=True, exist_ok=True)
FONT_SRC = Path('/tmp/fonts')
FT = Path('/tmp/ftpure')
env = dict(os.environ); env['PYTHONPATH'] = str(FT)

files = []
for pat in ['site/src/content/**/*.md', 'site/src/data/*.mjs', 'site/src/templates/*.mjs', 'site/src/scripts/*.js',
            'site/build.mjs', 'concepts/*.html', 'docs/*.md', 'promo/**/*.html', 'promo/**/*.md', 'promo/**/*.mjs']:
    files += list(ROOT.glob(pat))
chars = set()
for f in files:
    try:
        chars |= set(f.read_text(encoding='utf-8'))
    except Exception:
        pass
ascii_chars = ''.join(chr(i) for i in range(32, 127))
extra = '“”‘’—–…·《》〈〉「」『』【】（）〔〕、。，；：？！￥％℃′″×÷≈≤≥→←↑↓●○◆◇■□▲△▼▽★☆✓✗©®™°±§¶†‡•–—―²³½'
common = '的一是不了在人有我他这个们中来上大为和国地到以说时要就出会可也你对生能而子那得于着下自之年过发后作里用道行所然家种事成方多经么去法学如都同现当没动面起看定天分还进好小部其些主样理心她本前开但因只从想实日军者意无力它与长把机十民第公此已工使情明性知全三又关点正业外将两高间由问很最重并物手应战向头文体政美相见被利什二等产或新己制身果加西斯月话合回特代内信表化老给世位次度门任常先海通教儿原东声提立及比员解水名真论处走义各入几口认条平系气题活尔更别打女变四神总何电数安少报才结反受目太量再感建务做接必场件计管期市直德资命山金指克许统区保至队形社便空决治展马科司五基眼书非则听白却界达光放强即像难且权思王象完设式色路记南品住告类求据程北边死张该交规万取拉格望觉术领共确传师观清今切院让识候带导争运笑飞风步改收根干造言联持组每济车亲极林服快办议往元英士证近失转夫令准布始怎呢存未远叫台单影具罗字爱击流备兵连调深商算质团集百需价花党华城石级整府离况亚请技际约示复病息究线似官火断精满支视消越器容照须九增研写称企八功吗包片史委乎查轻易早曾除农找装广显吧阿李标谈吃图念六引历首医局突专费号尽另周较注语仅考落青随选列武红响虽推势参希古众构房半节土投某案黑维革划敌致陈律足态护七兴派孩验责营星够章音跟志底站严巴例防族供效续施留讲型料终答紧黄绝奇察母京段依批群项故按河米围江织害斗双境客纪采举杀攻父苏密低朝友诉止细愿千值仍男钱破网热助倒育属坐帝限船脸职速刻乐否刚威毛状率甚独球般普怕弹校苦创假久错承印晚兰试股拿脑预谁益阳若哪微尼继送急血惊伤素药适波夜省初喜卫源食险待述陆习置居劳财环排福纳欢雷警获模充负云停木游龙树疑层冷洲冲射略范竟句室异激汉村哈策演简卡罪判担州静退既衣您宗积余痛检差富灵协角占配征修皮挥胜降阶审沉坚善妈刘读啊超免压银买皇养伊怀执副乱抗犯追帮宣佛岁航优怪香著田铁控税左右份穿艺背阵草脚概恶块顿敢守酒岛托央户烈洋哥索胡款靠评版宝座释景顾弟登货互付伯慢欧换闻危忙核暗姐介坏讨丽良序升监临亮露永呼味野架域沙掉括舰鱼杂误湾吉减编楚肯测败屋跑梦散温困剑渐封救贵枪缺楼县尚毫移娘朋画班智亦耳恩短掌恐遗固席松秘谢鲁遇康虑幸均销钟诗藏赶剧票损忽巨炮旧端探湖录叶春乡附吸予礼港雨呀板庭妇归睛饭额含顺输摇招婚脱补谓督毒油疗旅泽材灭逐莫笔亡鲜词圣择寻厂睡博勒烟授诺伦岸奥唐卖俄炸载洛健堂旁宫喝借君禁阴园谋避抓荣姑孙逃牙束跳顶玉镇雪午练迫爷篇肉嘴馆遍凡础洞卷坦牛宁纸诸训私庄祖丝翻暴森塔默握戏隐熟骨访弱蒙歌店鬼软典欲萨伙遭盘爸扩盖弄雄稳忘亿刺拥徒姆杨齐赛趣曲刀床迎冰虚玩析窗醒妻透购替塞努休虎扬途侵刑绿兄迅套贸毕唯谷轮库迹尤竞街促延震弃甲伟麻川申缓潜闪售灯针哲络抵朱埃抱鼓植纯夏忍页杰筑折郑贝尊吴秀混臣雅振染盛怒舞圆搞狂措姓残秋培迷诚宽宇猛摆梅毁伸摩盟末乃悲拍丁赵硬麦蒋操耶阻订彩抽赞魔纷沿喊违妹浪汇币丰蓝殊献桌啦瓦莱援译夺汽烧距裁偏符勇触课敬哭懂墙召罚侠厅拜巧侧韩冒债曼融惯享戴童犹乘挂奖绍厚纵障讯涉彻刊丈爆乌役描洗玛患妙镜唱烦签仙彼弗症仿倾牌陷鸟轰咱菜闭奋庆撤泪茶疾缘播朗杜奶季丹狗尾仪偷奔珠虫驻孔宜艾桥淡翼恨繁寒伴叹旦愈潮粮缩罢聚径恰挑袋灰捕徐珍幕映裂泰隔启尖忠累炎暂估泛荒偿横拒忆孤鼻闹羊呆厉衡胞零穷舍码赫婆魂灾洪腿胆津俗辩胸晓劲贫仁偶辑邦恢赖圈摸仰润堆碰艇稍迟辆废净凶署壁御奉旋冬矿抬蛋晨伏吹鸡倍糊秦盾杯租骑乏隆诊奴摄丧污渡旗甘耐凭扎抢绪粗肩梁幻菲皆碎宙叔岩荡综爬荷悉蒂返井壮薄悄扫敏碍殖详迪矛霍允幅撒剩凯颗骂赏液番箱贴漫酸郎腰舒眉忧浮辛恋餐吓挺励辞艘键伍峰尺昨黎辈贯侦滑券崇扰宪绕趋慈乔阅汗枝拖墨胁插箭腊粉泥氏拔骗凤慧'
chars |= set(ascii_chars + extra + common)
chars |= set('金榜及第落榜许诺人人可考却注定绝大多数人号舍闸门五道朱卷殿试乡试会试童试科考贡院江南号舍间档案被留下的纸成功者大金榜末科最后一场科举上谕光绪三十一年八月初四著即自丙午科为始所有乡会试一律停止各省岁科考试亦即停止逻辑仍在配额出身公平感落榜失败考试结束了没有测验数字年份延续约一千三百年传统起点争论学界仍有从隋唐之际到帝国承诺权力读书做官路看得见朝为田舍郎暮登天子堂神童诗理想图景不是统计书房而是一只装人的格子吃喝拉撒睡都在这一格里三场每场三天九天六夜每间约平方米南京中国科举博物馆鼎盛时来源据伍跃郭培贵明清只排名不黜落无可靠全国统计史料不足不同时代与考区同一批漏斗不能连乘为个人概率道光浙江乡试录取率朱卷集成册份吴祖椿履历名次页杭州国家版本馆藏摄影殿试试卷清代木刻讽刺画公有领域号舍中的考生图版页码纪念世界记忆名录满汉合璧比例示意笔迹抽象标记非真实姓名甲辰科第一历史档案馆藏光绪三十一年八月初四上谕帝国考试逻辑语法配额出身公平感落榜失败六章三个交互约分钟一份可核查来源表从首页进入中文英文展览首页自动选择语言原创合成历史图像均为公有开放许可素材生成声音制作策展研究设计工程数字特展一场持续一千三百年的考试网站入口原创声音设计字幕无旁白')
text = ''.join(sorted(chars))
tmp = Path(tempfile.mkdtemp(prefix='promo-fonts-'))
tf = tmp / 'chars.txt'; tf.write_text(text, encoding='utf-8')
print('unique chars:', len(chars))

def subset(src, out, flavor='woff'):
    cmd = [sys.executable, '-m', 'fontTools.subset', str(src), f'--text-file={tf}', f'--flavor={flavor}', f'--output-file={OUT/out}', '--layout-features=*', '--no-hinting', '--desubroutinize']
    r = subprocess.run(cmd, env=env, capture_output=True, text=True)
    if r.returncode != 0:
        print('ERR', src.name, r.stderr[-900:]); return False
    print(out, (OUT/out).stat().st_size // 1024, 'KB')
    return True

ok = all([
    subset(FONT_SRC/'NotoSerifSC.ttf', 'noto-serif-sc.woff'),
    subset(FONT_SRC/'Newsreader.ttf', 'newsreader.woff'),
    subset(FONT_SRC/'IBMPlexMono-Regular.ttf', 'ibm-plex-mono.woff'),
])
sys.exit(0 if ok else 1)
