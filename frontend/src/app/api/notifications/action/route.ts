import { NextRequest, NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebase/admin';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const entryId = searchParams.get('entryId');
  const uid = searchParams.get('uid');
  const action = searchParams.get('action');

  if (!entryId || !uid || !action) {
    return NextResponse.json({ ok: false });
  }

  try {
    const db = getAdminDb();
    const entryRef = db.doc(`users/${uid}/entries/${entryId}`);
    const entrySnap = await entryRef.get();
    if (!entrySnap.exists) return NextResponse.json({ ok: false, reason: 'Not found' });

    if (action === 'paid') {
      const entry = entrySnap.data()!;
      await entryRef.update({ paidAmount: entry.amount, status: 'settled', updatedAt: new Date().toISOString() });
      const remindersSnap = await db.collection(`users/${uid}/reminders`).where('entryId', '==', entryId).get();
      for (const r of remindersSnap.docs) await r.ref.update({ status: 'done' });
    } else if (action === 'snooze') {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const remindersSnap = await db
        .collection(`users/${uid}/reminders`)
        .where('entryId', '==', entryId)
        .where('status', '==', 'shown')
        .get();
      for (const r of remindersSnap.docs) {
        await r.ref.update({ remindAt: tomorrow.toISOString().split('T')[0], status: 'snoozed' });
      }
    }

    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    return NextResponse.json({ ok: false, error: String(err) }, { status: 500 });
  }
}
