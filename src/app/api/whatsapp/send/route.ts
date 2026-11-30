import { NextRequest, NextResponse } from 'next/server';
import twilio from 'twilio';
import { generateWhatsAppPaymentLink } from '@/lib/utils/whatsapp';

export async function POST(req: NextRequest) {
  try {
    const {
      phoneNumber,
      partyName,
      amount,
      item,
      vendorName,
      vendorUpiId,
      language = 'te',
    } = await req.json();

    if (!phoneNumber) {
      return NextResponse.json({ error: 'Customer phone number is required' }, { status: 400 });
    }

    if (!vendorUpiId) {
      return NextResponse.json({ error: 'Vendor UPI ID is required' }, { status: 400 });
    }

    // Clean phone number (ensure country code like +91)
    let cleanPhone = phoneNumber.trim().replace(/[\s-]/g, '');
    if (!cleanPhone.startsWith('+')) {
      if (cleanPhone.length === 10) {
        cleanPhone = `+91${cleanPhone}`;
      } else {
        cleanPhone = `+${cleanPhone}`;
      }
    }

    // Build the dynamic personalized message
    const { message, upiLink } = generateWhatsAppPaymentLink({
      phoneNumber: cleanPhone,
      partyName: partyName || 'Customer',
      amount: Number(amount),
      item,
      vendorName: vendorName || 'Khatabol Store',
      vendorUpiId: vendorUpiId.trim(),
      language,
    });

    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    const twilioWhatsAppNumber = process.env.TWILIO_WHATSAPP_NUMBER || 'whatsapp:+14155238886';

    if (!accountSid || !authToken) {
      return NextResponse.json({
        success: true,
        simulated: true,
        message: 'Twilio credentials not found. Message simulated in development.',
        content: message,
        upiLink,
      });
    }

    const client = twilio(accountSid, authToken);

    // Send direct 1-on-1 automated WhatsApp message from Twilio number
    const result = await client.messages.create({
      body: message,
      from: twilioWhatsAppNumber,
      to: `whatsapp:${cleanPhone}`,
    });

    return NextResponse.json({
      success: true,
      messageSid: result.sid,
      message: 'Automated WhatsApp payment message dispatched successfully via Twilio!',
      recipient: cleanPhone,
      upiLink,
    });
  } catch (error: any) {
    console.error('Twilio WhatsApp automated dispatch error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to dispatch WhatsApp message via Twilio' },
      { status: 500 }
    );
  }
}
