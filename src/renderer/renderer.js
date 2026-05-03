console.log('=== renderer.js 加载 ===');
console.log('window.electronAPI 存在吗?:', typeof window.electronAPI !== 'undefined');

const electronAPI = window.electronAPI;

class App {
  constructor() {
    console.log('=== App 构造函数 ===');
    
    this.currentProviderId = null;
    this.currentProviderInfo = null;
    this.currentTableColumns = [];
    this.providersList = [];
    this.apiKeysData = new Map();
    this.queryResults = new Map();
    this.isQuerying = false;
    this.queryingKeyIds = new Set();
    
    this.initElements();
    this.initEventListeners();
    this.init();
  }

  initElements() {
    console.log('initElements');
    
    this.providerSelect = document.getElementById('provider-select');
    this.addKeyBtn = document.getElementById('add-key-btn');
    this.batchQueryBtn = document.getElementById('batch-query-btn');
    
    this.tableHeaderRow = document.getElementById('table-header-row');
    this.tableBody = document.getElementById('table-body');
    
    this.statusIndicator = document.getElementById('status-indicator');
    this.statusText = document.getElementById('status-text');
    this.errorContainer = document.getElementById('error-container');
    this.errorMessage = document.getElementById('error-message');
    this.closeErrorBtn = document.getElementById('close-error-btn');
    
    this.addKeyModal = document.getElementById('add-key-modal');
    this.modalProviderSelect = document.getElementById('modal-provider-select');
    this.newApiKeyInput = document.getElementById('new-api-key-input');
    this.apiKeyLabel = document.getElementById('api-key-label');
    this.toggleVisibilityBtn = document.getElementById('toggle-visibility-btn');
    this.closeModalBtn = document.getElementById('close-modal-btn');
    this.cancelAddBtn = document.getElementById('cancel-add-btn');
    this.confirmAddBtn = document.getElementById('confirm-add-btn');
    
    this.addKeyBtn.disabled = true;
    this.batchQueryBtn.disabled = true;
  }

