/*
 * qimen.js —— 奇门遁甲时家转盘排盘计算引擎（唯一权威实现）
 *
 * 算法移植自 Java 端 QiMenCalculator / JieqiData（已与标准奇门规则核对）：
 *  - 用局：节气 + 日柱符头（拆补法定三元：上/中/下元）查表
 *  - 地盘：九干固定次序戊己庚辛壬癸丁丙乙，自局数宫起，阳遁顺行(+1)、阴遁逆行(−1)
 *  - 旬首：时辰干支落于六十甲子哪一旬，值符星/值使门 = 地盘该旬首宫固定九星/八门（中宫寄坤）
 *  - 天盘：随值符旋转，使「旬首六仪」落值符宫（值符随时干）
 *  - 旺衰：以宫五行为用神、节气月令五行为时令，按「当令者旺、令生者相、生令者休、
 *          克令者囚、令克者死」定旺相休囚死（囚/死方向不可对调）
 *  - 吉凶：综合星、门、神、旺衰打分（大吉/吉/平吉/平/平凶/凶/大凶）
 *
 * 对外暴露 window.QiMenCalc.calculate(date) -> 完整排盘结果。
 */
(function (global) {
    'use strict';

    /* ===================== 基础常量 ===================== */
    const TIANGAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
    const DIZHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
    const LIUJIAZI = [
        '甲子', '乙丑', '丙寅', '丁卯', '戊辰', '己巳', '庚午', '辛未', '壬申', '癸酉',
        '甲戌', '乙亥', '丙子', '丁丑', '戊寅', '己卯', '庚辰', '辛巳', '壬午', '癸未',
        '甲申', '乙酉', '丙戌', '丁亥', '戊子', '己丑', '庚寅', '辛卯', '壬辰', '癸巳',
        '甲午', '乙未', '丙申', '丁酉', '戊戌', '己亥', '庚子', '辛丑', '壬寅', '癸卯',
        '甲辰', '乙巳', '丙午', '丁未', '戊申', '己酉', '庚戌', '辛亥', '壬子', '癸丑',
        '甲寅', '乙卯', '丙辰', '丁巳', '戊午', '己未', '庚申', '辛酉', '壬戌', '癸亥'
    ];

    // 节气顺序（与 JieqiData.SOLAR_TERMS 一致）
    const SOLAR_TERMS = [
        '立春', '雨水', '惊蛰', '春分', '清明', '谷雨',
        '立夏', '小满', '芒种', '夏至', '小暑', '大暑',
        '立秋', '处暑', '白露', '秋分', '寒露', '霜降',
        '立冬', '小雪', '大雪', '冬至', '小寒', '大寒'
    ];

    // 地盘九星（宫序：坎坤震巽中乾兑艮离）
    const DI_PAN_STARS = ['天蓬', '天芮', '天冲', '天辅', '天禽', '天心', '天柱', '天任', '天英'];
    // 地盘八门（中宫空，寄坤；甲辰旬落中宫时值使门寄坤之死门）
    const DI_PAN_DOORS = ['休', '死', '伤', '杜', '', '开', '惊', '生', '景'];
    const EIGHT_DOORS = ['休', '生', '伤', '杜', '景', '死', '惊', '开'];

    // 阳遁/阴遁节气序
    const YANG_DUN_JIEQI = ['冬至', '小寒', '大寒', '立春', '雨水', '惊蛰', '春分', '清明', '谷雨', '立夏', '小满', '芒种'];
    const VIN_DUN_JIEQI = ['夏至', '小暑', '大暑', '立秋', '处暑', '白露', '秋分', '寒露', '霜降', '立冬', '小雪', '大雪'];

    // 三元局数表：[节气索引][上元/中元/下元]
    const YANG_DUN_JU = [
        [1, 7, 4], [2, 8, 5], [3, 9, 6], [8, 5, 2], [9, 6, 3], [1, 7, 4],
        [3, 9, 6], [4, 1, 7], [5, 2, 8], [4, 1, 7], [5, 2, 8], [6, 3, 9]
    ];
    const VIN_DUN_JU = [
        [9, 3, 6], [8, 2, 5], [7, 1, 4], [2, 5, 8], [1, 4, 7], [9, 3, 6],
        [7, 1, 4], [6, 9, 3], [5, 8, 2], [6, 9, 3], [5, 8, 2], [4, 7, 1]
    ];

    // 六甲旬首遁于六仪
    const XUNSHOU_GAN = { '甲子': '戊', '甲戌': '己', '甲申': '庚', '甲午': '辛', '甲辰': '壬', '甲寅': '癸' };

    // 宫五行（宫序：坎坤震巽中乾兑艮离）
    const PALACE_WUXING = ['水', '土', '木', '木', '土', '金', '金', '土', '火'];

    // 排盘展示用（与 UI 对应）
    const PALACE_NAMES = ['坎', '坤', '震', '巽', '中', '乾', '兑', '艮', '离'];
    const DIRECTIONS = ['北方', '西南', '东方', '东南', '中心', '西北', '西方', '东北', '南方'];
    const DIRECTION_SYMBOLS = ['↑', '↙', '→', '↘', '●', '↖', '←', '↗', '↓'];
    const GUA_SYMBOLS = ['☵', '☷', '☳', '☴', '', '☰', '☱', '☶', '☲'];

    /* ===================== 五行生克 ===================== */
    function isSheng(a, b) {
        const m = { '木': '火', '火': '土', '土': '金', '金': '水', '水': '木' };
        return m[a] === b;
    }
    function isKe(a, b) {
        const m = { '木': '土', '土': '水', '水': '火', '火': '金', '金': '木' };
        return m[a] === b;
    }

    /* ===================== 节气（寿星公式，移植 JieqiData） ===================== */
    function toMillis(y, m, d, h) {
        return new Date(y, m - 1, d, h || 0, 0, 0, 0).getTime();
    }

    function getJieqiDate(year, jieqiIndex) {
        // 寿星公式节气常数（year20=20世纪, year21=21世纪）；立秋常数 8.35（旧误 28.35）
        const year20 = [4.6295, 19.4599, 6.3826, 21.4155, 5.59, 20.88, 6.318, 21.86, 6.5, 22.2, 7.28, 23.65,
            8.35, 23.95, 8.44, 23.822, 9.098, 24.218, 8.218, 23.08, 7.9, 22.6, 6.11, 20.84];
        const year21 = [3.87, 18.73, 5.63, 20.646, 4.81, 20.1, 5.52, 21.04, 5.678, 21.37, 7.108, 22.83,
            7.5, 23.13, 7.646, 23.042, 8.318, 23.438, 7.438, 22.36, 7.18, 21.94, 5.4055, 20.12];
        const months = [2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 1, 1];

        let calcYear = year;
        if (jieqiIndex > 21) calcYear = year + 1;

        const ydNum = calcYear % 100;
        const D = 0.2422;
        const solarTerms = (calcYear >= 2001) ? year21 : year20;

        const leapBase = (jieqiIndex <= 1 || jieqiIndex >= 22)
            ? Math.trunc((ydNum - 1) / 4) : Math.trunc(ydNum / 4);
        let day = Math.floor(ydNum * D + solarTerms[jieqiIndex]) - leapBase;
        const month = months[jieqiIndex];

        if (month === 2) {
            if ((calcYear % 4 === 0 && calcYear % 100 !== 0) || calcYear % 400 === 0) {
                if (day > 29) day = 29;
            } else {
                if (day > 28) day = 28;
            }
        } else if ((month === 4 || month === 6 || month === 9 || month === 11) && day > 30) {
            day = 30;
        }
        return [calcYear, month, day];
    }

    function getJieqiDateByContext(year, month, day, jieqiIndex) {
        if (jieqiIndex === 22 || jieqiIndex === 23) {
            const lichun = getJieqiDate(year, 0);
            const beforeLichun = (month < lichun[1]) || (month === lichun[1] && day < lichun[2]);
            return beforeLichun ? getJieqiDate(year - 1, jieqiIndex) : getJieqiDate(year, jieqiIndex);
        }
        return getJieqiDate(year, jieqiIndex);
    }

    function compareYmd(y1, m1, d1, y2, m2, d2) {
        if (y1 !== y2) return y1 - y2;
        if (m1 !== m2) return m1 - m2;
        return d1 - d2;
    }

    // 取得当前节气名（以正午 12:00 为界细化临界日归属）
    function getCurrentJieqi(year, month, day, hour) {
        const now = toMillis(year, month, day, hour);
        const xiaohan = getJieqiDate(year - 1, 22);
        const dahan = getJieqiDate(year - 1, 23);
        const lichun = getJieqiDate(year, 0);

        if (now < toMillis(xiaohan[0], xiaohan[1], xiaohan[2], 12)) return '冬至';
        if (now < toMillis(dahan[0], dahan[1], dahan[2], 12)) return '小寒';
        if (now < toMillis(lichun[0], lichun[1], lichun[2], 12)) return '大寒';

        for (let i = 0; i <= 21; i++) {
            const jd = getJieqiDate(year, i);
            const next = (i < 21) ? getJieqiDate(year, i + 1) : getJieqiDate(year, 22);
            const jt = toMillis(jd[0], jd[1], jd[2], 12);
            const nt = toMillis(next[0], next[1], next[2], 12);
            if (now >= jt && now < nt) return SOLAR_TERMS[i];
        }
        return '冬至';
    }

    // 该日处于当前节气内的第几天（0 基，0..14；未到返回 -1）
    function getDaysIntoJieqi(year, month, day, jieqi) {
        const index = SOLAR_TERMS.indexOf(jieqi);
        if (index < 0) return -1;
        const date = getJieqiDateByContext(year, month, day, index);
        const jy = date[0], jm = date[1], jd = date[2];
        if (compareYmd(jy, jm, jd, year, month, day) > 0) return -1;
        const diff = toMillis(year, month, day, 0) - toMillis(jy, jm, jd, 0);
        const days = Math.floor(diff / 86400000);
        return Math.max(0, Math.min(days, 14));
    }

    /* ===================== 四柱（年/月/日/时干支） ===================== */
    // 年柱以立春为界：与当年立春日期比较精确判定（冬至/小寒/大寒段均属上一年）
    function calculateYearPillar(year, month, day) {
        let y = year;
        const lichun = getJieqiDate(year, 0); // [year, month, day] — 当年立春日期
        const lichunTime = toMillis(lichun[0], lichun[1], lichun[2], 12);
        const now = toMillis(year, month, day, 12);
        if (now < lichunTime) y = year - 1;
        const baseYear = 1900;
        const baseIndex = 36;
        const yearIndex = (baseIndex + (y - baseYear)) % 60;
        return LIUJIAZI[((yearIndex % 60) + 60) % 60];
    }

    // 月支按节气（节月）定，与 App 的 getMonthZhi 完全一致
    function getMonthZhi(year, month, day) {
        const jieqi = getCurrentJieqi(year, month, day, 12);
        switch (jieqi) {
            case '立春': case '雨水': return '寅';
            case '惊蛰': case '春分': return '卯';
            case '清明': case '谷雨': return '辰';
            case '立夏': case '小满': return '巳';
            case '芒种': case '夏至': return '午';
            case '小暑': case '大暑': return '未';
            case '立秋': case '处暑': return '申';
            case '白露': case '秋分': return '酉';
            case '寒露': case '霜降': return '戌';
            case '立冬': case '小雪': return '亥';
            case '大雪': case '冬至': return '子';
            case '小寒': case '大寒': return '丑';
            default: return '寅';
        }
    }

    function calculateMonthPillar(year, month, day, yearGan) {
        const monthZhi = getMonthZhi(year, month, day);
        const wuhudun = { '甲': '丙', '己': '丙', '乙': '戊', '庚': '戊', '丙': '庚', '辛': '庚', '丁': '壬', '壬': '壬', '戊': '甲', '癸': '甲' };
        const monthZhiList = ['寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥', '子', '丑'];
        const yinMonthGan = wuhudun[yearGan] || '丙';
        const yinGanIndex = TIANGAN.indexOf(yinMonthGan);
        const monthZhiIndex = monthZhiList.indexOf(monthZhi);
        const monthGanIndex = (yinGanIndex + monthZhiIndex) % 10;
        return TIANGAN[monthGanIndex] + monthZhi;
    }

    // 儒略日（整数部分）：与 App 同源，避免 DST 引起的日历天数误差
    function julianDay(y, m, d) {
        if (m <= 2) { y -= 1; m += 12; }
        const a = Math.floor(y / 100);
        const b = 2 - a + Math.floor(a / 4);
        return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + b - 1524;
    }

    // 日柱：1900-01-01 为甲戌日（baseGanzhiIndex=10），用儒略日整数差求干支
    function calculateDayPillar(year, month, day) {
        const daysDiff = julianDay(year, month, day) - julianDay(1900, 1, 1);
        const baseGanzhiIndex = 10;
        let ganzhiIndex = (baseGanzhiIndex + daysDiff) % 60;
        if (ganzhiIndex < 0) ganzhiIndex += 60;
        return LIUJIAZI[ganzhiIndex];
    }

    // 时柱：2 小时一个时辰（子=23:00~01:00，其余左闭右开）；不做 45 分进位（与 App 一致）
    function calculateTimePillar(hour, minute, dayGan) {
        let hourZhi = '子';
        let hourZhiIndex = 0;
        if (hour >= 23 || hour < 1) { hourZhi = '子'; hourZhiIndex = 0; }
        else if (hour >= 1 && hour < 3) { hourZhi = '丑'; hourZhiIndex = 1; }
        else if (hour >= 3 && hour < 5) { hourZhi = '寅'; hourZhiIndex = 2; }
        else if (hour >= 5 && hour < 7) { hourZhi = '卯'; hourZhiIndex = 3; }
        else if (hour >= 7 && hour < 9) { hourZhi = '辰'; hourZhiIndex = 4; }
        else if (hour >= 9 && hour < 11) { hourZhi = '巳'; hourZhiIndex = 5; }
        else if (hour >= 11 && hour < 13) { hourZhi = '午'; hourZhiIndex = 6; }
        else if (hour >= 13 && hour < 15) { hourZhi = '未'; hourZhiIndex = 7; }
        else if (hour >= 15 && hour < 17) { hourZhi = '申'; hourZhiIndex = 8; }
        else if (hour >= 17 && hour < 19) { hourZhi = '酉'; hourZhiIndex = 9; }
        else if (hour >= 19 && hour < 21) { hourZhi = '戌'; hourZhiIndex = 10; }
        else { hourZhi = '亥'; hourZhiIndex = 11; }
        const wushudun = { '甲': '甲', '己': '甲', '乙': '丙', '庚': '丙', '丙': '戊', '辛': '戊', '丁': '庚', '壬': '庚', '戊': '壬', '癸': '壬' };
        const startGan = wushudun[dayGan] || '甲';
        const startGanIndex = TIANGAN.indexOf(startGan);
        const hourGanIndex = (startGanIndex + hourZhiIndex) % 10;
        return TIANGAN[hourGanIndex] + hourZhi;
    }

    function daysInMonth(y, m) {
        return new Date(y, m, 0).getDate();
    }

    function calcSiZhu(date) {
        const year = date.getFullYear();
        const month = date.getMonth() + 1;
        const day = date.getDate();
        const hour = date.getHours();
        const minute = date.getMinutes();

        // 子时（hour>=23）日柱、时柱按次日计算（与 App 一致）
        let calcYear = year, calcMonth = month, calcDay = day;
        if (hour >= 23) {
            calcDay += 1;
            if (calcDay > daysInMonth(calcYear, calcMonth)) {
                calcDay = 1; calcMonth += 1;
                if (calcMonth > 12) { calcMonth = 1; calcYear += 1; }
            }
        }

        const yearPillar = calculateYearPillar(year, month, day);
        const monthPillar = calculateMonthPillar(year, month, day, yearPillar.charAt(0));
        const dayPillar = calculateDayPillar(calcYear, calcMonth, calcDay);
        const timePillar = calculateTimePillar(hour, minute, dayPillar.charAt(0));
        return { yearPillar, monthPillar, dayPillar, timePillar };
    }

    /* ===================== 阴阳遁 / 用局（三元） ===================== */
    function isYangDunByJieqi(jieqi) {
        return YANG_DUN_JIEQI.indexOf(jieqi) >= 0;
    }

    // 符头定三元（拆补法），与 Java getYuanIndexByFuTou / Python get_yuan_index_by_futou 一致：
    // 六十甲子中日干为甲/己者为符头，每 5 日一符头统辖 5 日为一元；
    // 取日柱之前(含当日)最近符头，按其地支判元：
    //   子午卯酉(四正)→上元(0)；寅申巳亥(四生)→中元(1)；辰戌丑未(四墓)→下元(2)。
    // 返回 0/1/2；日柱无效返回 -1。
    function getYuanIndexByFuTou(dayPillar) {
        if (!dayPillar || dayPillar.length < 2) return -1;
        const idx = LIUJIAZI.indexOf(dayPillar);
        if (idx < 0) return -1;
        const fuTouIdx = Math.floor(idx / 5) * 5;      // 往前最近符头(序号能被5整除→甲/己日)
        const fuTouZhi = fuTouIdx % 12;                // 符头地支
        if ([0, 3, 6, 9].indexOf(fuTouZhi) >= 0) return 0;   // 子卯午酉 上元
        if ([2, 5, 8, 11].indexOf(fuTouZhi) >= 0) return 1;  // 寅巳申亥 中元
        return 2;                                            // 丑辰未戌 下元
    }

    // 旧三等分法，仅作回退兼容（日柱缺失时）
    function getYuanIndexByDay(dayInJieqi) {
        if (dayInJieqi <= 5) return 0;
        if (dayInJieqi <= 10) return 1;
        return 2;
    }

    function getJuShuByJieqi(jieqi, dayInJieqi, dayPillar) {
        let yuan = getYuanIndexByFuTou(dayPillar);
        if (yuan < 0) yuan = getYuanIndexByDay(dayInJieqi); // 回退旧法，保证不返回错误结果
        for (let i = 0; i < YANG_DUN_JIEQI.length; i++) {
            if (YANG_DUN_JIEQI[i] === jieqi) return YANG_DUN_JU[i][yuan];
        }
        for (let i = 0; i < VIN_DUN_JIEQI.length; i++) {
            if (VIN_DUN_JIEQI[i] === jieqi) return VIN_DUN_JU[i][yuan];
        }
        return 1;
    }

    /* ===================== 地盘 / 天盘 ===================== */
    /**
     * 排地盘三奇六仪。九干固定次序「戊己庚辛壬癸丁丙乙」，自局数宫起布：
     * 阳遁按九宫数序顺行(+1)，阴遁逆行(−1)。
     * 阴遁「逆布六仪、顺布三奇」= 整条序列逆行，不可再反转序列本身（双重反转会
     * 让阴一局与阳一局完全相同）。与 App QiMenCalculator 同一口径。
     * 校验：阳一局 坎戊·坤己·震庚·巽辛·中壬·乾癸·兑丁·艮丙·离乙；
     *       阴九局 坎乙·坤丙·震丁·巽癸·中壬·乾辛·兑庚·艮己·离戊。
     */
    function arrangeDiPanTianGanStandard(ju) {
        const result = new Array(9);
        const order = ['戊', '己', '庚', '辛', '壬', '癸', '丁', '丙', '乙'];
        const startPos = Math.abs(ju) - 1;
        for (let i = 0; i < 9; i++) {
            const pos = ju > 0 ? (startPos + i) % 9 : (startPos - i + 9) % 9;
            result[pos] = order[i];
        }
        return result;
    }

    function getShiGanPosition(diPan, shiGan) {
        for (let i = 0; i < 9; i++) if (diPan[i] === shiGan) return i;
        return 0;
    }

    // 旬首所在宫：六甲遁于六仪，旬首所在宫 = 对应六仪在「地盘」的宫位（随局数变化，不可写死）
    function getXunShouPalace(xunShou, diPan) {
        const gan = XUNSHOU_GAN[xunShou];
        if (gan) {
            for (let i = 0; i < 9; i++) if (gan === diPan[i]) return i;
        }
        return 0;
    }

    /**
     * 值使门落宫：从旬首本宫起，按「时支与旬首地支的差值」沿【九宫数序】
     * 顺（阳）/逆（阴）数步，中宫寄坤二。与 App QiMenCalculator 同一口径。
     * 注意：八卦外围环序只用于星/门/神「排布」时的整体旋转，不能用于此处「推数」。
     */
    function getZhiShiPalace(xunShouPalace, xunShou, timeZhi, isYangDun) {
        const zhiIndex = DIZHI.indexOf(timeZhi);
        const shouZhiIndex = DIZHI.indexOf(xunShou.charAt(1));
        const steps = (zhiIndex - shouZhiIndex + 12) % 12;
        // 中宫无门：旬首落中宫时先寄坤二，再从坤二起数（否则会多/少走一宫）
        const start = xunShouPalace === 4 ? 1 : xunShouPalace;
        const target = isYangDun
            ? (start + steps) % 9
            : ((start - steps) % 9 + 9) % 9;
        return target === 4 ? 1 : target;
    }

    /**
     * 获取旬首信息。
     * 值符星 = 旬首所在宫的「地盘九星」；值使门 = 旬首所在宫的「地盘八门」（中宫寄坤）。
     * 返回 {xunShou, xunShouGan, xunShouPalace, zhiFuStar, zhiShiDoor}
     */
    function getXunShouGanForPillar(pillar) {
        const idx = LIUJIAZI.indexOf(pillar);
        const xunshouList = ['甲子', '甲戌', '甲申', '甲午', '甲辰', '甲寅'];
        const xunShou = idx >= 0 ? xunshouList[Math.floor(idx / 10)] : '甲子';
        return XUNSHOU_GAN[xunShou] || '戊';
    }

    function getXunShouInfoStandard(timeGan, timeZhi, diPan) {
        const shiGanzhi = timeGan + timeZhi;
        let shiIdx = LIUJIAZI.indexOf(shiGanzhi);
        if (shiIdx < 0) shiIdx = 0;
        const xunshouList = ['甲子', '甲戌', '甲申', '甲午', '甲辰', '甲寅'];
        const xunShou = xunshouList[Math.floor(shiIdx / 10)] || '甲子';
        const xunShouGan = XUNSHOU_GAN[xunShou] || '戊';
        const xunShouPalace = getXunShouPalace(xunShou, diPan);
        // 中宫寄坤随天芮：旬首落中宫时值符星取天芮、值使门取死门。
        const zhiFuStar = DI_PAN_STARS[xunShouPalace === 4 ? 1 : xunShouPalace];
        let zhiShiDoor = DI_PAN_DOORS[xunShouPalace === 4 ? 1 : xunShouPalace];
        if (!zhiShiDoor) zhiShiDoor = DI_PAN_DOORS[1];
        return { xunShou, xunShouGan, xunShouPalace, zhiFuStar, zhiShiDoor };
    }

    /* ===================== 九星 / 八门 / 八神 ===================== */
    function arrangeNineStarsStandard(zhiFuStar, zhiFuPalace, isYangDun) {
        // 转盘口径：八卦环序旋转八星，天禽固定中宫
        const ring = [0, 7, 2, 3, 8, 1, 6, 5]; // 坎 艮 震 巽 离 坤 兑 乾
        const ringStars = ['天蓬', '天任', '天冲', '天辅', '天英', '天芮', '天柱', '天心'];
        let starPos = ringStars.indexOf(zhiFuStar);
        if (starPos < 0) starPos = 5; // 天禽随天芮（ringStars[5] = 天芮）
        const ringPosOf = (palace) => {
            const seat = palace === 4 ? 1 : palace;
            for (let k = 0; k < 8; k++) if (ring[k] === seat) return k;
            return 0;
        };
        const offset = (ringPosOf(zhiFuPalace) - starPos + 8) % 8;
        const result = new Array(9);
        for (let k = 0; k < 8; k++) result[ring[k]] = ringStars[(k - offset + 8) % 8];
        result[4] = '天禽'; // 天禽固定中宫
        return result;
    }

    function arrangeEightDoorsStandard(zhiShiDoor, zhiShiPalace, isYangDun) {
        // 转盘口径：八卦环序旋转八门，中宫为空
        const ring = [0, 7, 2, 3, 8, 1, 6, 5]; // 坎 艮 震 巽 离 坤 兑 乾
        const ringDoors = ['休', '生', '伤', '杜', '景', '死', '惊', '开'];
        let doorPos = ringDoors.indexOf(zhiShiDoor);
        if (doorPos < 0) doorPos = 0;
        const ringPosOf = (palace) => {
            const seat = palace === 4 ? 1 : palace;
            for (let k = 0; k < 8; k++) if (ring[k] === seat) return k;
            return 0;
        };
        const offset = (ringPosOf(zhiShiPalace) - doorPos + 8) % 8;
        const result = new Array(9);
        for (let k = 0; k < 8; k++) result[ring[k]] = ringDoors[(k - offset + 8) % 8];
        result[4] = ''; // 中宫无门
        return result;
    }

    /**
     * 转盘口径排天盘三奇六仪：地盘八宫整体旋转，使「旬首六仪」落「值符落宫」。
     * 旋转按八卦八宫环序进行，中宫干不随盘旋转。
     */
    function arrangeTianPanTianGanStandard(diPan, xunShouGan, zhiFuPalace, isYangDun) {
        const ring = [0, 7, 2, 3, 8, 1, 6, 5]; // 坎 艮 震 巽 离 坤 兑 乾
        const diRing = ring.map(k => diPan[k]); // 地盘在八卦环序中的 8 个干
        let centerGan = diPan[4]; // 中宫干默认不随盘转
        let ganPos = diRing.indexOf(xunShouGan);
        if (ganPos < 0) {
            // 旬首六仪在中宫：按「禽寄坤」处理——与坤二宫的干互换后参与旋转，
            // 坤二原干退回中宫，保证「值符宫天盘干 = 旬首干」恒成立。
            ganPos = ring.indexOf(1);
            centerGan = diPan[1];
            diRing[ganPos] = xunShouGan;
        }
        const ringPosOf = (palace) => {
            const seat = palace === 4 ? 1 : palace;
            for (let k = 0; k < 8; k++) if (ring[k] === seat) return k;
            return 0;
        };
        const offset = (ringPosOf(zhiFuPalace) - ganPos + 8) % 8;
        const result = new Array(9);
        for (let k = 0; k < 8; k++) result[ring[k]] = diRing[(k - offset + 8) % 8];
        result[4] = centerGan;
        return result;
    }

    function arrangeEightGodsStandard(zhiFuPalace, isYangDun) {
        // 转盘口径：八卦环序顺/逆布，跳过中宫
        const result = new Array(9);
        const ring = [0, 7, 2, 3, 8, 1, 6, 5]; // 坎 艮 震 巽 离 坤 兑 乾
        // 阴遁只反转环序方向，次序表始终固定，避免与 Android 端双重反转错位。
        const bashenOrder = ['值符', '螣蛇', '太阴', '六合', '白虎', '玄武', '九地', '九天'];

        const seat = zhiFuPalace === 4 ? 1 : zhiFuPalace; // 中宫寄坤
        let ringIdx = 0;
        for (let k = 0; k < 8; k++) if (ring[k] === seat) { ringIdx = k; break; }

        for (let i = 0; i < 8; i++) {
            result[ring[ringIdx]] = bashenOrder[i];
            ringIdx = isYangDun ? (ringIdx + 1) % 8 : (ringIdx - 1 + 8) % 8;
        }
        result[4] = '';
        return result;
    }

    /* ===================== 格局克应（移植自 App QiMenGeJu，口径须逐项一致） ===================== */
    // 十干克应八十一格：{天盘干, 地盘干, 格名, 吉凶, 断语}
    const KE_YING_GE = [
        ["乙","乙","日奇伏吟","平","宜静宜守，不利谒贵求名"],
        ["乙","丙","奇仪顺遂","吉","吉星加临主升迁，凶星相逢主离别"],
        ["乙","丁","奇仪相佐","吉","文书事吉，利于合作，百事可为"],
        ["乙","戊","利阴害阳","凶","门凶墓迫，破财伤人，不利公开"],
        ["乙","己","日奇入墓","凶","被土暗昧，门凶事凶，门吉有救"],
        ["乙","庚","日奇被刑","凶","争讼财产，夫妻怀私"],
        ["乙","辛","青龙逃走","凶","六乙加辛龙逃走，主客俱伤，百事凶"],
        ["乙","壬","日奇天罗","凶","尊卑悖乱，官灾是非，有人谋害"],
        ["乙","癸","日奇地网","平","宜遁迹隐形、躲灾避难，退吉进凶"],
        ["丙","乙","日月并行","吉","阴阳得位，刚柔相合，谋为皆吉"],
        ["丙","丙","月奇悖师","凶","文书逼迫，票据文章，破耗遗失"],
        ["丙","丁","三奇顺遂","吉","文书吉利，常人宜静"],
        ["丙","戊","飞鸟跌穴","吉","丙加甲兮鸟跌穴，举动皆宜，百事俱吉"],
        ["丙","己","火悖入刑","凶","囚人刑杖，文书不行，吉凶看门"],
        ["丙","庚","荧入太白","凶","丙火入金乡，门户破财，盗贼遗失"],
        ["丙","辛","谋事成就","吉","月奇相合，凶象被合，谋事可成"],
        ["丙","壬","火入天罗","凶","为客不利，是非颇多"],
        ["丙","癸","月奇地网","凶","暗昧不明，阴人害事，灾祸颇多"],
        ["丁","乙","玉女奇生","吉","玉女奇生，加官进禄，婚姻财喜"],
        ["丁","丙","星随月转","平","贵人越级高升，常人乐中生悲"],
        ["丁","丁","奇入太阴","吉","文书即至，喜事遂心，万事如意"],
        ["丁","戊","青龙转光","吉","官人升迁，常人威昌，利婚求学"],
        ["丁","己","火入勾陈","凶","奸私仇冤，事因女人，谋为不利"],
        ["丁","庚","星奇受阻","凶","文书阻隔，消息不通，行人必归"],
        ["丁","辛","朱雀入狱","凶","罪人释囚，官人失位，牢狱之灾"],
        ["丁","壬","五神互合","吉","贵人恩诏，讼狱公平"],
        ["丁","癸","朱雀投江","凶","六丁加癸雀入江，文书口舌，音信沉溺"],
        ["戊","乙","青龙合灵","平","门吉事吉，门凶事凶"],
        ["戊","丙","青龙回首","吉","甲加丙兮龙回首，不问阴阳二遁，百事皆吉"],
        ["戊","丁","青龙耀明","吉","谒贵求名吉利；若值墓迫，惹是招非"],
        ["戊","戊","青龙伏吟","平","凡事闭塞阻滞，静守为吉"],
        ["戊","己","贵人入狱","凶","公私皆不利，冲出墓库方有转机"],
        ["戊","庚","值符飞宫","凶","直符加庚天乙飞，吉事不吉，凶事更凶"],
        ["戊","辛","青龙折足","凶","吉门尚可谋为，凶门招灾失财、有足疾"],
        ["戊","壬","青龙入牢","凶","凡阴阳皆不吉利，投资亏本"],
        ["戊","癸","青龙华盖","吉","为利而合，事有合绊，吉凶看门"],
        ["己","乙","墓神不明","平","地户蓬星，宜遁迹隐形"],
        ["己","丙","火悖地户","凶","男被冤害，女被淫污"],
        ["己","丁","朱雀入墓","平","文状词讼，先曲后直，拨云见日"],
        ["己","戊","犬遇青龙","吉","门吉可谋，门凶徒劳"],
        ["己","己","地户逢鬼","凶","病者必死，百事不遂，不可谋为"],
        ["己","庚","刑格返名","凶","谋为徒劳，先动不利，谨防谋害"],
        ["己","辛","游魂入墓","凶","人鬼相侵，鬼魅作祟，凡事谨慎"],
        ["己","壬","地网高张","凶","狡童佚女，奸情伤杀"],
        ["己","癸","地刑玄武","凶","男女病危，词讼有囚狱之灾"],
        ["庚","乙","太白逢星","平","退吉进凶，不宜强进"],
        ["庚","丙","太白入荧","凶","六庚加丙白入荧，贼即来，为主破财"],
        ["庚","丁","亭亭之格","平","因私匿起官司，门吉有救"],
        ["庚","戊","值符伏宫","凶","庚加直符天乙伏，百事不可谋"],
        ["庚","己","官符刑格","凶","官司被重刑，忌官事诉讼"],
        ["庚","庚","太白同宫","凶","又名战格，官灾横祸，兄弟雷攻"],
        ["庚","辛","白虎干格","凶","远行必凶，车祸血光，意外之灾"],
        ["庚","壬","小格","凶","加壬之时为小格，远行防失路"],
        ["庚","癸","大格","凶","庚加癸兮为大格，图谋未可通，百事凶"],
        ["辛","乙","白虎猖狂","凶","六辛加乙虎猖狂，主客两伤，婚姻修造大凶"],
        ["辛","丙","干合悖师","凶","官非财引，随门就事"],
        ["辛","丁","狱神得奇","吉","囚逢天赦，其利倍盈"],
        ["辛","戊","困龙被伤","凶","官司破财，宜防灾静处"],
        ["辛","己","入狱自刑","凶","奴仆背主，诉讼难理"],
        ["辛","庚","白虎出力","凶","主客相残，血溅其身"],
        ["辛","辛","伏吟天庭","平","公废私就，讼狱自招其刑"],
        ["辛","壬","凶蛇入狱","凶","两男争女，狱讼不息"],
        ["辛","癸","天牢华盖","凶","误入天网，动止皆亏"],
        ["壬","乙","小蛇得势","吉","女柔男健，禄马光华"],
        ["壬","丙","水蛇入火","凶","官灾刑禁，其时难停"],
        ["壬","丁","干合蛇刑","平","文书牵连，贵人行，男吉女凶"],
        ["壬","戊","小蛇化龙","吉","男人发达，女为产妇"],
        ["壬","己","反吟蛇刑","凶","讼败祸将罹，顺守或可吉"],
        ["壬","庚","太白擒蛇","平","刑狱公平，可剖邪正"],
        ["壬","辛","螣蛇相缠","凶","谋望被人欺瞒，吉门亦不安宁"],
        ["壬","壬","蛇入地罗","平","外人缠绕，内事萦绕"],
        ["壬","癸","幼女奸淫","凶","家丑外扬，门吉星凶福反悔"],
        ["癸","乙","华盖逢星","平","凡平贵禄，以门断吉"],
        ["癸","丙","华盖悖师","凶","贵贱不利，上人行"],
        ["癸","丁","螣蛇夭矫","凶","六癸加丁蛇夭矫，忧惶之事必至"],
        ["癸","戊","天乙会合","吉","吉门财婚喜，凶迫祸非顾"],
        ["癸","己","华盖地户","凶","偏宜避厄，音信隔男女"],
        ["癸","庚","太白入网","凶","暴力争讼，其罪自承"],
        ["癸","辛","网盖天牢","凶","官司败诉，死罪之刑"],
        ["癸","壬","复见螣蛇","凶","外人缠绕，内事萦绕"],
        ["癸","癸","天网四张","凶","天网四张无路走，百物自伤"]
    ];

    // 六仪击刑：天盘六仪加临所刑之宫。宫序 0坎 1坤 2震 3巽 4中 5乾 6兑 7艮 8离
    const JI_XING = [
        ["戊", "震三", "子刑卯"], ["己", "坤二", "戌刑未"], ["庚", "艮八", "申刑寅"],
        ["辛", "离九", "午自刑"], ["壬", "巽四", "辰自刑"], ["癸", "巽四", "寅刑巳"]
    ];
    const JI_XING_PALACE = [2, 1, 7, 8, 3, 3];

    // 三奇得使：{天盘奇, 地盘仪, 格名, 六甲}
    const SAN_QI_DE_SHI = [
        ["乙", "己", "乙奇得使", "甲戌"], ["乙", "辛", "乙奇得使", "甲午"],
        ["丙", "戊", "丙奇得使", "甲子"], ["丙", "庚", "丙奇得使", "甲申"],
        ["丁", "壬", "丁奇得使", "甲辰"], ["丁", "癸", "丁奇得使", "甲寅"]
    ];

    // 三奇升殿 / 受制：{奇, 宫序字符串, 格名, 吉凶, 断语}
    const SAN_QI_LIN_GONG = [
        ["乙", "2", "日出扶桑", "吉", "乙奇临震，有禄之乡，贵人升于乙卯正殿"],
        ["丙", "8", "月照端门", "吉", "丙奇到离，火旺之地，贵人升于丙午正殿"],
        ["丁", "6", "丁见西方", "吉", "丁奇临兑，天之神位，贵人升于丁酉本殿"],
        ["乙", "5", "三奇受制", "凶", "乙奇临乾，木入金乡，受制而万事不可举"],
        ["丙", "0", "三奇受制", "凶", "丙奇临坎，火入水乡，受制而万事不可举"]
    ];

    // 地盘九星本位（与 DI_PAN_STARS 同序）与九宫对冲
    const BEN_WEI_STAR = DI_PAN_STARS;
    const DUI_CHONG = [8, 7, 6, 5, 4, 3, 2, 1, 0];

    function findKeYingGe(tianGan, diGan) {
        if (!tianGan || !diGan) return null;
        for (let i = 0; i < KE_YING_GE.length; i++) {
            const g = KE_YING_GE[i];
            if (g[0] === tianGan && g[1] === diGan) return g;
        }
        return null;
    }

    // 三奇入墓：乙临坤二(1)，丙丁临乾六(5)
    function isQiRuMu(tianGan, palace) {
        if (!tianGan) return false;
        if (tianGan === '乙' && palace === 1) return true;
        if ((tianGan === '丙' || tianGan === '丁') && palace === 5) return true;
        return false;
    }

    // 门迫：门五行克宫五行
    function isMenPo(door, palace) {
        if (!door) return false;
        let doorWx = null;
        switch (door) {
            case '休': doorWx = '水'; break;
            case '生': case '死': doorWx = '土'; break;
            case '伤': case '杜': doorWx = '木'; break;
            case '景': doorWx = '火'; break;
            case '惊': case '开': doorWx = '金'; break;
            default: return false;
        }
        return isKe(doorWx, PALACE_WUXING[palace]);
    }

    // 九遁：判某宫是否成九遁之一，返回遁名，否则 null
    function detectJiuDun(door, tianGan, diGan, god, palace) {
        if (!door || !tianGan) return null;
        if (door === '生' && tianGan === '丙' && diGan === '丁') return '天遁';
        if (door === '开' && tianGan === '乙' && diGan === '己') return '地遁';
        if (door === '休' && tianGan === '丁' && god === '太阴') return '人遁';
        if (door === '生' && tianGan === '丙' && god === '九天') return '神遁';
        if (door === '杜' && tianGan === '乙' && god === '九地') return '鬼遁';
        if (door === '开' && tianGan === '乙' && palace === 3) return '风遁';
        if (tianGan === '乙' && diGan === '辛' && (door === '开' || door === '休' || door === '生')) return '云遁';
        if (door === '休' && tianGan === '乙' && palace === 0) return '龙遁';
        if (door === '生' && tianGan === '乙' && palace === 7) return '虎遁';
        return null;
    }

    /**
     * 每宫格局净调整（与 App QiMenGeJu.geJuPerPalace 逐项一致）：
     * gj[i][0] = 净调整分（吉格+、凶格−，大凶格局额外更负）
     * gj[i][1] = 是否含大凶格局（门迫/六仪击刑/九星伏吟/九星反吟），1=是
     * 仅计入有固定方位的格局；无方位的时级格局（五不遇时、时干入墓）不计入单宫。
     */
    function geJuPerPalace(tianPan, diPan, doors, eightGods, nineStars,
                          dayGan, timeGan, timePillar, zhiShiPalace, xunShou) {
        const gj = [];
        for (let i = 0; i < 9; i++) gj.push([0, 0]);
        if (!tianPan || !diPan) return gj;
        const yi = XUNSHOU_GAN[xunShou] || null;

        for (let i = 0; i < 9; i++) {
            const tp = tianPan[i], dp = diPan[i];
            if (tp == null || dp == null) continue;
            // 十干克应
            const ge = findKeYingGe(tp, dp);
            if (ge) {
                if (ge[3] === '吉') gj[i][0] += 1;
                else if (ge[3] === '凶') gj[i][0] -= 2;
            }
            // 三奇得使（吉）
            for (let k = 0; k < SAN_QI_DE_SHI.length; k++) {
                const s = SAN_QI_DE_SHI[k];
                if (s[0] === tp && s[1] === dp) gj[i][0] += 1;
            }
            // 伏宫格、飞宫格（凶）
            if (yi) {
                if (tp === '庚' && dp === yi) gj[i][0] -= 2;
                if (tp === yi && dp === '庚') gj[i][0] -= 2;
            }
            // 悖格（凶）
            if (tp === '丙' && (dp === '庚' || dp === '丙' || (yi && dp === yi))) gj[i][0] -= 2;
            // 三奇升殿（吉）/ 受制（凶）
            for (let k = 0; k < SAN_QI_LIN_GONG.length; k++) {
                const s = SAN_QI_LIN_GONG[k];
                if (s[0] === tp && parseInt(s[1], 10) === i) {
                    if (s[3] === '吉') gj[i][0] += 1;
                    else if (s[3] === '凶') gj[i][0] -= 2;
                }
            }
            // 九遁（吉）
            if (detectJiuDun(doors ? doors[i] : null, tp, dp, eightGods ? eightGods[i] : null, i)) gj[i][0] += 1;
            // 天网四张（凶）
            if (tp === '癸') gj[i][0] -= 2;
            // 三奇入墓（凶）
            if (isQiRuMu(tp, i)) gj[i][0] -= 2;
            // 门迫（大凶）
            if (doors && isMenPo(doors[i], i)) { gj[i][0] -= 3; gj[i][1] = 1; }
        }
        // 玉女守门（吉）：值使宫地盘为丁
        if (zhiShiPalace >= 0 && zhiShiPalace < 9 && diPan[zhiShiPalace] === '丁') {
            gj[zhiShiPalace][0] += 1;
        }
        // 九星伏吟、反吟（大凶）。转盘口径下天禽常居中宫，中宫不参与伏反吟判定
        if (nineStars) {
            for (let i = 0; i < 9; i++) {
                if (i === 4) continue;
                if (!nineStars[i]) continue;
                if (nineStars[i] === BEN_WEI_STAR[i]) { gj[i][0] -= 2; gj[i][1] = 1; }
                if (DUI_CHONG[i] !== i && nineStars[i] === BEN_WEI_STAR[DUI_CHONG[i]]) { gj[i][0] -= 3; gj[i][1] = 1; }
            }
        }
        // 六仪击刑（大凶）
        for (let k = 0; k < JI_XING.length; k++) {
            const p = JI_XING_PALACE[k];
            if (JI_XING[k][0] === tianPan[p]) { gj[p][0] -= 2; gj[p][1] = 1; }
        }
        return gj;
    }

    function kongWangOfDay(dayPillar) {
        const idx = LIUJIAZI.indexOf(dayPillar);
        if (idx < 0) return '';
        return ['戌亥', '申酉', '午未', '辰巳', '寅卯', '子丑'][Math.floor(idx / 10)] || '';
    }
    function isPalaceInKongWang(palace, kongWang) {
        if (!kongWang) return false;
        const palaceZhis = ['子', '未申', '卯', '辰巳', '', '戌亥', '酉', '丑寅', '午'];
        for (const ch of palaceZhis[palace]) if (kongWang.includes(ch)) return true;
        return false;
    }

    /* ===================== 旺衰 / 吉凶 ===================== */
    function getYueLingWuXing(jieqi) {
        if (!jieqi) return '木';
        switch (jieqi) {
            case '立春': case '雨水': case '惊蛰': case '春分': return '木';   // 寅/卯月
            case '清明': case '谷雨': return '土';   // 辰月
            case '立夏': case '小满': case '芒种': case '夏至': return '火';   // 巳/午月
            case '小暑': case '大暑': return '土';   // 未月
            case '立秋': case '处暑': case '白露': case '秋分': return '金';   // 申/酉月
            case '寒露': case '霜降': return '土';   // 戌月
            case '立冬': case '小雪': case '大雪': case '冬至': return '水';   // 亥/子月
            case '小寒': case '大寒': return '土';   // 丑月
            default: return '木';
        }
    }

    // 各宫旺相休囚死：用神=宫五行，时令=月令五行
    // 标准口诀「当令者旺、令生者相、生令者休、克令者囚、令克者死」。
    // 校验（春月木当令）：木旺、火相、水休、金囚、土死。
    // 「囚/死」方向：克令者（用神克时令）为囚；令克者（时令克用神）为死，不可对调。
    function calculateWangCui(jieqi) {
        const ling = getYueLingWuXing(jieqi);
        const wc = new Array(9);
        for (let i = 0; i < 9; i++) {
            const yong = PALACE_WUXING[i];
            if (yong === ling) wc[i] = '旺';
            else if (isSheng(ling, yong)) wc[i] = '相';
            else if (isSheng(yong, ling)) wc[i] = '休';
            else if (isKe(yong, ling)) wc[i] = '囚';   // 克令者囚
            else wc[i] = '死';                         // 令克者死
        }
        return wc;
    }

    // 全盘基调：取整体排盘四核心宫（值符/值使/日干/时干）的星门神旺衰基础分，
    // 得出本盘宏观吉凶倾向（−1 偏凶 / 0 均衡 / +1 偏吉）。与 App calcBoardBias 一致。
    function calcBoardBias(nineStars, eightDoors, eightGods, wangCui,
                           zhiFuPalace, zhiShiPalace, riGanPalace, shiGanPalace) {
        const used = new Array(9).fill(false);
        const core = [zhiFuPalace, zhiShiPalace, riGanPalace, shiGanPalace];
        let sum = 0;
        for (const p of core) {
            if (p < 0 || p >= 9 || used[p]) continue;
            used[p] = true;
            sum += luckScore(nineStars[p], eightDoors[p], eightGods[p], wangCui[p]);
        }
        if (sum >= 8) return 1;
        if (sum <= -8) return -1;
        return 0;
    }

    // 综合评等原始分：星+门+神+旺衰（不含格局，格局由 calculate 分层并入）
    function luckScore(star, door, god, wangCui) {
        let score = 0;
        if (star) {
            if (star === '天辅' || star === '天心' || star === '天禽') score += 3;
            else if (star === '天任') score += 2;
            else if (star === '天冲') score += 1;
            else if (star === '天英') score += 0;
            else if (star === '天蓬' || star === '天芮' || star === '天柱') score -= 2;
        }
        if (door && door !== '') {
            if (door === '开' || door === '生') score += 3;
            else if (door === '休') score += 2;
            else if (door === '景') score += 1;
            else if (door === '杜') score += 0;
            else if (door === '惊') score -= 1;
            else if (door === '伤' || door === '死') score -= 3;
        }
        if (god && god !== '') {
            if (god === '值符') score += 3;
            else if (god === '九天' || god === '太阴' || god === '六合') score += 2;
            else if (god === '九地') score += 0;
            else if (god === '螣蛇') score -= 1;
            else if (god === '白虎' || god === '玄武') score -= 3;
        }
        if (wangCui) {
            if (wangCui === '旺') score += 3;
            else if (wangCui === '相') score += 2;
            else if (wangCui === '休') score += 0;
            else if (wangCui === '囚') score -= 2;
            else if (wangCui === '死') score -= 3;
        }
        return score;
    }

    // 把综合分映射为吉凶标签（与 App scoreToLabel 一致）
    function scoreToLabel(score) {
        if (score >= 5) return '大吉';
        if (score >= 3) return '吉';
        if (score >= 1) return '平吉';
        if (score >= -1) return '平';
        if (score >= -3) return '平凶';
        if (score >= -5) return '凶';
        return '大凶';
    }

    // 兼容别名：仅基础分的吉凶（不含格局），供可能的历史调用使用
    function getLuckSymbol(star, door, god, wangCui) {
        return scoreToLabel(luckScore(star, door, god, wangCui));
    }

    /* ===================== 主入口 ===================== */
    function calculate(date) {
        const year = date.getFullYear();
        const month = date.getMonth() + 1;
        const day = date.getDate();
        const hour = date.getHours();
        const minute = date.getMinutes();

        const sizhu = calcSiZhu(date);
        const jieqi = getCurrentJieqi(year, month, day, 12); // 节气名取正午 12:00 为界（与 App 一致）
        const isYangDun = isYangDunByJieqi(jieqi);
        const daysInto = getDaysIntoJieqi(year, month, day, jieqi); // 0..14
        const dayInJieqi = daysInto + 1;                            // 1..15（1 基，仅回退兼容）
        const ju = getJuShuByJieqi(jieqi, dayInJieqi, sizhu.dayPillar); // 符头定元，与 Java/Python 一致

        const timeGan = sizhu.timePillar.charAt(0);
        const timeZhi = sizhu.timePillar.charAt(1);

        const diPanJu = isYangDun ? ju : -ju;
        const diPan = arrangeDiPanTianGanStandard(diPanJu);

        const xs = getXunShouInfoStandard(timeGan, timeZhi, diPan);
        const xunShou = xs.xunShou;
        const xunShouGan = xs.xunShouGan;
        const xunShouPalace = xs.xunShouPalace;
        const zhiFuStar = xs.zhiFuStar;
        const zhiShiDoor = xs.zhiShiDoor;

        // 值符随时干：时干为六甲(甲)时不入地盘，取其遁首六仪(旬首六仪)所在宫
        const zhiFuGan = (timeGan === '甲') ? xunShouGan : timeGan;
        const zhiFuPalaceRaw = getShiGanPosition(diPan, zhiFuGan);
        // 时干落中宫：中宫无星门神，值符宫一律寄坤二，出口即转换，下游不再各转一次
        const zhiFuPalace = zhiFuPalaceRaw === 4 ? 1 : zhiFuPalaceRaw;
        const zhiShiPalace = getZhiShiPalace(xunShouPalace, xunShou, timeZhi, isYangDun);

        const nineStars = arrangeNineStarsStandard(zhiFuStar, zhiFuPalace, isYangDun);
        const eightDoors = arrangeEightDoorsStandard(zhiShiDoor, zhiShiPalace, isYangDun);
        const tianPan = arrangeTianPanTianGanStandard(diPan, xunShouGan, zhiFuPalace, isYangDun);
        const eightGods = arrangeEightGodsStandard(zhiFuPalace, isYangDun);

        const wangCui = calculateWangCui(jieqi);

        // 全盘校准评分（基于整体排盘，与 App QiMenCalculator 一致）：
        // ① 定位日干宫、时干宫（主体/事体用神宫）
        const dayGan = sizhu.dayPillar.charAt(0);
        // 天盘无甲：甲遁旬首六仪，用旬首六仪所在宫代替。
        const riGanOnPan = dayGan === '甲' ? getXunShouGanForPillar(sizhu.dayPillar) : dayGan;
        const shiGanOnPan = timeGan === '甲' ? xunShouGan : timeGan;
        const riGanPalace = tianPan.indexOf(riGanOnPan);
        const shiGanPalace = tianPan.indexOf(shiGanOnPan);
        // ② 全盘基调：四核心宫基础分 → 宏观倾向（−1/0/+1）
        const boardBias = calcBoardBias(nineStars, eightDoors, eightGods, wangCui,
                                        zhiFuPalace, zhiShiPalace, riGanPalace, shiGanPalace);
        // ③ 分层融合：逐宫 = 基础分 + 格局净分 + 全盘基调；大凶格局封顶「平吉」
        const gj = geJuPerPalace(tianPan, diPan, eightDoors, eightGods, nineStars,
                                 dayGan, timeGan, sizhu.timePillar, zhiShiPalace, xunShou);
        const luck = new Array(9);
        for (let i = 0; i < 9; i++) {
            // 中宫天禽寄坤，不参与评级、格局、空亡与吉宫计数；旺衰同样留空，与 Android 端一致。
            if (i === 4) {
                luck[i] = '平';
                wangCui[i] = '';
                continue;
            }
            let score = luckScore(nineStars[i], eightDoors[i], eightGods[i], wangCui[i])
                      + gj[i][0] + boardBias;
            if (i !== 4 && isPalaceInKongWang(i, kongWangOfDay(sizhu.dayPillar))) score -= 1;
            if (gj[i][1] === 1 && score > 1) score = 1;   // 大凶格局封顶「平吉」
            luck[i] = scoreToLabel(score);
        }

        const palaceData = new Array(9);
        for (let i = 0; i < 9; i++) {
            palaceData[i] = {
                palaceName: PALACE_NAMES[i],
                direction: DIRECTIONS[i],
                directionSymbol: DIRECTION_SYMBOLS[i],
                gua: GUA_SYMBOLS[i],
                god: eightGods[i],
                star: nineStars[i],
                door: eightDoors[i],
                tianGan: tianPan[i],
                diGan: diPan[i],
                luck: luck[i],
                wangCui: wangCui[i],
                palaceIndex: i
            };
        }

        return {
            yearPillar: sizhu.yearPillar,
            monthPillar: sizhu.monthPillar,
            dayPillar: sizhu.dayPillar,
            timePillar: sizhu.timePillar,
            jieqi, isYangDun, ju,
            dayInJieqi, daysIntoJieqi: daysInto,
            xunShou, xunShouGan, zhiFuStar, zhiShiDoor,
            zhiFuPalace, zhiShiPalace,
            diPanTianGan: diPan, tianPanTianGan: tianPan,
            nineStars, eightDoors, eightGods, wangCui, luck, palaceData
        };
    }

    global.QiMenCalc = {
        calculate,
        getCurrentJieqi,
        getJieqiDate,
        getDaysIntoJieqi
    };
})(window);
