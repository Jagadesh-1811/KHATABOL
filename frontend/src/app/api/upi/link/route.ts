import { NextRequest, NextResponse } from 'next/server';
import { UpiLinkParams } from '@/lib/types';

export async function POST(req: NextRequest) {
  try {
    const params: UpiLinkParams = await req.json();
    const { vendorUpiId, vendorName, amount, transactionNote, transactionRef } = params;

    if (!vendorUpiId || !amount) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Build NPCI UPI deep link
    const upiParams = new URLSearchParams({
      pa: vendorUpiId,
      pn: vendorName || 'Vendor',
      am: amount.toFixed(2),
      cu: 'INR',
    });
    if (transactionNote) upiParams.set('tn', transactionNote);
    if (transactionRef) upiParams.set('tr', transactionRef);

    const upiLink = `upi://pay?${upiParams.toString()}`;

    // For web sharing, also create a PhonePe/GPay intent URL
    // The app never holds money — it just builds the link
    return NextResponse.json({
      upiLink,
      // Web-safe intent links for common apps
      gpayLink: `https://pay.google.com/payments/u/0/home#deeplink?pa=${vendorUpiId}&pn=${encodeURIComponent(vendorName || 'Vendor')}&am=${amount}&cu=INR${transactionRef ? '&tr=' + transactionRef : ''}`,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
