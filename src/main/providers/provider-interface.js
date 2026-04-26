class ProviderInterface {
  constructor() {
    if (this.constructor === ProviderInterface) {
      throw new Error('ProviderInterface 是抽象类，不能直接实例化');
    }
  }

  getProviderInfo() {
    throw new Error('getProviderInfo() 必须被实现');
  }

  async queryQuota(apiKey) {
    throw new Error('queryQuota(apiKey) 必须被实现');
  }

  formatQuotaData(rawData) {
    throw new Error('formatQuotaData(rawData) 必须被实现');
  }
}

module.exports = ProviderInterface;
