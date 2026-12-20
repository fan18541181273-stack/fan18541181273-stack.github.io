# -*- coding: utf-8 -*-
"""Build CNSHQ3 team overview: xlsx + markdown, from collected JSON data."""
import json, os
from openpyxl import Workbook
from openpyxl.styles import Font, Alignment, PatternFill, Border, Side

BASE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(BASE, "data")

teams = json.load(open(os.path.join(DATA, "teams_all.json"), encoding="utf-8"))
robo = {}
rp = os.path.join(DATA, "robolyst.json")
if os.path.exists(rp):
    for r in json.load(open(rp, encoding="utf-8")):
        robo[r["number"]] = r

CN_STATES = {
    "BJ": "北京", "SH": "上海", "ZJ": "浙江", "JS": "江苏", "GD": "广东", "SX": "山西",
    "CQ": "重庆", "SD": "山东", "LN": "辽宁", "HN": "湖南", "HI": "海南", "SC": "四川",
    "SN": "陕西", "NM": "内蒙古", "AH": "安徽", "FJ": "福建", "TJ": "天津", "HE": "河北",
}
DUP_CITY = {"shanghai": "SH", "beijing": "BJ", "hangzhou": "ZJ", "suzhou": "JS", "shanghai city": "SH"}

EVENT_NAMES_2026 = {
    "CNSHQ1": "上海#1", "CNSHQ2": "上海#2", "CNSHQ3": "上海#3", "CNSHQ4": "上海#4",
    "CNHAQ1": "杭州#1", "CNHAQ2": "杭州#2", "CNCHQ1": "长沙#1", "CNCHQ2": "长沙#2",
    "CNGUQ1": "广州#1", "CNGUQ2": "广州#2", "CNCMP": "中国区总决赛",
}
EVENT_NAMES_2025 = {
    "CNCHQ": "重庆资格赛", "CNHAQ": "杭州资格赛", "CNBEQ1": "北京#1", "CNBEQ2": "北京#2",
    "CNSHQ1": "上海#1", "CNSHQ2": "上海#2", "CNCMP": "中国区总决赛", "CNSHOS": "CaoLu邀请赛#1",
    "CNSHOS1": "CaoLu邀请赛#2", "CNSAOS": "三亚华南锦标赛", "CNSHOS2": "CaoLu邀请赛(早期)",
    "CNHOQ": "华北资格赛", "CNDIS": "区级赛", "CNCMPLB": "总决赛小组赛",
    "CNCMPBSH": "总决赛分区赛", "FTCCMP1FRAN": "世锦赛Franklin分区",
    "FTCCMP1": "世锦赛", "FTCCMP1JOH": "世锦赛·Johnson分区",
    "FPEEUR": "海外Premier赛FPEEUR", "FPEEURESCH": "海外Premier赛FPEEURESCH",
    "FPEIST": "海外Premier赛FPEIST", "FPEISTVDIV": "海外Premier赛FPEIST分区",
    "FPEROC": "海外Premier赛FPEROC", "FPECOW": "海外Premier赛FPECOW",
    "AUSYOS": "澳洲邀请赛AUSYOS", "USCANOSMS1": "北美邀请赛USCANOSMS1",
    "CAABEDOS": "加拿大邀请赛CAABEDOS",
}
OVERSEAS = {"FTCCMP1FRAN", "FTCCMP1", "FTCCMP1JOH", "FTCCMP1BLA", "FPEEUR", "FPEEURESCH",
            "FPEIST", "FPEISTVDIV", "FPEROC", "FPECOW", "AUSYOS", "USCANOSMS1", "CAABEDOS", "MXMOOS"}

AWARD_ZH = {
    "Winner": "冠军联盟", "Finalist": "亚军联盟", "Inspire": "启发奖", "Think": "思维奖",
    "Innovate": "创新奖", "Design": "设计奖", "Connect": "联系奖", "Motivate": "激励奖",
    "Control": "控制奖", "Reach": "拓展奖", "Sustain": "持续奖", "TopRanked": "排名奖",
    "JudgesChoice": "评委选择奖", "Compass": "罗盘奖", "Promote": "推广奖",
    "DivisionWinner": "分组冠军", "DivisionFinalist": "分组亚军",
    "DeansList": "院长名单", "Volunteer": "志愿者奖", "RookieAllStar": "最佳新秀",
}
PLACE_ZH = {1: "", 2: "第2", 3: "第3"}