  initEventListeners() {
    console.log('initEventListeners');
    
    this.providerSelect.addEventListener('change', (e) => this.onProviderChange(e.target.value));
    this.addKeyBtn.addEventListener('click', () => this.openAddKeyModal());
    this.batchQueryBtn.addEventListener('click', () => this.batchQueryQuota());
    
    this.toggleVisibilityBtn.addEventListener('click', () => this.toggleApiKeyVisibility());
    this.closeModalBtn.addEventListener('click', () => this.closeAddKeyModal());
    this.cancelAddBtn.addEventListener('click', () => this.closeAddKeyModal());
    this.confirmAddBtn.addEventListener('click', () => this.confirmAddKey());
    this.newApiKeyInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        this.confirmAddKey();
      }
    });
    
    this.closeErrorBtn.addEventListener('click', () => this.hideError());
    
    this.addKeyModal.addEventListener('click', (e) => {
      if (e.target.classList.contains('modal-overlay')) {
        this.closeAddKeyModal();
      }
    });
    
    this.tableBody.addEventListener('click', (e) => {
      const target = e.target.closest('button');
      if (!target) return;
      
      const keyId = target.getAttribute('data-key-id');
      if (!keyId) return;
      
      if (target.classList.contains('query-single-btn')) {
        this.singleQueryQuota(keyId);
      } else if (target.classList.contains('delete-key-btn')) {
        this.deleteApiKey(keyId);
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
        this.providersList = result.data;
        
        this.providerSelect.innerHTML = '<option value="">-- 请选择厂商 --</option>';
        this.modalProviderSelect.innerHTML = '<option value="">-- 请选择厂商 --</option>';
        
        result.data.forEach(provider => {
          console.log('添加厂商选项:', provider);
          
          const option1 = document.createElement('option');
          option1.value = provider.id;
          option1.textContent = provider.displayName || provider.name;
          this.providerSelect.appendChild(option1);
          
          const option2 = document.createElement('option');
          option2.value = provider.id;
          option2.textContent = provider.displayName || provider.name;
          this.modalProviderSelect.appendChild(option2);
        });
        
        console.log('下拉列表现在有', this.providerSelect.options.length, '个选项');
        
        this.addKeyBtn.disabled = false;
        
        await this.loadAllApiKeys();
        
      } else {
        console.error('厂商列表为空:', result);
        this.showError('未找到可用的厂商配置: ' + (result.error || '数据为空'));
      }
    } catch (error) {
      console.error('加载厂商列表异常:', error);
      this.showError('加载厂商列表失败: ' + error.message);
    }
  }

  async loadAllApiKeys() {
    console.log('loadAllApiKeys 开始');
    
    try {
      const result = await electronAPI.getAllApiKeys('all');
      console.log('getAllApiKeys 结果:', result);
      
      if (result.success && result.data) {
        this.apiKeysData.clear();
        this.queryResults.clear();
        
        result.data.forEach(keyData => {
          this.apiKeysData.set(keyData.keyId, keyData);
          if (keyData.quotaData) {
            this.queryResults.set(keyData.keyId, keyData.quotaData);
          }
        });
        
        if (this.apiKeysData.size > 0) {
          this.setStatus('idle', `已加载 ${this.apiKeysData.size} 个 API Key，请选择厂商筛选`);
        } else {
          this.setStatus('idle', '就绪，请添加 API Key');
        }
      }
    } catch (error) {
      console.error('加载 API Keys 失败:', error);
      this.showError('加载 API Keys 失败: ' + error.message);
    }
  }

  async onProviderChange(providerId) {
    console.log('onProviderChange:', providerId);
    
    this.hideError();
    this.currentProviderId = null;
    this.currentProviderInfo = null;
    this.currentTableColumns = [];
    
    this.batchQueryBtn.disabled = true;
    
    if (!providerId) {
      this.apiKeysData.clear();
      this.queryResults.clear();
      this.renderEmptyTable();
      this.setStatus('idle', '请选择厂商');
      return;
    }

    this.currentProviderId = providerId;

    try {
      const infoResult = await electronAPI.getProviderInfo(providerId);
      console.log('getProviderInfo 结果:', infoResult);
      
      if (infoResult.success) {
        this.currentProviderInfo = infoResult.data;
        this.apiKeyLabel.textContent = (infoResult.data.apiKeyLabel || 'API Key') + '：';
        this.newApiKeyInput.placeholder = `请输入${infoResult.data.displayName || infoResult.data.name}的` + (infoResult.data.apiKeyLabel || 'API Key');
      }

      const columnsResult = await electronAPI.getTableColumns(providerId);
      console.log('getTableColumns 结果:', columnsResult);
      
      if (columnsResult.success) {
        this.currentTableColumns = columnsResult.data;
        this.renderTableHeader();
      }

      const keysResult = await electronAPI.getAllApiKeys(providerId);
      console.log('getAllApiKeys 结果:', keysResult);
      
      this.apiKeysData.clear();
      this.queryResults.clear();
      
      if (keysResult.success && keysResult.data) {
        keysResult.data.forEach(keyData => {
          this.apiKeysData.set(keyData.keyId, keyData);
          if (keyData.quotaData) {
            this.queryResults.set(keyData.keyId, keyData.quotaData);
          }
        });
      }

      this.batchQueryBtn.disabled = this.apiKeysData.size === 0;
      
      this.renderTableBody();
      
      if (this.apiKeysData.size > 0) {
        this.setStatus('idle', `已加载 ${this.apiKeysData.size} 个 API Key`);
      } else {
        this.setStatus('idle', '就绪，请添加 API Key');
      }

    } catch (error) {
      console.error('加载厂商信息失败:', error);
      this.showError('加载厂商信息失败: ' + error.message);
    }
  }

  renderTableHeader() {
    this.tableHeaderRow.innerHTML = '';
    
    this.currentTableColumns.forEach(col => {
      const th = document.createElement('th');
      th.textContent = col.label;
      th.style.width = col.width || 'auto';
      if (col.align === 'center') {
        th.style.textAlign = 'center';
      }
      this.tableHeaderRow.appendChild(th);
    });
  }

  renderTableBody() {
    this.tableBody.innerHTML = '';
    
    if (this.apiKeysData.size === 0) {
      this.renderEmptyTable();
      return;
    }

    const allRows = [];
    
    this.apiKeysData.forEach((keyData, keyId) => {
      const queryResult = this.queryResults.get(keyId);
      
      if (queryResult && queryResult.models && queryResult.models.length > 0) {
        const tableData = this.formatTableData(queryResult, keyData, keyId);
        tableData.forEach(row => allRows.push(row));
      } else {
        allRows.push({
          keyId: keyId,
          apiKey: keyData.apiKey,
          providerId: keyData.providerId,
          isQuerying: this.queryingKeyIds.has(keyId),
          hasError: !!keyData.lastError,
          error: keyData.lastError,
          isPlaceholder: true,
        });
      }
    });

    if (allRows.length === 0) {
      this.renderEmptyTable();
      return;
    }

    allRows.forEach(rowData => {
      const tr = document.createElement('tr');
      
      if (rowData.isPlaceholder) {
        const colSpan = this.currentTableColumns.length > 0 ? this.currentTableColumns.length : 8;
        const td = document.createElement('td');
        td.colSpan = colSpan;
        td.style.textAlign = 'center';
        td.style.padding = '2rem';
        td.style.color = 'var(--text-secondary)';
        
        if (rowData.isQuerying) {
          td.innerHTML = `<span style="display: flex; align-items: center; justify-content: center; gap: 0.5rem;">
            <span class="status-indicator loading" style="display: inline-block; margin: 0;"></span>
            查询中... (Key: ${this.maskKey(rowData.apiKey)})
          </span>`;
        } else if (rowData.hasError) {
          td.innerHTML = `<span style="color: var(--danger-color);">
            查询失败 (Key: ${this.maskKey(rowData.apiKey)}): ${this.escapeHtml(rowData.error)}
          </span>`;
        } else {
          const providerName = this.getProviderDisplayName(rowData.providerId);
          td.innerHTML = `厂商: ${providerName} | Key: ${this.maskKey(rowData.apiKey)} - 尚未查询`;
        }
        
        tr.appendChild(td);
      } else {
        this.currentTableColumns.forEach(col => {
          const td = document.createElement('td');
          
          if (col.align === 'center') {
            td.style.textAlign = 'center';
          }
          
          if (col.isAction) {
            td.innerHTML = this.renderActionCell(rowData, rowData.keyId);
            td.classList.add('action-cell');
          } else {
            const value = col.dataKey ? rowData[col.dataKey] : null;
            if (col.formatter && typeof col.formatter === 'function') {
              td.innerHTML = this.executeFormatter(col.formatter, value, rowData, rowData.keyId);
            } else {
              td.textContent = value != null ? value : '-';
            }
          }
          
          tr.appendChild(td);
        });
      }
      
      this.tableBody.appendChild(tr);
    });
  }

  getProviderDisplayName(providerId) {
    const provider = this.providersList.find(p => p.id === providerId);
    return provider ? (provider.displayName || provider.name) : providerId;
  }

  renderEmptyTable() {
    const colSpan = this.currentTableColumns.length > 0 ? this.currentTableColumns.length : 9;
    this.tableBody.innerHTML = `
      <tr class="empty-row">
        <td colspan="${colSpan}" class="empty-cell">无可用数据</td>
      </tr>
    `;
  }

  renderActionCell(rowData, keyId) {
    const isQuerying = this.queryingKeyIds.has(keyId);
    
    return `
      <div class="action-buttons" data-key-id="${keyId}">
        <button class="btn btn-info btn-sm query-single-btn" data-key-id="${keyId}" title="查询" ${isQuerying ? 'disabled' : ''}>
          ${isQuerying ? '⏳ 查询中' : '🔍 查询'}
        </button>
        <button class="btn btn-danger btn-sm delete-key-btn" data-key-id="${keyId}" title="删除" ${isQuerying ? 'disabled' : ''}>
          🗑️ 删除
        </button>
      </div>
    `;
  }

  formatTableData(queryResult, keyData, keyId) {
    if (!queryResult || !queryResult.models || queryResult.models.length === 0) {
      return [];
    }

    const rows = [];

    queryResult.models.forEach(model => {
      if (model.interval && model.interval.total > 0) {
        rows.push(this.createTableRow(model, 'interval', queryResult.queryTime, keyData.apiKey, keyId));
      }
      if (model.weekly && model.weekly.total > 0) {
        rows.push(this.createTableRow(model, 'weekly', queryResult.queryTime, keyData.apiKey, keyId));
      }
      if ((!model.interval || model.interval.total <= 0) && 
          (!model.weekly || model.weekly.total <= 0)) {
        rows.push(this.createTableRow(model, 'interval', queryResult.queryTime, keyData.apiKey, keyId));
      }
    });

    return rows;
  }

  createTableRow(model, type, queryTime, apiKey, keyId) {
    const data = type === 'interval' ? model.interval : model.weekly;
    const typeLabel = type === 'interval' ? '周期' : '周';

    const validPeriod = data.startTime && data.endTime 
      ? `${data.startTime} ~ ${data.endTime}` 
      : '-';

    return {
      keyId: keyId,
      apiKey: apiKey,
      modelName: model.modelName,
      type: type,
      typeLabel: typeLabel,
      totalQuota: data.total || 0,
      usedQuota: data.used || 0,
      remainingQuota: data.remaining || 0,
      usageRate: data.usageRate || 0,
      periodTime: validPeriod,
      remainsTime: data.remainsTime || '-',
      startTime: data.startTime,
      endTime: data.endTime,
      queryTime: queryTime,
    };
  }

  executeFormatter(formatter, value, row, keyId) {
    try {
      if (formatter.toString().includes('this.escapeHtml')) {
        return this.formatterWithEscape(formatter, value, row, keyId);
      }
      
      if (value == null && !row.apiKey) return '-';
      
      if (row.apiKey && formatter.toString().includes('mask')) {
        return this.maskKey(row.apiKey);
      }
      
      if (typeof value === 'number') {
        if (formatter.toString().includes('toLocaleString')) {
          return value.toLocaleString();
        }
        if (formatter.toString().includes('remaining')) {
          const formatted = value.toLocaleString();
          if (value <= 0) {
            return `<span class="remaining-negative">${formatted}</span>`;
          } else if (row.usageRate >= 80) {
            return `<span class="remaining-warning">${formatted}</span>`;
          }
          return `<span class="remaining-positive">${formatted}</span>`;
        }
        if (formatter.toString().includes('progress') || formatter.toString().includes('usageRate')) {
          let barClass = 'success';
          if (value >= 80) barClass = 'danger';
          else if (value >= 50) barClass = 'warning';
          
          return `
            <div class="progress-bar-inline">
              <div class="progress-bar-small">
                <div class="progress-fill ${barClass}" style="width: ${Math.min(value, 100)}%"></div>
              </div>
              <span>${value}%</span>
            </div>
          `;
        }
        return value.toLocaleString();
      }
      
      if (formatter.toString().includes('type-badge') || formatter.toString().includes('modelName')) {
        const typeBadge = row.typeLabel ? `<span class="type-badge type-${row.type}">${this.escapeHtml(row.typeLabel)}</span>` : '';
        return `
          <div style="display: flex; flex-direction: column; gap: 2px;">
            <span title="${this.escapeHtml(value || '-')}">${this.escapeHtml(value || '-')}</span>
            ${typeBadge}
          </div>
        `;
      }
      
      if (formatter.toString().includes('periodTime') || formatter.toString().includes('remainsTime')) {
        const remainsTime = row.remainsTime || '-';
        return `
          <div style="display: flex; flex-direction: column; gap: 2px;">
            <span class="time-cell" title="${this.escapeHtml(value || '-')}">${this.escapeHtml(value || '-')}</span>
            <span class="time-cell" style="font-size: 0.7rem; color: var(--text-muted);">剩余: ${this.escapeHtml(remainsTime)}</span>
          </div>
        `;
      }
      
      return value != null ? value : '-';
    } catch (e) {
      console.error('Formatter error:', e);
      return value != null ? value : '-';
    }
  }

  formatterWithEscape(formatter, value, row, keyId) {
    if (formatter.toString().includes('model-key-cell') || formatter.toString().includes('mask')) {
      return this.maskKey(row.apiKey || value);
    }
    return value != null ? value : '-';
  }

  maskKey(key) {
    if (!key) return '-';
    const masked = key.length > 12 
      ? key.substring(0, 8) + '...' + key.substring(key.length - 4)
      : key;
    return `<span class="model-key-cell" title="${this.escapeHtml(key)}">${this.escapeHtml(masked)}</span>`;
  }

  escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  toggleApiKeyVisibility() {
    const isPassword = this.newApiKeyInput.type === 'password';
    this.newApiKeyInput.type = isPassword ? 'text' : 'password';
    this.toggleVisibilityBtn.textContent = isPassword ? '🙈' : '👁️';
  }

  openAddKeyModal() {
    this.modalProviderSelect.value = '';
    this.newApiKeyInput.value = '';
    this.newApiKeyInput.type = 'password';
    this.toggleVisibilityBtn.textContent = '👁️';
    this.addKeyModal.style.display = 'flex';
    this.modalProviderSelect.focus();
  }

  closeAddKeyModal() {
    this.addKeyModal.style.display = 'none';
  }

  async confirmAddKey() {
    const providerId = this.modalProviderSelect.value;
    const apiKey = this.newApiKeyInput.value.trim();
    
    if (!providerId) {
      this.showError('请选择厂商');
      return;
    }
    
    if (!apiKey) {
      this.showError('请输入 API Key');
      return;
    }

    try {
      this.setStatus('loading', '正在保存 API Key...');
      
      const result = await electronAPI.addApiKey(providerId, apiKey);
      console.log('addApiKey result:', result);
      
      if (result.success) {
        const keyData = {
          keyId: result.data.keyId,
          providerId: providerId,
          apiKey: apiKey,
          createdAt: new Date().toISOString(),
        };
        this.apiKeysData.set(result.data.keyId, keyData);
        
        this.closeAddKeyModal();
        
        if (this.currentProviderId === providerId || !this.currentProviderId) {
          this.renderTableBody();
        }
        
        this.setStatus('success', 'API Key 添加成功');
        setTimeout(() => {
          if (this.apiKeysData.size > 0) {
            this.setStatus('idle', `已加载 ${this.apiKeysData.size} 个 API Key`);
          } else {
            this.setStatus('idle', '就绪，请添加 API Key');
          }
        }, 2000);
      } else {
        this.showError(result.error || '添加失败');
        this.setStatus('error', '添加失败');
      }
    } catch (error) {
      console.error('添加 API Key 失败:', error);
      this.showError('添加失败: ' + error.message);
      this.setStatus('error', '添加失败');
    }
  }

  async deleteApiKey(keyId) {
    if (!confirm('确定要删除这个 API Key 吗？')) {
      return;
    }

    try {
      this.setStatus('loading', '正在删除...');
      
      const result = await electronAPI.deleteApiKeyById(keyId);
      console.log('deleteApiKeyById result:', result);
      
      if (result.success) {
        this.apiKeysData.delete(keyId);
        this.queryResults.delete(keyId);
        
        this.renderTableBody();
        
        if (this.currentProviderId) {
          this.batchQueryBtn.disabled = this.apiKeysData.size === 0;
        }
        
        if (this.apiKeysData.size > 0) {
          this.setStatus('success', '删除成功');
          setTimeout(() => {
            this.setStatus('idle', `已加载 ${this.apiKeysData.size} 个 API Key`);
          }, 2000);
        } else {
          this.setStatus('success', '删除成功');
          setTimeout(() => {
            this.setStatus('idle', '就绪，请添加 API Key');
          }, 2000);
        }
      } else {
        this.showError(result.error || '删除失败');
        this.setStatus('error', '删除失败');
      }
    } catch (error) {
      console.error('删除 API Key 失败:', error);
      this.showError('删除失败: ' + error.message);
      this.setStatus('error', '删除失败');
    }
  }

  async singleQueryQuota(keyId) {
    if (this.isQuerying || this.queryingKeyIds.has(keyId)) {
      return;
    }

    const keyData = this.apiKeysData.get(keyId);
    if (!keyData) {
      this.showError('未找到 API Key 数据');
      return;
    }

    const providerId = keyData.providerId;
    if (!providerId) {
      this.showError('API Key 缺少厂商信息');
      return;
    }

    this.queryingKeyIds.add(keyId);
    this.isQuerying = true;
    this.renderTableBody();
    this.batchQueryBtn.disabled = true;
    
    this.setStatus('loading', `正在查询: ${this.maskKeyText(keyData.apiKey)}`);

    try {
      const result = await electronAPI.queryQuota(providerId, keyId);
      console.log('queryQuota result:', result);
      
      if (result.success) {
        this.queryResults.set(keyId, result.data);
        
        if (keyData) {
          keyData.quotaData = result.data;
          keyData.lastQueryTime = new Date().toISOString();
          keyData.lastError = null;
        }
        
        this.setStatus('success', '查询成功');
        setTimeout(() => {
          this.setStatus('idle', `已加载 ${this.apiKeysData.size} 个 API Key`);
        }, 2000);
      } else {
        if (keyData) {
          keyData.lastError = result.error;
          keyData.lastQueryTime = new Date().toISOString();
        }
        this.showError('查询失败: ' + result.error);
        this.setStatus('error', '查询失败');
      }
    } catch (error) {
      console.error('查询额度失败:', error);
      if (keyData) {
        keyData.lastError = error.message;
        keyData.lastQueryTime = new Date().toISOString();
      }
      this.showError('查询失败: ' + error.message);
      this.setStatus('error', '查询失败');
    } finally {
      this.queryingKeyIds.delete(keyId);
      this.isQuerying = false;
      this.batchQueryBtn.disabled = this.apiKeysData.size === 0;
      this.renderTableBody();
    }
  }

  async batchQueryQuota() {
    if (this.isQuerying) {
      return;
    }

    if (this.apiKeysData.size === 0) {
      this.showError('没有可用的 API Key');
      return;
    }

    this.isQuerying = true;
    this.addKeyBtn.disabled = true;
    this.batchQueryBtn.disabled = true;
    
    const keyIds = Array.from(this.apiKeysData.keys());
    let successCount = 0;
    let failCount = 0;
    let totalCount = keyIds.length;

    this.setStatus('loading', `批量查询中... (0/${totalCount})`);

    for (let i = 0; i < keyIds.length; i++) {
      const keyId = keyIds[i];
      const keyData = this.apiKeysData.get(keyId);
      
      this.queryingKeyIds.add(keyId);
      this.renderTableBody();
      
      this.setStatus('loading', `批量查询中... (${i + 1}/${totalCount}) - ${this.maskKeyText(keyData?.apiKey)}`);

      try {
        const result = await electronAPI.queryQuota(keyData.providerId, keyId);
        console.log('queryQuota result for', keyId, ':', result);
        
        if (result.success) {
          this.queryResults.set(keyId, result.data);
          if (keyData) {
            keyData.quotaData = result.data;
            keyData.lastQueryTime = new Date().toISOString();
            keyData.lastError = null;
          }
          successCount++;
        } else {
          if (keyData) {
            keyData.lastError = result.error;
            keyData.lastQueryTime = new Date().toISOString();
          }
          failCount++;
        }
      } catch (error) {
        console.error('查询额度失败:', error);
        if (keyData) {
          keyData.lastError = error.message;
          keyData.lastQueryTime = new Date().toISOString();
        }
        failCount++;
      } finally {
        this.queryingKeyIds.delete(keyId);
        this.renderTableBody();
      }
    }

    this.isQuerying = false;
    this.addKeyBtn.disabled = false;
    this.batchQueryBtn.disabled = false;

    if (failCount === 0) {
      this.setStatus('success', `批量查询完成 - 成功 ${successCount} 个`);
    } else {
      this.setStatus('error', `批量查询完成 - 成功 ${successCount} 个, 失败 ${failCount} 个`);
    }
    
    setTimeout(() => {
      this.setStatus('idle', `已加载 ${this.apiKeysData.size} 个 API Key`);
    }, 3000);
  }

  maskKeyText(key) {
    if (!key) return '-';
    return key.length > 12 
      ? key.substring(0, 8) + '...' + key.substring(key.length - 4)
      : key;
  }

  setStatus(type, text) {
    this.statusIndicator.className = 'status-indicator ' + type;
    this.statusText.textContent = text;
  }

  showError(message) {
    this.errorMessage.textContent = message;
    this.errorContainer.style.display = 'flex';
  }

  hideError() {
    this.errorContainer.style.display = 'none';
  }
}

console.log('等待 DOMContentLoaded...');

document.addEventListener('DOMContentLoaded', () => {
  console.log('DOMContentLoaded 触发，创建 App 实例');
  new App();
});

console.log('renderer.js 加载完成');
