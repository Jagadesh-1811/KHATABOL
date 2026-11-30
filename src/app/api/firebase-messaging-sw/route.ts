import { NextResponse } from 'next/server';

export async function GET() {
  const swScript = `
importScripts('https://www.gstatic.com/firebasejs/10.0.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.0.0/firebase-messaging-compat.js');

const firebaseConfig = {
  apiKey: "${process.env.NEXT_PUBLIC_FIREBASE_API_KEY || ''}",
  authDomain: "${process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || ''}",
  projectId: "${process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || ''}",
  storageBucket: "${process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || ''}",
  messagingSenderId: "${process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || ''}",
  appId: "${process.env.NEXT_PUBLIC_FIREBASE_APP_ID || ''}",
};

if (firebaseConfig.apiKey && firebaseConfig.projectId) {
  try {
    firebase.initializeApp(firebaseConfig);
    const messaging = firebase.messaging();

    messaging.onBackgroundMessage((payload) => {
      console.log('[firebase-messaging-sw] Background message:', payload);
      const { title, body, icon } = payload.notification || {};
      const data = payload.data || {};

      self.registration.showNotification(title || 'Khatabol Ledger Reminder', {
        body: body || 'You have a new ledger update',
        icon: icon || '/icon-192.png',
        badge: '/icon-72.png',
        data,
        requireInteraction: true,
      });
    });
  } catch (e) {
    console.warn('[firebase-messaging-sw] Init warning:', e);
  }
}

// Mobile Web Push & General Push Event Fallback
self.addEventListener('push', (event) => {
  if (event.data) {
    try {
      const data = event.data.json();
      const title = data.title || data.notification?.title || 'Khatabol Ledger Reminder';
      const body = data.body || data.notification?.body || 'You have a pending ledger hisaab update';
      event.waitUntil(
        self.registration.showNotification(title, {
          body,
          icon: '/icon-192.png',
          badge: '/icon-72.png',
          vibrate: [200, 100, 200],
          data,
        })
      );
    } catch {
      event.waitUntil(
        self.registration.showNotification('Khatabol Ledger Reminder', {
          body: event.data.text(),
          icon: '/icon-192.png',
          badge: '/icon-72.png',
          vibrate: [200, 100, 200],
        })
      );
    }
  }
});

// Direct In-App Message Channel from Page to Service Worker
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SHOW_NOTIFICATION') {
    self.registration.showNotification(event.data.title || 'Khatabol Ledger Reminder', {
      body: event.data.body || '',
      icon: event.data.icon || '/icon-192.png',
      badge: event.data.badge || '/icon-72.png',
      vibrate: [200, 100, 200],
      tag: event.data.tag || 'ledger-reminder',
    });
  }
});

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(clients.claim());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (let client of windowClients) {
        if (client.url.includes('/') && 'focus' in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow('/');
      }
    })
  );
});
`;

  return new NextResponse(swScript, {
    status: 200,
    headers: {
      'Content-Type': 'application/javascript; charset=utf-8',
      'Service-Worker-Allowed': '/',
      'Cache-Control': 'no-cache, no-store, must-revalidate',
    },
  });
}
