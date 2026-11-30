import { addDays, addWeeks, nextDay, parseISO, isValid, format } from 'date-fns';

type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6;

const DAY_MAP: Record<string, DayOfWeek> = {
  sunday: 0, sun: 0,
  monday: 1, mon: 1,
  tuesday: 2, tue: 2,
  wednesday: 3, wed: 3,
  thursday: 4, thu: 4,
  friday: 5, fri: 5,
  saturday: 6, sat: 6,
  // Hindi transliterated & Devanagari
  raviwar: 0, somwar: 1, mangalwar: 2,
  budhwar: 3, guruwar: 4, brihaspatiwar: 4,
  shukrwar: 5, shaniwar: 6,
  रविवार: 0, सोमवार: 1, मंगलवार: 2,
  बुधवार: 3, गुरुवार: 4, बृहस्पतिवार: 4,
  शुक्रवार: 5, शनिवार: 6,
  // Telugu transliterated & script
  aadivaaram: 0, adivaram: 0,
  somavaaram: 1, somavaram: 1,
  mangalavaaram: 2, mangalavaram: 2,
  budhavaaram: 3, budhavaram: 3,
  guruvaaram: 4, guruvaram: 4,
  shukravaaram: 5, shukravaram: 5,
  shanivaaram: 6, shanivaram: 6,
  ఆదివారం: 0, సోమవారం: 1, మంగళవారం: 2,
  బుధవారం: 3, గురువారం: 4, శుక్రవారం: 5, శనివారం: 6,
};

/**
 * Resolves a human-readable due string to an ISO date string (yyyy-MM-dd).
 * Input can be: "tomorrow", "kal", "parso", "repu", "ellundi", "Friday", "వచ్చే శుక్రవారం", "ISO date", etc.
 */
export function resolveDueDate(due: string): string {
  if (!due) {
    return format(addDays(new Date(), 1), 'yyyy-MM-dd');
  }

  const lower = due.toLowerCase().trim();
  const today = new Date();

  // Today
  if (
    lower === 'today' ||
    lower === 'aaj' ||
    lower === 'आज' ||
    lower === 'ఈరోజు' ||
    lower === 'eroju' ||
    lower === 'eeroju'
  ) {
    return format(today, 'yyyy-MM-dd');
  }

  // Tomorrow
  if (
    lower === 'tomorrow' ||
    lower === 'kal' ||
    lower === 'कल' ||
    lower === 'రేపు' ||
    lower === 'repu'
  ) {
    return format(addDays(today, 1), 'yyyy-MM-dd');
  }

  // Day after tomorrow
  if (
    lower === 'parso' ||
    lower === 'परसों' ||
    lower === 'day after tomorrow' ||
    lower === 'ఎల్లుండి' ||
    lower === 'ellundi'
  ) {
    return format(addDays(today, 2), 'yyyy-MM-dd');
  }

  // Next week
  if (
    lower.includes('next week') ||
    lower.includes('agle hafte') ||
    lower.includes('अगले हफ्ते') ||
    lower.includes('వచ్చే వారం') ||
    lower.includes('vacche vaaram')
  ) {
    return format(addDays(today, 7), 'yyyy-MM-dd');
  }

  // Check if it's a day name directly or inside string (e.g., "vacche shukravaaram" or "shukrwar ko")
  for (const [dayName, dayNum] of Object.entries(DAY_MAP)) {
    if (lower === dayName || lower.includes(dayName)) {
      const next = nextDay(today, dayNum);
      return format(next, 'yyyy-MM-dd');
    }
  }

  // Check for day of the month like "15 taareekh", "20 तारीख", "10 తేదీ", "15th"
  const dayOfMonthMatch = lower.match(/\b([1-9]|[12]\d|3[01])\s*(?:th|st|nd|rd|taareekh|tarikh|तारीख|తేదీ)?\b/);
  if (dayOfMonthMatch && dayOfMonthMatch[1]) {
    const dayNumber = parseInt(dayOfMonthMatch[1], 10);
    const targetDate = new Date(today.getFullYear(), today.getMonth(), dayNumber);
    // If the date in current month is already past, target next month
    if (targetDate.getTime() < today.getTime() - 24 * 60 * 60 * 1000) {
      targetDate.setMonth(targetDate.getMonth() + 1);
    }
    return format(targetDate, 'yyyy-MM-dd');
  }

  // Try parsing as ISO date
  const parsed = parseISO(due);
  if (isValid(parsed)) {
    return format(parsed, 'yyyy-MM-dd');
  }

  // Fallback: tomorrow
  return format(addDays(today, 1), 'yyyy-MM-dd');
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(dateStr: string): string {
  const d = parseISO(dateStr);
  if (!isValid(d)) return dateStr;
  return format(d, 'dd MMM yyyy');
}
