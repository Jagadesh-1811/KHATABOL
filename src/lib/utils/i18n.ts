export type SupportedLanguage = 'hi' | 'te' | 'en' | 'ta' | 'kn';

export interface LanguageConfig {
  code: SupportedLanguage;
  sarvamCode: string;
  label: string;
  nativeLabel: string;
  voicePrompt: string;
  tapriStatus: string;
  lenaTitle: string;
  denaTitle: string;
  recentTitle: string;
  emptyTitle: string;
  emptySubtitle: string;
  allFilter: string;
  listeningText: string;
  holdToSpeak: string;
  savedText: string;
}

export const LANGUAGES: Record<SupportedLanguage, LanguageConfig> = {
  hi: {
    code: 'hi',
    sarvamCode: 'hi-IN',
    label: 'Hindi',
    nativeLabel: 'हिंदी',
    voicePrompt: 'Neeche mic dabakar boliye',
    tapriStatus: '100% Voice Khata',
    lenaTitle: 'Lena (Grahak)',
    denaTitle: 'Dena (Supplier)',
    recentTitle: 'Transactions',
    emptyTitle: 'Koi hisaab nahi hai abhi',
    emptySubtitle: 'Mic dabakar bolein: "Raju ko 60 rupaye ki chai udhaar di"',
    allFilter: 'Sabhi',
    listeningText: 'Awaaz sun rahe hain...',
    holdToSpeak: 'Bol Kar Jodein',
    savedText: 'Likh liya!',
  },
  te: {
    code: 'te',
    sarvamCode: 'te-IN',
    label: 'Telugu',
    nativeLabel: 'తెలుగు',
    voicePrompt: 'మైక్ నొక్కి మాట్లాడండి',
    tapriStatus: '100% వాయిస్ ఖాతా',
    lenaTitle: 'రావాల్సింది (కస్టమర్)',
    denaTitle: 'ఇవ్వాల్సింది (సప్లయర్)',
    recentTitle: 'లావాదేవీలు',
    emptyTitle: 'ఇంకా ఏ లెక్కా లేదు',
    emptySubtitle: 'మైక్ నొక్కి చెప్పండి: "రాజుకి 60 రూపాయల టీ అప్పు ఇచ్చాను"',
    allFilter: 'అన్నీ',
    listeningText: 'వినబడుతోంది...',
    holdToSpeak: 'మాట్లాడి లెక్క రాయండి',
    savedText: 'రాసుకున్నాను!',
  },
  en: {
    code: 'en',
    sarvamCode: 'en-IN',
    label: 'English',
    nativeLabel: 'English',
    voicePrompt: 'Hold mic and speak clearly',
    tapriStatus: '100% Voice Ledger',
    lenaTitle: "To Receive (Customer)",
    denaTitle: "To Pay (Supplier)",
    recentTitle: 'Transactions',
    emptyTitle: 'No transactions yet',
    emptySubtitle: 'Hold mic and say: "Gave 60 rupees tea to Raju on credit"',
    allFilter: 'All',
    listeningText: 'Listening to your voice...',
    holdToSpeak: 'Speak to Record',
    savedText: 'Recorded successfully!',
  },
  ta: {
    code: 'ta',
    sarvamCode: 'ta-IN',
    label: 'Tamil',
    nativeLabel: 'தமிழ்',
    voicePrompt: 'மைக்கை அழுத்தி பேசவும்',
    tapriStatus: '100% வாய்ஸ் கணக்கு',
    lenaTitle: 'வரவேண்டியது (வாடிக்கையாளர்)',
    denaTitle: 'கொடுக்கவேண்டியது (வழங்குநர்)',
    recentTitle: 'பரிவர்த்தனைகள்',
    emptyTitle: 'இன்னும் எந்த பதிவும் இல்லை',
    emptySubtitle: 'மைக்கை அழுத்தி சொல்லவும்: "ராஜுவுக்கு 60 ரூபாய் டீ கடன் கொடுத்தேன்"',
    allFilter: 'அனைத்தும்',
    listeningText: 'கேட்கிறது...',
    holdToSpeak: 'பேசி பதிவு செய்க',
    savedText: 'பதிவு செய்யப்பட்டது!',
  },
  kn: {
    code: 'kn',
    sarvamCode: 'kn-IN',
    label: 'Kannada',
    nativeLabel: 'ಕನ್ನಡ',
    voicePrompt: 'ಮೈಕ್ ಒತ್ತಿ ಮಾತನಾಡಿ',
    tapriStatus: '100% ಧ್ವನಿ ಖಾತೆ',
    lenaTitle: 'ಬರಬೇಕಾದದ್ದು (ಗ್ರಾಹಕರು)',
    denaTitle: 'ಕೊಡಬೇಕಾದದ್ದು (ಸರಬರಾಜುದಾರ)',
    recentTitle: 'ವಹಿವಾಟುಗಳು',
    emptyTitle: 'ಇನ್ನೂ ಯಾವುದೇ ದಾಖಲೆಗಳಿಲ್ಲ',
    emptySubtitle: 'ಮೈಕ್ ಒತ್ತಿ ಹೇಳಿ: "ರಾಜುಗೆ 60 ರೂಪಾಯಿ ಚಹಾ ಸಾಲ ನೀಡಿದೆ"',
    allFilter: 'ಎಲ್ಲಾ',
    listeningText: 'ಕೇಳಿಸಿಕೊಳ್ಳುತ್ತಿದ್ದೇವೆ...',
    holdToSpeak: 'ಮಾತನಾಡಿ ದಾಖಲಿಸಿ',
    savedText: 'ದಾಖಲಿಸಲಾಗಿದೆ!',
  },
};
