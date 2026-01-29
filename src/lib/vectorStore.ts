import { OllamaClient } from './ollama';

export interface Document {
    id: string;
    content: string;
    source: string;
    embedding?: number[];
    tokens?: string[]; // For BM25 fallback
}

export interface SearchResult {
    document: Document;
    similarity: number;
}

export class VectorStore {
    private documents: Map<string, Document> = new Map();
    private ollamaClient: OllamaClient;
    private useEmbeddings: boolean = true; // Flag to switch between embedding and BM25

    constructor(ollamaClient: OllamaClient) {
        this.ollamaClient = ollamaClient;
    }

    private tokenize(text: string): string[] {
        return text.toLowerCase()
            .replace(/[^\w\s]/g, ' ')
            .split(/\s+/)
            .filter(token => token.length > 2);
    }

    private calculateBM25(query: string, docTokens: string[]): number {
        const queryTokens = this.tokenize(query);
        const k1 = 1.5;
        const b = 0.75;
        const avgDocLength = 150;
        const docLength = docTokens.length;

        let score = 0;
        for (const term of queryTokens) {
            const freq = docTokens.filter(t => t === term).length;
            if (freq > 0) {
                const idf = Math.log((this.documents.size + 1) / (1 + 1));
                score += idf * (freq * (k1 + 1)) / (freq + k1 * (1 - b + b * (docLength / avgDocLength)));
            }
        }
        return score;
    }

    async addDocument(doc: Document): Promise<void> {
        try {
            // Try to get embedding, but fall back to BM25 if it fails
            let hasValidEmbedding = false;
            try {
                const embedding = await this.ollamaClient.embed(doc.content);
                if (embedding && Array.isArray(embedding) && embedding.length > 0) {
                    doc.embedding = embedding;
                    hasValidEmbedding = true;
                    console.log(`✓ Document added with embedding: "${doc.source}" (embedding dim: ${embedding.length})`);
                } else {
                    console.warn(`⚠ Embedding is empty for "${doc.source}", using BM25 fallback`);
                }
            } catch (embeddingError) {
                console.warn(`⚠ Embedding failed for "${doc.source}", using BM25 fallback:`, embeddingError);
            }

            // Always tokenize for BM25 fallback
            doc.tokens = this.tokenize(doc.content);

            if (!hasValidEmbedding) {
                this.useEmbeddings = false;
            }

            this.documents.set(doc.id, doc);
        } catch (error) {
            console.error(`✗ Failed to add document "${doc.source}":`, error);
            throw error;
        }
    }

    async addDocuments(docs: Document[]): Promise<void> {
        for (const doc of docs) {
            await this.addDocument(doc);
        }
    }

    async search(query: string, k: number = 3): Promise<SearchResult[]> {
        try {
            if (this.documents.size === 0) {
                console.log('Warning: Vector store is empty. Please upload documents first.');
                return [];
            }

            const results: SearchResult[] = [];

            // Try embedding-based search first, fall back to BM25
            if (this.useEmbeddings) {
                try {
                    const queryEmbedding = await this.ollamaClient.embed(query);

                    if (!queryEmbedding || queryEmbedding.length === 0) {
                        console.warn('⚠ Query embedding is empty, switching to BM25 fallback');
                        this.useEmbeddings = false;
                    } else {
                        for (const doc of this.documents.values()) {
                            if (doc.embedding && doc.embedding.length > 0) {
                                const similarity = this.cosineSimilarity(queryEmbedding, doc.embedding);
                                results.push({ document: doc, similarity });
                            }
                        }
                    }
                } catch (error) {
                    console.warn('⚠ Embedding-based search failed, switching to BM25 fallback:', error);
                    this.useEmbeddings = false;
                }
            }

            // Use BM25 if embedding-based search didn't produce results
            if (!this.useEmbeddings || results.length === 0) {
                console.log('📊 Using BM25 text similarity search');
                const queryTokens = this.tokenize(query);

                for (const doc of this.documents.values()) {
                    if (doc.tokens) {
                        const score = this.calculateBM25(query, doc.tokens);
                        if (score > 0) {
                            results.push({ document: doc, similarity: score });
                        }
                    }
                }
            }

            // Sort by similarity
            const sorted = results.sort((a, b) => b.similarity - a.similarity);
            const topResults = sorted.slice(0, k);

            if (topResults.length === 0) {
                console.log(`⚠ No matching documents found for query: "${query}". Total documents: ${this.documents.size}`);
            } else {
                console.log(`✓ Found ${topResults.length}/${this.documents.size} documents for query: "${query}"`);
                topResults.forEach((result, index) => {
                    console.log(`  ${index + 1}. ${result.document.source} (similarity: ${result.similarity.toFixed(4)})`);
                });
            }

            return topResults;
        } catch (error) {
            console.error(`Search error: ${error}`);
            throw new Error(`Search failed: ${error instanceof Error ? error.message : String(error)}`);
        }
    }

    private cosineSimilarity(a: number[], b: number[]): number {
        let dotProduct = 0;
        let normA = 0;
        let normB = 0;

        const minLen = Math.min(a.length, b.length);
        for (let i = 0; i < minLen; i++) {
            dotProduct += a[i] * b[i];
            normA += a[i] * a[i];
            normB += b[i] * b[i];
        }

        const denominator = Math.sqrt(normA) * Math.sqrt(normB);
        return denominator === 0 ? 0 : dotProduct / denominator;
    }

    getDocument(id: string): Document | undefined {
        return this.documents.get(id);
    }

    getAllDocuments(): Document[] {
        return Array.from(this.documents.values());
    }

    clear(): void {
        this.documents.clear();
    }

    getSize(): number {
        return this.documents.size;
    }
}

// 全局向量存储实例
let vectorStoreInstance: VectorStore | null = null;

export function getVectorStore(ollamaClient: OllamaClient): VectorStore {
    if (!vectorStoreInstance) {
        vectorStoreInstance = new VectorStore(ollamaClient);
    }
    return vectorStoreInstance;
}

export function resetVectorStore(): void {
    vectorStoreInstance = null;
}
