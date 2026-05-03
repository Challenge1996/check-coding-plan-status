const fetch = require('node-fetch');
const ProviderInterface = require('./provider-interface');

class MiniMaxProvider extends ProviderInterface {
  constructor() {
    super();
    this.apiUrl = 'https://www.minimaxi.com/v1/api/openplatform/coding_plan/remains';
  }

  getProviderInfo() {
    return {
      id: 'minimax',
      name: 'MiniMax',
      displayName: 'MiniMax',
      apiKeyLabel: 'API Key',
      docsUrl: 'https://www.minimaxi.com/document/guides/How-to-access/API-Key',
    };
  }

  getTableColumns() {
    return [
      {
        key: 'apiKey',
        label: 'API Key',
        width: '16%',
        dataKey: 'apiKey',
        formatter: (value) => {
          if (!value) return '-';
          const masked = value.length > 12 
            ? value.substring(0, 8) + '...' + value.substring(value.length - 4)
            : value;
          return `<span class="model-key-cell" title="${this.escapeHtml(value)}">${this.escapeHtml(masked)}</span>`;
        },
      },
      {
        key: 'modelName',
        label: '模型名称',
        width: '14%',
        dataKey: 'modelName',
        formatter: (value, row) => {
          const typeBadge = row.typeLabel ? `<span class="type-badge type-${row.type}">${this.escapeHtml(row.typeLabel)}</span>` : '';
          return `
            <div style="display: flex; flex-direction: column; gap: 4px;">
              <span title="${this.escapeHtml(value || '-')}">${this.escapeHtml(value || '-')}</span>
              ${typeBadge}
            </div>
          `;
        },
      },
      {
        key: 'totalQuota',
        label: '周用总量',
        width: '10%',
        dataKey: 'totalQuota',
        align: 'center',
        formatter: (value) => value != null ? value.toLocaleString() : '-',
      },
      {
        key: 'usedQuota',
        label: '已经用量',
        width: '10%',
        dataKey: 'usedQuota',
        align: 'center',
        formatter: (value) => value != null ? value.toLocaleString() : '-',
      },
      {
        key: 'remainingQuota',
        label: '剩余量',
        width: '10%',
        dataKey: 'remainingQuota',
        align: 'center',
        formatter: (value, row) => {
          if (value == null) return '-';
          const formatted = value.toLocaleString();
          if (value <= 0) {
            return `<span class="remaining-negative">${formatted}</span>`;
          } else if (row.usageRate >= 80) {
            return `<span class="remaining-warning">${formatted}</span>`;
          }
          return `<span class="remaining-positive">${formatted}</span>`;
        },
      },
      {
        key: 'usageRate',
        label: '使用率',
        width: '12%',
        dataKey: 'usageRate',
        align: 'center',
        formatter: (value) => {
          if (value == null) return '-';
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
        },
      },
      {
        key: 'periodTime',
        label: '周期时间',
        width: '14%',
        dataKey: 'periodTime',
        align: 'center',
        formatter: (value, row) => {
          const remainsTime = row.remainsTime || '-';
          return `
            <div style="display: flex; flex-direction: column; gap: 2px;">
              <span class="time-cell" title="${this.escapeHtml(value || '-')}">${this.escapeHtml(value || '-')}</span>
              <span class="time-cell" style="font-size: 0.7rem; color: var(--text-muted);">剩余: ${this.escapeHtml(remainsTime)}</span>
            </div>
          `;
        },
      },
      {
        key: 'actions',
        label: '操作',
        width: '14%',
        dataKey: null,
        align: 'center',
        isAction: true,
        formatter: (value, row, keyId) => {
          return `
            <div class="action-buttons" data-key-id="${keyId}">
              <button class="btn btn-info btn-sm query-single-btn" data-key-id="${keyId}" title="查询">
                🔍 查询
              </button>
              <button class="btn btn-danger btn-sm delete-key-btn" data-key-id="${keyId}" title="删除">
                🗑️ 删除
              </button>
            </div>
          `;
        },
      },
    ];
  }

  escapeHtml(text) {
    if (!text) return '';
    const div = document ? document.createElement('div') : { innerHTML: '' };
    div.textContent = text;
    return div.innerHTML;
  }

  async queryQuota(apiKey) {
    try {
      const response = await fetch(this.apiUrl, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();
      
      if (data.base_resp && data.base_resp.status_code !== 0) {
        throw new Error(data.base_resp.status_msg || '查询失败');
      }

      return this.formatQuotaData(data);
    } catch (error) {
      if (error.message.includes('fetch')) {
        throw new Error('网络请求失败，请检查网络连接');
      }
      throw error;
    }
  }

  formatQuotaData(rawData) {
    const modelRemains = rawData.model_remains || [];
    
    const formattedModels = modelRemains.map((model) => {
      const intervalUsageRate = model.current_interval_total_count > 0 
        ? Math.round((model.current_interval_usage_count / model.current_interval_total_count) * 100)
        : 0;
      
      const weeklyUsageRate = model.current_weekly_total_count > 0
        ? Math.round((model.current_weekly_usage_count / model.current_weekly_total_count) * 100)
        : 0;

      return {
        modelName: model.model_name,
        interval: {
          total: model.current_interval_total_count,
          used: model.current_interval_usage_count,
          remaining: model.current_interval_total_count - model.current_interval_usage_count,
          usageRate: intervalUsageRate,
          startTime: this.formatTimestamp(model.start_time),
          endTime: this.formatTimestamp(model.end_time),
          remainsTime: this.formatRemainsTime(model.remains_time),
        },
        weekly: {
          total: model.current_weekly_total_count,
          used: model.current_weekly_usage_count,
          remaining: model.current_weekly_total_count - model.current_weekly_usage_count,
          usageRate: weeklyUsageRate,
          startTime: this.formatTimestamp(model.weekly_start_time),
          endTime: this.formatTimestamp(model.weekly_end_time),
          remainsTime: this.formatRemainsTime(model.weekly_remains_time),
        },
      };
    });

    return {
      provider: 'minimax',
      queryTime: new Date().toISOString(),
      models: formattedModels,
    };
  }

  formatTimestamp(timestamp) {
    if (!timestamp) return null;
    const date = new Date(timestamp);
    return date.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  formatRemainsTime(remainsTime) {
    if (!remainsTime || remainsTime <= 0) return '已过期';
    
    const seconds = Math.floor(remainsTime / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) {
      return `${days}天 ${hours % 24}小时`;
    } else if (hours > 0) {
      return `${hours}小时 ${minutes % 60}分钟`;
    } else if (minutes > 0) {
      return `${minutes}分钟`;
    } else {
      return `${seconds}秒`;
    }
  }
}

module.exports = MiniMaxProvider;
