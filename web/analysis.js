/* ============================================================================
 * 解析区渲染 —— 结论先行 / 依据分层 / 分域建议 / 细节折叠
 *
 * 口径说明：
 *  1. 九星品级依《三元经》「辅禽心星为上吉，冲任次吉；蓬芮大凶，柱英小凶」，
 *     与 Android FullNinePalaceActivity 共用同一张表；Web 原先「平星/吉星」那一套已作废。
 *  2. 分域建议里的「门适配 / 星适配 / 旺衰」权重属于产品侧的可用性排序，
 *     只决定建议的先后与措辞，不改动盘面本身的吉凶判定。
 *  3. 每条建议都要能回指具体字段（宫、门、星、旺衰），指不回去的句子一律不写。
 * ========================================================================== */

// 九星：等级 / 五行 / 一句主事 / 姿态动作
const STAR_TABLE = {
    '天蓬': { grade: '大凶', wx: '水', one: '主讼争、险陷、损耗', act: '不单独行动，不带贵重物品' },
    '天芮': { grade: '大凶', wx: '土', one: '主疾病、拖延、牵绊', act: '宜就医问诊，忌此时谈合作' },
    '天冲': { grade: '次吉', wx: '木', one: '主发起、竞争、快去快回', act: '宜推进、投标、短途往返' },
    '天辅': { grade: '上吉', wx: '木', one: '主文教、贵人、修身', act: '宜学习、面试、见师长' },
    '天禽': { grade: '上吉', wx: '土', one: '主居中调和，四时皆通', act: '宜调解、定盘、稳守' },
    '天心': { grade: '上吉', wx: '金', one: '主机谋、决策、医药', act: '宜做方案、下判断、求医' },
    '天柱': { grade: '小凶', wx: '金', one: '主口舌、阻滞、破败', act: '少表态，先听后说' },
    '天任': { grade: '次吉', wx: '土', one: '主稳重、积累、田宅', act: '宜长线、置办、谈条件' },
    '天英': { grade: '小凶', wx: '火', one: '主虚名、宴饮、火光', act: '少赴宴，防口舌与用火' }
};

// 八门：等级 / 五行 / 一句主事 / 可办 / 缓办
const DOOR_TABLE = {
    '开': { grade: '吉', wx: '金', one: '开通、通达、公开', act: '见人、递材料、谈条件',
            yi: ['见客户、见上级', '递材料、递方案', '开业、签约'], ji: ['把话憋着不说'] },
    '休': { grade: '吉', wx: '水', one: '休养、安宁、和缓', act: '休整、复盘、见熟人',
            yi: ['复盘、整理', '见熟人、叙旧', '休整调养'], ji: ['熬夜赶工'] },
    '生': { grade: '吉', wx: '土', one: '生长、财源、经营', act: '谈钱、下单、置办',
            yi: ['谈钱、谈条件', '下单、置办', '求医问药'], ji: ['把钱借出去'] },
    '景': { grade: '平', wx: '火', one: '文书、消息、声名', act: '投稿、汇报、对外发声',
            yi: ['写方案、投稿', '汇报、演讲', '发布消息'], ji: ['闷头不沟通'] },
    '杜': { grade: '平', wx: '木', one: '闭塞、隐藏、守密', act: '保密、内部整理、研发',
            yi: ['内部整理、研发', '密谈、守密', '技术攻关'], ji: ['公开发布、对外谈判'] },
    '伤': { grade: '凶', wx: '木', one: '损伤、争斗、变动', act: '谈判让一步，别起冲突',
            yi: ['运动、修理', '讨债、追账', '短途办事'], ji: ['与人硬碰、争吵', '动刀动枪式的决断'] },
    '死': { grade: '凶', wx: '土', one: '停滞、收敛、结束', act: '收尾、清理，不启新事',
            yi: ['收尾、结算', '清理、归档', '反思、复盘'], ji: ['开业、签约、远行'] },
    '惊': { grade: '凶', wx: '金', one: '惊恐、口舌、官非', act: '少签约、少表态',
            yi: ['书面沟通', '补漏洞、防风险', '处理旧纠纷'], ji: ['签约、口头承诺', '当众争执'] }
};

