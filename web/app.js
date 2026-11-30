// 二十四节气数据
const SOLAR_TERMS = [
    '立春', '雨水', '惊蛰', '春分', '清明', '谷雨',
    '立夏', '小满', '芒种', '夏至', '小暑', '大暑',
    '立秋', '处暑', '白露', '秋分', '寒露', '霜降',
    '立冬', '小雪', '大雪', '冬至', '小寒', '大寒'
];

// 天干地支
const TIANGAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
const DIZHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];

// 60甲子
const LIUJIAZI = [
    '甲子', '乙丑', '丙寅', '丁卯', '戊辰', '己巳', '庚午', '辛未', '壬申', '癸酉',
    '甲戌', '乙亥', '丙子', '丁丑', '戊寅', '己卯', '庚辰', '辛巳', '壬午', '癸未',
    '甲申', '乙酉', '丙戌', '丁亥', '戊子', '己丑', '庚寅', '辛卯', '壬辰', '癸巳',
    '甲午', '乙未', '丙申', '丁酉', '戊戌', '己亥', '庚子', '辛丑', '壬寅', '癸卯',
    '甲辰', '乙巳', '丙午', '丁未', '戊申', '己酉', '庚戌', '辛亥', '壬子', '癸丑',
    '甲寅', '乙卯', '丙辰', '丁巳', '戊午', '己未', '庚申', '辛酉', '壬戌', '癸亥'
];

// 奇门遁甲数据
const NINE_STARS = ['天蓬', '天芮', '天冲', '天辅', '天禽', '天心', '天柱', '天任', '天英'];
const EIGHT_DOORS = ['休', '生', '伤', '杜', '景', '死', '惊', '开'];
const EIGHT_GODS = ['值符', '螣蛇', '太阴', '六合', '白虎', '玄武', '九地', '九天'];
const PALACE_NAMES = ['坎', '坤', '震', '巽', '中', '乾', '兑', '艮', '离'];
const DIRECTIONS = ['北方', '西南', '东方', '东南', '中心', '西北', '西方', '东北', '南方'];
const DIRECTION_SYMBOLS = ['↑', '↙', '→', '↘', '●', '↖', '←', '↗', '↓'];

// 阴阳遁判断
const YANG_DUN_JIEQI = ['冬至', '小寒', '大寒', '立春', '雨水', '惊蛰', '春分', '清明', '谷雨', '立夏', '小满', '芒种'];

// 节气局数
const JIEQI_JU_MAP = {
    '冬至': 1, '小寒': 2, '大寒': 3,
    '立春': 8, '雨水': 9, '惊蛰': 1,
    '春分': 3, '清明': 4, '谷雨': 5,
    '立夏': 4, '小满': 5, '芒种': 6,
    '夏至': 9, '小暑': 8, '大暑': 7,
    '立秋': 2, '处暑': 1, '白露': 9,
    '秋分': 7, '寒露': 6, '霜降': 5,
    '立冬': 6, '小雪': 5, '大雪': 4
};

// 旬首对应值符值使
const XUNSHOU_MAP = {
    '甲子': { star: '天蓬', door: '休' },
    '甲戌': { star: '天芮', door: '生' },
    '甲申': { star: '天冲', door: '伤' },
    '甲午': { star: '天辅', door: '杜' },
    '甲辰': { star: '天禽', door: '景' },
    '甲寅': { star: '天心', door: '死' }
};

// 全局状态
let currentDate = new Date();
let isCustomTime = false;
let customDate = null;
let currentJieqiData = null;
let currentQimen = null;

// 初始化
document.addEventListener('DOMContentLoaded', function() {
    initTimeDisplay();
    initMainTabs();
    initQimenExplanation();
    updateTimeDisplay();
    window.timeInterval = setInterval(updateTimeDisplay, 1000);
    viewPaiPan(new Date());
});

// 初始化主标签页
function initMainTabs() {
    const tabs = document.querySelectorAll('.main-tabs .main-tab-btn');
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            const tabId = tab.getAttribute('data-tab');
            document.querySelectorAll('.tab-content').forEach(content => {
                content.classList.remove('active');
            });
            document.getElementById(tabId).classList.add('active');
        });
    });
}

// 当前选择的日期时间
let selectedYear, selectedMonth, selectedDay, selectedHour, selectedMinute;

// 初始化时间显示
function initTimeDisplay() {
    const confirmBtn = document.getElementById('confirmTime');
    const clickableTime = document.getElementById('clickableTime');
    const timeModal = document.getElementById('timeModal');
    const closeModal = document.getElementById('closeModal');

    // 初始化选择器值
    updatePickerWithDate(new Date());
    // 生成年份选项
    generateYearOptions();
    // 生成日期选项
    generateDayOptions();

    // 点击时间显示区域打开弹窗
    clickableTime.addEventListener('click', () => {
        timeModal.classList.add('active');
        if (!isCustomTime || !customDate) {
            updatePickerWithDate(new Date());
            generateDayOptions();
        }
    });

    // 关闭弹窗
    closeModal.addEventListener('click', () => {
        timeModal.classList.remove('active');
        closeAllPickers();
    });

    // 点击遮罩关闭弹窗
    timeModal.addEventListener('click', (e) => {
        if (e.target === timeModal) {
            timeModal.classList.remove('active');
            closeAllPickers();
        }
    });

    // 点击选择器显示/隐藏选项
    document.getElementById('yearPicker').addEventListener('click', toggleYearPicker);
    document.getElementById('monthPicker').addEventListener('click', toggleMonthPicker);
    document.getElementById('dayPicker').addEventListener('click', toggleDayPicker);
    document.getElementById('hourPicker').addEventListener('click', toggleHourPicker);
    document.getElementById('minutePicker').addEventListener('click', toggleMinutePicker);

    // 月份选择
    document.querySelectorAll('#monthOptions .option-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            selectedMonth = parseInt(btn.textContent);
            document.getElementById('monthPicker').textContent = String(selectedMonth).padStart(2, '0');
            toggleMonthPicker();
            generateDayOptions();
        });
    });

    // 小时选择
    document.querySelectorAll('#hourOptions .option-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            selectedHour = parseInt(btn.textContent);
            document.getElementById('hourPicker').textContent = String(selectedHour).padStart(2, '0');
            toggleHourPicker();
        });
    });

    // 分钟选择
    document.querySelectorAll('#minuteOptions .option-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            selectedMinute = parseInt(btn.textContent);
            document.getElementById('minutePicker').textContent = String(selectedMinute).padStart(2, '0');
            toggleMinutePicker();
        });
    });

    // 快速选择
    document.getElementById('quickNow').addEventListener('click', () => {
        setToNow();
    });

    // 确定按钮 - 点击后更新排盘
    confirmBtn.addEventListener('click', () => {
        const targetDate = new Date(selectedYear, selectedMonth - 1, selectedDay, selectedHour, selectedMinute);
        isCustomTime = true;
        customDate = targetDate;
        timeModal.classList.remove('active');
        closeAllPickers();
        stopAutoUpdate();
        viewPaiPan(targetDate);
    });
}

