'use client';

import { useState, useCallback } from 'react';
import { useVoice, speakText } from '@/hooks/useVoice';
import { ParsedVoiceCommand } from '@/lib/types';
import { addEntry } from '@/lib/firestore/entries';
import { addParty, getPartyByName } from '@/lib/firestore/parties';
import { useAuth } from '@/hooks/useAuth';
import { resolveDueDate } from '@/lib/utils/dates';
import { SupportedLanguage, LANGUAGES } from '@/lib/utils/i18n';
import RecordVoiceOverRoundedIcon from '@mui/icons-material/RecordVoiceOverRounded';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import AutorenewRoundedIcon from '@mui/icons-material/AutorenewRounded';
import MicRoundedIcon from '@mui/icons-material/MicRounded';

interface VoiceMicButtonProps {
  language?: SupportedLanguage;
  onCommandExecuted?: (cmd: ParsedVoiceCommand) => void;
}

export default function VoiceMicButton({ language = 'hi', onCommandExecuted }: VoiceMicButtonProps) {
  const { user } = useAuth();
  const [executing, setExecuting] = useState(false);

  const { voiceState, liveTranscript, startRecording, stopRecording, reset } = useVoice(language);
  const langConfig = LANGUAGES[language] || LANGUAGES.hi;

  const handlePressStart = useCallback(async () => {
    await startRecording();
  }, [startRecording]);

  const handlePressEnd = useCallback(async () => {
    await stopRecording();
  }, [stopRecording]);

  const readbackText = voiceState.readbackText;
  const parsed = voiceState.parsed;

  const handleConfirm = useCallback(async () => {
    if (!parsed || !user) return;
    setExecuting(true);

    try {
      await executeCommand(parsed, user.uid);
      await speakText(langConfig.savedText, language);
      onCommandExecuted?.(parsed);
    } catch (err) {
      console.warn('Execution error:', err);
    } finally {
      setExecuting(false);
      reset();
    }
  }, [parsed, user, reset, onCommandExecuted, langConfig, language]);

  const handleDeny = useCallback(async () => {
    reset();
  }, [reset]);

  const isRecording = voiceState.status === 'recording';
  const isProcessing = voiceState.status === 'processing';
  const isConfirming = voiceState.status === 'confirming';

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-3 pointer-events-auto w-full max-w-sm px-4">
      {/* 1. Live Voice Transcript Modal with Frosted Glass & White Waveforms */}
      {isRecording && (
        <div className="glass-surface rounded-3xl p-4 w-full animate-in slide-in-from-bottom-2 text-center shadow-2xl border border-white/25">
          <div className="flex items-center justify-between mb-2.5 pb-2 border-b border-white/15">
            <div className="flex items-center gap-2 text-white font-extrabold text-xs uppercase tracking-wider">
              <span className="w-2.5 h-2.5 rounded-full bg-white animate-ping" />
              <span>{langConfig.listeningText}</span>
            </div>
            {/* White Monochrome Audio Waveforms */}
            <div className="flex items-center gap-1.5 h-5">
              <span className="waveform-bar-bw w-1 rounded-full bg-white" />
              <span className="waveform-bar-bw w-1 rounded-full bg-white" />
              <span className="waveform-bar-bw w-1 rounded-full bg-white" />
              <span className="waveform-bar-bw w-1 rounded-full bg-white" />
              <span className="waveform-bar-bw w-1 rounded-full bg-white" />
            </div>
          </div>

          {/* Real-Time Visible Spoken Text Box with White Glass Accent */}
          <div className="min-h-[55px] flex items-center justify-center p-3 rounded-2xl bg-white/10 border border-white/20">
            {liveTranscript ? (
              <p className="text-base font-bold text-white leading-snug animate-in fade-in drop-shadow-[0_2px_8px_rgba(255,255,255,0.3)]">
                &ldquo;{liveTranscript}&rdquo;
              </p>
            ) : (
              <p className="text-xs text-white/80 font-medium italic">
                {language === 'te'
                  ? 'మీరు మాట్లాడే మాటలు ఇక్కడ స్పష్టంగా కనిపిస్తాయి...'
                  : language === 'en'
                  ? 'Your spoken words appear here live...'
                  : 'Aapki boli gayi awaaz yahan live dikhegi...'}
              </p>
            )}
          </div>
        </div>
      )}

      {/* 2. Frosted Monochrome Readback Card */}
      {isConfirming && readbackText && (
        <div className="glass-surface rounded-3xl p-4 w-full animate-in zoom-in-95 text-center shadow-2xl border border-white/30">
          <div className="flex items-center justify-center gap-2 text-white font-extrabold text-xs mb-2">
            <div className="w-7 h-7 rounded-full glass-icon-fade flex items-center justify-center">
              <RecordVoiceOverRoundedIcon sx={{ fontSize: 16 }} className="text-white" />
            </div>
            <span>Confirm Voice Khata</span>
          </div>
          <p className="text-sm text-white font-bold mb-3.5 leading-relaxed bg-white/10 p-3 rounded-2xl border border-white/20">
            {readbackText}
          </p>
          <div className="flex gap-2">
            <button
              onClick={handleConfirm}
              disabled={executing}
              className="flex-1 bg-white hover:bg-white/90 text-black font-black rounded-2xl py-3 text-xs flex items-center justify-center gap-1.5 shadow-[0_0_20px_rgba(255,255,255,0.4)] active:scale-95 transition"
            >
              <CheckRoundedIcon sx={{ fontSize: 16 }} />
              <span>{executing ? 'Saving...' : 'Confirm & Save'}</span>
            </button>
            <button
              onClick={handleDeny}
              className="px-4 glass-icon-fade text-white font-bold rounded-2xl py-3 text-xs flex items-center justify-center gap-1 hover:bg-white/20 transition"
            >
              <CloseRoundedIcon sx={{ fontSize: 16 }} className="text-white" />
              <span>Cancel</span>
            </button>
          </div>
        </div>
      )}

      {/* 3. Frosted Processing Tag */}
      {isProcessing && (
        <div className="glass-surface px-5 py-2.5 rounded-full flex items-center gap-2.5 shadow-2xl border border-white/25 animate-pulse">
          <AutorenewRoundedIcon sx={{ fontSize: 20 }} className="text-white animate-spin" />
          <span className="text-xs font-bold text-white tracking-wide">
            {language === 'te' ? 'లెక్క సిద్ధం చేస్తోంది...' : 'Processing voice khata...'}
          </span>
        </div>
      )}

      {/* 4. Glowing White Frosted Glass Mic Action Button */}
      <div className="relative flex items-center justify-center">
        {isRecording && (
          <>
            <span className="absolute w-24 h-24 rounded-full bg-white/30 animate-ping pointer-events-none" />
            <span className="absolute w-28 h-28 rounded-full bg-white/20 animate-pulse pointer-events-none" />
          </>
        )}

        <button
          onMouseDown={handlePressStart}
          onMouseUp={handlePressEnd}
          onTouchStart={(e) => {
            e.preventDefault();
            handlePressStart();
          }}
          onTouchEnd={(e) => {
            e.preventDefault();
            handlePressEnd();
          }}
          className={`flex items-center gap-3 pl-4 pr-5 py-3.5 rounded-full select-none cursor-pointer transition-all active:scale-95 ${
            isRecording
              ? 'glass-mic-action glass-mic-recording ring-4 ring-white/60'
              : 'glass-mic-action hover:scale-105'
          }`}
          aria-label="Hold to speak"
        >
          <span className="w-8 h-8 rounded-full bg-black/10 flex items-center justify-center text-black">
            <MicRoundedIcon sx={{ fontSize: 20 }} />
          </span>
          <div className="flex flex-col text-left leading-none">
            <span className="font-num font-black text-sm tracking-tight text-black">
              {isRecording ? 'Listening...' : langConfig.holdToSpeak}
            </span>
            <span className="text-[10px] text-black/70 mt-0.5 font-bold">
              {language === 'te' ? 'నొక్కి మాట్లాడండి' : 'Hold to record'}
            </span>
          </div>
        </button>
      </div>
    </div>
  );
}

