# MCP 服务器集成指南

## 🎉 概述

您的项目现在已经成功集成了两个功能强大的MCP (Model Context Protocol) 服务器：

1. **🕷️ Python 爬虫服务器** - 提供网页抓取、链接提取、文本提取等功能
2. **📁 TypeScript 文件系统服务器** - 提供文件读写、目录操作、文件搜索等功能

## 🚀 快速启动

### 1. 安装依赖
```bash
# 安装主项目依赖
npm install

# 安装Python依赖
python -m pip install httpx beautifulsoup4 requests lxml

# 编译TypeScript服务器
cd mcpserver && npx tsc filesystem_server.ts && cd ..
```

### 2. 启动项目
```bash
npm run dev
```

服务器将在 http://localhost:3000 启动

### 3. 访问演示界面
打开浏览器访问 `demo_mcp.html` 文件，或者使用以下API接口：

## 📡 API 接口

### 服务器状态
```http
GET http://localhost:3000/api/mcp/servers
```

### 爬虫功能

#### 获取网页内容
```http
POST http://localhost:3000/api/mcp/crawler/fetch
Content-Type: application/json

{
  "url": "https://example.com",
  "timeout": 10
}
```

#### 提取链接
```http
POST http://localhost:3000/api/mcp/crawler/extract-links
Content-Type: application/json

{
  "url": "https://example.com",
  "base_url": "https://example.com"
}
```

#### 提取文本
```http
POST http://localhost:3000/api/mcp/crawler/extract-text
Content-Type: application/json

{
  "url": "https://example.com",
  "selector": "p"
}
```

#### 生成网站地图
```http
POST http://localhost:3000/api/mcp/crawler/sitemap
Content-Type: application/json

{
  "base_url": "https://example.com",
  "max_depth": 2,
  "max_pages": 10
}
```

### 文件系统功能

#### 读取文件
```http
GET http://localhost:3000/api/mcp/filesystem/read?path=./package.json
```

#### 写入文件
```http
POST http://localhost:3000/api/mcp/filesystem/write
Content-Type: application/json

{
  "path": "./temp/test.txt",
  "content": "Hello World!"
}
```

#### 列出目录
```http
GET http://localhost:3000/api/mcp/filesystem/list?path=./src&recursive=true
```

#### 搜索文件
```http
POST http://localhost:3000/api/mcp/filesystem/search
Content-Type: application/json

{
  "directory": "./src",
  "pattern": "*.ts",
  "content": "import"
}
```

## 🛠️ 编程方式使用

### 在代码中调用MCP功能

```typescript
import MCPManager from './src/agent/mcpclient/mcpManager.js';

const mcpManager = new MCPManager();
await mcpManager.initializeAll();

// 调用爬虫功能
const webpage = await mcpManager.callTool('crawler', 'fetch_webpage', {
  url: 'https://example.com'
});

// 调用文件系统功能
const fileContent = await mcpManager.callTool('filesystem', 'read_file', {
  path: './package.json'
});

// 关闭连接
await mcpManager.closeAll();
```

## 🔧 可用工具列表

### 爬虫服务器 (crawler)
- `fetch_webpage` - 获取网页完整内容
- `extract_links` - 从网页中提取所有链接
- `extract_text` - 提取网页纯文本内容
- `crawl_sitemap` - 递归爬取网站地图

### 文件系统服务器 (filesystem)
- `read_file` - 读取文件内容
- `write_file` - 写入文件内容
- `append_file` - 追加内容到文件
- `list_directory` - 列出目录内容
- `create_directory` - 创建目录
- `delete_file` - 删除文件或目录
- `file_stats` - 获取文件信息
- `copy_file` - 复制文件
- `move_file` - 移动/重命名文件
- `search_files` - 搜索文件

## 🧪 测试示例

### 1. 测试爬虫功能
```bash
curl -X POST http://localhost:3000/api/mcp/crawler/fetch \
  -H "Content-Type: application/json" \
  -d '{"url":"https://httpbin.org/html"}'
```

### 2. 测试文件系统功能
```bash
curl "http://localhost:3000/api/mcp/filesystem/read?path=./package.json"
```

### 3. 测试工具列表
```bash
curl http://localhost:3000/api/mcp/tools
```

## 📁 项目结构

```
mcpteaching/
├── src/
│   ├── agent/
│   │   └── mcpclient/
│   │       ├── index.ts           # MCP客户端基类
│   │       └── mcpManager.ts      # MCP管理器
│   ├── api/
│   │   └── mcpRoutes.ts           # MCP HTTP API路由
│   └── index.ts                   # 主入口文件
├── mcpserver/
│   ├── crawler_server.py          # Python爬虫服务器
│   ├── filesystem_server.ts       # TypeScript文件系统服务器
│   ├── filesystem_server.js       # 编译后的JS文件
│   ├── requirements.txt           # Python依赖
│   ├── package.json               # Node.js依赖
│   ├── setup.sh                   # Linux/macOS设置脚本
│   ├── setup.bat                  # Windows设置脚本
│   └── README.md                  # MCP服务器文档
├── demo_mcp.html                  # 演示界面
└── MCP_SETUP_GUIDE.md            # 本文档
```

## 🔒 安全考虑

1. **文件系统访问限制**: 文件系统服务器默认只允许访问项目目录及其子目录
2. **爬虫频率限制**: 爬虫服务器包含请求间隔，避免对目标网站造成过大负担
3. **错误处理**: 所有操作都有完善的错误处理和日志记录

## 🎯 使用场景

### 爬虫服务器适用于：
- 网页内容抓取和分析
- 网站结构探索
- 数据收集和处理
- 链接提取和验证

### 文件系统服务器适用于：
- 文档处理和管理
- 代码文件操作
- 数据文件读写
- 项目文件搜索

## 🆘 故障排除

### 1. 服务器连接失败
- 检查Python和Node.js是否正确安装
- 确保所有依赖都已安装
- 检查防火墙设置

### 2. 权限错误
- 确保对项目目录有读写权限
- 检查文件路径是否正确

### 3. 网络请求失败
- 检查网络连接
- 确认目标URL可访问
- 检查请求参数格式

## 📝 开发扩展

要添加新的MCP工具：

1. 在相应的服务器文件中添加新工具函数
2. 更新工具列表定义
3. 在API路由中添加便捷接口（可选）
4. 更新文档说明

## 🎉 现在您可以：

1. ✅ 通过HTTP API调用爬虫和文件系统功能
2. ✅ 在代码中直接使用MCP客户端
3. ✅ 使用演示界面测试所有功能
4. ✅ 扩展添加更多MCP工具

享受使用MCP服务器的强大功能吧！🚀 