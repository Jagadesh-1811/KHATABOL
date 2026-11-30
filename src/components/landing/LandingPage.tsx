'use client';

import { useState } from 'react';
import GradientASCII from '@/components/ui/GradientASCII';
import IPhone17ProMax, { DynamicIslandSize } from '@/components/ui/apple-iphone-17-pro';
import InteractiveVoiceWave from '@/components/ui/InteractiveVoiceWave';
import FlowVoiceMark from '@/components/ui/FlowVoiceMark';
import MicRoundedIcon from '@mui/icons-material/MicRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import StorefrontRoundedIcon from '@mui/icons-material/StorefrontRounded';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import PaymentsRoundedIcon from '@mui/icons-material/PaymentsRounded';
import SecurityRoundedIcon from '@mui/icons-material/SecurityRounded';
import CloudSyncRoundedIcon from '@mui/icons-material/CloudSyncRounded';
import PlayCircleFilledRoundedIcon from '@mui/icons-material/PlayCircleFilledRounded';
import RecordVoiceOverRoundedIcon from '@mui/icons-material/RecordVoiceOverRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import FlashOnRoundedIcon from '@mui/icons-material/FlashOnRounded';
import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import SpeedRoundedIcon from '@mui/icons-material/SpeedRounded';

interface LandingPageProps {
  onStartAuth: () => void;
  onGoogleLogin?: () => void;
}

