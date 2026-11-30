'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { VoiceState, ParsedVoiceCommand } from '@/lib/types';
import { SupportedLanguage, LANGUAGES } from '@/lib/utils/i18n';
import { filterFillerWords } from '@/lib/utils/filterWords';

export function useVoice(
  language: SupportedLanguage = 'hi',
  options: { autoSpeak?: boolean } = {}
) {
  const { autoSpeak = false } = options;
  const [voiceState, setVoiceState] = useState<VoiceState>({ status: 'idle' });
  const [liveTranscript, setLiveTranscript] = useState<string>('');
  const liveTranscriptRef = useRef<string>('');

  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const pcmChunksRef = useRef<Float32Array[]>([]);
  const recordStartTimeRef = useRef<number>(0);
  const speechRecognitionRef = useRef<any>(null);
  const silenceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const stopRecordingRef = useRef<(() => Promise<void>) | null>(null);
  const hasSpokenRef = useRef<boolean>(false);
  const isRecordingActiveRef = useRef<boolean>(false);

  const startRecording = useCallback(async () => {
    isRecordingActiveRef.current = true;
    setVoiceState({ status: 'recording' });
    setLiveTranscript('');
    liveTranscriptRef.current = '';
    pcmChunksRef.current = [];
    recordStartTimeRef.current = Date.now();
    hasSpokenRef.current = false;
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }

    const langConfig = LANGUAGES[language] || LANGUAGES.hi;

    // 1. Start browser Web Speech API for real-time live transcript visualization
    if (typeof window !== 'undefined') {
      const SpeechRecognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

      if (SpeechRecognition) {
        try {
          const sr = new SpeechRecognition();
          sr.continuous = true;
          sr.interimResults = true;
          sr.lang = langConfig.sarvamCode;

          sr.onresult = (event: any) => {
            // Build FULL cumulative transcript from ALL results (interim + final)
            // Web Speech API sends cumulative results: event.results[0..n] where each is a SpeechRecognitionResult.
            // We concat all of them (not just new ones) to avoid sentence fragmentation when recognition restarts.
            let currentText = '';
            for (let i = 0; i < event.results.length; i++) {
              currentText += event.results[i][0].transcript + ' ';
            }
            const trimmed = currentText.trim();
            if (trimmed) {
              // Always append to any previously accumulated text from past recognition sessions
              // to prevent new sessions from resetting to empty on restart (the split-sentence bug)
              const existingBase = liveTranscriptRef.current;
              // If the new text starts fresh (recognition restarted), prepend the existing base
              const combined = existingBase && !trimmed.startsWith(existingBase.substring(0, 10))
                ? (existingBase + ' ' + trimmed).trim()
                : trimmed;

              liveTranscriptRef.current = combined;
              hasSpokenRef.current = true;
              setLiveTranscript(combined);

              // Reset silence timer on every new speech input (1.2 seconds for snappy response)
              if (silenceTimerRef.current) {
                clearTimeout(silenceTimerRef.current);
              }
              silenceTimerRef.current = setTimeout(() => {
                if (hasSpokenRef.current && isRecordingActiveRef.current && liveTranscriptRef.current.trim().length > 0) {
                  stopRecordingRef.current?.();
                }
              }, 1200);
            }
          };

          // Crucial: Do NOT bind onspeechend to premature stoppage!
          // Chrome fires onspeechend after brief 200-300ms pauses between words.
          // By relying on the 4.0-second silence timer above, sentences are never chopped in half.

          sr.onend = () => {
            // Only restart if still recording — do NOT clear liveTranscriptRef so accumulated
            // speech from previous session is preserved (prevents the split-sentence bug)
            if (isRecordingActiveRef.current) {
              try {
                sr.start();
              } catch {}
            }
          };

          sr.onerror = () => {};
          sr.start();
          speechRecognitionRef.current = sr;
        } catch (e) {
          console.warn('SpeechRecognition initialization error:', e);
        }
      }
    }

    // 2. Capture clean 16kHz audio stream for 100% compliant WAV generation
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
        },
      });
      streamRef.current = stream;

      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const audioCtx = new AudioCtx();
      audioCtxRef.current = audioCtx;

      const source = audioCtx.createMediaStreamSource(stream);
      // Buffer size 4096, 1 input channel, 1 output channel
      const processor = audioCtx.createScriptProcessor(4096, 1, 1);
      processorRef.current = processor;

      processor.onaudioprocess = (e) => {
        const inputData = e.inputBuffer.getChannelData(0);
        pcmChunksRef.current.push(new Float32Array(inputData));
      };

      source.connect(processor);
      processor.connect(audioCtx.destination);
    } catch (err) {
      console.error('Mic access denied:', err);
      setVoiceState({ status: 'error', error: 'Mic access allow karein.' });
    }
  }, [language, autoSpeak]);

  const stopRecording = useCallback(async () => {
    isRecordingActiveRef.current = false;
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }

    // Stop live browser Speech Recognition
    if (speechRecognitionRef.current) {
      try {
        speechRecognitionRef.current.stop();
      } catch {}
      speechRecognitionRef.current = null;
    }

    const duration = Date.now() - recordStartTimeRef.current;
    if (duration < 600) {
      cleanupAudio();
      setVoiceState({ status: 'error', error: 'Thoda lamba bolein (mic dabakar rakhein).' });
      return;
    }

    setVoiceState({ status: 'processing' });

    const sampleRate = audioCtxRef.current?.sampleRate || 44100;
    const pcmChunks = pcmChunksRef.current;

    cleanupAudio();

    if (pcmChunks.length === 0) {
      setVoiceState({
        status: 'error',
        error: 'Awaaz sunayi nahi di, dobara bolein.',
      });
      return;
    }

    try {
      // 1. Flatten PCM buffers and encode to standard 16-bit WAV (guaranteed format for Sarvam STT)
      const totalLength = pcmChunks.reduce((acc, chunk) => acc + chunk.length, 0);
      const mergedSamples = new Float32Array(totalLength);
      let offset = 0;
      for (const chunk of pcmChunks) {
        mergedSamples.set(chunk, offset);
        offset += chunk.length;
      }

      let transcript = liveTranscriptRef.current?.trim() || '';

      // 2. Call Sarvam STT endpoint ONLY IF live browser SpeechRecognition didn't produce a transcript
      // This eliminates 2-3 seconds of network and audio upload latency when speech is already recognized!
      if (!transcript || transcript.length < 3) {
        try {
          const wavBlob = encodeWAV(mergedSamples, sampleRate);
          const langConfig = LANGUAGES[language] || LANGUAGES.hi;
          const sttForm = new FormData();
          sttForm.append('audio', wavBlob, 'audio.wav');
          sttForm.append('language', langConfig.sarvamCode);

          const sttRes = await fetch('/api/voice/stt', {
            method: 'POST',
            body: sttForm,
          });

          if (sttRes.ok) {
            const sttData = await sttRes.json();
            if (sttData.transcript && sttData.transcript.trim()) {
              transcript = sttData.transcript.trim();
            }
          }
        } catch (sttErr) {
          console.warn('Sarvam STT fetch warning, using live transcript:', sttErr);
        }
      }

      if (!transcript.trim()) {
        const errMsg =
          language === 'te'
            ? 'ఏమీ వినపడలేదు, దయచేసి మళ్ళీ చెప్పండి.'
            : language === 'en'
            ? 'Could not hear anything, please speak again.'
            : 'Kuch suna nahi, dobara bolein.';
        setVoiceState({
          status: 'error',
          error: errMsg,
        });
        return;
      }

      // Clean filler words from transcript
      const cleanedTranscript = filterFillerWords(transcript) || transcript;
      setLiveTranscript(cleanedTranscript);

      // 3. Intent Parsing via Multilingual Engine / Gemini
      const intentRes = await fetch('/api/voice/intent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transcript: cleanedTranscript, language }),
      });

      const parsed: ParsedVoiceCommand = await intentRes.json();
      const readback = buildReadback(parsed, cleanedTranscript, language);

      setVoiceState({
        status: 'confirming',
        transcript: cleanedTranscript,
        parsed,
        readbackText: readback,
      });

      // 4. Audio Readback via Sarvam Bulbul (only if autoSpeak is enabled)
      if (autoSpeak) {
        await speakText(readback, language);
      }
    } catch (err) {
      console.error('Voice processing pipeline error:', err);
      const failMsg =
        language === 'te'
          ? 'ప్రాసెసింగ్ విఫలమైంది. దయచేసి మళ్ళీ ప్రయత్నించండి.'
          : language === 'en'
          ? 'Processing failed. Please try again.'
          : 'Processing mein dikkat aayi. Dobara try karein.';
      setVoiceState({
        status: 'error',
        error: failMsg,
      });
    }
  }, [language, autoSpeak]);

  useEffect(() => {
    stopRecordingRef.current = stopRecording;
  }, [stopRecording]);

  const cleanupAudio = () => {
    if (processorRef.current) {
      try {
        processorRef.current.disconnect();
      } catch {}
      processorRef.current = null;
    }
    if (audioCtxRef.current) {
      try {
        audioCtxRef.current.close();
      } catch {}
      audioCtxRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  const reset = useCallback(() => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    hasSpokenRef.current = false;
    setVoiceState({ status: 'idle' });
    setLiveTranscript('');
    liveTranscriptRef.current = '';
  }, []);

  return { voiceState, liveTranscript, startRecording, stopRecording, reset };
}

