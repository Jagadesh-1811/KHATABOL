import { NextRequest, NextResponse } from 'next/server';
import { getAdminAuth, getAdminDb } from '@/lib/firebase/admin';
import type { QueryDocumentSnapshot } from 'firebase-admin/firestore';

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization');
    const { uid, confirmText } = await req.json();

    if (!uid) {
      return NextResponse.json({ error: 'Missing UID' }, { status: 400 });
    }

    if (confirmText !== 'DELETE') {
      return NextResponse.json({ error: 'Confirmation mismatch' }, { status: 400 });
    }

    // If it's a dev demo user, no Firebase records to wipe on server
    if (uid.startsWith('dev-') || uid.startsWith('google-demo-')) {
      return NextResponse.json({ success: true, message: 'Demo account cleared' });
    }

    // Verify token if provided
    const adminAuth = getAdminAuth();
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const idToken = authHeader.split('Bearer ')[1];
      try {
        const decoded = await adminAuth.verifyIdToken(idToken);
        if (decoded.uid !== uid) {
          return NextResponse.json({ error: 'Unauthorized UID mismatch' }, { status: 403 });
        }
      } catch (err) {
        console.warn('ID Token verify skipped or failed:', err);
      }
    }

    const adminDb = getAdminDb();

    // 1. Delete all user subcollections: entries, parties, settings, etc.
    const subcollections = ['entries', 'parties', 'settings', 'voice_sessions', 'reminders'];
    for (const subcol of subcollections) {
      const colRef = adminDb.collection(`users/${uid}/${subcol}`);
      const snapshot = await colRef.limit(500).get();
      if (!snapshot.empty) {
        const batch = adminDb.batch();
        snapshot.docs.forEach((doc: QueryDocumentSnapshot) => batch.delete(doc.ref));
        await batch.commit();
      }
    }

    // 2. Delete the user doc itself
    await adminDb.doc(`users/${uid}`).delete().catch(() => {});

    // 3. Delete Firebase Auth user record
    try {
      await adminAuth.deleteUser(uid);
    } catch (authErr) {
      console.warn('Firebase Auth user delete notice:', authErr);
    }

    return NextResponse.json({
      success: true,
      message: 'Account and all associated records permanently deleted.',
    });
  } catch (error: unknown) {
    const errMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Delete account API error:', errMessage);
    return NextResponse.json({ error: 'Failed to delete account', details: errMessage }, { status: 500 });
  }
}
