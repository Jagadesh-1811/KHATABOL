'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  onAuthStateChanged,
  signOut as firebaseSignOut,
  GoogleAuthProvider,
  signInWithPopup,
} from 'firebase/auth';
import { auth } from '@/lib/firebase/client';

export interface AppUser {
  uid: string;
  phoneNumber?: string | null;
  displayName?: string | null;
  email?: string | null;
  photoURL?: string | null;
  accessToken?: string | null;
  idToken?: string | null;
}

function getInitialUser(): AppUser | null {
  if (typeof window === 'undefined') return null;
  const saved = localStorage.getItem('khatabol_auth_user');
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch {}
  }
  return null;
}

export function useAuth() {
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    // Check local storage on mount (client-side only to prevent SSR mismatch)
    const initial = getInitialUser();
    if (initial) {
      setUser(initial);
      setLoading(false);
    }

    // Safety fallback: Ensure loading screen never hangs
    const timeout = setTimeout(() => {
      setLoading(false);
    }, 600);

    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      clearTimeout(timeout);
      if (u) {
        const storedToken = typeof window !== 'undefined' ? localStorage.getItem('google_access_token') : null;
        let jwtToken: string | null = null;
        try {
          jwtToken = await u.getIdToken();
          if (typeof window !== 'undefined' && jwtToken) {
            localStorage.setItem('khatabol_jwt', jwtToken);
          }
        } catch {}

        const appUser: AppUser = {
          uid: u.uid,
          phoneNumber: u.phoneNumber,
          displayName: u.displayName || u.email?.split('@')[0],
          email: u.email,
          photoURL: u.photoURL,
          accessToken: storedToken,
          idToken: jwtToken,
        };

        if (typeof window !== 'undefined') {
          localStorage.setItem('khatabol_auth_user', JSON.stringify(appUser));
        }
        setUser(appUser);
      } else {
        // If Firebase Auth is empty, check if we have a verified phone session stored in localStorage!
        const existingSession = getInitialUser();
        if (existingSession && (existingSession.phoneNumber || existingSession.uid.startsWith('phone_'))) {
          setUser(existingSession);
        } else {
          if (typeof window !== 'undefined') {
            localStorage.removeItem('khatabol_auth_user');
            localStorage.removeItem('khatabol_jwt');
          }
          setUser(null);
        }
      }
      setLoading(false);
    });
    return () => {
      clearTimeout(timeout);
      unsubscribe();
    };
  }, []);

  const signInWithGoogle = useCallback(async () => {
    const provider = new GoogleAuthProvider();
    provider.addScope('https://www.googleapis.com/auth/contacts.readonly');
    provider.setCustomParameters({ prompt: 'select_account' });
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    const token = credential?.accessToken || null;
    if (token && typeof window !== 'undefined') {
      localStorage.setItem('google_access_token', token);
    }
    const u = result.user;
    let jwtToken: string | null = null;
    try {
      jwtToken = await u.getIdToken();
      if (typeof window !== 'undefined' && jwtToken) {
        localStorage.setItem('khatabol_jwt', jwtToken);
      }
    } catch {}

    const appUser: AppUser = {
      uid: u.uid,
      phoneNumber: u.phoneNumber,
      displayName: u.displayName || u.email?.split('@')[0],
      email: u.email,
      photoURL: u.photoURL,
      accessToken: token,
      idToken: jwtToken,
    };
    if (typeof window !== 'undefined') {
      localStorage.setItem('khatabol_auth_user', JSON.stringify(appUser));
    }
    setUser(appUser);
    return appUser;
  }, []);

  const signOut = useCallback(async () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('khatabol_auth_user');
      localStorage.removeItem('khatabol_jwt');
      localStorage.removeItem('google_access_token');
      localStorage.removeItem('chai_tapri_dev_user');
    }
    await firebaseSignOut(auth).catch(() => {});
    setUser(null);
  }, []);

  const deleteAccount = useCallback(async (confirmText: string) => {
    if (!user) throw new Error('No user logged in');
    if (confirmText !== 'DELETE') throw new Error('Confirmation text does not match');

    // 1. Get Firebase Auth ID token if available
    let idToken = '';
    const currentUser = auth.currentUser;
    if (currentUser) {
      try {
        idToken = await currentUser.getIdToken(true);
      } catch {}
    }

    // 2. Call server deletion API
    const res = await fetch('/api/account/delete', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(idToken ? { Authorization: `Bearer ${idToken}` } : {}),
      },
      body: JSON.stringify({ uid: user.uid, confirmText }),
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || 'Account deletion failed');
    }

    // 3. Clear local client auth & storage
    if (currentUser) {
      try {
        await currentUser.delete().catch(() => {});
      } catch {}
    }
    if (typeof window !== 'undefined') {
      localStorage.clear();
    }
    await firebaseSignOut(auth).catch(() => {});
    setUser(null);
  }, [user]);

  const setPhoneUser = useCallback((phoneUser: AppUser) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('khatabol_auth_user', JSON.stringify(phoneUser));
    }
    setUser(phoneUser);
  }, []);

  return {
    user,
    loading,
    signOut,
    deleteAccount,
    signInWithGoogle,
    setPhoneUser,
  };
}
