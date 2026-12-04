package com.example.timedisplay;

import java.util.Arrays;
import java.util.HashMap;

/**
 * 奇门遁甲时家转盘排盘算法（唯一权威实现）。
 *
 * 首页九宫（NinePalacePanel）与奇门遁甲详情页（FullNinePalaceActivity）都必须
 * 调用本类的 {@link #calculate} 来获取排盘结果，禁止在两处各自实现，以免出现
 * 阴阳遁、三元用局、地盘、天盘、旬首、旺衰等算法分歧导致「吉凶判断不一致」。
 *
 * 算法要点（统一定义）：
 *  - 用局：按节气 + 节气内第几天（三元上/中/下元）查表。
 *  - 地盘：九干固定次序戊己庚辛壬癸丁丙乙，自局数宫起，阳遁顺行(+1)、阴遁逆行(−1)。
 *  - 旬首：时辰干支落于六十甲子哪一旬，其值符星/值使门 = 地盘该旬首宫的固定九星/八门（中宫寄坤）。
 *  - 天盘：随值符旋转，使「旬首六仪」（值符星携带之干）落值符宫。
 *  - 旺衰：以「宫五行」为用神、「节气月令五行」为时令，按「当令者旺、令生者相、
 *          生令者休、克令者囚、令克者死」判定旺相休囚死（囚/死方向不可对调）。
 *  - 吉凶：综合星、门、神、旺衰打分得到 大吉/吉/平吉/平/平凶/凶/大凶。
 */
public final class QiMenCalculator {

    // ===== 基础干支与排盘常量 =====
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

    // 定局：阳遁段 / 阴遁段节气序
    private static final String[] YANG_DUN_JIEQI = {"冬至","小寒","大寒","立春","雨水","惊蛰",
                                                   "春分","清明","谷雨","立夏","小满","芒种"};
    private static final String[] YIN_DUN_JIEQI  = {"夏至","小暑","大暑","立秋","处暑","白露",
                                                   "秋分","寒露","霜降","立冬","小雪","大雪"};
    // 三元局数表：[节气索引][上元/中元/下元]
    private static final int[][] YANG_DUN_JU = {
        {1,7,4},{2,8,5},{3,9,6},{8,5,2},{9,6,3},{1,7,4},
        {3,9,6},{4,1,7},{5,2,8},{4,1,7},{5,2,8},{6,3,9}
    };
    private static final int[][] YIN_DUN_JU = {
        {9,3,6},{8,2,5},{7,1,4},{2,5,8},{1,4,7},{9,3,6},
        {7,1,4},{6,9,3},{5,8,2},{6,9,3},{5,8,2},{4,7,1}
    };

    // 地盘九星（宫序：坎坤震巽中乾兑艮离）
    private static final String[] DI_PAN_STARS = {"天蓬","天芮","天冲","天辅","天禽","天心","天柱","天任","天英"};
    // 地盘八门（中宫无门寄坤）
    private static final String[] DI_PAN_DOORS = {"休","死","伤","杜","","开","惊","生","景"};
    // 六甲旬首遁于六仪
    private static final HashMap<String, String> XUNSHOU_GAN = new HashMap<String, String>();
    static {
        XUNSHOU_GAN.put("甲子", "戊"); XUNSHOU_GAN.put("甲戌", "己"); XUNSHOU_GAN.put("甲申", "庚");
        XUNSHOU_GAN.put("甲午", "辛"); XUNSHOU_GAN.put("甲辰", "壬"); XUNSHOU_GAN.put("甲寅", "癸");
    }

    // 节气判定统一由 JieqiData（寿星公式）提供；此处不再保留任何固定日期表，避免多口径并存。

    // 宫五行（宫序：坎坤震巽中乾兑艮离）
    private static final String[] PALACE_WUXING = {"水", "土", "木", "木", "土", "金", "金", "土", "火"};

    private QiMenCalculator() {}

    /** 排盘结果：两页统一从该结构取数，保证吉凶判读完全一致。 */
    public static class Result {
        public String[] nineStars = new String[9];      // 九星
        public String[] eightDoors = new String[9];      // 八门（中宫为空串）
        public String[] eightGods = new String[9];      // 八神（中宫为空串）
        public String[] tianPanTianGan = new String[9];  // 天盘天干
        public String[] diPanTianGan = new String[9];   // 地盘天干
        public String[] wangCui = new String[9];        // 旺相休囚死
        public String[] luck = new String[9];           // 吉凶（大吉/吉/平吉/平/平凶/凶/大凶）