// 停止时间自动更新
function stopAutoUpdate() {
    if (window.timeInterval) {
        clearInterval(window.timeInterval);
        window.timeInterval = null;
    }
}

// 更新选择器显示
function updatePickerWithDate(date) {
    selectedYear = date.getFullYear();
    selectedMonth = date.getMonth() + 1;
    selectedDay = date.getDate();
    selectedHour = date.getHours();
    selectedMinute = date.getMinutes();
    
    document.getElementById('yearPicker').textContent = String(selectedYear);
    document.getElementById('monthPicker').textContent = String(selectedMonth).padStart(2, '0');
    document.getElementById('dayPicker').textContent = String(selectedDay).padStart(2, '0');
    document.getElementById('hourPicker').textContent = String(selectedHour).padStart(2, '0');
    document.getElementById('minutePicker').textContent = String(selectedMinute).padStart(2, '0');
}

// 生成年份选项
function generateYearOptions() {
    const yearOptions = document.getElementById('yearOptions');
    yearOptions.innerHTML = '';
    const currentYear = new Date().getFullYear();
    for (let year = currentYear - 50; year <= currentYear + 50; year++) {
        const btn = document.createElement('button');
        btn.className = 'option-btn';
        btn.textContent = String(year);
        btn.addEventListener('click', () => {
            selectedYear = year;
            document.getElementById('yearPicker').textContent = String(year);
            toggleYearPicker();
            generateDayOptions();
        });
        yearOptions.appendChild(btn);
    }
}

// 生成日期选项
function generateDayOptions() {
    const dayOptions = document.getElementById('dayOptions');
    dayOptions.innerHTML = '';
    const daysInMonth = new Date(selectedYear, selectedMonth, 0).getDate();
    for (let day = 1; day <= daysInMonth; day++) {
        const btn = document.createElement('button');
        btn.className = 'option-btn';
        btn.textContent = String(day).padStart(2, '0');
        btn.addEventListener('click', () => {
            selectedDay = day;
            document.getElementById('dayPicker').textContent = String(day).padStart(2, '0');
            toggleDayPicker();
        });
        dayOptions.appendChild(btn);
    }
}

// 切换年份选择器
function toggleYearPicker() {
    togglePicker('yearOptions');
}

// 切换月份选择器
function toggleMonthPicker() {
    togglePicker('monthOptions');
}

// 切换日期选择器
function toggleDayPicker() {
    togglePicker('dayOptions');
}

// 切换小时选择器
function toggleHourPicker() {
    togglePicker('hourOptions');
}

// 切换分钟选择器
function toggleMinutePicker() {
    togglePicker('minuteOptions');
}

// 切换选择器显示/隐藏
function togglePicker(optionsId) {
    const options = document.getElementById(optionsId);
    // 关闭其他选择器
    document.querySelectorAll('.click-picker-options').forEach(opt => {
        if (opt.id !== optionsId) {
            opt.classList.remove('active');
        }
    });
    // 切换当前选择器
    options.classList.toggle('active');
}

// 关闭所有选择器
function closeAllPickers() {
    document.querySelectorAll('.click-picker-options').forEach(opt => {
        opt.classList.remove('active');
    });
}

// 设置为现在
function setToNow() {
    updatePickerWithDate(new Date());
    generateDayOptions();
}

// 设置为今天（保持时间不变）
function setToToday() {
    const now = new Date();
    selectedYear = now.getFullYear();
    selectedMonth = now.getMonth() + 1;
    selectedDay = now.getDate();
    document.getElementById('yearPicker').textContent = String(selectedYear);
    document.getElementById('monthPicker').textContent = String(selectedMonth).padStart(2, '0');
    document.getElementById('dayPicker').textContent = String(selectedDay).padStart(2, '0');
    generateDayOptions();
}

// 设置为明天（保持时间不变）
function setToTomorrow() {
    const now = new Date();
    now.setDate(now.getDate() + 1);
    selectedYear = now.getFullYear();
    selectedMonth = now.getMonth() + 1;
    selectedDay = now.getDate();
    document.getElementById('yearPicker').textContent = String(selectedYear);
    document.getElementById('monthPicker').textContent = String(selectedMonth).padStart(2, '0');
    document.getElementById('dayPicker').textContent = String(selectedDay).padStart(2, '0');
    generateDayOptions();
}

// 更新时间显示
function updateTimeDisplay() {
    const now = new Date();
    const hours = now.getHours();
    const minutes = now.getMinutes();

    document.getElementById('hour1').textContent = Math.floor(hours / 10);
    document.getElementById('hour2').textContent = hours % 10;
    document.getElementById('minute1').textContent = Math.floor(minutes / 10);
    document.getElementById('minute2').textContent = minutes % 10;

    const displayDate = isCustomTime ? customDate : now;
    const weekDays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
    const dateStr = displayDate.getFullYear() + '年' + (displayDate.getMonth() + 1) + '月' + displayDate.getDate() + '日 ' + weekDays[displayDate.getDay()];
    document.getElementById('dateDisplay').textContent = dateStr;
}

