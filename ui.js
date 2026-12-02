// 掂克数 · UI交互层
// V1.0.0

class PackingApp {
  constructor() {
    this.items = [];
    this.packed = [];
    this.constraint = {
      maxWeight: 15000,
      scenario: 'survival'
    };
    this.scenarioName = '72小时应急包';
    
    this.init();
  }
  
  init() {
    // 加载数据
    this.loadFromStorage();
    
    // 绑定事件
    this.bindEvents();
    
    // 初始渲染
    this.render();
  }
  
  loadFromStorage() {
    const saved = localStorage.getItem('packingApp');
    if (saved) {
      try {
        const data = JSON.parse(saved);
        this.items = data.items || window.AppCore.DEFAULT_ITEMS.map(item => ({ ...item }));
        this.packed = data.packed || [];
        this.constraint = data.constraint || this.constraint;
        this.scenarioName = data.scenarioName || this.scenarioName;
      } catch (e) {
        console.error('加载保存的数据失败', e);
        this.resetToDefault();
      }
    } else {
      this.resetToDefault();
    }
  }
  
  saveToStorage() {
    const data = {
      items: this.items,
      packed: this.packed,
      constraint: this.constraint,
      scenarioName: this.scenarioName
    };
    localStorage.setItem('packingApp', JSON.stringify(data));
  }
  
  resetToDefault() {
    this.items = window.AppCore.DEFAULT_ITEMS.map(item => ({ ...item }));
    this.packed = [];
    this.constraint = {
      maxWeight: 15000,
      scenario: 'survival'
    };
    this.scenarioName = '72小时应急包';
  }
  
