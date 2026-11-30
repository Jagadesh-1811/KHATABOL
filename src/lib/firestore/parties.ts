import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  getDoc,
  query,
  orderBy,
  serverTimestamp,
  onSnapshot,
  QuerySnapshot,
  DocumentData,
  where,
} from 'firebase/firestore';
import { db, auth } from '@/lib/firebase/client';
import { Party, PartyType } from '@/lib/types';

function partyPath(uid: string) {
  return collection(db, 'users', uid, 'parties');
}

function isDevOrLocal(uid: string): boolean {
  if (typeof window === 'undefined') return false;
  return uid.startsWith('dev-') || !auth.currentUser;
}

export async function addParty(
  uid: string,
  data: { name: string; phone?: string; type: PartyType }
): Promise<string> {
  if (isDevOrLocal(uid)) {
    const localId = 'party_' + Date.now();
    const localParties = JSON.parse(localStorage.getItem('chai_tapri_parties_' + uid) || '[]');
    const newParty: Party = {
      ...data,
      id: localId,
      uid,
      balance: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    localParties.unshift(newParty);
    localStorage.setItem('chai_tapri_parties_' + uid, JSON.stringify(localParties));
    window.dispatchEvent(new Event('chai_tapri_parties_updated'));
    return localId;
  }

  try {
    const ref = await addDoc(partyPath(uid), {
      ...data,
      uid,
      balance: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch {
    const localId = 'party_' + Date.now();
    const localParties = JSON.parse(localStorage.getItem('chai_tapri_parties_' + uid) || '[]');
    const newParty: Party = {
      ...data,
      id: localId,
      uid,
      balance: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    localParties.unshift(newParty);
    localStorage.setItem('chai_tapri_parties_' + uid, JSON.stringify(localParties));
    window.dispatchEvent(new Event('chai_tapri_parties_updated'));
    return localId;
  }
}

export async function getParties(uid: string): Promise<Party[]> {
  if (isDevOrLocal(uid)) {
    return JSON.parse(localStorage.getItem('chai_tapri_parties_' + uid) || '[]');
  }

  try {
    const snap = await getDocs(query(partyPath(uid), orderBy('name')));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Party));
  } catch {
    return JSON.parse(localStorage.getItem('chai_tapri_parties_' + uid) || '[]');
  }
}

export async function getPartyByName(uid: string, name: string): Promise<Party | null> {
  if (isDevOrLocal(uid)) {
    const localParties: Party[] = JSON.parse(localStorage.getItem('chai_tapri_parties_' + uid) || '[]');
    return localParties.find((p) => p.name.toLowerCase() === name.toLowerCase()) || null;
  }

  try {
    const snap = await getDocs(
      query(partyPath(uid), where('name', '>=', name), where('name', '<=', name + '\uf8ff'))
    );
    if (!snap.empty) {
      const d = snap.docs[0];
      return { id: d.id, ...d.data() } as Party;
    }
  } catch {}

  const localParties: Party[] = JSON.parse(localStorage.getItem('chai_tapri_parties_' + uid) || '[]');
  return localParties.find((p) => p.name.toLowerCase() === name.toLowerCase()) || null;
}

export function subscribeParties(uid: string, callback: (parties: Party[]) => void) {
  const loadLocal = () => {
    try {
      const local = JSON.parse(localStorage.getItem('chai_tapri_parties_' + uid) || '[]');
      callback(local);
    } catch {
      callback([]);
    }
  };

  if (isDevOrLocal(uid)) {
    loadLocal();
    const onUpdate = () => loadLocal();
    if (typeof window !== 'undefined') {
      window.addEventListener('chai_tapri_parties_updated', onUpdate);
    }
    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('chai_tapri_parties_updated', onUpdate);
      }
    };
  }

  const onUpdate = () => loadLocal();
  if (typeof window !== 'undefined') {
    window.addEventListener('chai_tapri_parties_updated', onUpdate);
  }

  try {
    const q = query(partyPath(uid), orderBy('name'));
    const unsub = onSnapshot(
      q,
      (snap: QuerySnapshot<DocumentData>) => {
        callback(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Party)));
      },
      () => {
        loadLocal();
      }
    );

    return () => {
      unsub();
      if (typeof window !== 'undefined') {
        window.removeEventListener('chai_tapri_parties_updated', onUpdate);
      }
    };
  } catch {
    loadLocal();
    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('chai_tapri_parties_updated', onUpdate);
      }
    };
  }
}
