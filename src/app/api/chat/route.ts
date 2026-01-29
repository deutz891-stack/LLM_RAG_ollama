import { NextRequest, NextResponse } from 'next/server';
import { createOllamaClient } from '@/lib/ollama';
import { getVectorStore } from '@/lib/vectorStore';
import { createRAGEngine } from '@/lib/ragEngine';

export async function POST(request: NextRequest) {
    try {
        const { query, stream } = await request.json();

        if (!query) {
            return NextResponse.json({ error: 'Query is required' }, { status: 400 });
        }

        const ollamaClient = createOllamaClient();
        const vectorStore = getVectorStore(ollamaClient);
        const ragEngine = createRAGEngine(ollamaClient, vectorStore);

        if (stream) {
            // 流式响应
            return new NextResponse(
                new ReadableStream({
                    async start(controller) {
                        try {
                            for await (const result of ragEngine.generateAnswerStream(query)) {
                                controller.enqueue(
                                    new TextEncoder().encode(
                                        `data: ${JSON.stringify(result)}\n\n`
                                    )
                                );
                            }
                            controller.close();
                        } catch (error) {
                            controller.error(error);
                        }
                    },
                }),
                {
                    headers: {
                        'Content-Type': 'text/event-stream',
                        'Cache-Control': 'no-cache',
                        'Connection': 'keep-alive',
                    },
                }
            );
        } else {
            // 常规响应
            const result = await ragEngine.generateAnswer(query);
            return NextResponse.json(result);
        }
    } catch (error) {
        return NextResponse.json(
            { error: `Chat failed: ${error instanceof Error ? error.message : String(error)}` },
            { status: 500 }
        );
    }
}