def award_txt(a):
    t, p = a["t"], a.get("p")
    if t == "Winner":
        return "冠军" if p == 1 else ("亚军" if p == 2 else f"联盟第{p}")
    if t == "Finalist":
        return "亚军" if p in (1, 2) else f"亚军第{p}"
    if t == "DivisionWinner":
        return "分组冠军" if p == 1 else "分组亚军"
    if t == "DivisionFinalist":
        return "分组亚军"
    base = AWARD_ZH.get(t, t)
    return base + (PLACE_ZH.get(p, str(p)) if p and p > 1 else "")


def ev_label(code, season):
    table = EVENT_NAMES_2026 if str(season) == "2026" else EVENT_NAMES_2025
    return table.get(code, code)


def fmt_event(e, season):
    if e.get("rank") is None:
        return None
    nm = ev_label(e["event"], season)
    w, l, t = e.get("w"), e.get("l"), e.get("t")
    rec = f"{w}-{l}-{t}" if w is not None else "?"
    bits = [f"{nm} {rec}", f"#{e['rank']}"]
    if isinstance(e.get("npAvg"), (int, float)):
        bits.append(f"均{round(e['npAvg'])}")
    if isinstance(e.get("opr"), (int, float)):
        bits.append(f"OPR{round(e['opr'])}")
    return " ".join(bits)


def best_by(events):
    rows = [e for e in (events or []) if isinstance(e.get("opr"), (int, float))]
    return max(rows, key=lambda x: x["opr"]) if rows else None


def region_txt(city, st):
    prov = CN_STATES.get(st, st or "")
    c = (city or "").strip()
    if not c:
        return prov
    if c.lower().replace(" ", "") == {"sh": "shanghai", "bj": "beijing", "zj": "hangzhou",
                                      "js": "suzhou"}.get((st or "").lower(), ""):
        return prov
    if c.isascii():
        c = " ".join(w.capitalize() for w in c.split())
    c = c.replace(" District", "").replace(" New", "")
    if prov and prov in c:
        return c
    return f"{prov}·{c}" if prov else c


def school_txt(s):
    if not s or str(s).strip().lower() in ("unknown", "none"):
        return "未登记（个人/新队）"
    if str(s).strip().lower() == "family/community":
        return "家庭/社区队（无校名）"
    return s


rows = []
for t in teams:
    num = t["number"]
    e26 = t.get("e2026") or []
    e25 = t.get("e2025") or []
    played26 = sorted([e for e in e26 if e.get("rank") is not None], key=lambda z: z["event"])
    played25 = sorted([e for e in e25 if e.get("rank") is not None], key=lambda z: z["event"])
    b26 = best_by(e26)
    b25_cn = best_by([e for e in e25 if e["event"] not in OVERSEAS])
    b25_any = best_by(e25)

    opr26 = b26["opr"] if b26 else None
    opr25 = b25_cn["opr"] if b25_cn else None
    opr25_any = b25_any["opr"] if b25_any else None

    hist = opr25 if opr25 is not None else opr25_any
    candidates = [x for x in (opr26, (hist * 0.8 if hist is not None else None)) if x is not None]
    idx = max(candidates) if candidates else None

    if idx is None:
        tier = "—"
    elif idx >= 100:
        tier = "S"
    elif idx >= 70:
        tier = "A"
    elif idx >= 45:
        tier = "B"
    elif idx >= 25:
        tier = "C"
    else:
        tier = "D"

    aws = t.get("awards") or []
    recent = [a for a in aws if a["s"] in (2026, 2025)]
    aw_txt = "、".join(
        f"{a['s']}·{ev_label(a['e'], a['s'])} {award_txt(a)}" for a in recent[:4]) or "无"

    rb = robo.get(num, {})
    notes = []
    if not played26:
        notes.append("本赛季尚未出战")
    if opr26 is not None and opr25 is not None and opr26 < 0.55 * opr25:
        notes.append(f"近期状态低于2025峰值（OPR {round(opr26)} vs {round(opr25)}）")
    if opr26 is None and opr25 is None and opr25_any is not None:
        notes.append(f"仅海外赛事有数据（OPR {round(opr25_any)}）")
    if t.get("rookieYear") == 2026:
        notes.append("2026新队")
    if rb.get("events") in (0, None) and t.get("rookieYear") == 2026:
        notes.append("无任何官方赛事记录")

    r25_txt = "；".join(x for x in (fmt_event(e, "2025") for e in played25) if x) or "无记录"
    rows.append({
        "num": num,
        "name": t["name"],
        "school": school_txt(t.get("school")),
        "region": region_txt(t.get("city"), t.get("state")),
        "rookie": t.get("rookieYear"),
        "r26": "；".join(x for x in (fmt_event(e, "2026") for e in played26) if x) or "—",
        "r25": r25_txt,
        "alltime": rb.get("allTime"),
        "events": rb.get("events"),
        "awards_n": rb.get("awards") if rb else None,
        "aw_txt": aw_txt,
        "idx": idx,
        "tier": tier,
        "car": "未公开",
        "notes": "；".join(notes),
        "opr26": opr26, "opr25": opr25, "opr25_any": opr25_any,
        "best26": b26,
    })