        public int zhiFuPalace;     // 值符落宫
        public int zhiShiPalace;    // 值使落宫
        public int riGanPalace;     // 日干落宫
        public int shiGanPalace;    // 时干落宫

        public String xunShou;      // 旬首
        public String xunShouGan;   // 旬首六仪
        public String zhiFuStar;    // 值符星
        public String zhiShiDoor;   // 值使门

        public int ju;              // 用局数（1..9，阳遁为正/阴遁在外部以负号表示）
        public boolean isYangDun;   // 阳遁/阴遁
        public String jieqi;        // 节气
    }

    /**
     * 计算奇门排盘。
     *
     * @param yearPillar/monthPillar/dayPillar/timePillar 四柱（如 "甲子"）
     * @param jieqi    节气名（建议由 JieqiData.getCurrentJieqi 取得，保证界面一致）
     * @param dayInJieqi 节气内第几天（1 基，1..15，建议由 JieqiData.getDaysIntoJieqi+1）
     */
    public static Result calculate(String yearPillar, String monthPillar,
                                   String dayPillar, String timePillar,
                                   String jieqi, int dayInJieqi) {
        Result r = new Result();
        r.jieqi = jieqi;
        // 三元用局改由日柱符头判定（拆补法）：符头每5日一换，上/中/下元由符头地支决定，
        // 不再按「节气内第几天」机械三等分。dayInJieqi 仅保留作接口兼容。
        r.ju = getJuShuByFuTou(jieqi, dayPillar, dayInJieqi);
        r.isYangDun = isYangDunByJieqi(jieqi);

        String timeGan = (timePillar != null && timePillar.length() >= 1) ? timePillar.substring(0, 1) : "甲";
        String timeZhi = (timePillar != null && timePillar.length() >= 2) ? timePillar.substring(1, 2) : "子";
        String dayGan  = (dayPillar != null && dayPillar.length() >= 1) ? dayPillar.substring(0, 1) : "甲";

        int diPanJu = r.isYangDun ? r.ju : -r.ju;
        r.diPanTianGan = arrangeDiPanTianGanStandard(diPanJu);

        Object[] xunShouInfo = getXunShouInfoStandard(timeGan, timeZhi, r.diPanTianGan);
        r.xunShou = (String) xunShouInfo[0];
        r.xunShouGan = (String) xunShouInfo[1];
        int xunShouPalace = (Integer) xunShouInfo[2];
        r.zhiFuStar = (String) xunShouInfo[3];
        r.zhiShiDoor = (String) xunShouInfo[4];

        // 值符随时干：时干为六甲(甲)时不入地盘，取其遁首六仪(旬首六仪)所在宫，即局数宫
        String zhiFuGan = "甲".equals(timeGan) ? r.xunShouGan : timeGan;
        // 时干落中宫：中宫无星门神，值符宫一律寄坤二（出口即转，下游不再各转一次）
        int zhiFuPalaceRaw = getShiGanPosition(r.diPanTianGan, zhiFuGan);
        r.zhiFuPalace = (zhiFuPalaceRaw == 4) ? 1 : zhiFuPalaceRaw;
        r.zhiShiPalace = getZhiShiPalace(xunShouPalace, r.xunShou, timeZhi, r.isYangDun);

        r.nineStars = arrangeNineStarsStandard(r.zhiFuStar, r.zhiFuPalace, r.isYangDun);
        r.eightDoors = arrangeEightDoorsStandard(r.zhiShiDoor, r.zhiShiPalace, r.isYangDun);
        r.tianPanTianGan = arrangeTianPanTianGanStandard(r.diPanTianGan, r.xunShouGan, r.zhiFuPalace, r.isYangDun);
        r.eightGods = arrangeEightGodsStandard(r.zhiFuPalace, r.isYangDun);

        r.wangCui = calculateWangCui(jieqi);

        // 全盘校准评分（基于整体排盘）：
        // ① 先定位日干宫、时干宫（整体排盘的主体/事体用神宫）。
        // 天盘无「甲」：甲遁于旬首六仪，用旬首六仪所在宫代替，避免显示「--」、六域退化成常量。
        String riGanOnPan = "甲".equals(dayGan) ? getXunShouGanForPillar(dayPillar) : dayGan;
        String shiGanOnPan = "甲".equals(timeGan) ? r.xunShouGan : timeGan;
        r.riGanPalace = -1;
        r.shiGanPalace = -1;
        for (int i = 0; i < 9; i++) {
            if (r.tianPanTianGan[i].equals(riGanOnPan)) r.riGanPalace = i;
            if (r.tianPanTianGan[i].equals(shiGanOnPan)) r.shiGanPalace = i;
        }

        // ② 全盘基调：取值符宫/值使宫/日干宫/时干宫四个核心宫的基础分，
        //    得出本盘宏观吉凶倾向（−1 偏凶 / 0 均衡 / +1 偏吉），温和校准各宫。
        int boardBias = calcBoardBias(r);

        // ③ 分层融合：逐宫 = 基础分 + 格局净分 + 全盘基调。
        //    大凶格局（门迫/击刑/伏吟/反吟）由「一刀切压到平凶」改为「封顶平吉」——
        //    保留凶象对吉格的压制，但不再把顶级吉象（如开门+值符+旺）抹成凶。
        int[][] gj = QiMenGeJu.geJuPerPalace(r.tianPanTianGan, r.diPanTianGan, r.eightDoors,
                r.eightGods, r.nineStars, dayGan, timeGan, timePillar, r.zhiShiPalace, r.xunShou);
        for (int i = 0; i < 9; i++) {
            // 中宫只作「天禽寄坤」标注，不参与评级、格局、空亡与吉宫计数。
            if (i == 4) {
                r.luck[i] = "平";
                r.wangCui[i] = "";
                continue;
            }
            int score = luckScore(r.nineStars[i], r.eightDoors[i], r.eightGods[i], r.wangCui[i])
                      + gj[i][0] + boardBias;
            // 日空之宫力量打折：此前空亡只写在文案里、不影响评级。
            if (isPalaceInKongWang(i, kongWangOfDay(dayPillar))) score -= 1;
            if (gj[i][1] == 1 && score > 1) score = 1;   // 大凶格局封顶「平吉」
            r.luck[i] = scoreToLabel(score);
        }
        return r;
    }

