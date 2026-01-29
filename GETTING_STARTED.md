# 🚀 RAG 系统使用指南

## 快速开始

### 1️⃣ 启动系统

系统已自动启动，访问：
```
http://localhost:3000
```

### 2️⃣ 上传文档

#### 方法 A：通过网页上传
1. 在主页面左侧看到 **"上传文档"** 区域
2. 拖拽或点击选择 PDF、TXT、或 Markdown 文件
3. 等待上传完成（会显示分割的块数）

#### 方法 B：通过 API 上传
```bash
curl -X POST http://localhost:3000/api/documents \
  -F "file=@/path/to/document.pdf"
```

### 3️⃣ 提问

#### 方法 A：通过网页界面
1. 在右侧 **"提问"** 输入框输入问题
2. 点击发送或按 Enter
3. 查看 AI 的回答及引用的文档来源

#### 方法 B：通过 API
```bash
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"query": "你的问题"}'
```

### 4️⃣ 查看存储的文档

```bash
curl http://localhost:3000/api/documents
```

返回已上传的所有文档列表

---

## 📊 系统工作流程

```
📄 上传文档
    ↓
🔄 自动分割成块（1000字符/块，200字符重叠）
    ↓
🧮 生成向量嵌入或 BM25 索引
    ↓
❓ 用户提问
    ↓
🔍 搜索相关文档块
    ↓
🤖 AI 生成带上下文的答案
    ↓
✅ 返回答案 + 引用文档
```

---

## 🎯 支持的文件格式

| 格式 | MIME Type | 说明 |
|------|-----------|------|
| PDF | application/pdf | 自动提取文本 |
| TXT | text/plain | 纯文本文件 |
| Markdown | text/markdown | Markdown 文件 |

---

## 🧠 检索算法

系统支持两种文档检索方式：

### 🔹 模式 1：向量嵌入（优先）
- 使用 Ollama 的 `nomic-embed-text:latest` 模型
- 生成 768 维向量
- 使用余弦相似度计算
- 速度快，精度高

### 🔹 模式 2：BM25 文本相似度（备选）
- 当嵌入模型失败时自动切换
- 基于关键词频率匹配
- 无需网络调用
- 保证系统可用性

---

## 💡 使用示例

### 示例 1：上传和查询学术论文

```bash
# 上传论文
curl -X POST http://localhost:3000/api/documents \
  -F "file=@paper.pdf"

# 询问主要贡献
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"query": "这篇论文的主要贡献是什么？"}'
```

### 示例 2：上传公司文档库

```bash
# 同时上传多个文件
for file in docs/*.pdf; do
  curl -X POST http://localhost:3000/api/documents -F "file=@$file"
done

# 查询公司政策
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"query": "请假政策是什么？"}'
```

---

## ⚙️ 配置

编辑 `.env.local` 文件自定义设置：

```env
# Ollama 服务器地址
NEXT_PUBLIC_OLLAMA_URL=http://localhost:11434

# 文本生成模型
NEXT_PUBLIC_OLLAMA_MODEL=qwen3:latest

# 向量嵌入模型
NEXT_PUBLIC_OLLAMA_EMBED_MODEL=nomic-embed-text:latest
```

---

## 🔧 API 参考

### POST /api/documents（上传文档）
```json
请求：multipart/form-data
{
  "file": <File>
}

响应 (200 OK)：
{
  "success": true,
  "fileName": "document.pdf",
  "chunks": 5,
  "documentId": "uuid"
}
```

### GET /api/documents（获取文档列表）
```json
响应 (200 OK)：
{
  "documents": [
    {
      "id": "uuid",
      "name": "document.pdf",
      "uploadedAt": "2024-01-28T10:00:00Z"
    }
  ],
  "totalChunks": 5
}
```

### POST /api/chat（提问）
```json
请求：
{
  "query": "你的问题",
  "stream": false  // 可选：是否流式响应
}

响应 (200 OK)：
{
  "query": "你的问题",
  "documents": ["文档1.pdf - Chunk 1", "文档2.pdf - Chunk 2"],
  "answer": "AI 的回答内容...",
}
```

---

## 📝 常见问题

**Q: 上传的文档会被存储多久？**
A: 文件存储在 `public/uploads/` 目录中，向量索引存在内存中。服务器重启后内存会清空，但文件保留。

**Q: 如何删除已上传的文档？**
A: 当前版本需要手动删除 `public/uploads/` 中的文件，然后重启服务器。

**Q: 支持多语言吗？**
A: 支持！系统自动检测语言，适用于中文、英文、日文等。

**Q: 如何改进答案质量？**
A: 1) 上传更多相关文档；2) 使用更具体的问题；3) 检查文档分割参数

---

## 🚦 健康检查

检查系统是否正常运行：

```bash
# 检查 Web 服务
curl http://localhost:3000

# 检查 Ollama
curl http://localhost:11434/api/tags

# 测试完整 RAG 流程
node test-rag.js
```

---

## 📞 获取帮助

- 查看服务器日志：检查浏览器控制台或 npm 输出
- 查看 API 错误：每个 API 响应都包含详细的错误信息
- 重启服务：`npm run dev`

祝你使用愉快！ 🎉
