// 掂克数 · 极限背包优化工具 - 核心算法
// V1.0.0

/**
 * 场景权重矩阵
 */
const SCENARIO_WEIGHTS = {
  survival: { 5: 3.0, 4: 1.5, 3: 0.8, 2: 0.3, 1: 0.1 },
  expedition: { 5: 2.0, 4: 1.8, 3: 1.2, 2: 0.6, 1: 0.3 },
  daily: { 5: 1.0, 4: 1.0, 3: 1.0, 2: 1.0, 1: 1.0 },
  emotional: { 5: 1.5, 4: 1.2, 3: 1.0, 2: 0.8, 1: 1.5 }
};

/**
 * 预设场景配置
 */
const PRESET_SCENARIOS = {
  emergency: { name: '72小时应急包', maxWeight: 15000, type: 'survival' },
  hiking: { name: '长途徒步（70kg体重）', maxWeight: 14000, type: 'expedition' },
  flight: { name: '航空随身行李', maxWeight: 7000, type: 'daily' },
  space: { name: '空间站个人物品', maxWeight: 5000, type: 'survival' },
  custom: { name: '自定义', maxWeight: 15000, type: 'daily' }
};

/**
 * 预设物品库（72小时应急包场景）
 */
const DEFAULT_ITEMS = [
  // 5星 - 生存必需
  { id: 'water', name: '饮用水 3L', weight: 3000, necessity: 5, category: 'survival', substitutable: false, multiUse: false },
  { id: 'food', name: '高能量食物', weight: 1000, necessity: 5, category: 'survival', substitutable: false, multiUse: false },
  { id: 'firstaid', name: '急救包', weight: 500, necessity: 5, category: 'survival', substitutable: false, multiUse: false },
  { id: 'flashlight', name: '手电筒', weight: 150, necessity: 5, category: 'survival', substitutable: false, multiUse: false },
  { id: 'blanket', name: '保温毯', weight: 200, necessity: 5, category: 'survival', substitutable: false, multiUse: true },
  { id: 'medicine', name: '常用药品', weight: 200, necessity: 5, category: 'survival', substitutable: false, multiUse: false },
  
  // 4星 - 强需求
  { id: 'underwear', name: '换洗内衣', weight: 200, necessity: 4, category: 'comfort', substitutable: false, multiUse: false },
  { id: 'raincoat', name: '雨衣', weight: 150, necessity: 4, category: 'survival', substitutable: false, multiUse: true },
  { id: 'multitool', name: '多功能工具刀', weight: 100, necessity: 4, category: 'survival', substitutable: false, multiUse: true },
  { id: 'powerbank', name: '充电宝 10000mAh', weight: 180, necessity: 4, category: 'comfort', substitutable: true, multiUse: false,
    substitute: { name: '充电宝 5000mAh', weight: 90, functionalDiff: -50 } },
  { id: 'documents', name: '身份证件复印件', weight: 50, necessity: 4, category: 'survival', substitutable: false, multiUse: false },
  { id: 'cash', name: '现金（零重量）', weight: 0, necessity: 4, category: 'survival', substitutable: false, multiUse: false },
  { id: 'rope', name: '绳索 10m', weight: 200, necessity: 4, category: 'survival', substitutable: false, multiUse: true },
  
  // 3星 - 体验提升
  { id: 'sleepbag', name: '睡袋（羽绒）', weight: 900, necessity: 3, category: 'comfort', substitutable: true, multiUse: false,
    substitute: { name: '抓绒毯', weight: 400, functionalDiff: -15 } },
  { id: 'stove', name: '便携炉具', weight: 300, necessity: 3, category: 'comfort', substitutable: false, multiUse: false },
  { id: 'toiletries', name: '洗漱用品', weight: 200, necessity: 3, category: 'comfort', substitutable: false, multiUse: false },
  { id: 'towel', name: '毛巾', weight: 100, necessity: 3, category: 'comfort', substitutable: true, multiUse: true,
    substitute: { name: '速干巾', weight: 50, functionalDiff: -10 } },
  { id: 'whistle', name: '口哨', weight: 10, necessity: 3, category: 'survival', substitutable: false, multiUse: false },
  { id: 'tarp', name: '防水布', weight: 300, necessity: 3, category: 'survival', substitutable: false, multiUse: true },
  { id: 'lighter', name: '打火机', weight: 20, necessity: 3, category: 'survival', substitutable: false, multiUse: false },
  { id: 'duct-tape', name: '胶带', weight: 100, necessity: 3, category: 'survival', substitutable: false, multiUse: true },
  
  // 2星 - 锦上添花
  { id: 'book', name: '纸质书', weight: 400, necessity: 2, category: 'comfort', substitutable: true, multiUse: false,
    substitute: { name: 'Kindle', weight: 180, functionalDiff: 0 } },
  { id: 'cards', name: '扑克牌', weight: 100, necessity: 2, category: 'comfort', substitutable: false, multiUse: false },
  { id: 'snacks', name: '巧克力', weight: 200, necessity: 2, category: 'comfort', substitutable: false, multiUse: false },
  { id: 'notebook', name: '笔记本+笔', weight: 150, necessity: 2, category: 'comfort', substitutable: false, multiUse: false },
  { id: 'sunglasses', name: '太阳镜', weight: 50, necessity: 2, category: 'comfort', substitutable: false, multiUse: false },
  
  // 1星 - 情感价值
  { id: 'photo', name: '家人照片', weight: 20, necessity: 1, category: 'emotional', substitutable: false, multiUse: false },
  { id: 'charm', name: '吉祥物', weight: 50, necessity: 1, category: 'emotional', substitutable: false, multiUse: false },
  { id: 'letter', name: '手写信件', weight: 10, necessity: 1, category: 'emotional', substitutable: false, multiUse: false }
];