rows.sort(key=lambda r: (-(r["idx"] if r["idx"] is not None else -1), r["num"]))

# ---------------- xlsx ----------------
wb = Workbook()
ws = wb.active
ws.title = "CNSHQ3 队伍一览"

TITLE = "FTC 2026-27 BIOBUZZ · 中国上海 #3 资格赛（CNSHQ3）参赛队伍一览"
SUB = ("2026-12-12（周六）· 上海市浦东复旦附中分校，上海市浦东新区金睦路366号 · 24 队 · 数据截至 2026-12-03 "
       "| 来源：FTC Events 官网 / FTCScout API / Robolyst")

ws.merge_cells("A1:P1")
ws["A1"] = TITLE
ws["A1"].font = Font(bold=True, size=14, color="FFFFFF")
ws["A1"].fill = PatternFill("solid", fgColor="1F3864")
ws["A1"].alignment = Alignment(horizontal="left", vertical="center")
ws.row_dimensions[1].height = 28

ws.merge_cells("A2:P2")
ws["A2"] = SUB
ws["A2"].font = Font(size=9, italic=True, color="404040")
ws["A2"].alignment = Alignment(horizontal="left", vertical="center", wrap_text=True)
ws.row_dimensions[2].height = 26

headers = ["强度", "编号", "队名", "学校 / 机构", "地区", "新秀年",
           "2026 赛季战绩（赛事 胜负 名次 均分 OPR）", "2025 赛季战绩",
           "生涯战绩", "参赛站数", "奖项数", "近两季主要奖项",
           "强度指数", "车型/底盘", "备注"]
for c, h in enumerate(headers, 1):
    cell = ws.cell(row=3, column=c, value=h)
    cell.font = Font(bold=True, size=10, color="FFFFFF")
    cell.fill = PatternFill("solid", fgColor="2E5496")
    cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
ws.row_dimensions[3].height = 32

TIER_FILL = {"S": "C00000", "A": "ED7D31", "B": "FFD966", "C": "A9D08E", "D": "D9D9D9", "—": "BFBFBF"}
thin = Side(style="thin", color="BFBFBF")
border = Border(left=thin, right=thin, top=thin, bottom=thin)

r = 4
for row in rows:
    vals = [row["tier"], row["num"], row["name"], row["school"], row["region"], row["rookie"],
            row["r26"], row["r25"], row["alltime"], row["events"], row["awards_n"],
            row["aw_txt"], round(row["idx"]) if row["idx"] is not None else None,
            row["car"], row["notes"]]
    for c, v in enumerate(vals, 1):
        cell = ws.cell(row=r, column=c, value=v)
        cell.border = border
        cell.font = Font(size=10)
        cell.alignment = Alignment(vertical="top", wrap_text=c in (4, 7, 8, 12, 15),
                                   horizontal="center" if c in (1, 2, 6, 9, 10, 11, 13) else "left")
    tc = ws.cell(row=r, column=1)
    tc.font = Font(bold=True, size=11, color="FFFFFF" if row["tier"] in ("S", "A") else "000000")
    tc.fill = PatternFill("solid", fgColor=TIER_FILL.get(row["tier"], "BFBFBF"))
    tc.alignment = Alignment(horizontal="center", vertical="center")
    r += 1