// 八神：吉凶 / 一句主事
const GOD_TABLE = {
    '值符': { grade: '吉', one: '诸神之首，压制凶煞' },
    '螣蛇': { grade: '凶', one: '虚惊、缠绕、反复' },
    '太阴': { grade: '吉', one: '暗助、静守、隐秘' },
    '六合': { grade: '吉', one: '和合、交易、撮合' },
    '白虎': { grade: '凶', one: '刚暴、血光、冲突' },
    '玄武': { grade: '凶', one: '盗失、蒙蔽、暧昧' },
    '九地': { grade: '平', one: '静藏、稳固、守成' },
    '九天': { grade: '吉', one: '高远、升腾、扬名' }
};

// 分值：上吉/吉 = 2，次吉 = 1，平 = 0，小凶 = -1，大凶 = -2
const GRADE_SCORE = { '大吉': 2, '上吉': 2, '吉': 2, '次吉': 1, '平': 0, '平吉': 0, '小凶': -1, '凶': -1, '大凶': -2, '平凶': -1 };

const GONGWEI = ['坎一宫', '坤二宫', '震三宫', '巽四宫', '中五宫', '乾六宫', '兑七宫', '艮八宫', '离九宫'];

const WX_SHENG = { '木': '火', '火': '土', '土': '金', '金': '水', '水': '木' };
const WX_KE = { '木': '土', '土': '水', '水': '火', '火': '金', '金': '木' };
const GAN_WX = { '甲': '木', '乙': '木', '丙': '火', '丁': '火', '戊': '土', '己': '土', '庚': '金', '辛': '金', '壬': '水', '癸': '水' };

// 分域规则：门与星的偏好 + 动作措辞
const DOMAIN_RULES = [
    {
        key: 'career', name: '事业',
        doorGood: ['开', '生'], doorOk: ['景', '休'], starGood: ['天心', '天辅', '天禽'], starBad: ['天蓬', '天柱'],
        act: {
            '开': '约见关键人、递方案', '生': '谈条件、推进落地', '景': '写方案、做汇报、对外发声',
            '休': '复盘准备，不新开项目', '杜': '内部定策略，先不公开', '伤': '处理内部事务，别与人硬碰',
            '死': '收尾交接，别开新项目', '惊': '少开会少表态，改书面沟通'
        }
    },
    {
        key: 'wealth', name: '财务',
        doorGood: ['生', '开'], doorOk: ['休'], starGood: ['天任', '天禽', '天心'], starBad: ['天蓬', '玄武'],
        act: {
            '生': '谈钱、下单、收款', '开': '对接资源、谈合作条款', '休': '整理账目，不新增支出',
            '景': '只做账、不做决定', '杜': '守财、别走漏消息', '伤': '催款可以，别借出',
            '死': '结算、清账、止损', '惊': '不签新合同、不担保'
        }
    },
    {
        key: 'talk', name: '沟通',
        doorGood: ['开', '景'], doorOk: ['休', '生'], starGood: ['天辅', '天心'], starBad: ['天柱', '天蓬'],
        godGood: ['六合', '太阴'], act: {
            '开': '当面谈，把话讲透', '景': '用文字表达，写清楚再发', '休': '私下聊，别在公开场合说',
            '生': '谈合作细节', '杜': '少说，多听，守住底线', '伤': '别争输赢，只谈事实',
            '死': '这一局不宜表态', '惊': '话到嘴边留三分'
        }
    },
    {
        key: 'travel', name: '出行',
        doorGood: ['开', '休'], doorOk: ['生', '景'], starGood: ['天冲', '天任'], starBad: ['天蓬', '天芮'],
        act: {
            '开': '办正事，白天往返', '休': '近处走走，不赶路', '生': '为办事出行，顺便置办',
            '景': '赴约、参会', '杜': '不必远行，可推迟', '伤': '路上别争、别开快车',
            '死': '不宜远行，改期', '惊': '出行前再确认一遍行程'
        }
    },
    {
        key: 'health', name: '健康',
        doorGood: ['生', '休'], doorOk: ['开'], starGood: ['天心'], starBad: ['天蓬', '天柱', '天芮'],
        act: {
            '生': '可安排问诊、体检', '休': '早睡、少消耗', '开': '白天活动，别闷着',
            '景': '关注身体信号，记下来', '杜': '静养，减少应酬', '伤': '别做剧烈运动',
            '死': '不宜手术或大动，改期', '惊': '心慌就停一停，别硬撑'
        }
    },
    {
        key: 'mind', name: '心神',
        doorGood: ['休', '杜'], doorOk: ['景', '生'], starGood: ['天禽', '天心'], starBad: ['天蓬', '螣蛇'],
        godGood: ['太阴', '九地'], act: {
            '休': '早睡、独处、放空', '杜': '少刷信息，收一收', '景': '写下来，把思绪理清',
            '生': '做点有产出的小事', '开': '找人说话，别自己扛', '伤': '有火先不动手',
            '死': '接受停一停，不硬推', '惊': '少看刺激性的内容'
        }
    }
];

