package com.example.timedisplay;

import android.content.SharedPreferences;
import android.content.pm.ActivityInfo;
import android.content.res.Configuration;
import android.graphics.Color;
import android.os.Bundle;
import android.text.Html;
import android.view.View;
import android.view.ViewGroup;
import android.widget.LinearLayout;
import android.widget.TextView;
import java.util.ArrayList;

public class DestinyActivity extends android.app.Activity {

    // 竖屏
    private TextView yearPillarView, monthPillarView, dayPillarView, timePillarView;
    private TextView dayMasterLabel, dayMasterWuXingLabel, dayMasterIcon, dayBranchLabel, dayBranchZodiac, dayBranchIcon;
    private TextView zodiacLabel, zodiacYearLabel, zodiacIcon, strengthTag, strengthHint, dayDescText;
    private TextView nayinYearLabel, nayinMonthLabel, nayinDayLabel, nayinTimeLabel;
    private TextView nayinText, mingGongValue, mingGongDesc;
    private TextView changshengDayLabel, changshengMonthLabel, changshengTimeLabel, changshengText;
    private TextView tenGodsText, wuxingPowerText, xijiText;
    private TextView personalityText, careerText, wealthText, relationshipText, healthText, socialText;
    private TextView pillarsDetailText, lifeAdviceText;
    private TextView yearWuXing, monthWuXing, dayWuXing, timeWuXing;
    private TextView hiddenStemsText, patternText, sixRelText, branchRelText, levelText;
    private TextView panCiText;

    private String yearPillar, monthPillar, dayPillar, timePillar;
    private String yearGan, yearZhi, monthGan, monthZhi, dayGan, dayZhi, timeGan, timeZhi;
    private String dayGanWuXing;
    private String[][] pillars;
    private String yGanShen, mGanShen, tGanShen;
    private int shengCount, keCount, biCount;
    private boolean isStrong, isWeak, isBalance;
    // 生肖缓存（一次计算，多处复用，避免重复调用）
    private String zodiac, dayZodiac, zodiacEmoji, dayZodiacEmoji;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        // 始终按保存的方向固定屏幕（不跟随系统），由旋转按钮手动切换
        RotationLockUtil.apply(this);

        setContentView(R.layout.activity_destiny);

        // 获取四柱
        yearPillar = defaultIfNull(getIntent().getStringExtra("yearPillar"), "甲子");
        monthPillar = defaultIfNull(getIntent().getStringExtra("monthPillar"), "甲子");
        dayPillar = defaultIfNull(getIntent().getStringExtra("dayPillar"), "甲子");
        timePillar = defaultIfNull(getIntent().getStringExtra("timePillar"), "甲子");

        yearGan = yearPillar.substring(0, 1);
        yearZhi = yearPillar.substring(1, 2);
        monthGan = monthPillar.substring(0, 1);
        monthZhi = monthPillar.substring(1, 2);
        dayGan = dayPillar.substring(0, 1);
        dayZhi = dayPillar.substring(1, 2);
        timeGan = timePillar.substring(0, 1);
        timeZhi = timePillar.substring(1, 2);

        dayGanWuXing = DestinyCalculator.getWuXing(dayGan);
        pillars = new String[][]{{yearGan, yearZhi}, {monthGan, monthZhi}, {dayGan, dayZhi}, {timeGan, timeZhi}};

        // 计算身强身弱
        calcStrength();

        // 十神
        yGanShen = DestinyCalculator.getTenGodFull(dayGan, yearGan);
        mGanShen = DestinyCalculator.getTenGodFull(dayGan, monthGan);
        tGanShen = DestinyCalculator.getTenGodFull(dayGan, timeGan);

