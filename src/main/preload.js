const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  getAllProviders: () => ipcRenderer.invoke('get-all-providers'),
  getProviderInfo: (providerId) => ipcRenderer.invoke('get-provider-info', providerId),
  
  saveApiKey: (providerId, apiKey) => ipcRenderer.invoke('save-api-key', providerId, apiKey),
  getApiKey: (providerId) => ipcRenderer.invoke('get-api-key', providerId),
  deleteApiKey: (providerId) => ipcRenderer.invoke('delete-api-key', providerId),
  hasApiKey: (providerId) => ipcRenderer.invoke('has-api-key', providerId),
  
  queryQuota: (providerId, apiKey) => ipcRenderer.invoke('query-quota', providerId, apiKey),
});
