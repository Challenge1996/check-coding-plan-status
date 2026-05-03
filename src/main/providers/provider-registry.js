const MiniMaxProvider = require('./minimax-provider');

class ProviderRegistry {
  constructor() {
    this.providers = new Map();
    this._registerDefaultProviders();
  }

  _registerDefaultProviders() {
    this.register(new MiniMaxProvider());
  }

  register(provider) {
    const info = provider.getProviderInfo();
    if (!info || !info.id) {
      throw new Error('Provider 必须提供有效的 id');
    }
    this.providers.set(info.id, provider);
    console.log(`已注册厂商: ${info.name}`);
  }

  getProvider(providerId) {
    const provider = this.providers.get(providerId);
    if (!provider) {
      throw new Error(`未找到厂商: ${providerId}`);
    }
    return provider;
  }

  getAllProviders() {
    return Array.from(this.providers.values()).map(provider => provider.getProviderInfo());
  }

  getProviderInfo(providerId) {
    const provider = this.getProvider(providerId);
    return provider.getProviderInfo();
  }

  getTableColumns(providerId) {
    const provider = this.getProvider(providerId);
    return provider.getTableColumns();
  }

  formatTableData(providerId, queryResult) {
    const provider = this.getProvider(providerId);
    return provider.formatTableData(queryResult);
  }

  async queryQuota(providerId, apiKey) {
    const provider = this.getProvider(providerId);
    return await provider.queryQuota(apiKey);
  }
}

const registry = new ProviderRegistry();
module.exports = registry;