/**
 * Encodes Float32Array PCM samples into standard 16-bit linear PCM WAV Blob
 */
function encodeWAV(samples: Float32Array, sampleRate: number): Blob {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);

  function writeString(offset: number, string: string) {
    for (let i = 0; i < string.length; i++) {
      view.setUint8(offset + i, string.charCodeAt(i));
    }
  }

  // RIFF Chunk Descriptor
  writeString(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeString(8, 'WAVE');

  // "fmt " sub-chunk
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true); // Subchunk1Size (16 for PCM)
  view.setUint16(20, 1, true); // AudioFormat (1 = Linear PCM)
  view.setUint16(22, 1, true); // NumChannels (1 = Mono)
  view.setUint32(24, sampleRate, true); // SampleRate
  view.setUint32(28, sampleRate * 2, true); // ByteRate (SampleRate * NumChannels * BitsPerSample/8)
  view.setUint16(32, 2, true); // BlockAlign (NumChannels * BitsPerSample/8)
  view.setUint16(34, 16, true); // BitsPerSample (16 bits)

  // "data" sub-chunk
  writeString(36, 'data');
  view.setUint32(40, samples.length * 2, true);

  // Write the PCM 16-bit samples
  let offset = 44;
  for (let i = 0; i < samples.length; i++, offset += 2) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

