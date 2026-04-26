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
      const hasKey = await keyStore.hasApiKey(providerId);
      return { success: true, data: { ...info, hasApiKey: hasKey } };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('save-api-key', async (event, providerId, apiKey) => {
    try {
      if (!apiKey || apiKey.trim() === '') {
        return { success: false, error: 'API Key 不能为空' };
      }
      await keyStore.saveApiKey(providerId, apiKey.trim());
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('get-api-key', async (event, providerId) => {
    try {
      const apiKey = await keyStore.getApiKey(providerId);
      return { success: true, data: apiKey };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('delete-api-key', async (event, providerId) => {
    try {
      await keyStore.deleteApiKey(providerId);
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('has-api-key', async (event, providerId) => {
    try {
      const hasKey = await keyStore.hasApiKey(providerId);
      return { success: true, data: hasKey };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('query-quota', async (event, providerId, apiKey) => {
    try {
      let keyToUse = apiKey;
      
      if (!keyToUse) {
        keyToUse = await keyStore.getApiKey(providerId);
        if (!keyToUse) {
          return { success: false, error: '未找到 API Key，请先配置或输入 API Key' };
        }
      }

      const result = await providerRegistry.queryQuota(providerId, keyToUse);
      return { success: true, data: result };
    } catch (error) {
      console.error('查询额度失败:', error);
      return { success: false, error: error.message };
    }
  });
}

module.exports = {
  setupIpcHandlers,
};