    // ===================== 阴阳遁 / 用局（三元） =====================

    public static boolean isYangDunByJieqi(String jieqi) {
        for (String jq : YANG_DUN_JIEQI) {
            if (jq.equals(jieqi)) return true;
        }
        return false;
    }

    /**
     * 符头定三元（拆补法）：六十甲子中日干为「甲」或「己」者为符头，每 5 日一符头，
     * 符头统辖 5 日为一元。取当前日柱之前（含当日）最近的符头，按其地支判元：
     *   子午卯酉(四正) → 上元(0)；寅申巳亥(四生) → 中元(1)；辰戌丑未(四墓) → 下元(2)。
     * 该序列与六十甲子每 15 日一轮回的上/中/下元严格自洽。
     *
     * @param dayPillar 日柱干支，如「戊辰」
     * @return 0=上元, 1=中元, 2=下元；日柱无效时返回 -1
     */
    public static int getYuanIndexByFuTou(String dayPillar) {
        if (dayPillar == null || dayPillar.length() < 2) return -1;
        int gan = -1, zhi = -1;
        for (int i = 0; i < 10; i++) if (TIANGAN[i].equals(dayPillar.substring(0, 1))) gan = i;
        for (int i = 0; i < 12; i++) if (DIZHI[i].equals(dayPillar.substring(1, 2))) zhi = i;
        if (gan < 0 || zhi < 0) return -1;
        // 求当前日在六十甲子中的序号(0..59)：满足 idx%10=gan 且 idx%12=zhi
        int idx = -1;
        for (int i = 0; i < 60; i++) {
            if (i % 10 == gan && i % 12 == zhi) { idx = i; break; }
        }
        if (idx < 0) return -1;
        int fuTouIdx = (idx / 5) * 5;                 // 往前最近符头(天干为甲/己，序号能被5整除)
        int fuTouZhi = fuTouIdx % 12;                 // 符头地支
        if (fuTouZhi == 0 || fuTouZhi == 3 || fuTouZhi == 6 || fuTouZhi == 9) return 0; // 子卯午酉 上元
        if (fuTouZhi == 2 || fuTouZhi == 5 || fuTouZhi == 8 || fuTouZhi == 11) return 1; // 寅巳申亥 中元
        return 2;                                     // 丑辰未戌 下元
    }

    /** 兼容旧接口：按「节气内第几天」判元（旧的三等分法，仅供接口兼容，不建议新代码使用）。 */
    public static int getYuanIndex(int dayInJieqi) {
        if (dayInJieqi <= 5) return 0;
        if (dayInJieqi <= 10) return 1;
        return 2;
    }

