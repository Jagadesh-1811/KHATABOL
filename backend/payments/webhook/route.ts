import { NextRequest, NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebase/admin';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { transactionRef, uid, amount, status } = body;

    if (!transactionRef || !uid || status !== 'SUCCESS') {
      return NextResponse.json({ ok: false, reason: 'Invalid payload' });
    }

    const db = getAdminDb();
    const entryRef = db.doc(`users/${uid}/entries/${transactionRef}`);
    const entrySnap = await entryRef.get();
    if (!entrySnap.exists) {
      return NextResponse.json({ ok: false, reason: 'Entry not found' });
    }

    const entry = entrySnap.data()!;
    const newPaid = (entry.paidAmount || 0) + Number(amount);
    const newStatus = newPaid >= entry.amount ? 'settled' : 'partial';

    await entryRef.update({ paidAmount: newPaid, status: newStatus, updatedAt: new Date().toISOString() });

    await db.collection(`users/${uid}/payments`).add({
      uid, entryId: transactionRef,
      amount: Number(amount),
      date: new Date().toISOString(),
      mode: 'upi',
      createdAt: new Date().toISOString(),
    });

    return NextResponse.json({ ok: true, newStatus });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
