import { NextRequest, NextResponse } from 'next/server';
import twilio from 'twilio';

export async function POST(req: NextRequest) {
  try {
    const { phone, channel = 'whatsapp' } = await req.json();

    if (!phone || typeof phone !== 'string') {
      return NextResponse.json({ error: 'Phone number is required' }, { status: 400 });
    }

    let normalizedPhone = phone.trim().replace(/[\s-]/g, '');
    if (!normalizedPhone.startsWith('+')) {
      if (normalizedPhone.length === 10) {
        normalizedPhone = `+91${normalizedPhone}`;
      } else {
        normalizedPhone = `+${normalizedPhone}`;
      }
    }

    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    const verifyServiceSid = process.env.TWILIO_VERIFY_SERVICE_SID || 'VA4944b8c15e02b13904ab2c1008fc0879';

    if (!accountSid || !authToken) {
      console.warn('Twilio credentials not configured. Returning simulated response.');
      return NextResponse.json({
        success: true,
        message: 'OTP simulated for dev',
        devOtp: '123456',
      });
    }

    const client = twilio(accountSid, authToken);

    // Official Twilio Verify API (Bypasses carrier template locks & delivers real SMS and WhatsApp)
    const verificationChannel = channel === 'sms' ? 'sms' : 'whatsapp';

    const verification = await client.verify.v2
      .services(verifyServiceSid)
      .verifications.create({
        to: normalizedPhone,
        channel: verificationChannel,
      });

    return NextResponse.json({
      success: true,
      status: verification.status,
      channel: verificationChannel,
      message:
        verificationChannel === 'whatsapp'
          ? 'Verification code sent to your WhatsApp!'
          : 'Verification code sent via SMS to your mobile!',
    });
  } catch (error: any) {
    console.error('Twilio Verify dispatch error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to dispatch verification code via Twilio' },
      { status: 500 }
    );
  }
}