    /** 按三元序号从节气局数表取局。 */
    private static int juFromYuan(String jieqi, int yuan) {
        for (int i = 0; i < YANG_DUN_JIEQI.length; i++) {
            if (YANG_DUN_JIEQI[i].equals(jieqi)) return YANG_DUN_JU[i][yuan];
        }
        for (int i = 0; i < YIN_DUN_JIEQI.length; i++) {
            if (YIN_DUN_JIEQI[i].equals(jieqi)) return YIN_DUN_JU[i][yuan];
        }
        return 1;
    }

    /** 符头法定局：日柱有效时用符头定元；否则回退到节气内天数的旧法，保证不返回错误结果。 */
    public static int getJuShuByFuTou(String jieqi, String dayPillar, int dayInJieqi) {
        int yuan = getYuanIndexByFuTou(dayPillar);
        if (yuan < 0) yuan = getYuanIndex(dayInJieqi);
        return juFromYuan(jieqi, yuan);
    }

    /** 兼容旧接口：按节气与节气内第几天确定用局数（旧三等分法）。 */
    public static int getJuShuByJieqi(String jieqi, int dayInJieqi) {
        return juFromYuan(jieqi, getYuanIndex(dayInJieqi));
    }

    // ===================== 地盘 / 天盘 =====================

    /**
     * 排地盘三奇六仪。九干固定次序「戊己庚辛壬癸丁丙乙」（六仪在前、三奇倒序在后），
     * 自「局数宫」起布：阳遁按九宫数序顺行(+1)，阴遁逆行(−1)。
     *
     * 阴遁的「逆布六仪、顺布三奇」等价于【整条序列逆行】，不能再把序列本身也反转，
     * 否则方向被抵消两次：阴一局会与阳一局完全相同，夏至→大雪半年内地盘全错。
     * 校验：阳一局 坎戊·坤己·震庚·巽辛·中壬·乾癸·兑丁·艮丙·离乙；
     *       阴九局 坎乙·坤丙·震丁·巽癸·中壬·乾辛·兑庚·艮己·离戊。
     */
    public static String[] arrangeDiPanTianGanStandard(int ju) {
        String[] result = new String[9];
        String[] order = {"戊", "己", "庚", "辛", "壬", "癸", "丁", "丙", "乙"};
        int startPos = Math.abs(ju) - 1;
        for (int i = 0; i < 9; i++) {
            int pos = ju > 0 ? (startPos + i) % 9 : (startPos - i + 9) % 9;
            result[pos] = order[i];
        }
        return result;
    }

    public static int getShiGanPosition(String[] diPan, String shiGan) {
        for (int i = 0; i < 9; i++) {
            if (diPan[i].equals(shiGan)) return i;
        }
        return 0;
    }

    /** 获取旬首宫位：六甲遁于六仪，旬首所在宫 = 对应六仪在「地盘」的宫位（随局数变化，不可写死）。 */
    public static int getXunShouPalace(String xunShou, String[] diPan) {
        String gan = XUNSHOU_GAN.get(xunShou);
        if (gan != null) {
            for (int i = 0; i < 9; i++) {
                if (gan.equals(diPan[i])) return i;
            }
        }
        return 0;
    }

    /** 甲日/甲时天盘无甲，取其旬首所遁六仪。 */
    private static String getXunShouGanForPillar(String pillar) {
        if (pillar == null || pillar.length() < 2) return "戊";
        for (int i = 0; i < LIUJIAZI.length; i++) {
            if (LIUJIAZI[i].equals(pillar)) {
                String xunShou = new String[]{"甲子", "甲戌", "甲申", "甲午", "甲辰", "甲寅"}[i / 10];
                String gan = XUNSHOU_GAN.get(xunShou);
                return gan != null ? gan : "戊";
            }
        }
        return "戊";
    }

