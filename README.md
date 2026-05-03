# Check Coding Plan Status

校验 coding plan 的账号剩余额度的桌面 GUI 工具。

## 功能特点

- 支持多厂商 API Key 管理
- 表格展示额度信息（彩色表头）
- 单个查询和批量查询
- 实时状态显示和错误提示
- 数据持久化存储

## 界面布局

应用界面分为三个主要区域：

### 1. 顶端区域
- **左侧**：厂商选择下拉框
- **右侧**：添加 Key 按钮、批量查询按钮

### 2. 中间区域
- **表格**：展示额度信息
- **表头字段**（可扩展，不同厂商可能不同）：
  - API Key（掩码显示）
  - 模型名称
  - 周用总量
  - 已经用量
  - 剩余量
  - 使用率
  - 周期时间
  - 操作（查询、删除按钮）
- 无数据时显示"无可用数据"

### 3. 底部区域
- **查询状态**：显示当前操作状态（空闲/加载中/成功/错误）
- **错误提示**：显示操作错误信息

## 配置存储

### 存储文件

配置数据存储在 `result.json` 文件中，位置取决于操作系统：

- **macOS**: `~/Library/Application Support/check-coding-plan-status/result.json`
- **Windows**: `%APPDATA%/check-coding-plan-status/result.json`
- **Linux**: `~/.config/check-coding-plan-status/result.json`

### 文件格式

```json
{
  "version": "1.0",
  "createdAt": "2026-05-02T...",
  "updatedAt": "2026-05-02T...",
  "apiKeys": [
    {
      "keyId": "key_1777735320000_abc123",
      "providerId": "minimax",
      "apiKey": "your-api-key-here",
      "createdAt": "2026-05-02T...",
      "updatedAt": "2026-05-02T...",
      "quotaData": {
        "provider": "minimax",
        "queryTime": "2026-05-02T...",
        "models": [...]
      },
      "lastQueryTime": "2026-05-02T...",
      "lastError": null
    }
  ],
  "lastQueryTime": "2026-05-02T..."
}
```

### 字段说明

| 字段 | 类型 | 说明 |
|------|------|------|
| `version` | string | 配置文件版本号 |
| `createdAt` | string | 配置文件创建时间 |
| `updatedAt` | string | 配置文件最后更新时间 |
| `apiKeys` | array | API Key 列表 |
| `apiKeys[].keyId` | string | 唯一标识符（自动生成） |
| `apiKeys[].providerId` | string | 厂商ID（如 "minimax"） |
| `apiKeys[].apiKey` | string | API Key 值 |
| `apiKeys[].createdAt` | string | Key 添加时间 |
| `apiKeys[].updatedAt` | string | Key 最后更新时间 |
| `apiKeys[].quotaData` | object/null | 最后一次查询的额度数据 |
| `apiKeys[].lastQueryTime` | string/null | 最后查询时间 |
| `apiKeys[].lastError` | string/null | 最后一次错误信息 |
| `lastQueryTime` | string/null | 应用级最后查询时间 |

## 使用方法

### 1. 安装依赖

```bash
npm install
```

### 2. 启动应用

```bash
npm start
```

### 3. 添加 API Key

1. 点击"添加 Key"按钮
2. 在弹出的模态框中：
   - 选择厂商（下拉框竖直排列）
   - 输入 API Key
   - 点击"确认添加"（竖直排列的按钮）

### 4. 选择厂商

- 从顶部下拉框选择厂商，筛选该厂商的所有 API Key

### 5. 查询额度

- **单个查询**：点击表格中某一行的"查询"按钮
- **批量查询**：点击顶部的"批量查询"按钮，依次查询所有 Key

### 6. 删除 API Key

- 点击表格中某一行的"删除"按钮，确认后删除

## 支持的厂商

### MiniMax

- **厂商ID**: `minimax`
- **API 文档**: https://www.minimaxi.com/document/guides/How-to-access/API-Key
- **表头字段**：API Key、模型名称、周用总量、已经用量、剩余量、使用率、周期时间、操作

### 扩展新厂商

如需添加新厂商，需要：

1. 在 `src/main/providers/` 目录下创建新的 provider 类，继承 `ProviderInterface`
2. 实现以下方法：
   - `getProviderInfo()` - 返回厂商信息
   - `getTableColumns()` - 返回自定义表头字段
   - `queryQuota(apiKey)` - 查询额度
   - `formatQuotaData(rawData)` - 格式化原始数据

3. 在 `provider-registry.js` 中注册新厂商

## 开发

### 项目结构

```
check-coding-plan-status/
├── src/
│   ├── main/                 # 主进程代码
│   │   ├── main.js          # 应用入口
│   │   ├── preload.js       # 预加载脚本
│   │   ├── ipc-handlers.js  # IPC 通信处理
│   │   ├── result-store.js  # 配置存储服务
│   │   ├── keystore.js      # 旧版 Key 存储（兼容）
│   │   └── providers/       # 厂商接口
│   │       ├── index.js
│   │       ├── provider-interface.js
│   │       ├── provider-registry.js
│   │       └── minimax-provider.js
│   └── renderer/            # 渲染进程代码
│       ├── index.html
│       ├── renderer.js
│       └── style.css
├── package.json
└── README.md
```

### 核心组件说明

#### ResultStore (`src/main/result-store.js`)

负责 `result.json` 文件的读写操作，主要功能：

- `init()` - 初始化配置文件
- `getAllApiKeys()` - 获取所有 API Key
- `getApiKeysByProvider(providerId)` - 按厂商筛选 Key
- `addApiKey(providerId, apiKey)` - 添加新 Key
- `deleteApiKey(keyId)` - 删除 Key
- `updateQuotaData(keyId, quotaData)` - 更新额度数据
- `updateError(keyId, error)` - 更新错误信息

#### ProviderRegistry (`src/main/providers/provider-registry.js`)

厂商注册表，管理所有已注册的厂商：

- `register(provider)` - 注册新厂商
- `getProvider(providerId)` - 获取指定厂商
- `getAllProviders()` - 获取所有厂商列表
- `getTableColumns(providerId)` - 获取厂商自定义表头
- `queryQuota(providerId, apiKey)` - 调用厂商查询接口

#### 渲染进程 (`src/renderer/renderer.js`)

负责 UI 展示和用户交互：

- 加载厂商列表和配置数据
- 处理厂商选择、Key 添加/删除
- 执行单个/批量查询
- 表格数据渲染和状态更新

## 许可证

MIT License
