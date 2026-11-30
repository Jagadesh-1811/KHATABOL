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
 * Builds universal standard UPI payment intent link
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
 * Creates highly professional, structured business WhatsApp payment reminders
 * Formatted cleanly with shop branding, pending dues, items, and one-tap UPI pay link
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

  let cleanPhone = phoneNumber.replace(/[^\d]/g, '');
  if (cleanPhone.length === 10) {
    cleanPhone = `91${cleanPhone}`;
  }

  const cleanStore = (vendorName || 'Khatabol Merchant').trim();
  const cleanCustomer = (partyName || 'Customer').trim();
  const formattedAmt = formatINR(amount);
  const upiLink = buildUpiIntentLink({
    vendorUpiId,
    vendorName: cleanStore,
    amount,
    note: `${item || 'Khata Due'} - ${cleanCustomer}`,
  });

  let message = '';

  if (language === 'te') {
    message =
`*నమస్కారం ${cleanCustomer} గారు!* 🙏

🏪 *దుకాణం:* ${cleanStore}
💰 *చెల్లించవలసిన పెండింగ్ మొత్తం:* *${formattedAmt}*${item ? `\n📦 *వివరాలు / వస్తువు:* ${item}` : ''}

కింది లింక్ ద్వారా PhonePe, Google Pay లేదా Paytm తో సులభంగా చెల్లించండి:
👉 ${upiLink}

*UPI ID:* \`${vendorUpiId}\`

సకాలంలో చెల్లించి మా వ్యాపారానికి సహకరించినందుకు ధన్యవాదాలు!
— *${cleanStore}*`;
  } else if (language === 'hi') {
    message =
`*नमस्ते ${cleanCustomer} जी!* 🙏

🏪 *दुकान:* ${cleanStore}
💰 *बकाया राशि (Pending Due):* *${formattedAmt}*${item ? `\n📦 *विवरण (Item):* ${item}` : ''}

कृपया नीचे दिए गए UPI लिंक पर क्लिक करके PhonePe, Google Pay या Paytm से भुगतान करें:
👉 ${upiLink}

*UPI ID:* \`${vendorUpiId}\`

समय पर भुगतान कर सहयोग देने के लिए धन्यवाद!
— *${cleanStore}*`;
  } else {
    message =
`*Greetings ${cleanCustomer}!* 🙏

🏪 *Store:* ${cleanStore}
💰 *Total Pending Due:* *${formattedAmt}*${item ? `\n📦 *Item / Description:* ${item}` : ''}

You can settle this payment easily with PhonePe, Google Pay, or Paytm using the link below:
👉 ${upiLink}

*UPI ID:* \`${vendorUpiId}\`

Thank you for your valued business!
— *${cleanStore}*`;
  }

  const encodedMessage = encodeURIComponent(message);
  const url = cleanPhone
    ? `https://wa.me/${cleanPhone}?text=${encodedMessage}`
    : `https://wa.me/?text=${encodedMessage}`;

  return { url, message, upiLink };
}
