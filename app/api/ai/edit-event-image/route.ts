import { NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';

const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
  throw new Error('GEMINI_API_KEY is not configured');
}

const ai = new GoogleGenAI({
  apiKey,
});

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const imageUrl = String(body.imageUrl ?? '').trim();
    const prompt = String(body.prompt ?? '').trim();

    if (!imageUrl) {
      return NextResponse.json(
        { error: 'Image URL is required.' },
        { status: 400 }
      );
    }

    if (!prompt) {
      return NextResponse.json(
        { error: 'Prompt is required.' },
        { status: 400 }
      );
    }

    const imageResponse = await fetch(imageUrl);

    if (!imageResponse.ok) {
      return NextResponse.json(
        { error: 'Unable to fetch the event image.' },
        { status: 400 }
      );
    }

    const imageBuffer = Buffer.from(await imageResponse.arrayBuffer());
    const mimeType =
      imageResponse.headers.get('content-type') || 'image/jpeg';

    const response = await ai.models.generateContent({
      model: 'gemini-3.1-flash-image',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: prompt,
            },
            {
              inlineData: {
                data: imageBuffer.toString('base64'),
                mimeType,
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ['IMAGE'],
      },
    });

    const parts = response.candidates?.[0]?.content?.parts ?? [];

    const imagePart = parts.find(
      (part) => part.inlineData?.data
    );

    if (!imagePart?.inlineData?.data) {
      return NextResponse.json(
        { error: 'Gemini did not return an edited image.' },
        { status: 502 }
      );
    }

    const outputMimeType =
      imagePart.inlineData.mimeType || 'image/png';

    const editedImage = `data:${outputMimeType};base64,${imagePart.inlineData.data}`;

    return NextResponse.json({
      success: true,
      image: editedImage,
    });
  } catch (error) {
    console.error('Gemini event image editing error:', error);

    return NextResponse.json(
      { error: 'Unable to edit the event image.' },
      { status: 500 }
    );
  }
}