    /**
     * 值使门落宫（转盘口径）：从旬首本宫（地盘旬首六仪宫）起，按「时支与旬首地支的差值」
     * 沿【九宫数序】顺（阳）/逆（阴）数步，中宫寄坤二。
     *
     * 关键：值使「推数」走的是九宫数字序（坎1→坤2→震3→巽4→中5→乾6→兑7→艮8→离9→坎1），
     * 不是后天八卦外围环序（坎→艮→震→巽→离→坤→兑→乾）。后者只用于星/门/神「排布」时的整体旋转。
     * 两者混用会让值使落宫错位（如阳遁一局甲子旬己巳时应落乾六，误用环序则落坤二）。
     *
     * 步数必须用「时支序数 − 旬首地支序数」(0..9)，才对甲戌/甲申/甲午/甲辰/甲寅各旬均正确。
     * 落中宫（宫序4）时因中宫无门，寄坤二（宫序1）。
     *
     * 算例校验：
     *  - 阳遁一局甲子旬己巳时：坎一(0)+5=乾六(5) ✓
     *  - 阳遁三局甲子旬己巳时：震三(2)+5=艮八(7) ✓
     *  - 阴遁六局甲寅旬戊午时：坎一(0)−4=乾六(5) ✓
     *  - 阴遁六局甲寅旬癸亥时：坎一(0)−9=坎一(0)（伏吟）✓
     */
    public static int getZhiShiPalace(int xunShouPalace, String xunShou, String timeZhi, boolean isYangDun) {
        int zhiIndex = Arrays.asList(DIZHI).indexOf(timeZhi);
        int shouZhiIndex = Arrays.asList(DIZHI).indexOf(xunShou.substring(1)); // 旬首地支
        int steps = (zhiIndex - shouZhiIndex + 12) % 12; // 与旬首地支的顺逆差值（0..9）

        // 九宫数序：本类宫序即 0..8 对应洛书 1..9，顺数 +、逆数 −，按 9 取模
        // 中宫无门：旬首落中宫时先寄坤二，再从坤二起数
        int start = (xunShouPalace == 4) ? 1 : xunShouPalace;
        int target = isYangDun
                ? (start + steps) % 9
                : ((start - steps) % 9 + 9) % 9;
        // 中宫无门，寄坤二
        return target == 4 ? 1 : target;
    }

    /**
     * 获取旬首信息。
     * 值符星 = 旬首所在宫的「地盘九星」；值使门 = 旬首所在宫的「地盘八门」（中宫寄坤）。
     * @return {旬首, 旬首六仪, 旬首宫, 值符星, 值使门}
     */
    public static Object[] getXunShouInfoStandard(String timeGan, String timeZhi, String[] diPan) {
        String shiGanzhi = timeGan + timeZhi;
        int shiIdx = -1;
        for (int i = 0; i < LIUJIAZI.length; i++) {
            if (LIUJIAZI[i].equals(shiGanzhi)) {
                shiIdx = i;
                break;
            }
        }

        String[] xunshouList = {"甲子", "甲戌", "甲申", "甲午", "甲辰", "甲寅"};
        String xunShou = "甲子";
        if (shiIdx >= 0) {
            xunShou = xunshouList[shiIdx / 10];
        }

        String xunShouGan = XUNSHOU_GAN.get(xunShou);
        if (xunShouGan == null) xunShouGan = "戊";
        int xunShouPalace = getXunShouPalace(xunShou, diPan);

        // 中宫无星无门，天禽寄坤随天芮：旬首落中宫时值符星取天芮、值使门取死门。
        String zhiFuStar = DI_PAN_STARS[xunShouPalace == 4 ? 1 : xunShouPalace];
        String zhiShiDoor = DI_PAN_DOORS[xunShouPalace == 4 ? 1 : xunShouPalace];
        if (zhiShiDoor == null || zhiShiDoor.isEmpty()) {
            zhiShiDoor = DI_PAN_DOORS[1];
        }

        return new Object[]{xunShou, xunShouGan, xunShouPalace, zhiFuStar, zhiShiDoor};
    }

    // ===================== 九星 / 八门 / 八神 =====================

    /**
     * 后天八卦八宫环序中该宫的位置（坎→艮→震→巽→离→坤→兑→乾）；中宫寄坤二宫。
     */
    private static int ringPositionOf(int palaceIndex, int[] ring) {
        int target = (palaceIndex == 4) ? 1 : palaceIndex;
        for (int k = 0; k < ring.length; k++) {
            if (ring[k] == target) return k;
        }
        return 0;
    }

