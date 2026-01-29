import { OllamaClient } from './ollama';
import { VectorStore } from './vectorStore';

export interface RAGContext {
    query: string;
    documents: string[];
    answer: string;
}

export interface RAGOptions {
    temperature?: number;
    contextWindow?: number;
    topK?: number;
}

export class RAGEngine {
    private ollamaClient: OllamaClient;
    private vectorStore: VectorStore;
    private contextWindow: number = 3000;
    private topK: number = 3;

    constructor(ollamaClient: OllamaClient, vectorStore: VectorStore, options?: RAGOptions) {
        this.ollamaClient = ollamaClient;
        this.vectorStore = vectorStore;
        if (options?.contextWindow) this.contextWindow = options.contextWindow;
        if (options?.topK) this.topK = options.topK;
    }

    async generateAnswer(query: string, options?: RAGOptions): Promise<RAGContext> {
        try {
            // 搜索相关文档
            const searchResults = await this.vectorStore.search(query, options?.topK || this.topK);

            // 🔴 必加调试日志
            console.log('[RAG DEBUG] searchResults.length =', searchResults.length);
            if (searchResults.length > 0) {
                console.log(
                    '[RAG DEBUG] first document:',
                    searchResults[0].document
                );
            }

            let context = '';
            let documents: string[] = [];

            if (searchResults.length === 0) {
                context = '未在文档中找到相关信息。';
            } else {
                context = searchResults
                    .map((result) => `Source: ${result.document.source}\n\n${result.document.content}`)
                    .join('\n---\n');
                documents = searchResults.map((r) => r.document.source);
            }

            // 构建提示词
            const prompt = this.buildPrompt(query, context, searchResults.length > 0);

            // 调用模型生成答案
            const answer = await this.ollamaClient.generate(prompt, {
                temperature: options?.temperature || 0.7,
            });

            return {
                query,
                documents,
                answer: answer.trim(),
            };
        } catch (error) {
            throw new Error(`RAG generation failed: ${error instanceof Error ? error.message : String(error)}`);
        }
    }

    async *generateAnswerStream(query: string, options?: RAGOptions) {
        try {
            // 搜索相关文档
            const searchResults = await this.vectorStore.search(query, options?.topK || this.topK);

            let context = '';
            let documents: string[] = [];

            if (searchResults.length === 0) {
                context = '未在文档中找到相关信息。';
            } else {
                context = searchResults
                    .map((result) => `Source: ${result.document.source}\n\n${result.document.content}`)
                    .join('\n---\n');
                documents = searchResults.map((r) => r.document.source);
            }

            // 构建提示词
            const prompt = this.buildPrompt(query, context, searchResults.length > 0);

            // 流式生成答案
            let fullAnswer = '';
            await this.ollamaClient.generateStream(
                prompt,
                (chunk) => {
                    fullAnswer += chunk;
                },
                { temperature: options?.temperature || 0.7 }
            );

            yield {
                query,
                documents,
                answer: fullAnswer.trim(),
            };
        } catch (error) {
            throw new Error(`RAG stream generation failed: ${error instanceof Error ? error.message : String(error)}`);
        }
    }

    private buildPrompt(query: string, context: string, hasDocuments: boolean = true): string {
        if (!hasDocuments) {
            return `你是一个有帮助的助手。用户提出了一个问题，但我们没有相关的文档内容来回答。

用户问题：${query}

由于文档库中没有相关信息，请告诉用户需要补充相关文档。`;
        }

        return `你是一个有帮助的助手。根据以下文档内容回答用户的问题。请直接引用文档中的信息。

文档内容：
${context}

用户问题：${query}

请基于上述文档内容提供准确的答案。如果文档中没有相关信息，请明确说明。

答案：`;
    }

    getVectorStoreSize(): number {
        return this.vectorStore.getSize();
    }
}

export const createRAGEngine = (ollamaClient: OllamaClient, vectorStore: VectorStore, options?: RAGOptions) => {
    return new RAGEngine(ollamaClient, vectorStore, options);
};
