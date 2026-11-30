import { NextRequest, NextResponse } from 'next/server';
import { getAdminDb, getAdminMessaging } from '@/lib/firebase/admin';

export const dynamic = 'force-dynamic';

// Called by Vercel Cron or Cloud Scheduler — daily at 8 AM IST
export async function GET(req: NextRequest) {
  const authHeader = req.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const db = getAdminDb();
  const messaging = getAdminMessaging();
  const today = new Date().toISOString().split('T')[0];
  const sent: string[] = [];
  const errors: string[] = [];

  try {
    const remindersSnap = await db
      .collectionGroup('reminders')
      .where('status', '==', 'scheduled')
      .where('remindAt', '<=', today)
      .get();

    for (const reminderDoc of remindersSnap.docs) {
      const reminder = reminderDoc.data();
      const uid = reminder.uid as string;

      const entrySnap = await db.doc(`users/${uid}/entries/${reminder.entryId}`).get();
      if (!entrySnap.exists) continue;
      const entry = entrySnap.data()!;

      if (entry.status === 'settled') {
        await reminderDoc.ref.update({ status: 'done' });
        continue;
      }

      const settingsSnap = await db.doc(`users/${uid}/settings/main`).get();
      const fcmToken = settingsSnap.data()?.fcmToken as string | undefined;
      if (!fcmToken) continue;

      const remaining = entry.amount - entry.paidAmount;
      const isOverdue = reminder.remindAt < today;
      const partyName = entry.partyName || 'Unknown';

      const title = isOverdue ? `🚨 Overdue: ${partyName}` : `⏰ Due Today: ${partyName}`;
      const body =
        entry.kind === 'credit_given'
          ? `${partyName} owes you ₹${remaining.toLocaleString('en-IN')} (${entry.item || 'udhaar'})`
          : `You owe ${partyName} ₹${remaining.toLocaleString('en-IN')} (${entry.item || 'udhaar'})`;

      try {
        await messaging.send({
          token: fcmToken,
          notification: { title, body },
          data: { entryId: reminder.entryId, uid, type: isOverdue ? 'overdue' : 'due_today' },
          webpush: {
            notification: {
              title, body,
              icon: '/icon-192.png',
              badge: '/icon-72.png',
              actions: [
                { action: 'paid', title: '✓ Paid' },
                { action: 'snooze', title: '⏰ Kal' },
              ],
            },
          },
        });
        await reminderDoc.ref.update({ status: 'shown' });
        sent.push(reminder.entryId);
      } catch (sendErr) {
        console.error('FCM send error:', sendErr);
        errors.push(reminder.entryId);
      }
    }

    return NextResponse.json({ sent: sent.length, errors: errors.length, today });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