// 获取节气日期
function getJieqiDate(year, jieqiIndex) {
    // 寿星公式20世纪节气常数;立秋常数原误为28.35,实际为8.35
    const year20 = [4.6295, 19.4599, 6.3826, 21.4155, 5.59, 20.88, 6.318, 21.86, 6.5, 22.2, 7.28, 23.65, 8.35, 23.95, 8.44, 23.822, 9.098, 24.218, 8.218, 23.08, 7.9, 22.6, 6.11, 20.84];
    const year21 = [3.87, 18.73, 5.63, 20.646, 4.81, 20.1, 5.52, 21.04, 5.678, 21.37, 7.108, 22.83, 7.5, 23.13, 7.646, 23.042, 8.318, 23.438, 7.438, 22.36, 7.18, 21.94, 5.4055, 20.12];
    const months = [2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 1, 1];

    let calcYear = year;
    if (jieqiIndex > 21) {
        calcYear = year + 1;
    }

    const ydNum = calcYear % 100;
    const solarTerms = calcYear >= 2000 ? year21 : year20;

    let day = Math.floor(ydNum * 0.2422 + solarTerms[jieqiIndex]) - Math.floor((ydNum - 1) / 4);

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

    return { year: calcYear, month, day };
}

// 将(year, month, day, hour)转换为时间戳,用于节气日期比较
function toJieqiMillis(year, month, day, hour) {
    return new Date(year, month - 1, day, hour, 0, 0, 0).getTime();
}

// 根据日历日期上下文,获取小寒、大寒在日历年中的具体日期。
// 小寒、大寒在1月:若当前在立春之前(1月、2月初),取当年1月日期;否则取下一年1月日期。
function getJieqiDateByContext(year, month, day, jieqiIndex) {
    if (jieqiIndex === 22 || jieqiIndex === 23) {
        const lichun = getJieqiDate(year, 0);
        const beforeLichun = (month < lichun.month) || (month === lichun.month && day < lichun.day);
        if (beforeLichun) {
            return getJieqiDate(year - 1, jieqiIndex);
        } else {
            return getJieqiDate(year, jieqiIndex);
        }
    }
    return getJieqiDate(year, jieqiIndex);
}

// 获取当前节气
// 注意:小寒、大寒在每年1月,跨日历年。getJieqiDate(year, 22/23) 返回 year+1 年1月的日期,
// 因此当年1月的小寒、大寒需用 getJieqiDate(year-1, 22/23) 获取。
// 旧实现“早于立春直接返回大寒”忽略了1月初的小寒期,且 i=23 循环用当年立春作为下一节气,
// 导致1月初到立春前这段日期返回的节气错误。
function getCurrentJieqi(date) {
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const hour = date.getHours();

    const now = toJieqiMillis(year, month, day, hour);

    // 当年1月的小寒、大寒:用 getJieqiDate(year-1, 22/23) 获取
    const xiaohan = getJieqiDate(year - 1, 22);
    const dahan = getJieqiDate(year - 1, 23);
    const lichun = getJieqiDate(year, 0);

    // 在小寒之前,实际属于上一年的冬至期
    if (now < toJieqiMillis(xiaohan.year, xiaohan.month, xiaohan.day, 12)) {
        return '冬至';
    }
    // 小寒 <= now < 大寒
    if (now < toJieqiMillis(dahan.year, dahan.month, dahan.day, 12)) {
        return '小寒';
    }
    // 大寒 <= now < 立春
    if (now < toJieqiMillis(lichun.year, lichun.month, lichun.day, 12)) {
        return '大寒';
    }

    // 立春及以后:从立春(i=0)到冬至(i=21)循环
    for (let i = 0; i <= 21; i++) {
        const jieqiDate = getJieqiDate(year, i);
        const nextJieqiDate = (i < 21) ? getJieqiDate(year, i + 1) : getJieqiDate(year, 22);
        const jieqiTime = toJieqiMillis(jieqiDate.year, jieqiDate.month, jieqiDate.day, 12);
        const nextJieqiTime = toJieqiMillis(nextJieqiDate.year, nextJieqiDate.month, nextJieqiDate.day, 12);
        if (now >= jieqiTime && now < nextJieqiTime) {
            return SOLAR_TERMS[i];
        }
    }
    return '冬至';
}

// 计算年柱
function calculateYearPillar(year, month, day) {
    const lichunDate = getJieqiDate(year, 0);
    let calcYear = year;
    if (month < lichunDate.month || (month === lichunDate.month && day < lichunDate.day)) {
        calcYear = year - 1;
    }

    const baseYear = 1900;
    const baseIndex = 36;
    const yearDiff = calcYear - baseYear;
    const yearIndex = (baseIndex + yearDiff) % 60;
    return LIUJIAZI[yearIndex];
}

// 计算月柱
function calculateMonthPillar(year, month, day, yearGan) {
    const monthZhiMap = { 1: '寅', 2: '卯', 3: '辰', 4: '巳', 5: '午', 6: '未', 7: '申', 8: '酉', 9: '戌', 10: '亥', 11: '子', 12: '丑' };
    const wuhudun = { '甲': '丙', '己': '丙', '乙': '戊', '庚': '戊', '丙': '庚', '辛': '庚', '丁': '壬', '壬': '壬', '戊': '甲', '癸': '甲' };
    const monthZhiList = ['寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥', '子', '丑'];

    let monthZhi = monthZhiMap[month];
    if (month === 2) {
        const lichun = getJieqiDate(year, 0);
        monthZhi = day >= lichun.day ? '寅' : '丑';
    }

    const yinMonthGan = wuhudun[yearGan] || '丙';
    const yinGanIndex = TIANGAN.indexOf(yinMonthGan);
    const monthZhiIndex = monthZhiList.indexOf(monthZhi);
    const monthGanIndex = (yinGanIndex + monthZhiIndex) % 10;
    return TIANGAN[monthGanIndex] + monthZhi;
}

