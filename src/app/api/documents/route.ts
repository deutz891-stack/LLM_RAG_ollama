import { writeFileSync, unlinkSync, readFileSync } from 'fs';
import { join } from 'path';
import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import mammoth from 'mammoth';
import { createOllamaClient } from '@/lib/ollama';
import { getVectorStore } from '@/lib/vectorStore';
import { createDocumentProcessor } from '@/lib/documentProcessor';

// 存储文档元数据
const uploadedDocuments = new Map<string, { name: string; uploadedAt: string }>();

// 简单的文本分割器（与 documentProcessor 中的相同逻辑）
function splitText(text: string, chunkSize: number = 1000, chunkOverlap: number = 200): string[] {
    const chunks: string[] = [];
    let separator = '';
    const separators = ['\n\n', '\n', ' ', ''];

    // 找到合适的分隔符
    for (let i = 0; i < separators.length; i++) {
        if (text.includes(separators[i])) {
            separator = separators[i];
            break;
        }
    }

    const splits = text.split(separator || '');
    let currentChunk = '';

    for (const split of splits) {
        if ((currentChunk + split).length > chunkSize) {
            if (currentChunk) chunks.push(currentChunk);
            currentChunk = split;
        } else {
            currentChunk += (currentChunk ? (separator || '') : '') + split;
        }
    }

    if (currentChunk) chunks.push(currentChunk);

    return chunks.filter(chunk => chunk.trim().length > 0);
}

async function extractDocxText(buffer: Buffer): Promise<string> {
    try {
        const result = await mammoth.extractRawText({ buffer });
        return result.value || '';
    } catch (error) {
        throw new Error(`Word extraction failed: ${error instanceof Error ? error.message : String(error)}`);
    }
}

async function extractPdfText(buffer: Buffer): Promise<string> {
    try {
        // 使用 pdf2json 提取 PDF 文本
        const PDFParser = require('pdf2json');

        return new Promise((resolve, reject) => {
            // 临时禁用控制台警告
            const originalWarn = console.warn;
            const originalError = console.error;
            console.warn = () => { };
            console.error = () => { };

            const pdfParser = new PDFParser();

            pdfParser.on('pdfParser_dataError', (errData: any) => {
                console.warn = originalWarn;
                console.error = originalError;
                reject(new Error(`PDF parsing error: ${errData}`));
            });

            pdfParser.on('pdfParser_dataReady', (pdfData: any) => {
                // 恢复控制台
                console.warn = originalWarn;
                console.error = originalError;

                let fullText = '';

                if (pdfData.Pages) {
                    for (const page of pdfData.Pages) {
                        if (page.Texts) {
                            for (const text of page.Texts) {
                                if (text.R && text.R[0]) {
                                    try {
                                        fullText += decodeURIComponent(text.R[0].T) + ' ';
                                    } catch (e) {
                                        // 如果解码失败，直接使用原始文本
                                        fullText += text.R[0].T + ' ';
                                    }
                                }
                            }
                        }
                        fullText += '\n';
                    }
                }

                resolve(fullText || '');
            });

            pdfParser.parseBuffer(buffer);
        });
    } catch (error) {
        throw new Error(`PDF extraction failed: ${error instanceof Error ? error.message : String(error)}`);
    }
}

export async function POST(request: NextRequest) {
    try {
        const formData = await request.formData();
        const file = formData.get('file') as File;

        if (!file) {
            return NextResponse.json({ error: 'No file provided' }, { status: 400 });
        }

        // 验证文件类型
        const allowedTypes = ['application/pdf', 'text/plain', 'text/markdown', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
        if (!allowedTypes.includes(file.type)) {
            return NextResponse.json({ error: 'Invalid file type. Only PDF, Word, and text files are allowed.' }, { status: 400 });
        }

        // 生成唯一的文件名
        const timestamp = Date.now();
        const fileName = `${timestamp}-${file.name}`;
        const uploadDir = join(process.cwd(), 'public', 'uploads');
        const filePath = join(uploadDir, fileName);

        // 保存文件
        const buffer = await file.arrayBuffer();
        writeFileSync(filePath, Buffer.from(buffer));

        try {
            // 处理文档
            let text = '';

            if (file.type === 'application/pdf') {
                // 使用 pdf-parse 提取 PDF 文本
                text = await extractPdfText(Buffer.from(buffer));
            } else if (file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
                // 提取 Word 文本
                text = await extractDocxText(Buffer.from(buffer));
            } else {
                // 读取文本文件
                text = readFileSync(filePath, 'utf-8');
            }

            // 分割文本成块
            const chunks = splitText(text);

            // 创建文档对象
            const documents = chunks.map((chunk, index) => ({
                id: uuidv4(),
                content: chunk,
                source: `${file.name} - Chunk ${index + 1}`,
            }));

            // 添加到向量存储
            const documentId = uuidv4();
            const ollamaClient = createOllamaClient();
            const vectorStore = getVectorStore(ollamaClient);

            await vectorStore.addDocuments(documents);

            // 保存元数据
            uploadedDocuments.set(documentId, {
                name: file.name,
                uploadedAt: new Date().toISOString(),
            });

            return NextResponse.json({
                success: true,
                documentId: documentId,
                fileName: file.name,
                chunks: documents.length,
            });
        } catch (error) {
            // 删除上传的文件如果处理失败
            try {
                unlinkSync(filePath);
            } catch (e) {
                // Ignore deletion error
            }
            throw error;
        }
    } catch (error) {
        return NextResponse.json(
            { error: `File processing failed: ${error instanceof Error ? error.message : String(error)}` },
            { status: 500 }
        );
    }
}

export async function GET() {
    try {
        const documents = Array.from(uploadedDocuments.entries()).map(([id, doc]) => ({
            id,
            ...doc,
        }));

        const ollamaClient = createOllamaClient();
        const vectorStore = getVectorStore(ollamaClient);
        const totalChunks = vectorStore.getSize();

        return NextResponse.json({
            documents,
            totalChunks,
        });
    } catch (error) {
        return NextResponse.json(
            { error: `Failed to fetch documents: ${error instanceof Error ? error.message : String(error)}` },
            { status: 500 }
        );
    }
}
