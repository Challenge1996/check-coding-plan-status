console.log('=== preload.js 开始加载 ===');

try {
  const { contextBridge, ipcRenderer } = require('electron');
  console.log('成功加载 electron 模块');

  const electronAPI = {
    getAllProviders: async () => {
      console.log('preload: getAllProviders 被调用');
      try {
        const result = await ipcRenderer.invoke('get-all-providers');
        return result;
      } catch (error) {
        console.error('preload: getAllProviders 错误:', error);
        return { success: false, error: error.message };
      }
    },
    getProviderInfo: async (providerId) => {
      console.log('preload: getProviderInfo 被调用, providerId:', providerId);
      try {
        return await ipcRenderer.invoke('get-provider-info', providerId);
      } catch (error) {
        return { success: false, error: error.message };
      }
    },
    getTableColumns: async (providerId) => {
      console.log('preload: getTableColumns 被调用, providerId:', providerId);
      try {
        return await ipcRenderer.invoke('get-table-columns', providerId);
      } catch (error) {
        return { success: false, error: error.message };
      }
    },
    addApiKey: async (providerId, apiKey) => {
      console.log('preload: addApiKey 被调用');
      try {
        return await ipcRenderer.invoke('add-api-key', providerId, apiKey);
      } catch (error) {
        return { success: false, error: error.message };
      }
    },
    getAllApiKeys: async (providerId) => {
      console.log('preload: getAllApiKeys 被调用, providerId:', providerId);
      try {
        return await ipcRenderer.invoke('get-all-api-keys', providerId);
      } catch (error) {
        return { success: false, error: error.message };
      }
    },
    getApiKeyById: async (keyId) => {
      console.log('preload: getApiKeyById 被调用, keyId:', keyId);
      try {
        return await ipcRenderer.invoke('get-api-key-by-id', keyId);
      } catch (error) {
        return { success: false, error: error.message };
      }
    },
    deleteApiKeyById: async (keyId) => {
      console.log('preload: deleteApiKeyById 被调用, keyId:', keyId);
      try {
        return await ipcRenderer.invoke('delete-api-key-by-id', keyId);
      } catch (error) {
        return { success: false, error: error.message };
      }
    },
    hasAnyApiKey: async () => {
      try {
        return await ipcRenderer.invoke('has-any-api-key');
      } catch (error) {
        return { success: false, error: error.message };
      }
    },
    hasApiKeyByProvider: async (providerId) => {
      try {
        return await ipcRenderer.invoke('has-api-key-by-provider', providerId);
      } catch (error) {
        return { success: false, error: error.message };
      }
    },
    getResultInfo: async () => {
      try {
        return await ipcRenderer.invoke('get-result-info');
      } catch (error) {
        return { success: false, error: error.message };
      }
    },
    queryQuota: async (providerId, keyId) => {
      console.log('preload: queryQuota 被调用, providerId:', providerId, 'keyId:', keyId);
      try {
        return await ipcRenderer.invoke('query-quota', providerId, keyId);
      } catch (error) {
        console.error('preload: queryQuota 错误:', error);
        return { success: false, error: error.message };
      }
    },
    updateKeyQuotaData: async (keyId, quotaData) => {
      try {
        return await ipcRenderer.invoke('update-key-quota-data', keyId, quotaData);
      } catch (error) {
        return { success: false, error: error.message };
      }
    },
    updateKeyError: async (keyId, error) => {
      try {
        return await ipcRenderer.invoke('update-key-error', keyId, error);
      } catch (error) {
        return { success: false, error: error.message };
      }
    },
    saveApiKey: async (providerId, apiKey) => {
      console.log('preload: saveApiKey 被调用');
      try {
        return await ipcRenderer.invoke('save-api-key', providerId, apiKey);
      } catch (error) {
        return { success: false, error: error.message };
      }
    },
    getApiKey: async (keyId) => {
      try {
        return await ipcRenderer.invoke('get-api-key', keyId);
      } catch (error) {
        return { success: false, error: error.message };
      }
    },
    deleteApiKey: async (keyId) => {
      try {
        return await ipcRenderer.invoke('delete-api-key', keyId);
      } catch (error) {
        return { success: false, error: error.message };
      }
    },
    hasApiKey: async (providerId) => {
      try {
        return await ipcRenderer.invoke('has-api-key', providerId);
      } catch (error) {
        return { success: false, error: error.message };
      }
    },
  };

  console.log('准备调用 contextBridge.exposeInMainWorld');
  contextBridge.exposeInMainWorld('electronAPI', electronAPI);
  console.log('contextBridge.exposeInMainWorld 调用成功');
  
} catch (error) {
  console.error('preload.js 加载出错:', error);
  console.error('error.message:', error.message);
  console.error('error.stack:', error.stack);
}

console.log('=== preload.js 加载完成 ===');
