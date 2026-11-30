import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth, Auth } from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  Firestore,
} from 'firebase/firestore';
import { getMessaging, isSupported, Messaging } from 'firebase/messaging';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || 'AIzaSyDemoFallbackKeyForClientInitKhatabol',
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || 'khatabol-app.firebaseapp.com',
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'khatabol-app',
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || 'khatabol-app.appspot.com',
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '1234567890',
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || '1:1234567890:web:abcdef123456',
};

// Initialize Firebase app singleton
export const app: FirebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig);

export const auth: Auth = getAuth(app);

// Disable reCAPTCHA app verification for localhost, 127.0.0.1, or local LAN IP so test phone auth works seamlessly
if (typeof window !== 'undefined') {
  const host = window.location.hostname;
  if (host === 'localhost' || host === '127.0.0.1' || host.startsWith('192.168.') || host.startsWith('10.')) {
    try {
      auth.settings.appVerificationDisabledForTesting = true;
    } catch {}
  }
}

// Initialize Firestore with persistent multi-tab local cache FIRST
// If already initialized (e.g. during Next.js client-side re-renders or HMR), retrieve existing instance cleanly
function getFirestoreInstance(): Firestore {
  try {
    return initializeFirestore(app, {
      localCache:
        typeof window !== 'undefined'
          ? persistentLocalCache({ tabManager: persistentMultipleTabManager() })
          : undefined,
    });
  } catch {
    return getFirestore(app);
  }
}

export const db: Firestore = getFirestoreInstance();

// Firebase Cloud Messaging (browser only, with safe SSR & error handling)
export const getMessagingInstance = async (): Promise<Messaging | null> => {
  try {
    if (typeof window === 'undefined') return null;
    const supported = await isSupported().catch(() => false);
    if (!supported) return null;
    return getMessaging(app);
  } catch {
    return null;
  }
};

export default app;