  bindEvents() {
    // 场景切换
    const scenarioSelect = document.getElementById('scenario-select');
    if (scenarioSelect) {
      scenarioSelect.addEventListener('change', (e) => {
        const presetKey = e.target.value;
        const preset = window.AppCore.PRESET_SCENARIOS[presetKey];
        this.constraint.maxWeight = preset.maxWeight;
        this.constraint.scenario = preset.type;
        this.scenarioName = preset.name;
        this.render();
        this.saveToStorage();
      });
    }
    
    // 自动优化按钮
    const optimizeBtn = document.getElementById('optimize-btn');
    if (optimizeBtn) {
      optimizeBtn.addEventListener('click', () => this.autoOptimize());
    }
    
    // 重置按钮
    const resetBtn = document.getElementById('reset-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        if (confirm('确定要重置吗？这将清除所有自定义内容。')) {
          this.resetToDefault();
          this.render();
          this.saveToStorage();
        }
      });
    }
    
    // 导出按钮
    document.getElementById('export-csv')?.addEventListener('click', () => this.exportCSV());
    document.getElementById('export-md')?.addEventListener('click', () => this.exportMarkdown());
    document.getElementById('export-json')?.addEventListener('click', () => this.exportJSON());
    document.getElementById('export-png')?.addEventListener('click', () => this.exportPNG());
  }
  
  autoOptimize() {
    const result = window.AppCore.optimizePacking(this.items, this.constraint);
    this.packed = result.packed.map(item => item.id);
    this.render();
    this.saveToStorage();
  }
  
  render() {
    this.renderStats();
    this.renderItemPool();
    this.renderPackedItems();
    this.renderSuggestions();
  }
  
  renderStats() {
    const packedItems = this.items.filter(item => this.packed.includes(item.id));
    const totalWeight = packedItems.reduce((sum, item) => sum + item.weight, 0);
    const totalValue = packedItems.reduce((sum, item) => {
      return sum + window.AppCore.calculateItemValue(item, this.constraint.scenario);
    }, 0);
    const utilization = totalWeight / this.constraint.maxWeight;
    const remaining = this.constraint.maxWeight - totalWeight;
    
    document.getElementById('scenario-name').textContent = this.scenarioName;
    document.getElementById('total-weight').textContent = `${totalWeight}g`;
    document.getElementById('max-weight').textContent = `${this.constraint.maxWeight}g`;
    document.getElementById('utilization').textContent = `${(utilization * 100).toFixed(1)}%`;
    document.getElementById('remaining').textContent = `${remaining}g`;
    document.getElementById('total-value').textContent = totalValue.toFixed(1);
    
    // 更新进度条
    const progressBar = document.getElementById('weight-progress');
    if (progressBar) {
      progressBar.style.width = `${Math.min(utilization * 100, 100)}%`;
      progressBar.className = utilization > 1 ? 'progress-bar overweight' : 
                             utilization > 0.9 ? 'progress-bar warning' : 
                             'progress-bar';
    }
  }
  
  renderItemPool() {
    const container = document.getElementById('item-pool');
    if (!container) return;
    
    const unpackedItems = this.items.filter(item => !this.packed.includes(item.id));
    
    container.innerHTML = unpackedItems.length === 0 
      ? '<p class="empty-state">所有物品已装入背包</p>'
      : unpackedItems.map(item => this.createItemCard(item, false)).join('');
    
    // 绑定拖拽事件
    container.querySelectorAll('.item-card').forEach(card => {
      card.addEventListener('dragstart', (e) => this.onDragStart(e));
      card.addEventListener('click', (e) => {
        if (!e.target.closest('.item-actions')) {
          this.toggleItemDetail(card);
        }
      });
    });
  }
  
  renderPackedItems() {
    const container = document.getElementById('packed-items');
    if (!container) return;
    
    const packedItems = this.items.filter(item => this.packed.includes(item.id));
    
    // 按必要性分组
    const grouped = {};
    for (let star = 5; star >= 1; star--) {
      grouped[star] = packedItems.filter(item => item.necessity === star);
    }
    
    let html = '';
    for (let star = 5; star >= 1; star--) {
      if (grouped[star].length > 0) {
        const label = star === 5 ? '生存必需' : star === 4 ? '强需求' : star === 3 ? '体验提升' : star === 2 ? '锦上添花' : '情感价值';
        html += `<div class="packed-group">
          <h4>${star}星 · ${label}</h4>
          <div class="packed-group-items">
            ${grouped[star].map(item => this.createItemCard(item, true)).join('')}
          </div>
        </div>`;
      }
    }
    
    container.innerHTML = html || '<p class="empty-state">拖拽物品到这里</p>';
    
    // 绑定拖拽和点击事件
    container.querySelectorAll('.item-card').forEach(card => {
      card.addEventListener('dragstart', (e) => this.onDragStart(e));
      card.addEventListener('click', (e) => {
        if (!e.target.closest('.item-actions')) {
          this.toggleItemDetail(card);
        }
      });
    });
    
    // 背包区域drop事件
    container.addEventListener('dragover', (e) => e.preventDefault());
    container.addEventListener('drop', (e) => this.onDropToPack(e));
  }
  
  createItemCard(item, isPacked) {
    const value = window.AppCore.calculateItemValue(item, this.constraint.scenario);
    const efficiency = window.AppCore.calculateEfficiency(item, this.constraint.scenario);
    
    return `
      <div class="item-card necessity-${item.necessity}" draggable="true" data-id="${item.id}">
        <div class="item-header">
          <span class="item-name">${item.name}</span>
          <span class="item-weight">${item.weight}g</span>
        </div>
        <div class="item-meta">
          <span class="item-necessity">${'★'.repeat(item.necessity)}</span>
          <span class="item-efficiency">${efficiency === Infinity ? '∞' : efficiency.toFixed(1)}/kg</span>
        </div>
        ${item.multiUse ? '<span class="item-badge">多用途</span>' : ''}
        ${item.substitutable ? '<span class="item-badge">可替代</span>' : ''}
        <div class="item-detail" style="display:none;">
          <p><strong>价值：</strong>${value.toFixed(2)}</p>
          <p><strong>类别：</strong>${item.category === 'survival' ? '生存' : item.category === 'comfort' ? '舒适' : '情感'}</p>
          ${item.multiUse ? '<p><strong>多用途：</strong>可替代其他物品使用</p>' : ''}
          ${item.substitutable ? `<p><strong>替代品：</strong>${item.substitute.name}（${item.substitute.weight}g）</p>` : ''}
          <div class="item-actions">
            ${isPacked ? 
              `<button onclick="app.removeFromPack('${item.id}')">移出背包</button>` :
              `<button onclick="app.addToPack('${item.id}')">装入背包</button>`
            }
            ${item.substitutable && isPacked ? 
              `<button onclick="app.useSubstitute('${item.id}')">使用替代品</button>` : ''
            }
          </div>
        </div>
      </div>
    `;
  }
  
  toggleItemDetail(card) {
    const detail = card.querySelector('.item-detail');
    if (detail) {
      const isVisible = detail.style.display !== 'none';
      // 关闭所有其他详情
      document.querySelectorAll('.item-detail').forEach(d => d.style.display = 'none');
      detail.style.display = isVisible ? 'none' : 'block';
    }
  }
  
  renderSuggestions() {
    const packedItems = this.items.filter(item => this.packed.includes(item.id));
    const result = window.AppCore.optimizePacking(this.items, this.constraint);
    
    const container = document.getElementById('suggestions');
    if (!container) return;
    
    if (result.suggestions.length === 0) {
      container.innerHTML = '<p class="empty-state">当前方案已较优</p>';
      return;
    }
    
    container.innerHTML = result.suggestions.map(sug => `
      <div class="suggestion suggestion-${sug.type}">
        <span class="suggestion-icon">${sug.type === 'substitute' ? '🔄' : sug.type === 'multiuse' ? '🎯' : '💡'}</span>
        <span class="suggestion-text">${sug.suggestion}</span>
      </div>
    `).join('');
  }
  
  onDragStart(e) {
    const itemId = e.target.closest('.item-card')?.dataset.id;
    if (itemId) {
      e.dataTransfer.setData('text/plain', itemId);
      e.target.classList.add('dragging');
    }
  }
  
  onDropToPack(e) {
    e.preventDefault();
    const itemId = e.dataTransfer.getData('text/plain');
    if (itemId) {
      this.addToPack(itemId);
    }
    document.querySelector('.dragging')?.classList.remove('dragging');
  }
  
  addToPack(itemId) {
    if (this.packed.includes(itemId)) return;
    
    const item = this.items.find(i => i.id === itemId);
    if (!item) return;
    
    const packedItems = this.items.filter(i => this.packed.includes(i.id));
    const currentWeight = packedItems.reduce((sum, i) => sum + i.weight, 0);
    
    if (currentWeight + item.weight > this.constraint.maxWeight) {
      alert(`超出预算${currentWeight + item.weight - this.constraint.maxWeight}g，无法装入`);
      return;
    }
    
    this.packed.push(itemId);
    this.render();
    this.saveToStorage();
  }
  
  removeFromPack(itemId) {
    this.packed = this.packed.filter(id => id !== itemId);
    this.render();
    this.saveToStorage();
  }
  
  useSubstitute(itemId) {
    const item = this.items.find(i => i.id === itemId);
    if (!item || !item.substitutable) return;
    
    // 创建替代品物品
    const subId = `${itemId}-sub`;
    const existingSub = this.items.find(i => i.id === subId);
    
    if (!existingSub) {
      this.items.push({
        id: subId,
        name: item.substitute.name,
        weight: item.substitute.weight,
        necessity: item.necessity,
        category: item.category,
        substitutable: false,
        multiUse: item.multiUse
      });
    }
    
    // 替换
    this.packed = this.packed.map(id => id === itemId ? subId : id);
    this.render();
    this.saveToStorage();
  }
  
  exportCSV() {
    const packedItems = this.items.filter(item => this.packed.includes(item.id));
    const csv = window.AppCore.exportToCSV(this.items, packedItems);
    this.downloadFile(csv, 'packing-list.csv', 'text/csv');
  }
  
  exportMarkdown() {
    const packedItems = this.items.filter(item => this.packed.includes(item.id));
    const totalWeight = packedItems.reduce((sum, item) => sum + item.weight, 0);
    const md = window.AppCore.exportToMarkdown(packedItems, totalWeight, this.constraint.maxWeight);
    this.downloadFile(md, 'packing-list.md', 'text/markdown');
  }
  
  exportJSON() {
    const data = {
      scenario: this.scenarioName,
      constraint: this.constraint,
      items: this.items,
      packed: this.packed,
      timestamp: new Date().toISOString()
    };
    const json = JSON.stringify(data, null, 2);
    this.downloadFile(json, 'packing-data.json', 'application/json');
  }
  
  async exportPNG() {
    // 生成结果卡片HTML
    const packedItems = this.items.filter(item => this.packed.includes(item.id));
    const totalWeight = packedItems.reduce((sum, item) => sum + item.weight, 0);
    const totalValue = packedItems.reduce((sum, item) => {
      return sum + window.AppCore.calculateItemValue(item, this.constraint.scenario);
    }, 0);
    
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext('2d');
    
    // 背景
    ctx.fillStyle = '#f8f9fa';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // 标题
    ctx.fillStyle = '#212529';
    ctx.font = 'bold 48px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('掂克数 · 装填方案', canvas.width / 2, 100);
    
    // 场景名称
    ctx.font = '32px sans-serif';
    ctx.fillStyle = '#6c757d';
    ctx.fillText(this.scenarioName, canvas.width / 2, 160);
    
    // 统计信息
    ctx.textAlign = 'left';
    ctx.font = 'bold 36px sans-serif';
    ctx.fillStyle = '#212529';
    
    const stats = [
      { label: '总重量', value: `${totalWeight}g / ${this.constraint.maxWeight}g` },
      { label: '利用率', value: `${(totalWeight / this.constraint.maxWeight * 100).toFixed(1)}%` },
      { label: '总价值', value: `${totalValue.toFixed(1)}分` },
      { label: '物品数', value: `${packedItems.length}件` }
    ];
    
    let y = 250;
    stats.forEach(stat => {
      ctx.fillStyle = '#6c757d';
      ctx.font = '28px sans-serif';
      ctx.fillText(stat.label, 100, y);
      ctx.fillStyle = '#212529';
      ctx.font = 'bold 32px sans-serif';
      ctx.fillText(stat.value, 300, y);
      y += 60;
    });
    
    // 物品列表（前10个）
    y = 550;
    ctx.fillStyle = '#212529';
    ctx.font = 'bold 32px sans-serif';
    ctx.fillText('已装入物品（前10）', 100, y);
    
    y += 60;
    const displayItems = packedItems.slice(0, 10);
    displayItems.forEach(item => {
      ctx.fillStyle = '#495057';
      ctx.font = '24px sans-serif';
      ctx.fillText(`${'★'.repeat(item.necessity)} ${item.name}`, 120, y);
      ctx.fillStyle = '#6c757d';
      ctx.fillText(`${item.weight}g`, 800, y);
      y += 50;
    });
    
    if (packedItems.length > 10) {
      ctx.fillStyle = '#6c757d';
      ctx.font = 'italic 24px sans-serif';
      ctx.fillText(`...及其他${packedItems.length - 10}件物品`, 120, y);
    }
    
    // 底部信息
    ctx.fillStyle = '#adb5bd';
    ctx.font = '20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('极限背包优化工具 · V1.0.0', canvas.width / 2, canvas.height - 50);
    
    // 下载
    canvas.toBlob(blob => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'packing-result.png';
      a.click();
      URL.revokeObjectURL(url);
    });
  }
  
  downloadFile(content, filename, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }
}

// 初始化应用
let app;
document.addEventListener('DOMContentLoaded', () => {
  app = new PackingApp();
  
  // 物品池区域drop事件
  const itemPool = document.getElementById('item-pool');
  if (itemPool) {
    itemPool.addEventListener('dragover', (e) => e.preventDefault());
    itemPool.addEventListener('drop', (e) => {
      e.preventDefault();
      const itemId = e.dataTransfer.getData('text/plain');
      if (itemId) {
        app.removeFromPack(itemId);
      }
      document.querySelector('.dragging')?.classList.remove('dragging');
    });
  }
});
