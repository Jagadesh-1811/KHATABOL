'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import Image from 'next/image';
import { useVoice, speakText, stopSpeaking } from '@/hooks/useVoice';
import { ParsedVoiceCommand, Entry } from '@/lib/types';
import { addEntry, subscribeEntries, markSettled, schedulePromiseReminder, deleteEntry } from '@/lib/firestore/entries';
import { addParty, getPartyByName } from '@/lib/firestore/parties';
import { useAuth } from '@/hooks/useAuth';
import { formatINR, formatDate, resolveDueDate } from '@/lib/utils/dates';
import { SupportedLanguage, LANGUAGES } from '@/lib/utils/i18n';
import TranslateRoundedIcon from '@mui/icons-material/TranslateRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import MicRoundedIcon from '@mui/icons-material/MicRounded';
import RecordVoiceOverRoundedIcon from '@mui/icons-material/RecordVoiceOverRounded';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import PriceCheckRoundedIcon from '@mui/icons-material/PriceCheckRounded';
import CampaignRoundedIcon from '@mui/icons-material/CampaignRounded';
import TaskAltRoundedIcon from '@mui/icons-material/TaskAltRounded';
import ScheduleRoundedIcon from '@mui/icons-material/ScheduleRounded';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import CalendarMonthRoundedIcon from '@mui/icons-material/CalendarMonthRounded';
import StopRoundedIcon from '@mui/icons-material/StopRounded';
import VolumeUpRoundedIcon from '@mui/icons-material/VolumeUpRounded';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import ReplayRoundedIcon from '@mui/icons-material/ReplayRounded';
import EditNoteRoundedIcon from '@mui/icons-material/EditNoteRounded';
import Orb from '@/components/ui/Orb';

interface SpeechRecognitionEvent {
  results: {
    length: number;
    [index: number]: {
      [index: number]: {
        transcript: string;
      };
      isFinal?: boolean;
    };
  };
}

interface SpeechRecognitionErrorEvent {
  error: string;
  message?: string;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  abort?: () => void;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
}

interface IWindow extends Window {
  SpeechRecognition?: {
    new (): SpeechRecognitionInstance;
  };
  webkitSpeechRecognition?: {
    new (): SpeechRecognitionInstance;
  };
}

interface VoiceRecordingPageProps {
  language?: SupportedLanguage;
  onClose: () => void;
  onCommandExecuted?: (cmd: ParsedVoiceCommand) => void;
  initialPartyToClear?: {
    partyName: string;
    amount: number;
    entryId?: string;
  };
  userId?: string;
}

