class ProviderInterface {
  constructor() {
    if (this.constructor === ProviderInterface) {
      throw new Error('ProviderInterface 是抽象类，不能直接实例化');
    }
  }

  getProviderInfo() {
    throw new Error('getProviderInfo() 必须被实现');
  }

  getTableColumns() {
    return [
      {
        key: 'apiKey',
        label: 'API Key',
        width: '20%',
        dataKey: 'apiKey',
        formatter: (value) => value ? value.substring(0, 8) + '...' : '-',
      },
      {
        key: 'totalQuota',
        label: '总额度',
        width: '12%',
        dataKey: 'totalQuota',
        align: 'center',
        formatter: (value) => value != null ? value.toLocaleString() : '-',
      },
      {
        key: 'usedQuota',
        label: '已用量',
        width: '12%',
        dataKey: 'usedQuota',
        align: 'center',
        formatter: (value) => value != null ? value.toLocaleString() : '-',
      },
      {
        key: 'remainingQuota',
        label: '剩余量',
        width: '12%',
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
        width: '18%',
        dataKey: 'periodTime',
        align: 'center',
        formatter: (value) => value || '-',
      },
    ];
  }

  formatTableData(queryResult) {
    if (!queryResult || !queryResult.models || queryResult.models.length === 0) {
      return [];
    }

    const rows = [];

    queryResult.models.forEach(model => {
      if (model.interval && model.interval.total > 0) {
        rows.push(this._createTableRow(model, 'interval', queryResult.queryTime));
      }
      if (model.weekly && model.weekly.total > 0) {
        rows.push(this._createTableRow(model, 'weekly', queryResult.queryTime));
      }
      if ((!model.interval || model.interval.total <= 0) && 
          (!model.weekly || model.weekly.total <= 0)) {
        rows.push(this._createTableRow(model, 'interval', queryResult.queryTime));
      }
    });

    return rows;
  }

  _createTableRow(model, type, queryTime) {
    const data = type === 'interval' ? model.interval : model.weekly;
    const typeLabel = type === 'interval' ? '周期' : '周';

    const validPeriod = data.startTime && data.endTime 
      ? `${data.startTime} ~ ${data.endTime}` 
      : '-';

    return {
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
      _raw: data,
    };
  }

  async queryQuota(apiKey) {
    throw new Error('queryQuota(apiKey) 必须被实现');
  }

  formatQuotaData(rawData) {
    throw new Error('formatQuotaData(rawData) 必须被实现');
  }
}

module.exports = ProviderInterface;