// 节气 → 季节养生（健康域的补充句）
const SEASON_ADVICE = {
    '春': '春气升发，宜早睡早起、多走动。',
    '夏': '夏气外散，宜午间小憩、少贪凉。',
    '秋': '秋气收敛，宜早睡、润燥。',
    '冬': '冬气闭藏，宜早睡晚起、护腰背。'
};

function seasonOfJieqi(jieqi) {
    const spring = ['立春', '雨水', '惊蛰', '春分', '清明', '谷雨'];
    const summer = ['立夏', '小满', '芒种', '夏至', '小暑', '大暑'];
    const autumn = ['立秋', '处暑', '白露', '秋分', '寒露', '霜降'];
    if (spring.includes(jieqi)) return '春';
    if (summer.includes(jieqi)) return '夏';
    if (autumn.includes(jieqi)) return '秋';
    return '冬';
}

function textOf(elId) {
    const el = document.getElementById(elId);
    return el ? el.textContent.trim() : '--';
}

function gradeClass(grade) {
    if (grade === '上吉' || grade === '吉' || grade === '大吉') return 'is-good';
    if (grade === '次吉') return 'is-mild';
    if (grade === '小凶' || grade === '凶') return 'is-bad';
    if (grade === '大凶') return 'is-bad';
    return 'is-neutral';
}

// 分域打分：门 2/1/-1，星 2/-1，神 0/-1，旺衰 ±1
function rateDomain(rule, ctx) {
    let score = 0;
    const why = [];

    const d = ctx.door;
    if (rule.doorGood.includes(d)) { score += 2; why.push(`${d}门(${DOOR_TABLE[d] ? DOOR_TABLE[d].grade : '平'})`); }
    else if (rule.doorOk.includes(d)) { score += 1; why.push(`${d}门(可用)`); }
    else { score -= 1; why.push(`${d}门(不对路)`); }

    const s = ctx.star;
    if (rule.starGood.includes(s)) { score += 2; why.push(`${s}(佳)`); }
    else if (rule.starBad.includes(s)) { score -= 1; why.push(`${s}(忌)`); }

    if (rule.godGood && rule.godGood.includes(ctx.god)) { score += 1; why.push(`${ctx.god}(助)`); }
    if (rule.starBad && rule.starBad.includes(ctx.god)) { score -= 1; }

    if (ctx.wangCui === '旺' || ctx.wangCui === '相') { score += 1; why.push(ctx.wangCui); }
    else if (ctx.wangCui === '囚' || ctx.wangCui === '死') { score -= 1; why.push(ctx.wangCui); }

    let level = '可办';
    if (score <= 1) level = '缓办';
    else if (score <= 3) level = '可办，有保留';

    let action = (rule.act && rule.act[ctx.door]) || '按常理办，不必勉强';
    if (rule.key === 'health') action += ' ' + (SEASON_ADVICE[seasonOfJieqi(ctx.jieqi)] || '');

    return { score, level, why, action };
}

// 结论等级：吉宫数为主，值符值使做但书
function verdictOf(lucky, unlucky, starGrade, doorGrade) {
    const diff = lucky - unlucky;
    let idx = diff >= 5 ? 0 : diff >= 2 ? 1 : diff >= -1 ? 2 : 3;
    const labels = ['可用 · 大吉', '可用 · 小吉', '平稳', '宜慎'];
    const starS = GRADE_SCORE[starGrade] || 0;
    const doorS = GRADE_SCORE[doorGrade] || 0;
    if (starS >= 2 && doorS >= 2 && idx > 0) idx -= 1;
    if (starS <= -1 && doorS <= -1 && idx < 3) idx += 1;
    return { idx, label: labels[idx] };
}

