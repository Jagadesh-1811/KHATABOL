'use client';

import { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import { SupportedLanguage } from '@/lib/utils/i18n';
import { UsageMode } from '@/lib/types';
import { speakText, stopSpeaking } from '@/hooks/useVoice';
import StorefrontRoundedIcon from '@mui/icons-material/StorefrontRounded';
import TranslateRoundedIcon from '@mui/icons-material/TranslateRounded';
import CategoryRoundedIcon from '@mui/icons-material/CategoryRounded';
import PaymentsRoundedIcon from '@mui/icons-material/PaymentsRounded';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import VolumeUpRoundedIcon from '@mui/icons-material/VolumeUpRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import MicRoundedIcon from '@mui/icons-material/MicRounded';
import Carousel from '@/components/ui/Carousel';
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

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  abort?: () => void;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onstart: (() => void) | null;
  onend: (() => void) | null;
}

interface WindowWithSpeech extends Window {
  SpeechRecognition?: new () => SpeechRecognitionInstance;
  webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
}

export interface OnboardingData {
  storeName: string;
  language: SupportedLanguage;
  usageMode: UsageMode;
  ownerPhone: string;
  upiId: string;
}

interface VoiceWalkthroughProps {
  initialLanguage?: SupportedLanguage;
  initialStoreName?: string;
  userPhone?: string;
  userEmail?: string;
  onLanguageChange?: (lang: SupportedLanguage) => void;
  onComplete: (data: OnboardingData) => void;
  onClose: () => void;
}

type StepKey = 'welcome' | 'language' | 'store_name' | 'usage_mode' | 'categories_explained' | 'upi_setup' | 'completed';

