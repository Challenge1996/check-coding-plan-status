const { app } = require('electron');
const path = require('path');
const fs = require('fs').promises;

const SERVICE_NAME = 'CodingPlanChecker';
const CONFIG_FILE_NAME = 'coding-plan-checker-config.json';

let keytar = null;
let useKeytar = true;

try {
  keytar = require('keytar');
  console.log('keytar 加载成功');
} catch (error) {
  console.warn('keytar 加载失败，将使用本地配置文件作为备选:', error.message);
  useKeytar = false;
}

class KeyStore {
  constructor() {
    this.serviceName = SERVICE_NAME;
    this._configPath = null;
    this._configCache = null;
  }

  _getConfigPath() {
    if (!this._configPath) {
      const userDataPath = app.getPath('userData');
      this._configPath = path.join(userDataPath, CONFIG_FILE_NAME);
      console.log('配置文件路径:', this._configPath);
    }
    return this._configPath;
  }

  async _loadConfig() {
    if (this._configCache) {
      return this._configCache;
    }

    try {
      const configPath = this._getConfigPath();
      const data = await fs.readFile(configPath, 'utf-8');
      this._configCache = JSON.parse(data);
      return this._configCache;
    } catch (error) {
      if (error.code === 'ENOENT') {
        this._configCache = { apiKeys: {} };
        return this._configCache;
      }
      console.error('加载配置文件失败:', error.message);
      return { apiKeys: {} };
    }
  }

  async _saveConfig(config) {
    try {
      this._configCache = config;
      const configPath = this._getConfigPath();
      await fs.writeFile(configPath, JSON.stringify(config, null, 2), 'utf-8');
      return true;
    } catch (error) {
      console.error('保存配置文件失败:', error.message);
      return false;
    }
  }

  _getAccountName(providerId) {
    return `api-key-${providerId}`;
  }

  async _saveToKeytar(providerId, apiKey) {
    if (!keytar) return false;
    try {
      const account = this._getAccountName(providerId);
      await keytar.setPassword(this.serviceName, account, apiKey);
      console.log(`[keytar] 已保存 ${providerId} 的 API Key`);
      return true;
    } catch (error) {
      console.error(`[keytar] 保存失败: ${error.message}`);
      return false;
    }
  }

  async _getFromKeytar(providerId) {
    if (!keytar) return null;
    try {
      const account = this._getAccountName(providerId);
      const apiKey = await keytar.getPassword(this.serviceName, account);
      return apiKey || null;
    } catch (error) {
      console.error(`[keytar] 获取失败: ${error.message}`);
      return null;
    }
  }

  async _deleteFromKeytar(providerId) {
    if (!keytar) return false;
    try {
      const account = this._getAccountName(providerId);
      const result = await keytar.deletePassword(this.serviceName, account);
      console.log(`[keytar] 已删除 ${providerId} 的 API Key: ${result}`);
      return result;
    } catch (error) {
      console.error(`[keytar] 删除失败: ${error.message}`);
      return false;
    }
  }

  async _saveToFile(providerId, apiKey) {
    try {
      const config = await this._loadConfig();
      if (!config.apiKeys) config.apiKeys = {};
      config.apiKeys[providerId] = apiKey;
      await this._saveConfig(config);
      console.log(`[file] 已保存 ${providerId} 的 API Key`);
      return true;
    } catch (error) {
      console.error(`[file] 保存失败: ${error.message}`);
      return false;
    }
  }

  async _getFromFile(providerId) {
    try {
      const config = await this._loadConfig();
      const apiKey = config.apiKeys?.[providerId];
      return apiKey || null;
    } catch (error) {
      console.error(`[file] 获取失败: ${error.message}`);
      return null;
    }
  }

  async _deleteFromFile(providerId) {
    try {
      const config = await this._loadConfig();
      if (config.apiKeys && config.apiKeys[providerId]) {
        delete config.apiKeys[providerId];
        await this._saveConfig(config);
        console.log(`[file] 已删除 ${providerId} 的 API Key`);
        return true;
      }
      return false;
    } catch (error) {
      console.error(`[file] 删除失败: ${error.message}`);
      return false;
    }
  }

  async saveApiKey(providerId, apiKey) {
    let success = false;
    let errorMsg = '';

    if (useKeytar && keytar) {
      success = await this._saveToKeytar(providerId, apiKey);
      if (!success) {
        errorMsg = 'keytar 保存失败';
      }
    }

    if (!success) {
      success = await this._saveToFile(providerId, apiKey);
      if (!success) {
        errorMsg = errorMsg ? `${errorMsg}，文件保存也失败` : '文件保存失败';
      }
    }

    if (success) {
      return true;
    } else {
      throw new Error(`保存密钥失败: ${errorMsg}`);
    }
  }

  async getApiKey(providerId) {
    let apiKey = null;

    if (useKeytar && keytar) {
      apiKey = await this._getFromKeytar(providerId);
    }

    if (!apiKey) {
      apiKey = await this._getFromFile(providerId);
    }

    return apiKey;
  }

  async deleteApiKey(providerId) {
    const keytarResult = await this._deleteFromKeytar(providerId);
    const fileResult = await this._deleteFromFile(providerId);
    return keytarResult || fileResult;
  }

  async hasApiKey(providerId) {
    const apiKey = await this.getApiKey(providerId);
    return apiKey !== null;
  }
}

const keyStore = new KeyStore();
module.exports = keyStore;
