import { getApps, initializeApp, cert, type App } from 'firebase-admin/app';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { getAuth, type Auth } from 'firebase-admin/auth';
import { getMessaging, type Messaging } from 'firebase-admin/messaging';

// Lazy singletons — only created on first request, never at build time
let _app: App | undefined;
let _db: Firestore | undefined;
let _auth: Auth | undefined;
let _messaging: Messaging | undefined;

function ensureApp(): App {
  if (_app) return _app;

  const existing = getApps().find((a) => a.name === '[DEFAULT]' || a.name === 'chai-tapri');
  if (existing) {
    _app = existing;
    return _app;
  }

  const privateKey = (process.env.FIREBASE_ADMIN_PRIVATE_KEY || '').replace(/\\n/g, '\n');

  _app = initializeApp(
    {
      credential: cert({
        projectId: process.env.FIREBASE_ADMIN_PROJECT_ID || '',
        clientEmail: process.env.FIREBASE_ADMIN_CLIENT_EMAIL || '',
        privateKey,
      }),
    },
    'chai-tapri'
  );

  return _app;
}

export function getAdminDb(): Firestore {
  if (!_db) _db = getFirestore(ensureApp());
  return _db;
}

export function getAdminAuth(): Auth {
  if (!_auth) _auth = getAuth(ensureApp());
  return _auth;
}

export function getAdminMessaging(): Messaging {
  if (!_messaging) _messaging = getMessaging(ensureApp());
  return _messaging;
}
