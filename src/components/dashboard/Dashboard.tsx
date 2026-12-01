'use client';

import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { subscribeEntries, markSettled, addEntry, deleteEntry } from '@/lib/firestore/entries';
import { Entry, UsageMode } from '@/lib/types';
import { formatINR, formatDate } from '@/lib/utils/dates';
import VoiceRecordingPage from '@/components/voice/VoiceRecordingPage';
import VoiceWalkthrough, { OnboardingData } from '@/components/walkthrough/VoiceWalkthrough';
import UpiPaymentLink from '@/components/payments/UpiPaymentLink';
import { SupportedLanguage, LANGUAGES } from '@/lib/utils/i18n';
import { speakText, stopSpeaking } from '@/hooks/useVoice';
import MenuBookRoundedIcon from '@mui/icons-material/MenuBookRounded';
import StorefrontRoundedIcon from '@mui/icons-material/StorefrontRounded';
import PersonRoundedIcon from '@mui/icons-material/PersonRounded';
import DashboardRoundedIcon from '@mui/icons-material/DashboardRounded';
import HistoryRoundedIcon from '@mui/icons-material/HistoryRounded';
import ScheduleRoundedIcon from '@mui/icons-material/ScheduleRounded';
import RecordVoiceOverRoundedIcon from '@mui/icons-material/RecordVoiceOverRounded';
import StopRoundedIcon from '@mui/icons-material/StopRounded';
import VolumeUpRoundedIcon from '@mui/icons-material/VolumeUpRounded';
import TranslateRoundedIcon from '@mui/icons-material/TranslateRounded';
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded';
import MicRoundedIcon from '@mui/icons-material/MicRounded';
import CreditScoreRoundedIcon from '@mui/icons-material/CreditScoreRounded';
import ShoppingBagRoundedIcon from '@mui/icons-material/ShoppingBagRounded';
import HomeRoundedIcon from '@mui/icons-material/HomeRounded';
import ApartmentRoundedIcon from '@mui/icons-material/ApartmentRounded';
import GroupRoundedIcon from '@mui/icons-material/GroupRounded';
import Inventory2RoundedIcon from '@mui/icons-material/Inventory2Rounded';
import ShoppingCartRoundedIcon from '@mui/icons-material/ShoppingCartRounded';
import PaymentsRoundedIcon from '@mui/icons-material/PaymentsRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import AccountCircleRoundedIcon from '@mui/icons-material/AccountCircleRounded';
import NotificationImportantRoundedIcon from '@mui/icons-material/NotificationImportantRounded';
import SaveRoundedIcon from '@mui/icons-material/SaveRounded';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import FilterListRoundedIcon from '@mui/icons-material/FilterListRounded';
import KeyboardArrowDownRoundedIcon from '@mui/icons-material/KeyboardArrowDownRounded';
import ReceiptLongRoundedIcon from '@mui/icons-material/ReceiptLongRounded';
import PeopleAltRoundedIcon from '@mui/icons-material/PeopleAltRounded';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';

