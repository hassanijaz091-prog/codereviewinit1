import { GoogleGenerativeAI } from '@google/generative-ai';
import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_GENERATIVE_AI_API_KEY || '');

export async function POST(req: Request) {
  const { prompt, language = 'typescript' } = await req.json();

  const systemPrompt = `You are an expert code generator. Generate clean, production-ready code based on the user's request.

CRITICAL: Wrap ALL generated code in <CODE_BLOCK language="...">...</CODE_BLOCK> tags so the VS Code extension can extract it.

Example:
<CODE_BLOCK language="typescript">
export function example() {
  return "Hello World";
}
</CODE_BLOCK>

Always include the language attribute and ensure the code is complete and functional.`;

  try {
    // Using Gemini 2.5 Flash - fast and powerful
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

    const fullPrompt = `${systemPrompt}\n\nUser Request: Generate ${language} code for: ${prompt}`;

    const result = await model.generateContentStream(fullPrompt);

    // Create a ReadableStream for streaming response
    const stream = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of result.stream) {
            const text = chunk.text();
            controller.enqueue(new TextEncoder().encode(text));
          }
          controller.close();
        } catch (error) {
          controller.error(error);
        }
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Transfer-Encoding': 'chunked',
      },
    });
  } catch (error) {
    console.error('Gemini API error:', error);
    return NextResponse.json(
      { error: 'Failed to generate code' },
      { status: 500 }
    );
  }
}
