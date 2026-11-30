import { NextRequest, NextResponse } from 'next/server';

const SARVAM_TTS_URL = 'https://api.sarvam.ai/text-to-speech';

export async function POST(req: NextRequest) {
  try {
    const { text, language = 'hi-IN' } = await req.json();

    if (!text) {
      return NextResponse.json({ error: 'No text provided' }, { status: 400 });
    }

    const apiKey = process.env.SARVAM_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: 'Sarvam API key not configured' }, { status: 500 });
    }

    // Official modern Sarvam Bulbul v3 request with faster pace and timeout
    const response = await fetch(SARVAM_TTS_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-subscription-key': apiKey,
      },
      body: JSON.stringify({
        text,
        language_code: language,
        model: 'bulbul:v3',
        speaker: 'shubh',
        pace: 1.15,
      }),
      signal: AbortSignal.timeout(3500),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error('Sarvam TTS error:', errText);
      return NextResponse.json(
        { error: 'Text-to-speech failed', details: errText },
        { status: response.status }
      );
    }

    const data = await response.json();
    const audioBase64 = data.audios?.[0] || '';
    return NextResponse.json({ audioBase64 });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error('TTS route error:', msg);
    return NextResponse.json({ error: 'Internal server error', details: msg }, { status: 500 });
  }
}