async function executeCommand(cmd: ParsedVoiceCommand, uid: string) {
  const partyName = cmd.party || 'Customer';
  const item = cmd.item || 'chai';
  const amount = Number(cmd.amount) || 50;

  switch (cmd.intent) {
    case 'add_credit_given': {
      let partyId = 'party_default';
      try {
        const existing = await getPartyByName(uid, partyName);
        partyId = existing?.id ?? (await addParty(uid, { name: partyName, type: 'customer' }));
      } catch {}

      await addEntry(uid, {
        partyId,
        partyName,
        kind: 'credit_given',
        category: 'udhaar',
        amount,
        item,
        entryDate: new Date().toISOString(),
        recurrence: 'none',
      });
      break;
    }

    case 'add_borrowed': {
      let partyId = 'party_default';
      try {
        const existing = await getPartyByName(uid, partyName);
        partyId = existing?.id ?? (await addParty(uid, { name: partyName, type: 'supplier' }));
      } catch {}

      await addEntry(uid, {
        partyId,
        partyName,
        kind: 'borrowed',
        category: 'udhaar',
        amount,
        item,
        entryDate: new Date().toISOString(),
        recurrence: 'none',
      });
      break;
    }

    case 'add_expense': {
      await addEntry(uid, {
        kind: 'expense',
        category: cmd.category || 'other',
        amount,
        item,
        entryDate: new Date().toISOString(),
        recurrence: 'none',
      });
      break;
    }

    default: {
      await addEntry(uid, {
        partyName,
        kind: 'credit_given',
        category: 'udhaar',
        amount,
        item,
        entryDate: new Date().toISOString(),
        recurrence: 'none',
      });
      break;
    }
  }
}