widths = {"A": 6, "B": 8, "C": 18, "D": 34, "E": 18, "F": 8, "G": 40,
          "H": 40, "I": 11, "J": 9, "K": 9, "L": 30, "M": 9, "N": 10, "O": 24}


def disp_len(s):
    return sum(2 if ord(ch) > 0x2E7F else 1 for ch in str(s))


def est_lines(text, width):
    if text is None:
        return 1
    total = 0
    for part in str(text).split("\n"):
        total += max(1, -(-disp_len(part) // max(6, int(width * 1.05))))
    return total


for idx_row, row in enumerate(rows):
    rr2 = 4 + idx_row
    need = 1
    for col, w in {"D": widths["D"], "G": widths["G"], "H": widths["H"],
                   "L": widths["L"], "O": widths["O"]}.items():
        v = ws[f"{col}{rr2}"].value
        need = max(need, est_lines(v, w))
    ws.row_dimensions[rr2].height = 13.5 * need + 4

for col, w in widths.items():
    ws.column_dimensions[col].width = w
ws.freeze_panes = "D4"
ws.auto_filter.ref = f"A3:O{r-1}"

# ---------------- method sheet ----------------
ms = wb.create_sheet("说明与方法")
ms.column_dimensions["A"].width = 20
ms.column_dimensions["B"].width = 106
ms["A1"] = "字段说明 / 方法 / 数据缺口"
ms["A1"].font = Font(bold=True, size=13)
lines = [
    ("赛事", "FTC 2026-2027 赛季 BIOBUZZ（2026-09-12 开赛）。CNSHQ3 = China Shanghai #3 Qualifier，2026-12-12 单日赛，队伍容量 24，场地为上海市浦东复旦附中分校。抓取时官网标注 Event Approaching（未开赛），因此没有任何本届成绩。"),
    ("战绩读法", "例「杭州#1 4-2-0 #10 均147 OPR84」＝该站资格赛 4胜2负0平、资格赛排名第10、单场非犯规均分 147、OPR 84。OPR 为 FTC 通用的进攻贡献估值（越高越能提单联盟得分）。"),
    ("赛季口径", "2026 ＝ 2026-2027 BIOBUZZ（当前赛季），中国区已完赛：上海#1(11/14)、上海#2(11/15)、杭州#1(11/28)、杭州#2(11/29)、长沙#1(12/19)、长沙#2(12/20)、广州#1(12/26)、广州#2(12/27)；上海#3(12/12)、上海#4(12/13)、中国区总决赛(2027-01-24~26)。2025 ＝ 2025-2026 DECODE 赛季。"),
    ("强度指数", "取「本赛季最佳 OPR」与「2025 赛季中国境内最佳 OPR × 0.8」两者中的较大值（缺失则用海外赛事数据兜底）。思路：既看当前机器人水平，也保留队伍已证明的上限。仅为横向比较用的粗略量化，未做同场对手强度校正。"),
    ("强度分级", "S ≥100（顶尖/争冠）｜A 70–99（强队）｜B 45–69（中上）｜C 25–44（中游）｜D <25（起步）｜— 无比赛数据。"),
    ("生涯字段", "来自 Robolyst 队伍档案的全体赛事累计值（W-L-T、参赛场次数、奖项数）；FTC Events 与 FTCScout 不直接提供累计值。"),
    ("车型/底盘", "FTC Events、FTCScout、Robolyst 三个数据源均无「车型/底盘」字段；该信息只存在于队伍自己的工程笔记、B站/小红书视频、GitHub 代码或赛场实地观察中。本次未检索到这 24 队任一队可靠的公开底盘资料，故统一写「未公开」，不做猜测。"),
    ("新秀年", "队伍首次参加 FTC 官方赛季的年份；2026 即本赛季新队。"),
    ("数据源", "FTC Events：https://ftc-events.firstinspires.org/2026/CNSHQ3 ｜ FTCScout API：https://api.ftcscout.org/rest/v1/teams/{队号}（含 /events/2025、/events/2026、/awards）｜ Robolyst：https://robolyst.org/team/ftc/{队号}"),
    ("已知缺口", "1) 无本届赛事成绩（12-12 才开赛）；2) 部分队伍已报名但尚未出战，2026 战绩为空；3) 少数场次（如中国区总决赛分组赛、海外 Premier 赛）统计缺失或被标注为 null；4) 车型全部缺失；5) 校名按 FTC 注册信息（多为英文），与中文校名可能不一致；6) 各数据源之间奖项计数口径不同（FTCScout 按奖项条目，Robolyst 按其档案口径）。"),
]
rr = 3
for k, v in lines:
    ms.cell(row=rr, column=1, value=k).font = Font(bold=True, size=10)
    ms.cell(row=rr, column=1).alignment = Alignment(vertical="top")
    c = ms.cell(row=rr, column=2, value=v)
    c.font = Font(size=10)
    c.alignment = Alignment(wrap_text=True, vertical="top")
    ms.row_dimensions[rr].height = 15 * max(1, (len(v) // 55) + 1)
    rr += 1

xlsx_path = os.path.join(BASE, "CNSHQ3-队伍一览.xlsx")
wb.save(xlsx_path)

# ---------------- markdown ----------------
md = []
md.append("# FTC 2026-27 BIOBUZZ · 中国上海 #3 资格赛（CNSHQ3）参赛队伍资料\n")
md.append("- 赛事页面：<https://ftc-events.firstinspires.org/2026/CNSHQ3>")
md.append("- 时间 / 地点：2026-12-12（周六，单日赛）· 上海市浦东复旦附中分校（上海市浦东新区金睦路366号）")
md.append("- 规模：24 队；中国区 2026 赛季共 11 场赛事、166 支注册队伍")
md.append("- 数据截至 2026-12-03，赛事尚未开赛，以下战绩均为往届或本赛季其他分站\n")
md.append("## 总表（按强度指数排序）\n")
md.append("| 强度 | # | 队名 | 学校 / 机构 | 地区 | 新秀年 | 2026 赛季 | 生涯 (W-L-T) | 生涯赛事 | 近两季奖项 |")
md.append("|---|---|---|---|---|---|---|---|---|---|")
for row in rows:
    md.append("| {t} | {n} | {name} | {school} | {reg} | {rk} | {r26} | {at} | {ev} | {aw} |".format(
        t=row["tier"], n=row["num"], name=row["name"], school=row["school"], reg=row["region"],
        rk=row["rookie"], r26=row["r26"].replace("|", "/"),
        at=row["alltime"] or "—", ev=row["events"] if row["events"] is not None else "—",
        aw=row["aw_txt"].replace("|", "/")))
md.append("\n## 逐队明细\n")
for row in rows:
    md.append(f"### {row['num']} {row['name']}　强度 {row['tier']}（指数 {round(row['idx']) if row['idx'] is not None else '—'}）\n")
    md.append(f"- 学校 / 机构：{row['school']}")
    md.append(f"- 地区：{row['region']}　新秀年：{row['rookie']}")
    md.append(f"- 生涯：{row['alltime'] or '—'}（{row['events'] if row['events'] is not None else '—'} 站 / {row['awards_n'] if row['awards_n'] is not None else '—'} 项奖）")
    md.append(f"- 2026 赛季：{row['r26']}")
    md.append(f"- 2025 赛季：{row['r25']}")
    md.append(f"- 近两季奖项：{row['aw_txt']}")
    md.append(f"- 车型 / 底盘：{row['car']}")
    if row["notes"]:
        md.append(f"- 备注：{row['notes']}")
    md.append("")

open(os.path.join(BASE, "README.md"), "w", encoding="utf-8").write("\n".join(md))
print("wrote", xlsx_path, "rows:", len(rows), "robolyst:", len(robo))
for row in rows:
    print(row["tier"], row["num"], row["name"], "| idx", round(row["idx"]) if row["idx"] is not None else None,
          "| 26:", row["r26"][:60], "| notes:", row["notes"])

