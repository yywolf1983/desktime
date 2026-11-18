# -*- coding: utf-8 -*-
"""二十四节气统一算法（单一数据源）。

本模块把节气计算从各脚本内的“固定日期表”统一为与 Android 端
JieqiData.java / Web 端 app.js 完全一致的“寿星公式”：
    day = floor(年尾两位 * 0.2422 + 节气常数) - floor((年尾两位 - 1) / 4)
节气时刻以当日正午 12:00 为界（寿星公式固有精度到“日”，此处按 Java 口径细化）。
小寒、大寒落在次年 1 月，按节气年跨年处理。

qimen.py / shizhu.py 均从本模块取节气，保证三端口径一致。
"""
import datetime

# 顺序与 JieqiData.SOLAR_TERMS / web app.js SOLAR_TERMS 完全一致（立春起）
SOLAR_TERMS = [
    "立春", "雨水", "惊蛰", "春分", "清明", "谷雨",
    "立夏", "小满", "芒种", "夏至", "小暑", "大暑",
    "立秋", "处暑", "白露", "秋分", "寒露", "霜降",
    "立冬", "小雪", "大雪", "冬至", "小寒", "大寒"
]

# 寿星公式常数：20 世纪 / 21 世纪（与 Java JieqiData、Web app.js 逐项一致）
_YEAR20 = [
    4.6295, 19.4599, 6.3826, 21.4155, 5.59, 20.88,
    6.318, 21.86, 6.5, 22.2, 7.28, 23.65,
    8.35, 23.95, 8.44, 23.822, 9.098, 24.218,
    8.218, 23.08, 7.9, 22.6, 6.11, 20.84
]
_YEAR21 = [
    3.87, 18.73, 5.63, 20.646, 4.81, 20.1,
    5.52, 21.04, 5.678, 21.37, 7.108, 22.83,
    7.5, 23.13, 7.646, 23.042, 8.318, 23.438,
    7.438, 22.36, 7.18, 21.94, 5.4055, 20.12
]
_MONTHS = [2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7,
           8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 1, 1]

# 阳遁节气（冬至→芒种）；其余为阴遁
_YANG_DUN = {
    "冬至", "小寒", "大寒", "立春", "雨水", "惊蛰",
    "春分", "清明", "谷雨", "立夏", "小满", "芒种"
}

# 节气区间 → 月支（节月，非阳历月）
_JIEQI_MONTH_ZHI = {
    "立春": "寅", "雨水": "寅", "惊蛰": "卯", "春分": "卯",
    "清明": "辰", "谷雨": "辰", "立夏": "巳", "小满": "巳",
    "芒种": "午", "夏至": "午", "小暑": "未", "大暑": "未",
    "立秋": "申", "处暑": "申", "白露": "酉", "秋分": "酉",
    "寒露": "戌", "霜降": "戌", "立冬": "亥", "小雪": "亥",
    "大雪": "子", "冬至": "子", "小寒": "丑", "大寒": "丑"
}


def get_jieqi_index(name):
    try:
        return SOLAR_TERMS.index(name)
    except (ValueError, TypeError):
        return -1


def get_jieqi_date(year, jieqi_index):
    """返回某年某节气的公历日期 (year, month, day)。

    小寒/大寒（索引 22/23）落在次年 1 月，返回的 year 为次年。
    与 Java JieqiData.getJieqiDate / Web app.js getJieqiDate 完全一致。
    """
    if jieqi_index < 0 or jieqi_index > 23:
        return (year, 1, 1)
    calc_year = year + 1 if jieqi_index > 21 else year
    yd = calc_year % 100
    consts = _YEAR21 if calc_year >= 2000 else _YEAR20
    day = int(yd * 0.2422 + consts[jieqi_index]) - int((yd - 1) / 4)
    month = _MONTHS[jieqi_index]

    # 与 Java 一致的月末钳制
    if month == 1:
        if day > 31:
            day = 31
    elif month == 2:
        leap = (calc_year % 4 == 0 and calc_year % 100 != 0) or calc_year % 400 == 0
        if day > (29 if leap else 28):
            day = 29 if leap else 28
    elif month in (4, 6, 9, 11) and day > 30:
        day = 30
    return (calc_year, month, day)


def _to_date(year, month, day, hour=12):
    return datetime.datetime(year, month, day, hour, 0, 0)


def get_jieqi(year, month, day, hour=12):
    """给定时刻落在哪个节气（正午 12:00 为界，与 Java getJieqi 一致）。"""
    now = _to_date(year, month, day, hour)

    # 当年 1 月的小寒/大寒：get_jieqi_date(year-1, 22/23) 得到当年 1 月日期
    xiaohan = get_jieqi_date(year - 1, 22)
    dahan = get_jieqi_date(year - 1, 23)
    lichun = get_jieqi_date(year, 0)

    if now < _to_date(*xiaohan):
        return "冬至"
    if now < _to_date(*dahan):
        return "小寒"
    if now < _to_date(*lichun):
        return "大寒"

    # 立春(i=0) 到 冬至(i=21)
    for i in range(22):
        start = get_jieqi_date(year, i)
        nxt = get_jieqi_date(year, i + 1) if i < 21 else get_jieqi_date(year, 22)
        if _to_date(*start) <= now < _to_date(*nxt):
            return SOLAR_TERMS[i]
    return "冬至"


def get_jieqi_date_by_context(year, month, day, jieqi_index):
    """按当前日期上下文取小寒/大寒在日历年中的日期（跨年处理）。"""
    if jieqi_index in (22, 23):
        lichun = get_jieqi_date(year, 0)
        before_lichun = (month < lichun[1]) or (month == lichun[1] and day < lichun[2])
        return get_jieqi_date(year - 1, jieqi_index) if before_lichun else get_jieqi_date(year, jieqi_index)
    return get_jieqi_date(year, jieqi_index)


def get_days_into_jieqi(year, month, day, jieqi_name, hour=12):
    """该日处于节气内第几天（0 基 0..14；节气起始日之前返回 -1）。"""
    idx = get_jieqi_index(jieqi_name)
    if idx < 0:
        return -1
    start = get_jieqi_date_by_context(year, month, day, idx)
    sy, sm, sd = start
    if (year, month, day) < (sy, sm, sd):
        return -1
    d0 = datetime.date(year, month, day)
    ds = datetime.date(sy, sm, sd)
    diff = (d0 - ds).days
    return max(0, min(diff, 14))


def get_month_zhi(year, month, day, hour=12):
    """节月地支：以节气的「节」为分界（与 Android MainActivity.getMonthZhi 一致）。"""
    return _JIEQI_MONTH_ZHI[get_jieqi(year, month, day, hour)]


def get_yinyang_from_jieqi(jieqi_name):
    """根据节气确定阴阳遁：冬至→芒种阳遁，夏至→大雪阴遁。"""
    return '阳' if jieqi_name in _YANG_DUN else '阴'


def is_before_lichun(year, month, day, hour=12):
    """是否早于当年立春（八字年柱换年界）。"""
    lichun = get_jieqi_date(year, 0)
    return _to_date(year, month, day, hour) < _to_date(*lichun)
