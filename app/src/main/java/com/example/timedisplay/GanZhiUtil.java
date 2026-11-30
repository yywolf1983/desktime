package com.example.timedisplay;

import java.util.Calendar;

/**
 * 全项目唯一的干支推算工具。
 *
 * 统一口径：
 *  - 年柱：以立春为界；
 *  - 月柱：以节气（节）为界，五虎遁自寅月起；
 *  - 日柱：整数儒略日差分，1900-01-01 为甲戌（索引 10）；
 *  - 时柱：五鼠遁自子时起；
 *  - 晚子时（23:00-24:00）归次日：日/月/年柱一并进位，避免此前
 *    「日柱进位、年月柱仍停在当日」的拼盘盘面。
 *
 * 该工具类不依赖 Activity，供首页、命理页与五运六气页共同调用。
 */
public final class GanZhiUtil {

    public static final String[] TIANGAN = {"甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"};
    public static final String[] DIZHI = {"子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"};
    public static final String[] LIUJIAZI = {
        "甲子", "乙丑", "丙寅", "丁卯", "戊辰", "己巳", "庚午", "辛未", "壬申", "癸酉",
        "甲戌", "乙亥", "丙子", "丁丑", "戊寅", "己卯", "庚辰", "辛巳", "壬午", "癸未",
        "甲申", "乙酉", "丙戌", "丁亥", "戊子", "己丑", "庚寅", "辛卯", "壬辰", "癸巳",
        "甲午", "乙未", "丙申", "丁酉", "戊戌", "己亥", "庚子", "辛丑", "壬寅", "癸卯",
        "甲辰", "乙巳", "丙午", "丁未", "戊申", "己酉", "庚戌", "辛亥", "壬子", "癸丑",
        "甲寅", "乙卯", "丙辰", "丁巳", "戊午", "己未", "庚申", "辛酉", "壬戌", "癸亥"
    };

    /** 月支序：寅为 0（五虎遁自寅月起），与 DIZHI 的子为 0 不同。 */
    private static final String[] MONTH_ZHI = {"寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥", "子", "丑"};
    /** 五虎遁：甲己→丙、乙庚→戊、丙辛→庚、丁壬→壬、戊癸→甲。 */
    private static final int[] WU_HU_DUN_GAN = {2, 4, 6, 8, 0, 2, 4, 6, 8, 0};
    /** 五鼠遁：甲己→甲、乙庚→丙、丙辛→戊、丁壬→庚、戊癸→壬。 */
    private static final int[] WU_SHU_DUN_GAN = {0, 2, 4, 6, 8, 0, 2, 4, 6, 8};

    private GanZhiUtil() {}

    /** 年柱：立春前算上一年。 */
    public static String getYearPillar(int year, int month, int day) {
        int y = year;
        Calendar cal = Calendar.getInstance();
        cal.set(year, month - 1, day, 12, 0, 0);
        cal.set(Calendar.MILLISECOND, 0);
        int[] lichun = JieqiData.getJieqiDate(year, 0);
        Calendar lichunCal = Calendar.getInstance();
        lichunCal.set(lichun[0], lichun[1] - 1, lichun[2], 12, 0, 0);
        lichunCal.set(Calendar.MILLISECOND, 0);
        if (cal.before(lichunCal)) y = year - 1;

        int index = Math.floorMod(36 + (y - 1900), 60); // 1900 = 庚子（索引 36）
        return LIUJIAZI[index];
    }

    /** 月支：按节气分段（寅月自立春起）。 */
    public static String getMonthZhi(int year, int month, int day) {
        Calendar cal = Calendar.getInstance();
        cal.set(year, month - 1, day, 12, 0, 0);
        cal.set(Calendar.MILLISECOND, 0);
        switch (JieqiData.getCurrentJieqi(cal)) {
            case "立春": case "雨水": return "寅";
            case "惊蛰": case "春分": return "卯";
            case "清明": case "谷雨": return "辰";
            case "立夏": case "小满": return "巳";
            case "芒种": case "夏至": return "午";
            case "小暑": case "大暑": return "未";
            case "立秋": case "处暑": return "申";
            case "白露": case "秋分": return "酉";
            case "寒露": case "霜降": return "戌";
            case "立冬": case "小雪": return "亥";
            case "大雪": case "冬至": return "子";
            case "小寒": case "大寒": return "丑";
            default: return "寅";
        }
    }

    /** 月柱：五虎遁，月支偏移量按「寅=0」计算。 */
    public static String getMonthPillar(int year, int month, int day) {
        String yearGan = getYearPillar(year, month, day).substring(0, 1);
        String monthZhi = getMonthZhi(year, month, day);
        int yearGanIdx = indexOf(TIANGAN, yearGan);
        int monthZhiIdx = indexOf(MONTH_ZHI, monthZhi);
        int ganIdx = Math.floorMod(WU_HU_DUN_GAN[yearGanIdx < 0 ? 0 : yearGanIdx] + monthZhiIdx, 10);
        return TIANGAN[ganIdx] + monthZhi;
    }

    /** 日柱：整数儒略日差分，避免夏令时切换造成的 ±1 天。 */
    public static String getDayPillar(int year, int month, int day) {
        int daysDiff = julianDay(year, month, day) - julianDay(1900, 1, 1);
        return LIUJIAZI[Math.floorMod(10 + daysDiff, 60)]; // 1900-01-01 = 甲戌
    }

    private static int julianDay(int y, int m, int d) {
        if (m <= 2) { y -= 1; m += 12; }
        int a = y / 100;
        int b = 2 - a + a / 4;
        return (int) (365.25 * (y + 4716)) + (int) (30.6001 * (m + 1)) + d + b - 1524;
    }

    /** 时柱：五鼠遁；传入的日干须为「晚子时归次日」后的日干。 */
    public static String getTimePillar(int hour, int minute, String dayGan) {
        int shichenIdx = ((hour + 1) / 2) % 12; // 23→0, 0→0, 1→1, ..., 21→10, 22→11
        int dayGanIdx = indexOf(TIANGAN, dayGan);
        int ganIdx = Math.floorMod(WU_SHU_DUN_GAN[dayGanIdx < 0 ? 0 : dayGanIdx] + shichenIdx, 10);
        return TIANGAN[ganIdx] + DIZHI[shichenIdx];
    }

    /** 四柱统一入口：晚子时归次日，年/月/日/时全部使用同一套日期。 */
    public static String[] getFourPillars(int year, int month, int day, int hour, int minute) {
        Calendar cal = Calendar.getInstance();
        cal.set(year, month - 1, day, 12, 0, 0);
        cal.set(Calendar.MILLISECOND, 0);
        if (hour >= 23) cal.add(Calendar.DAY_OF_MONTH, 1);

        int y = cal.get(Calendar.YEAR);
        int m = cal.get(Calendar.MONTH) + 1;
        int d = cal.get(Calendar.DAY_OF_MONTH);
        String yearPillar = getYearPillar(y, m, d);
        String monthPillar = getMonthPillar(y, m, d);
        String dayPillar = getDayPillar(y, m, d);
        String timePillar = getTimePillar(hour, minute, dayPillar.substring(0, 1));
        return new String[]{yearPillar, monthPillar, dayPillar, timePillar};
    }

    private static int indexOf(String[] arr, String key) {
        for (int i = 0; i < arr.length; i++) {
            if (arr[i].equals(key)) return i;
        }
        return -1;
    }
}
