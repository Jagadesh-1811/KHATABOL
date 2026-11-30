'use client';

import { useState, useEffect } from 'react';
import { Entry, UpiLinkParams } from '@/lib/types';
import { formatINR } from '@/lib/utils/dates';
import { SupportedLanguage } from '@/lib/utils/i18n';
import { generateWhatsAppPaymentLink } from '@/lib/utils/whatsapp';
import QrCode2RoundedIcon from '@mui/icons-material/QrCode2Rounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import LinkRoundedIcon from '@mui/icons-material/LinkRounded';
import ShareRoundedIcon from '@mui/icons-material/ShareRounded';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import ContactPhoneRoundedIcon from '@mui/icons-material/ContactPhoneRounded';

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
  const [loading, setLoading] = useState(false);
  const [upiLink, setUpiLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [phone, setPhone] = useState<string>('');
  const [matchingContact, setMatchingContact] = useState<string | null>(null);

  const remaining = entry.amount - entry.paidAmount;

  // Auto-resolve customer phone number from Google Contacts via access token
  useEffect(() => {
    // 1. If entry already has a phone stored from voice entry or previous log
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

  const generateLink = async () => {
    setLoading(true);
    try {
      const params: UpiLinkParams = {
        vendorUpiId,
        vendorName,
        amount: remaining,
        transactionNote: `Payment for ${entry.item || 'udhaar'} - ${entry.partyName || ''}`,
        transactionRef: entry.id,
      };
      const res = await fetch('/api/upi/link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });
      const data = await res.json();
      setUpiLink(data.upiLink);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenWhatsApp = () => {
    const { url } = generateWhatsAppPaymentLink({
      phoneNumber: phone,
      partyName: entry.partyName || 'Customer',
      amount: remaining,
      item: entry.item,
      vendorName,
      vendorUpiId,
      language,
    });

    if (typeof window !== 'undefined') {
      window.open(url, '_blank');
    }
  };

  const handleShare = async () => {
    if (!upiLink) return;
    const text = `Namaste! ${vendorName} ka payment: ${formatINR(remaining)}.\nIs link par click karke GPay/PhonePe se pay karein:\n${upiLink}`;
    if (navigator.share) {
      await navigator.share({ title: 'Payment Link', text });
    } else {
      await navigator.clipboard.writeText(upiLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="space-y-4 text-white">
      <div className="flex items-center justify-between pb-2 border-b border-white/15">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-full glass-icon-fade flex items-center justify-center">
            <QrCode2RoundedIcon sx={{ fontSize: 18 }} className="text-white" />
          </div>
          <h3 className="font-num font-extrabold text-sm text-white">UPI Payment Link</h3>
        </div>
        <button
          onClick={onClose}
          className="w-7 h-7 rounded-full glass-icon-fade text-white font-bold text-sm flex items-center justify-center transition hover:bg-white/20"
        >
          <CloseRoundedIcon sx={{ fontSize: 16 }} className="text-white" />
        </button>
      </div>

      <div className="glass-surface border border-white/15 rounded-2xl p-4 text-center">
        <p className="text-white text-xs font-bold">
          {entry.partyName || 'Customer'} {language === 'te' ? 'నుండి రావలసిన బాకీ:' : language === 'hi' ? 'से लेना बाकी:' : 'receivable balance:'}
        </p>
        <p className="text-3xl font-num font-black text-white mt-1 tracking-tight drop-shadow-[0_2px_10px_rgba(255,255,255,0.3)]">
          {formatINR(remaining)}
        </p>
        {entry.item && (
          <p className="text-xs text-white/90 mt-1 font-semibold">
            {language === 'te' ? 'వస్తువు:' : language === 'hi' ? 'सामान:' : 'Item:'} {entry.item}
          </p>
        )}
      </div>

      {/* Customer Contact & WhatsApp Action */}
      <div className="p-3 rounded-2xl bg-white/5 border border-white/15 space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-[11px] font-bold text-white/70 uppercase tracking-wider flex items-center gap-1.5">
            <ContactPhoneRoundedIcon sx={{ fontSize: 14 }} className="text-emerald-400" />
            <span>{language === 'te' ? 'కస్టమర్ వాట్సాప్ నంబర్' : language === 'hi' ? 'व्हाट्सएप नंबर' : 'Customer WhatsApp'}</span>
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
          className="w-full px-3 py-2 rounded-xl bg-white/10 border border-white/20 text-white font-mono text-xs font-bold outline-none focus:border-white"
        />

        {/* Instant WhatsApp Share Button */}
        <button
          type="button"
          onClick={handleOpenWhatsApp}
          className="w-full bg-[#25D366] hover:bg-[#20ba59] text-black font-black py-2.5 rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg transition active:scale-95 cursor-pointer mt-1"
        >
          <WhatsAppIcon sx={{ fontSize: 18 }} />
          <span>
            {language === 'te'
              ? 'వాట్సాప్‌లో UPI బిల్ పంపండి'
              : language === 'hi'
              ? 'व्हाट्सएप पर UPI बिल भेजें'
              : 'Send UPI Bill on WhatsApp'}
          </span>
        </button>
      </div>

      {!upiLink ? (
        <button
          onClick={generateLink}
          disabled={loading}
          className="w-full bg-white hover:bg-white/90 text-black font-extrabold py-3 rounded-2xl text-xs active:scale-98 transition flex items-center justify-center gap-1.5 shadow-lg disabled:opacity-50"
        >
          <LinkRoundedIcon sx={{ fontSize: 16 }} />
          <span>{loading ? 'Generating UPI Link...' : 'Create UPI Payment Link'}</span>
        </button>
      ) : (
        <div className="space-y-2.5">
          <div className="glass-surface border border-white/10 rounded-xl p-2.5 break-all">
            <p className="text-[11px] font-mono text-white/80">{upiLink}</p>
          </div>
          <button
            onClick={handleShare}
            className="w-full bg-white hover:bg-white/90 text-black font-extrabold py-3 rounded-2xl text-xs active:scale-98 transition flex items-center justify-center gap-1.5 shadow-lg"
          >
            {copied ? (
              <>
                <CheckRoundedIcon sx={{ fontSize: 16 }} className="text-black" />
                <span>Link Copied!</span>
              </>
            ) : (
              <>
                <ShareRoundedIcon sx={{ fontSize: 16 }} />
                <span>Share via WhatsApp / UPI</span>
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
