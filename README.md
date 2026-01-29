# NotebookLM Clone - 本地 RAG 应用

<div align="center">

![Next.js](https://img.shields.io/badge/Next.js-15-black?style=flat-square&logo=next.js)
![React](https://img.shields.io/badge/React-19-blue?style=flat-square&logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?style=flat-square&logo=typescript)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-CSS-06B6D4?style=flat-square&logo=tailwind-css)
![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)

这是一个基于 Next.js 的本地化 NotebookLM 应用，使用 Ollama 进行本地大模型推理，支持 RAG（检索增强生成）功能。完全离线运行，无需云服务，保护隐私。

[功能](#功能特点) • [快速开始](#快速开始) • [使用指南](#使用指南) • [API](#api-文档) • [架构](#架构设计) • [故障排除](#故障排除)

</div>

---

## 功能特点

✨ **核心功能**
- 📄 **文档管理**：支持上传 PDF、TXT、Markdown 文档
- 🔍 **智能检索**：使用向量化搜索相关内容
- 💬 **AI 问答**：基于文档内容进行精准回答
- 📊 **来源追踪**：展示每个回答的信息来源
- 🎨 **现代化 UI**：流畅的拖拽上传和实时对话体验

🚀 **技术特点**
- 🔒 **完全离线**：所有计算在本地进行，无网络依赖
- ⚡ **高性能**：内存向量存储，毫秒级检索
- 🌐 **实时交互**：支持流式响应，即时反馈
- 🔧 **易于定制**：模块化架构，易于扩展

---

## 系统要求

### 必要条件
- **Node.js** 16 或更高版本
- **Ollama** 已安装并运行
- **Qwen3** 模型已下载（或其他支持的模型）
- **4GB+ RAM**（推荐 8GB+）

### 安装 Ollama

访问 [ollama.ai](https://ollama.ai) 下载适配你系统的 Ollama。

### 下载模型

```bash
# 推荐使用 Qwen3
ollama pull qwen3:latest

# 或其他模型
ollama pull mistral:latest
ollama pull llama2:latest
```

---

## 快速开始

### 1️⃣ 克隆或下载项目

```bash
cd dou_notebook
```

### 2️⃣ 安装依赖

```bash
npm install --legacy-peer-deps
```

> 💡 使用 `--legacy-peer-deps` 是因为某些依赖的兼容性要求

### 3️⃣ 配置环境变量

创建或编辑 `.env.local` 文件：

```env
# Ollama 连接配置
NEXT_PUBLIC_OLLAMA_URL=http://localhost:11434
OLLAMA_MODEL=qwen3:latest

# 应用环境
NODE_ENV=development
```

### 4️⃣ 启动 Ollama 服务 

在新的终端窗口中：

```bash
ollama serve
```

你应该会看到类似的输出：
```
Serving on 127.0.0.1:11434
```

windows一般不用重新启动，只需要确认ollama在跑

```powershell
ollama list
```
或

```powershell
ollama run qwen3:latest
```
如果能正常返回 / 对话，说明：

✅ Ollama 服务已经在 11434
❌ 不需要 ollama serve

### 5️⃣ 启动应用

```bash
npm run dev
```

应用将在 `http://localhost:3000` 启动（如果 3000 端口被占用，会自动切换到其他端口）。

---

## 使用指南

### 工作流程

```
上传文档 → 文本分割与向量化 → 存储到向量库 → 提出问题 → 检索相关文段 → 生成回答 → 显示来源
```

### 📤 上传文档

1. **打开应用**：访问 http://localhost:3000
2. **进入上传区**：左侧"Upload Documents"面板
3. **选择文件**：
   - 点击拖拽区域，或
   - 直接拖拽文件到区域
4. **支持格式**：
   - PDF 文档 (`.pdf`)
   - 纯文本 (`.txt`)
   - Markdown (`.md`)
5. **等待处理**：系统会自动分割文本并创建向量索引

**文档处理流程**：
```
原始文档 → 提取文本 → 按语义分割 → 生成向量嵌入 → 存储在向量库
块大小：1000 字符
重叠度：200 字符
```

### 💬 提问和回答

1. **输入问题**：在右侧聊天框输入你的问题
2. **提交**：按 Enter 或点击发送按钮
3. **等待回答**：系统会：
   - 将问题向量化
   - 搜索相关文档段落
   - 调用 Ollama 模型生成答案
4. **查看来源**：回答下方显示引用的文档源

**提示**：
- 🎯 问题越具体，答案越准确
- 📚 确保上传了与问题相关的文档
- ⚙️ 可调整模型参数（temperature、top_k 等）以改进回答质量

### 📊 查看统计

左侧面板实时显示：
- **Document Chunks**：已处理的文本块数量
- **Model**：当前使用的模型
- **Status**：应用状态（Ready/Waiting）

---

## 项目结构

```
dou_notebook/
├── public/
│   └── uploads/              # 上传的文档临时存储
├── src/
│   ├── app/
│   │   ├── layout.tsx        # 全局布局
│   │   ├── page.tsx          # 主页面组件
│   │   └── api/
│   │       ├── documents/
│   │       │   └── route.ts  # POST: 上传文档 / GET: 获取统计
│   │       └── chat/
│   │           └── route.ts  # POST: 聊天查询
│   ├── components/
│   │   ├── DocumentUpload.tsx    # 文档上传组件
│   │   └── ChatInterface.tsx     # 聊天界面组件
│   ├── lib/
│   │   ├── ollama.ts             # Ollama API 客户端
│   │   ├── vectorStore.ts        # 向量存储管理
│   │   ├── documentProcessor.ts  # 文档处理和分割
│   │   └── ragEngine.ts          # RAG 核心引擎
│   ├── globals.css           # 全局样式
│   └── middleware.ts         # 中间件配置
├── .env.local                # 环境变量配置
├── next.config.ts            # Next.js 配置
├── tailwind.config.ts        # Tailwind CSS 配置
├── tsconfig.json             # TypeScript 配置
└── package.json              # 项目依赖
```

---

## 技术栈

| 层级 | 技术 | 版本 | 说明 |
|------|------|------|------|
| **前端框架** | Next.js | 16.1.5 | 全栈 React 框架 |
| **UI 库** | React | 19 | JavaScript 库 |
| **语言** | TypeScript | 5 | 类型安全 |
| **样式** | Tailwind CSS | 4 | 实用优先 CSS 框架 |
| **图标** | Lucide React | - | 现代 SVG 图标库 |
| **后端** | Node.js API | - | Next.js API Routes |
| **向量库** | 内存存储 | - | 可扩展为外部数据库 |
| **文档处理** | pdf-parse | - | PDF 提取 |
| **文本分割** | 自定义实现 | - | 递归字符分割 |
| **LLM** | Ollama | Latest | 本地模型推理 |

---

## API 文档

### 📤 上传文档

**端点**: `POST /api/documents`

**请求**:
```bash
curl -X POST -F "file=@document.pdf" http://localhost:3000/api/documents
```

**请求体**: `multipart/form-data`
- `file`: 文档文件 (PDF, TXT, MD)

**响应成功 (200)**:
```json
{
  "success": true,
  "documentId": "550e8400-e29b-41d4-a716-446655440000",
  "fileName": "document.pdf",
  "chunks": 42
}
```

**响应失败 (400/500)**:
```json
{
  "error": "Invalid file type. Only PDF and text files are allowed."
}
```

### 📥 获取文档统计

**端点**: `GET /api/documents`

**响应成功 (200)**:
```json
{
  "documents": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "name": "document.pdf",
      "uploadedAt": "2026-01-27T15:30:00Z"
    }
  ],
  "totalChunks": 100
}
```

### 💬 提交聊天问题

**端点**: `POST /api/chat`

**请求**:
```bash
curl -X POST -H "Content-Type: application/json" \
  -d '{"query": "文档中提到了什么?", "stream": false}' \
  http://localhost:3000/api/chat
```

**请求体**:
```json
{
  "query": "你的问题",
  "stream": false
}
```

**响应成功 (200)**:
```json
{
  "query": "你的问题",
  "documents": [
    "source1.pdf - Chunk 5",
    "source2.txt - Chunk 12"
  ],
  "answer": "基于文档的详细回答..."
}
```

**响应失败 (400/500)**:
```json
{
  "error": "Chat failed: No documents available"
}
```

---

## 架构设计

### 系统架构图

```
┌─────────────────────────────────────────────────────────┐
│                     用户界面 (UI)                        │
│  ┌──────────────────┐      ┌──────────────────────┐    │
│  │ DocumentUpload   │      │  ChatInterface       │    │
│  └──────────────────┘      └──────────────────────┘    │
└──────────────────┬──────────────────┬──────────────────┘
                   │                  │
        ┌──────────▼──────────┬───────▼──────────┐
        │   API Routes        │                  │
        │                     │                  │
        │ /api/documents      │  /api/chat       │
        └──────────┬──────────┴───────┬──────────┘
                   │                  │
        ┌──────────▼──────────────────▼──────────┐
        │      RAG 核心引擎层                     │
        │                                        │
        │  ┌────────────┐   ┌────────────────┐  │
        │  │  Document  │   │  RAG Engine    │  │
        │  │ Processor  │   │  & Retriever   │  │
        │  └────────────┘   └────────────────┘  │
        └──────────┬──────────────────┬──────────┘
                   │                  │
        ┌──────────▼──────────┬───────▼──────────┐
        │   Vector Store      │   Ollama Client  │
        │  (内存/数据库)      │   (本地LLM)      │
        └─────────────────────┴──────────────────┘
```

### 数据流程

```
文档上传流程:
用户上传文件
    ↓
验证文件类型和大小
    ↓
提取文本内容 (PDF/TXT)
    ↓
递归字符分割 (chunk)
    ↓
向量化每个chunk (Ollama Embed)
    ↓
存储到VectorStore
    ↓
返回成功响应

查询回答流程:
用户提问
    ↓
问题向量化 (Ollama Embed)
    ↓
向量库余弦相似度检索 (Top-K)
    ↓
整合文档上下文
    ↓
构建提示词 (Prompt)
    ↓
调用Ollama生成回答
    ↓
返回回答+来源信息
```

---

## 配置说明

### 环境变量详解

```env
# Ollama 连接
NEXT_PUBLIC_OLLAMA_URL=http://localhost:11434
# - 默认值: http://localhost:11434
# - 说明: Ollama API 服务地址

OLLAMA_MODEL=qwen3:latest
# - 默认值: qwen3:latest
# - 说明: 使用的模型名称
# - 可选: mistral, llama2, neural-chat 等

NODE_ENV=development
# - 可选值: development, production
# - 说明: 应用运行环境
```

### 性能调优

在 `src/lib/ragEngine.ts` 中调整：

```typescript
const options = {
  temperature: 0.7,      // 0.0-1.0，越低越确定，越高越创意
  contextWindow: 3000,   // 上下文窗口大小（字符数）
  topK: 3                // 检索返回的相关文档数量
};
```

在 `src/lib/documentProcessor.ts` 中调整：

```typescript
new DocumentProcessor(
  1000,  // chunkSize: 每个文本块大小
  200    // chunkOverlap: 块之间的重叠字符数
)
```

---

## 常见问题

### Q: 如何更换模型？
A: 修改 `.env.local` 中的 `OLLAMA_MODEL` 值，或在应用中添加模型选择下拉框。

### Q: 支持多少个文档？
A: 理论上无限制。实际由内存决定。可迁移到持久化数据库以支持更多文档。

### Q: 如何提高回答准确度？
A: 
1. 确保上传了相关的源文档
2. 提出具体、清晰的问题
3. 调整 `temperature` 参数
4. 增加 `topK` 以检索更多相关内容

### Q: 数据会被保存吗？
A: 
- 向量数据存储在内存中，应用重启后丢失
- 上传的文件暂存在 `public/uploads/`
- 可修改代码集成数据库进行持久化

### Q: 支持什么文档格式？
A: PDF、TXT、Markdown (.md)

---

## 故障排除

### ❌ "Ollama 连接失败"

**症状**: `Error: connect ECONNREFUSED`

**解决**:
```bash
# 1. 检查 Ollama 是否运行
curl http://localhost:11434/api/tags

# 2. 如果失败，启动 Ollama
ollama serve

# 3. 如果仍然失败，检查端口占用
netstat -ano | findstr :11434  # Windows
lsof -i :11434                 # macOS/Linux
```

### ❌ "模型不存在"

**症状**: `Error: model not found`

**解决**:
```bash
# 列出已下载的模型
ollama list

# 下载缺失的模型
ollama pull qwen3:latest
```

### ❌ "文档上传失败"

**症状**: `400 Invalid file type`

**解决**:
- 确保文件格式为 PDF、TXT 或 MD
- 检查文件大小（建议 < 50MB）
- 查看浏览器控制台的详细错误信息

### ❌ "内存不足"

**症状**: 应用变慢或崩溃

**解决**:
1. 减少 `chunkSize` 或 `topK` 参数
2. 清理已上传的文档
3. 升级系统内存
4. 迁移到外部数据库

### ❌ "Port 3000 already in use"

**症状**: 端口 3000 被占用

**解决**:
```bash
# 应用会自动使用其他端口，查看终端输出
# 或手动指定端口
PORT=3001 npm run dev
```

---

## 功能扩展

### 🔄 集成持久化数据库

替换 `VectorStore` 为 PostgreSQL + pgvector：

```bash
npm install pg pgvector
```

### 🎯 添加模型选择器

在 UI 中添加模型下拉列表，动态切换模型。

### 💾 对话历史保存

使用 IndexedDB 或数据库保存聊天历史。

### 📈 性能监控

添加日志记录和性能指标收集。

### 🔐 用户认证

集成用户认证系统以支持多用户。

---

## 开发指南

### 本地开发

```bash
# 安装依赖
npm install --legacy-peer-deps

# 启动开发服务器（带热重载）
npm run dev

# 类型检查
npm run typecheck

# 代码格式化
npm run lint

# 构建生产版本
npm run build

# 启动生产服务器
npm start
```

### 调试

在 VS Code 中，创建 `.vscode/launch.json`：

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Next.js",
      "type": "node",
      "request": "launch",
      "program": "${workspaceFolder}/node_modules/.bin/next",
      "args": ["dev"],
      "console": "integratedTerminal"
    }
  ]
}
```

---

## 贡献指南

欢迎提交 Issue 和 Pull Request！

### 提交流程

1. Fork 项目
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 打开 Pull Request

---

## 许可证

本项目采用 MIT 许可证。详见 [LICENSE](LICENSE) 文件。

---

## 致谢

- [Ollama](https://ollama.ai) - 本地 LLM 推理
- [Next.js](https://nextjs.org) - React 框架
- [Tailwind CSS](https://tailwindcss.com) - 样式框架
- [Lucide Icons](https://lucide.dev) - 图标库

---

## 联系方式

📧 Email: [deutz891@gmail.com]
🐦 Twitter/X: [@Deutz1422279]

---

<div align="center">

**⭐ 如果这个项目对你有帮助，请给个 Star！**

Made with ❤️ by [Deutz]

</div>