export default function VoiceRecordingPage({
  language = 'hi',
  onClose,
  onCommandExecuted,
  initialPartyToClear,
  userId,
}: VoiceRecordingPageProps) {
  const { user } = useAuth();
  const effectiveUid =
    userId ||
    user?.uid ||
    (typeof window !== 'undefined'
      ? JSON.parse(localStorage.getItem('chai_tapri_dev_user') || '{}')?.uid || 'demo_user'
      : 'demo_user');
  const [stage, setStage] = useState<
    'recording' | 'processing' | 'asking_confirmation' | 'settling_inquiry' | 'settling_date_inquiry' | 'saved' | 'cancelled' | 'error'
  >(initialPartyToClear ? 'settling_inquiry' : 'recording');
  const [confirmStatusText, setConfirmStatusText] = useState<string>('');
  const [settlingParty, setSettlingParty] = useState(initialPartyToClear?.partyName || '');
  const [settlingAmount, setSettlingAmount] = useState(initialPartyToClear?.amount || 0);
  const [settlingEntryId, setSettlingEntryId] = useState(initialPartyToClear?.entryId || '');
  const [inquiryAttempt, setInquiryAttempt] = useState(1);
  const [settlingStatusText, setSettlingStatusText] = useState('');
  const [promisedDateText, setPromisedDateText] = useState('');
  const [isEditingParsed, setIsEditingParsed] = useState(false);
  const [editParty, setEditParty] = useState('');
  const [editAmount, setEditAmount] = useState<number>(0);
  const [editItem, setEditItem] = useState('');
  const [parsedCommand, setParsedCommand] = useState<ParsedVoiceCommand | null>(null);

  // Pass autoSpeak: false so readback does not clash with the unified confirmation question
  const { voiceState, liveTranscript, audioLevel, isSpeechDetected, startRecording, stopRecording, reset } = useVoice(language, { autoSpeak: false });
  const langConfig = LANGUAGES[language] || LANGUAGES.hi;

  const confirmRecognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const parsedRef = useRef<ParsedVoiceCommand | null>(null);
  const isPromptingRef = useRef<boolean>(false);
  const hasStartedRef = useRef<boolean>(false);
  const hasSavedRef = useRef<boolean>(false);
  const hasActionTakenRef = useRef<boolean>(false);
  const inquiryAttemptRef = useRef<number>(1);
  const entriesRef = useRef<Entry[]>([]);
  const stageRef = useRef(stage);

  useEffect(() => {
    stageRef.current = stage;
  }, [stage]);

  // Load user entries for party balance matching
  useEffect(() => {
    if (!effectiveUid) return;
    const unsub = subscribeEntries(effectiveUid, (data) => {
      entriesRef.current = data;
    });
    return () => unsub();
  }, [effectiveUid]);

  // Clean up SpeechRecognition
  const cleanupConfirmationRecognizer = useCallback(() => {
    if (confirmRecognitionRef.current) {
      try {
        confirmRecognitionRef.current.onresult = null;
        confirmRecognitionRef.current.onerror = null;
        confirmRecognitionRef.current.onend = null;
        confirmRecognitionRef.current.stop();
      } catch {}
      confirmRecognitionRef.current = null;
    }
  }, []);

  async function askSettlementInquiry(
    attempt: number,
    party: string,
    amount: number,
    entryId: string,
    matchedEntries: Entry[]
  ) {
    if (hasActionTakenRef.current) return;
    setStage('settling_inquiry');
    setInquiryAttempt(attempt);

    let promptSpeech = '';
    if (attempt === 1) {
      if (language === 'te') {
        promptSpeech = `${party} గారి మొత్తం బాకీ ₹${amount} చెల్లించారా లేదా? చెల్లించారా లేదా అని చెప్పండి.`;
      } else if (language === 'en') {
        promptSpeech = `Has ${party} paid the total balance of ₹${amount} or not? Please say paid or not paid.`;
      } else {
        promptSpeech = `Kya ${party} ne kul baaki ₹${amount} chuka diya ya nahi? Chuka diya ya nahi bolein.`;
      }
    } else if (attempt === 2) {
      if (language === 'te') {
        promptSpeech = `దయచేసి స్పష్టంగా చెప్పండి, ${party} బాకీ ₹${amount} చెల్లించారా లేదా?`;
      } else if (language === 'en') {
        promptSpeech = `Please say clearly, did ${party} pay the balance of ₹${amount} or not?`;
      } else {
        promptSpeech = `Kripya dobara bolein, ${party} ka baaki ₹${amount} chuka diya ya nahi?`;
      }
    } else {
      if (language === 'te') {
        promptSpeech = `చివరిసారిగా అడుగుతున్నాను, ${party} బాకీ చెల్లించారా లేదా? అవును లేదా కాదు అనండి.`;
      } else if (language === 'en') {
        promptSpeech = `Final check: has ${party} paid the amount? Say yes or no.`;
      } else {
        promptSpeech = `Aakhri baar pooch rahe hain, kya ${party} ne hisaab chuka diya? Haan ya nahi bolein.`;
      }
    }

    setSettlingStatusText(promptSpeech);
    await speakText(promptSpeech, language);

    listenForSettlementInquiryAnswer(attempt, party, amount, entryId, matchedEntries);
  };

  async function handlePaidConfirmed(
    party: string,
    amount: number,
    entryId: string,
    matchedEntries: Entry[]
  ) {
    if (!user) return;
    setStage('saved');

    if (entryId) {
      await markSettled(user.uid, entryId);
    }
    for (const e of matchedEntries) {
      if (e.id !== entryId) {
        await markSettled(user.uid, e.id);
      }
    }

    const confirmMsg =
      language === 'te'
        ? `${party} గారి మొత్తం లెక్క క్లియర్ చేయబడింది మరియు నమోదు చేయబడింది.`
        : language === 'en'
        ? `${party}'s balance has been cleared and recorded as paid.`
        : `${party} ka hisaab chukta ho gaya aur note kar liya gaya hai.`;

    await speakText(confirmMsg, language);
    setTimeout(() => onClose(), 1800);
  };

  async function handleNotPaidReminderFlow(
    party: string,
    amount: number,
    entryId: string
  ) {
    hasActionTakenRef.current = false;
    setStage('settling_date_inquiry');

    let reminderSpeech = '';
    if (language === 'te') {
      reminderSpeech = `గుర్తుంచుకోండి: ${party} గారి పెండింగ్ మొత్తం ₹${amount} ఇంకా రావాల్సి ఉంది. వారు ఎప్పుడు చెల్లిస్తానని చెప్పారు? తేదీ లేదా వారం చెప్పండి.`;
    } else if (language === 'en') {
      reminderSpeech = `Reminder: ${party}'s pending balance of ₹${amount} is still to be collected. When did they promise to pay? Please say the date or day.`;
    } else {
      reminderSpeech = `Dhyan rahe: ${party} ka kul ₹${amount} aana abhi baaki hai. Unhone kab dene ka vada kiya hai? Agli taareekh ya din bolein.`;
    }

    setSettlingStatusText(reminderSpeech);
    await speakText(reminderSpeech, language);

    listenForPromiseDate(party, amount, entryId);
  };

  function listenForPromiseDate(party: string, amount: number, entryId: string) {
    if (typeof window === 'undefined') return;
    const SpeechRecognition =
      (window as unknown as IWindow).SpeechRecognition || (window as unknown as IWindow).webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    cleanupConfirmationRecognizer();

    try {
      const recognizer = new SpeechRecognition();
      recognizer.continuous = false;
      recognizer.interimResults = false;
      recognizer.lang = langConfig.sarvamCode;

      recognizer.onresult = async (event: SpeechRecognitionEvent) => {
        let dateTranscript = '';
        for (let i = 0; i < event.results.length; i++) {
          dateTranscript += event.results[i][0].transcript;
        }
        const cleanDateStr = dateTranscript.trim();
        if (!cleanDateStr) return;

        cleanupConfirmationRecognizer();
        setPromisedDateText(cleanDateStr);

        const resolvedIso = resolveDueDate(cleanDateStr);
        const formattedDisplayDate = formatDate(resolvedIso);

        if (user && entryId) {
          await schedulePromiseReminder(user.uid, entryId, resolvedIso, party, amount);
        }

        setStage('saved');
        let calendarConfirm = '';
        if (language === 'te') {
          calendarConfirm = `క్యాలెండర్లో ${formattedDisplayDate} తేదీకి రిమైండర్ సేవ్ చేయబడింది.`;
        } else if (language === 'en') {
          calendarConfirm = `Reminder has been scheduled in your calendar for ${formattedDisplayDate}.`;
        } else {
          calendarConfirm = `Calendar me ${formattedDisplayDate} ke liye reminder note kar liya gaya hai.`;
        }

        await speakText(calendarConfirm, language);
        setTimeout(() => onClose(), 2000);
      };

      recognizer.onerror = () => {};
      recognizer.start();
      confirmRecognitionRef.current = recognizer;
    } catch {}
  };

  function handleUnclearInquiry(
    currentAttempt: number,
    party: string,
    amount: number,
    entryId: string,
    matchedEntries: Entry[]
  ) {
    if (currentAttempt < 3) {
      setTimeout(() => {
        askSettlementInquiry(currentAttempt + 1, party, amount, entryId, matchedEntries);
      }, 600);
    } else {
      setStage('cancelled');
      const failMsg =
        language === 'te'
          ? 'సమాధానం అర్థం కాలేదు. దయచేసి తర్వాత మళ్ళీ ప్రయత్నించండి.'
          : language === 'en'
          ? 'Could not understand response. Please try again later.'
          : 'Samajh nahi aaya. Kripya baad me koshish karein.';
      speakText(failMsg, language).then(() => {
        setTimeout(() => onClose(), 1500);
      });
    }
  };

  function listenForSettlementInquiryAnswer(
    attempt: number,
    party: string,
    amount: number,
    entryId: string,
    matchedEntries: Entry[]
  ) {
    if (typeof window === 'undefined') return;
    const SpeechRecognition =
      (window as unknown as IWindow).SpeechRecognition || (window as unknown as IWindow).webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    cleanupConfirmationRecognizer();

    try {
      const recognizer = new SpeechRecognition();
      recognizer.continuous = false;
      recognizer.interimResults = false;
      recognizer.lang = langConfig.sarvamCode;

      let hasRecognized = false;

      recognizer.onresult = async (event: SpeechRecognitionEvent) => {
        if (hasActionTakenRef.current) return;
        hasRecognized = true;

        let answer = '';
        for (let i = 0; i < event.results.length; i++) {
          answer += event.results[i][0].transcript;
        }
        const clean = answer.toLowerCase().trim();

        const PAID_REGEX =
          /\b(paid|chuka|chukta|haan|ha|yes|avunu|chellincharu|chella|clear|settled|ho gaya|చెల్లించారు|అవును|హా|క్లియర్|చుక్తా|हाँ|हां|चुका|दिया|पेడ్)\b/i;
        const NOT_PAID_REGEX =
          /\b(nahi|na|not|unpaid|baki|baaki|pending|kaadu|ledu|chellinchaledu|రాలేదు|లేదు|కాదు|చెల్లించలేదు|బాకీ|नहीं|ना|बाकी|पेंडिंग)\b/i;

        if (PAID_REGEX.test(clean)) {
          hasActionTakenRef.current = true;
          cleanupConfirmationRecognizer();
          await handlePaidConfirmed(party, amount, entryId, matchedEntries);
        } else if (NOT_PAID_REGEX.test(clean)) {
          hasActionTakenRef.current = true;
          cleanupConfirmationRecognizer();
          await handleNotPaidReminderFlow(party, amount, entryId);
        } else {
          cleanupConfirmationRecognizer();
          handleUnclearInquiry(attempt, party, amount, entryId, matchedEntries);
        }
      };

      recognizer.onerror = () => {
        if (!hasRecognized && !hasActionTakenRef.current) {
          handleUnclearInquiry(attempt, party, amount, entryId, matchedEntries);
        }
      };

      recognizer.onend = () => {
        if (!hasRecognized && !hasActionTakenRef.current) {
          handleUnclearInquiry(attempt, party, amount, entryId, matchedEntries);
        }
      };

      recognizer.start();
      confirmRecognitionRef.current = recognizer;
    } catch {}
  }

  // ─── SETTLEMENT / CLEARING INTERACTIVE WORKFLOW ───
  async function startVoiceSettlementFlow(partyName: string, spokenAmount?: number, explicitEntryId?: string) {
    let currentEntries = entriesRef.current;
    if (currentEntries.length === 0 && user) {
      try {
        currentEntries = JSON.parse(localStorage.getItem('chai_tapri_entries_' + user.uid) || '[]');
      } catch {}
    }

    const matching = currentEntries.filter(
      (e) =>
        e.status !== 'settled' &&
        (e.partyName?.toLowerCase() === partyName.toLowerCase() ||
          e.partyName?.toLowerCase().includes(partyName.toLowerCase()))
    );

    const calculatedBalance = matching.reduce((sum, e) => sum + (e.amount - e.paidAmount), 0);
    const balanceToUse = calculatedBalance > 0 ? calculatedBalance : spokenAmount && spokenAmount > 0 ? spokenAmount : 0;
    const targetEntryId = explicitEntryId || matching[0]?.id || '';

    setSettlingParty(partyName);
    setSettlingAmount(balanceToUse);
    setSettlingEntryId(targetEntryId);

    if (balanceToUse <= 0 && matching.length === 0) {
      setStage('cancelled');
      const noBalanceMsg =
        language === 'te'
          ? `${partyName} గారికి ఎలాంటి పెండింగ్ బాకీ లేదు.`
          : language === 'en'
          ? `${partyName} has no pending ledger balance.`
          : `${partyName} ka koi baaki hisaab nahi hai.`;
      await speakText(noBalanceMsg, language);
      setTimeout(() => onClose(), 1800);
      return;
    }

    inquiryAttemptRef.current = 1;
    setInquiryAttempt(1);
    hasActionTakenRef.current = false;
    await askSettlementInquiry(1, partyName, balanceToUse, targetEntryId, matching);
  }

  // Standard Voice Confirmation Flow (for adding credits, expenses, etc.)
  async function triggerVoiceConfirmationFlow(parsed: ParsedVoiceCommand, readback: string) {
    setStage('asking_confirmation');
    stageRef.current = 'asking_confirmation';
    hasActionTakenRef.current = false;
    hasSavedRef.current = false;
    setEditParty(parsed.party || '');
    setEditAmount(parsed.amount || 0);
    setEditItem(parsed.item || '');
    setIsEditingParsed(false);

    let question = '';
    let statusText = '';
    if (language === 'te') {
      question = `${readback}. సేవ్ చేయాలా?`;
      statusText = 'సేవ్ చేయాలా, లేదా క్యాన్సిల్ చేయాలా?';
    } else if (language === 'en') {
      question = `${readback}. Save it or cancel?`;
      statusText = 'Save it, or cancel?';
    } else {
      question = `${readback}. Save karein ya cancel?`;
      statusText = 'Save karein ya cancel?';
    }

    setConfirmStatusText(statusText);

    // Speak concise confirmation prompt in background without blocking interaction
    speakText(question, language).catch(() => {});

    // Start listening for user voice answer immediately so they can say "Save" without waiting!
    if (!hasActionTakenRef.current) {
      listenForVoiceAnswer();
    }
  };

  const handleRetellVoice = async () => {
    cleanupConfirmationRecognizer();
    stopSpeaking();
    const retellPrompt =
      language === 'te'
        ? 'సరే, సరైన వివరాలను మళ్ళీ చెప్పండి...'
        : language === 'en'
        ? 'Sure, please speak the correct details again...'
        : 'Theek hai, sahi hisaab dobara bolein...';
    await speakText(retellPrompt, language);

    hasSavedRef.current = false;
    isPromptingRef.current = false;
    hasActionTakenRef.current = false;
    parsedRef.current = null;
    setParsedCommand(null);
    setIsEditingParsed(false);
    reset();
    setStage('recording');
    setTimeout(() => {
      startRecording();
    }, 400);
  };

  const handleSaveEditedValues = async () => {
    if (!parsedRef.current) return;
    const updated = {
      ...parsedRef.current,
      party: editParty.trim() || parsedRef.current.party,
      amount: Number(editAmount) || parsedRef.current.amount,
      item: editItem.trim() ? editItem.trim() : undefined,
    };
    parsedRef.current = updated;
    setParsedCommand(updated);
    setIsEditingParsed(false);
    await handleSaveByVoice();
  };

  const handleDeleteByVoice = async () => {
    if (!effectiveUid) return;
    const partyToDelete = parsedRef.current?.party || settlingParty || '';
    setStage('saved');
    cleanupConfirmationRecognizer();
    try {
      const localEntries: Entry[] = JSON.parse(localStorage.getItem('chai_tapri_entries_' + effectiveUid) || '[]');
      const target = localEntries.find((e) => (e.partyName || '').toLowerCase() === partyToDelete.toLowerCase());
      if (target) {
        await deleteEntry(effectiveUid, target.id);
      }
      const deleteMsg =
        language === 'te'
          ? `${partyToDelete} లావాదేవీ తొలగించబడింది.`
          : language === 'en'
          ? `Transaction for ${partyToDelete} deleted.`
          : `${partyToDelete} ka transaction delete kar diya gaya hai.`;
      await speakText(deleteMsg, language);
      setTimeout(() => onClose(), 1500);
    } catch {
      setTimeout(() => onClose(), 1500);
    }
  };

  const handleAddAnotherTransaction = async () => {
    if (!parsedRef.current) return;
    cleanupConfirmationRecognizer();

    try {
      await executeCommand(parsedRef.current, effectiveUid);
      onCommandExecuted?.(parsedRef.current);
    } catch (e) {
      console.warn('Execution error while queuing transaction:', e);
    }

    const nextPrompt =
      language === 'te'
        ? 'సేవ్ చేయబడింది! తర్వాతి లావాదేవీని చెప్పండి...'
        : language === 'en'
        ? 'Saved! Please speak the next transaction...'
        : 'Save ho gaya! Agla hisaab bolein...';

    await speakText(nextPrompt, language);

    hasSavedRef.current = false;
    isPromptingRef.current = false;
    hasActionTakenRef.current = false;
    parsedRef.current = null;
    setParsedCommand(null);
    reset();
    setStage('recording');
    setTimeout(() => {
      startRecording();
    }, 400);
  };

  function listenForVoiceAnswer() {
    if (typeof window === 'undefined') return;
    const SpeechRecognition =
      (window as unknown as IWindow).SpeechRecognition || (window as unknown as IWindow).webkitSpeechRecognition;

    if (!SpeechRecognition) return;

    cleanupConfirmationRecognizer();

    try {
      const recognizer = new SpeechRecognition();
      recognizer.continuous = false; // continuous: false is dramatically faster & more reliable on mobile Android
      recognizer.interimResults = true;
      recognizer.lang = langConfig.sarvamCode;

      recognizer.onresult = async (event: SpeechRecognitionEvent) => {
        if (hasActionTakenRef.current) return;

        let answerText = '';
        for (let i = 0; i < event.results.length; i++) {
          answerText += event.results[i][0].transcript + ' ';
        }
        const clean = answerText.toLowerCase().trim();

        const CANCEL_REGEX =
          /(?:^|[^\p{L}\p{N}])(cancel|cancel it|cancel chey|cancel karo|cancle|cancelled|no|stop|dont|nahi|nahin|na|mat|roko|kaadu|vaddu|oddu|వద్దు|కాదు|లేదు|రద్దు|రద|బాధలేదు|नहीं|मत|रद्द|रद|कैंसिल|कैंसल|कैनसिल|कॅन्सल|క్యాన్సిల్|కాన్సిల్|క్యాన్సల్)(?:[^\p{L}\p{N}]|$)/iu;

        const SAVE_REGEX =
          /(?:^|[^\p{L}\p{N}])(save|save it|save chey|save karo|saved|saving|say it|sev|sevit|safe|yes|yeah|yep|ok|okay|confirm|confirmed|done|allah|alla|haan|ha|haa|sahi|theek|likh|likho|poora|avunu|karo|chalo|సేవ్|సేవిట్|సేవ్ ఇట్|సేఫ్|సేవ|సెవ్|సరే|రాయండి|అవును|హా|చేయండి|పూర్తయింది|सेव|सेव इट|सेविट|सेफ|सेब|सेवा|हाँ|सही|ठीक|करो|लिखो|रखो|रख लो)(?:[^\p{L}\p{N}]|$)/iu;

        const RETELL_REGEX =
          /(?:^|[^\p{L}\p{N}])(wrong|mistake|change|retell|retry|correct|dobara|phir se|phirse|galat|badlo|sudharo|malli|thappu|saricheyi|తిరిగి|మళ్లీ|తప్పు|गलत|दोबारा|फिर से|बदलो|सुधारो|रीटाई)(?:[^\p{L}\p{N}]|$)/iu;

        const DELETE_REGEX =
          /(?:^|[^\p{L}\p{N}])(delete|remove|hatao|hata do|mita do|తీసివేయి|తొలగించు|డిలీట్|हटाओ|हटा दो|डिलीट)(?:[^\p{L}\p{N}]|$)/iu;

        const MORE_REGEX =
          /(?:^|[^\p{L}\p{N}])(more|another|next|aur|aur bhi|dusra|agla|inko|inka|inkemaina|inka undi|ఇంకో|మరింత|మరొకటి|और|दूसरा|अगला)(?:[^\p{L}\p{N}]|$)/iu;

        const isRetell = RETELL_REGEX.test(clean) || clean.includes('wrong') || clean.includes('thappu') || clean.includes('galat') || clean.includes('saricheyi');
        const isDelete = DELETE_REGEX.test(clean) || parsedRef.current?.intent === 'delete_entry' || clean.includes('delete') || clean.includes('డిలీట్') || clean.includes('डिलीट');
        const isCancel = CANCEL_REGEX.test(clean) || clean.includes('cancel') || clean.includes('క్యాన్సిల్') || clean.includes('వద్దు') || clean.includes('कैंसिल');
        const isMore = MORE_REGEX.test(clean) || clean.includes('more') || clean.includes('మరింత') || clean.includes('और');
        const isSave = SAVE_REGEX.test(clean) || clean.includes('save') || clean.includes('సేవ్') || clean.includes('सेव');

        if (isRetell) {
          hasActionTakenRef.current = true;
          cleanupConfirmationRecognizer();
          await handleRetellVoice();
        } else if (isDelete) {
          hasActionTakenRef.current = true;
          cleanupConfirmationRecognizer();
          await handleDeleteByVoice();
        } else if (isCancel) {
          hasActionTakenRef.current = true;
          cleanupConfirmationRecognizer();
          await handleCancelByVoice();
        } else if (isMore) {
          hasActionTakenRef.current = true;
          cleanupConfirmationRecognizer();
          await handleAddAnotherTransaction();
        } else if (isSave) {
          hasActionTakenRef.current = true;
          cleanupConfirmationRecognizer();
          await handleSaveByVoice();
        }
      };

      recognizer.onerror = (e: SpeechRecognitionErrorEvent) => {
        console.warn('Voice confirmation speech recognition error:', e);
      };

      recognizer.onend = () => {
        if (!hasActionTakenRef.current && stageRef.current === 'asking_confirmation') {
          setTimeout(() => {
            if (!hasActionTakenRef.current && stageRef.current === 'asking_confirmation') {
              try {
                recognizer.start();
              } catch {}
            }
          }, 150);
        }
      };

      recognizer.start();
      confirmRecognitionRef.current = recognizer;
    } catch (e) {
      console.warn('Confirmation recognizer error:', e);
    }
  };

  const handleSaveByVoice = async () => {
    if (hasSavedRef.current || !parsedRef.current) return;
    hasSavedRef.current = true;
    hasActionTakenRef.current = true;
    cleanupConfirmationRecognizer();
    stopSpeaking();
    setStage('saved');

    try {
      const cmdToSave = { ...parsedRef.current }; // snapshot before reset
      await executeCommand(cmdToSave, effectiveUid);
      const savedPrompt =
        language === 'te'
          ? 'సేవ్ చేయబడింది!'
          : language === 'en'
          ? 'Saved successfully!'
          : langConfig.savedText;
      await speakText(savedPrompt, language);
      onCommandExecuted?.(cmdToSave);
      setTimeout(() => {
        onClose();
      }, 1200);
    } catch (err) {
      console.warn('Execution error:', err);
      setTimeout(() => onClose(), 1200);
    }
  };

  const handleCancelByVoice = async () => {
    cleanupConfirmationRecognizer();
    stopSpeaking();
    setStage('cancelled');
    const cancelMsg =
      language === 'te'
        ? 'రద్దు చేయబడింది.'
        : language === 'en'
        ? 'Cancelled.'
        : 'Cancel kar diya.';
    await speakText(cancelMsg, language);
    setTimeout(() => {
      onClose();
    }, 1200);
  };

  const handleDoneSpeaking = useCallback(async () => {
    await stopRecording();
  }, [stopRecording]);

  // ─── INITIAL RECORDING / CONFIRMATION SETUP ───
  useEffect(() => {
    if (!hasStartedRef.current) {
      hasStartedRef.current = true;
      if (initialPartyToClear) {
        setTimeout(() => {
          startVoiceSettlementFlow(
            initialPartyToClear.partyName,
            initialPartyToClear.amount,
            initialPartyToClear.entryId
          );
        }, 400);
      } else {
        startRecording();
      }
    }
    return () => {
      stopSpeaking();
      cleanupConfirmationRecognizer();
      reset();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPartyToClear, startRecording, reset, cleanupConfirmationRecognizer]);

  // Track parsed result or error when voice processing completes
  useEffect(() => {
    if (voiceState.status === 'processing') {
      setTimeout(() => setStage((prev) => (prev !== 'processing' ? 'processing' : prev)), 0);
    } else if (voiceState.status === 'error') {
      setTimeout(() => setStage('error'), 0);
    } else if (voiceState.status === 'confirming' && voiceState.parsed && !isPromptingRef.current) {
      isPromptingRef.current = true;
      const parsedCmd = voiceState.parsed;
      const readback = voiceState.readbackText || '';
      parsedRef.current = parsedCmd;
      setParsedCommand(parsedCmd);

      setTimeout(() => {
        if (parsedCmd.intent === 'mark_settled') {
          startVoiceSettlementFlow(parsedCmd.party || 'Customer', parsedCmd.amount || 0);
        } else {
          triggerVoiceConfirmationFlow(parsedCmd, readback);
        }
      }, 0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [voiceState.status, voiceState.parsed, voiceState.readbackText]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Spacebar') {
        if (stage === 'recording') {
          e.preventDefault();
          handleDoneSpeaking();
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [stage, handleDoneSpeaking, onClose]);

  const parsed = parsedCommand || voiceState.parsed;

  return (
    <div className="fixed inset-0 z-50 bg-[#07080a] text-white flex flex-col justify-between p-4 md:p-8 select-none overflow-hidden animate-in fade-in duration-200">
      {/* ─── Top Bar ─── */}
      <div className="w-full max-w-7xl mx-auto flex items-center justify-between z-20">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl flex items-center justify-center overflow-hidden shrink-0 shadow-sm">
            <Image
              src="/khatabol-icon-bw-dark.svg"
              alt="Khatabol Logo"
              width={40}
              height={40}
              className="w-full h-full object-cover"
            />
          </div>
          <div>
            <h2 className="font-num font-black text-lg text-white leading-none">Khatabol</h2>
            <p className="text-[11px] text-white/70 font-semibold mt-0.5">Voice Studio Canvas</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="glass-pill-bw px-3.5 py-1.5 rounded-full border border-white/20 flex items-center gap-1.5 shadow-sm">
            <TranslateRoundedIcon sx={{ fontSize: 15 }} className="text-white" />
            <span className="text-xs font-bold text-white">{langConfig.nativeLabel}</span>
          </div>

          <span className="hidden sm:inline-block text-[11px] font-mono text-white/50 px-2 py-1 rounded bg-white/5 border border-white/10">
            Esc to close
          </span>

          <button
            onClick={onClose}
            title="Close (Esc)"
            className="w-10 h-10 rounded-full glass-icon-fade flex items-center justify-center text-white hover:bg-white/20 transition active:scale-95"
          >
            <CloseRoundedIcon sx={{ fontSize: 20 }} className="text-white" />
          </button>
        </div>
      </div>

      {/* ─── Center Section: Animated Visuals & Status ─── */}
      <div className="flex-1 flex flex-col items-center justify-center relative my-4">
        {/* Phase 1 & 2: Recording / Voice Capture (Dynamic Glowing Orb) */}
        {(stage === 'recording' || stage === 'processing') && (
          <div className="relative flex items-center justify-center w-full max-w-md h-72 md:h-80">
            {/* React Bits Interactive WebGL Orb */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <Orb
                colors={
                  stage === 'recording'
                    ? ['#38bdf8', '#818cf8', '#000000']
                    : ['#ffffff', '#a855f7', '#000000']
                }
                size={1.1}
                glow={1.5}
                bleed={1.2}
                wobble={stage === 'recording' ? 1.6 : 1.0}
                highlight={1.8}
                trail={1.4}
                speed={stage === 'recording' ? 1.4 : 2.0}
                hoverIntensity={1.2}
                followCursor={true}
                rotateOnHover={true}
              />
            </div>

            <div
              className={`relative z-10 w-28 h-28 md:w-36 md:h-36 rounded-full glass-surface border-2 flex flex-col items-center justify-center backdrop-blur-xl transition-all duration-100 ${
                stage === 'recording' && isSpeechDetected
                  ? 'border-emerald-400 shadow-[0_0_70px_rgba(16,185,129,0.55)]'
                  : 'border-white/70 shadow-[0_0_70px_rgba(255,255,255,0.45)]'
              }`}
              style={{
                transform:
                  stage === 'recording'
                    ? `scale(${1 + Math.min(0.22, (audioLevel / 100) * 0.22)})`
                    : 'scale(1)',
              }}
            >
              <div className="flex items-center gap-1.5 h-8 md:h-10 mb-1">
                {[0.5, 0.85, 1, 0.75, 1, 0.85, 0.5].map((mult, idx) => (
                  <span
                    key={idx}
                    className={`w-1.5 md:w-2 rounded-full transition-all duration-75 ${
                      stage === 'recording' && isSpeechDetected ? 'bg-emerald-300' : 'bg-white'
                    }`}
                    style={{
                      height:
                        stage === 'recording'
                          ? `${Math.max(8, Math.min(36, 8 + (audioLevel / 100) * 28 * mult))}px`
                          : undefined,
                    }}
                  />
                ))}
              </div>
              <MicRoundedIcon
                sx={{ fontSize: 24 }}
                className={stage === 'recording' && isSpeechDetected ? 'text-emerald-300' : 'text-white'}
              />
            </div>
            {stage === 'processing' && (
              <div className="absolute -bottom-6 px-3.5 py-1 rounded-full bg-white/10 border border-white/20 text-xs font-bold text-white/90 animate-pulse">
                {language === 'te' ? 'ప్రాసెస్ చేస్తోంది...' : language === 'en' ? 'Understanding your voice...' : 'Awaaz samajh rahe hain...'}
              </div>
            )}
          </div>
        )}

        {/* Phase 2b: Clear Error / Retry State (prevents stuck spinner) */}
        {stage === 'error' && (
          <div className="w-full max-w-sm md:max-w-md glass-surface rounded-3xl p-6 border border-rose-500/35 shadow-2xl animate-in zoom-in-95 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-rose-500/20 border border-rose-400/40 mx-auto flex items-center justify-center">
              <WarningAmberRoundedIcon sx={{ fontSize: 32 }} className="text-rose-300" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-black text-white">
                {language === 'te' ? 'వాయిస్ సరిగా వినపడలేదు' : language === 'en' ? 'Could Not Catch That' : 'Awaaz Saaf Nahi Aayi'}
              </h3>
              <p className="text-xs text-white/75 font-medium leading-relaxed">
                {voiceState.status === 'error'
                  ? voiceState.error
                  : language === 'te'
                  ? 'దయచేసి మైక్ దగ్గరగా ఉండి స్పష్టంగా మాట్లాడండి.'
                  : language === 'en'
                  ? 'Please speak clearly close to your mic and tap retry.'
                  : 'Kripya mic ke paas saaf bolein aur dobara try karein.'}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[48px] py-3 px-4 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-sm transition active:scale-95 cursor-pointer"
              >
                {language === 'te' ? 'మూసివేయి' : language === 'en' ? 'Close' : 'Band Karein'}
              </button>
              <button
                type="button"
                onClick={() => {
                  isPromptingRef.current = false;
                  reset();
                  setStage('recording');
                  startRecording();
                }}
                className="min-h-[48px] py-3 px-4 rounded-2xl bg-white text-black font-black text-sm flex items-center justify-center gap-1.5 shadow-lg transition active:scale-95 cursor-pointer"
              >
                <ReplayRoundedIcon sx={{ fontSize: 18 }} />
                <span>{language === 'te' ? 'మళ్ళీ మాట్లాడండి' : language === 'en' ? 'Retry Mic' : 'Dobara Bolein'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Phase 3: Standard Transaction Confirmation Dialogue */}
        {stage === 'asking_confirmation' && parsed && (
          <div className="w-full max-w-sm md:max-w-md lg:max-w-lg glass-surface rounded-3xl p-6 border border-white/25 shadow-2xl animate-in zoom-in-95 text-center">
            <div className="w-16 h-16 rounded-full glass-icon-fade mx-auto flex items-center justify-center mb-3 shadow-[0_0_30px_rgba(255,255,255,0.3)]">
              <RecordVoiceOverRoundedIcon sx={{ fontSize: 32 }} className="text-white animate-pulse" />
            </div>

            {!isEditingParsed ? (
              <>
                <p className="text-xs md:text-sm text-white/70 font-bold uppercase tracking-wider">
                  {parsed.party || 'Customer'}
                </p>
                <p className="text-4xl md:text-5xl font-num font-black text-white mt-1 drop-shadow-[0_2px_12px_rgba(255,255,255,0.4)]">
                  {formatINR(parsed.amount || 0)}
                </p>
                {parsed.item ? (
                  <p className="text-xs md:text-sm text-white/90 font-semibold mt-1">
                    <span className="text-white/60">Item: </span>
                    <span className="px-2 py-0.5 rounded-md bg-white/10 text-white font-bold">{parsed.item}</span>
                  </p>
                ) : (
                  <div className="mt-1">
                    <button
                      type="button"
                      onClick={() => setIsEditingParsed(true)}
                      className="text-[11px] text-white/50 hover:text-white/80 transition inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span>+ Add Item (Optional)</span>
                    </button>
                  </div>
                )}

                {/* Retell / Rearrange Options for Mistaken Numbers or Customer Names */}
                <div className="flex items-center justify-center gap-2 mt-3.5">
                  <button
                    type="button"
                    onClick={handleRetellVoice}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-bold transition active:scale-95 cursor-pointer"
                    title="Mistake? Retell sentence by voice"
                  >
                    <ReplayRoundedIcon sx={{ fontSize: 16 }} />
                    <span>Retell Sentence (फिर से बोलें)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsEditingParsed(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-full glass-icon-fade hover:bg-white/20 text-white/80 hover:text-white text-xs font-bold transition active:scale-95 cursor-pointer"
                    title="Edit numerical numbers or customer name"
                  >
                    <EditNoteRoundedIcon sx={{ fontSize: 16 }} />
                    <span>Rearrange / Edit</span>
                  </button>
                </div>
              </>
            ) : (
              /* Inline Edit / Rearrange Mode */
              <div className="space-y-3 p-4 rounded-2xl bg-white/5 border border-white/15 text-left animate-in fade-in">
                <div className="flex items-center justify-between text-xs font-extrabold text-white mb-1">
                  <span>Rearrange Spoken Transaction</span>
                  <button
                    type="button"
                    onClick={() => setIsEditingParsed(false)}
                    className="text-white/60 hover:text-white text-[11px] cursor-pointer"
                  >
                    Cancel Edit
                  </button>
                </div>
                <div className="space-y-2">
                  <div>
                    <label className="text-[10px] text-white/60 font-bold uppercase">Customer / Party Name</label>
                    <input
                      type="text"
                      value={editParty}
                      onChange={(e) => setEditParty(e.target.value)}
                      className="w-full mt-1 px-3 py-1.5 rounded-xl bg-white/10 border border-white/20 text-white text-sm font-bold outline-none focus:border-white"
                      placeholder="e.g. Ramesh"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] text-white/60 font-bold uppercase">Amount (₹)</label>
                      <input
                        type="number"
                        value={editAmount}
                        onChange={(e) => setEditAmount(Number(e.target.value))}
                        className="w-full mt-1 px-3 py-1.5 rounded-xl bg-white/10 border border-white/20 text-white text-sm font-bold outline-none focus:border-white font-num"
                        placeholder="50"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-white/60 font-bold uppercase">Item / Category</label>
                      <input
                        type="text"
                        value={editItem}
                        onChange={(e) => setEditItem(e.target.value)}
                        className="w-full mt-1 px-3 py-1.5 rounded-xl bg-white/10 border border-white/20 text-white text-sm font-bold outline-none focus:border-white"
                        placeholder="chai"
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleSaveEditedValues}
                    className="w-full mt-2 py-2 rounded-xl bg-white text-black font-extrabold text-xs flex items-center justify-center gap-1 shadow-md active:scale-95 transition cursor-pointer"
                  >
                    <CheckRoundedIcon sx={{ fontSize: 16 }} />
                    <span>Save Rearranged Values</span>
                  </button>
                </div>
              </div>
            )}

            {confirmStatusText ? (
              <div className="mt-4 py-2.5 px-4 rounded-xl bg-white/5 border border-white/10 flex items-center gap-2">
                <VolumeUpRoundedIcon sx={{ fontSize: 14 }} className="text-white/60 shrink-0" />
                <p className="text-xs font-semibold text-white/80 leading-snug flex-1">{confirmStatusText}</p>
                <button
                  type="button"
                  onClick={() => speakText(confirmStatusText, language)}
                  className="shrink-0 px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white/70 text-[11px] font-bold transition"
                >
                  ▶
                </button>
              </div>
            ) : null}

            {/* Direct Instant Action Buttons for Mobile & Desktop */}
            <div className="grid grid-cols-2 gap-3 mt-4">
              <button
                type="button"
                onClick={handleCancelByVoice}
                className="py-3 px-4 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-extrabold text-sm flex items-center justify-center gap-2 active:scale-95 transition cursor-pointer shadow-lg"
              >
                <CloseRoundedIcon sx={{ fontSize: 18 }} className="text-rose-400" />
                <span>{language === 'te' ? 'క్యాన్సిల్' : language === 'hi' ? 'कैंसिल' : 'Cancel'}</span>
              </button>

              <button
                type="button"
                onClick={handleSaveByVoice}
                className="py-3 px-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-white font-extrabold text-sm flex items-center justify-center gap-2 active:scale-95 transition cursor-pointer shadow-[0_4px_20px_rgba(16,185,129,0.4)]"
              >
                <CheckRoundedIcon sx={{ fontSize: 18 }} />
                <span>{language === 'te' ? 'సేవ్ చేయండి' : language === 'hi' ? 'सेव करें' : 'Save'}</span>
              </button>
            </div>

            {/* Quick Add Another Transaction */}
            <div className="mt-2.5">
              <button
                type="button"
                onClick={handleAddAnotherTransaction}
                className="w-full py-2 px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white/70 hover:text-white text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95 transition cursor-pointer"
              >
                <AddRoundedIcon sx={{ fontSize: 15 }} />
                <span>{language === 'te' ? 'సేవ్ చేసి తర్వాతి లావాదేవీ చెప్పండి' : language === 'hi' ? 'सेव करके अगला हिसाब बोलें' : 'Save & Add Next'}</span>
              </button>
            </div>

            {/* Voice command hint */}
            <div className="mt-3 py-2 px-3 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping shrink-0" />
              <span className="text-[11px] font-bold text-white/70">
                {language === 'te'
                  ? 'లేదా మైక్‌లో "సేవ్", "క్యాన్సిల్" అని చెప్పండి'
                  : language === 'hi'
                  ? 'या माइक में "Save", "Cancel" बोलें'
                  : 'Or say "Save" / "Cancel" by voice'}
              </span>
            </div>
          </div>
        )}

        {/* Phase 4: Voice Settlement Verification Dialogue (Asked 2-3 Times) */}
        {stage === 'settling_inquiry' && (
          <div className="w-full max-w-sm md:max-w-md lg:max-w-lg glass-surface rounded-3xl p-6 border border-white/25 shadow-2xl animate-in zoom-in-95 text-center">
            {/* Header Badge with Attempt Counter */}
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-xs font-bold text-white mb-3">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
              <span>Voice Settlement Verification • Attempt {inquiryAttempt} of 3</span>
            </div>

            <div className="w-16 h-16 rounded-full glass-icon-fade mx-auto flex items-center justify-center mb-2 shadow-[0_0_30px_rgba(255,255,255,0.3)]">
              <PriceCheckRoundedIcon sx={{ fontSize: 32 }} className="text-white animate-pulse" />
            </div>

            <p className="text-xs md:text-sm text-white/70 font-bold uppercase tracking-wider">
              {settlingParty || 'Customer'}
            </p>
            <p className="text-4xl md:text-5xl font-num font-black text-white mt-1 drop-shadow-[0_2px_12px_rgba(255,255,255,0.4)]">
              {formatINR(settlingAmount)}
            </p>

            <div className="mt-5 p-4 rounded-2xl bg-white/10 border border-white/20 text-left">
              <div className="flex items-center gap-2 text-amber-300 font-extrabold text-xs uppercase tracking-wider mb-1">
                <CampaignRoundedIcon sx={{ fontSize: 16 }} className="text-amber-300" />
                <span>Verbal Inquiry</span>
              </div>
              <p className="text-sm md:text-base font-bold text-white leading-snug">
                {settlingStatusText ||
                  (language === 'te'
                    ? `${settlingParty} మొత్తం బాకీ ₹${settlingAmount} చెల్లించారా లేదా?`
                    : `Kya ${settlingParty} ne kul baaki ₹${settlingAmount} chuka diya ya nahi?`)}
              </p>
              <p className="text-xs text-white/70 mt-2 font-medium">
                {language === 'te'
                  ? 'సమాధానం చెప్పండి: "చెల్లించారు" లేదా "చెల్లించలేదు / బాకీ"'
                  : 'Say aloud: "Paid / Chuka Diya" OR "Not Paid / Nahi"'}
              </p>
            </div>

            {/* Quick manual touch buttons */}
            <div className="grid grid-cols-2 gap-3 mt-4">
              <button
                onClick={() =>
                  handlePaidConfirmed(settlingParty, settlingAmount, settlingEntryId, [])
                }
                className="py-2.5 rounded-xl bg-white text-black font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-md active:scale-95 transition"
              >
                <TaskAltRoundedIcon sx={{ fontSize: 16 }} />
                <span>Paid (చెల్లించారు)</span>
              </button>
              <button
                onClick={() => handleNotPaidReminderFlow(settlingParty, settlingAmount, settlingEntryId)}
                className="py-2.5 rounded-xl glass-icon-fade text-white font-bold text-xs flex items-center justify-center gap-1.5 active:scale-95 transition"
              >
                <ScheduleRoundedIcon sx={{ fontSize: 16 }} className="text-white" />
                <span>Not Paid (బాకీ ఉంది)</span>
              </button>
            </div>
          </div>
        )}

        {/* Phase 5: Calendar Payment Promise Date Inquiry (When Not Paid) */}
        {stage === 'settling_date_inquiry' && (
          <div className="w-full max-w-sm md:max-w-md lg:max-w-lg glass-surface rounded-3xl p-6 border border-white/25 shadow-2xl animate-in zoom-in-95 text-center">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/20 border border-rose-500/30 text-xs font-bold text-rose-300 mb-3">
              <WarningAmberRoundedIcon sx={{ fontSize: 14 }} className="text-rose-400" />
              <span>Pending Balance Reminder</span>
            </div>

            <p className="text-xs md:text-sm text-white/70 font-bold uppercase tracking-wider">
              {settlingParty || 'Customer'} • Pending Balance
            </p>
            <p className="text-3xl md:text-4xl font-num font-black text-white mt-1 drop-shadow-[0_2px_12px_rgba(255,255,255,0.4)]">
              {formatINR(settlingAmount)}
            </p>

            <div className="mt-4 p-4 rounded-2xl bg-white/10 border border-white/20 text-left">
              <div className="flex items-center gap-2 text-white font-extrabold text-xs uppercase tracking-wider mb-1">
                <CalendarMonthRoundedIcon sx={{ fontSize: 16 }} className="text-white" />
                <span>Schedule Next Payment In Calendar</span>
              </div>
              <p className="text-sm md:text-base font-bold text-white leading-snug">
                {language === 'te'
                  ? 'వారు ఎప్పుడు చెల్లిస్తానని చెప్పారు? తేదీ లేదా వారం చెప్పండి.'
                  : 'Unhone kab dene ka vada kiya hai? Agli taareekh ya din bolein.'}
              </p>
              <p className="text-xs text-white/70 mt-1 font-medium">
                {language === 'te'
                  ? 'ఉదాహరణ: "రేపు", "ఎల్లుండి", "శుక్రవారం", "వచ్చే వారం"'
                  : 'Example: "Kal", "Parso", "Friday", "Next Week"'}
              </p>
            </div>

            {/* Quick date suggestion buttons */}
            <div className="grid grid-cols-3 gap-2 mt-3">
              {['Kal', 'Parso', 'Friday'].map((quickDay) => (
                <button
                  key={quickDay}
                  onClick={async () => {
                    const resolved = resolveDueDate(quickDay);
                    if (user && settlingEntryId) {
                      await schedulePromiseReminder(
                        user.uid,
                        settlingEntryId,
                        resolved,
                        settlingParty,
                        settlingAmount
                      );
                    }
                    setStage('saved');
                    await speakText(
                      language === 'te'
                        ? `క్యాలెండర్లో ${formatDate(resolved)} తేదీకి రిమైండర్ సేవ్ చేయబడింది.`
                        : `Calendar me ${formatDate(resolved)} ke liye reminder note kar liya gaya hai.`,
                      language
                    );
                    setTimeout(() => onClose(), 1800);
                  }}
                  className="py-2 rounded-xl glass-icon-fade text-white font-bold text-xs hover:bg-white/20 transition"
                >
                  {quickDay}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Phase 6: Saved Success by Voice */}
        {stage === 'saved' && (
          <div className="flex flex-col items-center justify-center gap-3 animate-in zoom-in-95">
            <div className="w-20 h-20 md:w-24 md:h-24 rounded-full bg-white text-black flex items-center justify-center shadow-[0_0_50px_rgba(255,255,255,0.6)]">
              <CheckRoundedIcon sx={{ fontSize: 44 }} className="text-black" />
            </div>
            <p className="text-lg md:text-xl font-black text-white">
              {language === 'te' ? 'నమోదు చేయబడింది!' : 'Note Kar Liya! (Saved)'}
            </p>
          </div>
        )}

        {/* Phase 7: Cancelled by Voice */}
        {stage === 'cancelled' && (
          <div className="flex flex-col items-center justify-center gap-3 animate-in zoom-in-95">
            <div className="w-20 h-20 md:w-24 md:h-24 rounded-full glass-icon-fade flex items-center justify-center text-white">
              <CloseRoundedIcon sx={{ fontSize: 38 }} className="text-white" />
            </div>
            <p className="text-base md:text-lg font-bold text-white">
              {language === 'te' ? 'పూర్తయింది / రద్దు' : 'Band Kar Diya'}
            </p>
          </div>
        )}
      </div>

      {/* ─── Downside: Real-Time Live Transcript with Textured Glass Surface ─── */}
      <div className="w-full max-w-md md:max-w-xl lg:max-w-2xl mx-auto space-y-3 z-20">
        <div className="glass-surface rounded-3xl p-4 md:p-5 border border-white/20 shadow-2xl backdrop-blur-2xl">
          <div className="flex items-center justify-between mb-2 pb-2 border-b border-white/10">
            <span className="text-[11px] font-bold text-white/85 uppercase tracking-wider flex items-center gap-1.5">
              <span
                className={`w-2 h-2 rounded-full ${
                  stage === 'recording' && isSpeechDetected
                    ? 'bg-emerald-400 animate-ping'
                    : 'bg-white animate-ping'
                }`}
              />
              <span>
                {stage === 'asking_confirmation' || stage === 'settling_inquiry' || stage === 'settling_date_inquiry'
                  ? 'Voice Reply'
                  : stage === 'recording' && isSpeechDetected
                  ? language === 'te'
                    ? 'వాయిస్ గుర్తించబడింది...'
                    : language === 'en'
                    ? 'Voice Detected'
                    : 'Awaaz Sunayi De Rahi Hai'
                  : langConfig.listeningText}
              </span>
            </span>
            <span className="text-[10px] text-white/60 font-semibold">
              {stage === 'recording' ? `Mic ${audioLevel > 10 ? 'Active' : 'Ready'}` : 'Live Speech Recognition'}
            </span>
          </div>

          <div className="min-h-[60px] md:min-h-[70px] flex items-center justify-center p-3.5 rounded-2xl bg-white/5 border border-white/10">
            {liveTranscript ? (
              <div className="space-y-1 text-center">
                <span className="inline-block text-[10px] uppercase font-mono font-extrabold text-white/60 px-2 py-0.5 rounded-full bg-white/10 border border-white/15">
                  Live Voice
                </span>
                <p className="text-base md:text-lg font-bold text-white leading-relaxed animate-in fade-in drop-shadow-[0_2px_8px_rgba(255,255,255,0.3)]">
                  &ldquo;{liveTranscript}&rdquo;
                </p>
              </div>
            ) : promisedDateText ? (
              <p className="text-base md:text-lg font-bold text-emerald-300 text-center">
                Date: {promisedDateText}
              </p>
            ) : (
              <p className="text-xs md:text-sm text-white/70 italic text-center font-medium">
                {language === 'te'
                  ? 'మీరు మాట్లాడే ముఖ్యమైన మాటలు ఇక్కడ ప్రత్యక్షంగా కనిపిస్తాయి...'
                  : language === 'en'
                  ? 'Speak clearly — filtered core words appear here live...'
                  : 'Boliye — zaroori hisaab ke shabd yahan live dikhenge...'}
              </p>
            )}
          </div>
        </div>

        {/* Done / Stop Speaking Action Button & Voice Status */}
        {stage === 'recording' && (
          <div className="space-y-2.5">
            {/* Subtle example voice prompts so users know what to say */}
            <div className="flex items-center justify-center gap-1.5 flex-wrap">
              <span className="text-[10px] font-bold uppercase tracking-wider text-white/45">
                {language === 'te' ? 'ఉదాహరణ:' : language === 'hi' ? 'उदाहरण:' : 'Try saying:'}
              </span>
              {(language === 'te'
                ? ['"రాజు 50 చాయ్"', '"రమేష్ 200 చెల్లించారు"']
                : language === 'hi'
                ? ['"राजू 50 चाय"', '"रमेश 200 जमा किए"']
                : ['"Raju 50 Chai"', '"Ramesh paid 200"']
              ).map((hint) => (
                <span
                  key={hint}
                  className="text-[10px] font-semibold text-white/65 px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10"
                >
                  {hint}
                </span>
              ))}
            </div>

            <button
              onClick={handleDoneSpeaking}
              className="w-full min-h-[52px] bg-white hover:bg-white/95 text-black font-black py-3.5 rounded-3xl text-sm md:text-base shadow-[0_0_30px_rgba(255,255,255,0.4)] active:scale-98 transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <StopRoundedIcon sx={{ fontSize: 20 }} />
              <span>Done Speaking (Tap to Process)</span>
              <kbd className="hidden sm:inline-block text-[11px] bg-black/15 text-black px-2 py-0.5 rounded font-mono font-bold">
                Space
              </kbd>
            </button>
            <div className="flex items-center justify-center gap-2 text-center">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              <p className="text-[11px] text-white/70 font-semibold">
                {language === 'te'
                  ? 'బటన్ నొక్కండి లేదా మాట్లాడటం ఆపండి — వాయిస్ ప్రశ్న అడుగుతుంది.'
                  : language === 'en'
                  ? 'Tap button or pause speaking — voice will ask to save.'
                  : 'Button dabayein ya bolna rokein — voice assistant save karne ko poochega.'}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// Client-side execution deduplication memory
let lastExecutedCommand: { key: string; time: number } | null = null;

async function executeCommand(cmd: ParsedVoiceCommand, uid: string) {
  const partyName = cmd.party || 'Customer';
  const item = cmd.item?.trim() ? cmd.item.trim() : undefined;
  const amount = Number(cmd.amount) || 0;

  const dedupKey = `${uid}_${cmd.intent}_${partyName}_${amount}_${item}`;
  const now = Date.now();
  if (lastExecutedCommand && lastExecutedCommand.key === dedupKey && now - lastExecutedCommand.time < 4000) {
    console.warn('Blocked duplicate command execution:', dedupKey);
    return;
  }
  lastExecutedCommand = { key: dedupKey, time: now };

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
        category: cmd.category || 'customer_credit',
        usageMode: cmd.usageMode || 'business',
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
        category: cmd.category || 'borrowed_materials',
        usageMode: cmd.usageMode || 'business',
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
        category: cmd.category || (cmd.usageMode === 'personal' ? 'home_usage' : 'bought_materials'),
        usageMode: cmd.usageMode || 'business',
        amount,
        item,
        entryDate: new Date().toISOString(),
        recurrence: 'none',
      });
      break;
    }

    case 'delete_entry': {
      try {
        const localEntries: Entry[] = JSON.parse(localStorage.getItem('chai_tapri_entries_' + uid) || '[]');
        const target = localEntries.find((e) => (e.partyName || '').toLowerCase() === partyName.toLowerCase());
        if (target) {
          await deleteEntry(uid, target.id);
        }
      } catch {}
      break;
    }

    default: {
      await addEntry(uid, {
        partyName,
        kind: 'credit_given',
        category: cmd.category || 'customer_credit',
        usageMode: cmd.usageMode || 'business',
        amount,
        item,
        entryDate: new Date().toISOString(),
        recurrence: 'none',
      });
      break;
    }
  }
}
