import { NextRequest, NextResponse } from 'next/server';
import { getAdminAuth } from '@/lib/firebase/admin';

declare global {
  // eslint-disable-next-line no-var
  var __khatabol_otp_store: Map<string, { otp: string; expiresAt: number }> | undefined;
}

const otpStore = global.__khatabol_otp_store || new Map<string, { otp: string; expiresAt: number }>();

export async function POST(req: NextRequest) {
  try {
    const { phone, otp } = await req.json();

    if (!phone || !otp) {
      return NextResponse.json({ error: 'Phone and OTP are required' }, { status: 400 });
    }

    let normalizedPhone = phone.trim().replace(/[\s-]/g, '');
    if (!normalizedPhone.startsWith('+')) {
      if (normalizedPhone.length === 10) {
        normalizedPhone = `+91${normalizedPhone}`;
      } else {
        normalizedPhone = `+${normalizedPhone}`;
      }
    }

    const record = otpStore.get(normalizedPhone);

    // Verify OTP
    const isMasterDevOtp = process.env.NODE_ENV !== 'production' && otp === '123456';
    if (!isMasterDevOtp) {
      if (!record) {
        return NextResponse.json(
          { error: 'No OTP requested for this number or OTP has expired. Please request a new OTP.' },
          { status: 400 }
        );
      }

      if (Date.now() > record.expiresAt) {
        otpStore.delete(normalizedPhone);
        return NextResponse.json({ error: 'OTP has expired. Please request a new OTP.' }, { status: 400 });
      }

      if (record.otp !== otp.trim()) {
        return NextResponse.json({ error: 'Incorrect OTP. Please check and try again.' }, { status: 400 });
      }
    }

    // Clear used OTP
    otpStore.delete(normalizedPhone);

    // Deterministic UID based on phone number
    const uid = `phone_${normalizedPhone.replace(/[^\d]/g, '')}`;

    let customToken = '';
    try {
      const adminAuth = getAdminAuth();
      // Ensure user exists in Firebase Auth
      try {
        await adminAuth.getUser(uid);
      } catch (notFound) {
        await adminAuth.createUser({
          uid,
          phoneNumber: normalizedPhone,
          displayName: `Merchant (${normalizedPhone.slice(-4)})`,
        });
      }

      customToken = await adminAuth.createCustomToken(uid, {
        phoneNumber: normalizedPhone,
      });
    } catch (authErr: any) {
      console.warn('Firebase Admin custom token generation skipped/fallback:', authErr?.message);
    }

    return NextResponse.json({
      success: true,
      customToken: customToken || null,
      user: {
        uid,
        phoneNumber: normalizedPhone,
        displayName: `Merchant (${normalizedPhone.slice(-4)})`,
      },
    });
  } catch (error: any) {
    console.error('Twilio OTP verify error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to verify OTP' },
      { status: 500 }
    );
  }
}
