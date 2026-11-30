import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  getDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
  onSnapshot,
  QuerySnapshot,
  DocumentData,
} from 'firebase/firestore';
import { db, auth } from '@/lib/firebase/client';
import { Entry, EntryKind, EntryStatus } from '@/lib/types';

function entryPath(uid: string) {
  return collection(db, 'users', uid, 'entries');
}

function isDevOrLocal(uid: string): boolean {
  if (typeof window === 'undefined') return false;
  return uid.startsWith('dev-') || !auth.currentUser;
}

export async function addEntry(
  uid: string,
  data: Omit<Entry, 'id' | 'uid' | 'createdAt' | 'updatedAt' | 'paidAmount' | 'status'>
): Promise<string> {
  // If in dev mode or offline, save locally directly
  if (isDevOrLocal(uid)) {
    const localId = 'entry_' + Date.now();
    const localEntries = JSON.parse(localStorage.getItem('chai_tapri_entries_' + uid) || '[]');
    const newEntry: Entry = {
      ...data,
      id: localId,
      uid,
      paidAmount: 0,
      status: 'open',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    localEntries.unshift(newEntry);
    localStorage.setItem('chai_tapri_entries_' + uid, JSON.stringify(localEntries));
    window.dispatchEvent(new Event('chai_tapri_entries_updated'));
    return localId;
  }

  try {
    const ref = await addDoc(entryPath(uid), {
      ...data,
      uid,
      paidAmount: 0,
      status: 'open' as EntryStatus,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (data.dueDate) {
      await addDoc(collection(db, 'users', uid, 'reminders'), {
        uid,
        entryId: ref.id,
        remindAt: data.dueDate,
        status: 'scheduled',
        createdAt: serverTimestamp(),
      }).catch(() => {});
    }

    return ref.id;
  } catch {
    const localId = 'entry_' + Date.now();
    const localEntries = JSON.parse(localStorage.getItem('chai_tapri_entries_' + uid) || '[]');
    const newEntry: Entry = {
      ...data,
      id: localId,
      uid,
      paidAmount: 0,
      status: 'open',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    localEntries.unshift(newEntry);
    localStorage.setItem('chai_tapri_entries_' + uid, JSON.stringify(localEntries));
    window.dispatchEvent(new Event('chai_tapri_entries_updated'));
    return localId;
  }
}

export async function updateEntry(uid: string, entryId: string, data: Partial<Entry>) {
  if (isDevOrLocal(uid)) {
    const localEntries: Entry[] = JSON.parse(localStorage.getItem('chai_tapri_entries_' + uid) || '[]');
    const idx = localEntries.findIndex((e) => e.id === entryId);
    if (idx !== -1) {
      localEntries[idx] = { ...localEntries[idx], ...data, updatedAt: new Date().toISOString() };
      localStorage.setItem('chai_tapri_entries_' + uid, JSON.stringify(localEntries));
      window.dispatchEvent(new Event('chai_tapri_entries_updated'));
    }
    return;
  }

  try {
    const ref = doc(db, 'users', uid, 'entries', entryId);
    await updateDoc(ref, { ...data, updatedAt: serverTimestamp() });
  } catch {
    const localEntries: Entry[] = JSON.parse(localStorage.getItem('chai_tapri_entries_' + uid) || '[]');
    const idx = localEntries.findIndex((e) => e.id === entryId);
    if (idx !== -1) {
      localEntries[idx] = { ...localEntries[idx], ...data, updatedAt: new Date().toISOString() };
      localStorage.setItem('chai_tapri_entries_' + uid, JSON.stringify(localEntries));
      window.dispatchEvent(new Event('chai_tapri_entries_updated'));
    }
  }
}

export async function deleteEntry(uid: string, entryId: string) {
  if (isDevOrLocal(uid)) {
    const localEntries: Entry[] = JSON.parse(localStorage.getItem('chai_tapri_entries_' + uid) || '[]');
    const filtered = localEntries.filter((e) => e.id !== entryId);
    localStorage.setItem('chai_tapri_entries_' + uid, JSON.stringify(filtered));
    window.dispatchEvent(new Event('chai_tapri_entries_updated'));
    return;
  }

  try {
    await deleteDoc(doc(db, 'users', uid, 'entries', entryId));
  } catch {
    const localEntries: Entry[] = JSON.parse(localStorage.getItem('chai_tapri_entries_' + uid) || '[]');
    const filtered = localEntries.filter((e) => e.id !== entryId);
    localStorage.setItem('chai_tapri_entries_' + uid, JSON.stringify(filtered));
    window.dispatchEvent(new Event('chai_tapri_entries_updated'));
  }
}

export async function getEntry(uid: string, entryId: string): Promise<Entry | null> {
  if (isDevOrLocal(uid)) {
    const localEntries: Entry[] = JSON.parse(localStorage.getItem('chai_tapri_entries_' + uid) || '[]');
    return localEntries.find((e) => e.id === entryId) || null;
  }

  try {
    const snap = await getDoc(doc(db, 'users', uid, 'entries', entryId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...snap.data() } as Entry;
  } catch {
    const localEntries: Entry[] = JSON.parse(localStorage.getItem('chai_tapri_entries_' + uid) || '[]');
    return localEntries.find((e) => e.id === entryId) || null;
  }
}

export function subscribeEntries(
  uid: string,
  callback: (entries: Entry[]) => void,
  kind?: EntryKind
) {
  const loadLocal = () => {
    try {
      const local = JSON.parse(localStorage.getItem('chai_tapri_entries_' + uid) || '[]');
      if (kind) {
        callback(local.filter((e: Entry) => e.kind === kind));
      } else {
        callback(local);
      }
    } catch {
      callback([]);
    }
  };

  // If running in dev mode or offline without remote auth, immediately use local store
  if (isDevOrLocal(uid)) {
    loadLocal();
    const onUpdate = () => loadLocal();
    if (typeof window !== 'undefined') {
      window.addEventListener('chai_tapri_entries_updated', onUpdate);
    }
    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('chai_tapri_entries_updated', onUpdate);
      }
    };
  }

  const onUpdate = () => loadLocal();
  if (typeof window !== 'undefined') {
    window.addEventListener('chai_tapri_entries_updated', onUpdate);
  }

  try {
    let q = query(entryPath(uid), orderBy('createdAt', 'desc'));
    if (kind) {
      q = query(entryPath(uid), where('kind', '==', kind), orderBy('createdAt', 'desc'));
    }

    const unsub = onSnapshot(
      q,
      (snap: QuerySnapshot<DocumentData>) => {
        const remote = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Entry));
        callback(remote);
      },
      () => {
        // Silent fallback to local storage on permission error
        loadLocal();
      }
    );

    return () => {
      unsub();
      if (typeof window !== 'undefined') {
        window.removeEventListener('chai_tapri_entries_updated', onUpdate);
      }
    };
  } catch {
    loadLocal();
    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('chai_tapri_entries_updated', onUpdate);
      }
    };
  }
}

