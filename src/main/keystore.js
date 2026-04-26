const keytar = require('keytar');
const { app } = require('electron');

const SERVICE_NAME = 'CodingPlanChecker';

class KeyStore {
  constructor() {
    this.serviceName = SERVICE_NAME;
  }

  async saveApiKey(providerId, apiKey) {
    try {
      const account = this._getAccountName(providerId);
      await keytar.setPassword(this.serviceName, account, apiKey);
      console.log(`已保存 ${providerId} 的 API Key`);
      return true;
    } catch (error) {
      console.error(`保存 API Key 失败: ${error.message}`);
      throw new Error(`保存密钥失败: ${error.message}`);
    }
  }

  async getApiKey(providerId) {
    try {
      const account = this._getAccountName(providerId);
      const apiKey = await keytar.getPassword(this.serviceName, account);
      return apiKey || null;
    } catch (error) {
      console.error(`获取 API Key 失败: ${error.message}`);
      throw new Error(`获取密钥失败: ${error.message}`);
    }
  }

  async deleteApiKey(providerId) {
    try {
      const account = this._getAccountName(providerId);
      const result = await keytar.deletePassword(this.serviceName, account);
      console.log(`已删除 ${providerId} 的 API Key: ${result}`);
      return result;
    } catch (error) {
      console.error(`删除 API Key 失败: ${error.message}`);
      throw new Error(`删除密钥失败: ${error.message}`);
    }
  }

  async hasApiKey(providerId) {
    const apiKey = await this.getApiKey(providerId);
    return apiKey !== null;
  }

  _getAccountName(providerId) {
    return `api-key-${providerId}`;
  }
}

const keyStore = new KeyStore();
module.exports = keyStore;
