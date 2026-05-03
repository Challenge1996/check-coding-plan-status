const { ipcMain } = require('electron');
const { providerRegistry } = require('./providers');
const keyStore = require('./keystore');

function setupIpcHandlers() {
  ipcMain.handle('get-all-providers', async () => {
    try {
      const providers = providerRegistry.getAllProviders();
      return { success: true, data: providers };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('get-provider-info', async (event, providerId) => {
    try {
      const info = providerRegistry.getProviderInfo(providerId);
      const hasKey = await keyStore.hasAnyApiKey(providerId);
      return { success: true, data: { ...info, hasApiKey: hasKey } };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('get-table-columns', async (event, providerId) => {
    try {
      const columns = providerRegistry.getTableColumns(providerId);
      return { success: true, data: columns };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('add-api-key', async (event, providerId, apiKey) => {
    try {
      if (!apiKey || apiKey.trim() === '') {
        return { success: false, error: 'API Key 不能为空' };
      }
      const result = await keyStore.addApiKey(providerId, apiKey.trim());
      return { success: true, data: result };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('get-all-api-keys', async (event, providerId) => {
    try {
      const keys = await keyStore.getAllApiKeysByProvider(providerId);
      return { success: true, data: keys };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('delete-api-key-by-id', async (event, keyId) => {
    try {
      const result = await keyStore.deleteApiKey(keyId);
      return { success: true, data: result };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('save-api-key', async (event, providerId, apiKey) => {
    try {
      if (!apiKey || apiKey.trim() === '') {
        return { success: false, error: 'API Key 不能为空' };
      }
      const result = await keyStore.addApiKey(providerId, apiKey.trim());
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('get-api-key', async (event, keyId) => {
    try {
      const apiKey = await keyStore.getApiKey(keyId);
      return { success: true, data: apiKey };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('delete-api-key', async (event, keyId) => {
    try {
      const result = await keyStore.deleteApiKey(keyId);
      return { success: true, data: result };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('has-api-key', async (event, providerId) => {
    try {
      const hasKey = await keyStore.hasAnyApiKey(providerId);
      return { success: true, data: hasKey };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('query-quota', async (event, providerId, keyId) => {
    try {
      let apiKey = null;
      
      if (keyId) {
        apiKey = await keyStore.getApiKey(keyId);
      }
      
      if (!apiKey) {
        return { success: false, error: '未找到 API Key' };
      }

      const result = await providerRegistry.queryQuota(providerId, apiKey);
      
      if (keyId) {
        await keyStore.updateKeyQuotaData(keyId, result);
      }
      
      return { success: true, data: result };
    } catch (error) {
      console.error('查询额度失败:', error);
      if (keyId) {
        await keyStore.updateKeyError(keyId, error.message);
      }
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('update-key-quota-data', async (event, keyId, quotaData) => {
    try {
      const result = await keyStore.updateKeyQuotaData(keyId, quotaData);
      return { success: true, data: result };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('migrate-legacy-key', async (event, providerId) => {
    try {
      const result = await keyStore.migrateLegacyKey(providerId);
      return { success: true, data: result };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });
}

module.exports = {
  setupIpcHandlers,
};
