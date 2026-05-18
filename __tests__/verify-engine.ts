/**
 * 核心引擎验证脚本
 * Phase 6 Verification Checklist
 */

import { calcTrueSolarTime } from '../lib/esotericTools';
import { tossCoins, generateHexagram, computeTransformations } from '../lib/hexagram';
import { calcMonthPillar, getLiuQin } from '../lib/esotericTools';
import { getFutureAlmanac } from '../lib/almanac';
import { searchFortuneKnowledge } from '../lib/ragService';

let passed = 0;
let failed = 0;

function assert(label: string, condition: boolean, detail?: string) {
  if (condition) {
    passed++;
  } else {
    failed++;
    console.log(`  FAIL: ${label}${detail ? ` — ${detail}` : ''}`);
  }
}

console.log('='.repeat(60));
console.log('赛博占卜智能体 — 核心引擎验证');
console.log('='.repeat(60));

// =====================================================
// Test 1: 600次掷钱爻象分布 (1:3:3:1 概率)
// =====================================================
console.log('\n[Test 1] 600次掷钱爻象分布');

let oldYang = 0, youngYang = 0, youngYin = 0, oldYin = 0;

for (let i = 0; i < 600; i++) {
  const result = tossCoins();
  if (result === 'oldYang') oldYang++;
  else if (result === 'youngYang') youngYang++;
  else if (result === 'youngYin') youngYin++;
  else oldYin++;
}

const total = 600;
console.log(`  老阳(⚊▸): ${oldYang}/${total} (${(oldYang / total * 100).toFixed(1)}%, expect ~12.5%)`);
console.log(`  少阳(⚊ ): ${youngYang}/${total} (${(youngYang / total * 100).toFixed(1)}%, expect ~37.5%)`);
console.log(`  少阴(⚋ ): ${youngYin}/${total} (${(youngYin / total * 100).toFixed(1)}%, expect ~37.5%)`);
console.log(`  老阴(⚋▸): ${oldYin}/${total} (${(oldYin / total * 100).toFixed(1)}%, expect ~12.5%)`);

assert('老阳比例 ≈ 12.5%', Math.abs(oldYang / total - 0.125) < 0.06);
assert('少阳比例 ≈ 37.5%', Math.abs(youngYang / total - 0.375) < 0.06);
assert('少阴比例 ≈ 37.5%', Math.abs(youngYin / total - 0.375) < 0.06);
assert('老阴比例 ≈ 12.5%', Math.abs(oldYin / total - 0.125) < 0.06);

// =====================================================
// Test 2: 起卦—变爻—纳甲—六亲—六兽 全流程
// =====================================================
console.log('\n[Test 2] 起卦全流程（抽样11卦验证）');

let hasChangingLine = 0;
let allConsistent = true;
let allNajiaOk = true;

const sampleSizes = [0, 10, 23, 37, 50, 64, 75, 88, 99]; // 抽样

for (let i = 0; i < 100; i++) {
  const g = generateHexagram('甲子');
  const cl = g.lines.filter(l => l.isChanging).length;

  if (!g.lines.every(l => {
    if (l.isChanging) return l.type === 'oldYang' || l.type === 'oldYin';
    return l.type === 'youngYang' || l.type === 'youngYin';
  })) allConsistent = false;

  if (!g.lines.every(l => l.ganZhi.length >= 2 && l.liuQin.length > 0 && l.liuShou.length > 0 && l.wuXing.length > 0)) allNajiaOk = false;

  if (sampleSizes.includes(i)) {
    const t = computeTransformations(g);
    assert(`卦${i} 互卦有效`, t.huGua.index >= 1 && t.huGua.index <= 64);
    assert(`卦${i} 错卦有效`, t.cuoGua.index >= 1 && t.cuoGua.index <= 64);
    assert(`卦${i} 综卦有效`, t.zongGua.index >= 1 && t.zongGua.index <= 64);
  }

  if (cl > 0) hasChangingLine++;
}

assert('100卦 isChanging与type一致', allConsistent);
assert('100卦 纳甲完整', allNajiaOk);
console.log(`  含动爻卦数: ${hasChangingLine}/100 (expect ~82)`);
assert('含动爻卦数 > 70', hasChangingLine > 70);

