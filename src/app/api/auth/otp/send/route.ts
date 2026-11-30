import { NextRequest, NextResponse } from 'next/server';
import twilio from 'twilio';

declare global {
  // eslint-disable-next-line no-var
  var __khatabol_otp_store: Map<string, { otp: string; expiresAt: number }> | undefined;
}

const otpStore = global.__khatabol_otp_store || new Map<string, { otp: string; expiresAt: number }>();
if (process.env.NODE_ENV !== 'production') {
  global.__khatabol_otp_store = otpStore;
}

export async function POST(req: NextRequest) {
  try {
    const { phone, channel = 'whatsapp' } = await req.json();

    if (!phone || typeof phone !== 'string') {
      return NextResponse.json({ error: 'Phone number is required' }, { status: 400 });
    }

    // Normalize phone number (e.g., +919876543210)
    let normalizedPhone = phone.trim().replace(/[\s-]/g, '');
    if (!normalizedPhone.startsWith('+')) {
      if (normalizedPhone.length === 10) {
        normalizedPhone = `+91${normalizedPhone}`;
      } else {
        normalizedPhone = `+${normalizedPhone}`;
      }
    }

    // Generate secure 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = Date.now() + 5 * 60 * 1000; // 5 minutes validity

    // Store OTP in cache
    otpStore.set(normalizedPhone, { otp, expiresAt });

    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;

    if (!accountSid || !authToken) {
      console.warn('Twilio credentials not configured in environment. Using development simulated OTP:', otp);
      return NextResponse.json({
        success: true,
        message: 'OTP generated (Simulated - configure Twilio credentials in .env.local)',
        devOtp: process.env.NODE_ENV !== 'production' ? otp : undefined,
      });
    }

    const client = twilio(accountSid, authToken);

    if (channel === 'whatsapp') {
      // 1-on-1 Twilio WhatsApp message
      // Note: Twilio Sandbox uses whatsapp:+14155238886 by default, or your custom Twilio WhatsApp number
      const twilioWhatsAppNumber = process.env.TWILIO_WHATSAPP_NUMBER || 'whatsapp:+14155238886';
      const toWhatsApp = `whatsapp:${normalizedPhone}`;

      const message = await client.messages.create({
        body: `☕ *Khatabol Login OTP*\n\nYour 1-on-1 verification code is: *${otp}*\n\nThis code is valid for 5 minutes. Do not share it with anyone.`,
        from: twilioWhatsAppNumber,
        to: toWhatsApp,
      });

      return NextResponse.json({
        success: true,
        channel: 'whatsapp',
        messageId: message.sid,
        message: 'OTP sent directly to your WhatsApp!',
      });
    } else {
      // Twilio carrier SMS channel
      const twilioSmsNumber = process.env.TWILIO_PHONE_NUMBER || '+17372508034';
      const message = await client.messages.create({
        body: `☕ Khatabol: Your login OTP is ${otp}. Valid for 5 minutes.`,
        from: twilioSmsNumber,
        to: normalizedPhone,
      });

      return NextResponse.json({
        success: true,
        channel: 'sms',
        messageId: message.sid,
        message: 'OTP sent via SMS to your mobile number',
      });
    }
  } catch (error: any) {
    console.error('Twilio OTP dispatch error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to send OTP via Twilio' },
      { status: 500 }
    );
  }
}
