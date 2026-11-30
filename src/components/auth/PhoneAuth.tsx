'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import {
  signInWithCustomToken,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  ConfirmationResult,
} from 'firebase/auth';
import { auth } from '@/lib/firebase/client';
import { useAuth } from '@/hooks/useAuth';
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded';
import SmsRoundedIcon from '@mui/icons-material/SmsRounded';
import LockOpenRoundedIcon from '@mui/icons-material/LockOpenRounded';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';

interface PhoneAuthProps {
  onBackToLanding?: () => void;
}

export default function PhoneAuth({ onBackToLanding }: PhoneAuthProps) {
  const { signInWithGoogle } = useAuth();
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [useTwilio, setUseTwilio] = useState(true);
  const [confirmation, setConfirmation] = useState<ConfirmationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingGoogle, setLoadingGoogle] = useState(false);
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  const recaptchaVerifierRef = useRef<RecaptchaVerifier | null>(null);
  const phoneInputRef = useRef<HTMLInputElement>(null);
  const otpInputRef = useRef<HTMLInputElement>(null);

  // Auto focus appropriate input
  useEffect(() => {
    if (step === 'phone') {
      phoneInputRef.current?.focus();
    } else {
      otpInputRef.current?.focus();
    }
  }, [step]);

  // Clean up recaptcha on unmount
  useEffect(() => {
    return () => {
      if (recaptchaVerifierRef.current) {
        try {
          recaptchaVerifierRef.current.clear();
        } catch {}
        recaptchaVerifierRef.current = null;
      }
    };
  }, []);

  const getOrCreateVerifier = useCallback(() => {
    if (recaptchaVerifierRef.current) {
      try {
        recaptchaVerifierRef.current.clear();
      } catch {}
      recaptchaVerifierRef.current = null;
    }

    if (typeof window !== 'undefined') {
      const oldContainer = document.getElementById('recaptcha-container');
      if (oldContainer && oldContainer.parentNode) {
        const newContainer = document.createElement('div');
        newContainer.id = 'recaptcha-container';
        newContainer.className = 'my-0 p-0';
        oldContainer.parentNode.replaceChild(newContainer, oldContainer);
      }
    }

    const verifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
      size: 'invisible',
      callback: () => {},
      'expired-callback': () => {
        if (recaptchaVerifierRef.current) {
          try {
            recaptchaVerifierRef.current.clear();
          } catch {}
          recaptchaVerifierRef.current = null;
        }
      },
    });

    recaptchaVerifierRef.current = verifier;
    return verifier;
  }, []);

  const sendOtp = async () => {
    const cleanPhone = phone.replace(/\D/g, '');
    if (cleanPhone.length !== 10) {
      setError('Please enter a valid 10-digit mobile number');
      return;
    }

    setLoading(true);
    setError('');
    setInfoMessage('');

    // Strategy 1: Primary Twilio Gateway (No Google Cloud Billing requirement)
    if (useTwilio) {
      try {
        const res = await fetch('/api/auth/otp/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phone: `+91${cleanPhone}` }),
        });
        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.error || 'Failed to send OTP via Twilio');
        }

        if (data.devOtp) {
          setInfoMessage(`Test OTP: ${data.devOtp}`);
        } else {
          setInfoMessage('SMS OTP sent via Twilio! Please check your mobile inbox.');
        }

        setStep('otp');
        setLoading(false);
        return;
      } catch (twilioErr: any) {
        console.warn('Twilio send failed, attempting Firebase fallback:', twilioErr?.message);
        // Fallback to Firebase Phone Auth if Twilio credentials not set
        setUseTwilio(false);
      }
    }

    // Strategy 2: Firebase Phone Auth fallback
    try {
      const verifier = getOrCreateVerifier();
      const result = await signInWithPhoneNumber(auth, `+91${cleanPhone}`, verifier);
      setConfirmation(result);
      setStep('otp');
    } catch (err: unknown) {
      if (recaptchaVerifierRef.current) {
        try {
          recaptchaVerifierRef.current.clear();
        } catch {}
        recaptchaVerifierRef.current = null;
      }
      const msg = err instanceof Error ? err.message : 'OTP send failed';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async () => {
    const cleanOtp = otp.replace(/\D/g, '');
    if (cleanOtp.length !== 6) {
      setError('Please enter the 6-digit OTP');
      return;
    }

    setLoading(true);
    setError('');

    // Strategy 1: Verify via Twilio server route
    if (useTwilio || !confirmation) {
      try {
        const res = await fetch('/api/auth/otp/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            phone: `+91${phone.replace(/\D/g, '')}`,
            otp: cleanOtp,
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Invalid OTP code');
        }

        // If custom token returned from Firebase Admin, sign in to Firebase client
        if (data.customToken) {
          await signInWithCustomToken(auth, data.customToken);
        } else if (data.user) {
          // Direct login state fallback
          localStorage.setItem('khatabol_auth_user', JSON.stringify(data.user));
          window.location.reload();
        }
        return;
      } catch (twVerifyErr: any) {
        if (!confirmation) {
          setError(twVerifyErr?.message || 'OTP verification failed');
          setLoading(false);
          return;
        }
      }
    }

    // Strategy 2: Verify via Firebase confirmation result
    if (confirmation) {
      try {
        await confirmation.confirm(cleanOtp);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'OTP verification failed. Check code and retry.');
      } finally {
        setLoading(false);
      }
    }
  };

  const handleGoogleSignIn = async () => {
    setLoadingGoogle(true);
    setError('');
    try {
      await signInWithGoogle();
    } catch (err: any) {
      console.warn('Google sign in error:', err);
      if (err?.code === 'auth/popup-closed-by-user') {
        return;
      }
      setError(err?.message || 'Google sign-in failed. Please check network and try again.');
    } finally {
      setLoadingGoogle(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#07080a] text-white flex items-center justify-center p-4 md:p-8 select-none relative overflow-hidden">
      {/* Background ambient lighting glows */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-white/5 rounded-full blur-[120px] pointer-events-none" />

      {/* Main Authentication Glass Card */}
      <div className="glass-surface border border-white/20 rounded-3xl shadow-2xl p-6 sm:p-8 md:p-10 w-full max-w-sm sm:max-w-md lg:max-w-lg relative z-10 backdrop-blur-2xl">
        {onBackToLanding && (
          <button
            type="button"
            onClick={onBackToLanding}
            className="inline-flex items-center gap-1.5 text-xs text-white/60 hover:text-white transition mb-3 cursor-pointer"
          >
            <ArrowBackRoundedIcon sx={{ fontSize: 16 }} />
            <span>Back to Home</span>
          </button>
        )}

        {/* Khatabol Branding Header */}
        <div className="text-center mb-6">
          <div className="w-16 h-16 rounded-2xl mx-auto flex items-center justify-center text-white mb-3.5 shadow-[0_0_25px_rgba(255,255,255,0.15)] overflow-hidden">
            <img
              src="/khatabol-icon-bw-dark.svg"
              alt="Khatabol Logo"
              className="w-full h-full object-cover"
            />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white font-num leading-none">
            Khatabol
          </h1>
          <p className="text-xs sm:text-sm text-white/80 mt-1.5 font-semibold">
            Apna Hisaab, Apni Awaaz • 100% Voice Khata
          </p>
        </div>

        {/* Primary Google Sign-In Action */}
        <div className="mb-6 space-y-3">
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={loadingGoogle}
            className="w-full bg-white hover:bg-white/95 text-black font-extrabold py-3.5 px-4 rounded-2xl shadow-[0_0_25px_rgba(255,255,255,0.35)] active:scale-98 transition flex items-center justify-center gap-3 text-sm cursor-pointer disabled:opacity-60"
          >
            {loadingGoogle ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
                <span>Connecting to Google...</span>
              </span>
            ) : (
              <>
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
                <span>Continue with Google & Contacts</span>
              </>
            )}
          </button>

          <div className="flex items-center gap-3 my-4">
            <span className="flex-1 h-px bg-white/15" />
            <span className="text-[10px] font-bold uppercase tracking-widest text-white/50">
              or mobile OTP login
            </span>
            <span className="flex-1 h-px bg-white/15" />
          </div>
        </div>

        {step === 'phone' ? (
          <div className="space-y-5">
            <div>
              <label className="block text-xs font-bold text-white/90 mb-2 uppercase tracking-wider">
                Mobile Number
              </label>
              <div className="flex gap-2.5">
                <span className="flex items-center gap-2 px-3.5 glass-surface border border-white/20 rounded-2xl text-white font-bold text-sm shrink-0">
                  <span className="w-5 h-3.5 rounded-xs overflow-hidden flex flex-col border border-white/30 shadow-xs">
                    <span className="h-1/3 bg-[#FF9933] w-full" />
                    <span className="h-1/3 bg-white w-full flex items-center justify-center">
                      <span className="w-1 h-1 rounded-full bg-[#000080]" />
                    </span>
                    <span className="h-1/3 bg-[#138808] w-full" />
                  </span>
                  <span>+91</span>
                </span>
                <input
                  ref={phoneInputRef}
                  type="tel"
                  inputMode="numeric"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && phone.replace(/\D/g, '').length === 10 && !loading) {
                      sendOtp();
                    }
                  }}
                  placeholder="98765 43210"
                  className="flex-1 glass-input rounded-2xl px-4 py-3.5 text-white text-base font-bold outline-none placeholder-white/35"
                />
              </div>
            </div>

            {error && (
              <div className="p-3.5 rounded-2xl bg-rose-950/60 border border-rose-500/40 text-rose-200 font-bold text-xs flex items-start gap-2">
                <ErrorOutlineRoundedIcon sx={{ fontSize: 16 }} className="text-rose-400 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              onClick={sendOtp}
              disabled={phone.replace(/\D/g, '').length !== 10 || loading}
              className="w-full bg-white/15 hover:bg-white/25 text-white font-black py-4 rounded-2xl border border-white/20 active:scale-98 transition disabled:opacity-40 text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <SmsRoundedIcon sx={{ fontSize: 18 }} />
              <span>{loading ? 'Sending SMS OTP...' : 'Send OTP via SMS'}</span>
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-bold text-white/90 uppercase tracking-wider">
                  Enter 6-Digit OTP
                </label>
                <span className="text-xs text-white/60 font-mono font-bold">+91 {phone}</span>
              </div>
              <input
                ref={otpInputRef}
                type="text"
                inputMode="numeric"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && otp.replace(/\D/g, '').length === 6 && !loading) {
                    verifyOtp();
                  }
                }}
                placeholder="••••••"
                className="w-full glass-input rounded-2xl px-4 py-3.5 text-white text-center text-2xl font-bold tracking-[0.35em] outline-none"
              />
            </div>

            {infoMessage && (
              <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-emerald-200 text-xs font-medium">
                {infoMessage}
              </div>
            )}

            {error && (
              <div className="p-3.5 rounded-2xl bg-rose-950/60 border border-rose-500/40 text-rose-200 font-bold text-xs flex items-start gap-2">
                <ErrorOutlineRoundedIcon sx={{ fontSize: 16 }} className="text-rose-400 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              onClick={verifyOtp}
              disabled={otp.replace(/\D/g, '').length !== 6 || loading}
              className="w-full bg-white hover:bg-white/95 text-black font-black py-4 rounded-2xl shadow-[0_0_25px_rgba(255,255,255,0.35)] active:scale-98 transition disabled:opacity-40 text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <LockOpenRoundedIcon sx={{ fontSize: 18 }} />
              <span>{loading ? 'Verifying OTP...' : 'Confirm OTP & Enter'}</span>
            </button>

            <button
              onClick={() => {
                setStep('phone');
                setError('');
                setInfoMessage('');
              }}
              className="w-full text-xs text-white/70 hover:text-white transition py-1.5 font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ArrowBackRoundedIcon sx={{ fontSize: 16 }} />
              <span>Change Phone Number</span>
            </button>
          </div>
        )}

        {/* Firebase invisible ReCAPTCHA container for fallback */}
        <div id="recaptcha-container" className="my-0 p-0" />
      </div>
    </div>
  );
}