// =====================================================
// Test 3: 乌鲁木齐真太阳时 比北京晚约2小时
// =====================================================
console.log('\n[Test 3] 真太阳时：乌鲁木齐 vs 北京');

const noon = new Date(2026, 0, 1, 12, 0, 0);

const beijingSolar = calcTrueSolarTime(noon, '北京');
const urumqiSolar = calcTrueSolarTime(noon, '乌鲁木齐');

console.log(`  北京(经度116): 真太阳时=${beijingSolar.trueSolarHour.toFixed(2)}h, 时辰=${beijingSolar.shichen}`);
console.log(`  乌鲁木齐(经度87): 真太阳时=${urumqiSolar.trueSolarHour.toFixed(2)}h, 时辰=${urumqiSolar.shichen}`);
console.log(`  时差: ${(beijingSolar.trueSolarHour - urumqiSolar.trueSolarHour).toFixed(2)}h`);

assert('北京真太阳时 ≈ 11:45', Math.abs(beijingSolar.trueSolarHour - 11.75) < 0.3);
assert('乌鲁木齐真太阳时 ≈ 9:50', Math.abs(urumqiSolar.trueSolarHour - 9.83) < 0.5);
assert('乌鲁木齐比北京晚约2小时', (beijingSolar.trueSolarHour - urumqiSolar.trueSolarHour) > 1.6);
assert('北京时间12点=午时', beijingSolar.shichen === '午时');
assert('乌鲁木齐12点=巳时', urumqiSolar.shichen === '巳时');

// =====================================================
// Test 4: 立春前后月柱变化
// lunar-typescript 将立春设在2月4日（全天），故：
//   2月3日=丑月（上一节=小寒），2月4日=寅月（立春）
// =====================================================
console.log('\n[Test 4] 立春前后月柱变化');

const beforeLichun = new Date(2026, 1, 3, 10, 0, 0);     // 2月3日
const lichunDay = new Date(2026, 1, 4, 10, 0, 0);        // 2月4日 (立春)
const afterLichun = new Date(2026, 1, 5, 10, 0, 0);      // 2月5日

const beforeMonth = calcMonthPillar(beforeLichun);
const lichunMonth = calcMonthPillar(lichunDay);
const afterMonth = calcMonthPillar(afterLichun);

console.log(`  2月3日(立春前): 月柱=${beforeMonth} (expect 丑月，辛丑)`);
console.log(`  2月4日(立春):   月柱=${lichunMonth} (expect 寅月，庚寅)`);
console.log(`  2月5日(立春后): 月柱=${afterMonth} (expect 寅月)`);

assert('立春前月支=丑', beforeMonth.charAt(1) === '丑');
assert('立春月支=寅', lichunMonth.charAt(1) === '寅');
assert('立春后月支=寅', afterMonth.charAt(1) === '寅');
assert('立春前月柱=辛丑', beforeMonth === '辛丑');
assert('立春月柱=庚寅', lichunMonth === '庚寅');

// =====================================================
// Test 5: 六亲五行生克计算
// =====================================================
console.log('\n[Test 5] 六亲五行生克计算');

assert('金+子(水)=子孙(金生水)', getLiuQin('金', '子') === '子孙');
assert('金+寅(木)=妻财(金克木)', getLiuQin('金', '寅') === '妻财');
assert('金+辰(土)=父母(土生金)', getLiuQin('金', '辰') === '父母');
assert('金+巳(火)=官鬼(火克金)', getLiuQin('金', '巳') === '官鬼');
assert('金+酉(金)=兄弟(同五行)', getLiuQin('金', '酉') === '兄弟');

assert('火+子(水)=官鬼(水克火)', getLiuQin('火', '子') === '官鬼');
assert('火+寅(木)=父母(木生火)', getLiuQin('火', '寅') === '父母');
assert('火+辰(土)=子孙(火生土)', getLiuQin('火', '辰') === '子孙');
assert('火+申(金)=妻财(火克金)', getLiuQin('火', '申') === '妻财');

