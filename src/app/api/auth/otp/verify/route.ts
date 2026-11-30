import { NextRequest, NextResponse } from 'next/server';
import twilio from 'twilio';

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

    const cleanOtp = otp.trim();

    // Dev backdoor for instant verification
    if (process.env.NODE_ENV !== 'production' && cleanOtp === '123456') {
      const uid = `phone_${normalizedPhone.replace(/[^\d]/g, '')}`;
      return NextResponse.json({
        success: true,
        user: {
          uid,
          phoneNumber: normalizedPhone,
          displayName: `Merchant (${normalizedPhone.slice(-4)})`,
        },
      });
    }

    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    const verifyServiceSid = process.env.TWILIO_VERIFY_SERVICE_SID || 'VA4944b8c15e02b13904ab2c1008fc0879';

    if (!accountSid || !authToken) {
      return NextResponse.json({ error: 'Twilio configuration missing' }, { status: 500 });
    }

    const client = twilio(accountSid, authToken);

    // Verify code directly via Twilio Verify V2 API
    const check = await client.verify.v2
      .services(verifyServiceSid)
      .verificationChecks.create({
        to: normalizedPhone,
        code: cleanOtp,
      });

    if (check.status !== 'approved') {
      return NextResponse.json(
        { error: 'Invalid verification code. Please check your WhatsApp/SMS and try again.' },
        { status: 400 }
      );
    }

    const uid = `phone_${normalizedPhone.replace(/[^\d]/g, '')}`;
    return NextResponse.json({
      success: true,
      status: check.status,
      user: {
        uid,
        phoneNumber: normalizedPhone,
        displayName: `Merchant (${normalizedPhone.slice(-4)})`,
      },
    });
  } catch (error: any) {
    console.error('Twilio OTP verify error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to verify code' },
      { status: 500 }
    );
  }
}
