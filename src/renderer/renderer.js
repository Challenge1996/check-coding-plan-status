console.log('=== renderer.js 加载 ===');
console.log('window.electronAPI 存在吗?:', typeof window.electronAPI !== 'undefined');
console.log('window.electronAPI:', window.electronAPI);

const electronAPI = window.electronAPI;

class App {
  constructor() {
    console.log('=== App 构造函数 ===');
    console.log('electronAPI:', electronAPI);
    
    this.currentProviderId = null;
    this.currentProviderInfo = null;
    this.lastQueryResult = null;
    
    this.initElements();
    this.initEventListeners();
    this.init();
  }

  initElements() {
    console.log('initElements');
    this.providerSelect = document.getElementById('provider-select');
    this.apiKeySection = document.getElementById('api-key-section');
    this.apiKeyInput = document.getElementById('api-key-input');
    this.apiKeyLabel = document.getElementById('api-key-label');
    this.toggleVisibilityBtn = document.getElementById('toggle-visibility');
    
    this.saveKeyBtn = document.getElementById('save-key-btn');
    this.deleteKeyBtn = document.getElementById('delete-key-btn');
    this.queryBtn = document.getElementById('query-btn');
    this.refreshBtn = document.getElementById('refresh-btn');
    
    this.keyStatus = document.getElementById('key-status');
    this.loadingSection = document.getElementById('loading-section');
    this.errorSection = document.getElementById('error-section');
    this.errorMessage = document.getElementById('error-message');
    this.resultsSection = document.getElementById('results-section');
    this.resultsTitle = document.getElementById('results-title');
    this.queryTime = document.getElementById('query-time');
    this.cardsContainer = document.getElementById('cards-container');
    
    console.log('providerSelect:', this.providerSelect);
  }