// Edge: test with real 八宫 elements
const PALACE_ELEMENTS: Record<string, string> = {
  '乾': '金', '兑': '金',
  '离': '火',
  '震': '木', '巽': '木',
  '坎': '水',
  '艮': '土', '坤': '土',
};

// 兑宫(金), 第四爻(亥=水): 金生水→子孙
assert('兑宫+亥=子孙', getLiuQin(PALACE_ELEMENTS['兑'], '亥') === '子孙');
// 离宫(火), 初爻(卯=木): 木生火→父母
assert('离宫+卯=父母', getLiuQin(PALACE_ELEMENTS['离'], '卯') === '父母');

// =====================================================
// Test 6: 黄历7天数据完整性
// =====================================================
console.log('\n[Test 6] 黄历7天数据完整性');

const today = new Date(2026, 4, 18);
const almanac = getFutureAlmanac(7, today);

assert('返回7天数据', almanac.length === 7);
assert('每天包含干支', almanac.every(d => d.ganZhi.day.length > 0));
assert('每天包含建除', almanac.every(d => typeof d.jianChu === 'string'));

console.log(`  日期范围: ${almanac[0]?.date} ~ ${almanac[6]?.date}`);
console.log(`  星期: ${almanac.map(d => d.weekDay).join(', ')}`);

// =====================================================
// Test 7: RAG知识库检索
// =====================================================
console.log('\n[Test 7] RAG知识库检索');

const rag1 = searchFortuneKnowledge({
  category: '求财',
  hexagramIndex: 1,
});
assert('主卦匹配成功', rag1.matchedPatterns.some(p => p.includes('主卦')));
assert('返回总体断语', rag1.generalJudgment.length > 0);
assert('返回四维能量', rag1.energyLevels.career >= 0 && rag1.energyLevels.wealth >= 0);

const rag2 = searchFortuneKnowledge({
  category: '求官',
  liuQinShi: '官鬼',
});
assert('六亲持世匹配', rag2.matchedPatterns.some(p => p.includes('持世')));

const rag3 = searchFortuneKnowledge({
  category: '出行',
});
assert('默认断语非空', rag3.generalJudgment.length > 0);
assert('行动指南有内容', rag3.actionGuide.dos.length > 0);

// =====================================================
// Test 8: 互错综卦：乾䷀→乾䷀(互)/坤䷁(错)/乾䷀(综)
// =====================================================
console.log('\n[Test 8] 互错综卦（乾卦验证）');

// Generate any hexagram first, then manually build 乾卦䷀ (index 1, all yang)
const baseHex = generateHexagram('甲子');
const qianResult = {
  ...baseHex,
  originalIndex: 1,
  transformedIndex: 1,
  lines: baseHex.lines.map((l, i) => ({
    ...l,
    type: 'youngYang' as const,
    symbol: '⚊',
    isChanging: false,
    ganZhi: '甲子', // dummy
    liuQin: '兄弟',
    liuShou: '青龙',
    wuXing: '金',
  })),
  changingLines: [] as number[],
  shiPosition: 6,
  yingPosition: 3,
  palaceName: '乾',
  positionInPalace: 0,
};

const transforms = computeTransformations(qianResult);
console.log(`  互卦: ${transforms.huGua?.name} (index=${transforms.huGua?.index})`);
console.log(`  错卦: ${transforms.cuoGua?.name} (index=${transforms.cuoGua?.index})`);
console.log(`  综卦: ${transforms.zongGua?.name} (index=${transforms.zongGua?.index})`);

// 乾卦䷀ (binary index 64, all yang):
// 互卦: lines 2-5 → all yang → 乾䷀ (binary 64)
// 错卦: flip all → all yin → 坤䷁ (binary 1)
// 综卦: reverse → all yang → 乾䷀ (binary 64)
assert('乾互卦=乾(64)', transforms.huGua?.index === 64);
assert('乾错卦=坤(1)', transforms.cuoGua?.index === 1);
assert('乾综卦=乾(64)', transforms.zongGua?.index === 64);

// =====================================================
// Summary
// =====================================================
console.log('\n' + '='.repeat(60));
console.log(`结果: ${passed} passed, ${failed} failed (${passed + failed} total)`);
console.log('='.repeat(60));

if (failed > 0) {
  process.exit(1);
}
