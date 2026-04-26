console.log('=== preload.js 开始加载 ===');

try {
  const { contextBridge, ipcRenderer } = require('electron');
  console.log('成功加载 electron 模块');
  console.log('contextBridge:', typeof contextBridge);
  console.log('ipcRenderer:', typeof ipcRenderer);

  const electronAPI = {
    getAllProviders: async () => {
      console.log('preload: getAllProviders 被调用');
      try {
        const result = await ipcRenderer.invoke('get-all-providers');
        console.log('preload: getAllProviders 返回:', result);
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
    saveApiKey: async (providerId, apiKey) => {
      console.log('preload: saveApiKey 被调用');
      try {
        return await ipcRenderer.invoke('save-api-key', providerId, apiKey);
      } catch (error) {
        return { success: false, error: error.message };
      }
    },
    getApiKey: async (providerId) => {
      try {
        return await ipcRenderer.invoke('get-api-key', providerId);
      } catch (error) {
        return { success: false, error: error.message };
      }
    },
    deleteApiKey: async (providerId) => {
      try {
        return await ipcRenderer.invoke('delete-api-key', providerId);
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
    queryQuota: async (providerId, apiKey) => {
      console.log('preload: queryQuota 被调用, providerId:', providerId);
      try {
        return await ipcRenderer.invoke('query-quota', providerId, apiKey);
      } catch (error) {
        console.error('preload: queryQuota 错误:', error);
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