export default function VoiceWalkthrough({
  initialLanguage = 'en',
  initialStoreName = '',
  userPhone = '',
  userEmail = '',
  onLanguageChange,
  onComplete,
  onClose,
}: VoiceWalkthroughProps) {
  const [currentStep, setCurrentStep] = useState<StepKey>('welcome');
  const [selectedLang, setSelectedLang] = useState<SupportedLanguage>(initialLanguage);
  const [storeName, setStoreName] = useState(initialStoreName || 'నా టీ స్టాల్');
  const [usageMode, setUsageMode] = useState<UsageMode>('business');
  const [ownerPhone, setOwnerPhone] = useState(userPhone || '');
  const [upiId, setUpiId] = useState(
    userEmail ? `${userEmail.split('@')[0]}@upi` : userPhone ? `${userPhone.replace(/[^\d]/g, '')}@upi` : 'khatabol@upi'
  );
  const [isListening, setIsListening] = useState(false);
  const recognizerRef = useRef<SpeechRecognitionInstance | null>(null);

  // Spoken Walkthrough Scripts for each step across languages
  const getStepVoiceScript = (step: StepKey, lang: SupportedLanguage) => {
    switch (step) {
      case 'welcome':
        return lang === 'te'
          ? 'ఖాతాబోల్ వాయిస్ ఓఎస్‌కు స్వాగతం. మీ వ్యాపార లెడ్జర్‌ను వాయిస్ ద్వారా ఎలా ఉపయోగించాలో నేర్చుకుందాం.'
          : lang === 'hi'
          ? 'खाताबोल वॉइस ओएस में आपका स्वागत है। आइए वॉइस द्वारा खाता चलाना सीखें।'
          : 'Welcome to Khatabol Voice OS. Let us set up your voice ledger and walkthrough the app.';

      case 'language':
        return lang === 'te'
          ? 'మీరు ఖాతాబోల్ ను ఏ భాషలో ఉపయోగించాలనుకుంటున్నారు? తెలుగు, హిందీ, లేదా ఇంగ్లీష్?'
          : lang === 'hi'
          ? 'आप किस भाषा में खाता चलाना चाहते हैं? तेलुगु, हिंदी, या अंग्रेजी?'
          : 'Which language would you prefer to use? Telugu, Hindi, or English?';

      case 'store_name':
        return lang === 'te'
          ? 'మీ దుకాణం లేదా వ్యాపారం పేరు ఏమిటి?'
          : lang === 'hi'
          ? 'आपकी दुकान या स्टोर का नाम क्या है?'
          : 'What is your store or business name?';

      case 'usage_mode':
        return lang === 'te'
          ? 'మీరు ఇప్పుడు వ్యాపార ఖాతా ఉపయోగించాలనుకుంటున్నారా లేదా వ్యక్తిగత ఖర్చుల కోసం?'
          : lang === 'hi'
          ? 'क्या आप अभी व्यापारिक खाता शुरू करना चाहते हैं या व्यक्तिगत खर्च?'
          : 'Which mode do you want to use now: Business Ledger or Personal Expenses?';

      case 'categories_explained':
        return lang === 'te'
          ? 'వ్యాపారంలో కస్టమర్ అప్పు లేనా, సప్లయర్ బాకీ దేనా, మరియు రుణం వేర్వేరు విభాగాలుగా లెక్కించబడతాయి. వీటిని వాయిస్ ద్వారా సులభంగా నమోదు చేయవచ్చు.'
          : lang === 'hi'
          ? 'व्यापार में ग्राहक उधारी, सप्लायर देना, और लोन अलग-अलग श्रेणियों में गिने जाते हैं। इन्हें बोलकर आसानी से दर्ज करें।'
          : 'In Business mode, Customer Credit, Supplier Payable, and Loans are calculated as separate nodes. You can record all by voice.';

      case 'upi_setup':
        return lang === 'te'
          ? 'కస్టమర్లకు వాట్సాప్‌లో పంపడానికి మీ ఫోన్ నంబర్ మరియు UPI ఐడీని ధృవీకరించండి. చెల్లింపులు నేరుగా మీ ఖాతాలోకే వస్తాయి.'
          : lang === 'hi'
          ? 'ग्राहकों को व्हाट्सएप पर भेजने के लिए अपना फोन नंबर और UPI आईडी जांचें। पैसा सीधे आपके खाते में आएगा।'
          : 'Verify your phone number and UPI ID for customer WhatsApp payment links. All money goes straight to your account.';

      case 'completed':
        return lang === 'te'
          ? 'అద్భుతం! మీ సెటప్ పూర్తయింది. ఇప్పుడు మీరు మైక్ నొక్కి వాయిస్ ద్వారా లెక్కలు రాయడం ప్రారంభించవచ్చు.'
          : lang === 'hi'
          ? 'शानदार! सेटअप पूरा हो गया। अब आप माइक दबाकर हिसाब लिखना शुरू कर सकते हैं।'
          : 'Awesome! Your voice ledger is ready. Start speaking your transactions now.';
    }
  };

  // Immediate voiceover trigger whenever currentStep OR selectedLang changes
  useEffect(() => {
    stopSpeaking();
    const timer = setTimeout(() => {
      const text = getStepVoiceScript(currentStep, selectedLang);
      speakText(text, selectedLang);
    }, 120);

    return () => {
      clearTimeout(timer);
      stopSpeaking();
    };
  }, [currentStep, selectedLang]);

  // Handler for explicit language selection by merchant
  const handleSelectLanguage = (lng: SupportedLanguage) => {
    stopSpeaking();
    setSelectedLang(lng);
    onLanguageChange?.(lng);
    if (typeof window !== 'undefined') {
      localStorage.setItem('khatabol_lang', lng);
    }

  };

  // Voice speech listener for interactive voice answering
  const startVoiceInput = () => {
    if (typeof window === 'undefined') return;
    const win = window as unknown as WindowWithSpeech;
    const SpeechRecognition = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRecognition) return;

    try {
      if (recognizerRef.current) {
        recognizerRef.current.abort?.();
      }

      const sr = new SpeechRecognition();
      sr.continuous = false;
      sr.interimResults = false;
      sr.lang = selectedLang === 'te' ? 'te-IN' : selectedLang === 'hi' ? 'hi-IN' : 'en-IN';

      sr.onstart = () => {
        setIsListening(true);
      };

      sr.onresult = (e: SpeechRecognitionEvent) => {
        const spoken = e.results[0][0].transcript.trim();

        if (currentStep === 'store_name' && spoken) {
          setStoreName(spoken);
        } else if (currentStep === 'language') {
          const lower = spoken.toLowerCase();
          if (lower.includes('telugu') || lower.includes('తెలుగు')) handleSelectLanguage('te');
          else if (lower.includes('hindi') || lower.includes('हिंदी')) handleSelectLanguage('hi');
          else if (lower.includes('english') || lower.includes('ఇంగ్లీష్') || lower.includes('अंग्रेजी')) handleSelectLanguage('en');
        } else if (currentStep === 'usage_mode') {
          const lower = spoken.toLowerCase();
          if (lower.includes('personal') || lower.includes('వ్యక్తిగత') || lower.includes('पर्सनल')) {
            setUsageMode('personal');
          } else {
            setUsageMode('business');
          }
        }
      };

      sr.onend = () => {
        setIsListening(false);
      };

      sr.start();
      recognizerRef.current = sr;
    } catch {}
  };

  const handleNext = () => {
    stopSpeaking();
    if (currentStep === 'welcome') setCurrentStep('language');
    else if (currentStep === 'language') setCurrentStep('store_name');
    else if (currentStep === 'store_name') setCurrentStep('usage_mode');
    else if (currentStep === 'usage_mode') setCurrentStep('categories_explained');
    else if (currentStep === 'categories_explained') setCurrentStep('upi_setup');
    else if (currentStep === 'upi_setup') setCurrentStep('completed');
    else if (currentStep === 'completed') {
      onComplete({
        storeName: storeName.trim() || 'Khatabol Store',
        language: selectedLang,
        usageMode,
        ownerPhone: ownerPhone.trim(),
        upiId: upiId.trim() || 'khatabol@upi',
      });
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#07080a]/90 backdrop-blur-2xl text-white flex items-center justify-center p-4 select-none animate-in fade-in">
      <div className="w-full max-w-lg glass-surface border border-white/20 rounded-3xl p-6 md:p-8 space-y-6 shadow-2xl relative">
        {/* Header Bar */}
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center overflow-hidden shrink-0 shadow-sm">
              <Image
                src="/khatabol-icon-bw-dark.svg"
                alt="Khatabol Logo"
                width={36}
                height={36}
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <h2 className="font-num font-black text-base text-white">
                {selectedLang === 'te'
                  ? 'వ్యాపార వాయిస్ సెటప్ & పరిచయం'
                  : selectedLang === 'hi'
                  ? 'व्यापार वॉइस सेटअप & वॉकथ्रू'
                  : 'Store Voice Walkthrough & Setup'}
              </h2>
              <p className="text-[10px] text-white/60 font-semibold">
                {selectedLang === 'te' ? 'స్టెప్ బై స్టెప్ గైడ్' : selectedLang === 'hi' ? 'स्टेप बाय स्टेप गाइड' : 'Step-by-Step Onboarding'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full glass-icon-fade flex items-center justify-center text-white/60 hover:text-white transition"
          >
            <CloseRoundedIcon sx={{ fontSize: 18 }} />
          </button>
        </div>

        {/* Step Indicator Bullets */}
        <div className="flex items-center justify-between gap-1.5 px-2">
          {(['welcome', 'language', 'store_name', 'usage_mode', 'categories_explained', 'upi_setup', 'completed'] as StepKey[]).map(
            (s) => (
              <div
                key={s}
                className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${
                  currentStep === s
                    ? 'bg-white shadow-[0_0_10px_rgba(255,255,255,0.8)]'
                    : 'bg-white/10'
                }`}
              />
            )
          )}
        </div>

        {/* Dynamic Step Content */}
        <div className="min-h-[220px] flex flex-col justify-center space-y-4">
          {/* Step 1: Welcome with React Bits Interactive Feature Carousel */}
          {currentStep === 'welcome' && (
            <div className="space-y-4 animate-in zoom-in-95">
              <div className="text-center space-y-1">
                <h3 className="text-lg font-black text-white">
                  {selectedLang === 'te'
                    ? 'ఖాతాబోల్ వాయిస్ ఓఎస్‌కు స్వాగతం!'
                    : selectedLang === 'hi'
                    ? 'खाताबोल वॉइस ओएस में आपका स्वागत है!'
                    : 'Welcome to Khatabol Voice OS!'}
                </h3>
                <p className="text-xs text-white/70 max-w-sm mx-auto">
                  {selectedLang === 'te'
                    ? 'కింది ఫీచర్లను కార్డ్స్ స్లైడ్ చేసి చూడండి లేదా వాయిస్ ద్వారా సులభంగా కాన్ఫిగర్ చేయండి.'
                    : selectedLang === 'hi'
                    ? 'कार्ड्स स्वाइप करके मुख्य फीचर्स देखें या वॉइस के साथ शुरू करें।'
                    : 'Swipe cards to explore key highlights or walkthrough with voice.'}
                </p>
              </div>

              {/* React Bits 3D Tilt Carousel Preview */}
              <div className="w-full flex justify-center py-1">
                <Carousel
                  items={[
                    {
                      id: 'voice',
                      title:
                        selectedLang === 'te'
                          ? '100% వాయిస్ రికార్డింగ్'
                          : selectedLang === 'hi'
                          ? '100% वॉइस रिकॉर्डिंग'
                          : '100% Voice Khata',
                      description:
                        selectedLang === 'te'
                          ? '"రాము 50 చాయ్ ఇచ్చాడు" అని చెప్పండి, వెంటనే రికార్డ్ అవుతుంది.'
                          : selectedLang === 'hi'
                          ? '"रामु ने 50 रुपये दिए", बोलते ही खाता तैयार।'
                          : 'Speak naturally in Telugu, Hindi or English with offline-first voice.',
                      image: '/carousel-voice-work.svg',
                      icon: <MicRoundedIcon sx={{ fontSize: 18 }} className="text-sky-400" />,
                    },
                    {
                      id: 'whatsapp',
                      title:
                        selectedLang === 'te'
                          ? 'వాట్సాప్ & UPI లింక్'
                          : selectedLang === 'hi'
                          ? 'व्हाट्सएप & UPI लिंक'
                          : 'WhatsApp & UPI Collect',
                      description:
                        selectedLang === 'te'
                          ? 'కస్టమర్లకు ఒకే క్లిక్‌తో బిల్ & QR పేమెంట్ లింక్ వెళ్తుంది.'
                          : selectedLang === 'hi'
                          ? 'एक क्लिक में ग्राहकों को उधारी का बिल और यूपीआई लिंक भेजें।'
                          : 'Send itemized bills and direct payment links directly via WhatsApp.',
                      image: '/carousel-whatsapp-work.svg',
                      icon: <PaymentsRoundedIcon sx={{ fontSize: 18 }} className="text-emerald-400" />,
                    },
                    {
                      id: 'categories',
                      title:
                        selectedLang === 'te'
                          ? 'లేనా, దేనా & లోన్లు'
                          : selectedLang === 'hi'
                          ? 'लेना, देना & लोन ट्रैकिंग'
                          : 'Credit, Due & Loans',
                      description:
                        selectedLang === 'te'
                          ? 'కస్టమర్ అప్పు, సప్లయర్ బాకీ మరియు లోన్ వడ్డీ వేర్వేరుగా లెక్కింపు.'
                          : selectedLang === 'hi'
                          ? 'ग्राहक उधारी, सप्लायर पेमेंट और लोन की अलग-अलग सटीक गणना।'
                          : 'Separate tracking for customer credit, supplier debts, and personal loans.',
                      image: '/carousel-categories-work.svg',
                      icon: <CategoryRoundedIcon sx={{ fontSize: 18 }} className="text-indigo-400" />,
                    },
                    {
                      id: 'offline',
                      title:
                        selectedLang === 'te'
                          ? 'ఇంటర్నెట్ లేకపోయినా నడుస్తుంది'
                          : selectedLang === 'hi'
                          ? 'बिना इंटरनेट भी चलेगा'
                          : 'Works Offline & PWA',
                      description:
                        selectedLang === 'te'
                          ? 'నెట్వర్క్ రాగానే ఆటోమేటిక్‌గా క్లౌడ్‌తో సింక్ అవుతుంది.'
                          : selectedLang === 'hi'
                          ? 'नेटवर्क आने पर सारा हिसाब अपने आप सुरक्षित सिंक हो जाएगा।'
                          : 'Install as app on phone or desktop, fully resilient offline sync.',
                      image: '/carousel-offline-work.svg',
                      icon: <StorefrontRoundedIcon sx={{ fontSize: 18 }} className="text-cyan-400" />,
                    },
                  ]}
                  baseWidth={380}
                  aspectRatio={1.5}
                  effect="tilt"
                  indicator="dots"
                  frame={true}
                  arrows={true}
                  loop={true}
                  autoplay={true}
                  autoplayDelay={3500}
                  pauseOnHover={true}
                  theme="dark"
                />
              </div>
            </div>
          )}

          {/* Step 2: Language (Asked 2nd so merchant chooses language first) */}
          {currentStep === 'language' && (
            <div className="space-y-3 animate-in zoom-in-95">
              <div className="flex items-center gap-2">
                <TranslateRoundedIcon sx={{ fontSize: 18 }} className="text-cyan-400" />
                <h4 className="text-sm font-bold text-white">
                  {selectedLang === 'te' ? 'ప్రాధాన్య భాషను ఎంచుకోండి' : selectedLang === 'hi' ? 'अपनी भाषा चुनें' : 'Preferred Language'}
                </h4>
              </div>
              <p className="text-xs text-white/70">
                {selectedLang === 'te'
                  ? 'యాప్ మొత్తం మరియు వాయిస్ సమాధానాలు ఈ భాషలోనే ఉంటాయి.'
                  : selectedLang === 'hi'
                  ? 'ऐप और वॉइस जवाब इसी भाषा में काम करेंगे।'
                  : 'All UI text and voice responses will strictly be in this language.'}
              </p>
              <div className="grid grid-cols-3 gap-2.5 pt-1">
                {(['te', 'hi', 'en'] as SupportedLanguage[]).map((lng) => (
                  <button
                    key={lng}
                    type="button"
                    onClick={() => handleSelectLanguage(lng)}
                    className={`py-3 px-2 rounded-2xl text-xs font-bold border transition text-center cursor-pointer ${
                      selectedLang === lng
                        ? 'bg-white text-black border-white shadow-lg font-black scale-105'
                        : 'bg-white/5 border-white/15 text-white/80 hover:bg-white/10'
                    }`}
                  >
                    {lng === 'te' ? 'తెలుగు' : lng === 'hi' ? 'हिंदी' : 'English'}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Step 3: Store Name */}
          {currentStep === 'store_name' && (
            <div className="space-y-3 animate-in zoom-in-95">
              <div className="flex items-center gap-2">
                <StorefrontRoundedIcon sx={{ fontSize: 18 }} className="text-emerald-400" />
                <h4 className="text-sm font-bold text-white">
                  {selectedLang === 'te' ? 'మీ దుకాణం పేరు' : selectedLang === 'hi' ? 'आपकी दुकान का नाम' : 'Your Store Name'}
                </h4>
              </div>
              <p className="text-xs text-white/70">
                {selectedLang === 'te'
                  ? 'ఈ పేరు వాట్సాప్ పేమెంట్ మెసేజ్‌లో కస్టమర్‌కి కనిపిస్తుంది.'
                  : selectedLang === 'hi'
                  ? 'यह नाम व्हाट्सएप संदेश में ग्राहक को दिखाई देगा।'
                  : 'This name appears on the WhatsApp payment message sent to customers.'}
              </p>
              <div className="relative flex items-center">
                <input
                  type="text"
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  placeholder="e.g. Ramesh Chai Tapri"
                  className="w-full pl-4 pr-12 py-3.5 rounded-2xl bg-white/10 border border-white/20 text-white font-bold text-sm outline-none focus:border-white transition-all shadow-inner"
                />
                <button
                  type="button"
                  onClick={startVoiceInput}
                  className={`absolute right-2 p-2 rounded-xl transition-all cursor-pointer flex items-center justify-center ${
                    isListening
                      ? 'bg-rose-500 text-white shadow-[0_0_15px_rgba(244,63,94,0.6)]'
                      : 'bg-white/10 hover:bg-white/20 text-white border border-white/10'
                  }`}
                  title="Speak store name"
                >
                  <MicRoundedIcon sx={{ fontSize: 18 }} />
                </button>
              </div>
            </div>
          )}

          {/* Step 4: Usage Mode */}
          {currentStep === 'usage_mode' && (
            <div className="space-y-3 animate-in zoom-in-95">
              <div className="flex items-center gap-2">
                <CategoryRoundedIcon sx={{ fontSize: 18 }} className="text-amber-400" />
                <h4 className="text-sm font-bold text-white">
                  {selectedLang === 'te' ? 'ఖాతా విధానం (మోడ్)' : selectedLang === 'hi' ? 'खाता मोड' : 'Usage Mode'}
                </h4>
              </div>
              <p className="text-xs text-white/70">
                {selectedLang === 'te'
                  ? 'వ్యాపారం కోసం కస్టమర్ లెడ్జర్ లేదా మీ సొంత ఖర్చులు?'
                  : selectedLang === 'hi'
                  ? 'दुकान के ग्राहकों के लिए या व्यक्तिगत खर्चों के लिए?'
                  : 'Manage customer credit for your shop or track personal spendings?'}
              </p>
              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setUsageMode('business')}
                  className={`p-4 rounded-2xl border text-left transition ${
                    usageMode === 'business'
                      ? 'bg-white text-black border-white shadow-lg'
                      : 'bg-white/5 border-white/15 text-white hover:bg-white/10'
                  }`}
                >
                  <p className="font-black text-sm">{selectedLang === 'te' ? 'వ్యాపార మోడ్' : selectedLang === 'hi' ? 'व्यापार मोड' : 'Business Mode'}</p>
                  <p className="text-[11px] opacity-70 mt-1">
                    {selectedLang === 'te' ? 'కస్టమర్ అప్పు, సప్లయర్ బాకీ' : selectedLang === 'hi' ? 'ग्राहक उधारी और सप्लायर' : 'Customer credit & suppliers'}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setUsageMode('personal')}
                  className={`p-4 rounded-2xl border text-left transition ${
                    usageMode === 'personal'
                      ? 'bg-white text-black border-white shadow-lg'
                      : 'bg-white/5 border-white/15 text-white hover:bg-white/10'
                  }`}
                >
                  <p className="font-black text-sm">{selectedLang === 'te' ? 'వ్యక్తిగత మోడ్' : selectedLang === 'hi' ? 'पर्सनल मोड' : 'Personal Mode'}</p>
                  <p className="text-[11px] opacity-70 mt-1">
                    {selectedLang === 'te' ? 'ఇంటి ఖర్చులు, రుణ వాయిదాలు' : selectedLang === 'hi' ? 'घरेलू खर्च और ईएमआई' : 'Home expenses & EMIs'}
                  </p>
                </button>
              </div>
            </div>
          )}

          {/* Step 5: Categories Explanation */}
          {currentStep === 'categories_explained' && (
            <div className="space-y-3 animate-in zoom-in-95">
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                <CategoryRoundedIcon sx={{ fontSize: 18 }} className="text-emerald-400" />
                <span>
                  {selectedLang === 'te' ? 'విభాగాల వివరణ (కేటగిరీలు)' : selectedLang === 'hi' ? 'श्रेणियों की जानकारी' : 'Category Breakdown'}
                </span>
              </h4>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30">
                  <span className="text-[10px] uppercase font-bold text-emerald-300">
                    {selectedLang === 'te' ? 'లేనా (+)' : selectedLang === 'hi' ? 'लेना (+)' : 'Lena (+)'}
                  </span>
                  <p className="text-xs font-extrabold text-white mt-0.5">
                    {selectedLang === 'te' ? 'కస్టమర్ అప్పు' : selectedLang === 'hi' ? 'ग्राहक उधारी' : 'Customer Credit'}
                  </p>
                </div>
                <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30">
                  <span className="text-[10px] uppercase font-bold text-rose-300">
                    {selectedLang === 'te' ? 'దేనా (-)' : selectedLang === 'hi' ? 'देना (-)' : 'Dena (-)'}
                  </span>
                  <p className="text-xs font-extrabold text-white mt-0.5">
                    {selectedLang === 'te' ? 'సప్లయర్ బాకీ' : selectedLang === 'hi' ? 'सप्लायर देना' : 'Supplier Due'}
                  </p>
                </div>
                <div className="p-3 rounded-2xl bg-indigo-500/10 border border-indigo-500/30">
                  <span className="text-[10px] uppercase font-bold text-indigo-300">
                    {selectedLang === 'te' ? 'రుణం' : selectedLang === 'hi' ? 'लोन' : 'Loan'}
                  </span>
                  <p className="text-xs font-extrabold text-white mt-0.5">
                    {selectedLang === 'te' ? 'ఫైనాన్స్ బాకీ' : selectedLang === 'hi' ? 'कर्ज/ब्याज' : 'Finance Debt'}
                  </p>
                </div>
              </div>
              <p className="text-[11px] text-white/70 leading-snug">
                {selectedLang === 'te'
                  ? 'ఏ విభాగం లెక్క అయినా "వాయిస్ స్టూడియో"లో నేరుగా మాట్లాడితే క్షణాల్లో నమోదవుతుంది.'
                  : selectedLang === 'hi'
                  ? 'किसी भी श्रेणी का हिसाब सीधे वॉइस में बोलें, तुरंत दर्ज हो जाएगा।'
                  : 'Simply speak into the Voice Studio to record any entry in seconds.'}
              </p>
            </div>
          )}

          {/* Step 6: UPI & WhatsApp Phone Setup */}
          {currentStep === 'upi_setup' && (
            <div className="space-y-3 animate-in zoom-in-95">
              <div className="flex items-center gap-2">
                <PaymentsRoundedIcon sx={{ fontSize: 18 }} className="text-emerald-400" />
                <h4 className="text-sm font-bold text-white">
                  {selectedLang === 'te' ? 'మీ వ్యాపార UPI & ఫోన్ నంబర్' : selectedLang === 'hi' ? 'आपकी UPI और फोन नंबर' : 'Your Business UPI & Phone'}
                </h4>
              </div>
              <p className="text-xs text-white/70">
                {selectedLang === 'te'
                  ? 'కస్టమర్లు చెల్లించే డబ్బు నేరుగా మీ ఖాతాలోకే జమ అవుతుంది.'
                  : selectedLang === 'hi'
                  ? 'ग्राहकों का भुगतान सीधे आपके इसी बैंक खाते में जमा होगा।'
                  : 'Customer payments go straight into your bank account via this UPI ID.'}
              </p>
              <div className="space-y-2">
                <div>
                  <label className="text-[10px] font-bold text-white/60 uppercase">UPI ID (GPay / PhonePe / Paytm)</label>
                  <input
                    type="text"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="e.g. mobile@upi"
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-white/10 border border-white/20 text-white font-mono text-xs font-bold outline-none focus:border-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-white/60 uppercase">Owner Phone Number</label>
                  <input
                    type="tel"
                    value={ownerPhone}
                    onChange={(e) => setOwnerPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-white/10 border border-white/20 text-white font-mono text-xs font-bold outline-none focus:border-white"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Step 7: Completed */}
          {currentStep === 'completed' && (
            <div className="text-center space-y-3 animate-in zoom-in-95">
              <div className="w-16 h-16 rounded-full bg-white text-black mx-auto flex items-center justify-center shadow-2xl">
                <CheckRoundedIcon sx={{ fontSize: 36 }} className="text-black" />
              </div>
              <h3 className="text-lg font-black text-white">
                {selectedLang === 'te'
                  ? 'సెటప్ పూర్తయింది!'
                  : selectedLang === 'hi'
                  ? 'सेटअप पूरा हुआ!'
                  : 'Ready to Record!'}
              </h3>
              <p className="text-xs text-white/70 max-w-sm mx-auto">
                {selectedLang === 'te'
                  ? `మీ స్టోర్ "${storeName}" విజయవంతంగా కాన్ఫిగర్ చేయబడింది. వాట్సాప్ లింకులు ఈ పేరుతోనే వెళ్తాయి.`
                  : selectedLang === 'hi'
                  ? `आपकी दुकान "${storeName}" तैयार है। व्हाट्सएप बिल इसी नाम से जाएंगे।`
                  : `Your store "${storeName}" is configured. WhatsApp bills will be sent with this store identity.`}
              </p>
            </div>
          )}
        </div>

        {/* Action Button */}
        <div className="flex items-center justify-between gap-3 pt-2 relative">
          {/* Subtle Ambient Voice Telling Orb in Walkthrough Footer */}
          <div className="absolute -top-12 left-1/2 -translate-x-1/2 w-48 h-16 pointer-events-none opacity-40">
            <Orb
              colors={['#38bdf8', '#818cf8', '#000000']}
              size={0.65}
              glow={1.2}
              wobble={1.2}
              speed={1.2}
              trail={1}
              hoverIntensity={0.8}
            />
          </div>

          <button
            type="button"
            onClick={() => speakText(getStepVoiceScript(currentStep, selectedLang), selectedLang)}
            className="p-3 rounded-2xl glass-icon-fade hover:bg-white/20 text-white transition active:scale-95 z-10"
            title="Hear voice again"
          >
            <VolumeUpRoundedIcon sx={{ fontSize: 20 }} />
          </button>

          <button
            type="button"
            onClick={handleNext}
            className="flex-1 bg-white hover:bg-white/95 text-black font-black py-3.5 rounded-2xl text-xs flex items-center justify-center gap-2 shadow-lg active:scale-98 transition cursor-pointer"
          >
            <span>
              {currentStep === 'completed'
                ? selectedLang === 'te'
                  ? 'ఖాతాలోకి ప్రవేశించండి'
                  : selectedLang === 'hi'
                  ? 'डैशबोर्ड शुरू करें'
                  : 'Enter Dashboard'
                : selectedLang === 'te'
                ? 'తరువాత'
                : selectedLang === 'hi'
                ? 'आगे बढ़ें'
                : 'Next'}
            </span>
            <ArrowForwardRoundedIcon sx={{ fontSize: 16 }} />
          </button>
        </div>
      </div>
    </div>
  );
}
