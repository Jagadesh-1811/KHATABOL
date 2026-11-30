importScripts('https://www.gstatic.com/firebasejs/10.0.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.0.0/firebase-messaging-compat.js');

// Initialize Firebase in Service Worker with your project credentials
firebase.initializeApp({
  apiKey: "AIzaSyCdxMprLbWsWmb1jkjvikeuJivEEdusRro",
  authDomain: "khatabol.firebaseapp.com",
  projectId: "khatabol",
  storageBucket: "khatabol.firebasestorage.app",
  messagingSenderId: "174716363620",
  appId: "1:174716363620:web:c59e7c74bfc50018a55071",
});

const messaging = firebase.messaging();

// Handle background FCM messages
messaging.onBackgroundMessage((payload) => {
  console.log('[firebase-messaging-sw] Background message:', payload);

  const { title, body, icon } = payload.notification || {};
  const data = payload.data || {};

  self.registration.showNotification(title || 'Khatabol', {
    body: body || 'You have a new ledger update',
    icon: icon || '/icon-192.png',
    badge: '/icon-72.png',
    data,
    requireInteraction: true,
  });
});

// Handle notification click
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = event.notification.data || {};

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