  initEventListeners() {
    console.log('initEventListeners');
    this.providerSelect.addEventListener('change', (e) => this.onProviderChange(e.target.value));
    this.toggleVisibilityBtn.addEventListener('click', () => this.toggleApiKeyVisibility());
    this.saveKeyBtn.addEventListener('click', () => this.saveApiKey());
    this.deleteKeyBtn.addEventListener('click', () => this.deleteApiKey());
    this.queryBtn.addEventListener('click', () => this.queryQuota());
    this.refreshBtn.addEventListener('click', () => this.refreshQuota());
    
    this.apiKeyInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        this.queryQuota();
      }
    });
  }

  async init() {
    console.log('init, 开始加载厂商列表...');
    await this.loadProviders();
  }

  async loadProviders() {
    console.log('loadProviders 开始');
    
    if (!electronAPI) {
      console.error('electronAPI 不可用!');
      this.showError('electronAPI 不可用，IPC 通信失败');
      return;
    }

    if (!electronAPI.getAllProviders) {
      console.error('electronAPI.getAllProviders 不存在!');
      this.showError('IPC 方法 getAllProviders 不存在');
      return;
    }

    try {
      console.log('调用 electronAPI.getAllProviders...');
      const result = await electronAPI.getAllProviders();
      console.log('加载厂商列表结果:', result);
      
      if (result.success && result.data && result.data.length > 0) {
        console.log('找到', result.data.length, '个厂商');
        
        this.providerSelect.innerHTML = '<option value="">-- 请选择厂商 --</option>';
        
        result.data.forEach(provider => {
          console.log('添加厂商选项:', provider);
          const option = document.createElement('option');
          option.value = provider.id;
          option.textContent = provider.displayName || provider.name;
          this.providerSelect.appendChild(option);
        });
        
        console.log('下拉列表现在有', this.providerSelect.options.length, '个选项');
      } else {
        console.error('厂商列表为空:', result);
        this.showError('未找到可用的厂商配置: ' + (result.error || '数据为空'));
      }
    } catch (error) {
      console.error('加载厂商列表异常:', error);
      console.error('error.message:', error.message);
      console.error('error.stack:', error.stack);
      this.showError('加载厂商列表失败: ' + error.message);
    }
  }

  async onProviderChange(providerId) {
    console.log('onProviderChange:', providerId);
    this.hideAllSections();
    
    if (!providerId) {
      this.apiKeySection.style.display = 'none';
      this.currentProviderId = null;
      this.currentProviderInfo = null;
      return;
    }

    this.currentProviderId = providerId;
    this.apiKeySection.style.display = 'block';

    try {
      const result = await electronAPI.getProviderInfo(providerId);
      console.log('getProviderInfo 结果:', result);
      
      if (result.success) {
        this.currentProviderInfo = result.data;
        this.apiKeyLabel.textContent = (result.data.apiKeyLabel || 'API Key') + '：';
        this.apiKeyInput.placeholder = `请输入${result.data.displayName || result.data.name}的` + (result.data.apiKeyLabel || 'API Key');
        
        if (result.data.hasApiKey) {
          this.showKeyStatus('已保存密钥，可直接查询', 'info', '🔐');
          this.deleteKeyBtn.style.display = 'inline-flex';
        } else {
          this.hideKeyStatus();
          this.deleteKeyBtn.style.display = 'none';
        }
      }
    } catch (error) {
      console.error('加载厂商信息失败:', error);
      this.showError('加载厂商信息失败: ' + error.message);
    }
  }

  toggleApiKeyVisibility() {
    const isPassword = this.apiKeyInput.type === 'password';
    this.apiKeyInput.type = isPassword ? 'text' : 'password';
    this.toggleVisibilityBtn.textContent = isPassword ? '🙈' : '👁️';
  }

  async saveApiKey() {
    const apiKey = this.apiKeyInput.value.trim();
    
    if (!apiKey) {
      this.showKeyStatus('请输入 API Key', 'error', '⚠️');
      return;
    }

    try {
      const result = await electronAPI.saveApiKey(this.currentProviderId, apiKey);
      
      if (result.success) {
        this.showKeyStatus('密钥已保存', 'success', '✅');
        this.deleteKeyBtn.style.display = 'inline-flex';
      } else {
        this.showKeyStatus('保存失败: ' + result.error, 'error', '❌');
      }
    } catch (error) {
      this.showKeyStatus('保存失败: ' + error.message, 'error', '❌');
    }
  }

  async deleteApiKey() {
    if (!confirm('确定要删除已保存的密钥吗？')) {
      return;
    }

    try {
      const result = await electronAPI.deleteApiKey(this.currentProviderId);
      
      if (result.success) {
        this.showKeyStatus('密钥已删除', 'info', '🗑️');
        this.deleteKeyBtn.style.display = 'none';
        this.apiKeyInput.value = '';
      } else {
        this.showKeyStatus('删除失败: ' + result.error, 'error', '❌');
      }
    } catch (error) {
      this.showKeyStatus('删除失败: ' + error.message, 'error', '❌');
    }
  }

  async queryQuota() {
    if (!this.currentProviderId) {
      this.showError('请先选择厂商');
      return;
    }

    this.hideAllSections();
    this.loadingSection.style.display = 'block';

    try {
      const apiKey = this.apiKeyInput.value.trim() || null;
      console.log('查询额度, providerId:', this.currentProviderId, '有输入key:', !!apiKey);
      
      const result = await electronAPI.queryQuota(this.currentProviderId, apiKey);
      console.log('查询结果:', result);

      this.loadingSection.style.display = 'none';

      if (result.success) {
        this.lastQueryResult = result.data;
        this.displayResults(result.data);
      } else {
        this.showError(result.error || '查询失败');
      }
    } catch (error) {
      this.loadingSection.style.display = 'none';
      console.error('查询异常:', error);
      this.showError('查询失败: ' + error.message);
    }
  }

  async refreshQuota() {
    if (this.lastQueryResult) {
      await this.queryQuota();
    }
  }

  displayResults(data) {
    this.resultsSection.style.display = 'block';
    this.refreshBtn.style.display = 'inline-flex';
    
    const providerName = this.currentProviderInfo?.displayName || this.currentProviderInfo?.name || '查询';
    this.resultsTitle.textContent = `${providerName} - 额度查询结果`;
    
    if (data.queryTime) {
      const date = new Date(data.queryTime);
      this.queryTime.textContent = '查询时间: ' + date.toLocaleString('zh-CN');
    } else {
      this.queryTime.textContent = '';
    }

    this.cardsContainer.innerHTML = '';

    if (!data.models || data.models.length === 0) {
      this.cardsContainer.innerHTML = `
        <div class="empty-card">
          <div class="empty-card-icon">📭</div>
          <div class="empty-card-text">暂无额度数据</div>
        </div>
      `;
      return;
    }

    const cardItems = [];

    data.models.forEach(model => {
      const hasInterval = model.interval && model.interval.total > 0;
      const hasWeekly = model.weekly && model.weekly.total > 0;

      if (hasInterval) {
        cardItems.push(this.createModelCard(model, 'interval'));
      }

      if (hasWeekly) {
        cardItems.push(this.createModelCard(model, 'weekly'));
      }

      if (!hasInterval && !hasWeekly) {
        cardItems.push(this.createModelCard(model, 'interval'));
      }
    });

    this.cardsContainer.innerHTML = cardItems.join('');
  }

  createModelCard(model, type) {
    const data = type === 'interval' ? model.interval : model.weekly;
    const usageRate = data.usageRate || 0;
    const usageClass = this.getUsageClass(usageRate);
    const statusClass = this.getStatusClass(usageRate, data.total);

    const typeLabel = type === 'interval' ? '周期' : '周';
    const badgeClass = type === 'interval' ? 'interval' : 'weekly';

    const validPeriod = data.startTime && data.endTime 
      ? `${data.startTime} ~ ${data.endTime}` 
      : '-';

    return `
      <div class="model-card status-${statusClass}">
        <div class="model-card-header">
          <div class="model-name" title="${this.escapeHtml(model.modelName)}">
            ${this.escapeHtml(model.modelName)}
          </div>
          <span class="model-type-badge ${badgeClass}">${typeLabel}</span>
        </div>
        
        <div class="model-stats">
          <div class="stat-item">
            <div class="stat-label">总额度</div>
            <div class="stat-value">${data.total || 0}</div>
          </div>
          <div class="stat-item">
            <div class="stat-label">已使用</div>
            <div class="stat-value">${data.used || 0}</div>
          </div>
          <div class="stat-item">
            <div class="stat-label">剩余</div>
            <div class="stat-value ${data.remaining > 0 ? 'positive' : 'negative'}">
              ${data.remaining || 0}
            </div>
          </div>
        </div>
        
        <div class="progress-section">
          <div class="progress-header">
            <span class="progress-label">使用率</span>
            <span class="progress-percent ${usageClass}">${usageRate}%</span>
          </div>
          <div class="progress-bar-container">
            <div class="progress-bar ${usageClass}" style="width: ${Math.min(usageRate, 100)}%"></div>
          </div>
        </div>
        
        <div class="model-info">
          <div class="info-item">
            <span class="info-label">有效期</span>
            <span class="info-value">${validPeriod}</span>
          </div>
          <div class="info-item">
            <span class="info-label">剩余时间</span>
            <span class="info-value">${data.remainsTime || '-'}</span>
          </div>
        </div>
      </div>
    `;
  }

  getUsageClass(rate) {
    if (rate >= 80) return 'danger';
    if (rate >= 50) return 'warning';
    return 'success';
  }

  getStatusClass(rate, total) {
    if (!total || total <= 0) return 'empty';
    if (rate >= 80) return 'danger';
    if (rate >= 50) return 'warning';
    return 'success';
  }

  hideAllSections() {
    this.loadingSection.style.display = 'none';
    this.errorSection.style.display = 'none';
    this.resultsSection.style.display = 'none';
    this.refreshBtn.style.display = 'none';
  }

  showError(message) {
    this.hideAllSections();
    this.errorSection.style.display = 'block';
    this.errorMessage.textContent = message;
  }

  showKeyStatus(message, type, icon) {
    this.keyStatus.style.display = 'flex';
    this.keyStatus.className = `key-status ${type}`;
    this.keyStatus.querySelector('.status-icon').textContent = icon;
    this.keyStatus.querySelector('.status-text').textContent = message;
  }

  hideKeyStatus() {
    this.keyStatus.style.display = 'none';
  }

  escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
}

console.log('等待 DOMContentLoaded...');

document.addEventListener('DOMContentLoaded', () => {
  console.log('DOMContentLoaded 触发，创建 App 实例');
  new App();
});

console.log('renderer.js 加载完成');
