'use client';

import { useState, useEffect } from 'react';
import { Entry } from '@/lib/types';
import { formatINR } from '@/lib/utils/dates';
import { SupportedLanguage } from '@/lib/utils/i18n';
import QrCode2RoundedIcon from '@mui/icons-material/QrCode2Rounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import ContactPhoneRoundedIcon from '@mui/icons-material/ContactPhoneRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded';
import SendRoundedIcon from '@mui/icons-material/SendRounded';

interface UpiPaymentLinkProps {
  entry: Entry;
  vendorUpiId: string;
  vendorName: string;
  language?: SupportedLanguage;
  onClose: () => void;
}

export default function UpiPaymentLink({
  entry,
  vendorUpiId,
  vendorName,
  language = 'te',
  onClose,
}: UpiPaymentLinkProps) {
  const [phone, setPhone] = useState<string>('');
  const [matchingContact, setMatchingContact] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [sentSuccess, setSentSuccess] = useState(false);
  const [error, setError] = useState<string>('');

  const remaining = entry.amount - entry.paidAmount;

  // Auto-resolve customer phone number from Google Contacts via access token
  useEffect(() => {
    if (entry.partyPhone) {
      setPhone(entry.partyPhone);
      setMatchingContact(`Saved Contact (${entry.partyPhone})`);
      return;
    }

    const token = typeof window !== 'undefined' ? localStorage.getItem('google_access_token') : null;
    if (!token || !entry.partyName) return;

    async function lookupContact() {
      try {
        const res = await fetch('/api/contacts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ accessToken: token, queryName: entry.partyName }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.matched?.phone) {
            setPhone(data.matched.phone);
            setMatchingContact(`${data.matched.name} (${data.matched.phone})`);
          }
        }
      } catch (err) {
        console.warn('Google Contact auto-lookup error:', err);
      }
    }

    lookupContact();
  }, [entry.partyName, entry.partyPhone]);

  // Directly send 1-on-1 automated WhatsApp payment message from Twilio without opening WhatsApp
  const handleDirectTwilioWhatsAppSend = async () => {
    if (!phone.trim()) {
      setError('Please provide or verify the customer phone number');
      return;
    }

    setSending(true);
    setError('');
    setSentSuccess(false);

    try {
      const res = await fetch('/api/whatsapp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phoneNumber: phone,
          partyName: entry.partyName || 'Customer',
          amount: remaining,
          item: entry.item,
          vendorName,
          vendorUpiId,
          language,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to dispatch WhatsApp message');
      }

      setSentSuccess(true);

      // If Twilio sandbox blocked outbound custom body (requires Content SID on trial), automatically open pre-filled WhatsApp link
      if (data.method === 'direct_link' && data.whatsappUrl && typeof window !== 'undefined') {
        window.open(data.whatsappUrl, '_blank');
      }

      setTimeout(() => {
        onClose();
      }, 2000);
    } catch (err: any) {
      setError(err?.message || 'Failed to send WhatsApp message. Please check Twilio configuration.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-4 text-white">
      {/* Header */}
      <div className="flex items-center justify-between pb-2 border-b border-white/15">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-full glass-icon-fade flex items-center justify-center">
            <QrCode2RoundedIcon sx={{ fontSize: 18 }} className="text-white" />
          </div>
          <h3 className="font-num font-extrabold text-sm text-white">Direct WhatsApp UPI Dispatch</h3>
        </div>
        <button
          onClick={onClose}
          className="w-7 h-7 rounded-full glass-icon-fade text-white font-bold text-sm flex items-center justify-center transition hover:bg-white/20 cursor-pointer"
        >
          <CloseRoundedIcon sx={{ fontSize: 16 }} className="text-white" />
        </button>
      </div>

      {/* Bill & Owner Business Summary */}
      <div className="glass-surface border border-white/15 rounded-2xl p-4 text-center space-y-2">
        <p className="text-white/80 text-xs font-bold uppercase tracking-wider">
          {entry.partyName || 'Customer'} • {language === 'te' ? 'బాకీ మొత్తం' : language === 'hi' ? 'बकाया हिसाब' : 'Due Amount'}
        </p>
        <p className="text-3xl font-num font-black text-white tracking-tight drop-shadow-[0_2px_10px_rgba(255,255,255,0.3)]">
          {formatINR(remaining)}
        </p>
        {entry.item && (
          <p className="text-xs text-white/90 font-semibold">
            {language === 'te' ? 'వస్తువు:' : language === 'hi' ? 'सामान:' : 'Item:'} {entry.item}
          </p>
        )}

        <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[11px] font-mono text-white/70">
          <span>Store: <strong className="text-white">{vendorName}</strong></span>
          <span>UPI: <strong className="text-emerald-400">{vendorUpiId}</strong></span>
        </div>
      </div>

      {/* Recipient Number & Contact Match */}
      <div className="p-3 rounded-2xl bg-white/5 border border-white/15 space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-[11px] font-bold text-white/70 uppercase tracking-wider flex items-center gap-1.5">
            <ContactPhoneRoundedIcon sx={{ fontSize: 14 }} className="text-emerald-400" />
            <span>{language === 'te' ? 'కస్టమర్ వాట్సాప్ నంబర్' : language === 'hi' ? 'व्हाट्सएप नंबर' : 'Recipient WhatsApp'}</span>
          </label>
          {matchingContact && (
            <span className="text-[10px] font-mono text-emerald-300 bg-emerald-500/20 px-2 py-0.5 rounded-md border border-emerald-500/30">
              ✓ Google Contact
            </span>
          )}
        </div>
        <input
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="e.g. 9876543210"
          className="w-full px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/20 text-white font-mono text-xs font-bold outline-none focus:border-white"
        />
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-200 text-xs font-bold flex items-center gap-2">
          <ErrorOutlineRoundedIcon sx={{ fontSize: 16 }} className="text-rose-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {sentSuccess ? (
        <div className="p-3.5 rounded-2xl bg-emerald-950/80 border border-emerald-500/50 text-emerald-200 text-xs font-bold flex items-center justify-center gap-2 animate-in zoom-in-95">
          <CheckCircleRoundedIcon sx={{ fontSize: 20 }} className="text-emerald-400" />
          <span>UPI WhatsApp bill sent directly to customer via Twilio!</span>
        </div>
      ) : (
        <button
          type="button"
          onClick={handleDirectTwilioWhatsAppSend}
          disabled={sending || !phone.trim()}
          className="w-full bg-[#25D366] hover:bg-[#20ba59] text-black font-black py-3.5 rounded-2xl text-xs flex items-center justify-center gap-2 shadow-[0_0_25px_rgba(37,211,102,0.3)] transition active:scale-95 cursor-pointer disabled:opacity-40"
        >
          {sending ? (
            <span className="flex items-center gap-2">
              <span className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
              <span>Sending WhatsApp Message via Twilio...</span>
            </span>
          ) : (
            <>
              <WhatsAppIcon sx={{ fontSize: 18 }} />
              <SendRoundedIcon sx={{ fontSize: 16 }} />
              <span>
                {language === 'te'
                  ? 'Twilio ద్వారా డైరెక్ట్‌గా వాట్సాప్ సందేశం పంపండి'
                  : language === 'hi'
                  ? 'Twilio से सीधे व्हाट्सएप संदेश भेजें'
                  : 'Send WhatsApp Message via Twilio'}
              </span>
            </>
          )}
        </button>
      )}
    </div>
  );
}