/**
 * 计算物品在特定场景下的价值
 */
function calculateItemValue(item, scenarioType) {
  const weights = SCENARIO_WEIGHTS[scenarioType] || SCENARIO_WEIGHTS.daily;
  const baseValue = item.necessity * weights[item.necessity];
  
  // 一物多用加成
  let multiUseBonus = 1.0;
  if (item.multiUse) {
    multiUseBonus = 1.3; // +30%
  }
  
  return baseValue * multiUseBonus;
}

/**
 * 计算物品的重量效率（价值/重量）
 */
function calculateEfficiency(item, scenarioType) {
  if (item.weight === 0) return Infinity; // 零重量物品效率无限
  const value = calculateItemValue(item, scenarioType);
  return value / (item.weight / 1000); // 转换为每kg的价值
}

/**
 * 背包优化算法（贪心+边际优化）
 */
function optimizePacking(items, constraint) {
  const { maxWeight, scenario: scenarioType } = constraint;
  const result = {
    packed: [],
    unpacked: [],
    totalWeight: 0,
    totalValue: 0,
    utilization: 0,
    suggestions: []
  };
  
  // 深拷贝物品列表，添加计算属性
  const itemsWithMetrics = items.map(item => ({
    ...item,
    value: calculateItemValue(item, scenarioType),
    efficiency: calculateEfficiency(item, scenarioType)
  }));
  
  // 第一阶段：强制装入5星物品
  const fiveStarItems = itemsWithMetrics.filter(item => item.necessity === 5);
  const otherItems = itemsWithMetrics.filter(item => item.necessity < 5);
  
  for (const item of fiveStarItems) {
    if (result.totalWeight + item.weight <= maxWeight) {
      result.packed.push(item);
      result.totalWeight += item.weight;
      result.totalValue += item.value;
    } else {
      result.unpacked.push(item);
    }
  }
  
  // 第二阶段：按效率排序装填其他物品
  otherItems.sort((a, b) => b.efficiency - a.efficiency);
  
  for (const item of otherItems) {
    if (result.totalWeight + item.weight <= maxWeight) {
      result.packed.push(item);
      result.totalWeight += item.weight;
      result.totalValue += item.value;
    } else {
      result.unpacked.push(item);
    }
  }
  
  // 第三阶段：边际优化（尝试替换低效物品）
  const marginValue = result.totalValue / (result.totalWeight || 1);
  for (const unpackedItem of result.unpacked) {
    // 查找可移除的低效物品
    const removablePacked = result.packed
      .filter(item => item.necessity < 5) // 不移除必需品
      .sort((a, b) => a.efficiency - b.efficiency);
    
    if (removablePacked.length > 0) {
      const lowestEffItem = removablePacked[0];
      const weightDiff = unpackedItem.weight - lowestEffItem.weight;
      const valueDiff = unpackedItem.value - lowestEffItem.value;
      
      // 如果替换能提升总价值且不超重
      if (valueDiff > 0 && result.totalWeight + weightDiff <= maxWeight) {
        result.packed = result.packed.filter(item => item.id !== lowestEffItem.id);
        result.packed.push(unpackedItem);
        result.totalWeight += weightDiff;
        result.totalValue += valueDiff;
        result.unpacked = result.unpacked.filter(item => item.id !== unpackedItem.id);
        result.unpacked.push(lowestEffItem);
      }
    }
  }
  
  // 计算利用率
  result.utilization = result.totalWeight / maxWeight;
  
  // 生成建议
  result.suggestions = generateSuggestions(result, maxWeight, scenarioType);
  
  return result;
}

/**
 * 生成优化建议
 */
