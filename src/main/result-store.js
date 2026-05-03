const { app } = require('electron');
const path = require('path');
const fs = require('fs').promises;
const crypto = require('crypto');

const RESULT_FILE_NAME = 'result.json';

function generateKeyId() {
  return 'key_' + Date.now() + '_' + crypto.randomBytes(4).toString('hex');
}

class ResultStore {
  constructor() {
    this._resultPath = null;
    this._resultCache = null;
  }

  _getResultPath() {
    if (!this._resultPath) {
      const userDataPath = app.getPath('userData');
      this._resultPath = path.join(userDataPath, RESULT_FILE_NAME);
      console.log('Result 文件路径:', this._resultPath);
    }
    return this._resultPath;
  }

  async _loadResult() {
    if (this._resultCache) {
      return this._resultCache;
    }

    try {
      const resultPath = this._getResultPath();
      const data = await fs.readFile(resultPath, 'utf-8');
      this._resultCache = JSON.parse(data);
      console.log('Result 文件加载成功');
      return this._resultCache;
    } catch (error) {
      if (error.code === 'ENOENT') {
        console.log('Result 文件不存在，创建默认结构');
        this._resultCache = this._createDefaultStructure();
        await this._saveResult(this._resultCache);
        return this._resultCache;
      }
      console.error('加载 Result 文件失败:', error.message);
      this._resultCache = this._createDefaultStructure();
      return this._resultCache;
    }
  }

  async _saveResult(result) {
    try {
      this._resultCache = result;
      const resultPath = this._getResultPath();
      await fs.writeFile(resultPath, JSON.stringify(result, null, 2), 'utf-8');
      console.log('Result 文件保存成功');
      return true;
    } catch (error) {
      console.error('保存 Result 文件失败:', error.message);
      return false;
    }
  }

  _createDefaultStructure() {
    return {
      version: '1.0',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      apiKeys: [],
      lastQueryTime: null,
    };
  }

  async init() {
    return await this._loadResult();
  }

  async getAllApiKeys() {
    const result = await this._loadResult();
    return result.apiKeys || [];
  }

  async getApiKeysByProvider(providerId) {
    const allKeys = await this.getAllApiKeys();
    if (!providerId || providerId === 'all') {
      return allKeys;
    }
    return allKeys.filter(key => key.providerId === providerId);
  }

  async addApiKey(providerId, apiKey) {
    if (!providerId || !apiKey || apiKey.trim() === '') {
      throw new Error('厂商和 API Key 不能为空');
    }

    const keyId = generateKeyId();
    const now = new Date().toISOString();

    const newKey = {
      keyId: keyId,
      providerId: providerId,
      apiKey: apiKey.trim(),
      createdAt: now,
      updatedAt: now,
      quotaData: null,
      lastQueryTime: null,
      lastError: null,
    };

    const result = await this._loadResult();
    result.apiKeys = result.apiKeys || [];
    result.apiKeys.push(newKey);
    result.updatedAt = now;

    await this._saveResult(result);
    return newKey;
  }

  async deleteApiKey(keyId) {
    const result = await this._loadResult();
    const initialLength = result.apiKeys ? result.apiKeys.length : 0;

    if (result.apiKeys) {
      result.apiKeys = result.apiKeys.filter(key => key.keyId !== keyId);
    }

    if (result.apiKeys.length !== initialLength) {
      result.updatedAt = new Date().toISOString();
      await this._saveResult(result);
      return true;
    }

    return false;
  }

  async updateQuotaData(keyId, quotaData) {
    const result = await this._loadResult();
    const now = new Date().toISOString();

    if (result.apiKeys) {
      const keyIndex = result.apiKeys.findIndex(key => key.keyId === keyId);
      if (keyIndex !== -1) {
        result.apiKeys[keyIndex].quotaData = quotaData;
        result.apiKeys[keyIndex].lastQueryTime = now;
        result.apiKeys[keyIndex].lastError = null;
        result.apiKeys[keyIndex].updatedAt = now;
        result.updatedAt = now;
        result.lastQueryTime = now;
        await this._saveResult(result);
        return true;
      }
    }

    return false;
  }

  async updateError(keyId, error) {
    const result = await this._loadResult();
    const now = new Date().toISOString();

    if (result.apiKeys) {
      const keyIndex = result.apiKeys.findIndex(key => key.keyId === keyId);
      if (keyIndex !== -1) {
        result.apiKeys[keyIndex].lastError = error;
        result.apiKeys[keyIndex].lastQueryTime = now;
        result.apiKeys[keyIndex].updatedAt = now;
        result.updatedAt = now;
        await this._saveResult(result);
        return true;
      }
    }

    return false;
  }

  async getApiKeyById(keyId) {
    const allKeys = await this.getAllApiKeys();
    return allKeys.find(key => key.keyId === keyId) || null;
  }

  async hasAnyApiKey() {
    const allKeys = await this.getAllApiKeys();
    return allKeys.length > 0;
  }

  async hasApiKeyByProvider(providerId) {
    const keys = await this.getApiKeysByProvider(providerId);
    return keys.length > 0;
  }

  async getResultInfo() {
    const result = await this._loadResult();
    return {
      version: result.version,
      createdAt: result.createdAt,
      updatedAt: result.updatedAt,
      apiKeysCount: result.apiKeys ? result.apiKeys.length : 0,
      lastQueryTime: result.lastQueryTime,
    };
  }

  async exportToJSON() {
    const result = await this._loadResult();
    return JSON.stringify(result, null, 2);
  }

  async importFromJSON(jsonString) {
    try {
      const data = JSON.parse(jsonString);
      if (!data.apiKeys || !Array.isArray(data.apiKeys)) {
        throw new Error('无效的 JSON 格式，缺少 apiKeys 数组');
      }
      
      data.version = data.version || '1.0';
      data.createdAt = data.createdAt || new Date().toISOString();
      data.updatedAt = new Date().toISOString();
      
      await this._saveResult(data);
      return true;
    } catch (error) {
      console.error('导入 JSON 失败:', error);
      throw error;
    }
  }
}

const resultStore = new ResultStore();
module.exports = resultStore;