    /**
     * 转盘口径排九星：天盘为整体旋转的圆盘，九星相对次序固定
     * （坎蓬、艮任、震冲、巽辅、离英、坤芮、兑柱、乾心），旋转使值符星落值符宫。
     * 顺逆已体现在值符宫，不按阴阳遁再反向；天禽星居中宫（寄坤，随天芮）。
     */
    public static String[] arrangeNineStarsStandard(String zhiFuStar, int zhiFuPalace, boolean isYangDun) {
        String[] nineStars = new String[9];
        int[] ring = {0, 7, 2, 3, 8, 1, 6, 5};
        String[] ringStars = {"天蓬", "天任", "天冲", "天辅", "天英", "天芮", "天柱", "天心"};

        int starPos = 0;
        for (int k = 0; k < 8; k++) {
            if (ringStars[k].equals(zhiFuStar)) { starPos = k; break; }
        }
        if ("天禽".equals(zhiFuStar)) starPos = 5; // 天禽寄坤，随天芮旋转

        int offset = (ringPositionOf(zhiFuPalace, ring) - starPos + 8) % 8;
        for (int k = 0; k < 8; k++) {
            nineStars[ring[k]] = ringStars[(k - offset + 8) % 8];
        }
        nineStars[4] = "天禽";
        return nineStars;
    }

    /**
     * 转盘口径排八门：八门相对次序固定（坎休、艮生、震伤、巽杜、离景、坤死、兑惊、乾开），
     * 整体旋转使值使门落值使宫；顺逆已体现在值使宫，不按阴阳遁再反向。中宫无门。
     */
    public static String[] arrangeEightDoorsStandard(String zhiShiDoor, int zhiShiPalace, boolean isYangDun) {
        String[] eightDoors = new String[9];
        int[] ring = {0, 7, 2, 3, 8, 1, 6, 5};
        String[] ringDoors = {"休", "生", "伤", "杜", "景", "死", "惊", "开"};

        int doorPos = 0;
        for (int k = 0; k < 8; k++) {
            if (ringDoors[k].equals(zhiShiDoor)) { doorPos = k; break; }
        }

        int offset = (ringPositionOf(zhiShiPalace, ring) - doorPos + 8) % 8;
        for (int k = 0; k < 8; k++) {
            eightDoors[ring[k]] = ringDoors[(k - offset + 8) % 8];
        }
        eightDoors[4] = "";
        return eightDoors;
    }

    /**
     * 排天盘三奇六仪：天盘随地盘整体旋转，使「旬首六仪」（值符星原本携带之干）落值符宫。
     * 旋转按后天八卦环序进行（不是按洛书数序位移），中宫干不随盘旋转。
     * 例：阳遁一局乙丑时，旬首甲子(戊)原在坎，值符落离 → 天盘离宫为戊，坎宫为乙。
     */
    public static String[] arrangeTianPanTianGanStandard(String[] diPan, String xunShouGan, int zhiFuPalace, boolean isYangDun) {
        String[] tianPan = new String[9];
        int[] ring = {0, 7, 2, 3, 8, 1, 6, 5};

        String[] diRing = new String[8];
        for (int k = 0; k < 8; k++) {
            diRing[k] = diPan[ring[k]];
        }

        // 旬首六仪在中宫：按「禽寄坤」与坤二宫的干互换后参与旋转，坤二原干退回中宫，
        // 保证「值符宫天盘干 = 旬首干」恒成立（旧实现默认 ganPos=5 并用坤位干顶替，天盘干错位）
        String centerGan = diPan[4];
        int ganPos = -1;
        for (int k = 0; k < 8; k++) {
            if (diRing[k].equals(xunShouGan)) { ganPos = k; break; }
        }
        if (ganPos < 0) {
            ganPos = ringPositionOf(1, ring);
            centerGan = diPan[1];
            diRing[ganPos] = xunShouGan;
        }

        int offset = (ringPositionOf(zhiFuPalace, ring) - ganPos + 8) % 8;
        for (int k = 0; k < 8; k++) {
            tianPan[ring[k]] = diRing[(k - offset + 8) % 8];
        }
        tianPan[4] = centerGan;
        return tianPan;
    }

    /**
     * 排八神：值符落值符宫，其余七神按后天八卦环序顺布（阳遁顺行 / 阴遁逆行），中宫无神。
     */
    public static String[] arrangeEightGodsStandard(int zhiFuPalace, boolean isYangDun) {
        String[] eightGods = new String[9];
        int[] ring = {0, 7, 2, 3, 8, 1, 6, 5};
        // 八神次序固定不变：阴遁只把环序方向取反。
        // 旧实现同时反转了次序表和方向，叠加后变成顺行且多走一宫，阴遁八宫中 6 宫错位。
        String[] bashenOrder = {"值符", "螣蛇", "太阴", "六合", "白虎", "玄武", "九地", "九天"};

        int pos = ringPositionOf(zhiFuPalace, ring);
        for (int i = 0; i < 8; i++) {
            eightGods[ring[pos]] = bashenOrder[i];
            pos = isYangDun ? (pos + 1) % 8 : (pos - 1 + 8) % 8;
        }
        eightGods[4] = "";
        return eightGods;
    }