// 计算日柱
function calculateDayPillar(year, month, day) {
    const baseDate = new Date(1900, 0, 1);
    const targetDate = new Date(year, month - 1, day);
    const daysDiff = Math.floor((targetDate - baseDate) / (1000 * 60 * 60 * 24));
    const baseIndex = 10;
    const ganzhiIndex = (baseIndex + daysDiff) % 60;
    return LIUJIAZI[(ganzhiIndex + 60) % 60];
}

// 计算时柱
function calculateTimePillar(hour, minute, dayGan) {
    let hourZhi = '子';
    let hourZhiIndex = 0;

    if (hour >= 23 || hour < 1) {
        hourZhi = '子';
        hourZhiIndex = 0;
    } else if (hour >= 1 && hour < 3) {
        hourZhi = '丑';
        hourZhiIndex = 1;
    } else if (hour >= 3 && hour < 5) {
        hourZhi = '寅';
        hourZhiIndex = 2;
    } else if (hour >= 5 && hour < 7) {
        hourZhi = '卯';
        hourZhiIndex = 3;
    } else if (hour >= 7 && hour < 9) {
        hourZhi = '辰';
        hourZhiIndex = 4;
    } else if (hour >= 9 && hour < 11) {
        hourZhi = '巳';
        hourZhiIndex = 5;
    } else if (hour >= 11 && hour < 13) {
        hourZhi = '午';
        hourZhiIndex = 6;
    } else if (hour >= 13 && hour < 15) {
        hourZhi = '未';
        hourZhiIndex = 7;
    } else if (hour >= 15 && hour < 17) {
        hourZhi = '申';
        hourZhiIndex = 8;
    } else if (hour >= 17 && hour < 19) {
        hourZhi = '酉';
        hourZhiIndex = 9;
    } else if (hour >= 19 && hour < 21) {
        hourZhi = '戌';
        hourZhiIndex = 10;
    } else {
        hourZhi = '亥';
        hourZhiIndex = 11;
    }

    const wushudun = { '甲': '甲', '己': '甲', '乙': '丙', '庚': '丙', '丙': '戊', '辛': '戊', '丁': '庚', '壬': '庚', '戊': '壬', '癸': '壬' };
    const startGan = wushudun[dayGan] || '甲';
    const startGanIndex = TIANGAN.indexOf(startGan);
    const hourGanIndex = (startGanIndex + hourZhiIndex) % 10;
    return TIANGAN[hourGanIndex] + hourZhi;
}

function getDaysInMonth(year, month) {
    const daysInMonth = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    let days = daysInMonth[month - 1];
    if (month === 2 && ((year % 4 === 0 && year % 100 !== 0) || year % 400 === 0)) {
        days = 29;
    }
    return days;
}

// 计算四柱
function calculateSiZhu(date) {
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const hour = date.getHours();
    const minute = date.getMinutes();

    const yearPillar = calculateYearPillar(year, month, day);
    const monthPillar = calculateMonthPillar(year, month, day, yearPillar[0]);
    
    let calcYear = year;
    let calcMonth = month;
    let calcDay = day;
    if (hour >= 23) {
        calcDay++;
        if (calcDay > getDaysInMonth(calcYear, calcMonth)) {
            calcDay = 1;
            calcMonth++;
            if (calcMonth > 12) {
                calcMonth = 1;
                calcYear++;
            }
        }
    }
    const dayPillar = calculateDayPillar(calcYear, calcMonth, calcDay);
    const timePillar = calculateTimePillar(hour, minute, dayPillar[0]);

    return {
        yearPillar,
        monthPillar,
        dayPillar,
        timePillar,
        jieqi: getCurrentJieqi(date)
    };
}

// 查看排盘（统一计算引擎见 qimen.js 的 window.QiMenCalc）
function viewPaiPan(date) {
    currentQimen = QiMenCalc.calculate(date);
    currentJieqiData = currentQimen;
    updateQiMen(date);
}

// 获取时辰名称
function getShiChen(hour, minute) {
    const shichen = ['子时', '丑时', '寅时', '卯时', '辰时', '巳时', '午时', '未时', '申时', '酉时', '戌时', '亥时'];
    let index;
    if (hour >= 23 || hour < 1) index = 0;
    else if (hour >= 1 && hour < 3) index = 1;
    else if (hour >= 3 && hour < 5) index = 2;
    else if (hour >= 5 && hour < 7) index = 3;
    else if (hour >= 7 && hour < 9) index = 4;
    else if (hour >= 9 && hour < 11) index = 5;
    else if (hour >= 11 && hour < 13) index = 6;
    else if (hour >= 13 && hour < 15) index = 7;
    else if (hour >= 15 && hour < 17) index = 8;
    else if (hour >= 17 && hour < 19) index = 9;
    else if (hour >= 19 && hour < 21) index = 10;
    else index = 11;
    return shichen[index];
}

