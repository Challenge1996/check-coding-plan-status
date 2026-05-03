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
        formatterType: 'apiKey',
      },
      {
        key: 'modelName',
        label: '模型名称',
        width: '14%',
        dataKey: 'modelName',
        formatterType: 'modelName',
      },
      {
        key: 'totalQuota',
        label: '周用总量',
        width: '10%',
        dataKey: 'totalQuota',
        align: 'center',
        formatterType: 'number',
      },
      {
        key: 'usedQuota',
        label: '已经用量',
        width: '10%',
        dataKey: 'usedQuota',
        align: 'center',
        formatterType: 'number',
      },
      {
        key: 'remainingQuota',
        label: '剩余量',
        width: '10%',
        dataKey: 'remainingQuota',
        align: 'center',
        formatterType: 'remaining',
      },
      {
        key: 'usageRate',
        label: '使用率',
        width: '12%',
        dataKey: 'usageRate',
        align: 'center',
        formatterType: 'progress',
      },
      {
        key: 'periodTime',
        label: '周期时间',
        width: '14%',
        dataKey: 'periodTime',
        align: 'center',
        formatterType: 'periodTime',
      },
      {
        key: 'actions',
        label: '操作',
        width: '14%',
        dataKey: null,
        align: 'center',
        formatterType: 'actions',
      },
    ];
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
