package com.example.timedisplay;

import android.os.Bundle;
import android.text.Html;
import android.view.View;
import android.widget.LinearLayout;
import android.widget.TextView;

import java.util.Calendar;

public class LuoPanActivity extends android.app.Activity {

    private float azimuth = 0f;

    private TextView mountainInfo, zhaiguaInfo, jixiongInfo, yunInfo;
    private TextView sanpanInfo, fenjinInfo;
    private TextView duanyuVerdict, jifangText, xiongfangText;
    private TextView waijuJue, beastXuanwu, beastQinglong, beastZhuque, beastBaihu, shuifaInfo;
    private TextView zhaiDuanInfo;
    private TextView eastBadge, southBadge, westBadge, northBadge,
                     southeastBadge, southwestBadge, northwestBadge, northeastBadge;
    private TextView eastZhaoxiang, eastShuisha,
                     southZhaoxiang, southShuisha,
                     westZhaoxiang, westShuisha,
                     northZhaoxiang, northShuisha,
                     southeastZhaoxiang, southeastShuisha,
                     southwestZhaoxiang, southwestShuisha,
                     northwestZhaoxiang, northwestShuisha,
                     northeastZhaoxiang, northeastShuisha;
    private TextView yinzhaiFengshui, shanshuiArrow;
    private LinearLayout shanshuiToggle, shanshuiContent;
    private boolean shanshuiExpanded = false;

    private LuoPanView luoPanView;
    private String currentMonthWuxing = "木";

    // 按方位角排序的后天八卦（0°北起，每 45° 一宫）：用于由方位角查坐山卦
    private static final String[] BAGUA_BY_DIRECTION = {"坎", "艮", "震", "巽", "离", "坤", "兑", "乾"};
    private final String[] mountainNames = {"子", "癸", "丑", "艮", "寅", "甲", "卯", "乙", "辰",
            "巽", "巳", "丙", "午", "丁", "未", "坤", "申", "庚", "酉", "辛", "戌", "乾", "亥", "壬"};
    // 二十四山正五行（与 mountainNames 一一对应）
    private final String[] wuxingNames = {"水", "水", "土", "土", "木", "木", "木", "木", "土", "木",
            "火", "火", "火", "火", "土", "土", "金", "金", "金", "金", "土", "金", "水", "水"};

    // ==================== 八宅大游年（八方吉凶的唯一判定源） ====================
    // 行序：坎 艮 震 巽 中 乾 兑 坤 离；列序：坎 艮 震 巽 乾 兑 坤 离
    // 值：0伏位 1生气 2延年 3天医 4祸害 5六煞 6五鬼 7绝命
    private static final int[][] BAZHAI_FLYING = {
        {0, 6, 3, 1, 5, 4, 7, 2},  // 坎宅
        {6, 0, 5, 7, 3, 2, 1, 4},  // 艮宅
        {3, 5, 0, 2, 6, 7, 4, 1},  // 震宅
        {1, 7, 2, 0, 4, 5, 6, 3},  // 巽宅
        {0, 0, 0, 0, 0, 0, 0, 0},  // 中宫：八宅不论
        {5, 3, 6, 4, 0, 1, 2, 7},  // 乾宅
        {4, 2, 7, 5, 1, 0, 3, 6},  // 兑宅
        {7, 1, 4, 6, 2, 3, 0, 5},  // 坤宅
        {2, 4, 1, 3, 7, 6, 5, 0}   // 离宅
    };
    private static final String[] BAGUA9 = {"坎", "艮", "震", "巽", "中", "乾", "兑", "坤", "离"};
    private static final String[] BAGUA8 = {"坎", "艮", "震", "巽", "乾", "兑", "坤", "离"};

    private static final String[] YOUNIAN_NAMES = {"伏位", "生气", "延年", "天医", "祸害", "六煞", "五鬼", "绝命"};
    private static final String[] YOUNIAN_LEVEL = {"小吉", "大吉", "吉", "吉", "凶", "凶", "大凶", "大凶"};
    // 九星应事（与八宅游年星一一对应）
    private static final String[] STAR_MEANING = {
        "平稳守成", "丁财两旺", "婚姻和合", "祛病延年",
        "口舌是非", "感情纠纷", "官非火险", "至凶之方"
    };
    // 表格用宜忌：各取两项，保证一行放得下
    private static final String[] YOUNIAN_YI_SHORT = {
        "书房、静室", "主卧、大门", "客厅、餐厅", "静养、卧室",
        "储物、过道", "过道、储物", "灶位、储物", "仓储、空闲"
    };
    private static final String[] YOUNIAN_JI_SHORT = {
        "动土、开井", "厕所、灶", "灶、厕所", "重物、动土",
        "卧室、大门", "婚房、卧室", "大门、卧室", "大门、主卧"
    };

