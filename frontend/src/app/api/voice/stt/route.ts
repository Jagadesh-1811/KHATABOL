import { NextRequest, NextResponse } from 'next/server';

const SARVAM_STT_URL = 'https://api.sarvam.ai/speech-to-text';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const audioFile = formData.get('audio') as File | null;
    const language = (formData.get('language') as string) || 'hi-IN';

    if (!audioFile || audioFile.size === 0) {
      return NextResponse.json({ error: 'Audio file is empty or missing' }, { status: 400 });
    }

    if (audioFile.size < 500) {
      return NextResponse.json({ error: 'Audio duration too short' }, { status: 400 });
    }

    const apiKey = process.env.SARVAM_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: 'Sarvam API key not configured' }, { status: 500 });
    }

    const buffer = Buffer.from(await audioFile.arrayBuffer());

    // Determine clean format - prefer audio/wav for highest reliability with Sarvam
    const isWav = audioFile.type.includes('wav') || audioFile.name.endsWith('.wav');
    const mimeType = isWav ? 'audio/wav' : 'audio/webm';
    const extension = isWav ? 'wav' : 'webm';

    const cleanBlob = new Blob([buffer], { type: mimeType });
    const sarvamForm = new FormData();
    sarvamForm.append('file', cleanBlob, `recording.${extension}`);
    sarvamForm.append('model', 'saaras:v4');
    sarvamForm.append('language_code', language);
    sarvamForm.append('mode', 'transcribe');

    const response = await fetch(SARVAM_STT_URL, {
      method: 'POST',
      headers: {
        'api-subscription-key': apiKey,
      },
      body: sarvamForm,
    });

    if (!response.ok) {
      const errText = await response.text();
      console.warn('Sarvam STT non-200 response:', errText);
      return NextResponse.json(
        { error: 'Speech recognition failed', details: errText },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json({ transcript: data.transcript || '' });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error('STT route error:', msg);
    return NextResponse.json({ error: 'Internal server error', details: msg }, { status: 500 });
  }
}