// 更新奇门遁甲（数据来自 qimen.js 的 QiMenCalc.calculate）
function updateQiMen(date) {
    if (!currentQimen) return;

    // 显示排盘时间
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const shiChen = getShiChen(date.getHours(), date.getMinutes());

    document.getElementById('paiPanDate').textContent = `${year}-${month}-${day}`;
    document.getElementById('paiPanTimeDisplay').textContent = `${hours}:${minutes}`;
    document.getElementById('paiPanShiChen').textContent = shiChen;
    document.getElementById('paiPanTime').textContent = `${year}-${month}-${day} ${hours}:${minutes} ${shiChen}`;

    const q = currentQimen;
    const jieqi = q.jieqi;
    const isYangDun = q.isYangDun;
    const ju = q.ju;

    document.getElementById('qimenJieqi').textContent = jieqi;
    document.getElementById('qimenDun').textContent = isYangDun ? '阳遁' : '阴遁';
    document.getElementById('qimenJu').textContent = ju + '局';

    document.getElementById('xunshou').textContent = q.xunShou;
    document.getElementById('zhifu').textContent = q.zhiFuStar;
    document.getElementById('zhishi').textContent = q.zhiShiDoor + '门';

    const sizhuEl = document.getElementById('sizhu');
    const sizhuPillars = [
        { label: '年', value: q.yearPillar },
        { label: '月', value: q.monthPillar },
        { label: '日', value: q.dayPillar },
        { label: '时', value: q.timePillar }
    ];
    sizhuEl.innerHTML = sizhuPillars.map(p =>
        `<div class="sizhu-pillar"><span class="sizhu-pillar-label">${p.label}</span><strong>${p.value}</strong></div>`
    ).join('');

    // 计算空亡
    const kongwang = getKongWang(q.dayPillar);
    document.getElementById('kongwang').textContent = kongwang;

    // 计算马星
    const maxing = getMaXing(q.dayPillar);
    document.getElementById('maxing').textContent = maxing;

    // 获取日干和时干
    const dayPillar = q.dayPillar;
    const riGan = dayPillar[0];
    const riZhi = dayPillar[1];
    document.getElementById('riGan').textContent = riGan + riZhi;

    const timePillar = q.timePillar;
    const shiGan = timePillar[0];
    document.getElementById('shiGan').textContent = shiGan + timePillar[1];

    const palaceData = q.palaceData;

    // 获取落宫信息
    const gongwei = ['坎一宫', '坤二宫', '震三宫', '巽四宫', '中五宫', '乾六宫', '兑七宫', '艮八宫', '离九宫'];
    let zhifuPalace = '';
    let zhishiPalace = '';
    let riGanPalace = '';
    let shiGanPalace = '';

    palaceData.forEach((data, index) => {
        if (data.star === q.zhiFuStar) {
            zhifuPalace = gongwei[index];
        }
        if (data.door === q.zhiShiDoor) {
            zhishiPalace = gongwei[index];
        }
        if (data.tianGan === riGan) {
            riGanPalace = gongwei[index];
        }
        if (data.tianGan === shiGan) {
            shiGanPalace = gongwei[index];
        }
    });

    document.getElementById('zhifuPalace').textContent = zhifuPalace;
    document.getElementById('zhishiPalace').textContent = zhishiPalace;
    document.getElementById('riGanPalace').textContent = riGanPalace;
    document.getElementById('shiGanPalace').textContent = shiGanPalace;

    renderNinePalace(palaceData);
}

// 获取空亡
function getKongWang(dayPillar) {
    const xunshouList = ['甲子', '甲戌', '甲申', '甲午', '甲辰', '甲寅'];
    const kongwangMap = {
        '甲子': '戌亥',
        '甲戌': '申酉',
        '甲申': '午未',
        '甲午': '辰巳',
        '甲辰': '寅卯',
        '甲寅': '子丑'
    };
    
    const dayGan = dayPillar[0];
    const dayZhi = dayPillar[1];
    const shiGanzhi = dayGan + dayZhi;
    let shiIndex = LIUJIAZI.indexOf(shiGanzhi);
    if (shiIndex === -1) shiIndex = 0;
    const xunIndex = Math.floor(shiIndex / 10);
    const xunshou = xunshouList[xunIndex] || '甲子';
    
    return kongwangMap[xunshou] || '--';
}

// 获取马星
function getMaXing(dayPillar) {
    const maXingMap = {
        '申': '寅', '子': '午', '辰': '申',
        '寅': '午', '午': '申', '戌': '子',
        '巳': '亥', '酉': '巳', '丑': '酉',
        '亥': '巳', '卯': '酉', '未': '亥'
    };
    const dayZhi = dayPillar[1];
    return maXingMap[dayZhi] || '--';
}

// 获取旬首
function getXunShou(timeGan, timeZhi) {
    const shiGanzhi = timeGan + timeZhi;
    let shiIndex = LIUJIAZI.indexOf(shiGanzhi);
    if (shiIndex === -1) shiIndex = 0;

    const xunshouList = ['甲子', '甲戌', '甲申', '甲午', '甲辰', '甲寅'];
    const xunIndex = Math.floor(shiIndex / 10);
    return xunshouList[xunIndex] || '甲子';
}

// 计算奇门遁甲排盘
function calculateQiMenPanel(yearPillar, monthPillar, dayPillar, timePillar, jieqi) {
    const isYangDun = YANG_DUN_JIEQI.includes(jieqi);
    const ju = JIEQI_JU_MAP[jieqi] || 1;

    const timeGan = timePillar[0];
    const timeZhi = timePillar[1];

    const xunshou = getXunShou(timeGan, timeZhi);
    const xunshouInfo = XUNSHOU_MAP[xunshou];

    const zhiFuStar = xunshouInfo.star;
    const zhiShiDoor = xunshouInfo.door;

    const diPanTianGan = ['戊', '己', '庚', '辛', '壬', '癸', '丁', '丙', '乙'];

    const shiGanPosition = diPanTianGan.indexOf(timeGan);
    const zhiFuPalace = shiGanPosition !== -1 ? shiGanPosition : 0;

    const xunshouPalaceMap = { '甲子': 0, '甲戌': 1, '甲申': 2, '甲午': 3, '甲辰': 4, '甲寅': 5 };
    const xunshouPalace = xunshouPalaceMap[xunshou] || 0;

    const zhiIndex = DIZHI.indexOf(timeZhi);
    let zhiShiPalace = isYangDun ? (xunshouPalace + zhiIndex) % 9 : (xunshouPalace - zhiIndex + 9) % 9;

    const nineStars = arrangeNineStars(zhiFuStar, zhiFuPalace, isYangDun);
    const eightDoors = arrangeEightDoors(zhiShiDoor, zhiShiPalace, isYangDun);
    const tianPanTianGan = arrangeTianPanTianGan(diPanTianGan, timeGan, zhiFuPalace, isYangDun);
    const eightGods = arrangeEightGods(zhiFuPalace, isYangDun);

    const dayGan = dayPillar[0];
    const wangCui = calculateWangCui(dayGan);

    const palaceData = [];
    for (let i = 0; i < 9; i++) {
        const star = nineStars[i];
        const door = eightDoors[i];
        const god = eightGods[i];
        const tianGan = tianPanTianGan[i];
        const diGan = diPanTianGan[i];
        const luck = getLuckSymbol(star, door);

        palaceData.push({
            palaceName: PALACE_NAMES[i],
            direction: DIRECTIONS[i],
            directionSymbol: DIRECTION_SYMBOLS[i],
            god,
            star,
            door,
            tianGan,
            diGan,
            luck,
            wangCui: wangCui[i],
            palaceIndex: i
        });
    }

    return palaceData;
}