    // ==================== 八方判定统一算法 ====================
    // 八宫序号：顺时针自北 0..7（北 东北 东 东南 南 西南 西 西北）
    private static final String[] SECTOR_NAMES = {"北", "东北", "东", "东南", "南", "西南", "西", "西北"};
    private static final String[] SECTOR_BAGUA = {"坎", "艮", "震", "巽", "离", "坤", "兑", "乾"};
    private static final String[] SECTOR_WUXING = {"水", "土", "木", "木", "火", "土", "金", "金"};
    // 布局区块按「东 南 西 北 东南 西南 西北 东北」排列：宫序 → 区块下标
    private static final int[] SECTOR_TO_SLOT = {3, 7, 0, 4, 1, 5, 2, 6};

    // 四灵由坐向派生：0 玄武（坐后） 1 青龙（左 90°） 2 朱雀（向前） 3 白虎（右 90°）
    private static final String[] BEAST_ROLE = {"玄武", "青龙", "朱雀", "白虎"};
    private static final String[] BEAST_SIDE = {"坐后", "左手", "向前", "右手"};
    private static final String[] BEAST_YI_SHORT = {"宜高厚有靠", "宜高翠过右", "宜开阔环抱", "宜低伏柔顺"};
    private static final String[] BEAST_JI_SHORT = {"忌低洼空缺", "忌破碎尖射", "忌逼压直冲", "忌高昂冲射"};

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        // 必须在 setContentView 之前应用方向锁定，避免进入后再切换方向
        RotationLockUtil.apply(this);

        setContentView(R.layout.activity_luo_pan);

