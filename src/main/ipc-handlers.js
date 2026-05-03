const { ipcMain } = require('electron');
const { providerRegistry } = require('./providers');
const resultStore = require('./result-store');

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
      const hasKey = await resultStore.hasApiKeyByProvider(providerId);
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
      if (!providerId || !apiKey || apiKey.trim() === '') {
        return { success: false, error: '厂商和 API Key 不能为空' };
      }
      const result = await resultStore.addApiKey(providerId, apiKey.trim());
      return { success: true, data: result };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('get-all-api-keys', async (event, providerId) => {
    try {
      const keys = await resultStore.getApiKeysByProvider(providerId);
      return { success: true, data: keys };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('get-api-key-by-id', async (event, keyId) => {
    try {
      const key = await resultStore.getApiKeyById(keyId);
      return { success: true, data: key };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('delete-api-key-by-id', async (event, keyId) => {
    try {
      const result = await resultStore.deleteApiKey(keyId);
      return { success: true, data: result };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('has-any-api-key', async () => {
    try {
      const hasKey = await resultStore.hasAnyApiKey();
      return { success: true, data: hasKey };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('has-api-key-by-provider', async (event, providerId) => {
    try {
      const hasKey = await resultStore.hasApiKeyByProvider(providerId);
      return { success: true, data: hasKey };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('get-result-info', async () => {
    try {
      const info = await resultStore.getResultInfo();
      return { success: true, data: info };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('query-quota', async (event, providerId, keyId) => {
    try {
      const keyData = await resultStore.getApiKeyById(keyId);
      
      if (!keyData || !keyData.apiKey) {
        return { success: false, error: '未找到 API Key' };
      }

      const result = await providerRegistry.queryQuota(providerId, keyData.apiKey);
      
      await resultStore.updateQuotaData(keyId, result);
      
      return { success: true, data: result };
    } catch (error) {
      console.error('查询额度失败:', error);
      if (keyId) {
        await resultStore.updateError(keyId, error.message);
      }
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('update-key-quota-data', async (event, keyId, quotaData) => {
    try {
      const result = await resultStore.updateQuotaData(keyId, quotaData);
      return { success: true, data: result };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('update-key-error', async (event, keyId, error) => {
    try {
      const result = await resultStore.updateError(keyId, error);
      return { success: true, data: result };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('save-api-key', async (event, providerId, apiKey) => {
    try {
      if (!providerId || !apiKey || apiKey.trim() === '') {
        return { success: false, error: '厂商和 API Key 不能为空' };
      }
      const result = await resultStore.addApiKey(providerId, apiKey.trim());
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('get-api-key', async (event, keyId) => {
    try {
      const keyData = await resultStore.getApiKeyById(keyId);
      return { success: true, data: keyData ? keyData.apiKey : null };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('delete-api-key', async (event, keyId) => {
    try {
      const result = await resultStore.deleteApiKey(keyId);
      return { success: true, data: result };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('has-api-key', async (event, providerId) => {
    try {
      const hasKey = await resultStore.hasApiKeyByProvider(providerId);
      return { success: true, data: hasKey };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });
}

module.exports = {
  setupIpcHandlers,
};
