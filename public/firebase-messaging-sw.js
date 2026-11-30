importScripts('https://www.gstatic.com/firebasejs/10.0.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.0.0/firebase-messaging-compat.js');

const CACHE_NAME = 'khatabol-pwa-v1';
const PRECACHE_ASSETS = [
  '/',
  '/manifest.json',
  '/khatabol-icon-bw-dark.svg',
  '/khatabol-icon-bw-light.svg',
  '/icon-192.png',
  '/icon-512.png',
  '/favicon.ico',
  '/carousel-voice-work.svg',
  '/carousel-whatsapp-work.svg',
  '/carousel-offline-work.svg',
  '/carousel-categories-work.svg',
];

// 1. Install & Precache App Shell
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(PRECACHE_ASSETS).catch((err) => {
        console.warn('[PWA] Precache warning:', err);
      });
    })
  );
  self.skipWaiting();
});

// 2. Activate & Purge Stale Caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      )
    )
  );
  event.waitUntil(clients.claim());
});

// 3. Network-First with Cache Fallback for Offline Resilience
self.addEventListener('fetch', (event) => {
  // Only handle GET requests
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);

  // Bypass API routes, Firebase Auth, and external cloud services
  if (
    url.pathname.startsWith('/api/') ||
    url.hostname.includes('identitytoolkit') ||
    url.hostname.includes('securetoken') ||
    url.hostname.includes('firestore') ||
    url.hostname.includes('googleapis') ||
    url.hostname.includes('sarvam') ||
    url.hostname.includes('twilio')
  ) {
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200) {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone);
          });
        }
        return networkResponse;
      })
      .catch(async () => {
        const cachedResponse = await caches.match(event.request);
        if (cachedResponse) {
          return cachedResponse;
        }
        // Fallback to home page on offline page navigation
        if (event.request.mode === 'navigate') {
          const rootCached = await caches.match('/');
          if (rootCached) return rootCached;
        }
        return new Response('Offline - Khatabol is running offline', {
          status: 200,
          headers: { 'Content-Type': 'text/plain' },
        });
      })
  );
});

// 4. Mobile Web Push & General Push Event Handler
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

// 5. Direct In-App Message Channel from Mobile Page to Service Worker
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

// 6. Notification Click Navigation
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
