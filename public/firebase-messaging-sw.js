importScripts('https://www.gstatic.com/firebasejs/10.0.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.0.0/firebase-messaging-compat.js');

// Mobile Web Push & General Push Event Handler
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

// Direct in-app message channel from mobile page to service worker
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

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(clients.claim());
});
