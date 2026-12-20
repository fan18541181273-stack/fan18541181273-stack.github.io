from pathlib import Path
out=Path(__file__).resolve().parents[1] / 'assets' / 'subtitles'; out.mkdir(exist_ok=True, parents=True)
def tc(t):
    h=int(t//3600); m=int((t%3600)//60); s=int(t%60); ms=int(round((t-int(t))*1000))
    if ms==1000: s+=1; ms=0
    return f'{h:02d}:{m:02d}:{s:02d},{ms:03d}'
def write(name,cues):
    lines=[]
    for i,(a,b,text) in enumerate(cues,1):
        lines += [str(i), f'{tc(a)} --> {tc(b)}', text, '']
    (out/name).write_text('\n'.join(lines),encoding='utf-8-sig')
S=[
(0.0,0.5,'3,500 RPM.\nTARGET · DUAL FLYWHEEL'),
(0.5,2.0,"IT DIDN'T MOVE.\n它没有动。"),
(2.0,4.0,'ITS FLYWHEEL IS TUNED FOR 3,500 RPM.\n它的飞轮，是按 3,500 转调的。'),
(4.0,4.5,'DUAL FLYWHEEL.\n双飞轮。'),
(4.5,5.0,'TARGET: 3,500 RPM.\n目标：3,500 转。'),
(5.0,5.5,'3% DIP PER FEED.\n每喂一球，掉 3%。'),
(5.5,6.0,'~300 MS BACK.\n约 300 毫秒，拉回来。'),
(6.0,6.8,'NUMBERS ARE EASY TO WRITE.\n数字不难写。'),
(6.8,8.0,'MAKING THEM REPEAT IS THE HARD PART.\n难的是，让它每次都一样。'),
(8.0,8.5,'INTAKE. FEED.\n吸球。传送。'),
(8.5,9.0,'CARBON. 20106.\n碳纤维。20106。'),
(9.0,9.5,'MECANUM. TURRET.\n麦轮。转塔。'),
(9.5,10.0,'EXPOSED GEARS.\n外露齿轮。'),
(10.0,10.5,'STILL.\n静止。'),
(10.5,12.0,"IT'S NOT SLOW. IT'S JUST STILL.\n它不慢。它只是还静着。"),
(12.0,13.0,'BEES HAVE WINGS.\n蜜蜂有翅膀。'),
(13.0,14.0,'THIS ONE HAS 3,500 RPM.\n这台，有 3,500 转。'),
(14.0,16.0,'EVERY GEAR HAS A REASON.\n每一颗齿轮，都有理由。'),
(16.0,17.5,'BUILT IN A CLASSROOM. AIMED AT THE HIVE.\n在教室里造出来，朝蜂巢去。'),
(17.5,18.5,"IT HASN'T MOVED YET.\n它还没上场。"),
(18.5,20.0,'FOLLOW 20106. WATCH IT MOVE FOR REAL.\n关注 20106，看它真正动起来。'),
]
M=[
(0.0,0.5,'0 BUDGET. 0 MOTION. 0 STUDIO.\n0 元拍摄。0 动作。0 摄影棚。'),
(0.5,1.0,'SO WE SHOT IT LIKE AN F1 LAUNCH.\n那就拍成 F1 发布片。'),
(1.0,2.0,'12.43 SECONDS. IT NEVER MOVED.\n12.43 秒。它一动没动。'),
(2.0,2.5,'BLACK.\n压黑。'),
(2.5,3.0,'LIGHT.\n给光。'),
(3.0,3.5,'SOUND.\n做声。'),
(3.5,4.5,'SAME ROBOT.\n同一台机器人。'),
(4.5,5.5,'SAME AFTERNOON.\n同一个下午。'),
(5.5,6.5,'DIFFERENT EYES.\n换一种看法。'),
(6.5,8.0,'DUAL FLYWHEEL. CARBON FIBER. 20106.\n双飞轮。碳纤维。20106。'),
(8.0,9.5,'WE TURNED A CLASSROOM INTO A GRID.\n把教室，拍成发车格。'),
(9.5,10.5,'STILL. 3,500 RPM.\n静止。3,500 转。'),
(10.5,11.0,"IT STILL DIDN'T MOVE.\n它还是没动。"),
(11.0,12.0,'THE CAMERA, THE LIGHT AND THE SOUND DID.\n动的是镜头、光和声。'),
(12.0,13.0,'0 BUDGET F1 LAUNCH.\n0 元 F1 发布片。'),
(13.0,14.0,'NEXT: WATCH IT ACTUALLY MOVE.\n下一条，拍它真的动起来。'),
]
L=[
(0.7,1.5,'APEX POLLINATOR\n20106 / HDKWA'),
(2.1,2.7,'INTAKE // READY\n吸球就绪'),
(2.7,3.9,'BEES HAVE WINGS.\n蜜蜂有翅膀。'),
(3.9,4.7,'THIS ONE HAS 3,500 RPM.\n这台，有 3,500 转。'),
(4.7,5.5,'TURRET // LOCK\n转塔锁定'),
(5.5,6.3,'40 POLLEN. 8+8 NECTAR.\n40 颗花粉。8+8 颗花蜜。'),
(6.3,7.1,'HIVE TIP +20\n蜂巢翻转 +20'),
(7.1,8.1,'3,500 RPM / 3% DIP / ~300 MS\n8 FEEDS · TEAM BENCH · 12-07'),
(8.1,9.3,'TIP THE HIVE.\n蜂巢要翻。'),
(9.3,9.9,'BUILT BY STUDENTS.\n学生造的。'),
(9.9,10.5,'TESTED IN MILLISECONDS.\n用毫秒验收。'),
(10.5,12.0,'HDKWA 20106\nBIOBUZZ 2026–27'),
(12.0,14.8,'FOLLOW 20106. WATCH IT MOVE FOR REAL.\n关注 20106，看它真正动起来。'),
]
write('20106_STILL_3500_20s_zh-en.srt',S)
write('20106_F1_ON_A_GYM_FLOOR_14s_zh-en.srt',M)
write('20106_APEX_POLLINATOR_LIVE_15s_zh-en.srt',L)
print('SRTs written')