// 排九星
function arrangeNineStars(zhiFuStar, zhiFuPalace, isYangDun) {
    const result = new Array(9);
    const starIndex = NINE_STARS.indexOf(zhiFuStar);

    if (isYangDun) {
        for (let i = 0; i < 9; i++) {
            const pos = (zhiFuPalace + i) % 9;
            result[pos] = NINE_STARS[(starIndex + i) % 9];
        }
    } else {
        for (let i = 0; i < 9; i++) {
            const pos = (zhiFuPalace - i + 9) % 9;
            result[pos] = NINE_STARS[(starIndex + i) % 9];
        }
    }

    return result;
}

// 排八门
function arrangeEightDoors(zhiShiDoor, zhiShiPalace, isYangDun) {
    const result = new Array(9);
    const doorIndex = EIGHT_DOORS.indexOf(zhiShiDoor);
    let currentDoorIndex = doorIndex;

    for (let i = 0; i < 9; i++) {
        const pos = isYangDun ? (zhiShiPalace + i) % 9 : (zhiShiPalace - i + 9) % 9;

        if (pos === 4) {
            result[pos] = '';
        } else {
            result[pos] = EIGHT_DOORS[currentDoorIndex % 8];
            currentDoorIndex++;
        }
    }

    return result;
}

// 排天盘天干
function arrangeTianPanTianGan(diPan, timeGan, zhiFuPalace, isYangDun) {
    const result = new Array(9);
    const tianGanOrder = ['戊', '己', '庚', '辛', '壬', '癸', '丁', '丙', '乙'];
    const shiGanIndex = tianGanOrder.indexOf(timeGan);

    if (isYangDun) {
        for (let i = 0; i < 9; i++) {
            const pos = (zhiFuPalace + i) % 9;
            result[pos] = tianGanOrder[(shiGanIndex + i) % 9];
        }
    } else {
        for (let i = 0; i < 9; i++) {
            const pos = (zhiFuPalace - i + 9) % 9;
            result[pos] = tianGanOrder[(shiGanIndex + i) % 9];
        }
    }

    return result;
}

// 排八神
function arrangeEightGods(zhiFuPalace, isYangDun) {
    const result = new Array(9);
    let currentGodIndex = 0;
    let pos = zhiFuPalace;

    if (isYangDun) {
        while (currentGodIndex < 8) {
            if (pos !== 4) {
                result[pos] = EIGHT_GODS[currentGodIndex];
                currentGodIndex++;
            }
            pos = (pos + 1) % 9;
        }
    } else {
        while (currentGodIndex < 8) {
            if (pos !== 4) {
                result[pos] = EIGHT_GODS[currentGodIndex];
                currentGodIndex++;
            }
            pos = (pos - 1 + 9) % 9;
        }
    }

    result[4] = '';
    return result;
}

// 计算旺衰
function calculateWangCui(dayGan) {
    const palaceWuxing = ['水', '土', '木', '木', '土', '金', '金', '土', '火'];
    const ganWuxing = {
        '甲': '木', '乙': '木',
        '丙': '火', '丁': '火',
        '戊': '土', '己': '土',
        '庚': '金', '辛': '金',
        '壬': '水', '癸': '水'
    };

    const riGanWuxing = ganWuxing[dayGan] || '土';
    const wangCui = [];

    for (let i = 0; i < 9; i++) {
        const gongWuxing = palaceWuxing[i];

        if (riGanWuxing === gongWuxing) {
            wangCui.push('旺');
        } else if (isSheng(gongWuxing, riGanWuxing)) {
            wangCui.push('相');
        } else if (isSheng(riGanWuxing, gongWuxing)) {
            wangCui.push('休');
        } else if (isKe(gongWuxing, riGanWuxing)) {
            wangCui.push('囚');
        } else if (isKe(riGanWuxing, gongWuxing)) {
            wangCui.push('死');
        } else {
            wangCui.push('平');
        }
    }

    return wangCui;
}

// 五行相生
function isSheng(a, b) {
    const shengMap = {
        '木': '火',
        '火': '土',
        '土': '金',
        '金': '水',
        '水': '木'
    };
    return shengMap[a] === b;
}

// 五行相克
function isKe(a, b) {
    const keMap = {
        '木': '土',
        '土': '火',
        '火': '金',
        '金': '木',
        '水': '火'
    };
    return keMap[a] === b;
}

// 获取吉凶符号
function getLuckSymbol(star, door) {
    const luckyStars = ['天辅', '天心', '天禽', '天任'];
    const luckyDoors = ['开', '休', '生'];
    const isLuckyStar = luckyStars.includes(star);
    const isLuckyDoor = luckyDoors.includes(door);

    if (isLuckyStar && isLuckyDoor) return '吉';
    if (isLuckyStar || isLuckyDoor) return '平';
    return '凶';
}

