import axios from 'axios';

const OLLAMA_BASE_URL = process.env.NEXT_PUBLIC_OLLAMA_URL || 'http://localhost:11434';
const DEFAULT_GENERATE_MODEL = process.env.NEXT_PUBLIC_OLLAMA_MODEL || 'qwen3:latest';
const DEFAULT_EMBED_MODEL = process.env.NEXT_PUBLIC_OLLAMA_EMBED_MODEL || 'nomic-embed-text';

export interface OllamaGenerateRequest {
    model: string;
    prompt: string;
    stream?: boolean;
    temperature?: number;
    top_p?: number;
    top_k?: number;
}

export interface OllamaGenerateResponse {
    model: string;
    created_at: string;
    response: string;
    done: boolean;
    context?: number[];
    total_duration?: number;
    load_duration?: number;
    prompt_eval_duration?: number;
    eval_duration?: number;
    eval_count?: number;
}

export interface OllamaEmbeddingRequest {
    model: string;
    prompt: string;
}

export interface OllamaEmbeddingResponse {
    embedding?: number[];
    embeddings?: number[][];
    model?: string;
}

export class OllamaClient {
    private baseUrl: string;
    private generateModel: string;
    private embedModel: string;
    private embedModelLoaded: boolean = false;

    constructor(baseUrl?: string, generateModel?: string, embedModel?: string) {
        this.baseUrl = baseUrl || OLLAMA_BASE_URL;
        this.generateModel = generateModel || DEFAULT_GENERATE_MODEL;
        this.embedModel = embedModel || DEFAULT_EMBED_MODEL;
    }

    // 加载 embedding 模型，确保模型在 API 中可用
    /*
    private async loadEmbedModel(): Promise<void> {
        if (this.embedModelLoaded) return;

        try {
            console.log('Loading embedding model:', this.embedModel);
            // 使用 generate API 来预加载模型
            await axios.post(
                `${this.baseUrl}/api/generate`,
                {
                    model: this.embedModel,
                    prompt: 'test',
                    stream: false,
                },
                { timeout: 60000 }
            );
            this.embedModelLoaded = true;
            console.log('Embedding model loaded successfully');
        } catch (error) {
            console.warn('Could not preload embedding model, continuing anyway:', error instanceof Error ? error.message : String(error));
            this.embedModelLoaded = true; // 标记为已尝试加载，避免重复尝试
        }
    }*/

    async generate(prompt: string, options?: Partial<OllamaGenerateRequest>): Promise<string> {
        try {
            const payload: OllamaGenerateRequest = {
                model: this.generateModel,
                prompt,
                stream: false,
                temperature: 0.7,
                ...options,
            };

            const response = await axios.post<OllamaGenerateResponse>(
                `${this.baseUrl}/api/generate`,
                payload,
                { timeout: 120000 }
            );

            return response.data.response;
        } catch (error) {
            throw new Error(`Ollama generation failed: ${error instanceof Error ? error.message : String(error)}`);
        }
    }

    async generateStream(
        prompt: string,
        onChunk: (chunk: string) => void,
        options?: Partial<OllamaGenerateRequest>
    ): Promise<void> {
        try {
            const payload: OllamaGenerateRequest = {
                model: this.generateModel,
                prompt,
                stream: true,
                temperature: 0.7,
                ...options,
            };

            const response = await axios.post(
                `${this.baseUrl}/api/generate`,
                payload,
                {
                    responseType: 'stream',
                    timeout: 120000,
                }
            );

            return new Promise((resolve, reject) => {
                response.data.on('data', (chunk: Buffer) => {
                    const lines = chunk.toString().split('\n');
                    lines.forEach((line: string) => {
                        if (line.trim()) {
                            try {
                                const json = JSON.parse(line);
                                if (json.response) {
                                    onChunk(json.response);
                                }
                            } catch (e) {
                                // Skip invalid JSON lines
                            }
                        }
                    });
                });

                response.data.on('end', () => resolve());
                response.data.on('error', reject);
            });
        } catch (error) {
            throw new Error(`Ollama stream generation failed: ${error instanceof Error ? error.message : String(error)}`);
        }
    }



    async embed(text: string): Promise<number[]> {
        const response = await axios.post<OllamaEmbeddingResponse>(
            `${this.baseUrl}/api/embeddings`,
            {
                model: this.embedModel,
                prompt: text,
            },
            { timeout: 30000 }
        );

        const embedding =
            response.data.embedding ??
            response.data.embeddings?.[0];

        if (!embedding?.length) {
            throw new Error(`Empty embedding from model ${this.embedModel}`);
        }

        return embedding;
    }


    async checkHealth(): Promise<boolean> {
        try {
            await axios.get(`${this.baseUrl}/api/tags`, { timeout: 5000 });
            return true;
        } catch {
            return false;
        }
    }
}

export const createOllamaClient = (baseUrl?: string, generateModel?: string, embedModel?: string) => {
    return new OllamaClient(baseUrl, generateModel, embedModel);
};
