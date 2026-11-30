// ─── Firestore Data Types ────────────────────────────────────────────────────

export type PartyType = 'customer' | 'supplier' | 'other';

export interface Party {
  id: string;
  uid: string;
  name: string;
  phone?: string;
  type: PartyType;
  balance: number; // positive = they owe vendor, negative = vendor owes them
  createdAt: string; // ISO
  updatedAt: string;
}

export type EntryKind = 'credit_given' | 'borrowed' | 'expense' | 'cash_sale';
export type EntryStatus = 'open' | 'partial' | 'settled';
export type RecurrenceType = 'none' | 'daily' | 'weekly' | 'monthly';

export type UsageMode = 'business' | 'personal';

export type PersonalCategory =
  | 'loan_emi'
  | 'buying'
  | 'home_usage'
  | 'rental'
  | 'other';

export type BusinessCategory =
  | 'loan_money'
  | 'borrowed_materials'
  | 'bought_materials'
  | 'customer_credit'
  | 'customer_payable'
  | 'other';

export interface Entry {
  id: string;
  uid: string;
  partyId?: string; // optional for expenses with no party
  partyName?: string; // denormalized for quick display
  partyPhone?: string; // resolved phone number for 1-click WhatsApp
  kind: EntryKind;
  category: string;
  usageMode?: UsageMode;
  amount: number;
  paidAmount: number;
  item?: string;
  note?: string;
  entryDate: string; // ISO date
  dueDate?: string; // ISO date
  recurrence: RecurrenceType;
  status: EntryStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Payment {
  id: string;
  uid: string;
  entryId: string;
  amount: number;
  date: string;
  mode: 'cash' | 'upi';
  note?: string;
  createdAt: string;
}

export type ReminderStatus = 'scheduled' | 'shown' | 'snoozed' | 'done';

export interface Reminder {
  id: string;
  uid: string;
  entryId: string;
  remindAt: string; // ISO datetime
  status: ReminderStatus;
  fcmToken?: string;
  createdAt: string;
}

export interface UserSettings {
  uid: string;
  reminderTime: string; // "HH:MM" e.g. "19:00"
  quietHoursStart: string; // "HH:MM"
  quietHoursEnd: string; // "HH:MM"
  language: 'hi' | 'te' | 'en' | 'hinglish';
  fcmToken?: string;
  upiId?: string;
  vendorName?: string;
  storeName?: string;
  ownerPhone?: string;
  defaultMode?: UsageMode;
  onboardingCompleted?: boolean;
  updatedAt: string;
}

// ─── Voice / AI Types ────────────────────────────────────────────────────────

export type VoiceIntent =
  | 'add_credit_given'
  | 'add_borrowed'
  | 'add_expense'
  | 'add_category'
  | 'record_payment'
  | 'mark_settled'
  | 'delete_entry'
  | 'snooze'
  | 'edit_last'
  | 'delete_last'
  | 'query_balance'
  | 'query_totals'
  | 'query_due'
  | 'query_summary'
  | 'update_party'
  | 'update_settings'
  | 'navigate'
  | 'set_language'
  | 'export_report'
  | 'help'
  | 'send_payment_link'
  | 'supplier_message'
  | 'multi_action'
  | 'unknown';

export interface ParsedVoiceCommand {
  intent: VoiceIntent;
  party?: string;
  amount?: number;
  item?: string;
  category?: string;
  usageMode?: UsageMode;
  due?: string; // "tomorrow", "Friday", ISO date
  recurrence?: RecurrenceType;
  note?: string;
  language?: string;
  confidence: number;
  raw?: string; // original transcript
  // For multi_action
  actions?: ParsedVoiceCommand[];
}

export interface VoiceState {
  status: 'idle' | 'recording' | 'processing' | 'confirming' | 'done' | 'error';
  transcript?: string;
  parsed?: ParsedVoiceCommand;
  readbackText?: string;
  error?: string;
}

// ─── Dashboard Summary ────────────────────────────────────────────────────────

export interface DashboardSummary {
  totalToReceive: number;   // green - credit given outstanding
  totalToPay: number;       // red - borrowed outstanding
  dueToday: Entry[];
  overdue: Entry[];
  dailyGiven: number;
  dailyCollected: number;
}

// ─── UPI (Phase 2) ───────────────────────────────────────────────────────────

export interface UpiLinkParams {
  vendorUpiId: string;
  vendorName: string;
  amount: number;
  transactionNote?: string;
  transactionRef?: string; // entry ID
}
