import { readFileSync } from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { Document } from './vectorStore';

interface TextSplitterOptions {
    chunkSize: number;
    chunkOverlap: number;
    separators?: string[];
}

class SimpleTextSplitter {
    private chunkSize: number;
    private chunkOverlap: number;
    private separators: string[];

    constructor(options: TextSplitterOptions) {
        this.chunkSize = options.chunkSize;
        this.chunkOverlap = options.chunkOverlap;
        this.separators = options.separators || ['\n\n', '\n', ' ', ''];
    }

    async splitText(text: string): Promise<string[]> {
        return this.split(text, this.separators);
    }
    private splitByDictionaryEntries(text: string): string[] {
        const lines = text.split('\n').map(l => l.trim());
        const chunks: string[] = [];

        let currentTitle: string | null = null;
        let currentBody: string[] = [];

        const isTitle = (line: string) =>
            line.length > 0 &&
            line.length <= 20 &&
            !line.includes(' ') &&
            !line.endsWith('。');

        for (const line of lines) {
            if (isTitle(line)) {
                if (currentTitle && currentBody.length > 0) {
                    chunks.push(
                        `${currentTitle}\n${currentBody.join('\n')}`
                    );
                }
                currentTitle = line;
                currentBody = [];
            } else if (currentTitle) {
                currentBody.push(line);
            }
        }

        if (currentTitle && currentBody.length > 0) {
            chunks.push(
                `${currentTitle}\n${currentBody.join('\n')}`
            );
        }

        return chunks.filter(c => c.length > 0);
    }

    private split(text: string, separators: string[]): string[] {
        const chunks: string[] = [];
        let separator = separators[separators.length - 1];
        let newSeparators: string[] = [];

        for (let i = 0; i < separators.length; i++) {
            if (separators[i] === '') {
                separator = separators[i];
                break;
            }

            if (text.includes(separators[i])) {
                separator = separators[i];
                newSeparators = separators.slice(i + 1);
                break;
            }
        }

        const splits = text.split(separator);

        let goodSplits: string[] = [];
        for (const split of splits) {
            if (split.length < this.chunkSize) {
                goodSplits.push(split);
            } else {
                if (goodSplits.length > 0) {
                    const mergedText = this.mergeSplits(goodSplits, separator);
                    chunks.push(...mergedText);
                    goodSplits = [];
                }

                if (newSeparators.length > 0) {
                    const nestedSplits = this.split(split, newSeparators);
                    chunks.push(...nestedSplits);
                } else {
                    chunks.push(split);
                }
            }
        }

        if (goodSplits.length > 0) {
            const mergedText = this.mergeSplits(goodSplits, separator);
            chunks.push(...mergedText);
        }

        return chunks.filter((chunk) => chunk.trim().length > 0);
    }

    private mergeSplits(splits: string[], separator: string): string[] {
        const separatorLen = separator.length;
        const chunks: string[] = [];
        let currentChunk: string[] = [];
        let currentLength = 0;

        for (const split of splits) {
            const splitLen = split.length;

            if (currentLength + splitLen + (currentChunk.length > 0 ? separatorLen : 0) > this.chunkSize) {
                if (currentChunk.length > 0) {
                    const chunk = currentChunk.join(separator);
                    chunks.push(chunk);
                    currentChunk = [];
                    currentLength = 0;
                }
            }

            currentChunk.push(split);
            currentLength += splitLen + (currentChunk.length > 1 ? separatorLen : 0);
        }

        if (currentChunk.length > 0) {
            chunks.push(currentChunk.join(separator));
        }

        return chunks;
    }
}

// 设置 PDF.js worker
let pdfWorkerSet = false;
const setPdfWorker = async () => {
    // PDF worker setup no longer needed for pdf-parse
};

export interface ProcessedDocument {
    id: string;
    title: string;
    chunks: Document[];
}

export class DocumentProcessor {
    private textSplitter: SimpleTextSplitter;

    constructor(
        chunkSize: number = 1000,
        chunkOverlap: number = 200
    ) {
        this.textSplitter = new SimpleTextSplitter({
            chunkSize,
            chunkOverlap,
            separators: ['\n\n', '\n', ' ', ''],
        });
    }

    async processPdfFile(filePath: string, fileName: string): Promise<ProcessedDocument> {
        throw new Error('PDF processing moved to API route');
    }

    async processTextFile(filePath: string, fileName: string): Promise<ProcessedDocument> {
        try {
            const text = readFileSync(filePath, 'utf-8');
            return this.processText(text, fileName);
        } catch (error) {
            throw new Error(`Failed to process text file: ${error instanceof Error ? error.message : String(error)}`);
        }
    }

    /*
    async processText(text: string, source: string): Promise<ProcessedDocument> {
        try {
            const chunks = await this.textSplitter.splitText(text);

            const documents: Document[] = chunks.map((chunk: string, index: number) => ({
                id: uuidv4(),
                content: chunk,
                source: `${source} - Chunk ${index + 1}`,
            }));

            return {
                id: uuidv4(),
                title: source,
                chunks: documents,
            };
        } catch (error) {
            throw new Error(`Failed to process text: ${error instanceof Error ? error.message : String(error)}`);
        }
    }
*/

    async processText(text: string, source: string): Promise<ProcessedDocument> {
        const chunks = this.splitByDictionaryEntries(text);

        const documents: Document[] = chunks.map((chunk, index) => ({
            id: uuidv4(),
            content: chunk,
            source: `${source} - Entry ${index + 1}`,
        }));

        return {
            id: uuidv4(),
            title: source,
            chunks: documents,
        };
    }

    private async extractPdfText(buffer: Buffer): Promise<string> {
        throw new Error('PDF extraction moved to API route');
    }
}

export const createDocumentProcessor = (chunkSize?: number, chunkOverlap?: number) => {
    return new DocumentProcessor(chunkSize, chunkOverlap);
};