function generateSuggestions(packResult, maxWeight, scenarioType) {
  const suggestions = [];
  const { packed, unpacked, totalWeight } = packResult;
  
  // 建议1：轻量替换
  const substitutablePacked = packed.filter(item => item.substitutable && item.substitute);
  for (const item of substitutablePacked.slice(0, 2)) { // 最多显示2个替换建议
    const sub = item.substitute;
    const weightSaved = item.weight - sub.weight;
    const funcDiff = sub.functionalDiff || 0;
    suggestions.push({
      type: 'substitute',
      item: item.name,
      suggestion: `${item.name}（${item.weight}g）→ ${sub.name}（${sub.weight}g）：减重${weightSaved}g${funcDiff !== 0 ? `，功能${funcDiff > 0 ? '提升' : '降低'}${Math.abs(funcDiff)}%` : ''}`
    });
  }
  
  // 建议2：一物多用挖掘
  const multiUsePacked = packed.filter(item => item.multiUse);
  if (multiUsePacked.length > 0 && suggestions.length < 3) {
    const item = multiUsePacked[0];
    suggestions.push({
      type: 'multiuse',
      item: item.name,
      suggestion: `${item.name}具有多用途特性，价值密度×1.3`
    });
  }
  
  // 建议3：边际取舍
  const remaining = maxWeight - totalWeight;
  if (remaining > 0 && remaining < maxWeight * 0.1) {
    // 利用率>90%，建议如何使用剩余预算
    const candidateItems = unpacked.filter(item => item.weight <= remaining);
    if (candidateItems.length > 0) {
      candidateItems.sort((a, b) => b.efficiency - a.efficiency);
      const best = candidateItems[0];
      suggestions.push({
        type: 'margin',
        item: best.name,
        suggestion: `剩余${remaining}g预算，可考虑装入"${best.name}"（${best.weight}g）提升体验`
      });
    }
  } else if (remaining > maxWeight * 0.1) {
    // 利用率<90%，提示预算未充分利用
    suggestions.push({
      type: 'margin',
      item: null,
      suggestion: `当前利用率${(packResult.utilization * 100).toFixed(1)}%，剩余${remaining}g预算未用，可增加物品`
    });
  }
  
  return suggestions;
}

/**
 * 生成策略对比
 */
function compareStrategies(items, constraint) {
  const { maxWeight, scenario: scenarioType } = constraint;
  
  // 当前方案（用户手动选择）
  const currentPacked = items.filter(item => item.packed);
  const currentStats = {
    name: '你的方案',
    totalWeight: currentPacked.reduce((sum, item) => sum + item.weight, 0),
    totalValue: currentPacked.reduce((sum, item) => sum + calculateItemValue(item, scenarioType), 0)
  };
  
  // 极简生存方案（只带5星和部分4星）
  const survivalItems = items.filter(item => item.necessity >= 4);
  const survivalResult = optimizePacking(survivalItems, constraint);
  
  // 舒适优先方案（尽量填满预算）
  const comfortResult = optimizePacking(items, { ...constraint, scenario: 'daily' });
  
  // 系统推荐方案
  const recommendedResult = optimizePacking(items, constraint);
  
  return {
    current: currentStats,
    survival: { name: '极简生存', totalWeight: survivalResult.totalWeight, totalValue: survivalResult.totalValue },
    comfort: { name: '舒适优先', totalWeight: comfortResult.totalWeight, totalValue: comfortResult.totalValue },
    recommended: { name: '系统推荐', totalWeight: recommendedResult.totalWeight, totalValue: recommendedResult.totalValue }
  };
}

/**
 * 导出功能
 */
function exportToCSV(items, packed) {
  const header = 'ID,名称,重量(g),必要性,已装入,价值,效率\n';
  const rows = items.map(item => {
    const isPacked = packed.some(p => p.id === item.id);
    return `${item.id},${item.name},${item.weight},${item.necessity},${isPacked ? '是' : '否'},${item.value?.toFixed(2) || 'N/A'},${item.efficiency?.toFixed(2) || 'N/A'}`;
  }).join('\n');
  return header + rows;
}

function exportToMarkdown(packed, totalWeight, maxWeight) {
  let md = '# 装填清单\n\n';
  md += `总重量：${totalWeight}g / ${maxWeight}g（${(totalWeight/maxWeight*100).toFixed(1)}%）\n\n`;
  
  // 按必要性分组
  for (let star = 5; star >= 1; star--) {
    const items = packed.filter(item => item.necessity === star);
    if (items.length > 0) {
      md += `## ${star}星 ${star === 5 ? '(生存必需)' : star === 4 ? '(强需求)' : star === 3 ? '(体验提升)' : star === 2 ? '(锦上添花)' : '(情感价值)'}\n\n`;
      items.forEach(item => {
        md += `- [ ] ${item.name}（${item.weight}g）\n`;
      });
      md += '\n';
    }
  }
  
  return md;
}

// 导出到全局
if (typeof window !== 'undefined') {
  window.AppCore = {
    PRESET_SCENARIOS,
    DEFAULT_ITEMS,
    calculateItemValue,
    calculateEfficiency,
    optimizePacking,
    compareStrategies,
    exportToCSV,
    exportToMarkdown
  };
}

// Node.js 环境导出（用于测试）
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    SCENARIO_WEIGHTS,
    PRESET_SCENARIOS,
    DEFAULT_ITEMS,
    calculateItemValue,
    calculateEfficiency,
    optimizePacking,
    compareStrategies,
    exportToCSV,
    exportToMarkdown
  };
}