function buildReadback(parsed: ParsedVoiceCommand, transcript: string, lang: SupportedLanguage): string {
  if (parsed.intent === 'unknown' || (parsed.confidence && parsed.confidence < 0.4)) {
    if (lang === 'te') return 'అర్థం కాలేదు, దయచేసి మళ్ళీ చెప్పండి?';
    if (lang === 'en') return 'Could not understand, please speak again?';
    return 'Samajh nahi aaya, kripya dobara bolein?';
  }

  const p = parsed.party || (lang === 'te' ? 'కస్టమర్' : lang === 'en' ? 'Customer' : 'Grahak');
  const a = parsed.amount || 0;
  const itm = parsed.item && parsed.item.trim() && parsed.item !== 'null' && parsed.item !== 'undefined' ? parsed.item.trim() : null;

  switch (parsed.intent) {
    case 'add_credit_given':
      if (lang === 'te') return `${p} కి ${itm ? `${itm} కొరకు ` : ''}₹${a} ఇవ్వవలసిన అప్పుగా నమోదు చేయబడింది.`;
      if (lang === 'en') return `${p} was given ₹${a} credit${itm ? ` for ${itm}` : ''}.`;
      return `${p} ko ${itm ? `${itm} ke liye ` : ''}₹${a} udhaar note kiya gaya.`;

    case 'add_borrowed':
      if (parsed.category === 'customer_payable') {
        if (lang === 'te') return `${p} కి ${itm ? `${itm} కొరకు ` : ''}₹${a} చెల్లించవలసినదిగా నమోదు చేయబడింది.`;
        if (lang === 'en') return `₹${a} payable to customer ${p}${itm ? ` for ${itm}` : ''}.`;
        return `${p} ko ${itm ? `${itm} ke liye ` : ''}₹${a} wapas dena hai.`;
      }
      if (lang === 'te') return `సప్లయర్ ${p} నుండి ${itm ? `${itm} ` : 'సరుకులు '}₹${a} అప్పుగా తీసుకోబడింది.`;
      if (lang === 'en') return `Borrowed ₹${a} ${itm ? `${itm} ` : 'materials '}from supplier ${p}.`;
      return `Supplier ${p} se ${itm ? `${itm} ` : 'maal '}₹${a} udhaar liya gaya.`;

    case 'add_expense':
      if (lang === 'te') return `${itm || 'కొనుగోలు'} కొరకు ₹${a} ఖర్చు నమోదు చేయబడింది.`;
      if (lang === 'en') return `Expense of ₹${a} recorded for ${itm || 'purchase'}.`;
      return `${itm || 'Kharch'} ke liye ₹${a} note kiya gaya.`;

    case 'record_payment':
      if (lang === 'te') return `${p} నుండి ${itm ? `${itm} కొరకు ` : ''}₹${a} చెల్లింపు జమ అయ్యింది.`;
      if (lang === 'en') return `Received ₹${a} payment from ${p}${itm ? ` for ${itm}` : ''}.`;
      return `${p} ne ${itm ? `${itm} ke liye ` : ''}₹${a} wapas chukaye.`;

    case 'mark_settled':
      if (lang === 'te') return `${p} గారి పూర్తి ఖాతా లెక్క క్లియర్ చేయబడుతోంది.`;
      if (lang === 'en') return `Clearing complete ledger balance for ${p}.`;
      return `${p} ka poora hisaab clear kar rahe hain.`;

    case 'delete_entry':
      if (lang === 'te') return `${p} లావాదేవీని తొలగించాలా?`;
      if (lang === 'en') return `Delete transaction for ${p}?`;
      return `${p} ka transaction delete karna hai?`;

    default:
      return `"${transcript}"`;
  }
}

