const { app } = require('electron');
const path = require('path');
const fs = require('fs').promises;
const crypto = require('crypto');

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

function generateKeyId() {
  return 'key_' + Date.now() + '_' + crypto.randomBytes(4).toString('hex');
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
        this._configCache = { apiKeys: {}, keyMetadata: {} };
        return this._configCache;
      }
      console.error('加载配置文件失败:', error.message);
      return { apiKeys: {}, keyMetadata: {} };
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

  _getAccountName(keyId) {
    return `api-key-${keyId}`;
  }

  async _saveToKeytar(keyId, apiKey) {
    if (!keytar) return false;
    try {
      const account = this._getAccountName(keyId);
      await keytar.setPassword(this.serviceName, account, apiKey);
      console.log(`[keytar] 已保存 Key ID: ${keyId}`);
      return true;
    } catch (error) {
      console.error(`[keytar] 保存失败: ${error.message}`);
      return false;
    }
  }

  async _getFromKeytar(keyId) {
    if (!keytar) return null;
    try {
      const account = this._getAccountName(keyId);
      const apiKey = await keytar.getPassword(this.serviceName, account);
      return apiKey || null;
    } catch (error) {
      console.error(`[keytar] 获取失败: ${error.message}`);
      return null;
    }
  }

  async _deleteFromKeytar(keyId) {
    if (!keytar) return false;
    try {
      const account = this._getAccountName(keyId);
      const result = await keytar.deletePassword(this.serviceName, account);
      console.log(`[keytar] 已删除 Key ID: ${keyId}, 结果: ${result}`);
      return result;
    } catch (error) {
      console.error(`[keytar] 删除失败: ${error.message}`);
      return false;
    }
  }

  async _saveToFile(keyId, apiKey, providerId) {
    try {
      const config = await this._loadConfig();
      if (!config.apiKeys) config.apiKeys = {};
      if (!config.keyMetadata) config.keyMetadata = {};
      
      config.apiKeys[keyId] = apiKey;
      config.keyMetadata[keyId] = {
        providerId: providerId,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      
      await this._saveConfig(config);
      console.log(`[file] 已保存 Key ID: ${keyId}`);
      return true;
    } catch (error) {
      console.error(`[file] 保存失败: ${error.message}`);
      return false;
    }
  }

  async _getFromFile(keyId) {
    try {
      const config = await this._loadConfig();
      const apiKey = config.apiKeys?.[keyId];
      return apiKey || null;
    } catch (error) {
      console.error(`[file] 获取失败: ${error.message}`);
      return null;
    }
  }

  async _deleteFromFile(keyId) {
    try {
      const config = await this._loadConfig();
      if (config.apiKeys && config.apiKeys[keyId]) {
        delete config.apiKeys[keyId];
      }
      if (config.keyMetadata && config.keyMetadata[keyId]) {
        delete config.keyMetadata[keyId];
      }
      await this._saveConfig(config);
      console.log(`[file] 已删除 Key ID: ${keyId}`);
      return true;
    } catch (error) {
      console.error(`[file] 删除失败: ${error.message}`);
      return false;
    }
  }

  async addApiKey(providerId, apiKey) {
    const keyId = generateKeyId();
    let success = false;

    if (useKeytar && keytar) {
      success = await this._saveToKeytar(keyId, apiKey);
    }

    if (!success) {
      success = await this._saveToFile(keyId, apiKey, providerId);
    }

    if (!useKeytar || !keytar) {
      await this._saveToFile(keyId, apiKey, providerId);
    } else {
      const config = await this._loadConfig();
      if (!config.keyMetadata) config.keyMetadata = {};
      config.keyMetadata[keyId] = {
        providerId: providerId,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      await this._saveConfig(config);
    }

    return {
      success: true,
      keyId: keyId,
      providerId: providerId,
    };
  }

  async getApiKey(keyId) {
    let apiKey = null;

    if (useKeytar && keytar) {
      apiKey = await this._getFromKeytar(keyId);
    }

    if (!apiKey) {
      apiKey = await this._getFromFile(keyId);
    }

    return apiKey;
  }

  async deleteApiKey(keyId) {
    const keytarResult = await this._deleteFromKeytar(keyId);
    const fileResult = await this._deleteFromFile(keyId);
    return keytarResult || fileResult;
  }

  async getAllApiKeysByProvider(providerId) {
    const config = await this._loadConfig();
    const keys = [];

    if (config.keyMetadata) {
      for (const [keyId, metadata] of Object.entries(config.keyMetadata)) {
        if (metadata.providerId === providerId) {
          const apiKey = await this.getApiKey(keyId);
          keys.push({
            keyId: keyId,
            providerId: metadata.providerId,
            apiKey: apiKey,
            createdAt: metadata.createdAt,
            updatedAt: metadata.updatedAt,
            quotaData: metadata.quotaData || null,
            lastQueryTime: metadata.lastQueryTime || null,
            lastError: metadata.lastError || null,
          });
        }
      }
    }

    return keys;
  }

  async updateKeyQuotaData(keyId, quotaData) {
    const config = await this._loadConfig();
    if (config.keyMetadata && config.keyMetadata[keyId]) {
      config.keyMetadata[keyId].quotaData = quotaData;
      config.keyMetadata[keyId].lastQueryTime = new Date().toISOString();
      config.keyMetadata[keyId].lastError = null;
      await this._saveConfig(config);
      return true;
    }
    return false;
  }

  async updateKeyError(keyId, error) {
    const config = await this._loadConfig();
    if (config.keyMetadata && config.keyMetadata[keyId]) {
      config.keyMetadata[keyId].lastError = error;
      config.keyMetadata[keyId].lastQueryTime = new Date().toISOString();
      await this._saveConfig(config);
      return true;
    }
    return false;
  }

  async hasAnyApiKey(providerId) {
    const keys = await this.getAllApiKeysByProvider(providerId);
    return keys.length > 0;
  }

  async migrateLegacyKey(providerId) {
    const config = await this._loadConfig();
    const legacyKey = config.apiKeys?.[providerId];
    
    if (legacyKey) {
      const result = await this.addApiKey(providerId, legacyKey);
      
      delete config.apiKeys[providerId];
      await this._saveConfig(config);
      
      console.log(`[migrate] 已迁移旧的 API Key 到新格式: ${result.keyId}`);
      return result;
    }
    
    return null;
  }
}

const keyStore = new KeyStore();
module.exports = keyStore;
