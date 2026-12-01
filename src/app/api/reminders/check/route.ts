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

    // Also check for any unsettled credit/borrowed entries that are 30+ days overdue
    const thirtyDaysAgoIso = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    const sevenDaysAgoMs = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const overdueEntriesSnap = await db
      .collectionGroup('entries')
      .where('status', '!=', 'settled')
      .get();

    for (const entryDoc of overdueEntriesSnap.docs) {
      const entry = entryDoc.data();
      if (entry.kind !== 'credit_given' && entry.kind !== 'borrowed') continue;
      const remaining = (entry.amount || 0) - (entry.paidAmount || 0);
      if (remaining <= 0) continue;

      const dateStr = (entry.entryDate || entry.createdAt) as string | undefined;
      if (!dateStr || dateStr > thirtyDaysAgoIso) continue;

      // Throttle 30-day overdue push to once every 7 days per entry
      const lastNotifMs = entry.last30DayNotifAt ? new Date(entry.last30DayNotifAt).getTime() : 0;
      if (lastNotifMs > sevenDaysAgoMs) continue;

      const uid = entryDoc.ref.parent.parent?.id;
      if (!uid) continue;

      const settingsSnap = await db.doc(`users/${uid}/settings/main`).get();
      const fcmToken = settingsSnap.data()?.fcmToken as string | undefined;
      if (!fcmToken) continue;

      const partyName = entry.partyName || 'Unknown';
      const title = `30+ Days Overdue: ${partyName}`;
      const body =
        entry.kind === 'credit_given'
          ? `${partyName} owes you ₹${remaining.toLocaleString('en-IN')} (${entry.item || 'udhaar'}) for 30+ days`
          : `You owe ${partyName} ₹${remaining.toLocaleString('en-IN')} (${entry.item || 'udhaar'}) for 30+ days`;

      try {
        await messaging.send({
          token: fcmToken,
          notification: { title, body },
          data: { entryId: entryDoc.id, uid, type: 'overdue_30d' },
          webpush: {
            notification: {
              title,
              body,
              icon: '/icon-192.png',
              badge: '/icon-72.png',
              actions: [
                { action: 'paid', title: 'Paid' },
                { action: 'snooze', title: 'Remind Later' },
              ],
            },
          },
        });
        await entryDoc.ref.update({ last30DayNotifAt: new Date().toISOString() });
        sent.push(entryDoc.id);
      } catch (sendErr) {
        console.error('FCM 30d overdue send error:', sendErr);
        errors.push(entryDoc.id);
      }
    }

    return NextResponse.json({ sent: sent.length, errors: errors.length, today });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