        // 初始化视图并填充数据
        initViews();
        // 横屏：从「格局与十神」起将后续分组排成左右两列（与竖屏信息完全一致）
        if (getResources().getConfiguration().orientation == Configuration.ORIENTATION_LANDSCAPE) {
            arrangeLandscapeColumns();
        }
        populateAll();
    }

    private String defaultIfNull(String s, String def) {
        // 下游对干支做 substring(0,1)/(1,2)，长度不足同样会崩，需一并回退。
        return (s != null && s.length() >= 2) ? s : def;
    }

    private void calcStrength() {
        // 展示用个数统计（天干 + 日支），保留原有含义。
        shengCount = 0;
        keCount = 0;
        biCount = 0;
        for (int i = 0; i < pillars.length; i++) {
            String pGanWuXing = DestinyCalculator.getWuXing(pillars[i][0]);
            if (pGanWuXing.equals(dayGanWuXing)) { if (i != 2) biCount++; }
            else if (DestinyCalculator.isSheng(pGanWuXing, dayGanWuXing)) shengCount++;
            else keCount++;
        }

        // 强弱判定：地支按藏干加权（月令 3、日支 2、其余 1），生克对称计分。
        // 旧实现日支同类直接跳过，其余支只加不扣，会把禄刃盘判反。
        int score = 0;
        for (int i = 0; i < pillars.length; i++) {
            if (i != 2) {
                String ganWx = DestinyCalculator.getWuXing(pillars[i][0]);
                score += relationScore(ganWx) * (i == 1 ? 2 : 1);
            }
            String zhi = pillars[i][1];
            int weight = (i == 1) ? 3 : (i == 2 ? 2 : 1);
            String[] hidden = DestinyCalculator.getHiddenStems(zhi);
            for (String stem : hidden) {
                String role = DestinyCalculator.getHiddenStemRole(zhi, stem);
                int roleWeight = "本气".equals(role) ? weight : ("中气".equals(role) ? Math.max(1, weight / 2) : 1);
                score += relationScore(DestinyCalculator.getWuXing(stem)) * roleWeight;
            }
        }
        isStrong = (score >= 8);
        isWeak = (score <= -8);
        isBalance = (!isStrong && !isWeak);
    }

    /** 他五行对日主的扶抑（不对称权重，依《子平真诠》）：
     *  生我（印）+2 最有力；同我（比劫）+1；
     *  克我（官杀）-2 最重；我生（食伤）-1 泄；我克（财）-1 耗。 */
    private int relationScore(String wx) {
        if (wx.equals(dayGanWuXing)) return 1;
        if (DestinyCalculator.isSheng(wx, dayGanWuXing)) return 2;   // 生我
        if (DestinyCalculator.isKe(wx, dayGanWuXing)) return -2;   // 克我
        return -1;                                                  // 我生/我克
    }

    private void initViews() {
        // 竖屏视图
        yearPillarView = findViewById(R.id.destinyYearPillar);
        monthPillarView = findViewById(R.id.destinyMonthPillar);
        dayPillarView = findViewById(R.id.destinyDayPillar);
        timePillarView = findViewById(R.id.destinyTimePillar);
        dayMasterLabel = findViewById(R.id.dayMasterLabel);
        dayMasterWuXingLabel = findViewById(R.id.dayMasterWuXingLabel);
        dayMasterIcon = findViewById(R.id.dayMasterIcon);
        dayBranchLabel = findViewById(R.id.dayBranchLabel);
        dayBranchZodiac = findViewById(R.id.dayBranchZodiac);
        dayBranchIcon = findViewById(R.id.dayBranchIcon);
        zodiacLabel = findViewById(R.id.zodiacLabel);
        zodiacYearLabel = findViewById(R.id.zodiacYearLabel);
        zodiacIcon = findViewById(R.id.zodiacIcon);
        strengthTag = findViewById(R.id.strengthTag);
        strengthHint = findViewById(R.id.strengthHint);
        dayDescText = findViewById(R.id.dayDescText);
        nayinYearLabel = findViewById(R.id.nayinYearLabel);
        nayinMonthLabel = findViewById(R.id.nayinMonthLabel);
        nayinDayLabel = findViewById(R.id.nayinDayLabel);
        nayinTimeLabel = findViewById(R.id.nayinTimeLabel);
        nayinText = findViewById(R.id.nayinText);
        mingGongValue = findViewById(R.id.mingGongValue);
        mingGongDesc = findViewById(R.id.mingGongDesc);
        changshengDayLabel = findViewById(R.id.changshengDayLabel);
        changshengMonthLabel = findViewById(R.id.changshengMonthLabel);
        changshengTimeLabel = findViewById(R.id.changshengTimeLabel);
        changshengText = findViewById(R.id.changshengText);
        tenGodsText = findViewById(R.id.tenGodsText);
        wuxingPowerText = findViewById(R.id.wuxingPowerText);
        xijiText = findViewById(R.id.xijiText);
        personalityText = findViewById(R.id.personalityText);
        careerText = findViewById(R.id.careerText);
        wealthText = findViewById(R.id.wealthText);
        relationshipText = findViewById(R.id.relationshipText);
        healthText = findViewById(R.id.healthText);
        socialText = findViewById(R.id.socialText);
        pillarsDetailText = findViewById(R.id.pillarsDetailText);
        lifeAdviceText = findViewById(R.id.lifeAdviceText);
        yearWuXing = findViewById(R.id.yearWuXing);
        monthWuXing = findViewById(R.id.monthWuXing);
        dayWuXing = findViewById(R.id.dayWuXing);
        timeWuXing = findViewById(R.id.timeWuXing);

        hiddenStemsText = findViewById(R.id.hiddenStemsText);
        patternText = findViewById(R.id.patternText);
        sixRelText = findViewById(R.id.sixRelText);
        branchRelText = findViewById(R.id.branchRelText);
        levelText = findViewById(R.id.levelText);
        panCiText = findViewById(R.id.panCiText);
    }

    private void populateAll() {
        // 生肖缓存（一次计算，多处复用）
        zodiac = DestinyCalculator.getZodiacNameFromZhi(yearZhi);
        dayZodiac = DestinyCalculator.getZodiacNameFromZhi(dayZhi);
        zodiacEmoji = DestinyCalculator.getZodiacEmoji(yearZhi);
        dayZodiacEmoji = DestinyCalculator.getZodiacEmoji(dayZhi);

        // 卡 2：四柱排盘
        populatePillars();
        // 卡 3：命局核心
        populateDayMaster();
        populateDayBranch();
        populateZodiac();
        populateStrength();
        populateDayDesc();
        // 卡 4：命局判词（populatePattern 同时填格局分析 + 判词）
        populatePattern();
        // 卡 5：十神·五行
        populateTenGods();
        populateWuxingPower();
        // 卡 6：纳音·十二长生·命宫
        populateNayin();
        populateMingGong();
        populateChangsheng();
        // 卡 7：人生六维
        populatePersonality();
        populateCareer();
        populateWealth();
        populateRelationship();
        populateHealth();
        populateSocial();
        // 卡 8：进阶参考
        populatePillarsDetail();
        populateHiddenStems();
        populateSixRelatives();
        populateBranchRelations();
        // 卡 9：命局综评·人生建议
        populateLevelAssessment();
        populateLifeAdvice();
    }

    private void populatePillars() {
        setText(yearPillarView, yearPillar);
        setText(monthPillarView, monthPillar);
        setText(dayPillarView, dayPillar);
        setText(timePillarView, timePillar);

        // 五行标签
        setText(yearWuXing, getGanZhiWuXing(yearGan, yearZhi));
        setText(monthWuXing, getGanZhiWuXing(monthGan, monthZhi));
        setText(dayWuXing, getGanZhiWuXing(dayGan, dayZhi));
        setText(timeWuXing, getGanZhiWuXing(timeGan, timeZhi));
    }

    private String getGanZhiWuXing(String gan, String zhi) {
        String gwx = DestinyCalculator.getWuXing(gan);
        String zwx = DestinyCalculator.getWuXing(zhi);
        return gan + gwx + " " + zhi + zwx;
    }

    // ──── populateCore 拆分（8 个子方法）────

    private void populateDayMaster() {
        setText(dayMasterLabel, dayGan);
        setText(dayMasterWuXingLabel, dayGan + " · " + dayGanWuXing);
        if (dayMasterIcon != null) dayMasterIcon.setText(dayGanWuXing + "行");
    }

    private void populateDayBranch() {
        // 日支 + 生肖
        setHtmlText(dayBranchLabel, "<font color='#E6C46A'><b>" + dayZhi + "</b></font>");
        setText(dayBranchZodiac, dayZodiac);
        if (dayBranchIcon != null) dayBranchIcon.setText(dayZodiacEmoji);
    }

    private void populateZodiac() {
        // 生肖：三卡结构对齐（大字只放属相一字，小标签放年支，emoji 收尾），
        // 旧版大字写「八字属马」四字 + 长括号说明，导致该卡高度远超另两卡、排版不一致。
        setText(zodiacLabel, zodiac);
        // 与另两卡小标签保持等长单行（「戊 · 土」/「猴」均 3 字内），避免换行破坏三卡对齐。
        setText(zodiacYearLabel, "年支 " + yearZhi);
        if (zodiacIcon != null) zodiacIcon.setText(zodiacEmoji);
    }

    private void populateStrength() {
        String strengthStr;
        int strengthColor;
        String strengthHintStr;
        if (isStrong) {
            strengthStr = "身强";
            strengthColor = Color.parseColor("#E0593B");
            strengthHintStr = "生扶" + (shengCount + biCount) + "·克泄" + keCount + " → 宜泄其有余";
        } else if (isWeak) {
            strengthStr = "身弱";
            strengthColor = Color.parseColor("#3E87C2");
            strengthHintStr = "生扶" + (shengCount + biCount) + "·克泄" + keCount + " → 宜生其不足";
        } else {
            strengthStr = "中和";
            strengthColor = Color.parseColor("#E6C46A");
            strengthHintStr = "生扶" + (shengCount + biCount) + "·克泄" + keCount + " → 燥湿得宜";
        }
        setHtmlText(strengthTag, colorSpan(strengthStr, strengthColor));
        setText(strengthHint, strengthHintStr);
    }

    private void populateDayDesc() {
        // 日干详细解读（五行属性+象征详述在此展示）
        String ganDesc = DestinyCalculator.getGanDescription(dayGan);
        String ganDetail = DestinyCalculator.getRiGanDetailedAnalysis(dayGan);
        String wxEmoji = getWuXingEmoji(dayGanWuXing);
        setHtmlText(dayDescText, "<font color='#E6C46A'><b>" + wxEmoji + " " + dayGan + "日主 · " + ganDesc + "</b></font><br/>"
                + "<font color='#7C8C9C'>" + ganDetail + "</font>");
    }

    private void populateNayin() {
        // 纳音四柱 Grid（循环化）
        String[] gzArr = {yearGan + yearZhi, monthGan + monthZhi, dayGan + dayZhi, timeGan + timeZhi};
        String[] nayinArr = {
            DestinyCalculator.getNayin(yearGan, yearZhi),
            DestinyCalculator.getNayin(monthGan, monthZhi),
            DestinyCalculator.getNayin(dayGan, dayZhi),
            DestinyCalculator.getNayin(timeGan, timeZhi)
        };
        TextView[] nayinLabels = {nayinYearLabel, nayinMonthLabel, nayinDayLabel, nayinTimeLabel};
        for (int i = 0; i < 4; i++) {
            setHtmlText(nayinLabels[i], "<font color='#7C8C9C'>" + gzArr[i] + "</font><br/>"
                    + "<font color='#E6C46A'>" + nayinArr[i] + "</font>");
        }

        // 日柱纳音详细解读（不复述 nayinDayLabel 已显示的纳音名，直接给含义+象征）
        String nDay = nayinArr[2];
        String nayinExpl = DestinyCalculator.getNayinExplanation(nDay);
        setHtmlText(nayinText, nayinExpl.isEmpty() ? nDay : nayinExpl);
    }

    private void populateMingGong() {
        // 命宫（单套解读，融合通俗释义，删除同义叠加段）
        String mingGongFull = DestinyCalculator.getMingGong(yearGan, monthZhi, timeZhi);
        int commaIdx = mingGongFull.indexOf("，");
        String mingGongShort = commaIdx > 0 ? mingGongFull.substring(0, commaIdx) : mingGongFull;
        String mingGongDetail = commaIdx > 0 ? mingGongFull.substring(commaIdx + 1) : "";
        setHtmlText(mingGongValue, mingGongShort);
        setHtmlText(mingGongDesc, mingGongDetail);
    }

    private void populateChangsheng() {
        // 十二长生（三柱：日/月/时）
        String stageDay = DestinyCalculator.getTwelveStage(dayGan, dayZhi);
        String stageMonth = DestinyCalculator.getTwelveStage(dayGan, monthZhi);
        String stageTime = DestinyCalculator.getTwelveStage(dayGan, timeZhi);

        String[] csStages = {stageDay, stageMonth, stageTime};
        String[] csColors = {getStageColor(stageDay), getStageColor(stageMonth), getStageColor(stageTime)};
        String[] csNames = {"日支", "月令", "时支"};
        TextView[] csLabels = {changshengDayLabel, changshengMonthLabel, changshengTimeLabel};

        for (int i = 0; i < 3; i++) {
            setHtmlText(csLabels[i], "<font color='#7C8C9C'><small>" + csNames[i] + "</small></font><br/>"
                    + "<font color='" + csColors[i] + "'><b>" + csStages[i] + "</b></font>");
        }

        // 长生解读（仅展示解释，不复述阶段名，颜色与上方标签呼应）
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < 3; i++) {
            if (i > 0) sb.append("<br/>");
            sb.append(csNames[i]).append("：<font color='").append(csColors[i]).append("'>")
              .append(DestinyCalculator.getTwelveStageExplanation(csStages[i])).append("</font>");
        }
        setHtmlText(changshengText, sb.toString());
    }

    // ──── 五行 emoji/颜色映射（静态统一）────

    private static String getWuXingColor(String wx) {
        switch (wx) {
            case "木": return "#3FA34D";
            case "火": return "#E0593B";
            case "土": return "#D9A441";
            case "金": return "#9AA7B8";
            case "水": return "#3E87C2";
            default: return "#D9A441";
        }
    }

    private static String getWuXingEmoji(String wx) {
        switch (wx) {
            case "木": return "🌿";
            case "火": return "🔥";
            case "土": return "🗻";
            case "金": return "⚔️";
            case "水": return "💧";
            default: return "☯";
        }
    }

    private String getStageColor(String stage) {
        if (stage.equals("长生") || stage.equals("冠带") || stage.equals("临官") || stage.equals("帝旺"))
            return "#3FA34D"; // 旺相 - 木绿
        if (stage.equals("沐浴") || stage.equals("衰"))
            return "#E6C46A"; // 中和 - 金
        if (stage.equals("病") || stage.equals("死") || stage.equals("墓") || stage.equals("绝"))
            return "#E0593B"; // 衰 - 火红
        return "#3E87C2"; // 胎养 - 水蓝
    }

    private void populateTenGods() {
        StringBuilder sb = new StringBuilder();
        sb.append("年干 ").append(yearGan).append("：").append(coloredText(yGanShen, "#3FA34D")).append("　")
          .append(DestinyCalculator.getTenGodExplanation(yGanShen)).append("<br/>");
        sb.append("月干 ").append(monthGan).append("：").append(coloredText(mGanShen, "#3FA34D")).append("　")
          .append(DestinyCalculator.getTenGodExplanation(mGanShen)).append("<br/>");
        sb.append("日干 ").append(dayGan).append("：").append(coloredText("日元", "#E6C46A")).append("　命主自身<br/>");
        sb.append("时干 ").append(timeGan).append("：").append(coloredText(tGanShen, "#3FA34D")).append("　")
          .append(DestinyCalculator.getTenGodExplanation(tGanShen)).append("<br/><br/>");
        sb.append(DestinyCalculator.getTenGodComboAnalysis(dayGan, yearGan, monthGan, timeGan));
        setHtmlText(tenGodsText, sb.toString());
    }

    private void populateWuxingPower() {
        // 五行力量分布（颜色/emoji 统一引用静态映射，避免重复定义）
        int[] counts = new int[]{0, 0, 0, 0, 0}; // 木火土金水
        String[] names = {"木", "火", "土", "金", "水"};

        for (int i = 0; i < pillars.length; i++) {
            for (int j = 0; j < 2; j++) {
                String w = DestinyCalculator.getWuXing(pillars[i][j]);
                for (int k = 0; k < names.length; k++) {
                    if (names[k].equals(w)) counts[k]++;
                }
            }
        }

        StringBuilder sb = new StringBuilder();
        int maxCount = 1;
        for (int c : counts) if (c > maxCount) maxCount = c;

        for (int i = 0; i < 5; i++) {
            sb.append("<font color='").append(getWuXingColor(names[i]))
              .append("'><b>").append(names[i]).append("</b></font>  ");
            int bars = (int)((float)counts[i] / maxCount * 10);
            for (int j = 0; j < bars; j++) sb.append("█");
            sb.append(" ").append(counts[i]);
            if (names[i].equals(dayGanWuXing)) sb.append(" <font color='#E6C46A'><b>★日主</b></font>");
            sb.append("<br/>");
        }

        sb.append("<br/>生扶: ").append(shengCount + biCount).append("　克泄: ").append(keCount).append("　");
        if (isStrong) sb.append(coloredText("→ 身强", "#E0593B"));
        else if (isWeak) sb.append(coloredText("→ 身弱", "#3E87C2"));
        else sb.append(coloredText("→ 中和", "#E6C46A"));
        sb.append("<br/><font color='#7C8C9C'><small>扶抑之道，强则损之，弱则补之</small></font>");

        setHtmlText(wuxingPowerText, sb.toString());

        // 喜用神
        String xijiStr = DestinyCalculator.getFiveElementXiJiDetailed(dayGan, dayGanWuXing, yearGan, yearZhi, monthGan, monthZhi, dayZhi, timeGan, timeZhi);
        xijiStr += "<br/><br/>" + DestinyCalculator.getWuxingSupplementRich(dayGanWuXing, isStrong, isWeak);
        setHtmlText(xijiText, xijiStr);
    }

    // ==================== 命理六维：每维加粗标题 + 正文断语 ====================

    private String withSectionTitle(String title, String body) {
        return "<font color='#E6C46A'><b>" + title + "</b></font><br/>" + body;
    }

    private void populatePersonality() {
        String pers = DestinyCalculator.getPersonalityRich(dayGan, dayZhi, dayGanWuXing, isStrong, isWeak, isBalance);
        setHtmlText(personalityText, withSectionTitle("性　格", pers));
    }

    private void populateCareer() {
        String career = DestinyCalculator.getCareerAnalysisRich(dayGan, dayGanWuXing, monthGan, monthZhi, mGanShen, isStrong, isWeak);
        setHtmlText(careerText, withSectionTitle("事　业", career));
    }

    private void populateWealth() {
        String wealth = DestinyCalculator.getWealthAnalysisRich(dayGan, dayGanWuXing, pillars, isStrong, isWeak);
        setHtmlText(wealthText, withSectionTitle("财　富", wealth));
    }

    private void populateRelationship() {
        String dayZhiWuXing = DestinyCalculator.getWuXing(dayZhi);
        String rel = DestinyCalculator.getRelationshipAnalysisRich(dayGan, dayZhi, dayGanWuXing, dayZhiWuXing, dayZodiac, yearZhi, monthZhi, timeZhi);
        setHtmlText(relationshipText, withSectionTitle("感　情", rel));
    }

    private void populateHealth() {
        String health = DestinyCalculator.getHealthAnalysisRich(dayGanWuXing, shengCount, keCount, biCount);
        setHtmlText(healthText, withSectionTitle("健　康", health));
    }

    private void populateSocial() {
        String social = DestinyCalculator.getSocialAnalysisRich(dayGan, dayGanWuXing, yGanShen, mGanShen, tGanShen, yearGan, zodiac, isStrong, isWeak, yearZhi, monthZhi, dayZhi, timeZhi);
        setHtmlText(socialText, withSectionTitle("人　际", social));
    }

    private void populatePillarsDetail() {
        // 四柱详断（循环化，结构相同仅参数不同）
        String[] names = {"年", "月", "日", "时"};
        String[] pillarStrs = {yearPillar, monthPillar, dayPillar, timePillar};
        String[] meanings = {
            DestinyCalculator.getYearPillarMeaning(yearGan, yearZhi),
            DestinyCalculator.getMonthPillarMeaning(monthGan, monthZhi),
            DestinyCalculator.getDayPillarMeaning(dayGan, dayZhi),
            DestinyCalculator.getTimePillarMeaning(timeGan, timeZhi)
        };
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < 4; i++) {
            sb.append("<font color='#E6C46A'><b>").append(names[i]).append("柱</b></font> ").append(pillarStrs[i]).append("<br/>");
            sb.append(meanings[i]);
            if (i < 3) sb.append("<br/>");
        }
        setHtmlText(pillarsDetailText, sb.toString());
    }

    private void populateLifeAdvice() {
        String shengHao = DestinyCalculator.getShengWuXing(dayGanWuXing);
        String xieHao = getXieHao();
        String advice = DestinyCalculator.getLifeAdviceRich(dayGan, dayGanWuXing, zodiac, shengHao, xieHao, isStrong, isWeak, isBalance);
        setHtmlText(lifeAdviceText, advice);
    }

    private void populateHiddenStems() {
        String hs = DestinyCalculator.getHiddenStemsRich(dayGan, yearGan, monthGan, timeGan, yearZhi, monthZhi, dayZhi, timeZhi);
        setHtmlText(hiddenStemsText, hs);
    }

    private void populatePattern() {
        String pattern = DestinyCalculator.getPatternAnalysis(dayGan, monthZhi, yearGan, monthGan, timeGan, isStrong, isWeak);
        setHtmlText(patternText, pattern);

        // 命局判词：从格局分析里提取格局名，挂判词
        String mainQi = DestinyCalculator.getMonthMainQi(monthZhi);
        String patternShen = DestinyCalculator.getTenGodFull(dayGan, mainQi);
        String patternName;
        switch (patternShen) {
            case "正官": patternName = "正官格"; break;
            case "七杀": patternName = "七杀格"; break;
            case "正财": patternName = "正财格"; break;
            case "偏财": patternName = "偏财格"; break;
            case "正印": patternName = "正印格"; break;
            case "偏印": patternName = "偏印格"; break;
            case "食神": patternName = "食神格"; break;
            case "伤官": patternName = "伤官格"; break;
            case "比肩": patternName = "建禄格"; break;
            case "劫财": patternName = "羊刃格"; break;
            default: patternName = "普通格";
        }
        String[] ganShiens = new String[]{yGanShen, mGanShen, tGanShen};
        String panCi = DestinyCalculator.getPanCi(patternName, isStrong, isWeak, dayGan, ganShiens);
        panCiText.setText(panCi);
    }

    private void populateSixRelatives() {
        String sixRel = DestinyCalculator.getSixRelativesRich(dayGan, yearGan, yearZhi, monthGan, monthZhi, dayZhi, timeGan, timeZhi);
        setHtmlText(sixRelText, sixRel);
    }

    private void populateBranchRelations() {
        String br = DestinyCalculator.getBranchRelationsRich(yearZhi, monthZhi, dayZhi, timeZhi);
        setHtmlText(branchRelText, br);
    }

    private void populateLevelAssessment() {
        String level = DestinyCalculator.getLevelAssessmentRich(dayGan, dayGanWuXing, monthZhi,
                shengCount, keCount, biCount, yearGan, monthGan, timeGan, yearZhi, dayZhi, timeZhi);
        setHtmlText(levelText, level);
    }

    private String getXieHao() {
        switch (dayGanWuXing) {
            case "木": return "火";
            case "火": return "土";
            case "土": return "金";
            case "金": return "水";
            case "水": return "木";
            default: return "土";
        }
    }

    // ──── 工具方法 ────

    private void setText(TextView tv, String text) {
        if (tv != null) tv.setText(text);
    }

    private void setHtmlText(TextView tv, String html) {
        if (tv != null) {
            tv.setText(Html.fromHtml(breakAfterSentence(html), Html.FROM_HTML_MODE_LEGACY));
        }
    }

    /**
     * 句读断行：每句完结处换行，避免多句挤在一行中途折行。
     * 已带 &lt;br/&gt; 或已到段末的位置不再重复断行。
     */
    private static String breakAfterSentence(String html) {
        if (html == null || !html.contains("。")) return html;
        return html.replaceAll("。((?:</[^>]+>)*)(?!<br|\\z)", "。$1<br/>");
    }

    private String colorSpan(String text, int color) {
        return "<font color='" + String.format("#%06X", 0xFFFFFF & color) + "'>" + text + "</font>";
    }

    private String coloredText(String text, String color) {
        return "<font color='" + color + "'><b>" + text + "</b></font>";
    }

    // 横屏布局：整体分为左右两栏，且左右两栏各自独立滚动。
    // 左栏 = 「格局与十神」之前的所有内容；右栏 = 从「格局与十神」开始（含）之后的全部内容。
    // 仅改变父容器，视图对象本身不变，因此横竖屏信息完全一致。
    private void arrangeLandscapeColumns() {
        LinearLayout content = findViewById(R.id.destinyContent);
        View start = findViewById(R.id.patternGroup);
        if (content == null || start == null) return;
        int idx = content.indexOfChild(start);
        if (idx < 0) return;

        // 让外层 ScrollView 拉伸内容至视口高度，使两栏 ScrollView 获得固定高度从而独立滚动
        ViewGroup parent = (ViewGroup) content.getParent();
        if (parent instanceof android.widget.ScrollView) {
            ((android.widget.ScrollView) parent).setFillViewport(true);
        }
        // 仅原地修改现有布局参数（destinyContent 是 ScrollView(FrameLayout) 的直接子视图，
        // 其参数实际为 FrameLayout.LayoutParams；若整体替换为基类 ViewGroup.LayoutParams 会触发 ClassCastException）
        ViewGroup.LayoutParams clp = content.getLayoutParams();
        clp.width = ViewGroup.LayoutParams.MATCH_PARENT;
        clp.height = ViewGroup.LayoutParams.MATCH_PARENT;

        // 取出 start 及其后的所有兄弟视图（保持原顺序）-> 右栏
        ArrayList<View> right = new ArrayList<>();
        for (int i = content.getChildCount() - 1; i >= idx; i--) {
            View v = content.getChildAt(i);
            content.removeViewAt(i);
            right.add(0, v);
        }
        // 剩余 [0, idx) 为左栏
        ArrayList<View> left = new ArrayList<>();
        for (int i = content.getChildCount() - 1; i >= 0; i--) {
            View v = content.getChildAt(i);
            content.removeViewAt(i);
            left.add(0, v);
        }

        // 左右两列容器（横向，占满高度）
        LinearLayout twoCol = new LinearLayout(this);
        twoCol.setOrientation(LinearLayout.HORIZONTAL);
        twoCol.setLayoutParams(new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.MATCH_PARENT));

        // 左栏：独立滚动
        LinearLayout leftCol = new LinearLayout(this);
        leftCol.setOrientation(LinearLayout.VERTICAL);
        leftCol.setLayoutParams(new android.widget.FrameLayout.LayoutParams(
                android.widget.FrameLayout.LayoutParams.MATCH_PARENT, android.widget.FrameLayout.LayoutParams.WRAP_CONTENT));
        for (View v : left) leftCol.addView(v);

        android.widget.ScrollView leftScroll = new android.widget.ScrollView(this);
        leftScroll.setFillViewport(true);
        LinearLayout.LayoutParams lpL = new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.MATCH_PARENT, 1f);
        lpL.setMargins(0, 0, 4, 0);
        leftScroll.setLayoutParams(lpL);
        leftScroll.addView(leftCol);

        // 右栏：独立滚动
        LinearLayout rightCol = new LinearLayout(this);
        rightCol.setOrientation(LinearLayout.VERTICAL);
        rightCol.setLayoutParams(new android.widget.FrameLayout.LayoutParams(
                android.widget.FrameLayout.LayoutParams.MATCH_PARENT, android.widget.FrameLayout.LayoutParams.WRAP_CONTENT));
        for (View v : right) rightCol.addView(v);

        android.widget.ScrollView rightScroll = new android.widget.ScrollView(this);
        rightScroll.setFillViewport(true);
        LinearLayout.LayoutParams lpR = new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.MATCH_PARENT, 1f);
        lpR.setMargins(4, 0, 0, 0);
        rightScroll.setLayoutParams(lpR);
        rightScroll.addView(rightCol);

        twoCol.addView(leftScroll);
        twoCol.addView(rightScroll);
        content.addView(twoCol);

        // 外层 ScrollView 以 UNSPECIFIED 高度测量子级，内层 ScrollView 无法自动获得视口高度，
        // 因此布局完成后把两栏高度固定为可视区域高度，使左右两栏真正独立滚动。
        if (parent instanceof android.widget.ScrollView) {
            final android.widget.ScrollView sv = (android.widget.ScrollView) parent;
            sv.post(() -> {
                int h = sv.getHeight();
                int pad = content.getPaddingTop() + content.getPaddingBottom();
                int colH = h - pad;
                if (colH > 0) {
                    ViewGroup.LayoutParams p = twoCol.getLayoutParams();
                    p.height = colH;
                    twoCol.setLayoutParams(p);
                }
            });
        }
    }
}
