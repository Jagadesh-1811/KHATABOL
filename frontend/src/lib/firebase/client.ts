import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, initializeFirestore, persistentLocalCache, persistentMultipleTabManager, Firestore } from 'firebase/firestore';
import { getMessaging, isSupported } from 'firebase/messaging';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

// Initialize Firebase app singleton
const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

export const auth = getAuth(app);

// Disable reCAPTCHA app verification for localhost development so test numbers work instantly
if (typeof window !== 'undefined' && window.location.hostname === 'localhost') {
  auth.settings.appVerificationDisabledForTesting = true;
}

// Safe Firestore singleton that prevents hot-reloading duplicate initialization errors
function getFirestoreInstance(): Firestore {
  try {
    return getFirestore(app);
  } catch {
    // If not yet initialized, initialize with local cache
    return initializeFirestore(app, {
      localCache: typeof window !== 'undefined'
        ? persistentLocalCache({ tabManager: persistentMultipleTabManager() })
        : undefined,
    });
  }
}

export const db = getFirestoreInstance();

// Firebase Cloud Messaging (browser only)
export const getMessagingInstance = async () => {
  const supported = await isSupported();
  if (!supported) return null;
  return getMessaging(app);
};

export default app;