    /**
     * 取日柱所属旬的空亡。日柱可以是六十甲子中任意一个（不一定是旬首），
     * 故必须按其在六十甲子中的序号整除 10 定旬；旧实现只匹配六个旬首日柱，
     * 导致其余 54 个日柱一律返回空串、空亡扣分几乎从不生效。
     */
    private static String kongWangOfDay(String dayPillar) {
        if (dayPillar == null || dayPillar.length() < 2) return "";
        int idx = Arrays.asList(LIUJIAZI).indexOf(dayPillar);
        if (idx < 0) return "";
        return new String[]{"戌亥", "申酉", "午未", "辰巳", "寅卯", "子丑"}[idx / 10];
    }

    private static boolean isPalaceInKongWang(int palace, String kongWang) {
        if (kongWang == null || kongWang.isEmpty()) return false;
        String[] palaceZhis = {"子", "未申", "卯", "辰巳", "", "戌亥", "酉", "丑寅", "午"};
        for (int i = 0; i < palaceZhis[palace].length(); i++) {
            if (kongWang.indexOf(palaceZhis[palace].charAt(i)) >= 0) return true;
        }
        return false;
    }

    // ===================== 旺衰 / 吉凶 =====================

    /**
     * 计算各宫旺相休囚死：以「宫五行」为用神，「节气月令五行」为时令。
     * 标准口诀「当令者旺、令生者相、生令者休、克令者囚、令克者死」：
     * 用神=时令→旺；时令生用神→相；用神生时令→休；用神克时令→囚；时令克用神→死。
     * 校验（春月木当令）：木旺、火相、水休、金囚、土死。
     * 注意「囚/死」方向极易混淆：克令者（用神克时令）被当令之气反制，为「囚」；
     * 令克者（时令克用神）气绝无力，为「死」。二者不可对调。
     */
    public static String[] calculateWangCui(String jieqi) {
        String[] wangCui = new String[9];
        String lingWuXing = getYueLingWuXing(jieqi);

        for (int i = 0; i < 9; i++) {
            String yongWuXing = PALACE_WUXING[i];
            if (yongWuXing.equals(lingWuXing)) {
                wangCui[i] = "旺";
            } else if (isSheng(lingWuXing, yongWuXing)) {
                wangCui[i] = "相";
            } else if (isSheng(yongWuXing, lingWuXing)) {
                wangCui[i] = "休";
            } else if (isKe(yongWuXing, lingWuXing)) {
                wangCui[i] = "囚";   // 克令者囚：用神克时令
            } else {
                wangCui[i] = "死";   // 令克者死：时令克用神
            }
        }
        return wangCui;
    }

    /** 节气所属月令五行：寅卯木、巳午火、申酉金、亥子水、辰戌丑未土。 */
    public static String getYueLingWuXing(String jieqi) {
        if (jieqi == null) return "木";
        switch (jieqi) {
            case "立春": case "雨水": return "木";   // 寅月
            case "惊蛰": case "春分": return "木";   // 卯月
            case "清明": case "谷雨": return "土";   // 辰月
            case "立夏": case "小满": return "火";   // 巳月
            case "芒种": case "夏至": return "火";   // 午月
            case "小暑": case "大暑": return "土";   // 未月
            case "立秋": case "处暑": return "金";   // 申月
            case "白露": case "秋分": return "金";   // 酉月
            case "寒露": case "霜降": return "土";   // 戌月
            case "立冬": case "小雪": return "水";   // 亥月
            case "大雪": case "冬至": return "水";   // 子月
            case "小寒": case "大寒": return "土";   // 丑月
            default: return "木";
        }
    }

    public static String getWuXing(String ganOrZhi) {
        if (ganOrZhi == null) return "土";
        switch (ganOrZhi) {
            // 天干五行
            case "甲": case "乙": return "木";
            case "丙": case "丁": return "火";
            case "戊": case "己": return "土";
            case "庚": case "辛": return "金";
            case "壬": case "癸": return "水";
            // 地支五行
            case "子": return "水";
            case "丑": case "未": return "土";
            case "寅": case "卯": return "木";
            case "辰": case "戌": return "土";
            case "巳": case "午": return "火";
            case "申": case "酉": return "金";
            case "亥": return "水";
            default: return "土";
        }
    }