        initViews();
        setupLuoPanRotation();
        currentMonthWuxing = getMonthWuxingByJieqi(JieqiData.getCurrentJieqi(Calendar.getInstance()));
        updateInfo();
    }

    private void initViews() {
        mountainInfo = findViewById(R.id.mountainInfo);
        zhaiguaInfo = findViewById(R.id.zhaiguaInfo);
        jixiongInfo = findViewById(R.id.jixiongInfo);
        yunInfo = findViewById(R.id.yunInfo);
        sanpanInfo = findViewById(R.id.sanpanInfo);
        fenjinInfo = findViewById(R.id.fenjinInfo);
        duanyuVerdict = findViewById(R.id.duanyuVerdict);
        jifangText = findViewById(R.id.jifangText);
        xiongfangText = findViewById(R.id.xiongfangText);
        waijuJue = findViewById(R.id.waijuJue);
        beastXuanwu = findViewById(R.id.beastXuanwu);
        beastQinglong = findViewById(R.id.beastQinglong);
        beastZhuque = findViewById(R.id.beastZhuque);
        beastBaihu = findViewById(R.id.beastBaihu);
        shuifaInfo = findViewById(R.id.shuifaInfo);
        zhaiDuanInfo = findViewById(R.id.zhaiDuanInfo);

        eastBadge = findViewById(R.id.eastBadge);
        southBadge = findViewById(R.id.southBadge);
        westBadge = findViewById(R.id.westBadge);
        northBadge = findViewById(R.id.northBadge);
        southeastBadge = findViewById(R.id.southeastBadge);
        southwestBadge = findViewById(R.id.southwestBadge);
        northwestBadge = findViewById(R.id.northwestBadge);
        northeastBadge = findViewById(R.id.northeastBadge);

        eastZhaoxiang = findViewById(R.id.eastZhaoxiang);
        eastShuisha = findViewById(R.id.eastShuisha);
        southZhaoxiang = findViewById(R.id.southZhaoxiang);
        southShuisha = findViewById(R.id.southShuisha);
        westZhaoxiang = findViewById(R.id.westZhaoxiang);
        westShuisha = findViewById(R.id.westShuisha);
        northZhaoxiang = findViewById(R.id.northZhaoxiang);
        northShuisha = findViewById(R.id.northShuisha);
        southeastZhaoxiang = findViewById(R.id.southeastZhaoxiang);
        southeastShuisha = findViewById(R.id.southeastShuisha);
        southwestZhaoxiang = findViewById(R.id.southwestZhaoxiang);
        southwestShuisha = findViewById(R.id.southwestShuisha);
        northwestZhaoxiang = findViewById(R.id.northwestZhaoxiang);
        northwestShuisha = findViewById(R.id.northwestShuisha);
        northeastZhaoxiang = findViewById(R.id.northeastZhaoxiang);
        northeastShuisha = findViewById(R.id.northeastShuisha);

        initYinzhaiToggle();
        luoPanView = findViewById(R.id.luoPanView);
    }

    /** 阴宅内容默认收起，点按标题展开。 */
    private void initYinzhaiToggle() {
        yinzhaiFengshui = findViewById(R.id.yinzhaiFengshui);
        shanshuiArrow = findViewById(R.id.shanshuiArrow);
        shanshuiToggle = findViewById(R.id.shanshuiToggle);
        shanshuiContent = findViewById(R.id.shanshuiContent);

        if (shanshuiToggle != null && shanshuiArrow != null && shanshuiContent != null) {
            shanshuiToggle.setOnClickListener(v -> {
                shanshuiExpanded = !shanshuiExpanded;
                shanshuiArrow.setText(shanshuiExpanded ? "▼" : "▶");
                shanshuiContent.setVisibility(shanshuiExpanded ? View.VISIBLE : View.GONE);
            });
        }
    }

    private void setupLuoPanRotation() {
        luoPanView.setOnRotationChangeListener(rotation -> {
            azimuth = rotation;
            updateInfo();
        });
    }

    private void updateInfo() {
        float normalizedAzimuth = ((-azimuth % 360) + 360) % 360;
        // 二十四山/八卦扇区以标签为中心，取索引需补半宫偏移（山 7.5°、卦 22.5°）
        int mountainIndex = (int) (((normalizedAzimuth + 7.5f) % 360) / 15) % 24;
        // 坐山卦按方位角查后天八卦（勿用洛书数序）
        int baguaDirIndex = (int) (((normalizedAzimuth + 22.5f) % 360) / 45) % 8;

        String mountain = mountainNames[mountainIndex];
        String bagua = BAGUA_BY_DIRECTION[baguaDirIndex];
        String wuxing = wuxingNames[mountainIndex];
        String chaoXiang = mountainNames[(mountainIndex + 12) % 24];

        // 坐向：山、向、度数
        if (mountainInfo != null) {
            mountainInfo.setText(mountain + "山" + chaoXiang + "向 · "
                    + fmt1(normalizedAzimuth) + "°");
        }

        // 指标条：宅卦 / 旺衰 / 元运
        if (zhaiguaInfo != null) zhaiguaInfo.setText(bagua + "宅·" + wuxing);
        if (jixiongInfo != null) {
            String ws = getWangShuai(mountain, wuxing);
            String jx = getJiXiong(mountain, wuxing);
            jixiongInfo.setText(ws + "·" + jx);
            if ("吉".equals(jx)) jixiongInfo.setTextColor(0xFF3FA34D);
            else if ("凶".equals(jx)) jixiongInfo.setTextColor(0xFFE0593B);
            else jixiongInfo.setTextColor(0xFFE6C46A);
        }
        if (yunInfo != null) yunInfo.setText(getYuanYun());

        // 三盘：地盘正针、人盘中针、天盘缝针各差 7.5°
        if (sanpanInfo != null) {
            float ren = (normalizedAzimuth - 7.5f + 360f) % 360f;
            float tian = (normalizedAzimuth + 7.5f) % 360f;
            sanpanInfo.setText(Html.fromHtml("<font color='#7C8C9C'>三盘　</font>地盘 "
                    + fmt1(normalizedAzimuth) + "°　人盘 " + fmt1(ren)
                    + "°　天盘 " + fmt1(tian) + "°"));
        }
        if (fenjinInfo != null) {
            fenjinInfo.setText(Html.fromHtml("<font color='#7C8C9C'>分金　</font>"
                    + getFenJin(mountain, normalizedAzimuth)));
        }

        updateBafangInfo(bagua);
        updateDuanYu(bagua, mountain, wuxing, chaoXiang);
        updateWaiJu(mountain, wuxing);
        updateZhaiDuan(bagua, mountain, wuxing, normalizedAzimuth);

        if (yinzhaiFengshui != null) {
            yinzhaiFengshui.setText(Html.fromHtml(getYinzhaiFengshui(mountain, chaoXiang, wuxing)));
        }
    }

    /** 断语：局断一句，吉方、凶方各成一块，星与方位一一对应。 */
    private void updateDuanYu(String bagua, String mountain, String wuxing, String chaoXiang) {
        String ws = getWangShuai(mountain, wuxing);
        String jx = getJiXiong(mountain, wuxing);
        String luckColor = "吉".equals(jx) ? "#3FA34D" : ("凶".equals(jx) ? "#E0593B" : "#E6C46A");

        String[] starDir = new String[8];
        for (int sector = 0; sector < 8; sector++) {
            int star = getYouNianStar(bagua, SECTOR_BAGUA[sector]);
            if (star >= 0) starDir[star] = SECTOR_NAMES[sector];
        }

        if (duanyuVerdict != null) {
            duanyuVerdict.setText(Html.fromHtml("<b>" + bagua + "宅" + wuxing + "局</b>"
                    + "　坐" + mountain + "向" + chaoXiang
                    + "　<font color='" + luckColor + "'><b>" + ws + "·" + jx + "</b></font>"));
        }
        if (jifangText != null) {
            jifangText.setText(Html.fromHtml(
                    "<font color='#3FA34D'><b>吉方</b></font>　" + joinStarDir(starDir, new int[]{1, 3, 2, 0})
                    + "<br/><font color='#7C8C9C'>宜 主卧、大门、书房、静室</font>"));
        }
        if (xiongfangText != null) {
            xiongfangText.setText(Html.fromHtml(
                    "<font color='#E0593B'><b>凶方</b></font>　" + joinStarDir(starDir, new int[]{7, 6, 5, 4})
                    + "<br/><font color='#7C8C9C'>宜 厨房、厕所、储物 · 压凶向吉</font>"));
        }
    }

    /**
     * 八方游年：宅卦 × 方位卦 定游年星。
     * 左为方位徽标（方位·卦），右上为星与吉凶、应事，右下为宜忌。
     */
    private void updateBafangInfo(String bagua) {
        TextView[] badgeViews = {eastBadge, southBadge, westBadge, northBadge,
            southeastBadge, southwestBadge, northwestBadge, northeastBadge};
        TextView[] zhaoxiangViews = {eastZhaoxiang, southZhaoxiang, westZhaoxiang, northZhaoxiang,
            southeastZhaoxiang, southwestZhaoxiang, northwestZhaoxiang, northeastZhaoxiang};
        TextView[] yijiViews = {eastShuisha, southShuisha, westShuisha, northShuisha,
            southeastShuisha, southwestShuisha, northwestShuisha, northeastShuisha};

        for (int sector = 0; sector < 8; sector++) {
            int slot = SECTOR_TO_SLOT[sector];
            int star = getYouNianStar(bagua, SECTOR_BAGUA[sector]);
            if (star < 0) continue;

            String level = YOUNIAN_LEVEL[star];
            String luckColor = level.contains("吉")
                    ? (level.equals("小吉") ? "#9CCB9C" : "#3FA34D")
                    : "#E0593B";

            if (badgeViews[slot] != null) {
                badgeViews[slot].setText(SECTOR_NAMES[sector] + "·" + SECTOR_BAGUA[sector]);
                badgeViews[slot].setTextColor(android.graphics.Color.parseColor(
                        wuxingColor(SECTOR_WUXING[sector])));
            }
            if (zhaoxiangViews[slot] != null) {
                zhaoxiangViews[slot].setText(Html.fromHtml(
                        "<b>" + YOUNIAN_NAMES[star] + "</b>"
                        + "<font color='" + luckColor + "'> · " + level + "</font>"
                        + "<font color='#7C8C9C'>　" + STAR_MEANING[star] + "</font>"));
            }
            if (yijiViews[slot] != null) {
                yijiViews[slot].setText(Html.fromHtml(
                        "<font color='#3FA34D'>宜</font> " + YOUNIAN_YI_SHORT[star]
                        + "　<font color='#E0593B'>忌</font> " + YOUNIAN_JI_SHORT[star]));
            }
        }
    }

    /** 外局形法：格局一句，四灵各一行，水法两句。 */
    private void updateWaiJu(String mountain, String wuxing) {
        if (waijuJue != null) {
            waijuJue.setText(Html.fromHtml("<font color='#7C8C9C'>格局　</font>"
                    + "<font color='#E6C46A'><b>" + getShanshuiPattern(mountain, wuxing) + "</b></font>"));
        }

        TextView[] beasts = {beastXuanwu, beastQinglong, beastZhuque, beastBaihu};
        int seat = sectorOfMountain(mountain);
        for (int role = 0; role < 4; role++) {
            if (beasts[role] == null) continue;
            int sector = (seat + role * 2) % 8;
            beasts[role].setText(Html.fromHtml(
                    "<b><font color='#E6C46A'>" + BEAST_ROLE[role] + "</font></b>"
                    + "<font color='#7C8C9C'>　" + SECTOR_NAMES[sector] + "·" + BEAST_SIDE[role] + "</font>"
                    + "<font color='#3FA34D'>　" + BEAST_YI_SHORT[role] + "</font>"
                    + "<font color='#E0593B'>　" + BEAST_JI_SHORT[role] + "</font>"));
        }

        if (shuifaInfo != null) {
            shuifaInfo.setText(Html.fromHtml(
                    "<font color='#7C8C9C'>水口</font> " + getShuikouDirection(mountain) + "宜关拦"
                    + "　<font color='#7C8C9C'>来水</font> " + getLaishuiDirection(mountain) + "宜开阔"
                    + "<br/><font color='#3FA34D'>吉水</font> 环抱九曲"
                    + "　<font color='#E0593B'>凶水</font> 直冲反弓"));
        }
    }

    /**
     * 宅断：宅命（东四/西四）、坐度分金、当运生克三项合参，给出总断。
     * 三项各计一功：得令、旺相、当运生扶为吉，失令、空亡、当运相克为欠。
     */
    private void updateZhaiDuan(String bagua, String mountain, String wuxing, float degree) {
        if (zhaiDuanInfo == null) return;

        boolean eastFour = isEastFour(bagua);
        String[] fenjin = fenjinOf(mountain, degree);
        int yun = getYunNumber();
        String yunWuxing = getYunWuxing(yun);
        String yunRelation = getWuxingRelation(wuxing, yunWuxing);

        int score = 0;
        String wangShuai = getWangShuai(mountain, wuxing);
        if (wangShuai.equals("得令")) score++;
        else if (wangShuai.equals("失令")) score--;
        if (fenjin[1].equals("旺相")) score++;
        else if (fenjin[1].equals("空亡")) score--;
        if (yunRelation.equals("【生我】") || yunRelation.equals("【比和】")) score++;
        else if (yunRelation.equals("【克我】")) score--;

        StringBuilder sb = new StringBuilder();
        sb.append(lab("宅命")).append(bagua).append("宅属").append(wuxing).append("，")
          .append(eastFour ? "东四宅，门宜坎离震巽，忌乾坤艮兑" : "西四宅，门宜乾坤艮兑，忌坎离震巽");

        sb.append("<br/>").append(lab("坐度")).append(fenjin[0]);
        if (!fenjin[1].isEmpty()) sb.append("分金 · ").append(fenjin[1]);
        sb.append("，").append(fenjinAdvice(fenjin[1]));

        sb.append("<br/>").append(lab("元运")).append(yunChinese(yun)).append("运属").append(yunWuxing)
          .append("，").append(yunAdvice(yunRelation));

        String sumColor = score >= 1 ? "#3FA34D" : (score <= -1 ? "#E0593B" : "#E6C46A");
        sb.append("<br/>").append(lab("总断")).append("<font color='").append(sumColor)
          .append("'><b>").append(zhaiDuanSummary(score)).append("</b></font>");

        zhaiDuanInfo.setText(Html.fromHtml(sb.toString()));
    }

    /** 东四宅：坎离震巽；西四宅：乾坤艮兑。 */
    private boolean isEastFour(String bagua) {
        return bagua.equals("坎") || bagua.equals("离") || bagua.equals("震") || bagua.equals("巽");
    }

    private String fenjinAdvice(String level) {
        switch (level) {
            case "旺相": return "得气，主丁财稳发";
            case "空亡": return "主冷退，忌久居";
            case "孤虚": return "气弱，宜借吉方";
            default: return "坐度未定";
        }
    }

    /** 元运中文序数：一运…九运。 */
    private String yunChinese(int yun) {
        String[] names = {"一", "二", "三", "四", "五", "六", "七", "八", "九"};
        if (yun < 1 || yun > 9) return String.valueOf(yun);
        return names[yun - 1];
    }

    private String yunAdvice(String relation) {
        switch (relation) {
            case "【生我】": return "当运生宅，得时助，发福速";
            case "【比和】": return "运宅同气，气旺而稳";
            case "【我生】": return "宅生当运，泄气，宜蓄不宜散";
            case "【我克】": return "宅克当运，耗力，宜守成";
            default: return "当运克宅，受压，宜静守";
        }
    }

    private String zhaiDuanSummary(int score) {
        if (score >= 2) return "三事合宜，宅气向上";
        if (score == 1) return "吉多凶少，趋吉可安";
        if (score == 0) return "吉凶相半，趋避为要";
        if (score == -1) return "气有不足，宜静守补益";
        return "三事俱欠，宜借吉方化之";
    }

    /** 输出「生气 东南、天医 东」形式，星名与方位一一对应。 */
    private String joinStarDir(String[] starDir, int[] order) {        StringBuilder sb = new StringBuilder();
        for (int star : order) {
            if (starDir[star] == null) continue;
            if (sb.length() > 0) sb.append("、");
            sb.append(YOUNIAN_NAMES[star]).append(" ").append(starDir[star]);
        }
        return sb.toString();
    }

    private String fmt1(float v) {
        return String.format(java.util.Locale.CHINA, "%.1f", v);
    }

    // ==================== 盘面细则 ====================

    /**
     * 一百二十分金：每山 15° 分五个分金（各 3°），
     * 阳支配甲丙戊庚壬，阴支配乙丁己辛癸；丙丁庚辛为旺相，戊己为空亡，甲壬乙癸为孤虚。
     * 返回 {干支, 等级}。
     */
    private String[] fenjinOf(String mountain, float degree) {
        int center = mountainCenterDegree(mountain);
        if (center < 0) return new String[]{"—", ""};
        float start = center - 7.5f;
        float rel = (degree - start + 720f) % 360f;
        int k = (int) (rel / 3f);
        if (k > 4) k = 4;

        String zhi = mountainBranchOf(mountain);
        boolean yang = zhi.equals("子") || zhi.equals("寅") || zhi.equals("辰")
                    || zhi.equals("午") || zhi.equals("申") || zhi.equals("戌");
        String[] gan = yang ? new String[]{"甲", "丙", "戊", "庚", "壬"}
                            : new String[]{"乙", "丁", "己", "辛", "癸"};
        String g = gan[k];
        String level;
        if (g.equals("丙") || g.equals("丁") || g.equals("庚") || g.equals("辛")) {
            level = "旺相";
        } else if (g.equals("戊") || g.equals("己")) {
            level = "空亡";
        } else {
            level = "孤虚";
        }
        return new String[]{g + zhi, level};
    }

    private String getFenJin(String mountain, float degree) {
        String[] fenjin = fenjinOf(mountain, degree);
        if (fenjin[1].isEmpty()) return fenjin[0];
        String color = fenjin[1].equals("旺相") ? "#3FA34D"
                     : fenjin[1].equals("空亡") ? "#E0593B" : "#E6C46A";
        return fenjin[0] + " · <font color='" + color + "'>" + fenjin[1] + "</font>";
    }

    /** 二十四山中心角度：子 0°，顺行每山 15°。 */
    private int mountainCenterDegree(String mountain) {
        String[] order = {"子", "癸", "丑", "艮", "寅", "甲", "卯", "乙", "辰", "巽", "巳", "丙",
                          "午", "丁", "未", "坤", "申", "庚", "酉", "辛", "戌", "乾", "亥", "壬"};
        for (int i = 0; i < order.length; i++) {
            if (order[i].equals(mountain)) return i * 15;
        }
        return -1;
    }

    /** 二十四山归属地支（壬子癸→子，丑艮寅→丑，依此类推）。 */
    private String mountainBranchOf(String mountain) {
        String[] order = {"子", "癸", "丑", "艮", "寅", "甲", "卯", "乙", "辰", "巽", "巳", "丙",
                          "午", "丁", "未", "坤", "申", "庚", "酉", "辛", "戌", "乾", "亥", "壬"};
        String[] branches = {"子", "丑", "卯", "辰", "午", "未", "酉", "戌"};
        // 每三山一组（壬子癸 / 丑艮寅 / 甲卯乙 …），起点为各组第三位
        for (int i = 0; i < order.length; i++) {
            if (!order[i].equals(mountain)) continue;
            // 子组：壬(23) 子(0) 癸(1)；其余组从丑(2)起每 3 个一组
            if (i == 23 || i == 0 || i == 1) return "子";
            int group = (i - 2) / 3;
            if (group >= 0 && group < branches.length) return branches[group];
        }
        return "子";
    }

    /** 三元九运：20 年一运，2024-2043 为九运。 */
    private int getYunNumber() {
        int year = Calendar.getInstance().get(Calendar.YEAR);
        int yun = ((year - 2024) / 20) + 9;
        if (yun > 9) yun -= 9;
        return yun;
    }

    private String getYuanYun() {
        return getYunNumber() + "运";
    }

    /** 当运五行：一运水、二运土、三运木、四运木、五运土、六运金、七运金、八运土、九运火。 */
    private String getYunWuxing(int yun) {
        switch (yun) {
            case 1: return "水";
            case 2: return "土";
            case 3: return "木";
            case 4: return "木";
            case 5: return "土";
            case 6: return "金";
            case 7: return "金";
            case 8: return "土";
            case 9: return "火";
            default: return "土";
        }
    }

    // ==================== 五行与形法 ====================

    /**
     * 五行生克关系（以 mainWuxing 为「我」）
     * 生我：other 生 main（得生扶）→ 吉
     * 我生：main 生 other（泄气）  → 平
     * 克我：other 克 main（受制）  → 凶
     * 我克：main 克 other（耗力）  → 平
     */
    private String getWuxingRelation(String mainWuxing, String otherWuxing) {
        if (mainWuxing.equals(otherWuxing)) return "【比和】";
        if ((mainWuxing.equals("木") && otherWuxing.equals("火")) ||
            (mainWuxing.equals("火") && otherWuxing.equals("土")) ||
            (mainWuxing.equals("土") && otherWuxing.equals("金")) ||
            (mainWuxing.equals("金") && otherWuxing.equals("水")) ||
            (mainWuxing.equals("水") && otherWuxing.equals("木"))) {
            return "【我生】";
        }
        if ((mainWuxing.equals("火") && otherWuxing.equals("木")) ||
            (mainWuxing.equals("土") && otherWuxing.equals("火")) ||
            (mainWuxing.equals("金") && otherWuxing.equals("土")) ||
            (mainWuxing.equals("水") && otherWuxing.equals("金")) ||
            (mainWuxing.equals("木") && otherWuxing.equals("水"))) {
            return "【生我】";
        }
        if ((mainWuxing.equals("木") && otherWuxing.equals("金")) ||
            (mainWuxing.equals("火") && otherWuxing.equals("水")) ||
            (mainWuxing.equals("土") && otherWuxing.equals("木")) ||
            (mainWuxing.equals("金") && otherWuxing.equals("火")) ||
            (mainWuxing.equals("水") && otherWuxing.equals("土"))) {
            return "【克我】";
        }
        return "【我克】";
    }

    /** 五行 → 展示色（方位名着色用）。 */
    private String wuxingColor(String wx) {
        switch (wx) {
            case "木": return "#6FBF73";
            case "火": return "#E0593B";
            case "土": return "#C9A227";
            case "金": return "#D8DEE6";
            case "水": return "#3E87C2";
            default: return "#D9A441";
        }
    }

    /** 二十四山 → 八宫序号（0..7，顺时针自北）。 */
    private int sectorOfMountain(String mountain) {
        for (int i = 0; i < mountainNames.length; i++) {
            if (mountainNames[i].equals(mountain)) {
                return (int) ((i * 15 + 22.5f) / 45) % 8;
            }
        }
        return 0;
    }

    /** 旺衰：坐山五行与月令五行的生克，得令/平/失令。与八方吉凶（游年）分开。 */
    private String getWangShuai(String mountain, String wuxing) {
        String rel = getWuxingRelation(wuxing, currentMonthWuxing);
        if (rel.equals("【比和】") || rel.equals("【生我】")) return "得令";
        if (rel.equals("【克我】")) return "失令";
        return "平";
    }

    private String getJiXiong(String mountain, String wuxing) {
        // 我 = 坐山，客 = 月令：月令生坐山为得生扶，月令克坐山为受制
        String rel = getWuxingRelation(wuxing, currentMonthWuxing);
        if (rel.equals("【比和】") || rel.equals("【生我】")) return "吉";
        if (rel.equals("【克我】")) return "凶";
        return "平";
    }

    // 节气名 → 节月地支五行（用于罗盘坐山旺衰）
    private static String getMonthWuxingByJieqi(String jieqi) {
        switch (jieqi) {
            case "立春": case "雨水": return "木";
            case "惊蛰": case "春分": return "木";
            case "清明": case "谷雨": return "土";
            case "立夏": case "小满": return "火";
            case "芒种": case "夏至": return "火";
            case "小暑": case "大暑": return "土";
            case "立秋": case "处暑": return "金";
            case "白露": case "秋分": return "金";
            case "寒露": case "霜降": return "土";
            case "立冬": case "小雪": return "水";
            case "大雪": case "冬至": return "水";
            case "小寒": case "大寒": return "土";
            default: return "木";
        }
    }

    /** 宅卦 × 方位卦 → 游年星（0..7）；宅卦缺失或为中宫时返回 -1。 */
    private int getYouNianStar(String zhaiBagua, String fangBagua) {
        int zi = baguaIndex9(zhaiBagua);
        int fi = baguaIndex8(fangBagua);
        if (zi < 0 || zi == 4 || fi < 0) return -1;
        return BAZHAI_FLYING[zi][fi];
    }

    private int baguaIndex9(String bagua) {
        for (int i = 0; i < BAGUA9.length; i++) {
            if (BAGUA9[i].equals(bagua)) return i;
        }
        return -1;
    }

    private int baguaIndex8(String bagua) {
        for (int i = 0; i < BAGUA8.length; i++) {
            if (BAGUA8[i].equals(bagua)) return i;
        }
        return -1;
    }

    private String getMountainDirection(String mountain) {
        String[] mountains = {"子", "癸", "丑", "艮", "寅", "甲", "卯", "乙", "辰", "巽", "巳", "丙", "午", "丁", "未", "坤", "申", "庚", "酉", "辛", "戌", "乾", "亥", "壬"};
        String[] directions = {"北方", "北方", "东北", "东北", "东方", "东方", "东方", "东方", "东南", "东南", "南方", "南方", "南方", "南方", "西南", "西南", "西方", "西方", "西方", "西方", "西北", "西北", "西北", "北方"};
        for (int i = 0; i < mountains.length; i++) {
            if (mountains[i].equals(mountain)) {
                return directions[i];
            }
        }
        return "北方";
    }

    /** 山水格局：坐山五行与山体五行（按山区位）生克，一句定局。 */
    private String getShanshuiPattern(String mountain, String wuxing) {
        String mountainDir = getMountainDirection(mountain);
        String mountainWuxing = "";
        switch (mountainDir) {
            case "东方": case "东南": mountainWuxing = "木"; break;
            case "南方": mountainWuxing = "火"; break;
            case "西方": case "西北": mountainWuxing = "金"; break;
            case "北方": mountainWuxing = "水"; break;
            case "西南": case "东北": mountainWuxing = "土"; break;
        }

        String relation = getWuxingRelation(wuxing, mountainWuxing);
        if (relation.equals("【比和】")) {
            return "山命比和，根基深厚";
        } else if (relation.equals("【生我】")) {
            return "山生我命，得贵人扶";
        } else if (relation.equals("【我生】")) {
            return "我命生山，先劳后逸";
        } else if (relation.equals("【克我】")) {
            return "山克我命，所承压重";
        } else {
            return "我命克山，御之有方";
        }
    }

    /** 来水（天门）：在青龙方，即左手侧进水，宜开阔。 */
    private String getLaishuiDirection(String mountain) {
        return SECTOR_NAMES[(sectorOfMountain(mountain) + 2) % 8] + "方";
    }

    /** 水口（地户）：在白虎方，即右手侧出水，宜有关拦。 */
    private String getShuikouDirection(String mountain) {
        return SECTOR_NAMES[(sectorOfMountain(mountain) + 6) % 8] + "方";
    }

    /** 来龙：自坐后（玄武方）来，其左右两侧为辅。 */
    private String getLaiLongDirection(String mountain) {
        return SECTOR_NAMES[sectorOfMountain(mountain)] + "方";
    }

    /** 阴宅五诀：龙穴砂水向各一条，依当前坐向取值。 */
    private String getYinzhaiFengshui(String mountain, String chaoXiang, String wuxing) {
        StringBuilder sb = new StringBuilder();
        sb.append(lab("龙")).append("来龙自").append(getLaiLongDirection(mountain))
          .append("入首，宜起伏有势，忌断硬无气");
        sb.append("<br/>").append(lab("穴")).append("宜藏风聚气、土质温润，忌当风口、穴中见水");
        sb.append("<br/>").append(lab("砂")).append("玄武宜高厚、青龙宜过右、朱雀宜开阔、白虎宜低伏");
        sb.append("<br/>").append(lab("水")).append("水口在").append(getShuikouDirection(mountain))
          .append("，宜有关拦；来水宜开，去水宜闭");
        sb.append("<br/>").append(lab("向")).append("坐").append(mountain).append("向").append(chaoXiang)
          .append("，背山面水为上格");
        sb.append("<br/>").append(lab("局")).append("<font color='#E6C46A'>")
          .append(getShanshuiPattern(mountain, wuxing)).append("</font>");
        return sb.toString();
    }

    private String lab(String s) {
        return "<font color='#7C8C9C'>" + s + "</font>　";
    }
}