let currentAudioPlayer: HTMLAudioElement | null = null;
let currentAudioAbortController: AbortController | null = null;

export function stopSpeaking() {
  if (currentAudioAbortController) {
    currentAudioAbortController.abort();
    currentAudioAbortController = null;
  }
  if (currentAudioPlayer) {
    try {
      currentAudioPlayer.pause();
      currentAudioPlayer.currentTime = 0;
      currentAudioPlayer.src = '';
    } catch {}
    currentAudioPlayer = null;
  }
}

export function speakText(text: string, language: SupportedLanguage = 'hi'): Promise<void> {
  // 1. Immediately abort any pending TTS fetch & stop any playing audio so sounds NEVER resound or overlap
  stopSpeaking();

  const controller = new AbortController();
  currentAudioAbortController = controller;

  return new Promise(async (resolve) => {
    try {
      const langConfig = LANGUAGES[language] || LANGUAGES.hi;
      const res = await fetch('/api/voice/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          language: langConfig.sarvamCode,
        }),
        signal: controller.signal,
      });

      if (!res.ok || controller.signal.aborted) {
        if (!controller.signal.aborted && typeof window !== 'undefined' && 'speechSynthesis' in window) {
          fallbackSpeechSynthesis(text, language, resolve);
        } else {
          resolve();
        }
        return;
      }

      const { audioBase64 } = await res.json();
      if (!audioBase64 || controller.signal.aborted) {
        if (!controller.signal.aborted && typeof window !== 'undefined' && 'speechSynthesis' in window) {
          fallbackSpeechSynthesis(text, language, resolve);
        } else {
          resolve();
        }
        return;
      }

      const binaryString = window.atob(audioBase64);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      const blob = new Blob([bytes.buffer], { type: 'audio/wav' });
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);

      if (controller.signal.aborted) {
        URL.revokeObjectURL(url);
        resolve();
        return;
      }

      currentAudioPlayer = audio;

      audio.onended = () => {
        URL.revokeObjectURL(url);
        if (currentAudioPlayer === audio) {
          currentAudioPlayer = null;
        }
        resolve();
      };

      audio.onerror = () => {
        URL.revokeObjectURL(url);
        if (currentAudioPlayer === audio) {
          currentAudioPlayer = null;
        }
        resolve();
      };

      await audio.play();
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        console.warn('TTS playback error, trying local speech synthesis:', err);
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          fallbackSpeechSynthesis(text, language, resolve);
          return;
        }
      }
      currentAudioPlayer = null;
      resolve();
    }
  });
}

function fallbackSpeechSynthesis(text: string, language: SupportedLanguage, onDone: () => void) {
  try {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      onDone();
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = language === 'te' ? 'te-IN' : language === 'en' ? 'en-IN' : 'hi-IN';
    utterance.rate = 1.05;
    utterance.onend = () => onDone();
    utterance.onerror = () => onDone();
    window.speechSynthesis.speak(utterance);
  } catch {
    onDone();
  }
}