    public static boolean isSheng(String a, String b) {
        return (a.equals("木") && b.equals("火")) ||
               (a.equals("火") && b.equals("土")) ||
               (a.equals("土") && b.equals("金")) ||
               (a.equals("金") && b.equals("水")) ||
               (a.equals("水") && b.equals("木"));
    }

    public static boolean isKe(String a, String b) {
        return (a.equals("木") && b.equals("土")) ||
               (a.equals("火") && b.equals("金")) ||
               (a.equals("土") && b.equals("水")) ||
               (a.equals("金") && b.equals("木")) ||
               (a.equals("水") && b.equals("火"));
    }

    /**
     * 全盘基调：依据整体排盘四个核心宫（值符/值使/日干/时干）的星门神旺衰基础分，
     * 得出本盘宏观吉凶倾向。返回 −1（偏凶）/ 0（均衡）/ +1（偏吉）。
     * 仅依赖基础分，不依赖 luck，避免循环依赖；无效宫与重复宫跳过。
     */
    private static int calcBoardBias(Result r) {
        boolean[] used = new boolean[9];
        int[] core = {r.zhiFuPalace, r.zhiShiPalace, r.riGanPalace, r.shiGanPalace};
        int sum = 0;
        for (int p : core) {
            if (p < 0 || p >= 9 || p == 4 || used[p]) continue;
            used[p] = true;
            sum += luckScore(r.nineStars[p], r.eightDoors[p], r.eightGods[p], r.wangCui[p]);
        }
        if (sum >= 8) return 1;
        if (sum <= -8) return -1;
        return 0;
    }

    /** 综合评等原始分：星+门+神+旺衰（不含格局，格局由 calculate 分层并入）。 */
    private static int luckScore(String star, String door, String god, String wangCui) {
        int score = 0;

        if (star != null) {
            if (star.equals("天辅") || star.equals("天心") || star.equals("天禽")) {
                score += 3;
            } else if (star.equals("天任")) {
                score += 2;
            } else if (star.equals("天冲")) {
                score += 1;
            } else if (star.equals("天英")) {
                score += 0;
            } else if (star.equals("天蓬") || star.equals("天芮") || star.equals("天柱")) {
                score -= 2;
            }
        }

        if (door != null && !door.isEmpty()) {
            if (door.equals("开") || door.equals("生")) {
                score += 3;
            } else if (door.equals("休")) {
                score += 2;
            } else if (door.equals("景")) {
                score += 1;
            } else if (door.equals("杜")) {
                score += 0;
            } else if (door.equals("惊")) {
                score -= 1;
            } else if (door.equals("伤") || door.equals("死")) {
                score -= 3;
            }
        }

        if (god != null && !god.isEmpty()) {
            if (god.equals("值符")) {
                score += 3;
            } else if (god.equals("九天") || god.equals("太阴") || god.equals("六合")) {
                score += 2;
            } else if (god.equals("九地")) {
                score += 0;
            } else if (god.equals("螣蛇")) {
                score -= 1;
            } else if (god.equals("白虎") || god.equals("玄武")) {
                score -= 3;
            }
        }

        if (wangCui != null) {
            if (wangCui.equals("旺")) {
                score += 3;
            } else if (wangCui.equals("相")) {
                score += 2;
            } else if (wangCui.equals("休")) {
                score += 0;
            } else if (wangCui.equals("囚")) {
                score -= 2;
            } else if (wangCui.equals("死")) {
                score -= 3;
            }
        }

        return score;
    }

    /** 把综合分映射为吉凶标签。 */
    private static String scoreToLabel(int score) {
        if (score >= 5) {
            return "大吉";
        } else if (score >= 3) {
            return "吉";
        } else if (score >= 1) {
            return "平吉";
        } else if (score >= -1) {
            return "平";
        } else if (score >= -3) {
            return "平凶";
        } else if (score >= -5) {
            return "凶";
        } else {
            return "大凶";
        }
    }

    /** 综合评等（星+门+神+旺衰）。 */
    public static String getLuckSymbol(String star, String door, String god, String wangCui) {
        return scoreToLabel(luckScore(star, door, god, wangCui));
    }

    public static String getLuckSymbol(String star, String door) {
        return getLuckSymbol(star, door, null, null);
    }
}
