import { GoogleGenerativeAI } from '@google/generative-ai';
import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_GENERATIVE_AI_API_KEY || '');

export async function POST(req: Request) {
  const { oldCode, newCode, filePath } = await req.json();

  const prompt = `Summarize the code changes in ONE SHORT sentence (max 10 words).

File: ${filePath}

OLD CODE:
${oldCode}

NEW CODE:
${newCode}

Summary format: "Fixed/Added/Updated [what] in [where]"
Example: "Fixed flex-box alignment in login-button"`;

  try {
    // Using Gemini 2.5 Flash - fast and powerful
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const summary = response.text().trim();

    return NextResponse.json({ summary });
  } catch (error) {
    console.error('Gemini summarize error:', error);
    return NextResponse.json({ summary: 'Code updated' }, { status: 200 });
  }
}