// 渲染九宫格
function renderNinePalace(palaceData) {
    const container = document.getElementById('ninePalace');
    container.innerHTML = '';

    // 洛书九宫排布，与 App NinePalacePanel.PALACE_POSITIONS 一致（上北下南、左西右东）：
    // 第一行 乾(西北5) 坎(北0) 艮(东北7) / 第二行 兑(西6) 中(4) 震(东2) / 第三行 坤(西南1) 离(南8) 巽(东南3)
    const displayOrder = [5, 0, 7, 6, 4, 2, 1, 8, 3];

    displayOrder.forEach((index) => {
        const data = palaceData[index];
        const div = document.createElement('div');
        let classes = ['palace'];
        if (index === 4) classes.push('center');
        if (data.luck === '大吉' || data.luck === '吉' || data.luck === '平吉') classes.push('lucky');
        if (data.luck === '大凶' || data.luck === '凶') classes.push('unlucky');

        div.className = classes.join(' ');
        div.setAttribute('data-gua', data.gua || '');
        div.innerHTML = `
            <div class="palace-header">
                <span class="palace-name">${data.palaceName}</span>
                <span class="palace-number">${getPalaceNumber(index)}</span>
                <span class="palace-direction">${data.directionSymbol} ${data.direction}</span>
            </div>
            <div class="palace-body">
                <div class="palace-god-row">${data.god || ''}</div>
                <div class="palace-star-row">${data.star}</div>
                <div class="palace-door-row">${data.door || '—'}门</div>
                <div class="palace-gan-row">
                    <span class="tian-gan">${data.tianGan}</span>
                    <span class="gan-divider">/</span>
                    <span class="di-gan">${data.diGan}</span>
                </div>
                <div class="palace-footer">
                    <span class="palace-wangcui">${data.wangCui}</span>
                    <span class="palace-luck ${data.luck.toLowerCase()}">${data.luck}</span>
                </div>
            </div>
        `;
        container.appendChild(div);
    });

    document.getElementById('copyPaiPan').onclick = () => copyPaiPan(palaceData);

    // 更新当前排盘解析
    renderAnalysisGrid(palaceData);
}

// 获取宫位编号
function getPalaceNumber(index) {
    const numbers = ['一', '二', '三', '四', '五', '六', '七', '八', '九'];
    return numbers[index];
}

// 复制排盘信息
function copyPaiPan(palaceData) {
    const displayDate = isCustomTime ? customDate : new Date();
    const q = currentQimen;
    const jieqi = q.jieqi;
    const isYangDun = q.isYangDun;
    const ju = q.ju;

    let text = '[' + '奇门遁甲排盘' + ']\n';
    text += '━━━━━━━━━━━━━━━\n';
    text += '时间：' + displayDate.getFullYear() + '年' + (displayDate.getMonth() + 1) + '月' + displayDate.getDate() + '日 ' + displayDate.getHours() + ':' + String(displayDate.getMinutes()).padStart(2, '0') + '\n';
    text += '四柱：' + q.yearPillar + ' ' + q.monthPillar + ' ' + q.dayPillar + ' ' + q.timePillar + '\n';
    text += '节气：' + jieqi + ' ' + (isYangDun ? '阳遁' : '阴遁') + ju + '局\n';
    text += '旬首：' + q.xunShou + ' 值符：' + q.zhiFuStar + ' 值使：' + q.zhiShiDoor + '门\n\n';
    text += '[' + '九宫排盘' + ']\n';
    text += '─────────────\n';

    const gongwei = ['坎一宫', '坤二宫', '震三宫', '巽四宫', '中五宫', '乾六宫', '兑七宫', '艮八宫', '离九宫'];
    const directions = ['北', '西南', '东', '东南', '中', '西北', '西', '东北', '南'];

    for (let i = 0; i < 9; i++) {
        const data = palaceData[i];
        text += gongwei[i] + '(' + directions[i] + ')';
        if (data.god) text += ' ' + data.god;
        text += ' ' + data.star;
        if (data.door) text += ' ' + data.door;
        text += ' ' + data.tianGan + '/' + data.diGan;
        text += ' ' + data.luck + ' ' + data.wangCui + '\n';
    }

    navigator.clipboard.writeText(text).then(() => {
        alert('排盘信息已复制到剪贴板！');
    }).catch(() => {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        alert('排盘信息已复制到剪贴板！');
    });
}

// 九星详解（与 Android FullNinePalaceActivity 共用一张表：上吉/次吉/小凶/大凶）
const NINE_STARS_INFO = {
    '天蓬': { category: '大凶', desc: '又名贪狼星，属水。主讼争、险陷、损耗。', action: '不单独行动，不带贵重物品。' },
    '天芮': { category: '大凶', desc: '又名巨门星，属土。主疾病、拖延、牵绊。', action: '宜就医问诊，忌此时谈合作。' },
    '天冲': { category: '次吉', desc: '又名禄存星，属木。主发起、竞争、快去快回。', action: '宜推进、投标、短途往返。' },
    '天辅': { category: '上吉', desc: '又名文曲星，属木。主文教、贵人、修身。', action: '宜学习、面试、见师长。' },
    '天禽': { category: '上吉', desc: '又名廉贞星，属土。主居中调和，四时皆通。', action: '宜调解、定盘、稳守。' },
    '天心': { category: '上吉', desc: '又名武曲星，属金。主机谋、决策、医药。', action: '宜做方案、下判断、求医。' },
    '天柱': { category: '小凶', desc: '又名破军星，属金。主口舌、阻滞、破败。', action: '少表态，先听后说。' },
    '天任': { category: '次吉', desc: '又名左辅星，属土。主稳重、积累、田宅。', action: '宜长线、置办、谈条件。' },
    '天英': { category: '小凶', desc: '又名右弼星，属火。主虚名、宴饮、火光。', action: '少赴宴，防口舌与用火。' }
};

