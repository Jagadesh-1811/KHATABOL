import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase/client';
import { UserSettings } from '@/lib/types';

export async function getUserSettings(uid: string): Promise<UserSettings | null> {
  const snap = await getDoc(doc(db, 'users', uid, 'settings', 'main'));
  if (!snap.exists()) return null;
  return snap.data() as UserSettings;
}

export async function saveUserSettings(uid: string, data: Partial<UserSettings>) {
  await setDoc(
    doc(db, 'users', uid, 'settings', 'main'),
    { ...data, uid, updatedAt: serverTimestamp() },
    { merge: true }
  );
}

export async function saveFcmToken(uid: string, token: string) {
  await saveUserSettings(uid, { fcmToken: token });
}
