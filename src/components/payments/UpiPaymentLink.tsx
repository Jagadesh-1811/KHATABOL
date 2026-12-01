'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import QRCode from 'qrcode';
import { Entry } from '@/lib/types';
import { formatINR } from '@/lib/utils/dates';
import { SupportedLanguage } from '@/lib/utils/i18n';
import { buildUpiIntentLink } from '@/lib/utils/whatsapp';
import QrCode2RoundedIcon from '@mui/icons-material/QrCode2Rounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import ContactPhoneRoundedIcon from '@mui/icons-material/ContactPhoneRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded';
import SendRoundedIcon from '@mui/icons-material/SendRounded';
import DownloadRoundedIcon from '@mui/icons-material/DownloadRounded';
import ShareRoundedIcon from '@mui/icons-material/ShareRounded';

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
  const [phone, setPhone] = useState<string>(() => entry.partyPhone || '');
  const [matchingContact] = useState<string | null>(
    () => (entry.partyPhone ? `Saved Phone (${entry.partyPhone})` : null)
  );
  const [sending, setSending] = useState(false);
  const [sentSuccess, setSentSuccess] = useState(false);
  const [error, setError] = useState<string>('');
  const qrCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const remaining = Math.max(0, entry.amount - entry.paidAmount);

  const upiLink = useMemo(() => {
    return buildUpiIntentLink({
      vendorUpiId: vendorUpiId || 'khatabol@upi',
      vendorName: vendorName || 'Khatabol Store',
      amount: remaining,
      note: `${entry.item || 'Khata Due'} - ${entry.partyName || 'Customer'}`,
    });
  }, [vendorUpiId, vendorName, remaining, entry.item, entry.partyName]);

  // Render dynamic NPCI UPI QR code for this exact payment
  useEffect(() => {
    const canvas = qrCanvasRef.current;
    if (!canvas || !upiLink) return;
    QRCode.toCanvas(
      canvas,
      upiLink,
      {
        width: 184,
        margin: 2,
        color: {
          dark: '#07080a',
          light: '#ffffff',
        },
        errorCorrectionLevel: 'M',
      },
      (err) => {
        if (err) console.warn('QR render warning:', err);
      }
    );
  }, [upiLink]);

  const handleDownloadQr = () => {
    const canvas = qrCanvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `khatabol-upi-${(entry.partyName || 'payment').replace(/\s+/g, '-').toLowerCase()}-${remaining}.png`;
    a.click();
  };

  const handleShareQrAndBill = async () => {
    const canvas = qrCanvasRef.current;
    const shareText = `${vendorName} • ${entry.partyName || 'Customer'}\nPending Due: ${formatINR(remaining)}${entry.item ? `\nItem: ${entry.item}` : ''}\nPay via UPI: ${upiLink}`;
    if (typeof navigator !== 'undefined' && navigator.share && canvas) {
      try {
        const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
        if (blob) {
          const file = new File([blob], 'khatabol-payment-qr.png', { type: 'image/png' });
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({
              title: `Khatabol Payment - ${formatINR(remaining)}`,
              text: shareText,
              files: [file],
            });
            return;
          }
        }
        await navigator.share({
          title: `Khatabol Payment - ${formatINR(remaining)}`,
          text: shareText,
        });
      } catch {}
    } else {
      handleDownloadQr();
    }
  };

  // Directly send 1-on-1 automated WhatsApp payment message from Twilio or pre-filled WhatsApp link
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

      // If Twilio sandbox blocked outbound custom body, automatically open pre-filled WhatsApp link
      if (data.method === 'direct_link' && data.whatsappUrl && typeof window !== 'undefined') {
        const isMobile = /Android|iPhone|iPad|iPod|webOS|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
        if (isMobile) {
          window.location.href = data.whatsappUrl;
        } else {
          window.open(data.whatsappUrl, '_blank');
        }
      }

      setTimeout(() => {
        onClose();
      }, 2000);
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : 'Failed to send WhatsApp message. Please check Twilio configuration.';
      setError(errMsg);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-3.5 text-white max-h-[88vh] overflow-y-auto pr-0.5">
      {/* Header */}
      <div className="flex items-center justify-between pb-2 border-b border-white/15">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-full glass-icon-fade flex items-center justify-center">
            <QrCode2RoundedIcon sx={{ fontSize: 18 }} className="text-white" />
          </div>
          <h3 className="font-num font-extrabold text-sm text-white">Dynamic UPI QR & WhatsApp</h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="w-7 h-7 rounded-full glass-icon-fade text-white font-bold text-sm flex items-center justify-center transition hover:bg-white/20 cursor-pointer"
        >
          <CloseRoundedIcon sx={{ fontSize: 16 }} className="text-white" />
        </button>
      </div>

      {/* Dynamic QR Code + Bill Summary */}
      <div className="glass-surface border border-white/15 rounded-2xl p-4 text-center space-y-2.5">
        <div className="flex items-center justify-between text-left">
          <div>
            <p className="text-white/70 text-[11px] font-bold uppercase tracking-wider">
              {entry.partyName || 'Customer'} • {language === 'te' ? 'బాకీ మొత్తం' : language === 'hi' ? 'बकाया' : 'Due'}
            </p>
            <p className="text-2xl font-num font-black text-white tracking-tight">
              {formatINR(remaining)}
            </p>
            {entry.item && (
              <p className="text-[11px] text-white/80 font-semibold">
                {language === 'te' ? 'వస్తువు:' : language === 'hi' ? 'सामान:' : 'Item:'} {entry.item}
              </p>
            )}
          </div>
          <div className="text-right text-[10px] font-mono text-white/70">
            <p className="text-white font-bold">{vendorName}</p>
            <p className="text-emerald-400 font-bold">{vendorUpiId}</p>
          </div>
        </div>

        {/* Scannable Dynamic QR */}
        <div className="flex flex-col items-center justify-center pt-1">
          <div className="p-2.5 rounded-2xl bg-white shadow-[0_8px_30px_rgba(255,255,255,0.2)] inline-block">
            <canvas ref={qrCanvasRef} className="rounded-lg block" />
          </div>
          <p className="text-[10px] text-white/70 font-semibold mt-2">
            {language === 'te'
              ? 'PhonePe / GPay / Paytm తో స్కాన్ చేసి చెల్లించండి'
              : language === 'hi'
              ? 'PhonePe / GPay / Paytm से स्कैन करके भुगतान करें'
              : 'Scan with PhonePe, GPay, or Paytm to pay exact amount'}
          </p>
          <div className="flex items-center gap-2 mt-2">
            <button
              type="button"
              onClick={handleDownloadQr}
              className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-[11px] font-bold text-white flex items-center gap-1 transition cursor-pointer"
            >
              <DownloadRoundedIcon sx={{ fontSize: 14 }} />
              <span>Save QR</span>
            </button>
            <button
              type="button"
              onClick={handleShareQrAndBill}
              className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-[11px] font-bold text-white flex items-center gap-1 transition cursor-pointer"
            >
              <ShareRoundedIcon sx={{ fontSize: 14 }} />
              <span>Share QR</span>
            </button>
          </div>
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
              ✓ Saved Phone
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
          <span>UPI WhatsApp bill sent directly to customer!</span>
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
              <span>Sending WhatsApp Message...</span>
            </span>
          ) : (
            <>
              <WhatsAppIcon sx={{ fontSize: 18 }} />
              <SendRoundedIcon sx={{ fontSize: 16 }} />
              <span>
                {language === 'te'
                  ? 'వాట్సాప్‌లో బిల్ & UPI లింక్ పంపండి'
                  : language === 'hi'
                  ? 'व्हाट्सएप पर बिल और UPI लिंक भेजें'
                  : 'Send WhatsApp Bill & UPI Link'}
              </span>
            </>
          )}
        </button>
      )}
    </div>
  );
}