// 八门详解
const EIGHT_DOORS_INFO = {
    '休': { category: '吉门', desc: '主休养、安宁、和缓。', action: '休整、复盘、见熟人。' },
    '生': { category: '吉门', desc: '主生长、财源、经营。', action: '谈钱、下单、置办。' },
    '伤': { category: '凶门', desc: '主损伤、争斗、变动。', action: '谈判让一步，别起冲突。' },
    '杜': { category: '平门', desc: '主闭塞、隐藏、守密。', action: '保密、内部整理、研发。' },
    '景': { category: '平门', desc: '主文书、消息、声名。', action: '投稿、汇报、对外发声。' },
    '死': { category: '凶门', desc: '主停滞、收敛、结束。', action: '收尾、清理，不启新事。' },
    '惊': { category: '凶门', desc: '主惊恐、口舌、官非。', action: '少签约、少表态。' },
    '开': { category: '吉门', desc: '主开通、通达、公开。', action: '见人、递材料、谈条件。' }
};

// 八神详解
const EIGHT_GODS_INFO = {
    '值符': { category: '吉神', desc: '诸神之首，压制凶煞。', action: '宜借势办正事。' },
    '螣蛇': { category: '凶神', desc: '虚惊、缠绕、反复。', action: '别在反复不定的事上加码。' },
    '太阴': { category: '吉神', desc: '暗助、静守、隐秘。', action: '宜私下推进、少张扬。' },
    '六合': { category: '吉神', desc: '和合、交易、撮合。', action: '宜谈合作、做撮合。' },
    '白虎': { category: '凶神', desc: '刚暴、血光、冲突。', action: '避正面冲突、不动手。' },
    '玄武': { category: '凶神', desc: '盗失、蒙蔽、暧昧。', action: '看紧财物与合同细节。' },
    '九地': { category: '平神', desc: '静藏、稳固、守成。', action: '宜守、宜蓄。' },
    '九天': { category: '吉神', desc: '高远、升腾、扬名。', action: '宜对外发声、远行。' }
};

// 九宫详解
const PALACES_INFO = {
    '坎': { direction: '北方', element: '水', desc: '中男、水患、险陷。宜谋划，往北办事。' },
    '坤': { direction: '西南', element: '土', desc: '老母、包容、厚德。宜静守，往西南办事。' },
    '震': { direction: '东方', element: '木', desc: '长男、震动、奋起。宜行动，往东办事。' },
    '巽': { direction: '东南', element: '木', desc: '长女、柔顺、进退。宜进退周旋，往东南办事。' },
    '中': { direction: '中央', element: '土', desc: '太极、中和、稳定。宜调和居中，不排门神。' },
    '乾': { direction: '西北', element: '金', desc: '老父、刚健、尊贵。宜决断，往西北办事。' },
    '兑': { direction: '西方', element: '金', desc: '少女、喜悦、口舌。宜言词交涉，往西办事。' },
    '艮': { direction: '东北', element: '土', desc: '少男、静止、阻挡。宜守静，往东北办事。' },
    '离': { direction: '南方', element: '火', desc: '中女、光明、文采。宜文明之事，往南办事。' }
};

// 初始化奇门遁甲详解
function initQimenExplanation() {
    // 基础概念子标签页切换
    const subTabs = document.querySelectorAll('.exp-tab-btn');
    subTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            subTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            const tabId = tab.getAttribute('data-exp-tab');
            document.querySelectorAll('.exp-content').forEach(content => {
                content.classList.remove('active');
            });
            document.getElementById('exp-' + tabId).classList.add('active');
        });
    });

    renderStarsGrid();
    renderDoorsGrid();
    renderGodsGrid();
    renderPalacesGrid();
}

// 渲染九星详解
function renderStarsGrid() {
    const grid = document.getElementById('starsGrid');
    grid.innerHTML = '';
    NINE_STARS.forEach(star => {
        const info = NINE_STARS_INFO[star];
        const div = document.createElement('div');
        div.className = 'exp-item';
        div.innerHTML = `
            <div class="exp-item-title">${star}</div>
            <div class="exp-item-category">${info.category}</div>
            <div class="exp-item-desc">${info.desc}</div>
            <div class="exp-item-act">用法：${info.action}</div>
        `;
        grid.appendChild(div);
    });
}

// 渲染八门详解
function renderDoorsGrid() {
    const grid = document.getElementById('doorsGrid');
    grid.innerHTML = '';
    EIGHT_DOORS.forEach(door => {
        const info = EIGHT_DOORS_INFO[door];
        const div = document.createElement('div');
        div.className = 'exp-item';
        div.innerHTML = `
            <div class="exp-item-title">${door}门</div>
            <div class="exp-item-category">${info.category}</div>
            <div class="exp-item-desc">${info.desc}</div>
            <div class="exp-item-act">用法：${info.action}</div>
        `;
        grid.appendChild(div);
    });
}

// 渲染八神详解
function renderGodsGrid() {
    const grid = document.getElementById('godsGrid');
    grid.innerHTML = '';
    const uniqueGods = ['值符', '螣蛇', '太阴', '六合', '白虎', '玄武', '九地', '九天'];
    uniqueGods.forEach(god => {
        const info = EIGHT_GODS_INFO[god];
        const div = document.createElement('div');
        div.className = 'exp-item';
        div.innerHTML = `
            <div class="exp-item-title">${god}</div>
            <div class="exp-item-category">${info.category}</div>
            <div class="exp-item-desc">${info.desc}</div>
            <div class="exp-item-act">用法：${info.action}</div>
        `;
        grid.appendChild(div);
    });
}

// 渲染九宫详解
function renderPalacesGrid() {
    const grid = document.getElementById('palacesGrid');
    grid.innerHTML = '';
    PALACE_NAMES.forEach(palace => {
        const info = PALACES_INFO[palace];
        const div = document.createElement('div');
        div.className = 'exp-item';
        div.innerHTML = `
            <div class="exp-item-title">${palace}宫</div>
            <div class="exp-item-category">${info.direction} · ${info.element}</div>
            <div class="exp-item-desc">${info.desc}</div>
        `;
        grid.appendChild(div);
    });
}