export async function markSettled(uid: string, entryId: string) {
  const entry = await getEntry(uid, entryId);
  if (!entry) return;
  await updateEntry(uid, entryId, {
    paidAmount: entry.amount,
    status: 'settled',
  });
}

export async function schedulePromiseReminder(
  uid: string,
  entryId: string,
  dueDate: string,
  partyName?: string,
  amount?: number
) {
  await updateEntry(uid, entryId, {
    dueDate,
  });

  if (isDevOrLocal(uid)) {
    const localReminders = JSON.parse(localStorage.getItem('chai_tapri_reminders_' + uid) || '[]');
    localReminders.unshift({
      id: 'rem_' + Date.now(),
      uid,
      entryId,
      partyName: partyName || '',
      amount: amount || 0,
      remindAt: dueDate,
      status: 'scheduled',
      createdAt: new Date().toISOString(),
    });
    localStorage.setItem('chai_tapri_reminders_' + uid, JSON.stringify(localReminders));
    window.dispatchEvent(new Event('chai_tapri_reminders_updated'));
    return;
  }

  try {
    await addDoc(collection(db, 'users', uid, 'reminders'), {
      uid,
      entryId,
      partyName: partyName || null,
      amount: amount || 0,
      remindAt: dueDate,
      status: 'scheduled',
      createdAt: serverTimestamp(),
    });
  } catch {
    const localReminders = JSON.parse(localStorage.getItem('chai_tapri_reminders_' + uid) || '[]');
    localReminders.unshift({
      id: 'rem_' + Date.now(),
      uid,
      entryId,
      partyName: partyName || '',
      amount: amount || 0,
      remindAt: dueDate,
      status: 'scheduled',
      createdAt: new Date().toISOString(),
    });
    localStorage.setItem('chai_tapri_reminders_' + uid, JSON.stringify(localReminders));
    window.dispatchEvent(new Event('chai_tapri_reminders_updated'));
  }
}