function palaceSummary(data) {
    const doorG = data.door && DOOR_TABLE[data.door] ? DOOR_TABLE[data.door].grade : '平';
    const starG = data.star && STAR_TABLE[data.star] ? STAR_TABLE[data.star].grade : '平';
    const doorS = GRADE_SCORE[doorG] || 0;
    const starS = GRADE_SCORE[starG] || 0;

    // 门与星方向相反时，讲清楚是哪一层在起作用
    if (doorS > 0 && starS < 0) return '门吉星凶：事能办，过程有损';
    if (doorS < 0 && starS > 0) return '星吉门凶：时机不对，换个时候';
    if (doorS > 0 && starS > 0) return '门星皆吉，可放心用这一格';
    if (doorS < 0 && starS < 0) return '门星皆凶，避开这一格';
    if (doorS === 0 && starS < 0) return '门平星凶，办事平淡，别加码';
    return '门平星平，按常理办';
}

// ============================ 主渲染 ============================
function renderAnalysisGrid(palaceData) {
    const grid = document.getElementById('analysisGrid');
    if (!grid) return;

    const jieqi = textOf('qimenJieqi');
    const dun = textOf('qimenDun');
    const ju = textOf('qimenJu');
    const xunshou = textOf('xunshou');
    const zhifu = textOf('zhifu');
    const zhishi = textOf('zhishi');
    const sizhu = textOf('sizhu');
    const paiPanTime = textOf('paiPanTime');
    const kongwang = textOf('kongwang');
    const maxing = textOf('maxing');
    const riGan = textOf('riGan');
    const shiGan = textOf('shiGan');
    const zhifuPalace = textOf('zhifuPalace');
    const zhishiPalace = textOf('zhishiPalace');

    const fuStar = zhifu.replace('星', '');
    const shiDoor = zhishi.replace('门', '');
    const starInfo = STAR_TABLE[fuStar] || { grade: '平', wx: '', one: '九星之一', act: '' };
    const doorInfo = DOOR_TABLE[shiDoor] || { grade: '平', wx: '', one: '八门之一', act: '' };

    // 统计吉凶宫
    const luckyIdx = [], unluckyIdx = [], flatIdx = [];
    palaceData.forEach((d, i) => {
        const s = GRADE_SCORE[d.luck];
        if (s > 0) luckyIdx.push(i);
        else if (s < 0) unluckyIdx.push(i);
        else flatIdx.push(i);
    });

    const verdict = verdictOf(luckyIdx.length, unluckyIdx.length, starInfo.grade, doorInfo.grade);
    const samePalace = zhifuPalace === zhishiPalace && zhifuPalace !== '--';

    const reasonParts = [];
    reasonParts.push(`吉宫 ${luckyIdx.length} 个、凶宫 ${unluckyIdx.length} 个`);
    reasonParts.push(`值符${fuStar}（${starInfo.grade}）落${zhifuPalace}`);
    reasonParts.push(`值使${shiDoor}门（${doorInfo.grade}）落${zhishiPalace}`);
    if (samePalace) reasonParts.push('星门同宫');

    const actLine = samePalace
        ? `${zhishiPalace}这一格是本局最强：${doorInfo.act}；${starInfo.act}。`
        : `按${shiDoor}门办：${doorInfo.act}；${starInfo.act}。急事可先走${zhifuPalace}。`;

    // 依据区：值符 / 值使 / 日时
    const riGanWx = GAN_WX[riGan[0]] || '';
    const shiGanWx = GAN_WX[shiGan[0]] || '';
    let relate = '同气，事与身相合，推进顺';
    if (riGanWx && shiGanWx && riGanWx !== shiGanWx) {
        if (WX_SHENG[riGanWx] === shiGanWx) relate = `自身（${riGanWx}）生事情（${shiGanWx}），要出力，出力才有结果`;
        else if (WX_SHENG[shiGanWx] === riGanWx) relate = `事情（${shiGanWx}）生自身（${riGanWx}），有人帮，顺势即可`;
        else if (WX_KE[riGanWx] === shiGanWx) relate = `自身（${riGanWx}）克事情（${shiGanWx}），能拿下，但要费劲`;
        else relate = `事情（${shiGanWx}）克自身（${riGanWx}），外部压力大，先顾好自己`;
    }

    // 吉凶方：先按宫位吉凶，再按门本身的等级排序，避免「吉方配死门」
    const rankOf = (i) => {
        const d = palaceData[i];
        const doorGrade = d.door && DOOR_TABLE[d.door] ? GRADE_SCORE[DOOR_TABLE[d.door].grade] || 0 : 0;
        return (GRADE_SCORE[d.luck] || 0) * 2 + doorGrade;
    };
    const dirText = (i) => {
        const d = palaceData[i];
        return `${d.direction} ${GONGWEI[i]} · ${d.door ? d.door + '门' : '无门'}（${d.luck}）`;
    };
    const goodList = luckyIdx.slice().sort((a, b) => rankOf(b) - rankOf(a)).slice(0, 3).map(dirText);
    const badList = unluckyIdx.slice().sort((a, b) => rankOf(a) - rankOf(b)).slice(0, 3).map(dirText);

    // 分域：门/星仍按值使门与值符星，八神与旺衰各取该域用神宫，
    // 避免六域共用值符宫导致「神」因子恒为值符、旺衰同涨同落。
    const zfIdx = GONGWEI.indexOf(zhifuPalace);
    const fallbackIdx = zfIdx >= 0 ? zfIdx : 0;
    const findBy = (key, value) => {
        const i = palaceData.findIndex(p => p && p[key] === value);
        return i >= 0 ? i : fallbackIdx;
    };
    const domainCtx = DOMAIN_RULES.map(rule => {
        let idx = fallbackIdx;
        if (rule.key === 'career') idx = findBy('door', shiDoor);
        else if (rule.key === 'wealth') idx = findBy('door', '生');
        else if (rule.key === 'talk') idx = findBy('door', '景');
        else if (rule.key === 'travel') idx = findBy('door', '开');
        else if (rule.key === 'health') idx = findBy('star', '天芮');
        const d = palaceData[idx] || {};
        return { door: shiDoor, star: fuStar, god: d.god || '', wangCui: d.wangCui || '平', jieqi };
    });

    const domainCards = DOMAIN_RULES.map((rule, ruleIdx) => {
        const r = rateDomain(rule, domainCtx[ruleIdx]);
        const cls = r.score >= 4 ? 'lv-good' : r.score >= 2 ? 'lv-mid' : 'lv-low';
        return `
            <div class="domain-card ${cls}">
                <div class="domain-head"><span class="domain-name">${rule.name}</span><span class="domain-lv">${r.level}</span></div>
                <p class="domain-why">依据：${r.why.slice(0, 4).join(' · ')}</p>
                <p class="domain-act">${r.action}</p>
            </div>`;
    }).join('');

    // 可办 / 缓办：值使门给可办，凶宫所在门给缓办
    const yiList = (doorInfo.yi || []).map(t => `<li>${t}</li>`).join('');
    const jiSet = [];
    unluckyIdx.slice(0, 2).forEach(i => {
        const d = palaceData[i];
        const t = d.door && DOOR_TABLE[d.door] ? DOOR_TABLE[d.door] : null;
        if (t && t.ji) t.ji.slice(0, 2).forEach(x => { if (!jiSet.includes(x)) jiSet.push(x); });
    });
    if (jiSet.length === 0) jiSet.push('本局无明确忌项，按常理办');
    const jiList = jiSet.slice(0, 3).map(t => `<li>${t}</li>`).join('');

    // 九宫逐宫
    const palaceCards = GONGWEI.map((name, i) => {
        const d = palaceData[i];
        const s = GRADE_SCORE[d.luck];
        const cls = s > 0 ? 'luck-good' : s < 0 ? 'luck-bad' : 'luck-flat';
        const tags = [];
        if (d.god) tags.push(`神 ${d.god}`);
        if (d.star) tags.push(`星 ${d.star}`);
        if (d.door) tags.push(`门 ${d.door}`);
        tags.push(`干 ${d.tianGan}/${d.diGan}`);
        if (d.wangCui) tags.push(`旺衰 ${d.wangCui}`);
        return `
            <div class="palace-detail ${cls}">
                <div class="pd-head"><span class="pd-name">${name} · ${d.direction}</span><span class="pd-luck">${i === 4 ? '' : d.luck}</span></div>
                <p class="pd-tags">${tags.join(' · ')}</p>
                <p class="pd-why">${palaceSummary(d)}</p>
                <p class="pd-act">用法：${d.door && DOOR_TABLE[d.door] ? DOOR_TABLE[d.door].act : '中宫不排门，宜守'}</p>
            </div>`;
    }).join('');

    // 术语表
    const terms = [
        ['旺 / 相', '当令有力 / 得生有助'],
        ['休 / 囚 / 死', '气退可养 / 受制难行 / 无力难成'],
        ['空亡', '落空之宫，事虚、信息不实，别在这里下重注'],
        ['马星', '主变动、走动、消息传递'],
        ['门迫', '门克其宫，吉事打折、凶事加码']
    ].map(([k, v]) => `<div class="term-row"><span>${k}</span><p>${v}</p></div>`).join('');

    grid.innerHTML = `
        <div class="verdict v${verdict.idx}">
            <div class="verdict-head">
                <span class="verdict-label">本局结论</span>
                <span class="verdict-grade">${verdict.label}</span>
            </div>
            <p class="verdict-reason">${reasonParts.join('；')}。</p>
            <p class="verdict-act">${actLine}</p>
            <div class="verdict-stats">
                <span>吉宫 <b>${luckyIdx.length}</b></span>
                <span>凶宫 <b>${unluckyIdx.length}</b></span>
                <span>平宫 <b>${flatIdx.length}</b></span>
                <span>旬首 <b>${xunshou}</b></span>
            </div>
        </div>

        <p class="panbar">${paiPanTime} · ${sizhu} · ${jieqi} · ${dun}${ju}</p>

        <div class="basis-grid">
            <div class="basis-card">
                <div class="basis-head"><span class="basis-key">值符</span><b>${zhifu}</b><em>落${zhifuPalace}</em></div>
                <p class="basis-grade ${gradeClass(starInfo.grade)}">${starInfo.grade}${starInfo.wx ? ' · 属' + starInfo.wx : ''}</p>
                <p class="basis-one">${starInfo.one}</p>
                <p class="basis-act">姿态：${starInfo.act}</p>
            </div>
            <div class="basis-card">
                <div class="basis-head"><span class="basis-key">值使</span><b>${zhishi}</b><em>落${zhishiPalace}</em></div>
                <p class="basis-grade ${gradeClass(doorInfo.grade)}">${doorInfo.grade}${doorInfo.wx ? ' · 属' + doorInfo.wx : ''}</p>
                <p class="basis-one">${doorInfo.one}</p>
                <p class="basis-act">动作：${doorInfo.act}</p>
            </div>
            <div class="basis-card">
                <div class="basis-head"><span class="basis-key">日干 / 时干</span><b>${riGan} / ${shiGan}</b></div>
                <p class="basis-one">${relate}</p>
                <p class="basis-act">空亡：${kongwang}　马星：${maxing}</p>
            </div>
        </div>

        <div class="use-grid">
            <div class="use-card use-good">
                <h5>吉方 · 往哪办</h5>
                ${goodList.length ? '<ul>' + goodList.map(t => `<li>${t}</li>`).join('') + '</ul>' : '<p class="use-empty">本局无明显吉方，按平宫办</p>'}
            </div>
            <div class="use-card use-bad">
                <h5>凶方 · 避什么</h5>
                ${badList.length ? '<ul>' + badList.map(t => `<li>${t}</li>`).join('') + '</ul>' : '<p class="use-empty">本局无明显凶方</p>'}
            </div>
        </div>

        <div class="section-head"><h4>按事分域</h4><span>值使${shiDoor}门 × 值符${fuStar} × 旺衰</span></div>
        <div class="domain-grid">${domainCards}</div>

        <div class="yiji-grid">
            <div class="yiji-card yiji-yi">
                <h5>可办</h5>
                <p class="yiji-basis">依据：值使${shiDoor}门（${doorInfo.grade}）</p>
                <ul>${yiList}</ul>
            </div>
            <div class="yiji-card yiji-ji">
                <h5>缓办</h5>
                <p class="yiji-basis">依据：凶宫所在之门</p>
                <ul>${jiList}</ul>
            </div>
        </div>

        <details class="fold">
            <summary>九宫逐宫<span>9 宫 · 结论、依据、怎么用</span></summary>
            <div class="palace-detail-grid">${palaceCards}</div>
        </details>

        <details class="fold">
            <summary>术语与判断依据<span>旺相休囚死 · 空亡 · 马星 · 门迫</span></summary>
            <div class="term-list">${terms}</div>
        </details>
    `;
}

// 覆盖 app.js 中的旧实现（脚本按顺序加载，此处为最终生效版本）
window.renderAnalysisGrid = renderAnalysisGrid;