export default function Dashboard() {
  const { user, signOut, deleteAccount } = useAuth();
  const [entries, setEntries] = useState<Entry[]>([]);
  const [selectedUpiEntry, setSelectedUpiEntry] = useState<Entry | null>(null);
  const [showVoicePage, setShowVoicePage] = useState(false);
  const [showWalkthrough, setShowWalkthrough] = useState(() => {
    if (typeof window !== 'undefined') {
      return !localStorage.getItem('khatabol_onboarding_completed');
    }
    return false;
  });
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirmInput, setDeleteConfirmInput] = useState('');
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [storeName, setStoreName] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('khatabol_store_name') || '';
    }
    return '';
  });
  const [merchantUpiId, setMerchantUpiId] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('khatabol_merchant_upi') || 'khatabol@upi';
    }
    return 'khatabol@upi';
  });
  const [merchantPhone, setMerchantPhone] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('khatabol_merchant_phone') || '';
    }
    return '';
  });
  const [voiceClearTarget, setVoiceClearTarget] = useState<{
    partyName: string;
    amount: number;
    entryId: string;
  } | null>(null);
  const [language, setLanguage] = useState<SupportedLanguage>(() => {
    if (typeof window !== 'undefined') {
      const savedLang = localStorage.getItem('khatabol_lang') as SupportedLanguage;
      if (savedLang && LANGUAGES[savedLang]) return savedLang;
    }
    return 'en';
  });
  const [isDesktop, setIsDesktop] = useState(false);

  // Navigation & Usage Modes
  const [usageMode, setUsageMode] = useState<UsageMode>(() => {
    if (typeof window !== 'undefined') {
      const savedMode = localStorage.getItem('khatabol_usage_mode') as UsageMode;
      if (savedMode === 'business' || savedMode === 'personal') return savedMode;
    }
    return 'business';
  });
  const [activeTab, setActiveTab] = useState<'home' | 'history' | 'profile'>('home');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Notification Scheduling State
  const [scheduleTime, setScheduleTime] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('khatabol_schedule_time') || '20:00';
    }
    return '20:00';
  });
  const [scheduleEnabled, setScheduleEnabled] = useState(() => {
    if (typeof window !== 'undefined') {
      const savedEnabled = localStorage.getItem('khatabol_schedule_enabled');
      return savedEnabled !== null ? savedEnabled === 'true' : true;
    }
    return true;
  });
  const [scheduleFrequency, setScheduleFrequency] = useState<'daily' | 'weekly'>('daily');
  const [scheduleCategoryMode, setScheduleCategoryMode] = useState<'business' | 'personal' | 'both'>(() => {
    if (typeof window !== 'undefined') {
      const savedCategoryMode = localStorage.getItem('khatabol_schedule_category_mode') as 'business' | 'personal' | 'both';
      if (savedCategoryMode === 'business' || savedCategoryMode === 'personal' || savedCategoryMode === 'both') {
        return savedCategoryMode;
      }
    }
    return 'both';
  });
  const [scheduleSavedToast, setScheduleSavedToast] = useState(false);
  const [dismissed30DayAlert, setDismissed30DayAlert] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('khatabol_sidebar_collapsed') === 'true';
    }
    return false;
  });
  const [nowMs] = useState<number>(() => Date.now());
  const [activeNotificationBanner, setActiveNotificationBanner] = useState<{
    time: string;
    mode: 'business' | 'personal' | 'both';
    message: string;
    lena: number;
    customerDena: number;
    supplierDena: number;
    net: number;
    personalTotal?: number;
    personalBreakdown?: {
      emi: number;
      buying: number;
      home: number;
      rental: number;
    };
  } | null>(null);

  // Audio Financial Summary Playback State
  type AuditCommandType = 'all' | 'persons' | 'transactions' | 'items' | 'active_filter';
  const [isSpeakingSummary, setIsSpeakingSummary] = useState(false);
  const [activeAuditCommand, setActiveAuditCommand] = useState<AuditCommandType>('all');
  const [summarySpeechText, setSummarySpeechText] = useState('');

  const handleConfirmDeleteAccount = async () => {
    if (deleteConfirmInput.trim() !== 'DELETE') {
      setDeleteError(
        language === 'te'
          ? "దయచేసి నిర్ధారించడానికి సరిగ్గా 'DELETE' అని టైప్ చేయండి."
          : language === 'hi'
          ? "कृपया पुष्टि के लिए ठीक 'DELETE' टाइप करें।"
          : "Please type 'DELETE' exactly to confirm."
      );
      return;
    }

    try {
      setDeleteLoading(true);
      setDeleteError('');
      await deleteAccount('DELETE');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Deletion failed';
      setDeleteError(msg);
      setDeleteLoading(false);
    }
  };

  // Handle screen resize
  useEffect(() => {
    const handleResize = () => {
      setIsDesktop(window.innerWidth >= 1024);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Keyboard shortcut: Press 'V' to open Voice Studio, 'Escape' to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key === 'v' || e.key === 'V') {
        e.preventDefault();
        setShowVoicePage((prev) => !prev);
      } else if (e.key === 'Escape') {
        setShowVoicePage(false);
        setSelectedUpiEntry(null);
        stopSpeaking();
        setIsSpeakingSummary(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleLanguageChange = (newLang: SupportedLanguage) => {
    setLanguage(newLang);
    if (typeof window !== 'undefined') {
      localStorage.setItem('khatabol_lang', newLang);
    }
  };

  const handleUsageModeChange = (mode: UsageMode) => {
    setUsageMode(mode);
    setCategoryFilter('all');
    if (typeof window !== 'undefined') {
      localStorage.setItem('khatabol_usage_mode', mode);
    }
  };

  const handleCompleteWalkthrough = (data: OnboardingData) => {
    setStoreName(data.storeName);
    setLanguage(data.language);
    setUsageMode(data.usageMode);
    setMerchantPhone(data.ownerPhone);
    setMerchantUpiId(data.upiId);
    setShowWalkthrough(false);

    if (typeof window !== 'undefined') {
      localStorage.setItem('khatabol_store_name', data.storeName);
      localStorage.setItem('khatabol_lang', data.language);
      localStorage.setItem('khatabol_usage_mode', data.usageMode);
      localStorage.setItem('khatabol_merchant_phone', data.ownerPhone);
      localStorage.setItem('khatabol_merchant_upi', data.upiId);
      localStorage.setItem('khatabol_onboarding_completed', 'true');
    }
  };

  useEffect(() => {
    if (!user) return;
    const unsub = subscribeEntries(user.uid, setEntries);
    return () => unsub();
  }, [user]);

  const langConfig = LANGUAGES[language] || LANGUAGES.hi;

  // ─── Financial Calculations ───
  // Business Nodes
  const businessEntries = useMemo(() => {
    return entries.filter((e) => (e.usageMode || 'business') === 'business');
  }, [entries]);

  const personalEntries = useMemo(() => {
    return entries.filter((e) => e.usageMode === 'personal');
  }, [entries]);

  // Business Category Totals
  const moneyGivenToCustomers = useMemo(() => {
    return businessEntries
      .filter((e) => (e.kind === 'credit_given' || e.category === 'customer_credit') && e.category !== 'customer_payable')
      .reduce((sum, e) => sum + (e.amount - e.paidAmount), 0);
  }, [businessEntries]);

  const customerPayable = useMemo(() => {
    return businessEntries
      .filter((e) => e.category === 'customer_payable')
      .reduce((sum, e) => sum + (e.amount - e.paidAmount), 0);
  }, [businessEntries]);

  const borrowedMaterials = useMemo(() => {
    return businessEntries
      .filter((e) => (e.kind === 'borrowed' || e.category === 'borrowed_materials') && e.category !== 'customer_payable')
      .reduce((sum, e) => sum + (e.amount - e.paidAmount), 0);
  }, [businessEntries]);

  const boughtMaterials = useMemo(() => {
    return businessEntries
      .filter((e) => e.category === 'bought_materials')
      .reduce((sum, e) => sum + e.amount, 0);
  }, [businessEntries]);

  const loanMoney = useMemo(() => {
    return businessEntries
      .filter((e) => e.category === 'loan_money')
      .reduce((sum, e) => sum + e.amount, 0);
  }, [businessEntries]);

  // Personal Category Totals
  const loanEmis = useMemo(() => {
    return personalEntries
      .filter((e) => e.category === 'loan_emi')
      .reduce((sum, e) => sum + e.amount, 0);
  }, [personalEntries]);

  const buyingPurchases = useMemo(() => {
    return personalEntries
      .filter((e) => e.category === 'buying')
      .reduce((sum, e) => sum + e.amount, 0);
  }, [personalEntries]);

  const homeUsages = useMemo(() => {
    return personalEntries
      .filter((e) => e.category === 'home_usage' || !e.category)
      .reduce((sum, e) => sum + e.amount, 0);
  }, [personalEntries]);

  const rentalPurposes = useMemo(() => {
    return personalEntries
      .filter((e) => e.category === 'rental')
      .reduce((sum, e) => sum + e.amount, 0);
  }, [personalEntries]);

  // General Balances
  const totalPersonalSpent = loanEmis + buyingPurchases + homeUsages + rentalPurposes;
  const totalBusinessVolume = moneyGivenToCustomers + customerPayable + borrowedMaterials + boughtMaterials + loanMoney;
  const totalCredited = moneyGivenToCustomers;
  const totalDebited = customerPayable + borrowedMaterials + boughtMaterials + loanMoney + totalPersonalSpent;
  const netPosition = totalCredited - totalDebited;

  // ─── Digital Notetaker Analytics Calculations ───
  // 1. Persons given credit count
  const personsGivenCreditCount = useMemo(() => {
    const parties = new Set(
      businessEntries
        .filter((e) => (e.kind === 'credit_given' || e.category === 'customer_credit') && (e.amount - e.paidAmount) > 0)
        .map((e) => (e.partyName || '').toLowerCase().trim())
        .filter(Boolean)
    );
    return parties.size;
  }, [businessEntries]);

  // 2. Items sold and tracked metrics
  const itemsSoldStats = useMemo(() => {
    const map: Record<string, { count: number; totalAmount: number }> = {};
    let totalItemsCount = 0;
    businessEntries.forEach((e) => {
      if (e.item && e.item.trim()) {
        const itm = e.item.trim().toLowerCase();
        if (!map[itm]) map[itm] = { count: 0, totalAmount: 0 };
        map[itm].count += 1;
        map[itm].totalAmount += e.amount;
        totalItemsCount += 1;
      }
    });
    const topItems = Object.entries(map)
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 3)
      .map(([name, data]) => `${name} (${data.count})`);
    return {
      map,
      totalCount: totalItemsCount,
      uniqueItemTypes: Object.keys(map).length,
      topItemsSummary: topItems.join(', '),
    };
  }, [businessEntries]);

  // Category percentage helpers for In-Process progress bars
  const getBusinessCategoryPct = (amt: number) => {
    if (!totalBusinessVolume || amt <= 0) return 0;
    return Math.min(100, Math.round((amt / totalBusinessVolume) * 100));
  };

  const getPersonalCategoryPct = (amt: number) => {
    if (!totalPersonalSpent || amt <= 0) return 0;
    return Math.min(100, Math.round((amt / totalPersonalSpent) * 100));
  };

  // Active Filtered Feed
  const currentEntries = usageMode === 'personal' ? personalEntries : businessEntries;

  // 30+ Days Overdue Due Detection (any unsettled credit_given or borrowed entry >= 30 days old)
  const overdue30DaysEntries = useMemo(() => {
    const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
    return entries.filter((e) => {
      if (e.status === 'settled') return false;
      const remaining = (e.amount || 0) - (e.paidAmount || 0);
      if (remaining <= 0) return false;
      if (e.kind !== 'credit_given' && e.kind !== 'borrowed') return false;
      const dateStr = e.entryDate || e.createdAt;
      if (!dateStr) return false;
      const entryMs = new Date(dateStr).getTime();
      if (Number.isNaN(entryMs)) return false;
      return nowMs - entryMs >= thirtyDaysMs;
    });
  }, [entries, nowMs]);

  const overdue30DaysTotal = useMemo(() => {
    return overdue30DaysEntries.reduce((sum, e) => sum + ((e.amount || 0) - (e.paidAmount || 0)), 0);
  }, [overdue30DaysEntries]);

  const filteredEntries = useMemo(() => {
    return currentEntries.filter((e) => {
      const matchesCategory =
        categoryFilter === 'all' ||
        e.category === categoryFilter ||
        (categoryFilter === 'customer_credit' && (e.kind === 'credit_given' || e.category === 'customer_credit') && e.category !== 'customer_payable') ||
        (categoryFilter === 'customer_payable' && e.category === 'customer_payable') ||
        (categoryFilter === 'borrowed_materials' && (e.kind === 'borrowed' || e.category === 'borrowed_materials') && e.category !== 'customer_payable');

      const matchesSearch =
        !searchQuery.trim() ||
        (e.partyName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (e.item || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (e.category || '').toLowerCase().includes(searchQuery.toLowerCase());

      return matchesCategory && matchesSearch;
    });
  }, [currentEntries, categoryFilter, searchQuery]);

  // Category label localization helper
  const getLocalizedCategoryLabel = (cat: string, lang: SupportedLanguage) => {
    const map: Record<string, Partial<Record<SupportedLanguage, string>>> = {
      all: { te: 'అన్ని కేటగిరీలు', en: 'All Categories', hi: 'Sabhi Categories' },
      customer_credit: { te: 'కస్టమర్ అప్పు (లేనా)', en: 'Customer Credit (Lena)', hi: 'Grahak Udhaar (Lena)' },
      customer_payable: { te: 'కస్టమర్ కి ఇవ్వవలసినది (దేనా)', en: 'Customer Payable (Dena)', hi: 'Customer ko Dena' },
      borrowed_materials: { te: 'సప్లయర్ బాకీ (దేనా)', en: 'Supplier Payable (Dena)', hi: 'Supplier Dena' },
      bought_materials: { te: 'నగదు కొనుగోళ్లు', en: 'Cash Stock Purchases', hi: 'Cash Stock Kharid' },
      loan_money: { te: 'వ్యాపార రుణం', en: 'Business Loan', hi: 'Vyapar Loan' },
      loan_emi: { te: 'రుణ వాయిదాలు', en: 'Loan EMIs', hi: 'Loan EMIs' },
      buying: { te: 'షాపింగ్ ఖర్చులు', en: 'Shopping Expenses', hi: 'Kharidari' },
      home_usage: { te: 'ఇంటి ఖర్చులు', en: 'Home Expenses', hi: 'Ghar Kharch' },
      rental: { te: 'అద్దె ఖర్చులు', en: 'Rental Expenses', hi: 'Kiraya' },
    };
    return map[cat]?.[lang] || map[cat]?.en || cat.replace('_', ' ');
  };

  // ─── Command-Driven Verbal Financial Summary (Speaks by Command Rule) ───
  const handleSpeakFinancialAudit = async (command: AuditCommandType = 'all') => {
    if (isSpeakingSummary && activeAuditCommand === command) {
      stopSpeaking();
      setIsSpeakingSummary(false);
      return;
    }

    stopSpeaking();
    setIsSpeakingSummary(true);
    setActiveAuditCommand(command);

    let speechText = '';
    if (command === 'persons') {
      if (language === 'te') {
        speechText = `నోట్ టేకర్ లెక్క: ప్రస్తుతం ${personsGivenCreditCount} మంది కస్టమర్లకు మొత్తం ${formatINR(moneyGivenToCustomers)} అప్పు బాకీ ఉంది.`;
      } else if (language === 'en') {
        speechText = `Notetaker audit: Currently ${personsGivenCreditCount} customers have been given credit, totaling ${formatINR(moneyGivenToCustomers)}.`;
      } else {
        speechText = `Notetaker hisaab: Filhaal ${personsGivenCreditCount} grahako ko kul ${formatINR(moneyGivenToCustomers)} udhaar diya gaya hai.`;
      }
    } else if (command === 'transactions') {
      if (language === 'te') {
        speechText = `నోట్ టేకర్ చరిత్ర: మొత్తం ${currentEntries.length} లావాదేవీలు లెడ్జర్‌లో నమోదయ్యాయి.`;
      } else if (language === 'en') {
        speechText = `Notetaker history: A total of ${currentEntries.length} transactions are recorded in the ledger.`;
      } else {
        speechText = `Notetaker record: Kul ${currentEntries.length} transactions ledger me darj hain.`;
      }
    } else if (command === 'items') {
      const itemsDetail = itemsSoldStats.topItemsSummary ? ` ముఖ్యమైనవి: ${itemsSoldStats.topItemsSummary}` : '';
      if (language === 'te') {
        speechText = `నోట్ టేకర్ సరుకుల వివరాలు: మొత్తం ${itemsSoldStats.totalCount} సరుకులు లావాదేవీలలో నమోదు చేయబడ్డాయి.${itemsDetail}`;
      } else if (language === 'en') {
        speechText = `Notetaker sales audit: A total of ${itemsSoldStats.totalCount} items were sold and recorded.${itemsSoldStats.topItemsSummary ? ` Key items: ${itemsSoldStats.topItemsSummary}.` : ''}`;
      } else {
        speechText = `Notetaker bikri audit: Kul ${itemsSoldStats.totalCount} items bikri ya hisaab me note kiye gaye hain.${itemsSoldStats.topItemsSummary ? ` Mukhya items: ${itemsSoldStats.topItemsSummary}.` : ''}`;
      }
    } else if (command === 'active_filter') {
      const filterCategoryTotal = filteredEntries.reduce((sum, e) => sum + e.amount, 0);
      const catLabel =
        categoryFilter === 'all'
          ? (usageMode === 'business'
              ? (language === 'te' ? 'అన్ని వ్యాపార లావాదేవీలు' : language === 'en' ? 'All Business Categories' : 'Sabhi Business Categories')
              : (language === 'te' ? 'అన్ని వ్యక్తిగత ఖర్చులు' : language === 'en' ? 'All Personal Categories' : 'Sabhi Personal Categories'))
          : getLocalizedCategoryLabel(categoryFilter, language);
      if (language === 'te') {
        speechText = `ఎంచుకున్న కేటగిరీ ${catLabel}: మొత్తం ${filteredEntries.length} లావాదేవీలు మరియు ${formatINR(filterCategoryTotal)} మొత్తం నమోదు చేయబడ్డాయి.`;
      } else if (language === 'en') {
        speechText = `Selected category ${catLabel}: ${filteredEntries.length} transactions totaling ${formatINR(filterCategoryTotal)}.`;
      } else {
        speechText = `Chuna gaya category ${catLabel}: ${filteredEntries.length} transactions aur kul ${formatINR(filterCategoryTotal)} ka hisaab hai.`;
      }
    } else {
      // 'all'
      if (language === 'te') {
        speechText = `మీ మొత్తం ఆర్థిక వివరాలు: ${personsGivenCreditCount} మంది కస్టమర్లకు ఇచ్చిన అప్పు ${moneyGivenToCustomers} రూపాయలు. కస్టమర్లకు ఇవ్వవలసినది ${customerPayable} రూపాయలు. ${itemsSoldStats.totalCount} సరుకులు లావాదేవీలలో నమోదయ్యాయి. సప్లయర్ సరుకుల అప్పు ${borrowedMaterials} రూపాయలు. కొన్న సరుకులు ${boughtMaterials} రూపాయలు. వ్యక్తిగత ఖర్చులు ${totalPersonalSpent} రూపాయలు. మొత్తం రావలసిన క్రెడిట్ ${totalCredited} రూపాయలు, చెల్లించవలసిన డెబిట్ ${totalDebited} రూపాయలు. మీ నికర బ్యాలెన్స్ ${Math.abs(netPosition)} రూపాయలు ${netPosition >= 0 ? 'లాభంలో ఉంది' : 'చెల్లించాల్సి ఉంది'}.`;
      } else if (language === 'en') {
        speechText = `Here is your complete financial summary. ${personsGivenCreditCount} persons given credit of ${formatINR(moneyGivenToCustomers)}. Customer payable is ${formatINR(customerPayable)}. Supplier payable is ${formatINR(borrowedMaterials)}. ${itemsSoldStats.totalCount} items sold across ${currentEntries.length} transactions. Total credited is ${formatINR(totalCredited)}, total debited is ${formatINR(totalDebited)}, with a net ledger balance of ${formatINR(netPosition)}.`;
      } else {
        speechText = `Aapka kul hisaab-kitaab: ${personsGivenCreditCount} grahako ko diya udhaar ${moneyGivenToCustomers} rupaye. Customer ko dena hai ${customerPayable} rupaye. Supplier ko dena hai ${borrowedMaterials} rupaye. ${itemsSoldStats.totalCount} items bikri note hue. Khareeda gaya maal ${boughtMaterials} rupaye. Personal kharch ${totalPersonalSpent} rupaye. Kul credit ${totalCredited} rupaye, debit ${totalDebited} rupaye. Net hisaab ${Math.abs(netPosition)} rupaye ${netPosition >= 0 ? 'munaafe mein hai' : 'dena baaki hai'}.`;
      }
    }

    setSummarySpeechText(speechText);
    await speakText(speechText, language);
    setIsSpeakingSummary(false);
  };

  // Notification Audio Chime generator using Web Audio API
  const playNotificationChime = () => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5 note
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.12); // A5 note
      gain.gain.setValueAtTime(0.25, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.6);
    } catch {}
  };

  // Mobile-first native & PWA notification trigger helper
  const triggerAppNotification = async (title: string, body: string) => {
    if (typeof window === 'undefined') return;

    // Mobile vibration pattern [vibrate 200ms, pause 100ms, vibrate 200ms]
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate([200, 100, 200]);
      } catch {}
    }

    if ('Notification' in window) {
      if (Notification.permission !== 'granted' && Notification.permission !== 'denied') {
        try {
          await Notification.requestPermission();
        } catch {}
      }

      if (Notification.permission === 'granted') {
        // Mobile PWA standard: trigger via active service worker registration
        if ('serviceWorker' in navigator) {
          try {
            const reg = await navigator.serviceWorker.ready;
            if (reg && reg.showNotification) {
              await reg.showNotification(title, {
                body,
                icon: '/icon-192.png',
                badge: '/icon-72.png',
                tag: 'ledger-daily-reminder',
                vibrate: [200, 100, 200],
              } as NotificationOptions);
              return;
            }
          } catch (swErr) {
            console.warn('ServiceWorker notification trigger warning:', swErr);
          }
        }

        // Fallback for desktop browsers
        try {
          new Notification(title, {
            body,
            icon: '/icon-192.png',
          });
        } catch (notifErr) {
          console.warn('Direct notification constructor warning:', notifErr);
        }
      }
    }
  };

  // Test Notification & Alarm Now
  const handleTestScheduleNotification = async () => {
    playNotificationChime();

    let notifTitle = 'Khatabol Ledger Reminder';
    let notifBody = '';
    let testSpeech = '';

    if (scheduleCategoryMode === 'business') {
      notifTitle = 'Khatabol Business Khata Reminder';
      notifBody = `Scheduled at ${scheduleTime}. Lena: ${formatINR(moneyGivenToCustomers)} | Customer Dena: ${formatINR(customerPayable)} | Supplier Dena: ${formatINR(borrowedMaterials)} | Net: ${formatINR(netPosition)}.`;
      testSpeech =
        language === 'te'
          ? `ఖాతాబోల్ వ్యాపార రిమైండర్! కస్టమర్ల నుండి రావలసిన లేనా ${moneyGivenToCustomers} రూపాయలు, కస్టమర్లకు ఇవ్వవలసిన దేనా ${customerPayable} రూపాయలు, సప్లయర్లకు ఇవ్వవలసినది ${borrowedMaterials} రూపాయలు, నికర వ్యాపార బ్యాలెన్స్ ${netPosition} రూపాయలు.`
          : language === 'en'
          ? `Khatabol Business reminder! Customer credit to collect is ₹${moneyGivenToCustomers}, customer payable is ₹${customerPayable}, supplier payable is ₹${borrowedMaterials}, and net position is ₹${netPosition}.`
          : `Khatabol Business reminder! Grahako se lena baaki hai ${moneyGivenToCustomers} rupaye, customer ko dena baaki hai ${customerPayable} rupaye, supplier dena hai ${borrowedMaterials} rupaye, aur net hisaab hai ${netPosition} rupaye.`;
    } else if (scheduleCategoryMode === 'personal') {
      notifTitle = 'Khatabol Personal Expenses Reminder';
      notifBody = `Personal Reminder (${scheduleTime}): Total Personal Spent: ${formatINR(totalPersonalSpent)} (Loan EMI: ${formatINR(loanEmis)}, Shopping: ${formatINR(buyingPurchases)}, Home: ${formatINR(homeUsages)}, Rent: ${formatINR(rentalPurposes)}).`;
      testSpeech =
        language === 'te'
          ? `ఖాతాబోల్ పర్సనల్ ఖర్చుల రిమైండర్! మొత్తం వ్యక్తిగత ఖర్చులు ${totalPersonalSpent} రూపాయలు. ఇందులో లోన్ ఈఎంఐ ${loanEmis} రూపాయలు, కొనుగోళ్లు ${buyingPurchases} రూపాయలు, ఇంటి ఖర్చులు ${homeUsages} రూపాయలు, మరియు అద్దె ${rentalPurposes} రూపాయలు.`
          : language === 'en'
          ? `Khatabol Personal reminder! Total personal expenses are ₹${totalPersonalSpent}. Loan EMI is ₹${loanEmis}, purchases ₹${buyingPurchases}, household ₹${homeUsages}, and rental ₹${rentalPurposes}.`
          : `Khatabol Personal hisaab reminder! Kul vyaktigat kharcha ${totalPersonalSpent} rupaye hai. Loan EMI ${loanEmis} rupaye, khareedari ${buyingPurchases} rupaye, ghar ka kharcha ${homeUsages} rupaye, aur kiraya ${rentalPurposes} rupaye.`;
    } else {
      notifTitle = 'Khatabol Daily Hisaab (Business & Personal)';
      notifBody = `Daily Hisaab: Business Collectible: ${formatINR(moneyGivenToCustomers)} | Net: ${formatINR(netPosition)} | Personal Spent: ${formatINR(totalPersonalSpent)}.`;
      testSpeech =
        language === 'te'
          ? `ఖాతాబోల్ సమగ్ర దినచర్య రిమైండర్! వ్యాపారంలో కస్టమర్ల నుండి రావలసిన లేనా ${moneyGivenToCustomers} రూపాయలు, నికర బ్యాలెన్స్ ${netPosition} రూపాయలు, మరియు మీ వ్యక్తిగత ఖర్చులు మొత్తం ${totalPersonalSpent} రూపాయలు.`
          : language === 'en'
          ? `Khatabol complete daily reminder! Business credit to collect is ₹${moneyGivenToCustomers}, net business position is ₹${netPosition}, and total personal expenses are ₹${totalPersonalSpent}.`
          : `Khatabol Business aur Personal hisaab! Business me grahako se lena baaki hai ${moneyGivenToCustomers} rupaye, net hisaab hai ${netPosition} rupaye, aur personal kharcha kul ${totalPersonalSpent} rupaye hai.`;
    }

    await triggerAppNotification(notifTitle, notifBody);

    setActiveNotificationBanner({
      time: scheduleTime,
      mode: scheduleCategoryMode,
      message: testSpeech,
      lena: moneyGivenToCustomers,
      customerDena: customerPayable,
      supplierDena: borrowedMaterials,
      net: netPosition,
      personalTotal: totalPersonalSpent,
      personalBreakdown: {
        emi: loanEmis,
        buying: buyingPurchases,
        home: homeUsages,
        rental: rentalPurposes,
      },
    });

    setScheduleSavedToast(true);
    await speakText(testSpeech, language);
    setTimeout(() => setScheduleSavedToast(false), 3500);
  };

  // Background interval checking active schedule
  const lastTriggeredMinuteRef = useRef<string>('');

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const interval = setInterval(() => {
      if (!scheduleEnabled) return;
      const now = new Date();
      const hours = String(now.getHours()).padStart(2, '0');
      const minutes = String(now.getMinutes()).padStart(2, '0');
      const currentHHMM = `${hours}:${minutes}`;

      if (currentHHMM === scheduleTime && lastTriggeredMinuteRef.current !== currentHHMM) {
        lastTriggeredMinuteRef.current = currentHHMM;
        playNotificationChime();
        let notifTitle = 'Khatabol Ledger Reminder';
        let notifBody = '';
        let reminderSpeech = '';

        if (scheduleCategoryMode === 'business') {
          notifTitle = `Khatabol Business Reminder (${scheduleTime})`;
          notifBody = `Lena: ${formatINR(moneyGivenToCustomers)} | Customer Dena: ${formatINR(customerPayable)} | Supplier Dena: ${formatINR(borrowedMaterials)} | Net: ${formatINR(netPosition)}.`;
          reminderSpeech =
            language === 'te'
              ? `నమస్కారం! మీ ఖాతాబోల్ వ్యాపార సమయం ${scheduleTime} అయ్యింది. కస్టమర్ల నుండి రావలసిన లేనా ${moneyGivenToCustomers} రూపాయలు, కస్టమర్లకు ఇవ్వవలసినది ${customerPayable} రూపాయలు, సప్లయర్లకు ఇవ్వవలసింది ${borrowedMaterials} రూపాయలు, నికర బ్యాలెన్స్ ${netPosition} రూపాయలు.`
              : language === 'en'
              ? `Khatabol business reminder! It is ${scheduleTime}. Total customer credit to collect is ₹${moneyGivenToCustomers}, customer payable is ₹${customerPayable}, supplier payable is ₹${borrowedMaterials}, and net position is ₹${netPosition}.`
              : `Namaste! Khatabol business hisaab ka samay ${scheduleTime} ho gaya hai. Grahako se lena baaki hai ${moneyGivenToCustomers} rupaye, customer ko dena baaki hai ${customerPayable} rupaye, supplier ko dena baaki hai ${borrowedMaterials} rupaye, aur kul net hisaab hai ${netPosition} rupaye.`;
        } else if (scheduleCategoryMode === 'personal') {
          notifTitle = `Khatabol Personal Reminder (${scheduleTime})`;
          notifBody = `Total Personal Spent: ${formatINR(totalPersonalSpent)} | EMI: ${formatINR(loanEmis)} | Purchases: ${formatINR(buyingPurchases)} | Home: ${formatINR(homeUsages)} | Rent: ${formatINR(rentalPurposes)}.`;
          reminderSpeech =
            language === 'te'
              ? `నమస్కారం! సమయం ${scheduleTime} అయ్యింది. మీ వ్యక్తిగత ఖర్చులు మొత్తం ${totalPersonalSpent} రూపాయలు. ఇందులో ఈఎంఐ ${loanEmis} రూపాయలు, మరియు గృహ ఖర్చులు ${homeUsages} రూపాయలు.`
              : language === 'en'
              ? `Khatabol personal reminder! It is ${scheduleTime}. Total personal spending is ₹${totalPersonalSpent}, with loan EMIs ₹${loanEmis} and household ₹${homeUsages}.`
              : `Namaste! Khatabol personal hisaab samay ${scheduleTime} ho gaya hai. Kul vyaktigat kharcha ${totalPersonalSpent} rupaye hai.`;
        } else {
          notifTitle = `Khatabol Daily Hisaab (${scheduleTime})`;
          notifBody = `Business Collectible: ${formatINR(moneyGivenToCustomers)} | Net: ${formatINR(netPosition)} | Personal Spent: ${formatINR(totalPersonalSpent)}.`;
          reminderSpeech =
            language === 'te'
              ? `నమస్కారం! సమయం ${scheduleTime} అయ్యింది. వ్యాపార లేనా ${moneyGivenToCustomers} రూపాయలు, నికర బ్యాలెన్స్ ${netPosition} రూపాయలు, మరియు వ్యక్తిగత ఖర్చులు ${totalPersonalSpent} రూపాయలు.`
              : language === 'en'
              ? `Khatabol daily hisaab reminder! It is ${scheduleTime}. Business collectible is ₹${moneyGivenToCustomers}, net position is ₹${netPosition}, and personal expenses are ₹${totalPersonalSpent}.`
              : `Namaste! Khatabol hisaab samay ${scheduleTime} ho gaya hai. Business lena baaki ${moneyGivenToCustomers} rupaye, net hisaab ${netPosition} rupaye, aur personal kharcha ${totalPersonalSpent} rupaye hai.`;
        }

        triggerAppNotification(notifTitle, notifBody);

        setActiveNotificationBanner({
          time: scheduleTime,
          mode: scheduleCategoryMode,
          message: reminderSpeech,
          lena: moneyGivenToCustomers,
          customerDena: customerPayable,
          supplierDena: borrowedMaterials,
          net: netPosition,
          personalTotal: totalPersonalSpent,
          personalBreakdown: {
            emi: loanEmis,
            buying: buyingPurchases,
            home: homeUsages,
            rental: rentalPurposes,
          },
        });

        speakText(reminderSpeech, language);
      }
    }, 15000);

    return () => clearInterval(interval);
  }, [
    scheduleEnabled,
    scheduleTime,
    scheduleCategoryMode,
    language,
    moneyGivenToCustomers,
    customerPayable,
    borrowedMaterials,
    netPosition,
    totalPersonalSpent,
    loanEmis,
    buyingPurchases,
    homeUsages,
    rentalPurposes,
  ]);

  // Trigger 30-day overdue notification once per day when 30+ day pending dues exist
  useEffect(() => {
    if (typeof window === 'undefined' || overdue30DaysEntries.length === 0) return;
    const todayKey = new Date().toISOString().split('T')[0];
    const lastNotifDate = localStorage.getItem('khatabol_30d_due_notif_date');
    if (lastNotifDate === todayKey) return;

    localStorage.setItem('khatabol_30d_due_notif_date', todayKey);
    const count = overdue30DaysEntries.length;
    const title =
      language === 'te'
        ? `30+ రోజుల బాకీ హెచ్చరిక (${count})`
        : language === 'hi'
        ? `30+ दिन से बकाया अलर्ट (${count})`
        : `30+ Days Due Alert (${count})`;
    const body =
      language === 'te'
        ? `${count} ఖాతాలలో మొత్తం ${formatINR(overdue30DaysTotal)} బాకీ 30 రోజులకు పైగా పెండింగ్‌లో ఉంది.`
        : language === 'hi'
        ? `${count} खातों में कुल ${formatINR(overdue30DaysTotal)} पिछले 30+ दिनों से बकाया है।`
        : `${count} pending ${count === 1 ? 'due' : 'dues'} totaling ${formatINR(overdue30DaysTotal)} are overdue by 30+ days.`;

    playNotificationChime();
    triggerAppNotification(title, body);
  }, [overdue30DaysEntries, overdue30DaysTotal, language]);

  // Save Schedule settings
  const handleSaveSchedule = async () => {
    localStorage.setItem('khatabol_schedule_time', scheduleTime);
    localStorage.setItem('khatabol_schedule_enabled', String(scheduleEnabled));
    localStorage.setItem('khatabol_schedule_category_mode', scheduleCategoryMode);
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
      try {
        await Notification.requestPermission();
      } catch {}
    }
    setScheduleSavedToast(true);
    setTimeout(() => setScheduleSavedToast(false), 3000);
  };

  const toggleSidebar = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        localStorage.setItem('khatabol_sidebar_collapsed', String(next));
      }
      return next;
    });
  };

  return (
    <div className="min-h-screen text-white flex flex-col lg:flex-row w-full select-none bg-[#07080a] relative overflow-x-hidden lg:h-screen lg:overflow-hidden">
      {/* ─── DESKTOP SLIDE BAR (SIDEBAR IN FIXED POSITION WITH MINIMIZE OPTION) ─── */}
      <aside
        className={`hidden lg:flex h-screen fixed inset-y-0 left-0 top-0 flex-col justify-between glass-surface border-r border-white/15 shadow-2xl z-40 shrink-0 transition-all duration-300 ${
          sidebarCollapsed ? 'w-20 p-3 items-center' : 'w-72 p-6'
        }`}
      >
        <div className={`space-y-6 w-full ${sidebarCollapsed ? 'flex flex-col items-center' : ''}`}>
          {/* Logo, Branding & Minimize Toggle */}
          <div className={`flex items-center w-full ${sidebarCollapsed ? 'flex-col gap-3' : 'justify-between gap-2'}`}>
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl flex items-center justify-center shadow-md overflow-hidden shrink-0">
                <img
                  src="/khatabol-icon-bw-dark.svg"
                  alt="Khatabol Logo"
                  className="w-full h-full object-cover"
                />
              </div>
              {!sidebarCollapsed && (
                <div className="min-w-0">
                  <h1 className="font-num font-black text-xl text-white leading-none tracking-tight truncate">Khatabol</h1>
                  <p className="text-[11px] text-white/70 font-semibold mt-0.5 truncate">
                    {language === 'te'
                      ? 'డెస్క్‌టాప్ వాయిస్ ఓఎస్'
                      : language === 'hi'
                      ? 'डेस्कटॉप वॉइस ओएस'
                      : 'Desktop Voice OS'}
                  </p>
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={toggleSidebar}
              aria-label={sidebarCollapsed ? 'Expand Sidebar' : 'Minimize Sidebar'}
              title={sidebarCollapsed ? 'Expand Sidebar' : 'Minimize Sidebar'}
              className="w-8 h-8 rounded-xl glass-icon-fade border border-white/15 flex items-center justify-center text-white/80 hover:text-white hover:bg-white/15 transition shrink-0 cursor-pointer"
            >
              {sidebarCollapsed ? <ChevronRightRoundedIcon sx={{ fontSize: 18 }} /> : <ChevronLeftRoundedIcon sx={{ fontSize: 18 }} />}
            </button>
          </div>

          {/* Usage Mode Toggle (Personal vs Business) */}
          <div className={`space-y-2 w-full ${sidebarCollapsed ? 'flex flex-col items-center' : ''}`}>
            {!sidebarCollapsed && (
              <span className="text-[11px] font-bold text-white/60 uppercase tracking-wider block">
                {language === 'te' ? 'లెడ్జర్ వినియోగ విధానం' : language === 'hi' ? 'खाता उपयोग मोड' : 'Ledger Usage Mode'}
              </span>
            )}
            <div
              className={`p-1.5 rounded-2xl glass-pill-bw border border-white/20 gap-1.5 ${
                sidebarCollapsed ? 'flex flex-col w-12' : 'grid grid-cols-2'
              }`}
            >
              <button
                onClick={() => handleUsageModeChange('business')}
                title={language === 'te' ? 'వ్యాపారం' : language === 'hi' ? 'व्यापार' : 'Business'}
                className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  usageMode === 'business'
                    ? 'bg-white text-black font-extrabold shadow-md'
                    : 'text-white/80 hover:text-white hover:bg-white/10'
                }`}
              >
                <StorefrontRoundedIcon sx={{ fontSize: 16 }} />
                {!sidebarCollapsed && <span>{language === 'te' ? 'వ్యాపారం' : language === 'hi' ? 'व्यापार' : 'Business'}</span>}
              </button>
              <button
                onClick={() => handleUsageModeChange('personal')}
                title={language === 'te' ? 'వ్యక్తిగతం' : language === 'hi' ? 'पर्सनल' : 'Personal'}
                className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  usageMode === 'personal'
                    ? 'bg-white text-black font-extrabold shadow-md'
                    : 'text-white/80 hover:text-white hover:bg-white/10'
                }`}
              >
                <PersonRoundedIcon sx={{ fontSize: 16 }} />
                {!sidebarCollapsed && <span>{language === 'te' ? 'వ్యక్తిగతం' : language === 'hi' ? 'पर्सनल' : 'Personal'}</span>}
              </button>
            </div>
          </div>

          {/* Sidebar Navigation Links */}
          <nav className="space-y-2 pt-2 w-full">
            <button
              onClick={() => setActiveTab('home')}
              title={
                usageMode === 'business'
                  ? language === 'te'
                    ? 'వ్యాపార డ్యాష్‌బోర్డ్'
                    : language === 'hi'
                    ? 'व्यापार डैशबोर्ड'
                    : 'Business Dashboard'
                  : language === 'te'
                  ? 'వ్యక్తిగత డ్యాష్‌బోర్డ్'
                  : language === 'hi'
                  ? 'पर्सनल डैशबोर्ड'
                  : 'Personal Dashboard'
              }
              className={`w-full flex items-center ${sidebarCollapsed ? 'justify-center px-2' : 'gap-3 px-4'} py-3 rounded-2xl text-xs font-extrabold transition cursor-pointer ${
                activeTab === 'home'
                  ? 'bg-white/15 text-white border border-white/25 shadow-lg'
                  : 'text-white/70 hover:bg-white/10 hover:text-white'
              }`}
            >
              <DashboardRoundedIcon sx={{ fontSize: 20 }} />
              {!sidebarCollapsed && (
                <span>
                  {usageMode === 'business'
                    ? language === 'te'
                      ? 'వ్యాపార డ్యాష్‌బోర్డ్'
                      : language === 'hi'
                      ? 'व्यापार डैशबोर्ड'
                      : 'Business Dashboard'
                    : language === 'te'
                    ? 'వ్యక్తిగత డ్యాష్‌బోర్డ్'
                    : language === 'hi'
                    ? 'पर्सनल डैशबोर्ड'
                    : 'Personal Dashboard'}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('history')}
              title={
                language === 'te'
                  ? 'నెలవారీ చరిత్ర & లెక్కలు'
                  : language === 'hi'
                  ? 'मासिक इतिहास और नोड्स'
                  : 'Monthly History & Nodes'
              }
              className={`w-full flex items-center ${sidebarCollapsed ? 'justify-center px-2' : 'gap-3 px-4'} py-3 rounded-2xl text-xs font-extrabold transition cursor-pointer ${
                activeTab === 'history'
                  ? 'bg-white/15 text-white border border-white/25 shadow-lg'
                  : 'text-white/70 hover:bg-white/10 hover:text-white'
              }`}
            >
              <HistoryRoundedIcon sx={{ fontSize: 20 }} />
              {!sidebarCollapsed && (
                <span>
                  {language === 'te'
                    ? 'నెలవారీ చరిత్ర & లెక్కలు'
                    : language === 'hi'
                    ? 'मासिक इतिहास और नोड्स'
                    : 'Monthly History & Nodes'}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('profile')}
              title={
                language === 'te'
                  ? 'ప్రొఫైల్ & వాయిస్ షెడ్యూల్'
                  : language === 'hi'
                  ? 'प्रोफ़ाइल और वॉइस शेड्यूल'
                  : 'Profile & Voice Schedule'
              }
              className={`w-full flex items-center ${sidebarCollapsed ? 'justify-center px-2' : 'gap-3 px-4'} py-3 rounded-2xl text-xs font-extrabold transition cursor-pointer ${
                activeTab === 'profile'
                  ? 'bg-white/15 text-white border border-white/25 shadow-lg'
                  : 'text-white/70 hover:bg-white/10 hover:text-white'
              }`}
            >
              {user?.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'Google Account'}
                  className="w-5 h-5 rounded-full object-cover shrink-0 ring-1 ring-white/40"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <PersonRoundedIcon sx={{ fontSize: 20 }} />
              )}
              {!sidebarCollapsed && (
                <span>
                  {language === 'te'
                    ? 'ప్రొఫైల్ & వాయిస్ షెడ్యూల్'
                    : language === 'hi'
                    ? 'प्रोफ़ाइल और वॉइस शेड्यूल'
                    : 'Profile & Voice Schedule'}
                </span>
              )}
            </button>
          </nav>

          {/* Verbal Financial Audit Quick Action Button */}
          {sidebarCollapsed ? (
            <button
              onClick={() => handleSpeakFinancialAudit('all')}
              title={isSpeakingSummary ? 'Stop Speaking' : 'Voice Financial Audit'}
              className={`w-12 h-12 rounded-2xl flex items-center justify-center transition cursor-pointer ${
                isSpeakingSummary
                  ? 'bg-rose-500 text-white animate-pulse'
                  : 'bg-white text-black hover:bg-white/90 shadow-md'
              }`}
            >
              {isSpeakingSummary ? <StopRoundedIcon sx={{ fontSize: 20 }} /> : <VolumeUpRoundedIcon sx={{ fontSize: 20 }} />}
            </button>
          ) : (
            <div className="p-4 rounded-3xl glass-surface border border-white/20 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-bold text-white">
                <span>
                  {language === 'te'
                    ? 'వాయిస్ ఆర్థిక ఆడిట్'
                    : language === 'hi'
                    ? 'वॉइस वित्तीय ऑडिट'
                    : 'Voice Financial Audit'}
                </span>
                <RecordVoiceOverRoundedIcon sx={{ fontSize: 18 }} className="text-emerald-400" />
              </div>
              <p className="text-[11px] text-white/70 leading-relaxed font-medium">
                {language === 'te'
                  ? 'మీ మొత్తం నగదు మరియు అప్పుల వివరాలు స్వయంగా వినండి.'
                  : language === 'hi'
                  ? 'अपने पूरे पैसे और उधारी का विवरण आवाज़ में सुनें।'
                  : 'Listen to your complete money breakdown spoken aloud.'}
              </p>
              <button
                onClick={() => handleSpeakFinancialAudit('all')}
                className={`w-full py-2.5 rounded-xl font-extrabold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  isSpeakingSummary
                    ? 'bg-rose-500 text-white animate-pulse'
                    : 'bg-white text-black hover:bg-white/90 shadow-md'
                }`}
              >
                {isSpeakingSummary ? <StopRoundedIcon sx={{ fontSize: 16 }} /> : <VolumeUpRoundedIcon sx={{ fontSize: 16 }} />}
                <span>
                  {isSpeakingSummary
                    ? language === 'te'
                      ? 'మాట్లాడటం ఆపు'
                      : language === 'hi'
                      ? 'बोलना बंद करें'
                      : 'Stop Speaking'
                    : language === 'te'
                    ? 'సారాంశం వినండి'
                    : language === 'hi'
                    ? 'सारांश सुनें'
                    : 'Speak Summary'}
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Sidebar Footer: Language selector & Logout */}
        <div className={`pt-4 border-t border-white/15 space-y-3 w-full ${sidebarCollapsed ? 'flex flex-col items-center' : ''}`}>
          {!sidebarCollapsed ? (
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs text-white/80 font-bold">
                <TranslateRoundedIcon sx={{ fontSize: 16 }} />
                <span>{language === 'te' ? 'భాష:' : language === 'hi' ? 'भाषा:' : 'Language:'}</span>
              </div>
              <select
                value={language}
                onChange={(e) => handleLanguageChange(e.target.value as SupportedLanguage)}
                className="bg-[#121316] text-xs font-bold text-white px-2 py-1 rounded-lg border border-white/20 outline-none cursor-pointer"
              >
                <option value="te">తెలుగు</option>
                <option value="hi">हिंदी</option>
                <option value="en">English</option>
              </select>
            </div>
          ) : (
            <select
              value={language}
              onChange={(e) => handleLanguageChange(e.target.value as SupportedLanguage)}
              title="Language"
              className="w-12 bg-[#121316] text-[10px] font-bold text-white px-1 py-1.5 rounded-lg border border-white/20 outline-none cursor-pointer text-center"
            >
              <option value="te">TE</option>
              <option value="hi">HI</option>
              <option value="en">EN</option>
            </select>
          )}

          {/* Active User Badge in Sidebar */}
          {!sidebarCollapsed ? (
            <div className="flex items-center gap-2.5 p-2 rounded-xl bg-white/5 border border-white/10">
              <div className="w-8 h-8 rounded-lg glass-icon-fade flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden">
                {user?.photoURL ? (
                  <img src={user.photoURL} alt={user.displayName || 'Google Account'} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                ) : (
                  <span>{user?.displayName ? user.displayName.slice(0, 2).toUpperCase() : 'KB'}</span>
                )}
              </div>
              <div className="overflow-hidden">
                <p className="text-xs font-bold text-white truncate">{user?.displayName || 'Khatabol Vendor'}</p>
                <p className="text-[10px] text-white/60 truncate font-mono">{user?.email || user?.phoneNumber || '+91 98765 43210'}</p>
              </div>
            </div>
          ) : (
            <div
              title={user?.displayName || 'Khatabol Vendor'}
              className="w-10 h-10 rounded-xl glass-icon-fade flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden border border-white/15"
            >
              {user?.photoURL ? (
                <img src={user.photoURL} alt={user.displayName || 'Google Account'} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              ) : (
                <span>{user?.displayName ? user.displayName.slice(0, 2).toUpperCase() : 'KB'}</span>
              )}
            </div>
          )}

          <button
            onClick={signOut}
            title={language === 'te' ? 'లాగ్ అవుట్' : language === 'hi' ? 'साइन आउट' : 'Sign Out'}
            className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold glass-icon-fade hover:bg-white/20 transition text-white cursor-pointer ${
              sidebarCollapsed ? 'w-12 px-0' : ''
            }`}
          >
            <LogoutRoundedIcon sx={{ fontSize: 16 }} />
            {!sidebarCollapsed && <span>{language === 'te' ? 'లాగ్ అవుట్' : language === 'hi' ? 'साइन आउट' : 'Sign Out'}</span>}
          </button>
        </div>
      </aside>

      {/* ─── MAIN APP WORKSPACE (OFFSET FOR FIXED DESKTOP SIDEBAR) ─── */}
      <div
        className={`flex-1 flex flex-col min-h-screen lg:min-h-0 lg:h-screen lg:overflow-hidden transition-all duration-300 ${
          sidebarCollapsed ? 'lg:ml-20' : 'lg:ml-72'
        }`}
      >
        {/* Top Header (Fixed at top of workspace) */}
        <header className="sticky top-0 z-30 shrink-0 glass-surface px-4 lg:px-8 py-3.5 border-b border-white/15 shadow-md flex items-center justify-between backdrop-blur-2xl">
          <div className="flex items-center gap-3">
            {/* Mobile Title with Enhanced Prominent Icon */}
            <div className="lg:hidden flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center shadow-sm overflow-hidden shrink-0">
                <img
                  src="/khatabol-icon-bw-dark.svg"
                  alt="Khatabol Logo"
                  className="w-full h-full object-cover"
                />
              </div>
              <span className="font-num font-black text-lg text-white tracking-tight">Khatabol</span>
            </div>

            {/* Desktop Breadcrumb */}
            <div className="hidden lg:flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase px-2.5 py-1 rounded-full bg-white/10 border border-white/20 text-white">
                {usageMode === 'business' ? (
                  <>
                    <StorefrontRoundedIcon sx={{ fontSize: 14 }} className="text-white" />
                    <span>
                      {language === 'te' ? 'వ్యాపార విభాగం' : language === 'hi' ? 'व्यापार दृश्य' : 'Business View'}
                    </span>
                  </>
                ) : (
                  <>
                    <PersonRoundedIcon sx={{ fontSize: 14 }} className="text-white" />
                    <span>
                      {language === 'te' ? 'వ్యక్తిగత విభాగం' : language === 'hi' ? 'पर्सनल दृश्य' : 'Personal View'}
                    </span>
                  </>
                )}
              </span>
              <span className="text-xs text-white/50 font-bold">/</span>
              <span className="text-xs font-bold text-white/90 capitalize">
                {activeTab === 'home'
                  ? language === 'te'
                    ? 'డ్యాష్‌బోర్డ్'
                    : language === 'hi'
                    ? 'डैशबोर्ड'
                    : 'Dashboard'
                  : activeTab === 'history'
                  ? language === 'te'
                    ? 'నెలవారీ ఖర్చుల చరిత్ర'
                    : language === 'hi'
                    ? 'मासिक खर्च इतिहास'
                    : 'Monthly Spendings History'
                  : language === 'te'
                  ? 'ప్రొఫైల్ & రిమైండర్లు'
                  : language === 'hi'
                  ? 'प्रोफ़ाइल & रिमाइंडर्स'
                  : 'Profile & Reminders'}
              </span>
            </div>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2.5">
            {/* Mobile Usage Mode Toggle */}
            <div className="lg:hidden flex items-center p-1 rounded-full glass-pill-bw border border-white/20">
              <button
                onClick={() => handleUsageModeChange('business')}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                  usageMode === 'business' ? 'bg-white text-black font-extrabold' : 'text-white/70'
                }`}
              >
                {language === 'te' ? 'వ్యాపారం' : language === 'hi' ? 'व्यापार' : 'Biz'}
              </button>
              <button
                onClick={() => handleUsageModeChange('personal')}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                  usageMode === 'personal' ? 'bg-white text-black font-extrabold' : 'text-white/70'
                }`}
              >
                {language === 'te' ? 'వ్యక్తిగతం' : language === 'hi' ? 'पर्सनल' : 'Personal'}
              </button>
            </div>

            {/* Voice Studio Canvas Trigger */}
            <button
              onClick={() => setShowVoicePage(true)}
              className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white text-black font-extrabold text-xs shadow-md hover:scale-105 active:scale-95 transition"
            >
              <MicRoundedIcon sx={{ fontSize: 16 }} />
              <span className="hidden sm:inline">
                {language === 'te' ? 'వాయిస్ స్టూడియో' : language === 'hi' ? 'वॉइस स्टूडियो' : 'Voice Studio'}
              </span>
              <kbd className="hidden lg:inline-block text-[10px] bg-black/15 text-black px-1.5 py-0.5 rounded font-mono font-bold">
                V
              </kbd>
            </button>

            {/* Mobile Language Selector */}
            <div className="lg:hidden relative flex items-center glass-pill-bw px-2 py-1 rounded-full border border-white/20">
              <select
                value={language}
                onChange={(e) => handleLanguageChange(e.target.value as SupportedLanguage)}
                className="bg-transparent text-xs font-bold text-white outline-none"
              >
                <option value="te" className="bg-[#121316]">TE</option>
                <option value="hi" className="bg-[#121316]">HI</option>
                <option value="en" className="bg-[#121316]">EN</option>
              </select>
            </div>

            {/* Quick Profile Avatar (Google Account) */}
            <button
              onClick={() => setActiveTab('profile')}
              aria-label="Google Account Profile"
              title={user?.displayName || user?.email || 'Profile'}
              className={`w-9 h-9 rounded-full overflow-hidden border transition active:scale-95 flex items-center justify-center shrink-0 ${
                activeTab === 'profile'
                  ? 'border-white ring-2 ring-white/60 shadow-lg scale-105'
                  : 'border-white/30 hover:border-white/60'
              }`}
            >
              {user?.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'Google Account'}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <span className="text-xs font-black text-white">
                  {user?.displayName ? user.displayName.slice(0, 1).toUpperCase() : 'KB'}
                </span>
              )}
            </button>
          </div>
        </header>

        {/* Live Audio Speech Subtitle Banner (when verbal financial audit is playing) */}
        {isSpeakingSummary && (
          <div className="w-full bg-white text-black px-6 py-3 shadow-2xl flex items-center justify-between animate-in slide-in-from-top-2 z-20">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1 h-5">
                <span className="w-1 h-4 bg-black animate-bounce" />
                <span className="w-1 h-6 bg-black animate-bounce delay-100" />
                <span className="w-1 h-3 bg-black animate-bounce delay-200" />
              </div>
              <p className="text-xs sm:text-sm font-bold truncate max-w-2xl">
                {summarySpeechText}
              </p>
            </div>
            <button
              onClick={() => {
                stopSpeaking();
                setIsSpeakingSummary(false);
              }}
              className="px-3 py-1 rounded-full bg-black text-white text-xs font-extrabold shrink-0 ml-3"
            >
              Stop
            </button>
          </div>
        )}

        {/* ─── IN-APP PERSISTENT VISUAL NOTIFICATION BAR (Black, White & Blue Futuristic Theme) ─── */}
        {activeNotificationBanner && (
          <div className="mx-4 lg:mx-8 mt-4 p-4 rounded-2xl bg-[#090d16]/95 border border-blue-500/30 backdrop-blur-2xl shadow-[0_12px_40px_rgba(0,0,0,0.8),0_0_20px_rgba(37,99,235,0.15)] flex flex-col md:flex-row items-start md:items-center justify-between gap-3 animate-in slide-in-from-top-4 duration-300">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-600/20 border border-blue-400/40 flex items-center justify-center shrink-0 shadow-inner">
                <NotificationImportantRoundedIcon sx={{ fontSize: 20 }} className="text-[#38bdf8] animate-pulse" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-black uppercase tracking-wider text-white flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#38bdf8] animate-ping" />
                    <span>
                      {activeNotificationBanner.mode === 'business'
                        ? language === 'te' ? 'వ్యాపార లెక్కల హెచ్చరిక' : language === 'hi' ? 'व्यापार हिसाब अलर्ट' : 'Business Hisaab Alert'
                        : activeNotificationBanner.mode === 'personal'
                        ? language === 'te' ? 'వ్యక్తిగత ఖర్చుల హెచ్చరిక' : language === 'hi' ? 'पर्सनल खर्च अलर्ट' : 'Personal Expenses Alert'
                        : language === 'te' ? 'సమగ్ర లెక్కల హెచ్చరిక' : language === 'hi' ? 'समग्र हिसाब अलर्ट' : 'Combined Hisaab Alert'}
                    </span>
                    <span className="text-blue-300 font-mono font-normal">({activeNotificationBanner.time})</span>
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2 mt-1.5">
                  {(activeNotificationBanner.mode === 'business' || activeNotificationBanner.mode === 'both') && (
                    <>
                      <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-lg bg-white/10 text-emerald-300 border border-emerald-500/30">
                        {language === 'te' ? 'వ్యాపార లేనా:' : language === 'hi' ? 'व्यापार लेना:' : 'Business Lena:'} +{formatINR(activeNotificationBanner.lena)}
                      </span>
                      <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-lg bg-white/10 text-cyan-300 border border-cyan-500/30">
                        {language === 'te' ? 'కస్టమర్ దేనా:' : language === 'hi' ? 'ग्राहक देना:' : 'Customer Dena:'} -{formatINR(activeNotificationBanner.customerDena)}
                      </span>
                      <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-lg bg-white/10 text-rose-300 border border-rose-500/30">
                        {language === 'te' ? 'సప్లయర్ దేనా:' : language === 'hi' ? 'सप्लायर देना:' : 'Supplier Dena:'} -{formatINR(activeNotificationBanner.supplierDena)}
                      </span>
                      <span
                        className={`text-xs font-mono font-bold px-2.5 py-0.5 rounded-lg border ${
                          activeNotificationBanner.net >= 0
                            ? 'bg-blue-500/20 text-white border-blue-400/40'
                            : 'bg-rose-500/20 text-rose-200 border-rose-500/30'
                        }`}
                      >
                        {language === 'te' ? 'నికర వ్యాపారం:' : language === 'hi' ? 'नेट व्यापार:' : 'Net Biz:'} {activeNotificationBanner.net >= 0 ? '+' : ''}
                        {formatINR(activeNotificationBanner.net)}
                      </span>
                    </>
                  )}

                  {(activeNotificationBanner.mode === 'personal' || activeNotificationBanner.mode === 'both') && (
                    <>
                      <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-lg bg-purple-500/20 text-purple-300 border border-purple-500/30">
                        {language === 'te' ? 'వ్యక్తిగత ఖర్చులు:' : language === 'hi' ? 'पर्सनल खर्च:' : 'Personal Spent:'} -{formatINR(activeNotificationBanner.personalTotal || 0)}
                      </span>
                      {activeNotificationBanner.personalBreakdown && (activeNotificationBanner.personalBreakdown.emi > 0) && (
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-lg bg-white/5 text-white/80 border border-white/10">
                          EMI: {formatINR(activeNotificationBanner.personalBreakdown.emi)}
                        </span>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
              <button
                type="button"
                onClick={() => speakText(activeNotificationBanner.message, language)}
                className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
              >
                <VolumeUpRoundedIcon sx={{ fontSize: 15 }} />
                <span>{language === 'te' ? 'మళ్లీ వినండి' : language === 'hi' ? 'फिर से सुनें' : 'Speak Again'}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveNotificationBanner(null)}
                className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/15 border border-white/15 text-white/70 hover:text-white font-bold text-xs flex items-center gap-1 transition cursor-pointer"
              >
                <CloseRoundedIcon sx={{ fontSize: 15 }} />
                <span>{language === 'te' ? 'తీసివేయి' : language === 'hi' ? 'हटाएं' : 'Dismiss'}</span>
              </button>
            </div>
          </div>
        )}

        {/* ─── 30+ DAYS OVERDUE DUE NOTIFICATION BANNER ─── */}
        {overdue30DaysEntries.length > 0 && !dismissed30DayAlert && (
          <div className="mx-4 lg:mx-8 mt-4 p-4 rounded-2xl bg-gradient-to-r from-amber-950/90 via-rose-950/85 to-[#120b0d]/95 border border-amber-400/40 backdrop-blur-2xl shadow-[0_12px_36px_rgba(245,158,11,0.18)] flex flex-col md:flex-row items-start md:items-center justify-between gap-3 animate-in slide-in-from-top-3 duration-300">
            <div className="flex items-start sm:items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center shrink-0">
                <WarningAmberRoundedIcon sx={{ fontSize: 22 }} className="text-amber-300 animate-pulse" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-black uppercase tracking-wider text-amber-200">
                    {language === 'te'
                      ? '30+ రోజుల పెండింగ్ బాకీ నోటిఫికేషన్'
                      : language === 'hi'
                      ? '30+ दिन बकाया रिमाइंडर'
                      : '30+ Days Overdue Due Alert'}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/30 text-[10px] font-black text-amber-200">
                    {overdue30DaysEntries.length} {overdue30DaysEntries.length === 1 ? 'Due' : 'Dues'} • {formatINR(overdue30DaysTotal)}
                  </span>
                </div>
                <p className="text-xs text-white/85 font-medium mt-1 leading-snug">
                  {language === 'te'
                    ? `${overdue30DaysEntries[0]?.partyName || 'Customer'} మరియు ఇతరుల నుండి ${formatINR(overdue30DaysTotal)} 30 రోజులకు పైగా పెండింగ్‌లో ఉంది.`
                    : language === 'hi'
                    ? `${overdue30DaysEntries[0]?.partyName || 'Customer'} व अन्य के ${formatINR(overdue30DaysTotal)} पिछले 30+ दिनों से बकाया हैं।`
                    : `${overdue30DaysEntries[0]?.partyName || 'Customer'}${overdue30DaysEntries.length > 1 ? ` & ${overdue30DaysEntries.length - 1} more` : ''} have pending dues of ${formatINR(overdue30DaysTotal)} for 30+ days.`}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0 self-end md:self-center flex-wrap">
              {overdue30DaysEntries[0] && (
                <button
                  type="button"
                  onClick={() => setSelectedUpiEntry(overdue30DaysEntries[0])}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#25D366] hover:bg-[#22c35e] text-black font-black text-xs flex items-center gap-1.5 shadow-md active:scale-95 transition cursor-pointer"
                >
                  <WhatsAppIcon sx={{ fontSize: 15 }} />
                  <span>{language === 'te' ? 'రిమైండర్ పంపండి' : language === 'hi' ? 'व्हाट्सएप भेजें' : 'Remind Now'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  const msg =
                    language === 'te'
                      ? `${overdue30DaysEntries.length} ఖాతాలలో మొత్తం ${overdue30DaysTotal} రూపాయలు 30 రోజులకు పైగా బాకీ ఉంది.`
                      : language === 'en'
                      ? `Alert: ${overdue30DaysEntries.length} dues totaling ${overdue30DaysTotal} rupees have been pending for over 30 days.`
                      : `Alart: ${overdue30DaysEntries.length} khato me kul ${overdue30DaysTotal} rupaye 30 din se zyada se baaki hain.`;
                  speakText(msg, language);
                }}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
              >
                <VolumeUpRoundedIcon sx={{ fontSize: 15 }} />
                <span>{language === 'te' ? 'వినండి' : language === 'hi' ? 'सुनें' : 'Speak'}</span>
              </button>
              <button
                type="button"
                onClick={() => setDismissed30DayAlert(true)}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/15 border border-white/15 text-white/75 hover:text-white font-bold text-xs flex items-center gap-1 transition cursor-pointer"
              >
                <CloseRoundedIcon sx={{ fontSize: 15 }} />
                <span>{language === 'te' ? 'తీసివేయి' : language === 'hi' ? 'हटाएं' : 'Dismiss'}</span>
              </button>
            </div>
          </div>
        )}

        {activeTab === 'home' && (
          <main className="flex-1 max-w-7xl w-full mx-auto px-4 lg:px-8 py-6 pb-32 lg:pb-12 space-y-6 lg:overflow-y-auto lg:h-[calc(100vh-65px)]">
            {/* ─── UNIFIED PLAIN OVERVIEW BOX (ALL 6 CORE NODES IN ONE SLEEK CONTAINER) ─── */}
            <div className="glass-surface rounded-3xl p-5 border border-white/20 space-y-4 shadow-xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/10">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl glass-icon-fade flex items-center justify-center shadow-md shrink-0">
                    {usageMode === 'business' ? (
                      <StorefrontRoundedIcon sx={{ fontSize: 22 }} className="text-white" />
                    ) : (
                      <PersonRoundedIcon sx={{ fontSize: 22 }} className="text-white" />
                    )}
                  </div>
                  <div>
                    <h2 className="text-base sm:text-lg font-num font-black text-white leading-tight">
                      {usageMode === 'business'
                        ? language === 'te'
                          ? 'వ్యాపార లెడ్జర్ సమీక్ష'
                          : language === 'hi'
                          ? 'व्यापार खाता'
                          : 'Business Ledger'
                        : language === 'te'
                        ? 'వ్యక్తిగత ఖర్చులు'
                        : language === 'hi'
                        ? 'व्यक्तिगत खर्च'
                        : 'Personal Spendings'}
                    </h2>
                    <p className="text-[11px] text-white/70 font-semibold mt-0.5 truncate">
                      {language === 'te'
                        ? 'ఆర్థిక విభాగాలు మరియు లెక్కల సారాంశం.'
                        : language === 'hi'
                        ? 'वित्तीय और उधारी का संक्षिप्त विवरण।'
                        : 'Unified financial overview.'}
                    </p>
                  </div>
                </div>

                {/* Speak Command Audio Buttons */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[10px] uppercase font-bold text-white/50 tracking-wider">
                    {language === 'te' ? 'వాయిస్:' : language === 'hi' ? 'आवाज़:' : 'Speak:'}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleSpeakFinancialAudit('all')}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition flex items-center gap-1 cursor-pointer ${
                      isSpeakingSummary && activeAuditCommand === 'all'
                        ? 'bg-rose-500 text-white border-rose-400 animate-pulse'
                        : 'bg-white/10 hover:bg-white/20 text-white border-white/20'
                    }`}
                    title="Speak full summary"
                  >
                    <VolumeUpRoundedIcon sx={{ fontSize: 13 }} />
                    <span>{language === 'te' ? 'పూర్తి ఆడిట్' : language === 'hi' ? 'पूरा ऑडिट' : 'Full Audit'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSpeakFinancialAudit('persons')}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition flex items-center gap-1 cursor-pointer ${
                      isSpeakingSummary && activeAuditCommand === 'persons'
                        ? 'bg-rose-500 text-white border-rose-400 animate-pulse'
                        : 'bg-white/10 hover:bg-white/20 text-white border-white/20'
                    }`}
                    title="Speak persons with credit"
                  >
                    <VolumeUpRoundedIcon sx={{ fontSize: 13 }} />
                    <span>{language === 'te' ? 'వ్యక్తులు' : language === 'hi' ? 'ग्राहक' : 'Persons'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSpeakFinancialAudit('transactions')}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition flex items-center gap-1 cursor-pointer ${
                      isSpeakingSummary && activeAuditCommand === 'transactions'
                        ? 'bg-rose-500 text-white border-rose-400 animate-pulse'
                        : 'bg-white/10 hover:bg-white/20 text-white border-white/20'
                    }`}
                    title="Speak total transactions"
                  >
                    <VolumeUpRoundedIcon sx={{ fontSize: 13 }} />
                    <span>{language === 'te' ? 'లావాదేవీలు' : language === 'hi' ? 'लेन-देन' : 'Transactions'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSpeakFinancialAudit('items')}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition flex items-center gap-1 cursor-pointer ${
                      isSpeakingSummary && activeAuditCommand === 'items'
                        ? 'bg-rose-500 text-white border-rose-400 animate-pulse'
                        : 'bg-white/10 hover:bg-white/20 text-white border-white/20'
                    }`}
                    title="Speak items sold"
                  >
                    <VolumeUpRoundedIcon sx={{ fontSize: 13 }} />
                    <span>{language === 'te' ? 'వస్తువులు' : language === 'hi' ? 'सामान' : 'Items Sold'}</span>
                  </button>
                </div>
              </div>

              {/* ─── Compact 6 Unified Smaller Tiles inside this Single Plain Box ─── */}
              {usageMode === 'business' ? (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2.5">
                  {/* Box 1: Money Given to Customers (Lena) */}
                  <div
                    onClick={() => setCategoryFilter(categoryFilter === 'customer_credit' ? 'all' : 'customer_credit')}
                    className={`p-3 rounded-2xl flex flex-col justify-between cursor-pointer transition border ${
                      categoryFilter === 'customer_credit'
                        ? 'border-white bg-white/20 shadow-md scale-[1.02]'
                        : 'glass-card-lena border-emerald-500/30 hover:border-emerald-400'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] font-bold text-white uppercase tracking-wider">
                      <span>{language === 'te' ? 'కస్టమర్ అప్పు (లేనా)' : language === 'hi' ? 'लेना (ग्राहक)' : 'Lena (Customer)'}</span>
                      <div className="w-7 h-7 rounded-xl glass-icon-lena flex items-center justify-center shrink-0">
                        <GroupRoundedIcon sx={{ fontSize: 15 }} className="text-white" />
                      </div>
                    </div>
                    <div className="mt-2">
                      <div className="font-num text-lg font-black text-white">
                        {formatINR(moneyGivenToCustomers)}
                      </div>
                      <p className="text-[10px] text-emerald-300 font-semibold mt-0.5 truncate">
                        {language === 'te' ? 'రావలసిన అప్పు' : language === 'hi' ? 'ग्राहक का उधार' : 'Customer credit'}
                      </p>
                    </div>
                  </div>

                  {/* Box 2: Customer ko Dena (Customer Payable) */}
                  <div
                    onClick={() => setCategoryFilter(categoryFilter === 'customer_payable' ? 'all' : 'customer_payable')}
                    className={`p-3 rounded-2xl flex flex-col justify-between cursor-pointer transition border ${
                      categoryFilter === 'customer_payable'
                        ? 'border-white bg-white/20 shadow-md scale-[1.02]'
                        : 'glass-surface border-cyan-500/30 hover:border-cyan-400'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] font-bold text-white uppercase tracking-wider">
                      <span>{language === 'te' ? 'కస్టమర్ కి ఇవ్వాలి' : language === 'hi' ? 'ग्राहक को देना' : 'Customer Dena'}</span>
                      <div className="w-7 h-7 rounded-xl bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center shrink-0">
                        <GroupRoundedIcon sx={{ fontSize: 15 }} className="text-cyan-300" />
                      </div>
                    </div>
                    <div className="mt-2">
                      <div className="font-num text-lg font-black text-white">
                        {formatINR(customerPayable)}
                      </div>
                      <p className="text-[10px] text-cyan-300 font-semibold mt-0.5 truncate">
                        {language === 'te' ? 'తిరిగి ఇవ్వాల్సినది' : language === 'hi' ? 'ग्राहक की बाकी रकम' : 'Payable to customer'}
                      </p>
                    </div>
                  </div>

                  {/* Box 3: Borrowing Materials (Supplier Dena) */}
                  <div
                    onClick={() => setCategoryFilter(categoryFilter === 'borrowed_materials' ? 'all' : 'borrowed_materials')}
                    className={`p-3 rounded-2xl flex flex-col justify-between cursor-pointer transition border ${
                      categoryFilter === 'borrowed_materials'
                        ? 'border-white bg-white/20 shadow-md scale-[1.02]'
                        : 'glass-card-dena border-rose-500/30 hover:border-rose-400'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] font-bold text-white uppercase tracking-wider">
                      <span>{language === 'te' ? 'సప్లయర్ బాకీ' : language === 'hi' ? 'सप्लायर देना' : 'Supplier Dena'}</span>
                      <div className="w-7 h-7 rounded-xl glass-icon-dena flex items-center justify-center shrink-0">
                        <Inventory2RoundedIcon sx={{ fontSize: 15 }} className="text-white" />
                      </div>
                    </div>
                    <div className="mt-2">
                      <div className="font-num text-lg font-black text-white">
                        {formatINR(borrowedMaterials)}
                      </div>
                      <p className="text-[10px] text-rose-300 font-semibold mt-0.5 truncate">
                        {language === 'te' ? 'సరుకుల అప్పు' : language === 'hi' ? 'सामान का उधार' : 'Raw materials credit'}
                      </p>
                    </div>
                  </div>

                  {/* Box 4: Bought Materials (Cash Stock) */}
                  <div
                    onClick={() => setCategoryFilter(categoryFilter === 'bought_materials' ? 'all' : 'bought_materials')}
                    className={`p-3 rounded-2xl flex flex-col justify-between cursor-pointer transition border ${
                      categoryFilter === 'bought_materials'
                        ? 'border-white bg-white/20 shadow-md scale-[1.02]'
                        : 'glass-surface border-white/20 hover:border-white/40'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] font-bold text-white uppercase tracking-wider">
                      <span>{language === 'te' ? 'నగదు స్టాక్' : language === 'hi' ? 'नकद स्टॉक' : 'Cash Stock'}</span>
                      <div className="w-7 h-7 rounded-xl glass-icon-fade flex items-center justify-center shrink-0">
                        <ShoppingCartRoundedIcon sx={{ fontSize: 15 }} className="text-white" />
                      </div>
                    </div>
                    <div className="mt-2">
                      <div className="font-num text-lg font-black text-white">
                        {formatINR(boughtMaterials)}
                      </div>
                      <p className="text-[10px] text-amber-300 font-semibold mt-0.5 truncate">
                        {language === 'te' ? 'నగదుతో కొన్నది' : language === 'hi' ? 'नकद खरीदा गया' : 'Bought in cash'}
                      </p>
                    </div>
                  </div>

                  {/* Box 5: Loan Money & Interest */}
                  <div
                    onClick={() => setCategoryFilter(categoryFilter === 'loan_money' ? 'all' : 'loan_money')}
                    className={`p-3 rounded-2xl flex flex-col justify-between cursor-pointer transition border ${
                      categoryFilter === 'loan_money'
                        ? 'border-white bg-white/20 shadow-md scale-[1.02]'
                        : 'glass-surface border-white/20 hover:border-white/40'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] font-bold text-white uppercase tracking-wider">
                      <span>{language === 'te' ? 'వ్యాపార రుణం' : language === 'hi' ? 'व्यापार लोन' : 'Loan Money'}</span>
                      <div className="w-7 h-7 rounded-xl glass-icon-fade flex items-center justify-center shrink-0">
                        <PaymentsRoundedIcon sx={{ fontSize: 15 }} className="text-white" />
                      </div>
                    </div>
                    <div className="mt-2">
                      <div className="font-num text-lg font-black text-white">
                        {formatINR(loanMoney)}
                      </div>
                      <p className="text-[10px] text-indigo-300 font-semibold mt-0.5 truncate">
                        {language === 'te' ? 'ఫైనాన్స్ అప్పు' : language === 'hi' ? 'फाइनेंस कर्ज' : 'Finance debt'}
                      </p>
                    </div>
                  </div>

                  {/* Box 6: Persons with Active Credit & Log Counts */}
                  <div
                    onClick={() => handleSpeakFinancialAudit('persons')}
                    className="p-3 rounded-2xl bg-white/5 border border-white/15 hover:border-white/30 transition cursor-pointer flex flex-col justify-between"
                  >
                    <div className="flex items-center justify-between text-[11px] font-bold text-white uppercase tracking-wider">
                      <span>{language === 'te' ? 'వ్యక్తులు (లేనా)' : language === 'hi' ? 'व्यक्ति (लेना)' : 'Persons (Lena)'}</span>
                      <div className="w-7 h-7 rounded-xl glass-icon-fade flex items-center justify-center shrink-0">
                        <PeopleAltRoundedIcon sx={{ fontSize: 15 }} className="text-white" />
                      </div>
                    </div>
                    <div className="mt-2">
                      <div className="font-num text-lg font-black text-white">
                        {personsGivenCreditCount} <span className="text-xs font-semibold text-white/70">{language === 'te' ? 'మంది' : language === 'hi' ? 'लोग' : 'Persons'}</span>
                      </div>
                      <p className="text-[10px] text-emerald-300 font-semibold mt-0.5 truncate">
                        {currentEntries.length} {language === 'te' ? 'మొత్తం లావాదేవీలు' : language === 'hi' ? 'कुल एंट्रीज' : 'Total Logs'}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                /* Personal Mode: 6 Compact Tiles inside the same Plain Box */
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2.5">
                  <div
                    onClick={() => setCategoryFilter(categoryFilter === 'loan_emi' ? 'all' : 'loan_emi')}
                    className={`p-3 rounded-2xl flex flex-col justify-between cursor-pointer transition border ${
                      categoryFilter === 'loan_emi'
                        ? 'border-white bg-white/20 shadow-md scale-[1.02]'
                        : 'glass-card-dena border-rose-500/30'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] font-bold text-white uppercase">
                      <span>Loan EMIs</span>
                      <div className="w-7 h-7 rounded-xl glass-icon-dena flex items-center justify-center">
                        <CreditScoreRoundedIcon sx={{ fontSize: 15 }} className="text-white" />
                      </div>
                    </div>
                    <div className="mt-2">
                      <div className="font-num text-lg font-black text-white">{formatINR(loanEmis)}</div>
                      <p className="text-[10px] text-rose-300 font-semibold mt-0.5 truncate">Monthly EMIs</p>
                    </div>
                  </div>

                  <div
                    onClick={() => setCategoryFilter(categoryFilter === 'buying' ? 'all' : 'buying')}
                    className={`p-3 rounded-2xl flex flex-col justify-between cursor-pointer transition border ${
                      categoryFilter === 'buying'
                        ? 'border-white bg-white/20 shadow-md scale-[1.02]'
                        : 'glass-surface border-white/20'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] font-bold text-white uppercase">
                      <span>Buying</span>
                      <div className="w-7 h-7 rounded-xl glass-icon-fade flex items-center justify-center">
                        <ShoppingBagRoundedIcon sx={{ fontSize: 15 }} className="text-white" />
                      </div>
                    </div>
                    <div className="mt-2">
                      <div className="font-num text-lg font-black text-white">{formatINR(buyingPurchases)}</div>
                      <p className="text-[10px] text-blue-300 font-semibold mt-0.5 truncate">Shopping goods</p>
                    </div>
                  </div>

                  <div
                    onClick={() => setCategoryFilter(categoryFilter === 'home_usage' ? 'all' : 'home_usage')}
                    className={`p-3 rounded-2xl flex flex-col justify-between cursor-pointer transition border ${
                      categoryFilter === 'home_usage'
                        ? 'border-white bg-white/20 shadow-md scale-[1.02]'
                        : 'glass-surface border-white/20'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] font-bold text-white uppercase">
                      <span>Home Usages</span>
                      <div className="w-7 h-7 rounded-xl glass-icon-fade flex items-center justify-center">
                        <HomeRoundedIcon sx={{ fontSize: 15 }} className="text-white" />
                      </div>
                    </div>
                    <div className="mt-2">
                      <div className="font-num text-lg font-black text-white">{formatINR(homeUsages)}</div>
                      <p className="text-[10px] text-purple-300 font-semibold mt-0.5 truncate">Domestic/ration</p>
                    </div>
                  </div>

                  <div
                    onClick={() => setCategoryFilter(categoryFilter === 'rental' ? 'all' : 'rental')}
                    className={`p-3 rounded-2xl flex flex-col justify-between cursor-pointer transition border ${
                      categoryFilter === 'rental'
                        ? 'border-white bg-white/20 shadow-md scale-[1.02]'
                        : 'glass-surface border-white/20'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] font-bold text-white uppercase">
                      <span>Rental</span>
                      <div className="w-7 h-7 rounded-xl glass-icon-dena flex items-center justify-center">
                        <ApartmentRoundedIcon sx={{ fontSize: 15 }} className="text-white" />
                      </div>
                    </div>
                    <div className="mt-2">
                      <div className="font-num text-lg font-black text-white">{formatINR(rentalPurposes)}</div>
                      <p className="text-[10px] text-amber-300 font-semibold mt-0.5 truncate">Premise rent</p>
                    </div>
                  </div>

                  <div className="p-3 rounded-2xl bg-white/5 border border-white/15 flex flex-col justify-between">
                    <div className="flex items-center justify-between text-[11px] font-bold text-white uppercase">
                      <span>Total Spent</span>
                      <div className="w-7 h-7 rounded-xl glass-icon-fade flex items-center justify-center">
                        <PaymentsRoundedIcon sx={{ fontSize: 15 }} className="text-white" />
                      </div>
                    </div>
                    <div className="mt-2">
                      <div className="font-num text-lg font-black text-white">{formatINR(totalPersonalSpent)}</div>
                      <p className="text-[10px] text-white/70 font-semibold mt-0.5 truncate">Personal outflow</p>
                    </div>
                  </div>

                  <div className="p-3 rounded-2xl bg-white/5 border border-white/15 flex flex-col justify-between">
                    <div className="flex items-center justify-between text-[11px] font-bold text-white uppercase">
                      <span>Records</span>
                      <div className="w-7 h-7 rounded-xl glass-icon-fade flex items-center justify-center">
                        <ReceiptLongRoundedIcon sx={{ fontSize: 15 }} className="text-white" />
                      </div>
                    </div>
                    <div className="mt-2">
                      <div className="font-num text-lg font-black text-white">{personalEntries.length}</div>
                      <p className="text-[10px] text-white/70 font-semibold mt-0.5 truncate">Transactions</p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* ─── Search, Category Dropdown & Transaction Feed ─── */}
            <div className="glass-surface rounded-3xl p-5 border border-white/20 space-y-4">
              {/* Category Filter Pills Bar (Dual Control: Pill Buttons + Dropdown Option) */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 no-scrollbar p-1.5 rounded-2xl bg-white/5 border border-white/10">
                {usageMode === 'business' ? (
                  [
                    { id: 'all', label: language === 'te' ? 'అన్నీ' : language === 'en' ? 'All' : 'Sabhi' },
                    { id: 'customer_credit', label: language === 'te' ? 'లేనా (అప్పు)' : language === 'en' ? 'Lena (Credit)' : 'Lena' },
                    { id: 'customer_payable', label: language === 'te' ? 'కస్టమర్ కి ఇవ్వాలి' : language === 'en' ? 'Customer Payable' : 'Customer ko Dena' },
                    { id: 'borrowed_materials', label: language === 'te' ? 'సప్లయర్ బాకీ' : language === 'en' ? 'Supplier Payable' : 'Supplier Dena' },
                    { id: 'bought_materials', label: language === 'te' ? 'నగదు స్టాక్' : language === 'en' ? 'Cash Stock' : 'Cash Stock' },
                    { id: 'loan_money', label: language === 'te' ? 'రుణం' : language === 'en' ? 'Loan & Debt' : 'Loan' },
                  ].map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategoryFilter(categoryFilter === cat.id ? 'all' : cat.id)}
                      className={`px-4 py-2 rounded-full text-xs font-black whitespace-nowrap transition cursor-pointer active:scale-95 ${
                        categoryFilter === cat.id
                          ? 'bg-white text-black shadow-md'
                          : 'text-white/70 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))
                ) : (
                  [
                    { id: 'all', label: language === 'te' ? 'అన్నీ' : language === 'en' ? 'All' : 'Sabhi' },
                    { id: 'loan_emi', label: language === 'te' ? 'రుణ వాయిదాలు' : language === 'en' ? 'Loan EMIs' : 'Loan EMIs' },
                    { id: 'buying', label: language === 'te' ? 'షాపింగ్' : language === 'en' ? 'Buying' : 'Kharidari' },
                    { id: 'home_usage', label: language === 'te' ? 'ఇంటి ఖర్చులు' : language === 'en' ? 'Home Usage' : 'Ghar Kharch' },
                    { id: 'rental', label: language === 'te' ? 'అద్దె' : language === 'en' ? 'Rent' : 'Kiraya' },
                  ].map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategoryFilter(categoryFilter === cat.id ? 'all' : cat.id)}
                      className={`px-4 py-2 rounded-full text-xs font-black whitespace-nowrap transition cursor-pointer active:scale-95 ${
                        categoryFilter === cat.id
                          ? 'bg-white text-black shadow-md'
                          : 'text-white/70 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))
                )}
              </div>

              <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
                {/* Search Bar with instant Clear button */}
                <div className="relative flex-1">
                  <SearchRoundedIcon sx={{ fontSize: 18 }} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/50" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={`Search ${usageMode === 'personal' ? 'personal spendings' : 'business ledger'}...`}
                    className="w-full bg-white/5 border border-white/15 rounded-2xl pl-9 pr-9 py-2.5 text-xs font-bold text-white placeholder-white/40 outline-none focus:border-white/40 transition"
                  />
                  {searchQuery.trim() && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white/80 cursor-pointer"
                    >
                      <CloseRoundedIcon sx={{ fontSize: 13 }} />
                    </button>
                  )}
                </div>

                {(categoryFilter !== 'all' || searchQuery.trim() !== '') && (
                  <button
                    type="button"
                    onClick={() => {
                      setCategoryFilter('all');
                      setSearchQuery('');
                    }}
                    className="px-3 py-2 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-[11px] font-bold text-white/90 shrink-0 transition cursor-pointer"
                  >
                    {language === 'te' ? 'ఫిల్టర్ క్లియర్' : language === 'hi' ? 'फ़िल्टर हटाएं' : 'Reset Filters'}
                  </button>
                )}

                {/* Category Dropdown Option */}
                <div className="flex items-center gap-2 bg-white/10 border border-white/20 rounded-2xl px-3 py-1.5 shrink-0 focus-within:border-white/50 transition">
                  <FilterListRoundedIcon sx={{ fontSize: 16 }} className="text-white/70 shrink-0" />
                  <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="bg-transparent text-xs font-bold text-white outline-none cursor-pointer pr-1"
                    aria-label="Category Selection Dropdown"
                  >
                    {usageMode === 'business' ? (
                      <>
                        <option value="all" className="bg-[#121316] text-white">
                          {language === 'te' ? 'అన్ని వ్యాపార కేటగిరీలు' : language === 'en' ? 'All Business Categories' : 'All Business Categories'}
                        </option>
                        <option value="customer_credit" className="bg-[#121316] text-white">
                          {language === 'te' ? 'కస్టమర్ అప్పు (లేనా)' : language === 'en' ? 'Money Given to Customers (Lena)' : 'Money Given to Customers (Lena)'}
                        </option>
                        <option value="customer_payable" className="bg-[#121316] text-white">
                          {language === 'te' ? 'కస్టమర్ కి ఇవ్వవలసినది (దేనా)' : language === 'en' ? 'Customer ko Dena (Customer Payable)' : 'Customer ko Dena (Customer Payable)'}
                        </option>
                        <option value="borrowed_materials" className="bg-[#121316] text-white">
                          {language === 'te' ? 'సప్లయర్ బాకీ (సరుకుల అప్పు)' : language === 'en' ? 'Borrowing Materials (Supplier Dena)' : 'Borrowing Materials (Supplier Dena)'}
                        </option>
                        <option value="bought_materials" className="bg-[#121316] text-white">
                          {language === 'te' ? 'నగదు కొనుగోళ్లు (స్టాక్)' : language === 'en' ? 'Bought Materials (Cash Stock)' : 'Bought Materials (Cash Stock)'}
                        </option>
                        <option value="loan_money" className="bg-[#121316] text-white">
                          {language === 'te' ? 'వ్యాపార రుణం మరియు వడ్డీ' : language === 'en' ? 'Loan Money & Interest' : 'Loan Money & Interest'}
                        </option>
                      </>
                    ) : (
                      <>
                        <option value="all" className="bg-[#121316] text-white">
                          {language === 'te' ? 'అన్ని వ్యక్తిగత కేటగిరీలు' : language === 'en' ? 'All Personal Categories' : 'All Personal Categories'}
                        </option>
                        <option value="loan_emi" className="bg-[#121316] text-white">
                          {language === 'te' ? 'రుణ వాయిదాలు (EMI)' : language === 'en' ? 'Loan EMIs' : 'Loan EMIs'}
                        </option>
                        <option value="buying" className="bg-[#121316] text-white">
                          {language === 'te' ? 'షాపింగ్ ఖర్చులు' : language === 'en' ? 'Buying / Shopping' : 'Buying / Shopping'}
                        </option>
                        <option value="home_usage" className="bg-[#121316] text-white">
                          {language === 'te' ? 'ఇంటి ఖర్చులు' : language === 'en' ? 'Home Usages' : 'Home Usages'}
                        </option>
                        <option value="rental" className="bg-[#121316] text-white">
                          {language === 'te' ? 'అద్దె ఖర్చులు' : language === 'en' ? 'Rental Purposes' : 'Rental Purposes'}
                        </option>
                      </>
                    )}
                  </select>
                </div>

                {/* Speak Filter Calculation Button */}
                <button
                  type="button"
                  onClick={() => handleSpeakFinancialAudit('active_filter')}
                  className={`px-3 py-1.5 rounded-2xl text-xs font-bold border transition flex items-center justify-center gap-1.5 shrink-0 cursor-pointer ${
                    isSpeakingSummary && activeAuditCommand === 'active_filter'
                      ? 'bg-rose-500 text-white border-rose-400 animate-pulse'
                      : 'bg-white/10 hover:bg-white/20 text-white border-white/20'
                  }`}
                  title="Speak calculation for selected category"
                >
                  <VolumeUpRoundedIcon sx={{ fontSize: 15 }} />
                  <span>Speak Category</span>
                </button>
              </div>

              {/* Transactions List */}
              {filteredEntries.length === 0 ? (
                <div className="p-8 sm:p-10 text-center text-white/70 space-y-3 rounded-2xl bg-white/[0.03] border border-white/10">
                  <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/15 mx-auto flex items-center justify-center">
                    <MicRoundedIcon sx={{ fontSize: 24 }} className="text-white/80" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-white">
                      {language === 'te'
                        ? 'ఈ కేటగిరీలో లావాదేవీలు లేవు'
                        : language === 'hi'
                        ? 'इस श्रेणी में कोई हिसाब नहीं मिला'
                        : 'No entries found for this category'}
                    </p>
                    <p className="text-xs text-white/60 mt-1">
                      {language === 'te'
                        ? 'వాయిస్ ద్వారా కొత్త లావాదేవీని సెకన్లలో నమోదు చేయండి.'
                        : language === 'hi'
                        ? 'माइक दबाकर बोलें और तुरंत नया हिसाब दर्ज करें।'
                        : 'Tap below and speak naturally to record a transaction in seconds.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowVoicePage(true)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white text-black font-black text-xs shadow-lg hover:bg-white/90 active:scale-95 transition cursor-pointer"
                  >
                    <MicRoundedIcon sx={{ fontSize: 16 }} />
                    <span>{language === 'te' ? 'వాయిస్‌తో నమోదు చేయండి' : language === 'hi' ? 'बोलकर दर्ज करें' : 'Record by Voice'}</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredEntries.map((entry) => {
                    const isCredit = entry.kind === 'credit_given' || entry.category === 'customer_credit';
                    const isPlus = isCredit && entry.category !== 'customer_payable';
                    const remaining = entry.amount - entry.paidAmount;
                    const entryMs = new Date(entry.entryDate || entry.createdAt).getTime();
                    const daysOld = !Number.isNaN(entryMs)
                      ? Math.floor((nowMs - entryMs) / (1000 * 60 * 60 * 24))
                      : 0;
                    const isOverdue30 = entry.status !== 'settled' && remaining > 0 && daysOld >= 30 && (entry.kind === 'credit_given' || entry.kind === 'borrowed');

                    return (
                      <div
                        key={entry.id}
                        className={`p-4 rounded-2xl glass-surface border flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:scale-[1.003] transition ${
                          isOverdue30 ? 'border-amber-400/40 bg-amber-950/10' : 'border-white/15'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-11 h-11 rounded-2xl flex items-center justify-center font-black text-sm shadow-md shrink-0 border ${
                              isPlus
                                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                                : 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                            }`}
                          >
                            {isPlus ? '+' : '-'}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              {/* Exact requested format: [Person Name] +100 or [Person Name] -100 */}
                              <span
                                className={`px-2.5 py-0.5 rounded-lg font-mono font-black text-xs border ${
                                  isPlus
                                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                                    : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                                }`}
                              >
                                {entry.partyName || entry.category || 'Customer'} {isPlus ? `+${remaining}` : `-${remaining}`}
                              </span>
                              <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-white/10 text-white/80">
                                {entry.category === 'customer_payable'
                                  ? 'Customer Dena'
                                  : entry.category?.replace('_', ' ') || entry.kind}
                              </span>
                              {isOverdue30 && (
                                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/40">
                                  {daysOld}d Overdue
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-white/70 mt-1 truncate">
                              {entry.item ? `${entry.item} • ` : ''}
                              {formatDate(entry.entryDate || entry.createdAt)}
                            </p>
                          </div>
                        </div>

                        <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-white/10">
                          <span
                            className={`font-num font-black text-base ${
                              isPlus ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {isPlus ? '+' : '-'}{formatINR(remaining)}
                          </span>
                          <div className="flex items-center gap-1.5 flex-wrap justify-end">
                            {isCredit && (
                              <>
                                <button
                                  onClick={() => setSelectedUpiEntry(entry)}
                                  className="min-h-[34px] px-3 py-1 rounded-full bg-[#25D366] text-black font-extrabold text-[11px] shadow-sm active:scale-95 transition flex items-center gap-1 cursor-pointer"
                                  title="Send UPI Link via WhatsApp"
                                >
                                  <WhatsAppIcon sx={{ fontSize: 13 }} />
                                  <span>WhatsApp</span>
                                </button>
                                <button
                                  onClick={() => setSelectedUpiEntry(entry)}
                                  className="min-h-[34px] px-3 py-1 rounded-full bg-white text-black font-extrabold text-[11px] shadow-sm active:scale-95 transition cursor-pointer"
                                >
                                  UPI
                                </button>
                              </>
                            )}
                            <button
                              onClick={() => {
                                setVoiceClearTarget({
                                  partyName: entry.partyName || 'Customer',
                                  amount: entry.amount - entry.paidAmount,
                                  entryId: entry.id,
                                });
                                setShowVoicePage(true);
                              }}
                              className="min-h-[34px] px-3 py-1 rounded-full glass-icon-fade text-white font-bold text-xs hover:bg-white/20 transition active:scale-95 cursor-pointer"
                            >
                              Clear
                            </button>
                            <button
                              onClick={async () => {
                                if (user && entry.id) {
                                  const name = entry.partyName || entry.category || 'entry';
                                  if (window.confirm(`Delete transaction for ${name} (₹${remaining})?`)) {
                                    await deleteEntry(user.uid, entry.id);
                                  }
                                }
                              }}
                              title="Delete transaction"
                              className="w-7 h-7 rounded-full glass-icon-fade flex items-center justify-center text-white/60 hover:text-rose-400 hover:bg-rose-500/20 transition active:scale-90"
                            >
                              <DeleteOutlineRoundedIcon sx={{ fontSize: 16 }} />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </main>
        )}

        {/* ─── TAB 2: MONTHLY HISTORY & CATEGORY BREAKDOWN ─── */}
        {activeTab === 'history' && (
          <main className="flex-1 max-w-7xl w-full mx-auto px-4 lg:px-8 py-6 pb-32 lg:pb-12 space-y-6 lg:overflow-y-auto lg:h-[calc(100vh-65px)]">
            <div>
              <h2 className="text-lg lg:text-xl font-num font-black text-white flex items-center gap-2">
                <HistoryRoundedIcon sx={{ fontSize: 24 }} />
                <span>
                  {language === 'te'
                    ? 'నెలవారీ చరిత్ర'
                    : language === 'hi'
                    ? 'मासिक इतिहास'
                    : 'Monthly History'}
                </span>
              </h2>
              <p className="text-xs text-white/70 font-semibold mt-0.5 truncate">
                {language === 'te'
                  ? 'నెలవారీ లావాదేవీలు మరియు కేటగిరీల వివరాలు.'
                  : language === 'hi'
                  ? 'मासिक लेन-देन और श्रेणी इतिहास।'
                  : 'Monthly transactions and category breakdown.'}
              </p>
            </div>

            {/* Monthly Grand Totals Header Card */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="glass-surface rounded-3xl p-5 border border-white/20">
                <span className="text-xs font-bold text-white/60 uppercase">
                  {language === 'te' ? 'మొత్తం ఖర్చులు (నెల)' : language === 'hi' ? 'कुल खर्च (माह)' : 'Total Spendings (Month)'}
                </span>
                <p className="font-num font-black text-3xl text-white mt-2">
                  {formatINR(totalPersonalSpent + boughtMaterials)}
                </p>
                <p className="text-xs text-white/70 mt-1 font-semibold">
                  {language === 'te'
                    ? 'వ్యక్తిగత ఖర్చులు + నగదు కొనుగోళ్లు'
                    : language === 'hi'
                    ? 'व्यक्तिगत खर्च + नकद सामान खरीद'
                    : 'Personal expenses + Cash supplies bought'}
                </p>
              </div>

              <div className="glass-surface rounded-3xl p-5 border border-white/20">
                <span className="text-xs font-bold text-white/60 uppercase">
                  {language === 'te' ? 'కస్టమర్ అప్పు (లేనా)' : language === 'hi' ? 'ग्राहक का उधार (लेना)' : 'Customer Credit (Lena)'}
                </span>
                <p className="font-num font-black text-3xl text-emerald-400 mt-2">
                  {formatINR(moneyGivenToCustomers)}
                </p>
                <p className="text-xs text-white/70 mt-1 font-semibold">
                  {language === 'te'
                    ? 'కస్టమర్ల నుండి రావలసిన మొత్తం'
                    : language === 'hi'
                    ? 'दुकान के ग्राहकों से बाकी वसूली'
                    : 'Receivable from tapri / shop customers'}
                </p>
              </div>

              <div className="glass-surface rounded-3xl p-5 border border-white/20">
                <span className="text-xs font-bold text-white/60 uppercase">
                  {language === 'te' ? 'నికర స్థితి' : language === 'hi' ? 'नेट स्थिति' : 'Net Position'}
                </span>
                <p className={`font-num font-black text-3xl mt-2 ${netPosition >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {netPosition >= 0 ? '+' : ''}{formatINR(netPosition)}
                </p>
                <p className="text-xs text-white/70 mt-1 font-semibold">
                  {netPosition >= 0
                    ? language === 'te' ? 'లాభం / మిగులు' : language === 'hi' ? 'मुनाफा / बचत' : 'Surplus / Profit'
                    : language === 'te' ? 'చెల్లించవలసిన బాకీ' : language === 'hi' ? 'देय बाकी रकम' : 'Net Outflow Due'}
                </p>
              </div>
            </div>

            {/* Category-Wise Historized Breakdown Bars */}
            <div className="glass-surface rounded-3xl p-6 border border-white/20 space-y-6">
              <h3 className="font-bold text-base text-white">
                {language === 'te'
                  ? 'కేటగిరీల వారీగా ఖర్చుల విశ్లేషణ'
                  : language === 'hi'
                  ? 'श्रेणी अनुसार ऐतिहासिक विभाजन'
                  : 'Category-Wise Historized Breakdown'}
              </h3>

              <div className="space-y-4">
                {/* Personal Categories */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold uppercase text-white/70 block">
                      {language === 'te' ? 'వ్యక్తిగత కేటగిరీలు' : language === 'hi' ? 'व्यक्तिगत श्रेणियां' : 'Personal Categories'}
                    </span>
                    <span className="text-[11px] font-mono text-white/50">
                      {language === 'te' ? 'మొత్తం:' : language === 'hi' ? 'कुल:' : 'Total:'} {formatINR(totalPersonalSpent)}
                    </span>
                  </div>
                  <div className="space-y-3">
                    {/* Loan EMIs */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span>{language === 'te' ? 'రుణ వాయిదాలు (EMIs)' : language === 'hi' ? 'ऋण किस्तें (EMIs)' : 'Loan EMIs'}</span>
                        {loanEmis > 0 ? (
                          <span className="text-[10px] font-mono font-extrabold px-2 py-0.5 rounded-md bg-rose-500/20 text-rose-300 border border-rose-500/30">
                            -{formatINR(loanEmis)} • {getPersonalCategoryPct(loanEmis)}% In Process
                          </span>
                        ) : (
                          <span className="text-white/50 font-mono text-xs">₹0</span>
                        )}
                      </div>
                      <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full bg-rose-400 rounded-full transition-all duration-500 ease-out"
                          style={{ width: loanEmis > 0 ? `${getPersonalCategoryPct(loanEmis)}%` : '0%' }}
                        />
                      </div>
                    </div>

                    {/* Buying & Shopping */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span>{language === 'te' ? 'కొనుగోళ్లు & షాపింగ్' : language === 'hi' ? 'खरीद और शॉपिंग' : 'Buying & Shopping'}</span>
                        {buyingPurchases > 0 ? (
                          <span className="text-[10px] font-mono font-extrabold px-2 py-0.5 rounded-md bg-blue-500/20 text-blue-300 border border-blue-500/30">
                            {formatINR(buyingPurchases)} • {getPersonalCategoryPct(buyingPurchases)}% In Process
                          </span>
                        ) : (
                          <span className="text-white/50 font-mono text-xs">₹0</span>
                        )}
                      </div>
                      <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full bg-blue-400 rounded-full transition-all duration-500 ease-out"
                          style={{ width: buyingPurchases > 0 ? `${getPersonalCategoryPct(buyingPurchases)}%` : '0%' }}
                        />
                      </div>
                    </div>

                    {/* Home Usages */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span>{language === 'te' ? 'ఇంటి ఖర్చులు' : language === 'hi' ? 'घरेलू खर्च' : 'Home Usages (Domestic)'}</span>
                        {homeUsages > 0 ? (
                          <span className="text-[10px] font-mono font-extrabold px-2 py-0.5 rounded-md bg-purple-500/20 text-purple-300 border border-purple-500/30">
                            {formatINR(homeUsages)} • {getPersonalCategoryPct(homeUsages)}% In Process
                          </span>
                        ) : (
                          <span className="text-white/50 font-mono text-xs">₹0</span>
                        )}
                      </div>
                      <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full bg-purple-400 rounded-full transition-all duration-500 ease-out"
                          style={{ width: homeUsages > 0 ? `${getPersonalCategoryPct(homeUsages)}%` : '0%' }}
                        />
                      </div>
                    </div>

                    {/* Rental Purposes */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span>{language === 'te' ? 'అద్దె ఖర్చులు' : language === 'hi' ? 'किराया खर्च' : 'Rental Purposes'}</span>
                        {rentalPurposes > 0 ? (
                          <span className="text-[10px] font-mono font-extrabold px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 border border-amber-500/30">
                            -{formatINR(rentalPurposes)} • {getPersonalCategoryPct(rentalPurposes)}% In Process
                          </span>
                        ) : (
                          <span className="text-white/50 font-mono text-xs">₹0</span>
                        )}
                      </div>
                      <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full bg-amber-400 rounded-full transition-all duration-500 ease-out"
                          style={{ width: rentalPurposes > 0 ? `${getPersonalCategoryPct(rentalPurposes)}%` : '0%' }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Business Categories */}
                <div className="space-y-3 pt-4 border-t border-white/10">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold uppercase text-white/70 block">
                      {language === 'te' ? 'వ్యాపార కేటగిరీలు' : language === 'hi' ? 'व्यापार श्रेणियां' : 'Business Categories'}
                    </span>
                    <span className="text-[11px] font-mono text-white/50">
                      {language === 'te' ? 'మొత్తం వాల్యూమ్:' : language === 'hi' ? 'कुल वॉल्यूम:' : 'Volume:'} {formatINR(totalBusinessVolume)}
                    </span>
                  </div>
                  <div className="space-y-3">
                    {/* Money Given to Customers (Lena) - Plus (Receivable) */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span>{language === 'te' ? 'కస్టమర్లకు ఇచ్చిన మొత్తం (లేనా)' : language === 'hi' ? 'ग्राहकों को दिया पैसा (लेना)' : 'Money Given to Customers (Lena)'}</span>
                        {moneyGivenToCustomers > 0 ? (
                          <span className="text-[10px] font-mono font-extrabold px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                            +{formatINR(moneyGivenToCustomers)} • {getBusinessCategoryPct(moneyGivenToCustomers)}% In Process
                          </span>
                        ) : (
                          <span className="text-white/50 font-mono text-xs">₹0</span>
                        )}
                      </div>
                      <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full bg-emerald-400 rounded-full transition-all duration-500 ease-out"
                          style={{ width: moneyGivenToCustomers > 0 ? `${getBusinessCategoryPct(moneyGivenToCustomers)}%` : '0%' }}
                        />
                      </div>
                    </div>

                    {/* Customer ko Dena (Customer Payable) - Minus (Payable) */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span>{language === 'te' ? 'కస్టమర్ కి ఇవ్వవలసినది (దేనా)' : language === 'hi' ? 'ग्राहक को देना (देना)' : 'Customer ko Dena (Customer Payable)'}</span>
                        {customerPayable > 0 ? (
                          <span className="text-[10px] font-mono font-extrabold px-2 py-0.5 rounded-md bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                            -{formatINR(customerPayable)} • {getBusinessCategoryPct(customerPayable)}% In Process
                          </span>
                        ) : (
                          <span className="text-white/50 font-mono text-xs">₹0</span>
                        )}
                      </div>
                      <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full bg-cyan-400 rounded-full transition-all duration-500 ease-out"
                          style={{ width: customerPayable > 0 ? `${getBusinessCategoryPct(customerPayable)}%` : '0%' }}
                        />
                      </div>
                    </div>

                    {/* Borrowing Materials (Supplier Dena) - Minus (Payable) */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span>{language === 'te' ? 'సప్లయర్ బాకీ (సరుకుల అప్పు)' : language === 'hi' ? 'सप्लायर देना (सामान का उधार)' : 'Borrowing Materials (Supplier Dena)'}</span>
                        {borrowedMaterials > 0 ? (
                          <span className="text-[10px] font-mono font-extrabold px-2 py-0.5 rounded-md bg-rose-500/20 text-rose-300 border border-rose-500/30">
                            -{formatINR(borrowedMaterials)} • {getBusinessCategoryPct(borrowedMaterials)}% In Process
                          </span>
                        ) : (
                          <span className="text-white/50 font-mono text-xs">₹0</span>
                        )}
                      </div>
                      <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full bg-rose-400 rounded-full transition-all duration-500 ease-out"
                          style={{ width: borrowedMaterials > 0 ? `${getBusinessCategoryPct(borrowedMaterials)}%` : '0%' }}
                        />
                      </div>
                    </div>

                    {/* Bought Materials (Cash Stock) */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span>{language === 'te' ? 'నగదు కొనుగోళ్లు (స్టాక్)' : language === 'hi' ? 'नकद सामान (स्टॉक)' : 'Bought Materials (Cash Stock)'}</span>
                        {boughtMaterials > 0 ? (
                          <span className="text-[10px] font-mono font-extrabold px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 border border-amber-500/30">
                            {formatINR(boughtMaterials)} • {getBusinessCategoryPct(boughtMaterials)}% In Process
                          </span>
                        ) : (
                          <span className="text-white/50 font-mono text-xs">₹0</span>
                        )}
                      </div>
                      <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full bg-amber-400 rounded-full transition-all duration-500 ease-out"
                          style={{ width: boughtMaterials > 0 ? `${getBusinessCategoryPct(boughtMaterials)}%` : '0%' }}
                        />
                      </div>
                    </div>

                    {/* Loan Money & Interest - Minus (Liability) */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span>{language === 'te' ? 'వ్యాపార రుణం & వడ్డీ' : language === 'hi' ? 'व्यापार ऋण और ब्याज' : 'Loan Money & Interest'}</span>
                        {loanMoney > 0 ? (
                          <span className="text-[10px] font-mono font-extrabold px-2 py-0.5 rounded-md bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                            -{formatINR(loanMoney)} • {getBusinessCategoryPct(loanMoney)}% In Process
                          </span>
                        ) : (
                          <span className="text-white/50 font-mono text-xs">₹0</span>
                        )}
                      </div>
                      <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full bg-indigo-400 rounded-full transition-all duration-500 ease-out"
                          style={{ width: loanMoney > 0 ? `${getBusinessCategoryPct(loanMoney)}%` : '0%' }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* ─── Dedicated Transaction Audit Log in Requested Format: [Person] +/- [Amount] ─── */}
            <div className="glass-surface rounded-3xl p-6 border border-white/20 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <div>
                  <h3 className="font-bold text-base text-white">Full Transaction Audit Log</h3>
                  <p className="text-xs text-white/70 mt-0.5">
                    Voice intent logs formatted by Person Name &plusmn; Amount.
                  </p>
                </div>
                <span className="text-xs font-mono font-bold text-white/60">
                  {currentEntries.length} Total Logs
                </span>
              </div>

              {currentEntries.length === 0 ? (
                <div className="p-8 text-center text-white/60">
                  <p className="text-sm font-bold">No transaction history logs yet</p>
                  <p className="text-xs mt-1">Speak into the Voice Studio to record customer ledger entries.</p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {currentEntries.map((entry) => {
                    const isCredit = entry.kind === 'credit_given' || entry.category === 'customer_credit';
                    const isPlus = isCredit && entry.category !== 'customer_payable';
                    const remaining = entry.amount - entry.paidAmount;

                    return (
                      <div
                        key={entry.id}
                        className="p-3.5 rounded-2xl bg-white/5 border border-white/15 hover:border-white/30 flex items-center justify-between transition"
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center font-black text-sm shrink-0 border ${
                              isPlus
                                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                                : 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                            }`}
                          >
                            {isPlus ? '+' : '-'}
                          </div>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              {/* Exact requested format: [Person Name] +100 or [Person Name] -100 */}
                              <span
                                className={`px-2.5 py-0.5 rounded-lg font-mono font-black text-xs border ${
                                  isPlus
                                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                                    : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                                }`}
                              >
                                {entry.partyName || entry.category || 'Customer'} {isPlus ? `+${remaining}` : `-${remaining}`}
                              </span>
                              <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-white/10 text-white/80">
                                {entry.category === 'customer_payable'
                                  ? 'Customer Dena'
                                  : entry.category?.replace('_', ' ') || entry.kind}
                              </span>
                            </div>
                            <p className="text-xs text-white/60 mt-0.5">
                              {entry.item ? `${entry.item} • ` : ''}
                              {formatDate(entry.entryDate || entry.createdAt)}
                            </p>
                          </div>
                        </div>

                        <div className="text-right">
                          <span
                            className={`font-num font-black text-sm md:text-base ${
                              isPlus ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {isPlus ? '+' : '-'}{formatINR(remaining)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </main>
        )}

        {/* ─── TAB 3: PROFILE, VOICE SCHEDULE & VERBAL FINANCIAL AUDIT ─── */}
        {activeTab === 'profile' && (
          <main className="flex-1 max-w-4xl w-full mx-auto px-4 lg:px-8 py-6 pb-32 lg:pb-12 space-y-6 lg:overflow-y-auto lg:h-[calc(100vh-65px)]">
            <div>
              <h2 className="text-lg lg:text-xl font-num font-black text-white flex items-center gap-2.5">
                {user?.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'Google Account'}
                    className="w-7 h-7 rounded-full object-cover ring-2 ring-white/30 shrink-0"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <AccountCircleRoundedIcon sx={{ fontSize: 24 }} />
                )}
                <span>
                  {language === 'te'
                    ? 'ప్రొఫైల్ & షెడ్యూల్'
                    : language === 'hi'
                    ? 'प्रोफ़ाइल & शेड्यूल'
                    : 'Profile & Schedule'}
                </span>
              </h2>
              <p className="text-xs text-white/70 font-semibold mt-0.5 truncate">
                {language === 'te'
                  ? 'రిమైండర్లు మరియు ఖాతా వివరాలు.'
                  : language === 'hi'
                  ? 'रिमाइंडर और खाता सेटिंग्स।'
                  : 'Manage reminders and account.'}
              </p>
            </div>

            {/* Profile Info Card */}
            <div className="glass-surface rounded-3xl p-6 border border-white/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl glass-icon-fade flex items-center justify-center font-bold text-xl overflow-hidden ring-2 ring-white/20 shrink-0">
                  {user?.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={user.displayName || 'Google Profile'}
                      className="w-full h-full object-cover rounded-2xl"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <span>{user?.displayName ? user.displayName.slice(0, 2).toUpperCase() : 'KB'}</span>
                  )}
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-white">{storeName || user?.displayName || 'Khatabol Vendor'}</h3>
                  <p className="text-xs text-white/70 font-mono mt-0.5">{merchantPhone || user?.phoneNumber || user?.email || '+91 98765 43210'}</p>
                  <p className="text-[11px] font-mono text-emerald-400 mt-0.5">UPI: {merchantUpiId}</p>
                  <span className="inline-block mt-2 text-[10px] uppercase font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    {user?.email
                      ? language === 'te'
                        ? 'గూగుల్ ఖాతా అనుసంధానించబడింది'
                        : language === 'hi'
                        ? 'गूगल खाता कनेक्टेड'
                        : 'Google Account Connected'
                      : language === 'te'
                      ? 'యాక్టివ్ వ్యాపార ఖాతా'
                      : language === 'hi'
                      ? 'सक्रिय टपरी खाता'
                      : 'Active Tapri Khata'}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 self-stretch sm:self-auto flex-wrap sm:flex-nowrap">
                <button
                  type="button"
                  onClick={() => setShowWalkthrough(true)}
                  className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold transition text-white flex items-center gap-1.5 cursor-pointer"
                  title="Replay Voice Walkthrough"
                >
                  <VolumeUpRoundedIcon sx={{ fontSize: 16 }} />
                  <span>
                    {language === 'te'
                      ? 'వాయిస్ పరిచయం మళ్ళీ వినండి'
                      : language === 'hi'
                      ? 'वॉइस वॉकथ्रू पुनः सुनें'
                      : 'Replay Walkthrough'}
                  </span>
                </button>

                <button
                  onClick={signOut}
                  className="px-4 py-2 rounded-xl glass-icon-fade text-xs font-bold hover:bg-white/20 transition text-white"
                >
                  {language === 'te' ? 'లాగ్ అవుట్' : language === 'hi' ? 'लॉग आउट' : 'Log Out'}
                </button>
              </div>
            </div>

            {/* Verbal Financial Audit Assistant Card (Command-Driven & Notetaker) */}
            <div className="glass-surface rounded-3xl p-6 border border-white/20 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold text-base text-white">
                  <RecordVoiceOverRoundedIcon sx={{ fontSize: 22 }} className="text-emerald-400" />
                  <span>
                    {language === 'te'
                      ? 'వాయిస్ సహాయకుడు'
                      : language === 'hi'
                      ? 'वॉइस सहायक'
                      : 'Voice Assistant'}
                  </span>
                </div>
                <span className="text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full bg-white/10 text-white">
                  Bulbul AI TTS
                </span>
              </div>
              <p className="text-xs text-white/70 leading-relaxed font-medium">
                {language === 'te'
                  ? 'కమాండ్ ద్వారా పూర్తి ఆడిట్ లేదా అమ్మకాల లెక్కలు వినండి.'
                  : language === 'hi'
                  ? 'कमान द्वारा पूरा ऑडिट या बिक्री हिसाब सुनें।'
                  : 'Listen to audit or sales calculations by command.'}
              </p>

              {/* Command Selector Buttons Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => handleSpeakFinancialAudit('persons')}
                  className={`p-3 rounded-2xl border text-left transition cursor-pointer ${
                    isSpeakingSummary && activeAuditCommand === 'persons'
                      ? 'bg-rose-500/20 border-rose-400 text-white'
                      : 'bg-white/5 border-white/10 hover:border-white/30 text-white'
                  }`}
                >
                  <span className="text-[10px] font-bold uppercase text-white/60 block">
                    {language === 'te' ? 'కమాండ్ 1' : language === 'hi' ? 'कमान 1' : 'Command 1'}
                  </span>
                  <span className="text-xs font-black block mt-1">
                    {language === 'te' ? 'అప్పు తీసుకున్న వ్యక్తులు' : language === 'hi' ? 'उधार लेने वाले' : 'Persons Given Credit'}
                  </span>
                  <span className="text-[11px] text-emerald-400 font-bold block mt-0.5">
                    {personsGivenCreditCount} {language === 'te' ? 'కస్టమర్లు' : language === 'hi' ? 'ग्राहक' : 'Customers'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSpeakFinancialAudit('transactions')}
                  className={`p-3 rounded-2xl border text-left transition cursor-pointer ${
                    isSpeakingSummary && activeAuditCommand === 'transactions'
                      ? 'bg-rose-500/20 border-rose-400 text-white'
                      : 'bg-white/5 border-white/10 hover:border-white/30 text-white'
                  }`}
                >
                  <span className="text-[10px] font-bold uppercase text-white/60 block">
                    {language === 'te' ? 'కమాండ్ 2' : language === 'hi' ? 'कमान 2' : 'Command 2'}
                  </span>
                  <span className="text-xs font-black block mt-1">
                    {language === 'te' ? 'మొత్తం లావాదేవీలు' : language === 'hi' ? 'कुल लेन-देन' : 'Total Transactions'}
                  </span>
                  <span className="text-[11px] text-white/70 font-bold block mt-0.5">
                    {currentEntries.length} {language === 'te' ? 'నమోదు చేయబడ్డాయి' : language === 'hi' ? 'रिकॉर्डेड' : 'Recorded'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSpeakFinancialAudit('items')}
                  className={`p-3 rounded-2xl border text-left transition cursor-pointer ${
                    isSpeakingSummary && activeAuditCommand === 'items'
                      ? 'bg-rose-500/20 border-rose-400 text-white'
                      : 'bg-white/5 border-white/10 hover:border-white/30 text-white'
                  }`}
                >
                  <span className="text-[10px] font-bold uppercase text-white/60 block">
                    {language === 'te' ? 'కమాండ్ 3' : language === 'hi' ? 'कमान 3' : 'Command 3'}
                  </span>
                  <span className="text-xs font-black block mt-1">
                    {language === 'te' ? 'అమ్మిన వస్తువులు' : language === 'hi' ? 'बिका सामान' : 'Items Sold / Logged'}
                  </span>
                  <span className="text-[11px] text-amber-300 font-bold block mt-0.5">
                    {itemsSoldStats.totalCount} {language === 'te' ? 'మొత్తం వస్తువులు' : language === 'hi' ? 'कुल सामान' : 'Total Items'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSpeakFinancialAudit('active_filter')}
                  className={`p-3 rounded-2xl border text-left transition cursor-pointer ${
                    isSpeakingSummary && activeAuditCommand === 'active_filter'
                      ? 'bg-rose-500/20 border-rose-400 text-white'
                      : 'bg-white/5 border-white/10 hover:border-white/30 text-white'
                  }`}
                >
                  <span className="text-[10px] font-bold uppercase text-white/60 block">
                    {language === 'te' ? 'కమాండ్ 4' : language === 'hi' ? 'कमान 4' : 'Command 4'}
                  </span>
                  <span className="text-xs font-black block mt-1">
                    {language === 'te' ? 'ఎంచుకున్న కేటగిరీ' : language === 'hi' ? 'चुनी गई श्रेणी' : 'Selected Category'}
                  </span>
                  <span className="text-[11px] text-white/70 font-bold block mt-0.5 truncate">
                    {getLocalizedCategoryLabel(categoryFilter, language)}
                  </span>
                </button>
              </div>

              {/* Main Full Audit Play / Stop Button */}
              <button
                type="button"
                onClick={() => handleSpeakFinancialAudit('all')}
                className={`w-full py-4 rounded-2xl font-black text-sm flex items-center justify-center gap-2 shadow-xl transition active:scale-98 cursor-pointer ${
                  isSpeakingSummary
                    ? 'bg-rose-500 text-white animate-pulse'
                    : 'bg-white text-black hover:bg-white/95'
                }`}
              >
                {isSpeakingSummary ? <StopRoundedIcon sx={{ fontSize: 20 }} /> : <VolumeUpRoundedIcon sx={{ fontSize: 20 }} />}
                <span>
                  {isSpeakingSummary
                    ? language === 'te'
                      ? `మాట్లాడటం ఆపు (${activeAuditCommand.toUpperCase()})`
                      : language === 'hi'
                      ? `बोलना बंद करें (${activeAuditCommand.toUpperCase()})`
                      : `Stop Speaking (${activeAuditCommand.toUpperCase()} Command)`
                    : language === 'te'
                    ? 'పూర్తి ఆర్థిక ఆడిట్‌ను స్పష్టంగా వినండి'
                    : language === 'hi'
                    ? 'पूरा वित्तीय ऑडिट आवाज़ में सुनें'
                    : 'Speak Complete Financial Audit Aloud'}
                </span>
              </button>
            </div>

            {/* Customized Notification Schedule Option */}
            <div className="glass-surface rounded-3xl p-6 border border-white/20 space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <div className="flex items-center gap-2 font-bold text-base text-white">
                  <NotificationImportantRoundedIcon sx={{ fontSize: 22 }} />
                  <span>
                    {language === 'te'
                      ? 'అనుకూలీకరించిన నోటిఫికేషన్ షెడ్యూల్'
                      : language === 'hi'
                      ? 'कस्टमाइज्ड नोटिफिकेशन शेड्यूल'
                      : 'Customized Notification Schedule'}
                  </span>
                </div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <span className="text-xs font-bold text-white/70">
                    {language === 'te' ? 'రిమైండర్లు ప్రారంభించు' : language === 'hi' ? 'रिमाइंडर चालू करें' : 'Enable Reminders'}
                  </span>
                  <input
                    type="checkbox"
                    checked={scheduleEnabled}
                    onChange={(e) => setScheduleEnabled(e.target.checked)}
                    className="w-4 h-4 rounded cursor-pointer accent-white"
                  />
                </label>
              </div>

              <p className="text-xs text-white/70 leading-relaxed">
                {language === 'te'
                  ? 'రోజువారీ లెక్కల కోసం ఆటోమేటిక్ రిమైండర్ సెట్ చేయండి.'
                  : language === 'hi'
                  ? 'दैनिक हिसाब के लिए स्वचालित रिमाइंडर सेट करें।'
                  : 'Set automated reminders for daily ledger reviews.'}
              </p>

              {/* Schedule Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-white/80 uppercase mb-2">
                    {language === 'te' ? 'రిమైండర్ సమయం' : language === 'hi' ? 'रिमाइंडर का समय' : 'Reminder Time'}
                  </label>
                  <input
                    type="time"
                    value={scheduleTime}
                    onChange={(e) => setScheduleTime(e.target.value)}
                    className="w-full glass-input rounded-2xl px-4 py-3 text-white text-base font-bold outline-none cursor-pointer"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-white/80 uppercase mb-2">
                    {language === 'te' ? 'కేటగిరీ ఎంపిక' : language === 'hi' ? 'श्रेणी का चयन' : 'Category Target'}
                  </label>
                  <select
                    value={scheduleCategoryMode}
                    onChange={(e) => setScheduleCategoryMode(e.target.value as 'business' | 'personal' | 'both')}
                    className="w-full glass-input rounded-2xl px-4 py-3 text-white text-base font-bold outline-none cursor-pointer bg-[#121316]"
                  >
                    <option value="both" className="bg-[#121316] text-white">
                      {language === 'te' ? 'రెండు కేటగిరీలు (వ్యాపార & వ్యక్తిగత)' : language === 'hi' ? 'दोनों (व्यापार और पर्सनल)' : 'Both (Business & Personal)'}
                    </option>
                    <option value="business" className="bg-[#121316] text-white">
                      {language === 'te' ? 'వ్యాపారం మాత్రమే (Business Only)' : language === 'hi' ? 'केवल व्यापार (Business)' : 'Business Khata Only'}
                    </option>
                    <option value="personal" className="bg-[#121316] text-white">
                      {language === 'te' ? 'వ్యక్తిగత ఖర్చులు మాత్రమే (Personal Only)' : language === 'hi' ? 'केवल पर्सनल खर्च (Personal)' : 'Personal Expenses Only'}
                    </option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-white/80 uppercase mb-2">
                    {language === 'te' ? 'పునరావృతం' : language === 'hi' ? 'आवृत्ति (फ्रीक्वेंसी)' : 'Frequency'}
                  </label>
                  <select
                    value={scheduleFrequency}
                    onChange={(e) => setScheduleFrequency(e.target.value as 'daily' | 'weekly')}
                    className="w-full glass-input rounded-2xl px-4 py-3 text-white text-base font-bold outline-none cursor-pointer bg-[#121316]"
                  >
                    <option value="daily" className="bg-[#121316] text-white">
                      {language === 'te'
                        ? 'రోజువారీ ముగింపు (Daily)'
                        : language === 'hi'
                        ? 'दैनिक समाप्ति (Daily)'
                        : 'Daily Close'}
                    </option>
                    <option value="weekly" className="bg-[#121316] text-white">
                      {language === 'te'
                        ? 'వారపు దినం (Weekly)'
                        : language === 'hi'
                        ? 'साप्ताहिक दिन (Weekly)'
                        : 'Weekly Settlement'}
                    </option>
                  </select>
                </div>
              </div>

              {/* Voice Scheduling Guide Box */}
              <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-2">
                <span className="text-[11px] font-bold text-white/60 uppercase block">
                  {language === 'te' ? 'వాయిస్ షెడ్యూల్ ఉదాహరణ' : language === 'hi' ? 'वॉइस शेड्यूल निर्देश' : 'Voice Schedule Trigger'}
                </span>
                <p className="text-xs text-white/80">
                  {language === 'te'
                    ? 'మీరు వాయిస్ స్టూడియోలో ఎప్పుడైనా వాయిస్ ద్వారా రిమైండర్‌ను సెట్ చేయవచ్చు:'
                    : language === 'hi'
                    ? 'आप वॉइस स्टूडियो में किसी भी समय आवाज़ से यह शेड्यूल तय कर सकते हैं:'
                    : 'You can set this schedule anytime by voice in the Voice Studio:'}
                </p>
                <div className="p-2.5 rounded-xl bg-black/40 font-mono text-xs text-emerald-300">
                  {language === 'te'
                    ? '“రాత్రి 8 గంటలకు రిమైండర్ పెట్టండి”'
                    : language === 'hi'
                    ? '“रोज़ शाम 8 बजे हिसाब का रिमाइंडर सेट करो”'
                    : '“Schedule reminder at 8 PM daily”'}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleSaveSchedule}
                  className="w-full bg-white hover:bg-white/90 text-black font-extrabold py-3.5 rounded-2xl text-xs active:scale-98 transition flex items-center justify-center gap-1.5 shadow-lg cursor-pointer"
                >
                  <SaveRoundedIcon sx={{ fontSize: 18 }} />
                  <span>
                    {language === 'te'
                      ? 'షెడ్యూల్‌ను భద్రపరచండి'
                      : language === 'hi'
                      ? 'शेड्यूल सेव करें'
                      : 'Save Notification Schedule'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleTestScheduleNotification}
                  className="w-full bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 font-extrabold py-3.5 rounded-2xl text-xs active:scale-98 transition flex items-center justify-center gap-1.5 shadow-lg cursor-pointer"
                >
                  <NotificationImportantRoundedIcon sx={{ fontSize: 18 }} />
                  <span>
                    {language === 'te'
                      ? 'నోటిఫికేషన్ & అలారం పరీక్షించండి'
                      : language === 'hi'
                      ? 'नोटिफिकेशन और अलार्म टेस्ट करें'
                      : 'Test Notification & Alarm Now'}
                  </span>
                </button>
              </div>

              {scheduleSavedToast && (
                <div className="p-3.5 rounded-2xl bg-emerald-950/80 border border-emerald-500/40 text-emerald-200 text-xs font-bold flex items-center justify-center gap-2 animate-in fade-in">
                  <CheckRoundedIcon sx={{ fontSize: 18 }} className="text-emerald-400 shrink-0" />
                  <span>Notification & Chime Active! Scheduled hisaab reminders at {scheduleTime}.</span>
                </div>
              )}
            </div>

            {/* Install Khatabol App PWA Card with Vibrant Blue Background */}
            <div className="rounded-3xl p-6 bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-700 border border-blue-400/50 shadow-[0_12px_40px_rgba(29,78,216,0.35)] text-white space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-white text-blue-600 flex items-center justify-center shrink-0 shadow-lg shadow-blue-950/40">
                    <svg className="w-7 h-7 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                  </div>
                  <div>
                    <h3 className="font-extrabold text-base text-white flex items-center gap-2">
                      <span>{language === 'te' ? 'ఖాత్‌బోల్ యాప్‌ను ఇన్‌స్టాల్ చేయండి' : language === 'hi' ? 'खाताबोल ऐप इंस्टॉल करें' : 'Install Khatabol App'}</span>
                    </h3>
                    <p className="text-xs text-blue-100 font-medium mt-0.5">
                      {language === 'te'
                        ? 'ఇంటర్నెట్ లేకుండా మీ మొబైల్ లేదా కంప్యూటర్‌లో 100% ఆఫ్‌లైన్ ఉపయోగించండి'
                        : language === 'hi'
                        ? 'बिना इंटरनेट के अपने फोन या कंप्यूटर पर 100% ऑफलाइन चलाएं'
                        : 'Works 100% offline on your phone or computer with instant home screen access.'}
                    </p>
                  </div>
                </div>
              </div>
              <div className="pt-1 flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={() => {
                    const isIOS = typeof navigator !== 'undefined' && /iPad|iPhone|iPod/.test(navigator.userAgent);
                    if (isIOS) {
                      alert('To install on iPhone/iPad: Tap the Share button (⎋) in Safari, then tap "Add to Home Screen" (+)');
                    } else {
                      alert('To install Khatabol App: Tap the 3 dots (⋮) in your browser menu, then select "Install app" or "Add to Home screen".');
                    }
                  }}
                  className="px-5 py-3 rounded-2xl bg-white hover:bg-blue-50 text-blue-900 font-extrabold text-xs transition active:scale-98 flex items-center justify-center gap-2 shadow-lg shadow-blue-950/30 cursor-pointer"
                >
                  <svg className="w-4 h-4 text-blue-900" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  <span>{language === 'te' ? 'యాప్‌ను ఇన్‌స్టాల్ చేయండి' : language === 'hi' ? 'ऐप इंस्टॉल करें' : 'Install Khatabol App'}</span>
                </button>
              </div>
            </div>

            {/* Danger Zone: Delete Account & Reset Data */}
            <div className="glass-surface rounded-3xl p-6 border border-rose-500/30 bg-rose-950/10 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-extrabold text-sm sm:text-base text-rose-400 flex items-center gap-2">
                    <WarningAmberRoundedIcon sx={{ fontSize: 20 }} />
                    <span>
                      {language === 'te'
                        ? 'డేంజర్ జోన్: ఖాతాను శాశ్వతంగా తొలగించండి'
                        : language === 'hi'
                        ? 'डेंजर ज़ोन: खाता स्थायी रूप से हटाएं'
                        : 'Danger Zone: Delete Account'}
                    </span>
                  </h3>
                  <p className="text-xs text-white/70 font-semibold mt-1 leading-relaxed">
                    {language === 'te'
                      ? 'ఈ ఖాతా మరియు దానికి సంబంధించిన అన్ని లావాదేవీలు, కస్టమర్ల లెడ్జర్లు మరియు సెట్టింగ్‌లు శాశ్వతంగా తొలగించబడతాయి. ఈ చర్యను రద్దు చేయడం సాధ్యం కాదు.'
                      : language === 'hi'
                      ? 'यह खाता और इससे जुड़े सभी लेनदेन, ग्राहक खाते और सेटिंग्स स्थायी रूप से हटा दिए जाएंगे। इसे वापस नहीं लाया जा सकता।'
                      : 'Permanently remove your account, store profile, and all associated ledger entries from the database.'}
                  </p>
                </div>
              </div>

              <div className="pt-2 flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setDeleteConfirmInput('');
                    setDeleteError('');
                    setShowDeleteModal(true);
                  }}
                  className="px-5 py-3 rounded-2xl bg-rose-600/90 hover:bg-rose-600 text-white font-extrabold text-xs transition active:scale-98 flex items-center justify-center gap-2 shadow-lg shadow-rose-950/50 cursor-pointer"
                >
                  <DeleteOutlineRoundedIcon sx={{ fontSize: 18 }} />
                  <span>
                    {language === 'te'
                      ? 'ఖాతాను తొలగించండి (Delete Account)'
                      : language === 'hi'
                      ? 'खाता हटाएं (Delete Account)'
                      : 'Delete Account & Data'}
                  </span>
                </button>
              </div>
            </div>
          </main>
        )}
      </div>

      {/* ─── MOBILE BOTTOM NAVIGATION BAR (CENTERED AT BOTTOM WITH PROMINENT ICONS) ─── */}
      <div className="lg:hidden fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-full max-w-sm px-3 pointer-events-auto">
        <nav className="glass-surface border border-white/25 rounded-full p-2.5 flex items-center justify-around shadow-[0_16px_40px_rgba(0,0,0,0.85)] backdrop-blur-2xl">
          {/* Icon 1: Home Icon */}
          <button
            onClick={() => setActiveTab('home')}
            aria-label="Home"
            className={`w-12 h-12 rounded-full flex items-center justify-center transition active:scale-90 ${
              activeTab === 'home'
                ? 'bg-white text-black shadow-lg scale-105'
                : 'text-white/70 hover:text-white hover:bg-white/10'
            }`}
          >
            <HomeRoundedIcon sx={{ fontSize: 26 }} />
          </button>

          {/* Icon 2: Voice Icon (Centered Hero Trigger) */}
          <button
            onClick={() => setShowVoicePage(true)}
            aria-label="Voice Studio"
            className="w-14 h-14 -my-3 rounded-full bg-white text-black flex items-center justify-center shadow-[0_0_25px_rgba(255,255,255,0.75)] active:scale-90 transition hover:scale-105"
          >
            <MicRoundedIcon sx={{ fontSize: 30 }} />
          </button>

          {/* Icon 3: History Icon */}
          <button
            onClick={() => setActiveTab('history')}
            aria-label="History"
            className={`w-12 h-12 rounded-full flex items-center justify-center transition active:scale-90 ${
              activeTab === 'history'
                ? 'bg-white text-black shadow-lg scale-105'
                : 'text-white/70 hover:text-white hover:bg-white/10'
            }`}
          >
            <HistoryRoundedIcon sx={{ fontSize: 26 }} />
          </button>

          {/* Icon 4: Profile Icon (Set as per Google Account) */}
          <button
            onClick={() => setActiveTab('profile')}
            aria-label="Profile"
            className={`w-12 h-12 rounded-full flex items-center justify-center transition overflow-hidden p-0.5 active:scale-90 ${
              activeTab === 'profile'
                ? 'ring-2 ring-white bg-white/20 shadow-[0_0_15px_rgba(255,255,255,0.4)] scale-105'
                : 'hover:bg-white/10 opacity-80 hover:opacity-100'
            }`}
          >
            {user?.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName || 'Google Profile'}
                className="w-full h-full rounded-full object-cover"
                referrerPolicy="no-referrer"
              />
            ) : user?.displayName ? (
              <div
                className={`w-full h-full rounded-full flex items-center justify-center text-sm font-black ${
                  activeTab === 'profile' ? 'bg-white text-black' : 'bg-white/15 text-white'
                }`}
              >
                {user.displayName.slice(0, 1).toUpperCase()}
              </div>
            ) : (
              <PersonRoundedIcon
                sx={{ fontSize: 26 }}
                className={activeTab === 'profile' ? 'text-white' : 'text-white/70'}
              />
            )}
          </button>
        </nav>
      </div>

      {/* ─── Dedicated Voice Recording Studio Canvas ─── */}
      {showVoicePage && (
        <VoiceRecordingPage
          language={language}
          userId={user?.uid}
          initialPartyToClear={voiceClearTarget || undefined}
          onClose={() => {
            setShowVoicePage(false);
            setVoiceClearTarget(null);
          }}
          onCommandExecuted={() => {
            setShowVoicePage(false);
            setVoiceClearTarget(null);
          }}
        />
      )}

      {/* ─── UPI Payment Modal ─── */}
      {selectedUpiEntry && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="glass-surface border border-white/25 w-full max-w-sm md:max-w-md rounded-3xl p-5 shadow-2xl animate-in zoom-in-95">
            <UpiPaymentLink
              entry={selectedUpiEntry}
              vendorUpiId={merchantUpiId || (user?.email ? `${user.email.split('@')[0]}@upi` : 'khatabol@upi')}
              vendorName={storeName || user?.displayName || 'Khatabol Shop'}
              language={language}
              onClose={() => setSelectedUpiEntry(null)}
            />
          </div>
        </div>
      )}

      {/* ─── Interactive Voice Walkthrough & Merchant Onboarding ─── */}
      {showWalkthrough && (
        <VoiceWalkthrough
          initialLanguage={language}
          initialStoreName={storeName}
          userPhone={merchantPhone || user?.phoneNumber || ''}
          userEmail={user?.email || ''}
          onLanguageChange={(newLang) => handleLanguageChange(newLang)}
          onComplete={handleCompleteWalkthrough}
          onClose={() => setShowWalkthrough(false)}
        />
      )}

      {/* ─── Delete Account Confirmation Modal ─── */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in select-none">
          <div className="glass-surface border border-rose-500/40 w-full max-w-md rounded-3xl p-6 md:p-8 shadow-2xl space-y-5 relative">
            <button
              onClick={() => {
                setShowDeleteModal(false);
                setDeleteError('');
                setDeleteConfirmInput('');
              }}
              disabled={deleteLoading}
              className="absolute top-5 right-5 text-white/50 hover:text-white p-1 rounded-full hover:bg-white/10 transition"
            >
              <CloseRoundedIcon sx={{ fontSize: 20 }} />
            </button>

            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-rose-500/20 border border-rose-500/40 text-rose-400 flex items-center justify-center shrink-0">
                <WarningAmberRoundedIcon sx={{ fontSize: 28 }} />
              </div>
              <div>
                <h3 className="font-num font-black text-lg text-white">
                  {language === 'te'
                    ? 'ఖాతాను తొలగించాలా?'
                    : language === 'hi'
                    ? 'खाता हमेशा के लिए हटाएं?'
                    : 'Delete Account Permanently?'}
                </h3>
                <p className="text-xs text-rose-300 font-semibold mt-0.5">
                  {language === 'te' ? 'ఈ చర్యను రద్దు చేయడం సాధ్యం కాదు' : language === 'hi' ? 'यह कार्रवाई वापस नहीं होगी' : 'This action cannot be undone'}
                </p>
              </div>
            </div>

            <p className="text-xs text-white/80 leading-relaxed font-medium">
              {language === 'te'
                ? 'మీ మొత్తం లావాదేవీల రికార్డులు, కస్టమర్ల లెడ్జర్ డేటా, షెడ్యూల్స్ మరియు స్టోర్ సెట్టింగ్‌లు డేటాబేస్ నుండి శాశ్వతంగా తుడిచివేయబడతాయి.'
                : language === 'hi'
                ? 'आपके सभी लेनदेन, ग्राहकों के खाते, शेड्यूल और स्टोर सेटिंग्स डेटाबेस से हमेशा के लिए मिटा दिए जाएंगे।'
                : 'All your ledger entries, customer party records, schedules, and store preferences will be permanently wiped.'}
            </p>

            <div className="space-y-2 pt-1">
              <label className="text-[11px] font-bold text-white/70 block">
                {language === 'te'
                  ? "నిర్ధారించడానికి క్రింద 'DELETE' అని టైప్ చేయండి:"
                  : language === 'hi'
                  ? "पुष्टि के लिए नीचे 'DELETE' टाइप करें:"
                  : "Type 'DELETE' below to confirm:"}
              </label>
              <input
                type="text"
                value={deleteConfirmInput}
                onChange={(e) => {
                  setDeleteConfirmInput(e.target.value);
                  setDeleteError('');
                }}
                placeholder="DELETE"
                disabled={deleteLoading}
                className="w-full bg-black/60 border border-white/20 focus:border-rose-400 focus:ring-1 focus:ring-rose-400 rounded-xl px-3.5 py-2.5 text-sm font-mono text-white placeholder-white/30 outline-none uppercase tracking-widest"
              />
              {deleteError && (
                <p className="text-xs text-rose-400 font-semibold">{deleteError}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowDeleteModal(false);
                  setDeleteError('');
                  setDeleteConfirmInput('');
                }}
                disabled={deleteLoading}
                className="w-full py-3 rounded-2xl glass-pill-bw border border-white/20 text-white font-bold text-xs hover:bg-white/10 transition active:scale-98 cursor-pointer"
              >
                {language === 'te' ? 'రద్దు చేయండి' : language === 'hi' ? 'रद्द करें' : 'Cancel'}
              </button>

              <button
                type="button"
                onClick={handleConfirmDeleteAccount}
                disabled={deleteLoading || deleteConfirmInput.trim() !== 'DELETE'}
                className="w-full py-3 rounded-2xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-extrabold text-xs transition active:scale-98 shadow-lg shadow-rose-950/50 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <DeleteOutlineRoundedIcon sx={{ fontSize: 16 }} />
                <span>
                  {deleteLoading
                    ? language === 'te'
                      ? 'తొలగిస్తోంది...'
                      : language === 'hi'
                      ? 'हटाया जा रहा है...'
                      : 'Deleting...'
                    : language === 'te'
                    ? 'ఖాతా తొలగించు'
                    : language === 'hi'
                    ? 'खाता हटाएं'
                    : 'Confirm Delete'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