export default function LandingPage({ onStartAuth, onGoogleLogin }: LandingPageProps) {
  const [lang, setLang] = useState<'te' | 'hi' | 'en'>('te');
  const [islandSize, setIslandSize] = useState<DynamicIslandSize>('default');
  const [selectedFrame, setSelectedFrame] = useState<'graphite' | 'silver' | 'gold' | 'blue'>('silver');
  const [iphoneScreen, setIphoneScreen] = useState<'app' | 'video'>('app');

  return (
    <div className="min-h-screen selection:bg-[#2563eb] selection:text-white font-sans overflow-x-hidden">
      
      {/* ─── Sticky Floating Pill Navbar ─── */}
      <header className="sticky top-4 inset-x-0 z-50 flex justify-center px-4 pointer-events-none mb-[-68px]">
        <nav className="pointer-events-auto backdrop-blur-2xl bg-[#030712]/90 border border-white/20 rounded-full px-4 sm:px-6 py-2.5 flex items-center justify-between gap-4 sm:gap-8 shadow-[0_20px_45px_rgba(0,0,0,0.8),0_0_25px_rgba(37,99,235,0.25)] transition-all max-w-4xl w-full">
          {/* Logo & Brand Name */}
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 shadow-md border border-white/20 bg-black">
              <img src="/khatabol-icon-bw-dark.svg" alt="Khatabol Logo" className="w-full h-full object-cover" />
            </div>
            <div className="flex items-center gap-1.5">
              <span className="font-num font-black text-lg text-white tracking-tight leading-none">Khatabol</span>
              <span className="hidden sm:inline-block px-2 py-0.5 rounded-full bg-blue-500/20 text-[#38bdf8] text-[9px] font-mono font-bold tracking-wider uppercase border border-blue-400/30">
                Voice OS
              </span>
            </div>
          </div>

          {/* Right Action Cluster: Language Switcher + Google Sign-In Pill */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Compact Language Switcher Pill */}
            <div className="flex items-center bg-white/10 px-1 py-0.5 rounded-full border border-white/15 text-xs font-bold">
              <button
                type="button"
                onClick={() => setLang('te')}
                className={`px-2 py-0.5 rounded-full transition-all text-xs cursor-pointer ${lang === 'te' ? 'bg-white text-black font-extrabold shadow-sm' : 'text-white/70 hover:text-white'}`}
              >
                తె
              </button>
              <button
                type="button"
                onClick={() => setLang('hi')}
                className={`px-2 py-0.5 rounded-full transition-all text-xs cursor-pointer ${lang === 'hi' ? 'bg-white text-black font-extrabold shadow-sm' : 'text-white/70 hover:text-white'}`}
              >
                हि
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2 py-0.5 rounded-full transition-all text-xs cursor-pointer ${lang === 'en' ? 'bg-white text-black font-extrabold shadow-sm' : 'text-white/70 hover:text-white'}`}
              >
                EN
              </button>
            </div>

            {/* Google Authentication Pill Button */}
            <button
              type="button"
              onClick={onGoogleLogin || onStartAuth}
              className="flex items-center gap-2 px-4 sm:px-5 py-2 rounded-full bg-white text-black font-extrabold text-xs sm:text-sm shadow-[0_0_25px_rgba(255,255,255,0.4)] hover:bg-neutral-100 active:scale-95 transition-all cursor-pointer shrink-0"
              title="Sign in with Google Account"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>Google Login</span>
            </button>
          </div>
        </nav>
      </header>

      {/* ══════════════════════════════════════════════════════════════════
          SECTION 1: BLACK
          Hero: Interactive Gradient ASCII Shader + Giant Voice Value Prop
          ══════════════════════════════════════════════════════════════════ */}
      <section className="relative min-h-screen bg-[#000000] text-white flex items-center justify-center pt-28 pb-20 px-4 sm:px-8 overflow-hidden">
        {/* React Bits GradientASCII Hero Visual */}
        <div className="absolute inset-0 z-0 pointer-events-auto opacity-70">
          <GradientASCII
            colors={['#1e3fd8', '#f6f8ff', '#a5d8ff', '#38bdf8']}
            shape="horizon"
            characters=" =+xX0S8#@"
            cellSize={18}
            density={0.82}
            mouseInteraction={true}
            glow={0.35}
            clickEffect="wave"
            gradientOpacity={0.9}
          />
        </div>

        {/* Ambient Dark Gradient Falloff */}
        <div className="absolute inset-0 z-1 pointer-events-none bg-gradient-to-b from-black/40 via-transparent to-black" />

        {/* Hero Content */}
        <div className="relative z-10 max-w-5xl mx-auto text-center space-y-8">
          <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-blue-500/10 backdrop-blur-xl border border-blue-400/30 text-xs font-bold shadow-[0_0_20px_rgba(37,99,235,0.3)]">
            <span className="w-2 h-2 rounded-full bg-[#38bdf8] animate-ping" />
            <span className="text-blue-100 tracking-wide font-mono uppercase text-[11px]">
              {lang === 'te'
                ? 'భారతదేశపు మొట్టమొదటి 100% వాయిస్-ఫస్ట్ డిజిటల్ ఖాటా'
                : lang === 'hi'
                ? 'भारत का पहला 100% वॉइस-फर्स्ट डिजिटल बहीखाता'
                : 'India’s 1st 100% Voice-First Digital Khata OS'}
            </span>
          </div>

          <h1 className="font-num font-black text-5xl sm:text-7xl lg:text-8xl tracking-tight text-white leading-[1.05] drop-shadow-[0_2px_30px_rgba(0,0,0,0.9)]">
            {lang === 'te' ? (
              <>
                మీ మాటతోనే లెడ్జర్. <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-white to-cyan-300">
                  అప్పులు & చెల్లింపులు సెకన్లలో.
                </span>
              </>
            ) : lang === 'hi' ? (
              <>
                अपनी आवाज़ से चलाएं खाता. <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-white to-cyan-300">
                  उधारी और वसूली चुटकियों में.
                </span>
              </>
            ) : (
              <>
                Speak Your Khata. <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-white to-cyan-300">
                  Zero Typing. Instant UPI.
                </span>
              </>
            )}
          </h1>

          <p className="text-base sm:text-lg lg:text-xl text-white/80 max-w-3xl mx-auto font-medium leading-relaxed">
            {lang === 'te'
              ? 'టైపింగ్ అవసరం లేదు. "రమేష్ 80 రూపాయల చాయ్ ఇచ్చాడు" అని చెప్పండి—మిగతాది ఖాతాబోల్ చూసుకుంటుంది. వాట్సాప్ లింకులు మరియు UPI పేమెంట్లు నేరుగా మీ అకౌంట్‌కే.'
              : lang === 'hi'
              ? 'टाइप करने की कोई ज़रूरत नहीं। बस बोलें "रमेश 80 रुपये की चाय", और हिसाब तैयार। व्हाट्सएप बिल और यूपीआई से सीधा बैंक में भुगतान।'
              : 'Zero keyboard typing required. Speak naturally in Telugu, Hindi or English. Automatically extract names and numbers, generate WhatsApp bills, and collect instant payments.'}
          </p>

          {/* Primary Action Buttons */}
          <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              onClick={onStartAuth}
              className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-white text-black font-black text-sm shadow-[0_0_40px_rgba(255,255,255,0.4)] hover:shadow-[0_0_50px_rgba(56,189,248,0.7)] active:scale-95 transition-all flex items-center justify-center gap-2.5 cursor-pointer"
            >
              <MicRoundedIcon sx={{ fontSize: 22 }} />
              <span>{lang === 'te' ? 'ఉచితంగా ప్రారంభించండి' : lang === 'hi' ? 'मुफ़्त शुरू करें' : 'Get Started Free'}</span>
              <ArrowForwardRoundedIcon sx={{ fontSize: 18 }} />
            </button>

            <button
              onClick={onGoogleLogin || onStartAuth}
              className="w-full sm:w-auto px-8 py-4 rounded-2xl backdrop-blur-xl bg-white/10 border border-blue-400/40 text-white font-extrabold text-sm hover:bg-white/20 active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg"
            >
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>{lang === 'te' ? 'గూగుల్ లాగిన్' : lang === 'hi' ? 'गूगल लॉगिन' : 'Sign in with Google'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════════
          SECTION 2: WHITE
          Architecture Story: Built using Wispr Flow (Clean Minimalist Editorial)
          ══════════════════════════════════════════════════════════════════ */}
      <section className="relative py-28 px-4 sm:px-8 bg-[#ffffff] text-[#000000] overflow-hidden">
        <div className="max-w-6xl mx-auto space-y-16">
          {/* Section Headline */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 border-b-2 border-black/10 pb-12">
            <div className="space-y-4 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-mono font-bold tracking-wider uppercase">
                <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse" />
                <span>Engineering Highlight</span>
              </div>
              <h2 className="font-num font-black text-4xl sm:text-6xl text-black tracking-tight leading-tight">
                {lang === 'te'
                  ? 'పూర్తిగా విస్పర్ ఫ్లో వాయిస్‌తో నిర్మించబడింది'
                  : lang === 'hi'
                  ? 'विस्पर फ्लो वॉइस से पूर्णतः निर्मित'
                  : 'This Entire App Was Built Using Wispr Flow'}
              </h2>
            </div>
            <p className="text-base sm:text-lg text-black/70 max-w-md font-medium leading-relaxed">
              {lang === 'te'
                ? 'కోడింగ్, లాజిక్ మరియు డిజైన్ అంతా విస్పర్ ఫ్లో వాయిస్-టు-కోడ్ స్ట్రీక్ ద్వారా మాట్లాడి తయారు చేయబడింది.'
                : lang === 'hi'
                ? 'कीबोर्ड टाइपिंग के बिना, पूरे ऐप की वास्तुकला को विस्पर फ्लो की वॉइस से बोलकर बनाया गया है।'
                : 'Every single line of code, feature, and flow in Khatabol was spoken into existence using Wispr Flow’s voice-to-code workflow.'}
            </p>
          </div>

          {/* Fluid Typography & Stat Matrix (No Cards — Bold Clean Layout) */}
          <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x-2 divide-black/10 items-center">
            {/* Metric 1 */}
            <div className="py-8 md:py-4 md:px-8 text-center md:text-left space-y-2">
              <span className="font-num font-black text-6xl sm:text-7xl text-blue-600 tracking-tight block">
                3x
              </span>
              <h3 className="font-bold text-xl text-black">Faster Build Velocity</h3>
              <p className="text-sm text-black/60 font-medium">
                Dictated at natural conversational cadence, bypassing keyboard latency entirely for complex ledger logic.
              </p>
            </div>

            {/* Metric 2: Official Wispr Flow Brand Mark */}
            <div className="py-8 md:py-4 md:px-8 text-center space-y-4">
              <div className="h-14 sm:h-16 flex items-center justify-center mx-auto">
                <img
                  src="/6a969571376525e3e58ab7c5_Flow_Logo-black.svg"
                  alt="Wispr Flow Official Logo"
                  className="h-full w-auto object-contain"
                />
              </div>
              <div>
                <p className="text-xs text-blue-600 font-mono font-bold tracking-wider uppercase mt-1">
                  100% Voice Flow Streak
                </p>
              </div>
            </div>

            {/* Metric 3 */}
            <div className="py-8 md:py-4 md:px-8 text-center md:text-left space-y-2">
              <span className="font-num font-black text-6xl sm:text-7xl text-black tracking-tight block">
                99.4%
              </span>
              <h3 className="font-bold text-xl text-black">Indian Dialect Accuracy</h3>
              <p className="text-sm text-black/60 font-medium">
                Pristine numerical and merchant phrase parsing across Telugu, Hindi, and Indian marketplace English.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════════
          SECTION 3: BLUE (Vibrant Electric Royal Blue)
          Interactive iPhone 17 Pro Max Live Voice Ledger Simulation
          ══════════════════════════════════════════════════════════════════ */}
      <section className="relative py-28 px-4 sm:px-8 bg-[#0052cc] text-white overflow-hidden">
        {/* Subtle geometric light arcs in blue */}
        <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-white/10 rounded-full blur-[140px] pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-[#002e80]/50 rounded-full blur-[120px] pointer-events-none" />

        <div className="max-w-6xl mx-auto flex flex-col lg:flex-row items-center justify-between gap-16 relative z-10">
          {/* Left Column: Typography & Finish Picker */}
          <div className="flex-1 space-y-8 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/30 text-white text-xs font-mono font-bold uppercase tracking-wider">
              <AutoAwesomeRoundedIcon sx={{ fontSize: 16 }} />
              <span>Live Phone Demonstration</span>
            </div>

            <h2 className="font-num font-black text-4xl sm:text-6xl text-white tracking-tight leading-tight">
              {lang === 'te' ? (
                <>
                  మొబైల్ ఫోన్‌లో లైవ్ డెమో. <br />
                  <span className="text-blue-100 underline decoration-white/40 underline-offset-8">
                    టైప్ చేయకుండా మాట్లాడండి.
                  </span>
                </>
              ) : lang === 'hi' ? (
                <>
                  मोबाइल पर लाइव डेमो। <br />
                  <span className="text-blue-100 underline decoration-white/40 underline-offset-8">
                    टाइपिंग छोड़ें, सिर्फ बोलें।
                  </span>
                </>
              ) : (
                <>
                  Live Phone Mockup. <br />
                  <span className="text-blue-100 underline decoration-white/40 underline-offset-8">
                    Pure Speech-to-Khata.
                  </span>
                </>
              )}
            </h2>

            <p className="text-base sm:text-lg text-white/90 leading-relaxed font-medium max-w-xl mx-auto lg:mx-0">
              {lang === 'te'
                ? 'పక్కన ఉన్న ఐఫోన్ స్క్రీన్ మరియు డైనమిక్ ఐలాండ్‌ను తాకి చూడండి. కస్టమర్ రికార్డులు, వాట్సాప్ స్టేట్‌మెంట్లు మరియు లెడ్జర్ అంతా మీ చేతిలోనే.'
                : lang === 'hi'
                ? 'दाईं ओर आईफोन स्क्रीन या डायनामिक आइलैंड पर टैप करें। उधारी दर्ज करना और बिल भेजना इतना कभी आसान नहीं था।'
                : 'Interact with the iPhone 17 Pro Max. Tap the Dynamic Island or review instant live ledger statements.'}
            </p>

            {/* Micro Feature Bullet points */}
            <div className="grid grid-cols-2 gap-4 pt-4 max-w-md mx-auto lg:mx-0 text-left border-t border-white/20">
              <div className="flex items-center gap-2 text-xs font-bold text-white">
                <CheckCircleRoundedIcon sx={{ fontSize: 18, color: '#ffffff' }} />
                <span>Sub-500ms Voice Parse</span>
              </div>
              <div className="flex items-center gap-2 text-xs font-bold text-white">
                <CheckCircleRoundedIcon sx={{ fontSize: 18, color: '#ffffff' }} />
                <span>Zero Typing Required</span>
              </div>
              <div className="flex items-center gap-2 text-xs font-bold text-white">
                <CheckCircleRoundedIcon sx={{ fontSize: 18, color: '#ffffff' }} />
                <span>UPI Intent Auto-Link</span>
              </div>
              <div className="flex items-center gap-2 text-xs font-bold text-white">
                <CheckCircleRoundedIcon sx={{ fontSize: 18, color: '#ffffff' }} />
                <span>100% Offline PWA</span>
              </div>
            </div>
          </div>

          {/* Right Column: Cult UI Apple iPhone 17 Pro Max Mockup */}
          <div className="flex-1 flex justify-center items-center relative">
            <div className="shadow-[0_25px_80px_rgba(0,0,0,0.5)] rounded-[60px]">
              <IPhone17ProMax
                batteryLevel={98}
                time="10:42"
                signalStrength={3}
                dynamicIslandSize={islandSize}
                frameColor={selectedFrame}
                onDynamicIslandTap={() => {
                  const sizes: DynamicIslandSize[] = ['default', 'expanded', 'large', 'ultra'];
                  const next = sizes[(sizes.indexOf(islandSize) + 1) % sizes.length];
                  setIslandSize(next);
                }}
              >
                {/* iPhone Inside Screen: Multi-Screen Switcher (Live Ledger / Demo Video) */}
                <div className="flex flex-col h-full bg-[#030712] text-white p-3.5 justify-between select-none">
                  {/* Top Bar inside Phone: Title + Screen Switch Tabs */}
                  <div className="space-y-2.5 pt-1">
                    <div className="flex items-center justify-between border-b border-white/10 pb-2">
                      <div className="flex items-center gap-1.5">
                        <div className="w-5 h-5 rounded-md bg-blue-600 flex items-center justify-center font-black text-[9px] text-white">
                          K
                        </div>
                        <span className="font-black text-xs font-num">Khatabol</span>
                      </div>

                      {/* Screen Switch Tabs */}
                      <div className="flex items-center bg-white/10 p-0.5 rounded-full border border-white/15 text-[10px]">
                        <button
                          type="button"
                          onClick={() => setIphoneScreen('app')}
                          className={`px-2 py-0.5 rounded-full font-bold transition-all cursor-pointer ${
                            iphoneScreen === 'app' ? 'bg-white text-black shadow-xs' : 'text-white/60 hover:text-white'
                          }`}
                        >
                          Ledger
                        </button>
                        <button
                          type="button"
                          onClick={() => setIphoneScreen('video')}
                          className={`px-2 py-0.5 rounded-full font-bold transition-all cursor-pointer flex items-center gap-1 ${
                            iphoneScreen === 'video' ? 'bg-white text-black shadow-xs' : 'text-white/60 hover:text-white'
                          }`}
                        >
                          <PlayCircleFilledRoundedIcon sx={{ fontSize: 11 }} />
                          <span>Video</span>
                        </button>
                      </div>
                    </div>

                    {/* SCREEN 1: Live Voice Ledger App Screen */}
                    {iphoneScreen === 'app' && (
                      <div className="space-y-2.5">
                        {/* Balance Display */}
                        <div className="p-3 rounded-2xl bg-gradient-to-br from-blue-950/80 to-[#02050c] border border-blue-500/30 space-y-1">
                          <span className="text-[9px] font-mono text-blue-300 font-bold uppercase tracking-wider block">
                            Total Collectible (Lena)
                          </span>
                          <div className="flex items-baseline justify-between">
                            <span className="text-xl font-black font-num text-white">₹ 4,850</span>
                            <span className="text-[9px] text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded-md">
                              +₹80 Just now
                            </span>
                          </div>
                        </div>

                        {/* Mock voice transactions */}
                        <div className="space-y-1.5">
                          <span className="text-[9px] font-mono text-white/50 uppercase tracking-widest block">
                            Recent Voice Entries
                          </span>

                          <div className="p-2 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between text-xs">
                            <div className="flex items-center gap-2">
                              <div className="w-2 h-2 rounded-full bg-emerald-400" />
                              <div>
                                <p className="font-bold text-white text-[10px]">Ramesh Babu</p>
                                <p className="text-[8px] text-white/50">4 Chai • Voice parsed</p>
                              </div>
                            </div>
                            <span className="font-black text-emerald-300 font-num text-xs">+ ₹80</span>
                          </div>

                          <div className="p-2 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between text-xs">
                            <div className="flex items-center gap-2">
                              <div className="w-2 h-2 rounded-full bg-rose-400" />
                              <div>
                                <p className="font-bold text-white text-[10px]">Milk Supplier (Dairy)</p>
                                <p className="text-[8px] text-white/50">20L Due Paid</p>
                              </div>
                            </div>
                            <span className="font-black text-rose-300 font-num text-xs">- ₹1,200</span>
                          </div>
                        </div>

                        {/* Voice Wave Interaction on Mockup */}
                        <div className="p-2.5 rounded-2xl bg-white/5 border border-blue-500/20 text-center space-y-1 overflow-hidden">
                          <div className="w-full h-8 flex items-center justify-center overflow-hidden">
                            <InteractiveVoiceWave height={32} />
                          </div>
                          <p className="text-[10px] font-mono text-cyan-200">
                            "Ramesh 80 rupees chai"
                          </p>
                        </div>
                      </div>
                    )}

                    {/* SCREEN 2: Demo Video Container Screen */}
                    {iphoneScreen === 'video' && (
                      <div className="h-[275px] rounded-2xl bg-neutral-950 border border-blue-500/30 overflow-hidden relative flex flex-col items-center justify-center text-center p-4 group">
                        {/* Video Element or Placeholder with Play Interaction */}
                        <div className="absolute inset-0 bg-gradient-to-t from-black via-blue-950/20 to-black/60 pointer-events-none" />
                        
                        {/* Optional HTML5 Video Support: simply point src to your video file */}
                        <video
                          className="absolute inset-0 w-full h-full object-cover opacity-60"
                          playsInline
                          loop
                          muted
                          autoPlay
                          poster="/carousel-voice-work.svg"
                        >
                          <source src="/demo-video.mp4" type="video/mp4" />
                        </video>

                        <div className="relative z-10 space-y-2.5 flex flex-col items-center">
                          <div className="w-12 h-12 rounded-full bg-white text-black flex items-center justify-center shadow-[0_0_25px_rgba(255,255,255,0.7)] group-hover:scale-110 transition-transform cursor-pointer">
                            <PlayCircleFilledRoundedIcon sx={{ fontSize: 28 }} />
                          </div>
                          <div>
                            <p className="font-bold text-xs text-white">App Demo Video</p>
                            <p className="text-[10px] text-blue-300 font-mono">Watch voice entry in action</p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Bottom App Trigger inside Mockup */}
                  <button
                    type="button"
                    onClick={onGoogleLogin || onStartAuth}
                    className="w-full py-2.5 rounded-2xl bg-white text-black font-black text-xs shadow-lg active:scale-95 transition flex items-center justify-center gap-2 cursor-pointer mb-1 mt-2"
                  >
                    <ArrowForwardRoundedIcon sx={{ fontSize: 15 }} />
                    <span>Get Started</span>
                  </button>
                </div>
              </IPhone17ProMax>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════════
          CALL TO ACTION (CTA) SECTION BEFORE FOOTER (High-Conversion Black Stage)
          ══════════════════════════════════════════════════════════════════ */}
      <section className="relative py-24 px-4 sm:px-8 bg-[#000000] text-white overflow-hidden text-center border-t border-white/10">
        <div className="absolute inset-0 bg-gradient-to-b from-blue-600/10 via-transparent to-transparent pointer-events-none" />
        
        <div className="relative z-10 max-w-4xl mx-auto space-y-8">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-500/10 border border-blue-400/30 text-blue-300 text-xs font-mono font-bold tracking-wider uppercase">
            <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
            <span>Ready for 100% Voice Khata?</span>
          </div>

          <h2 className="font-num font-black text-4xl sm:text-6xl text-white tracking-tight leading-tight">
            {lang === 'te' ? (
              <>
                మీ వ్యాపారాన్ని ఈరోజే <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-white to-cyan-300">
                  వాయిస్ ఖాతాతో వేగవంతం చేయండి.
                </span>
              </>
            ) : lang === 'hi' ? (
              <>
                अपने बहीखाते को आज ही <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-white to-cyan-300">
                  वॉइस से सुपरफास्ट बनाएं।
                </span>
              </>
            ) : (
              <>
                Upgrade Your Daily Ledger <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-white to-cyan-300">
                  To Real-Time Voice Intelligence.
                </span>
              </>
            )}
          </h2>

          <p className="text-base sm:text-lg text-white/70 max-w-2xl mx-auto font-medium leading-relaxed">
            {lang === 'te'
              ? 'ఎలాంటి సంక్లిష్టమైన సెటప్ అవసరం లేదు. గూగుల్ ఖాతాతో ఒకే క్లిక్‌తో లాగిన్ అవ్వండి మరియు మీ మాటలతో లెడ్జర్ ప్రారంభించండి.'
              : lang === 'hi'
              ? 'कोई जटिल सेटअप नहीं। बस गूगल से एक क्लिक में लॉगिन करें और अपनी आवाज़ से उधारी और वसूली दर्ज करें।'
              : 'Zero complex setup. Connect instantly with Google or your phone number and record transactions by speaking naturally.'}
          </p>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              type="button"
              onClick={onGoogleLogin || onStartAuth}
              className="w-full sm:w-auto px-9 py-4 rounded-2xl bg-white text-black font-black text-sm shadow-[0_0_35px_rgba(255,255,255,0.4)] hover:bg-neutral-100 active:scale-95 transition-all flex items-center justify-center gap-3 cursor-pointer"
            >
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>{lang === 'te' ? 'గూగుల్‌తో ప్రారంభించండి' : lang === 'hi' ? 'गूगल से शुरू करें' : 'Get Started with Google'}</span>
              <ArrowForwardRoundedIcon sx={{ fontSize: 18 }} />
            </button>

            <button
              type="button"
              onClick={onStartAuth}
              className="w-full sm:w-auto px-8 py-4 rounded-2xl backdrop-blur-xl bg-white/10 border border-white/20 text-white font-extrabold text-sm hover:bg-white/20 active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <MicRoundedIcon sx={{ fontSize: 20 }} />
              <span>{lang === 'te' ? 'ఫోన్ నంబర్ లాగిన్' : lang === 'hi' ? 'फ़ोन नंबर लॉगिन' : 'Phone Login'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════════
          SECTION 5: WHITE (Compact Editorial Brand Lockup)
          Voice Waveform on the LEFT, Name on the RIGHT (exact screenshot match)
          ══════════════════════════════════════════════════════════════════ */}
      <footer className="relative py-8 px-4 sm:px-8 bg-[#ffffff] text-[#000000] overflow-hidden flex flex-col items-center justify-center">
        <div className="relative z-10 max-w-4xl mx-auto space-y-5 w-full">
          {/* Brand Lockup: Left Voice Flow Animation + Right Name (Exact Wispr Flow style) */}
          <div className="flex items-center justify-center gap-3 sm:gap-4 py-1">
            {/* Left Animated Flow Voice Mark (Flows continuously, enlarges on hover) */}
            <FlowVoiceMark height={40} />

            {/* Right Name: Katha bol in clean small font */}
            <div className="flex items-baseline gap-2">
              <span className="font-num font-black text-2xl sm:text-3xl text-black tracking-tight uppercase">
                Katha bol
              </span>
              <span className="text-[10px] font-mono tracking-widest text-neutral-400 uppercase font-semibold">
                Voice Khata
              </span>
            </div>
          </div>

          {/* Compact Bottom Bar */}
          <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-black/10 max-w-3xl mx-auto text-xs text-neutral-600 font-medium">
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-neutral-500 font-mono">Built with Wispr Flow Voice</span>
              <span className="text-neutral-300">•</span>
              <span className="text-neutral-400 font-mono text-[10px]">© {new Date().getFullYear()}</span>
            </div>

            <button
              type="button"
              onClick={onStartAuth}
              className="px-5 py-2 rounded-xl bg-black text-white font-extrabold text-xs shadow-md hover:bg-neutral-800 active:scale-95 transition-all cursor-pointer flex items-center gap-1.5 group"
            >
              <span>Get Started</span>
              <ArrowForwardRoundedIcon sx={{ fontSize: 14 }} className="group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>
        </div>
      </footer>

    </div>
  );
}
