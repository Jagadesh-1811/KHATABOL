import { formatINR } from './dates';
import { SupportedLanguage } from './i18n';

export interface WhatsAppPaymentParams {
  phoneNumber: string;
  partyName: string;
  amount: number;
  item?: string | null;
  vendorName: string;
  vendorUpiId: string;
  language?: SupportedLanguage;
}

/**
 * Builds standard universal UPI intent link
 */
export function buildUpiIntentLink(params: {
  vendorUpiId: string;
  vendorName: string;
  amount: number;
  note?: string;
}): string {
  const cleanUpi = encodeURIComponent(params.vendorUpiId.trim());
  const cleanName = encodeURIComponent(params.vendorName.trim());
  const cleanNote = encodeURIComponent((params.note || 'Khatabol Payment').trim());
  const amt = Number(params.amount).toFixed(2);

  return `upi://pay?pa=${cleanUpi}&pn=${cleanName}&am=${amt}&cu=INR&tn=${cleanNote}`;
}

/**
 * Creates localized WhatsApp payment reminder message and direct wa.me link
 */
export function generateWhatsAppPaymentLink(params: WhatsAppPaymentParams): {
  url: string;
  message: string;
  upiLink: string;
} {
  const {
    phoneNumber,
    partyName,
    amount,
    item,
    vendorName,
    vendorUpiId,
    language = 'te',
  } = params;

  // Format clean international phone number (India default prefix 91 if 10 digits)
  let cleanPhone = phoneNumber.replace(/[^\d]/g, '');
  if (cleanPhone.length === 10) {
    cleanPhone = `91${cleanPhone}`;
  }

  const upiLink = buildUpiIntentLink({
    vendorUpiId,
    vendorName,
    amount,
    note: `${item || 'Hisab'} - ${partyName}`,
  });

  const formattedAmt = formatINR(amount);
  const itemText = item ? ` (${item})` : '';

  let message = '';

  if (language === 'te') {
    message = `నమస్కారం ${partyName} గారు!\n${vendorName} వద్ద మీ పెండింగ్ బాకీ మొత్తం ${formattedAmt}${itemText}.\n\nదయచేసి క్రింది UPI లింక్ ద్వారా PhonePe లేదా Google Pay తో సులభంగా చెల్లించండి:\n${upiLink}\n\nధన్యవాదాలు!`;
  } else if (language === 'hi') {
    message = `नमस्ते ${partyName} जी!\n${vendorName} का बकाया हिसाब कुल ${formattedAmt}${itemText} है।\n\nकृपया नीचे दिए गए UPI लिंक पर क्लिक करके PhonePe या Google Pay से भुगतान करें:\n${upiLink}\n\nधन्यवाद!`;
  } else {
    message = `Hello ${partyName}!\nYour pending balance at ${vendorName} is ${formattedAmt}${itemText}.\n\nPlease pay easily via PhonePe / Google Pay using this UPI link:\n${upiLink}\n\nThank you!`;
  }

  const encodedMessage = encodeURIComponent(message);
  const url = cleanPhone
    ? `https://wa.me/${cleanPhone}?text=${encodedMessage}`
    : `https://wa.me/?text=${encodedMessage}`;

  return { url, message, upiLink };
}
